<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Delivery;
use App\Models\Order;
use App\Services\OrderCancellationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OrderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'search' => ['sometimes', 'nullable', 'string', 'regex:/^#?[0-9]{1,18}$/'],
        ]);
        $search = isset($validated['search']) ? ltrim($validated['search'], '#') : '';

        $orders = $request->user()->orders()
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($query) use ($search): void {
                    $query->whereKey((int) $search)
                        ->orWhereHas('merchantOrders', fn ($merchantOrders) => $merchantOrders->whereKey((int) $search));
                });
            })
            ->withCount('items')
            ->with([
                'latestPayment',
                'delivery.rider',
                'merchantOrders:id,order_id,merchant_id,subtotal_cents',
                'merchantOrders.merchant:id,business_name',
            ])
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

        $order->load([
            'items.product.shop',
            'payments',
            'payments.refunds',
            'merchantOrders.merchant',
            'paymentObligations.payments.manualReceipt',
            'paymentObligations.payments.refunds',
            'delivery.rider',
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
        $order->setAttribute('delivery', $this->customerDeliveryData($order->delivery, true));
        $order->unsetRelation('delivery');

        return response()->json(['data' => $order]);
    }

    public function cancel(Request $request, Order $order, OrderCancellationService $cancellation): JsonResponse
    {
        if ((int) $order->user_id !== (int) $request->user()->id) {
            abort(404);
        }

        $order = $cancellation->cancel($order, $request->user());

        return response()->json([
            'message' => $order->status === 'cancellation_pending'
                ? 'Cancellation is pending until an administrator records all merchant refunds.'
                : 'Order cancelled.',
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
