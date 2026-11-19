import CategoryListing from "@/components/marketplace/CategoryListing";
import { merchantCatalog } from "@/lib/mock/dashboard";

export function generateStaticParams() {
  return Object.keys(merchantCatalog).map((category) => ({ category }));
}

export default async function MerchantCategoryPage({ params }) {
  const { category } = await params;
  const catalog = merchantCatalog[category] || {
    title: "Category",
    description: "Shop nearby merchants in this category.",
    items: [],
  };

  return (
    <CategoryListing
      title={catalog.title}
      description={catalog.description}
      items={catalog.items}
      kind="merchant"
      searchPlaceholder={`Search ${catalog.title}`}
      breadcrumb={[
        { label: "Dashboard", href: "/dashboard" },
        { label: "Marketplace", href: "/marketplace" },
        { label: "Merchants", href: "/marketplace/merchants" },
        { label: catalog.title, href: `/marketplace/merchants/${category}` },
      ]}
    />
  );
}
