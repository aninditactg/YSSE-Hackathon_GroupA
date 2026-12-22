import { z } from "zod";

/**
 * Shared request/response contracts (SRS §09–§10, NFR-03).
 * Strict objects: unknown keys are rejected. Plain-text fields reject markup.
 */

const noMarkup = (value: string) => !/[<>]/.test(value);
const plainText = (min: number, max: number) =>
  z
    .string()
    .min(min)
    .max(max)
    .refine(noMarkup, { message: "Markup is not allowed in plain-text fields." });

const platform = z.enum(["facebook", "instagram", "x", "youtube", "tiktok", "other"]);
const socialPlatform = z.string().trim().toLowerCase().pipe(platform);
const appPlatform = z.enum(["android", "ios", "other"]);
const installSource = z.enum([
  "play-store",
  "app-store",
  "official-website",
  "external-file",
  "unknown",
]);

const donationInput = z
  .object({
    kind: z.literal("donation"),
    story: plainText(20, 3000),
    beneficiaryAlias: plainText(1, 80),
    paymentNumber: plainText(1, 30).optional(),
    campaignRef: plainText(0, 80).optional(),
    organization: plainText(0, 80).optional(),
  })
  .strict();

const newsInput = z
  .object({
    kind: z.literal("news"),
    claim: plainText(10, 2000),
    sourceUrl: plainText(0, 2048)
      .refine(
        (v) => {
          if (!v) return true;
          try {
            const u = new URL(v);
            return u.protocol === "http:" || u.protocol === "https:";
          } catch {
            return false;
          }
        },
        { message: "Enter a valid http(s) source URL, or leave it empty." },
      )
      .optional(),
    publicationDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD.")
      .optional(),
    locale: z.enum(["en", "bn"]).optional(),
  })
  .strict();

const socialInput = z
  .object({
    kind: z.literal("social"),
    handle: plainText(1, 120),
    platform: socialPlatform,
    claimedOrganization: plainText(0, 80).optional(),
    message: plainText(10, 2000),
  })
  .strict();

const linkInput = z
  .object({
    kind: z.literal("link"),
    url: plainText(1, 2048),
  })
  .strict();

// NOTE: the "identifier or known install source" rule (APP-01) is enforced in
// checkService, because .refine() would break the discriminated union below.
const appInput = z
  .object({
    kind: z.literal("app"),
    appName: plainText(1, 120),
    claimedPublisher: plainText(0, 120).optional(),
    platform: appPlatform,
    installSource,
    storeUrl: plainText(0, 2048).optional(),
    packageId: plainText(0, 120).optional(),
    permissions: z.array(plainText(0, 60)).max(20).optional(),
    unsolicitedExternalInstall: z.boolean().default(false),
    remoteControlRequest: z.boolean().default(false),
  })
  .strict();

export const checkRequestSchema = z.discriminatedUnion("kind", [
  donationInput,
  newsInput,
  socialInput,
  linkInput,
  appInput,
]);

export type CheckRequest = z.infer<typeof checkRequestSchema>;
export type DonationRequest = z.infer<typeof donationInput>;
export type NewsRequest = z.infer<typeof newsInput>;
export type SocialRequest = z.infer<typeof socialInput>;
export type LinkRequest = z.infer<typeof linkInput>;
export type AppRequest = z.infer<typeof appInput>;

export type CheckKind = CheckRequest["kind"];

export const referenceStatusSchema = z.enum(["active", "inactive", "expired"]);
export const referenceRecordSchema = z
  .object({
    kind: z.string().min(1),
    matchKey: z.string().min(1),
    expectedHandle: z.string().optional(),
    context: z.string().optional(),
    finding: z.string().optional(),
    evidenceUrl: z.string().optional(),
    reviewerId: z.string().optional(),
    status: referenceStatusSchema.optional(),
    reviewedAt: z.union([z.string(), z.date()]).optional(),
    expiresAt: z.union([z.string(), z.date(), z.null()]).optional(),
    version: z.number().optional(),
  })
  .strict();

export type ReferenceRecord = z.infer<typeof referenceRecordSchema>;

/** Band labels (RSK-02). */
export type Band = "few-signals" | "caution" | "elevated" | "high" | "insufficient";

export interface SignalHit {
  id: string;
  points: number;
  reason: string;
  /** Redacted/masked evidence token. Never raw submitted evidence. */
  evidence?: string;
}

export interface RelatedEntry {
  publisher: string;
  publicationDate?: string;
  reviewedWording: string;
  evidenceUrl?: string;
  note?: string;
  /** M2 source-comparison fields. */
  finding?: string;
  explanation?: string;
  differences?: string[];
}

export interface EvidenceDimension {
  label: string;
  status: "match" | "mismatch" | "unknown";
  detail: string;
}

export interface CheckResult {
  kind: CheckKind;
  /** null = Insufficient evidence (RSK-01). Never a numeric badge for null. */
  score: number | null;
  band: Band;
  bandLabel: string;
  coverage: "full" | "partial";
  signals: SignalHit[];
  skipped: string[];
  ruleVersion: "v1";
  referenceDate: string;
  action: string;
  /** Lesson slug on /learn (EDU-02). */
  lesson: string;
  /** Code-request warning shown regardless of band (RSK-02). */
  prominentWarning?: string;
  /** News only: Supported | Contradicted | Mixed | Unverified | Conflicting sources */
  verdict?: string;
  /** News only, machine-readable status (M2 contract). */
  verificationStatus?: string;
  /** Multi-dimension trust breakdown (news; not a probability). */
  evidenceDims?: EvidenceDimension[];
  related?: RelatedEntry[];
  /** Alias of `related` in the M2 example contract (same entries). */
  relatedClaims?: RelatedEntry[];
  /** Kind-specific, already-redacted display details. */
  details?: Record<string, string | string[] | number | boolean | undefined>;
  /** Demo transparency: which data source answered. */
  source: "fixtures" | "mongodb";
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    requestId: string;
    fields?: { path: string; message: string }[];
  };
}

export function parseHttpUrl(raw: string): URL | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    if (!parsed.hostname) return null;
    return parsed;
  } catch {
    return null;
  }
}
