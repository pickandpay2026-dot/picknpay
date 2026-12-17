<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement('ALTER TABLE orders DROP CONSTRAINT orders_status_allowed_check');
        DB::statement("ALTER TABLE orders ADD CONSTRAINT orders_status_allowed_check CHECK (status IN ('pending', 'confirmed', 'cancellation_pending', 'cancelled', 'completed'))");

        DB::statement('ALTER TABLE payment_obligations DROP CONSTRAINT payment_obligations_status_allowed_check');
        DB::statement("ALTER TABLE payment_obligations ADD CONSTRAINT payment_obligations_status_allowed_check CHECK (status IN ('blocked', 'unpaid', 'pending', 'paid', 'failed', 'refund_pending', 'refunded', 'cancelled'))");

        Schema::table('payment_refunds', function (Blueprint $table) {
            $table->text('resolution_notes')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('payment_refunds', function (Blueprint $table) {
            $table->dropColumn('resolution_notes');
        });

        DB::statement('ALTER TABLE payment_obligations DROP CONSTRAINT payment_obligations_status_allowed_check');
        DB::statement("ALTER TABLE payment_obligations ADD CONSTRAINT payment_obligations_status_allowed_check CHECK (status IN ('blocked', 'unpaid', 'pending', 'paid', 'failed', 'refund_pending', 'refunded'))");

        DB::statement('ALTER TABLE orders DROP CONSTRAINT orders_status_allowed_check');
        DB::statement("ALTER TABLE orders ADD CONSTRAINT orders_status_allowed_check CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed'))");
    }
};
