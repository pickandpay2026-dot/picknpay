import CategoryListing from "@/components/marketplace/CategoryListing";

export default function ServicesPage() {
  return (
    <CategoryListing
      title="Approved services"
      description="Discover services currently offered by approved providers."
      kind="service"
      searchPlaceholder="Search services"
      breadcrumb={[{ label: "Dashboard", href: "/dashboard" }, { label: "Services", href: "/services" }]}
    />
  );
}
