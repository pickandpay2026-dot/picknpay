<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ServiceListing;
use App\Models\ServiceProvider;
use App\Models\ServiceSlot;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class ServiceSlotController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $provider = $request->user()->serviceProvider;
        if (! $provider) {
            return response()->json(['message' => 'Service-provider application not found.'], 404);
        }

        $validated = $request->validate([
            'service_id' => ['sometimes', 'integer', 'exists:services,id'],
        ]);
        if (isset($validated['service_id']) && ! $provider->services()->whereKey($validated['service_id'])->exists()) {
            abort(404);
        }

        return response()->json([
            'data' => ServiceSlot::query()
                ->where('service_provider_id', $provider->id)
                ->where('starts_at', '>', now())
                ->when(isset($validated['service_id']), fn ($query) => $query->where('service_id', $validated['service_id']))
                ->with('service:id,name,duration_minutes')
                ->orderBy('starts_at')
                ->get(),
        ]);
    }

    public function store(Request $request, ServiceListing $service): JsonResponse
    {
        $validated = $request->validate([
            'starts_at' => ['required', 'date', 'after:now'],
            'ends_at' => ['required', 'date', 'after:starts_at'],
        ]);
        $start = Carbon::parse($validated['starts_at'])->utc();
        $end = Carbon::parse($validated['ends_at'])->utc();

        $slot = DB::transaction(function () use ($request, $service, $start, $end): ServiceSlot {
            $provider = ServiceProvider::query()
                ->whereKey($service->service_provider_id)
                ->lockForUpdate()
                ->firstOrFail();
            if ((int) $provider->user_id !== (int) $request->user()->id) {
                abort(404);
            }
            if ($provider->status !== 'approved') {
                abort(403, 'Your service-provider account must be approved to manage availability.');
            }

            $lockedService = ServiceListing::query()->whereKey($service->id)->lockForUpdate()->firstOrFail();
            if ($lockedService->status !== 'approved' || ! $lockedService->is_available) {
                abort(409, 'Only an approved, available service can accept appointment slots.');
            }
            if ($lockedService->duration_minutes === null || $lockedService->price_cents === null) {
                abort(422, 'Set a service price and duration before adding appointment slots.');
            }
            if ((int) $start->diffInMinutes($end) !== (int) $lockedService->duration_minutes) {
                abort(422, 'The slot duration must exactly match this service duration.');
            }

            $overlaps = ServiceSlot::query()
                ->where('service_provider_id', $provider->id)
                ->where('starts_at', '<', $end)
                ->where('ends_at', '>', $start)
                ->exists();
            if ($overlaps) {
                abort(409, 'This time overlaps another provider slot.');
            }

            return ServiceSlot::query()->create([
                'service_provider_id' => $provider->id,
                'service_id' => $lockedService->id,
                'created_by' => $request->user()->id,
                'starts_at' => $start,
                'ends_at' => $end,
                'status' => ServiceSlot::STATUS_AVAILABLE,
            ])->load('service:id,name,duration_minutes');
        });

        return response()->json(['message' => 'Appointment slot added.', 'data' => $slot], 201);
    }

    public function updateAvailability(Request $request, ServiceSlot $slot): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:available,unavailable'],
        ]);
        $provider = $request->user()->serviceProvider;
        if (! $provider || (int) $slot->service_provider_id !== (int) $provider->id) {
            abort(404);
        }

        $slot = DB::transaction(function () use ($provider, $slot, $validated): ServiceSlot {
            ServiceProvider::query()->whereKey($provider->id)->lockForUpdate()->firstOrFail();
            if ($provider->status !== ServiceProvider::STATUS_APPROVED) {
                abort(403, 'Your service-provider account must be approved to manage availability.');
            }
            $locked = ServiceSlot::query()->whereKey($slot->id)->lockForUpdate()->firstOrFail();
            if ($locked->starts_at->lessThanOrEqualTo(now())) {
                abort(422, 'A past appointment slot cannot be changed.');
            }
            if (! in_array($locked->status, [ServiceSlot::STATUS_AVAILABLE, ServiceSlot::STATUS_UNAVAILABLE], true)) {
                abort(409, 'A slot with a booking cannot be changed.');
            }
            if ($validated['status'] === ServiceSlot::STATUS_AVAILABLE) {
                $overlaps = ServiceSlot::query()
                    ->where('service_provider_id', $provider->id)
                    ->where('id', '!=', $locked->id)
                    ->where('starts_at', '<', $locked->ends_at)
                    ->where('ends_at', '>', $locked->starts_at)
                    ->exists();
                if ($overlaps) {
                    abort(409, 'This time overlaps another provider slot.');
                }
            }

            $locked->update(['status' => $validated['status']]);

            return $locked->fresh('service:id,name,duration_minutes');
        });

        return response()->json(['message' => 'Appointment availability updated.', 'data' => $slot]);
    }
}
