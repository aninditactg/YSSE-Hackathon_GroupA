"use client";

import { useEffect, useState } from "react";
import styles from "./HomeDashboard.module.css";

/**
 * Hero scanning animation: cycles through sample checks with a moving
 * scan beam, then reveals each result lightly. Decorative demo only —
 * the real checks live on their own pages. Respects prefers-reduced-motion
 * (stays on the first stage, no cycling).
 */

interface Stage {
  label: string;
  target: string;
  status: string;
  result: string;
  tone: "high" | "elevated" | "supported";
  meter: number;
}

const STAGES: Stage[] = [
  {
    label: "Link check",
    target: "offer.example",
    status: "Checking listed hosts…",
    result: "70 · High",
    tone: "high",
    meter: 70,
  },
  {
    label: "Donation appeal",
    target: "017****678",
    status: "Comparing reviewed campaigns…",
    result: "50 · Elevated",
    tone: "elevated",
    meter: 50,
  },
  {
    label: "News claim",
    target: "Reviewed source match",
    status: "Matching exact claim and date…",
    result: "0 · Supported",
    tone: "supported",
    meter: 6,
  },
];

const TONE_CLASS = {
  high: styles.previewHigh,
  elevated: styles.previewElevated,
  supported: styles.previewSupported,
} as const;

const FILL_CLASS = {
  high: styles.fillHigh,
  elevated: styles.fillElevated,
  supported: styles.fillSupported,
} as const;

export function ScanAnimation() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(
      () => setIndex((i) => (i + 1) % STAGES.length),
      2400,
    );
    return () => window.clearInterval(timer);
  }, []);

  const stage = STAGES[index];

  return (
    <div
      className={styles.scanCard}
      role="img"
      aria-label="Animated sample: Detectify scanning a link, a donation appeal and a news claim, showing each result."
    >
      <div className={styles.scanViewport} aria-hidden="true">
        <span className={`${styles.scanCorner} ${styles.scanCornerTl}`} />
        <span className={`${styles.scanCorner} ${styles.scanCornerTr}`} />
        <span className={`${styles.scanCorner} ${styles.scanCornerBl}`} />
        <span className={`${styles.scanCorner} ${styles.scanCornerBr}`} />
        <span className={styles.scanBeam} />
        <span className={styles.scanIcon}>
          <svg
            width="44"
            height="44"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z" />
            <path d="m9 12 2 2 4-4" />
          </svg>
        </span>
        <span className={styles.scanRings} />
      </div>

      <div className={styles.scanBody} aria-hidden="true">
        <div className={styles.scanRowTop}>
          <span className={styles.previewInfo}>
            <strong>{stage.label}</strong>
            <span>{stage.target}</span>
          </span>
          <span
            key={index}
            className={`${styles.previewScore} ${TONE_CLASS[stage.tone]} ${styles.scanResult}`}
          >
            {stage.result}
          </span>
        </div>

        <div className={styles.previewMeter}>
          <span
            className={`${styles.previewMeterFill} ${FILL_CLASS[stage.tone]} ${styles.scanMeterFill}`}
            style={{ width: `${stage.meter}%` }}
          />
        </div>

        <div className={styles.scanStatusRow}>
          <span className={styles.previewDot} />
          <span key={index} className={styles.scanStatusText}>
            {stage.status}
          </span>
          <span className={styles.scanDots}>
            {STAGES.map((s, i) => (
              <span
                key={s.label}
                className={`${styles.scanDot} ${i === index ? styles.scanDotActive : ""}`}
              />
            ))}
          </span>
        </div>
      </div>
    </div>
  );
}
