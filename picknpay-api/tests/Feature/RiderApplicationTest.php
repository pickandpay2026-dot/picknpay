<?php

namespace Tests\Feature;

use App\Models\Rider;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class RiderApplicationTest extends TestCase
{
    use DatabaseTransactions;

    public function test_customer_can_submit_a_pending_application_using_their_account_name(): void
    {
        $customer = User::factory()->create([
            'name' => 'Amina Wafula',
            'role' => User::ROLE_CUSTOMER,
        ]);
        Sanctum::actingAs($customer);

        $response = $this->postJson('/api/applications/rider', [
            'phone' => '+254712345678',
            'vehicle_type' => 'motorcycle',
        ]);

        $response->assertCreated()
            ->assertJsonPath('message', 'Rider application submitted.')
            ->assertJsonPath('data.full_name', 'Amina Wafula')
            ->assertJsonPath('data.phone', '+254712345678')
            ->assertJsonPath('data.vehicle_type', 'motorcycle')
            ->assertJsonPath('data.status', Rider::STATUS_PENDING);

        $this->assertDatabaseHas('riders', [
            'user_id' => $customer->id,
            'full_name' => 'Amina Wafula',
            'phone' => '+254712345678',
            'vehicle_type' => 'motorcycle',
            'status' => Rider::STATUS_PENDING,
        ]);
        $this->assertSame(User::ROLE_CUSTOMER, $customer->fresh()->role);
    }

    public function test_customer_can_retrieve_their_application_status(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        $rider = $customer->rider()->create([
            'full_name' => $customer->name,
            'phone' => '0712345678',
            'vehicle_type' => 'bicycle',
        ]);
        Sanctum::actingAs($customer);

        $this->getJson('/api/applications/rider')
            ->assertOk()
            ->assertJsonPath('data.id', $rider->id)
            ->assertJsonPath('data.status', Rider::STATUS_PENDING)
            ->assertJsonPath('data.phone', '0712345678');
    }

    public function test_customer_can_retrieve_approved_status_after_their_role_changes(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        $rider = $customer->rider()->create([
            'full_name' => $customer->name,
            'phone' => '0712345678',
            'vehicle_type' => 'bicycle',
            'status' => Rider::STATUS_APPROVED,
        ]);
        $customer->assignRole(User::ROLE_DELIVERY_RIDER);
        Sanctum::actingAs($customer);

        $this->getJson('/api/applications/rider')
            ->assertOk()
            ->assertJsonPath('data.id', $rider->id)
            ->assertJsonPath('data.status', Rider::STATUS_APPROVED);
    }

    public function test_guest_cannot_submit_or_retrieve_a_rider_application(): void
    {
        $this->postJson('/api/applications/rider', [
            'phone' => '0712345678',
            'vehicle_type' => 'bicycle',
        ])->assertUnauthorized();

        $this->getJson('/api/applications/rider')->assertUnauthorized();
    }

    public function test_suspended_customer_cannot_submit_a_rider_application(): void
    {
        $customer = User::factory()->create([
            'role' => User::ROLE_CUSTOMER,
            'account_status' => 'suspended',
        ]);
        Sanctum::actingAs($customer);

        $this->postJson('/api/applications/rider', [
            'phone' => '0712345678',
            'vehicle_type' => 'bicycle',
        ])->assertForbidden();

        $this->assertDatabaseMissing('riders', ['user_id' => $customer->id]);
    }

    public static function ineligibleRoles(): array
    {
        return [
            'administrator' => [User::ROLE_ADMINISTRATOR],
            'merchant' => [User::ROLE_MERCHANT],
            'service provider' => [User::ROLE_SERVICE_PROVIDER],
            'existing rider' => [User::ROLE_DELIVERY_RIDER],
        ];
    }

    #[DataProvider('ineligibleRoles')]
    public function test_non_customer_roles_cannot_submit_applications(string $role): void
    {
        $user = User::factory()->create(['role' => $role]);
        Sanctum::actingAs($user);

        $this->postJson('/api/applications/rider', [
            'phone' => '0712345678',
            'vehicle_type' => 'bicycle',
        ])->assertForbidden();

        $this->assertDatabaseMissing('riders', ['user_id' => $user->id]);
    }

    public function test_missing_required_application_fields_are_rejected(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        Sanctum::actingAs($customer);

        $this->postJson('/api/applications/rider', [])
            ->assertUnprocessable()
            ->assertJsonPath('errors.phone.0', 'The phone field is required.')
            ->assertJsonPath('errors.vehicle_type.0', 'The vehicle type field is required.');

        $this->assertDatabaseMissing('riders', ['user_id' => $customer->id]);
    }

    public static function invalidPhoneNumbers(): array
    {
        return [
            'malformed number' => ['not-a-phone-number', 'Enter a valid Kenyan mobile number.'],
            'unsupported country code' => ['+15551234567', 'Enter a valid Kenyan mobile number.'],
            'structured input' => [['0712345678'], 'The phone field must be a string.'],
        ];
    }

    #[DataProvider('invalidPhoneNumbers')]
    public function test_invalid_phone_values_are_rejected(mixed $phone, string $message): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        Sanctum::actingAs($customer);

        $this->postJson('/api/applications/rider', [
            'phone' => $phone,
            'vehicle_type' => 'bicycle',
        ])->assertUnprocessable()
            ->assertJsonPath('errors.phone.0', $message);

        $this->assertDatabaseMissing('riders', ['user_id' => $customer->id]);
    }

    public function test_unsupported_delivery_methods_are_rejected(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        Sanctum::actingAs($customer);

        $this->postJson('/api/applications/rider', [
            'phone' => '0712345678',
            'vehicle_type' => 'spaceship',
        ])->assertUnprocessable()
            ->assertJsonPath('errors.vehicle_type.0', 'Select a supported delivery method.');

        $this->assertDatabaseMissing('riders', ['user_id' => $customer->id]);
    }

    public static function clientControlledFields(): array
    {
        return [
            'owner' => ['user_id', 999999, 'The user id field is prohibited.'],
            'application status' => ['status', Rider::STATUS_APPROVED, 'The status field is prohibited.'],
            'account name' => ['full_name', 'Someone Else', 'The full name field is prohibited.'],
        ];
    }

    #[DataProvider('clientControlledFields')]
    public function test_client_cannot_set_owner_status_or_account_name(string $field, mixed $value, string $message): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        Sanctum::actingAs($customer);

        $this->postJson('/api/applications/rider', [
            'phone' => '0712345678',
            'vehicle_type' => 'bicycle',
            $field => $value,
        ])->assertUnprocessable()
            ->assertJsonPath("errors.{$field}.0", $message);

        $this->assertDatabaseMissing('riders', ['user_id' => $customer->id]);
    }

    public function test_customer_cannot_retrieve_another_customers_application(): void
    {
        $owner = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        $owner->rider()->create([
            'full_name' => $owner->name,
            'phone' => '0712345678',
            'vehicle_type' => 'motorcycle',
        ]);
        $otherCustomer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        Sanctum::actingAs($otherCustomer);

        $this->getJson('/api/applications/rider?user_id='.$owner->id)
            ->assertOk()
            ->assertJsonPath('data', null);
    }

    public static function existingApplicationStatuses(): array
    {
        return [
            'pending' => [Rider::STATUS_PENDING],
            'approved' => [Rider::STATUS_APPROVED],
            'rejected' => [Rider::STATUS_REJECTED],
            'suspended' => [Rider::STATUS_SUSPENDED],
        ];
    }

    #[DataProvider('existingApplicationStatuses')]
    public function test_existing_rider_profiles_cannot_be_submitted_again(string $status): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        $customer->rider()->create([
            'full_name' => $customer->name,
            'phone' => '0712345678',
            'vehicle_type' => 'bicycle',
            'status' => $status,
        ]);
        Sanctum::actingAs($customer);

        $this->postJson('/api/applications/rider', [
            'phone' => '0712345679',
            'vehicle_type' => 'motorcycle',
        ])->assertConflict();

        $this->assertSame(1, Rider::whereBelongsTo($customer)->count());
    }

    public function test_rejected_application_remains_visible_without_resubmission(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        $customer->rider()->create([
            'full_name' => $customer->name,
            'phone' => '0712345678',
            'vehicle_type' => 'bicycle',
            'status' => Rider::STATUS_REJECTED,
            'rejection_reason' => 'Please provide a valid delivery method.',
        ]);
        Sanctum::actingAs($customer);

        $this->getJson('/api/applications/rider')
            ->assertOk()
            ->assertJsonPath('data.status', Rider::STATUS_REJECTED)
            ->assertJsonPath('data.rejection_reason', 'Please provide a valid delivery method.');
    }

    public function test_database_rejects_duplicate_rider_rows_for_one_user(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        $customer->rider()->create([
            'full_name' => $customer->name,
            'phone' => '0712345678',
            'vehicle_type' => 'bicycle',
        ]);

        $this->expectException(QueryException::class);

        $customer->rider()->create([
            'full_name' => $customer->name,
            'phone' => '0712345679',
            'vehicle_type' => 'motorcycle',
        ]);
    }
}
