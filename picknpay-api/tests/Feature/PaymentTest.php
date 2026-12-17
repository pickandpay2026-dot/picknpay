<?php

namespace Tests\Feature;

use App\Models\Payment;
use App\Models\User;
use App\Services\DarajaService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use RuntimeException;
use Tests\TestCase;

class PaymentTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();
        Cache::forget('picknpay.daraja.access_token');
        config()->set('services.daraja.consumer_key', 'test-key');
        config()->set('services.daraja.consumer_secret', 'test-secret');
        config()->set('services.daraja.shortcode', '174379');
        config()->set('services.daraja.passkey', 'test-passkey');
        config()->set('services.daraja.environment', 'sandbox');
        config()->set('services.daraja.callback_url', 'http://localhost/api/payments/callback');
        config()->set('services.daraja.sandbox_base_url', 'https://sandbox.safaricom.co.ke');
    }

    public function test_customer_can_initiate_stk_push_for_owned_order(): void
    {
        [$customer, $order] = $this->checkoutFixture();
        Sanctum::actingAs($customer);
        Http::fake([
            '*oauth*' => Http::response(['access_token' => 'test-token', 'expires_in' => '3599']),
            '*processrequest' => Http::response([
                'MerchantRequestID' => 'merchant-1',
                'CheckoutRequestID' => 'checkout-1',
                'ResponseCode' => '0',
            ]),
        ]);

        $this->postJson("/api/orders/{$order->id}/payments", ['phone' => '0712345678'])
            ->assertOk()
            ->assertJsonPath('data.status', 'processing')
            ->assertJsonPath('data.amount_cents', $order->total_cents);
        $this->assertDatabaseHas('payments', [
            'order_id' => $order->id,
            'phone' => '254712345678',
            'status' => 'processing',
        ]);
    }

    public function test_new_merchant_split_checkout_cannot_use_legacy_platform_stk_endpoint(): void
    {
        [$customer, $order] = $this->checkoutFixture(false);
        Sanctum::actingAs($customer);
        Http::preventStrayRequests();
        Http::fake([
            '*oauth*' => Http::response(['access_token' => 'test-token', 'expires_in' => '3599']),
            '*processrequest' => Http::response(['ResponseCode' => '0']),
        ]);

        $this->postJson("/api/orders/{$order->id}/payments", ['phone' => '0712345678'])
            ->assertConflict()
            ->assertJsonPath('message', 'This checkout has separate merchant payment obligations. Pay each obligation from the order details.');

        Http::assertNothingSent();
    }

    public function test_customer_cannot_pay_another_customer_order(): void
    {
        [$customer, $order] = $this->checkoutFixture();
        Sanctum::actingAs(User::factory()->create(['role' => User::ROLE_CUSTOMER]));
        $this->postJson("/api/orders/{$order->id}/payments", ['phone' => '0712345678'])
            ->assertNotFound();
    }

    public function test_payment_phone_and_amount_validation(): void
    {
        [$customer, $order] = $this->checkoutFixture();
        Sanctum::actingAs($customer);
        $this->postJson("/api/orders/{$order->id}/payments", ['phone' => '123'])
            ->assertUnprocessable();
        $order->update(['total_cents' => 501]);
        $this->postJson("/api/orders/{$order->id}/payments", ['phone' => '0712345678'])
            ->assertUnprocessable();
    }

    public function test_provider_authentication_failure_does_not_mark_order_paid(): void
    {
        [$customer, $order] = $this->checkoutFixture();
        Sanctum::actingAs($customer);
        Http::fake(['*oauth*' => Http::response([], 500)]);
        $this->postJson("/api/orders/{$order->id}/payments", ['phone' => '0712345678'])
            ->assertStatus(502);
        $this->assertDatabaseHas('payments', ['order_id' => $order->id, 'status' => 'pending']);
        $this->assertSame('pending', $order->fresh()->status);
    }

    public function test_daraja_service_rejects_non_sandbox_provider_hosts(): void
    {
        config()->set('services.daraja.sandbox_base_url', 'https://api.safaricom.co.ke');
        Http::fake();

        try {
            app(DarajaService::class)->accessToken();
            $this->fail('A non-sandbox Daraja host must be rejected.');
        } catch (RuntimeException $exception) {
            $this->assertSame('Only the Daraja sandbox endpoint is allowed.', $exception->getMessage());
        }

        Http::assertNothingSent();
    }

    public function test_daraja_configuration_preflight_passes_with_sandbox_values_and_fails_without_secrets(): void
    {
        $this->artisan('daraja:check-config')
            ->assertExitCode(0);

        config()->set('services.daraja.consumer_secret', '');

        $this->artisan('daraja:check-config')
            ->expectsOutputToContain('DARAJA_CONSUMER_SECRET')
            ->assertExitCode(1);
    }

    public function test_provider_rejection_creates_failed_payment(): void
    {
        [$customer, $order] = $this->checkoutFixture();
        Sanctum::actingAs($customer);
        Http::fake([
            '*oauth*' => Http::response(['access_token' => 'test-token', 'expires_in' => '3599']),
            '*processrequest' => Http::response(['ResponseCode' => '1032', 'errorMessage' => 'Request cancelled'], 400),
        ]);
        $this->postJson("/api/orders/{$order->id}/payments", ['phone' => '0712345678'])
            ->assertStatus(422)
            ->assertJsonPath('data.status', 'failed');
    }

    public function test_duplicate_initiation_reuses_active_attempt(): void
    {
        [$customer, $order] = $this->checkoutFixture();
        Sanctum::actingAs($customer);
        Http::fake([
            '*oauth*' => Http::response(['access_token' => 'test-token', 'expires_in' => '3599']),
            '*processrequest' => Http::response([
                'MerchantRequestID' => 'merchant-1',
                'CheckoutRequestID' => 'checkout-1',
                'ResponseCode' => '0',
            ]),
        ]);
        $first = $this->postJson("/api/orders/{$order->id}/payments", ['phone' => '0712345678'])->assertOk();
        $second = $this->postJson("/api/orders/{$order->id}/payments", ['phone' => '0712345678'])->assertOk();
        $this->assertSame($first->json('data.id'), $second->json('data.id'));
        $this->assertSame(1, Payment::query()->where('order_id', $order->id)->count());
        Http::assertSentCount(2);
    }

    public function test_callback_is_only_a_notification_and_cannot_mark_payment_successful(): void
    {
        [$customer, $order, $payment] = $this->processingPaymentFixture();
        $this->postJson('/api/payments/callback', $this->successfulCallback($payment, $order))
            ->assertStatus(202);
        $this->assertSame('processing', $payment->fresh()->status);
        $this->assertNull($payment->fresh()->mpesa_receipt_number);
    }

    public function test_malformed_and_unknown_callbacks_are_rejected(): void
    {
        $this->postJson('/api/payments/callback', [])
            ->assertUnprocessable();
        $this->postJson('/api/payments/callback', [
            'Body' => ['stkCallback' => [
                'MerchantRequestID' => 'unknown',
                'CheckoutRequestID' => 'unknown',
                'ResultCode' => 0,
            ]],
        ])->assertNotFound();
    }

    public function test_replayed_callback_does_not_change_payment_state(): void
    {
        [$customer, $order, $payment] = $this->processingPaymentFixture();
        $callback = $this->successfulCallback($payment, $order);
        $this->postJson('/api/payments/callback', $callback)->assertStatus(202);
        $this->postJson('/api/payments/callback', $callback)->assertStatus(202);
        $this->assertSame('processing', $payment->fresh()->status);
    }

    public function test_callback_amount_mismatch_is_rejected(): void
    {
        [$customer, $order, $payment] = $this->processingPaymentFixture();
        $callback = $this->successfulCallback($payment, $order);
        $callback['Body']['stkCallback']['CallbackMetadata']['Item'][0]['Value'] = 1;
        $this->postJson('/api/payments/callback', $callback)->assertStatus(202);
        $this->assertSame('processing', $payment->fresh()->status);
    }

    public function test_successful_payment_prevents_second_attempt(): void
    {
        [$customer, $order, $payment] = $this->processingPaymentFixture();
        Sanctum::actingAs($customer);
        Http::fake([
            '*oauth*' => Http::response(['access_token' => 'test-token', 'expires_in' => '3599']),
            '*query' => Http::response([
                'ResponseCode' => '0',
                'ResultCode' => '0',
                'ResultDesc' => 'The service request is processed successfully.',
                'MerchantRequestID' => $payment->merchant_request_id,
                'CheckoutRequestID' => $payment->checkout_request_id,
            ]),
        ]);
        $this->postJson("/api/payments/{$payment->id}/reconcile")->assertOk()
            ->assertJsonPath('data.status', 'successful');
        $this->postJson("/api/orders/{$order->id}/payments", ['phone' => '0712345678'])
            ->assertConflict();
    }

    public function test_reconciliation_uses_query_provider_status(): void
    {
        [$customer, $order, $payment] = $this->processingPaymentFixture();
        Sanctum::actingAs($customer);
        Http::fake([
            '*oauth*' => Http::response(['access_token' => 'test-token', 'expires_in' => '3599']),
            '*query' => Http::response([
                'ResponseCode' => '0',
                'ResultCode' => '0',
                'ResultDesc' => 'The service request is processed successfully.',
                'MerchantRequestID' => $payment->merchant_request_id,
                'CheckoutRequestID' => $payment->checkout_request_id,
            ]),
        ]);
        $this->postJson("/api/payments/{$payment->id}/reconcile")
            ->assertOk()
            ->assertJsonPath('data.status', 'successful');
    }

    public function test_reconciliation_rejects_a_query_for_different_request_ids(): void
    {
        [$customer, $order, $payment] = $this->processingPaymentFixture();
        Sanctum::actingAs($customer);
        Http::fake([
            '*oauth*' => Http::response(['access_token' => 'test-token', 'expires_in' => '3599']),
            '*query' => Http::response([
                'ResponseCode' => '0',
                'ResultCode' => '0',
                'ResultDesc' => 'The service request is processed successfully.',
                'MerchantRequestID' => 'another-merchant-request',
                'CheckoutRequestID' => 'another-checkout-request',
            ]),
        ]);

        $this->postJson("/api/payments/{$payment->id}/reconcile")
            ->assertOk()
            ->assertJsonPath('data.status', 'processing');
        $this->assertNull($payment->fresh()->completed_at);
    }

    public function test_expire_stale_payments_times_out_only_old_unresolved_attempts(): void
    {
        [$customer, $order, $oldPayment] = $this->processingPaymentFixture();
        $oldPayment->update(['initiated_at' => now()->subMinutes(31)]);

        $recent = Payment::create([
            'order_id' => $order->id,
            'user_id' => $customer->id,
            'provider' => 'mpesa',
            'amount_cents' => $order->total_cents,
            'currency' => 'KES',
            'phone' => '254712345678',
            'status' => Payment::STATUS_PENDING,
            'merchant_request_id' => null,
            'checkout_request_id' => null,
            'idempotency_key' => hash('sha256', 'recent-'.$order->id),
            'initiated_at' => now(),
        ]);

        $this->artisan('payments:expire-stale')
            ->expectsOutputToContain('Expired ')
            ->assertExitCode(0);

        $this->assertSame(Payment::STATUS_TIMED_OUT, $oldPayment->fresh()->status);
        $this->assertSame(Payment::STATUS_PENDING, $recent->fresh()->status);
    }

    public function test_unknown_initiation_result_can_be_retried_without_duplicate_payment_rows(): void
    {
        [$customer, $order] = $this->checkoutFixture();
        Sanctum::actingAs($customer);
        $processRequests = 0;
        Http::fake([
            '*oauth*' => Http::response(['access_token' => 'test-token', 'expires_in' => '3599']),
            '*processrequest' => function () use (&$processRequests) {
                $processRequests++;
                if ($processRequests === 1) {
                    throw new ConnectionException('Simulated connection timeout.');
                }

                return Http::response([
                    'MerchantRequestID' => 'merchant-retry',
                    'CheckoutRequestID' => 'checkout-retry',
                    'ResponseCode' => '0',
                ]);
            },
        ]);

        $this->postJson("/api/orders/{$order->id}/payments", ['phone' => '0712345678'])
            ->assertStatus(502)
            ->assertJsonPath('data.status', 'pending');
        $this->postJson("/api/orders/{$order->id}/payments", ['phone' => '0712345678'])
            ->assertOk()
            ->assertJsonPath('data.status', 'processing');

        $this->assertSame(1, Payment::query()->where('order_id', $order->id)->count());
        $this->assertSame(2, $processRequests);
    }

    public function test_customer_and_merchant_cannot_cancel_order_while_payment_is_active(): void
    {
        [$customer, $order, $payment] = $this->processingPaymentFixture();

        Sanctum::actingAs($customer);
        $this->postJson("/api/orders/{$order->id}/cancel")->assertConflict();

        $item = $order->items()->firstOrFail();
        $merchant = $item->merchant->user;
        Sanctum::actingAs($merchant);
        $this->patchJson("/api/merchant/order-items/{$item->id}/status", ['status' => 'cancelled'])
            ->assertConflict();

        $this->assertSame('pending', $order->fresh()->status);
        $this->assertSame('processing', $payment->fresh()->status);
    }

    public function test_late_successful_reconciliation_preserves_cancelled_order_and_stock(): void
    {
        [$customer, $order] = $this->checkoutFixture();
        $item = $order->items()->firstOrFail();
        $product = $item->product;

        Sanctum::actingAs($customer);
        $this->postJson("/api/orders/{$order->id}/cancel")
            ->assertOk()
            ->assertJsonPath('data.status', 'cancelled');

        $stockAfterCancellation = $product->fresh()->stock;

        $payment = Payment::create([
            'order_id' => $order->id,
            'user_id' => $customer->id,
            'provider' => 'mpesa',
            'amount_cents' => $order->total_cents,
            'currency' => 'KES',
            'phone' => '254712345678',
            'status' => Payment::STATUS_PROCESSING,
            'merchant_request_id' => 'merchant-late-success',
            'checkout_request_id' => 'checkout-late-success',
            'idempotency_key' => hash('sha256', 'late-success-'.$order->id),
            'initiated_at' => now(),
        ]);

        Http::fake([
            '*oauth*' => Http::response(['access_token' => 'test-token', 'expires_in' => '3599']),
            '*query' => Http::response([
                'ResponseCode' => '0',
                'ResultCode' => '0',
                'ResultDesc' => 'The service request is processed successfully.',
                'MerchantRequestID' => $payment->merchant_request_id,
                'CheckoutRequestID' => $payment->checkout_request_id,
            ]),
        ]);

        $this->postJson("/api/payments/{$payment->id}/reconcile")
            ->assertOk()
            ->assertJsonPath('data.status', 'successful');

        $this->assertSame('cancelled', $order->fresh()->status);
        $this->assertSame('successful', $payment->fresh()->status);
        $this->assertStringContainsString('manual refund review', $payment->fresh()->result_description);
        $this->assertSame($stockAfterCancellation, $product->fresh()->stock);
        $this->assertDatabaseHas('order_items', [
            'id' => $item->id,
            'status' => 'cancelled',
        ]);

        $this->postJson("/api/payments/{$payment->id}/reconcile")
            ->assertOk()
            ->assertJsonPath('data.status', 'successful');

        $this->assertSame($stockAfterCancellation, $product->fresh()->stock);
    }

    public function test_payment_history_is_customer_owned(): void
    {
        [$customer, $order, $payment] = $this->processingPaymentFixture();
        Sanctum::actingAs($customer);
        $this->getJson('/api/payments')
            ->assertOk()
            ->assertJsonFragment(['id' => $payment->id]);

        Sanctum::actingAs(User::factory()->create(['role' => User::ROLE_CUSTOMER]));
        $this->getJson('/api/payments')
            ->assertOk()
            ->assertJsonMissing(['id' => $payment->id]);
        $this->postJson("/api/payments/{$payment->id}/reconcile")
            ->assertNotFound();
    }

    public function test_merchant_cannot_reconcile_customer_payment(): void
    {
        [$customer, $order, $payment] = $this->processingPaymentFixture();
        $merchant = $order->items()->firstOrFail()->merchant->user;
        Sanctum::actingAs($merchant);
        $this->postJson("/api/payments/{$payment->id}/reconcile")
            ->assertForbidden();
    }

    private function checkoutFixture(bool $legacy = true): array
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        $merchantUser = User::factory()->create(['role' => User::ROLE_MERCHANT]);
        $merchant = $merchantUser->merchant()->create([
            'business_name' => 'Payment Verification Market',
            'status' => 'approved',
        ]);
        $shop = $merchant->shops()->create([
            'name' => 'Payment Verification Shop',
            'status' => 'approved',
        ]);
        $product = $shop->products()->create([
            'name' => 'Payment Verification Product',
            'price_cents' => 1000,
            'stock' => 5,
            'is_available' => true,
            'status' => 'approved',
        ]);
        Sanctum::actingAs($customer);
        $this->postJson('/api/cart/items', ['product_id' => $product->id, 'quantity' => 1])->assertOk();
        $orderId = $this->postJson('/api/cart/checkout', [
            'delivery_name' => 'Payment Customer',
            'delivery_phone' => '+254712345678',
            'delivery_address' => '12 Payment Street',
            'delivery_city' => 'Nairobi',
        ])->assertCreated()->json('data.id');

        $order = $customer->orders()->findOrFail($orderId);
        if ($legacy) {
            $order->paymentObligations()->delete();
        }

        return [$customer, $order];
    }

    private function processingPaymentFixture(): array
    {
        [$customer, $order] = $this->checkoutFixture();
        Sanctum::actingAs($customer);
        Http::fake([
            '*oauth*' => Http::response(['access_token' => 'test-token', 'expires_in' => '3599']),
            '*processrequest' => Http::response([
                'MerchantRequestID' => 'merchant-'.uniqid(),
                'CheckoutRequestID' => 'checkout-'.uniqid(),
                'ResponseCode' => '0',
            ]),
        ]);
        $response = $this->postJson("/api/orders/{$order->id}/payments", ['phone' => '0712345678'])->assertOk();

        return [$customer, $order, Payment::findOrFail($response->json('data.id'))];
    }

    private function successfulCallback(Payment $payment, $order): array
    {
        return [
            'Body' => ['stkCallback' => [
                'MerchantRequestID' => $payment->merchant_request_id,
                'CheckoutRequestID' => $payment->checkout_request_id,
                'ResultCode' => 0,
                'ResultDesc' => 'The service request is processed successfully.',
                'CallbackMetadata' => ['Item' => [
                    ['Name' => 'Amount', 'Value' => intdiv($order->total_cents, 100)],
                    ['Name' => 'MpesaReceiptNumber', 'Value' => 'QA123456'],
                    ['Name' => 'PhoneNumber', 'Value' => 254712345678],
                ]],
            ]],
        ];
    }
}
