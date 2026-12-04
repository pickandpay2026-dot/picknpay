import CategoryListing from "@/components/marketplace/CategoryListing";

export default function ProductsPage() {
  return (
    <CategoryListing
      title="Approved products"
      description="Browse available products from approved shops."
      kind="product"
      searchPlaceholder="Search products"
      breadcrumb={[{ label: "Dashboard", href: "/dashboard" }, { label: "Products", href: "/products" }]}
    />
  );
}
