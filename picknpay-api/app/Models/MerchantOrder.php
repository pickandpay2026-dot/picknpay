<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class MerchantOrder extends Model
{
    protected $fillable = [
        'order_id',
        'merchant_id',
        'status',
        'subtotal_cents',
    ];

    protected function casts(): array
    {
        return [
            'subtotal_cents' => 'integer',
        ];
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function merchant(): BelongsTo
    {
        return $this->belongsTo(Merchant::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function paymentObligation(): HasOne
    {
        return $this->hasOne(PaymentObligation::class)->where('kind', PaymentObligation::KIND_MERCHANT_ORDER);
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }
}
