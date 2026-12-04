"use client";

import { ShieldCheck } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";

export default function DashboardHero() {
  const { user } = useAuth();

  return (
    <section className="glass-panel relative isolate min-h-[280px] overflow-hidden rounded-[24px] p-5 sm:p-7 lg:min-h-[320px] lg:p-9">
      <div className="absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
        <div className="absolute -right-20 -top-32 h-72 w-72 rounded-full border border-aqua/10 bg-aqua/[0.04] blur-[2px]" />
        <div className="absolute right-12 top-10 h-44 w-44 rotate-12 rounded-[36px] border border-brand/20 bg-brand/[0.05] backdrop-blur-md" />
        <div className="absolute bottom-[-5rem] right-[-2rem] h-52 w-52 rounded-full border border-iridescent-pink/10" />
      </div>

      <div className="grid h-full items-end gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="max-w-2xl">
          <div className="mb-5 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-mint">
            <span className="h-2 w-2 rounded-full bg-mint shadow-[0_0_14px_rgba(140,235,192,0.65)]" />
            Session operational
          </div>
          <p className="text-sm text-muted">
            Welcome back, {user?.name || "Administrator"}
          </p>
          <h2 className="mt-2 max-w-xl text-3xl font-bold leading-[1.05] text-ink sm:text-4xl lg:text-[44px]">
            Marketplace command,{" "}
            <span className="text-aqua">one clear view.</span>
          </h2>
          <p className="mt-5 max-w-xl text-sm leading-7 text-muted">
            Customer registration metrics and business oversight are available.
            Order and review reporting will follow when those modules are implemented.
          </p>
        </div>

        <div className="hidden justify-self-end lg:block">
          <div className="relative flex h-48 w-60 items-center justify-center rounded-[28px] border border-white/[0.10] bg-[#1e1e2a]/65 shadow-[0_24px_70px_rgba(0,0,0,0.32)]">
            <div className="absolute inset-3 rounded-[20px] border border-brand/10" />
            <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-mint/20 bg-mint/[0.08]">
              <ShieldCheck size={34} className="text-mint" aria-hidden="true" />
            </div>
            <div className="absolute bottom-5 left-6 right-6 flex items-center justify-between border-t border-white/[0.08] pt-3">
              <span className="text-[10px] uppercase tracking-[0.16em] text-muted">Access</span>
              <span className="text-xs font-bold text-mint">Verified</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
