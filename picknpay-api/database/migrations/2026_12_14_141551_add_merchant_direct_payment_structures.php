<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('merchant_orders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->restrictOnDelete();
            $table->foreignId('merchant_id')->constrained()->restrictOnDelete();
            $table->string('status', 16)->default('pending');
            $table->unsignedBigInteger('subtotal_cents');
            $table->timestamps();
            $table->unique(['order_id', 'merchant_id']);
            $table->index(['merchant_id', 'status', 'created_at']);
        });

        DB::statement("ALTER TABLE merchant_orders ADD CONSTRAINT merchant_orders_status_allowed_check CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed'))");
        DB::statement('ALTER TABLE merchant_orders ADD CONSTRAINT merchant_orders_subtotal_cents_nonnegative_check CHECK (subtotal_cents >= 0)');

        Schema::create('merchant_payment_destinations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('merchant_id')->constrained()->restrictOnDelete();
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->foreignId('verified_by')->nullable()->constrained('users')->restrictOnDelete();
            $table->string('type', 24);
            $table->string('label', 80);
            $table->string('destination_number', 64);
            $table->string('account_reference', 64)->nullable();
            $table->text('credential_reference')->nullable();
            $table->string('status', 24)->default('pending_review');
            $table->text('rejection_reason')->nullable();
            $table->timestamp('verified_at')->nullable();
            $table->timestamps();
            $table->index(['merchant_id', 'status', 'created_at']);
        });

        DB::statement("ALTER TABLE merchant_payment_destinations ADD CONSTRAINT merchant_payment_destinations_type_allowed_check CHECK (type IN ('paybill', 'till', 'merchant_stk'))");
        DB::statement("ALTER TABLE merchant_payment_destinations ADD CONSTRAINT merchant_payment_destinations_status_allowed_check CHECK (status IN ('pending_review', 'verified', 'rejected', 'suspended'))");

        Schema::create('payment_obligations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->restrictOnDelete();
            $table->foreignId('merchant_order_id')->nullable()->constrained()->restrictOnDelete();
            $table->foreignId('payee_merchant_id')->nullable()->constrained('merchants')->restrictOnDelete();
            $table->foreignId('destination_id')->nullable()->constrained('merchant_payment_destinations')->restrictOnDelete();
            $table->string('kind', 24);
            $table->unsignedBigInteger('amount_cents')->nullable();
            $table->unsignedBigInteger('calculation_base_cents');
            $table->string('currency', 3)->default('KES');
            $table->string('status', 24)->default('blocked');
            $table->string('blocked_reason', 80)->nullable();
            $table->json('destination_snapshot')->nullable();
            $table->string('idempotency_key', 64)->unique();
            $table->timestamps();
            $table->index(['order_id', 'kind', 'status']);
            $table->index(['merchant_order_id', 'status']);
        });

        DB::statement("ALTER TABLE payment_obligations ADD CONSTRAINT payment_obligations_kind_allowed_check CHECK (kind IN ('merchant_order', 'service_fee'))");
        DB::statement("ALTER TABLE payment_obligations ADD CONSTRAINT payment_obligations_status_allowed_check CHECK (status IN ('blocked', 'unpaid', 'pending', 'paid', 'failed', 'refund_pending', 'refunded'))");
        DB::statement('ALTER TABLE payment_obligations ADD CONSTRAINT payment_obligations_amount_valid_check CHECK ((amount_cents IS NULL AND status = \'blocked\') OR amount_cents > 0)');
        DB::statement('ALTER TABLE payment_obligations ADD CONSTRAINT payment_obligations_base_nonnegative_check CHECK (calculation_base_cents >= 0)');

        Schema::create('manual_payment_receipts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('payment_id')->unique()->constrained()->restrictOnDelete();
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            $table->foreignId('resolved_by')->nullable()->constrained('users')->restrictOnDelete();
            $table->string('receipt_number', 64)->unique();
            $table->string('status', 16)->default('submitted');
            $table->timestamp('submitted_at');
            $table->string('resolution_reference', 120)->nullable();
            $table->text('resolution_notes')->nullable();
            $table->timestamp('resolved_at')->nullable();
            $table->timestamps();
        });

        DB::statement("ALTER TABLE manual_payment_receipts ADD CONSTRAINT manual_payment_receipts_status_allowed_check CHECK (status IN ('submitted', 'verified', 'rejected'))");

        Schema::create('payment_refunds', function (Blueprint $table) {
            $table->id();
            $table->foreignId('payment_id')->constrained()->restrictOnDelete();
            $table->foreignId('initiated_by')->constrained('users')->restrictOnDelete();
            $table->foreignId('resolved_by')->nullable()->constrained('users')->restrictOnDelete();
            $table->unsignedBigInteger('amount_cents');
            $table->string('currency', 3)->default('KES');
            $table->string('status', 16)->default('pending');
            $table->string('provider_reference', 120)->nullable()->unique();
            $table->text('reason');
            $table->timestamp('resolved_at')->nullable();
            $table->timestamps();
            $table->index(['payment_id', 'status']);
        });

        DB::statement("ALTER TABLE payment_refunds ADD CONSTRAINT payment_refunds_status_allowed_check CHECK (status IN ('pending', 'confirmed', 'rejected'))");
        DB::statement('ALTER TABLE payment_refunds ADD CONSTRAINT payment_refunds_amount_positive_check CHECK (amount_cents > 0)');

        Schema::table('order_items', function (Blueprint $table) {
            $table->foreignId('merchant_order_id')->nullable()->after('order_id')->constrained()->restrictOnDelete();
        });

        Schema::table('payments', function (Blueprint $table) {
            $table->foreignId('merchant_order_id')->nullable()->constrained()->restrictOnDelete();
            $table->foreignId('obligation_id')->nullable()->constrained('payment_obligations')->restrictOnDelete();
            $table->json('destination_snapshot')->nullable();
            $table->index(['obligation_id', 'status']);
        });

        $groups = DB::table('order_items')
            ->select(['order_id', 'merchant_id'])
            ->distinct()
            ->orderBy('order_id')
            ->orderBy('merchant_id')
            ->get();

        foreach ($groups as $group) {
            $subtotal = (int) DB::table('order_items')
                ->where('order_id', $group->order_id)
                ->where('merchant_id', $group->merchant_id)
                ->sum('line_total_cents');
            $parentStatus = DB::table('orders')->where('id', $group->order_id)->value('status') ?? 'pending';
            $merchantOrderId = DB::table('merchant_orders')->insertGetId([
                'order_id' => $group->order_id,
                'merchant_id' => $group->merchant_id,
                'status' => $parentStatus,
                'subtotal_cents' => $subtotal,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            DB::table('order_items')
                ->where('order_id', $group->order_id)
                ->where('merchant_id', $group->merchant_id)
                ->update(['merchant_order_id' => $merchantOrderId]);
        }
    }

    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->dropIndex(['obligation_id', 'status']);
            $table->dropConstrainedForeignId('obligation_id');
            $table->dropConstrainedForeignId('merchant_order_id');
            $table->dropColumn('destination_snapshot');
        });

        Schema::table('order_items', function (Blueprint $table) {
            $table->dropConstrainedForeignId('merchant_order_id');
        });

        Schema::dropIfExists('payment_refunds');
        Schema::dropIfExists('manual_payment_receipts');
        Schema::dropIfExists('payment_obligations');
        Schema::dropIfExists('merchant_payment_destinations');
        Schema::dropIfExists('merchant_orders');
    }
};
