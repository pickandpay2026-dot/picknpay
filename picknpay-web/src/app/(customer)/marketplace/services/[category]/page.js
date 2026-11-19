import CategoryListing from "@/components/marketplace/CategoryListing";
import { serviceCatalog } from "@/lib/mock/dashboard";

export function generateStaticParams() {
  return Object.keys(serviceCatalog).map((category) => ({ category }));
}

export default async function ServiceCategoryPage({ params }) {
  const { category } = await params;
  const catalog = serviceCatalog[category] || {
    title: "Category",
    description: "Browse trusted local service providers.",
    items: [],
  };

  return (
    <CategoryListing
      title={catalog.title}
      description={catalog.description}
      items={catalog.items}
      kind="service"
      searchPlaceholder={`Search ${catalog.title}`}
      breadcrumb={[
        { label: "Dashboard", href: "/dashboard" },
        { label: "Marketplace", href: "/marketplace" },
        { label: "Services", href: "/marketplace/services" },
        { label: catalog.title, href: `/marketplace/services/${category}` },
      ]}
    />
  );
}
