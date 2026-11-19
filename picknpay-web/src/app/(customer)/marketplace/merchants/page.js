import CategoryListing from "@/components/marketplace/CategoryListing";
import { merchantCatalog } from "@/lib/mock/dashboard";

export default function MerchantsMarketplacePage() {
  const items = Object.values(merchantCatalog).flatMap((catalog) => catalog.items);

  return (
    <CategoryListing
      title="All merchants"
      description="Discover nearby merchants across grocery, household, fashion and service-led shopping categories. Filter by price, rating and popularity to find the right fit for your budget and needs."
      items={items}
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
