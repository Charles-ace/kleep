import { formatUsd, formatUtcTime } from "@/lib/format.js";

export function ReadingsLegend() {
  return (
    <div className="readings-legend" aria-hidden="true">
      <span>
        <i className="legend-dot legend-below" /> below floor (counts)
      </span>
      <span>
        <i className="legend-dot legend-held" /> at / above floor (blocks)
      </span>
      <span>
        <i className="legend-dot legend-missing" /> missing
      </span>
    </div>
  );
}

export default function ReadingsGrid({ readings, label }) {
  return (
    <ol
      className="readings"
      aria-label={
        label ??
        "Ten five-minute Reflector readings. Times are in UTC."
      }
    >
      {readings.map((r) => {
        const state = !r.found ? "missing" : r.belowFloor ? "below" : "held";
        const stateText = !r.found
          ? "missing"
          : r.belowFloor
            ? "below floor"
            : "at or above floor";
        const priceText = r.found ? formatUsd(r.priceUsd, 4) : "—";
        return (
          <li
            key={r.timestamp}
            className={`reading reading-${state}`}
            title={`${formatUtcTime(r.timestamp)} UTC · ${stateText}${r.found ? ` · ${formatUsd(r.priceUsd, 5)}` : ""}`}
            aria-label={`${formatUtcTime(r.timestamp)} UTC: ${r.found ? formatUsd(r.priceUsd, 5) : "missing"}, ${stateText}`}
          >
            <span className="reading-dot" aria-hidden="true" />
            <span className="reading-time">{formatUtcTime(r.timestamp)}</span>
            <span className="reading-price">{priceText}</span>
          </li>
        );
      })}
    </ol>
  );
}
