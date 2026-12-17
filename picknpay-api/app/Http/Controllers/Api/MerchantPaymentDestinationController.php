<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Merchant;
use App\Models\MerchantPaymentDestination;
use App\Models\PaymentObligation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class MerchantPaymentDestinationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $merchant = $this->merchant($request);
        $destinations = $merchant->paymentDestinations()
            ->latest('id')
            ->get()
            ->map(fn (MerchantPaymentDestination $destination): array => $this->destinationData($destination));

        return response()->json(['data' => $destinations]);
    }

    public function store(Request $request): JsonResponse
    {
        $merchant = $this->merchant($request);
        if ($merchant->status !== 'approved') {
            return response()->json(['message' => 'An approved merchant account is required to manage payment destinations.'], 409);
        }

        $validated = $request->validate([
            'type' => ['required', 'in:paybill,till'],
            'label' => ['required', 'string', 'max:80'],
            'destination_number' => ['required', 'string', 'regex:/^[0-9]{5,12}$/'],
            'account_reference' => ['nullable', 'string', 'max:64', 'prohibited_unless:type,paybill'],
        ]);

        $destination = $merchant->paymentDestinations()->create([
            'created_by' => $request->user()->id,
            'type' => $validated['type'],
            'label' => trim($validated['label']),
            'destination_number' => $validated['destination_number'],
            'account_reference' => $validated['account_reference'] ?? null,
            'status' => MerchantPaymentDestination::STATUS_PENDING_REVIEW,
        ]);

        return response()->json([
            'message' => 'Payment destination submitted for administrator verification.',
            'data' => $this->destinationData($destination),
        ], 201);
    }

    public function suspend(Request $request, MerchantPaymentDestination $destination): JsonResponse
    {
        $merchant = $this->merchant($request);
        if ((int) $destination->merchant_id !== (int) $merchant->id) {
            abort(404);
        }

        DB::transaction(function () use ($destination): void {
            $locked = MerchantPaymentDestination::query()
                ->whereKey($destination->id)
                ->lockForUpdate()
                ->firstOrFail();
            if ($locked->status === MerchantPaymentDestination::STATUS_SUSPENDED) {
                return;
            }

            $locked->update([
                'status' => MerchantPaymentDestination::STATUS_SUSPENDED,
                'rejection_reason' => null,
            ]);

            PaymentObligation::query()
                ->where('destination_id', $locked->id)
                ->where('status', PaymentObligation::STATUS_UNPAID)
                ->whereDoesntHave('payments')
                ->update([
                    'destination_id' => null,
                    'destination_snapshot' => null,
                    'status' => PaymentObligation::STATUS_BLOCKED,
                    'blocked_reason' => 'merchant_destination_suspended',
                ]);
        });

        return response()->json([
            'message' => 'Payment destination suspended. Existing payment routing snapshots remain unchanged.',
            'data' => $this->destinationData($destination->fresh()),
        ]);
    }

    private function merchant(Request $request): Merchant
    {
        $merchant = $request->user()->merchant;
        if (! $merchant) {
            abort(404, 'Merchant application not found.');
        }

        return $merchant;
    }

    /**
     * @return array<string, mixed>
     */
    private function destinationData(MerchantPaymentDestination $destination): array
    {
        return [
            'id' => $destination->id,
            'type' => $destination->type,
            'label' => $destination->label,
            'destination_number' => $destination->destination_number,
            'account_reference' => $destination->account_reference,
            'status' => $destination->status,
            'rejection_reason' => $destination->rejection_reason,
            'verified_at' => $destination->verified_at,
            'created_at' => $destination->created_at,
        ];
    }
}
