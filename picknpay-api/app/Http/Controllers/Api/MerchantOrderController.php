<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Delivery;
use App\Models\MerchantOrder;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Payment;
use App\Models\PaymentObligation;
use App\Models\PaymentRefund;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class MerchantOrderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $merchant = $request->user()->merchant;
        if (! $merchant) {
            return response()->json(['message' => 'Merchant application not found.'], 404);
        }

        $validated = $request->validate([
            'search' => ['sometimes', 'nullable', 'string', 'regex:/^#?[0-9]{1,18}$/'],
        ]);
        $search = isset($validated['search']) ? ltrim($validated['search'], '#') : '';

        $orders = MerchantOrder::query()
            ->where('merchant_id', $merchant->id)
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($query) use ($search): void {
                    $query->whereKey((int) $search)
                        ->orWhere('order_id', (int) $search);
                });
            })
            ->with(['items.product.shop', 'paymentObligation.payments', 'order.delivery.rider'])
            ->latest()
            ->paginate(25);

        $orders->getCollection()->each(function (MerchantOrder $merchantOrder): void {
            $order = $merchantOrder->order;
            $payment = $merchantOrder->paymentObligation?->payments->sortByDesc('id')->first();
            $merchantOrder->setAttribute('order_id', $merchantOrder->order_id);
            $merchantOrder->setAttribute('total_cents', $merchantOrder->subtotal_cents);
            $merchantOrder->setAttribute('latest_payment', $payment);
            $merchantOrder->setAttribute('payment_obligation', $merchantOrder->paymentObligation);
            $merchantOrder->setAttribute('delivery', $this->merchantDeliveryData($order?->delivery));
            $merchantOrder->unsetRelation('order');
            $merchantOrder->unsetRelation('paymentObligation');
        });

        return response()->json([
            'data' => $orders->items(),
            'meta' => [
                'current_page' => $orders->currentPage(),
                'last_page' => $orders->lastPage(),
                'per_page' => $orders->perPage(),
                'total' => $orders->total(),
            ],
        ]);
    }

    public function show(Request $request, MerchantOrder $merchantOrder): JsonResponse
    {
        $merchant = $request->user()->merchant;
        if (! $merchant) {
            return response()->json(['message' => 'Merchant application not found.'], 404);
        }

        if ((int) $merchantOrder->merchant_id !== (int) $merchant->id) {
            abort(404);
        }

        $merchantOrder->load(['items.product.shop', 'paymentObligation.payments', 'order.delivery.rider']);
        $order = $merchantOrder->order;
        $items = $merchantOrder->items;
        if ($items->isEmpty()) {
            abort(404);
        }

        $payment = $merchantOrder->paymentObligation?->payments->sortByDesc('id')->first();

        return response()->json([
            'data' => array_merge($order->only([
                'delivery_name',
                'delivery_phone',
                'delivery_address',
                'delivery_city',
                'delivery_notes',
                'created_at',
            ]), [
                'id' => $merchantOrder->id,
                'order_id' => $merchantOrder->order_id,
                'status' => $merchantOrder->status,
                'subtotal_cents' => $merchantOrder->subtotal_cents,
                'total_cents' => $merchantOrder->subtotal_cents,
                'delivery' => $this->merchantDeliveryData($order->delivery),
            ]),
            'items' => $items,
            'payment' => $payment,
            'payment_obligation' => $merchantOrder->paymentObligation,
        ]);
    }

    public function updateItem(Request $request, OrderItem $item): JsonResponse
    {
        $merchant = $request->user()->merchant;
        if (! $merchant || (int) $item->merchant_id !== (int) $merchant->id) {
            abort(404);
        }

        $validated = $request->validate([
            'status' => ['required', 'in:confirmed,cancelled,completed'],
        ]);
        $target = $validated['status'];

        $item = DB::transaction(function () use ($item, $target, $request) {
            $order = Order::query()->whereKey($item->order_id)->lockForUpdate()->firstOrFail();
            $merchantOrder = $item->merchant_order_id
                ? MerchantOrder::query()->whereKey($item->merchant_order_id)->lockForUpdate()->first()
                : null;
            $item = OrderItem::query()->whereKey($item->id)->lockForUpdate()->firstOrFail();
            $allowed = match ($target) {
                'confirmed' => $item->status === 'pending',
                'cancelled' => in_array($item->status, ['pending', 'confirmed'], true),
                'completed' => $item->status === 'confirmed',
                default => false,
            };

            if (! $allowed) {
                abort(422, 'Invalid order-item status transition.');
            }

            $obligation = $merchantOrder?->paymentObligation()->lockForUpdate()->first();
            $relatedPayments = Payment::query()->where(function ($query) use ($order, $merchantOrder, $obligation) {
                $query->where(function ($legacyQuery) use ($order) {
                    $legacyQuery->where('order_id', $order->id)->whereNull('obligation_id');
                });
                if ($merchantOrder) {
                    $query->orWhere('merchant_order_id', $merchantOrder->id);
                }
                if ($obligation) {
                    $query->orWhere('obligation_id', $obligation->id);
                }
            });
            if ($target === 'cancelled' && (clone $relatedPayments)
                ->whereIn('status', [Payment::STATUS_PENDING, Payment::STATUS_PROCESSING])
                ->exists()) {
                abort(409, 'Resolve the active payment attempt before cancelling this order item.');
            }

            $successfulPayment = $target === 'cancelled'
                ? (clone $relatedPayments)->where('status', Payment::STATUS_SUCCESSFUL)->latest('id')->lockForUpdate()->first()
                : null;
            if ($target === 'cancelled' && $successfulPayment && ! $obligation && ! $merchantOrder) {
                abort(409, 'This legacy payment has no merchant order to refund. Contact an administrator.');
            }

            if ($target === 'cancelled') {
                $product = $item->product()->lockForUpdate()->first();
                if ($product) {
                    $product->increment('stock', $item->quantity);
                }

                if ($successfulPayment) {
                    $committedRefundCents = (int) $successfulPayment->refunds()
                        ->whereIn('status', [PaymentRefund::STATUS_PENDING, PaymentRefund::STATUS_CONFIRMED])
                        ->sum('amount_cents');
                    $refundCents = (int) $item->line_total_cents;
                    if ($refundCents + $committedRefundCents > (int) $successfulPayment->amount_cents) {
                        abort(409, 'The cancelled item amount exceeds the unrefunded payment balance.');
                    }

                    $successfulPayment->refunds()->create([
                        'initiated_by' => $request->user()->id,
                        'amount_cents' => $refundCents,
                        'currency' => $successfulPayment->currency,
                        'status' => PaymentRefund::STATUS_PENDING,
                        'reason' => 'Merchant cancelled an order item; the merchant refund must be recorded by an administrator.',
                    ]);
                }
            }

            $item->update(['status' => $target]);
            if ($merchantOrder) {
                $this->refreshMerchantOrderStatus($merchantOrder);
                $merchantOrder->update([
                    'subtotal_cents' => (int) $merchantOrder->items()->where('status', '!=', 'cancelled')->sum('line_total_cents'),
                ]);
            }
            if ($target === 'cancelled' && $obligation && ! $successfulPayment) {
                $remainingCents = (int) $merchantOrder?->items()->where('status', '!=', 'cancelled')->sum('line_total_cents');
                if ($remainingCents > 0) {
                    $obligation->update([
                        'amount_cents' => $obligation->amount_cents === null ? null : $remainingCents,
                        'calculation_base_cents' => $remainingCents,
                        'status' => $obligation->status === PaymentObligation::STATUS_BLOCKED
                            ? PaymentObligation::STATUS_BLOCKED
                            : PaymentObligation::STATUS_UNPAID,
                    ]);
                } else {
                    $obligation->update(['status' => PaymentObligation::STATUS_CANCELLED]);
                }
            } elseif ($target === 'cancelled' && $obligation && $successfulPayment) {
                $remainingCents = (int) $merchantOrder?->items()->where('status', '!=', 'cancelled')->sum('line_total_cents');
                $obligation->update([
                    'amount_cents' => $remainingCents > 0 ? $remainingCents : $obligation->amount_cents,
                    'calculation_base_cents' => $remainingCents,
                    'status' => PaymentObligation::STATUS_REFUND_PENDING,
                ]);
            }
            $this->refreshOrderStatus($order);
            if ($order->items()->where('status', '!=', 'cancelled')->exists()) {
                $activeSubtotal = (int) $order->items()->where('status', '!=', 'cancelled')->sum('line_total_cents');
                $order->update(['subtotal_cents' => $activeSubtotal, 'total_cents' => $activeSubtotal]);
            } elseif ($successfulPayment) {
                $order->update(['status' => 'cancellation_pending', 'subtotal_cents' => 0, 'total_cents' => 0]);
            }

            return $item->fresh();
        });

        return response()->json([
            'message' => 'Order item status updated.',
            'data' => $item,
        ]);
    }

    private function refreshOrderStatus(Order $order): void
    {
        $statuses = $order->items()->where('status', '!=', 'cancelled')->pluck('status');
        $status = 'pending';

        if ($statuses->isEmpty()) {
            $status = 'cancelled';
        } elseif ($statuses->isNotEmpty() && $statuses->every(fn ($value) => $value === 'completed')) {
            $status = 'completed';
        } elseif ($statuses->contains('confirmed') || $statuses->contains('completed')) {
            $status = 'confirmed';
        }

        $order->update(['status' => $status]);
    }

    private function refreshMerchantOrderStatus(MerchantOrder $merchantOrder): void
    {
        $statuses = $merchantOrder->items()->where('status', '!=', 'cancelled')->pluck('status');
        $status = 'pending';

        if ($statuses->isEmpty()) {
            $status = 'cancelled';
        } elseif ($statuses->isNotEmpty() && $statuses->every(fn ($value) => $value === 'completed')) {
            $status = 'completed';
        } elseif ($statuses->contains('confirmed') || $statuses->contains('completed')) {
            $status = 'confirmed';
        }

        $merchantOrder->update(['status' => $status]);
    }

    private function merchantDeliveryData(?Delivery $delivery): ?array
    {
        if (! $delivery) {
            return null;
        }

        return [
            'id' => $delivery->id,
            'status' => $delivery->status,
            'rider' => $delivery->rider ? [
                'name' => $delivery->rider->full_name,
                'vehicle_type' => $delivery->rider->vehicle_type,
            ] : null,
        ];
    }
}
