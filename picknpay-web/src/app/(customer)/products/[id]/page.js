import Link from "next/link";
import { notFound } from "next/navigation";
import Button from "@/components/ui/Button";
import { formatPrice } from "@/lib/format";
import products from "@/lib/mock/products";

export default function ProductDetailPage({ params }) {
  const product = products.find((item) => item.id === params.id);

  if (!product) {
    notFound();
  }

  return (
    <div className="space-y-6 pb-20">
      <div className="glass-panel rounded-3xl p-4 sm:p-6">
        <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <div
            className="h-72 rounded-2xl bg-cover bg-center"
            style={{ backgroundImage: `url('${product.image}')` }}
          />

          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-muted">{product.category}</p>
            <h1 className="mt-2 text-3xl font-bold text-ink">{product.name}</h1>
            <p className="mt-3 text-sm leading-7 text-muted">{product.description}</p>

            <div className="mt-6 flex items-center gap-3">
              <span className="text-3xl font-bold text-brand">{formatPrice(product.price)}</span>
              <span className="rounded-full border border-border px-2 py-1 text-xs text-muted">
                ★ {product.rating}
              </span>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Button>Add to basket</Button>
              <Link href="/products" className="inline-flex items-center rounded-full border border-border px-4 py-2.5 text-sm font-semibold text-ink">
                Back to products
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
