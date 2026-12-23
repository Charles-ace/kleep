"use client";

import { useCallback, useEffect, useState } from "react";
import FloorLane from "./FloorLane";
import LabelBadge from "./LabelBadge";
import {
  formatKusd,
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
              ? "demo market · wait next tick · 24h term"
              : "real market · wait 24h · 7d term"}
          </p>
        </div>
        <LabelBadge label={market.label} />
      </header>
      <div className="market-numbers">
        <div>
          <span className="tiny-label">Spot</span>
          <span className="market-price mono">
            {spot === null ? "—" : formatUsd(spot, 4)}
          </span>
        </div>
        <div className="market-floor-num">
          <span className="tiny-label">Floor</span>
          <span className="mono">
            {formatUsd(priceFromRaw(market.floor), 2)}
          </span>
        </div>
      </div>
      <FloorLane floorRaw={market.floor} priceRaw={market.latestPrice?.price ?? null} />
      <div className="market-meta">
        <span>
          fee {market.feeBps / 100}%{" "}
          <span className="meta-tag">PLACEHOLDER</span>
        </span>
        <span>
          pool {formatKusd(market.pool.free, 0)}{" "}
          <span className="meta-tag">STAND-IN</span>
        </span>
      </div>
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
          <p className="eyebrow">Live from Reflector</p>
          <h2>Spot vs. floor, right now.</h2>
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
        Prices are REAL Reflector ticks on Stellar testnet. Floors are fixed in
        each market at creation. A demo floor sits far above spot by design.
        Real markets wait 24 hours after buying and reject a buy with{" "}
        <code>PriceShaky</code> if any of the last ten ticks is below $0.995
        or fewer than eight exist; the XLM demo is exempt.
      </p>
    </div>
  );
}
