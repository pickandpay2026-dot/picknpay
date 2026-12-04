"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/AuthContext";
import { authApi } from "@/lib/api";

function formatCents(cents) {
  return `KSh ${(Number(cents || 0) / 100).toLocaleString("en-KE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function CartPage() {
  const { token } = useAuth();
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    authApi.getCart(token, { signal: controller.signal })
      .then((response) => setCart(response.data))
      .catch((requestError) => {
        if (!controller.signal.aborted) setError(requestError.data?.message || "Your cart could not be loaded.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [token]);

  async function updateQuantity(item, quantity) {
    setError("");
    setFeedback("");
    try {
      const response = await authApi.updateCartItem(token, item.id, quantity);
      setCart(response.data);
    } catch (requestError) {
      setError(requestError.data?.message || "Cart item could not be updated.");
    }
  }

  async function removeItem(item) {
    setError("");
    try {
      const response = await authApi.removeCartItem(token, item.id);
      setCart(response.data);
      setFeedback("Item removed.");
    } catch (requestError) {
      setError(requestError.data?.message || "Cart item could not be removed.");
    }
  }

  async function placeOrder() {
    setPlacing(true);
    setError("");
    setFeedback("");
    try {
      const response = await authApi.checkoutCart(token);
      setCart({ id: cart?.id, items: [], subtotal_cents: 0, total_cents: 0 });
      setFeedback(`Order #${response.data.id} placed.`);
    } catch (requestError) {
      setError(requestError.data?.message || "The order could not be placed.");
    } finally {
      setPlacing(false);
    }
  }

  return (
    <div className="space-y-6 pb-20">
      <header className="rounded-2xl border border-border bg-surface/80 p-5">
        <p className="text-xs uppercase tracking-[0.18em] text-muted">Your purchase</p>
        <h1 className="mt-1 text-3xl font-bold text-ink">Cart</h1>
      </header>

      {feedback && <p role="status" className="rounded-xl border border-aqua/20 bg-aqua/10 p-3 text-sm text-aqua">{feedback}</p>}
      {error && <p role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/10 p-3 text-sm text-rose-300">{error}</p>}

      {loading ? (
        <p className="rounded-2xl border border-border p-6 text-sm text-muted">Loading cart...</p>
      ) : !cart?.items?.length ? (
        <section className="rounded-2xl border border-dashed border-border p-10 text-center">
          <p className="font-semibold">Your cart is empty.</p>
          <Link href="/products" className="mt-4 inline-flex rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white">Browse products</Link>
        </section>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <section className="space-y-3">
            {cart.items.map((item) => (
              <article key={item.id} className="flex flex-col gap-4 rounded-2xl border border-border bg-surface/80 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold text-ink">{item.product?.name}</p>
                  <p className="mt-1 text-sm text-muted">{formatCents(item.product?.price_cents)} each</p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    aria-label={`Quantity for ${item.product?.name}`}
                    type="number"
                    min="1"
                    defaultValue={item.quantity}
                    onBlur={(event) => {
                      const quantity = Number(event.target.value);
                      if (quantity !== item.quantity) {
                        updateQuantity(item, quantity);
                      }
                    }}
                    className="h-10 w-20 rounded-xl border border-border bg-black/20 px-3"
                  />
                  <button type="button" onClick={() => removeItem(item)} className="h-10 rounded-xl border border-rose-400/20 px-3 text-sm text-rose-300">Remove</button>
                </div>
              </article>
            ))}
          </section>
          <aside className="h-fit rounded-2xl border border-border bg-surface/80 p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted">Subtotal</p>
              <p className="text-lg font-bold">{formatCents(cart.subtotal_cents)}</p>
            </div>
            <button
              type="button"
              disabled={placing}
              onClick={placeOrder}
              className="mt-5 w-full rounded-xl bg-brand px-4 py-3 font-semibold text-white disabled:opacity-60"
            >
              {placing ? "Placing order..." : "Place order"}
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
