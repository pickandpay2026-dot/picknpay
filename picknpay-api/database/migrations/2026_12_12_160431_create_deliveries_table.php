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
        Schema::create('deliveries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->unique()->constrained()->restrictOnDelete();
            $table->foreignId('rider_id')->constrained()->restrictOnDelete();
            $table->foreignId('assigned_by')->constrained('users')->restrictOnDelete();
            $table->string('status', 24)->default('assigned')->index();
            $table->text('reason')->nullable();
            $table->timestamps();
            $table->index(['rider_id', 'status']);
        });

        DB::statement("ALTER TABLE deliveries ADD CONSTRAINT deliveries_status_allowed_check CHECK (status IN ('assigned', 'accepted', 'rejected', 'picked_up', 'out_for_delivery', 'delivered', 'failed', 'cancelled'))");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('deliveries');
    }
};
