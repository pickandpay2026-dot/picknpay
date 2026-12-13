<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('riders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->restrictOnDelete();
            $table->string('full_name');
            $table->string('phone', 32);
            $table->string('vehicle_type', 32);
            $table->string('vehicle_registration', 32)->nullable();
            $table->string('license_number', 64)->nullable();
            $table->string('status', 16)->default('pending')->index();
            $table->string('availability', 16)->default('offline')->index();
            $table->text('rejection_reason')->nullable();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamps();
        });

        DB::statement("ALTER TABLE riders ADD CONSTRAINT riders_status_allowed_check CHECK (status IN ('pending', 'approved', 'rejected', 'suspended'))");
        DB::statement("ALTER TABLE riders ADD CONSTRAINT riders_availability_allowed_check CHECK (availability IN ('offline', 'available', 'busy'))");
    }

    public function down(): void
    {
        Schema::dropIfExists('riders');
    }
};
