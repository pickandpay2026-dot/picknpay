<?php

namespace Tests\Feature;

use App\Http\Middleware\RoleMiddleware;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\Request;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AuthorizationTest extends TestCase
{
    use DatabaseTransactions;

    public function test_administrator_can_access_administrator_test_endpoint(): void
    {
        $administrator = User::factory()->create();
        $administrator->assignRole(User::ROLE_ADMINISTRATOR);
        Sanctum::actingAs($administrator);

        $this->getJson('/api/admin/test')
            ->assertOk()
            ->assertJsonPath('message', 'Administrator access confirmed.')
            ->assertJsonPath('user.role', User::ROLE_ADMINISTRATOR);
    }

    public function test_customer_receives_forbidden_on_administrator_endpoint(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => User::ROLE_CUSTOMER]));

        $this->getJson('/api/admin/test')
            ->assertForbidden();
    }

    public function test_unknown_role_cannot_access_administrator_endpoint(): void
    {
        $user = User::factory()->create();
        $user->forceFill(['role' => 'unknown_role'])->save();
        Sanctum::actingAs($user);

        $this->getJson('/api/admin/test')
            ->assertForbidden();
    }

    public function test_unauthenticated_request_receives_unauthorized(): void
    {
        $this->getJson('/api/admin/test')
            ->assertUnauthorized();
    }

    public function test_invalid_bearer_token_is_rejected(): void
    {
        $this->withHeader('Authorization', 'Bearer invalid-token')
            ->getJson('/api/admin/test')
            ->assertUnauthorized();
    }

    public function test_revoked_bearer_token_is_rejected(): void
    {
        $administrator = User::factory()->create();
        $administrator->assignRole(User::ROLE_ADMINISTRATOR);
        $token = $administrator->createToken('audit-test')->plainTextToken;

        $administrator->tokens()->delete();

        $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/admin/test')
            ->assertUnauthorized();
    }

    public function test_no_public_role_escalation_endpoint_exists(): void
    {
        $routes = collect(app('router')->getRoutes()->getRoutes());

        $publicRoleRoutes = $routes->filter(function ($route) {
            $uri = $route->uri();
            $methods = $route->methods();

            return str_contains($uri, 'role')
                && ! in_array('GET', $methods, true);
        });

        $this->assertCount(0, $publicRoleRoutes);
    }

    public function test_role_middleware_rejects_missing_role_parameter(): void
    {
        $request = Request::create('/api/test', 'GET');
        $request->setUserResolver(fn () => User::factory()->create());

        $response = (new RoleMiddleware())->handle(
            $request,
            fn () => response()->json(['ok' => true]),
            null
        );

        $this->assertSame(403, $response->getStatusCode());
    }

    public function test_role_middleware_rejects_unknown_role_parameter(): void
    {
        $administrator = User::factory()->create();
        $administrator->assignRole(User::ROLE_ADMINISTRATOR);

        $request = Request::create('/api/test', 'GET');
        $request->setUserResolver(fn () => $administrator);

        $response = (new RoleMiddleware())->handle(
            $request,
            fn () => response()->json(['ok' => true]),
            'unknown_role'
        );

        $this->assertSame(403, $response->getStatusCode());
    }

    public function test_administrator_provisioning_command_promotes_customer_after_confirmation(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);

        $this->artisan('user:promote-admin', ['email' => $customer->email])
            ->expectsConfirmation("Promote {$customer->email} to administrator?", 'yes')
            ->assertSuccessful();

        $this->assertSame(User::ROLE_ADMINISTRATOR, $customer->fresh()->role);
    }

    public function test_administrator_provisioning_command_decline_leaves_role_unchanged(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);

        $this->artisan('user:promote-admin', ['email' => $customer->email])
            ->expectsConfirmation("Promote {$customer->email} to administrator?", 'no')
            ->assertSuccessful();

        $this->assertSame(User::ROLE_CUSTOMER, $customer->fresh()->role);
    }

    public function test_administrator_provisioning_rejects_nonexistent_email(): void
    {
        $beforeCount = User::count();

        $this->artisan('user:promote-admin', ['email' => 'missing@example.com'])
            ->expectsOutputToContain('No user exists')
            ->assertFailed();

        $this->assertSame($beforeCount, User::count());
    }

    public function test_administrator_provisioning_rejects_invalid_email(): void
    {
        $beforeCount = User::count();

        $this->artisan('user:promote-admin', ['email' => 'not-an-email'])
            ->expectsOutputToContain('valid email address')
            ->assertFailed();

        $this->assertSame($beforeCount, User::count());
    }

    public function test_administrator_provisioning_handles_existing_administrator_safely(): void
    {
        $administrator = User::factory()->create();
        $administrator->assignRole(User::ROLE_ADMINISTRATOR);

        $this->artisan('user:promote-admin', ['email' => $administrator->email])
            ->expectsOutputToContain('already an administrator')
            ->assertSuccessful();

        $this->assertSame(User::ROLE_ADMINISTRATOR, $administrator->fresh()->role);
    }
}
