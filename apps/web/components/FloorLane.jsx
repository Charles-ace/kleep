import {
  floorRailPosition,
  formatUsd,
  priceFromRaw,
  railPosition,
  toNumber,
} from "@/lib/format.js";

export default function FloorLane({ floorRaw, priceRaw, caption = true }) {
  const floor = priceFromRaw(floorRaw);
  const spot =
    priceRaw === null || priceRaw === undefined ? null : priceFromRaw(priceRaw);
  if (spot === null || !Number.isFinite(spot) || !Number.isFinite(floor)) {
    return (
      <div className="floor-lane floor-lane-empty" role="status">
        Waiting for the next Reflector price…
      </div>
    );
  }
  const below = spot < floor;
  const floorPos = floorRailPosition(floor, spot);
  const spotPos = railPosition(spot, floor, spot);
  const deltaPct = ((spot - floor) / floor) * 100;
  const stateText = below
    ? `${Math.abs(deltaPct).toFixed(1)}% below floor`
    : `${deltaPct.toFixed(2)}% above floor`;

  return (
    <div
      className={`floor-lane ${below ? "is-below" : "is-held"}`}
      role="img"
      aria-label={`Price now ${formatUsd(spot, 4)} versus payout floor ${formatUsd(floor, 4)}. ${stateText}.`}
    >
      <div className="lane-track" aria-hidden="true">
        <span className="lane-rail" />
        <span className="lane-floor" style={{ left: `${floorPos}%` }} />
        <span className="lane-spot" style={{ left: `${spotPos}%` }}>
          <span className="lane-spot-dot" />
        </span>
      </div>
      {caption && (
        <div className="lane-caption" aria-hidden="true">
          <span className="lane-state">{stateText}</span>
          <span className="lane-key">
            <span className="key-floor-mark" /> floor {formatUsd(floor, 2)}
          </span>
        </div>
      )}
    </div>
  );
}
