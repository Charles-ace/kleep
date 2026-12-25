import {
  Bricolage_Grotesque,
  Instrument_Sans,
  JetBrains_Mono,
} from "next/font/google";
import "./globals.css";
import "./landing.css";
import "./app.css";

const display = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const body = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata = {
  title: {
    default: "Kleep — payout cover for digital dollars",
    template: "%s · Kleep",
  },
  description:
    "A live demo of payout cover for digital dollars (stablecoins) on Stellar testnet. If a digital dollar like USDC stays below its floor for a 45-minute window, the contract pays the policy owner the full cover. Play money only.",
  applicationName: "Kleep",
};

export const viewport = {
  themeColor: "#F5F1E6",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        className={`${display.variable} ${body.variable} ${mono.variable}`}
      >
        {children}
      </body>
    </html>
  );
}
