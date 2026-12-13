<?php

namespace App\Models;

use Database\Factories\DeliveryStatusHistoryFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DeliveryStatusHistory extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'delivery_id',
        'from_status',
        'to_status',
        'from_rider_id',
        'to_rider_id',
        'actor_id',
        'reason',
        'created_at',
    ];

    /** @use HasFactory<DeliveryStatusHistoryFactory> */
    use HasFactory;

    protected function casts(): array
    {
        return ['created_at' => 'datetime'];
    }

    public function delivery(): BelongsTo
    {
        return $this->belongsTo(Delivery::class);
    }

    public function actor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actor_id');
    }

    public function fromRider(): BelongsTo
    {
        return $this->belongsTo(Rider::class, 'from_rider_id');
    }

    public function toRider(): BelongsTo
    {
        return $this->belongsTo(Rider::class, 'to_rider_id');
    }
}
