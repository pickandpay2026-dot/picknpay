import Link from "next/link";
import { notFound } from "next/navigation";
import Button from "@/components/ui/Button";
import { formatPrice } from "@/lib/format";
import services from "@/lib/mock/services";

export default function ServiceDetailPage({ params }) {
  const service = services.find((item) => item.id === params.id);

  if (!service) {
    notFound();
  }

  return (
    <div className="space-y-6 pb-20">
      <div className="glass-panel rounded-3xl p-4 sm:p-6">
        <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <div
            className="h-72 rounded-2xl bg-cover bg-center"
            style={{ backgroundImage: `url('${service.image}')` }}
          />

          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-muted">{service.category}</p>
            <h1 className="mt-2 text-3xl font-bold text-ink">{service.name}</h1>
            <p className="mt-3 text-sm leading-7 text-muted">{service.description}</p>
            <div className="mt-5 flex items-center gap-3">
              <span className="text-3xl font-bold text-brand">{formatPrice(service.price)}</span>
              <span className="rounded-full border border-border px-2.5 py-1 text-xs text-muted">{service.duration}</span>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Button>Book service</Button>
              <Link href="/services" className="inline-flex items-center rounded-full border border-border px-4 py-2.5 text-sm font-semibold text-ink">
                Back to services
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
