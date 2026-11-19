import CustomerHeader from "@/components/dashboard/CustomerHeader";
import HeroCarousel from "@/components/HeroCarousel";
import MarketplaceDiscovery from "@/components/dashboard/MarketplaceDiscovery";
import ReviewsCommunity from "@/components/dashboard/ReviewsCommunity";
import {
  customerProfile,
  dashboardSlides,
  merchantCategories,
  serviceCategories,
  reviews,
  communityHighlights,
} from "@/lib/mock/dashboard";

export default function DashboardPage() {
  return (
    <div className="space-y-6 pb-10">
      <section className="glass-panel w-full rounded-[28px] p-3 sm:p-5 lg:p-6">
        <CustomerHeader profile={customerProfile} />
        <HeroCarousel slides={dashboardSlides} />
        <MarketplaceDiscovery
          merchantCategories={merchantCategories}
          serviceCategories={serviceCategories}
        />
        <ReviewsCommunity reviews={reviews} communityHighlights={communityHighlights} />
      </section>

    </div>
  );
}
