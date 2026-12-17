<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ManualPaymentReceipt;
use App\Models\Payment;
use App\Models\PaymentObligation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PaymentObligationController extends Controller
{
    public function submitManualReceipt(Request $request, PaymentObligation $obligation): JsonResponse
    {
        if ((int) $obligation->order()->value('user_id') !== (int) $request->user()->id) {
            abort(404);
        }
        if ($request->hasFile('screenshot') || $request->hasFile('receipt_image')) {
            return response()->json(['message' => 'Receipt screenshots are not accepted as payment verification.'], 422);
        }

        $validated = $request->validate([
            'receipt_number' => ['required', 'string', 'alpha_num', 'min:8', 'max:64'],
            'phone' => ['required', 'string', 'max:32'],
        ]);
        $phone = $this->normalizePhone($validated['phone']);
        if (! $phone) {
            return response()->json(['message' => 'Enter a valid Kenyan M-PESA phone number.'], 422);
        }

        $receiptNumber = strtoupper($validated['receipt_number']);
        $clientKey = $request->header('Idempotency-Key');
        if ($clientKey !== null && (strlen($clientKey) > 128 || trim($clientKey) === '')) {
            return response()->json(['message' => 'The Idempotency-Key header is invalid.'], 422);
        }
        $idempotencyKey = hash('sha256', 'obligation='.$obligation->id.'|key='.($clientKey ?: Str::uuid()));

        $payment = DB::transaction(function () use ($obligation, $request, $receiptNumber, $phone, $idempotencyKey): Payment {
            $locked = PaymentObligation::query()
                ->whereKey($obligation->id)
                ->lockForUpdate()
                ->firstOrFail();
            if ((int) $locked->order()->value('user_id') !== (int) $request->user()->id) {
                abort(404);
            }

            $existing = Payment::query()->where('idempotency_key', $idempotencyKey)->first();
            if ($existing) {
                $existingReceipt = $existing->manualReceipt;
                if ($existingReceipt?->receipt_number !== $receiptNumber || $existing->phone !== $phone) {
                    abort(409, 'This idempotency key has already been used for a different receipt submission.');
                }

                return $existing;
            }

            if ($locked->kind !== PaymentObligation::KIND_MERCHANT_ORDER
                || $locked->status !== PaymentObligation::STATUS_UNPAID
                || ! is_int($locked->amount_cents)
                || $locked->amount_cents <= 0
                || $locked->amount_cents % 100 !== 0
            ) {
                abort(409, 'This payment obligation is not available for manual M-PESA payment.');
            }

            $snapshot = $locked->destination_snapshot;
            if (! is_array($snapshot)
                || ! in_array($snapshot['type'] ?? null, ['paybill', 'till'], true)
            ) {
                abort(409, 'This merchant has no verified manual M-PESA destination for this order.');
            }

            if (ManualPaymentReceipt::query()->where('receipt_number', $receiptNumber)->exists()) {
                abort(409, 'This M-PESA receipt number has already been submitted.');
            }

            $activeAttempt = $locked->payments()
                ->whereIn('status', [Payment::STATUS_PENDING, Payment::STATUS_PROCESSING, Payment::STATUS_SUCCESSFUL])
                ->latest('id')
                ->first();
            if ($activeAttempt) {
                abort(409, 'A payment attempt is already awaiting verification for this merchant order.');
            }

            $payment = $locked->payments()->create([
                'order_id' => $locked->order_id,
                'merchant_order_id' => $locked->merchant_order_id,
                'user_id' => $request->user()->id,
                'provider' => 'mpesa_manual',
                'amount_cents' => $locked->amount_cents,
                'currency' => $locked->currency,
                'phone' => $phone,
                'status' => Payment::STATUS_PROCESSING,
                'result_description' => 'Receipt submitted. Payment is unverified and awaits administrator reconciliation against the merchant statement.',
                'destination_snapshot' => $snapshot,
                'idempotency_key' => $idempotencyKey,
                'initiated_at' => now(),
            ]);

            $payment->manualReceipt()->create([
                'user_id' => $request->user()->id,
                'receipt_number' => $receiptNumber,
                'status' => ManualPaymentReceipt::STATUS_SUBMITTED,
                'submitted_at' => now(),
            ]);
            $locked->update(['status' => PaymentObligation::STATUS_PENDING]);

            return $payment;
        });

        return response()->json([
            'message' => 'Receipt submitted. The payment remains unverified until the merchant payment record is checked.',
            'data' => $this->paymentData($payment->fresh(['manualReceipt', 'obligation'])),
        ], 202);
    }

    private function normalizePhone(string $phone): ?string
    {
        $digits = preg_replace('/[^0-9]/', '', $phone);
        if (str_starts_with($digits, '0') && strlen($digits) === 10) {
            $digits = '254'.substr($digits, 1);
        }
        if (str_starts_with($digits, '254') && strlen($digits) === 12) {
            return $digits;
        }

        return null;
    }

    /**
     * @return array<string, mixed>
     */
    private function paymentData(Payment $payment): array
    {
        return [
            'id' => $payment->id,
            'obligation_id' => $payment->obligation_id,
            'merchant_order_id' => $payment->merchant_order_id,
            'amount_cents' => $payment->amount_cents,
            'currency' => $payment->currency,
            'status' => $payment->status,
            'result_description' => $payment->result_description,
            'manual_receipt_status' => $payment->manualReceipt?->status,
            'reconciliation_available' => false,
            'initiated_at' => $payment->initiated_at,
            'completed_at' => $payment->completed_at,
        ];
    }
}
