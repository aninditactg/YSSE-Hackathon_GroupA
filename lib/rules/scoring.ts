import type { Band, SignalHit } from "../contracts/schemas";

/** Risk score + evidence rules (SRS §08, RSK-01/RSK-02). Rule set v1. */

export const RULE_VERSION = "v1" as const;
export const REFERENCE_DATE = "2026-12-18";

export const BAND_ACTIONS: Record<Band, string> = {
  "few-signals": "Check the original source before acting.",
  caution: "Review the highlighted evidence.",
  elevated: "Pause and verify through another channel.",
  high: "Avoid acting on the request while unresolved.",
  insufficient: "Explain what information would help before deciding.",
};

export const BAND_LABELS: Record<Band, string> = {
  "few-signals": "Few signals",
  caution: "Caution",
  elevated: "Elevated",
  high: "High",
  insufficient: "Insufficient evidence",
};

/** Inclusive bands (RSK-02). Input is capped at 100 by totalPoints. */
export function bandForScore(score: number): Band {
  if (score <= 19) return "few-signals";
  if (score <= 49) return "caution";
  if (score <= 69) return "elevated";
  return "high";
}

/** Count each distinct triggered rule once, sum, cap at 100 (RSK-01). */
export function totalPoints(signals: SignalHit[]): number {
  const seen = new Set<string>();
  let sum = 0;
  for (const s of signals) {
    if (seen.has(s.id)) continue;
    seen.add(s.id);
    sum += s.points;
  }
  return Math.min(100, sum);
}
