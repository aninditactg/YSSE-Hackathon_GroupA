import type { AppRequest, SignalHit } from "../contracts/schemas";
import { normalizeText } from "./text";

/** App rules v1 (SRS §06, §08): A1 35 / A2 25 / A3 25 / A4 70. File itself is never examined. */

export interface KnownApp {
  appNameDisplay: string;
  publisher: string;
  platform: string;
  packageId: string;
  storeUrl: string;
}

export interface AppReferenceData {
  /** Listing matched by package ID or by normalized app name, if any. */
  known: KnownApp | null;
  knownByPackage: boolean;
  reviewedWarning: boolean;
}

export interface AppRuleOutput {
  signals: SignalHit[];
  skipped: string[];
  /** False for an unknown app with no observed behaviour (RSK-01). */
  evaluable: boolean;
  details: Record<string, string | string[] | number | boolean | undefined>;
}

export function evaluateApp(input: AppRequest, ref: AppReferenceData): AppRuleOutput {
  const signals: SignalHit[] = [];
  const skipped: string[] = [];
  const details: AppRuleOutput["details"] = {
    platform: input.platform,
    installSource: input.installSource,
    fileExamined: false,
    note: "The app file itself has not been examined; only the details you entered were compared with reviewed listings.",
    // What remains unknown (APP-04): all of these are self-reported inputs.
    unverified: [
      "The installation file, its contents and its behaviour were not downloaded, opened or scanned.",
      "Install source and reported permissions come from you; they were not independently confirmed.",
      "A matching app name alone never establishes that this file is safe.",
    ],
  };
  if (input.packageId) details.packageId = input.packageId;
  if (input.permissions?.length) {
    details.permissionsReported = input.permissions.join(", ");
    details.permissionsNote = "Permissions are user-reported, not verified.";
  }

  // A4 — reviewed package warning.
  if (ref.reviewedWarning) {
    signals.push({
      id: "A4",
      points: 70,
      reason: "This exact package ID has an active reviewed warning.",
      evidence: input.packageId ? `Package ${input.packageId} is listed.` : undefined,
    });
  }

  // A1 — publisher or platform-specific ID mismatch vs a recognized listing.
  if (ref.known) {
    details.officialPublisher = ref.known.publisher;
    details.officialStoreUrl = ref.known.storeUrl;
    const publisherMismatch =
      input.claimedPublisher != null &&
      normalizeText(input.claimedPublisher) !== normalizeText(ref.known.publisher);
    const packageMismatch =
      input.packageId != null && input.packageId !== ref.known.packageId;
    const platformMismatch = input.platform !== ref.known.platform && input.platform !== "other";
    if (publisherMismatch || packageMismatch || platformMismatch) {
      signals.push({
        id: "A1",
        points: 35,
        reason: "The publisher or package ID differs from the reviewed official listing for this app name.",
        evidence: `Reviewed listing: ${ref.known.appNameDisplay} by ${ref.known.publisher} (${ref.known.packageId}).`,
      });
    }
  } else {
    skipped.push("A1");
    details.identity = "No reviewed listing matched this app name/package.";
  }

  // A2 — unsolicited message directs install of an external file.
  if (input.unsolicitedExternalInstall) {
    signals.push({
      id: "A2",
      points: 25,
      reason: "An unsolicited message directs you to install an external file.",
    });
  }

  // A3 — remote-control request.
  if (input.remoteControlRequest) {
    signals.push({
      id: "A3",
      points: 25,
      reason: "You were asked to grant remote control of your device.",
    });
  }

  const evaluable =
    ref.known != null ||
    ref.reviewedWarning ||
    input.unsolicitedExternalInstall ||
    input.remoteControlRequest;

  return { signals, skipped, evaluable, details };
}
