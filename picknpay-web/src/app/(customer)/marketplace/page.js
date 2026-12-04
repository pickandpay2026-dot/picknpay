import Link from "next/link";

export default function MarketplaceLandingPage() {
  return (
    <div className="space-y-6 pb-20">
      <section className="iridescent-surface rounded-[28px] p-6">
        <p className="text-[0.72rem] font-semibold uppercase tracking-[0.28em] text-brand">
          Marketplace
        </p>
        <h1 className="mt-2 text-4xl font-extrabold tracking-[-0.06em] text-ink">
          Discover local merchants and services
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
          Explore shops, products and service listings that have been approved and are currently available.
        </p>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <Link
            href="/marketplace/merchants"
            className="rounded-[24px] bg-[#202033] p-5 text-white transition hover:bg-[#6750a4]"
          >
            <p className="text-[0.68rem] uppercase tracking-[0.22em] text-[#b8f0ec]">Products and shops</p>
            <h2 className="mt-3 text-2xl font-bold">Browse local shops</h2>
            <p className="mt-2 text-sm text-[#e7e3ed]">Browse approved shops and their available products.</p>
          </Link>

          <Link
            href="/products"
            className="rounded-[24px] border border-[#e7e3ed] bg-white p-5 text-[#202033] transition hover:border-[#6750a4] hover:text-[#6750a4]"
          >
            <p className="text-[0.68rem] uppercase tracking-[0.22em] text-[#6750a4]">Products</p>
            <h2 className="mt-3 text-2xl font-bold">Shop approved products</h2>
            <p className="mt-2 text-sm text-[#686879]">See available items with current merchant-listed prices.</p>
          </Link>

          <Link
            href="/marketplace/services"
            className="rounded-[24px] border border-[#e7e3ed] bg-white p-5 text-[#202033] transition hover:border-[#6750a4] hover:text-[#6750a4]"
          >
            <p className="text-[0.68rem] uppercase tracking-[0.22em] text-[#6750a4]">Services</p>
            <h2 className="mt-3 text-2xl font-bold">Find trusted help</h2>
            <p className="mt-2 text-sm text-[#686879]">Browse services currently offered by approved providers.</p>
          </Link>
        </div>
      </section>
    </div>
  );
}
