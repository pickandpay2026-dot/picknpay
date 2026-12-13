<?php

namespace App\Console\Commands;

use App\Models\Payment;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class ExpireStalePayments extends Command
{
    protected $signature = 'payments:expire-stale';

    protected $description = 'Mark old unresolved payment attempts as timed out';

    public function handle(): int
    {
        $cutoff = now()->subMinutes(30);
        $expired = 0;

        Payment::query()
            ->whereIn('status', [Payment::STATUS_PENDING, Payment::STATUS_PROCESSING])
            ->whereNotNull('initiated_at')
            ->where('initiated_at', '<=', $cutoff)
            ->select(['id'])
            ->orderBy('id')
            ->chunkById(100, function ($payments) use (&$expired) {
                foreach ($payments as $payment) {
                    DB::transaction(function () use ($payment, &$expired) {
                        $locked = Payment::query()
                            ->whereKey($payment->id)
                            ->lockForUpdate()
                            ->first();

                        if (! $locked
                            || ! in_array($locked->status, [
                                Payment::STATUS_PENDING,
                                Payment::STATUS_PROCESSING,
                            ], true)
                        ) {
                            return;
                        }

                        $locked->update([
                            'status' => Payment::STATUS_TIMED_OUT,
                            'result_description' => 'Payment reconciliation timed out. Manual review is required if payment was received.',
                            'completed_at' => now(),
                        ]);
                        $expired++;
                    });
                }
            });

        $this->info("Expired {$expired} stale payment attempt(s).");

        return self::SUCCESS;
    }
}
