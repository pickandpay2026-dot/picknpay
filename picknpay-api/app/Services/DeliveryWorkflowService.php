<?php

namespace App\Services;

use App\Models\Delivery;
use App\Models\DeliveryStatusHistory;
use App\Models\Order;
use App\Models\Payment;
use App\Models\PaymentObligation;
use App\Models\Rider;
use App\Models\User;
use App\Notifications\DeliveryStatusNotification;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

class DeliveryWorkflowService
{
    private const RETRYABLE_STATUSES = [
        Delivery::STATUS_REJECTED,
        Delivery::STATUS_FAILED,
        Delivery::STATUS_CANCELLED,
    ];

    private const RIDER_TRANSITIONS = [
        Delivery::STATUS_ACCEPTED => [Delivery::STATUS_ASSIGNED],
        Delivery::STATUS_REJECTED => [Delivery::STATUS_ASSIGNED],
        Delivery::STATUS_PICKED_UP => [Delivery::STATUS_ACCEPTED],
        Delivery::STATUS_OUT_FOR_DELIVERY => [Delivery::STATUS_PICKED_UP],
        Delivery::STATUS_DELIVERED => [Delivery::STATUS_OUT_FOR_DELIVERY],
        Delivery::STATUS_FAILED => [
            Delivery::STATUS_ACCEPTED,
            Delivery::STATUS_PICKED_UP,
            Delivery::STATUS_OUT_FOR_DELIVERY,
        ],
    ];

    public function eligibleOrders(): Builder
    {
        return Order::query()
            ->where('status', 'completed')
            ->whereHas('items', fn (Builder $query) => $query->where('status', '!=', 'cancelled'))
            ->whereDoesntHave('items', fn (Builder $query) => $query->whereNotIn('status', ['completed', 'cancelled']))
            ->where(function (Builder $query): void {
                $query->where(function (Builder $legacyOrders): void {
                    $legacyOrders
                        ->whereDoesntHave('paymentObligations')
                        ->whereHas('payments', fn (Builder $payments) => $payments->where('status', Payment::STATUS_SUCCESSFUL));
                })->orWhere(function (Builder $ordersWithObligations): void {
                    $ordersWithObligations
                        ->whereHas('paymentObligations')
                        ->whereDoesntHave(
                            'paymentObligations',
                            fn (Builder $obligations) => $obligations->whereNotIn('status', [
                                PaymentObligation::STATUS_PAID,
                                PaymentObligation::STATUS_REFUNDED,
                                PaymentObligation::STATUS_CANCELLED,
                            ]),
                        );
                });
            })
            ->where(function (Builder $query) {
                $query->whereDoesntHave('delivery')
                    ->orWhereHas('delivery', fn (Builder $delivery) => $delivery->whereIn('status', self::RETRYABLE_STATUSES));
            })
            ->with(['items', 'delivery.rider.user', 'preferredRider:id,full_name,vehicle_type'])
            ->latest();
    }

    public function isEligible(Order $order): bool
    {
        return $order->status === 'completed'
            && $order->items()->where('status', '!=', 'cancelled')->exists()
            && ! $order->items()->whereNotIn('status', ['completed', 'cancelled'])->exists()
            && $this->paymentRequirementsAreSettled($order);
    }

    private function paymentRequirementsAreSettled(Order $order): bool
    {
        $obligations = $order->paymentObligations();

        if ($obligations->exists()) {
            return ! $order->paymentObligations()
                ->whereNotIn('status', [
                    PaymentObligation::STATUS_PAID,
                    PaymentObligation::STATUS_REFUNDED,
                    PaymentObligation::STATUS_CANCELLED,
                ])
                ->exists();
        }

        return $order->payments()
            ->where('status', Payment::STATUS_SUCCESSFUL)
            ->exists();
    }

    public function assign(Order $order, Rider $rider, User $actor): Delivery
    {
        $delivery = DB::transaction(function () use ($order, $rider, $actor): Delivery {
            $lockedOrder = Order::query()->whereKey($order->id)->lockForUpdate()->firstOrFail();

            if (! $this->isEligible($lockedOrder)) {
                abort(422, 'This order is not ready for delivery. It must be paid and fully prepared by its merchant or merchants.');
            }

            if (Delivery::query()->where('order_id', $lockedOrder->id)->lockForUpdate()->exists()) {
                abort(409, 'A delivery record already exists for this order. Use reassignment for a previous delivery.');
            }

            $lockedRider = $this->lockAvailableRider($rider->id);
            $delivery = Delivery::query()->create([
                'order_id' => $lockedOrder->id,
                'rider_id' => $lockedRider->id,
                'assigned_by' => $actor->id,
                'status' => Delivery::STATUS_ASSIGNED,
            ]);

            $this->recordHistory($delivery, null, Delivery::STATUS_ASSIGNED, null, $lockedRider->id, $actor, null);
            $lockedRider->update(['availability' => Rider::AVAILABILITY_BUSY]);

            return $delivery->fresh(['order.user', 'rider.user']);
        });

        $this->notify($delivery, [$delivery->rider->user], true);

        return $delivery;
    }

    public function reassign(Delivery $delivery, Rider $rider, User $actor, ?string $reason): Delivery
    {
        $previousRiderId = null;
        $updated = DB::transaction(function () use ($delivery, $rider, $actor, $reason, &$previousRiderId): Delivery {
            $order = Order::query()->whereKey($delivery->order_id)->lockForUpdate()->firstOrFail();
            $lockedDelivery = Delivery::query()->whereKey($delivery->id)->lockForUpdate()->firstOrFail();

            if (! $this->isEligible($order)) {
                abort(422, 'This order is no longer eligible for delivery.');
            }

            if (! in_array($lockedDelivery->status, [
                Delivery::STATUS_ASSIGNED,
                Delivery::STATUS_ACCEPTED,
                ...self::RETRYABLE_STATUSES,
            ], true)) {
                abort(409, 'A delivery cannot be reassigned after pickup or completion.');
            }

            if ((int) $lockedDelivery->rider_id === (int) $rider->id) {
                abort(409, 'Choose a different rider to reassign this delivery.');
            }

            $previousStatus = $lockedDelivery->status;
            $previousRiderId = $lockedDelivery->rider_id;
            $nextRider = $this->lockAvailableRider($rider->id, $lockedDelivery->id);

            $lockedDelivery->update([
                'rider_id' => $nextRider->id,
                'assigned_by' => $actor->id,
                'status' => Delivery::STATUS_ASSIGNED,
                'reason' => null,
            ]);
            $nextRider->update(['availability' => Rider::AVAILABILITY_BUSY]);
            $this->releaseRiderIfIdle($previousRiderId);
            $this->recordHistory(
                $lockedDelivery,
                $previousStatus,
                Delivery::STATUS_ASSIGNED,
                $previousRiderId,
                $nextRider->id,
                $actor,
                $reason,
            );

            return $lockedDelivery->fresh(['order.user', 'rider.user']);
        });

        $previousRider = $previousRiderId ? Rider::query()->with('user')->find($previousRiderId) : null;
        $recipients = [$updated->rider->user];
        if ($previousRider?->user) {
            $recipients[] = $previousRider->user;
        }
        $this->notify($updated, $recipients, true);

        return $updated;
    }

    public function transitionForRider(Delivery $delivery, User $actor, string $target, ?string $reason): Delivery
    {
        if (! array_key_exists($target, self::RIDER_TRANSITIONS)) {
            abort(422, 'This delivery action is not supported.');
        }

        $updated = DB::transaction(function () use ($delivery, $actor, $target, $reason): Delivery {
            $order = Order::query()->whereKey($delivery->order_id)->lockForUpdate()->firstOrFail();
            $lockedDelivery = Delivery::query()->whereKey($delivery->id)->lockForUpdate()->firstOrFail();
            $rider = Rider::query()->where('user_id', $actor->id)->lockForUpdate()->first();

            if (! $rider || (int) $lockedDelivery->rider_id !== (int) $rider->id
                || $rider->status !== Rider::STATUS_APPROVED
                || ! $actor->isDeliveryRider()) {
                abort(404);
            }

            if (! $this->isEligible($order)) {
                abort(409, 'This order is no longer eligible for delivery.');
            }

            if (! in_array($lockedDelivery->status, self::RIDER_TRANSITIONS[$target], true)) {
                abort(422, 'Invalid delivery status transition.');
            }

            if (in_array($target, [Delivery::STATUS_REJECTED, Delivery::STATUS_FAILED], true)
                && trim((string) $reason) === '') {
                abort(422, 'A reason is required for this delivery outcome.');
            }

            $previousStatus = $lockedDelivery->status;
            $lockedDelivery->update([
                'status' => $target,
                'reason' => in_array($target, [Delivery::STATUS_REJECTED, Delivery::STATUS_FAILED], true) ? $reason : null,
            ]);
            $this->recordHistory($lockedDelivery, $previousStatus, $target, $rider->id, $rider->id, $actor, $reason);

            if (in_array($target, [Delivery::STATUS_REJECTED, Delivery::STATUS_DELIVERED, Delivery::STATUS_FAILED], true)) {
                $this->releaseRiderIfIdle($rider->id);
            }

            return $lockedDelivery->fresh(['order.user', 'rider.user']);
        });

        $this->notify($updated, [], true);

        return $updated;
    }

    public function cancel(Delivery $delivery, User $actor, ?string $reason): Delivery
    {
        $updated = DB::transaction(function () use ($delivery, $actor, $reason): Delivery {
            $order = Order::query()->whereKey($delivery->order_id)->lockForUpdate()->firstOrFail();
            $lockedDelivery = Delivery::query()->whereKey($delivery->id)->lockForUpdate()->firstOrFail();

            if (! in_array($lockedDelivery->status, [Delivery::STATUS_ASSIGNED, Delivery::STATUS_ACCEPTED], true)) {
                abort(409, 'A delivery cannot be cancelled after pickup.');
            }

            $previousStatus = $lockedDelivery->status;
            $riderId = $lockedDelivery->rider_id;
            $lockedDelivery->update([
                'status' => Delivery::STATUS_CANCELLED,
                'reason' => $reason,
            ]);
            $this->recordHistory($lockedDelivery, $previousStatus, Delivery::STATUS_CANCELLED, $riderId, $riderId, $actor, $reason);
            $this->releaseRiderIfIdle($riderId);

            return $lockedDelivery->fresh(['order.user', 'rider.user']);
        });

        $this->notify($updated, [], true);

        return $updated;
    }

    private function lockAvailableRider(int $riderId, ?int $exceptDeliveryId = null): Rider
    {
        $rider = Rider::query()->whereKey($riderId)->lockForUpdate()->firstOrFail();
        $rider->load('user');

        if ($rider->status !== Rider::STATUS_APPROVED
            || $rider->availability !== Rider::AVAILABILITY_AVAILABLE
            || ! $rider->user?->isDeliveryRider()
            || $rider->user?->account_status !== 'active') {
            abort(422, 'The selected rider is not approved and available.');
        }

        $hasOtherActiveDelivery = $rider->deliveries()
            ->whereIn('status', Delivery::ACTIVE_STATUSES)
            ->when($exceptDeliveryId, fn (Builder $query) => $query->where('deliveries.id', '!=', $exceptDeliveryId))
            ->exists();

        if ($hasOtherActiveDelivery) {
            abort(409, 'The selected rider already has an active delivery.');
        }

        return $rider;
    }

    private function releaseRiderIfIdle(int $riderId): void
    {
        $rider = Rider::query()->whereKey($riderId)->lockForUpdate()->first();
        if (! $rider || $rider->status !== Rider::STATUS_APPROVED) {
            return;
        }

        $hasActiveDelivery = $rider->deliveries()->whereIn('status', Delivery::ACTIVE_STATUSES)->exists();
        if (! $hasActiveDelivery && $rider->availability === Rider::AVAILABILITY_BUSY) {
            $rider->update(['availability' => Rider::AVAILABILITY_AVAILABLE]);
        }
    }

    private function recordHistory(
        Delivery $delivery,
        ?string $fromStatus,
        string $toStatus,
        ?int $fromRiderId,
        ?int $toRiderId,
        User $actor,
        ?string $reason,
    ): void {
        DeliveryStatusHistory::query()->create([
            'delivery_id' => $delivery->id,
            'from_status' => $fromStatus,
            'to_status' => $toStatus,
            'from_rider_id' => $fromRiderId,
            'to_rider_id' => $toRiderId,
            'actor_id' => $actor->id,
            'reason' => $reason,
        ]);
    }

    /** @param array<int, User> $otherRecipients */
    private function notify(Delivery $delivery, array $otherRecipients, bool $includeCustomer): void
    {
        $recipients = $otherRecipients;
        if ($includeCustomer && $delivery->order?->user) {
            $recipients[] = $delivery->order->user;
        }

        $notification = new DeliveryStatusNotification($delivery->id, $delivery->order_id, $delivery->status, $delivery->reason);
        foreach (collect($recipients)->unique('id') as $recipient) {
            try {
                $recipient->notify($notification);
            } catch (Throwable $exception) {
                Log::warning('Delivery notification could not be sent.', [
                    'delivery_id' => $delivery->id,
                    'user_id' => $recipient->id,
                    'exception' => $exception::class,
                ]);
            }
        }
    }
}
