<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('delivery_status_histories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('delivery_id')->constrained()->cascadeOnDelete();
            $table->string('from_status', 24)->nullable();
            $table->string('to_status', 24);
            $table->foreignId('from_rider_id')->nullable()->constrained('riders')->restrictOnDelete();
            $table->foreignId('to_rider_id')->nullable()->constrained('riders')->restrictOnDelete();
            $table->foreignId('actor_id')->constrained('users')->restrictOnDelete();
            $table->text('reason')->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->index(['delivery_id', 'created_at']);
        });

        DB::statement("ALTER TABLE delivery_status_histories ADD CONSTRAINT delivery_history_from_status_allowed_check CHECK (from_status IS NULL OR from_status IN ('assigned', 'accepted', 'rejected', 'picked_up', 'out_for_delivery', 'delivered', 'failed', 'cancelled'))");
        DB::statement("ALTER TABLE delivery_status_histories ADD CONSTRAINT delivery_history_to_status_allowed_check CHECK (to_status IN ('assigned', 'accepted', 'rejected', 'picked_up', 'out_for_delivery', 'delivered', 'failed', 'cancelled'))");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('delivery_status_histories');
    }
};
