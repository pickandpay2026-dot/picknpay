<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Payment extends Model
{
    public const STATUS_PENDING = 'pending';

    public const STATUS_PROCESSING = 'processing';

    public const STATUS_SUCCESSFUL = 'successful';

    public const STATUS_FAILED = 'failed';

    public const STATUS_CANCELLED = 'cancelled';

    public const STATUS_TIMED_OUT = 'timed_out';

    protected $fillable = [
        'order_id',
        'merchant_order_id',
        'obligation_id',
        'destination_snapshot',
        'user_id',
        'provider',
        'amount_cents',
        'currency',
        'phone',
        'status',
        'merchant_request_id',
        'checkout_request_id',
        'mpesa_receipt_number',
        'result_code',
        'result_description',
        'provider_response',
        'idempotency_key',
        'initiated_at',
        'completed_at',
    ];

    protected $hidden = [
        'merchant_request_id',
        'checkout_request_id',
        'provider_response',
        'idempotency_key',
    ];

    protected $appends = ['reconciliation_available'];

    protected function casts(): array
    {
        return [
            'amount_cents' => 'integer',
            'result_code' => 'integer',
            'provider_response' => 'array',
            'destination_snapshot' => 'array',
            'initiated_at' => 'datetime',
            'completed_at' => 'datetime',
        ];
    }

    public function getReconciliationAvailableAttribute(): bool
    {
        return (bool) $this->checkout_request_id;
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function merchantOrder(): BelongsTo
    {
        return $this->belongsTo(MerchantOrder::class);
    }

    public function obligation(): BelongsTo
    {
        return $this->belongsTo(PaymentObligation::class, 'obligation_id');
    }

    public function manualReceipt(): HasOne
    {
        return $this->hasOne(ManualPaymentReceipt::class);
    }

    public function refunds(): HasMany
    {
        return $this->hasMany(PaymentRefund::class);
    }
}
