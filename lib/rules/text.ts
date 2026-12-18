/** Pure text helpers shared by rule modules (SRS §15 matching defaults). */

export function normalizeText(value: string): string {
  return convertBengaliDigits(value)
    .normalize("NFC")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function tokensOf(value: string): string[] {
  return normalizeText(value)
    .split(/[^a-z0-9\u0980-\u09FF]+/i)
    .filter(Boolean);
}

/** Sets of three-word sequences (D2 story-reuse default, §15). */
export function trigramSet(value: string): Set<string> {
  const words = tokensOf(value);
  const set = new Set<string>();
  for (let i = 0; i + 2 < words.length; i++) {
    set.add(words.slice(i, i + 3).join(" "));
  }
  return set;
}

export function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const item of a) if (b.has(item)) intersection++;
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/** Word-set Jaccard used for related-news suggestions (§15: 0.50, suggestions only). */
export function wordJaccard(a: string, b: string): number {
  return jaccard(new Set(tokensOf(a)), new Set(tokensOf(b)));
}

const BENGALI_DIGITS = "০১২৩৪৫৬৭৮৯";
export function convertBengaliDigits(value: string): string {
  return value.replace(/[\u09E6-\u09EF]/g, (ch) => {
    const idx = BENGALI_DIGITS.indexOf(ch);
    return idx >= 0 ? String(idx) : ch;
  });
}

/**
 * Normalize a Bangladesh mobile payment number (DON-02).
 * Accepts local form 01 + 9 digits, optionally with +880 / 880 prefix,
 * spaces, hyphens and Bengali digits. Returns canonical 01XXXXXXXXX or null.
 */
export function normalizePhoneBD(raw: string): string | null {
  let digits = convertBengaliDigits(raw).replace(/[\s()-]/g, "");
  // +880/880 followed by the 10-digit national number -> restore local 0 prefix.
  if (digits.startsWith("+880")) digits = `0${digits.slice(4)}`;
  else if (digits.startsWith("880")) digits = `0${digits.slice(3)}`;
  if (!/^0\d{10}$/.test(digits)) return null;
  if (!digits.startsWith("01")) return null;
  return digits;
}

export function maskPhone(normalized: string): string {
  if (normalized.length < 7) return "••••";
  return `${normalized.slice(0, 3)}****${normalized.slice(-3)}`;
}

/** Mask long digit runs so evidence excerpts never leak codes/numbers. */
export function maskSensitiveDigits(value: string): string {
  return value.replace(/\d{4,}/g, "••••");
}

/** Levenshtein distance (capped early by caller for the L2 one-edit rule). */
export function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 1) return 99;
  const prev = Array.from({ length: n + 1 }, (_, j) => j);
  const cur = new Array<number>(n + 1).fill(0);
  for (let i = 1; i <= m; i++) {
    cur[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= n; j++) prev[j] = cur[j];
  }
  return prev[n];
}

export function splitClauses(message: string): string[] {
  return message
    .split(/[.!?\n;]+/)
    .map((c) => c.trim())
    .filter(Boolean);
}
