<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Delivery;
use App\Models\Rider;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class RiderApplicationController extends Controller
{
    private const VEHICLE_TYPES = ['bicycle', 'motorcycle', 'car'];

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user instanceof User || ! $user->isCustomer()) {
            return response()->json([
                'message' => 'Only customer accounts can submit rider applications.',
            ], 403);
        }

        $validated = $request->validate([
            'phone' => [
                'required',
                'string',
                'regex:/^(?:\+?254|0)(?:7|1)\d{8}$/',
            ],
            'vehicle_type' => [
                'required',
                'string',
                Rule::in(self::VEHICLE_TYPES),
            ],
            'full_name' => ['prohibited'],
            'status' => ['prohibited'],
            'user_id' => ['prohibited'],
        ], [
            'phone.regex' => 'Enter a valid Kenyan mobile number.',
            'vehicle_type.in' => 'Select a supported delivery method.',
        ]);

        $rider = DB::transaction(function () use ($user, $validated): ?Rider {
            $lockedUser = User::query()->lockForUpdate()->findOrFail($user->id);

            if (! $lockedUser->isCustomer() || $lockedUser->rider()->exists()) {
                return null;
            }

            return $lockedUser->rider()->create([
                'full_name' => $lockedUser->name,
                'phone' => $validated['phone'],
                'vehicle_type' => $validated['vehicle_type'],
                'status' => Rider::STATUS_PENDING,
            ]);
        });

        if (! $rider) {
            return response()->json([
                'message' => 'This account already has a rider application or no longer has customer access.',
            ], 409);
        }

        return response()->json([
            'message' => 'Rider application submitted.',
            'data' => $this->applicationData($rider),
        ], 201);
    }

    public function show(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user instanceof User) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $rider = $user->rider()->first();

        if (! $rider) {
            return response()->json(['data' => null]);
        }

        return response()->json([
            'data' => $this->applicationData($rider),
        ]);
    }

    public function dashboard(Request $request): JsonResponse
    {
        $rider = $request->user()->rider()->first();

        if (! $rider || $rider->status !== Rider::STATUS_APPROVED) {
            return response()->json([
                'message' => 'An approved rider application is required.',
            ], 403);
        }

        return response()->json([
            'data' => [
                'application' => $this->applicationData($rider),
                'availability' => $rider->availability,
                'deliveries' => $rider->deliveries()
                    ->with(['order.items', 'statusHistories'])
                    ->latest()
                    ->limit(25)
                    ->get()
                    ->map(fn (Delivery $delivery): array => [
                        'id' => $delivery->id,
                        'status' => $delivery->status,
                        'reason' => $delivery->reason,
                        'assigned_at' => $delivery->created_at,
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
                    ]),
            ],
        ]);
    }

    public function updateAvailability(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'availability' => ['required', 'in:offline,available,busy'],
        ]);

        $availability = $validated['availability'];
        $blockedByActiveDelivery = false;
        $updatedRider = DB::transaction(function () use ($request, $availability, &$blockedByActiveDelivery): ?Rider {
            $rider = Rider::query()->where('user_id', $request->user()->id)->lockForUpdate()->first();
            if (! $rider || $rider->status !== Rider::STATUS_APPROVED) {
                return null;
            }

            $hasActiveDelivery = $rider->deliveries()->whereIn('status', Delivery::ACTIVE_STATUSES)->exists();
            if ($hasActiveDelivery && $availability !== Rider::AVAILABILITY_BUSY) {
                $blockedByActiveDelivery = true;

                return null;
            }

            $rider->update(['availability' => $availability]);

            return $rider;
        });

        if ($blockedByActiveDelivery) {
            return response()->json([
                'message' => 'Availability cannot change while an active delivery is assigned.',
            ], 409);
        }

        if (! $updatedRider) {
            return response()->json([
                'message' => 'An approved rider application is required.',
            ], 403);
        }

        return response()->json([
            'message' => 'Rider availability updated.',
            'data' => [
                'application' => $this->applicationData($updatedRider),
                'availability' => $updatedRider->availability,
            ],
        ]);
    }

    /**
     * @return array{id: int, full_name: string, phone: string, vehicle_type: string, status: string, rejection_reason: ?string}
     */
    private function applicationData(Rider $rider): array
    {
        return [
            'id' => $rider->id,
            'full_name' => $rider->full_name,
            'phone' => $rider->phone,
            'vehicle_type' => $rider->vehicle_type,
            'status' => $rider->status,
            'rejection_reason' => $rider->rejection_reason,
        ];
    }
}
