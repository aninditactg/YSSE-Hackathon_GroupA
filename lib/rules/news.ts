import type { RelatedEntry, SignalHit } from "../contracts/schemas";
import { convertBengaliDigits, normalizeText, tokensOf, wordJaccard } from "./text";

/** News rules v1 (SRS §04/§08): N1 70 / N2 35 / N3 0 — choose one only. */

export type NewsFinding = "supported" | "contradicted" | "mixed";

export type VerificationStatus =
  | "supported"
  | "contradicted"
  | "mixed"
  | "unverified"
  | "conflicting-sources";

export interface NewsReference {
  id: string;
  claim: string;
  finding: NewsFinding;
  publisher: string;
  evidenceUrl: string;
  effectiveDate?: string;
  place?: string;
  subject?: string;
  category?: string;
  language?: string;
  keywords?: string[];
  explanation?: string;
  reviewedAt: string;
}

/**
 * Claim normalization for matching (module spec §5 Step 2): Unicode NFC,
 * Bengali digits -> Latin digits, lowercase, collapse whitespace, and drop
 * terminal sentence punctuation so "…on 8 July." matches "…on 8 July".
 * Numbers, names and negations are preserved — never stripped.
 */
export function normalizeClaimText(value: string): string {
  return convertBengaliDigits(value.normalize("NFC"))
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[\s.,!?;:]+$/u, "")
    .trim();
}

/** Token-based Jaccard similarity (module spec §5 Step 3). */
export function tokenJaccardSimilarity(a: string, b: string): number {
  return wordJaccard(normalizeClaimText(a), normalizeClaimText(b));
}

function numbersIn(text: string): string[] {
  return convertBengaliDigits(text).match(/\d+/g) ?? [];
}

/**
 * Explain how a submitted claim differs from a reference record
 * (module spec §9): changed date, missing location, changed numbers.
 * Returns plain-language differences; empty when nothing differs.
 */
export function analyzeDifferences(
  input: { claim: string; publicationDate?: string },
  ref: NewsReference,
): string[] {
  const differences: string[] = [];
  const submitted = normalizeClaimText(input.claim);
  const reference = normalizeClaimText(ref.claim);

  if (input.publicationDate && ref.effectiveDate && input.publicationDate !== ref.effectiveDate) {
    differences.push(
      `Different date: the reviewed record is about ${ref.effectiveDate}, but you asked about ${input.publicationDate}.`,
    );
  }

  const submittedNumbers = new Set(numbersIn(input.claim));
  const referenceNumbers = new Set(numbersIn(ref.claim));
  const onlySubmitted = [...submittedNumbers].filter((n) => !referenceNumbers.has(n));
  const onlyReference = [...referenceNumbers].filter((n) => !submittedNumbers.has(n));
  if (onlySubmitted.length > 0 || onlyReference.length > 0) {
    const parts: string[] = [];
    if (onlySubmitted.length > 0) parts.push(`yours mentions ${onlySubmitted.join(", ")}`);
    if (onlyReference.length > 0) parts.push(`the record mentions ${onlyReference.join(", ")}`);
    differences.push(`Numbers differ: ${parts.join("; ")}.`);
  }

  if (ref.place && !submitted.includes(normalizeText(ref.place))) {
    differences.push(`Location: the record is about ${ref.place}, which your claim does not mention.`);
  }

  if (ref.subject && !submitted.includes(normalizeText(ref.subject))) {
    const subjectTokens = tokensOf(ref.subject);
    const overlaps = subjectTokens.some((t) => submitted.includes(t));
    if (!overlaps) {
      differences.push(`Subject may differ: the record is about “${ref.subject}”.`);
    }
  }

  if (submitted !== reference && differences.length === 0) {
    differences.push("Wording differs from the reviewed record.");
  }
  return differences;
}

export interface NewsRuleOutput {
  signals: SignalHit[];
  /** Withhold the numeric score when verdict is Unverified / Conflicting. */
  evaluable: boolean;
  verdict: string;
  verificationStatus: VerificationStatus;
  riskExplanation: string;
  related: RelatedEntry[];
  action: string;
}

const FINDING_POINTS: Record<NewsFinding, { id: string; points: number; reason: string }> = {
  contradicted: {
    id: "N1",
    points: 70,
    reason: "A reviewed reference contradicts this claim.",
  },
  mixed: {
    id: "N2",
    points: 35,
    reason: "A reviewed reference gives a mixed finding for this claim.",
  },
  supported: {
    id: "N3",
    points: 0,
    reason: "A reviewed reference supports this claim.",
  },
};

function toRelatedEntry(
  ref: NewsReference,
  input: { claim: string; publicationDate?: string },
  note?: string,
): RelatedEntry {
  return {
    publisher: ref.publisher,
    publicationDate: ref.effectiveDate,
    reviewedWording: ref.claim,
    evidenceUrl: ref.evidenceUrl,
    finding: ref.finding,
    explanation: ref.explanation,
    differences: analyzeDifferences(input, ref),
    note,
  };
}

/**
 * `exactEligible` must already be filtered by the repository to exact
 * normalized matches with compatible date/place/subject, active and
 * unexpired (NEWS-03). Similarity alone never decides a verdict:
 * candidates at >= 0.50 similarity are reading suggestions only.
 */
export function evaluateNews(
  input: { claim: string; publicationDate?: string },
  exactEligible: NewsReference[],
  candidates: NewsReference[],
): NewsRuleOutput {
  const related: RelatedEntry[] = candidates
    .map((ref) => ({ ref, similarity: tokenJaccardSimilarity(input.claim, ref.claim) }))
    .filter((x) => x.similarity >= 0.5)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 3)
    .map(({ ref }) =>
      toRelatedEntry(
        ref,
        input,
        "Related reading only — this item may concern another date, place or event and does not decide your claim.",
      ),
    );

  if (exactEligible.length === 0) {
    return {
      signals: [],
      evaluable: false,
      verdict: "Unverified",
      verificationStatus: "unverified",
      riskExplanation:
        "No reviewed reference matches this exact claim with a compatible date, place and subject, so no verdict or score is shown. Absence from the reference library is not proof that a claim is false.",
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
      verificationStatus: "conflicting-sources",
      riskExplanation:
        "Reviewed references for this exact claim disagree, so the numeric score is withheld. Compare the sources below yourself.",
      related: exactEligible.map((ref) => toRelatedEntry(ref, input)),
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
    verificationStatus: finding,
    riskExplanation:
      finding === "supported"
        ? "An exact match with a reviewed, active reference supports this claim (N3, 0 points). This does not prove every version of the story."
        : finding === "contradicted"
          ? "An exact match with a reviewed, active reference contradicts this claim (N1, 70 points). Open the reviewed source to see why."
          : "An exact match with a reviewed, active reference gives a mixed finding (N2, 35 points) — parts are supported and parts are not.",
    related,
    action:
      finding === "supported"
        ? "This exact claim is supported by a reviewed source. Still check the original before sharing."
        : "Do not rely on this claim. Open the reviewed source to see why.",
  };
}
