import Link from "next/link";
import { formatPrice } from "@/lib/format";

export default function ServiceCard({ service }) {
  return (
    <article className="glass-panel rounded-2xl p-3">
      <div
        className="mb-3 h-28 rounded-xl bg-cover bg-center"
        style={{ backgroundImage: `url('${service.image}')` }}
      />
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-lg font-semibold text-ink">{service.name}</h3>
        <span className="text-xs text-muted">{service.duration}</span>
      </div>
      <p className="mt-2 text-sm leading-6 text-muted">{service.description}</p>

      <div className="mt-4 flex items-center justify-between">
        <span className="text-base font-bold text-brand">{formatPrice(service.price)}</span>
        <Link
          href={`/services/${service.id}`}
          className="rounded-full border border-brand/30 px-3 py-1.5 text-xs font-medium text-brand"
        >
          Book
        </Link>
      </div>
    </article>
  );
}
