import CategoryListing from "@/components/marketplace/CategoryListing";

export default async function ServicesMarketplacePage({ searchParams }) {
  const params = await searchParams;
  const initialCategory = typeof params?.category === "string" ? params.category : "";
  const initialSearch = typeof params?.search === "string" ? params.search : "";

  return (
    <CategoryListing
      key={`${initialSearch}-${initialCategory}`}
      title="All services"
      description="Browse real, approved service listings available from approved providers."
      kind="service"
      category={initialCategory}
      initialSearch={initialSearch}
      searchPlaceholder="Search services"
      breadcrumb={[
        { label: "Dashboard", href: "/dashboard" },
        { label: "Marketplace", href: "/marketplace" },
        { label: "Services", href: "/marketplace/services" },
      ]}
    />
  );
}
