<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderItem;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MerchantOrderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $merchant = $request->user()->merchant;
        if (! $merchant) {
            return response()->json(['message' => 'Merchant application not found.'], 404);
        }

        $orders = Order::query()
            ->whereHas('items', fn ($item) => $item->where('merchant_id', $merchant->id))
            ->with(['items' => fn ($item) => $item->where('merchant_id', $merchant->id)->with('product.shop')])
            ->latest()
            ->paginate(25);

        return response()->json([
            'data' => $orders->items(),
            'meta' => [
                'current_page' => $orders->currentPage(),
                'last_page' => $orders->lastPage(),
                'per_page' => $orders->perPage(),
                'total' => $orders->total(),
            ],
        ]);
    }

    public function show(Request $request, Order $order): JsonResponse
    {
        $merchant = $request->user()->merchant;
        if (! $merchant) {
            return response()->json(['message' => 'Merchant application not found.'], 404);
        }

        $items = $order->items()->where('merchant_id', $merchant->id)->with('product.shop')->get();
        if ($items->isEmpty()) {
            abort(404);
        }

        return response()->json([
            'data' => $order->only(['id', 'status', 'subtotal_cents', 'total_cents', 'created_at']),
            'items' => $items,
        ]);
    }

    public function updateItem(Request $request, OrderItem $item): JsonResponse
    {
        $merchant = $request->user()->merchant;
        if (! $merchant || (int) $item->merchant_id !== (int) $merchant->id) {
            abort(404);
        }

        $validated = $request->validate([
            'status' => ['required', 'in:confirmed,cancelled,completed'],
        ]);
        $target = $validated['status'];
        $allowed = match ($target) {
            'confirmed' => $item->status === 'pending',
            'cancelled' => in_array($item->status, ['pending', 'confirmed'], true),
            'completed' => $item->status === 'confirmed',
            default => false,
        };

        if (! $allowed) {
            return response()->json(['message' => 'Invalid order-item status transition.'], 422);
        }

        $item->update(['status' => $target]);
        $this->refreshOrderStatus($item->order);

        return response()->json([
            'message' => 'Order item status updated.',
            'data' => $item->fresh(),
        ]);
    }

    private function refreshOrderStatus(Order $order): void
    {
        $statuses = $order->items()->pluck('status');
        $status = 'pending';

        if ($statuses->isNotEmpty() && $statuses->every(fn ($value) => $value === 'cancelled')) {
            $status = 'cancelled';
        } elseif ($statuses->isNotEmpty() && $statuses->every(fn ($value) => $value === 'completed')) {
            $status = 'completed';
        } elseif ($statuses->contains('confirmed') || $statuses->contains('completed')) {
            $status = 'confirmed';
        }

        $order->update(['status' => $status]);
    }
}
