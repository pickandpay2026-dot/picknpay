<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CartOrderTest extends TestCase
{
    use DatabaseTransactions;

    public function test_customer_can_manage_only_their_cart(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        $other = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        [$product] = $this->catalogFixture();

        Sanctum::actingAs($customer);
        $this->postJson('/api/cart/items', ['product_id' => $product->id, 'quantity' => 2])
            ->assertOk();
        $itemId = $this->getJson('/api/cart')->json('data.items.0.id');

        $this->patchJson("/api/cart/items/{$itemId}", ['quantity' => 3])
            ->assertOk()
            ->assertJsonPath('data.items.0.quantity', 3);

        Sanctum::actingAs($other);
        $this->patchJson("/api/cart/items/{$itemId}", ['quantity' => 1])
            ->assertNotFound();
    }

    public function test_cart_rejects_unavailable_out_of_stock_and_invalid_quantities(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        [$product] = $this->catalogFixture();
        Sanctum::actingAs($customer);

        $this->postJson('/api/cart/items', ['product_id' => $product->id, 'quantity' => 0])
            ->assertUnprocessable();
        $this->postJson('/api/cart/items', ['product_id' => $product->id, 'quantity' => 999])
            ->assertUnprocessable();

        $product->update(['is_available' => false]);
        $this->postJson('/api/cart/items', ['product_id' => $product->id, 'quantity' => 1])
            ->assertConflict();
    }

    public function test_checkout_is_authoritative_creates_snapshots_and_clears_cart(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        [$product] = $this->catalogFixture();
        Sanctum::actingAs($customer);

        $this->postJson('/api/cart/items', ['product_id' => $product->id, 'quantity' => 2])
            ->assertOk();

        $response = $this->postJson('/api/cart/checkout', $this->deliveryPayload())
            ->assertCreated();

        $orderId = $response->json('data.id');
        $this->assertDatabaseHas('order_items', [
            'order_id' => $orderId,
            'product_id' => $product->id,
            'product_name' => $product->name,
            'unit_price_cents' => $product->price_cents,
            'quantity' => 2,
        ]);
        $this->assertSame(3, $product->fresh()->stock);
        $this->getJson('/api/cart')
            ->assertJsonPath('data.items', []);

        $product->update(['name' => 'Edited After Purchase']);
        $this->getJson("/api/orders/{$orderId}")
            ->assertOk()
            ->assertJsonFragment(['product_name' => 'Verification Product']);
    }

    public function test_failed_checkout_keeps_cart_and_stock_unchanged(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        [$product] = $this->catalogFixture();
        Sanctum::actingAs($customer);

        $this->postJson('/api/cart/items', ['product_id' => $product->id, 'quantity' => 1])
            ->assertOk();
        $product->update(['stock' => 0]);

        $this->postJson('/api/cart/checkout', $this->deliveryPayload())
            ->assertConflict();
        $this->assertDatabaseHas('cart_items', [
            'product_id' => $product->id,
            'quantity' => 1,
        ]);
        $this->assertDatabaseMissing('orders', ['user_id' => $customer->id]);
        $this->assertSame(0, $product->fresh()->stock);
    }

    public function test_competing_carts_cannot_oversell_the_last_stock_unit(): void
    {
        $firstCustomer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        $secondCustomer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        [$product] = $this->catalogFixture();
        $product->update(['stock' => 1]);

        Sanctum::actingAs($firstCustomer);
        $this->postJson('/api/cart/items', ['product_id' => $product->id, 'quantity' => 1])->assertOk();
        Sanctum::actingAs($secondCustomer);
        $this->postJson('/api/cart/items', ['product_id' => $product->id, 'quantity' => 1])->assertOk();

        Sanctum::actingAs($firstCustomer);
        $this->postJson('/api/cart/checkout', $this->deliveryPayload())->assertCreated();
        Sanctum::actingAs($secondCustomer);
        $this->postJson('/api/cart/checkout', $this->deliveryPayload())->assertConflict();

        $this->assertSame(0, $product->fresh()->stock);
        $this->assertSame(1, Order::query()
            ->join('order_items as items', 'orders.id', '=', 'items.order_id')
            ->where('items.product_id', $product->id)
            ->count());
        $this->assertDatabaseHas('cart_items', [
            'cart_id' => $secondCustomer->cart()->firstOrFail()->id,
            'product_id' => $product->id,
            'quantity' => 1,
        ]);
    }

    public function test_customer_cannot_view_another_customers_order(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        $other = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        [$product] = $this->catalogFixture();

        Sanctum::actingAs($customer);
        $this->postJson('/api/cart/items', ['product_id' => $product->id, 'quantity' => 1])->assertOk();
        $orderId = $this->postJson('/api/cart/checkout', $this->deliveryPayload())->assertCreated()->json('data.id');

        Sanctum::actingAs($other);
        $this->getJson("/api/orders/{$orderId}")->assertNotFound();
    }

    public function test_merchant_can_only_update_owned_order_items(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        [$product, $merchant] = $this->catalogFixture();
        Sanctum::actingAs($customer);
        $this->postJson('/api/cart/items', ['product_id' => $product->id, 'quantity' => 1])->assertOk();
        $orderId = $this->postJson('/api/cart/checkout', $this->deliveryPayload())->assertCreated()->json('data.id');

        $item = Order::findOrFail($orderId)->items()->firstOrFail();
        Sanctum::actingAs($merchant->user);
        $this->patchJson("/api/merchant/order-items/{$item->id}/status", ['status' => 'confirmed'])
            ->assertOk();

        $otherMerchantUser = User::factory()->create(['role' => User::ROLE_MERCHANT]);
        $otherMerchant = $otherMerchantUser->merchant()->create([
            'business_name' => 'Other Merchant',
            'status' => 'approved',
        ]);
        Sanctum::actingAs($otherMerchantUser);
        $this->patchJson("/api/merchant/order-items/{$item->id}/status", ['status' => 'cancelled'])
            ->assertNotFound();
    }

    public function test_checkout_requires_valid_delivery_details_and_persists_them(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        [$product] = $this->catalogFixture();
        Sanctum::actingAs($customer);

        $this->postJson('/api/cart/items', ['product_id' => $product->id, 'quantity' => 1])->assertOk();

        $this->postJson('/api/cart/checkout', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'delivery_name',
                'delivery_phone',
                'delivery_address',
                'delivery_city',
            ]);

        $response = $this->postJson('/api/cart/checkout', $this->deliveryPayload())
            ->assertCreated();

        $this->assertDatabaseHas('orders', [
            'id' => $response->json('data.id'),
            'delivery_name' => 'Verification Customer',
            'delivery_phone' => '+254700000000',
            'delivery_address' => '12 Test Street',
            'delivery_city' => 'Nairobi',
        ]);
        $this->postJson('/api/cart/checkout', $this->deliveryPayload())
            ->assertUnprocessable();
    }

    public function test_customer_can_cancel_pending_order_and_stock_is_restored(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        [$product] = $this->catalogFixture();
        Sanctum::actingAs($customer);

        $this->postJson('/api/cart/items', ['product_id' => $product->id, 'quantity' => 2])->assertOk();
        $orderId = $this->postJson('/api/cart/checkout', $this->deliveryPayload())->assertCreated()->json('data.id');

        $this->postJson("/api/orders/{$orderId}/cancel")
            ->assertOk()
            ->assertJsonPath('data.status', 'cancelled');

        $this->assertSame(5, $product->fresh()->stock);
        $this->assertDatabaseHas('order_items', [
            'order_id' => $orderId,
            'status' => 'cancelled',
        ]);

        $this->postJson("/api/orders/{$orderId}/cancel")
            ->assertUnprocessable();
    }

    public function test_customer_cannot_cancel_completed_order_and_cannot_cancel_another_customer_order(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        $other = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        [$product, $merchant] = $this->catalogFixture();
        Sanctum::actingAs($customer);

        $this->postJson('/api/cart/items', ['product_id' => $product->id, 'quantity' => 1])->assertOk();
        $orderId = $this->postJson('/api/cart/checkout', $this->deliveryPayload())->assertCreated()->json('data.id');

        $item = Order::findOrFail($orderId)->items()->firstOrFail();
        Sanctum::actingAs($merchant->user);
        $this->patchJson("/api/merchant/order-items/{$item->id}/status", ['status' => 'confirmed'])->assertOk();
        $this->patchJson("/api/merchant/order-items/{$item->id}/status", ['status' => 'completed'])->assertOk();

        Sanctum::actingAs($customer);
        $this->postJson("/api/orders/{$orderId}/cancel")
            ->assertUnprocessable();

        Sanctum::actingAs($other);
        $this->postJson("/api/orders/{$orderId}/cancel")
            ->assertNotFound();
    }

    public function test_merchant_cancellation_restocks_stock_and_rejects_invalid_transitions(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        [$product, $merchant] = $this->catalogFixture();
        Sanctum::actingAs($customer);

        $this->postJson('/api/cart/items', ['product_id' => $product->id, 'quantity' => 2])->assertOk();
        $orderId = $this->postJson('/api/cart/checkout', $this->deliveryPayload())->assertCreated()->json('data.id');
        $item = Order::findOrFail($orderId)->items()->firstOrFail();

        Sanctum::actingAs($merchant->user);
        $this->patchJson("/api/merchant/order-items/{$item->id}/status", ['status' => 'completed'])
            ->assertUnprocessable();
        $this->patchJson("/api/merchant/order-items/{$item->id}/status", ['status' => 'cancelled'])
            ->assertOk();

        $this->assertSame(5, $product->fresh()->stock);
    }

    private function deliveryPayload(): array
    {
        return [
            'delivery_name' => 'Verification Customer',
            'delivery_phone' => '+254700000000',
            'delivery_address' => '12 Test Street',
            'delivery_city' => 'Nairobi',
            'delivery_notes' => 'Call before arrival',
        ];
    }

    private function catalogFixture(): array
    {
        $merchantUser = User::factory()->create(['role' => User::ROLE_MERCHANT]);
        $merchant = $merchantUser->merchant()->create([
            'business_name' => 'Verification Market',
            'status' => 'approved',
        ]);
        $shop = $merchant->shops()->create([
            'name' => 'Verification Shop',
            'status' => 'approved',
        ]);
        $product = $shop->products()->create([
            'name' => 'Verification Product',
            'price_cents' => 1000,
            'stock' => 5,
            'is_available' => true,
            'status' => 'approved',
        ]);

        return [$product, $merchant];
    }
}
