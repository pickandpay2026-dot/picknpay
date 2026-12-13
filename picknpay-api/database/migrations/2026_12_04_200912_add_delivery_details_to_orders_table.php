<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->string('delivery_name')->nullable()->after('total_cents');
            $table->string('delivery_phone', 32)->nullable()->after('delivery_name');
            $table->string('delivery_address')->nullable()->after('delivery_phone');
            $table->string('delivery_city', 100)->nullable()->after('delivery_address');
            $table->text('delivery_notes')->nullable()->after('delivery_city');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn([
                'delivery_name',
                'delivery_phone',
                'delivery_address',
                'delivery_city',
                'delivery_notes',
            ]);
        });
    }
};
