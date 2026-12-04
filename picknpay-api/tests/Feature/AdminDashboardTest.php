<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminDashboardTest extends TestCase
{
    use DatabaseTransactions;

    public function test_administrator_can_read_dashboard_summary(): void
    {
        $administrator = User::factory()->create(['role' => User::ROLE_ADMINISTRATOR]);
        User::factory()->count(2)->create(['role' => User::ROLE_CUSTOMER]);

        Sanctum::actingAs($administrator);

        $this->getJson('/api/admin/dashboard/summary?days=30')
            ->assertOk()
            ->assertJson(function ($json) {
                $json->whereType('data.totals.customers', 'integer')
                    ->where('data.totals.customers', fn ($value) => $value >= 2)
                    ->where('data.totals.administrators', fn ($value) => $value >= 1);
            })
            ->assertJsonPath('data.registrations.days', 30);
    }

    public function test_administrator_can_read_recent_registration_activity(): void
    {
        $administrator = User::factory()->create(['role' => User::ROLE_ADMINISTRATOR]);
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);

        Sanctum::actingAs($administrator);

        $this->getJson('/api/admin/dashboard/activity?limit=10')
            ->assertOk()
            ->assertJsonPath('data.activity.0.type', 'account_registered')
            ->assertJsonStructure([
                'data' => [
                    'activity' => [
                        '*' => ['id', 'type', 'name', 'role', 'occurred_at'],
                    ],
                    'unavailable',
                ],
            ])
            ->assertJsonFragment([
                'id' => $customer->id,
                'type' => 'account_registered',
                'role' => User::ROLE_CUSTOMER,
            ]);
    }

    public function test_customer_cannot_read_dashboard_endpoints(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => User::ROLE_CUSTOMER]));

        $this->getJson('/api/admin/dashboard/summary')->assertForbidden();
        $this->getJson('/api/admin/dashboard/activity')->assertForbidden();
    }

    public function test_guest_cannot_read_dashboard_endpoints(): void
    {
        $this->getJson('/api/admin/dashboard/summary')->assertUnauthorized();
        $this->getJson('/api/admin/dashboard/activity')->assertUnauthorized();
    }

    public function test_summary_rejects_invalid_days_parameter(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => User::ROLE_ADMINISTRATOR]));

        $this->getJson('/api/admin/dashboard/summary?days=0')->assertUnprocessable();
        $this->getJson('/api/admin/dashboard/summary?days=366')->assertUnprocessable();
        $this->getJson('/api/admin/dashboard/summary?days=month')->assertUnprocessable();
    }

    public function test_activity_rejects_invalid_limit_parameter(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => User::ROLE_ADMINISTRATOR]));

        $this->getJson('/api/admin/dashboard/activity?limit=0')->assertUnprocessable();
        $this->getJson('/api/admin/dashboard/activity?limit=51')->assertUnprocessable();
        $this->getJson('/api/admin/dashboard/activity?limit=ten')->assertUnprocessable();
    }
}
