<?php

namespace Tests\Feature;

use App\Models\ManualPaymentReceipt;
use App\Models\MerchantPaymentDestination;
use App\Models\Order;
use App\Models\Payment;
use App\Models\PaymentObligation;
use App\Models\PaymentRefund;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class MerchantDirectPaymentTest extends TestCase
{
    use DatabaseTransactions;

    public function test_destination_requires_administrator_verification_and_attempt_keeps_its_snapshot(): void
    {
        [$customer, $merchantUser, $order, $obligation] = $this->checkoutFixture();
        $destinationId = $this->submitDestination($merchantUser);

        $this->assertSame(PaymentObligation::STATUS_BLOCKED, $obligation->fresh()->status);
        $this->assertNull($obligation->fresh()->destination_snapshot);

        $administrator = User::factory()->create(['role' => User::ROLE_ADMINISTRATOR]);
        Sanctum::actingAs($administrator);
        $this->patchJson("/api/admin/payment-destinations/{$destinationId}/verify", [
            'verification_reference' => 'merchant-account-check-01',
        ])->assertOk()->assertJsonPath('data.status', MerchantPaymentDestination::STATUS_VERIFIED);

        $obligation->refresh();
        $this->assertSame(PaymentObligation::STATUS_UNPAID, $obligation->status);
        $this->assertSame('4123456', $obligation->destination_snapshot['destination_number']);
        $this->assertDatabaseHas('merchant_payment_destinations', [
            'id' => $destinationId,
            'verified_by' => $administrator->id,
            'verification_reference' => 'merchant-account-check-01',
        ]);

        Sanctum::actingAs($customer);
        $attempt = $this->postJson("/api/payment-obligations/{$obligation->id}/manual-receipts", [
            'receipt_number' => 'RCP12345678',
            'phone' => '0712345678',
        ], ['Idempotency-Key' => 'manual-checkout-attempt-01'])
            ->assertAccepted()
            ->assertJsonPath('data.status', Payment::STATUS_PROCESSING)
            ->assertJsonPath('data.manual_receipt_status', ManualPaymentReceipt::STATUS_SUBMITTED);

        $paymentId = $attempt->json('data.id');
        Sanctum::actingAs($merchantUser);
        $this->patchJson("/api/merchant/payment-destinations/{$destinationId}/suspend")
            ->assertOk()
            ->assertJsonPath('data.status', MerchantPaymentDestination::STATUS_SUSPENDED);

        $payment = Payment::findOrFail($paymentId);
        $this->assertSame('4123456', $payment->destination_snapshot['destination_number']);
        $this->assertSame('4123456', $obligation->fresh()->destination_snapshot['destination_number']);
        $this->assertSame(PaymentObligation::STATUS_PENDING, $obligation->fresh()->status);
    }

    public function test_customer_receipt_claim_stays_unverified_until_administrator_matches_statement(): void
    {
        [$customer, $merchantUser, $order, $obligation] = $this->verifiedObligationFixture();
        Sanctum::actingAs($customer);

        $response = $this->postJson("/api/payment-obligations/{$obligation->id}/manual-receipts", [
            'receipt_number' => 'MPT12345678',
            'phone' => '254712345678',
        ], ['Idempotency-Key' => 'manual-statement-check-01'])
            ->assertAccepted()
            ->assertJsonPath('data.status', Payment::STATUS_PROCESSING)
            ->assertJsonPath('data.manual_receipt_status', ManualPaymentReceipt::STATUS_SUBMITTED);
        $payment = Payment::findOrFail($response->json('data.id'));

        $this->assertNull($payment->mpesa_receipt_number);
        $this->assertSame(PaymentObligation::STATUS_PENDING, $obligation->fresh()->status);
        $this->assertDatabaseHas('manual_payment_receipts', [
            'payment_id' => $payment->id,
            'receipt_number' => 'MPT12345678',
            'status' => ManualPaymentReceipt::STATUS_SUBMITTED,
        ]);
        $this->getJson('/api/orders/'.$order->id)
            ->assertOk()
            ->assertJsonFragment([
                'receipt_number' => 'MPT12345678',
                'status' => ManualPaymentReceipt::STATUS_SUBMITTED,
            ]);

        $administrator = User::factory()->create(['role' => User::ROLE_ADMINISTRATOR]);
        Sanctum::actingAs($administrator);
        $this->getJson('/api/admin/manual-payments?status=processing')
            ->assertOk()
            ->assertJsonFragment(['id' => $payment->id]);
        $this->getJson('/api/admin/manual-payments?status=processing&search='.$order->id)
            ->assertOk()
            ->assertJsonFragment(['id' => $payment->id]);
        $this->getJson('/api/admin/manual-payments?status=processing&search='.$obligation->merchant_order_id)
            ->assertOk()
            ->assertJsonFragment(['id' => $payment->id]);
        $resolutionUrl = "/api/admin/payments/{$payment->id}/manual-resolution";
        $mismatch = [
            'decision' => 'verified',
            'verification_reference' => 'statement-line-0001',
            'verified_receipt_number' => 'MPT12345678',
            'verified_amount_cents' => 999,
            'verified_destination_number' => '4123456',
        ];
        $this->patchJson($resolutionUrl, $mismatch)->assertUnprocessable();
        $this->assertSame(Payment::STATUS_PROCESSING, $payment->fresh()->status);
        $this->assertSame(PaymentObligation::STATUS_PENDING, $obligation->fresh()->status);

        $this->patchJson($resolutionUrl, [
            ...$mismatch,
            'verified_amount_cents' => 1001,
            'verification_reference' => 'statement-line-overpayment',
        ])->assertUnprocessable();
        $this->assertSame(Payment::STATUS_PROCESSING, $payment->fresh()->status);
        $this->assertSame(PaymentObligation::STATUS_PENDING, $obligation->fresh()->status);

        $this->patchJson($resolutionUrl, [
            ...$mismatch,
            'verified_amount_cents' => 1000,
            'verification_notes' => 'Matched in merchant M-PESA statement.',
        ])->assertOk()
            ->assertJsonPath('data.status', Payment::STATUS_SUCCESSFUL)
            ->assertJsonPath('data.manual_receipt.status', ManualPaymentReceipt::STATUS_VERIFIED);

        $this->assertSame('MPT12345678', $payment->fresh()->mpesa_receipt_number);
        $this->assertSame(PaymentObligation::STATUS_PAID, $obligation->fresh()->status);
        $this->assertDatabaseHas('manual_payment_receipts', [
            'payment_id' => $payment->id,
            'resolved_by' => $administrator->id,
            'resolution_reference' => 'statement-line-0001',
            'status' => ManualPaymentReceipt::STATUS_VERIFIED,
        ]);
        $processingQueue = $this->getJson('/api/admin/manual-payments?status=processing')->assertOk();
        $this->assertNotContains($payment->id, collect($processingQueue->json('data'))->pluck('id')->all());
        $this->getJson('/api/admin/manual-payments?status=successful')
            ->assertOk()
            ->assertJsonFragment(['id' => $payment->id]);
    }

    public function test_customer_cannot_submit_a_receipt_for_another_customers_obligation(): void
    {
        [$customer, $merchantUser, $order, $obligation] = $this->verifiedObligationFixture();
        Sanctum::actingAs(User::factory()->create(['role' => User::ROLE_CUSTOMER]));

        $this->postJson("/api/payment-obligations/{$obligation->id}/manual-receipts", [
            'receipt_number' => 'OTHER12345678',
            'phone' => '0712345678',
        ])->assertNotFound();

        $this->assertSame(0, Payment::query()->where('obligation_id', $obligation->id)->count());
    }

    public function test_duplicate_customer_receipt_claim_returns_409_without_a_second_payment_attempt(): void
    {
        [$customer, $merchantUser, $order, $obligation] = $this->verifiedObligationFixture();
        [$otherCustomer, , , $otherObligation] = $this->verifiedObligationFixture();
        Sanctum::actingAs($customer);
        $payload = [
            'receipt_number' => 'DUPLICATE12345',
            'phone' => '254712345678',
        ];

        $first = $this->postJson("/api/payment-obligations/{$obligation->id}/manual-receipts", $payload, [
            'Idempotency-Key' => 'duplicate-receipt-first-attempt',
        ])->assertAccepted();

        Sanctum::actingAs($otherCustomer);
        $this->postJson("/api/payment-obligations/{$otherObligation->id}/manual-receipts", $payload, [
            'Idempotency-Key' => 'duplicate-receipt-second-attempt',
        ])->assertConflict()
            ->assertJsonPath('message', 'This M-PESA receipt number has already been submitted.');

        $this->assertSame(1, Payment::query()->whereIn('obligation_id', [$obligation->id, $otherObligation->id])->count());
        $this->assertDatabaseHas('manual_payment_receipts', [
            'payment_id' => $first->json('data.id'),
            'receipt_number' => 'DUPLICATE12345',
            'status' => ManualPaymentReceipt::STATUS_SUBMITTED,
        ]);
    }

    public function test_merchant_cannot_verify_a_customer_submitted_receipt(): void
    {
        [$customer, $merchantUser, $order, $obligation] = $this->verifiedObligationFixture();
        Sanctum::actingAs($customer);
        $response = $this->postJson("/api/payment-obligations/{$obligation->id}/manual-receipts", [
            'receipt_number' => 'MERCHANT123456',
            'phone' => '0712345678',
        ])->assertAccepted();
        $paymentId = $response->json('data.id');

        Sanctum::actingAs($merchantUser);
        $this->patchJson("/api/admin/payments/{$paymentId}/manual-resolution", [
            'decision' => 'verified',
            'verification_reference' => 'statement-line-0002',
            'verified_receipt_number' => 'MERCHANT123456',
            'verified_amount_cents' => 1000,
            'verified_destination_number' => '4123456',
        ])->assertForbidden();

        $this->assertSame(Payment::STATUS_PROCESSING, Payment::findOrFail($paymentId)->status);
        $this->assertSame(PaymentObligation::STATUS_PENDING, $obligation->fresh()->status);
    }

    public function test_order_cancellation_waits_for_the_admin_to_record_each_merchant_refund(): void
    {
        [$customer, $merchantUser, $order, $obligation] = $this->verifiedObligationFixture();
        [$payment] = $this->submitAndVerifyPayment($customer, $obligation, 'CANCEL123456', 'refund-cancel-payment-01');
        $item = $order->items()->firstOrFail();
        $product = $item->product;

        Sanctum::actingAs($customer);
        $this->postJson("/api/orders/{$order->id}/cancel")
            ->assertOk()
            ->assertJsonPath('data.status', 'cancellation_pending');

        $this->assertSame(PaymentObligation::STATUS_REFUND_PENDING, $obligation->fresh()->status);
        $this->assertSame('cancelled', $item->fresh()->status);
        $this->assertSame(5, $product->fresh()->stock);
        $this->assertDatabaseHas('payment_refunds', [
            'payment_id' => $payment->id,
            'amount_cents' => 1000,
            'status' => PaymentRefund::STATUS_PENDING,
        ]);

        $administrator = User::factory()->create(['role' => User::ROLE_ADMINISTRATOR]);
        Sanctum::actingAs($administrator);
        $refund = PaymentRefund::query()->where('payment_id', $payment->id)->firstOrFail();
        $this->getJson('/api/admin/payment-refunds?status=pending&search='.$order->id)
            ->assertOk()
            ->assertJsonFragment(['id' => $refund->id])
            ->assertJsonPath('data.0.payment.merchant_order_id', $obligation->merchant_order_id);
        $this->getJson('/api/admin/payment-refunds?status=pending&search='.$obligation->merchant_order_id)
            ->assertOk()
            ->assertJsonFragment(['id' => $refund->id]);
        $this->patchJson("/api/admin/payment-refunds/{$refund->id}/resolve", [
            'provider_reference' => 'MERCHANT-REFUND-001',
            'resolution_notes' => 'Matched against the merchant refund statement.',
        ])->assertOk()
            ->assertJsonPath('data.status', PaymentRefund::STATUS_CONFIRMED);

        $this->assertSame('cancelled', $order->fresh()->status);
        $this->assertSame(PaymentObligation::STATUS_REFUNDED, $obligation->fresh()->status);
        $this->assertDatabaseHas('payment_refunds', [
            'id' => $refund->id,
            'resolved_by' => $administrator->id,
            'provider_reference' => 'MERCHANT-REFUND-001',
            'status' => PaymentRefund::STATUS_CONFIRMED,
        ]);
    }

    public function test_merchant_item_cancellation_records_a_partial_refund_and_releases_order_after_confirmation(): void
    {
        [$customer, $merchantUser, $order, $obligation] = $this->verifiedObligationFixture(true, [1250, 1750]);
        [$payment, $administrator] = $this->submitAndVerifyPayment($customer, $obligation, 'PARTIAL123456', 'partial-refund-payment-01');
        $item = $order->items()->firstOrFail();

        Sanctum::actingAs($merchantUser);
        $this->patchJson("/api/merchant/order-items/{$item->id}/status", ['status' => 'cancelled'])
            ->assertOk();

        $this->assertSame(1750, $order->fresh()->total_cents);
        $this->assertSame(1750, $obligation->fresh()->amount_cents);
        $this->assertSame(PaymentObligation::STATUS_REFUND_PENDING, $obligation->fresh()->status);
        $refund = PaymentRefund::query()->where('payment_id', $payment->id)->firstOrFail();
        $this->assertSame(1250, $refund->amount_cents);
        $this->assertSame(PaymentRefund::STATUS_PENDING, $refund->status);

        Sanctum::actingAs($administrator);
        $this->patchJson("/api/admin/payment-refunds/{$refund->id}/resolve", [
            'provider_reference' => 'MERCHANT-PARTIAL-001',
        ])->assertOk();

        $this->assertSame(PaymentObligation::STATUS_PAID, $obligation->fresh()->status);
        $remainingItem = $order->items()->where('status', 'pending')->firstOrFail();
        Sanctum::actingAs($merchantUser);
        $this->patchJson("/api/merchant/order-items/{$remainingItem->id}/status", ['status' => 'confirmed'])->assertOk();
        $this->patchJson("/api/merchant/order-items/{$remainingItem->id}/status", ['status' => 'completed'])->assertOk();
        $this->assertSame('completed', $order->fresh()->status);

        Sanctum::actingAs($administrator);
        $this->getJson('/api/admin/deliveries/eligible-orders')
            ->assertOk()
            ->assertJsonFragment(['id' => $order->id]);
    }

    private function verifiedObligationFixture(bool $twoProducts = false, array $prices = [1000, 1000]): array
    {
        [$customer, $merchantUser, $order, $obligation] = $this->checkoutFixture($twoProducts, $prices);
        $destinationId = $this->submitDestination($merchantUser);
        $administrator = User::factory()->create(['role' => User::ROLE_ADMINISTRATOR]);
        Sanctum::actingAs($administrator);
        $this->patchJson("/api/admin/payment-destinations/{$destinationId}/verify", [
            'verification_reference' => 'merchant-account-check-02',
        ])->assertOk();

        return [$customer, $merchantUser, $order, $obligation->fresh()];
    }

    private function submitAndVerifyPayment(User $customer, PaymentObligation $obligation, string $receiptNumber, string $idempotencyKey): array
    {
        Sanctum::actingAs($customer);
        $response = $this->postJson("/api/payment-obligations/{$obligation->id}/manual-receipts", [
            'receipt_number' => $receiptNumber,
            'phone' => '254712345678',
        ], ['Idempotency-Key' => $idempotencyKey])->assertAccepted();
        $payment = Payment::findOrFail($response->json('data.id'));

        $administrator = User::factory()->create(['role' => User::ROLE_ADMINISTRATOR]);
        Sanctum::actingAs($administrator);
        $this->patchJson("/api/admin/payments/{$payment->id}/manual-resolution", [
            'decision' => 'verified',
            'verification_reference' => 'statement-'.$idempotencyKey,
            'verified_receipt_number' => $receiptNumber,
            'verified_amount_cents' => $payment->amount_cents,
            'verified_destination_number' => $payment->destination_snapshot['destination_number'],
        ])->assertOk();

        return [$payment->fresh(), $administrator];
    }

    private function submitDestination(User $merchantUser): int
    {
        Sanctum::actingAs($merchantUser);
        $response = $this->postJson('/api/merchant/payment-destinations', [
            'type' => 'paybill',
            'label' => 'Main PayBill',
            'destination_number' => '4123456',
            'account_reference' => 'PicknPay orders',
        ])->assertCreated()
            ->assertJsonPath('data.status', MerchantPaymentDestination::STATUS_PENDING_REVIEW);

        return (int) $response->json('data.id');
    }

    private function checkoutFixture(bool $twoProducts = false, array $prices = [1000, 1000]): array
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        $merchantUser = User::factory()->create(['role' => User::ROLE_MERCHANT]);
        $merchant = $merchantUser->merchant()->create([
            'business_name' => 'Manual Payment Market',
            'status' => 'approved',
        ]);
        $shop = $merchant->shops()->create([
            'name' => 'Manual Payment Shop',
            'status' => 'approved',
        ]);
        $product = $shop->products()->create([
            'name' => 'Manual Payment Product',
            'price_cents' => $prices[0],
            'stock' => 5,
            'is_available' => true,
            'status' => 'approved',
        ]);
        Sanctum::actingAs($customer);
        $this->postJson('/api/cart/items', ['product_id' => $product->id, 'quantity' => 1])->assertOk();
        if ($twoProducts) {
            $secondProduct = $shop->products()->create([
                'name' => 'Second Manual Payment Product',
                'price_cents' => $prices[1],
                'stock' => 5,
                'is_available' => true,
                'status' => 'approved',
            ]);
            $this->postJson('/api/cart/items', ['product_id' => $secondProduct->id, 'quantity' => 1])->assertOk();
        }
        $orderId = $this->postJson('/api/cart/checkout', [
            'delivery_name' => 'Manual Payment Customer',
            'delivery_phone' => '0712345678',
            'delivery_address' => '12 Payment Street',
            'delivery_city' => 'Nairobi',
        ])->assertCreated()->json('data.id');
        $order = Order::query()->with('merchantOrders.paymentObligation')->findOrFail($orderId);
        $obligation = $order->merchantOrders->firstOrFail()->paymentObligation;

        return [$customer, $merchantUser, $order, $obligation];
    }
}
