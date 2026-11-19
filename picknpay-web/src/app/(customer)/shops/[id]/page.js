import Link from "next/link";
import { notFound } from "next/navigation";
import Button from "@/components/ui/Button";
import shops from "@/lib/mock/shops";

export default function ShopDetailPage({ params }) {
  const shop = shops.find((item) => item.id === params.id);

  if (!shop) {
    notFound();
  }

  return (
    <div className="space-y-6 pb-20">
      <div className="glass-panel rounded-3xl p-4 sm:p-6">
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div
            className="h-72 rounded-2xl bg-cover bg-center"
            style={{ backgroundImage: `url('${shop.image}')` }}
          />

          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-muted">{shop.category}</p>
            <h1 className="mt-2 text-3xl font-bold text-ink">{shop.name}</h1>
            <p className="mt-3 text-sm leading-7 text-muted">{shop.description}</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <span className="rounded-full border border-border px-2.5 py-1 text-xs text-muted">★ {shop.rating}</span>
              <span className="rounded-full border border-border px-2.5 py-1 text-xs text-muted">{shop.deliveryTime}</span>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Button>Browse catalog</Button>
              <Link href="/shops" className="inline-flex items-center rounded-full border border-border px-4 py-2.5 text-sm font-semibold text-ink">
                Back to shops
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
