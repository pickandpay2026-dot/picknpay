import Link from "next/link";
import Badge from "@/components/ui/Badge";

export default function ShopCard({ shop }) {
  return (
    <article className="glass-panel rounded-2xl p-3">
      <div
        className="mb-3 h-28 rounded-xl bg-cover bg-center"
        style={{ backgroundImage: `url('${shop.image}')` }}
      />

      <div className="flex items-center justify-between gap-2">
        <h3 className="text-lg font-semibold text-ink">{shop.name}</h3>
        <Badge tone="default">★ {shop.rating}</Badge>
      </div>

      <p className="mt-2 text-sm text-muted">{shop.description}</p>
      <div className="mt-4 flex items-center justify-between text-sm text-muted">
        <span>{shop.category}</span>
        <span>{shop.deliveryTime}</span>
      </div>

      <Link
        href={`/shops/${shop.id}`}
        className="mt-4 inline-flex rounded-full bg-brand px-3 py-2 text-xs font-semibold text-white"
      >
        Visit shop
      </Link>
    </article>
  );
}
