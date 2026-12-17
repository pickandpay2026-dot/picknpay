<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ServiceBooking;
use App\Models\ServiceListing;
use App\Models\ServiceSlot;
use App\Services\ServiceBookingWorkflowService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ServiceBookingController extends Controller
{
    public function publicSlots(ServiceListing $service): JsonResponse
    {
        abort_unless(
            $service->status === 'approved'
                && $service->is_available
                && $service->provider?->status === 'approved',
            404,
        );

        return response()->json([
            'data' => ServiceSlot::query()
                ->where('service_id', $service->id)
                ->where('status', ServiceSlot::STATUS_AVAILABLE)
                ->where('starts_at', '>', now())
                ->orderBy('starts_at')
                ->get(['id', 'service_id', 'starts_at', 'ends_at', 'status']),
        ]);
    }

    public function create(Request $request, ServiceBookingWorkflowService $workflow): JsonResponse
    {
        $validated = $request->validate([
            'slot_id' => ['required', 'integer', 'exists:service_slots,id'],
            'customer_notes' => ['nullable', 'string', 'max:2000'],
        ]);
        $slot = ServiceSlot::query()->findOrFail($validated['slot_id']);
        $booking = $workflow->create($slot, $request->user(), isset($validated['customer_notes']) ? trim($validated['customer_notes']) : null);

        return response()->json([
            'message' => 'Booking request sent. The service provider must confirm this appointment.',
            'data' => $booking,
        ], 201);
    }

    public function customerIndex(Request $request): JsonResponse
    {
        $bookings = $request->user()->serviceBookings()
            ->with(['service', 'provider', 'slot', 'statusHistories.actor:id,name'])
            ->latest()
            ->paginate(25);

        return response()->json([
            'data' => $bookings->items(),
            'meta' => [
                'current_page' => $bookings->currentPage(),
                'last_page' => $bookings->lastPage(),
                'per_page' => $bookings->perPage(),
                'total' => $bookings->total(),
            ],
        ]);
    }

    public function customerShow(Request $request, ServiceBooking $booking): JsonResponse
    {
        if ((int) $booking->customer_id !== (int) $request->user()->id) {
            abort(404);
        }

        return response()->json([
            'data' => $booking->load(['service', 'provider', 'slot', 'statusHistories.actor:id,name']),
        ]);
    }

    public function customerCancel(Request $request, ServiceBooking $booking, ServiceBookingWorkflowService $workflow): JsonResponse
    {
        $validated = $request->validate([
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);
        $updated = $workflow->customerCancel(
            $booking,
            $request->user(),
            isset($validated['notes']) ? trim($validated['notes']) : null,
        );

        return response()->json([
            'message' => 'Appointment cancelled.',
            'data' => $updated,
        ]);
    }

    public function providerIndex(Request $request): JsonResponse
    {
        $provider = $request->user()->serviceProvider;
        if (! $provider) {
            return response()->json(['message' => 'Service-provider application not found.'], 404);
        }

        $validated = $request->validate([
            'status' => ['sometimes', 'in:pending,confirmed,rejected,cancelled,completed,no_show'],
        ]);
        $bookings = ServiceBooking::query()
            ->where('service_provider_id', $provider->id)
            ->with(['service', 'slot', 'customer:id,name,email', 'statusHistories.actor:id,name'])
            ->when(isset($validated['status']), fn ($query) => $query->where('status', $validated['status']))
            ->latest()
            ->paginate(25);

        return response()->json([
            'data' => $bookings->items(),
            'meta' => [
                'current_page' => $bookings->currentPage(),
                'last_page' => $bookings->lastPage(),
                'per_page' => $bookings->perPage(),
                'total' => $bookings->total(),
            ],
        ]);
    }

    public function providerUpdate(Request $request, ServiceBooking $booking, ServiceBookingWorkflowService $workflow): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:confirmed,rejected,cancelled,completed,no_show'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);
        if (in_array($validated['status'], ['rejected', 'cancelled', 'no_show'], true)
            && trim((string) ($validated['notes'] ?? '')) === '') {
            abort(422, 'A note is required for this booking outcome.');
        }

        $updated = $workflow->providerTransition(
            $booking,
            $request->user(),
            $validated['status'],
            isset($validated['notes']) ? trim($validated['notes']) : null,
        );

        return response()->json(['message' => 'Appointment status updated.', 'data' => $updated]);
    }

    public function adminIndex(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['sometimes', 'in:pending,confirmed,rejected,cancelled,completed,no_show'],
        ]);
        $bookings = ServiceBooking::query()
            ->with([
                'service',
                'provider:id,user_id,display_name',
                'provider.user:id,name,email',
                'slot',
                'customer:id,name,email',
                'statusHistories.actor:id,name',
            ])
            ->when(isset($validated['status']), fn ($query) => $query->where('status', $validated['status']))
            ->latest()
            ->paginate(25);

        return response()->json([
            'data' => $bookings->items(),
            'meta' => [
                'current_page' => $bookings->currentPage(),
                'last_page' => $bookings->lastPage(),
                'per_page' => $bookings->perPage(),
                'total' => $bookings->total(),
            ],
        ]);
    }
}
