"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ChevronDown, MapPin } from "lucide-react";

const defaultProfile = {
  name: "Ryt",
  location: "Ngong, Nairobi",
  locationHint: "Selected delivery area",
};

export default function CustomerHeader({ profile = defaultProfile }) {
  const customerNameRef = useRef(null);
  const locationRef = useRef(null);
  const customerName = profile.name || defaultProfile.name;
  const location = profile.location || defaultProfile.location;

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const storedName = window.localStorage.getItem("picknpay_customer_name");
    const storedLocation = window.localStorage.getItem(
      "picknpay_customer_location",
    );

    if (storedName && customerNameRef.current) {
      customerNameRef.current.textContent = `Welcome, ${storedName}`;
    }

    if (storedLocation && locationRef.current) {
      locationRef.current.textContent = storedLocation;
    }

    return undefined;
  }, []);

  return (
    <header className="mb-4 rounded-[24px] border border-white/10 bg-white/[0.025] px-4 py-4 backdrop-blur-md sm:px-6 sm:py-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted">
            Welcome back
          </p>
          <h1
            ref={customerNameRef}
            className="mt-1 truncate text-2xl font-bold tracking-tight text-ink sm:text-3xl"
          >
            Welcome, {customerName}
          </h1>
        </div>

        <div className="flex w-fit max-w-full items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-ink shadow-sm backdrop-blur-md">
          <MapPin className="h-4 w-4 shrink-0 text-aqua" aria-hidden="true" />
          <span ref={locationRef} className="truncate font-medium">
            {location}
          </span>
          <button
            type="button"
            aria-label="Select delivery location"
            className="ml-1 shrink-0 rounded-full p-1 text-muted transition hover:bg-white/10 hover:text-ink"
          >
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3 text-sm text-muted">
        <Link href="/dashboard" className="font-medium text-ink hover:text-brand">
          Dashboard
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/marketplace" className="hover:text-brand">
          Marketplace
        </Link>
      </div>
    </header>
  );
}
