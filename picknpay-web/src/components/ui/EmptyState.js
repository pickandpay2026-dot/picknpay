export default function EmptyState({ title, message, action }) {
  return (
    <div className="glass-panel rounded-2xl border border-dashed border-border p-8 text-center">
      <h3 className="text-lg font-semibold text-ink">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-muted">{message}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
