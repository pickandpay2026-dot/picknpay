"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, BriefcaseBusiness, Package, Store, Wrench } from "lucide-react";
import { formatCents } from "@/lib/money";

const columns = [
  {
    key: "shops",
    title: "Local shops",
    description: "Meet businesses in your community.",
    href: "/shops",
    kind: "shop",
    icon: Store,
  },
  {
    key: "products",
    title: "Products",
    description: "Browse items currently available to order.",
    href: "/products",
    kind: "product",
    icon: Package,
  },
  {
    key: "services",
    title: "Local services",
    description: "Find a service for home and everyday life.",
    href: "/services",
    kind: "service",
    icon: Wrench,
  },
];

function recordHref(kind, record) {
  return `/${kind === "shop" ? "shops" : kind === "product" ? "products" : "services"}/${record.id}`;
}

function recordOwner(kind, record) {
  if (kind === "product") return record.shop?.name;
  if (kind === "service") return record.provider?.display_name;
  return record.address_line;
}

function recordPrice(kind, record) {
  if (kind === "shop" || record.price_cents == null) return null;
  return formatCents(record.price_cents);
}

function ListingCard({ kind, record }) {
  const owner = recordOwner(kind, record);
  const price = recordPrice(kind, record);
  const image = kind === "product" ? record.image_url : null;

  return (
    <Link
      href={recordHref(kind, record)}
      className="group flex min-h-28 min-w-0 items-center gap-3 rounded-2xl border border-border bg-shopping-surface p-3 transition hover:border-brand/30 hover:shadow-[0_10px_30px_rgba(35,24,55,0.08)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:p-3.5"
    >
      <span className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-brand/10 via-shopping-surface-raised to-aqua/10 text-2xl font-black uppercase text-brand/50">
        {image ? (
          <Image src={image} alt="" fill unoptimized sizes="64px" className="object-cover" />
        ) : (
          record.name.slice(0, 1)
        )}
      </span>

      <span className="min-w-0 flex-1">
        <span className="block truncate text-[10px] font-bold uppercase tracking-[0.12em] text-brand">
          {record.category || (kind === "shop" ? "Local business" : kind === "product" ? "Product" : "Service")}
        </span>
        <span className="mt-1 block line-clamp-2 text-sm font-bold leading-5 text-shopping-ink group-hover:text-brand">
          {record.name}
        </span>
        {owner && <span className="mt-1 block truncate text-xs shopping-muted">{owner}</span>}
        {price && <span className="mt-1 block text-xs font-bold text-shopping-ink">{price}</span>}
      </span>

      <ArrowRight size={16} className="shrink-0 text-shopping-ink/35 transition group-hover:translate-x-0.5 group-hover:text-brand" aria-hidden="true" />
    </Link>
  );
}

export default function MarketplaceColumns({ catalog }) {
  const [filters, setFilters] = useState({});
  const hasListings = columns.some(({ key }) => catalog[key]?.length);
  const hasUnavailableCatalog = columns.some(({ key }) => catalog.unavailable?.[key]);

  return (
    <section
      id="marketplace"
      aria-labelledby="marketplace-showcase-title"
      className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8"
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">
            Browse PicknPay
          </p>
          <h2 id="marketplace-showcase-title" className="mt-2 text-3xl font-extrabold tracking-tight text-shopping-ink sm:text-4xl">
            Find what you need, close to home.
          </h2>
          <p className="mt-3 text-sm leading-6 shopping-muted sm:text-base">
            Explore approved shop, product, and service listings from the live marketplace.
          </p>
        </div>

        <Link href="/marketplace" className="inline-flex min-h-11 w-fit items-center gap-2 rounded-xl border border-border bg-shopping-surface px-4 text-sm font-bold text-shopping-ink transition hover:border-brand/30 hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
          Browse all categories <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>

      {!hasListings ? (
        <div className="mt-7 rounded-3xl border border-dashed border-border bg-shopping-surface p-7 sm:p-10">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand/10 text-brand">
            <BriefcaseBusiness size={22} aria-hidden="true" />
          </div>
          <h3 className="mt-4 text-lg font-bold text-shopping-ink">
            {hasUnavailableCatalog ? "Marketplace listings could not be loaded" : "No approved listings yet"}
          </h3>
          <p className="mt-2 max-w-xl text-sm leading-6 shopping-muted">
            {hasUnavailableCatalog
              ? "Try again to reconnect and see the latest approved shops, products, and services."
              : "New shops, products, and services will appear here after they are approved. Create an account to join the marketplace."}
          </p>
          {hasUnavailableCatalog ? (
            <a href="/" className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-shopping-brand px-4 text-sm font-bold text-white transition hover:bg-shopping-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
              Try again
            </a>
          ) : (
            <Link href="/register" className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-shopping-brand px-4 text-sm font-bold text-white transition hover:bg-shopping-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
              Create an account
            </Link>
          )}
        </div>
      ) : (
        <div className="mt-7 grid gap-4 lg:grid-cols-3">
          {columns.map(({ key, title, description, href, kind, icon: Icon }) => {
            const listings = catalog[key] || [];
            const categories = [...new Set(listings.map((record) => record.category).filter(Boolean))];
            const activeFilter = filters[key] || "All";
            const filteredListings = listings.filter((record) => activeFilter === "All" || record.category === activeFilter);

            return (
              <article key={key} className="flex min-w-0 flex-col rounded-3xl border border-border bg-shopping-surface p-4 shadow-[0_12px_35px_rgba(35,24,55,0.05)] sm:p-5">
                <header className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                      <Icon size={19} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-bold text-shopping-ink">{title}</h3>
                      <p className="mt-1 text-xs leading-5 shopping-muted">{description}</p>
                    </div>
                  </div>
                  <Link href={href} aria-label={`View all ${title.toLowerCase()}`} className="shrink-0 rounded-lg p-2 text-brand transition hover:bg-brand/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
                    <ArrowRight size={17} aria-hidden="true" />
                  </Link>
                </header>

                {categories.length > 1 && (
                  <div className="mt-4 flex gap-2 overflow-x-auto pb-1" aria-label={`${title} filters`}>
                    {["All", ...categories].map((category) => (
                      <button
                        key={category}
                        type="button"
                        aria-pressed={activeFilter === category}
                        onClick={() => setFilters((current) => ({ ...current, [key]: category }))}
                        className={`min-h-8 shrink-0 rounded-full border px-3 text-[11px] font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${activeFilter === category ? "border-brand bg-brand/10 text-brand" : "border-border text-shopping-muted hover:border-brand/30 hover:text-brand"}`}
                      >
                        {category}
                      </button>
                    ))}
                  </div>
                )}

                <div className="mt-4 flex flex-1 flex-col gap-2.5">
                  {filteredListings.map((record) => (
                    <ListingCard key={record.id} kind={kind} record={record} />
                  ))}
                  {!listings.length && (
                    <p className="rounded-2xl border border-dashed border-border px-4 py-5 text-sm shopping-muted">
                      {catalog.unavailable?.[key]
                        ? `Could not load ${title.toLowerCase()} right now.`
                        : `No approved ${title.toLowerCase()} are available yet.`}
                    </p>
                  )}
                  {listings.length > 0 && !filteredListings.length && (
                    <p className="rounded-2xl border border-dashed border-border px-4 py-5 text-sm shopping-muted">
                      No listings in this category.
                    </p>
                  )}
                </div>

                <Link href={href} className="mt-4 inline-flex min-h-10 items-center justify-between rounded-xl bg-shopping-canvas px-3.5 text-xs font-bold text-shopping-ink transition hover:bg-brand/10 hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
                  Explore {title.toLowerCase()} <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
