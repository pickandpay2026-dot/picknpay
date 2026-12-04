<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class RoleManagementTest extends TestCase
{
    use DatabaseTransactions;

    public function test_customer_role_is_identified_correctly(): void
    {
        $user = User::factory()->create(['role' => User::ROLE_CUSTOMER]);

        $this->assertTrue($user->hasRole(User::ROLE_CUSTOMER));
        $this->assertFalse($user->isAdministrator());
    }

    public function test_administrator_role_is_identified_correctly(): void
    {
        $user = User::factory()->create();
        $this->assertTrue($user->assignRole(User::ROLE_ADMINISTRATOR));

        $this->assertTrue($user->isAdministrator());
        $this->assertTrue($user->hasRole(User::ROLE_ADMINISTRATOR));
    }

    public function test_unknown_roles_fail_closed(): void
    {
        $user = User::factory()->create(['role' => 'unknown_role']);

        $this->assertFalse($user->hasRole('unknown_role'));
        $this->assertFalse($user->hasRole(User::ROLE_ADMINISTRATOR));
        $this->assertFalse($user->isAdministrator());
        $this->assertFalse($user->assignRole('unknown_role'));
    }

    public function test_null_and_malformed_roles_fail_closed(): void
    {
        $nullRoleUser = new User();
        $nullRoleUser->role = null;

        $malformedRoleUser = new User();
        $malformedRoleUser->setRawAttributes(['role' => '1']);

        $this->assertFalse($nullRoleUser->hasRole(User::ROLE_ADMINISTRATOR));
        $this->assertFalse($malformedRoleUser->hasRole(User::ROLE_ADMINISTRATOR));
    }

    public function test_registration_cannot_elevate_role_from_client_payload(): void
    {
        $response = $this->postJson('/api/register', [
            'name' => 'Role Test',
            'email' => 'role-test@example.com',
            'password' => 'Password123',
            'password_confirmation' => 'Password123',
            'role' => User::ROLE_ADMINISTRATOR,
        ]);

        $response->assertCreated();
        $response->assertJsonPath('user.role', User::ROLE_CUSTOMER);

        $this->assertDatabaseHas('users', [
            'email' => 'role-test@example.com',
            'role' => User::ROLE_CUSTOMER,
        ]);
    }

    public function test_untrusted_mass_assignment_cannot_change_role(): void
    {
        $user = User::factory()->create();

        $user->fill(['role' => User::ROLE_ADMINISTRATOR]);
        $user->save();

        $this->assertSame(User::ROLE_CUSTOMER, $user->fresh()->role);
    }

    public function test_serialized_user_excludes_sensitive_attributes(): void
    {
        $user = User::factory()->create();
        $serialized = $user->toArray();

        $this->assertArrayNotHasKey('password', $serialized);
        $this->assertArrayNotHasKey('remember_token', $serialized);
        $this->assertArrayHasKey('role', $serialized);
    }

    public function test_trusted_assign_role_method_supports_future_roles(): void
    {
        $user = User::factory()->create();

        $this->assertTrue($user->assignRole(User::ROLE_MERCHANT));
        $this->assertTrue($user->hasRole(User::ROLE_MERCHANT));
        $this->assertTrue($user->assignRole(User::ROLE_SERVICE_PROVIDER));
        $this->assertTrue($user->hasRole(User::ROLE_SERVICE_PROVIDER));
        $this->assertTrue($user->assignRole(User::ROLE_DELIVERY_RIDER));
        $this->assertTrue($user->hasRole(User::ROLE_DELIVERY_RIDER));
    }
}
