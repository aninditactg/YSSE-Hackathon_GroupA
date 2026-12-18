import type { SignalHit } from "../contracts/schemas";
import { maskSensitiveDigits, normalizeText, splitClauses } from "./text";

/** Social rules v1 (SRS §05, §08): S1 25 / S2 40 / S3 10 / S4 20. */

export interface SocialDirectoryEntry {
  expectedHandle: string;
  organizationDisplay: string;
}

export interface SocialRuleOutput {
  signals: SignalHit[];
  skipped: string[];
  prominentWarning?: string;
  details: Record<string, string | string[] | number | boolean | undefined>;
}

export function normalizeHandle(raw: string): string {
  let value = raw.trim();
  try {
    const url = new URL(value);
    const segments = url.pathname.split("/").filter(Boolean);
    value = segments.length > 0 ? segments[segments.length - 1] : url.hostname;
  } catch {
    // Not a URL — treat as a bare handle.
  }
  return value.replace(/^@+/, "").toLowerCase();
}

// Action + object must appear in the same clause (false-positive control, §05).
const CODE_REQUEST_PATTERNS: RegExp[] = [
  /\b(send|share|tell|give|provide|forward)\b[^.!?\n]{0,40}\b(otp|one[\s-]?time code|verification code|security code)\b/i,
  /\b(otp|one[\s-]?time code|verification code)\b[^.!?\n]{0,30}\b(send|share|tell|give|provide)\b/i,
  /\b(send|patao|pathao|dao|den)\b[^.!?\n]{0,40}\b(otp|code)\b/i,
  /\b(otp|code)\b[^.!?\n]{0,30}\b(patao|pathao|send)\b/i,
  /(পাঠান|দিন|জানান)[^.!?\n]{0,30}(ওটিপি|কোড)/,
  /(ওটিপি|কোড)[^.!?\n]{0,30}(পাঠান|দিন|জানান)/,
];

const ADVANCE_PATTERNS: RegExp[] = [
  /\b(send|pay|transfer)\b[^.!?\n]{0,40}\b(advance|fee|charge|processing fee|delivery charge)\b/i,
  /\badvance\b[^.!?\n]{0,20}\b(fee|payment|charge)\b/i,
  /\b(patao|pathao|pay koro)\b[^.!?\n]{0,40}\badvance\b/i,
  /(অগ্রিম|আগাম)[^.!?\n]{0,30}(ফি|টাকা|পেমেন্ট)/,
];

const URGENCY_PATTERNS: RegExp[] = [
  /\bwithin\s+(ten|10|five|5|fifteen|15|thirty|30)\s+minutes\b/i,
  /\b(expires?|expiring)\s+in\b/i,
  /\bact\s+now\b/i,
  /\bright\s+away\b/i,
  /\burgen(?:t|cy)\b/i,
  /\bekhoni\b/i,
  /এখনই/,
];

const NEGATED_SHARE = [
  /\bnever\s+(share|send|tell|give)\b/i,
  /\bdo\s+not\s+(share|send|tell|give)\b/i,
  /\bdon'?t\s+(share|send|tell|give)\b/i,
  /\bmust\s+not\s+(share|send)\b/i,
  /\bkokhono\b[^.!?\n]{0,30}\b(share|send|patao|pathao)\b/i,
  /(কখনো|কখনও)[^.!?\n]{0,30}(পাঠান|দেবেন না|শেয়ার)/,
  /\bno\s+one\s+should\b[^.!?\n]{0,30}\bshare\b/i,
];

function isSafetyClause(clause: string): boolean {
  return NEGATED_SHARE.some((re) => re.test(clause));
}

function findClause(message: string, patterns: RegExp[], skipSafety: boolean): string | undefined {
  for (const clause of splitClauses(message)) {
    if (skipSafety && isSafetyClause(clause)) continue;
    if (patterns.some((re) => re.test(clause))) return clause;
  }
  return undefined;
}

export function evaluateSocial(
  input: {
    handle: string;
    platform: string;
    claimedOrganization?: string;
    message: string;
  },
  directory: SocialDirectoryEntry | null,
): SocialRuleOutput {
  const signals: SignalHit[] = [];
  const skipped: string[] = [];
  const enteredHandle = normalizeHandle(input.handle);
  const details: SocialRuleOutput["details"] = {
    enteredHandle: `@${enteredHandle}`,
    platform: input.platform,
  };

  // S1 — claimed official handle differs from the reviewed directory entry.
  if (directory) {
    details.expectedHandle = directory.expectedHandle;
    details.directoryOrganization = directory.organizationDisplay;
    details.identity = "Listed in the reviewed directory.";
    const expected = normalizeHandle(directory.expectedHandle);
    if (enteredHandle !== expected) {
      signals.push({
        id: "S1",
        points: 25,
        reason: `Claimed organisation is listed as ${directory.expectedHandle} on this platform, which differs from the entered handle.`,
        evidence: `Entered @${enteredHandle} · directory ${directory.expectedHandle}`,
      });
    }
  } else {
    skipped.push("S1");
    details.identity = "Identity not verified — no directory match for this organisation/platform.";
  }

  let prominentWarning: string | undefined;

  // S2 — request to disclose a one-time code (safety warnings excluded).
  const codeClause = findClause(input.message, CODE_REQUEST_PATTERNS, true);
  if (codeClause) {
    signals.push({
      id: "S2",
      points: 40,
      reason: "The message asks you to disclose a one-time/verification code.",
      evidence: maskSensitiveDigits(codeClause),
    });
    prominentWarning =
      "Never share one-time codes or OTPs. A real institution will not ask for them.";
  } else {
    // Ambiguous code mention: show an excerpt for review, no points (§05).
    const mention = splitClauses(input.message).find(
      (c) => /\b(otp|one[\s-]?time code|verification code)\b/i.test(c) && !isSafetyClause(c),
    );
    if (mention) details.ambiguousExcerpt = maskSensitiveDigits(mention);
  }

  // S3 — pressure to act quickly.
  const urgencyClause = findClause(input.message, URGENCY_PATTERNS, false);
  if (urgencyClause) {
    signals.push({
      id: "S3",
      points: 10,
      reason: "The message creates urgency to act quickly.",
      evidence: maskSensitiveDigits(urgencyClause),
    });
  }

  // S4 — advance payment request.
  const advanceClause = findClause(input.message, ADVANCE_PATTERNS, true);
  if (advanceClause && !isSafetyClause(advanceClause)) {
    signals.push({
      id: "S4",
      points: 20,
      reason: "The message asks for an advance payment or fee.",
      evidence: maskSensitiveDigits(advanceClause),
    });
  }

  // SOC-04: surfaced to the UI as a separate Risk Zone prompt, never auto-followed.
  const urlMatch = input.message.match(/https?:\/\/[^\s"'<>]+/i);
  if (urlMatch) details.containsLink = true;

  return { signals, skipped, prominentWarning, details };
}

export { normalizeText };
