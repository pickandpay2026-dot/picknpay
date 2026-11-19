import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <section className="glass-panel max-w-md rounded-2xl p-8 text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-aqua">
          404
        </p>
        <h1 className="mt-4 text-3xl font-bold text-ink">Page not found</h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          The page you were looking for no longer exists or was moved.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-full bg-brand px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90"
        >
          Back to home
        </Link>
      </section>
    </main>
  );
}
