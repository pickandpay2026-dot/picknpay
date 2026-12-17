"use client";

import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { authApi } from "@/lib/api";
import { useAuth } from "@/lib/AuthContext";
import { formatCents } from "@/lib/money";
import ProductGrid from "@/components/products/ProductGrid";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";

const detailApi = {
  merchant: authApi.marketplaceShop,
  product: authApi.marketplaceProduct,
  service: authApi.marketplaceService,
};

const listPath = {
  merchant: "/shops",
  product: "/products",
  service: "/services",
};

function formatAppointmentTime(value) {
  return new Intl.DateTimeFormat("en-KE", {
    timeZone: "Africa/Nairobi",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function CatalogDetail({ kind }) {
  const { id } = useParams();
  const { token, isCustomer } = useAuth();
  const [record, setRecord] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cartMessage, setCartMessage] = useState("");
  const [cartError, setCartError] = useState("");
  const [addingToCart, setAddingToCart] = useState(false);
  const [slots, setSlots] = useState([]);
  const [selectedSlotId, setSelectedSlotId] = useState("");
  const [bookingNotes, setBookingNotes] = useState("");
  const [bookingSaving, setBookingSaving] = useState(false);
  const [bookingFeedback, setBookingFeedback] = useState("");
  const [bookingError, setBookingError] = useState("");

  async function addToCart() {
    if (!token || !record || addingToCart) return;
    setAddingToCart(true);
    setCartMessage("");
    setCartError("");
    try {
      await authApi.addCartItem(token, { product_id: record.id, quantity: 1 });
      setCartMessage("Added to cart.");
    } catch (requestError) {
      setCartError(requestError.data?.message || "Could not add this product to the cart.");
    } finally {
      setAddingToCart(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setError("");
      try {
        const response = await detailApi[kind](id, { signal: controller.signal });
        setRecord(response.data || null);
        setProducts(response.products || []);
        if (kind === "service") {
          try {
            const slotResponse = await authApi.marketplaceServiceSlots(id, { signal: controller.signal });
            setSlots(slotResponse.data || []);
          } catch (slotError) {
            if (!controller.signal.aborted) setBookingError(slotError.data?.message || "Appointment availability could not be loaded.");
          }
        }
      } catch (requestError) {
        if (controller.signal.aborted) return;
        setError(requestError.status === 404
          ? "This listing is not available."
          : requestError.data?.message || "Listing details could not be loaded.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    if (id) load();
    return () => controller.abort();
  }, [id, kind]);

  async function submitBooking(event) {
    event.preventDefault();
    if (!token || !selectedSlotId || bookingSaving) return;
    setBookingSaving(true);
    setBookingError("");
    setBookingFeedback("");
    try {
      const response = await authApi.createServiceBooking(token, {
        slot_id: Number(selectedSlotId),
        customer_notes: bookingNotes.trim() || null,
      });
      setSlots((current) => current.filter((slot) => slot.id !== Number(selectedSlotId)));
      setSelectedSlotId("");
      setBookingNotes("");
      setBookingFeedback(response.message || "Booking request sent to the provider.");
    } catch (requestError) {
      setBookingError(requestError.data?.message || "The appointment request could not be submitted.");
    } finally {
      setBookingSaving(false);
    }
  }

  if (loading) {
    return (
      <div className={kind === "product" ? "shopping-page" : ""}>
        <p role="status" className="rounded-2xl border border-border bg-surface p-6 text-sm text-muted">Loading listing…</p>
      </div>
    );
  }

  if (error || !record) {
    return (
      <div className={kind === "product" ? "shopping-page" : ""}>
        <section role={error ? "alert" : undefined} className={`space-y-4 rounded-2xl border border-border bg-surface p-6 ${kind === "product" ? "shopping-surface" : ""}`}>
          <p className="text-sm text-muted">{error || "Listing not found."}</p>
          <Link href={listPath[kind]} className="text-sm font-semibold text-brand">Back to listings</Link>
        </section>
      </div>
    );
  }

  const title = record.name;
  const seller = record.shop?.name || record.provider?.display_name || record.merchant?.business_name;
  const price = record.price_cents != null ? formatCents(record.price_cents) : "Price not specified";
  const stock = record.stock == null ? null : Number(record.stock);
  const productAvailable = record.is_available !== false && (stock === null || stock > 0);
  const availabilityLabel = record.is_available === false
    ? "Unavailable"
    : stock !== null && stock <= 0
      ? "Sold out"
      : "In stock";

  return (
    <div className={`${kind === "product" ? "shopping-page" : ""} space-y-6 pb-20`}>
      <section className={`${kind === "product" ? "shopping-surface" : "glass-panel"} rounded-3xl border border-border p-4 shadow-sm sm:p-6`}>
        <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <div
            className={`relative overflow-hidden rounded-2xl bg-surface-raised ${kind === "product" ? "aspect-square" : "min-h-64"}`}
          >
            {record.image_url ? (
              <Image
                src={record.image_url}
                alt={title}
                fill
                unoptimized
                sizes="(max-width: 1023px) 100vw, 50vw"
                className="object-cover"
              />
            ) : (
              <span className="flex h-full items-center justify-center text-sm text-muted">
                No listing photo
              </span>
            )}
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-muted">{record.category || "Marketplace"}</p>
            <h1 className="mt-2 text-3xl font-bold text-ink">{title}</h1>
            {seller && <p className="mt-2 text-sm text-muted">{seller}</p>}
            {record.description && <p className="mt-3 text-sm leading-7 text-muted">{record.description}</p>}
            <p className="mt-6 text-2xl font-bold text-brand">{kind === "merchant" ? "Shop" : price}</p>
            {kind === "product" && <Badge tone={productAvailable ? "success" : "muted"} className="mt-2">{availabilityLabel}</Badge>}
            {kind === "service" && record.duration_minutes && (
              <p className="mt-2 text-sm text-muted">Duration: {record.duration_minutes} minutes</p>
            )}
            {kind === "service" && isCustomer && (
              <form onSubmit={submitBooking} className="mt-5 space-y-3 rounded-2xl border border-border bg-surface p-4">
                <div>
                  <h2 className="font-semibold text-ink">Request an appointment</h2>
                  <p className="mt-1 text-xs leading-5 text-muted">Choose one of the provider&apos;s exact future slots. The provider confirms every request; no service payment is taken here.</p>
                </div>
                <label className="grid gap-1 text-sm font-medium text-ink" htmlFor="service-slot">Available appointment time</label>
                <select id="service-slot" required value={selectedSlotId} onChange={(event) => setSelectedSlotId(event.target.value)} className="min-h-11 w-full rounded-xl border border-border bg-surface-raised px-3 text-sm text-ink focus-visible:ring-2 focus-visible:ring-focus">
                  <option value="">Choose a time</option>
                  {slots.map((slot) => <option key={slot.id} value={slot.id}>{formatAppointmentTime(slot.starts_at)} – {formatAppointmentTime(slot.ends_at)}</option>)}
                </select>
                {!slots.length && !bookingError && <p className="text-sm text-muted">The provider has no future appointment slots available.</p>}
                <label className="grid gap-1 text-sm font-medium text-ink" htmlFor="booking-notes">Notes for the provider (optional)</label>
                <textarea id="booking-notes" maxLength={2000} rows={3} value={bookingNotes} onChange={(event) => setBookingNotes(event.target.value)} className="w-full rounded-xl border border-border bg-surface-raised px-3 py-2 text-sm text-ink focus-visible:ring-2 focus-visible:ring-focus" />
                {bookingError && <p role="alert" className="text-sm text-danger">{bookingError}</p>}
                {bookingFeedback && <p role="status" className="text-sm text-success">{bookingFeedback} <Link href="/bookings" className="font-semibold underline">View appointments</Link></p>}
                <Button type="submit" disabled={!selectedSlotId || bookingSaving || !slots.length}>
                  {bookingSaving ? "Sending request..." : "Request appointment"}
                </Button>
              </form>
            )}
            {kind === "service" && token && !isCustomer && <p className="mt-5 text-sm text-muted">Sign in with a customer account to request an appointment.</p>}
            {kind === "service" && !token && (
              <p className="mt-5 text-sm text-muted"><Link href="/login" className="font-semibold text-brand underline">Sign in</Link> with a customer account to request an appointment.</p>
            )}
            {kind === "merchant" && record.address_line && (
              <p className="mt-2 text-sm text-muted">{record.address_line}</p>
            )}
            {kind === "product" && isCustomer && (
              <div className="mt-5">
                <Button type="button" disabled={!productAvailable || addingToCart || !token} onClick={addToCart}>
                  {addingToCart ? "Adding…" : "Add to cart"}
                </Button>
                {cartMessage && <p role="status" className="mt-2 text-sm text-aqua">{cartMessage}</p>}
                {cartError && <p role="alert" className="mt-2 text-sm text-danger">{cartError}</p>}
              </div>
            )}
            <Link href={listPath[kind]} className="mt-6 inline-flex rounded-full border border-border px-4 py-2.5 text-sm font-semibold text-ink">
              Back to {listPath[kind].slice(1)}
            </Link>
          </div>
        </div>
      </section>

      {kind === "merchant" && (
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-ink">Available products</h2>
          {products.length === 0 ? (
            <p className="rounded-2xl border border-border bg-surface p-5 text-sm text-muted">This shop has no available products yet.</p>
          ) : (
            <ProductGrid products={products} />
          )}
        </section>
      )}
    </div>
  );
}
