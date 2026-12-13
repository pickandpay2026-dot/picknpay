<?php

namespace Tests\Feature;

use App\Models\Rider;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class RiderFoundationTest extends TestCase
{
    use DatabaseTransactions;

    public function test_customer_can_create_a_pending_rider_profile_without_role_change(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);

        $rider = $customer->rider()->create([
            'full_name' => 'Rider Foundation Test',
            'phone' => '254712345678',
            'vehicle_type' => 'motorcycle',
            'vehicle_registration' => 'KDA 123A',
            'license_number' => 'DL-123456',
        ]);
        $rider = $rider->fresh();

        $this->assertSame(Rider::STATUS_PENDING, $rider->status);
        $this->assertSame(Rider::AVAILABILITY_OFFLINE, $rider->availability);
        $this->assertSame(User::ROLE_CUSTOMER, $customer->fresh()->role);
        $this->assertSame($rider->id, $customer->fresh()->rider->id);
    }

    public function test_rider_profile_rejects_invalid_status_value(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        $rider = $customer->rider()->create([
            'full_name' => 'Rider Constraint Test',
            'phone' => '254700000000',
            'vehicle_type' => 'bicycle',
        ]);

        try {
            $rider->update(['status' => 'invalid-status']);
            $this->fail('Invalid rider status was accepted.');
        } catch (QueryException) {
            $this->assertTrue(true);
        }
    }

    public function test_rider_profile_rejects_invalid_availability_value(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        $rider = $customer->rider()->create([
            'full_name' => 'Rider Availability Constraint Test',
            'phone' => '254700000001',
            'vehicle_type' => 'bicycle',
        ]);

        try {
            $rider->update(['availability' => 'invalid-availability']);
            $this->fail('Invalid rider availability was accepted.');
        } catch (QueryException) {
            $this->assertTrue(true);
        }
    }
}
