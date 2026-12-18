import type { SignalHit } from "../contracts/schemas";
import { maskPhone, normalizeText, tokensOf } from "./text";

/** Donation rules v1 (SRS §03, §08): D1 30 / D2 20 / D3 10. */

export interface DonationComparison {
  /** null when no payment number was supplied (D1 skipped). */
  payment: {
    distinctCampaigns: number;
    distinctBeneficiaries: number;
    sharedCollector: boolean;
  } | null;
  /** Best story-similarity match under a different alias (D2). Jaccard >= 0.80. */
  storyReuseUnderDifferentAlias: boolean;
  /** At least one reviewed story with >= 10 words was compared. */
  storyEligible: boolean;
}

export interface DonationRuleOutput {
  signals: SignalHit[];
  skipped: string[];
  /** False => score must be withheld (null / Insufficient evidence). */
  evaluable: boolean;
  details: Record<string, string | string[] | number | boolean | undefined>;
}

const PRESSURE_PATTERNS: RegExp[] = [
  /\bsend\s+(the\s+)?money\s+now\b/i,
  /\bpay\s+now\b/i,
  /\bimmediately\s+send\b/i,
  /\bwithin\s+(ten|10|5|five)\s+minutes\b/i,
  /\burgent\s+payment\b/i,
  /এখনই.*(পাঠান|টাকা)/,
  /টাকা.*এখনই পাঠান/,
  /\bekhoni\b.*\b(patao|pathao|send)\b/i,
  /\b(patao|pathao|send)\b.*\bekhoni\b/i,
];

export function evaluateDonation(
  input: {
    story: string;
    beneficiaryAlias: string;
    normalizedPhone?: string;
  },
  comparison: DonationComparison,
): DonationRuleOutput {
  const signals: SignalHit[] = [];
  const skipped: string[] = [];
  const details: DonationRuleOutput["details"] = {};

  // D1 — number shared by unrelated beneficiaries (suppressed for collectors).
  if (!input.normalizedPhone || !comparison.payment) {
    skipped.push("D1");
    details.paymentMatching = "Payment matching unavailable (no number supplied).";
  } else {
    details.maskedNumber = maskPhone(input.normalizedPhone);
    const p = comparison.payment;
    if (p.sharedCollector) {
      details.sharedNumberNote =
        "This number belongs to a documented common collection account, so the shared-number signal is suppressed.";
    } else if (p.distinctCampaigns >= 2 && p.distinctBeneficiaries >= 2) {
      signals.push({
        id: "D1",
        points: 30,
        reason:
          "This payment number appears under multiple unrelated beneficiaries in reviewed records.",
        evidence: `Number ${maskPhone(input.normalizedPhone)} found in ${p.distinctCampaigns} distinct campaigns.`,
      });
    }
  }

  // D2 — story closely reused under a different alias.
  if (!comparison.storyEligible) {
    skipped.push("D2");
  } else if (comparison.storyReuseUnderDifferentAlias) {
    signals.push({
      id: "D2",
      points: 20,
      reason:
        "This story closely matches a previously reviewed appeal attributed to a different name. Templates and family fundraising can also cause matches, so this alone is not proof of fraud.",
      evidence: "Story similarity at or above the 0.80 reviewed threshold.",
    });
  }

  // D3 — immediate payment pressure in the submitted text.
  const pressured = PRESSURE_PATTERNS.some((re) => re.test(input.story));
  if (pressured) {
    signals.push({
      id: "D3",
      points: 10,
      reason: "The appeal creates immediate pressure to pay before you can verify.",
      evidence: "Request to pay now / within minutes.",
    });
  }

  // RSK-01: with neither primary evidence check (D1/D2) evaluable, withhold score.
  const primaryEvaluated =
    (input.normalizedPhone != null && comparison.payment != null) ||
    comparison.storyEligible;
  const storyWords = tokensOf(normalizeText(input.story)).length;
  details.storyWords = storyWords;
  details.beneficiaryAlias = input.beneficiaryAlias;

  return {
    signals,
    skipped,
    evaluable: primaryEvaluated,
    details,
  };
}
