import CategoryListing from "@/components/marketplace/CategoryListing";

export default async function ProductsPage({ searchParams }) {
  const params = await searchParams;
  const initialSearch = typeof params?.search === "string" ? params.search : "";
  return (
    <CategoryListing
      key={initialSearch}
      title="Approved products"
      description="Browse available products from approved shops."
      kind="product"
      searchPlaceholder="Search products"
      initialSearch={initialSearch}
      breadcrumb={[{ label: "Dashboard", href: "/dashboard" }, { label: "Products", href: "/products" }]}
    />
  );
}
