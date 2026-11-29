import DashboardHero from "@/components/admin/DashboardHero";
import MarketplaceMetrics from "@/components/admin/MarketplaceMetrics";
import ActivityStream from "@/components/admin/ActivityStream";
import QuickActions from "@/components/admin/QuickActions";

export default function AdministratorDashboardPage() {
  return (
    <div className="space-y-5">
      <DashboardHero />

      <MarketplaceMetrics />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(280px,0.55fr)]">
        <ActivityStream />
        <QuickActions />
      </div>
    </div>
  );
}
