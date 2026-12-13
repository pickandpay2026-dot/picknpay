<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Merchant;
use App\Models\Product;
use App\Models\ServiceListing;
use App\Models\ServiceProvider;
use App\Models\Shop;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminBusinessController extends Controller
{
    public function overview(): JsonResponse
    {
        return response()->json([
            'data' => [
                'merchants' => [
                    'total' => Merchant::count(),
                    'pending' => Merchant::where('status', 'pending')->count(),
                    'approved' => Merchant::where('status', 'approved')->count(),
                    'rejected' => Merchant::where('status', 'rejected')->count(),
                    'suspended' => Merchant::where('status', 'suspended')->count(),
                ],
                'service_providers' => [
                    'total' => ServiceProvider::count(),
                    'pending' => ServiceProvider::where('status', 'pending')->count(),
                    'approved' => ServiceProvider::where('status', 'approved')->count(),
                    'rejected' => ServiceProvider::where('status', 'rejected')->count(),
                    'suspended' => ServiceProvider::where('status', 'suspended')->count(),
                ],
                'shops' => [
                    'total' => Shop::count(),
                    'pending' => Shop::where('status', 'pending')->count(),
                    'approved' => Shop::where('status', 'approved')->count(),
                    'rejected' => Shop::where('status', 'rejected')->count(),
                    'suspended' => Shop::where('status', 'suspended')->count(),
                ],
                'products' => [
                    'total' => Product::count(),
                    'pending' => Product::where('status', 'pending')->count(),
                    'approved' => Product::where('status', 'approved')->count(),
                    'rejected' => Product::where('status', 'rejected')->count(),
                    'suspended' => Product::where('status', 'suspended')->count(),
                ],
                'services' => [
                    'total' => ServiceListing::count(),
                    'pending' => ServiceListing::where('status', 'pending')->count(),
                    'approved' => ServiceListing::where('status', 'approved')->count(),
                    'rejected' => ServiceListing::where('status', 'rejected')->count(),
                    'suspended' => ServiceListing::where('status', 'suspended')->count(),
                ],
            ],
        ]);
    }

    public function merchants(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['sometimes', 'in:pending,approved,rejected,suspended'],
            'search' => ['sometimes', 'nullable', 'string', 'max:100'],
            'per_page' => ['sometimes', 'integer', 'min:5', 'max:100'],
        ]);

        $query = Merchant::query()->with('user');
        if (! empty($validated['status'])) {
            $query->where('status', $validated['status']);
        }
        if (! empty($validated['search'])) {
            $search = '%'.mb_strtolower($validated['search']).'%';
            $query->where(function ($builder) use ($search) {
                $builder->whereRaw('LOWER(business_name) LIKE ?', [$search])
                    ->orWhereRaw('LOWER(contact_email) LIKE ?', [$search]);
            });
        }

        $records = $query->latest()->paginate((int) ($validated['per_page'] ?? 15))->withQueryString();

        return response()->json([
            'data' => $records->items(),
            'meta' => [
                'current_page' => $records->currentPage(),
                'last_page' => $records->lastPage(),
                'per_page' => $records->perPage(),
                'total' => $records->total(),
            ],
        ]);
    }

    public function providers(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['sometimes', 'in:pending,approved,rejected,suspended'],
            'search' => ['sometimes', 'nullable', 'string', 'max:100'],
            'per_page' => ['sometimes', 'integer', 'min:5', 'max:100'],
        ]);

        $query = ServiceProvider::query()->with('user');
        if (! empty($validated['status'])) {
            $query->where('status', $validated['status']);
        }
        if (! empty($validated['search'])) {
            $search = '%'.mb_strtolower($validated['search']).'%';
            $query->where(function ($builder) use ($search) {
                $builder->whereRaw('LOWER(display_name) LIKE ?', [$search])
                    ->orWhereRaw('LOWER(contact_email) LIKE ?', [$search]);
            });
        }

        $records = $query->latest()->paginate((int) ($validated['per_page'] ?? 15))->withQueryString();

        return response()->json([
            'data' => $records->items(),
            'meta' => [
                'current_page' => $records->currentPage(),
                'last_page' => $records->lastPage(),
                'per_page' => $records->perPage(),
                'total' => $records->total(),
            ],
        ]);
    }

    public function shops(Request $request): JsonResponse
    {
        return $this->paginatedStatusIndex(
            $request,
            Shop::query()->with(['merchant:id,user_id,business_name,status', 'merchant.user:id,name,email']),
            'shops'
        );
    }

    public function products(Request $request): JsonResponse
    {
        return $this->paginatedStatusIndex(
            $request,
            Product::query()->with([
                'shop:id,merchant_id,name,status',
                'shop.merchant:id,user_id,business_name,status',
                'shop.merchant.user:id,name,email',
            ]),
            'products'
        );
    }

    public function services(Request $request): JsonResponse
    {
        return $this->paginatedStatusIndex(
            $request,
            ServiceListing::query()->with([
                'provider:id,user_id,display_name,status',
                'provider.user:id,name,email',
            ]),
            'services'
        );
    }

    public function approveMerchant(Request $request, Merchant $merchant): JsonResponse
    {
        return $this->transitionMerchant($request, $merchant, 'approved');
    }

    public function rejectMerchant(Request $request, Merchant $merchant): JsonResponse
    {
        return $this->transitionMerchant($request, $merchant, 'rejected');
    }

    public function suspendMerchant(Request $request, Merchant $merchant): JsonResponse
    {
        return $this->transitionMerchant($request, $merchant, 'suspended');
    }

    public function restoreMerchant(Request $request, Merchant $merchant): JsonResponse
    {
        return $this->transitionMerchant($request, $merchant, 'approved');
    }

    public function approveProvider(Request $request, ServiceProvider $provider): JsonResponse
    {
        return $this->transitionProvider($request, $provider, 'approved');
    }

    public function rejectProvider(Request $request, ServiceProvider $provider): JsonResponse
    {
        return $this->transitionProvider($request, $provider, 'rejected');
    }

    public function suspendProvider(Request $request, ServiceProvider $provider): JsonResponse
    {
        return $this->transitionProvider($request, $provider, 'suspended');
    }

    public function restoreProvider(Request $request, ServiceProvider $provider): JsonResponse
    {
        return $this->transitionProvider($request, $provider, 'approved');
    }

    public function approveShop(Request $request, Shop $shop): JsonResponse
    {
        return $this->transitionRecord($request, $shop, 'approved');
    }

    public function rejectShop(Request $request, Shop $shop): JsonResponse
    {
        return $this->transitionRecord($request, $shop, 'rejected');
    }

    public function suspendShop(Request $request, Shop $shop): JsonResponse
    {
        return $this->transitionRecord($request, $shop, 'suspended');
    }

    public function restoreShop(Request $request, Shop $shop): JsonResponse
    {
        return $this->transitionRecord($request, $shop, 'approved');
    }

    public function approveProduct(Request $request, Product $product): JsonResponse
    {
        return $this->transitionRecord($request, $product, 'approved');
    }

    public function rejectProduct(Request $request, Product $product): JsonResponse
    {
        return $this->transitionRecord($request, $product, 'rejected');
    }

    public function suspendProduct(Request $request, Product $product): JsonResponse
    {
        return $this->transitionRecord($request, $product, 'suspended');
    }

    public function restoreProduct(Request $request, Product $product): JsonResponse
    {
        return $this->transitionRecord($request, $product, 'approved');
    }

    public function approveService(Request $request, ServiceListing $service): JsonResponse
    {
        return $this->transitionRecord($request, $service, 'approved');
    }

    public function rejectService(Request $request, ServiceListing $service): JsonResponse
    {
        return $this->transitionRecord($request, $service, 'rejected');
    }

    public function suspendService(Request $request, ServiceListing $service): JsonResponse
    {
        return $this->transitionRecord($request, $service, 'suspended');
    }

    public function restoreService(Request $request, ServiceListing $service): JsonResponse
    {
        return $this->transitionRecord($request, $service, 'approved');
    }

    private function paginatedStatusIndex(Request $request, $query, string $key): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['sometimes', 'in:draft,pending,approved,rejected,suspended'],
            'category' => ['sometimes', 'nullable', 'string', 'max:100'],
            'search' => ['sometimes', 'nullable', 'string', 'max:100'],
            'per_page' => ['sometimes', 'integer', 'min:5', 'max:100'],
            'page' => ['sometimes', 'integer', 'min:1'],
        ]);

        if (! empty($validated['status'])) {
            $query->where('status', $validated['status']);
        }
        if (! empty($validated['category'])) {
            $query->whereRaw('LOWER(category) = LOWER(?)', [$validated['category']]);
        }
        if (! empty($validated['search'])) {
            $search = '%'.mb_strtolower($validated['search']).'%';
            $query->where(function ($builder) use ($key, $search) {
                if ($key === 'shops') {
                    $builder->whereRaw('LOWER(name) LIKE ?', [$search])
                        ->orWhereHas('merchant.user', fn ($user) => $user->whereRaw('LOWER(name) LIKE ?', [$search])
                            ->orWhereRaw('LOWER(email) LIKE ?', [$search]));
                } elseif ($key === 'products') {
                    $builder->whereRaw('LOWER(name) LIKE ?', [$search])
                        ->orWhereHas('shop', fn ($shop) => $shop->whereRaw('LOWER(name) LIKE ?', [$search])
                            ->orWhereHas('merchant.user', fn ($user) => $user->whereRaw('LOWER(name) LIKE ?', [$search])
                                ->orWhereRaw('LOWER(email) LIKE ?', [$search])));
                } elseif ($key === 'services') {
                    $builder->whereRaw('LOWER(name) LIKE ?', [$search])
                        ->orWhereHas('provider', fn ($provider) => $provider->whereRaw('LOWER(display_name) LIKE ?', [$search])
                            ->orWhereHas('user', fn ($user) => $user->whereRaw('LOWER(name) LIKE ?', [$search])
                                ->orWhereRaw('LOWER(email) LIKE ?', [$search])));
                }
            });
        }

        $records = $query->latest()->paginate((int) ($validated['per_page'] ?? 15))->withQueryString();

        return response()->json([
            'data' => $records->items(),
            'meta' => [
                'current_page' => $records->currentPage(),
                'last_page' => $records->lastPage(),
                'per_page' => $records->perPage(),
                'total' => $records->total(),
            ],
        ]);
    }

    private function transitionMerchant(Request $request, Merchant $merchant, string $target): JsonResponse
    {
        $reason = $this->validatedReason($request, $target);

        if ($target === 'approved'
            && $merchant->user->role !== User::ROLE_CUSTOMER
            && $merchant->user->role !== User::ROLE_MERCHANT) {
            return response()->json([
                'message' => 'This user has a different role and cannot be promoted to merchant.',
            ], 409);
        }

        $allowed = match ($target) {
            'approved' => in_array($merchant->status, ['pending', 'rejected', 'suspended'], true),
            'rejected' => $merchant->status === 'pending',
            'suspended' => $merchant->status === 'approved',
            default => false,
        };

        if (! $allowed) {
            return response()->json(['message' => 'Invalid merchant status transition.'], 422);
        }

        DB::transaction(function () use ($request, $merchant, $target, $reason) {
            $merchant->update([
                'status' => $target,
                'rejection_reason' => $target === 'rejected' ? $reason : null,
                'reviewed_by' => $request->user()->id,
                'reviewed_at' => now(),
            ]);

            if ($target === 'approved') {
                $merchant->user->assignRole(User::ROLE_MERCHANT);
            }

            if ($target === 'suspended') {
                $merchant->user->assignRole(User::ROLE_CUSTOMER);
            }
        });

        return response()->json([
            'message' => "Merchant status changed to {$target}.",
            'data' => $merchant->fresh('user'),
        ]);
    }

    private function transitionProvider(Request $request, ServiceProvider $provider, string $target): JsonResponse
    {
        $reason = $this->validatedReason($request, $target);

        if ($target === 'approved'
            && $provider->user->role !== User::ROLE_CUSTOMER
            && $provider->user->role !== User::ROLE_SERVICE_PROVIDER) {
            return response()->json([
                'message' => 'This user has a different role and cannot be promoted to service provider.',
            ], 409);
        }

        $allowed = match ($target) {
            'approved' => in_array($provider->status, ['pending', 'rejected', 'suspended'], true),
            'rejected' => $provider->status === 'pending',
            'suspended' => $provider->status === 'approved',
            default => false,
        };

        if (! $allowed) {
            return response()->json(['message' => 'Invalid service-provider status transition.'], 422);
        }

        DB::transaction(function () use ($request, $provider, $target, $reason) {
            $provider->update([
                'status' => $target,
                'rejection_reason' => $target === 'rejected' ? $reason : null,
                'reviewed_by' => $request->user()->id,
                'reviewed_at' => now(),
            ]);

            if ($target === 'approved') {
                $provider->user->assignRole(User::ROLE_SERVICE_PROVIDER);
            }

            if ($target === 'suspended') {
                $provider->user->assignRole(User::ROLE_CUSTOMER);
            }
        });

        return response()->json([
            'message' => "Service-provider status changed to {$target}.",
            'data' => $provider->fresh('user'),
        ]);
    }

    private function transitionRecord(Request $request, Shop|Product|ServiceListing $record, string $target): JsonResponse
    {
        $reason = $this->validatedReason($request, $target);

        $allowed = match ($target) {
            'approved' => in_array($record->status, ['pending', 'rejected', 'suspended'], true),
            'rejected' => $record->status === 'pending',
            'suspended' => $record->status === 'approved',
            default => false,
        };

        if (! $allowed) {
            return response()->json(['message' => 'Invalid business-resource status transition.'], 422);
        }

        if ($target === 'approved') {
            $dependencyMessage = match (true) {
                $record instanceof Shop && $record->merchant?->status !== 'approved'
                    => 'The owning merchant must be approved before this shop can be approved.',
                $record instanceof Product && (
                    $record->shop?->status !== 'approved'
                    || $record->shop?->merchant?->status !== 'approved'
                ) => 'The owning shop and merchant must be approved before this product can be approved.',
                $record instanceof ServiceListing && $record->provider?->status !== 'approved'
                    => 'The service provider must be approved before this service can be approved.',
                default => null,
            };

            if ($dependencyMessage) {
                return response()->json(['message' => $dependencyMessage], 409);
            }
        }

        $record->update([
            'status' => $target,
            'rejection_reason' => $target === 'rejected' ? $reason : null,
            'reviewed_by' => $request->user()->id,
            'reviewed_at' => now(),
        ]);

        return response()->json([
            'message' => "Status changed to {$target}.",
            'data' => $record->fresh(),
        ]);
    }

    private function validatedReason(Request $request, string $target): ?string
    {
        $validated = $request->validate([
            'reason' => $target === 'rejected'
                ? ['required', 'string', 'max:1000']
                : ['sometimes', 'nullable', 'string', 'max:1000'],
        ]);

        return $target === 'rejected' ? $validated['reason'] : null;
    }
}
