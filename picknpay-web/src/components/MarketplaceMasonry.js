import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  Camera,
  Car,
  CircleHelp,
  Heart,
  Home,
  Laptop,
  Scissors,
  Sparkles,
  Sprout,
  Store,
  Truck,
  Wrench,
  Zap,
} from "lucide-react";
import { formatCents } from "@/lib/money";
import { MARKETPLACE_CATEGORIES, normalizeCategory } from "@/lib/marketplaceCategories";

const serviceCategoryIcons = [
  { keywords: ["home"], icon: Home },
  { keywords: ["clean", "laundry"], icon: Sparkles },
  { keywords: ["plumb", "repair", "maintenance"], icon: Wrench },
  { keywords: ["electric"], icon: Zap },
  { keywords: ["beauty", "groom"], icon: Scissors },
  { keywords: ["auto", "vehicle"], icon: Car },
  { keywords: ["education", "tutor", "learning"], icon: BookOpen },
  { keywords: ["health", "wellness"], icon: Heart },
  { keywords: ["event", "photo"], icon: Camera },
  { keywords: ["technology", "design"], icon: Laptop },
  { keywords: ["moving", "removal", "transport"], icon: Truck },
  { keywords: ["garden", "outdoor"], icon: Sprout },
  { keywords: ["professional"], icon: BriefcaseBusiness },
];

function getServiceCategoryIcon(name) {
  const category = normalizeCategory(name);
  return serviceCategoryIcons.find(({ keywords }) =>
    keywords.some((keyword) => category.includes(keyword)),
  )?.icon || CircleHelp;
}

function makeServiceCategories(records) {
  const categories = new Map(
    MARKETPLACE_CATEGORIES.services.map((category) => [
      normalizeCategory(category.name),
      { ...category, records: [] },
    ]),
  );

  for (const record of records) {
    const categoryName = String(record.category || "").trim();
    const name = categoryName || "Other services";
    const key = normalizeCategory(name);
    let category = categories.get(key);

    if (!category) {
      category = {
        name,
        description: "Local providers offering this service.",
        records: [],
      };
      categories.set(key, category);
    }

    if (!categoryName) category.isOther = true;
    category.records.push(record);
  }

  return [...categories.values()].sort(
    (left, right) => Number(right.records.length > 0) - Number(left.records.length > 0),
  );
}

function ServicePreview({ record }) {
  const price = record.price_cents == null ? null : formatCents(record.price_cents);

  return (
    <span className="block min-w-0 border-t border-shopping-ink/10 pt-2 first:border-0 first:pt-0">
      <span className="block truncate text-xs font-bold text-shopping-ink">{record.name}</span>
      <span className="mt-0.5 block truncate text-[11px] leading-4 shopping-muted">
        {record.provider?.display_name || "Approved local service"}
      </span>
      {price && <span className="mt-1 block text-[11px] font-bold text-brand">{price}</span>}
    </span>
  );
}

function ShopCard({ shop, index }) {
  const accent = index % 2 === 0
    ? "from-violet-100/85 via-white to-teal-50/80"
    : "from-teal-100/70 via-white to-amber-50/80";

  return (
    <Link
      href={`/shops/${shop.id}`}
      aria-label={`Visit ${shop.name}`}
      className={`group relative isolate block min-h-40 overflow-hidden rounded-2xl border border-border bg-gradient-to-br ${accent} p-3.5 shadow-[0_8px_22px_rgba(35,24,55,0.04)] transition hover:-translate-y-0.5 hover:border-brand/25 hover:shadow-[0_14px_30px_rgba(35,24,55,0.1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:p-4`}
    >
      <Store
        aria-hidden="true"
        size={96}
        strokeWidth={1.25}
        className="pointer-events-none absolute -bottom-5 -right-5 -z-10 text-brand/[0.07] transition-transform duration-300 group-hover:scale-105"
      />
      <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-white/80 bg-white/75 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-brand shadow-sm">
        <Store size={12} aria-hidden="true" />
        <span className="truncate">{shop.category || "Local shop"}</span>
      </span>
      <span className="mt-3 block line-clamp-2 text-sm font-extrabold leading-5 text-shopping-ink group-hover:text-brand sm:text-base">
        {shop.name}
      </span>
      <span className="mt-1.5 block line-clamp-2 text-xs leading-5 shopping-muted">
        {shop.address_line || shop.description || "Explore this neighbourhood shop."}
      </span>
      <span className="mt-3 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.08em] text-brand">
        Visit shop <ArrowRight size={12} aria-hidden="true" />
      </span>
    </Link>
  );
}

function ServiceCategoryCard({ category, unavailable }) {
  const Icon = getServiceCategoryIcon(category.name);
  const count = category.records.length;
  const href = category.isOther
    ? "/marketplace/services"
    : `/marketplace/services?category=${encodeURIComponent(category.name)}`;

  return (
    <Link
      href={href}
      className="group relative isolate flex min-h-52 flex-col overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-violet-50/90 via-white to-teal-50/70 p-3.5 shadow-[0_8px_22px_rgba(35,24,55,0.04)] transition hover:-translate-y-0.5 hover:border-brand/25 hover:shadow-[0_14px_30px_rgba(35,24,55,0.1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:p-4"
    >
      <Icon
        aria-hidden="true"
        size={116}
        strokeWidth={1.15}
        className="pointer-events-none absolute -bottom-6 -right-6 -z-10 text-brand/[0.07] transition-transform duration-300 group-hover:scale-105"
      />
      <span className="flex items-start justify-between gap-2">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/90 bg-white/80 text-brand shadow-sm">
          <Icon size={17} aria-hidden="true" />
        </span>
        <span className="rounded-full border border-white/90 bg-white/75 px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.06em] text-shopping-muted">
          {unavailable ? "Unavailable" : `${count} ${count === 1 ? "service" : "services"}`}
        </span>
      </span>

      <span className="mt-3 block font-brand text-lg font-bold leading-tight tracking-[-0.02em] text-shopping-ink">
        {category.name}
      </span>
      <span className="mt-1.5 block text-xs leading-5 shopping-muted">{category.description}</span>

      {count > 0 ? (
        <span className="mt-3 block space-y-2">
          {category.records.slice(0, 2).map((record) => (
            <ServicePreview key={record.id} record={record} />
          ))}
          {count > 2 && (
            <span className="block pt-0.5 text-[10px] font-semibold text-brand">
              +{count - 2} more in this category
            </span>
          )}
        </span>
      ) : (
        <span className="mt-3 block rounded-xl border border-dashed border-shopping-ink/15 bg-white/55 px-2.5 py-2 text-[11px] leading-4 shopping-muted">
          {unavailable
            ? "Services could not be loaded right now."
            : "Approved services will appear here."}
        </span>
      )}

      <span className="mt-auto inline-flex items-center gap-1.5 pt-3 text-[10px] font-bold uppercase tracking-[0.06em] text-brand">
        {count ? "Explore category" : "Open category"}
        <ArrowRight size={13} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </span>
    </Link>
  );
}

export default function MarketplaceMasonry({ catalog }) {
  const shops = catalog.shops || [];
  const services = catalog.services || [];
  const serviceCategories = makeServiceCategories(services);
  const shopsUnavailable = Boolean(catalog.unavailable?.shops);
  const servicesUnavailable = Boolean(catalog.unavailable?.services);

  return (
    <section
      id="marketplace"
      aria-labelledby="marketplace-showcase-title"
      className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8"
    >
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-brand">Browse PicknPay</p>
          <h2 id="marketplace-showcase-title" className="mt-2 font-brand text-3xl font-bold tracking-tight text-shopping-ink sm:text-4xl">
            Find what you need, close to home.
          </h2>
          <p className="mt-3 text-sm leading-6 shopping-muted sm:text-base">
            Scroll shops and service categories side by side. Each list moves independently.
          </p>
        </div>
        <nav aria-label="More marketplace sections" className="flex flex-wrap gap-2">
          <Link href="/products" className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border bg-shopping-surface px-3 text-xs font-bold text-shopping-ink transition hover:border-brand/30 hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
            Products <ArrowRight size={14} aria-hidden="true" />
          </Link>
          <Link href="/delivery" className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border bg-shopping-surface px-3 text-xs font-bold text-shopping-ink transition hover:border-brand/30 hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
            Delivery <ArrowRight size={14} aria-hidden="true" />
          </Link>
          <Link href="/marketplace" className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-shopping-brand px-3 text-xs font-bold text-white transition hover:bg-shopping-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
            Browse all <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </nav>
      </header>

      <div className="mt-7 grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-5">
        <section aria-labelledby="shops-column-title" className="min-w-0 rounded-3xl border border-border bg-shopping-surface/85 p-3 shadow-[0_12px_35px_rgba(35,24,55,0.05)] sm:p-4">
          <header className="flex items-center justify-between gap-3 px-1 pb-1">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-brand">Nearby businesses</p>
              <h3 id="shops-column-title" className="mt-1 font-brand text-xl font-bold text-shopping-ink">Shops</h3>
            </div>
            <Link href="/marketplace/merchants" className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg px-2 text-xs font-bold text-brand transition hover:bg-brand/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
              All shops <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </header>

          <div
            role="region"
            aria-label="Scrollable local shops"
            tabIndex={0}
            className="marketplace-scroll-lane hide-scrollbar mt-3 rounded-2xl px-0.5 pb-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            {shops.length ? (
              <div className="marketplace-two-column-masonry">
                {shops.map((shop, index) => (
                  <div key={shop.id} className="marketplace-masonry-item">
                    <ShopCard shop={shop} index={index} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-2xl border border-dashed border-border p-5 text-sm leading-6 shopping-muted">
                {shopsUnavailable
                  ? "Shops could not be loaded right now. Try again later."
                  : "Approved local shops will appear here."}
              </p>
            )}
          </div>
        </section>

        <section aria-labelledby="services-column-title" className="min-w-0 rounded-3xl border border-border bg-shopping-surface/85 p-3 shadow-[0_12px_35px_rgba(35,24,55,0.05)] sm:p-4">
          <header className="flex items-center justify-between gap-3 px-1 pb-1">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-brand">People with local skills</p>
              <h3 id="services-column-title" className="mt-1 font-brand text-xl font-bold text-shopping-ink">Service categories</h3>
            </div>
            <Link href="/marketplace/services" className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg px-2 text-xs font-bold text-brand transition hover:bg-brand/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
              All services <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </header>

          <div
            role="region"
            aria-label="Scrollable service categories"
            tabIndex={0}
            className="marketplace-scroll-lane hide-scrollbar mt-3 rounded-2xl px-0.5 pb-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <div className="marketplace-two-column-masonry">
              {serviceCategories.map((category) => (
                <div key={category.name} className="marketplace-masonry-item">
                  <ServiceCategoryCard category={category} unavailable={servicesUnavailable} />
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </section>
  );
}
