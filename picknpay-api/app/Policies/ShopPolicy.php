<?php

namespace App\Policies;

use App\Models\Shop;
use App\Models\User;

class ShopPolicy
{
    public function before(User $user): ?bool
    {
        return $user->isAdministrator() ? true : null;
    }

    public function view(User $user, Shop $shop): bool
    {
        return $user->isMerchant()
            && $shop->merchant
            && (int) $shop->merchant->user_id === (int) $user->id;
    }

    public function update(User $user, Shop $shop): bool
    {
        return $this->view($user, $shop)
            && $shop->status !== 'suspended'
            && $shop->merchant?->status === 'approved';
    }

    public function delete(User $user, Shop $shop): bool
    {
        return $this->update($user, $shop)
            && in_array($shop->status, ['draft', 'rejected'], true);
    }

    public function approve(User $user): bool
    {
        return $user->isAdministrator();
    }
}
