import SearchBar from "@/components/ui/SearchBar";
import ServiceGrid from "@/components/services/ServiceGrid";
import services from "@/lib/mock/services";

export default function ServicesPage() {
  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface/80 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-muted">Help at home</p>
          <h1 className="mt-1 text-3xl font-bold text-ink">Services</h1>
        </div>
        <SearchBar placeholder="Search services" className="w-full sm:max-w-xs" />
      </div>

      <ServiceGrid services={services} />
    </div>
  );
}
