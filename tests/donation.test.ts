import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RAFI_STORY } from "../lib/data/fixtures";
import { evaluateDonation } from "../lib/rules/donation";
import { runCheck } from "../lib/server/checkService";

/**
 * Detectify — M1 Donation Fraud Detection
 * Module Owner: Md Abdulla Al Amin Shihab
 * Requirements: DON-01 to DON-05
 * Testing Framework: Vitest
 */

describe("M1 - Donation Fraud Detection", () => {
  // Use fictional fixtures for repeatable automated tests.
  beforeEach(() => {
    vi.stubEnv("MONGODB_URI", "");
    vi.stubEnv("MONGODB_DB", "");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  // TC01 - Immediate payment pressure
  it("TC01 - Detects immediate payment pressure in English", async () => {
    const result = await runCheck({
      kind: "donation",
      story:
        "My mother needs emergency medical treatment at a local hospital. Please send money now to support her treatment.",
      beneficiaryAlias: "Rahim",
    });

    expect(result.signals.map((s) => s.id)).toContain("D3");
    expect(result.score).toBe(10);
  });

  // TC02 - Bangla payment pressure
  it("TC02 - Detects payment pressure in Bangla", async () => {
    const result = await runCheck({
      kind: "donation",
      story:
        "আমার পরিবারের একজন সদস্য হাসপাতালে ভর্তি আছেন। চিকিৎসার জন্য আমাদের সাহায্য প্রয়োজন। এখনই টাকা পাঠান।",
      beneficiaryAlias: "Karim",
    });

    expect(result.signals.map((s) => s.id)).toContain("D3");
  });

  // TC03 - Banglish payment pressure
  it("TC03 - Detects payment pressure in Banglish", async () => {
    const result = await runCheck({
      kind: "donation",
      story:
        "Amar family medical treatment er jonno financial support proyojon. Ekhoni taka pathao please.",
      beneficiaryAlias: "Hasan",
    });

    expect(result.signals.map((s) => s.id)).toContain("D3");
  });

  // TC04 - Missing payment number
  it("TC04 - Skips D1 when payment number is missing", async () => {
    const result = await runCheck({
      kind: "donation",
      story: RAFI_STORY,
      beneficiaryAlias: "Noor",
    });

    expect(result.skipped).toContain("D1");
    expect(result.score).toBe(20);
    expect(result.bandLabel).toBe("Caution");
  });

  // TC05 - Payment number privacy
  it("TC05 - Does not expose raw payment number in result", async () => {
    const phone = "01712345678";

    const result = await runCheck({
      kind: "donation",
      story: RAFI_STORY,
      beneficiaryAlias: "Noor",
      paymentNumber: phone,
    });

    expect(JSON.stringify(result)).not.toContain(phone);
  });

  // TC06 - First-time fundraiser
  it("TC06 - Does not penalize a first-time fundraiser", async () => {
    const result = await runCheck({
      kind: "donation",
      story:
        "Our local community is collecting educational materials and books for disadvantaged school children in rural areas.",
      beneficiaryAlias: "New Fundraiser",
      paymentNumber: "01600000001",
    });

    expect(result.signals).toHaveLength(0);
    expect(result.score).toBe(0);
  });

  // TC07 - Insufficient evidence
  it("TC07 - Withholds evaluation without primary evidence", () => {
    const result = evaluateDonation(
      {
        story: "Please support our family.",
        beneficiaryAlias: "Unknown",
      },
      {
        payment: null,
        storyReuseUnderDifferentAlias: false,
        storyEligible: false,
      },
    );

    expect(result.evaluable).toBe(false);
    expect(result.skipped).toContain("D1");
    expect(result.skipped).toContain("D2");
  });

  // TC08 - Combined fraud signals
  it("TC08 - Combines D1, D2 and D3 correctly", () => {
    const result = evaluateDonation(
      {
        story: RAFI_STORY + " Please send money now.",
        beneficiaryAlias: "Noor",
        normalizedPhone: "01712345678",
      },
      {
        payment: {
          distinctCampaigns: 2,
          distinctBeneficiaries: 2,
          sharedCollector: false,
        },
        storyReuseUnderDifferentAlias: true,
        storyEligible: true,
      },
    );

    expect(result.signals.map((s) => s.id)).toEqual([
      "D1",
      "D2",
      "D3",
    ]);

    const points = result.signals.reduce(
      (sum, signal) => sum + signal.points,
      0,
    );

    expect(points).toBe(60);
  });

  // TC09 - Same beneficiary story
  it("TC09 - Does not flag story reuse under the same alias", async () => {
    const result = await runCheck({
      kind: "donation",
      story: RAFI_STORY,
      beneficiaryAlias: "Rafi",
    });

    expect(result.signals.map((s) => s.id)).not.toContain("D2");
  });

  // TC10 - International payment number
  it("TC10 - Supports Bangladesh international phone format", async () => {
    const result = await runCheck({
      kind: "donation",
      story: RAFI_STORY,
      beneficiaryAlias: "Noor",
      paymentNumber: "+8801712345678",
    });

    expect(result.signals.map((s) => s.id)).toContain("D1");
    expect(result.score).toBe(50);
  });

  // TC11 - Bengali digits
  it("TC11 - Supports Bengali payment number digits", async () => {
    const result = await runCheck({
      kind: "donation",
      story: RAFI_STORY,
      beneficiaryAlias: "Noor",
      paymentNumber: "০১৭১২৩৪৫৬৭৮",
    });

    expect(result.signals.map((s) => s.id)).toContain("D1");
    expect(result.score).toBe(50);
  });

  // TC12 - Repeated pressure phrases
  it("TC12 - Counts repeated D3 pressure only once", () => {
    const result = evaluateDonation(
      {
        story:
          "Send money now. Pay now. Immediately send the payment. Urgent payment required.",
        beneficiaryAlias: "Jamal",
      },
      {
        payment: null,
        storyReuseUnderDifferentAlias: false,
        storyEligible: true,
      },
    );

    const pressureSignals = result.signals.filter(
      (signal) => signal.id === "D3",
    );

    expect(pressureSignals).toHaveLength(1);
    expect(pressureSignals[0].points).toBe(10);
  });

  // TC13 - Authorized collector suppression
  it("TC13 - Suppresses D1 for authorized shared collectors", () => {
    const result = evaluateDonation(
      {
        story: RAFI_STORY,
        beneficiaryAlias: "Noor",
        normalizedPhone: "01812345678",
      },
      {
        payment: {
          distinctCampaigns: 2,
          distinctBeneficiaries: 2,
          sharedCollector: true,
        },
        storyReuseUnderDifferentAlias: true,
        storyEligible: true,
      },
    );

    expect(result.signals.map((s) => s.id)).toEqual(["D2"]);
    expect(result.signals[0].points).toBe(20);
    expect(result.details.sharedNumberNote).toBeDefined();
  });
});
