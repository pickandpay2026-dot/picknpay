import Link from "next/link";
import { ArrowRight, BadgeCheck, Bike, Store, Wrench } from "lucide-react";
import { formatCents } from "@/lib/money";
import HeroCarousel from "./HeroCarousel";

function makeSlides(catalog) {
  const products = (catalog.products || []).map((product) => ({
    id: product.id,
    name: product.name,
    detail: product.shop?.name || "Local shop",
    category: product.category,
    image: product.image_url,
    price: formatCents(product.price_cents),
    href: `/products/${product.id}`,
  }));
  const shops = (catalog.shops || []).map((shop) => ({
    id: shop.id,
    name: shop.name,
    detail: shop.address_line || shop.description || "Local business",
    category: shop.category,
    href: `/shops/${shop.id}`,
  }));
  const services = (catalog.services || []).map((service) => ({
    id: service.id,
    name: service.name,
    detail: service.provider?.display_name || "Local service provider",
    category: service.category,
    price: service.price_cents == null ? null : formatCents(service.price_cents),
    href: `/services/${service.id}`,
  }));

  return [
    {
      id: "products",
      label: "Shop local",
      title: "Good finds from local shops",
      description: "Browse products currently listed by approved local businesses.",
      href: "/products",
      items: products,
    },
    {
      id: "shops",
      label: "Local businesses",
      title: "Meet the shops around you",
      description: "Open a shop profile to see its approved products and details.",
      href: "/shops",
      items: shops,
    },
    {
      id: "services",
      label: "Book a service",
      title: "Find skilled local help",
      description: "Explore services published by approved providers.",
      href: "/services",
      items: services,
    },
  ].filter((slide) => slide.items.length > 0);
}

const waysToExplore = [
  { label: "Shop products", href: "/products", icon: Store },
  { label: "Book local services", href: "/services", icon: Wrench },
  { label: "Delivery options", href: "/delivery", icon: Bike },
];

export function Hero({ catalog }) {
  const slides = makeSlides(catalog);
  const catalogUnavailable = Object.values(catalog.unavailable || {}).some(Boolean);

  return (
    <section className="overflow-hidden border-b border-border bg-shopping-surface">
      <div className="mx-auto grid w-full max-w-7xl items-center gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[0.92fr_1.08fr] lg:gap-12 lg:px-8 lg:py-16">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 rounded-full bg-brand/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-brand">
            <BadgeCheck size={15} aria-hidden="true" />
            One marketplace for everyday life
          </p>

          <h1 className="mt-5 max-w-2xl text-4xl font-extrabold leading-[1.04] tracking-[-0.045em] text-shopping-ink sm:text-5xl lg:text-6xl">
            Your neighbourhood,
            <span className="block text-brand">all in one place.</span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-7 shopping-muted sm:text-lg sm:leading-8">
            Shop from local businesses, find trusted help, and arrange delivery
            through one simple marketplace.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/marketplace"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-shopping-brand px-5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(109,40,217,0.2)] transition hover:bg-shopping-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              Explore marketplace
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <Link
              href="/register"
              className="inline-flex min-h-12 items-center justify-center rounded-xl border border-border bg-shopping-surface px-5 text-sm font-bold text-shopping-ink transition hover:border-brand/40 hover:bg-shopping-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              Join as a local partner
            </Link>
          </div>

          <nav className="mt-8 flex flex-wrap gap-2" aria-label="Explore PicknPay">
            {waysToExplore.map(({ label, href, icon: Icon }) => (
              <Link
                key={label}
                href={href}
                className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border bg-shopping-surface px-3.5 text-xs font-semibold text-shopping-ink transition hover:border-brand/40 hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                <Icon size={15} aria-hidden="true" />
                {label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="min-w-0">
          {slides.length ? (
            <HeroCarousel slides={slides} />
          ) : (
            <div className="relative min-h-72 overflow-hidden rounded-[28px] border border-border bg-shopping-canvas p-6 sm:min-h-96 sm:p-8">
              <div
                aria-hidden="true"
                className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-brand/10 blur-3xl"
              />
              <div className="relative flex h-full min-h-60 flex-col justify-between sm:min-h-80">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">
                    {catalogUnavailable ? "Marketplace connection" : "Live marketplace"}
                  </p>
                  <h2 className="mt-3 max-w-md text-2xl font-bold tracking-tight text-shopping-ink sm:text-3xl">
                    {catalogUnavailable
                      ? "Live listings could not be loaded."
                      : "Local listings will show up here as they are approved."}
                  </h2>
                  <p className="mt-3 max-w-md text-sm leading-6 shopping-muted">
                    {catalogUnavailable
                      ? "Check your connection and try again to see the latest shops, products, and services."
                      : "PicknPay brings shops, products, services, and delivery together. Browse the marketplace or join as a local partner."}
                  </p>
                </div>
                {catalogUnavailable ? (
                  <a href="/" className="mt-8 inline-flex w-fit items-center gap-2 text-sm font-bold text-brand hover:underline">
                    Try again <ArrowRight size={16} aria-hidden="true" />
                  </a>
                ) : (
                  <Link href="/marketplace" className="mt-8 inline-flex w-fit items-center gap-2 text-sm font-bold text-brand hover:underline">
                    Browse all categories <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
