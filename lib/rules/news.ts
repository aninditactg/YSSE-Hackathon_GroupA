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
  /** Multi-dimension trust breakdown (not a probability). */
  evidenceDims: EvidenceDim[];
}

export interface EvidenceDim {
  label: string;
  status: "match" | "mismatch" | "unknown";
  detail: string;
}

/**
 * Several trust dimensions instead of a single verdict, so a user can see
 * *why* to trust (or not trust) a claim: exact claim, date, location,
 * subject, reviewed sources and evidence link. These are qualifiers from
 * the reviewed records, never a probability.
 */
export function buildEvidenceDims(
  input: { claim: string; publicationDate?: string },
  exactEligible: NewsReference[],
  candidates: NewsReference[],
): EvidenceDim[] {
  const dims: EvidenceDim[] = [];
  const claimText = normalizeClaimText(input.claim);

  // 1. Exact claim text
  if (exactEligible.length > 0) {
    dims.push({
      label: "Exact claim",
      status: "match",
      detail: "The claim matches a reviewed record exactly.",
    });
  } else if (candidates.some((c) => tokenJaccardSimilarity(input.claim, c.claim) >= 0.5)) {
    dims.push({
      label: "Exact claim",
      status: "mismatch",
      detail: "Only similar wording was found - similarity alone cannot decide truth.",
    });
  } else {
    dims.push({
      label: "Exact claim",
      status: "unknown",
      detail: "No reviewed record for this claim.",
    });
  }

  // 2. Date
  const dates = [
    ...new Set(
      [...exactEligible, ...candidates]
        .map((r) => r.effectiveDate)
        .filter((d): d is string => Boolean(d)),
    ),
  ];
  if (input.publicationDate && dates.length > 0) {
    const dateMatch = dates.includes(input.publicationDate);
    dims.push({
      label: "Date",
      status: dateMatch ? "match" : "mismatch",
      detail: dateMatch
        ? `Reviewed records are dated ${input.publicationDate}.`
        : `You asked about ${input.publicationDate}; reviewed records are about ${dates.join(", ")}.`,
    });
  } else {
    dims.push({
      label: "Date",
      status: "unknown",
      detail: input.publicationDate
        ? "No reviewed date to compare with."
        : "No publication date given.",
    });
  }

  // 3. Location
  const places = [...new Set(exactEligible.map((r) => r.place).filter(Boolean))] as string[];
  if (places.length === 0) {
    dims.push({ label: "Location", status: "unknown", detail: "No location recorded." });
  } else if (places.some((p) => claimText.includes(normalizeText(p)))) {
    dims.push({
      label: "Location",
      status: "match",
      detail: `Your claim mentions ${places.join(", ")}, as recorded.`,
    });
  } else {
    dims.push({
      label: "Location",
      status: "unknown",
      detail: `The reviewed record is about ${places.join(", ")}; your claim does not mention it.`,
    });
  }

  // 4. Subject
  const subjects = [...new Set(exactEligible.map((r) => r.subject).filter(Boolean))] as string[];
  if (subjects.length === 0) {
    dims.push({ label: "Subject", status: "unknown", detail: "No subject recorded." });
  } else {
    const subjectMatch = subjects.some((s) =>
      tokensOf(s).some((t) => claimText.includes(t)),
    );
    dims.push({
      label: "Subject",
      status: subjectMatch ? "match" : "unknown",
      detail: subjectMatch
        ? `Your claim matches the reviewed subject ${subjects.join(", ")}.`
        : `The reviewed subject is ${subjects.join(", ")}.`,
    });
  }

  // 5. Reviewed sources
  const publishers = new Set(exactEligible.map((r) => r.publisher));
  if (publishers.size === 0) {
    dims.push({ label: "Reviewed sources", status: "unknown", detail: "None matched." });
  } else {
    dims.push({
      label: "Reviewed sources",
      status: publishers.size > 1 ? "mismatch" : "match",
      detail:
        publishers.size > 1
          ? `${publishers.size} reviewed sources disagree.`
          : "One reviewed source matched.",
    });
  }

  // 6. Evidence link
  const hasEvidence = exactEligible.some((r) => r.evidenceUrl);
  dims.push({
    label: "Evidence link",
    status: hasEvidence ? "match" : "unknown",
    detail: hasEvidence ? "A reviewed source link is available." : "No reviewed link available.",
  });

  return dims;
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
  const evidenceDims = buildEvidenceDims(input, exactEligible, candidates);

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
      evidenceDims,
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
      evidenceDims,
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
    evidenceDims,
  };
}
