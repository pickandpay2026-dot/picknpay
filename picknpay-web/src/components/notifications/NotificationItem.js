export default function NotificationItem({ item }) {
  return (
    <article
      className={`rounded-2xl border p-4 ${
        item.read ? "border-border bg-surface" : "border-brand/25 bg-brand/5"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-ink">{item.title}</h3>
          <p className="mt-2 text-sm leading-6 text-muted">{item.message}</p>
        </div>
        {!item.read ? <span className="h-2.5 w-2.5 rounded-full bg-brand" /> : null}
      </div>
      <p className="mt-3 text-xs uppercase tracking-[0.12em] text-muted">{item.time}</p>
    </article>
  );
}
