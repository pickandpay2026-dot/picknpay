import Link from "next/link";
import { formatPrice } from "@/lib/format";

export default function ServiceRail({ items = [] }) {
  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-ink">Popular services</h2>
        <Link href="/services" className="text-sm text-brand hover:underline">
          View all
        </Link>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-2">
        {items.map((service) => (
          <article key={service.id} className="min-w-[220px] rounded-2xl border border-border bg-surface p-3">
            <div
              className="mb-3 h-24 rounded-xl bg-cover bg-center"
              style={{ backgroundImage: `url('${service.image}')` }}
            />
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-semibold text-ink">{service.name}</h3>
              <span className="text-xs text-muted">{service.duration}</span>
            </div>
            <p className="mt-2 text-sm text-muted">{service.description}</p>
            <p className="mt-3 text-sm font-semibold text-brand">{formatPrice(service.price)}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
