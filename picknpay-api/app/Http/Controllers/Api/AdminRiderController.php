<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Delivery;
use App\Models\Rider;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminRiderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['sometimes', 'nullable', 'in:pending,approved,rejected,suspended'],
            'search' => ['sometimes', 'nullable', 'string', 'max:100'],
            'per_page' => ['sometimes', 'integer', 'min:5', 'max:100'],
            'page' => ['sometimes', 'integer', 'min:1'],
        ]);

        $query = Rider::query()->with(['user:id,name,email,role,account_status']);

        if (! empty($validated['status'])) {
            $query->where('status', $validated['status']);
        }

        if (! empty($validated['search'])) {
            $search = trim($validated['search']);
            $query->where(function ($builder) use ($search) {
                $pattern = '%'.mb_strtolower($search).'%';
                $builder->whereRaw('LOWER(full_name) LIKE ?', [$pattern])
                    ->orWhereRaw('LOWER(phone) LIKE ?', [$pattern])
                    ->orWhereHas('user', fn ($user) => $user
                        ->whereRaw('LOWER(name) LIKE ?', [$pattern])
                        ->orWhereRaw('LOWER(email) LIKE ?', [$pattern]));
            });
        }

        $riders = $query->latest()->paginate((int) ($validated['per_page'] ?? 15))->withQueryString();

        return response()->json([
            'data' => $riders->items(),
            'meta' => [
                'current_page' => $riders->currentPage(),
                'last_page' => $riders->lastPage(),
                'per_page' => $riders->perPage(),
                'total' => $riders->total(),
            ],
        ]);
    }

    public function show(Rider $rider): JsonResponse
    {
        return response()->json([
            'data' => $rider->load([
                'user:id,name,email,role,account_status',
                'reviewedBy:id,name,email',
                'statusHistories' => fn ($query) => $query->latest()->limit(25),
                'statusHistories.changedBy:id,name,email',
            ]),
        ]);
    }

    public function approve(Request $request, Rider $rider): JsonResponse
    {
        return $this->transition($request, $rider, Rider::STATUS_APPROVED);
    }

    public function reject(Request $request, Rider $rider): JsonResponse
    {
        return $this->transition($request, $rider, Rider::STATUS_REJECTED);
    }

    public function suspend(Request $request, Rider $rider): JsonResponse
    {
        return $this->transition($request, $rider, Rider::STATUS_SUSPENDED);
    }

    public function restore(Request $request, Rider $rider): JsonResponse
    {
        return $this->transition($request, $rider, Rider::STATUS_APPROVED);
    }

    private function transition(Request $request, Rider $rider, string $target): JsonResponse
    {
        $validated = $request->validate([
            'reason' => $target === Rider::STATUS_REJECTED
                ? ['required', 'string', 'max:1000']
                : ['sometimes', 'nullable', 'string', 'max:1000'],
        ]);
        $reason = $target === Rider::STATUS_REJECTED ? $validated['reason'] : null;
        $from = $rider->status;

        $allowed = match ($target) {
            Rider::STATUS_APPROVED => in_array($from, [
                Rider::STATUS_PENDING,
                Rider::STATUS_REJECTED,
                Rider::STATUS_SUSPENDED,
            ], true),
            Rider::STATUS_REJECTED => $from === Rider::STATUS_PENDING,
            Rider::STATUS_SUSPENDED => $from === Rider::STATUS_APPROVED,
            default => false,
        };

        if (! $allowed) {
            return response()->json([
                'message' => 'Invalid rider status transition.',
            ], 422);
        }

        if ($target === Rider::STATUS_APPROVED
            && ! in_array($rider->user->role, [User::ROLE_CUSTOMER, User::ROLE_DELIVERY_RIDER], true)) {
            return response()->json([
                'message' => 'This user has a different role and cannot be approved as a rider.',
            ], 409);
        }

        $blockedByActiveDelivery = false;
        DB::transaction(function () use ($request, $rider, $target, $reason, $from, &$blockedByActiveDelivery) {
            $lockedRider = Rider::query()->lockForUpdate()->findOrFail($rider->id);
            $lockedUser = User::query()->lockForUpdate()->findOrFail($lockedRider->user_id);

            if ($target === Rider::STATUS_SUSPENDED
                && $lockedRider->deliveries()->whereIn('status', Delivery::ACTIVE_STATUSES)->exists()) {
                $blockedByActiveDelivery = true;

                return;
            }

            $lockedRider->update([
                'status' => $target,
                'rejection_reason' => $target === Rider::STATUS_REJECTED ? $reason : null,
                'availability' => $target === Rider::STATUS_APPROVED
                    ? Rider::AVAILABILITY_OFFLINE
                    : Rider::AVAILABILITY_OFFLINE,
                'reviewed_by' => $request->user()->id,
                'reviewed_at' => now(),
            ]);

            if ($target === Rider::STATUS_APPROVED) {
                $lockedUser->assignRole(User::ROLE_DELIVERY_RIDER);
            } else {
                $lockedUser->assignRole(User::ROLE_CUSTOMER);
            }

            $lockedRider->statusHistories()->create([
                'from_status' => $from,
                'to_status' => $target,
                'reason' => $reason,
                'changed_by' => $request->user()->id,
            ]);
        });

        if ($blockedByActiveDelivery) {
            return response()->json([
                'message' => 'Reassign or finish the active delivery before suspending this rider.',
            ], 409);
        }

        return response()->json([
            'message' => "Rider status changed to {$target}.",
            'data' => $rider->fresh([
                'user:id,name,email,role,account_status',
                'reviewedBy:id,name,email',
                'statusHistories' => fn ($query) => $query->latest()->limit(25),
            ]),
        ]);
    }
}
