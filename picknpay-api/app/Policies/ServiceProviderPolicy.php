<?php

namespace App\Policies;

use App\Models\ServiceProvider;
use App\Models\User;

class ServiceProviderPolicy
{
    public function before(User $user): ?bool
    {
        return $user->isAdministrator() ? true : null;
    }

    public function view(User $user, ServiceProvider $provider): bool
    {
        return $user->isServiceProvider() && (int) $provider->user_id === (int) $user->id;
    }

    public function update(User $user, ServiceProvider $provider): bool
    {
        return $this->view($user, $provider);
    }

    public function approve(User $user): bool
    {
        return $user->isAdministrator();
    }
}
