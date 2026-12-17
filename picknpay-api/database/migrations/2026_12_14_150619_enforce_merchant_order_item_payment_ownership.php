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
        if (DB::table('order_items')->whereNull('merchant_order_id')->exists()) {
            throw new RuntimeException('Every existing order item must have a merchant order before ownership constraints are applied.');
        }

        Schema::table('merchant_orders', function (Blueprint $table) {
            $table->unique(['id', 'order_id'], 'merchant_orders_id_order_unique');
            $table->unique(['id', 'order_id', 'merchant_id'], 'merchant_orders_identity_unique');
        });

        Schema::table('payment_obligations', function (Blueprint $table) {
            $table->unique(['id', 'order_id'], 'payment_obligations_id_order_unique');
            $table->unique(['id', 'order_id', 'merchant_order_id'], 'payment_obligations_target_unique');
            $table->dropForeign(['merchant_order_id']);
            $table->foreign(['merchant_order_id', 'order_id', 'payee_merchant_id'], 'payment_obligations_merchant_order_owner_fk')
                ->references(['id', 'order_id', 'merchant_id'])
                ->on('merchant_orders')
                ->restrictOnDelete();
        });

        Schema::table('order_items', function (Blueprint $table) {
            $table->dropForeign(['merchant_order_id']);
            $table->unsignedBigInteger('merchant_order_id')->nullable(false)->change();
            $table->index('merchant_order_id', 'order_items_merchant_order_index');
            $table->foreign(['merchant_order_id', 'order_id', 'merchant_id'], 'order_items_merchant_order_owner_fk')
                ->references(['id', 'order_id', 'merchant_id'])
                ->on('merchant_orders')
                ->restrictOnDelete();
        });

        Schema::table('payments', function (Blueprint $table) {
            $table->dropForeign(['merchant_order_id']);
            $table->dropForeign(['obligation_id']);
            $table->foreign(['obligation_id', 'order_id'], 'payments_obligation_order_fk')
                ->references(['id', 'order_id'])
                ->on('payment_obligations')
                ->restrictOnDelete();
            $table->foreign(['obligation_id', 'order_id', 'merchant_order_id'], 'payments_obligation_target_fk')
                ->references(['id', 'order_id', 'merchant_order_id'])
                ->on('payment_obligations')
                ->restrictOnDelete();
            $table->foreign(['merchant_order_id', 'order_id'], 'payments_merchant_order_owner_fk')
                ->references(['id', 'order_id'])
                ->on('merchant_orders')
                ->restrictOnDelete();
        });

        DB::statement("ALTER TABLE payment_obligations ADD CONSTRAINT payment_obligations_merchant_target_check CHECK ((kind = 'merchant_order' AND merchant_order_id IS NOT NULL AND payee_merchant_id IS NOT NULL) OR (kind = 'service_fee' AND merchant_order_id IS NULL AND payee_merchant_id IS NULL))");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement('ALTER TABLE payment_obligations DROP CONSTRAINT payment_obligations_merchant_target_check');

        Schema::table('payments', function (Blueprint $table) {
            $table->dropForeign('payments_obligation_order_fk');
            $table->dropForeign('payments_obligation_target_fk');
            $table->dropForeign('payments_merchant_order_owner_fk');
            $table->foreign('merchant_order_id')->references('id')->on('merchant_orders')->restrictOnDelete();
            $table->foreign('obligation_id')->references('id')->on('payment_obligations')->restrictOnDelete();
        });

        Schema::table('order_items', function (Blueprint $table) {
            $table->dropForeign('order_items_merchant_order_owner_fk');
            $table->dropIndex('order_items_merchant_order_index');
            $table->unsignedBigInteger('merchant_order_id')->nullable()->change();
            $table->foreign('merchant_order_id')->references('id')->on('merchant_orders')->restrictOnDelete();
        });

        Schema::table('payment_obligations', function (Blueprint $table) {
            $table->dropForeign('payment_obligations_merchant_order_owner_fk');
            $table->dropUnique('payment_obligations_target_unique');
            $table->dropUnique('payment_obligations_id_order_unique');
            $table->foreign('merchant_order_id')->references('id')->on('merchant_orders')->restrictOnDelete();
        });

        Schema::table('merchant_orders', function (Blueprint $table) {
            $table->dropUnique('merchant_orders_identity_unique');
            $table->dropUnique('merchant_orders_id_order_unique');
        });
    }
};
