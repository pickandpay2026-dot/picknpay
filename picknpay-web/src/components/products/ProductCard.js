"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { authApi } from "@/lib/api";
import { useAuth } from "@/lib/AuthContext";

function formatProductPrice(priceCents) {
  if (priceCents == null || priceCents === "") return "Price not specified";
  const cents = Number(priceCents);
  if (!Number.isFinite(cents)) return "Price not specified";

  const amount = (cents / 100).toLocaleString("en-KE", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return `KSh ${amount}`;
}

export default function ProductCard({ product }) {
  const { token, isCustomer } = useAuth();
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const stock = product.stock == null ? null : Number(product.stock);
  const hasAvailability = typeof product.is_available === "boolean" || stock !== null;
  const isAvailable = product.is_available !== false && (stock === null || stock > 0);
  const availabilityLabel = product.is_available === false
    ? "Unavailable"
    : stock !== null && stock <= 0
      ? "Sold out"
      : hasAvailability
        ? "In stock"
        : null;
  const shopName = product.shop?.name || product.merchant?.business_name;

  async function addToCart() {
    if (!token || !isCustomer || !isAvailable || adding) return;

    setAdding(true);
    setMessage("");
    setError("");

    try {
      await authApi.addCartItem(token, { product_id: product.id, quantity: 1 });
      setMessage("Added to cart.");
    } catch (requestError) {
      setError(requestError.data?.message || "Could not add this product to the cart.");
    } finally {
      setAdding(false);
    }
  }

  return (
    <article className="shopping-surface flex h-full flex-col overflow-hidden rounded-2xl border shadow-sm transition-shadow hover:shadow-md">
      <Link
        href={`/products/${product.id}`}
        aria-label={`View ${product.name}`}
        className="relative block aspect-square overflow-hidden bg-shopping-surface-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus"
      >
        {product.image_url ? (
          <Image
            src={product.image_url}
            alt={product.name}
            fill
            unoptimized
            sizes="(max-width: 639px) 100vw, (max-width: 1279px) 50vw, 33vw"
            className="object-cover transition-transform duration-300 motion-reduce:transition-none hover:scale-[1.02]"
          />
        ) : (
          <span className="flex h-full items-center justify-center text-sm shopping-muted">
            No product photo
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex min-h-6 items-center justify-between gap-2">
          <p className="truncate text-xs font-medium uppercase tracking-wide shopping-muted">
            {product.category || "Product"}
          </p>
          {availabilityLabel && (
            <Badge tone={isAvailable ? "success" : "muted"} className="shrink-0">
              {availabilityLabel}
            </Badge>
          )}
        </div>

        <Link href={`/products/${product.id}`} className="mt-2 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">
          <h2 className="line-clamp-2 min-h-11 text-base font-semibold leading-5 text-shopping-ink">
            {product.name}
          </h2>
        </Link>
        {shopName && <p className="mt-1 truncate text-sm shopping-muted">{shopName}</p>}
        {product.description && (
          <p className="mt-2 line-clamp-2 text-sm leading-5 shopping-muted">
            {product.description}
          </p>
        )}

        <div className="mt-auto pt-4">
          <p className="text-lg font-bold text-shopping-ink">
            {formatProductPrice(product.price_cents)}
          </p>
          {isCustomer && (
            <Button
              type="button"
              disabled={!hasAvailability || !isAvailable || adding || !token}
              onClick={addToCart}
              className="mt-3 w-full"
            >
              {adding ? "Adding…" : "Add to cart"}
            </Button>
          )}
          {message && <p role="status" className="mt-2 text-sm text-success">{message}</p>}
          {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
        </div>
      </div>
    </article>
  );
}
