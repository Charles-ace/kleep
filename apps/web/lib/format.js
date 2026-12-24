const PRICE_DIVISOR = 100_000_000_000_000;
const KUSD_DIVISOR = 10_000_000;

export function toNumber(value) {
  if (typeof value === "number") return value;
  if (typeof value === "bigint") return Number(value);
  if (typeof value === "string" && value.length > 0) return Number(value);
  return 0;
}

export function formatUsd(value, digits = 4) {
  const n = toNumber(value);
  if (!Number.isFinite(n)) return "$—";
  return `$${n.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`;
}

export function priceFromRaw(raw) {
  return toNumber(raw) / PRICE_DIVISOR;
}

export function formatPrice(raw, digits = 4) {
  return formatUsd(priceFromRaw(raw), digits);
}

export function formatKusd(raw, maxFractionDigits = 2) {
  const n = toNumber(raw) / KUSD_DIVISOR;
  if (!Number.isFinite(n)) return "—";
  return `${n.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxFractionDigits,
  })} KUSD`;
}

export function formatKusdNumber(raw, maxFractionDigits = 2) {
  const n = toNumber(raw) / KUSD_DIVISOR;
  return n.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxFractionDigits,
  });
}

export function formatBps(bps) {
  const pct = toNumber(bps) / 100;
  return `${Number.isInteger(pct) ? pct : pct.toFixed(2)}%`;
}

export function formatUtcTime(ts) {
  const n = toNumber(ts);
  if (!Number.isFinite(n) || n <= 0) return "—";
  const d = new Date(n * 1000);
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export function formatUtcClock(ts) {
  const n = toNumber(ts);
  if (!Number.isFinite(n) || n <= 0) return "—";
  const d = new Date(n * 1000);
  return `${formatUtcTime(ts)}:${String(d.getUTCSeconds()).padStart(2, "0")}`;
}

export function formatUtcDateTime(ts) {
  const n = toNumber(ts);
  if (!Number.isFinite(n) || n <= 0) return "—";
  const d = new Date(n * 1000);
  const date = d.toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
  });
  return `${date}, ${formatUtcTime(ts)} UTC`;
}

export function formatWindow(start) {
  return `${formatUtcTime(start)}–${formatUtcTime(toNumber(start) + 2700)} UTC`;
}

export function formatDuration(seconds) {
  const s = toNumber(seconds);
  if (s === 0) return "none";
  if (s % 86400 === 0) return `${s / 86400} day${s / 86400 === 1 ? "" : "s"}`;
  if (s % 3600 === 0) return `${s / 3600} hour${s / 3600 === 1 ? "" : "s"}`;
  if (s % 60 === 0) return `${s / 60} minutes`;
  return `${s} seconds`;
}

export function shortAddress(address) {
  if (!address) return "";
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}

export function shortHash(hash) {
  if (!hash) return "";
  return `${hash.slice(0, 8)}…${hash.slice(-6)}`;
}

export function errorNameFromSimulation(error) {
  const text = String(error ?? "");
  const contract = text.match(/Error\(Contract,\s*#(\d+)\)/);
  if (contract) {
    const code = Number(contract[1]);
    const names = {
      1: "NotAligned",
      2: "TooEarly",
      3: "WindowNotFinished",
      4: "ClaimClosed",
      5: "NotEnoughReadings",
      6: "PriceHeld",
      7: "AlreadyPaid",
      8: "AlreadyBelowFloor",
      9: "StalePrice",
      10: "PoolShort",
      11: "PriceShaky",
    };
    return { code, name: names[code] ?? "ContractError" };
  }
  return { code: null, name: "TransactionError" };
}

// Map a floor or spot price onto a 0–100% rail. The rail always includes
// zero, the floor, and spot so the two markers can never leave the track.
export function railPosition(price, floor, other) {
  const values = [0, toNumber(price), toNumber(floor), toNumber(other)].filter(
    (v) => Number.isFinite(v),
  );
  const max = Math.max(...values, 0.0001);
  const paddedMax = max * 1.12;
  const pct = (toNumber(price) / paddedMax) * 100;
  return Math.min(96, Math.max(2, pct));
}

export function floorRailPosition(floor, spot) {
  const max = Math.max(toNumber(spot), toNumber(floor), 0.0001) * 1.12;
  const pct = (toNumber(floor) / max) * 100;
  return Math.min(96, Math.max(2, pct));
}
