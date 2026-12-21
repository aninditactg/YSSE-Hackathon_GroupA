import { getDomain } from "tldts";
import { maskSensitiveDigits } from "./text";

/**
 * Shared URL helper (M4 / Nayem — LNK-01, LNK-02).
 *
 * ONE typed parser for every user-supplied link (Risk Zone links, News source
 * URLs, Social profile URLs and App store URLs). It parses as TEXT ONLY:
 * nothing here fetches, follows a redirect, or opens the destination.
 *
 * Evidence tokens deliberately drop credentials, the query string and the
 * fragment, so private values pasted after "?" or "#" never reach the API
 * response, saved records or logs (NFR-05).
 */

export type UrlErrorCode =
  | "TOO_LONG"
  | "CONTROL_CHARACTER"
  | "INVALID_URL"
  | "UNSUPPORTED_SCHEME"
  | "CREDENTIALS"
  | "MISSING_HOST";

export class UrlValidationError extends Error {
  constructor(
    message: string,
    readonly code: UrlErrorCode,
  ) {
    super(message);
    this.name = "UrlValidationError";
  }
}

export interface ParsedUrl {
  /** Only "http:" or "https:" — never an executable/other scheme. */
  scheme: "http:" | "https:";
  /** WHATWG ASCII (punycode) hostname, with no credentials/port/query/fragment. */
  hostname: string;
  /** Registrable domain via the public-suffix list (multi-part TLD aware). */
  registrableDomain: string;
  /** Alias used by the Link rule UI; same as hostname. */
  asciiHostname: string;
  /**
   * Inert display token: scheme + host + path, with query/fragment/credentials
   * removed and long digit runs masked. Render as text, never as an anchor.
   */
  safeDisplayUrl: string;
  /** Evidence token without scheme: host + path, safe to show as text. */
  evidenceHostPath: string;
}

const DEFAULT_MAX_LENGTH = 2048;

/** Parse and sanitize one submitted absolute http(s) URL. Never fetches. */
export function parseSubmittedUrl(raw: string, maxLength = DEFAULT_MAX_LENGTH): ParsedUrl {
  if (raw.length > maxLength) {
    throw new UrlValidationError(`URL is longer than ${maxLength} characters.`, "TOO_LONG");
  }
  // C0 controls and DEL are rejected before the URL parser can normalize them.
  if (/[\u0000-\u001F\u007F]/.test(raw)) {
    throw new UrlValidationError("URL contains control characters.", "CONTROL_CHARACTER");
  }
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new UrlValidationError("Enter a complete absolute http(s) URL.", "INVALID_URL");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new UrlValidationError("Only http and https URLs can be checked.", "UNSUPPORTED_SCHEME");
  }
  if (url.username || url.password) {
    throw new UrlValidationError(
      "URLs with embedded credentials are not accepted.",
      "CREDENTIALS",
    );
  }
  if (!url.hostname) {
    throw new UrlValidationError("The URL has no host name.", "MISSING_HOST");
  }

  const hostname = url.hostname.toLowerCase();
  const registrableDomain = (getDomain(url.toString()) ?? hostname).toLowerCase();
  const path = maskSensitiveDigits(url.pathname === "/" ? "" : url.pathname);

  return {
    scheme: url.protocol,
    hostname,
    registrableDomain,
    asciiHostname: hostname,
    safeDisplayUrl: `${url.protocol}//${hostname}${path}`,
    evidenceHostPath: `${hostname}${path}`,
  };
}

/**
 * Extract http(s) URLs from free text (e.g. a social message or news source
 * note) as inert parsed tokens. Invalid or non-http(s) matches are ignored;
 * no address is ever opened or resolved. Deduped by safeDisplayUrl.
 */
export function extractSubmittedUrls(text: string): ParsedUrl[] {
  const found = new Map<string, ParsedUrl>();
  for (const match of text.match(/https?:\/\/[^\s"'<>]+/gi) ?? []) {
    try {
      const parsed = parseSubmittedUrl(match);
      if (!found.has(parsed.safeDisplayUrl)) found.set(parsed.safeDisplayUrl, parsed);
    } catch {
      // Unparseable-looking links are not checked or echoed as evidence.
    }
  }
  return [...found.values()];
}

/** True when a raw value is a usable http(s) store/source URL under this parser. */
export function isValidSubmittedUrl(raw: string, maxLength = DEFAULT_MAX_LENGTH): boolean {
  try {
    parseSubmittedUrl(raw, maxLength);
    return true;
  } catch {
    return false;
  }
}
