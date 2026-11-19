import Link from "next/link";

export default function MarketplaceLandingPage() {
  return (
    <div className="space-y-6 pb-20">
      <section className="rounded-[28px] bg-[#f8f7fb] p-6 ring-1 ring-[#e7e3ed] shadow-[0_18px_40px_rgba(32,32,51,0.04)]">
        <p className="text-[0.72rem] font-semibold uppercase tracking-[0.28em] text-[#6750a4]">
          Marketplace
        </p>
        <h1 className="mt-2 text-4xl font-extrabold tracking-[-0.06em] text-[#202033]">
          Discover local merchants and services
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[#686879]">
          Explore nearby shops, groceries and local professionals with flexible pricing and highly trusted local recommendations.
        </p>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <Link
            href="/marketplace/merchants"
            className="rounded-[24px] bg-[#202033] p-5 text-white transition hover:bg-[#6750a4]"
          >
            <p className="text-[0.68rem] uppercase tracking-[0.22em] text-[#b8f0ec]">Merchants</p>
            <h2 className="mt-3 text-2xl font-bold">Browse local shops</h2>
            <p className="mt-2 text-sm text-[#e7e3ed]">Groceries, fashion, household essentials and more.</p>
          </Link>

          <Link
            href="/marketplace/services"
            className="rounded-[24px] border border-[#e7e3ed] bg-white p-5 text-[#202033] transition hover:border-[#6750a4] hover:text-[#6750a4]"
          >
            <p className="text-[0.68rem] uppercase tracking-[0.22em] text-[#6750a4]">Services</p>
            <h2 className="mt-3 text-2xl font-bold">Find trusted help</h2>
            <p className="mt-2 text-sm text-[#686879]">Cleaning, plumbing, repairs and household support.</p>
          </Link>
        </div>
      </section>
    </div>
  );
}
