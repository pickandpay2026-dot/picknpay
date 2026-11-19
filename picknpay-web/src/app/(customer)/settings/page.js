import Card from "@/components/ui/Card";

const settings = [
  { label: "Push notifications", value: "Enabled" },
  { label: "Delivery updates", value: "Enabled" },
  { label: "Marketing emails", value: "Off" },
  { label: "Location sharing", value: "On" },
];

export default function SettingsPage() {
  return (
    <div className="space-y-6 pb-20">
      <div className="rounded-2xl border border-border bg-surface/80 p-4">
        <p className="text-xs uppercase tracking-[0.18em] text-muted">Account</p>
        <h1 className="mt-1 text-3xl font-bold text-ink">Settings</h1>
      </div>

      <div className="space-y-3">
        {settings.map((setting) => (
          <Card key={setting.label} className="flex items-center justify-between rounded-2xl">
            <span className="text-sm font-medium text-ink">{setting.label}</span>
            <span className="text-sm text-brand">{setting.value}</span>
          </Card>
        ))}
      </div>
    </div>
  );
}
