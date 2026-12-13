export default function NotificationsPage() {
  return (
    <div className="space-y-6 pb-20">
      <div className="rounded-2xl border border-border bg-surface/80 p-4">
        <p className="text-xs uppercase tracking-[0.18em] text-muted">Updates</p>
        <h1 className="mt-1 text-3xl font-bold text-ink">Notifications</h1>
      </div>

      <section className="rounded-2xl border border-dashed border-border bg-surface/60 p-6 text-center" aria-label="Notifications">
        <p className="font-semibold text-ink">No notifications yet</p>
        <p className="mt-2 text-sm text-muted">Updates about your orders and account will appear here.</p>
      </section>
    </div>
  );
}
