<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminDashboardController extends Controller
{
    public function summary(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'days' => ['sometimes', 'integer', 'min:1', 'max:365'],
        ]);

        $days = (int) ($validated['days'] ?? 30);
        $since = now()->subDays($days);

        $totals = User::query()
            ->selectRaw(
                "COUNT(*) FILTER (WHERE role = ?) AS customers,
                 COUNT(*) FILTER (WHERE role = ?) AS administrators",
                [User::ROLE_CUSTOMER, User::ROLE_ADMINISTRATOR]
            )
            ->first();

        $recent = User::query()
            ->selectRaw(
                "COUNT(*) FILTER (WHERE role = ? AND created_at >= ?) AS customers,
                 COUNT(*) FILTER (WHERE role = ? AND created_at >= ?) AS administrators",
                [
                    User::ROLE_CUSTOMER,
                    $since,
                    User::ROLE_ADMINISTRATOR,
                    $since,
                ]
            )
            ->first();

        return response()->json([
            'data' => [
                'totals' => [
                    'customers' => (int) $totals->customers,
                    'administrators' => (int) $totals->administrators,
                ],
                'registrations' => [
                    'days' => $days,
                    'customers' => (int) $recent->customers,
                    'administrators' => (int) $recent->administrators,
                ],
                'unavailable' => [
                    'orders',
                    'reviews',
                    'order_statuses',
                    'historical_promotion_activity',
                ],
            ],
        ]);
    }

    public function activity(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'limit' => ['sometimes', 'integer', 'min:1', 'max:50'],
        ]);

        $limit = (int) ($validated['limit'] ?? 10);

        $registrations = User::query()
            ->select(['id', 'name', 'role', 'created_at'])
            ->latest('created_at')
            ->latest('id')
            ->limit($limit)
            ->get();

        return response()->json([
            'data' => [
                'activity' => $registrations->map(fn (User $user) => [
                    'id' => $user->id,
                    'type' => 'account_registered',
                    'name' => $user->name,
                    'role' => $user->role,
                    'occurred_at' => $user->created_at?->toISOString(),
                ])->values(),
                'unavailable' => [
                    'marketplace_orders',
                    'merchant_registrations',
                    'product_additions',
                    'service_additions',
                    'reviews',
                    'historical_promotion_activity',
                ],
            ],
        ]);
    }
}
