import Link from "next/link";
import { ArrowUpRight, Store, Wrench } from "lucide-react";

function availableCategories(records = [], baseHref) {
  return [...new Set(records.map((record) => record.category?.trim()).filter(Boolean))]
    .sort((first, second) => first.localeCompare(second))
    .map((name) => ({
      name,
      href: `${baseHref}/${encodeURIComponent(name.toLowerCase().replaceAll(" ", "-"))}`,
    }));
}

function CategoryPanel({ title, description, href, categories, icon: Icon, loading }) {
  return (
    <article className="flex min-w-0 flex-col rounded-3xl border border-border bg-surface p-4 sm:p-5">
      <header className="flex items-start justify-between gap-3">
        <div className="flex gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
            <Icon size={19} aria-hidden="true" />
          </span>
          <div>
            <h3 className="font-bold text-ink">{title}</h3>
            <p className="mt-1 text-xs leading-5 text-muted">{description}</p>
          </div>
        </div>
        <Link href={href} aria-label={`Browse all ${title.toLowerCase()}`} className="rounded-lg p-2 text-brand hover:bg-brand/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
          <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </header>

      {loading ? (
        <p role="status" className="mt-5 rounded-2xl border border-border p-4 text-sm text-muted">Loading available categories…</p>
      ) : categories.length ? (
        <nav className="mt-5 flex flex-wrap gap-2" aria-label={`${title} categories`}>
          {categories.map((category) => (
            <Link key={category.name} href={category.href} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border bg-surface px-3.5 text-sm font-semibold text-ink transition hover:border-brand/40 hover:bg-brand/5 hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
              {category.name}
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          ))}
        </nav>
      ) : (
        <p className="mt-5 rounded-2xl border border-dashed border-border p-4 text-sm leading-6 text-muted">
          Approved {title.toLowerCase()} categories will appear here when listings are available.
        </p>
      )}
    </article>
  );
}

export default function MarketplaceDiscovery({ shops = [], services = [], loading = false }) {
  const merchantCategories = availableCategories(shops, "/marketplace/merchants");
  const serviceCategories = availableCategories(services, "/marketplace/services");

  return (
    <section className="mt-6 w-full">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-aqua">Your local marketplace</p>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Explore what is available</h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted sm:text-base">
            Browse real categories from approved businesses and service providers.
          </p>
        </div>
        <Link href="/marketplace" className="inline-flex min-h-10 w-fit items-center gap-2 text-sm font-semibold text-brand hover:underline">
          Open marketplace <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <CategoryPanel
          title="Local shops"
          description="Shop businesses and products in your area."
          href="/marketplace/merchants"
          categories={merchantCategories}
          icon={Store}
          loading={loading}
        />
        <CategoryPanel
          title="Local services"
          description="Find a local professional for the job."
          href="/marketplace/services"
          categories={serviceCategories}
          icon={Wrench}
          loading={loading}
        />
      </div>
    </section>
  );
}
