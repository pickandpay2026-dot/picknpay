"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { authApi } from "@/lib/api";
import { useAuth } from "@/lib/AuthContext";
import CustomerHeader from "@/components/dashboard/CustomerHeader";
import MarketplaceDiscovery from "@/components/dashboard/MarketplaceDiscovery";
import { merchantCategories, serviceCategories } from "@/lib/mock/dashboard";

const sections = [
  { key: "shops", title: "Approved shops", kind: "merchant", href: "/marketplace/merchants" },
  { key: "products", title: "Available products", kind: "product", href: "/products" },
  { key: "services", title: "Available services", kind: "service", href: "/marketplace/services" },
];

const listingApi = {
  shops: authApi.marketplaceShops,
  products: authApi.marketplaceProducts,
  services: authApi.marketplaceServices,
};

function price(record) {
  if (record.price_cents == null) return null;
  const cents = Number(record.price_cents);
  return Number.isFinite(cents)
    ? (cents / 100).toLocaleString("en-KE", { style: "currency", currency: "KES", maximumFractionDigits: 2 })
    : null;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [catalog, setCatalog] = useState({ shops: [], products: [], services: [] });
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState({});
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function loadCatalog() {
      setLoading(true);
      setErrors({});
      const results = await Promise.allSettled(
        sections.map((section) => listingApi[section.key]({ per_page: 4 }, { signal: controller.signal })),
      );
      if (controller.signal.aborted) return;

      const nextCatalog = {};
      const nextErrors = {};
      results.forEach((result, index) => {
        const key = sections[index].key;
        if (result.status === "fulfilled") {
          nextCatalog[key] = result.value.data || [];
        } else {
          nextCatalog[key] = [];
          nextErrors[key] = result.reason?.data?.message || "This section could not be loaded.";
        }
      });
      setCatalog(nextCatalog);
      setErrors(nextErrors);
      setLoading(false);
    }

    loadCatalog();
    return () => controller.abort();
  }, [loadAttempt]);

  function retryCatalog() {
    setLoadAttempt((attempt) => attempt + 1);
  }

  return (
    <div className="space-y-7 pb-10">
      <CustomerHeader
        profile={{
          name: user?.name,
          location: user?.location,
        }}
      />

      <MarketplaceDiscovery
        merchantCategories={merchantCategories}
        serviceCategories={serviceCategories}
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="glass-panel rounded-[26px] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-aqua">Browse options</p>
              <h2 className="mt-2 text-xl font-bold text-ink">Products and services</h2>
            </div>
            <Link href="/marketplace" className="text-sm font-semibold text-brand hover:underline">Browse</Link>
          </div>

          {loading ? (
            <p role="status" className="mt-4 rounded-2xl border border-border p-4 text-sm text-muted">Loading recommendations…</p>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {(errors.products || errors.services) && (
                <div role="alert" className="col-span-full rounded-xl border border-rose-400/20 bg-rose-400/10 p-4 text-sm text-rose-700 dark:text-rose-200">
                  <p>Some products or services could not be loaded.</p>
                  <button type="button" onClick={retryCatalog} className="mt-2 font-semibold underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
                    Try again
                  </button>
                </div>
              )}
              {catalog.products.slice(0, 2).map((record) => (
                <Link key={`product-${record.id}`} href={`/products/${record.id}`} className="rounded-2xl border border-border bg-surface/80 p-4 transition hover:border-brand/40">
                  <p className="text-xs uppercase tracking-wider text-muted">{record.category || "Product"}</p>
                  <h3 className="mt-1 font-semibold text-ink">{record.name}</h3>
                  {price(record) && <p className="mt-3 text-sm font-bold text-brand">{price(record)}</p>}
                </Link>
              ))}
              {catalog.services.slice(0, 2).map((record) => (
                <Link key={`service-${record.id}`} href={`/services/${record.id}`} className="rounded-2xl border border-border bg-surface/80 p-4 transition hover:border-brand/40">
                  <p className="text-xs uppercase tracking-wider text-muted">{record.category || "Service"}</p>
                  <h3 className="mt-1 font-semibold text-ink">{record.name}</h3>
                  {price(record) && <p className="mt-3 text-sm font-bold text-brand">{price(record)}</p>}
                </Link>
              ))}
              {!catalog.products.length && !catalog.services.length && !errors.products && !errors.services && (
                <p className="col-span-full rounded-2xl border border-dashed border-border p-5 text-sm text-muted">No products or services are available right now.</p>
              )}
            </div>
          )}
        </section>

        <section className="glass-panel rounded-[26px] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-opal-lavender">Shop listings</p>
              <h2 className="mt-2 text-xl font-bold text-ink">Available shops</h2>
            </div>
            <Link href="/shops" className="text-sm font-semibold text-brand hover:underline">Shops</Link>
          </div>

          {loading ? (
            <p role="status" className="mt-4 rounded-2xl border border-border p-4 text-sm text-muted">Loading nearby picks…</p>
          ) : errors.shops ? (
            <div role="alert" className="mt-4 rounded-xl border border-rose-400/20 bg-rose-400/10 p-4 text-sm text-rose-700 dark:text-rose-200">
              <p>Shops could not be loaded.</p>
              <button type="button" onClick={retryCatalog} className="mt-2 font-semibold underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
                Try again
              </button>
            </div>
          ) : catalog.shops.length ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {catalog.shops.slice(0, 4).map((shop) => (
                <Link key={shop.id} href={`/shops/${shop.id}`} className="rounded-2xl border border-border bg-surface/80 p-4 transition hover:border-brand/40">
                  <p className="text-xs uppercase tracking-wider text-muted">{shop.category || "Local shop"}</p>
                  <h3 className="mt-1 font-semibold text-ink">{shop.name}</h3>
                  {shop.address_line && <p className="mt-2 text-xs text-muted">{shop.address_line}</p>}
                </Link>
              ))}
            </div>
          ) : (
            <p className="mt-4 rounded-2xl border border-dashed border-border p-5 text-sm text-muted">No shops are available right now.</p>
          )}
        </section>
      </div>

      {sections.map((section) => (
        <section key={section.key} className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-ink">{section.title}</h2>
            <Link href={section.href} className="text-sm font-semibold text-brand hover:underline">View all</Link>
          </div>
          {loading ? (
            <p role="status" className="rounded-2xl border border-border bg-surface p-5 text-sm text-muted">Loading listings…</p>
          ) : errors[section.key] ? (
            <div role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/10 p-4 text-sm text-rose-700 dark:text-rose-200">
              <p>{errors[section.key]}</p>
              <button type="button" onClick={retryCatalog} className="mt-2 font-semibold underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
                Try again
              </button>
            </div>
          ) : catalog[section.key]?.length ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {catalog[section.key].map((record) => {
                const path = section.kind === "merchant" ? "/shops" : section.kind === "product" ? "/products" : "/services";
                const owner = record.shop?.name || record.provider?.display_name || record.merchant?.business_name;
                const recordPrice = price(record);
                return (
                  <Link key={record.id} href={`${path}/${record.id}`} className="overflow-hidden rounded-2xl border border-border bg-surface transition hover:border-brand/40">
                    <div
                      className="h-32 bg-gradient-to-br from-brand/10 to-aqua/10 bg-cover bg-center"
                      style={record.image_url ? { backgroundImage: `url("${record.image_url}")` } : undefined}
                    />
                    <div className="p-4">
                      <p className="text-xs uppercase tracking-wider text-muted">{record.category || section.title}</p>
                      <h3 className="mt-1 font-semibold text-ink">{record.name}</h3>
                      {owner && <p className="mt-1 text-xs text-muted">{owner}</p>}
                      {recordPrice && <p className="mt-3 text-sm font-bold text-brand">{recordPrice}</p>}
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <p className="rounded-2xl border border-border bg-surface p-5 text-sm text-muted">No approved listings are available right now.</p>
          )}
        </section>
      ))}
    </div>
  );
}
