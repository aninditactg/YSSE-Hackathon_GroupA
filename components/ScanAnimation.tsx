"use client";

import { useEffect, useState } from "react";
import styles from "./HomeDashboard.module.css";

/**
 * Hero visual: three mini result cards fanned in 3D layers. The front
 * card cycles through sample checks (link → donation → news) with its
 * result; hover spreads the fan. Decorative demo only — the real checks
 * live on their own pages. Pauses cycling under prefers-reduced-motion.
 */

interface Stage {
  label: string;
  target: string;
  status: string;
  result: string;
  tone: "high" | "elevated" | "supported";
  meter: number;
  icon: "link" | "donation" | "news";
}

const STAGES: Stage[] = [
  {
    label: "Link check",
    target: "offer.example",
    status: "Checking listed hosts…",
    result: "70 · High",
    tone: "high",
    meter: 70,
    icon: "link",
  },
  {
    label: "Donation appeal",
    target: "017****678",
    status: "Comparing reviewed campaigns…",
    result: "50 · Elevated",
    tone: "elevated",
    meter: 50,
    icon: "donation",
  },
  {
    label: "News claim",
    target: "Reviewed source match",
    status: "Matching exact claim and date…",
    result: "0 · Supported",
    tone: "supported",
    meter: 6,
    icon: "news",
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

const POS_CLASS = [styles.scanPos0, styles.scanPos1, styles.scanPos2] as const;

function StageIcon({ icon }: { icon: Stage["icon"] }) {
  const common = {
    width: 22,
    height: 22,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  if (icon === "link") {
    return (
      <svg {...common}>
        <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" />
        <path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
      </svg>
    );
  }
  if (icon === "donation") {
    return (
      <svg {...common}>
        <path d="M19.5 12.6 12 20l-7.5-7.4A5 5 0 1 1 12 6.2a5 5 0 1 1 7.5 6.4z" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-4 0V9" />
      <path d="M18 14h-8M15 18h-5M10 6h8v4h-8z" />
    </svg>
  );
}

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
      className={styles.scanStackWrap}
      role="img"
      aria-label="Animated sample: Detectify scanning a link, a donation appeal and a news claim, showing each result."
    >
      <div className={styles.scanStack} aria-hidden="true">
        {STAGES.map((s, i) => {
          const offset = (i - index + STAGES.length) % STAGES.length;
          return (
            <div key={s.label} className={`${styles.scanMiniCard} ${POS_CLASS[offset]}`}>
              <span className={styles.scanCardBeam} aria-hidden="true" />
              <div className={styles.scanMiniTop}>
                <span className={styles.scanMiniIcon}>
                  <StageIcon icon={s.icon} />
                </span>
                <span className={styles.previewInfo}>
                  <strong>{s.label}</strong>
                  <span>{s.target}</span>
                </span>
                <span className={`${styles.previewScore} ${TONE_CLASS[s.tone]}`}>
                  {s.result}
                </span>
              </div>
              <div className={styles.previewMeter}>
                <span
                  className={`${styles.previewMeterFill} ${FILL_CLASS[s.tone]}`}
                  style={{ width: `${s.meter}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className={styles.scanStatusRow} aria-hidden="true">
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
  );
}
