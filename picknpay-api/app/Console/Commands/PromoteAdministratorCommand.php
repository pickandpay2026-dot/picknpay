<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Throwable;

class PromoteAdministratorCommand extends Command
{
    protected $signature = 'user:promote-admin {email : Existing user email address}';

    protected $description = 'Promote an existing user to administrator after confirmation';

    public function handle(): int
    {
        $email = trim((string) $this->argument('email'));

        if (! filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $this->components->error('Please provide a valid email address.');

            return self::FAILURE;
        }

        $user = User::where('email', $email)->first();

        if (! $user) {
            $this->components->error('No user exists with that email address.');

            return self::FAILURE;
        }

        $this->line('Target account:');
        $this->table(
            ['ID', 'Name', 'Email', 'Current role'],
            [[
                $user->id,
                $user->name,
                $user->email,
                $user->role,
            ]]
        );

        if ($user->isAdministrator()) {
            $this->components->info('This account is already an administrator.');

            return self::SUCCESS;
        }

        if (! $this->confirm("Promote {$user->email} to administrator?")) {
            $this->components->warn('Promotion cancelled. No role change was made.');

            return self::SUCCESS;
        }

        try {
            if (! $user->assignRole(User::ROLE_ADMINISTRATOR)) {
                $this->components->error('The role could not be assigned.');

                return self::FAILURE;
            }
        } catch (Throwable) {
            $this->components->error('Database error prevented the role assignment.');

            return self::FAILURE;
        }

        $this->components->info("{$user->email} is now an administrator.");

        return self::SUCCESS;
    }
}
