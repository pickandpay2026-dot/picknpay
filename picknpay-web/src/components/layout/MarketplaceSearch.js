"use client";

import { Search } from "lucide-react";
import SearchBar from "@/components/ui/SearchBar";

export default function MarketplaceSearch({ className = "" }) {
  return (
    <form
      action="/products"
      method="get"
      role="search"
      aria-label="Search products"
      className={`flex min-w-0 gap-2 ${className}`}
    >
      <SearchBar
        name="search"
        placeholder="Search products"
        className="min-w-0 flex-1"
      />
      <button
        type="submit"
        aria-label="Search products"
        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand text-white transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
      >
        <Search size={18} aria-hidden="true" />
      </button>
    </form>
  );
}
