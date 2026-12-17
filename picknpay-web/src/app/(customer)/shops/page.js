import CategoryListing from "@/components/marketplace/CategoryListing";

export default async function ShopsPage({ searchParams }) {
  const params = await searchParams;
  const initialSearch = typeof params?.search === "string" ? params.search : "";

  return (
    <CategoryListing
      key={initialSearch}
      title="Approved shops"
      description="Discover shops with approved merchant accounts."
      kind="merchant"
      searchPlaceholder="Find a shop"
      initialSearch={initialSearch}
      breadcrumb={[{ label: "Dashboard", href: "/dashboard" }, { label: "Shops", href: "/shops" }]}
    />
  );
}
