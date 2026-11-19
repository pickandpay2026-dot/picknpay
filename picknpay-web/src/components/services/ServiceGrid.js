import ServiceCard from "@/components/services/ServiceCard";

export default function ServiceGrid({ services = [] }) {
  if (!services.length) {
    return <p className="text-sm text-muted">No services match your filters.</p>;
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {services.map((service) => (
        <ServiceCard key={service.id} service={service} />
      ))}
    </div>
  );
}
