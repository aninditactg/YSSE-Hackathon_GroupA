import { describe, expect, it } from "vitest";
import { checkRequestSchema } from "../../lib/contracts/schemas";
import { NEWS_REFERENCES, newsSeedMatchKey } from "../../lib/data/newsReferences";
import { evaluateNews, type NewsReference } from "../../lib/rules/news";
import { runCheck } from "../../lib/server/checkService";
import { verifyNews } from "../../lib/server/news.service";

function claimOf(id: string): string {
  const record = NEWS_REFERENCES.find((r) => r.id === id);
  if (!record) throw new Error(`fixture ${id} missing`);
  return record.claim;
}

/** M2 verification scenarios 1–15 from the module spec §13. */

describe("verdicts and SRS scoring (tests 1–5)", () => {
  it("1. exact supported claim returns 0 points (N3)", async () => {
    const result = await runCheck({ kind: "news", claim: claimOf("demo-news-university") });
    expect(result.score).toBe(0);
    expect(result.verificationStatus).toBe("supported");
    expect(result.signals[0]?.id).toBe("N3");
  });

  it("2. exact contradicted claim returns 70 points (N1)", async () => {
    const result = await runCheck({ kind: "news", claim: claimOf("demo-news-metro") });
    expect(result.score).toBe(70);
    expect(result.verificationStatus).toBe("contradicted");
    expect(result.signals[0]?.id).toBe("N1");
  });

  it("3. mixed claim returns 35 points (N2)", async () => {
    const result = await runCheck({ kind: "news", claim: claimOf("demo-news-textbooks") });
    expect(result.score).toBe(35);
    expect(result.verificationStatus).toBe("mixed");
    expect(result.signals[0]?.id).toBe("N2");
  });

  it("4. unknown claim returns null and is never labelled fake", async () => {
    const result = await runCheck({
      kind: "news",
      claim: "A new bridge will open in Rangpur next spring according to local residents",
    });
    expect(result.score).toBeNull();
    expect(result.verificationStatus).toBe("unverified");
  });

  it("5. conflicting sources return null", async () => {
    const result = await runCheck({ kind: "news", claim: claimOf("demo-news-busfare-a") });
    expect(result.score).toBeNull();
    expect(result.verificationStatus).toBe("conflicting-sources");
    expect(result.related?.length).toBe(2);
  });
});

describe("qualifiers, expiry and similarity limits (tests 6–8)", () => {
  it("6. changed publication date prevents an incorrect verdict", async () => {
    const byClaimText = await runCheck({
      kind: "news",
      claim: "Dhaka University will remain closed on 9 July due to flooding",
    });
    expect(byClaimText.score).toBeNull();
    expect(byClaimText.verificationStatus).toBe("unverified");

    const byDateField = await runCheck({
      kind: "news",
      claim: claimOf("demo-news-university"),
      publicationDate: "2026-07-09",
    });
    expect(byDateField.score).toBeNull();
    expect(byDateField.verificationStatus).toBe("unverified");
  });

  it("7. expired references are excluded from findings", async () => {
    const result = await runCheck({ kind: "news", claim: claimOf("demo-news-sports-expired") });
    expect(result.score).toBeNull();
    expect(result.verificationStatus).toBe("unverified");
  });

  it("8. similar wording suggests reading material but never establishes truth", async () => {
    const result = await runCheck({
      kind: "news",
      claim: "Metro rail in Dhaka stops from Monday",
    });
    expect(result.score).toBeNull();
    expect(result.verificationStatus).toBe("unverified");
    expect(result.related?.length).toBeGreaterThan(0);
  });
});

describe("languages (tests 9–10)", () => {
  it("9. Bangla input (incl. Bengali digits) is processed correctly", async () => {
    const bangla = await runCheck({ kind: "news", claim: claimOf("demo-news-metro-bn") });
    expect(bangla.verificationStatus).toBe("supported");
    expect(bangla.score).toBe(0);

    const bengaliDigits = await runCheck({
      kind: "news",
      claim: "Admission er last date ৩০ December, abedon portal theke korte hobe",
    });
    expect(bengaliDigits.verificationStatus).toBe("supported");
  });

  it("10. Banglish input is processed correctly", async () => {
    const result = await runCheck({
      kind: "news",
      claim: claimOf("demo-news-admission-date-banglish"),
    });
    expect(result.verificationStatus).toBe("supported");
    expect(result.score).toBe(0);
  });
});

describe("validation and failure handling (tests 11–13)", () => {
  it("11. invalid source URLs are rejected", async () => {
    expect(
      checkRequestSchema.safeParse({ kind: "news", claim: "A valid length claim here", sourceUrl: "not-a-url" }).success,
    ).toBe(false);
    expect(
      checkRequestSchema.safeParse({ kind: "news", claim: "A valid length claim here", sourceUrl: "ftp://example.com/x" }).success,
    ).toBe(false);
    await expect(
      verifyNews({ claim: "A valid length claim here", sourceUrl: "javascript:alert(1)" }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it("12. empty or too-short submissions are rejected", async () => {
    expect(checkRequestSchema.safeParse({ kind: "news", claim: "" }).success).toBe(false);
    expect(checkRequestSchema.safeParse({ kind: "news", claim: "short" }).success).toBe(false);
    await expect(verifyNews({ claim: "   " })).rejects.toMatchObject({ status: 400 });
  });

  it("13. database failure surfaces 503 so the UI shows a retry state", async () => {
    await expect(
      verifyNews(
        { claim: "A valid length claim here" },
        {
          search: async () => {
            throw new Error("connection refused");
          },
        },
      ),
    ).rejects.toMatchObject({ status: 503, code: "DEPENDENCY_UNAVAILABLE" });
  });
});

describe("related-news limit and seed idempotency (tests 14–15)", () => {
  it("14. related news is limited to three records", () => {
    const candidate = (n: number): NewsReference => ({
      id: `c${n}`,
      claim: "Dhaka University will remain closed on 8 July due to flooding",
      finding: "supported",
      publisher: `Demo ${n} (fictional)`,
      evidenceUrl: "https://example.com/x",
      reviewedAt: "2026-12-18",
    });
    const out = evaluateNews(
      { claim: "Dhaka University will remain closed on 9 July due to flooding" },
      [],
      [1, 2, 3, 4, 5, 6].map(candidate),
    );
    expect(out.related).toHaveLength(3);
  });

  it("15. seed keys are deterministic, IDs unique, dataset has 30+ records", () => {
    const records = NEWS_REFERENCES;
    expect(records.length).toBeGreaterThanOrEqual(30);
    expect(new Set(records.map((r) => r.id)).size).toBe(records.length);
    for (const record of records) {
      expect(newsSeedMatchKey(record)).toBe(newsSeedMatchKey({ claim: record.claim }));
    }
    // The conflicting pair shares a claim key but has distinct record IDs,
    // which is what the seed script upserts by (no duplicates on re-run).
    const pair = records.filter((r) => newsSeedMatchKey(r) === newsSeedMatchKey(records[2]));
    expect(pair.length).toBe(2);
    expect(pair[0].id).not.toBe(pair[1].id);
  });
});
