import WelcomeAnnouncement from "../components/WelcomeAnnouncement";
import Navbar from "../components/Navbar";
import { Hero } from "../components/Hero";
import MarketplaceMasonry from "../components/MarketplaceMasonry";
import AboutPnp from "../components/AboutPnp";
import HowItWorks from "../components/HowItWorks";
import FinalCTA from "../components/FinalCTA";

async function fetchCatalog(resource, perPage = 50) {
  const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

  try {
    const url = new URL(`/api/marketplace/${resource}?per_page=${perPage}`, apiBaseUrl);
    const response = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    });

    if (!response.ok) return { records: [], unavailable: true };

    const payload = await response.json();
    return {
      records: Array.isArray(payload.data) ? payload.data : [],
      unavailable: false,
    };
  } catch {
    return { records: [], unavailable: true };
  }
}

export default async function Home() {
  const [shopResult, productResult, serviceResult] = await Promise.all([
    fetchCatalog("shops"),
    fetchCatalog("products"),
    fetchCatalog("services"),
  ]);
  const catalog = {
    shops: shopResult.records,
    products: productResult.records,
    services: serviceResult.records,
    unavailable: {
      shops: shopResult.unavailable,
      products: productResult.unavailable,
      services: serviceResult.unavailable,
    },
  };
  const heroCatalog = {
    shops: catalog.shops.slice(0, 4),
    products: catalog.products.slice(0, 4),
    services: catalog.services.slice(0, 4),
    unavailable: catalog.unavailable,
  };

  return (
    <div className="shopping-page min-h-screen bg-shopping-canvas">
      <WelcomeAnnouncement />
      <Navbar />

      <main className="flex-1">
        <Hero catalog={heroCatalog} />
        <MarketplaceMasonry catalog={catalog} />
        <AboutPnp />
        <HowItWorks />
        <FinalCTA />
      </main>
    </div>
  );
}
