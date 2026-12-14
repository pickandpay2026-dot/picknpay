"use client";

import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { authApi } from "@/lib/api";
import { useAuth } from "@/lib/AuthContext";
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
  const cents = Number(record.price_cents);
  const price = record.price_cents != null && Number.isFinite(cents)
    ? `KSh ${(cents / 100).toLocaleString("en-KE", { maximumFractionDigits: 2 })}`
    : "Price not specified";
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
