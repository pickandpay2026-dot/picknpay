<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ServiceSlot extends Model
{
    public const STATUS_AVAILABLE = 'available';

    public const STATUS_BOOKED = 'booked';

    public const STATUS_UNAVAILABLE = 'unavailable';

    public const STATUS_COMPLETED = 'completed';

    protected $fillable = [
        'service_provider_id',
        'service_id',
        'created_by',
        'starts_at',
        'ends_at',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
        ];
    }

    public function provider(): BelongsTo
    {
        return $this->belongsTo(ServiceProvider::class, 'service_provider_id');
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(ServiceListing::class, 'service_id');
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(ServiceBooking::class, 'service_slot_id');
    }
}
