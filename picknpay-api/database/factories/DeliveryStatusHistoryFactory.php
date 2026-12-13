<?php

namespace Database\Factories;

use App\Models\Delivery;
use App\Models\DeliveryStatusHistory;
use App\Models\Rider;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<DeliveryStatusHistory>
 */
class DeliveryStatusHistoryFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'delivery_id' => Delivery::query()->latest('id')->value('id'),
            'from_status' => null,
            'to_status' => Delivery::STATUS_ASSIGNED,
            'from_rider_id' => null,
            'to_rider_id' => Rider::query()->latest('id')->value('id'),
            'actor_id' => User::query()->where('role', User::ROLE_ADMINISTRATOR)->latest('id')->value('id'),
            'reason' => null,
            'created_at' => now(),
        ];
    }
}
