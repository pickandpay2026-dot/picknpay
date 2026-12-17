<?php

declare(strict_types=1);

putenv('APP_ENV=testing');
$_ENV['APP_ENV'] = 'testing';
$_SERVER['APP_ENV'] = 'testing';

$apiRoot = dirname(__DIR__).'/picknpay-api';
chdir($apiRoot);
require $apiRoot.'/vendor/autoload.php';
$app = require $apiRoot.'/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

$database = Illuminate\Support\Facades\DB::connection()->getDatabaseName();
if (! $app->environment('testing') || $database !== 'picknpay_verification_test') {
    throw new RuntimeException('Refusing to create acceptance accounts outside picknpay_verification_test.');
}

$email = 'phase16-admin-20261215@acceptance.test';
if (App\Models\User::query()->where('email', $email)->exists()) {
    throw new RuntimeException('The Phase 16 acceptance administrator already exists.');
}

$user = App\Models\User::factory()->create([
    'name' => 'Phase 16 Review Admin',
    'email' => $email,
    'role' => App\Models\User::ROLE_ADMINISTRATOR,
]);

echo json_encode([
    'environment' => $app->environment(),
    'database' => $database,
    'user_id' => $user->id,
    'role' => $user->role,
]);
