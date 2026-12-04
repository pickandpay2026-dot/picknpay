import CategoryListing from "@/components/marketplace/CategoryListing";

export default async function MerchantCategoryPage({ params }) {
  const { category } = await params;
  const title = category.split("-").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");

  return (
    <CategoryListing
      key={category}
      title={title}
      description={`Approved shops listed in the ${title.toLowerCase()} category.`}
      category={category}
      kind="merchant"
      searchPlaceholder={`Search ${title}`}
      breadcrumb={[
        { label: "Dashboard", href: "/dashboard" },
        { label: "Marketplace", href: "/marketplace" },
        { label: "Merchants", href: "/marketplace/merchants" },
        { label: catalog.title, href: `/marketplace/merchants/${category}` },
      ]}
    />
  );
}
