<?php

namespace Database\Seeders;

use App\Models\Rider;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class PageVisibilityReviewSeeder extends Seeder
{
    public function run(): void
    {
        $expectedDatabase = database_path('page-visibility-review.sqlite');
        $configuredDatabase = config('database.connections.sqlite.database');
        $isAbsoluteDatabase = is_string($configuredDatabase)
            && (str_starts_with($configuredDatabase, DIRECTORY_SEPARATOR)
                || preg_match('/^[A-Za-z]:[\\\\\/]/', $configuredDatabase) === 1);
        $resolvedDatabase = $isAbsoluteDatabase
            ? $configuredDatabase
            : base_path($configuredDatabase ?? '');

        if (! app()->environment('local')
            || config('database.default') !== 'sqlite'
            || realpath(dirname($resolvedDatabase)) !== realpath(database_path())
            || basename($resolvedDatabase) !== basename($expectedDatabase)
            || ! is_file($expectedDatabase)) {
            throw new RuntimeException('Page visibility review data can only be seeded into database/page-visibility-review.sqlite in the local environment.');
        }

        DB::transaction(function (): void {
            $accounts = [
                'customer' => ['Avery Customer', 'customer@page-visibility.test', User::ROLE_CUSTOMER],
                'merchant' => ['Morgan Merchant', 'merchant@page-visibility.test', User::ROLE_MERCHANT],
                'provider' => ['Parker Provider', 'provider@page-visibility.test', User::ROLE_SERVICE_PROVIDER],
                'rider' => ['Riley Rider', 'rider@page-visibility.test', User::ROLE_DELIVERY_RIDER],
                'admin' => ['Alex Admin', 'admin@page-visibility.test', User::ROLE_ADMINISTRATOR],
            ];

            $users = [];
            foreach ($accounts as $key => [$name, $email, $role]) {
                $user = User::firstOrNew(['email' => $email]);
                $user->name = $name;
                $user->password = 'Local-Only-PicknPay-Review-2026!';
                $user->role = $role;
                $user->email_verified_at = now();
                $user->forceFill(['account_status' => 'active'])->save();
                $users[$key] = $user;
            }

            $merchant = $users['merchant']->merchant()->updateOrCreate([], [
                'business_name' => 'Review Market',
                'business_description' => 'Local-only review listing.',
                'contact_phone' => '0700000001',
                'contact_email' => 'merchant@page-visibility.test',
                'business_category' => 'Groceries',
                'status' => 'approved',
            ]);
            $shop = $merchant->shops()->updateOrCreate(['name' => 'Review Market Shop'], [
                'description' => 'Local-only review shop.',
                'category' => 'Groceries',
                'address_line' => 'Local review data',
                'status' => 'approved',
            ]);
            $shop->products()->updateOrCreate(['name' => 'Review Sample Product'], [
                'description' => 'Local-only review product.',
                'category' => 'Groceries',
                'price_cents' => 10000,
                'stock' => 5,
                'is_available' => true,
                'status' => 'approved',
            ]);

            $provider = $users['provider']->serviceProvider()->updateOrCreate([], [
                'display_name' => 'Review Services',
                'description' => 'Local-only review provider.',
                'contact_phone' => '0700000002',
                'contact_email' => 'provider@page-visibility.test',
                'service_category' => 'Home services',
                'status' => 'approved',
            ]);
            $provider->services()->updateOrCreate(['name' => 'Review Sample Service'], [
                'description' => 'Local-only review service.',
                'category' => 'Home services',
                'price_cents' => 25000,
                'duration_minutes' => 60,
                'is_available' => true,
                'status' => 'approved',
            ]);

            Rider::updateOrCreate(['user_id' => $users['rider']->id], [
                'full_name' => $users['rider']->name,
                'phone' => '0700000003',
                'vehicle_type' => 'bicycle',
                'vehicle_registration' => 'LOCAL-REVIEW',
                'license_number' => 'LOCAL-REVIEW',
                'status' => 'approved',
                'availability' => 'available',
            ]);
        });
    }
}
