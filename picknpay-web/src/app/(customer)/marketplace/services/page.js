import CategoryListing from "@/components/marketplace/CategoryListing";

export default function ServicesMarketplacePage() {
  return (
    <CategoryListing
      title="All services"
      description="Browse real, approved service listings available from approved providers."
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
