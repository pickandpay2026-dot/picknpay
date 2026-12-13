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
  const [reviewing, setReviewing] = useState(false);
  const [placedOrderId, setPlacedOrderId] = useState(null);
  const [delivery, setDelivery] = useState({
    delivery_name: "",
    delivery_phone: "",
    delivery_address: "",
    delivery_city: "",
    delivery_notes: "",
  });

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
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1000000) {
      setError("Quantity must be a whole number from 1 to 1000000.");
      return;
    }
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
      const response = await authApi.checkoutCart(token, delivery);
      setCart({ id: cart?.id, items: [], subtotal_cents: 0, total_cents: 0 });
      setReviewing(false);
      setPlacedOrderId(response.data.id);
      setFeedback(`Order #${response.data.id} placed.`);
    } catch (requestError) {
      setError(requestError.data?.message || "The order could not be placed.");
    } finally {
      setPlacing(false);
    }
  }

  function reviewOrder(event) {
    event.preventDefault();
    setError("");
    if (!delivery.delivery_name.trim()
      || !delivery.delivery_phone.trim()
      || !delivery.delivery_address.trim()
      || !delivery.delivery_city.trim()) {
      setError("Complete your name, phone, address and city before reviewing.");
      return;
    }
    setReviewing(true);
  }

  function updateDelivery(field, value) {
    setDelivery((current) => ({ ...current, [field]: value }));
  }

  async function retryCart() {
    setLoading(true);
    setError("");
    try {
      const response = await authApi.getCart(token);
      setCart(response.data);
    } catch (requestError) {
      setError(requestError.data?.message || "Your cart could not be loaded.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6 pb-20">
      <header className="rounded-2xl border border-border bg-surface/80 p-5">
        <p className="text-xs uppercase tracking-[0.18em] text-muted">Your purchase</p>
        <h1 className="mt-1 text-3xl font-bold text-ink">Cart</h1>
      </header>

      {feedback && (
        <p role="status" className="rounded-xl border border-aqua/20 bg-aqua/10 p-3 text-sm text-aqua">
          {feedback}
          {placedOrderId && (
            <Link href={`/orders/${placedOrderId}`} className="ml-2 font-semibold underline">
              View order
            </Link>
          )}
        </p>
      )}
      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-400/20 bg-rose-400/10 p-3 text-sm text-rose-300">
          <p>{error}</p>
          <button type="button" onClick={retryCart} className="rounded-lg border border-border px-3 py-2 text-xs font-semibold text-ink">
            Try again
          </button>
        </div>
      )}

      {loading ? (
        <p className="rounded-2xl border border-border p-6 text-sm text-muted">Loading cart...</p>
      ) : error ? (
        <section className="rounded-2xl border border-border p-10 text-center">
          <p className="text-sm text-muted">Cart data is unavailable.</p>
        </section>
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
                  <p className="mt-1 text-sm font-semibold text-brand">
                    Line subtotal: {formatCents(item.line_total_cents)}
                  </p>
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
            {!reviewing ? (
              <form className="mt-5 space-y-3" onSubmit={reviewOrder}>
                <label className="block text-sm">
                  <span className="mb-1 block text-muted">Recipient name</span>
                  <input value={delivery.delivery_name} onChange={(event) => updateDelivery("delivery_name", event.target.value)} required maxLength={120} className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-ink" />
                </label>
                <label className="block text-sm">
                  <span className="mb-1 block text-muted">Phone</span>
                  <input value={delivery.delivery_phone} onChange={(event) => updateDelivery("delivery_phone", event.target.value)} required maxLength={32} className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-ink" />
                </label>
                <label className="block text-sm">
                  <span className="mb-1 block text-muted">Delivery address</span>
                  <input value={delivery.delivery_address} onChange={(event) => updateDelivery("delivery_address", event.target.value)} required maxLength={255} className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-ink" />
                </label>
                <label className="block text-sm">
                  <span className="mb-1 block text-muted">City</span>
                  <input value={delivery.delivery_city} onChange={(event) => updateDelivery("delivery_city", event.target.value)} required maxLength={100} className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-ink" />
                </label>
                <label className="block text-sm">
                  <span className="mb-1 block text-muted">Delivery notes (optional)</span>
                  <textarea value={delivery.delivery_notes} onChange={(event) => updateDelivery("delivery_notes", event.target.value)} maxLength={1000} rows={3} className="w-full resize-y rounded-xl border border-border bg-surface px-3 py-2.5 text-ink" />
                </label>
                <button type="submit" className="w-full rounded-xl bg-brand px-4 py-3 font-semibold text-white">
                  Review order
                </button>
              </form>
            ) : (
              <div className="mt-5 space-y-4">
                <section className="rounded-xl border border-border bg-surface p-3 text-sm" aria-label="Delivery review">
                  <p className="font-semibold text-ink">Delivery details</p>
                  <p className="mt-2 text-muted">{delivery.delivery_name}</p>
                  <p className="text-muted">{delivery.delivery_phone}</p>
                  <p className="text-muted">{delivery.delivery_address}, {delivery.delivery_city}</p>
                  {delivery.delivery_notes && <p className="mt-2 text-muted">Note: {delivery.delivery_notes}</p>}
                </section>
                <button
                  type="button"
                  disabled={placing}
                  onClick={placeOrder}
                  className="w-full rounded-xl bg-brand px-4 py-3 font-semibold text-white disabled:opacity-60"
                >
                  {placing ? "Placing order..." : "Place order"}
                </button>
                <button type="button" disabled={placing} onClick={() => setReviewing(false)} className="w-full rounded-xl border border-border px-4 py-3 text-sm font-semibold text-ink">
                  Edit details
                </button>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
