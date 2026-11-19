import WelcomeAnnouncement from "../components/WelcomeAnnouncement";
import Navbar from "../components/Navbar";
import MarketplaceTicker from "../components/MarketplaceTicker";
import { Hero } from "../components/Hero";
import MarketplaceColumns from "../components/MarketplaceColumns";
import AboutPnp from "../components/AboutPnp";
import HowItWorks from "../components/HowItWorks";
import FinalCTA from "../components/FinalCTA";

export default function Home() {
  return (
    <>
      <header className="relative z-50">
        <WelcomeAnnouncement />
        <Navbar />
        <MarketplaceTicker />
      </header>

      <main className="flex-1">
        <Hero />
        <MarketplaceColumns />
        <AboutPnp />
        <HowItWorks />
        <FinalCTA />
      </main>
    </>
  );
}