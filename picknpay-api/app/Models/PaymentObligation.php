<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PaymentObligation extends Model
{
    public const KIND_MERCHANT_ORDER = 'merchant_order';

    public const KIND_SERVICE_FEE = 'service_fee';

    public const STATUS_BLOCKED = 'blocked';

    public const STATUS_UNPAID = 'unpaid';

    public const STATUS_PENDING = 'pending';

    public const STATUS_PAID = 'paid';

    public const STATUS_FAILED = 'failed';

    public const STATUS_REFUND_PENDING = 'refund_pending';

    public const STATUS_REFUNDED = 'refunded';

    public const STATUS_CANCELLED = 'cancelled';

    protected $fillable = [
        'order_id',
        'merchant_order_id',
        'payee_merchant_id',
        'destination_id',
        'kind',
        'amount_cents',
        'calculation_base_cents',
        'currency',
        'status',
        'blocked_reason',
        'destination_snapshot',
        'idempotency_key',
    ];

    protected $hidden = [
        'idempotency_key',
    ];

    protected function casts(): array
    {
        return [
            'amount_cents' => 'integer',
            'calculation_base_cents' => 'integer',
            'destination_snapshot' => 'array',
        ];
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function merchantOrder(): BelongsTo
    {
        return $this->belongsTo(MerchantOrder::class);
    }

    public function payeeMerchant(): BelongsTo
    {
        return $this->belongsTo(Merchant::class, 'payee_merchant_id');
    }

    public function destination(): BelongsTo
    {
        return $this->belongsTo(MerchantPaymentDestination::class, 'destination_id');
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class, 'obligation_id');
    }
}
