import CategoryListing from "@/components/marketplace/CategoryListing";
import { serviceCatalog } from "@/lib/mock/dashboard";

export default function ServicesMarketplacePage() {
  const items = Object.values(serviceCatalog).flatMap((catalog) => catalog.items);

  return (
    <CategoryListing
      title="All services"
      description="Compare local service providers for cleaning, plumbing, repairs and convenience support. Use budget filters and performance sorting to find the right fit quickly."
      items={items}
      kind="service"
      searchPlaceholder="Search services"
      breadcrumb={[
        { label: "Dashboard", href: "/dashboard" },
        { label: "Marketplace", href: "/marketplace" },
        { label: "Services", href: "/marketplace/services" },
      ]}
    />
  );
}
