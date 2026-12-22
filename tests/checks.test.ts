import { describe, expect, it, vi } from "vitest";
import { checkRequestSchema, parseHttpUrl } from "../lib/contracts/schemas";
import { RAFI_STORY } from "../lib/data/fixtures";
import {
  answerQuestion,
  createQuizProgress,
  firstAttemptScore,
  QUIZ,
} from "../lib/data/lessons";
import { bandForScore, calculateRisk, clampScore, evaluateLinkRules, totalPoints } from "../lib/rules/scoring";
import { normalizePhoneBD } from "../lib/rules/text";
import { runCheck } from "../lib/server/checkService";

/** Acceptance scenarios T01–T07 from SRS §14 against fixture data. */

describe("T06 · risk bands and cap", () => {
  it("uses inclusive bands and caps at 100", () => {
    expect(bandForScore(0)).toBe("few-signals");
    expect(bandForScore(19)).toBe("few-signals");
    expect(bandForScore(20)).toBe("caution");
    expect(bandForScore(49)).toBe("caution");
    expect(bandForScore(50)).toBe("elevated");
    expect(bandForScore(69)).toBe("elevated");
    expect(bandForScore(70)).toBe("high");
    expect(bandForScore(100)).toBe("high");
    expect(
      totalPoints([
        { id: "X1", points: 70, reason: "" },
        { id: "X2", points: 60, reason: "" },
        { id: "X1", points: 70, reason: "duplicate counts once" },
      ]),
    ).toBe(100);
    expect(
      totalPoints([{ id: "D1", points: 0, reason: "Configured weight wins." }]),
    ).toBe(30);
    expect(
      totalPoints([
        { id: "N2", points: 35, reason: "Mixed finding." },
        { id: "N1", points: 70, reason: "Contradiction." },
      ]),
    ).toBe(35);
  });

  it("keeps unavailable evidence null rather than converting it to zero", () => {
    const result = calculateRisk({
      kind: "social",
      signals: [],
      skipped: ["S1"],
      evaluable: false,
    });

    expect(result.score).toBeNull();
    expect(result.band).toBe("insufficient");
    expect(result.coverage).toBe("partial");
  });
});

describe("shared score regression snapshot", () => {
  it("preserves the current M1, M2 and M4 example scores", async () => {
    vi.stubEnv("MONGODB_URI", "");
    vi.stubEnv("MONGODB_DB", "");
    let scores: [string, number | null][];
    try {
      const results = await Promise.all([
        runCheck({
          kind: "donation",
          story: RAFI_STORY,
          beneficiaryAlias: "Noor",
          paymentNumber: "01712345678",
        }),
        runCheck({
          kind: "news",
          claim: "Metro rail services in Dhaka will stop completely from Monday",
        }),
        runCheck({ kind: "link", url: "https://offer.example/scholarship" }),
        runCheck({ kind: "link", url: "https://bit.ly/abc123" }),
        runCheck({
          kind: "app",
          appName: "CampusAid",
          claimedPublisher: "CampusAid Help Desk",
          platform: "android",
          installSource: "external-file",
          packageId: "com.campusaid.help",
          unsolicitedExternalInstall: true,
          remoteControlRequest: false,
        }),
      ]);
      scores = results.map(({ kind, score }) => [kind, score]);
    } finally {
      vi.unstubAllEnvs();
    }

    expect(scores).toMatchInlineSnapshot(`
      [
        [
          "donation",
          50,
        ],
        [
          "news",
          70,
        ],
        [
          "link",
          70,
        ],
        [
          "link",
          10,
        ],
        [
          "app",
          60,
        ],
      ]
    `);
  });
});

describe("phone normalization (DON-02)", () => {
  it("accepts +880, spaces and Bengali digits; rejects invalid numbers", () => {
    expect(normalizePhoneBD("+880 1712-345678")).toBe("01712345678");
    expect(normalizePhoneBD("০১৭১২৩৪৫৬৭৮")).toBe("01712345678");
    expect(normalizePhoneBD("12345")).toBeNull();
  });
});

describe("T01 · donation", () => {
  it("shared number + reused story = 50 Elevated; collector suppresses D1 = 20 Caution", async () => {
    const elevated = await runCheck({
      kind: "donation",
      story: RAFI_STORY,
      beneficiaryAlias: "Noor",
      paymentNumber: "01712345678",
    });
    expect(elevated.score).toBe(50);
    expect(elevated.bandLabel).toBe("Elevated");
    expect(elevated.signals.map((s) => s.id)).toEqual(["D1", "D2"]);

    const collector = await runCheck({
      kind: "donation",
      story: RAFI_STORY,
      beneficiaryAlias: "Noor",
      paymentNumber: "01812345678",
    });
    expect(collector.score).toBe(20);
    expect(collector.bandLabel).toBe("Caution");
    expect(collector.signals.map((s) => s.id)).toEqual(["D2"]);
  });

  it("rejects an invalid supplied number with a correction prompt", async () => {
    await expect(
      runCheck({
        kind: "donation",
        story: RAFI_STORY,
        beneficiaryAlias: "Noor",
        paymentNumber: "123",
      }),
    ).rejects.toMatchObject({ status: 400 });
  });
});

describe("T02 · news", () => {
  it("exact contradiction = 70 High; changed date and conflicting sources = null", async () => {
    const contradicted = await runCheck({
      kind: "news",
      claim: "Metro rail services in Dhaka will stop completely from Monday",
    });
    expect(contradicted.score).toBe(70);
    expect(contradicted.verdict).toBe("Contradicted");

    const changedDate = await runCheck({
      kind: "news",
      claim: "Dhaka University will remain closed on 9 July due to flooding",
    });
    expect(changedDate.score).toBeNull();
    expect(changedDate.verdict).toBe("Unverified");
    expect(changedDate.related?.length).toBeGreaterThan(0);

    const conflicting = await runCheck({
      kind: "news",
      claim: "The bus fare in Dhaka is 20 taka on every route",
    });
    expect(conflicting.score).toBeNull();
    expect(conflicting.verdict).toBe("Conflicting sources");

    const supported = await runCheck({
      kind: "news",
      claim: "Dhaka University will remain closed on 8 July due to flooding",
    });
    expect(supported.score).toBe(0);
    expect(supported.verdict).toBe("Supported");
  });
});

describe("T03 · social", () => {
  it("handle mismatch + urgent code request = 75 High; safety warning does not trigger S2", async () => {
    const scam = await runCheck({
      kind: "social",
      handle: "@CampusAidHelp",
      platform: "facebook",
      claimedOrganization: "CampusAid",
      message:
        "Congratulations! Please send the OTP code within ten minutes to confirm your scholarship payment.",
    });
    expect(scam.score).toBe(75);
    expect(scam.prominentWarning).toBeTruthy();

    const safe = await runCheck({
      kind: "social",
      handle: "@CampusAid",
      platform: "facebook",
      claimedOrganization: "CampusAid",
      message: "Never share your OTP with anyone. Stay safe and report suspicious pages.",
    });
    expect(safe.signals.map((s) => s.id)).not.toContain("S2");
    expect(safe.score).toBe(0);
  });
});

describe("social evidence coverage", () => {
  it("returns zero only when a matching directory entry was checked", async () => {
    const result = await runCheck({
      kind: "social",
      handle: "@CampusAid",
      platform: "facebook",
      claimedOrganization: "CampusAid",
      message: "A normal note about the community event.",
    });

    expect(result.score).toBe(0);
    expect(result.band).toBe("few-signals");
    expect(result.coverage).toBe("full");
  });

  it("keeps unknown identity inconclusive unless a message signal fires", async () => {
    const unknownClean = await runCheck({
      kind: "social",
      handle: "@UnknownSender",
      platform: "facebook",
      claimedOrganization: "Unknown Organization",
      message: "A normal note about the community event.",
    });
    expect(unknownClean.score).toBeNull();
    expect(unknownClean.band).toBe("insufficient");
    expect(unknownClean.coverage).toBe("partial");

    const unknownWarning = await runCheck({
      kind: "social",
      handle: "@UnknownSender",
      platform: "facebook",
      claimedOrganization: "Unknown Organization",
      message: "Please send the OTP code to verify your scholarship.",
    });
    expect(unknownWarning.score).toBe(40);
    expect(unknownWarning.coverage).toBe("partial");
  });
});

describe("T04 · link (never fetched)", () => {
  it("listed host = 70; short link = 10 unresolved; malformed scheme = 400", async () => {
    const listed = await runCheck({ kind: "link", url: "https://offer.example/scholarship" });
    expect(listed.score).toBe(70);

    const short = await runCheck({ kind: "link", url: "https://bit.ly/abc123" });
    expect(short.score).toBe(10);
    expect(short.details?.unresolvedDestination).toBe(true);

    await expect(runCheck({ kind: "link", url: "ftp://offer.example/file" })).rejects.toMatchObject({
      status: 400,
    });

    const unknown = await runCheck({ kind: "link", url: "https://totally-unknown-host-xyz.com/page" });
    expect(unknown.score).toBeNull();

    const lookalike = await runCheck({ kind: "link", url: "https://bkashh.com/login" });
    expect(lookalike.score).toBe(25);

    const approved = await runCheck({ kind: "link", url: "https://bkash.com/login" });
    expect(approved.score).toBe(0);
  });
});

describe("T05 · app", () => {
  it("different publisher + unsolicited installer = 60 Elevated; unknown-only is incomplete", async () => {
    const parsed = checkRequestSchema.parse({
      kind: "app",
      appName: "CampusAid",
      claimedPublisher: "CampusAid Help Desk",
      platform: "android",
      installSource: "external-file",
      packageId: "com.campusaid.help",
      unsolicitedExternalInstall: true,
      remoteControlRequest: false,
    });
    const result = await runCheck(parsed);
    expect(result.score).toBe(60);
    expect(result.bandLabel).toBe("Elevated");

    const unknownOnly = checkRequestSchema.parse({
      kind: "app",
      appName: "Mystery App",
      platform: "android",
      installSource: "unknown",
    });
    await expect(runCheck(unknownOnly)).rejects.toMatchObject({ status: 400 });
  });
});

describe("T07 · education quiz", () => {
  it("first-attempt total stays 4/5 after a retry and resets on restart", () => {
    let progress = createQuizProgress();
    QUIZ.forEach((q, i) => {
      const choice = i < 4 ? q.correctIndex : (q.correctIndex + 1) % q.choices.length;
      progress = answerQuestion(progress, q.id, choice, q.correctIndex);
    });
    expect(firstAttemptScore(progress)).toBe(4);

    const fifth = QUIZ[4];
    progress = answerQuestion(progress, fifth.id, fifth.correctIndex, fifth.correctIndex);
    expect(firstAttemptScore(progress)).toBe(4);
    expect(firstAttemptScore(createQuizProgress())).toBe(0);
  });
});

describe("shared URL validation and link rules", () => {
  it("rejects non-http(s) schemes and malformed URLs", () => {
    expect(parseHttpUrl("javascript:alert(1)")).toBeNull();
    expect(parseHttpUrl("ftp://example.com")).toBeNull();
    expect(parseHttpUrl("not a url")).toBeNull();
  });

  it("flags shorteners as unresolved L3 and numeric IP hosts as L4", () => {
    const short = evaluateLinkRules("https://bit.ly/demo-link");
    expect(short.valid).toBe(true);
    expect(short.signals).toContain("L3");
    expect(short.unresolved).toBe(true);
    expect(clampScore(short.points)).toBe(10);

    const numericIp = evaluateLinkRules("http://192.168.1.50/login");
    expect(numericIp.signals).toContain("L4");
    expect(clampScore(numericIp.points)).toBe(15);
  });
});
