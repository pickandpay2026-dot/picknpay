<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('rider_status_histories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('rider_id')->constrained()->cascadeOnDelete();
            $table->string('from_status', 16);
            $table->string('to_status', 16);
            $table->text('reason')->nullable();
            $table->foreignId('changed_by')->constrained('users')->restrictOnDelete();
            $table->timestamp('created_at')->useCurrent();
        });

        DB::statement("ALTER TABLE rider_status_histories ADD CONSTRAINT rider_status_history_from_allowed_check CHECK (from_status IN ('pending', 'approved', 'rejected', 'suspended'))");
        DB::statement("ALTER TABLE rider_status_histories ADD CONSTRAINT rider_status_history_to_allowed_check CHECK (to_status IN ('pending', 'approved', 'rejected', 'suspended'))");
    }

    public function down(): void
    {
        Schema::dropIfExists('rider_status_histories');
    }
};
