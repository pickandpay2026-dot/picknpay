import CategoryListing from "@/components/marketplace/CategoryListing";

export default function ShopsPage() {
  return (
    <CategoryListing
      title="Approved shops"
      description="Discover shops with approved merchant accounts."
      kind="merchant"
      searchPlaceholder="Find a shop"
      breadcrumb={[{ label: "Dashboard", href: "/dashboard" }, { label: "Shops", href: "/shops" }]}
    />
  );
}
