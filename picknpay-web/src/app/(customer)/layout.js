import Header from "@/components/layout/Header";

export default function CustomerLayout({ children }) {
  return (
    <div className="min-h-screen bg-pearl text-ink">
      <Header />

      <main className="mx-auto w-full max-w-[1600px] px-3 py-5 sm:px-5 lg:px-8">
        {children}
      </main>
    </div>
  );
}
