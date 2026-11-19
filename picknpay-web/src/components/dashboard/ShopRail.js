import Link from "next/link";

export default function ShopRail({ items = [] }) {
  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-ink">Local shops</h2>
        <Link href="/shops" className="text-sm text-brand hover:underline">
          View all
        </Link>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-2">
        {items.map((shop) => (
          <article key={shop.id} className="min-w-[220px] rounded-2xl border border-border bg-surface p-3">
            <div
              className="mb-3 h-24 rounded-xl bg-cover bg-center"
              style={{ backgroundImage: `url('${shop.image}')` }}
            />
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-semibold text-ink">{shop.name}</h3>
              <span className="text-xs text-muted">★ {shop.rating}</span>
            </div>
            <p className="mt-2 text-sm text-muted">{shop.description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
