"use client";

import { useCallback, useEffect, useState } from "react";
import FloorLane from "./FloorLane";
import LabelBadge from "./LabelBadge";
import {
  formatUsd,
  formatUtcClock,
  priceFromRaw,
} from "@/lib/format.js";


function MarketCard({ market }) {
  const spot = market?.latestPrice
    ? priceFromRaw(market.latestPrice.price)
    : null;
  return (
    <article className="market-card">
      <header className="market-card-head">
        <div>
          <h3 className="market-code">{market.code}</h3>
          <p className="market-kind">
            {market.isDemo
              ? "XLM demo · floor set above the real price"
              : "Digital dollar · 24h wait · 8-day term"}
          </p>
        </div>
        <LabelBadge label={market.label} />
      </header>
      <div className="market-numbers">
        <div>
          <span className="tiny-label">Price now</span>
          <span className="market-price mono">
            {spot === null ? "—" : formatUsd(spot, 4)}
          </span>
        </div>
        <div className="market-floor-num">
          <span className="tiny-label">Payout floor</span>
          <span className="mono">
            {formatUsd(priceFromRaw(market.floor), 2)}
          </span>
        </div>
      </div>
      <FloorLane floorRaw={market.floor} priceRaw={market.latestPrice?.price ?? null} />
    </article>
  );
}

function MarketSkeleton() {
  return (
    <article className="market-card market-skeleton" aria-hidden="true">
      <div className="skeleton skeleton-title" />
      <div className="skeleton skeleton-price" />
      <div className="skeleton skeleton-lane" />
      <div className="skeleton skeleton-line" />
    </article>
  );
}

export default function LiveMarkets() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/prices", { cache: "no-store" });
      const json = await response.json();
      if (!response.ok) {
        throw new Error(json?.error ?? "Price feed unavailable.");
      }
      setData(json);
      setError(null);
    } catch (err) {
      setError(err?.message ?? "Could not read the live price feed.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 15_000);
    return () => clearInterval(timer);
  }, [load]);

  return (
    <div className="live-markets">
      <div className="live-head">
        <div>
          <p className="eyebrow">Live price feed · Reflector</p>
          <h2>Today&apos;s price vs. the payout floor.</h2>
        </div>
        <div className="live-meta">
          <span className="live-pill">
            <span className="pulse-dot" /> LIVE
          </span>
          <span className="mono live-clock">
            {data
              ? `${formatUtcClock(data.ledger.closeTime)} UTC · ledger ${data.ledger.sequence}`
              : loading
                ? "Reading testnet…"
                : "Offline"}
          </span>
        </div>
      </div>
      {error && (
        <p className="inline-error" role="status">
          {error} Showing the last good read.
        </p>
      )}
      <div className="market-grid">
        {data ? (
          data.markets.map((m) => <MarketCard key={m.id} market={m} />)
        ) : (
          <>
            <MarketSkeleton />
            <MarketSkeleton />
            <MarketSkeleton />
          </>
        )}
      </div>
      <p className="live-footnote">
        Prices are live Reflector readings on Stellar testnet{" "}
        <LabelBadge label="REAL" />. Each payout floor is fixed when its market
        is created and can never be changed. The XLM{" "}
        <LabelBadge label="DEMO" /> floor sits far above its real price on
        purpose, so the demo can show a payout.
      </p>
    </div>
  );
}
