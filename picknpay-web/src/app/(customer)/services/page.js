import CategoryListing from "@/components/marketplace/CategoryListing";

export default async function ServicesPage({ searchParams }) {
  const params = await searchParams;
  const initialSearch = typeof params?.search === "string" ? params.search : "";

  return (
    <CategoryListing
      key={initialSearch}
      title="Approved services"
      description="Discover services currently offered by approved providers."
      kind="service"
      searchPlaceholder="Search services"
      initialSearch={initialSearch}
      breadcrumb={[{ label: "Dashboard", href: "/dashboard" }, { label: "Services", href: "/services" }]}
    />
  );
}
