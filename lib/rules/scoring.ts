import type { Band, CheckKind, SignalHit } from "../contracts/schemas";

/** Risk score + evidence rules (SRS §08, RSK-01/RSK-02). Rule set v1. */

export const RULE_VERSION = "v1" as const;
export const REFERENCE_DATE = "2026-12-18";

export const RULE_WEIGHTS: Readonly<
  Record<CheckKind, Readonly<Record<string, number>>>
> = {
  donation: { D1: 30, D2: 20, D3: 10 },
  news: { N1: 70, N2: 35, N3: 0 },
  social: { S1: 25, S2: 40, S3: 10, S4: 20 },
  link: { L1: 70, L2: 25, L3: 10, L4: 15 },
  app: { A1: 35, A2: 25, A3: 25, A4: 70 },
};

const NEWS_FINDING_IDS = new Set(["N1", "N2", "N3"]);
const WEIGHT_BY_SIGNAL_ID: Readonly<Record<string, number>> = Object.assign(
  {},
  ...Object.values(RULE_WEIGHTS),
);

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
  let newsFindingCounted = false;
  for (const s of signals) {
    if (seen.has(s.id)) continue;
    seen.add(s.id);
    if (NEWS_FINDING_IDS.has(s.id)) {
      if (newsFindingCounted) continue;
      newsFindingCounted = true;
    }
    sum += WEIGHT_BY_SIGNAL_ID[s.id] ?? s.points;
  }
  return Math.min(100, sum);
}

export function calculateRisk(input: {
  kind: CheckKind;
  signals: SignalHit[];
  skipped: string[];
  evaluable: boolean;
  action?: string;
}) {
  const seen = new Set<string>();
  let newsFindingSelected = false;
  const signals = input.signals.flatMap((signal) => {
    if (seen.has(signal.id)) return [];
    seen.add(signal.id);
    if (input.kind === "news" && NEWS_FINDING_IDS.has(signal.id)) {
      if (newsFindingSelected) return [];
      newsFindingSelected = true;
    }
    const points = RULE_WEIGHTS[input.kind][signal.id];
    return [{ ...signal, points: points ?? signal.points }];
  });
  const score = input.evaluable ? totalPoints(signals) : null;
  const band: Band = score === null ? "insufficient" : bandForScore(score);

  return {
    score,
    band,
    bandLabel: BAND_LABELS[band],
    coverage: input.skipped.length > 0 ? ("partial" as const) : ("full" as const),
    signals,
    skipped: input.skipped,
    ruleVersion: RULE_VERSION,
    referenceDate: REFERENCE_DATE,
    action: input.action ?? BAND_ACTIONS[band],
  };
}
