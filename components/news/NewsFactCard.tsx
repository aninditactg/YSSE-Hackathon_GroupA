"use client";

import { useEffect, useState } from "react";
import styles from "./news.module.css";

/**
 * Animated fact-check card in the news banner. Cycles through the five
 * verification outcomes (Supported, Contradicted, Mixed, Unverified,
 * Conflicting sources) with a swap animation so every scoring type is
 * visible, not just one. Decorative and aria-hidden by the banner;
 * pauses under prefers-reduced-motion.
 */

interface FactCase {
  status: string;
  points: string;
  tone: "supported" | "contradicted" | "mixed" | "unverified" | "conflicting";
  headline: string;
  rows: { color: string; text: string }[];
}

const CASES: FactCase[] = [
  {
    status: "Supported",
    points: "0 points",
    tone: "supported",
    headline: "“Campus North is closed on 8 July.”",
    rows: [
      { color: "#2e90fa", text: "University notice, 8 July" },
      { color: "#bba86e", text: "Same date and location" },
      { color: "#e58b8b", text: "Wording compared exactly" },
    ],
  },
  {
    status: "Contradicted",
    points: "70 points",
    tone: "contradicted",
    headline: "“Metro rail stops completely from Monday.”",
    rows: [
      { color: "#2e90fa", text: "Transport notice: normal service" },
      { color: "#bba86e", text: "Same date checked" },
      { color: "#e58b8b", text: "Exact wording matched" },
    ],
  },
  {
    status: "Mixed",
    points: "35 points",
    tone: "mixed",
    headline: "“Train tickets are online only this year.”",
    rows: [
      { color: "#2e90fa", text: "Online sales confirmed" },
      { color: "#bba86e", text: "Counters still sell a quota" },
      { color: "#e58b8b", text: "Part of the claim fails" },
    ],
  },
  {
    status: "Unverified",
    points: "No score",
    tone: "unverified",
    headline: "“Dhaka University closed on 9 July.”",
    rows: [
      { color: "#2e90fa", text: "Reference exists for 8 July" },
      { color: "#bba86e", text: "Date does not match" },
      { color: "#e58b8b", text: "No verdict given" },
    ],
  },
  {
    status: "Conflicting",
    points: "No score",
    tone: "conflicting",
    headline: "“Bus fare is 20 taka on every route.”",
    rows: [
      { color: "#2e90fa", text: "One source supports it" },
      { color: "#bba86e", text: "Another source contradicts it" },
      { color: "#e58b8b", text: "Numeric score withheld" },
    ],
  },
];

const TONE_CLASS = {
  supported: styles.factToneSupported,
  contradicted: styles.factToneContradicted,
  mixed: styles.factToneMixed,
  unverified: styles.factToneUnverified,
  conflicting: styles.factToneConflicting,
} as const;

export function NewsFactCard() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % CASES.length), 3400);
    return () => window.clearInterval(timer);
  }, []);

  const current = CASES[index];

  return (
    <div className={`${styles.factCard} ${TONE_CLASS[current.tone]}`}>
      <div className={styles.factCardTop}>
        <span className={styles.factStamp}>FACT CHECK</span>
        <span className={styles.factStatus}>Reviewed</span>
      </div>

      <div key={index} className={styles.factBody}>
        <p className={styles.factHeadline}>{current.headline}</p>
        <div className={styles.factRows}>
          {current.rows.map((row) => (
            <span className={styles.factRow} key={row.text}>
              <i className={styles.factDot} style={{ background: row.color }} />
              {row.text}
            </span>
          ))}
        </div>
        <div className={styles.factVerdict}>
          {current.status}
          <span className={styles.factVerdictScore}>{current.points}</span>
        </div>
      </div>

      <div className={styles.factDots} aria-hidden="true">
        {CASES.map((c, i) => (
          <span
            key={c.status}
            className={`${styles.factDotIndicator} ${i === index ? styles.factDotIndicatorActive : ""}`}
          />
        ))}
      </div>
    </div>
  );
}
