<?php

namespace App\Services;

use App\Models\ServiceBooking;
use App\Models\ServiceBookingStatusHistory;
use App\Models\ServiceProvider;
use App\Models\ServiceSlot;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class ServiceBookingWorkflowService
{
    public function create(ServiceSlot $slot, User $customer, ?string $notes): ServiceBooking
    {
        return DB::transaction(function () use ($slot, $customer, $notes): ServiceBooking {
            $provider = ServiceProvider::query()->whereKey($slot->service_provider_id)->lockForUpdate()->firstOrFail();
            $lockedSlot = ServiceSlot::query()->whereKey($slot->id)->lockForUpdate()->firstOrFail();
            $service = $lockedSlot->service()->lockForUpdate()->firstOrFail();

            if ($provider->status !== 'approved' || $service->status !== 'approved' || ! $service->is_available) {
                abort(409, 'This service is no longer accepting booking requests.');
            }
            if ($lockedSlot->status !== ServiceSlot::STATUS_AVAILABLE || $lockedSlot->starts_at->lessThanOrEqualTo(now())) {
                abort(409, 'This appointment slot is no longer available.');
            }
            if ($service->price_cents === null || $service->duration_minutes === null) {
                abort(409, 'The provider must set a price and duration before this service can be booked.');
            }
            if ((int) $lockedSlot->starts_at->diffInMinutes($lockedSlot->ends_at) !== (int) $service->duration_minutes) {
                abort(409, 'This appointment slot no longer matches the service duration.');
            }

            $hasOverlap = ServiceBooking::query()
                ->where('service_provider_id', $provider->id)
                ->whereIn('status', [ServiceBooking::STATUS_PENDING, ServiceBooking::STATUS_CONFIRMED])
                ->whereHas('slot', fn ($query) => $query
                    ->where('starts_at', '<', $lockedSlot->ends_at)
                    ->where('ends_at', '>', $lockedSlot->starts_at))
                ->exists();
            if ($hasOverlap) {
                abort(409, 'Another appointment already occupies this provider time.');
            }

            $booking = ServiceBooking::query()->create([
                'service_slot_id' => $lockedSlot->id,
                'service_id' => $service->id,
                'service_provider_id' => $provider->id,
                'customer_id' => $customer->id,
                'service_name' => $service->name,
                'price_cents' => $service->price_cents,
                'duration_minutes' => $service->duration_minutes,
                'status' => ServiceBooking::STATUS_PENDING,
                'customer_notes' => $notes,
            ]);
            $lockedSlot->update(['status' => ServiceSlot::STATUS_BOOKED]);

            $this->record($booking, $customer, null, ServiceBooking::STATUS_PENDING, null);

            return $booking->fresh(['service', 'provider', 'slot', 'customer', 'statusHistories.actor']);
        });
    }

    public function providerTransition(ServiceBooking $booking, User $actor, string $target, ?string $notes): ServiceBooking
    {
        return DB::transaction(function () use ($booking, $actor, $target, $notes): ServiceBooking {
            $provider = ServiceProvider::query()->whereKey($booking->service_provider_id)->lockForUpdate()->firstOrFail();
            if ((int) $provider->user_id !== (int) $actor->id) {
                abort(404);
            }

            $slot = ServiceSlot::query()->whereKey($booking->service_slot_id)->lockForUpdate()->firstOrFail();
            $lockedBooking = ServiceBooking::query()->whereKey($booking->id)->lockForUpdate()->firstOrFail();
            $allowed = match ($lockedBooking->status) {
                ServiceBooking::STATUS_PENDING => in_array($target, [
                    ServiceBooking::STATUS_CONFIRMED,
                    ServiceBooking::STATUS_REJECTED,
                    ServiceBooking::STATUS_CANCELLED,
                ], true),
                ServiceBooking::STATUS_CONFIRMED => in_array($target, [
                    ServiceBooking::STATUS_COMPLETED,
                    ServiceBooking::STATUS_NO_SHOW,
                    ServiceBooking::STATUS_CANCELLED,
                ], true),
                default => false,
            };
            if (! $allowed) {
                abort(422, 'Invalid service booking status transition.');
            }
            if (in_array($target, [ServiceBooking::STATUS_CONFIRMED, ServiceBooking::STATUS_COMPLETED, ServiceBooking::STATUS_NO_SHOW], true)
                && $slot->starts_at->lessThanOrEqualTo(now())
                && $target === ServiceBooking::STATUS_CONFIRMED) {
                abort(422, 'A past appointment cannot be confirmed.');
            }
            if (in_array($target, [ServiceBooking::STATUS_COMPLETED, ServiceBooking::STATUS_NO_SHOW], true)
                && $slot->starts_at->isFuture()) {
                abort(422, 'This appointment cannot be closed before its start time.');
            }

            $from = $lockedBooking->status;
            $changes = ['status' => $target, 'provider_notes' => $notes];
            if ($target === ServiceBooking::STATUS_CONFIRMED) {
                $changes['confirmed_at'] = now();
                $slot->update(['status' => ServiceSlot::STATUS_BOOKED]);
            } elseif (in_array($target, [ServiceBooking::STATUS_REJECTED, ServiceBooking::STATUS_CANCELLED], true)) {
                $changes['cancelled_at'] = $target === ServiceBooking::STATUS_CANCELLED ? now() : null;
                $changes['cancelled_by'] = $target === ServiceBooking::STATUS_CANCELLED ? $actor->id : null;
                $slot->update([
                    'status' => $slot->starts_at->isFuture()
                        ? ServiceSlot::STATUS_AVAILABLE
                        : ServiceSlot::STATUS_UNAVAILABLE,
                ]);
            } else {
                $changes['completed_at'] = now();
                $slot->update(['status' => ServiceSlot::STATUS_COMPLETED]);
            }

            $lockedBooking->update($changes);
            $this->record($lockedBooking, $actor, $from, $target, $notes);

            return $lockedBooking->fresh(['service', 'provider', 'slot', 'customer', 'statusHistories.actor']);
        });
    }

    public function customerCancel(ServiceBooking $booking, User $customer, ?string $notes): ServiceBooking
    {
        return DB::transaction(function () use ($booking, $customer, $notes): ServiceBooking {
            ServiceProvider::query()->whereKey($booking->service_provider_id)->lockForUpdate()->firstOrFail();
            $slot = ServiceSlot::query()->whereKey($booking->service_slot_id)->lockForUpdate()->firstOrFail();
            $lockedBooking = ServiceBooking::query()->whereKey($booking->id)->lockForUpdate()->firstOrFail();

            if ((int) $lockedBooking->customer_id !== (int) $customer->id) {
                abort(404);
            }
            if (! in_array($lockedBooking->status, [ServiceBooking::STATUS_PENDING, ServiceBooking::STATUS_CONFIRMED], true)) {
                abort(422, 'This appointment can no longer be cancelled.');
            }
            if ($lockedBooking->status === ServiceBooking::STATUS_CONFIRMED
                && $slot->starts_at->lessThan(now()->addHours(24))) {
                abort(409, 'Confirmed appointments can only be cancelled at least 24 hours before the start time.');
            }

            $from = $lockedBooking->status;
            $lockedBooking->update([
                'status' => ServiceBooking::STATUS_CANCELLED,
                'cancelled_at' => now(),
                'cancelled_by' => $customer->id,
                'provider_notes' => $notes,
            ]);
            $slot->update([
                'status' => $slot->starts_at->isFuture()
                    ? ServiceSlot::STATUS_AVAILABLE
                    : ServiceSlot::STATUS_UNAVAILABLE,
            ]);
            $this->record($lockedBooking, $customer, $from, ServiceBooking::STATUS_CANCELLED, $notes);

            return $lockedBooking->fresh(['service', 'provider', 'slot', 'customer', 'statusHistories.actor']);
        });
    }

    private function record(ServiceBooking $booking, User $actor, ?string $from, string $to, ?string $notes): void
    {
        ServiceBookingStatusHistory::query()->create([
            'service_booking_id' => $booking->id,
            'actor_id' => $actor->id,
            'from_status' => $from,
            'to_status' => $to,
            'notes' => $notes,
            'created_at' => now(),
        ]);
    }
}
