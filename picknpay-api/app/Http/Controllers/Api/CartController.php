<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CartController extends Controller
{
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

        $cart = $this->cartFor($request);
        $item = CartItem::query()
            ->where('cart_id', $cart->id)
            ->where('product_id', $product->id)
            ->first();
        $nextQuantity = $item ? $item->quantity + $quantity : $quantity;

        if ($nextQuantity > $product->stock) {
            return response()->json(['message' => 'Cart quantity exceeds available stock.'], 422);
        }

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
        ]);

        $order = DB::transaction(function () use ($cart, $validated) {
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

                $lineTotal = $product->price_cents * $item->quantity;
                $subtotal += $lineTotal;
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

            $order = $cart->user->orders()->create([
                'status' => 'pending',
                'subtotal_cents' => $subtotal,
                'total_cents' => $subtotal,
                'delivery_name' => $validated['delivery_name'],
                'delivery_phone' => $validated['delivery_phone'],
                'delivery_address' => $validated['delivery_address'],
                'delivery_city' => $validated['delivery_city'],
                'delivery_notes' => $validated['delivery_notes'] ?? null,
            ]);

            $order->items()->createMany($snapshots);

            foreach ($items as $item) {
                $product = Product::findOrFail($item->product_id);
                $product->decrement('stock', $item->quantity);
            }

            $cart->items()->delete();

            return $order->load('items.product.shop');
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
        $items = $cart->items->map(function ($item) {
            $product = $item->product;
            $lineTotal = $product ? (int) $product->price_cents * (int) $item->quantity : 0;

            return [
                'id' => $item->id,
                'quantity' => (int) $item->quantity,
                'line_total_cents' => $lineTotal,
                'product' => $product,
            ];
        });
        $subtotal = $items->sum('line_total_cents');

        return response()->json([
            'data' => [
                'id' => $cart->id,
                'items' => $items->values(),
                'subtotal_cents' => $subtotal,
                'total_cents' => $subtotal,
            ],
        ]);
    }
}
