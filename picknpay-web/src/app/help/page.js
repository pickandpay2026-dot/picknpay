export default function HelpPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-20 text-ink">
      <p className="text-[0.7rem] font-semibold uppercase tracking-[0.28em] text-brand">
        Help & support
      </p>
      <h1 className="mt-3 text-4xl font-extrabold tracking-[-0.06em]">We’re here to help</h1>
      <p className="mt-4 text-base leading-7 text-muted">
        Contact support for account help, delivery questions, marketplace issues or service provider follow-up.
      </p>
      <div className="glass-panel mt-8 rounded-[24px] p-6">
        <p className="text-sm text-ink">Email: support@picknpay.co.ke</p>
        <p className="mt-2 text-sm text-ink">Phone: +254 727 555 076</p>
      </div>
    </main>
  );
}
