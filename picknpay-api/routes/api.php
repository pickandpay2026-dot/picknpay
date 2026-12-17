<?php

use App\Http\Controllers\Api\AdminBusinessController;
use App\Http\Controllers\Api\AdminCustomerController;
use App\Http\Controllers\Api\AdminDashboardController;
use App\Http\Controllers\Api\AdminPaymentOperationsController;
use App\Http\Controllers\Api\AdminRiderController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BusinessApplicationController;
use App\Http\Controllers\Api\CartController;
use App\Http\Controllers\Api\DeliveryController;
use App\Http\Controllers\Api\MerchantDashboardController;
use App\Http\Controllers\Api\MerchantOrderController;
use App\Http\Controllers\Api\MerchantPaymentDestinationController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\PaymentObligationController;
use App\Http\Controllers\Api\PublicCatalogController;
use App\Http\Controllers\Api\RiderApplicationController;
use App\Http\Controllers\Api\ServiceBookingController;
use App\Http\Controllers\Api\ServiceProviderDashboardController;
use App\Http\Controllers\Api\ServiceSlotController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::prefix('marketplace')->group(function () {
    Route::get('/shops', [PublicCatalogController::class, 'shops']);
    Route::get('/shops/{shop}', [PublicCatalogController::class, 'shop']);
    Route::get('/products', [PublicCatalogController::class, 'products']);
    Route::get('/products/{product}', [PublicCatalogController::class, 'product']);
    Route::get('/services', [PublicCatalogController::class, 'services']);
    Route::get('/services/{service}', [PublicCatalogController::class, 'service']);
    Route::get('/services/{service}/slots', [ServiceBookingController::class, 'publicSlots']);
});

Route::post('/payments/callback', [PaymentController::class, 'callback']);

Route::get('/user', [AuthController::class, 'me'])
    ->middleware(['auth:sanctum', 'account.active']);

Route::post('/register', [AuthController::class, 'register'])
    ->middleware('throttle:registration');

Route::post('/login', [AuthController::class, 'login'])
    ->middleware('throttle:login');

Route::post('/logout', [AuthController::class, 'logout'])
    ->middleware('auth:sanctum');

Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])
    ->middleware('throttle:6,1');

Route::post('/reset-password', [AuthController::class, 'resetPassword'])
    ->middleware('throttle:6,1');

Route::post('/email/verification-notification', [AuthController::class, 'sendVerification'])
    ->middleware(['auth:sanctum', 'account.active', 'throttle:6,1']);

Route::get('/email/verify/{id}/{hash}', [AuthController::class, 'verifyEmail'])
    ->middleware(['signed', 'throttle:6,1'])
    ->name('verification.verify');

Route::middleware(['auth:sanctum', 'account.active'])->group(function () {
    Route::get('/applications/rider', [RiderApplicationController::class, 'show']);
    Route::post('/applications/rider', [RiderApplicationController::class, 'store'])
        ->middleware('throttle:5,1');
    Route::post('/applications/merchant', [BusinessApplicationController::class, 'merchant']);
    Route::post('/applications/service-provider', [BusinessApplicationController::class, 'serviceProvider']);

    Route::middleware('role:customer')->prefix('cart')->group(function () {
        Route::get('/', [CartController::class, 'index']);
        Route::post('/items', [CartController::class, 'store']);
        Route::patch('/items/{item}', [CartController::class, 'update']);
        Route::delete('/items/{item}', [CartController::class, 'destroy']);
        Route::delete('/', [CartController::class, 'clear']);
        Route::post('/checkout', [CartController::class, 'checkout']);
    });

    Route::middleware('role:customer')->prefix('orders')->group(function () {
        Route::get('/', [OrderController::class, 'index']);
        Route::get('/{order}', [OrderController::class, 'show']);
        Route::post('/{order}/cancel', [OrderController::class, 'cancel']);
        Route::post('/{order}/payments', [PaymentController::class, 'initiate']);
    });

    Route::middleware('role:customer')->prefix('payments')->group(function () {
        Route::get('/', [PaymentController::class, 'history']);
        Route::post('/{payment}/reconcile', [PaymentController::class, 'reconcile']);
    });

    Route::middleware('role:customer')->get('/delivery/available-riders', [DeliveryController::class, 'customerAvailableRiders']);

    Route::middleware('role:customer')->prefix('service-bookings')->group(function () {
        Route::get('/', [ServiceBookingController::class, 'customerIndex']);
        Route::post('/', [ServiceBookingController::class, 'create']);
        Route::get('/{booking}', [ServiceBookingController::class, 'customerShow']);
        Route::patch('/{booking}/cancel', [ServiceBookingController::class, 'customerCancel']);
    });

    Route::middleware('role:customer')->prefix('payment-obligations')->group(function () {
        Route::post('/{obligation}/manual-receipts', [PaymentObligationController::class, 'submitManualReceipt'])
            ->middleware('throttle:10,1');
    });

    Route::middleware('role:merchant')->prefix('merchant')->group(function () {
        Route::get('/dashboard', [MerchantDashboardController::class, 'summary']);
        Route::get('/shops', [MerchantDashboardController::class, 'shops']);
        Route::post('/shops', [MerchantDashboardController::class, 'storeShop']);
        Route::get('/shops/{shop}', [MerchantDashboardController::class, 'showShop']);
        Route::patch('/shops/{shop}', [MerchantDashboardController::class, 'updateShop']);
        Route::delete('/shops/{shop}', [MerchantDashboardController::class, 'destroyShop']);
        Route::post('/shops/{shop}/submit', [MerchantDashboardController::class, 'submitShop']);
        Route::get('/shops/{shop}/products', [MerchantDashboardController::class, 'products']);
        Route::post('/shops/{shop}/products', [MerchantDashboardController::class, 'storeProduct']);
        Route::get('/products/{product}', [MerchantDashboardController::class, 'showProduct']);
        Route::patch('/products/{product}', [MerchantDashboardController::class, 'updateProduct']);
        Route::delete('/products/{product}', [MerchantDashboardController::class, 'destroyProduct']);
        Route::post('/products/{product}/submit', [MerchantDashboardController::class, 'submitProduct']);
        Route::patch('/products/{product}/availability', [MerchantDashboardController::class, 'updateProductAvailability']);
        Route::get('/orders', [MerchantOrderController::class, 'index']);
        Route::get('/orders/{merchantOrder}', [MerchantOrderController::class, 'show']);
        Route::patch('/order-items/{item}/status', [MerchantOrderController::class, 'updateItem']);
        Route::get('/payment-destinations', [MerchantPaymentDestinationController::class, 'index']);
        Route::post('/payment-destinations', [MerchantPaymentDestinationController::class, 'store'])
            ->middleware('throttle:10,1');
        Route::patch('/payment-destinations/{destination}/suspend', [MerchantPaymentDestinationController::class, 'suspend']);
    });

    Route::middleware('role:service_provider')->prefix('service-provider')->group(function () {
        Route::get('/dashboard', [ServiceProviderDashboardController::class, 'summary']);
        Route::get('/services', [ServiceProviderDashboardController::class, 'index']);
        Route::post('/services', [ServiceProviderDashboardController::class, 'store']);
        Route::get('/services/{service}', [ServiceProviderDashboardController::class, 'show']);
        Route::patch('/services/{service}', [ServiceProviderDashboardController::class, 'update']);
        Route::delete('/services/{service}', [ServiceProviderDashboardController::class, 'destroy']);
        Route::post('/services/{service}/submit', [ServiceProviderDashboardController::class, 'submit']);
        Route::patch('/services/{service}/availability', [ServiceProviderDashboardController::class, 'updateAvailability']);
        Route::get('/bookings', [ServiceBookingController::class, 'providerIndex']);
        Route::patch('/bookings/{booking}/status', [ServiceBookingController::class, 'providerUpdate']);
        Route::get('/slots', [ServiceSlotController::class, 'index']);
        Route::post('/services/{service}/slots', [ServiceSlotController::class, 'store']);
        Route::patch('/slots/{slot}/availability', [ServiceSlotController::class, 'updateAvailability']);
    });

    Route::middleware('role:delivery_rider')->prefix('rider')->group(function () {
        Route::get('/dashboard', [RiderApplicationController::class, 'dashboard']);
        Route::patch('/availability', [RiderApplicationController::class, 'updateAvailability']);
        Route::get('/deliveries', [DeliveryController::class, 'riderIndex']);
        Route::patch('/deliveries/{delivery}/status', [DeliveryController::class, 'riderUpdate']);
    });
});

Route::middleware(['auth:sanctum', 'account.active', 'role:administrator'])
    ->prefix('admin')
    ->group(function () {
        Route::get('/payment-destinations', [AdminPaymentOperationsController::class, 'destinations']);
        Route::patch('/payment-destinations/{destination}/verify', [AdminPaymentOperationsController::class, 'verifyDestination']);
        Route::patch('/payment-destinations/{destination}/reject', [AdminPaymentOperationsController::class, 'rejectDestination']);
        Route::get('/payment-obligations', [AdminPaymentOperationsController::class, 'obligations']);
        Route::get('/manual-payments', [AdminPaymentOperationsController::class, 'manualPayments']);
        Route::patch('/payments/{payment}/manual-resolution', [AdminPaymentOperationsController::class, 'resolveManualPayment']);
        Route::get('/payment-refunds', [AdminPaymentOperationsController::class, 'refunds']);
        Route::patch('/payment-refunds/{refund}/resolve', [AdminPaymentOperationsController::class, 'resolveRefund']);
        Route::get('/service-bookings', [ServiceBookingController::class, 'adminIndex']);
        Route::get('/deliveries/eligible-orders', [DeliveryController::class, 'eligibleOrders']);
        Route::get('/deliveries/available-riders', [DeliveryController::class, 'availableRiders']);
        Route::get('/deliveries', [DeliveryController::class, 'index']);
        Route::post('/orders/{order}/delivery', [DeliveryController::class, 'assign']);
        Route::get('/deliveries/{delivery}', [DeliveryController::class, 'show']);
        Route::patch('/deliveries/{delivery}/reassign', [DeliveryController::class, 'reassign']);
        Route::patch('/deliveries/{delivery}/cancel', [DeliveryController::class, 'cancel']);
        Route::get('/riders', [AdminRiderController::class, 'index']);
        Route::get('/riders/{rider}', [AdminRiderController::class, 'show']);
        Route::patch('/riders/{rider}/approve', [AdminRiderController::class, 'approve']);
        Route::patch('/riders/{rider}/reject', [AdminRiderController::class, 'reject']);
        Route::patch('/riders/{rider}/suspend', [AdminRiderController::class, 'suspend']);
        Route::patch('/riders/{rider}/restore', [AdminRiderController::class, 'restore']);
        Route::get('/dashboard/summary', [AdminDashboardController::class, 'summary']);
        Route::get('/dashboard/activity', [AdminDashboardController::class, 'activity']);
        Route::get('/customers/statistics', [AdminCustomerController::class, 'statistics']);
        Route::get('/customers', [AdminCustomerController::class, 'index']);
        Route::get('/customers/{customer}', [AdminCustomerController::class, 'show']);
        Route::patch('/customers/{customer}/status', [AdminCustomerController::class, 'status']);
        Route::get('/business/overview', [AdminBusinessController::class, 'overview']);
        Route::get('/merchants', [AdminBusinessController::class, 'merchants']);
        Route::get('/service-providers', [AdminBusinessController::class, 'providers']);
        Route::get('/shops', [AdminBusinessController::class, 'shops']);
        Route::get('/products', [AdminBusinessController::class, 'products']);
        Route::get('/services', [AdminBusinessController::class, 'services']);
        Route::patch('/merchants/{merchant}/approve', [AdminBusinessController::class, 'approveMerchant']);
        Route::patch('/merchants/{merchant}/reject', [AdminBusinessController::class, 'rejectMerchant']);
        Route::patch('/merchants/{merchant}/suspend', [AdminBusinessController::class, 'suspendMerchant']);
        Route::patch('/merchants/{merchant}/restore', [AdminBusinessController::class, 'restoreMerchant']);
        Route::patch('/service-providers/{provider}/approve', [AdminBusinessController::class, 'approveProvider']);
        Route::patch('/service-providers/{provider}/reject', [AdminBusinessController::class, 'rejectProvider']);
        Route::patch('/service-providers/{provider}/suspend', [AdminBusinessController::class, 'suspendProvider']);
        Route::patch('/service-providers/{provider}/restore', [AdminBusinessController::class, 'restoreProvider']);
        Route::patch('/shops/{shop}/approve', [AdminBusinessController::class, 'approveShop']);
        Route::patch('/shops/{shop}/reject', [AdminBusinessController::class, 'rejectShop']);
        Route::patch('/shops/{shop}/suspend', [AdminBusinessController::class, 'suspendShop']);
        Route::patch('/shops/{shop}/restore', [AdminBusinessController::class, 'restoreShop']);
        Route::patch('/products/{product}/approve', [AdminBusinessController::class, 'approveProduct']);
        Route::patch('/products/{product}/reject', [AdminBusinessController::class, 'rejectProduct']);
        Route::patch('/products/{product}/suspend', [AdminBusinessController::class, 'suspendProduct']);
        Route::patch('/products/{product}/restore', [AdminBusinessController::class, 'restoreProduct']);
        Route::patch('/services/{service}/approve', [AdminBusinessController::class, 'approveService']);
        Route::patch('/services/{service}/reject', [AdminBusinessController::class, 'rejectService']);
        Route::patch('/services/{service}/suspend', [AdminBusinessController::class, 'suspendService']);
        Route::patch('/services/{service}/restore', [AdminBusinessController::class, 'restoreService']);

        Route::get('/test', function (Request $request) {
            return response()->json([
                'message' => 'Administrator access confirmed.',
                'user' => [
                    'id' => $request->user()->id,
                    'email' => $request->user()->email,
                    'role' => $request->user()->role,
                ],
            ]);
        });
    });
