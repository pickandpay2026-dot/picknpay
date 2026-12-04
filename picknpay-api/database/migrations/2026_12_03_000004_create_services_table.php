<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('services', function (Blueprint $table) {
            $table->id();
            $table->foreignId('service_provider_id')->constrained()->restrictOnDelete();
            $table->string('name');
            $table->text('description')->nullable();
            $table->string('category', 100)->nullable();
            $table->unsignedBigInteger('price_cents')->nullable();
            $table->unsignedInteger('duration_minutes')->nullable();
            $table->boolean('is_available')->default(true);
            $table->string('status', 16)->default('draft')->index();
            $table->text('rejection_reason')->nullable();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamps();
            $table->index(['service_provider_id', 'status']);
        });

        DB::statement("ALTER TABLE services ADD CONSTRAINT services_status_allowed_check CHECK (status IN ('draft', 'pending', 'approved', 'rejected', 'suspended'))");
        DB::statement('ALTER TABLE services ADD CONSTRAINT services_price_cents_nonnegative_check CHECK (price_cents IS NULL OR price_cents >= 0)');
        DB::statement('ALTER TABLE services ADD CONSTRAINT services_duration_minutes_range_check CHECK (duration_minutes IS NULL OR duration_minutes BETWEEN 1 AND 10080)');
        DB::statement('CREATE INDEX services_category_lower_idx ON services (LOWER(category))');
    }

    public function down(): void
    {
        Schema::dropIfExists('services');
    }
};
