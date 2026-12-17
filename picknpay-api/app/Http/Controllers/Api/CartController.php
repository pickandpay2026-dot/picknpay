<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Delivery;
use App\Models\MerchantPaymentDestination;
use App\Models\PaymentObligation;
use App\Models\Product;
use App\Models\Rider;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CartController extends Controller
{
    private const MAX_SAFE_CENTS = 9007199254740991;

    public function index(Request $request): JsonResponse
    {
        $cart = $this->cartFor($request);

        return $this->cartPayload($cart);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'quantity' => ['sometimes', 'integer', 'min:1', 'max:1000000'],
        ]);

        $product = $this->publicProduct((int) $validated['product_id']);
        if (! $product) {
            return response()->json(['message' => 'This product is unavailable.'], 409);
        }

        $quantity = (int) ($validated['quantity'] ?? 1);
        if ($quantity > $product->stock) {
            return response()->json(['message' => 'Requested quantity exceeds available stock.'], 422);
        }
        $this->lineTotalCents($product, $quantity);

        $cart = $this->cartFor($request);
        $item = CartItem::query()
            ->where('cart_id', $cart->id)
            ->where('product_id', $product->id)
            ->first();
        $nextQuantity = $item ? $item->quantity + $quantity : $quantity;

        if ($nextQuantity > $product->stock) {
            return response()->json(['message' => 'Cart quantity exceeds available stock.'], 422);
        }
        $this->lineTotalCents($product, $nextQuantity);

        if ($item) {
            $item->update(['quantity' => $nextQuantity]);
        } else {
            $cart->items()->create([
                'product_id' => $product->id,
                'quantity' => $quantity,
            ]);
        }

        return $this->cartPayload($cart->fresh('items.product.shop.merchant'));
    }

    public function update(Request $request, CartItem $item): JsonResponse
    {
        $cart = $this->cartFor($request);
        if ((int) $item->cart_id !== (int) $cart->id) {
            abort(404);
        }

        $validated = $request->validate([
            'quantity' => ['required', 'integer', 'min:1', 'max:1000000'],
        ]);
        $product = $this->publicProduct((int) $item->product_id);
        if (! $product) {
            return response()->json(['message' => 'This product is unavailable.'], 409);
        }
        if ((int) $validated['quantity'] > $product->stock) {
            return response()->json(['message' => 'Requested quantity exceeds available stock.'], 422);
        }
        $this->lineTotalCents($product, (int) $validated['quantity']);

        $item->update(['quantity' => (int) $validated['quantity']]);

        return $this->cartPayload($cart->fresh('items.product.shop.merchant'));
    }

    public function destroy(Request $request, CartItem $item): JsonResponse
    {
        $cart = $this->cartFor($request);
        if ((int) $item->cart_id !== (int) $cart->id) {
            abort(404);
        }

        $item->delete();

        return $this->cartPayload($cart->fresh('items.product.shop.merchant'));
    }

    public function clear(Request $request): JsonResponse
    {
        $cart = $this->cartFor($request);
        $cart->items()->delete();

        return $this->cartPayload($cart->fresh('items.product'));
    }

    public function checkout(Request $request): JsonResponse
    {
        $cart = $this->cartFor($request);
        $validated = $request->validate([
            'delivery_name' => ['required', 'string', 'max:120'],
            'delivery_phone' => ['required', 'string', 'max:32'],
            'delivery_address' => ['required', 'string', 'max:255'],
            'delivery_city' => ['required', 'string', 'max:100'],
            'delivery_notes' => ['sometimes', 'nullable', 'string', 'max:1000'],
            'preferred_rider_id' => ['sometimes', 'nullable', 'integer', 'exists:riders,id'],
        ]);

        $order = DB::transaction(function () use ($cart, $validated) {
            $preferredRider = null;
            if (! empty($validated['preferred_rider_id'])) {
                $preferredRider = Rider::query()
                    ->with('user')
                    ->whereKey($validated['preferred_rider_id'])
                    ->lockForUpdate()
                    ->firstOrFail();
                if ($preferredRider->status !== Rider::STATUS_APPROVED
                    || $preferredRider->availability !== Rider::AVAILABILITY_AVAILABLE
                    || ! $preferredRider->user?->isDeliveryRider()
                    || $preferredRider->user?->account_status !== 'active'
                    || $preferredRider->deliveries()->whereIn('status', Delivery::ACTIVE_STATUSES)->exists()) {
                    abort(409, 'This rider is no longer available. Choose another rider or leave rider preference blank.');
                }
            }

            $items = CartItem::query()
                ->where('cart_id', $cart->id)
                ->with('product.shop.merchant')
                ->lockForUpdate()
                ->get();

            if ($items->isEmpty()) {
                abort(422, 'Your cart is empty.');
            }

            $subtotal = 0;
            $snapshots = [];

            foreach ($items as $item) {
                $product = Product::query()
                    ->with('shop.merchant')
                    ->whereKey($item->product_id)
                    ->lockForUpdate()
                    ->first();

                if (! $product
                    || $product->status !== 'approved'
                    || ! $product->is_available
                    || $product->stock < $item->quantity
                    || $product->shop?->status !== 'approved'
                    || $product->shop?->merchant?->status !== 'approved') {
                    abort(409, 'A cart item is no longer available.');
                }

                $lineTotal = $this->lineTotalCents($product, (int) $item->quantity);
                $subtotal = $this->addCents($subtotal, $lineTotal);
                $snapshots[] = [
                    'product_id' => $product->id,
                    'shop_id' => $product->shop_id,
                    'merchant_id' => $product->shop->merchant_id,
                    'product_name' => $product->name,
                    'category' => $product->category,
                    'quantity' => $item->quantity,
                    'unit_price_cents' => $product->price_cents,
                    'line_total_cents' => $lineTotal,
                    'status' => 'pending',
                ];
            }

            $merchantGroups = collect($snapshots)->groupBy('merchant_id', true);
            $merchantSubtotals = [];
            foreach ($merchantGroups as $merchantId => $merchantItems) {
                $merchantSubtotal = $merchantItems->reduce(
                    fn (int $sum, array $snapshot): int => $this->addCents($sum, (int) $snapshot['line_total_cents']),
                    0
                );
                if ($merchantSubtotal > 0 && $merchantSubtotal % 100 !== 0) {
                    abort(422, 'Each merchant subtotal must be a whole KSh amount for manual M-PESA. No rounding is applied. Adjust the cart quantities and try again.');
                }
                $merchantSubtotals[(int) $merchantId] = $merchantSubtotal;
            }

            $order = $cart->user->orders()->create([
                'status' => 'pending',
                'preferred_rider_id' => $preferredRider?->id,
                'subtotal_cents' => $subtotal,
                'total_cents' => $subtotal,
                'delivery_name' => $validated['delivery_name'],
                'delivery_phone' => $validated['delivery_phone'],
                'delivery_address' => $validated['delivery_address'],
                'delivery_city' => $validated['delivery_city'],
                'delivery_notes' => $validated['delivery_notes'] ?? null,
            ]);

            foreach ($merchantGroups as $merchantId => $merchantItems) {
                $merchantSubtotal = $merchantSubtotals[(int) $merchantId];
                $destination = MerchantPaymentDestination::query()
                    ->where('merchant_id', $merchantId)
                    ->where('status', MerchantPaymentDestination::STATUS_VERIFIED)
                    ->latest('id')
                    ->first();
                $canRouteManually = $destination
                    && in_array($destination->type, [
                        MerchantPaymentDestination::TYPE_PAYBILL,
                        MerchantPaymentDestination::TYPE_TILL,
                    ], true);
                $hasPayableAmount = $merchantSubtotal > 0;
                $wholeKshAmount = $merchantSubtotal % 100 === 0;

                $merchantOrder = $order->merchantOrders()->create([
                    'merchant_id' => (int) $merchantId,
                    'status' => 'pending',
                    'subtotal_cents' => $merchantSubtotal,
                ]);

                $merchantOrder->paymentObligation()->create([
                    'order_id' => $order->id,
                    'payee_merchant_id' => (int) $merchantId,
                    'destination_id' => $canRouteManually ? $destination->id : null,
                    'kind' => PaymentObligation::KIND_MERCHANT_ORDER,
                    'amount_cents' => $hasPayableAmount ? $merchantSubtotal : null,
                    'calculation_base_cents' => $merchantSubtotal,
                    'currency' => 'KES',
                    'status' => $canRouteManually && $hasPayableAmount && $wholeKshAmount
                        ? PaymentObligation::STATUS_UNPAID
                        : PaymentObligation::STATUS_BLOCKED,
                    'blocked_reason' => ! $hasPayableAmount
                        ? 'no_payable_amount'
                        : (! $wholeKshAmount
                            ? 'amount_not_whole_ksh'
                            : ($canRouteManually ? null : 'verified_manual_destination_unavailable')),
                    'destination_snapshot' => $canRouteManually ? $destination->routingSnapshot() : null,
                    'idempotency_key' => hash('sha256', 'merchant-order='.$merchantOrder->id.'|kind=merchant_order'),
                ]);

                foreach ($merchantItems as $index => $snapshot) {
                    $snapshots[$index]['merchant_order_id'] = $merchantOrder->id;
                }
            }

            $order->items()->createMany($snapshots);

            foreach ($items as $item) {
                $product = Product::findOrFail($item->product_id);
                $product->decrement('stock', $item->quantity);
            }

            $cart->items()->delete();

            $order->load([
                'items.product.shop',
                'merchantOrders.merchant',
                'paymentObligations',
                'preferredRider:id,full_name,vehicle_type,status,availability',
            ]);
            if ($order->preferredRider) {
                $order->setAttribute('preferred_rider', [
                    'id' => $order->preferredRider->id,
                    'full_name' => $order->preferredRider->full_name,
                    'vehicle_type' => $order->preferredRider->vehicle_type,
                ]);
                $order->unsetRelation('preferredRider');
            }

            return $order;
        });

        return response()->json([
            'message' => 'Order created.',
            'data' => $order,
        ], 201);
    }

    private function cartFor(Request $request): Cart
    {
        return Cart::query()->firstOrCreate(['user_id' => $request->user()->id]);
    }

    private function publicProduct(int $productId): ?Product
    {
        return Product::query()
            ->with('shop.merchant')
            ->whereKey($productId)
            ->where('status', 'approved')
            ->where('is_available', true)
            ->where('stock', '>', 0)
            ->whereHas('shop', function ($shop) {
                $shop->where('status', 'approved')
                    ->whereHas('merchant', fn ($merchant) => $merchant->where('status', 'approved'));
            })
            ->first();
    }

    private function cartPayload(Cart $cart): JsonResponse
    {
        $cart->loadMissing('items.product.shop.merchant');
        $subtotal = 0;
        $items = $cart->items->map(function ($item) use (&$subtotal) {
            $product = $item->product;
            $lineTotal = $product ? $this->lineTotalCents($product, (int) $item->quantity) : 0;
            $subtotal = $this->addCents($subtotal, $lineTotal);

            return [
                'id' => $item->id,
                'quantity' => (int) $item->quantity,
                'line_total_cents' => $lineTotal,
                'product' => $product,
            ];
        });

        return response()->json([
            'data' => [
                'id' => $cart->id,
                'items' => $items->values(),
                'subtotal_cents' => $subtotal,
                'total_cents' => $subtotal,
            ],
        ]);
    }

    private function lineTotalCents(Product $product, int $quantity): int
    {
        $unitPriceCents = (int) $product->price_cents;
        if ($quantity < 1 || $unitPriceCents < 0 || $unitPriceCents > intdiv(self::MAX_SAFE_CENTS, $quantity)) {
            abort(422, 'This cart item exceeds the supported exact KSh amount. Reduce its quantity or contact the merchant.');
        }

        return $unitPriceCents * $quantity;
    }

    private function addCents(int $totalCents, int $amountCents): int
    {
        if ($amountCents < 0 || $totalCents > self::MAX_SAFE_CENTS - $amountCents) {
            abort(422, 'This cart exceeds the supported exact KSh amount. Remove an item or reduce quantities.');
        }

        return $totalCents + $amountCents;
    }
}
