<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\Shop;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class MerchantDashboardController extends Controller
{
    public function summary(Request $request): JsonResponse
    {
        $merchant = $request->user()->merchant;

        if (! $merchant) {
            return response()->json(['message' => 'Merchant application not found.'], 404);
        }

        return response()->json([
            'data' => [
                'profile' => $merchant,
                'shops' => $merchant->shops()->withCount('products')->latest()->get(),
            ],
        ]);
    }

    public function shops(Request $request): JsonResponse
    {
        $merchant = $request->user()->merchant;

        if (! $merchant) {
            return response()->json(['message' => 'Merchant application not found.'], 404);
        }

        $shops = $merchant->shops()
            ->withCount('products')
            ->latest()
            ->paginate(25);

        return response()->json([
            'data' => $shops->items(),
            'meta' => [
                'current_page' => $shops->currentPage(),
                'last_page' => $shops->lastPage(),
                'per_page' => $shops->perPage(),
                'total' => $shops->total(),
            ],
        ]);
    }

    public function showShop(Shop $shop): JsonResponse
    {
        Gate::authorize('view', $shop);

        return response()->json([
            'data' => $shop->load('merchant:id,user_id,business_name,status'),
        ]);
    }

    public function storeShop(Request $request): JsonResponse
    {
        $merchant = $request->user()->merchant;

        if (! $merchant || $merchant->status !== 'approved') {
            return response()->json(['message' => 'Your merchant account must be approved before creating shops.'], 403);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:2000'],
            'category' => ['nullable', 'string', 'max:100'],
            'address_line' => ['nullable', 'string', 'max:255'],
        ]);

        $shop = $merchant->shops()->create($validated);

        return response()->json([
            'message' => 'Shop created as a draft.',
            'data' => $shop,
        ], 201);
    }

    public function updateShop(Request $request, Shop $shop): JsonResponse
    {
        Gate::authorize('update', $shop);

        if ($shop->status === 'pending') {
            return response()->json(['message' => 'A pending shop cannot be edited before administrator review.'], 422);
        }

        if ($shop->status === 'suspended') {
            return response()->json(['message' => 'A suspended shop cannot be edited.'], 422);
        }

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:2000'],
            'category' => ['nullable', 'string', 'max:100'],
            'address_line' => ['nullable', 'string', 'max:255'],
        ]);

        $wasApproved = $shop->status === 'approved';
        DB::transaction(function () use ($shop, $validated, $wasApproved) {
            $shop->update($validated);
            if ($wasApproved && $shop->wasChanged()) {
                $shop->update([
                    'status' => 'pending',
                    'rejection_reason' => null,
                    'reviewed_by' => null,
                    'reviewed_at' => null,
                ]);
            }
        });

        return response()->json([
            'message' => $shop->status === 'pending'
                ? 'Shop updated and submitted for approval.'
                : 'Shop updated.',
            'data' => $shop->fresh(),
        ]);
    }

    public function submitShop(Shop $shop): JsonResponse
    {
        Gate::authorize('update', $shop);

        if (! in_array($shop->status, ['draft', 'rejected'], true)) {
            return response()->json(['message' => 'Only draft or rejected shops can be submitted.'], 422);
        }

        $shop->update(['status' => 'pending', 'rejection_reason' => null, 'reviewed_by' => null, 'reviewed_at' => null]);

        return response()->json(['message' => 'Shop submitted for approval.', 'data' => $shop->fresh()]);
    }

    public function destroyShop(Shop $shop): JsonResponse
    {
        Gate::authorize('delete', $shop);

        if ($shop->products()->exists()) {
            return response()->json([
                'message' => 'This shop cannot be deleted while it has products.',
            ], 409);
        }

        try {
            $shop->delete();
        } catch (QueryException $exception) {
            if (! $this->isForeignKeyViolation($exception)) {
                throw $exception;
            }

            return response()->json([
                'message' => 'This shop cannot be deleted while related records exist.',
            ], 409);
        }

        return response()->json(['message' => 'Draft or rejected shop deleted.']);
    }

    public function products(Request $request, Shop $shop): JsonResponse
    {
        Gate::authorize('view', $shop);

        $products = $shop->products()->latest()->paginate(25);

        return response()->json([
            'data' => $products->items(),
            'meta' => [
                'current_page' => $products->currentPage(),
                'last_page' => $products->lastPage(),
                'per_page' => $products->perPage(),
                'total' => $products->total(),
            ],
        ]);
    }

    public function showProduct(Product $product): JsonResponse
    {
        Gate::authorize('view', $product);

        return response()->json(['data' => $product->load('shop:id,merchant_id,name,status')]);
    }

    public function storeProduct(Request $request, Shop $shop): JsonResponse
    {
        Gate::authorize('update', $shop);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:2000'],
            'category' => ['nullable', 'string', 'max:100'],
            'price_cents' => ['required', 'integer', 'min:0', 'max:9007199254740991'],
            'stock' => ['required', 'integer', 'min:0', 'max:1000000'],
            'is_available' => ['sometimes', 'boolean'],
            'image' => ['sometimes', 'nullable', 'image', 'mimes:jpeg,jpg,png,webp', 'max:5120'],
        ]);

        $image = $request->file('image');
        unset($validated['image']);
        if ($image) {
            $path = $image->store('products', 'public');
            if (! $path) {
                return response()->json(['message' => 'Product image could not be stored.'], 500);
            }
            $validated['image_path'] = $path;
        }

        $product = $shop->products()->create($validated);

        return response()->json([
            'message' => 'Product created as a draft.',
            'data' => $product,
        ], 201);
    }

    public function updateProduct(Request $request, Product $product): JsonResponse
    {
        Gate::authorize('update', $product);

        if ($product->status === 'pending') {
            return response()->json(['message' => 'A pending product cannot be edited before administrator review.'], 422);
        }

        if ($product->status === 'suspended') {
            return response()->json(['message' => 'A suspended product cannot be edited.'], 422);
        }

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:2000'],
            'category' => ['nullable', 'string', 'max:100'],
            'price_cents' => ['sometimes', 'required', 'integer', 'min:0', 'max:9007199254740991'],
            'stock' => ['sometimes', 'required', 'integer', 'min:0', 'max:1000000'],
            'is_available' => ['sometimes', 'boolean'],
            'image' => ['sometimes', 'nullable', 'image', 'mimes:jpeg,jpg,png,webp', 'max:5120'],
        ]);

        $image = $request->file('image');
        unset($validated['image']);
        $changesListing = collect(array_keys($validated))->contains(fn ($key) => $key !== 'is_available');
        $oldImage = $product->image_path;

        if ($image) {
            $path = $image->store('products', 'public');
            if (! $path) {
                return response()->json(['message' => 'Product image could not be stored.'], 500);
            }
            $validated['image_path'] = $path;
            $changesListing = true;
        }

        DB::transaction(function () use ($product, $validated, $changesListing) {
            $product->update($validated);
            if ($changesListing && $product->status === 'approved') {
                $product->update([
                    'status' => 'pending',
                    'rejection_reason' => null,
                    'reviewed_by' => null,
                    'reviewed_at' => null,
                ]);
            }
        });

        if ($image && $oldImage) {
            Storage::disk('public')->delete($oldImage);
        }

        return response()->json([
            'message' => $product->status === 'pending'
                ? 'Product updated and submitted for approval.'
                : 'Product updated.',
            'data' => $product->fresh(),
        ]);
    }

    public function submitProduct(Product $product): JsonResponse
    {
        Gate::authorize('update', $product);

        if (! in_array($product->status, ['draft', 'rejected'], true)) {
            return response()->json(['message' => 'Only draft or rejected products can be submitted.'], 422);
        }

        if ($product->shop?->status !== 'approved') {
            return response()->json(['message' => 'The owning shop must be approved before submitting this product.'], 409);
        }

        $product->update(['status' => 'pending', 'rejection_reason' => null, 'reviewed_by' => null, 'reviewed_at' => null]);

        return response()->json(['message' => 'Product submitted for approval.', 'data' => $product->fresh()]);
    }

    public function destroyProduct(Product $product): JsonResponse
    {
        Gate::authorize('delete', $product);
        $imagePath = $product->image_path;
        try {
            $product->delete();
        } catch (QueryException $exception) {
            if (! $this->isForeignKeyViolation($exception)) {
                throw $exception;
            }

            return response()->json([
                'message' => 'This product cannot be deleted because related records exist.',
            ], 409);
        }

        if ($imagePath && ! Storage::disk('public')->delete($imagePath)) {
            Log::warning('Product was deleted but its image could not be removed.', [
                'product_id' => $product->id,
                'image_path' => $imagePath,
            ]);

            return response()->json([
                'message' => 'Product deleted, but image cleanup failed.',
            ], 500);
        }

        return response()->json(['message' => 'Draft or rejected product deleted.']);
    }

    public function updateProductAvailability(Request $request, Product $product): JsonResponse
    {
        Gate::authorize('update', $product);
        $validated = $request->validate([
            'is_available' => ['required', 'boolean'],
        ]);

        $product->update($validated);

        return response()->json([
            'message' => $product->is_available ? 'Product marked available.' : 'Product marked unavailable.',
            'data' => $product->fresh(),
        ]);
    }

    private function isForeignKeyViolation(QueryException $exception): bool
    {
        return $exception->getCode() === '23503'
            || $exception->getPrevious()?->getCode() === '23503';
    }
}
