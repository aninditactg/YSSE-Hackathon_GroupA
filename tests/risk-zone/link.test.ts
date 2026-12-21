import { afterEach, describe, expect, it, vi } from "vitest";
import {
  extractSubmittedUrls,
  isValidSubmittedUrl,
  parseSubmittedUrl,
  UrlValidationError,
} from "../../lib/rules/url";
import { evaluateLink } from "../../lib/rules/link";
import {
  APPROVED_DOMAINS,
  LINK_SHORTENERS,
  LINK_WARNING_HOSTS,
  PROTECTED_BRANDS,
} from "../../lib/data/fixtures";
import { runCheck } from "../../lib/server/checkService";

/** M4 / Nayem — LNK-01..04 and acceptance T04. No network access is allowed. */
const ref = {
  warningHosts: LINK_WARNING_HOSTS,
  shorteners: LINK_SHORTENERS,
  protectedBrands: PROTECTED_BRANDS,
  approvedDomains: APPROVED_DOMAINS,
};

afterEach(() => vi.restoreAllMocks());

/** Fail the test loudly if any module tries to open a submitted link. */
function forbidOutboundRequests() {
  return vi.spyOn(globalThis, "fetch").mockImplementation(() => {
    throw new Error("Outbound request to a submitted host was attempted.");
  });
}

describe("LNK-01 · shared URL parser", () => {
  it("strips credentials, query and fragment from evidence tokens", () => {
    const parsed = parseSubmittedUrl("https://offer.example/scholarship?otp=12345678#private");
    expect(parsed.hostname).toBe("offer.example");
    expect(parsed.registrableDomain).toBe("offer.example");
    expect(parsed.safeDisplayUrl).toBe("https://offer.example/scholarship");
    expect(parsed.evidenceHostPath).toBe("offer.example/scholarship");
    expect(JSON.stringify(parsed)).not.toContain("12345678");
    expect(JSON.stringify(parsed)).not.toContain("private");
  });

  it("exposes the ASCII/punycode host for Unicode domains", () => {
    const parsed = parseSubmittedUrl("https://bücher.example/path");
    expect(parsed.hostname).toMatch(/^xn--/);
    expect(parsed.asciiHostname).toBe(parsed.hostname);
    expect(parsed.registrableDomain).toMatch(/^xn--/);
  });

  it("rejects other schemes, credentials, control characters and oversize URLs", () => {
    expect(() => parseSubmittedUrl("javascript:alert(1)")).toThrow(UrlValidationError);
    expect(() => parseSubmittedUrl("ftp://offer.example/file")).toThrow(UrlValidationError);
    expect(() => parseSubmittedUrl("https://user:pass@offer.example")).toThrow(
      UrlValidationError,
    );
    expect(() => parseSubmittedUrl("https://offer.example/\u0000x")).toThrow(
      UrlValidationError,
    );
    expect(() => parseSubmittedUrl(`https://offer.example/${"a".repeat(2100)}`)).toThrow(
      UrlValidationError,
    );
    expect(isValidSubmittedUrl("javascript:alert(1)")).toBe(false);
  });

  it("extracts inert links from free text without following them", () => {
    const parsed = extractSubmittedUrls(
      "Open https://offer.example/a?secret=99 now, or javascript:alert(1); ignore mailto:x@y.z",
    );
    expect(parsed).toHaveLength(1);
    expect(parsed[0].hostname).toBe("offer.example");
    expect(parsed[0].safeDisplayUrl).toBe("https://offer.example/a");
  });
});

describe("LNK-02..04 · link rules", () => {
  it("returns the real host, readable domain and ASCII host in redacted details", () => {
    const out = evaluateLink("https://xn--bcher-kva.example/p?q=secret", ref);
    expect(out.details.hostname).toBe("xn--bcher-kva.example");
    expect(out.details.registrableDomain).toBe("xn--bcher-kva.example");
    expect(out.details.asciiHostname).toBe("xn--bcher-kva.example");
    expect(JSON.stringify(out.details)).not.toContain("secret");
  });

  it("L1 listed host = 70, L2 lookalike = 25, L4 numeric host = 15", () => {
    expect(evaluateLink("https://offer.example/scholarship", ref).signals.map((s) => s.id)).toEqual([
      "L1",
    ]);
    expect(evaluateLink("https://bkashh.example/login", ref).signals.map((s) => s.id)).toEqual([
      "L2",
    ]);
    expect(evaluateLink("https://203.0.113.7/login", ref).signals.map((s) => s.id)).toEqual([
      "L4",
    ]);
    expect(evaluateLink("https://[::1]/login", ref).signals.map((s) => s.id)).toEqual(["L4"]);
  });

  it("L3 shortener alone yields 10 with an unresolved notice", async () => {
    const result = await runCheck({ kind: "link", url: "https://bit.ly/abc123" });
    expect(result.score).toBe(10);
    expect(result.signals.map((s) => s.id)).toEqual(["L3"]);
    expect(result.details?.unresolvedDestination).toBe(true);
    expect(result.action).toMatch(/unresolved/i);
  });

  it("unknown host is inconclusive and an approved host gets no safe verdict", async () => {
    const unknown = await runCheck({ kind: "link", url: "https://unknown-host-xyz.invalid/page" });
    expect(unknown.score).toBeNull();
    expect(unknown.band).toBe("insufficient");

    const approved = await runCheck({ kind: "link", url: "https://bkash.com/login" });
    expect(approved.score).toBe(0);
    expect(approved.band).toBe("few-signals");
    expect(approved.details?.verdictNote).toMatch(/not a safety verdict/i);
  });
});

describe("T04 · zero outbound requests", () => {
  it("never fetches submitted links, even with private values in the URL", async () => {
    const fetchMock = forbidOutboundRequests();
    for (const url of [
      "https://offer.example/scholarship?phone=01712345678",
      "https://bit.ly/abc123",
      "https://bkashh.example/login#otp=98765432",
      "https://unknown-host-xyz.invalid/page",
    ]) {
      const result = await runCheck({ kind: "link", url });
      expect(typeof result.score === "number" || result.score === null).toBe(true);
      expect(JSON.stringify(result)).not.toContain("01712345678");
      expect(JSON.stringify(result)).not.toContain("98765432");
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("invalid scheme is rejected with HTTP 400", async () => {
    await expect(runCheck({ kind: "link", url: "ftp://offer.example/file" })).rejects.toMatchObject({
      status: 400,
      code: "INVALID_URL",
    });
  });
});
