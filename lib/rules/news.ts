import type { RelatedEntry, SignalHit } from "../contracts/schemas";
import { wordJaccard } from "./text";

/** News rules v1 (SRS §04, §08): N1 70 / N2 35 / N3 0 — choose one only. */

export type NewsFinding = "supported" | "contradicted" | "mixed";

export interface NewsReference {
  id: string;
  claim: string;
  finding: NewsFinding;
  publisher: string;
  evidenceUrl: string;
  effectiveDate?: string;
  place?: string;
  reviewedAt: string;
}

export interface NewsRuleOutput {
  signals: SignalHit[];
  /** Withhold the numeric score when verdict is Unverified / Conflicting. */
  evaluable: boolean;
  verdict: string;
  related: RelatedEntry[];
  action: string;
}

const FINDING_POINTS: Record<NewsFinding, { id: string; points: number; reason: string }> = {
  contradicted: {
    id: "N1",
    points: 70,
    reason: "An exact reviewed match contradicts this claim.",
  },
  mixed: {
    id: "N2",
    points: 35,
    reason: "An exact reviewed match gives a mixed finding for this claim.",
  },
  supported: {
    id: "N3",
    points: 0,
    reason: "An exact reviewed match supports this claim.",
  },
};

/**
 * `exactEligible` must already be filtered by the repository to exact
 * normalized matches with compatible date/place/subject (NEWS-03).
 * Numbers and negations are preserved by normalization — never stripped.
 */
export function evaluateNews(
  input: { claim: string },
  exactEligible: NewsReference[],
  candidates: NewsReference[],
): NewsRuleOutput {
  const related: RelatedEntry[] = candidates
    .map((ref) => ({
      ref,
      similarity: wordJaccard(input.claim, ref.claim),
    }))
    .filter((x) => x.similarity >= 0.5)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 3)
    .map(({ ref }) => ({
      publisher: ref.publisher,
      publicationDate: ref.effectiveDate,
      reviewedWording: ref.claim,
      evidenceUrl: ref.evidenceUrl,
      note: "Related reading only — this item may concern another date, place or event and does not decide your claim.",
    }));

  if (exactEligible.length === 0) {
    return {
      signals: [],
      evaluable: false,
      verdict: "Unverified",
      related,
      action:
        "No reviewed source matches this exact claim and date. Check the original source before sharing.",
    };
  }

  const findings = new Set(exactEligible.map((r) => r.finding));
  if (findings.size > 1) {
    return {
      signals: [],
      evaluable: false,
      verdict: "Conflicting sources",
      related: exactEligible.map((ref) => ({
        publisher: ref.publisher,
        publicationDate: ref.effectiveDate,
        reviewedWording: ref.claim,
        evidenceUrl: ref.evidenceUrl,
      })),
      action:
        "Reviewed sources disagree on this exact claim, so no score is shown. Compare the sources yourself.",
    };
  }

  const finding = exactEligible[0].finding;
  const rule = FINDING_POINTS[finding];
  const label =
    finding === "supported" ? "Supported" : finding === "contradicted" ? "Contradicted" : "Mixed";

  return {
    signals: [{ id: rule.id, points: rule.points, reason: rule.reason }],
    evaluable: true,
    verdict: label,
    related,
    action:
      finding === "supported"
        ? "This exact claim is supported by a reviewed source. Still check the original before sharing."
        : "Do not rely on this claim. Open the reviewed source to see why.",
  };
}
