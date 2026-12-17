<?php

namespace App\Services;

use App\Models\Delivery;
use App\Models\MerchantOrder;
use App\Models\Order;
use App\Models\Payment;
use App\Models\PaymentObligation;
use App\Models\PaymentRefund;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class OrderCancellationService
{
    public function __construct(private readonly DeliveryWorkflowService $deliveryWorkflow) {}

    public function cancel(Order $order, User $actor): Order
    {
        [$order, $deliveryId] = DB::transaction(function () use ($order, $actor): array {
            $lockedOrder = Order::query()->whereKey($order->id)->lockForUpdate()->firstOrFail();

            if (! in_array($lockedOrder->status, ['pending', 'confirmed', 'completed'], true)) {
                abort(422, 'This order can no longer be cancelled.');
            }

            $delivery = Delivery::query()
                ->where('order_id', $lockedOrder->id)
                ->lockForUpdate()
                ->first();
            if ($delivery && in_array($delivery->status, [
                Delivery::STATUS_PICKED_UP,
                Delivery::STATUS_OUT_FOR_DELIVERY,
                Delivery::STATUS_DELIVERED,
                Delivery::STATUS_FAILED,
            ], true)) {
                abort(422, 'This order can no longer be cancelled after rider pickup.');
            }

            if ($lockedOrder->payments()->whereIn('status', [Payment::STATUS_PENDING, Payment::STATUS_PROCESSING])->exists()) {
                abort(409, 'Resolve the active payment attempt before cancelling this order.');
            }

            $items = $lockedOrder->items()->where('status', '!=', 'cancelled')->lockForUpdate()->get();
            foreach ($items as $item) {
                $product = $item->product()->lockForUpdate()->first();
                if ($product) {
                    $product->increment('stock', $item->quantity);
                }
                $item->update(['status' => 'cancelled']);
            }

            MerchantOrder::query()
                ->where('order_id', $lockedOrder->id)
                ->lockForUpdate()
                ->get()
                ->each(fn (MerchantOrder $merchantOrder) => $merchantOrder->update(['status' => 'cancelled']));

            $obligations = PaymentObligation::query()
                ->where('order_id', $lockedOrder->id)
                ->lockForUpdate()
                ->get();

            foreach ($lockedOrder->payments()->where('status', Payment::STATUS_SUCCESSFUL)->lockForUpdate()->get() as $payment) {
                $committedRefundCents = (int) $payment->refunds()
                    ->whereIn('status', [PaymentRefund::STATUS_PENDING, PaymentRefund::STATUS_CONFIRMED])
                    ->sum('amount_cents');
                $remainingCents = max(0, (int) $payment->amount_cents - $committedRefundCents);

                if ($remainingCents > 0) {
                    $payment->refunds()->create([
                        'initiated_by' => $actor->id,
                        'amount_cents' => $remainingCents,
                        'currency' => $payment->currency,
                        'status' => PaymentRefund::STATUS_PENDING,
                        'reason' => 'Customer cancelled the order before delivery; merchant refund must be recorded by an administrator.',
                    ]);
                }
            }

            foreach ($obligations as $obligation) {
                if (in_array($obligation->status, [PaymentObligation::STATUS_PAID, PaymentObligation::STATUS_REFUND_PENDING], true)) {
                    $successfulPaymentCents = (int) $obligation->payments()
                        ->where('status', Payment::STATUS_SUCCESSFUL)
                        ->sum('amount_cents');
                    $confirmedRefundCents = (int) $obligation->payments()
                        ->with('refunds')
                        ->get()
                        ->sum(fn (Payment $payment): int => (int) $payment->refunds
                            ->where('status', PaymentRefund::STATUS_CONFIRMED)
                            ->sum('amount_cents'));
                    $obligation->update([
                        'status' => $successfulPaymentCents > 0 && $confirmedRefundCents >= $successfulPaymentCents
                            ? PaymentObligation::STATUS_REFUNDED
                            : PaymentObligation::STATUS_REFUND_PENDING,
                    ]);
                } else {
                    $obligation->update(['status' => PaymentObligation::STATUS_CANCELLED]);
                }
            }

            $hasUnrecordedRefund = $lockedOrder->payments()
                ->whereHas('refunds', fn ($query) => $query->where('status', PaymentRefund::STATUS_PENDING))
                ->exists();
            $lockedOrder->update([
                'status' => $hasUnrecordedRefund ? 'cancellation_pending' : 'cancelled',
            ]);

            return [
                $lockedOrder->fresh([
                    'items.product.shop',
                    'paymentObligations.payments.refunds',
                    'delivery.rider',
                ]),
                $delivery && in_array($delivery->status, [Delivery::STATUS_ASSIGNED, Delivery::STATUS_ACCEPTED], true)
                    ? $delivery->id
                    : null,
            ];
        });

        if ($deliveryId) {
            $delivery = Delivery::query()->findOrFail($deliveryId);
            $this->deliveryWorkflow->cancel($delivery, $actor, 'Customer cancelled the order before rider pickup.');
            $order->load('delivery.rider');
        }

        return $order;
    }
}
