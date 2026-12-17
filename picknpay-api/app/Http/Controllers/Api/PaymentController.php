<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Payment;
use App\Services\DarajaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class PaymentController extends Controller
{
    public function initiate(Request $request, Order $order, DarajaService $daraja): JsonResponse
    {
        if ((int) $order->user_id !== (int) $request->user()->id) {
            abort(404);
        }
        if ($order->paymentObligations()->exists()) {
            return response()->json([
                'message' => 'This checkout has separate merchant payment obligations. Pay each obligation from the order details.',
            ], 409);
        }
        if (! in_array($order->status, ['pending', 'confirmed'], true)) {
            return response()->json(['message' => 'This order is not eligible for payment.'], 422);
        }
        $validated = $request->validate([
            'phone' => ['required', 'string', 'max:32'],
        ]);
        $phone = $this->normalizePhone($validated['phone']);
        if (! $phone) {
            return response()->json(['message' => 'Enter a valid Kenyan M-PESA phone number.'], 422);
        }
        if ($order->total_cents <= 0 || $order->total_cents % 100 !== 0) {
            return response()->json(['message' => 'This order has an invalid payable amount.'], 422);
        }

        $clientKey = $request->header('Idempotency-Key');
        if ($clientKey !== null && (strlen($clientKey) > 128 || trim($clientKey) === '')) {
            return response()->json(['message' => 'The Idempotency-Key header is invalid.'], 422);
        }
        $idempotencyKey = hash('sha256', 'order='.$order->id.'|key='.($clientKey ?: Str::uuid()));

        $attempt = DB::transaction(function () use ($order, $phone, $idempotencyKey) {
            $lockedOrder = Order::query()->whereKey($order->id)->lockForUpdate()->firstOrFail();
            if (! in_array($lockedOrder->status, ['pending', 'confirmed'], true)) {
                abort(422, 'This order is not eligible for payment.');
            }
            if (Payment::query()->where('order_id', $lockedOrder->id)->where('status', Payment::STATUS_SUCCESSFUL)->exists()) {
                abort(409, 'This order is already paid.');
            }

            $existing = Payment::query()->where('idempotency_key', $idempotencyKey)->first();
            if ($existing) {
                return ['payment' => $existing, 'should_initiate' => false];
            }

            $active = Payment::query()
                ->where('order_id', $lockedOrder->id)
                ->whereIn('status', [Payment::STATUS_PENDING, Payment::STATUS_PROCESSING])
                ->latest()
                ->first();
            if ($active) {
                if ($active->status === Payment::STATUS_PENDING
                    && ! $active->checkout_request_id
                ) {
                    $active->update([
                        'status' => Payment::STATUS_PROCESSING,
                        'phone' => $phone,
                        'result_description' => null,
                        'completed_at' => null,
                    ]);

                    return ['payment' => $active, 'should_initiate' => true];
                }

                return ['payment' => $active, 'should_initiate' => false];
            }

            $payment = Payment::create([
                'order_id' => $lockedOrder->id,
                'user_id' => $lockedOrder->user_id,
                'provider' => 'mpesa',
                'amount_cents' => $lockedOrder->total_cents,
                'currency' => 'KES',
                'phone' => $phone,
                'status' => Payment::STATUS_PROCESSING,
                'idempotency_key' => $idempotencyKey,
                'initiated_at' => now(),
            ]);

            return ['payment' => $payment, 'should_initiate' => true];
        });
        $payment = $attempt['payment'];

        if (! $attempt['should_initiate']) {
            return $this->paymentResponse($payment);
        }

        try {
            $callbackUrl = (string) config('services.daraja.callback_url');
            if ($callbackUrl === '') {
                $callbackUrl = rtrim((string) config('app.url'), '/').'/api/payments/callback';
            }
            $response = $daraja->initiateStkPush(
                $payment->phone,
                (int) $payment->amount_cents,
                'PNP-'.$order->id,
                $callbackUrl
            );
        } catch (\Throwable $exception) {
            Log::warning('Daraja STK initiation response was unavailable.', [
                'payment_id' => $payment->id,
                'exception' => $exception::class,
            ]);
            $payment->update([
                'status' => Payment::STATUS_PENDING,
                'result_description' => 'The provider response was unavailable. Check the payment status before retrying.',
            ]);

            return response()->json([
                'message' => 'The M-PESA request result is unknown. Check payment status before retrying.',
                'data' => $this->paymentData($payment->fresh()),
            ], 502);
        }

        $payload = $response->json() ?: [];
        $responseCode = (string) ($payload['ResponseCode'] ?? '');
        if (! $response->successful() || $responseCode !== '0') {
            if ($response->serverError()) {
                $payment->update([
                    'status' => Payment::STATUS_PENDING,
                    'result_description' => 'The provider response was unavailable. Check the payment status before retrying.',
                    'provider_response' => $payload,
                ]);

                return response()->json([
                    'message' => 'The M-PESA request result is unknown. Check payment status before retrying.',
                    'data' => $this->paymentData($payment->fresh()),
                ], 502);
            }

            $payment->update([
                'status' => Payment::STATUS_FAILED,
                'result_code' => is_numeric($payload['ResponseCode'] ?? null) ? (int) $payload['ResponseCode'] : null,
                'result_description' => $payload['errorMessage']
                    ?? $payload['ResponseDescription']
                    ?? 'The provider rejected the payment request.',
                'provider_response' => $payload,
                'completed_at' => now(),
            ]);

            return response()->json([
                'message' => 'M-PESA rejected the payment request.',
                'data' => $this->paymentData($payment->fresh()),
            ], 422);
        }

        if (! is_string($payload['MerchantRequestID'] ?? null)
            || $payload['MerchantRequestID'] === ''
            || ! is_string($payload['CheckoutRequestID'] ?? null)
            || $payload['CheckoutRequestID'] === ''
        ) {
            $payment->update([
                'status' => Payment::STATUS_PENDING,
                'result_description' => 'The provider response was incomplete. Check payment status before retrying.',
                'provider_response' => $payload,
            ]);

            return response()->json([
                'message' => 'The M-PESA request result is unknown. Check payment status before retrying.',
                'data' => $this->paymentData($payment->fresh()),
            ], 502);
        }

        $payment->update([
            'status' => Payment::STATUS_PROCESSING,
            'merchant_request_id' => $payload['MerchantRequestID'],
            'checkout_request_id' => $payload['CheckoutRequestID'],
            'provider_response' => $payload,
        ]);

        return $this->paymentResponse($payment->fresh());
    }

    public function callback(Request $request): JsonResponse
    {
        $payload = $request->json()->all();
        $stk = data_get($payload, 'Body.stkCallback');
        $checkoutRequestId = data_get($stk, 'CheckoutRequestID');
        $merchantRequestId = data_get($stk, 'MerchantRequestID');
        if (! is_string($checkoutRequestId) || $checkoutRequestId === ''
            || ! is_string($merchantRequestId) || $merchantRequestId === ''
        ) {
            return response()->json(['message' => 'Malformed callback.'], 422);
        }

        $payment = Payment::query()
            ->where('checkout_request_id', $checkoutRequestId)
            ->where('merchant_request_id', $merchantRequestId)
            ->with('order')
            ->first();
        if (! $payment) {
            return response()->json(['message' => 'Unknown payment attempt.'], 404);
        }

        // Daraja callbacks are notifications, not authenticated payment proof.
        return response()->json(['message' => 'Payment notification received; reconcile the provider status.'], 202);
    }

    public function reconcile(Request $request, Payment $payment, DarajaService $daraja): JsonResponse
    {
        if ((int) $payment->user_id !== (int) $request->user()->id) {
            abort(404);
        }
        if (! $payment->checkout_request_id) {
            return $this->paymentResponse($payment);
        }
        if (in_array($payment->status, [
            Payment::STATUS_SUCCESSFUL,
            Payment::STATUS_FAILED,
            Payment::STATUS_CANCELLED,
            Payment::STATUS_TIMED_OUT,
        ], true)) {
            return $this->paymentResponse($payment);
        }

        try {
            $response = $daraja->queryStkPush($payment->checkout_request_id);
        } catch (\Throwable $exception) {
            Log::warning('Daraja payment reconciliation request failed.', [
                'payment_id' => $payment->id,
                'exception' => $exception::class,
            ]);

            return response()->json([
                'message' => 'Payment reconciliation is temporarily unavailable.',
                'data' => $this->paymentData($payment->fresh()),
            ], 502);
        }

        $payload = $response->json() ?: [];
        $resultCode = $payload['ResultCode'] ?? null;
        $responseMatchesPayment = ($payload['CheckoutRequestID'] ?? null) === $payment->checkout_request_id
            && ($payload['MerchantRequestID'] ?? null) === $payment->merchant_request_id;
        if ($response->successful()
            && (string) ($payload['ResponseCode'] ?? '') === '0'
            && $responseMatchesPayment
            && is_numeric($resultCode)
        ) {
            DB::transaction(function () use ($payment, $payload, $resultCode) {
                Order::query()->whereKey($payment->order_id)->lockForUpdate()->firstOrFail();
                $locked = Payment::query()->whereKey($payment->id)->lockForUpdate()->firstOrFail();
                if (in_array($locked->status, [
                    Payment::STATUS_SUCCESSFUL,
                    Payment::STATUS_FAILED,
                    Payment::STATUS_CANCELLED,
                    Payment::STATUS_TIMED_OUT,
                ], true)) {
                    return;
                }
                $status = $this->statusFromResultCode((int) $resultCode);
                $description = $payload['ResultDesc'] ?? null;
                if ($status === Payment::STATUS_SUCCESSFUL && $locked->order()->value('status') === 'cancelled') {
                    $description = trim(($description ? $description.' ' : '').'Order was cancelled; manual refund review is required.');
                }
                $locked->update([
                    'status' => $status,
                    'result_code' => (int) $resultCode,
                    'result_description' => $description,
                    'provider_response' => $payload,
                    'completed_at' => now(),
                ]);
            });
        } else {
            $payment->update([
                'result_description' => 'The provider has not confirmed this payment. Check again shortly.',
                'provider_response' => $payload,
            ]);
        }

        return $this->paymentResponse($payment->fresh());
    }

    public function history(Request $request): JsonResponse
    {
        $payments = $request->user()->payments()
            ->with('order:id,status,total_cents')
            ->latest()
            ->paginate(25);

        return response()->json([
            'data' => $payments->items(),
            'meta' => [
                'current_page' => $payments->currentPage(),
                'last_page' => $payments->lastPage(),
                'per_page' => $payments->perPage(),
                'total' => $payments->total(),
            ],
        ]);
    }

    private function statusFromResultCode(int $resultCode): string
    {
        return match ($resultCode) {
            0 => Payment::STATUS_SUCCESSFUL,
            1032 => Payment::STATUS_CANCELLED,
            1037 => Payment::STATUS_TIMED_OUT,
            default => Payment::STATUS_FAILED,
        };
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

    private function paymentResponse(Payment $payment): JsonResponse
    {
        return response()->json([
            'data' => $this->paymentData($payment),
        ]);
    }

    private function paymentData(Payment $payment): array
    {
        return [
            'id' => $payment->id,
            'order_id' => $payment->order_id,
            'amount_cents' => $payment->amount_cents,
            'currency' => $payment->currency,
            'status' => $payment->status,
            'phone' => $payment->phone,
            'mpesa_receipt_number' => $payment->mpesa_receipt_number,
            'result_description' => $payment->result_description,
            'reconciliation_available' => (bool) $payment->checkout_request_id,
            'initiated_at' => $payment->initiated_at,
            'completed_at' => $payment->completed_at,
        ];
    }
}
