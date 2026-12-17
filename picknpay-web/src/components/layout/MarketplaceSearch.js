"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import SearchBar from "@/components/ui/SearchBar";

const searchScopes = [
  { value: "products", label: "Products", placeholder: "Search products" },
  { value: "shops", label: "Shops", placeholder: "Find a local shop" },
  { value: "services", label: "Services", placeholder: "Search local services" },
];

export default function MarketplaceSearch({ className = "" }) {
  const [scope, setScope] = useState("products");
  const activeScope = searchScopes.find((option) => option.value === scope);

  return (
    <form
      action={`/${scope}`}
      method="get"
      role="search"
      aria-label="Search the PicknPay marketplace"
      className={`flex min-w-0 gap-2 ${className}`}
    >
      <label className="relative shrink-0">
        <span className="sr-only">Search in</span>
        <select
          value={scope}
          onChange={(event) => setScope(event.target.value)}
          aria-label="Search in"
          className="h-11 max-w-32 appearance-none rounded-xl border border-border bg-surface px-3 pr-7 text-xs font-semibold text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20 sm:max-w-none sm:px-4 sm:text-sm"
        >
          {searchScopes.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <span aria-hidden="true" className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted">⌄</span>
      </label>

      <SearchBar
        key={scope}
        name="search"
        placeholder={activeScope.placeholder}
        className="min-w-0 flex-1"
      />
      <button
        type="submit"
        aria-label={activeScope.placeholder}
        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-shopping-brand text-white transition-colors hover:bg-shopping-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <Search size={18} aria-hidden="true" />
      </button>
    </form>
  );
}
