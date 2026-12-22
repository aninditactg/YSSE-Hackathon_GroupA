"use client";

import { useEffect, useState } from "react";

/**
 * Professional score presentation: animated donut gauge + 0–100 band scale
 * with a marker. A null score (insufficient evidence) shows an empty gauge
 * and "—" — never a numeric badge (RSK-01/RSK-02). Motion respects
 * prefers-reduced-motion.
 */

const BAND_COLORS: Record<string, string> = {
  "few-signals": "#027a48",
  caution: "#b54708",
  elevated: "#dc6803",
  high: "#b42318",
  insufficient: "#98a2b3",
};

const RADIUS = 52;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function ScoreGauge({
  score,
  band,
  bandLabel,
}: {
  score: number | null;
  band: string;
  bandLabel: string;
}) {
  const [display, setDisplay] = useState(0);
  const color = BAND_COLORS[band] ?? "#98a2b3";

  useEffect(() => {
    if (score === null) {
      setDisplay(0);
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplay(score);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const duration = 850;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(score * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [score]);

  const offset = CIRCUMFERENCE * (1 - display / 100);

  return (
    <div className="scoreGaugeWrap">
      <div
        className="scoreGauge"
        role="img"
        aria-label={
          score === null
            ? `No numeric score. Result: ${bandLabel}`
            : `Risk score ${score} out of 100. Result: ${bandLabel}`
        }
      >
        <svg width="118" height="118" viewBox="0 0 118 118" aria-hidden="true">
          <circle
            className="scoreGaugeTrack"
            cx="59"
            cy="59"
            r={RADIUS}
            fill="none"
            strokeWidth="10"
          />
          <circle
            className="scoreGaugeFill"
            cx="59"
            cy="59"
            r={RADIUS}
            fill="none"
            stroke={color}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={offset}
          />
        </svg>
        <div className="scoreGaugeCenter">
          <span className="scoreGaugeValue">{score === null ? "—" : display}</span>
          <span className="scoreGaugeBand" style={{ color }}>
            {bandLabel}
          </span>
        </div>
      </div>

      <div className="scoreScaleWrap" aria-hidden="true">
        <div className="scoreScale">
          {score !== null && (
            <span
              className="scoreMarker"
              style={{ left: `${Math.max(0, Math.min(100, display))}%` }}
            />
          )}
        </div>
        <div className="scoreScaleLabels">
          <span style={{ left: "0%" }}>0</span>
          <span style={{ left: "20%" }}>20</span>
          <span style={{ left: "50%" }}>50</span>
          <span style={{ left: "70%" }}>70</span>
          <span style={{ left: "100%" }}>100</span>
        </div>
        <p className="scoreScaleCaption">
          {score === null
            ? "No score — evidence is insufficient for a numeric result."
            : "Score bands: 0–19 Few signals · 20–49 Caution · 50–69 Elevated · 70–100 High"}
        </p>
      </div>
    </div>
  );
}
