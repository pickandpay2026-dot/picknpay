<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

#[Fillable(['name', 'email', 'password'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable implements MustVerifyEmail
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    public const ROLE_CUSTOMER = 'customer';

    public const ROLE_ADMINISTRATOR = 'administrator';

    public const ROLE_MERCHANT = 'merchant';

    public const ROLE_SERVICE_PROVIDER = 'service_provider';

    public const ROLE_DELIVERY_RIDER = 'delivery_rider';

    public const SUPPORTED_ROLES = [
        self::ROLE_CUSTOMER,
        self::ROLE_ADMINISTRATOR,
        self::ROLE_MERCHANT,
        self::ROLE_SERVICE_PROVIDER,
        self::ROLE_DELIVERY_RIDER,
    ];

    public function hasRole(string $role): bool
    {
        if (! in_array($role, self::SUPPORTED_ROLES, true)) {
            return false;
        }

        $assignedRole = $this->getAttribute('role');

        return is_string($assignedRole)
            && in_array($assignedRole, self::SUPPORTED_ROLES, true)
            && $assignedRole === $role;
    }

    public function isAdministrator(): bool
    {
        return $this->hasRole(self::ROLE_ADMINISTRATOR);
    }

    public function isMerchant(): bool
    {
        return $this->hasRole(self::ROLE_MERCHANT);
    }

    public function isServiceProvider(): bool
    {
        return $this->hasRole(self::ROLE_SERVICE_PROVIDER);
    }

    public function isCustomer(): bool
    {
        return $this->hasRole(self::ROLE_CUSTOMER);
    }

    public function merchant(): HasOne
    {
        return $this->hasOne(Merchant::class);
    }

    public function serviceProvider(): HasOne
    {
        return $this->hasOne(ServiceProvider::class);
    }

    public function rider(): HasOne
    {
        return $this->hasOne(Rider::class);
    }

    public function isDeliveryRider(): bool
    {
        return $this->hasRole(self::ROLE_DELIVERY_RIDER);
    }

    public function cart(): HasOne
    {
        return $this->hasOne(Cart::class);
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }

    public function serviceBookings(): HasMany
    {
        return $this->hasMany(ServiceBooking::class, 'customer_id');
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    public function assignRole(string $role): bool
    {
        if (! in_array($role, self::SUPPORTED_ROLES, true)) {
            return false;
        }

        $this->role = $role;

        return $this->save();
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'role' => 'string',
        ];
    }
}
