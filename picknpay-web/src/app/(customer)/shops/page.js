import SearchBar from "@/components/ui/SearchBar";
import ShopGrid from "@/components/shops/ShopGrid";
import shops from "@/lib/mock/shops";

export default function ShopsPage() {
  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface/80 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-muted">Neighborhood</p>
          <h1 className="mt-1 text-3xl font-bold text-ink">Shops</h1>
        </div>
        <SearchBar placeholder="Find a shop" className="w-full sm:max-w-xs" />
      </div>

      <ShopGrid shops={shops} />
    </div>
  );
}
