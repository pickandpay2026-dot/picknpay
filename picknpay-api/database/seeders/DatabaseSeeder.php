<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed local development accounts.
     */
    public function run(): void
    {
        if (app()->environment('local')) {
            $this->call(LocalRoleAccountsSeeder::class);
        }
    }
}
