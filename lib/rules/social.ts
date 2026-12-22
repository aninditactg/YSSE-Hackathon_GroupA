import type { SignalHit } from "../contracts/schemas";
import { normalizeText, splitClauses } from "./text";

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

const PROFILE_URL_PREFIXES = new Set(["channel", "c", "user", "pages", "groups", "people"]);

export function normalizePlatform(raw: string): string {
  return raw.trim().toLowerCase();
}

export function normalizeHandle(raw: string): string {
  let value = raw.trim();
  const looksLikeProfileUrl =
    /^(?:https?:\/\/)?(?:www\.)?[a-z0-9][a-z0-9.-]*\.[a-z]{2,}(?:[/:?#]|$)/i.test(value);

  if (looksLikeProfileUrl) {
    try {
      const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
      const segments = url.pathname.split("/").filter(Boolean);
      const firstSegment = segments[0]?.toLowerCase();
      const accountIndex = firstSegment && PROFILE_URL_PREFIXES.has(firstSegment) ? 1 : 0;
      value = segments[accountIndex] ?? url.hostname;
      try {
        value = decodeURIComponent(value);
      } catch {
        // Keep the URL parser's encoded path segment when it is malformed.
      }
    } catch {
      // Not a parseable profile URL; treat the value as a bare handle.
    }
  }

  return value.trim().replace(/^@+/, "").toLowerCase();
}

const CODE_ACTION =
  /\b(?:share|send|give|tell|provide|disclose|patao|pathao|dao|den|diben|janan|bolun|share\s+koro|send\s+koro)\b|(?<![\p{L}\p{M}])(?:পাঠান|পাঠাও|দিন|দাও|জানান|বলুন|শেয়ার(?:\s+(?:করুন|করো))?)(?![\p{L}\p{M}])/iu;
const CODE_OBJECT =
  /\b(?:otp|one[\s-]?time\s+(?:code|password)|verification\s+code|security\s+code|code|pin|password|passcode)\b|(?<![\p{L}\p{M}])(?:ওটিপি|কোড(?:টি|টা|গুলো)?|পিন|পাসওয়ার্ড)(?![\p{L}\p{M}])/iu;
const PROMO_CODE = /\b(?:promo|promotional|coupon|discount|referral)\s+code\b/iu;

const FEE_ACTION =
  /\b(?:pay|send|deposit|transfer|submit|patao|pathao|dao|den|diben|joma\s+(?:dao|din))\b|(?<![\p{L}\p{M}])(?:জমা\s+দিন|জমা\s+দাও|পাঠান|পাঠাও|প্রদান\s+করুন|পরিশোধ\s+করুন)(?![\p{L}\p{M}])/iu;
const FEE_OBJECT =
  /\b(?:advance\s+payment|fee|charge|processing\s+fee|registration\s+fee)\b|(?<![\p{L}\p{M}])(?:অগ্রিম\s+পেমেন্ট|ফি|চার্জ|প্রসেসিং\s+ফি|রেজিস্ট্রেশন\s+ফি)(?![\p{L}\p{M}])/iu;
const FEE_NEGATION_BEFORE =
  /\b(?:no|free|without|waived|zero|not\s+required)\s+(?:(?:a|an|the|any|advance|registration|processing)\s+)*$/iu;
const FEE_NEGATION_AFTER =
  /^[^.!?;\n]{0,32}\b(?:free|waived|zero|not\s+required)\b/iu;

const TIME_PRESSURE_PATTERNS: RegExp[] = [
  /\bwithin\s+(?:\d+|one|two|three|five|ten|fifteen|thirty|dosh|panch)\s+(?:seconds?|minutes?|hours?)\b/iu,
  /\b(?:immediately|right\s+now|at\s+once|asap)\b/iu,
  /\b(?:expires?|expiring)\s+(?:today|tonight|soon|in\s+(?:\d+|one|two|three|five|ten|fifteen|thirty|dosh|panch)\s+(?:seconds?|minutes?|hours?))\b/iu,
  /(?<![\p{L}\p{M}])(?:এখনই|এক্ষুনি|অবিলম্বে|আজই|আজকের মধ্যে)(?![\p{L}\p{M}])/u,
  /(?<![\p{L}\p{M}])(?:দশ|পাঁচ|পনেরো|ত্রিশ|\d+|[০-৯]+)\s+মিনিটের মধ্যে(?![\p{L}\p{M}])/u,
  /\b(?:ekhoni|ekhuni|ekhon-i|ekhon\s+e|ajkei|aajkei)\b/iu,
  /\b(?:dosh|pach|panch|ponero|trish|\d+)\s+minute(?:s)?\s+er\s+moddhe\b/iu,
];
const URGENCY_ACTION =
  /\b(?:act|respond|reply|pay|send|share|click|submit|register|claim|transfer|deposit|confirm|verify|call|buy|install|complete|apply|patao|pathao|dao|den|diben|koro|korun|joma)\b|(?<![\p{L}\p{M}])(?:করুন|করো|পাঠান|পাঠাও|দিন|দাও|জমা দিন|জমা দাও|নিশ্চিত করুন|যোগাযোগ করুন)(?![\p{L}\p{M}])/iu;

const SAFETY_PATTERNS: RegExp[] = [
  /\b(?:never|don['’]?t|do\s+not|must\s+not|should\s+not|cannot|can['’]?t)\s+(?:share|send|give|tell|provide|disclose)\b/iu,
  /\b(?:otp|code|pin|password|passcode)\b[^.!?\n]{0,40}\b(?:never|don['’]?t|do\s+not|must\s+not)\s+(?:share|send|give|tell)\b/iu,
  /\b(?:kokhono|kokhono-i)\b[^.!?\n]{0,60}\b(?:share|send|give|tell|patao|pathao|dao|den|dibe|deben|share\s+korben)\b[^.!?\n]{0,24}\bna\b/iu,
  /\b(?:otp|code|pin|password)\b[^.!?\n]{0,40}\b(?:share|send|give|tell|patao|pathao|dao|den|diben|dibe|deben|share\s+korben)\b[^.!?\n]{0,24}\bna\b/iu,
  /(?<![\p{L}\p{M}])(?:কখনোই?|কখনও)(?![\p{L}\p{M}])[^.!?\n]{0,60}(?<![\p{L}\p{M}])(?:শেয়ার|পাঠান|পাঠাও|দিন|দাও|জানান)(?![\p{L}\p{M}])[^.!?\n]{0,24}(?<![\p{L}\p{M}])(?:না|নয়)(?![\p{L}\p{M}])/u,
  /(?<![\p{L}\p{M}])(?:ওটিপি|কোড|পিন|পাসওয়ার্ড)(?![\p{L}\p{M}])[^.!?\n]{0,40}(?<![\p{L}\p{M}])(?:শেয়ার|পাঠান|পাঠাও|পাঠাবেন|দিন|দাও|দেবেন)(?![\p{L}\p{M}])[^.!?\n]{0,24}(?<![\p{L}\p{M}])(?:না|নয়)(?![\p{L}\p{M}])/u,
];

const SOCIAL_CLAUSE_SEPARATOR =
  /[.!?\n;]+|\b(?:but|however|except|unless|though|kintu|tobe)\b|(?<![\p{L}\p{M}])(?:কিন্তু|তবে)(?![\p{L}\p{M}])/giu;

const PHONE_LIKE_PATTERN =
  /(?<![A-Za-z0-9])\+?(?:[0-9০-৯][\s().-]*){6,}[0-9০-৯](?![A-Za-z0-9])/gu;
const CODE_VALUE_PATTERN =
  /((?:\b(?:otp|pin|password|passcode|verification\s+code|security\s+code|code)\b|(?<![\p{L}\p{M}])(?:ওটিপি|পিন|পাসওয়ার্ড|কোড)(?![\p{L}\p{M}]))\s*(?::|=)?\s*)([A-Za-z0-9_-]{3,})/giu;
const NON_CODE_WORDS = new Set([
  "a",
  "about",
  "and",
  "are",
  "be",
  "code",
  "codes",
  "do",
  "for",
  "give",
  "is",
  "keep",
  "manager",
  "means",
  "must",
  "never",
  "not",
  "now",
  "number",
  "of",
  "please",
  "required",
  "reset",
  "safe",
  "send",
  "share",
  "should",
  "tell",
  "the",
  "to",
  "value",
  "was",
  "were",
  "what",
  "within",
  "your",
]);

function nfcPattern(pattern: RegExp): RegExp {
  return new RegExp(pattern.source.normalize("NFC"), pattern.flags);
}

function patternMatches(pattern: RegExp, value: string): boolean {
  return nfcPattern(pattern).test(value.normalize("NFC"));
}

function splitSocialClauses(message: string): string[] {
  return message
    .normalize("NFC")
    .split(nfcPattern(SOCIAL_CLAUSE_SEPARATOR))
    .map((clause) => clause.trim())
    .filter(Boolean);
}

function isSafetyClause(clause: string): boolean {
  return SAFETY_PATTERNS.some((pattern) => patternMatches(pattern, clause));
}

function hasActionAndObject(clause: string, action: RegExp, object: RegExp): boolean {
  return patternMatches(action, clause) && patternMatches(object, clause);
}

function hasCodeObject(clause: string): boolean {
  const withoutPromoCode = clause.replace(nfcPattern(PROMO_CODE), " ");
  return patternMatches(CODE_OBJECT, withoutPromoCode);
}

function isCodeRequestClause(clauses: string[], index: number): boolean {
  const clause = clauses[index];
  if (isSafetyClause(clause)) return false;
  if (patternMatches(CODE_ACTION, clause) && hasCodeObject(clause)) return true;

  const previousClause = clauses[index - 1];
  return Boolean(
    previousClause &&
      patternMatches(CODE_ACTION, clause) &&
      hasCodeObject(previousClause) &&
      patternMatches(/\b(?:it|that|this)\b/iu, clause),
  );
}

function isFeeRequestClause(clause: string): boolean {
  return (
    !isSafetyClause(clause) &&
    !isFeeNegated(clause) &&
    hasActionAndObject(clause, FEE_ACTION, FEE_OBJECT)
  );
}

function isFeeNegated(clause: string): boolean {
  const feeMatch = nfcPattern(FEE_OBJECT).exec(clause);
  if (!feeMatch || feeMatch.index === undefined) return false;

  const beforeFee = clause.slice(0, feeMatch.index);
  const afterFee = clause.slice(feeMatch.index + feeMatch[0].length);
  return (
    patternMatches(FEE_NEGATION_BEFORE, beforeFee) ||
    patternMatches(FEE_NEGATION_AFTER, afterFee)
  );
}

function maskSensitiveValues(value: string): string {
  const normalized = value.normalize("NFC");
  return normalized
    .replace(PHONE_LIKE_PATTERN, "••••")
    .replace(nfcPattern(CODE_VALUE_PATTERN), (match, prefix: string, value: string) =>
      NON_CODE_WORDS.has(value.toLowerCase()) ? match : `${prefix}••••`,
    )
    .replace(/[0-9০-৯]{4,}/gu, "••••");
}

function extractInertLinks(message: string): string[] {
  const links = new Set<string>();
  const matches = message.matchAll(/https?:\/\/[^\s"'<>]+/giu);

  for (const match of matches) {
    const candidate = match[0].replace(/[),.;!?]+$/u, "");
    try {
      const url = new URL(candidate);
      if (url.protocol !== "http:" && url.protocol !== "https:") continue;
      url.username = "";
      url.password = "";
      url.search = "";
      url.hash = "";
      links.add(url.toString());
    } catch {
      // Ignore malformed URL-like text; this check never opens or fetches URLs.
    }
  }

  return [...links];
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
  const platform = normalizePlatform(input.platform);
  const enteredHandle = normalizeHandle(input.handle);
  const message = input.message.normalize("NFC");
  const clauses = splitSocialClauses(message);
  const signals: SignalHit[] = [];
  const skipped: string[] = [];
  const ambiguousExcerpts: string[] = [];
  const details: SocialRuleOutput["details"] = {
    enteredHandle: `@${enteredHandle}`,
    platform,
    claimedOrganization: input.claimedOrganization ?? "",
    claimedOrganizationSource: "Visitor-provided",
  };

  const expectedHandle = directory ? normalizeHandle(directory.expectedHandle) : "";
  if (directory && expectedHandle) {
    details.expectedHandle = directory.expectedHandle;
    details.directoryOrganization = directory.organizationDisplay;
    details.directoryOrganizationSource = "Reviewed directory";
    details.identity = "Listed in the reviewed directory.";
    if (enteredHandle !== expectedHandle) {
      signals.push({
        id: "S1",
        points: 25,
        reason: `Claimed organisation is listed as ${directory.expectedHandle} on this platform, which differs from the entered handle.`,
        evidence: maskSensitiveValues(
          `Entered @${enteredHandle} · directory ${directory.expectedHandle}`,
        ),
      });
    }
  } else {
    skipped.push("S1");
    details.identity = "Identity not verified — no directory match for this organisation/platform.";
  }

  const codeClauseIndex = clauses.findIndex((_clause, index) =>
    isCodeRequestClause(clauses, index),
  );
  const codeClause = codeClauseIndex >= 0 ? clauses[codeClauseIndex] : undefined;
  let prominentWarning: string | undefined;
  if (codeClause) {
    signals.push({
      id: "S2",
      points: 40,
      reason: "The message asks you to disclose a one-time/verification code.",
      evidence: maskSensitiveValues(codeClause),
    });
    prominentWarning =
      "Never share one-time codes or OTPs. A real institution will not ask for them.";
  } else {
    const codeMention = clauses.find(
      (clause) => !isSafetyClause(clause) && hasCodeObject(clause),
    );
    if (codeMention) ambiguousExcerpts.push(maskSensitiveValues(codeMention));
  }

  const feeClauseIndex = clauses.findIndex(isFeeRequestClause);
  const feeClause = feeClauseIndex >= 0 ? clauses[feeClauseIndex] : undefined;
  let urgencyClause: string | undefined;
  for (let index = 0; index < clauses.length; index++) {
    const clause = clauses[index];
    if (
      isSafetyClause(clause) ||
      !TIME_PRESSURE_PATTERNS.some((pattern) => patternMatches(pattern, clause))
    ) {
      continue;
    }
    const adjacentRiskClause = [codeClauseIndex, feeClauseIndex].some(
      (riskIndex) => riskIndex >= 0 && Math.abs(index - riskIndex) === 1,
    );
    if (patternMatches(URGENCY_ACTION, clause) || adjacentRiskClause) {
      urgencyClause = clause;
      break;
    }
    ambiguousExcerpts.push(maskSensitiveValues(clause));
  }
  if (urgencyClause) {
    signals.push({
      id: "S3",
      points: 10,
      reason: "The message pressures you to act within a short or explicit deadline.",
      evidence: maskSensitiveValues(urgencyClause),
    });
  }

  if (feeClause) {
    signals.push({
      id: "S4",
      points: 20,
      reason: "The message asks for an advance payment or fee.",
      evidence: maskSensitiveValues(feeClause),
    });
  } else {
    const feeMention = clauses.find(
      (clause) => !isSafetyClause(clause) && !isFeeNegated(clause) && patternMatches(FEE_OBJECT, clause),
    );
    if (feeMention) ambiguousExcerpts.push(maskSensitiveValues(feeMention));
  }

  if (ambiguousExcerpts.length > 0) {
    details.ambiguousExcerpts = [...new Set(ambiguousExcerpts)];
  }

  const links = extractInertLinks(message);
  if (links.length > 0) {
    details.containsLink = true;
    details.links = links;
  }

  return { signals, skipped, prominentWarning, details };
}

export { normalizeText };
