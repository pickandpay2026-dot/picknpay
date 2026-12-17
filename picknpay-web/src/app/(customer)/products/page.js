import CategoryListing from "@/components/marketplace/CategoryListing";

export default async function ProductsPage({ searchParams }) {
  const params = await searchParams;
  const initialSearch = typeof params?.search === "string" ? params.search : "";
  const initialCategory = typeof params?.category === "string" ? params.category : "";
  return (
    <CategoryListing
      key={`${initialSearch}-${initialCategory}`}
      title="Approved products"
      description="Browse available products from approved shops."
      kind="product"
      category={initialCategory}
      searchPlaceholder="Search products"
      initialSearch={initialSearch}
      breadcrumb={[{ label: "Dashboard", href: "/dashboard" }, { label: "Products", href: "/products" }]}
    />
  );
}
