<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Merchant;
use App\Models\ServiceProvider;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class BusinessApplicationController extends Controller
{
    public function merchant(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user instanceof User || ! $user->isCustomer()) {
            return response()->json(['message' => 'Only customer accounts can submit merchant applications.'], 403);
        }

        $validated = $request->validate([
            'business_name' => ['required', 'string', 'max:255'],
            'business_description' => ['nullable', 'string', 'max:2000'],
            'contact_phone' => ['nullable', 'string', 'max:40'],
            'contact_email' => ['nullable', 'email', 'max:255'],
            'business_category' => ['nullable', 'string', 'max:100'],
        ]);

        $merchant = DB::transaction(function () use ($user, $validated) {
            $lockedUser = User::query()->lockForUpdate()->findOrFail($user->id);

            if (! $lockedUser->isCustomer()
                || $lockedUser->merchant()->exists()
                || $lockedUser->serviceProvider()->exists()) {
                return null;
            }

            return $lockedUser->merchant()->create($validated);
        });

        if (! $merchant) {
            return response()->json([
                'message' => 'This account already has a business application or no longer has customer access.',
            ], 409);
        }

        return response()->json([
            'message' => 'Merchant application submitted.',
            'data' => $merchant,
        ], 201);
    }

    public function serviceProvider(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user instanceof User || ! $user->isCustomer()) {
            return response()->json(['message' => 'Only customer accounts can submit service-provider applications.'], 403);
        }

        $validated = $request->validate([
            'display_name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:2000'],
            'contact_phone' => ['nullable', 'string', 'max:40'],
            'contact_email' => ['nullable', 'email', 'max:255'],
            'service_category' => ['nullable', 'string', 'max:100'],
        ]);

        $provider = DB::transaction(function () use ($user, $validated) {
            $lockedUser = User::query()->lockForUpdate()->findOrFail($user->id);

            if (! $lockedUser->isCustomer()
                || $lockedUser->merchant()->exists()
                || $lockedUser->serviceProvider()->exists()) {
                return null;
            }

            return $lockedUser->serviceProvider()->create($validated);
        });

        if (! $provider) {
            return response()->json([
                'message' => 'This account already has a business application or no longer has customer access.',
            ], 409);
        }

        return response()->json([
            'message' => 'Service-provider application submitted.',
            'data' => $provider,
        ], 201);
    }
}
