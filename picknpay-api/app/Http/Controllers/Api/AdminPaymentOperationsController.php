<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ManualPaymentReceipt;
use App\Models\MerchantPaymentDestination;
use App\Models\Order;
use App\Models\Payment;
use App\Models\PaymentObligation;
use App\Models\PaymentRefund;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminPaymentOperationsController extends Controller
{
    public function destinations(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['sometimes', 'in:pending_review,verified,rejected,suspended'],
        ]);
        $destinations = MerchantPaymentDestination::query()
            ->with('merchant:id,business_name')
            ->when(isset($validated['status']), fn ($query) => $query->where('status', $validated['status']))
            ->latest('id')
            ->paginate(25);

        return response()->json([
            'data' => $destinations->getCollection()->map(fn (MerchantPaymentDestination $destination): array => [
                'id' => $destination->id,
                'merchant_id' => $destination->merchant_id,
                'merchant_name' => $destination->merchant?->business_name,
                'type' => $destination->type,
                'label' => $destination->label,
                'destination_number' => $destination->destination_number,
                'account_reference' => $destination->account_reference,
                'status' => $destination->status,
                'verification_reference' => $destination->verification_reference,
                'rejection_reason' => $destination->rejection_reason,
                'created_at' => $destination->created_at,
                'verified_at' => $destination->verified_at,
            ]),
            'meta' => [
                'current_page' => $destinations->currentPage(),
                'last_page' => $destinations->lastPage(),
                'total' => $destinations->total(),
            ],
        ]);
    }

    public function verifyDestination(Request $request, MerchantPaymentDestination $destination): JsonResponse
    {
        $validated = $request->validate([
            'verification_reference' => ['required', 'string', 'min:4', 'max:120'],
        ]);

        DB::transaction(function () use ($request, $destination, $validated): void {
            $locked = MerchantPaymentDestination::query()
                ->whereKey($destination->id)
                ->lockForUpdate()
                ->firstOrFail();
            if ($locked->status === MerchantPaymentDestination::STATUS_VERIFIED) {
                return;
            }
            if ($locked->status !== MerchantPaymentDestination::STATUS_PENDING_REVIEW) {
                abort(409, 'Only a destination awaiting review can be verified.');
            }
            if (! in_array($locked->type, [
                MerchantPaymentDestination::TYPE_PAYBILL,
                MerchantPaymentDestination::TYPE_TILL,
            ], true)) {
                abort(409, 'Merchant STK routing is unavailable until merchant Daraja credentials are authorized.');
            }

            $locked->update([
                'status' => MerchantPaymentDestination::STATUS_VERIFIED,
                'verified_by' => $request->user()->id,
                'verified_at' => now(),
                'verification_reference' => trim($validated['verification_reference']),
                'rejection_reason' => null,
            ]);

            PaymentObligation::query()
                ->where('payee_merchant_id', $locked->merchant_id)
                ->where('kind', PaymentObligation::KIND_MERCHANT_ORDER)
                ->where('status', PaymentObligation::STATUS_BLOCKED)
                ->whereNotNull('amount_cents')
                ->where('amount_cents', '>', 0)
                ->whereDoesntHave('payments')
                ->lockForUpdate()
                ->get()
                ->each(function (PaymentObligation $obligation) use ($locked): void {
                    if ($obligation->amount_cents % 100 !== 0) {
                        return;
                    }

                    $obligation->update([
                        'destination_id' => $locked->id,
                        'destination_snapshot' => $locked->routingSnapshot(),
                        'status' => PaymentObligation::STATUS_UNPAID,
                        'blocked_reason' => null,
                    ]);
                });
        });

        return response()->json([
            'message' => 'Destination verified from the external merchant M-PESA account records.',
            'data' => $this->destinationData($destination->fresh()),
        ]);
    }

    public function rejectDestination(Request $request, MerchantPaymentDestination $destination): JsonResponse
    {
        $validated = $request->validate([
            'reason' => ['required', 'string', 'min:5', 'max:1000'],
        ]);

        $destination = DB::transaction(function () use ($request, $destination, $validated): MerchantPaymentDestination {
            $locked = MerchantPaymentDestination::query()
                ->whereKey($destination->id)
                ->lockForUpdate()
                ->firstOrFail();
            if ($locked->status !== MerchantPaymentDestination::STATUS_PENDING_REVIEW) {
                abort(409, 'Only a destination awaiting review can be rejected.');
            }

            $locked->update([
                'status' => MerchantPaymentDestination::STATUS_REJECTED,
                'verified_by' => $request->user()->id,
                'rejection_reason' => trim($validated['reason']),
            ]);

            return $locked;
        });

        return response()->json([
            'message' => 'Payment destination rejected.',
            'data' => $this->destinationData($destination->fresh()),
        ]);
    }

    public function obligations(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['sometimes', 'in:blocked,unpaid,pending,paid,failed,refund_pending,refunded'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'search' => ['sometimes', 'nullable', 'string', 'regex:/^#?[0-9]{1,18}$/'],
        ]);
        $search = isset($validated['search']) ? (int) ltrim($validated['search'], '#') : null;
        $obligations = PaymentObligation::query()
            ->with([
                'order:id,user_id,status,total_cents',
                'order.user:id,name,email',
                'merchantOrder.merchant:id,business_name',
                'payments.manualReceipt',
            ])
            ->when(isset($validated['status']), fn ($query) => $query->where('status', $validated['status']))
            ->when($search !== null, fn ($query) => $query->where(fn ($query) => $query
                ->where('order_id', $search)
                ->orWhere('merchant_order_id', $search)))
            ->latest('id')
            ->paginate((int) ($validated['per_page'] ?? 25));

        return response()->json([
            'data' => $obligations->items(),
            'meta' => [
                'current_page' => $obligations->currentPage(),
                'last_page' => $obligations->lastPage(),
                'per_page' => $obligations->perPage(),
                'total' => $obligations->total(),
            ],
        ]);
    }

    public function manualPayments(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['sometimes', 'in:processing,successful,failed'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'search' => ['sometimes', 'nullable', 'string', 'regex:/^#?[0-9]{1,18}$/'],
        ]);
        $search = isset($validated['search']) ? (int) ltrim($validated['search'], '#') : null;
        $payments = Payment::query()
            ->where('provider', 'mpesa_manual')
            ->with(['manualReceipt', 'user:id,name,email', 'order:id,status,total_cents', 'obligation', 'merchantOrder.merchant:id,business_name'])
            ->when(isset($validated['status']), fn ($query) => $query->where('status', $validated['status']))
            ->when($search !== null, fn ($query) => $query->where(function ($query) use ($search): void {
                $query->where('order_id', $search)
                    ->orWhere('merchant_order_id', $search);
            }))
            ->latest('id')
            ->paginate((int) ($validated['per_page'] ?? 25));

        return response()->json([
            'data' => $payments->items(),
            'meta' => [
                'current_page' => $payments->currentPage(),
                'last_page' => $payments->lastPage(),
                'total' => $payments->total(),
            ],
        ]);
    }

    public function resolveManualPayment(Request $request, Payment $payment): JsonResponse
    {
        $validated = $request->validate([
            'decision' => ['required', 'in:verified,rejected'],
            'verification_reference' => ['required', 'string', 'min:4', 'max:120'],
            'verification_notes' => ['nullable', 'string', 'max:2000'],
            'verified_receipt_number' => ['required_if:decision,verified', 'nullable', 'string', 'alpha_num', 'min:8', 'max:64'],
            'verified_amount_cents' => ['required_if:decision,verified', 'nullable', 'integer', 'min:1'],
            'verified_destination_number' => ['required_if:decision,verified', 'nullable', 'string', 'regex:/^[0-9]{5,12}$/'],
            'reason' => ['required_if:decision,rejected', 'nullable', 'string', 'min:5', 'max:1000'],
        ]);

        $payment = DB::transaction(function () use ($request, $payment, $validated): Payment {
            $lockedPayment = Payment::query()
                ->whereKey($payment->id)
                ->lockForUpdate()
                ->firstOrFail();
            if ($lockedPayment->provider !== 'mpesa_manual' || ! $lockedPayment->obligation_id) {
                abort(409, 'This payment is not a manual merchant-order attempt.');
            }

            $receipt = ManualPaymentReceipt::query()
                ->where('payment_id', $lockedPayment->id)
                ->lockForUpdate()
                ->firstOrFail();
            if ($receipt->status !== ManualPaymentReceipt::STATUS_SUBMITTED) {
                if ($receipt->status === $validated['decision']
                    && in_array($lockedPayment->status, [Payment::STATUS_SUCCESSFUL, Payment::STATUS_FAILED], true)
                ) {
                    return $lockedPayment;
                }
                abort(409, 'This receipt has already been resolved.');
            }

            $obligation = PaymentObligation::query()
                ->whereKey($lockedPayment->obligation_id)
                ->lockForUpdate()
                ->firstOrFail();
            if ($validated['decision'] === 'verified') {
                $snapshot = $lockedPayment->destination_snapshot;
                if (! is_array($snapshot)
                    || strtoupper((string) $validated['verified_receipt_number']) !== $receipt->receipt_number
                    || (int) $validated['verified_amount_cents'] !== (int) $lockedPayment->amount_cents
                    || (string) $validated['verified_destination_number'] !== (string) ($snapshot['destination_number'] ?? '')
                ) {
                    abort(422, 'Verified receipt, amount, and destination must match the merchant payment statement and the payment attempt.');
                }
                if ($obligation->payments()
                    ->where('id', '!=', $lockedPayment->id)
                    ->where('status', Payment::STATUS_SUCCESSFUL)
                    ->exists()
                ) {
                    abort(409, 'This obligation already has a verified successful payment.');
                }

                $receipt->update([
                    'status' => ManualPaymentReceipt::STATUS_VERIFIED,
                    'resolved_by' => $request->user()->id,
                    'resolution_reference' => trim($validated['verification_reference']),
                    'resolution_notes' => $validated['verification_notes'] ?? null,
                    'resolved_at' => now(),
                ]);
                $lockedPayment->update([
                    'status' => Payment::STATUS_SUCCESSFUL,
                    'mpesa_receipt_number' => $receipt->receipt_number,
                    'result_code' => 0,
                    'result_description' => 'Manually verified against the merchant M-PESA payment statement by an administrator.',
                    'completed_at' => now(),
                ]);
                $obligation->update([
                    'status' => PaymentObligation::STATUS_PAID,
                    'blocked_reason' => null,
                ]);
            } else {
                $receipt->update([
                    'status' => ManualPaymentReceipt::STATUS_REJECTED,
                    'resolved_by' => $request->user()->id,
                    'resolution_reference' => trim($validated['verification_reference']),
                    'resolution_notes' => trim($validated['reason']),
                    'resolved_at' => now(),
                ]);
                $lockedPayment->update([
                    'status' => Payment::STATUS_FAILED,
                    'result_description' => trim($validated['reason']),
                    'completed_at' => now(),
                ]);
                $hasOtherActiveAttempt = $obligation->payments()
                    ->where('id', '!=', $lockedPayment->id)
                    ->whereIn('status', [Payment::STATUS_PENDING, Payment::STATUS_PROCESSING, Payment::STATUS_SUCCESSFUL])
                    ->exists();
                $obligation->update([
                    'status' => $hasOtherActiveAttempt
                        ? PaymentObligation::STATUS_PENDING
                        : PaymentObligation::STATUS_UNPAID,
                ]);
            }

            return $lockedPayment;
        });

        return response()->json([
            'message' => $validated['decision'] === 'verified'
                ? 'Manual M-PESA payment verified against the merchant statement.'
                : 'Manual payment receipt rejected.',
            'data' => $payment->fresh(['manualReceipt', 'obligation']),
        ]);
    }

    public function refunds(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['sometimes', 'in:pending,confirmed,rejected'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'search' => ['sometimes', 'nullable', 'string', 'regex:/^#?[0-9]{1,18}$/'],
        ]);
        $search = isset($validated['search']) ? (int) ltrim($validated['search'], '#') : null;

        $refunds = PaymentRefund::query()
            ->with([
                'payment:id,order_id,obligation_id,merchant_order_id,amount_cents,currency,status,mpesa_receipt_number',
                'payment.order:id,user_id,status',
                'payment.order.user:id,name,email',
                'payment.obligation.merchantOrder.merchant:id,business_name',
                'initiatedBy:id,name',
                'resolvedBy:id,name',
            ])
            ->when(isset($validated['status']), fn ($query) => $query->where('status', $validated['status']))
            ->when($search !== null, fn ($query) => $query->whereHas('payment', fn ($paymentQuery) => $paymentQuery
                ->where('order_id', $search)
                ->orWhere('merchant_order_id', $search)))
            ->latest('id')
            ->paginate((int) ($validated['per_page'] ?? 25));

        return response()->json([
            'data' => $refunds->getCollection()->map(fn (PaymentRefund $refund): array => [
                'id' => $refund->id,
                'amount_cents' => $refund->amount_cents,
                'currency' => $refund->currency,
                'status' => $refund->status,
                'reason' => $refund->reason,
                'provider_reference' => $refund->provider_reference,
                'resolution_notes' => $refund->resolution_notes,
                'created_at' => $refund->created_at,
                'resolved_at' => $refund->resolved_at,
                'initiated_by' => $refund->initiatedBy?->name,
                'resolved_by' => $refund->resolvedBy?->name,
                'payment' => [
                    'id' => $refund->payment?->id,
                    'order_id' => $refund->payment?->order_id,
                    'merchant_order_id' => $refund->payment?->merchant_order_id,
                    'status' => $refund->payment?->status,
                    'amount_cents' => $refund->payment?->amount_cents,
                    'currency' => $refund->payment?->currency,
                    'receipt_number' => $refund->payment?->mpesa_receipt_number,
                ],
                'order' => [
                    'id' => $refund->payment?->order?->id,
                    'status' => $refund->payment?->order?->status,
                    'customer_name' => $refund->payment?->order?->user?->name,
                    'customer_email' => $refund->payment?->order?->user?->email,
                ],
                'merchant_name' => $refund->payment?->obligation?->merchantOrder?->merchant?->business_name,
            ]),
            'meta' => [
                'current_page' => $refunds->currentPage(),
                'last_page' => $refunds->lastPage(),
                'per_page' => $refunds->perPage(),
                'total' => $refunds->total(),
            ],
        ]);
    }

    public function resolveRefund(Request $request, PaymentRefund $refund): JsonResponse
    {
        $validated = $request->validate([
            'provider_reference' => ['required', 'string', 'min:4', 'max:120'],
            'resolution_notes' => ['nullable', 'string', 'max:2000'],
        ]);

        $refund = DB::transaction(function () use ($request, $refund, $validated): PaymentRefund {
            $lockedRefund = PaymentRefund::query()->whereKey($refund->id)->lockForUpdate()->firstOrFail();
            if ($lockedRefund->status === PaymentRefund::STATUS_CONFIRMED) {
                if ($lockedRefund->provider_reference === trim($validated['provider_reference'])) {
                    return $lockedRefund;
                }
                abort(409, 'This refund has already been recorded with a different reference.');
            }
            if ($lockedRefund->status !== PaymentRefund::STATUS_PENDING) {
                abort(409, 'Only a pending merchant refund can be recorded.');
            }

            $payment = Payment::query()->whereKey($lockedRefund->payment_id)->lockForUpdate()->firstOrFail();
            $order = Order::query()->whereKey($payment->order_id)->lockForUpdate()->firstOrFail();
            $obligation = $payment->obligation_id
                ? PaymentObligation::query()->whereKey($payment->obligation_id)->lockForUpdate()->first()
                : null;

            $lockedRefund->update([
                'status' => PaymentRefund::STATUS_CONFIRMED,
                'resolved_by' => $request->user()->id,
                'provider_reference' => trim($validated['provider_reference']),
                'resolution_notes' => isset($validated['resolution_notes']) ? trim($validated['resolution_notes']) : null,
                'resolved_at' => now(),
            ]);

            if ($obligation) {
                $successfulPaymentCents = (int) $obligation->payments()
                    ->where('status', Payment::STATUS_SUCCESSFUL)
                    ->sum('amount_cents');
                $confirmedRefundCents = (int) $obligation->payments()
                    ->with('refunds')
                    ->get()
                    ->sum(fn (Payment $successfulPayment): int => (int) $successfulPayment->refunds
                        ->where('status', PaymentRefund::STATUS_CONFIRMED)
                        ->sum('amount_cents'));
                $hasPendingRefund = $obligation->payments()
                    ->whereHas('refunds', fn ($query) => $query->where('status', PaymentRefund::STATUS_PENDING))
                    ->exists();

                $obligation->update([
                    'status' => $successfulPaymentCents > 0 && $confirmedRefundCents >= $successfulPaymentCents
                        ? PaymentObligation::STATUS_REFUNDED
                        : ($hasPendingRefund
                            ? PaymentObligation::STATUS_REFUND_PENDING
                            : PaymentObligation::STATUS_PAID),
                ]);
            }

            if ($order->status === 'cancellation_pending') {
                $successfulPayments = Payment::query()
                    ->where('order_id', $order->id)
                    ->where('status', Payment::STATUS_SUCCESSFUL)
                    ->get();
                $allRefundsRecorded = $successfulPayments->every(function (Payment $successfulPayment): bool {
                    $confirmedCents = (int) $successfulPayment->refunds()
                        ->where('status', PaymentRefund::STATUS_CONFIRMED)
                        ->sum('amount_cents');

                    return $confirmedCents >= (int) $successfulPayment->amount_cents;
                });

                if ($allRefundsRecorded) {
                    $order->update(['status' => 'cancelled']);
                }
            }

            return $lockedRefund->fresh(['payment.order', 'resolvedBy']);
        });

        return response()->json([
            'message' => 'Merchant refund recorded against the external payment reference.',
            'data' => $refund,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function destinationData(MerchantPaymentDestination $destination): array
    {
        return [
            'id' => $destination->id,
            'merchant_id' => $destination->merchant_id,
            'type' => $destination->type,
            'label' => $destination->label,
            'destination_number' => $destination->destination_number,
            'account_reference' => $destination->account_reference,
            'status' => $destination->status,
            'verification_reference' => $destination->verification_reference,
            'rejection_reason' => $destination->rejection_reason,
            'verified_at' => $destination->verified_at,
        ];
    }
}
