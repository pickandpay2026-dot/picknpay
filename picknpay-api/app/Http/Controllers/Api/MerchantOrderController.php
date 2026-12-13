<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Delivery;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Payment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class MerchantOrderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $merchant = $request->user()->merchant;
        if (! $merchant) {
            return response()->json(['message' => 'Merchant application not found.'], 404);
        }

        $orders = Order::query()
            ->whereHas('items', fn ($item) => $item->where('merchant_id', $merchant->id))
            ->with(['items' => fn ($item) => $item->where('merchant_id', $merchant->id)->with('product.shop')])
            ->with(['latestPayment', 'delivery.rider'])
            ->latest()
            ->paginate(25);

        $orders->getCollection()->each(function (Order $order): void {
            $order->setAttribute('delivery', $this->merchantDeliveryData($order->delivery));
            $order->unsetRelation('delivery');
        });

        return response()->json([
            'data' => $orders->items(),
            'meta' => [
                'current_page' => $orders->currentPage(),
                'last_page' => $orders->lastPage(),
                'per_page' => $orders->perPage(),
                'total' => $orders->total(),
            ],
        ]);
    }

    public function show(Request $request, Order $order): JsonResponse
    {
        $merchant = $request->user()->merchant;
        if (! $merchant) {
            return response()->json(['message' => 'Merchant application not found.'], 404);
        }

        $items = $order->items()->where('merchant_id', $merchant->id)->with('product.shop')->get();
        if ($items->isEmpty()) {
            abort(404);
        }

        return response()->json([
            'data' => array_merge($order->only([
                'id',
                'status',
                'subtotal_cents',
                'total_cents',
                'delivery_name',
                'delivery_phone',
                'delivery_address',
                'delivery_city',
                'delivery_notes',
                'created_at',
            ]), ['delivery' => $this->merchantDeliveryData($order->delivery()->with('rider')->first())]),
            'items' => $items,
            'payment' => $order->latestPayment,
        ]);
    }

    public function updateItem(Request $request, OrderItem $item): JsonResponse
    {
        $merchant = $request->user()->merchant;
        if (! $merchant || (int) $item->merchant_id !== (int) $merchant->id) {
            abort(404);
        }

        $validated = $request->validate([
            'status' => ['required', 'in:confirmed,cancelled,completed'],
        ]);
        $target = $validated['status'];

        $item = DB::transaction(function () use ($item, $target) {
            $order = Order::query()->whereKey($item->order_id)->lockForUpdate()->firstOrFail();
            if ($target === 'cancelled' && Payment::query()
                ->where('order_id', $order->id)
                ->whereIn('status', [
                    Payment::STATUS_PENDING,
                    Payment::STATUS_PROCESSING,
                    Payment::STATUS_SUCCESSFUL,
                ])
                ->exists()) {
                abort(409, 'This order item cannot be cancelled while a payment is in progress or after payment succeeds.');
            }

            $item = OrderItem::query()->whereKey($item->id)->lockForUpdate()->firstOrFail();
            $allowed = match ($target) {
                'confirmed' => $item->status === 'pending',
                'cancelled' => in_array($item->status, ['pending', 'confirmed'], true),
                'completed' => $item->status === 'confirmed',
                default => false,
            };

            if (! $allowed) {
                abort(422, 'Invalid order-item status transition.');
            }

            if ($target === 'cancelled') {
                $product = $item->product()->lockForUpdate()->first();
                if ($product) {
                    $product->increment('stock', $item->quantity);
                }
            }

            $item->update(['status' => $target]);
            $this->refreshOrderStatus($order);

            return $item->fresh();
        });

        return response()->json([
            'message' => 'Order item status updated.',
            'data' => $item,
        ]);
    }

    private function refreshOrderStatus(Order $order): void
    {
        $statuses = $order->items()->pluck('status');
        $status = 'pending';

        if ($statuses->isNotEmpty() && $statuses->every(fn ($value) => $value === 'cancelled')) {
            $status = 'cancelled';
        } elseif ($statuses->isNotEmpty() && $statuses->every(fn ($value) => $value === 'completed')) {
            $status = 'completed';
        } elseif ($statuses->contains('confirmed') || $statuses->contains('completed')) {
            $status = 'confirmed';
        }

        $order->update(['status' => $status]);
    }

    private function merchantDeliveryData(?Delivery $delivery): ?array
    {
        if (! $delivery) {
            return null;
        }

        return [
            'id' => $delivery->id,
            'status' => $delivery->status,
            'rider' => $delivery->rider ? [
                'name' => $delivery->rider->full_name,
                'vehicle_type' => $delivery->rider->vehicle_type,
            ] : null,
        ];
    }
}
