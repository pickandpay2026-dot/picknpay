<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminCustomerController extends Controller
{
    public function statistics(): JsonResponse
    {
        $customers = User::query()->where('role', User::ROLE_CUSTOMER);

        return response()->json([
            'data' => [
                'total' => (clone $customers)->count(),
                'active' => (clone $customers)->where('account_status', 'active')->count(),
                'suspended' => (clone $customers)->where('account_status', 'suspended')->count(),
                'recent' => (clone $customers)
                    ->where('created_at', '>=', now()->subDays(30))
                    ->count(),
            ],
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'search' => ['sometimes', 'nullable', 'string', 'max:100'],
            'status' => ['sometimes', 'nullable', 'in:active,suspended'],
            'from' => ['sometimes', 'nullable', 'date'],
            'to' => ['sometimes', 'nullable', 'date', 'after_or_equal:from'],
            'sort' => ['sometimes', 'nullable', 'in:name,email,created_at,account_status'],
            'direction' => ['sometimes', 'nullable', 'in:asc,desc'],
            'per_page' => ['sometimes', 'integer', 'min:5', 'max:100'],
        ]);

        $query = User::query()
            ->where('role', User::ROLE_CUSTOMER)
            ->select(['id', 'name', 'email', 'email_verified_at', 'account_status', 'suspended_at', 'created_at']);

        if ($search = trim((string) ($validated['search'] ?? ''))) {
            $query->where(function ($builder) use ($search) {
                $builder->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        if (! empty($validated['status'])) {
            $query->where('account_status', $validated['status']);
        }

        if (! empty($validated['from'])) {
            $query->whereDate('created_at', '>=', $validated['from']);
        }

        if (! empty($validated['to'])) {
            $query->whereDate('created_at', '<=', $validated['to']);
        }

        $sort = $validated['sort'] ?? 'created_at';
        $direction = $validated['direction'] ?? 'desc';

        $customers = $query
            ->orderBy($sort, $direction)
            ->orderByDesc('id')
            ->paginate((int) ($validated['per_page'] ?? 15))
            ->withQueryString();

        return response()->json([
            'data' => $customers->items(),
            'meta' => [
                'current_page' => $customers->currentPage(),
                'from' => $customers->firstItem(),
                'last_page' => $customers->lastPage(),
                'per_page' => $customers->perPage(),
                'to' => $customers->lastItem(),
                'total' => $customers->total(),
            ],
        ]);
    }

    public function show(User $customer): JsonResponse
    {
        if ($customer->role !== User::ROLE_CUSTOMER) {
            abort(404);
        }

        return response()->json([
            'data' => $customer->only([
                'id',
                'name',
                'email',
                'email_verified_at',
                'account_status',
                'suspended_at',
                'created_at',
                'updated_at',
            ]),
        ]);
    }

    public function status(Request $request, User $customer): JsonResponse
    {
        if ($customer->role !== User::ROLE_CUSTOMER) {
            abort(404);
        }

        if ($customer->is($request->user())) {
            return response()->json([
                'message' => 'Your own administrator account cannot be changed from customer management.',
            ], 422);
        }

        $validated = $request->validate([
            'status' => ['required', 'string', 'in:active,suspended'],
        ]);

        $customer->account_status = $validated['status'];
        $customer->suspended_at = $validated['status'] === 'suspended' ? now() : null;
        $customer->save();

        return response()->json([
            'message' => $validated['status'] === 'suspended'
                ? 'Customer account suspended.'
                : 'Customer account restored.',
            'data' => $customer->only([
                'id',
                'name',
                'email',
                'account_status',
                'suspended_at',
            ]),
        ]);
    }
}
