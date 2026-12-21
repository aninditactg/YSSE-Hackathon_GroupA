import { afterEach, describe, expect, it, vi } from "vitest";
import { checkRequestSchema } from "../../lib/contracts/schemas";
import { APP_MISMATCH_EXAMPLE } from "../../lib/data/fixtures";
import { runCheck } from "../../lib/server/checkService";

/** M4 / Nayem — APP-01..04 and acceptance T05. The file is never examined. */
afterEach(() => vi.restoreAllMocks());

// The strict check schema rejects extra keys, so keep the fixture ID for docs
// only and send just the user-entered fields to the API.
const { fixtureId: _m4FixtureId, ...appMismatchInput } = APP_MISMATCH_EXAMPLE;

describe("APP-01..04 · app rules", () => {
  it("different publisher + unsolicited installer = 60 Elevated (T05)", async () => {
    const input = checkRequestSchema.parse({
      kind: "app",
      ...appMismatchInput,
      unsolicitedExternalInstall: true,
    });
    const result = await runCheck(input);
    expect(result.score).toBe(60);
    expect(result.band).toBe("elevated");
    expect(result.bandLabel).toBe("Elevated");
    expect(result.signals.map((s) => s.id)).toEqual(["A1", "A2"]);
    expect(result.coverage).toBe("full");
  });

  it("remote-control and reviewed package warnings stay separate signals", async () => {
    const remote = await runCheck(
      checkRequestSchema.parse({
        kind: "app",
        appName: "CampusAid",
        platform: "android",
        installSource: "official-website",
        claimedPublisher: "CampusAid Official",
        packageId: "com.campusaid.official",
        remoteControlRequest: true,
      }),
    );
    expect(remote.signals.map((s) => s.id)).toEqual(["A3"]);
    expect(remote.score).toBe(25);

    const warned = await runCheck(
      checkRequestSchema.parse({
        kind: "app",
        appName: "Fake Wallet",
        platform: "android",
        installSource: "external-file",
        packageId: "com.example.fakewallet",
      }),
    );
    expect(warned.signals.map((s) => s.id)).toContain("A4");
    expect(warned.score).toBe(70);
  });

  it("a matching name alone is not a safety verdict", async () => {
    const result = await runCheck(
      checkRequestSchema.parse({
        kind: "app",
        appName: "CampusAid",
        platform: "android",
        installSource: "play-store",
        claimedPublisher: "CampusAid Official",
        packageId: "com.campusaid.official",
      }),
    );
    expect(result.score).toBe(0);
    expect(result.band).toBe("few-signals");
    expect(result.details?.unverified).toEqual(
      expect.arrayContaining([expect.stringMatching(/name alone never establishes/i)]),
    );
    expect(result.details?.fileExamined).toBe(false);
  });

  it("incomplete form, unknown app and invalid store URL are handled separately", async () => {
    await expect(
      runCheck(
        checkRequestSchema.parse({
          kind: "app",
          appName: "Mystery App",
          platform: "android",
          installSource: "unknown",
        }),
      ),
    ).rejects.toMatchObject({ status: 400, code: "INCOMPLETE_APP" });

    const unknown = await runCheck(
      checkRequestSchema.parse({
        kind: "app",
        appName: "Mystery App",
        platform: "android",
        installSource: "play-store",
      }),
    );
    expect(unknown.score).toBeNull();
    expect(unknown.skipped).toContain("A1");

    await expect(
      runCheck(
        checkRequestSchema.parse({
          kind: "app",
          appName: "CampusAid",
          platform: "android",
          installSource: "official-website",
          storeUrl: "javascript:alert(1)",
        }),
      ),
    ).rejects.toMatchObject({ status: 400, code: "INVALID_STORE_URL" });
  });

  it("labels permissions as user-reported and never examines a file", async () => {
    const result = await runCheck(
      checkRequestSchema.parse({
        kind: "app",
        appName: "Mystery App",
        platform: "ios",
        installSource: "external-file",
        permissions: ["camera", "contacts"],
      }),
    );
    expect(result.details?.fileExamined).toBe(false);
    expect(result.details?.permissionsReported).toBe("camera, contacts");
    expect(result.details?.permissionsNote).toMatch(/user-reported/i);
  });
});

describe("T05 · no outbound requests or installs", () => {
  it("does not fetch a submitted store URL or install anything", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(() => {
      throw new Error("Outbound request was attempted during an app check.");
    });
    await runCheck(
      checkRequestSchema.parse({
        kind: "app",
        ...appMismatchInput,
        storeUrl: "https://offer.example/store?phone=01712345678",
      }),
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
