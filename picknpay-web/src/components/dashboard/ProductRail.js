import Link from "next/link";
import { formatPrice } from "@/lib/format";

export default function ProductRail({ items = [] }) {
  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-ink">Popular products</h2>
        <Link href="/products" className="text-sm text-brand hover:underline">
          View all
        </Link>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-2">
        {items.map((product) => (
          <article
            key={product.id}
            className="min-w-[220px] rounded-2xl border border-border bg-surface p-3"
          >
            <div
              className="mb-3 h-28 rounded-xl bg-cover bg-center"
              style={{ backgroundImage: `url('${product.image}')` }}
            />
            <p className="text-xs uppercase tracking-[0.16em] text-muted">{product.category}</p>
            <h3 className="mt-2 text-base font-semibold text-ink">{product.name}</h3>
            <div className="mt-3 flex items-center justify-between text-sm">
              <span className="text-brand">{formatPrice(product.price)}</span>
              <span className="text-muted">★ {product.rating}</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
