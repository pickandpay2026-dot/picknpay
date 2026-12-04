"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { authApi } from "@/lib/api";
import { useAuth } from "@/lib/AuthContext";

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

  async function addToCart() {
    setCartMessage("");
    try {
      await authApi.addCartItem(token, { product_id: record.id, quantity: 1 });
      setCartMessage("Added to cart.");
    } catch (requestError) {
      setCartMessage(requestError.data?.message || "Could not add this product to the cart.");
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
    return <p role="status" className="rounded-2xl border border-border bg-surface p-6 text-sm text-muted">Loading listing…</p>;
  }

  if (error || !record) {
    return (
      <section role={error ? "alert" : undefined} className="space-y-4 rounded-2xl border border-border bg-surface p-6">
        <p className="text-sm text-muted">{error || "Listing not found."}</p>
        <Link href={listPath[kind]} className="text-sm font-semibold text-brand">Back to listings</Link>
      </section>
    );
  }

  const title = record.name;
  const seller = record.shop?.name || record.provider?.display_name || record.merchant?.business_name;
  const cents = Number(record.price_cents);
  const price = record.price_cents != null && Number.isFinite(cents)
    ? `KSh ${(cents / 100).toLocaleString("en-KE", { maximumFractionDigits: 2 })}`
    : "Price not specified";

  return (
    <div className="space-y-6 pb-20">
      <section className="glass-panel rounded-3xl p-4 sm:p-6">
        <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <div
            role={record.image_url ? "img" : undefined}
            aria-label={record.image_url ? title : undefined}
            className="min-h-64 rounded-2xl bg-gradient-to-br from-brand/10 to-aqua/10 bg-cover bg-center"
            style={record.image_url ? { backgroundImage: `url("${record.image_url}")` } : undefined}
          />
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-muted">{record.category || "Marketplace"}</p>
            <h1 className="mt-2 text-3xl font-bold text-ink">{title}</h1>
            {seller && <p className="mt-2 text-sm text-muted">{seller}</p>}
            {record.description && <p className="mt-3 text-sm leading-7 text-muted">{record.description}</p>}
            <p className="mt-6 text-2xl font-bold text-brand">{kind === "merchant" ? "Shop" : price}</p>
            {kind === "product" && <p className="mt-2 text-sm text-muted">{record.stock} available</p>}
            {kind === "service" && record.duration_minutes && (
              <p className="mt-2 text-sm text-muted">Duration: {record.duration_minutes} minutes</p>
            )}
            {kind === "merchant" && record.address_line && (
              <p className="mt-2 text-sm text-muted">{record.address_line}</p>
            )}
            {kind === "product" && isCustomer && (
              <div className="mt-5">
                <button type="button" onClick={addToCart} className="rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-white">
                  Add to cart
                </button>
                {cartMessage && <p role="status" className="mt-2 text-sm text-aqua">{cartMessage}</p>}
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
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((product) => (
                <Link key={product.id} href={`/products/${product.id}`} className="rounded-2xl border border-border bg-surface p-4 hover:border-brand/40">
                  <p className="font-semibold text-ink">{product.name}</p>
                  <p className="mt-2 text-sm text-muted">{(Number(product.price_cents) / 100).toLocaleString("en-KE", { style: "currency", currency: "KES" })}</p>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
