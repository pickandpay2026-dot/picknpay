import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";

export default function MarketplaceDiscovery({ merchantCategories = [], serviceCategories = [] }) {
  const columns = [
    {
      title: "Local merchants",
      subtitle: "Shop local businesses.",
      href: "/marketplace/merchants",
      cards: merchantCategories,
      accent: "text-aqua",
    },
    {
      title: "Local services",
      subtitle: "Find trusted people to help.",
      href: "/marketplace/services",
      cards: serviceCategories,
      accent: "text-brand",
    },
  ];

  return (
    <section className="mt-6 w-full">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-aqua">
        One local marketplace
      </p>

      <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
        Everything closer to home
      </h2>

      <p className="mt-2 max-w-xl text-sm leading-6 text-muted sm:text-base">
        Discover local services and neighborhood merchants in one place.
      </p>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        {columns.map((column) => (
          <article
            key={column.title}
            className="glass-panel flex min-h-[32rem] flex-col rounded-[24px] p-3 sm:p-4"
          >
            <header className="mb-4 flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-ink">{column.title}</h3>
                <p className="mt-1 text-xs leading-5 text-muted">{column.subtitle}</p>
              </div>

              <Link
                href={column.href}
                aria-label={`View all ${column.title.toLowerCase()}`}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-brand transition hover:bg-brand/10"
              >
                View all
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </header>

            <div className="grid grid-cols-2 gap-3">
              {column.cards.map((category, index) => (
                <Link
                  key={category.id}
                  href={category.href}
                  className={`group relative overflow-hidden rounded-[22px] border border-white/10 bg-white/[0.04] shadow-md backdrop-blur-sm transition duration-300 hover:-translate-y-1 hover:border-white/25 hover:shadow-lg ${category.heightClass} ${index % 2 === 1 ? "mt-4" : ""}`}
                >
                  <Image
                    src={category.image}
                    alt={category.name}
                    fill
                    sizes="(max-width: 768px) 50vw, 25vw"
                    className="object-cover transition duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-3">
                    <span className="block text-[9px] font-medium uppercase tracking-[0.16em] text-opal-lavender">
                      {category.subtitle}
                    </span>
                    <h4 className="mt-1 text-sm font-bold leading-tight text-white">
                      {category.name}
                    </h4>
                  </div>
                </Link>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
