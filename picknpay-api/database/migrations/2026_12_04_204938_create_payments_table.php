<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->restrictOnDelete();
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            $table->string('provider', 32)->default('mpesa');
            $table->unsignedBigInteger('amount_cents');
            $table->string('currency', 3)->default('KES');
            $table->string('phone', 32);
            $table->string('status', 16)->default('pending');
            $table->string('merchant_request_id')->nullable();
            $table->string('checkout_request_id')->nullable();
            $table->string('mpesa_receipt_number')->nullable();
            $table->integer('result_code')->nullable();
            $table->text('result_description')->nullable();
            $table->json('provider_response')->nullable();
            $table->string('idempotency_key', 64)->unique();
            $table->timestamp('initiated_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();

            $table->unique(['order_id', 'merchant_request_id']);
            $table->unique(['order_id', 'checkout_request_id']);
            $table->unique(['order_id', 'mpesa_receipt_number']);
            $table->index(['order_id', 'status']);
            $table->index(['user_id', 'created_at']);
        });

        DB::statement("ALTER TABLE payments ADD CONSTRAINT payments_status_allowed_check CHECK (status IN ('pending', 'processing', 'successful', 'failed', 'cancelled', 'timed_out'))");
        DB::statement('ALTER TABLE payments ADD CONSTRAINT payments_amount_cents_positive_check CHECK (amount_cents > 0)');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('payments');
    }
};
