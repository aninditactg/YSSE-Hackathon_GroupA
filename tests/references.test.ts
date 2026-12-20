import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { referenceRecordSchema, type ReferenceRecord } from "../lib/contracts/schemas";
import {
  getSocialDirectory,
  isReferenceEligible,
  socialReferenceExpiryFilter,
} from "../lib/server/repositories";
import { TEST_SOCIAL_DIRECTORY_FIXTURES } from "../lib/data/fixtures";

const now = new Date("2026-12-20T10:00:00.000Z");

function record(overrides: Partial<ReferenceRecord> = {}): ReferenceRecord {
  return {
    kind: "social-directory",
    matchKey: "facebook:campusaid",
    context: "CampusAid (fictional)",
    reviewerId: "demo-reviewer",
    status: "active",
    reviewedAt: new Date("2026-12-20T09:00:00.000Z"),
    expiresAt: new Date("2026-12-21T10:00:00.000Z"),
    version: 1,
    ...overrides,
  };
}

describe("shared reference eligibility", () => {
  it("validates ReferenceRecord without requiring M2-unpopulated fields", () => {
    expect(referenceRecordSchema.safeParse({
      kind: "news",
      matchKey: "demo-news",
      reviewerId: "demo-reviewer",
    }).success).toBe(true);
  });

  it("accepts a record reviewed exactly now", () => {
    expect(isReferenceEligible(record({
      reviewedAt: new Date(now),
    }), now)).toBe(true);
  });

  it("rejects future review, empty reviewer, and wrong status", () => {
    expect(isReferenceEligible(record({
      reviewedAt: new Date("2026-12-20T10:00:00.001Z"),
    }), now)).toBe(false);
    expect(isReferenceEligible(record({ reviewerId: "" }), now)).toBe(false);
    expect(isReferenceEligible(record({ status: "inactive" }), now)).toBe(false);
  });

  it("expires exactly at now and rejects past expiry", () => {
    expect(isReferenceEligible(record({ expiresAt: new Date(now) }), now)).toBe(false);
    expect(isReferenceEligible(record({
      expiresAt: new Date("2026-12-19T10:00:00.000Z"),
    }), now)).toBe(false);
  });

  it("accepts absent expiry", () => {
    expect(isReferenceEligible(record({ expiresAt: undefined }), now)).toBe(true);
  });

  it("accepts null expiry like absent expiry", () => {
    expect(isReferenceEligible(record({ expiresAt: null }), now)).toBe(true);
  });

  it("includes null and absent expiry in the Mongo pre-filter", () => {
    const filter = socialReferenceExpiryFilter(now);
    expect(filter.$or).toContainEqual({ expiresAt: null });
    expect(filter.$or).toContainEqual({ expiresAt: { $exists: false } });
  });

  it("parses a seeded-shaped social reference record", () => {
    expect(referenceRecordSchema.safeParse({
      kind: "social-directory",
      matchKey: "facebook:campusaid",
      expectedHandle: "@CampusAid",
      context: "CampusAid (fictional demo organization)",
      reviewerId: "demo-reviewer",
      status: "active",
      reviewedAt: new Date("2026-12-18"),
      expiresAt: new Date("2027-12-31"),
      version: 1,
    }).success).toBe(true);
  });
});

describe("social directory fixture eligibility", () => {
  beforeEach(() => {
    vi.stubEnv("MONGODB_URI", "");
    vi.stubEnv("MONGODB_DB", "");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("rejects expired and inactive fixtures", async () => {
    const rejected = TEST_SOCIAL_DIRECTORY_FIXTURES.filter(
      (fixture) =>
        fixture.organizationNormalized === "expiredaid" ||
        fixture.organizationNormalized === "inactiveaid",
    );
    for (const fixture of rejected) {
      expect(isReferenceEligible({
        kind: fixture.kind,
        matchKey: fixture.matchKey,
        context: fixture.context,
        expectedHandle: fixture.expectedHandle,
        reviewerId: fixture.reviewerId,
        status: fixture.status,
        reviewedAt: fixture.reviewedAt,
        expiresAt: fixture.expiresAt,
        version: fixture.version,
      }, new Date("2026-12-20T10:00:00.000Z"))).toBe(
        false,
      );
    }

    expect(await getSocialDirectory({
      platform: "facebook",
      claimedOrganization: "ExpiredAid",
    })).toBeNull();
    expect(await getSocialDirectory({
      platform: "facebook",
      claimedOrganization: "InactiveAid",
    })).toBeNull();
  });

  it("accepts test fixtures with null or absent expiry", () => {
    const eligibleFixtures = TEST_SOCIAL_DIRECTORY_FIXTURES.filter(
      (fixture) =>
        fixture.organizationNormalized === "nullaid" ||
        fixture.organizationNormalized === "absentaid",
    );
    for (const fixture of eligibleFixtures) {
      expect(isReferenceEligible({
        kind: fixture.kind,
        matchKey: fixture.matchKey,
        context: fixture.context,
        expectedHandle: fixture.expectedHandle,
        reviewerId: fixture.reviewerId,
        status: fixture.status,
        reviewedAt: fixture.reviewedAt,
        expiresAt: fixture.expiresAt,
        version: fixture.version,
      }, new Date("2026-12-20T10:00:00.000Z"))).toBe(true);
    }
  });

  it("keeps platform identity separate", async () => {
    const facebook = await getSocialDirectory({
      platform: "facebook",
      claimedOrganization: "CampusAid",
    });
    const instagram = await getSocialDirectory({
      platform: "instagram",
      claimedOrganization: "CampusAid",
    });
    const facebookOnlyCheck = await getSocialDirectory({
      platform: "instagram",
      claimedOrganization: "CampusAid",
    });

    expect(facebook?.expectedHandle).toBe("@CampusAid");
    expect(instagram?.expectedHandle).toBe("@campusaid.official");
    expect(facebookOnlyCheck?.expectedHandle).toBe("@campusaid.official");
  });

  it("returns approved fictional records on the configured platform only", async () => {
    expect(await getSocialDirectory({
      platform: "x",
      claimedOrganization: "CareerBridge",
    })).toEqual({
      expectedHandle: "@CareerBridge",
      organizationDisplay: "CareerBridge (fictional demo organization)",
    });
    expect(await getSocialDirectory({
      platform: "facebook",
      claimedOrganization: "CareerBridge",
    })).toBeNull();
  });

  it("does not include the copied handle in the directory", async () => {
    const result = await getSocialDirectory({
      platform: "facebook",
      claimedOrganization: "CampusAid",
    });
    expect(result?.expectedHandle).not.toBe("@CampusAidHelp");
  });
});
