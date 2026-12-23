import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import KleepApp from "@/components/KleepApp";

export const metadata = {
  title: "Live demo",
  description:
    "Run a real XLM demo payout, try to cheat a healthy USDC policy, and create a one-click testnet wallet.",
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
