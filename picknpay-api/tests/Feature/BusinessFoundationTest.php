<?php

namespace Tests\Feature;

use App\Models\Merchant;
use App\Models\Product;
use App\Models\ServiceListing;
use App\Models\ServiceProvider;
use App\Models\Shop;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Laravel\Sanctum\Sanctum;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class BusinessFoundationTest extends TestCase
{
    use DatabaseTransactions;

    public function test_guest_cannot_submit_or_manage_business_resources(): void
    {
        $this->postJson('/api/applications/merchant', [
            'business_name' => 'Guest Shop',
        ])->assertUnauthorized();

        $this->getJson('/api/admin/business/overview')->assertUnauthorized();
        $this->getJson('/api/merchant/dashboard')->assertUnauthorized();
        $this->getJson('/api/service-provider/dashboard')->assertUnauthorized();
    }

    public function test_admin_search_filters_work_with_portable_case_insensitive_matching(): void
    {
        $administrator = User::factory()->create(['role' => User::ROLE_ADMINISTRATOR]);
        $owner = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        $merchant = $owner->merchant()->create([
            'business_name' => 'North Harbor Goods',
            'status' => 'pending',
        ]);
        $shop = $merchant->shops()->create([
            'name' => 'Riverside Pantry',
            'category' => 'groceries',
            'status' => 'pending',
        ]);
        Sanctum::actingAs($administrator);

        $this->getJson('/api/admin/merchants?search=harbor')
            ->assertOk()
            ->assertJsonPath('data.0.id', $merchant->id);
        $this->getJson('/api/admin/shops?search=RIVERSIDE')
            ->assertOk()
            ->assertJsonPath('data.0.id', $shop->id);
    }

    public function test_customer_can_submit_business_application_without_changing_role(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        Sanctum::actingAs($customer);

        $this->postJson('/api/applications/merchant', [
            'business_name' => 'Local Goods',
        ])->assertCreated();

        $this->assertSame(User::ROLE_CUSTOMER, $customer->fresh()->role);
        $this->assertDatabaseHas('merchants', [
            'user_id' => $customer->id,
            'status' => 'pending',
        ]);
    }

    public function test_customer_cannot_submit_both_exclusive_business_applications(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        Sanctum::actingAs($customer);

        $this->postJson('/api/applications/merchant', [
            'business_name' => 'Local Goods',
        ])->assertCreated();

        $this->postJson('/api/applications/service-provider', [
            'display_name' => 'Local Repairs',
        ])->assertConflict();
    }

    public function test_duplicate_or_privileged_application_submission_is_rejected(): void
    {
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        Sanctum::actingAs($customer);

        $this->postJson('/api/applications/merchant', ['business_name' => 'First'])
            ->assertCreated();
        $this->postJson('/api/applications/merchant', ['business_name' => 'Second'])
            ->assertConflict();

        $merchant = Merchant::where('user_id', $customer->id)->firstOrFail();
        $merchant->status = 'approved';
        $merchant->save();
        $customer->assignRole(User::ROLE_MERCHANT);
        Sanctum::actingAs($customer);

        $this->postJson('/api/applications/merchant', ['business_name' => 'Again'])
            ->assertForbidden();
    }

    public function test_administrator_can_approve_merchant_and_provider_accounts(): void
    {
        $administrator = User::factory()->create(['role' => User::ROLE_ADMINISTRATOR]);
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        $providerCustomer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        $merchant = $customer->merchant()->create([
            'business_name' => 'Approved Market',
            'status' => 'pending',
        ]);
        $provider = $providerCustomer->serviceProvider()->create([
            'display_name' => 'Approved Provider',
            'status' => 'pending',
        ]);

        Sanctum::actingAs($administrator);

        $this->patchJson("/api/admin/merchants/{$merchant->id}/approve")
            ->assertOk();
        $this->patchJson("/api/admin/service-providers/{$provider->id}/approve")
            ->assertOk();

        $this->assertSame(User::ROLE_MERCHANT, $customer->fresh()->role);
        $this->assertSame(User::ROLE_SERVICE_PROVIDER, $providerCustomer->fresh()->role);
        $this->assertSame('approved', $merchant->fresh()->status);
        $this->assertSame('approved', $provider->fresh()->status);
    }

    public function test_administrator_cannot_replace_another_privileged_role_on_approval(): void
    {
        $administrator = User::factory()->create(['role' => User::ROLE_ADMINISTRATOR]);
        $otherAdministrator = User::factory()->create(['role' => User::ROLE_ADMINISTRATOR]);
        $merchant = $otherAdministrator->merchant()->create([
            'business_name' => 'Misassigned Merchant',
            'status' => 'pending',
        ]);
        Sanctum::actingAs($administrator);

        $this->patchJson("/api/admin/merchants/{$merchant->id}/approve")
            ->assertConflict();

        $this->assertSame(User::ROLE_ADMINISTRATOR, $otherAdministrator->fresh()->role);
        $this->assertSame('pending', $merchant->fresh()->status);
    }

    public function test_merchant_cannot_manage_another_merchants_shop_or_product(): void
    {
        $merchantUser = User::factory()->create(['role' => User::ROLE_MERCHANT]);
        $otherUser = User::factory()->create(['role' => User::ROLE_MERCHANT]);
        $merchant = $merchantUser->merchant()->create([
            'business_name' => 'My Market',
            'status' => 'approved',
        ]);
        $otherMerchant = $otherUser->merchant()->create([
            'business_name' => 'Other Market',
            'status' => 'approved',
        ]);
        $otherShop = $otherMerchant->shops()->create([
            'name' => 'Other Shop',
            'status' => 'draft',
        ]);
        $otherProduct = $otherShop->products()->create([
            'name' => 'Other Product',
            'price_cents' => 100,
            'stock' => 2,
            'status' => 'draft',
        ]);

        Sanctum::actingAs($merchantUser);

        $this->patchJson("/api/merchant/shops/{$otherShop->id}", ['name' => 'Hacked'])
            ->assertForbidden();
        $this->patchJson("/api/merchant/products/{$otherProduct->id}", ['name' => 'Hacked'])
            ->assertForbidden();
    }

    public function test_service_provider_cannot_manage_another_providers_service(): void
    {
        $providerUser = User::factory()->create(['role' => User::ROLE_SERVICE_PROVIDER]);
        $otherUser = User::factory()->create(['role' => User::ROLE_SERVICE_PROVIDER]);
        $provider = $providerUser->serviceProvider()->create([
            'display_name' => 'My Provider',
            'status' => 'approved',
        ]);
        $otherProvider = $otherUser->serviceProvider()->create([
            'display_name' => 'Other Provider',
            'status' => 'approved',
        ]);
        $otherService = $otherProvider->services()->create([
            'name' => 'Other Service',
            'status' => 'draft',
        ]);

        Sanctum::actingAs($providerUser);

        $this->patchJson("/api/service-provider/services/{$otherService->id}", ['name' => 'Hacked'])
            ->assertForbidden();
    }

    public function test_shop_product_and_service_require_valid_submissions_and_approval_transitions(): void
    {
        $administrator = User::factory()->create(['role' => User::ROLE_ADMINISTRATOR]);
        $merchantUser = User::factory()->create(['role' => User::ROLE_MERCHANT]);
        $providerUser = User::factory()->create(['role' => User::ROLE_SERVICE_PROVIDER]);
        $merchant = $merchantUser->merchant()->create([
            'business_name' => 'Market',
            'status' => 'approved',
        ]);
        $provider = $providerUser->serviceProvider()->create([
            'display_name' => 'Provider',
            'status' => 'approved',
        ]);

        Sanctum::actingAs($merchantUser);
        $shopResponse = $this->postJson('/api/merchant/shops', [
            'name' => 'Central Shop',
        ]);
        $shopResponse->assertCreated();
        $shopId = $shopResponse->json('data.id');
        $shop = Shop::findOrFail($shopId);

        $this->postJson("/api/merchant/shops/{$shopId}/submit")->assertOk();
        $this->postJson("/api/merchant/shops/{$shopId}/submit")->assertUnprocessable();

        Sanctum::actingAs($administrator);
        $this->patchJson("/api/admin/shops/{$shopId}/approve")->assertOk();

        Sanctum::actingAs($merchantUser);
        $productResponse = $this->postJson("/api/merchant/shops/{$shopId}/products", [
            'name' => 'Tea',
            'price_cents' => 1250,
            'stock' => 10,
        ]);
        $productResponse->assertCreated();
        $productId = $productResponse->json('data.id');
        $this->postJson("/api/merchant/products/{$productId}/submit")->assertOk();

        Sanctum::actingAs($providerUser);
        $serviceResponse = $this->postJson('/api/service-provider/services', [
            'name' => 'Repair',
            'price_cents' => 3000,
        ]);
        $serviceResponse->assertCreated();
        $serviceId = $serviceResponse->json('data.id');
        $this->postJson("/api/service-provider/services/{$serviceId}/submit")->assertOk();

        Sanctum::actingAs($administrator);
        $this->patchJson("/api/admin/products/{$productId}/approve")->assertOk();
        $this->patchJson("/api/admin/services/{$serviceId}/approve")->assertOk();

        $this->assertSame('approved', Shop::findOrFail($shopId)->status);
        $this->assertSame('approved', Product::findOrFail($productId)->status);
        $this->assertSame('approved', ServiceListing::findOrFail($serviceId)->status);
    }

    public function test_rejection_requires_a_reason_and_approval_is_idempotent_role_safe(): void
    {
        $administrator = User::factory()->create(['role' => User::ROLE_ADMINISTRATOR]);
        $customer = User::factory()->create(['role' => User::ROLE_CUSTOMER]);
        $provider = $customer->serviceProvider()->create([
            'display_name' => 'Rejected Provider',
            'status' => 'pending',
        ]);
        Sanctum::actingAs($administrator);

        $this->patchJson("/api/admin/service-providers/{$provider->id}/reject")
            ->assertUnprocessable();
        $this->patchJson("/api/admin/service-providers/{$provider->id}/reject", [
            'reason' => 'Incomplete business information.',
        ])->assertOk();

        $this->assertSame('rejected', $provider->fresh()->status);
        $this->assertSame(User::ROLE_CUSTOMER, $customer->fresh()->role);
    }

    public function test_customer_cannot_access_merchant_or_provider_routes(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => User::ROLE_CUSTOMER]));

        $this->getJson('/api/merchant/dashboard')->assertForbidden();
        $this->getJson('/api/service-provider/dashboard')->assertForbidden();
    }

    public function test_suspending_business_accounts_removes_privileged_roles_and_restore_restores_them(): void
    {
        $administrator = User::factory()->create(['role' => User::ROLE_ADMINISTRATOR]);
        $merchantUser = User::factory()->create(['role' => User::ROLE_MERCHANT]);
        $merchant = $merchantUser->merchant()->create([
            'business_name' => 'Suspendable Market',
            'status' => 'approved',
        ]);
        $providerUser = User::factory()->create(['role' => User::ROLE_SERVICE_PROVIDER]);
        $provider = $providerUser->serviceProvider()->create([
            'display_name' => 'Suspendable Provider',
            'status' => 'approved',
        ]);

        Sanctum::actingAs($administrator);

        $this->patchJson("/api/admin/merchants/{$merchant->id}/suspend")->assertOk();
        $this->patchJson("/api/admin/service-providers/{$provider->id}/suspend")->assertOk();

        $this->assertSame(User::ROLE_CUSTOMER, $merchantUser->fresh()->role);
        $this->assertSame(User::ROLE_CUSTOMER, $providerUser->fresh()->role);

        $this->patchJson("/api/admin/merchants/{$merchant->id}/restore")->assertOk();
        $this->patchJson("/api/admin/service-providers/{$provider->id}/restore")->assertOk();

        $this->assertSame(User::ROLE_MERCHANT, $merchantUser->fresh()->role);
        $this->assertSame(User::ROLE_SERVICE_PROVIDER, $providerUser->fresh()->role);

        Sanctum::actingAs($merchantUser->fresh());
        $this->getJson('/api/merchant/dashboard')->assertOk();

        Sanctum::actingAs($providerUser->fresh());
        $this->getJson('/api/service-provider/dashboard')->assertOk();
    }

    public function test_suspended_merchant_cannot_update_shop_or_product(): void
    {
        $merchantUser = User::factory()->create(['role' => User::ROLE_MERCHANT]);
        $merchant = $merchantUser->merchant()->create([
            'business_name' => 'Suspended Market',
            'status' => 'suspended',
        ]);
        $shop = $merchant->shops()->create([
            'name' => 'Shop',
            'status' => 'draft',
        ]);
        $product = $shop->products()->create([
            'name' => 'Product',
            'price_cents' => 100,
            'stock' => 1,
            'status' => 'draft',
        ]);
        Sanctum::actingAs($merchantUser);

        $this->patchJson("/api/merchant/shops/{$shop->id}", ['name' => 'Changed'])
            ->assertForbidden();
        $this->patchJson("/api/merchant/products/{$product->id}", ['name' => 'Changed'])
            ->assertForbidden();
    }

    public function test_administrator_cannot_approve_product_before_shop_and_merchant(): void
    {
        $administrator = User::factory()->create(['role' => User::ROLE_ADMINISTRATOR]);
        $merchantUser = User::factory()->create(['role' => User::ROLE_MERCHANT]);
        $merchant = $merchantUser->merchant()->create([
            'business_name' => 'Pending Market',
            'status' => 'pending',
        ]);
        $shop = $merchant->shops()->create([
            'name' => 'Pending Shop',
            'status' => 'approved',
        ]);
        $product = $shop->products()->create([
            'name' => 'Product',
            'price_cents' => 100,
            'stock' => 1,
            'status' => 'pending',
        ]);
        Sanctum::actingAs($administrator);

        $this->patchJson("/api/admin/products/{$product->id}/approve")
            ->assertConflict();
        $this->assertSame('pending', $product->fresh()->status);
    }

    public function test_merchant_can_manage_only_their_own_multiple_shops_and_products(): void
    {
        $merchantUser = User::factory()->create(['role' => User::ROLE_MERCHANT]);
        $merchant = $merchantUser->merchant()->create([
            'business_name' => 'Several Shops',
            'status' => 'approved',
        ]);
        Sanctum::actingAs($merchantUser);

        $first = $this->postJson('/api/merchant/shops', ['name' => 'First Shop'])->assertCreated();
        $second = $this->postJson('/api/merchant/shops', ['name' => 'Second Shop'])->assertCreated();
        $firstId = $first->json('data.id');
        $secondId = $second->json('data.id');

        $this->getJson('/api/merchant/shops')
            ->assertOk()
            ->assertJsonFragment(['id' => $firstId])
            ->assertJsonFragment(['id' => $secondId]);
        $this->getJson("/api/merchant/shops/{$firstId}")
            ->assertOk()
            ->assertJsonPath('data.merchant_id', $merchant->id);

        $product = $this->postJson("/api/merchant/shops/{$firstId}/products", [
            'name' => 'Draft tea',
            'price_cents' => 1000,
            'stock' => 4,
        ])->assertCreated();
        $this->postJson('/api/merchant/products/'.$product->json('data.id').'/submit')->assertConflict();
        $this->postJson("/api/merchant/shops/{$secondId}/products", [
            'name' => 'Invalid stock',
            'price_cents' => 1000,
            'stock' => -1,
        ])->assertUnprocessable();
    }

    public function test_public_marketplace_hides_unapproved_unavailable_and_out_of_stock_records(): void
    {
        $merchantUser = User::factory()->create(['role' => User::ROLE_MERCHANT]);
        $providerUser = User::factory()->create(['role' => User::ROLE_SERVICE_PROVIDER]);
        $merchant = $merchantUser->merchant()->create([
            'business_name' => 'Public Merchant',
            'status' => 'approved',
        ]);
        $provider = $providerUser->serviceProvider()->create([
            'display_name' => 'Public Provider',
            'status' => 'approved',
        ]);
        $approvedShop = $merchant->shops()->create([
            'name' => 'Public Shop',
            'status' => 'approved',
        ]);
        $draftShop = $merchant->shops()->create([
            'name' => 'Draft Shop',
            'status' => 'draft',
        ]);
        $visibleProduct = $approvedShop->products()->create([
            'name' => 'Visible Product',
            'price_cents' => 1000,
            'stock' => 2,
            'is_available' => true,
            'status' => 'approved',
        ]);
        $hiddenProducts = [
            $approvedShop->products()->create([
                'name' => 'Unavailable Product',
                'price_cents' => 1000,
                'stock' => 2,
                'is_available' => false,
                'status' => 'approved',
            ]),
            $approvedShop->products()->create([
                'name' => 'Out of Stock Product',
                'price_cents' => 1000,
                'stock' => 0,
                'status' => 'approved',
            ]),
            $draftShop->products()->create([
                'name' => 'Draft Parent Product',
                'price_cents' => 1000,
                'stock' => 2,
                'status' => 'approved',
            ]),
        ];
        $visibleService = $provider->services()->create([
            'name' => 'Available Service',
            'is_available' => true,
            'status' => 'approved',
        ]);
        $hiddenService = $provider->services()->create([
            'name' => 'Draft Service',
            'status' => 'draft',
        ]);
        $unavailableService = $provider->services()->create([
            'name' => 'Unavailable Service',
            'is_available' => false,
            'status' => 'approved',
        ]);

        $this->getJson('/api/marketplace/shops')
            ->assertOk()
            ->assertJsonFragment(['id' => $approvedShop->id])
            ->assertJsonMissing(['name' => 'Draft Shop']);
        $this->getJson("/api/marketplace/shops/{$draftShop->id}")->assertNotFound();
        $this->getJson('/api/marketplace/products')
            ->assertOk()
            ->assertJsonFragment(['id' => $visibleProduct->id])
            ->assertJsonMissing(['name' => 'Unavailable Product'])
            ->assertJsonMissing(['name' => 'Out of Stock Product'])
            ->assertJsonMissing(['name' => 'Draft Parent Product']);
        $this->getJson('/api/marketplace/services')
            ->assertOk()
            ->assertJsonFragment(['id' => $visibleService->id])
            ->assertJsonMissing(['name' => 'Draft Service'])
            ->assertJsonMissing(['name' => 'Unavailable Service']);
        $this->getJson("/api/marketplace/products/{$hiddenProducts[0]->id}")->assertNotFound();
    }

    public function test_public_catalog_supports_search_category_sort_pagination_and_price_ranges(): void
    {
        $merchantUser = User::factory()->create(['role' => User::ROLE_MERCHANT]);
        $providerUser = User::factory()->create(['role' => User::ROLE_SERVICE_PROVIDER]);
        $merchant = $merchantUser->merchant()->create([
            'business_name' => 'Filter Merchant',
            'status' => 'approved',
        ]);
        $provider = $providerUser->serviceProvider()->create([
            'display_name' => 'Filter Provider',
            'status' => 'approved',
        ]);
        $shop = $merchant->shops()->create([
            'name' => 'Filter Shop',
            'category' => 'Groceries',
            'status' => 'approved',
        ]);

        $cheapProduct = $shop->products()->create([
            'name' => 'Cheap Tea',
            'category' => 'Groceries',
            'price_cents' => 500,
            'stock' => 10,
            'is_available' => true,
            'status' => 'approved',
        ]);
        $expensiveProduct = $shop->products()->create([
            'name' => 'Premium Tea',
            'category' => 'Groceries',
            'price_cents' => 2500,
            'stock' => 10,
            'is_available' => true,
            'status' => 'approved',
        ]);
        $cheapService = $provider->services()->create([
            'name' => 'Basic Cleaning',
            'category' => 'Cleaning',
            'price_cents' => 1000,
            'is_available' => true,
            'status' => 'approved',
        ]);
        $expensiveService = $provider->services()->create([
            'name' => 'Deep Cleaning',
            'category' => 'Cleaning',
            'price_cents' => 5000,
            'is_available' => true,
            'status' => 'approved',
        ]);

        $this->getJson('/api/marketplace/products?search=Premium&category=Groceries&sort=price_cents&direction=asc')
            ->assertOk()
            ->assertJsonFragment(['id' => $expensiveProduct->id])
            ->assertJsonMissing(['id' => $cheapProduct->id]);

        $this->getJson('/api/marketplace/products?sort=name&direction=asc&per_page=1&page=2')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('meta.current_page', 2)
            ->assertJsonPath('meta.per_page', 1);

        $this->getJson('/api/marketplace/products?min_price_cents=2000&max_price_cents=3000')
            ->assertOk()
            ->assertJsonFragment(['id' => $expensiveProduct->id])
            ->assertJsonMissing(['id' => $cheapProduct->id]);

        $this->getJson('/api/marketplace/services?min_price_cents=900&max_price_cents=1500')
            ->assertOk()
            ->assertJsonFragment(['id' => $cheapService->id])
            ->assertJsonMissing(['id' => $expensiveService->id]);

        $this->getJson('/api/marketplace/products?min_price_cents=-1')
            ->assertUnprocessable();
        $this->getJson('/api/marketplace/products?min_price_cents=3000&max_price_cents=2000')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['min_price_cents']);

        $this->getJson('/api/marketplace/shops?category=groceries&sort=name&direction=asc')
            ->assertOk()
            ->assertJsonFragment(['id' => $shop->id]);
    }

    public function test_product_image_validation_rejects_non_images(): void
    {
        Storage::fake('public');
        $merchantUser = User::factory()->create(['role' => User::ROLE_MERCHANT]);
        $merchant = $merchantUser->merchant()->create([
            'business_name' => 'Image Merchant',
            'status' => 'approved',
        ]);
        $shop = $merchant->shops()->create([
            'name' => 'Image Shop',
            'status' => 'approved',
        ]);
        Sanctum::actingAs($merchantUser);

        $this->post('/api/merchant/shops/'.$shop->id.'/products', [
            'name' => 'Invalid image product',
            'price_cents' => 100,
            'stock' => 1,
            'image' => UploadedFile::fake()->create('document.pdf', 20, 'application/pdf'),
        ], ['Accept' => 'application/json'])->assertUnprocessable();
    }

    public function test_editing_approved_shop_product_and_service_requires_fresh_review(): void
    {
        $merchantUser = User::factory()->create(['role' => User::ROLE_MERCHANT]);
        $providerUser = User::factory()->create(['role' => User::ROLE_SERVICE_PROVIDER]);
        $merchant = $merchantUser->merchant()->create([
            'business_name' => 'Review Merchant',
            'status' => 'approved',
        ]);
        $provider = $providerUser->serviceProvider()->create([
            'display_name' => 'Review Provider',
            'status' => 'approved',
        ]);
        $shop = $merchant->shops()->create([
            'name' => 'Approved Shop',
            'status' => 'approved',
        ]);
        $product = $shop->products()->create([
            'name' => 'Approved Product',
            'price_cents' => 1000,
            'stock' => 2,
            'status' => 'approved',
        ]);
        $service = $provider->services()->create([
            'name' => 'Approved Service',
            'status' => 'approved',
        ]);

        Sanctum::actingAs($merchantUser);
        $this->patchJson("/api/merchant/shops/{$shop->id}", ['name' => 'Changed Shop'])->assertOk();
        $this->patchJson("/api/merchant/products/{$product->id}", ['name' => 'Changed Product'])->assertOk();

        Sanctum::actingAs($providerUser);
        $this->patchJson("/api/service-provider/services/{$service->id}", ['name' => 'Changed Service'])->assertOk();

        $this->assertSame('pending', $shop->fresh()->status);
        $this->assertSame('pending', $product->fresh()->status);
        $this->assertSame('pending', $service->fresh()->status);
    }

    public function test_suspended_provider_cannot_create_or_update_services(): void
    {
        $providerUser = User::factory()->create(['role' => User::ROLE_SERVICE_PROVIDER]);
        $provider = $providerUser->serviceProvider()->create([
            'display_name' => 'Suspended Provider',
            'status' => 'suspended',
        ]);
        $service = $provider->services()->create([
            'name' => 'Existing Service',
            'status' => 'draft',
        ]);
        Sanctum::actingAs($providerUser);

        $this->postJson('/api/service-provider/services', ['name' => 'New Service'])->assertForbidden();
        $this->patchJson("/api/service-provider/services/{$service->id}", ['name' => 'Changed Service'])->assertForbidden();
    }

    public function test_suspended_customer_cannot_login_or_use_authenticated_routes_but_can_logout(): void
    {
        $customer = User::factory()->create([
            'account_status' => 'suspended',
        ]);

        $this->postJson('/api/login', [
            'email' => $customer->email,
            'password' => 'password',
        ])->assertForbidden();

        Sanctum::actingAs($customer);

        $this->getJson('/api/user')->assertForbidden();
        $this->postJson('/api/logout')->assertOk();
    }

    public function test_shop_deletion_returns_conflict_when_products_exist(): void
    {
        $merchantUser = User::factory()->create(['role' => User::ROLE_MERCHANT]);
        $merchant = $merchantUser->merchant()->create([
            'business_name' => 'Shop with inventory',
            'status' => 'approved',
        ]);
        $shop = $merchant->shops()->create([
            'name' => 'Shop',
            'status' => 'draft',
        ]);
        $product = $shop->products()->create([
            'name' => 'Product',
            'price_cents' => 100,
            'stock' => 1,
            'status' => 'draft',
        ]);
        Sanctum::actingAs($merchantUser);

        $this->deleteJson("/api/merchant/shops/{$shop->id}")
            ->assertConflict()
            ->assertJsonPath('message', 'This shop cannot be deleted while it has products.');

        $this->assertDatabaseHas('shops', ['id' => $shop->id]);
        $this->assertDatabaseHas('products', ['id' => $product->id]);
    }
}
