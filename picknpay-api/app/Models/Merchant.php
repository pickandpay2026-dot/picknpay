<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Merchant extends Model
{
    use HasFactory;

    protected $fillable = [
        'business_name',
        'business_description',
        'contact_phone',
        'contact_email',
        'business_category',
        'status',
        'rejection_reason',
        'reviewed_by',
        'reviewed_at',
    ];

    protected function casts(): array
    {
        return [
            'reviewed_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function reviewedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function shops(): HasMany
    {
        return $this->hasMany(Shop::class);
    }

    public function paymentDestinations(): HasMany
    {
        return $this->hasMany(MerchantPaymentDestination::class);
    }

    public function orders(): HasMany
    {
        return $this->hasMany(MerchantOrder::class);
    }
}
