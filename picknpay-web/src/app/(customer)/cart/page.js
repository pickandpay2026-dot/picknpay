"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { authApi } from "@/lib/api";
import { useAuth } from "@/lib/AuthContext";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Input from "@/components/ui/Input";
import Skeleton from "@/components/ui/Skeleton";
import { formatCents } from "@/lib/money";

function fractionalMerchantSubtotals(items) {
  const totals = new Map();

  for (const item of items || []) {
    const merchant = item.product?.shop?.merchant;
    const merchantId = merchant?.id ?? item.product?.shop?.merchant_id;
    if (merchantId == null) continue;

    const key = String(merchantId);
    const existing = totals.get(key) || {
      name: merchant?.business_name || item.product?.shop?.name || `Merchant ${key}`,
      cents: 0n,
    };
    existing.cents += BigInt(String(item.line_total_cents || 0));
    totals.set(key, existing);
  }

  return [...totals.values()].filter((merchant) => merchant.cents % 100n !== 0n);
}

export default function CartPage() {
  const { token } = useAuth();
  const [cart, setCart] = useState(null);
  const [riders, setRiders] = useState([]);
  const [loadingRiders, setLoadingRiders] = useState(true);
  const [riderLoadError, setRiderLoadError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [placing, setPlacing] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [updatingItemId, setUpdatingItemId] = useState(null);
  const [placedOrderId, setPlacedOrderId] = useState(null);
  const [delivery, setDelivery] = useState({
    delivery_name: "",
    delivery_phone: "",
    delivery_address: "",
    delivery_city: "",
    delivery_notes: "",
    preferred_rider_id: "",
  });
  const nonWholeMerchantSubtotals = fractionalMerchantSubtotals(cart?.items);

  useEffect(() => {
    if (!token) return undefined;
    const controller = new AbortController();
    authApi.getCart(token, { signal: controller.signal })
      .then((response) => setCart(response.data))
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setError(requestError.data?.message || "Your cart could not be loaded.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [token]);

  useEffect(() => {
    if (!token) return undefined;
    const controller = new AbortController();
    authApi.customerAvailableRiders(token, { signal: controller.signal })
      .then((response) => setRiders(response.data || []))
      .catch((requestError) => {
        if (!controller.signal.aborted) setRiderLoadError(requestError.data?.message || "Available riders could not be loaded. You can still place the order without a rider preference.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingRiders(false);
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

    setUpdatingItemId(item.id);
    try {
      const response = await authApi.updateCartItem(token, item.id, quantity);
      setCart(response.data);
    } catch (requestError) {
      setError(requestError.data?.message || "Cart item could not be updated.");
    } finally {
      setUpdatingItemId(null);
    }
  }

  async function removeItem(item) {
    setError("");
    setFeedback("");
    setUpdatingItemId(item.id);
    try {
      const response = await authApi.removeCartItem(token, item.id);
      setCart(response.data);
      setFeedback("Item removed.");
    } catch (requestError) {
      setError(requestError.data?.message || "Cart item could not be removed.");
    } finally {
      setUpdatingItemId(null);
    }
  }

  async function placeOrder() {
    setPlacing(true);
    setError("");
    setFeedback("");
    try {
      const response = await authApi.checkoutCart(token, {
        ...delivery,
        preferred_rider_id: delivery.preferred_rider_id ? Number(delivery.preferred_rider_id) : null,
      });
      setCart({ id: cart?.id, items: [], subtotal_cents: 0, total_cents: 0 });
      setReviewing(false);
      setPlacedOrderId(response.data.id);
      setFeedback(`Order #${response.data.id} created.`);
    } catch (requestError) {
      setError(requestError.data?.message || "The order could not be created.");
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
    <div className="shopping-page space-y-6 pb-20">
      <header className="shopping-surface rounded-2xl border p-5 shadow-sm sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">Your purchase</p>
        <h1 className="mt-1 text-3xl font-bold text-ink">Cart</h1>
      </header>

      {feedback && (
        <div role="status" className="shopping-surface flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4">
          <p className="text-sm font-medium text-ink">
            {feedback}
            {placedOrderId && <span className="ml-1 text-muted">Continue to M-PESA on the order page.</span>}
          </p>
          {placedOrderId && (
            <Link href={`/orders/${placedOrderId}`} className="inline-flex min-h-11 items-center rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">
              View order and payment status
            </Link>
          )}
        </div>
      )}

      {error && (
        <div role="alert" className="shopping-surface flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/30 p-4">
          <p className="text-sm text-danger">{error}</p>
          {cart === null && (
            <Button type="button" variant="secondary" onClick={retryCart}>Try again</Button>
          )}
        </div>
      )}

      {loading ? (
        <div role="status" aria-label="Loading cart" className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-3">
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </div>
          <Skeleton className="h-80" />
        </div>
      ) : error && cart === null ? (
        <EmptyState title="Cart unavailable" message="Your cart could not be loaded. Try again when you’re back online." />
      ) : !cart?.items?.length ? (
        <EmptyState
          title="Your cart is empty"
          message="Browse available products and add the items you need."
          action={(
            <Link href="/products" className="inline-flex min-h-11 items-center rounded-xl bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">
              Browse products
            </Link>
          )}
        />
      ) : (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
          <section aria-label="Cart items" className="space-y-3">
            {cart.items.map((item) => (
              <article key={item.id} className="shopping-surface grid gap-4 rounded-2xl border p-4 shadow-sm sm:grid-cols-[96px_minmax(0,1fr)_auto] sm:items-center">
                <Link href={`/products/${item.product?.id}`} aria-label={`View ${item.product?.name || "cart item"}`} className="relative aspect-square w-24 overflow-hidden rounded-xl bg-surface-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">
                  {item.product?.image_url ? (
                    <Image src={item.product.image_url} alt={item.product.name || ""} fill unoptimized sizes="96px" className="object-cover" />
                  ) : (
                    <span className="flex h-full items-center justify-center px-2 text-center text-xs text-muted">No photo</span>
                  )}
                </Link>

                <div className="min-w-0">
                  <h2 className="line-clamp-2 font-semibold text-ink">{item.product?.name || "Product unavailable"}</h2>
                  {item.product?.shop?.name && <p className="mt-1 truncate text-sm text-muted">{item.product.shop.name}</p>}
                  <p className="mt-2 text-sm text-muted">{formatCents(item.product?.price_cents)} each</p>
                  <p className="mt-1 text-sm font-semibold text-brand">Line total: {formatCents(item.line_total_cents)}</p>
                </div>

                <div className="flex items-center gap-2 sm:flex-col sm:items-stretch">
                  <label className="flex items-center gap-2 text-xs text-muted sm:flex-col sm:items-start">
                    <span>Quantity</span>
                    <input
                      aria-label={`Quantity for ${item.product?.name}`}
                      type="number"
                      min="1"
                      max="1000000"
                      step="1"
                      defaultValue={item.quantity}
                      disabled={updatingItemId === item.id || placing || reviewing}
                      onBlur={(event) => {
                        const quantity = Number(event.target.value);
                        if (quantity !== item.quantity) updateQuantity(item, quantity);
                      }}
                      className="min-h-11 w-24 rounded-xl border border-border bg-surface px-3 text-center text-sm text-ink disabled:opacity-60"
                    />
                  </label>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={updatingItemId === item.id || placing || reviewing}
                    onClick={() => removeItem(item)}
                    className="text-danger"
                  >
                    {updatingItemId === item.id ? "Updating…" : "Remove"}
                  </Button>
                </div>
              </article>
            ))}
          </section>

          <aside aria-label="Checkout summary" className="shopping-surface h-fit rounded-2xl border p-5 shadow-sm xl:sticky xl:top-40">
            <h2 className="text-lg font-bold text-ink">Order summary</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted">Subtotal</dt>
                <dd className="font-semibold text-ink">{formatCents(cart.subtotal_cents)}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted">Delivery fee</dt>
                <dd className="text-right text-muted">Not included</dd>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-border pt-3 text-base">
                <dt className="font-semibold text-ink">Total</dt>
                <dd className="font-bold text-ink">{formatCents(cart.total_cents)}</dd>
              </div>
            </dl>
            <p className="mt-3 rounded-xl bg-surface-raised p-3 text-xs leading-5 text-muted">
              The current total is the item subtotal. A delivery fee is not supplied at checkout.
            </p>
            {nonWholeMerchantSubtotals.length > 0 && (
              <p role="alert" className="mt-3 rounded-xl border border-warning/30 bg-warning/10 p-3 text-xs leading-5 text-ink">
                Manual M-PESA is payable separately to each merchant in whole KSh. PicknPay does not round prices. Adjust quantities so each merchant subtotal is a whole KSh amount: {nonWholeMerchantSubtotals.map((merchant) => merchant.name).join(", ")}.
              </p>
            )}
            <p className="mt-3 text-xs leading-5 text-muted">
              Collection is not available here; this order needs a delivery address.
            </p>

            {!reviewing ? (
              <form className="mt-5 space-y-3" onSubmit={reviewOrder}>
                <h3 className="font-semibold text-ink">Delivery details</h3>
                <Input
                  label="Recipient name"
                  autoComplete="name"
                  value={delivery.delivery_name}
                  onChange={(event) => updateDelivery("delivery_name", event.target.value)}
                  required
                  maxLength={120}
                />
                <Input
                  label="Phone"
                  type="tel"
                  autoComplete="tel"
                  value={delivery.delivery_phone}
                  onChange={(event) => updateDelivery("delivery_phone", event.target.value)}
                  required
                  maxLength={32}
                />
                <Input
                  label="Delivery address"
                  autoComplete="street-address"
                  value={delivery.delivery_address}
                  onChange={(event) => updateDelivery("delivery_address", event.target.value)}
                  required
                  maxLength={255}
                />
                <Input
                  label="City"
                  autoComplete="address-level2"
                  value={delivery.delivery_city}
                  onChange={(event) => updateDelivery("delivery_city", event.target.value)}
                  required
                  maxLength={100}
                />
                <label className="grid gap-1 text-sm font-medium text-ink" htmlFor="preferred-rider">
                  Rider preference (optional)
                  <select id="preferred-rider" value={delivery.preferred_rider_id} onChange={(event) => updateDelivery("preferred_rider_id", event.target.value)} className="min-h-11 rounded-xl border border-border bg-surface px-3 text-ink focus-visible:ring-2 focus-visible:ring-focus">
                    <option value="">No preference · administrator can assign later</option>
                    {riders.map((rider) => <option key={rider.id} value={rider.id}>{rider.full_name} · {rider.vehicle_type}</option>)}
                  </select>
                </label>
                {!loadingRiders && !riderLoadError && riders.length === 0 && <p className="text-xs leading-5 text-muted">No approved riders are available right now. You can still place the order and an administrator can assign a rider later.</p>}
                {riderLoadError && <p role="status" className="text-xs leading-5 text-warning">{riderLoadError}</p>}
                <label className="block text-sm text-ink">
                  <span className="mb-2 block font-medium">Delivery notes (optional)</span>
                  <textarea
                    value={delivery.delivery_notes}
                    onChange={(event) => updateDelivery("delivery_notes", event.target.value)}
                    maxLength={1000}
                    rows={3}
                    className="w-full resize-y rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                  />
                </label>
                <Button type="submit" disabled={nonWholeMerchantSubtotals.length > 0} className="w-full">Review order</Button>
              </form>
            ) : (
              <div className="mt-5 space-y-4">
                <section className="rounded-xl border border-border bg-surface p-4 text-sm" aria-label="Delivery review">
                  <h3 className="font-semibold text-ink">Delivery details</h3>
                  <p className="mt-2 text-ink">{delivery.delivery_name}</p>
                  <p className="text-muted">{delivery.delivery_phone}</p>
                  <p className="text-muted">{delivery.delivery_address}, {delivery.delivery_city}</p>
                  {delivery.delivery_notes && <p className="mt-2 text-muted">Note: {delivery.delivery_notes}</p>}
                  <p className="mt-2 text-muted">Rider preference: {riders.find((rider) => String(rider.id) === delivery.preferred_rider_id)?.full_name || "None; administrator assignment fallback"}</p>
                </section>
                <p className="text-xs leading-5 text-muted">
                  Creating the order does not start payment. You can start M-PESA and check its status on the order page.
                </p>
                <Button type="button" disabled={placing || nonWholeMerchantSubtotals.length > 0} onClick={placeOrder} className="w-full">
                  {placing ? "Creating order…" : "Create order"}
                </Button>
                <Button type="button" disabled={placing} variant="secondary" onClick={() => setReviewing(false)} className="w-full">
                  Edit delivery details
                </Button>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
