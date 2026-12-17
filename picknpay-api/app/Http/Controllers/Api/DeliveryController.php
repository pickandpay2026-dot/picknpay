<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Delivery;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Rider;
use App\Services\DeliveryWorkflowService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class DeliveryController extends Controller
{
    public function eligibleOrders(DeliveryWorkflowService $workflow): JsonResponse
    {
        $orders = $workflow->eligibleOrders()->with('user')->paginate(25);

        return response()->json([
            'data' => $orders->getCollection()->map(fn (Order $order): array => $this->eligibleOrderData($order)),
            'meta' => [
                'current_page' => $orders->currentPage(),
                'last_page' => $orders->lastPage(),
                'per_page' => $orders->perPage(),
                'total' => $orders->total(),
            ],
        ]);
    }

    public function availableRiders(): JsonResponse
    {
        $riders = Rider::query()
            ->with('user:id,name,email')
            ->where('status', Rider::STATUS_APPROVED)
            ->where('availability', Rider::AVAILABILITY_AVAILABLE)
            ->whereHas('user', fn ($user) => $user
                ->where('role', 'delivery_rider')
                ->where('account_status', 'active'))
            ->whereDoesntHave('deliveries', fn ($delivery) => $delivery->whereIn('status', Delivery::ACTIVE_STATUSES))
            ->orderBy('full_name')
            ->get();

        return response()->json([
            'data' => $riders->map(fn (Rider $rider): array => $this->riderData($rider)),
        ]);
    }

    public function customerAvailableRiders(): JsonResponse
    {
        $riders = Rider::query()
            ->where('status', Rider::STATUS_APPROVED)
            ->where('availability', Rider::AVAILABILITY_AVAILABLE)
            ->whereHas('user', fn ($user) => $user
                ->where('role', 'delivery_rider')
                ->where('account_status', 'active'))
            ->whereDoesntHave('deliveries', fn ($delivery) => $delivery->whereIn('status', Delivery::ACTIVE_STATUSES))
            ->orderBy('full_name')
            ->get(['id', 'full_name', 'vehicle_type']);

        return response()->json(['data' => $riders]);
    }

    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['sometimes', 'nullable', Rule::in([
                'active',
                Delivery::STATUS_ASSIGNED,
                Delivery::STATUS_ACCEPTED,
                Delivery::STATUS_REJECTED,
                Delivery::STATUS_PICKED_UP,
                Delivery::STATUS_OUT_FOR_DELIVERY,
                Delivery::STATUS_DELIVERED,
                Delivery::STATUS_FAILED,
                Delivery::STATUS_CANCELLED,
            ])],
            'page' => ['sometimes', 'integer', 'min:1'],
        ]);

        $query = Delivery::query()->with([
            'order.user',
            'order.items',
            'rider.user',
            'statusHistories.actor:id,name,role',
            'statusHistories.fromRider',
            'statusHistories.toRider',
        ])->latest();

        if (($validated['status'] ?? null) === 'active') {
            $query->whereIn('status', Delivery::ACTIVE_STATUSES);
        } elseif (! empty($validated['status'])) {
            $query->where('status', $validated['status']);
        }

        $deliveries = $query->paginate(25)->withQueryString();

        return response()->json([
            'data' => $deliveries->getCollection()->map(fn (Delivery $delivery): array => $this->adminDeliveryData($delivery)),
            'meta' => [
                'current_page' => $deliveries->currentPage(),
                'last_page' => $deliveries->lastPage(),
                'per_page' => $deliveries->perPage(),
                'total' => $deliveries->total(),
            ],
        ]);
    }

    public function show(Delivery $delivery): JsonResponse
    {
        return response()->json([
            'data' => $this->adminDeliveryData($delivery->load([
                'order.user',
                'order.items',
                'rider.user',
                'statusHistories.actor:id,name,role',
                'statusHistories.fromRider',
                'statusHistories.toRider',
            ])),
        ]);
    }

    public function assign(Request $request, Order $order, DeliveryWorkflowService $workflow): JsonResponse
    {
        $validated = $request->validate([
            'rider_id' => ['required', 'integer', 'exists:riders,id'],
        ]);
        $delivery = $workflow->assign($order, Rider::query()->findOrFail($validated['rider_id']), $request->user());

        return response()->json([
            'message' => 'Rider assigned to delivery.',
            'data' => $this->adminDeliveryData($delivery),
        ], 201);
    }

    public function reassign(Request $request, Delivery $delivery, DeliveryWorkflowService $workflow): JsonResponse
    {
        $validated = $request->validate([
            'rider_id' => ['required', 'integer', 'exists:riders,id'],
            'reason' => ['sometimes', 'nullable', 'string', 'max:1000'],
        ]);
        $updated = $workflow->reassign(
            $delivery,
            Rider::query()->findOrFail($validated['rider_id']),
            $request->user(),
            $validated['reason'] ?? null,
        );

        return response()->json([
            'message' => 'Delivery reassigned.',
            'data' => $this->adminDeliveryData($updated),
        ]);
    }

    public function cancel(Request $request, Delivery $delivery, DeliveryWorkflowService $workflow): JsonResponse
    {
        $validated = $request->validate([
            'reason' => ['sometimes', 'nullable', 'string', 'max:1000'],
        ]);
        $updated = $workflow->cancel($delivery, $request->user(), $validated['reason'] ?? null);

        return response()->json([
            'message' => 'Delivery cancelled.',
            'data' => $this->adminDeliveryData($updated),
        ]);
    }

    public function riderUpdate(Request $request, Delivery $delivery, DeliveryWorkflowService $workflow): JsonResponse
    {
        $riderId = $request->user()->rider()->value('id');
        if (! $riderId || (int) $delivery->rider_id !== (int) $riderId) {
            abort(404);
        }

        $validated = $request->validate([
            'status' => ['required', Rule::in([
                Delivery::STATUS_ACCEPTED,
                Delivery::STATUS_REJECTED,
                Delivery::STATUS_PICKED_UP,
                Delivery::STATUS_OUT_FOR_DELIVERY,
                Delivery::STATUS_DELIVERED,
                Delivery::STATUS_FAILED,
            ])],
            'reason' => ['sometimes', 'nullable', 'string', 'max:1000'],
        ]);
        $updated = $workflow->transitionForRider(
            $delivery,
            $request->user(),
            $validated['status'],
            $validated['reason'] ?? null,
        );

        return response()->json([
            'message' => 'Delivery status updated.',
            'data' => $this->riderDeliveryData($updated),
        ]);
    }

    public function riderIndex(Request $request): JsonResponse
    {
        $rider = $request->user()->rider()->firstOrFail();
        if ($rider->status !== Rider::STATUS_APPROVED) {
            abort(403, 'An approved rider application is required.');
        }

        $deliveries = $rider->deliveries()->with([
            'order.items',
            'statusHistories',
        ])->latest()->paginate(25);

        return response()->json([
            'data' => $deliveries->getCollection()->map(fn (Delivery $delivery): array => $this->riderDeliveryData($delivery)),
            'meta' => [
                'current_page' => $deliveries->currentPage(),
                'last_page' => $deliveries->lastPage(),
                'per_page' => $deliveries->perPage(),
                'total' => $deliveries->total(),
            ],
        ]);
    }

    private function eligibleOrderData(Order $order): array
    {
        return [
            'id' => $order->id,
            'status' => $order->status,
            'total_cents' => $order->total_cents,
            'created_at' => $order->created_at,
            'delivery_address' => $order->delivery_address,
            'delivery_city' => $order->delivery_city,
            'customer' => [
                'id' => $order->user->id,
                'name' => $order->user->name,
            ],
            'items' => $order->items->map(fn ($item): array => [
                'id' => $item->id,
                'product_name' => $item->product_name,
                'quantity' => $item->quantity,
                'merchant_id' => $item->merchant_id,
                'status' => $item->status,
            ]),
            'payment_status' => Payment::STATUS_SUCCESSFUL,
            'preferred_rider' => $order->preferredRider ? [
                'id' => $order->preferredRider->id,
                'full_name' => $order->preferredRider->full_name,
                'vehicle_type' => $order->preferredRider->vehicle_type,
            ] : null,
            'previous_delivery' => $order->delivery
                ? ['id' => $order->delivery->id, 'status' => $order->delivery->status]
                : null,
        ];
    }

    private function adminDeliveryData(Delivery $delivery): array
    {
        return [
            'id' => $delivery->id,
            'status' => $delivery->status,
            'reason' => $delivery->reason,
            'assigned_at' => $delivery->created_at,
            'updated_at' => $delivery->updated_at,
            'order' => $delivery->order ? [
                'id' => $delivery->order->id,
                'status' => $delivery->order->status,
                'total_cents' => $delivery->order->total_cents,
                'delivery_name' => $delivery->order->delivery_name,
                'delivery_phone' => $delivery->order->delivery_phone,
                'delivery_address' => $delivery->order->delivery_address,
                'delivery_city' => $delivery->order->delivery_city,
                'delivery_notes' => $delivery->order->delivery_notes,
                'customer' => [
                    'id' => $delivery->order->user?->id,
                    'name' => $delivery->order->user?->name,
                    'email' => $delivery->order->user?->email,
                ],
                'items' => $delivery->order->items->map(fn ($item): array => [
                    'id' => $item->id,
                    'product_name' => $item->product_name,
                    'quantity' => $item->quantity,
                    'status' => $item->status,
                    'merchant_id' => $item->merchant_id,
                ]),
            ] : null,
            'rider' => $this->riderData($delivery->rider),
            'history' => $delivery->statusHistories->map(fn ($history): array => [
                'id' => $history->id,
                'from_status' => $history->from_status,
                'to_status' => $history->to_status,
                'from_rider' => $history->fromRider?->full_name,
                'to_rider' => $history->toRider?->full_name,
                'actor' => $history->actor?->name,
                'reason' => $history->reason,
                'created_at' => $history->created_at,
            ]),
        ];
    }

    private function riderDeliveryData(Delivery $delivery): array
    {
        return [
            'id' => $delivery->id,
            'status' => $delivery->status,
            'reason' => $delivery->reason,
            'assigned_at' => $delivery->created_at,
            'updated_at' => $delivery->updated_at,
            'order' => [
                'id' => $delivery->order->id,
                'total_cents' => $delivery->order->total_cents,
                'delivery_name' => $delivery->order->delivery_name,
                'delivery_phone' => $delivery->order->delivery_phone,
                'delivery_address' => $delivery->order->delivery_address,
                'delivery_city' => $delivery->order->delivery_city,
                'delivery_notes' => $delivery->order->delivery_notes,
                'items' => $delivery->order->items->map(fn ($item): array => [
                    'product_name' => $item->product_name,
                    'quantity' => $item->quantity,
                ]),
            ],
            'history' => $delivery->statusHistories->map(fn ($history): array => [
                'to_status' => $history->to_status,
                'reason' => $history->reason,
                'created_at' => $history->created_at,
            ]),
        ];
    }

    private function riderData(?Rider $rider): ?array
    {
        if (! $rider) {
            return null;
        }

        return [
            'id' => $rider->id,
            'full_name' => $rider->full_name,
            'phone' => $rider->phone,
            'vehicle_type' => $rider->vehicle_type,
            'vehicle_registration' => $rider->vehicle_registration,
            'status' => $rider->status,
            'availability' => $rider->availability,
            'user' => $rider->user ? [
                'id' => $rider->user->id,
                'name' => $rider->user->name,
                'email' => $rider->user->email,
            ] : null,
        ];
    }
}
