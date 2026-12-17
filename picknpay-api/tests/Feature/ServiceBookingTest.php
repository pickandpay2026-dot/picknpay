<?php

namespace Tests\Feature;

use App\Models\ServiceBooking;
use App\Models\ServiceProvider;
use App\Models\ServiceSlot;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ServiceBookingTest extends TestCase
{
    use DatabaseTransactions;

    public function test_customer_books_an_exact_provider_slot_provider_confirms_and_customer_cancels_within_policy(): void
    {
        [$customer, $providerUser, $service] = $this->serviceFixture();
        $startsAt = now()->addDays(3)->setTime(10, 0)->startOfMinute();
        $slot = $this->createSlot($providerUser, $service, $startsAt);

        $this->getJson("/api/marketplace/services/{$service->id}/slots")
            ->assertOk()
            ->assertJsonFragment(['id' => $slot->id]);

        Sanctum::actingAs($customer);
        $response = $this->postJson('/api/service-bookings', [
            'slot_id' => $slot->id,
            'customer_notes' => 'Please confirm parking instructions.',
        ])->assertCreated()
            ->assertJsonPath('data.status', ServiceBooking::STATUS_PENDING)
            ->assertJsonPath('data.price_cents', 2500);
        $bookingId = $response->json('data.id');
        $this->assertSame(ServiceSlot::STATUS_BOOKED, $slot->fresh()->status);

        Sanctum::actingAs($providerUser);
        $this->getJson('/api/service-provider/bookings?status=pending')
            ->assertOk()
            ->assertJsonFragment(['id' => $bookingId]);
        $this->patchJson("/api/service-provider/bookings/{$bookingId}/status", [
            'status' => ServiceBooking::STATUS_CONFIRMED,
        ])->assertOk()->assertJsonPath('data.status', ServiceBooking::STATUS_CONFIRMED);

        Sanctum::actingAs($customer);
        $this->getJson('/api/service-bookings')
            ->assertOk()
            ->assertJsonFragment(['id' => $bookingId]);
        $slot->update([
            'starts_at' => now()->copy()->addHours(23),
            'ends_at' => now()->copy()->addHours(24),
        ]);
        $this->patchJson("/api/service-bookings/{$bookingId}/cancel")
            ->assertConflict();

        $slot->update([
            'starts_at' => now()->copy()->addHours(25),
            'ends_at' => now()->copy()->addHours(26),
        ]);
        $this->assertTrue(
            $slot->fresh()->starts_at->greaterThanOrEqualTo(now()->copy()->addHours(24)),
            'Slot start '.$slot->fresh()->starts_at->toIso8601String().' current '.now()->toIso8601String(),
        );
        $cancelResponse = $this->patchJson("/api/service-bookings/{$bookingId}/cancel", ['notes' => 'Plans changed.']);
        $this->assertSame(200, $cancelResponse->status(), $cancelResponse->getContent());
        $cancelResponse
            ->assertJsonPath('data.status', ServiceBooking::STATUS_CANCELLED);

        $this->assertSame(ServiceSlot::STATUS_AVAILABLE, $slot->fresh()->status);
        $this->assertSame(3, $bookingId ? ServiceBooking::findOrFail($bookingId)->statusHistories()->count() : 0);
        $this->assertDatabaseHas('service_booking_status_histories', [
            'service_booking_id' => $bookingId,
            'from_status' => ServiceBooking::STATUS_CONFIRMED,
            'to_status' => ServiceBooking::STATUS_CANCELLED,
            'actor_id' => $customer->id,
        ]);
    }

    public function test_a_slot_can_be_reserved_only_once_and_provider_cannot_create_overlapping_slots(): void
    {
        [$customer, $providerUser, $service] = $this->serviceFixture();
        $startsAt = now()->addDays(4)->setTime(11, 0)->startOfMinute();
        $slot = $this->createSlot($providerUser, $service, $startsAt);

        Sanctum::actingAs(User::factory()->create(['role' => User::ROLE_CUSTOMER]));
        $this->postJson('/api/service-bookings', ['slot_id' => $slot->id])->assertCreated();
        Sanctum::actingAs($customer);
        $this->postJson('/api/service-bookings', ['slot_id' => $slot->id])->assertConflict();

        Sanctum::actingAs($providerUser);
        $this->postJson("/api/service-provider/services/{$service->id}/slots", [
            'starts_at' => $startsAt->copy()->addMinutes(30)->toIso8601String(),
            'ends_at' => $startsAt->copy()->addMinutes(90)->toIso8601String(),
        ])->assertConflict();
    }

    public function test_booking_and_slot_access_are_scoped_to_their_customer_and_provider(): void
    {
        [$customer, $providerUser, $service] = $this->serviceFixture();
        $startsAt = now()->addDays(5)->setTime(12, 0)->startOfMinute();
        $slot = $this->createSlot($providerUser, $service, $startsAt);
        Sanctum::actingAs($customer);
        $bookingId = $this->postJson('/api/service-bookings', ['slot_id' => $slot->id])
            ->assertCreated()
            ->json('data.id');

        Sanctum::actingAs(User::factory()->create(['role' => User::ROLE_CUSTOMER]));
        $this->getJson("/api/service-bookings/{$bookingId}")->assertNotFound();

        $otherProviderUser = User::factory()->create(['role' => User::ROLE_SERVICE_PROVIDER]);
        $otherProviderUser->serviceProvider()->create([
            'display_name' => 'Different Provider',
            'status' => ServiceProvider::STATUS_APPROVED,
        ]);
        Sanctum::actingAs($otherProviderUser);
        $this->patchJson("/api/service-provider/bookings/{$bookingId}/status", [
            'status' => ServiceBooking::STATUS_CONFIRMED,
        ])->assertNotFound();
    }

    private function serviceFixture(): array
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        $providerUser = User::factory()->create(['role' => User::ROLE_SERVICE_PROVIDER]);
        $provider = $providerUser->serviceProvider()->create([
            'display_name' => 'Nairobi Service Studio',
            'status' => ServiceProvider::STATUS_APPROVED,
        ]);
        $service = $provider->services()->create([
            'name' => 'Haircut',
            'description' => 'One hour appointment.',
            'category' => 'Beauty',
            'price_cents' => 2500,
            'duration_minutes' => 60,
            'is_available' => true,
            'status' => 'approved',
        ]);

        return [$customer, $providerUser, $service];
    }

    private function createSlot(User $providerUser, $service, Carbon $startsAt): ServiceSlot
    {
        Sanctum::actingAs($providerUser);
        $response = $this->postJson("/api/service-provider/services/{$service->id}/slots", [
            'starts_at' => $startsAt->toIso8601String(),
            'ends_at' => $startsAt->copy()->addHour()->toIso8601String(),
        ]);
        $this->assertSame(201, $response->status(), $response->getContent());

        return ServiceSlot::findOrFail($response->json('data.id'));
    }
}
