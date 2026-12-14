import WelcomeAnnouncement from "../components/WelcomeAnnouncement";
import GlobalBackground from "../components/GlobalBackground";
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
      <GlobalBackground />
      <WelcomeAnnouncement />
      <Navbar />
      <MarketplaceTicker />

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
