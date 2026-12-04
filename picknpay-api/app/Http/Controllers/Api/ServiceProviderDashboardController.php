<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ServiceListing;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class ServiceProviderDashboardController extends Controller
{
    public function summary(Request $request): JsonResponse
    {
        $provider = $request->user()->serviceProvider;

        if (! $provider) {
            return response()->json(['message' => 'Service-provider application not found.'], 404);
        }

        return response()->json([
            'data' => [
                'profile' => $provider,
                'services' => $provider->services()->latest()->get(),
            ],
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $provider = $request->user()->serviceProvider;

        if (! $provider) {
            return response()->json(['message' => 'Service-provider application not found.'], 404);
        }

        $services = $provider->services()->latest()->paginate(25);

        return response()->json([
            'data' => $services->items(),
            'meta' => [
                'current_page' => $services->currentPage(),
                'last_page' => $services->lastPage(),
                'per_page' => $services->perPage(),
                'total' => $services->total(),
            ],
        ]);
    }

    public function show(ServiceListing $service): JsonResponse
    {
        Gate::authorize('view', $service);

        return response()->json(['data' => $service]);
    }

    public function store(Request $request): JsonResponse
    {
        $provider = $request->user()->serviceProvider;

        if (! $provider || $provider->status !== 'approved') {
            return response()->json(['message' => 'Your service-provider account must be approved before creating listings.'], 403);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:2000'],
            'category' => ['nullable', 'string', 'max:100'],
            'price_cents' => ['nullable', 'integer', 'min:0'],
            'duration_minutes' => ['nullable', 'integer', 'min:1', 'max:10080'],
            'is_available' => ['sometimes', 'boolean'],
        ]);

        $service = $provider->services()->create($validated);

        return response()->json([
            'message' => 'Service created as a draft.',
            'data' => $service,
        ], 201);
    }

    public function update(Request $request, ServiceListing $service): JsonResponse
    {
        Gate::authorize('update', $service);

        if ($service->status === 'pending') {
            return response()->json(['message' => 'A pending service cannot be edited before administrator review.'], 422);
        }

        if ($service->status === 'suspended') {
            return response()->json(['message' => 'A suspended service cannot be edited.'], 422);
        }

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:2000'],
            'category' => ['nullable', 'string', 'max:100'],
            'price_cents' => ['nullable', 'integer', 'min:0'],
            'duration_minutes' => ['nullable', 'integer', 'min:1', 'max:10080'],
            'is_available' => ['sometimes', 'boolean'],
        ]);

        $changesListing = collect(array_keys($validated))->contains(fn ($key) => $key !== 'is_available');
        DB::transaction(function () use ($service, $validated, $changesListing) {
            $service->update($validated);
            if ($changesListing && $service->status === 'approved') {
                $service->update([
                    'status' => 'pending',
                    'rejection_reason' => null,
                    'reviewed_by' => null,
                    'reviewed_at' => null,
                ]);
            }
        });

        return response()->json([
            'message' => $service->status === 'pending'
                ? 'Service updated and submitted for approval.'
                : 'Service updated.',
            'data' => $service->fresh(),
        ]);
    }

    public function submit(ServiceListing $service): JsonResponse
    {
        Gate::authorize('update', $service);

        if (! in_array($service->status, ['draft', 'rejected'], true)) {
            return response()->json(['message' => 'Only draft or rejected services can be submitted.'], 422);
        }

        $service->update(['status' => 'pending', 'rejection_reason' => null, 'reviewed_by' => null, 'reviewed_at' => null]);

        return response()->json(['message' => 'Service submitted for approval.', 'data' => $service->fresh()]);
    }

    public function destroy(ServiceListing $service): JsonResponse
    {
        Gate::authorize('delete', $service);

        try {
            $service->delete();
        } catch (QueryException $exception) {
            if (! $this->isForeignKeyViolation($exception)) {
                throw $exception;
            }

            return response()->json([
                'message' => 'This service cannot be deleted because related records exist.',
            ], 409);
        }

        return response()->json(['message' => 'Draft or rejected service deleted.']);
    }

    public function updateAvailability(Request $request, ServiceListing $service): JsonResponse
    {
        Gate::authorize('update', $service);
        $validated = $request->validate([
            'is_available' => ['required', 'boolean'],
        ]);

        $service->update($validated);

        return response()->json([
            'message' => $service->is_available ? 'Service marked available.' : 'Service marked unavailable.',
            'data' => $service->fresh(),
        ]);
    }

    private function isForeignKeyViolation(QueryException $exception): bool
    {
        return $exception->getCode() === '23503'
            || $exception->getPrevious()?->getCode() === '23503';
    }
}
