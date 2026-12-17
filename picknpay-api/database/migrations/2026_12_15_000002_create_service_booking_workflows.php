<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('service_slots', function (Blueprint $table) {
            $table->id();
            $table->foreignId('service_provider_id')->constrained()->restrictOnDelete();
            $table->foreignId('service_id')->constrained('services')->restrictOnDelete();
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->timestampTz('starts_at');
            $table->timestampTz('ends_at');
            $table->string('status', 16)->default('available');
            $table->timestamps();
            $table->index(['service_provider_id', 'starts_at', 'status']);
            $table->index(['service_id', 'status', 'starts_at']);
        });

        DB::statement("ALTER TABLE service_slots ADD CONSTRAINT service_slots_status_allowed_check CHECK (status IN ('available', 'booked', 'unavailable', 'completed'))");
        DB::statement('ALTER TABLE service_slots ADD CONSTRAINT service_slots_valid_range_check CHECK (ends_at > starts_at)');

        Schema::create('service_bookings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('service_slot_id')->constrained('service_slots')->restrictOnDelete();
            $table->foreignId('service_id')->constrained('services')->restrictOnDelete();
            $table->foreignId('service_provider_id')->constrained()->restrictOnDelete();
            $table->foreignId('customer_id')->constrained('users')->restrictOnDelete();
            $table->string('service_name');
            $table->unsignedBigInteger('price_cents');
            $table->unsignedInteger('duration_minutes');
            $table->string('status', 24)->default('pending');
            $table->text('customer_notes')->nullable();
            $table->text('provider_notes')->nullable();
            $table->foreignId('cancelled_by')->nullable()->constrained('users')->restrictOnDelete();
            $table->timestampTz('confirmed_at')->nullable();
            $table->timestampTz('completed_at')->nullable();
            $table->timestampTz('cancelled_at')->nullable();
            $table->timestamps();
            $table->index(['customer_id', 'status', 'created_at']);
            $table->index(['service_provider_id', 'status', 'created_at']);
        });

        DB::statement("ALTER TABLE service_bookings ADD CONSTRAINT service_bookings_status_allowed_check CHECK (status IN ('pending', 'confirmed', 'rejected', 'cancelled', 'completed', 'no_show'))");
        DB::statement('ALTER TABLE service_bookings ADD CONSTRAINT service_bookings_price_nonnegative_check CHECK (price_cents >= 0)');
        DB::statement('ALTER TABLE service_bookings ADD CONSTRAINT service_bookings_duration_positive_check CHECK (duration_minutes > 0)');

        Schema::create('service_booking_status_histories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('service_booking_id')->constrained()->restrictOnDelete();
            $table->foreignId('actor_id')->constrained('users')->restrictOnDelete();
            $table->string('from_status', 24)->nullable();
            $table->string('to_status', 24);
            $table->text('notes')->nullable();
            $table->timestampTz('created_at')->useCurrent();
            $table->index(['service_booking_id', 'created_at']);
        });

        DB::statement("ALTER TABLE service_booking_status_histories ADD CONSTRAINT service_booking_history_from_status_allowed_check CHECK (from_status IS NULL OR from_status IN ('pending', 'confirmed', 'rejected', 'cancelled', 'completed', 'no_show'))");
        DB::statement("ALTER TABLE service_booking_status_histories ADD CONSTRAINT service_booking_history_to_status_allowed_check CHECK (to_status IN ('pending', 'confirmed', 'rejected', 'cancelled', 'completed', 'no_show'))");
    }

    public function down(): void
    {
        Schema::dropIfExists('service_booking_status_histories');
        Schema::dropIfExists('service_bookings');
        Schema::dropIfExists('service_slots');
    }
};
