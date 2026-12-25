import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import KleepApp from "@/components/KleepApp";

export const metadata = {
  title: "Live demo",
  description:
    "Payout cover for digital dollars, live on Stellar testnet. Try a real testnet payout with a throwaway key, ask the contract to pay a real USDC policy that stayed above its floor and watch it refuse, or open a free test wallet. Play money only.",
};

export default function AppPage() {
  return (
    <div className="page app-page">
      <SiteHeader app />
      <main>
        <KleepApp />
      </main>
      <SiteFooter />
    </div>
  );
}
