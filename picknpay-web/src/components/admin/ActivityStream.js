import { Radio } from "lucide-react";

export default function ActivityStream({ activity, loading, error }) {
  return (
    <section className="rounded-[20px] border border-white/[0.09] bg-[#191923]/88 p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted">Recent accounts</p>
          <h2 className="mt-1 text-lg font-bold text-ink">Account registrations</h2>
        </div>
        <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.03] text-subtle">
          <Radio size={15} aria-hidden="true" />
        </span>
      </div>

      {loading ? (
        <div className="mt-5 h-28 animate-pulse rounded-[16px] border border-white/[0.08] bg-white/[0.035]" />
      ) : error ? (
        <div className="mt-5 rounded-[16px] border border-red-400/20 bg-red-500/[0.06] px-4 py-5 text-sm text-red-200">
          {error}
        </div>
      ) : activity?.length ? (
        <ol className="mt-5 space-y-2">
          {activity.map((item) => (
            <li key={item.id} className="flex items-center gap-3 rounded-[14px] border border-white/[0.08] bg-white/[0.025] px-3 py-3">
              <span className="h-2 w-2 shrink-0 rounded-full bg-aqua shadow-[0_0_12px_rgba(117,240,237,0.55)]" />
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
        <div className="mt-5 rounded-[16px] border border-dashed border-white/[0.10] px-4 py-8 text-center">
          <p className="text-sm font-semibold text-ink">No recent account registrations</p>
          <p className="mt-2 text-xs leading-5 text-muted">
            The activity stream currently includes account registrations only.
          </p>
        </div>
      )}
    </section>
  );
}
