<?php

namespace Tests\Feature;

use App\Models\Delivery;
use App\Models\DeliveryStatusHistory;
use App\Models\Payment;
use App\Models\PaymentObligation;
use App\Models\Rider;
use App\Models\User;
use App\Notifications\DeliveryStatusNotification;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class DeliveryWorkflowTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();
        Notification::fake();
    }

    public function test_admin_sees_only_orders_paid_and_fully_prepared_for_delivery(): void
    {
        $eligible = $this->scenario();
        $unpaid = $this->scenario(paymentStatus: null);
        $partiallyPrepared = $this->scenario(itemStatus: 'confirmed', orderStatus: 'confirmed');
        $cancelled = $this->scenario(orderStatus: 'cancelled');
        Sanctum::actingAs($eligible['admin']);

        $response = $this->getJson('/api/admin/deliveries/eligible-orders')->assertOk();

        $this->assertSame([$eligible['order']->id], collect($response->json('data'))->pluck('id')->all());
        $this->assertNotContains($unpaid['order']->id, collect($response->json('data'))->pluck('id')->all());
        $this->assertNotContains($partiallyPrepared['order']->id, collect($response->json('data'))->pluck('id')->all());
        $this->assertNotContains($cancelled['order']->id, collect($response->json('data'))->pluck('id')->all());
    }

    public function test_merchant_completion_makes_a_paid_order_eligible_without_new_order_statuses(): void
    {
        $scenario = $this->scenario(itemStatus: 'confirmed', orderStatus: 'confirmed');
        Sanctum::actingAs($scenario['admin']);
        $this->getJson('/api/admin/deliveries/eligible-orders')
            ->assertOk()
            ->assertJsonMissing(['id' => $scenario['order']->id]);

        Sanctum::actingAs($scenario['merchant']->user);
        $this->patchJson('/api/merchant/order-items/'.$scenario['item']->id.'/status', ['status' => 'completed'])
            ->assertOk();

        $this->assertSame('completed', $scenario['order']->fresh()->status);
        Sanctum::actingAs($scenario['admin']);
        $this->getJson('/api/admin/deliveries/eligible-orders')
            ->assertOk()
            ->assertJsonFragment(['id' => $scenario['order']->id]);
    }

    public function test_admin_assignment_marks_rider_busy_records_history_and_blocks_duplicate_assignment(): void
    {
        $scenario = $this->scenario();
        Sanctum::actingAs($scenario['admin']);

        $response = $this->postJson('/api/admin/orders/'.$scenario['order']->id.'/delivery', [
            'rider_id' => $scenario['rider']->id,
        ])->assertCreated()->assertJsonPath('data.status', Delivery::STATUS_ASSIGNED);

        $deliveryId = $response->json('data.id');
        $this->assertSame(Rider::AVAILABILITY_BUSY, $scenario['rider']->fresh()->availability);
        $this->assertDatabaseHas('delivery_status_histories', [
            'delivery_id' => $deliveryId,
            'from_status' => null,
            'to_status' => Delivery::STATUS_ASSIGNED,
            'actor_id' => $scenario['admin']->id,
            'to_rider_id' => $scenario['rider']->id,
        ]);

        $this->postJson('/api/admin/orders/'.$scenario['order']->id.'/delivery', [
            'rider_id' => $scenario['rider']->id,
        ])->assertConflict();

        $this->assertDatabaseCount('deliveries', 1);
        Notification::assertSentTo($scenario['customer'], DeliveryStatusNotification::class);
        Notification::assertSentTo($scenario['riderUser'], DeliveryStatusNotification::class);
    }

    public function test_assignment_rejects_unpaid_unprepared_and_cancelled_orders(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMINISTRATOR]);
        $unpaid = $this->scenario(paymentStatus: null);
        $unprepared = $this->scenario(itemStatus: 'confirmed', orderStatus: 'confirmed');
        $cancelled = $this->scenario(orderStatus: 'cancelled');
        Sanctum::actingAs($admin);

        foreach ([$unpaid, $unprepared, $cancelled] as $scenario) {
            $this->postJson('/api/admin/orders/'.$scenario['order']->id.'/delivery', [
                'rider_id' => $scenario['rider']->id,
            ])->assertUnprocessable();
        }

        $this->assertDatabaseCount('deliveries', 0);
    }

    public function test_admin_does_not_list_or_assign_a_split_order_with_an_unpaid_obligation(): void
    {
        $scenario = $this->scenario();
        $this->attachPaymentObligations($scenario, [
            PaymentObligation::STATUS_PAID,
            PaymentObligation::STATUS_PENDING,
        ]);
        Sanctum::actingAs($scenario['admin']);

        $response = $this->getJson('/api/admin/deliveries/eligible-orders')->assertOk();
        $eligibleOrderIds = collect($response->json('data'))->pluck('id')->all();
        $this->assertNotContains($scenario['order']->id, $eligibleOrderIds);

        $this->postJson('/api/admin/orders/'.$scenario['order']->id.'/delivery', [
            'rider_id' => $scenario['rider']->id,
        ])->assertUnprocessable();
        $this->assertDatabaseMissing('deliveries', ['order_id' => $scenario['order']->id]);
    }

    public function test_admin_can_assign_a_split_order_after_every_obligation_is_paid(): void
    {
        $scenario = $this->scenario();
        $scenario['order']->update(['preferred_rider_id' => $scenario['rider']->id]);
        $this->attachPaymentObligations($scenario, [
            PaymentObligation::STATUS_PAID,
            PaymentObligation::STATUS_PAID,
        ]);
        Sanctum::actingAs($scenario['admin']);

        $this->getJson('/api/admin/deliveries/eligible-orders')
            ->assertOk()
            ->assertJsonPath('data.0.preferred_rider.id', $scenario['rider']->id)
            ->assertJsonFragment(['id' => $scenario['order']->id, 'payment_status' => Payment::STATUS_SUCCESSFUL]);

        $this->postJson('/api/admin/orders/'.$scenario['order']->id.'/delivery', [
            'rider_id' => $scenario['rider']->id,
        ])->assertCreated()->assertJsonPath('data.status', Delivery::STATUS_ASSIGNED);
    }

    public function test_rider_can_accept_collect_track_and_complete_only_their_delivery(): void
    {
        $scenario = $this->scenario();
        $otherRider = $this->rider();
        $delivery = $this->assign($scenario);
        Sanctum::actingAs($scenario['riderUser']);

        $this->patchJson("/api/rider/deliveries/{$delivery->id}/status", ['status' => Delivery::STATUS_ACCEPTED])
            ->assertOk()
            ->assertJsonPath('data.status', Delivery::STATUS_ACCEPTED);
        $this->patchJson("/api/rider/deliveries/{$delivery->id}/status", ['status' => Delivery::STATUS_PICKED_UP])
            ->assertOk();
        $this->patchJson("/api/rider/deliveries/{$delivery->id}/status", ['status' => Delivery::STATUS_OUT_FOR_DELIVERY])
            ->assertOk();
        $this->patchJson("/api/rider/deliveries/{$delivery->id}/status", ['status' => Delivery::STATUS_DELIVERED])
            ->assertOk()
            ->assertJsonPath('data.status', Delivery::STATUS_DELIVERED);

        $this->assertSame(Rider::AVAILABILITY_AVAILABLE, $scenario['rider']->fresh()->availability);
        $this->assertSame(5, DeliveryStatusHistory::query()->where('delivery_id', $delivery->id)->count());
        $this->assertSame(Delivery::STATUS_DELIVERED, $delivery->fresh()->status);

        Sanctum::actingAs($otherRider['user']);
        $this->getJson('/api/rider/deliveries')
            ->assertOk()
            ->assertJsonMissing(['id' => $delivery->id]);
        $this->patchJson("/api/rider/deliveries/{$delivery->id}/status", ['status' => Delivery::STATUS_ACCEPTED])
            ->assertNotFound();

        Sanctum::actingAs($scenario['customer']);
        $this->getJson('/api/orders/'.$scenario['order']->id)
            ->assertOk()
            ->assertJsonPath('data.delivery.status', Delivery::STATUS_DELIVERED)
            ->assertJsonPath('data.delivery.history.0.status', Delivery::STATUS_DELIVERED)
            ->assertJsonMissingPath('data.delivery.history.0.to_status');
        Sanctum::actingAs($otherRider['user']);
        $this->getJson('/api/orders/'.$scenario['order']->id)->assertForbidden();
    }

    public function test_rider_rejection_and_failure_release_availability_and_admin_can_reassign(): void
    {
        $scenario = $this->scenario();
        $replacement = $this->rider();
        $delivery = $this->assign($scenario);
        Sanctum::actingAs($scenario['riderUser']);

        $this->patchJson("/api/rider/deliveries/{$delivery->id}/status", [
            'status' => Delivery::STATUS_REJECTED,
        ])->assertUnprocessable();
        $this->patchJson("/api/rider/deliveries/{$delivery->id}/status", [
            'status' => Delivery::STATUS_REJECTED,
            'reason' => 'Vehicle issue.',
        ])->assertOk()->assertJsonPath('data.status', Delivery::STATUS_REJECTED);

        $this->assertSame(Rider::AVAILABILITY_AVAILABLE, $scenario['rider']->fresh()->availability);
        Sanctum::actingAs($scenario['admin']);
        $this->patchJson("/api/admin/deliveries/{$delivery->id}/reassign", [
            'rider_id' => $replacement['rider']->id,
            'reason' => 'Original rider declined.',
        ])->assertOk()->assertJsonPath('data.status', Delivery::STATUS_ASSIGNED)
            ->assertJsonPath('data.rider.id', $replacement['rider']->id);

        $this->assertSame(Rider::AVAILABILITY_BUSY, $replacement['rider']->fresh()->availability);
        $this->assertDatabaseHas('delivery_status_histories', [
            'delivery_id' => $delivery->id,
            'from_status' => Delivery::STATUS_REJECTED,
            'to_status' => Delivery::STATUS_ASSIGNED,
            'from_rider_id' => $scenario['rider']->id,
            'to_rider_id' => $replacement['rider']->id,
            'actor_id' => $scenario['admin']->id,
        ]);
    }

    public function test_admin_can_cancel_before_pickup_and_reassign_but_not_after_pickup(): void
    {
        $scenario = $this->scenario();
        $replacement = $this->rider();
        $delivery = $this->assign($scenario);
        Sanctum::actingAs($scenario['admin']);

        $this->patchJson("/api/admin/deliveries/{$delivery->id}/cancel", ['reason' => 'Customer unavailable.'])
            ->assertOk()
            ->assertJsonPath('data.status', Delivery::STATUS_CANCELLED);
        $this->patchJson("/api/admin/deliveries/{$delivery->id}/reassign", [
            'rider_id' => $replacement['rider']->id,
        ])->assertOk()->assertJsonPath('data.status', Delivery::STATUS_ASSIGNED);

        Sanctum::actingAs($replacement['user']);
        $this->patchJson("/api/rider/deliveries/{$delivery->id}/status", ['status' => Delivery::STATUS_ACCEPTED])->assertOk();
        $this->patchJson("/api/rider/deliveries/{$delivery->id}/status", ['status' => Delivery::STATUS_PICKED_UP])->assertOk();

        Sanctum::actingAs($scenario['admin']);
        $this->patchJson("/api/admin/deliveries/{$delivery->id}/cancel")->assertConflict();
        $this->patchJson("/api/admin/deliveries/{$delivery->id}/reassign", [
            'rider_id' => $scenario['rider']->id,
        ])->assertConflict();
    }

    public function test_active_delivery_prevents_rider_from_going_offline_or_being_suspended(): void
    {
        $scenario = $this->scenario();
        $this->assign($scenario);
        Sanctum::actingAs($scenario['riderUser']);

        $this->patchJson('/api/rider/availability', ['availability' => Rider::AVAILABILITY_OFFLINE])
            ->assertConflict();
        $this->assertSame(Rider::AVAILABILITY_BUSY, $scenario['rider']->fresh()->availability);

        Sanctum::actingAs($scenario['admin']);
        $this->patchJson('/api/admin/riders/'.$scenario['rider']->id.'/suspend')
            ->assertConflict()
            ->assertJsonPath('message', 'Reassign or finish the active delivery before suspending this rider.');
        $this->assertSame(Rider::STATUS_APPROVED, $scenario['rider']->fresh()->status);
        $this->assertSame(User::ROLE_DELIVERY_RIDER, $scenario['riderUser']->fresh()->role);
    }

    public function test_customer_cannot_access_admin_delivery_management_and_unavailable_rider_cannot_be_assigned(): void
    {
        $scenario = $this->scenario();
        Sanctum::actingAs($scenario['customer']);
        $this->getJson('/api/admin/deliveries')->assertForbidden();

        $scenario['rider']->update(['availability' => Rider::AVAILABILITY_OFFLINE]);
        Sanctum::actingAs($scenario['admin']);
        $this->postJson('/api/admin/orders/'.$scenario['order']->id.'/delivery', [
            'rider_id' => $scenario['rider']->id,
        ])->assertUnprocessable();
        $this->assertDatabaseCount('deliveries', 0);
    }

    public function test_delivery_is_visible_only_to_its_customer_and_assigned_rider(): void
    {
        $scenario = $this->scenario();
        $otherCustomer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        $otherRider = $this->rider();
        $delivery = $this->assign($scenario);

        Sanctum::actingAs($otherCustomer);
        $this->getJson('/api/orders/'.$scenario['order']->id)->assertNotFound();
        Sanctum::actingAs($otherRider['user']);
        $this->patchJson("/api/rider/deliveries/{$delivery->id}/status", [
            'status' => Delivery::STATUS_ACCEPTED,
        ])->assertNotFound();
    }

    private function assign(array $scenario): Delivery
    {
        Sanctum::actingAs($scenario['admin']);
        $id = $this->postJson('/api/admin/orders/'.$scenario['order']->id.'/delivery', [
            'rider_id' => $scenario['rider']->id,
        ])->assertCreated()->json('data.id');

        return Delivery::query()->findOrFail($id);
    }

    private function scenario(
        string $orderStatus = 'completed',
        string $itemStatus = 'completed',
        ?string $paymentStatus = Payment::STATUS_SUCCESSFUL,
    ): array {
        $admin = User::factory()->create(['role' => User::ROLE_ADMINISTRATOR]);
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        $merchantUser = User::factory()->create(['role' => User::ROLE_MERCHANT]);
        $merchant = $merchantUser->merchant()->create([
            'business_name' => 'Delivery Test Merchant',
            'status' => 'approved',
        ]);
        $shop = $merchant->shops()->create([
            'name' => 'Delivery Test Shop',
            'status' => 'approved',
        ]);
        $product = $shop->products()->create([
            'name' => 'Delivery Test Product',
            'price_cents' => 25000,
            'stock' => 10,
            'is_available' => true,
            'status' => 'approved',
        ]);
        $order = $customer->orders()->create([
            'status' => $orderStatus,
            'subtotal_cents' => 25000,
            'total_cents' => 25000,
            'delivery_name' => 'Delivery Test Customer',
            'delivery_phone' => '0712345678',
            'delivery_address' => '12 Test Road',
            'delivery_city' => 'Nairobi',
        ]);
        $merchantOrder = $order->merchantOrders()->create([
            'merchant_id' => $merchant->id,
            'status' => $orderStatus,
            'subtotal_cents' => 25000,
        ]);
        $item = $order->items()->create([
            'product_id' => $product->id,
            'merchant_order_id' => $merchantOrder->id,
            'shop_id' => $shop->id,
            'merchant_id' => $merchant->id,
            'product_name' => $product->name,
            'quantity' => 1,
            'unit_price_cents' => 25000,
            'line_total_cents' => 25000,
            'status' => $itemStatus,
        ]);

        if ($paymentStatus !== null) {
            $order->payments()->create([
                'user_id' => $customer->id,
                'provider' => 'mpesa',
                'amount_cents' => 25000,
                'currency' => 'KES',
                'phone' => '254712345678',
                'status' => $paymentStatus,
                'idempotency_key' => (string) Str::uuid(),
            ]);
        }

        $rider = $this->rider();

        return compact('admin', 'customer', 'merchant', 'merchantOrder', 'order', 'item', 'product') + [
            'rider' => $rider['rider'],
            'riderUser' => $rider['user'],
        ];
    }

    private function attachPaymentObligations(array $scenario, array $statuses): void
    {
        $merchantOrders = [$scenario['merchantOrder']];

        for ($index = 1; $index < count($statuses); $index++) {
            $merchantUser = User::factory()->create(['role' => User::ROLE_MERCHANT]);
            $merchant = $merchantUser->merchant()->create([
                'business_name' => 'Split Delivery Merchant '.$index,
                'status' => 'approved',
            ]);
            $merchantOrders[] = $scenario['order']->merchantOrders()->create([
                'merchant_id' => $merchant->id,
                'status' => 'completed',
                'subtotal_cents' => 25000,
            ]);
        }

        foreach ($statuses as $index => $status) {
            $merchantOrder = $merchantOrders[$index];
            $merchantOrder->paymentObligation()->create([
                'order_id' => $scenario['order']->id,
                'payee_merchant_id' => $merchantOrder->merchant_id,
                'kind' => PaymentObligation::KIND_MERCHANT_ORDER,
                'amount_cents' => 25000,
                'calculation_base_cents' => 25000,
                'currency' => 'KES',
                'status' => $status,
                'idempotency_key' => (string) Str::uuid(),
            ]);
        }
    }

    private function rider(): array
    {
        $user = User::factory()->create(['role' => User::ROLE_DELIVERY_RIDER]);
        $rider = $user->rider()->create([
            'full_name' => $user->name,
            'phone' => '0712345678',
            'vehicle_type' => 'motorcycle',
            'status' => Rider::STATUS_APPROVED,
            'availability' => Rider::AVAILABILITY_AVAILABLE,
        ]);

        return compact('user', 'rider');
    }
}
