"use client";

import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { useEffect, useState } from "react";
import { authApi } from "@/lib/api";
import { useAuth } from "@/lib/AuthContext";

function getItemCount(items = []) {
  return items.reduce((total, item) => {
    const quantity = Number(item.quantity);
    return Number.isFinite(quantity) && quantity > 0 ? total + quantity : total;
  }, 0);
}

export default function CartButton({ className = "" }) {
  const { token, isAuthenticated, isCustomer } = useAuth();
  const [cartCount, setCartCount] = useState({ token: null, count: null });
  const count = isAuthenticated && isCustomer && cartCount.token === token
    ? cartCount.count
    : null;

  useEffect(() => {
    if (!token || !isAuthenticated || !isCustomer) return undefined;

    let requestController;

    async function loadCount() {
      requestController?.abort();
      requestController = new AbortController();
      const { signal } = requestController;

      try {
        const response = await authApi.getCart(token, { signal });
        if (!signal.aborted) setCartCount({ token, count: getItemCount(response.data?.items) });
      } catch {
        if (!signal.aborted) setCartCount({ token, count: null });
      }
    }

    window.addEventListener("picknpay:cart-updated", loadCount);
    loadCount();

    return () => {
      requestController?.abort();
      window.removeEventListener("picknpay:cart-updated", loadCount);
    };
  }, [isAuthenticated, isCustomer, token]);

  if (isAuthenticated && !isCustomer) return null;

  return (
    <Link
      href="/cart"
      aria-label={count === null ? "Shopping cart" : `Shopping cart, ${count} items`}
      className={`relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-ink transition-colors hover:border-brand/50 hover:bg-surface-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${className}`}
    >
      <ShoppingCart size={19} aria-hidden="true" />
      {count > 0 && (
        <span className="absolute -right-1.5 -top-1.5 inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold leading-none text-white">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
