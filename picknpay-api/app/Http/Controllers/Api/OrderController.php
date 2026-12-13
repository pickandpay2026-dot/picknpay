<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Delivery;
use App\Models\Order;
use App\Models\Payment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class OrderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $orders = $request->user()->orders()
            ->withCount('items')
            ->with(['latestPayment', 'delivery.rider'])
            ->latest()
            ->paginate(25);

        $orders->getCollection()->each(function (Order $order): void {
            $order->setAttribute('delivery', $this->customerDeliveryData($order->delivery));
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
        if ((int) $order->user_id !== (int) $request->user()->id) {
            abort(404);
        }

        $order->load(['items.product.shop', 'payments', 'delivery.rider']);
        $order->setAttribute('delivery', $this->customerDeliveryData($order->delivery, true));
        $order->unsetRelation('delivery');

        return response()->json(['data' => $order]);
    }

    public function cancel(Request $request, Order $order): JsonResponse
    {
        if ((int) $order->user_id !== (int) $request->user()->id) {
            abort(404);
        }

        $order = DB::transaction(function () use ($order) {
            $order = Order::query()->whereKey($order->id)->lockForUpdate()->firstOrFail();

            if (! in_array($order->status, ['pending', 'confirmed'], true)) {
                abort(422, 'This order can no longer be cancelled.');
            }
            if (Payment::query()
                ->where('order_id', $order->id)
                ->whereIn('status', [
                    Payment::STATUS_PENDING,
                    Payment::STATUS_PROCESSING,
                    Payment::STATUS_SUCCESSFUL,
                ])
                ->exists()) {
                abort(409, 'This order cannot be cancelled while a payment is in progress or after payment succeeds.');
            }

            $items = $order->items()->whereIn('status', ['pending', 'confirmed'])->lockForUpdate()->get();

            foreach ($items as $item) {
                $product = $item->product()->lockForUpdate()->first();
                if ($product) {
                    $product->increment('stock', $item->quantity);
                }
                $item->update(['status' => 'cancelled']);
            }

            $order->update(['status' => 'cancelled']);

            return $order->fresh('items.product.shop');
        });

        return response()->json([
            'message' => 'Order cancelled.',
            'data' => $order,
        ]);
    }

    private function customerDeliveryData(?Delivery $delivery, bool $includeHistory = false): ?array
    {
        if (! $delivery) {
            return null;
        }

        $data = [
            'id' => $delivery->id,
            'status' => $delivery->status,
            'reason' => in_array($delivery->status, ['rejected', 'failed', 'cancelled'], true)
                ? $delivery->reason
                : null,
            'updated_at' => $delivery->updated_at,
            'rider' => $delivery->rider ? [
                'name' => $delivery->rider->full_name,
                'vehicle_type' => $delivery->rider->vehicle_type,
            ] : null,
        ];

        if ($includeHistory) {
            $data['history'] = $delivery->statusHistories()
                ->latest('id')
                ->get(['to_status', 'reason', 'created_at'])
                ->map(fn ($history): array => [
                    'status' => $history->to_status,
                    'reason' => in_array($history->to_status, ['rejected', 'failed', 'cancelled'], true)
                        ? $history->reason
                        : null,
                    'created_at' => $history->created_at,
                ]);
        }

        return $data;
    }
}
