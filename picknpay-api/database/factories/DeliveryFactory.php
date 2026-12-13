<?php

namespace Database\Factories;

use App\Models\Delivery;
use App\Models\Order;
use App\Models\Rider;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Delivery>
 */
class DeliveryFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'order_id' => Order::query()->latest('id')->value('id'),
            'rider_id' => Rider::query()->latest('id')->value('id'),
            'assigned_by' => User::query()->where('role', User::ROLE_ADMINISTRATOR)->latest('id')->value('id'),
            'status' => Delivery::STATUS_ASSIGNED,
            'reason' => null,
        ];
    }

    public function forOrder(Order $order): static
    {
        return $this->state(fn (): array => ['order_id' => $order->id]);
    }

    public function forRider(Rider $rider): static
    {
        return $this->state(fn (): array => ['rider_id' => $rider->id]);
    }

    public function assignedBy(User $user): static
    {
        return $this->state(fn (): array => ['assigned_by' => $user->id]);
    }
}
