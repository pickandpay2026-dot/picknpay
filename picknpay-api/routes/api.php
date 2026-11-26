<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;

Route::get('/user', [AuthController::class, 'me'])
    ->middleware('auth:sanctum');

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
    ->middleware(['auth:sanctum', 'throttle:6,1']);

Route::get('/email/verify/{id}/{hash}', [AuthController::class, 'verifyEmail'])
    ->middleware(['signed', 'throttle:6,1'])
    ->name('verification.verify');

Route::middleware(['auth:sanctum', 'role:administrator'])
    ->prefix('admin')
    ->group(function () {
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