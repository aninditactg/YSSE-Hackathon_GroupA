import type {
  Band,
  CheckRequest,
  CheckResult,
} from "../contracts/schemas";
import { evaluateDonation } from "../rules/donation";
import { verifyNews } from "./news.service";
import { evaluateSocial } from "../rules/social";
import { evaluateLink, LinkValidationError } from "../rules/link";
import { evaluateApp } from "../rules/app";
import { BAND_ACTIONS, BAND_LABELS, REFERENCE_DATE, bandForScore, totalPoints } from "../rules/scoring";
import { normalizePhoneBD } from "../rules/text";
import { isValidSubmittedUrl } from "../rules/url";
import { ApiError } from "./errors";
import {
  getAppReferenceData,
  getDonationComparison,
  getLinkReferenceData,
  getSocialDirectory,
} from "./repositories";
import { isMongoConfigured } from "./mongodb";

const GENERAL_LESSON = "verify-independent-source";

function buildResult(
  partial: Omit<CheckResult, "score" | "band" | "bandLabel" | "coverage" | "ruleVersion" | "referenceDate" | "source" | "action"> & {
    evaluable: boolean;
    action?: string;
  },
): CheckResult {
  const { evaluable, action, ...rest } = partial;
  const score = evaluable ? totalPoints(rest.signals) : null;
  const band: Band = score === null ? "insufficient" : bandForScore(score);
  return {
    ...rest,
    score,
    band,
    bandLabel: BAND_LABELS[band],
    coverage: rest.skipped.length > 0 ? "partial" : "full",
    ruleVersion: "v1",
    referenceDate: REFERENCE_DATE,
    source: isMongoConfigured() ? "mongodb" : "fixtures",
    action: action ?? BAND_ACTIONS[band],
  };
}

/** Orchestrates repository lookups + pure rules (ARCH-01). Guest inputs are
 *  processed and discarded — nothing raw is persisted or echoed. */
export async function runCheck(input: CheckRequest): Promise<CheckResult> {
  switch (input.kind) {
    case "donation": {
      let normalizedPhone: string | undefined;
      if (input.paymentNumber) {
        const normalized = normalizePhoneBD(input.paymentNumber);
        if (!normalized) {
          throw new ApiError(
            400,
            "INVALID_PAYMENT_NUMBER",
            "That payment number does not look like a valid Bangladeshi mobile number (01 followed by 9 digits). Please correct it.",
            [{ path: "paymentNumber", message: "Enter 01 followed by 9 digits." }],
          );
        }
        normalizedPhone = normalized;
      }
      const comparison = await getDonationComparison({
        story: input.story,
        beneficiaryAlias: input.beneficiaryAlias,
        normalizedPhone,
      });
      const out = evaluateDonation(
        { story: input.story, beneficiaryAlias: input.beneficiaryAlias, normalizedPhone },
        comparison,
      );
      return buildResult({
        kind: "donation",
        signals: out.signals,
        skipped: out.skipped,
        evaluable: out.evaluable,
        lesson: out.evaluable ? "check-donation-appeals" : GENERAL_LESSON,
        details: out.details,
        action: out.evaluable
          ? undefined
          : "We could not evaluate enough evidence. Add the payment number and a fuller appeal story, then check again.",
      });
    }

    case "news": {
      // M2 handler (lib/server/news.service.ts), registered in this shared
      // dispatcher — the only change to shared code for the news module.
      const out = await verifyNews({
        claim: input.claim,
        publicationDate: input.publicationDate,
        sourceUrl: input.sourceUrl,
      });
      return buildResult({
        kind: "news",
        signals: out.signals,
        skipped: [],
        evaluable: out.evaluable,
        verdict: out.verdict,
        verificationStatus: out.verificationStatus,
        related: out.related,
        relatedClaims: out.related,
        lesson: out.evaluable ? "check-news-claims" : GENERAL_LESSON,
        action: out.action,
        details: { riskExplanation: out.riskExplanation },
      });
    }

    case "social": {
      const directory = await getSocialDirectory({
        platform: input.platform,
        claimedOrganization: input.claimedOrganization,
      });
      const out = evaluateSocial(
        {
          handle: input.handle,
          platform: input.platform,
          claimedOrganization: input.claimedOrganization,
          message: input.message,
        },
        directory,
      );
      return buildResult({
        kind: "social",
        signals: out.signals,
        skipped: out.skipped,
        evaluable: true,
        prominentWarning: out.prominentWarning,
        lesson: out.signals.length > 0 ? "check-social-messages" : GENERAL_LESSON,
        details: out.details,
        action: out.prominentWarning
          ? "Do not share the code. Contact the organisation independently using details found separately."
          : undefined,
      });
    }

    case "link": {
      const ref = await getLinkReferenceData();
      let out;
      try {
        out = evaluateLink(input.url, ref);
      } catch (err) {
        if (err instanceof LinkValidationError) {
          throw new ApiError(400, "INVALID_URL", err.message, [
            { path: "url", message: err.message },
          ]);
        }
        throw err;
      }
      return buildResult({
        kind: "link",
        signals: out.signals,
        skipped: [],
        evaluable: out.evaluable,
        lesson: out.evaluable ? "check-links" : GENERAL_LESSON,
        details: out.details,
        action: !out.evaluable
          ? "This host is not on any reviewed list, so no verdict is possible. Do not treat it as safe — verify the sender independently."
          : out.unresolved
            ? "The final destination is unresolved. Verify the sender through another channel before opening it."
            : undefined,
      });
    }

    case "app": {
      // APP-01: at least one identifier or a known install source is required.
      if (!input.packageId && !input.storeUrl && input.installSource === "unknown") {
        throw new ApiError(
          400,
          "INCOMPLETE_APP",
          "Provide a package ID or store link, or pick a known install source, so this app can be checked.",
          [{ path: "installSource", message: "Add a package ID / store link or a known install source." }],
        );
      }
      // M4: reuse the shared URL parser for app store links too (no fetch).
      if (input.storeUrl && !isValidSubmittedUrl(input.storeUrl)) {
        throw new ApiError(
          400,
          "INVALID_STORE_URL",
          "Enter a complete http(s) store URL without a password, or leave it empty.",
          [{ path: "storeUrl", message: "Use a plain http(s) URL with no embedded credentials." }],
        );
      }
      const ref = await getAppReferenceData({
        appName: input.appName,
        packageId: input.packageId,
      });
      const out = evaluateApp(input, ref);
      return buildResult({
        kind: "app",
        signals: out.signals,
        skipped: out.skipped,
        evaluable: out.evaluable,
        lesson: out.evaluable ? "check-apps" : GENERAL_LESSON,
        details: out.details,
        action: !out.evaluable
          ? "We have no reviewed listing or behaviour evidence for this app. Add its package ID or check the official store listing yourself."
          : undefined,
      });
    }
  }
}
