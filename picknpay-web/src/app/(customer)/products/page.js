import SearchBar from "@/components/ui/SearchBar";
import ProductGrid from "@/components/products/ProductGrid";
import products from "@/lib/mock/products";

export default function ProductsPage() {
  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface/80 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-muted">Marketplace</p>
          <h1 className="mt-1 text-3xl font-bold text-ink">Products</h1>
        </div>
        <SearchBar placeholder="Search products" className="w-full sm:max-w-xs" />
      </div>

      <ProductGrid products={products} />
    </div>
  );
}
