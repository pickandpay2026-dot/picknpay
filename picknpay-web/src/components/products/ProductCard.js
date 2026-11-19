import Link from "next/link";
import Badge from "@/components/ui/Badge";
import { formatPrice } from "@/lib/format";

export default function ProductCard({ product }) {
  return (
    <article className="glass-panel rounded-2xl p-3">
      <div
        className="mb-3 h-32 rounded-xl bg-cover bg-center"
        style={{ backgroundImage: `url('${product.image}')` }}
      />

      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] uppercase tracking-[0.14em] text-muted">{product.category}</p>
        <Badge tone={product.stock > 0 ? "success" : "muted"}>
          {product.stock > 0 ? "In stock" : "Sold out"}
        </Badge>
      </div>

      <h3 className="mt-2 text-lg font-semibold text-ink">{product.name}</h3>
      <p className="mt-2 text-sm leading-6 text-muted">{product.description}</p>

      <div className="mt-4 flex items-center justify-between">
        <span className="text-lg font-bold text-brand">{formatPrice(product.price)}</span>
        <Link
          href={`/products/${product.id}`}
          className="rounded-full border border-brand/30 px-3 py-1.5 text-xs font-medium text-brand"
        >
          View
        </Link>
      </div>
    </article>
  );
}
