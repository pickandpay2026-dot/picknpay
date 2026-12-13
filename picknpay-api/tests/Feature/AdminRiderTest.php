<?php

namespace Tests\Feature;

use App\Models\Rider;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminRiderTest extends TestCase
{
    use DatabaseTransactions;

    public function test_guest_and_customer_cannot_manage_riders(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        $rider = $customer->rider()->create([
            'full_name' => $customer->name,
            'phone' => '0712345678',
            'vehicle_type' => 'bicycle',
        ]);

        $this->getJson('/api/admin/riders')->assertUnauthorized();
        $this->patchJson("/api/admin/riders/{$rider->id}/approve")
            ->assertUnauthorized();

        Sanctum::actingAs($customer);
        $this->getJson('/api/admin/riders')->assertForbidden();
        $this->patchJson("/api/admin/riders/{$rider->id}/approve")
            ->assertForbidden();
    }

    public function test_admin_can_list_view_and_approve_a_pending_rider(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMINISTRATOR]);
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        $rider = $customer->rider()->create([
            'full_name' => $customer->name,
            'phone' => '+254712345678',
            'vehicle_type' => 'motorcycle',
            'status' => Rider::STATUS_PENDING,
        ]);

        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/riders')
            ->assertOk()
            ->assertJsonPath('data.0.id', $rider->id);

        $this->getJson("/api/admin/riders/{$rider->id}")
            ->assertOk()
            ->assertJsonPath('data.status', Rider::STATUS_PENDING);

        $this->patchJson("/api/admin/riders/{$rider->id}/approve")
            ->assertOk()
            ->assertJsonPath('data.status', Rider::STATUS_APPROVED)
            ->assertJsonPath('data.user.role', User::ROLE_DELIVERY_RIDER);

        $this->assertSame(User::ROLE_DELIVERY_RIDER, $customer->fresh()->role);
        $this->assertSame(Rider::STATUS_APPROVED, $rider->fresh()->status);
        $this->assertSame(Rider::AVAILABILITY_OFFLINE, $rider->fresh()->availability);
        $this->assertDatabaseHas('rider_status_histories', [
            'rider_id' => $rider->id,
            'from_status' => Rider::STATUS_PENDING,
            'to_status' => Rider::STATUS_APPROVED,
            'changed_by' => $admin->id,
        ]);
    }

    public function test_admin_can_search_riders_case_insensitively(): void
    {
        $administrator = User::factory()->create(['role' => User::ROLE_ADMINISTRATOR]);
        $riderUser = User::factory()->create(['role' => User::ROLE_CUSTOMER, 'name' => 'Njeri Kamau']);
        $rider = $riderUser->rider()->create([
            'full_name' => 'Njeri Kamau',
            'phone' => '0712345678',
            'vehicle_type' => 'bicycle',
        ]);
        Sanctum::actingAs($administrator);

        $this->getJson('/api/admin/riders?search=njeri')
            ->assertOk()
            ->assertJsonPath('data.0.id', $rider->id);
    }

    public function test_admin_can_reject_a_pending_rider_with_a_reason(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMINISTRATOR]);
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        $rider = $customer->rider()->create([
            'full_name' => $customer->name,
            'phone' => '0712345678',
            'vehicle_type' => 'bicycle',
        ]);

        Sanctum::actingAs($admin);

        $this->patchJson("/api/admin/riders/{$rider->id}/reject", [])
            ->assertUnprocessable();

        $this->patchJson("/api/admin/riders/{$rider->id}/reject", [
            'reason' => 'The vehicle information needs verification.',
        ])
            ->assertOk()
            ->assertJsonPath('data.status', Rider::STATUS_REJECTED)
            ->assertJsonPath('data.rejection_reason', 'The vehicle information needs verification.');

        $this->assertSame(User::ROLE_CUSTOMER, $customer->fresh()->role);
        $this->assertSame(Rider::AVAILABILITY_OFFLINE, $rider->fresh()->availability);
    }

    public function test_admin_can_suspend_and_restore_a_rider(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMINISTRATOR]);
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        $rider = $customer->rider()->create([
            'full_name' => $customer->name,
            'phone' => '0712345678',
            'vehicle_type' => 'car',
            'status' => Rider::STATUS_APPROVED,
            'availability' => Rider::AVAILABILITY_AVAILABLE,
        ]);
        $customer->assignRole(User::ROLE_DELIVERY_RIDER);

        Sanctum::actingAs($admin);

        $this->patchJson("/api/admin/riders/{$rider->id}/suspend")
            ->assertOk()
            ->assertJsonPath('data.status', Rider::STATUS_SUSPENDED);
        $this->assertSame(User::ROLE_CUSTOMER, $customer->fresh()->role);
        $this->assertSame(Rider::AVAILABILITY_OFFLINE, $rider->fresh()->availability);

        $this->patchJson("/api/admin/riders/{$rider->id}/restore")
            ->assertOk()
            ->assertJsonPath('data.status', Rider::STATUS_APPROVED);
        $this->assertSame(User::ROLE_DELIVERY_RIDER, $customer->fresh()->role);
        $this->assertSame(Rider::AVAILABILITY_OFFLINE, $rider->fresh()->availability);
    }

    public function test_invalid_rider_status_transition_is_rejected(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMINISTRATOR]);
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        $rider = $customer->rider()->create([
            'full_name' => $customer->name,
            'phone' => '0712345678',
            'vehicle_type' => 'bicycle',
            'status' => Rider::STATUS_REJECTED,
        ]);

        Sanctum::actingAs($admin);

        $this->patchJson("/api/admin/riders/{$rider->id}/suspend")
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Invalid rider status transition.');

        $this->assertSame(Rider::STATUS_REJECTED, $rider->fresh()->status);
        $this->assertSame(User::ROLE_CUSTOMER, $customer->fresh()->role);
    }

    public function test_approved_rider_can_load_dashboard_and_change_availability(): void
    {
        $riderUser = User::factory()->create(['role' => User::ROLE_DELIVERY_RIDER]);
        $rider = $riderUser->rider()->create([
            'full_name' => $riderUser->name,
            'phone' => '0712345678',
            'vehicle_type' => 'motorcycle',
            'status' => Rider::STATUS_APPROVED,
            'availability' => Rider::AVAILABILITY_OFFLINE,
        ]);

        Sanctum::actingAs($riderUser);

        $this->getJson('/api/rider/dashboard')
            ->assertOk()
            ->assertJsonPath('data.application.status', Rider::STATUS_APPROVED)
            ->assertJsonPath('data.availability', Rider::AVAILABILITY_OFFLINE);

        $this->patchJson('/api/rider/availability', [
            'availability' => Rider::AVAILABILITY_AVAILABLE,
        ])
            ->assertOk()
            ->assertJsonPath('data.availability', Rider::AVAILABILITY_AVAILABLE);

        $this->assertSame(Rider::AVAILABILITY_AVAILABLE, $rider->fresh()->availability);
    }

    public function test_customer_cannot_access_rider_dashboard(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        Sanctum::actingAs($customer);

        $this->getJson('/api/rider/dashboard')->assertForbidden();
        $this->patchJson('/api/rider/availability', [
            'availability' => Rider::AVAILABILITY_AVAILABLE,
        ])->assertForbidden();
    }

    public function test_rider_dashboard_rejects_invalid_availability(): void
    {
        $riderUser = User::factory()->create(['role' => User::ROLE_DELIVERY_RIDER]);
        $riderUser->rider()->create([
            'full_name' => $riderUser->name,
            'phone' => '0712345678',
            'vehicle_type' => 'car',
            'status' => Rider::STATUS_APPROVED,
        ]);

        Sanctum::actingAs($riderUser);

        $this->patchJson('/api/rider/availability', [
            'availability' => 'travelling',
        ])->assertUnprocessable();
    }
}
