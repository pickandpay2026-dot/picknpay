"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { authApi } from "@/lib/api";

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
  breadcrumb = [{ label: "Marketplace", href: "/marketplace" }],
}) {
  const [records, setRecords] = useState([]);
  const [meta, setMeta] = useState(null);
  const [query, setQuery] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [filterCategory, setFilterCategory] = useState(category.split("-").join(" "));
  const [categoryInput, setCategoryInput] = useState(category.split("-").join(" "));
  const [sort, setSort] = useState("created_at");
  const [direction, setDirection] = useState("desc");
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
  }, [direction, filterCategory, kind, page, query, sort]);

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

  return (
    <div className="space-y-6 pb-20">
      <section className="glass-panel rounded-[28px] p-4 sm:p-6">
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
          className="mt-5 grid gap-3 sm:grid-cols-[1fr_1fr_auto]"
          onSubmit={(event) => {
            event.preventDefault();
            setQuery(searchInput.trim());
            setFilterCategory(categoryInput.trim());
            setPage(1);
          }}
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
          <div className="flex gap-2">
            <label className="sr-only" htmlFor="catalog-sort">Sort listings</label>
            <select
              id="catalog-sort"
              value={sort}
              onChange={(event) => {
                setSort(event.target.value);
                setDirection(event.target.value === "created_at" ? "desc" : "asc");
                setPage(1);
              }}
              className="min-w-0 flex-1 rounded-full border border-border bg-surface px-3 py-3 text-sm text-ink"
            >
              <option value="created_at">Recently added</option>
              <option value="name">Name</option>
              {(kind === "product" || kind === "service") && <option value="price_cents">Price</option>}
            </select>
            <button type="submit" className="rounded-full bg-brand px-4 py-3 text-sm font-semibold text-white hover:brightness-110">
              Search
            </button>
          </div>
        </form>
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
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full border border-brand/20 bg-brand/10 px-2 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-brand">
                      {record.category || catalogLabels[kind]}
                    </span>
                    {record.stock !== undefined && (
                      <span className="text-xs text-muted">{record.stock} available</span>
                    )}
                    {!loading && !error && meta?.last_page > 1 && (
                      <div className="flex items-center justify-between text-sm text-muted">
                        <button type="button" disabled={meta.current_page <= 1} onClick={() => setPage((current) => current - 1)} className="rounded-full border border-border bg-surface px-4 py-2 disabled:opacity-40">Previous</button>
                        <span>Page {meta.current_page} of {meta.last_page}</span>
                        <button type="button" disabled={meta.current_page >= meta.last_page} onClick={() => setPage((current) => current + 1)} className="rounded-full border border-border bg-surface px-4 py-2 disabled:opacity-40">Next</button>
                      </div>
                    )}
                  </div>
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
    </div>
  );
}
