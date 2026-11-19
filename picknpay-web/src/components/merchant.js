"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const SHAPE = {
  tall: "aspect-[4/5]",
  square: "aspect-square",
  wide: "aspect-[4/3]",
  tiny: "aspect-[3/2]",
};

const columns = [
  {
    title: "Neighborhood groceries",
    subtitle: "Fresh food, pantry staples, and everyday essentials.",
    image: "/images/grocery-pnp.jpg",
    shape: SHAPE.tall,
  },
  {
    title: "Fresh picks",
    subtitle: "Seasonal produce and curated local favourites.",
    image: "/images/fresh-food-pnp.jpg",
    shape: SHAPE.square,
  },
  {
    title: "Local services",
    subtitle: "Electrical, cleaning, and home help on demand.",
    image: "/images/services-pnp-webp.jpg",
    shape: SHAPE.wide,
  },
];

export default function MerchantColumns() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-muted">Marketplace</p>
          <h2 className="mt-2 text-3xl font-bold text-ink">Local favourites</h2>
        </div>
        <Link href="/shops" className="text-sm font-semibold text-brand">
          See all
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {columns.map((column) => (
          <article key={column.title} className="glass-panel overflow-hidden rounded-2xl">
            <div className={`relative ${column.shape}`}>
              <Image
                src={column.image}
                alt={column.title}
                fill
                className="object-cover"
              />
            </div>
            <div className="p-4">
              <h3 className="text-lg font-semibold text-ink">{column.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{column.subtitle}</p>

              <div className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand">
                Explore
                <ArrowUpRight size={16} />
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
