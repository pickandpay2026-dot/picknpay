import Link from "next/link";
import { ArrowRight, Bike, Clock3, MapPin, PackageCheck } from "lucide-react";
import Navbar from "@/components/Navbar";
import { MARKETPLACE_CATEGORIES, normalizeCategory } from "@/lib/marketplaceCategories";

export default async function DeliveryPage({ searchParams }) {
  const params = await searchParams;
  const requestedCategory = typeof params?.category === "string" ? params.category : "";
  const activeCategory = MARKETPLACE_CATEGORIES.delivery.find(
    (category) => normalizeCategory(category.name) === normalizeCategory(requestedCategory),
  );

  return (
    <div className="shopping-page min-h-screen bg-shopping-canvas">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <section className="overflow-hidden rounded border border-border bg-shopping-surface p-4 shadow-[0_12px_36px_rgba(35,24,55,0.07)] sm:p-6 lg:p-7">
          <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded bg-brand/10 px-2.5 py-1 text-xs font-bold uppercase tracking-[0.12em] text-brand">
                <Bike size={15} aria-hidden="true" />
                PicknPay delivery
              </span>
              <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-[-0.045em] text-shopping-ink sm:text-5xl">
                {activeCategory ? activeCategory.name : "Local delivery, in one place."}
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-7 shopping-muted sm:text-base">
                {activeCategory
                  ? activeCategory.description
                  : "Choose a delivery category to see what PicknPay is preparing for local orders. Delivery details are collected at checkout, with rider assignment handled by the delivery team."}
              </p>
            </div>

            <div className="flex flex-wrap gap-2 lg:justify-end">
              <Link href="/rider-application" className="inline-flex min-h-10 items-center justify-center gap-2 rounded bg-shopping-brand px-3 text-sm font-bold text-white transition hover:bg-shopping-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
                Join as a rider <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link href="/marketplace" className="inline-flex min-h-10 items-center justify-center rounded border border-border bg-shopping-surface px-3 text-sm font-bold text-shopping-ink transition hover:border-brand/30 hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
                Browse marketplace
              </Link>
            </div>
          </div>

          {activeCategory && (
            <p className="mt-6 inline-flex items-center gap-2 rounded border border-brand/15 bg-brand/5 px-2.5 py-1 text-xs font-semibold text-brand">
              <MapPin size={14} aria-hidden="true" />
              Delivery category selected
            </p>
          )}
        </section>

        <section aria-labelledby="delivery-categories-title" className="mt-9">
          <div className="mb-5 max-w-2xl">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-brand">Delivery categories</p>
            <h2 id="delivery-categories-title" className="mt-2 font-brand text-2xl font-bold tracking-tight text-shopping-ink sm:text-3xl">
              Find the delivery option you need.
            </h2>
            <p className="mt-2 text-sm leading-6 shopping-muted">
              These categories are ready for local delivery options as the rider network grows.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {MARKETPLACE_CATEGORIES.delivery.map((category) => {
              const isActive = activeCategory?.name === category.name;
              return (
                <Link
                  key={category.name}
                  href={`/delivery?category=${encodeURIComponent(category.name)}`}
                  aria-current={isActive ? "page" : undefined}
                  className={`group rounded border p-3 transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:p-4 ${isActive ? "border-brand/40 bg-brand/5" : "border-border bg-shopping-surface hover:border-brand/30"}`}
                >
                  <span className="flex items-start justify-between gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded bg-brand/10 text-brand">
                      <PackageCheck size={16} aria-hidden="true" />
                    </span>
                    <span className="rounded border border-border bg-shopping-canvas px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.08em] text-shopping-muted">
                      Category container
                    </span>
                  </span>
                  <span className="mt-4 block text-base font-bold text-shopping-ink">{category.name}</span>
                  <span className="mt-1.5 block text-sm leading-5 shopping-muted">{category.description}</span>
                  <span className="mt-4 flex items-center gap-2 border-t border-border pt-3 text-xs font-semibold shopping-muted">
                    <Clock3 size={14} aria-hidden="true" />
                    Delivery options will appear here as available.
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
