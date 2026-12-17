import CategoryListing from "@/components/marketplace/CategoryListing";

export default async function MerchantsMarketplacePage({ searchParams }) {
  const params = await searchParams;
  const initialCategory = typeof params?.category === "string" ? params.category : "";
  const initialSearch = typeof params?.search === "string" ? params.search : "";

  return (
    <CategoryListing
      key={`${initialSearch}-${initialCategory}`}
      title="All merchants"
      description="Discover approved shops and their available products."
      kind="merchant"
      category={initialCategory}
      initialSearch={initialSearch}
      searchPlaceholder="Search merchants"
      breadcrumb={[
        { label: "Dashboard", href: "/dashboard" },
        { label: "Marketplace", href: "/marketplace" },
        { label: "Merchants", href: "/marketplace/merchants" },
      ]}
    />
  );
}
