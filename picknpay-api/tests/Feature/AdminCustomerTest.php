<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminCustomerTest extends TestCase
{
    use DatabaseTransactions;

    public function test_guest_cannot_access_customer_endpoints(): void
    {
        $this->getJson('/api/admin/customers')->assertUnauthorized();
        $this->getJson('/api/admin/customers/statistics')->assertUnauthorized();
    }

    public function test_customer_cannot_access_customer_endpoints(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => User::ROLE_CUSTOMER]));

        $this->getJson('/api/admin/customers')->assertForbidden();
        $this->getJson('/api/admin/customers/statistics')->assertForbidden();
    }

    public function test_administrator_can_search_filter_and_paginate_customers(): void
    {
        $administrator = User::factory()->create(['role' => User::ROLE_ADMINISTRATOR]);
        User::factory()->create([
            'name' => 'Alex Customer',
            'email' => 'alex@example.com',
            'role' => User::ROLE_CUSTOMER,
            'account_status' => 'active',
        ]);
        User::factory()->create([
            'name' => 'Suspended User',
            'email' => 'suspended@example.com',
            'role' => User::ROLE_CUSTOMER,
            'account_status' => 'suspended',
        ]);
        Sanctum::actingAs($administrator);

        $this->getJson('/api/admin/customers?search=alex&status=active&per_page=5')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.email', 'alex@example.com')
            ->assertJsonPath('meta.total', 1);

        $this->getJson('/api/admin/customers/statistics')
            ->assertOk()
            ->assertJson(function ($json) {
                $json->whereType('data.total', 'integer')
                    ->where('data.total', fn ($value) => $value >= 2)
                    ->where('data.active', fn ($value) => $value >= 1)
                    ->where('data.suspended', fn ($value) => $value >= 1);
            });
    }

    public function test_administrator_can_view_and_suspend_restore_customer(): void
    {
        $administrator = User::factory()->create(['role' => User::ROLE_ADMINISTRATOR]);
        $customer = User::factory()->create([
            'role' => User::ROLE_CUSTOMER,
            'account_status' => 'active',
        ]);
        Sanctum::actingAs($administrator);

        $this->getJson("/api/admin/customers/{$customer->id}")
            ->assertOk()
            ->assertJsonPath('data.email', $customer->email)
            ->assertJsonPath('data.account_status', 'active');

        $this->patchJson("/api/admin/customers/{$customer->id}/status", ['status' => 'suspended'])
            ->assertOk()
            ->assertJsonPath('data.account_status', 'suspended');
        $this->assertNotNull($customer->fresh()->suspended_at);

        $this->patchJson("/api/admin/customers/{$customer->id}/status", ['status' => 'active'])
            ->assertOk()
            ->assertJsonPath('data.account_status', 'active');
        $this->assertNull($customer->fresh()->suspended_at);
    }

    public function test_administrator_cannot_suspend_an_administrator_record(): void
    {
        $administrator = User::factory()->create(['role' => User::ROLE_ADMINISTRATOR]);
        $otherAdministrator = User::factory()->create(['role' => User::ROLE_ADMINISTRATOR]);
        Sanctum::actingAs($administrator);

        $this->patchJson("/api/admin/customers/{$otherAdministrator->id}/status", ['status' => 'suspended'])
            ->assertNotFound();
    }

    public function test_invalid_status_and_filter_values_are_rejected(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => User::ROLE_ADMINISTRATOR]));
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);

        $this->getJson('/api/admin/customers?status=unknown')->assertUnprocessable();
        $this->getJson('/api/admin/customers?per_page=1')->assertUnprocessable();
        $this->patchJson("/api/admin/customers/{$customer->id}/status", ['status' => 'deleted'])
            ->assertUnprocessable();
    }
}
