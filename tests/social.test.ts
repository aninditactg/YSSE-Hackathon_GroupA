import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkRequestSchema } from "../lib/contracts/schemas";
import { evaluateSocial, normalizeHandle, normalizePlatform } from "../lib/rules/social";
import { runCheck } from "../lib/server/checkService";

const DIRECTORY = {
  expectedHandle: "@CampusAid",
  organizationDisplay: "CampusAid",
};

function evaluate(message: string, handle = "@CampusAid") {
  return evaluateSocial(
    {
      handle,
      platform: "facebook",
      claimedOrganization: "CampusAid",
      message,
    },
    DIRECTORY,
  );
}

describe("social normalization", () => {
  it("normalizes platform and bare/profile handles without using URL query or fragment", () => {
    expect(normalizePlatform("  FACEBOOK ")).toBe("facebook");
    expect(normalizeHandle("  @@CampusAid  ")).toBe("campusaid");
    expect(
      normalizeHandle(
        "https://www.facebook.com/CampusAid/posts/123?tracking=private#comments",
      ),
    ).toBe("campusaid");

    const parsed = checkRequestSchema.parse({
      kind: "social",
      handle: "@CampusAid",
      platform: " FACEBOOK ",
      claimedOrganization: "CampusAid",
      message: "Please review this public message.",
    });
    expect(parsed.kind === "social" && parsed.platform).toBe("facebook");
  });

  it("matches composed and decomposed Bangla text equivalently", () => {
    const composed = "আপনার কোড দিন";
    const decomposed = composed.normalize("NFD");

    expect(evaluate(composed).signals.some((signal) => signal.id === "S2")).toBe(true);
    expect(evaluate(decomposed).signals.some((signal) => signal.id === "S2")).toBe(true);
  });
});

describe("S1-S4 social signals", () => {
  beforeEach(() => {
    vi.stubEnv("MONGODB_URI", "");
    vi.stubEnv("MONGODB_DB", "");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns 75 for the scholarship copied-handle, code and urgency example", async () => {
    const parsed = checkRequestSchema.parse({
      kind: "social",
      handle: "https://www.facebook.com/CampusAidHelp/posts/123?ref=sample#top",
      platform: " FACEBOOK ",
      claimedOrganization: "CampusAid",
      message:
        "Congratulations! Please send the OTP code within ten minutes to confirm your scholarship payment.",
    });
    const result = await runCheck(parsed);

    expect(result.score).toBe(75);
    expect(result.signals.map((signal) => [signal.id, signal.points])).toEqual([
      ["S1", 25],
      ["S2", 40],
      ["S3", 10],
    ]);
    expect(result.details?.enteredHandle).toBe("@campusaidhelp");
    expect(result.details?.expectedHandle).toBe("@CampusAid");
    expect(result.prominentWarning).toBeTruthy();
  });

  it("does not score explicit safety warnings in English, Bangla or Banglish", () => {
    for (const message of [
      "Never share your OTP.",
      "Don't share your OTP.",
      "Never send your code right now.",
      "কখনোই আপনার ওটিপি শেয়ার করবেন না।",
      "ওটিপি কাউকে দেবেন না।",
      "ওটিপি পাঠাবেন না।",
      "Kokhono OTP share koro na.",
      "OTP share korben na.",
    ]) {
      const result = evaluate(message);
      expect(result.signals.some((signal) => signal.id === "S2"), message).toBe(false);
      expect(result.signals.some((signal) => signal.id === "S3"), message).toBe(false);
    }
  });

  it("splits contrast clauses before applying safety exclusions", () => {
    const countermanded = evaluate(
      "Never share your OTP with strangers, but send it to our agent.",
    );
    expect(countermanded.signals.some((signal) => signal.id === "S2")).toBe(true);

    const warningOnly = evaluate("Never share your OTP.");
    expect(warningOnly.signals.some((signal) => signal.id === "S2")).toBe(false);
  });

  it("excludes Banglish dibe na, deben na and share korben na warnings", () => {
    for (const message of [
      "Please share the OTP, dibe na.",
      "Please share the OTP, deben na.",
      "OTP share korben na.",
    ]) {
      expect(evaluate(message).signals.some((signal) => signal.id === "S2"), message)
        .toBe(false);
    }
  });

  it("does not treat promo, coupon, discount or referral codes as disclosure codes", () => {
    for (const type of ["promo", "coupon", "discount", "referral"]) {
      const result = evaluate(`Please send the ${type} code to our team.`);
      expect(result.signals.some((signal) => signal.id === "S2"), type).toBe(false);
    }
  });

  it("does not match Bangla action fragments inside larger words", () => {
    const daily = evaluate("প্রতিদিন ওটিপি");
    const returnIt = evaluate("ফিরে পাঠান");

    expect(daily.signals.some((signal) => signal.id === "S2")).toBe(false);
    expect(returnIt.signals.some((signal) => signal.id === "S4")).toBe(false);
  });

  it("detects copied handles and advances only action-plus-fee clauses", () => {
    const copied = evaluate("A normal note about a campus event.", "@campusaidhelp");
    expect(copied.signals).toContainEqual(
      expect.objectContaining({ id: "S1", points: 25 }),
    );

    const fee = evaluate("Please pay the registration fee before continuing.");
    expect(fee.signals).toContainEqual(
      expect.objectContaining({ id: "S4", points: 20 }),
    );

    for (const message of ["Applications close on Friday.", "Registration is free."]) {
      const guarded = evaluate(message);
      expect(guarded.signals.some((signal) => signal.id === "S3" || signal.id === "S4"))
        .toBe(false);
    }
  });

  it("applies explicit urgency across adjacent clauses but not bare now", () => {
    const adjacent = evaluate(
      "Your scholarship expires in ten minutes. Send the OTP you received.",
    );
    expect(adjacent.signals.map((signal) => signal.id)).toEqual(["S2", "S3"]);

    const timeAfterCode = evaluate("Send the OTP. It expires in ten minutes.");
    expect(timeAfterCode.signals.map((signal) => signal.id)).toEqual(["S2", "S3"]);

    const timeAfterFee = evaluate(
      "Pay the registration fee. It expires in five minutes.",
    );
    expect(timeAfterFee.signals.map((signal) => signal.id)).toContain("S3");
    expect(timeAfterFee.signals.map((signal) => signal.id)).toContain("S4");

    const bareNow = evaluate("You can now apply for the scholarship.");
    expect(bareNow.signals.some((signal) => signal.id === "S3")).toBe(false);

    const weekday = evaluate("Applications close on Friday.");
    expect(weekday.signals.some((signal) => signal.id === "S3")).toBe(false);
  });

  it("requires a payment object and skips negated fee clauses", () => {
    const examples: Array<[string, boolean]> = [
      ["No fee required, submit your documents.", false],
      ["Submit your registration form.", false],
      ["Pay the registration fee today.", true],
      ["Pay the fee, which is waived.", false],
      ["Registration is free.", false],
      ["Registration is free, but pay the registration fee today.", true],
    ];

    for (const [message, shouldSignal] of examples) {
      expect(evaluate(message).signals.some((signal) => signal.id === "S4"), message)
        .toBe(shouldSignal);
    }
  });

  it("does not use popularity, language, photo or verification claims as signals", () => {
    const baseline = {
      handle: "@CampusAid",
      platform: "facebook",
      claimedOrganization: "CampusAid",
      message: "A normal note about the community event.",
    };
    const withIrrelevantClaims = {
      ...baseline,
      followerCount: 9_000_000,
      language: "English",
      profilePhoto: "official-looking-logo.png",
      popularity: "trending",
      verificationBadge: true,
    };

    expect(evaluateSocial(withIrrelevantClaims, DIRECTORY).signals).toEqual(
      evaluateSocial(baseline, DIRECTORY).signals,
    );
    expect(
      checkRequestSchema.safeParse({
        kind: "social",
        ...withIrrelevantClaims,
      }).success,
    ).toBe(false);
  });

  it("supports Bangla and Banglish code, urgency and fee phrases", () => {
    const examples = [
      ["Bangla S2", "আপনার ওটিপি কোডটি এখনই পাঠান।", "S2"],
      ["Bangla S3", "দশ মিনিটের মধ্যে টাকা পাঠান।", "S3"],
      ["Bangla S4", "রেজিস্ট্রেশন ফি জমা দিন।", "S4"],
      ["Banglish S2", "OTP code ta pathao.", "S2"],
      ["Banglish S3", "10 minute er moddhe taka pathao.", "S3"],
      ["Banglish S4", "Registration fee ta pay koro.", "S4"],
    ] as const;

    for (const [label, message, signalId] of examples) {
      expect(evaluateSocial(
        { handle: "@sender", platform: "facebook", message },
        null,
      ).signals.map((signal) => signal.id), label).toContain(signalId);
    }
  });

  it("fires each message signal at most once", () => {
    const result = evaluate(
      "Send the OTP code right now. Pay the processing fee. Send the PIN now.",
    );
    for (const signalId of ["S2", "S3", "S4"]) {
      expect(result.signals.filter((signal) => signal.id === signalId)).toHaveLength(1);
    }
  });

  it("keeps a no-match harmless message inconclusive but a matched one at zero", async () => {
    const unknown = await runCheck({
      kind: "social",
      handle: "@UnknownSender",
      platform: "facebook",
      claimedOrganization: "Unlisted Organization",
      message: "A normal note about the community event.",
    });
    expect(unknown.score).toBeNull();
    expect(unknown.band).toBe("insufficient");
    expect(unknown.details?.identity).toContain("Identity not verified");

    const matched = await runCheck({
      kind: "social",
      handle: "@CampusAid",
      platform: "facebook",
      claimedOrganization: "CampusAid",
      message: "A normal note about the community event.",
    });
    expect(matched.score).toBe(0);
    expect(matched.band).toBe("few-signals");
  });

  it("continues message checks for an unknown sender and marks partial coverage", async () => {
    const result = await runCheck({
      kind: "social",
      handle: "@UnknownSender",
      platform: "facebook",
      claimedOrganization: "Unlisted Organization",
      message: "Please share your PIN with the support team.",
    });

    expect(result.score).toBe(40);
    expect(result.coverage).toBe("partial");
    expect(result.signals.map((signal) => signal.id)).toEqual(["S2"]);
  });

  it("shows ambiguous urgency for review without awarding points", async () => {
    const result = await runCheck({
      kind: "social",
      handle: "@CampusAid",
      platform: "facebook",
      claimedOrganization: "CampusAid",
      message: "The offer expires today.",
    });

    expect(result.score).toBe(0);
    expect(result.signals.some((signal) => signal.id === "S3")).toBe(false);
    expect(result.details?.ambiguousExcerpts).toContain("The offer expires today");
  });

  it("masks code values, long digit runs and phone-like strings in every excerpt", () => {
    const result = evaluate(
      "Please send OTP ABC123 and PIN: ১২৩৪, then call +880 1712-345678 within ten minutes.",
    );
    const ambiguous = result.details.ambiguousExcerpts;
    const excerpts = [
      ...result.signals.flatMap((signal) => signal.evidence ? [signal.evidence] : []),
      ...(Array.isArray(ambiguous) ? ambiguous : []),
    ];

    expect(excerpts.length).toBeGreaterThan(0);
    for (const excerpt of excerpts) {
      expect(excerpt).not.toMatch(/[0-9০-৯]{4,}/u);
      expect(excerpt).not.toMatch(
        /(?<![A-Za-z0-9])\+?(?:[0-9০-৯][\s().-]*){6,}[0-9০-৯](?![A-Za-z0-9])/u,
      );
      expect(excerpt).not.toContain("ABC123");
    }
  });

  it("returns inert URLs without query strings or fragments", () => {
    const result = evaluate(
      "Please review https://example.com/path?token=private#section before replying.",
    );

    expect(result.details.containsLink).toBe(true);
    expect(result.details.links).toEqual(["https://example.com/path"]);
  });
});
