<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class MerchantPaymentDestination extends Model
{
    public const TYPE_PAYBILL = 'paybill';

    public const TYPE_TILL = 'till';

    public const TYPE_MERCHANT_STK = 'merchant_stk';

    public const STATUS_PENDING_REVIEW = 'pending_review';

    public const STATUS_VERIFIED = 'verified';

    public const STATUS_REJECTED = 'rejected';

    public const STATUS_SUSPENDED = 'suspended';

    protected $fillable = [
        'merchant_id',
        'created_by',
        'verified_by',
        'type',
        'label',
        'destination_number',
        'account_reference',
        'credential_reference',
        'status',
        'rejection_reason',
        'verified_at',
        'verification_reference',
    ];

    protected $hidden = [
        'credential_reference',
    ];

    protected function casts(): array
    {
        return [
            'credential_reference' => 'encrypted',
            'verified_at' => 'datetime',
        ];
    }

    public function merchant(): BelongsTo
    {
        return $this->belongsTo(Merchant::class);
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function verifiedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }

    public function obligations(): HasMany
    {
        return $this->hasMany(PaymentObligation::class, 'destination_id');
    }

    /**
     * @return array{id: int, type: string, label: string, destination_number: string, account_reference: ?string}
     */
    public function routingSnapshot(): array
    {
        return [
            'id' => $this->id,
            'type' => $this->type,
            'label' => $this->label,
            'destination_number' => $this->destination_number,
            'account_reference' => $this->account_reference,
        ];
    }
}
