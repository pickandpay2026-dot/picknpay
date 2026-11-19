"use client";

import Link from "next/link";
import Image from "next/image";
import { Search, SlidersHorizontal, Star } from "lucide-react";
import { useMemo, useState } from "react";

const defaultSortOptions = [
  { value: "featured", label: "Featured" },
  { value: "highest-rated", label: "Highest rated" },
  { value: "most-reviewed", label: "Most reviewed" },
  { value: "most-ordered", label: "Most ordered" },
  { value: "most-visited", label: "Most visited" },
  { value: "lowest-price", label: "Lowest price" },
  { value: "highest-price", label: "Highest price" },
];

export default function CategoryListing({
  title,
  description,
  items = [],
  kind = "merchant",
  searchPlaceholder = "Search listings",
  breadcrumb = [{ label: "Marketplace", href: "/marketplace" }],
}) {
  const [query, setQuery] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minRating, setMinRating] = useState("");
  const [sortBy, setSortBy] = useState("featured");
  const [visibleCount, setVisibleCount] = useState(6);

  const filteredItems = useMemo(() => {
    const normalized = items.filter((item) => {
      const matchesText =
        !query ||
        [item.name, item.merchant, item.provider, item.category]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase());

      const itemPrice = Number(item.price ?? 0);
      const matchesMinPrice = !minPrice || itemPrice >= Number(minPrice);
      const matchesMaxPrice = !maxPrice || itemPrice <= Number(maxPrice);
      const itemRating = Number(item.rating ?? 0);
      const matchesRating = !minRating || itemRating >= Number(minRating);

      return matchesText && matchesMinPrice && matchesMaxPrice && matchesRating;
    });

    const sorted = [...normalized].sort((a, b) => {
      switch (sortBy) {
        case "highest-rated":
          return (Number(b.rating) || 0) - (Number(a.rating) || 0);
        case "most-reviewed":
          return (Number(b.reviewCount) || 0) - (Number(a.reviewCount) || 0);
        case "most-ordered":
          return (Number(b.orders) || 0) - (Number(a.orders) || 0);
        case "most-visited":
          return (Number(b.visits) || 0) - (Number(a.visits) || 0);
        case "lowest-price":
          return (Number(a.price) || 0) - (Number(b.price) || 0);
        case "highest-price":
          return (Number(b.price) || 0) - (Number(a.price) || 0);
        default:
          return (Number(b.orders) || 0) - (Number(a.orders) || 0) || (Number(b.rating) || 0) - (Number(a.rating) || 0);
      }
    });

    return sorted;
  }, [items, query, minPrice, maxPrice, minRating, sortBy]);

  const visibleItems = filteredItems.slice(0, visibleCount);

  function resetFilters() {
    setQuery("");
    setMinPrice("");
    setMaxPrice("");
    setMinRating("");
    setSortBy("featured");
    setVisibleCount(6);
  }

  return (
    <div className="space-y-6 pb-20">
      <section className="rounded-[28px] bg-[#f8f7fb] p-4 ring-1 ring-[#e7e3ed] shadow-[0_18px_40px_rgba(32,32,51,0.04)] sm:p-6">
        <nav className="mb-4 flex flex-wrap items-center gap-2 text-sm text-[#686879]">
          {breadcrumb.map((crumb, index) => (
            <div key={crumb.href} className="flex items-center gap-2">
              {index > 0 && <span aria-hidden="true">/</span>}
              <Link href={crumb.href} className="hover:text-[#202033]">
                {crumb.label}
              </Link>
            </div>
          ))}
        </nav>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[0.7rem] font-semibold uppercase tracking-[0.28em] text-[#6750a4]">
              {kind === "merchant" ? "Merchants" : "Services"}
            </p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.06em] text-[#202033]">
              {title}
            </h1>
          </div>
          <div className="flex items-center gap-2 rounded-full bg-white px-3 py-2 text-sm text-[#686879] ring-1 ring-[#e7e3ed]">
            <SlidersHorizontal className="h-4 w-4 text-[#6750a4]" aria-hidden="true" />
            <span>{filteredItems.length} results</span>
          </div>
        </div>

        <p className="mt-4 max-w-2xl text-sm leading-6 text-[#686879]">{description}</p>

        <div className="mt-5 grid gap-3 lg:grid-cols-[1.5fr_0.6fr_0.6fr_0.6fr_0.8fr]">
          <label className="relative block">
            <span className="sr-only">Search listings</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#686879]" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={searchPlaceholder}
              className="w-full rounded-full border border-[#e7e3ed] bg-white px-4 py-3 pl-10 text-sm text-[#202033] outline-none transition focus:border-[#6750a4] focus:ring-2 focus:ring-[#c5a8ff]/25"
            />
          </label>

          <input
            type="number"
            min="0"
            value={minPrice}
            onChange={(event) => setMinPrice(event.target.value)}
            placeholder="Min price"
            className="rounded-full border border-[#e7e3ed] bg-white px-3 py-3 text-sm text-[#202033] outline-none transition focus:border-[#6750a4] focus:ring-2 focus:ring-[#c5a8ff]/25"
          />

          <input
            type="number"
            min="0"
            value={maxPrice}
            onChange={(event) => setMaxPrice(event.target.value)}
            placeholder="Max price"
            className="rounded-full border border-[#e7e3ed] bg-white px-3 py-3 text-sm text-[#202033] outline-none transition focus:border-[#6750a4] focus:ring-2 focus:ring-[#c5a8ff]/25"
          />

          <select
            value={minRating}
            onChange={(event) => setMinRating(event.target.value)}
            className="rounded-full border border-[#e7e3ed] bg-white px-3 py-3 text-sm text-[#202033] outline-none transition focus:border-[#6750a4] focus:ring-2 focus:ring-[#c5a8ff]/25"
            aria-label="Minimum rating"
          >
            <option value="">Min rating</option>
            <option value="4">4 stars +</option>
            <option value="4.5">4.5 stars +</option>
            <option value="4.8">4.8 stars +</option>
          </select>

          <select
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
            className="rounded-full border border-[#e7e3ed] bg-white px-3 py-3 text-sm text-[#202033] outline-none transition focus:border-[#6750a4] focus:ring-2 focus:ring-[#c5a8ff]/25"
            aria-label="Sort listings"
          >
            {defaultSortOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {(query || minPrice || maxPrice || minRating || sortBy !== "featured") && (
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-full border border-[#e7e3ed] bg-white px-3 py-2 text-xs font-semibold text-[#202033] transition hover:border-[#6750a4] hover:text-[#6750a4]"
            >
              Reset filters
            </button>
          </div>
        )}
      </section>

      {!visibleItems.length ? (
        <section className="rounded-[28px] border border-dashed border-[#d9d0f7] bg-[#f6f2ff] p-10 text-center">
          <p className="text-lg font-bold text-[#202033]">No matching listings found.</p>
          <p className="mt-2 text-sm text-[#686879]">
            Try widening the price range or removing a filter for more results.
          </p>
        </section>
      ) : (
        <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {visibleItems.map((item) => (
            <article key={item.id} className="overflow-hidden rounded-[24px] border border-[#e7e3ed] bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <div className="relative h-48 overflow-hidden bg-[#f4f1fb]">
                <Image
                  src={item.image}
                  alt={item.name}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover"
                />
              </div>

              <div className="space-y-3 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-[#f2eff9] px-2 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-[#6750a4]">
                    {item.category || (kind === "merchant" ? "Merchant" : "Service")}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#fdf7fe] px-2 py-1 text-[0.7rem] font-semibold text-[#202033]">
                    <Star className="h-3.5 w-3.5 fill-[#f7cde5] text-[#f7cde5]" aria-hidden="true" />
                    {Number(item.rating || 0).toFixed(1)}
                  </span>
                </div>

                <div>
                  <h2 className="text-xl font-extrabold tracking-[-0.05em] text-[#202033]">
                    {item.name}
                  </h2>
                  <p className="mt-1 text-sm text-[#686879]">
                    {item.merchant || item.provider || "Local provider"}
                  </p>
                </div>

                <p className="text-sm leading-6 text-[#686879]">{item.description}</p>

                <div className="flex items-center justify-between gap-3 border-t border-[#e7e3ed] pt-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.12em] text-[#686879]">From</p>
                    <p className="mt-1 text-lg font-extrabold text-[#202033]">
                      KSh {Number(item.price || 0).toLocaleString()}
                    </p>
                  </div>

                  <Link
                    href={item.href}
                    className="inline-flex items-center gap-2 rounded-full bg-[#202033] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#6750a4]"
                  >
                    View details
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}

      {visibleItems.length > 0 && visibleCount < filteredItems.length && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setVisibleCount((count) => count + 6)}
            className="rounded-full border border-[#e7e3ed] bg-white px-4 py-2.5 text-sm font-semibold text-[#202033] transition hover:border-[#6750a4] hover:text-[#6750a4]"
          >
            Load more
          </button>
        </div>
      )}
    </div>
  );
}
