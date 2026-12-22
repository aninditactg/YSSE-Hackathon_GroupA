import type { Band, CheckKind, SignalHit } from "../contracts/schemas";
import { parse } from "tldts";
import { parseHttpUrl } from "../contracts/schemas";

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

export interface LinkRuleResult {
  valid: boolean;
  host: string | null;
  registrableDomain: string | null;
  signals: Array<"L1" | "L2" | "L3" | "L4">;
  points: number;
  unresolved: boolean;
}

const SHORTENER_HOSTS = new Set([
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "goo.gl",
  "ow.ly",
  "is.gd",
  "cutt.ly",
  "rb.gy",
]);

const LISTED_RISKY_DOMAINS = new Set([
  "example-phish.test",
  "malicious-login.test",
]);

const PROTECTED_BRANDS = ["paypal", "microsoft", "apple", "google", "bkash", "nagad"];

function isOneEditAway(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
    } else {
      edits++;
      if (edits > 1) return false;
      if (a.length > b.length) i++;
      else if (b.length > a.length) j++;
      else {
        i++;
        j++;
      }
    }
  }
  if (i < a.length || j < b.length) edits++;
  return edits === 1;
}

export function evaluateLinkRules(rawUrl: string): LinkRuleResult {
  const parsed = parseHttpUrl(rawUrl);
  if (!parsed) {
    return {
      valid: false,
      host: null,
      registrableDomain: null,
      signals: [],
      points: 0,
      unresolved: true,
    };
  }

  const host = parsed.hostname.toLowerCase();
  const domainInfo = parse(host);
  const registrableDomain = domainInfo.domain?.toLowerCase() ?? null;
  const label = domainInfo.domainWithoutSuffix?.toLowerCase() ?? "";

  const signals = new Set<"L1" | "L2" | "L3" | "L4">();
  let points = 0;

  if (domainInfo.isIp) {
    signals.add("L4");
    points += 15;
  }

  if (
    SHORTENER_HOSTS.has(host) ||
    (registrableDomain && SHORTENER_HOSTS.has(registrableDomain))
  ) {
    signals.add("L3");
    points += 10;
  }

  if (
    LISTED_RISKY_DOMAINS.has(host) ||
    (registrableDomain && LISTED_RISKY_DOMAINS.has(registrableDomain))
  ) {
    signals.add("L1");
    points += 70;
  }

  const isApproved = registrableDomain ? LISTED_RISKY_DOMAINS.has(registrableDomain) : false;
  if (
    !isApproved &&
    label.length >= 5 &&
    PROTECTED_BRANDS.some((brand) => brand !== label && isOneEditAway(label, brand))
  ) {
    signals.add("L2");
    points += 25;
  }

  const unresolved = signals.has("L3") && !signals.has("L1");

  return {
    valid: true,
    host,
    registrableDomain,
    signals: Array.from(signals),
    points,
    unresolved,
  };
}

export type RiskLevel = "low" | "medium" | "high";

export function clampScore(points: number): number {
  if (!Number.isFinite(points)) return 0;
  return Math.max(0, Math.min(100, Math.round(points)));
}

export function getRiskLevel(score: number): RiskLevel {
  if (score >= 70) return "high";
  if (score >= 30) return "medium";
  return "low";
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
