<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class LocalRoleAccountsSeeder extends Seeder
{
    /**
     * Create local-only accounts for each supported application role.
     */
    public function run(): void
    {
        if (! app()->environment('local')) {
            $this->command?->warn('Local role accounts were skipped outside the local environment.');

            return;
        }

        $accounts = [
            [
                'name' => 'PicknPay Administrator',
                'email' => 'admin@picknpay.test',
                'password' => 'PnpAdmin!2026Local',
                'role' => User::ROLE_ADMINISTRATOR,
            ],
            [
                'name' => 'Amani Customer',
                'email' => 'customer@picknpay.test',
                'password' => 'PnpCustomer!2026Local',
                'role' => User::ROLE_CUSTOMER,
            ],
            [
                'name' => 'Amani Local Merchant',
                'email' => 'merchant@picknpay.test',
                'password' => 'PnpMerchant!2026Local',
                'role' => User::ROLE_MERCHANT,
            ],
            [
                'name' => 'Amani Service Provider',
                'email' => 'provider@picknpay.test',
                'password' => 'PnpProvider!2026Local',
                'role' => User::ROLE_SERVICE_PROVIDER,
            ],
            [
                'name' => 'Amani Delivery Rider',
                'email' => 'rider@picknpay.test',
                'password' => 'PnpRider!2026Local',
                'role' => User::ROLE_DELIVERY_RIDER,
            ],
        ];

        $users = [];

        foreach ($accounts as $account) {
            $user = User::query()->firstOrNew(['email' => $account['email']]);
            $user->forceFill([
                'name' => $account['name'],
                'password' => Hash::make($account['password']),
                'role' => $account['role'],
                'account_status' => 'active',
                'email_verified_at' => now(),
            ])->save();

            $users[$account['role']] = $user;
        }

        $merchant = $users[User::ROLE_MERCHANT];
        $merchant->merchant()->updateOrCreate([], [
            'business_name' => 'Amani Local Market',
            'business_description' => 'Local development merchant account.',
            'contact_email' => $merchant->email,
            'business_category' => 'General retail',
            'status' => 'approved',
            'reviewed_by' => $users[User::ROLE_ADMINISTRATOR]->id,
            'reviewed_at' => now(),
        ]);

        $provider = $users[User::ROLE_SERVICE_PROVIDER];
        $provider->serviceProvider()->updateOrCreate([], [
            'display_name' => 'Amani Home Services',
            'description' => 'Local development service-provider account.',
            'contact_email' => $provider->email,
            'service_category' => 'Home services',
            'status' => 'approved',
            'reviewed_by' => $users[User::ROLE_ADMINISTRATOR]->id,
            'reviewed_at' => now(),
        ]);

        $rider = $users[User::ROLE_DELIVERY_RIDER];
        $rider->rider()->updateOrCreate([], [
            'full_name' => $rider->name,
            'phone' => '0700000000',
            'vehicle_type' => 'bicycle',
            'status' => 'approved',
            'availability' => 'offline',
            'reviewed_by' => $users[User::ROLE_ADMINISTRATOR]->id,
            'reviewed_at' => now(),
        ]);
    }
}
