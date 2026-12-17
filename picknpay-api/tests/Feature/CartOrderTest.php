<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Rider;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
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

    public function test_fractional_unit_prices_and_multiple_quantities_keep_exact_cent_totals_without_discounts(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        [$firstProduct] = $this->catalogFixture();
        $firstProduct->update(['price_cents' => 1250]);
        $secondProduct = $firstProduct->shop->products()->create([
            'name' => 'Quarter KSh Product',
            'price_cents' => 375,
            'stock' => 5,
            'is_available' => true,
            'status' => 'approved',
        ]);
        Sanctum::actingAs($customer);

        $this->postJson('/api/cart/items', ['product_id' => $firstProduct->id, 'quantity' => 2])->assertOk();
        $this->postJson('/api/cart/items', ['product_id' => $secondProduct->id, 'quantity' => 4])->assertOk();
        $this->getJson('/api/cart')
            ->assertOk()
            ->assertJsonPath('data.items.0.line_total_cents', 2500)
            ->assertJsonPath('data.items.1.line_total_cents', 1500)
            ->assertJsonPath('data.subtotal_cents', 4000)
            ->assertJsonPath('data.total_cents', 4000);

        $checkout = $this->postJson('/api/cart/checkout', $this->deliveryPayload())
            ->assertCreated()
            ->assertJsonPath('data.subtotal_cents', 4000)
            ->assertJsonPath('data.total_cents', 4000)
            ->assertJsonPath('data.merchant_orders.0.subtotal_cents', 4000)
            ->assertJsonPath('data.payment_obligations.0.amount_cents', 4000);

        $this->assertDatabaseHas('order_items', [
            'order_id' => $checkout->json('data.id'),
            'product_id' => $firstProduct->id,
            'unit_price_cents' => 1250,
            'quantity' => 2,
            'line_total_cents' => 2500,
        ]);
    }

    public function test_checkout_rejects_fractional_merchant_obligations_before_creating_an_order(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        [$firstProduct] = $this->catalogFixture();
        $firstProduct->update(['price_cents' => 1250]);
        $secondMerchantUser = User::factory()->create(['role' => User::ROLE_MERCHANT]);
        $secondMerchant = $secondMerchantUser->merchant()->create([
            'business_name' => 'Fractional Checkout Merchant',
            'status' => 'approved',
        ]);
        $secondProduct = $secondMerchant->shops()->create([
            'name' => 'Fractional Checkout Shop',
            'status' => 'approved',
        ])->products()->create([
            'name' => 'Second Fractional Product',
            'price_cents' => 1250,
            'stock' => 5,
            'is_available' => true,
            'status' => 'approved',
        ]);
        Sanctum::actingAs($customer);

        $this->postJson('/api/cart/items', ['product_id' => $firstProduct->id, 'quantity' => 1])->assertOk();
        $this->postJson('/api/cart/items', ['product_id' => $secondProduct->id, 'quantity' => 1])->assertOk();
        $response = $this->postJson('/api/cart/checkout', $this->deliveryPayload())
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Each merchant subtotal must be a whole KSh amount for manual M-PESA. No rounding is applied. Adjust the cart quantities and try again.');

        $this->assertSame(0, Order::query()->where('user_id', $customer->id)->count());
        $this->assertSame(2, $customer->cart->items()->count());
        $this->assertSame(5, $firstProduct->fresh()->stock);
        $this->assertSame(5, $secondProduct->fresh()->stock);
    }

    public function test_cart_rejects_a_line_total_that_cannot_be_represented_exactly(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        [$product] = $this->catalogFixture();
        $product->update(['price_cents' => 9007199254740991]);
        Sanctum::actingAs($customer);

        $this->postJson('/api/cart/items', ['product_id' => $product->id, 'quantity' => 2])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'This cart item exceeds the supported exact KSh amount. Reduce its quantity or contact the merchant.');

        $this->assertSame(0, $customer->cart?->items()->count() ?? 0);
        $this->assertSame(5, $product->fresh()->stock);
    }

    public function test_merchant_cannot_create_a_product_price_above_the_exact_client_range(): void
    {
        [$product, $merchant] = $this->catalogFixture();
        Sanctum::actingAs($merchant->user);

        $this->postJson("/api/merchant/shops/{$product->shop_id}/products", [
            'name' => 'Unsafe Price Product',
            'price_cents' => 9007199254740992,
            'stock' => 1,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('price_cents');

        $this->assertDatabaseMissing('products', [
            'shop_id' => $product->shop_id,
            'name' => 'Unsafe Price Product',
        ]);
    }

    public function test_customer_can_record_an_optional_available_rider_preference_without_assigning_delivery(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        $riderUser = User::factory()->create(['role' => User::ROLE_DELIVERY_RIDER]);
        $rider = $riderUser->rider()->create([
            'full_name' => 'Available Test Rider',
            'phone' => '0712345678',
            'vehicle_type' => 'motorcycle',
            'status' => Rider::STATUS_APPROVED,
            'availability' => Rider::AVAILABILITY_AVAILABLE,
        ]);
        [$product] = $this->catalogFixture();
        Sanctum::actingAs($customer);

        $this->getJson('/api/delivery/available-riders')
            ->assertOk()
            ->assertJsonFragment(['id' => $rider->id, 'full_name' => 'Available Test Rider', 'vehicle_type' => 'motorcycle'])
            ->assertJsonMissing(['phone' => '0712345678']);
        $this->postJson('/api/cart/items', ['product_id' => $product->id, 'quantity' => 1])->assertOk();

        $orderId = $this->postJson('/api/cart/checkout', [
            ...$this->deliveryPayload(),
            'preferred_rider_id' => $rider->id,
        ])->assertCreated()
            ->assertJsonPath('data.preferred_rider.id', $rider->id)
            ->assertJsonMissing(['phone' => '0712345678'])
            ->json('data.id');

        $this->assertDatabaseHas('orders', [
            'id' => $orderId,
            'preferred_rider_id' => $rider->id,
        ]);
        $this->assertDatabaseMissing('deliveries', ['order_id' => $orderId]);
        $this->assertSame(Rider::AVAILABILITY_AVAILABLE, $rider->fresh()->availability);
    }

    public function test_checkout_rechecks_selected_rider_availability_and_keeps_cart_when_stale(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        $riderUser = User::factory()->create(['role' => User::ROLE_DELIVERY_RIDER]);
        $rider = $riderUser->rider()->create([
            'full_name' => 'Offline Test Rider',
            'phone' => '0712345678',
            'vehicle_type' => 'motorcycle',
            'status' => Rider::STATUS_APPROVED,
            'availability' => Rider::AVAILABILITY_OFFLINE,
        ]);
        [$product] = $this->catalogFixture();
        Sanctum::actingAs($customer);
        $this->postJson('/api/cart/items', ['product_id' => $product->id, 'quantity' => 1])->assertOk();

        $this->postJson('/api/cart/checkout', [
            ...$this->deliveryPayload(),
            'preferred_rider_id' => $rider->id,
        ])->assertConflict();

        $this->assertDatabaseMissing('orders', ['user_id' => $customer->id]);
        $this->assertSame(5, $product->fresh()->stock);
        $this->assertSame(1, $customer->cart->items()->count());
    }

    public function test_checkout_splits_items_and_creates_one_payment_obligation_per_merchant(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        [$firstProduct] = $this->catalogFixture();
        $secondMerchantUser = User::factory()->create(['role' => User::ROLE_MERCHANT]);
        $secondMerchant = $secondMerchantUser->merchant()->create([
            'business_name' => 'Second Checkout Merchant',
            'status' => 'approved',
        ]);
        $secondShop = $secondMerchant->shops()->create([
            'name' => 'Second Checkout Shop',
            'status' => 'approved',
        ]);
        $secondProduct = $secondShop->products()->create([
            'name' => 'Second Checkout Product',
            'price_cents' => 2500,
            'stock' => 5,
            'is_available' => true,
            'status' => 'approved',
        ]);
        Sanctum::actingAs($customer);

        $this->postJson('/api/cart/items', ['product_id' => $firstProduct->id, 'quantity' => 1])->assertOk();
        $this->postJson('/api/cart/items', ['product_id' => $secondProduct->id, 'quantity' => 2])->assertOk();

        $checkout = $this->postJson('/api/cart/checkout', $this->deliveryPayload())
            ->assertCreated()
            ->assertJsonCount(2, 'data.merchant_orders')
            ->assertJsonCount(2, 'data.payment_obligations');

        $orderId = $checkout->json('data.id');
        $this->assertSame(6000, $checkout->json('data.total_cents'));
        $this->assertSame(2, DB::table('merchant_orders')->where('order_id', $orderId)->count());
        $this->assertSame(2, DB::table('payment_obligations')->where('order_id', $orderId)->count());
        $this->assertDatabaseMissing('payment_obligations', [
            'order_id' => $orderId,
            'kind' => 'service_fee',
        ]);
        $this->assertDatabaseHas('order_items', [
            'order_id' => $orderId,
            'product_id' => $firstProduct->id,
            'merchant_id' => $firstProduct->shop->merchant_id,
        ]);
        $this->assertDatabaseHas('order_items', [
            'order_id' => $orderId,
            'product_id' => $secondProduct->id,
            'merchant_id' => $secondMerchant->id,
        ]);

        $this->assertSame(
            0,
            DB::table('order_items')
                ->where('order_id', $orderId)
                ->whereNull('merchant_order_id')
                ->count()
        );
    }

    public function test_customer_order_search_matches_parent_and_merchant_ids_without_leaking_other_customers(): void
    {
        $firstCustomer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        $secondCustomer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        [$firstProduct] = $this->catalogFixture();
        $secondMerchant = User::factory()->create(['role' => User::ROLE_MERCHANT])->merchant()->create([
            'business_name' => 'Order Search Merchant Two',
            'status' => 'approved',
        ]);
        $secondProduct = $secondMerchant->shops()->create([
            'name' => 'Order Search Shop Two',
            'status' => 'approved',
        ])->products()->create([
            'name' => 'Order Search Product Two',
            'price_cents' => 2500,
            'stock' => 5,
            'is_available' => true,
            'status' => 'approved',
        ]);

        Sanctum::actingAs($firstCustomer);
        $this->postJson('/api/cart/items', ['product_id' => $firstProduct->id, 'quantity' => 1])->assertOk();
        $this->postJson('/api/cart/items', ['product_id' => $secondProduct->id, 'quantity' => 1])->assertOk();
        $firstOrderId = $this->postJson('/api/cart/checkout', $this->deliveryPayload())
            ->assertCreated()
            ->json('data.id');
        $firstOrder = Order::query()->with('merchantOrders')->findOrFail($firstOrderId);
        $distinctMerchantOrder = $firstOrder->merchantOrders->first(
            fn ($merchantOrder): bool => (int) $merchantOrder->id !== (int) $firstOrder->id
        );
        $this->assertNotNull($distinctMerchantOrder);

        Sanctum::actingAs($secondCustomer);
        $this->postJson('/api/cart/items', ['product_id' => $firstProduct->id, 'quantity' => 1])->assertOk();
        $this->postJson('/api/cart/items', ['product_id' => $secondProduct->id, 'quantity' => 1])->assertOk();
        $secondOrderId = $this->postJson('/api/cart/checkout', $this->deliveryPayload())
            ->assertCreated()
            ->json('data.id');
        $secondOrder = Order::query()->with('merchantOrders')->findOrFail($secondOrderId);
        $otherCustomerMerchantOrder = $secondOrder->merchantOrders->first(
            fn ($merchantOrder): bool => (int) $merchantOrder->id !== (int) $firstOrder->id
        );
        $this->assertNotNull($otherCustomerMerchantOrder);

        Sanctum::actingAs($firstCustomer);
        $this->getJson('/api/orders?search='.$firstOrder->id)
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $firstOrder->id);
        $this->getJson('/api/orders?search=%23'.$distinctMerchantOrder->id)
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $firstOrder->id)
            ->assertJsonPath('data.0.merchant_orders.0.id', $firstOrder->merchantOrders[0]->id);
        $this->getJson('/api/orders?search='.$otherCustomerMerchantOrder->id)
            ->assertOk()
            ->assertJsonCount(0, 'data');
    }

    public function test_merchant_order_search_matches_both_ids_but_stays_within_merchant_scope(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        [$firstProduct, $firstMerchant] = $this->catalogFixture();
        $secondMerchantUser = User::factory()->create(['role' => User::ROLE_MERCHANT]);
        $secondMerchant = $secondMerchantUser->merchant()->create([
            'business_name' => 'Scoped Order Search Merchant',
            'status' => 'approved',
        ]);
        $secondProduct = $secondMerchant->shops()->create([
            'name' => 'Scoped Order Search Shop',
            'status' => 'approved',
        ])->products()->create([
            'name' => 'Scoped Order Search Product',
            'price_cents' => 2500,
            'stock' => 5,
            'is_available' => true,
            'status' => 'approved',
        ]);
        Sanctum::actingAs($customer);
        $this->postJson('/api/cart/items', ['product_id' => $firstProduct->id, 'quantity' => 1])->assertOk();
        $this->postJson('/api/cart/items', ['product_id' => $secondProduct->id, 'quantity' => 1])->assertOk();
        $order = $this->postJson('/api/cart/checkout', $this->deliveryPayload())
            ->assertCreated()
            ->json('data');
        $merchantOrders = collect($order['merchant_orders']);
        $firstMerchantOrder = $merchantOrders->first(fn (array $row): bool => (int) $row['merchant_id'] === (int) $firstMerchant->id);
        $secondMerchantOrder = $merchantOrders->first(fn (array $row): bool => (int) $row['merchant_id'] === (int) $secondMerchant->id);
        $this->assertNotNull($firstMerchantOrder);
        $this->assertNotNull($secondMerchantOrder);
        $this->assertNotSame((int) $order['id'], (int) $secondMerchantOrder['id']);

        Sanctum::actingAs($firstMerchant->user);
        $this->getJson('/api/merchant/orders?search='.$order['id'])
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $firstMerchantOrder['id'])
            ->assertJsonPath('data.0.order_id', $order['id']);
        $this->getJson('/api/merchant/orders?search='.$secondMerchantOrder['id'])
            ->assertOk()
            ->assertJsonCount(0, 'data');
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

    public function test_customer_can_cancel_a_completed_order_before_delivery_but_cannot_cancel_another_customers_order(): void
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
            ->assertOk()
            ->assertJsonPath('data.status', 'cancelled');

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
