import {
  APP_WARNING_PACKAGES,
  APPROVED_DOMAINS,
  CAMPAIGN_FIXTURES,
  KNOWN_APPS,
  LINK_SHORTENERS,
  LINK_WARNING_HOSTS,
  PROTECTED_BRANDS,
  SOCIAL_DIRECTORY,
} from "../data/fixtures";
import { NEWS_REFERENCES } from "../data/newsReferences";
import type { DonationComparison } from "../rules/donation";
import type { AppReferenceData, KnownApp } from "../rules/app";
import type { LinkReferenceData } from "../rules/link";
import { normalizeClaimText, type NewsReference } from "../rules/news";
import { REFERENCE_DATE } from "../rules/scoring";
import type { SocialDirectoryEntry } from "../rules/social";
import { jaccard, normalizeText, tokensOf, trigramSet } from "../rules/text";
import type { ReferenceRecord } from "../contracts/schemas";
import { paymentHmac } from "./hmac";
import { getDb, isMongoConfigured } from "./mongodb";
import { DependencyUnavailableError } from "./errors";

/**
 * Repository layer (SRS §09/§11). Two implementations behind one interface:
 * - Fixtures (demo mode, MONGODB_URI unset): the small fictional dataset.
 * - MongoDB Atlas (pilot): `references` + `campaigns` collections, seeded by
 *   `npm run seed`. Expired references are excluded on read.
 * A Mongo failure throws DependencyUnavailableError (503) — never a clean verdict.
 */

const STORY_JACCARD_THRESHOLD = 0.8;
const MIN_STORY_WORDS = 10;

function orgKey(value: string): string {
  return normalizeText(value).replace(/[^a-z0-9]/g, "");
}

export function isReferenceEligible(record: ReferenceRecord, now: Date = new Date()): boolean {
  if (record.status !== "active") return false;
  if (typeof record.reviewerId !== "string" || record.reviewerId.trim().length === 0) {
    return false;
  }
  if (!record.reviewedAt) return false;

  const reviewedAt =
    record.reviewedAt instanceof Date ? record.reviewedAt : new Date(record.reviewedAt);
  if (Number.isNaN(reviewedAt.getTime()) || reviewedAt.getTime() > now.getTime()) {
    return false;
  }

  if (record.expiresAt != null) {
    const expiresAt =
      record.expiresAt instanceof Date ? record.expiresAt : new Date(record.expiresAt);
    if (Number.isNaN(expiresAt.getTime()) || expiresAt.getTime() <= now.getTime()) {
      return false;
    }
  }

  return true;
}

export function socialReferenceExpiryFilter(now: Date = new Date()) {
  return {
    $or: [
      { expiresAt: { $exists: false } },
      { expiresAt: null },
      { expiresAt: { $gt: now } },
    ],
  };
}

function storyReuse(
  userStory: string,
  userAlias: string,
  records: { alias: string; story: string }[],
): { eligible: boolean; reuse: boolean } {
  const userTrigrams = trigramSet(userStory);
  const userWords = tokensOf(userStory).length;
  let eligible = false;
  let reuse = false;
  for (const record of records) {
    if (tokensOf(record.story).length < MIN_STORY_WORDS) continue;
    if (userWords < MIN_STORY_WORDS) continue;
    eligible = true;
    if (normalizeText(record.alias) === normalizeText(userAlias)) continue;
    if (jaccard(userTrigrams, trigramSet(record.story)) >= STORY_JACCARD_THRESHOLD) {
      reuse = true;
    }
  }
  return { eligible, reuse };
}

export async function getDonationComparison(input: {
  story: string;
  beneficiaryAlias: string;
  normalizedPhone?: string;
}): Promise<DonationComparison> {
  if (!isMongoConfigured()) {
    const withHmac = CAMPAIGN_FIXTURES.map((c) => ({
      ...c,
      hmac: paymentHmac(c.paymentNumber),
    }));
    let payment: DonationComparison["payment"] = null;
    if (input.normalizedPhone) {
      const target = paymentHmac(input.normalizedPhone);
      const matches = withHmac.filter((c) => c.hmac === target);
      payment = {
        distinctCampaigns: new Set(matches.map((m) => m.campaignId)).size,
        distinctBeneficiaries: new Set(matches.map((m) => normalizeText(m.beneficiaryAlias))).size,
        sharedCollector: matches.some((m) => m.sharedCollector),
      };
    }
    const story = storyReuse(
      input.story,
      input.beneficiaryAlias,
      withHmac.map((c) => ({ alias: c.beneficiaryAlias, story: c.story })),
    );
    return {
      payment,
      storyReuseUnderDifferentAlias: story.reuse,
      storyEligible: story.eligible,
    };
  }

  try {
    const db = await getDb();
    let payment: DonationComparison["payment"] = null;
    if (input.normalizedPhone) {
      const matches = await db
        .collection("campaigns")
        .find({ paymentHmac: paymentHmac(input.normalizedPhone), reviewState: "approved" })
        .limit(50)
        .toArray();
      payment = {
        distinctCampaigns: new Set(matches.map((m) => m.campaignId)).size,
        distinctBeneficiaries: new Set(
          matches.map((m) => normalizeText(String(m.beneficiaryKey ?? ""))),
        ).size,
        sharedCollector: matches.some((m) => m.sharedCollector === true),
      };
    }
    const records = await db
      .collection("campaigns")
      .find({ reviewState: "approved" }, { projection: { beneficiaryKey: 1, story: 1 } })
      .limit(200)
      .toArray();
    const story = storyReuse(
      input.story,
      input.beneficiaryAlias,
      records
        .filter((r) => typeof r.story === "string")
        .map((r) => ({ alias: String(r.beneficiaryKey ?? ""), story: String(r.story) })),
    );
    return {
      payment,
      storyReuseUnderDifferentAlias: story.reuse,
      storyEligible: story.eligible,
    };
  } catch (err) {
    if (err instanceof DependencyUnavailableError) throw err;
    throw new DependencyUnavailableError();
  }
}

export interface NewsSearchResult {
  exactEligible: NewsReference[];
  candidates: NewsReference[];
}

export async function searchNews(input: {
  claim: string;
  publicationDate?: string;
}): Promise<NewsSearchResult> {
  let all: NewsReference[];

  if (!isMongoConfigured()) {
    // Fixture demo mode: active, unexpired M2 records only (expiry vs the
    // dataset reference date so the demo is deterministic).
    all = NEWS_REFERENCES.filter(
      (r) => r.status === "active" && r.expiresAt > REFERENCE_DATE,
    ).map((r) => ({
      id: r.id,
      claim: r.claim,
      finding: r.finding,
      publisher: r.publisher,
      evidenceUrl: r.evidenceUrl,
      effectiveDate: r.effectiveDate,
      place: r.place,
      subject: r.subject,
      category: r.category,
      language: r.language,
      keywords: r.keywords,
      explanation: r.explanation,
      reviewedAt: r.reviewedAt,
    }));
  } else {
    try {
      const db = await getDb();
      const docs = await db
        .collection("references")
        .find({ kind: "news", status: "active" })
        .limit(500)
        .toArray();
      const expiryOf = (d: Record<string, unknown>): string | undefined => {
        const v = d.expiresAt;
        if (v instanceof Date) return v.toISOString().slice(0, 10);
        return typeof v === "string" ? v : undefined;
      };
      all = docs
        .map((d) => ({
          id: String(d._id),
          claim: String(d.claim ?? d.matchKey ?? ""),
          finding: (d.finding ?? "mixed") as NewsReference["finding"],
          publisher: String(d.publisher ?? d.context ?? "Reviewed source"),
          evidenceUrl: String(d.evidenceUrl ?? ""),
          effectiveDate: d.effectiveDate ? String(d.effectiveDate) : undefined,
          place: d.place ? String(d.place) : undefined,
          subject: d.subject ? String(d.subject) : undefined,
          category: d.category ? String(d.category) : undefined,
          language: d.language ? String(d.language) : undefined,
          keywords: Array.isArray(d.keywords) ? d.keywords.map(String) : undefined,
          explanation: d.explanation ? String(d.explanation) : undefined,
          reviewedAt: d.reviewedAt
            ? d.reviewedAt instanceof Date
              ? d.reviewedAt.toISOString().slice(0, 10)
              : String(d.reviewedAt)
            : "",
          _expiresAt: expiryOf(d as Record<string, unknown>),
        }))
        // Expired references are excluded on read (module spec §5 Step 4).
        .filter((r) => !r._expiresAt || r._expiresAt > REFERENCE_DATE)
        .map(({ _expiresAt, ...rest }) => rest);
    } catch (err) {
      if (err instanceof DependencyUnavailableError) throw err;
      throw new DependencyUnavailableError();
    }
  }

  const normalizedClaim = normalizeClaimText(input.claim);
  const exactEligible = all.filter((ref) => {
    if (normalizeClaimText(ref.claim) !== normalizedClaim) return false;
    if (input.publicationDate && ref.effectiveDate && input.publicationDate !== ref.effectiveDate) {
      return false;
    }
    return true;
  });
  const exactIds = new Set(exactEligible.map((r) => r.id));
  return { exactEligible, candidates: all.filter((r) => !exactIds.has(r.id)) };
}

export async function getSocialDirectory(input: {
  platform: string;
  claimedOrganization?: string;
}): Promise<SocialDirectoryEntry | null> {
  if (!input.claimedOrganization) return null;
  const key = orgKey(input.claimedOrganization);

  if (!isMongoConfigured()) {
    const hit = SOCIAL_DIRECTORY.find(
      (d) => d.platform === input.platform && d.organizationNormalized === key,
    );
    const eligible = hit && isReferenceEligible({
      kind: hit.kind,
      matchKey: hit.matchKey,
      context: hit.context,
      reviewerId: hit.reviewerId,
      status: hit.status,
      reviewedAt: hit.reviewedAt,
      expiresAt: hit.expiresAt,
      version: hit.version,
    }) ? hit : null;
    return eligible
      ? { expectedHandle: eligible.expectedHandle, organizationDisplay: eligible.organizationDisplay }
      : null;
  }
  try {
    const db = await getDb();
    const now = new Date();
    const doc = await db.collection("references").findOne({
      kind: "social-directory",
      matchKey: `${input.platform}:${key}`,
      status: "active",
      reviewerId: { $type: "string", $ne: "" },
      reviewedAt: { $exists: true, $ne: null, $lte: now },
      ...socialReferenceExpiryFilter(now),
    });
    if (!doc) return null;
    const record: ReferenceRecord = {
      kind: String(doc.kind ?? ""),
      matchKey: String(doc.matchKey ?? ""),
      expectedHandle: typeof doc.expectedHandle === "string" ? doc.expectedHandle : undefined,
      context: typeof doc.context === "string" ? doc.context : undefined,
      finding: typeof doc.finding === "string" ? doc.finding : undefined,
      evidenceUrl: typeof doc.evidenceUrl === "string" ? doc.evidenceUrl : undefined,
      reviewerId: typeof doc.reviewerId === "string" ? doc.reviewerId : undefined,
      status: typeof doc.status === "string"
        ? doc.status as ReferenceRecord["status"]
        : undefined,
      reviewedAt: doc.reviewedAt instanceof Date
        ? doc.reviewedAt
        : typeof doc.reviewedAt === "string"
          ? doc.reviewedAt
          : undefined,
      expiresAt: doc.expiresAt instanceof Date
        ? doc.expiresAt
        : typeof doc.expiresAt === "string"
          ? doc.expiresAt
          : doc.expiresAt === null
            ? null
            : undefined,
      version: typeof doc.version === "number" ? doc.version : undefined,
    };
    return isReferenceEligible(record)
      ? {
          expectedHandle: String(doc.expectedHandle ?? ""),
          organizationDisplay: String(doc.context ?? input.claimedOrganization),
        }
      : null;
  } catch (err) {
    if (err instanceof DependencyUnavailableError) throw err;
    throw new DependencyUnavailableError();
  }
}

export async function getLinkReferenceData(): Promise<LinkReferenceData> {
  if (!isMongoConfigured()) {
    return {
      warningHosts: LINK_WARNING_HOSTS,
      shorteners: LINK_SHORTENERS,
      protectedBrands: PROTECTED_BRANDS,
      approvedDomains: APPROVED_DOMAINS,
    };
  }
  try {
    const db = await getDb();
    const now = new Date();
    const docs = await db
      .collection("references")
      .find({
        kind: { $in: ["link-warning", "link-shortener", "brand", "approved-domain"] },
        status: "active",
        $or: [{ expiresAt: { $exists: false } }, { expiresAt: { $gt: now } }],
      })
      .limit(500)
      .toArray();
    const pick = (kind: string) =>
      docs.filter((d) => d.kind === kind).map((d) => String(d.matchKey));
    return {
      warningHosts: pick("link-warning"),
      shorteners: pick("link-shortener"),
      protectedBrands: docs
        .filter((d) => d.kind === "brand")
        .map((d) => ({
          label: String(d.matchKey),
          domain: String(d.protectedDomain ?? d.matchKey),
        })),
      approvedDomains: pick("approved-domain"),
    };
  } catch (err) {
    if (err instanceof DependencyUnavailableError) throw err;
    throw new DependencyUnavailableError();
  }
}

export async function getAppReferenceData(input: {
  appName: string;
  packageId?: string;
}): Promise<AppReferenceData> {
  if (!isMongoConfigured()) {
    const byPackage = input.packageId
      ? KNOWN_APPS.find((a) => a.packageId === input.packageId)
      : undefined;
    const byName = KNOWN_APPS.find(
      (a) => a.appNameNormalized === orgKey(input.appName) || a.appNameNormalized === normalizeText(input.appName),
    );
    const known = byPackage ?? byName ?? null;
    return {
      known: known
        ? {
            appNameDisplay: known.appNameDisplay,
            publisher: known.publisher,
            platform: known.platform,
            packageId: known.packageId,
            storeUrl: known.storeUrl,
          }
        : null,
      knownByPackage: Boolean(byPackage),
      reviewedWarning: Boolean(input.packageId && APP_WARNING_PACKAGES.includes(input.packageId)),
    };
  }
  try {
    const db = await getDb();
    const now = new Date();
    const active = {
      status: "active",
      $or: [{ expiresAt: { $exists: false } }, { expiresAt: { $gt: now } }],
    };
    const clauses: Record<string, unknown>[] = [{ matchKey: normalizeText(input.appName) }];
    if (input.packageId) clauses.push({ packageId: input.packageId });
    const doc = await db
      .collection("references")
      .findOne({ kind: "app", ...active, $or: clauses });
    const warningDoc = input.packageId
      ? await db.collection("references").findOne({
          kind: "app-warning",
          matchKey: input.packageId,
          ...active,
        })
      : null;
    const known: KnownApp | null = doc
      ? {
          appNameDisplay: String(doc.appNameDisplay ?? doc.matchKey ?? ""),
          publisher: String(doc.publisher ?? ""),
          platform: String(doc.platform ?? "other"),
          packageId: String(doc.packageId ?? ""),
          storeUrl: String(doc.storeUrl ?? ""),
        }
      : null;
    return { known, knownByPackage: Boolean(doc && input.packageId && doc.packageId === input.packageId), reviewedWarning: Boolean(warningDoc) };
  } catch (err) {
    if (err instanceof DependencyUnavailableError) throw err;
    throw new DependencyUnavailableError();
  }
}
