<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('shops', function (Blueprint $table) {
            $table->id();
            $table->foreignId('merchant_id')->constrained()->restrictOnDelete();
            $table->string('name');
            $table->text('description')->nullable();
            $table->string('category', 100)->nullable();
            $table->string('address_line')->nullable();
            $table->string('status', 16)->default('draft')->index();
            $table->text('rejection_reason')->nullable();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamps();
            $table->index(['merchant_id', 'status']);
        });

        DB::statement("ALTER TABLE shops ADD CONSTRAINT shops_status_allowed_check CHECK (status IN ('draft', 'pending', 'approved', 'rejected', 'suspended'))");
        DB::statement('CREATE INDEX shops_category_lower_idx ON shops (LOWER(category))');

        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->foreignId('shop_id')->constrained()->restrictOnDelete();
            $table->string('name');
            $table->text('description')->nullable();
            $table->string('category', 100)->nullable();
            $table->string('image_path')->nullable();
            $table->unsignedBigInteger('price_cents');
            $table->unsignedInteger('stock')->default(0);
            $table->boolean('is_available')->default(true);
            $table->string('status', 16)->default('draft')->index();
            $table->text('rejection_reason')->nullable();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamps();
            $table->index(['shop_id', 'status']);
        });

        DB::statement("ALTER TABLE products ADD CONSTRAINT products_status_allowed_check CHECK (status IN ('draft', 'pending', 'approved', 'rejected', 'suspended'))");
        DB::statement('ALTER TABLE products ADD CONSTRAINT products_price_cents_nonnegative_check CHECK (price_cents >= 0)');
        DB::statement('ALTER TABLE products ADD CONSTRAINT products_stock_range_check CHECK (stock BETWEEN 0 AND 1000000)');
        DB::statement('CREATE INDEX products_category_lower_idx ON products (LOWER(category))');
    }

    public function down(): void
    {
        Schema::dropIfExists('products');
        Schema::dropIfExists('shops');
    }
};
