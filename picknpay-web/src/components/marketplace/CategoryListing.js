"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { authApi } from "@/lib/api";
import ProductGrid from "@/components/products/ProductGrid";

const catalogApi = {
  merchant: authApi.marketplaceShops,
  product: authApi.marketplaceProducts,
  service: authApi.marketplaceServices,
};

const catalogLabels = {
  merchant: "Shops",
  product: "Products",
  service: "Services",
};

export default function CategoryListing({
  title,
  description,
  kind = "merchant",
  category = "",
  searchPlaceholder = "Search listings",
  initialSearch = "",
  breadcrumb = [{ label: "Marketplace", href: "/marketplace" }],
}) {
  const [records, setRecords] = useState([]);
  const [meta, setMeta] = useState(null);
  const [query, setQuery] = useState(initialSearch);
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [filterCategory, setFilterCategory] = useState(category.split("-").join(" "));
  const [categoryInput, setCategoryInput] = useState(category.split("-").join(" "));
  const [sort, setSort] = useState("created_at");
  const [direction, setDirection] = useState("desc");
  const [minPriceInput, setMinPriceInput] = useState("");
  const [maxPriceInput, setMaxPriceInput] = useState("");
  const [minPriceCents, setMinPriceCents] = useState(undefined);
  const [maxPriceCents, setMaxPriceCents] = useState(undefined);
  const [filterError, setFilterError] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadRecords = useCallback(async (signal) => {
    setLoading(true);
    setError("");
    try {
      const response = await catalogApi[kind](
        {
          search: query.trim() || undefined,
          category: filterCategory.trim() || undefined,
          sort,
          direction,
          min_price_cents: minPriceCents,
          max_price_cents: maxPriceCents,
          page,
          per_page: 24,
        },
        { signal },
      );
      setRecords(response.data || []);
      setMeta(response.meta || null);
    } catch (requestError) {
      if (signal.aborted) return;
      setError(requestError.data?.message || "Listings could not be loaded.");
      setRecords([]);
      setMeta(null);
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [direction, filterCategory, kind, maxPriceCents, minPriceCents, page, query, sort]);

  useEffect(() => {
    const controller = new AbortController();
    window.queueMicrotask(() => loadRecords(controller.signal));
    return () => controller.abort();
  }, [loadRecords]);

  const backHref = kind === "merchant" ? "/shops" : kind === "product" ? "/products" : "/services";
  const detailHref = (record) => `${backHref}/${record.id}`;
  const displayPrice = (record) => {
    if (record.price_cents == null) return null;
    const cents = Number(record.price_cents);
    return Number.isFinite(cents)
      ? `KSh ${(cents / 100).toLocaleString("en-KE", { maximumFractionDigits: 2 })}`
      : null;
  };

  function applyFilters(event) {
    event.preventDefault();
    setFilterError("");

    const minPrice = minPriceInput.trim() === "" ? undefined : Number(minPriceInput);
    const maxPrice = maxPriceInput.trim() === "" ? undefined : Number(maxPriceInput);

    if (
      (minPrice !== undefined && (!Number.isFinite(minPrice) || minPrice < 0))
      || (maxPrice !== undefined && (!Number.isFinite(maxPrice) || maxPrice < 0))
    ) {
      setFilterError("Prices must be zero or greater.");
      return;
    }

    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
      setFilterError("Minimum price must not exceed maximum price.");
      return;
    }

    setQuery(searchInput.trim());
    setFilterCategory(categoryInput.trim());
    setMinPriceCents(minPrice === undefined ? undefined : Math.round(minPrice * 100));
    setMaxPriceCents(maxPrice === undefined ? undefined : Math.round(maxPrice * 100));
    setPage(1);
  }

  function clearFilters() {
    setSearchInput("");
    setCategoryInput("");
    setQuery("");
    setFilterCategory("");
    setMinPriceInput("");
    setMaxPriceInput("");
    setMinPriceCents(undefined);
    setMaxPriceCents(undefined);
    setSort("created_at");
    setDirection("desc");
    setFilterError("");
    setPage(1);
  }

  return (
    <div className={`${kind === "product" ? "shopping-page" : ""} space-y-6 pb-20`}>
      <section className={kind === "product"
        ? "rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-6"
        : "neo-royal-panel rounded-[28px] p-4 sm:p-6"}
      >
        <nav className="mb-4 flex flex-wrap items-center gap-2 text-sm text-muted" aria-label="Breadcrumb">
          {breadcrumb.map((crumb, index) => (
            <div key={`${crumb.href}-${crumb.label}`} className="flex items-center gap-2">
              {index > 0 && <span aria-hidden="true">/</span>}
              <Link href={crumb.href} className="hover:text-ink">{crumb.label}</Link>
            </div>
          ))}
        </nav>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[0.7rem] font-semibold uppercase tracking-[0.28em] text-brand">
              {catalogLabels[kind]}
            </p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.06em] text-ink">{title}</h1>
          </div>
          <span className="rounded-full border border-border bg-surface px-3 py-2 text-sm text-muted">
            {meta ? `${meta.total} results` : "Marketplace"}
          </span>
        </div>
        {description && <p className="mt-4 max-w-2xl text-sm leading-6 text-muted">{description}</p>}

        <form
          className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-[1fr_1fr_180px_auto]"
          onSubmit={applyFilters}
        >
          <label>
            <span className="sr-only">{searchPlaceholder}</span>
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder={searchPlaceholder}
              className="w-full rounded-full border border-border bg-surface px-4 py-3 text-sm text-ink outline-none focus:border-brand"
            />
          </label>
          <label>
            <span className="sr-only">Category</span>
            <input
              value={categoryInput}
              onChange={(event) => setCategoryInput(event.target.value)}
              placeholder="Category (optional)"
              className="w-full rounded-full border border-border bg-surface px-4 py-3 text-sm text-ink outline-none focus:border-brand"
            />
          </label>
          {(kind === "product" || kind === "service") && (
            <>
              <label>
                <span className="sr-only">Minimum price in Kenya shillings</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={minPriceInput}
                  onChange={(event) => setMinPriceInput(event.target.value)}
                  placeholder="Min price (KSh)"
                  className="w-full rounded-full border border-border bg-surface px-4 py-3 text-sm text-ink outline-none focus:border-brand"
                />
              </label>
              <label>
                <span className="sr-only">Maximum price in Kenya shillings</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={maxPriceInput}
                  onChange={(event) => setMaxPriceInput(event.target.value)}
                  placeholder="Max price (KSh)"
                  className="w-full rounded-full border border-border bg-surface px-4 py-3 text-sm text-ink outline-none focus:border-brand"
                />
              </label>
            </>
          )}
          <div className="flex gap-2 md:col-span-2 xl:col-span-1">
            <label className="sr-only" htmlFor="catalog-sort">Sort listings</label>
            <select
              id="catalog-sort"
              value={sort}
              onChange={(event) => {
                setSort(event.target.value);
                setPage(1);
              }}
              className="min-w-0 flex-1 rounded-full border border-border bg-surface px-3 py-3 text-sm text-ink"
            >
              <option value="created_at">Recently added</option>
              <option value="name">Name</option>
              {(kind === "product" || kind === "service") && <option value="price_cents">Price</option>}
            </select>
            <label className="sr-only" htmlFor="catalog-direction">Sort direction</label>
            <select
              id="catalog-direction"
              value={direction}
              onChange={(event) => {
                setDirection(event.target.value);
                setPage(1);
              }}
              className="min-w-0 flex-1 rounded-full border border-border bg-surface px-3 py-3 text-sm text-ink"
            >
              <option value="asc">Ascending</option>
              <option value="desc">Descending</option>
            </select>
          </div>
          <div className="flex gap-2 md:col-span-2 xl:col-span-1">
            <button type="submit" className="flex-1 rounded-full bg-brand px-4 py-3 text-sm font-semibold text-white hover:brightness-110">Search</button>
            <button type="button" onClick={clearFilters} className="flex-1 rounded-full border border-border bg-surface px-4 py-3 text-sm font-semibold text-ink">Clear</button>
          </div>
        </form>
        {filterError && <p role="alert" className="mt-3 text-sm text-rose-600">{filterError}</p>}
      </section>

      {loading ? (
        <p role="status" className="rounded-2xl border border-border bg-surface p-6 text-sm text-muted">Loading listings…</p>
      ) : error ? (
        <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">{error}</p>
      ) : records.length === 0 ? (
        <section className="rounded-[28px] border border-dashed border-border bg-surface-soft p-10 text-center">
          <p className="text-lg font-bold text-ink">No approved listings found.</p>
          <p className="mt-2 text-sm text-muted">Try another search or category.</p>
        </section>
      ) : (
        <>
          {kind === "product" ? (
            <ProductGrid products={records} />
          ) : (
            <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {records.map((record) => {
                const seller = record.shop?.name || record.merchant?.business_name || record.provider?.display_name;
                const imageUrl = record.image_url;
                const price = displayPrice(record);
                return (
                  <article key={record.id} className="glass-panel overflow-hidden rounded-[24px]">
                    <div
                      aria-label={imageUrl ? record.name : undefined}
                      role={imageUrl ? "img" : undefined}
                      className="h-44 bg-gradient-to-br from-[#f4f1fb] to-[#e9f8f8] bg-cover bg-center"
                      style={imageUrl ? { backgroundImage: `url("${imageUrl}")` } : undefined}
                    />
                    <div className="space-y-3 p-4">
                      <span className="rounded-full border border-brand/20 bg-brand/10 px-2 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-brand">
                        {record.category || catalogLabels[kind]}
                      </span>
                      <div>
                        <h2 className="text-xl font-extrabold tracking-[-0.05em] text-ink">{record.name}</h2>
                        {seller && <p className="mt-1 text-sm text-muted">{seller}</p>}
                      </div>
                      {record.description && <p className="line-clamp-3 text-sm leading-6 text-muted">{record.description}</p>}
                      <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
                        <p className="text-lg font-extrabold text-ink">{price || "View listing"}</p>
                        <Link href={detailHref(record)} className="rounded-full bg-brand px-3 py-2 text-xs font-semibold text-white hover:brightness-110">
                          View details
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>
          )}
          {meta?.last_page > 1 && (
            <nav aria-label="Catalog pagination" className="flex flex-wrap items-center justify-center gap-3 text-sm text-muted">
              <button
                type="button"
                disabled={meta.current_page <= 1}
                onClick={() => setPage((current) => current - 1)}
                className="rounded-full border border-border bg-surface px-4 py-2 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <span className="rounded-full border border-border bg-surface px-4 py-2">
                Page {meta.current_page} of {meta.last_page}
              </span>
              <button
                type="button"
                disabled={meta.current_page >= meta.last_page}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-full border border-border bg-surface px-4 py-2 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
