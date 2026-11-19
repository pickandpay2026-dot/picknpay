import ShopCard from "@/components/shops/ShopCard";

export default function ShopGrid({ shops = [] }) {
  if (!shops.length) {
    return <p className="text-sm text-muted">No shops available right now.</p>;
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {shops.map((shop) => (
        <ShopCard key={shop.id} shop={shop} />
      ))}
    </div>
  );
}
