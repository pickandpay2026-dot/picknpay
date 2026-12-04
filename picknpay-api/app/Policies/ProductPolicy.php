<?php

namespace App\Policies;

use App\Models\Product;
use App\Models\User;

class ProductPolicy
{
    public function before(User $user): ?bool
    {
        return $user->isAdministrator() ? true : null;
    }

    public function view(User $user, Product $product): bool
    {
        return $user->isMerchant()
            && $product->shop
            && $product->shop->merchant
            && (int) $product->shop->merchant->user_id === (int) $user->id;
    }

    public function update(User $user, Product $product): bool
    {
        return $this->view($user, $product)
            && $product->status !== 'suspended'
            && $product->shop->status !== 'suspended'
            && $product->shop->merchant?->status === 'approved';
    }

    public function delete(User $user, Product $product): bool
    {
        return $this->update($user, $product)
            && in_array($product->status, ['draft', 'rejected'], true);
    }

    public function approve(User $user): bool
    {
        return $user->isAdministrator();
    }
}
