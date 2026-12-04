<?php

namespace App\Policies;

use App\Models\Merchant;
use App\Models\User;

class MerchantPolicy
{
    public function before(User $user): ?bool
    {
        return $user->isAdministrator() ? true : null;
    }

    public function view(User $user, Merchant $merchant): bool
    {
        return $user->isMerchant() && (int) $merchant->user_id === (int) $user->id;
    }

    public function update(User $user, Merchant $merchant): bool
    {
        return $this->view($user, $merchant);
    }

    public function approve(User $user): bool
    {
        return $user->isAdministrator();
    }
}
