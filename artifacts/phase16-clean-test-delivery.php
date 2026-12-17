<?php

putenv('APP_ENV=testing');
$_ENV['APP_ENV'] = 'testing';
$_SERVER['APP_ENV'] = 'testing';

require __DIR__.'/../picknpay-api/vendor/autoload.php';
$app = require __DIR__.'/../picknpay-api/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

if (app()->environment() !== 'testing' || DB::connection()->getDatabaseName() !== 'picknpay_verification_test') {
    throw new RuntimeException('Refusing cleanup outside the isolated PicknPay verification database.');
}

$order = App\Models\Order::query()->with('user')->findOrFail(1274);
if ($order->user?->email !== 'phase16-checkout-customer-20261215@acceptance.test') {
    throw new RuntimeException('Refusing cleanup: target order does not belong to the synthetic Phase 16 customer.');
}

$deleted = App\Models\Delivery::query()->where('order_id', $order->id)->delete();
$order->update(['status' => 'cancelled']);
echo "Removed {$deleted} synthetic delivery row(s) for test order {$order->id}.".PHP_EOL;
