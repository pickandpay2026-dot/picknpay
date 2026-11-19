import Card from "@/components/ui/Card";
import { formatPrice } from "@/lib/format";

const budgets = [
  { label: "Monthly budget", value: formatPrice(15000) },
  { label: "Used so far", value: formatPrice(8450) },
  { label: "Remaining", value: formatPrice(6550) },
];

export default function BudgetPage() {
  return (
    <div className="space-y-6 pb-20">
      <div className="flex items-center justify-between rounded-2xl border border-border bg-surface/80 p-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-muted">Money matters</p>
          <h1 className="mt-1 text-3xl font-bold text-ink">Budget</h1>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {budgets.map((item) => (
          <Card key={item.label} className="rounded-2xl">
            <p className="text-xs uppercase tracking-[0.16em] text-muted">{item.label}</p>
            <p className="mt-4 text-2xl font-bold text-ink">{item.value}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
