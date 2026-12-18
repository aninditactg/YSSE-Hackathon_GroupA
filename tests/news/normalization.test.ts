import { describe, expect, it } from "vitest";
import {
  analyzeDifferences,
  normalizeClaimText,
  tokenJaccardSimilarity,
  type NewsReference,
} from "../../lib/rules/news";

describe("M2 normalization (spec §5 Step 2)", () => {
  it("converts Bengali digits and preserves Latin digits", () => {
    expect(normalizeClaimText("তারিখ ৩০ December")).toContain("30");
    expect(normalizeClaimText("Date 30 December")).toContain("30");
    expect(normalizeClaimText("তারিখ ৩০ December")).toBe(
      normalizeClaimText("তারিখ 30 December"),
    );
  });

  it("collapses case/whitespace and drops terminal punctuation only", () => {
    expect(normalizeClaimText("  Campus   North is CLOSED on 8 July. ")).toBe(
      "campus north is closed on 8 july",
    );
  });

  it("preserves numbers and negations (never strips them)", () => {
    expect(normalizeClaimText("The university will NOT close on 8 July")).toContain("not");
    expect(normalizeClaimText("The university will close on 8 July")).not.toBe(
      normalizeClaimText("The university will not close on 8 July"),
    );
    expect(normalizeClaimText("Fare is 20 taka")).toContain("20");
  });
});

describe("M2 similarity (spec §5 Step 3)", () => {
  it("identical claims score 1; unrelated claims score low", () => {
    expect(tokenJaccardSimilarity("Metro rail stops Monday", "metro rail stops monday")).toBe(1);
    expect(tokenJaccardSimilarity("Metro rail stops Monday", "Cooking recipes for winter soups")).toBeLessThan(0.5);
  });

  it("a changed date stays highly similar — similarity alone is not a verdict", () => {
    const similarity = tokenJaccardSimilarity(
      "Dhaka University will remain closed on 9 July due to flooding",
      "Dhaka University will remain closed on 8 July due to flooding",
    );
    expect(similarity).toBeGreaterThanOrEqual(0.5);
  });
});

describe("M2 source-comparison differences (spec §9)", () => {
  const ref: NewsReference = {
    id: "x1",
    claim: "Dhaka University will remain closed on 8 July due to flooding",
    finding: "supported",
    publisher: "Demo (fictional)",
    evidenceUrl: "https://example.com/x",
    effectiveDate: "2026-07-08",
    place: "Dhaka",
    reviewedAt: "2026-12-18",
  };

  it("highlights a changed publication date and changed numbers", () => {
    const differences = analyzeDifferences(
      {
        claim: "Dhaka University will remain closed on 9 July due to flooding",
        publicationDate: "2026-07-09",
      },
      ref,
    );
    expect(differences.some((d) => d.includes("Different date"))).toBe(true);
    expect(differences.some((d) => d.includes("Numbers differ"))).toBe(true);
  });

  it("reports no differences for an exact compatible claim", () => {
    const differences = analyzeDifferences(
      { claim: ref.claim, publicationDate: "2026-07-08" },
      ref,
    );
    expect(differences).toEqual([]);
  });
});
