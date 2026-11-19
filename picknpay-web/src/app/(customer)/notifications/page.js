import NotificationItem from "@/components/notifications/NotificationItem";
import notifications from "@/lib/mock/notifications";

export default function NotificationsPage() {
  return (
    <div className="space-y-6 pb-20">
      <div className="rounded-2xl border border-border bg-surface/80 p-4">
        <p className="text-xs uppercase tracking-[0.18em] text-muted">Updates</p>
        <h1 className="mt-1 text-3xl font-bold text-ink">Notifications</h1>
      </div>

      <div className="space-y-3">
        {notifications.map((item) => (
          <NotificationItem key={item.id} item={item} />
        ))}
      </div>
    </div>
  );
}
