import CategoryListing from "@/components/marketplace/CategoryListing";

export default function MerchantsMarketplacePage() {
  return (
    <CategoryListing
      title="All merchants"
      description="Discover approved shops and their available products."
      kind="merchant"
      searchPlaceholder="Search merchants"
      breadcrumb={[
        { label: "Dashboard", href: "/dashboard" },
        { label: "Marketplace", href: "/marketplace" },
        { label: "Merchants", href: "/marketplace/merchants" },
      ]}
    />
  );
}
