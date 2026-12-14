import { Radio } from "lucide-react";

export default function ActivityStream({ activity, loading, error }) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted">Recent accounts</p>
          <h2 className="mt-1 text-lg font-bold text-ink">Account registrations</h2>
        </div>
        <span className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface-raised text-subtle">
          <Radio size={15} aria-hidden="true" />
        </span>
      </div>

      {loading ? (
        <div className="mt-5 h-28 rounded-xl border border-border bg-surface-raised" role="status" aria-label="Loading recent accounts" />
      ) : error ? (
        <div className="mt-5 rounded-xl border border-danger/30 bg-surface px-4 py-5 text-sm text-danger">
          {error}
        </div>
      ) : activity?.length ? (
        <ol className="mt-5 space-y-2">
          {activity.map((item) => (
            <li key={item.id} className="flex items-center gap-3 rounded-xl border border-border bg-surface-raised px-3 py-3">
              <span className="h-2 w-2 shrink-0 rounded-full bg-brand" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink">{item.name}</p>
                <p className="text-xs text-muted">Account registered as {item.role}</p>
              </div>
              <time className="shrink-0 text-xs text-subtle" dateTime={item.occurred_at}>
                {new Intl.DateTimeFormat("en-KE", { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.occurred_at))}
              </time>
            </li>
          ))}
        </ol>
      ) : (
        <div className="mt-5 rounded-xl border border-dashed border-border px-4 py-8 text-center">
          <p className="text-sm font-semibold text-ink">No recent account registrations</p>
          <p className="mt-2 text-xs leading-5 text-muted">
            The activity stream currently includes account registrations only.
          </p>
        </div>
      )}
    </section>
  );
}
