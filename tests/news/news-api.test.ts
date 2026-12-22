import { describe, expect, it, vi, beforeEach } from "vitest";

/**
 * M2 API integration test for the shared POST /api/checks dispatcher
 * (news kind) and the live-coverage route validation, without network.
 */

vi.mock("../../lib/server/repositories", async (importOriginal) => {
  const original = await importOriginal<typeof import("../../lib/server/repositories")>();
  return {
    ...original,
    searchNews: vi.fn(async () => ({
      exactEligible: [
        {
          id: "api-1",
          claim: "Campus North is closed on 8 July",
          finding: "contradicted" as const,
          publisher: "Demo Desk (fictional)",
          evidenceUrl: "https://example.com/x",
          effectiveDate: "2026-07-08",
          reviewedAt: "2026-12-18",
        },
      ],
      candidates: [],
    })),
  };
});

import { POST } from "../../app/api/checks/route";
import { GET as GET_LIVE } from "../../app/api/news/live/route";

function post(body: unknown): Request {
  return new Request("http://localhost/api/checks", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("POST /api/checks · news", () => {
  it("returns the M2 contract fields for a valid news request", async () => {
    const response = await POST(
      post({
        kind: "news",
        claim: "Campus North is closed on 8 July",
        sourceUrl: "https://news.example",
        publicationDate: "2026-07-08",
      }),
    );
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.kind).toBe("news");
    expect(body.verificationStatus).toBe("contradicted");
    expect(body.score).toBe(70);
    expect(body.signals[0].id).toBe("N1");
    expect(Array.isArray(body.relatedClaims)).toBe(true);
    expect(Array.isArray(body.evidenceDims)).toBe(true);
    expect(response.headers.get("cache-control")).toContain("no-store");
  });

  it("rejects an invalid source URL and empty claim", async () => {
    expect((await POST(post({ kind: "news", claim: "Valid claim text here", sourceUrl: "ftp://x" }))).status).toBe(400);
    expect((await POST(post({ kind: "news", claim: "" }))).status).toBe(400);
  });
});

describe("GET /api/news/live validation", () => {
  it("rejects missing or too-short claims", async () => {
    const response = await GET_LIVE(new Request("http://localhost/api/news/live?claim=short"));
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error.code).toBe("VALIDATION_ERROR");
  });
});
