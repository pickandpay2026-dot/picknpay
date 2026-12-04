import CategoryListing from "@/components/marketplace/CategoryListing";

export default async function ServiceCategoryPage({ params }) {
  const { category } = await params;
  const title = category.split("-").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");

  return (
    <CategoryListing
      key={category}
      title={title}
      description={`Approved services listed in the ${title.toLowerCase()} category.`}
      category={category}
      kind="service"
      searchPlaceholder={`Search ${title}`}
      breadcrumb={[
        { label: "Dashboard", href: "/dashboard" },
        { label: "Marketplace", href: "/marketplace" },
        { label: "Services", href: "/marketplace/services" },
        { label: catalog.title, href: `/marketplace/services/${category}` },
      ]}
    />
  );
}
