<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->foreignId('preferred_rider_id')->nullable()->after('user_id')->constrained('riders')->restrictOnDelete();
            $table->index(['preferred_rider_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropIndex(['preferred_rider_id', 'status']);
            $table->dropConstrainedForeignId('preferred_rider_id');
        });
    }
};
