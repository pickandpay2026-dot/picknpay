<?php

namespace App\Policies;

use App\Models\ServiceListing;
use App\Models\User;

class ServiceListingPolicy
{
    public function before(User $user): ?bool
    {
        return $user->isAdministrator() ? true : null;
    }

    public function view(User $user, ServiceListing $service): bool
    {
        return $user->isServiceProvider()
            && $service->provider
            && (int) $service->provider->user_id === (int) $user->id;
    }

    public function update(User $user, ServiceListing $service): bool
    {
        return $this->view($user, $service)
            && $service->provider?->status === 'approved'
            && $service->status !== 'suspended';
    }

    public function delete(User $user, ServiceListing $service): bool
    {
        return $this->update($user, $service)
            && in_array($service->status, ['draft', 'rejected'], true);
    }

    public function approve(User $user): bool
    {
        return $user->isAdministrator();
    }
}
