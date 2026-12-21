import { isIP } from "node:net";
import type { SignalHit } from "../contracts/schemas";
import { editDistance } from "./text";
import { parseSubmittedUrl, type ParsedUrl } from "./url";

/** Link rules v1 (SRS §06, §08): L1 70 / L2 25 / L3 10 / L4 15. Never fetches the URL. */

export interface LinkReferenceData {
  warningHosts: string[];
  shorteners: string[];
  protectedBrands: { label: string; domain: string }[];
  approvedDomains: string[];
}

/** Back-compat aliases: the implementation now lives in the shared helper. */
export { UrlValidationError as LinkValidationError } from "./url";
export type ParsedLink = ParsedUrl;

export function parseLink(raw: string): ParsedLink {
  return parseSubmittedUrl(raw);
}

export interface LinkRuleOutput {
  signals: SignalHit[];
  /** False for an unknown host with no flags and no reviewed match (RSK-01). */
  evaluable: boolean;
  unresolved: boolean;
  details: Record<string, string | string[] | number | boolean | undefined>;
}

export function evaluateLink(rawUrl: string, ref: LinkReferenceData): LinkRuleOutput {
  const parsed = parseLink(rawUrl);
  const signals: SignalHit[] = [];
  const details: LinkRuleOutput["details"] = {
    hostname: parsed.hostname,
    registrableDomain: parsed.registrableDomain,
    asciiHostname: parsed.asciiHostname,
    // Inert, redacted tokens for the "inspected destination" panel. Query
    // strings and fragments never reach the result (LNK-01/NFR-05).
    safeDisplayUrl: parsed.safeDisplayUrl,
    evidenceHostPath: parsed.evidenceHostPath,
    transport: parsed.scheme,
  };

  const isWarning = ref.warningHosts.includes(parsed.hostname);
  if (isWarning) {
    signals.push({
      id: "L1",
      points: 70,
      reason: "This exact host is on the active reviewed warning list.",
      evidence: `Host ${parsed.hostname} is listed.`,
    });
  }

  // L2 — one-character edit from a protected label (>= 5 chars), §15 default.
  const registrableLabel = parsed.registrableDomain.split(".")[0];
  const isApproved =
    ref.approvedDomains.includes(parsed.registrableDomain) ||
    ref.approvedDomains.includes(parsed.hostname);
  if (!isApproved && !isWarning) {
    for (const brand of ref.protectedBrands) {
      if (brand.label.length < 5) continue;
      if (parsed.registrableDomain === brand.domain) continue;
      if (editDistance(registrableLabel, brand.label) === 1) {
        signals.push({
          id: "L2",
          points: 25,
          reason: `Host looks like a one-character imitation of ${brand.domain}.`,
          evidence: `Registrable domain ${parsed.registrableDomain} differs by one character from a protected brand.`,
        });
        break;
      }
    }
  }

  const isShortener = ref.shorteners.includes(parsed.hostname);
  if (isShortener) {
    signals.push({
      id: "L3",
      points: 10,
      reason: "This is a known short link; the final destination stays unresolved.",
      evidence: `Shortener host ${parsed.hostname}.`,
    });
  }

  // WHATWG keeps IPv6 brackets in `hostname`; isIP() needs the bare address.
  const bareHost = parsed.hostname.replace(/^\[|\]$/g, "");
  if (isIP(bareHost) !== 0) {
    signals.push({
      id: "L4",
      points: 15,
      reason: "The host is a numeric IP address instead of a normal domain name.",
      evidence: `Numeric host ${parsed.hostname}.`,
    });
  }

  const unresolved = isShortener;
  details.unresolvedDestination = unresolved;
  details.knownClean = isApproved && !isWarning;
  if (isApproved && !isWarning) {
    details.verdictNote =
      "This host appears on the approved list only. That is not a safety verdict — check the original sender independently.";
  }
  details.note =
    "A secure (https) connection alone never means a site is safe. User links are shown as text and are never opened by this check.";

  // Evaluable when a reviewed match exists (warning or approved) or any flag fired.
  const evaluable = isWarning || isApproved || signals.length > 0;
  return { signals, evaluable, unresolved, details };
}
