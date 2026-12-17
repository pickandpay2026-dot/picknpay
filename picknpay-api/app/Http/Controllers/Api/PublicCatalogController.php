<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\ServiceListing;
use App\Models\Shop;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class PublicCatalogController extends Controller
{
    public function shops(Request $request): JsonResponse
    {
        $validated = $this->validatedFilters($request, ['name']);
        $query = Shop::query()
            ->where('status', 'approved')
            ->whereHas('merchant', fn (Builder $merchant) => $merchant->where('status', 'approved'));

        $this->applySearchAndCategory($query, $validated, ['name', 'description']);
        $query->orderBy($validated['sort'] ?? 'created_at', $validated['direction'] ?? 'desc');

        return $this->paginate($query, $validated['per_page'] ?? 15);
    }

    public function shop(Shop $shop): JsonResponse
    {
        abort_unless(
            $shop->status === 'approved' && $shop->merchant?->status === 'approved',
            404
        );

        $products = $shop->products()
            ->where('status', 'approved')
            ->where('is_available', true)
            ->where('stock', '>', 0)
            ->latest()
            ->limit(50)
            ->get();

        return response()->json([
            'data' => $shop->load('merchant:id,business_name,status'),
            'products' => $products,
        ]);
    }

    public function products(Request $request): JsonResponse
    {
        $validated = $this->validatedFilters($request, ['name', 'price_cents'], true);
        $query = Product::query()
            ->where('status', 'approved')
            ->where('is_available', true)
            ->where('stock', '>', 0)
            ->whereHas('shop', function (Builder $shop) {
                $shop->where('status', 'approved')
                    ->whereHas('merchant', fn (Builder $merchant) => $merchant->where('status', 'approved'));
            })
            ->with('shop:id,merchant_id,name,category,status');

        $this->applySearchAndCategory($query, $validated, ['name', 'description']);
        $this->applyPriceRange($query, $validated);
        $query->orderBy($validated['sort'] ?? 'created_at', $validated['direction'] ?? 'desc');

        return $this->paginate($query, $validated['per_page'] ?? 15);
    }

    public function product(Product $product): JsonResponse
    {
        abort_unless(
            $product->status === 'approved'
                && $product->is_available
                && $product->stock > 0
                && $product->shop?->status === 'approved'
                && $product->shop?->merchant?->status === 'approved',
            404
        );

        return response()->json([
            'data' => $product->load('shop:id,merchant_id,name,category,status'),
        ]);
    }

    public function services(Request $request): JsonResponse
    {
        $validated = $this->validatedFilters($request, ['name', 'price_cents'], true);
        $query = ServiceListing::query()
            ->where('status', 'approved')
            ->where('is_available', true)
            ->whereHas('provider', fn (Builder $provider) => $provider->where('status', 'approved'))
            ->with('provider:id,display_name,status');

        $this->applySearchAndCategory($query, $validated, ['name', 'description']);
        $this->applyPriceRange($query, $validated);
        $query->orderBy($validated['sort'] ?? 'created_at', $validated['direction'] ?? 'desc');

        return $this->paginate($query, $validated['per_page'] ?? 15);
    }

    public function service(ServiceListing $service): JsonResponse
    {
        abort_unless(
            $service->status === 'approved'
                && $service->is_available
                && $service->provider?->status === 'approved',
            404
        );

        return response()->json([
            'data' => $service->load('provider:id,display_name,status'),
        ]);
    }

    private function validatedFilters(Request $request, array $sorts, bool $supportsPriceRange = false): array
    {
        $rules = [
            'search' => ['sometimes', 'nullable', 'string', 'max:100'],
            'category' => ['sometimes', 'nullable', 'string', 'max:100'],
            'sort' => ['sometimes', 'in:'.implode(',', [...$sorts, 'created_at'])],
            'direction' => ['sometimes', 'in:asc,desc'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:50'],
            'page' => ['sometimes', 'integer', 'min:1'],
        ];

        if ($supportsPriceRange) {
            $rules['min_price_cents'] = ['sometimes', 'nullable', 'integer', 'min:0', 'max:9223372036854775807'];
            $rules['max_price_cents'] = ['sometimes', 'nullable', 'integer', 'min:0', 'max:9223372036854775807'];
        }

        $validated = $request->validate($rules);

        if (
            $supportsPriceRange
            && isset($validated['min_price_cents'], $validated['max_price_cents'])
            && $validated['min_price_cents'] > $validated['max_price_cents']
        ) {
            throw ValidationException::withMessages([
                'min_price_cents' => 'The minimum price must not exceed the maximum price.',
            ]);
        }

        return $validated;
    }

    private function applySearchAndCategory(Builder $query, array $filters, array $searchFields): void
    {
        if (! empty($filters['category'])) {
            $category = trim($filters['category']);
            $categoryWords = str_replace('-', ' ', $category);
            $query->where(function (Builder $builder) use ($category, $categoryWords): void {
                $builder->whereRaw('LOWER(category) = LOWER(?)', [$category]);

                if ($categoryWords !== $category) {
                    $builder->orWhereRaw('LOWER(category) = LOWER(?)', [$categoryWords]);
                }
            });
        }

        if (! empty($filters['search'])) {
            $search = '%'.$filters['search'].'%';
            $query->where(function (Builder $builder) use ($searchFields, $search) {
                foreach ($searchFields as $field) {
                    $builder->orWhereRaw('LOWER('.$field.') LIKE LOWER(?)', [$search]);
                }
            });
        }
    }

    private function applyPriceRange(Builder $query, array $filters): void
    {
        if (isset($filters['min_price_cents'])) {
            $query->where('price_cents', '>=', $filters['min_price_cents']);
        }

        if (isset($filters['max_price_cents'])) {
            $query->where('price_cents', '<=', $filters['max_price_cents']);
        }
    }

    private function paginate(Builder $query, int $perPage): JsonResponse
    {
        $records = $query->paginate($perPage)->withQueryString();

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
}
