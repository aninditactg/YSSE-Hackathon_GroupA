import {
  APP_WARNING_PACKAGES,
  APPROVED_DOMAINS,
  CAMPAIGN_FIXTURES,
  KNOWN_APPS,
  LINK_SHORTENERS,
  LINK_WARNING_HOSTS,
  NEWS_FIXTURES,
  PROTECTED_BRANDS,
  SOCIAL_DIRECTORY,
} from "../data/fixtures";
import type { DonationComparison } from "../rules/donation";
import type { AppReferenceData, KnownApp } from "../rules/app";
import type { LinkReferenceData } from "../rules/link";
import type { NewsReference } from "../rules/news";
import type { SocialDirectoryEntry } from "../rules/social";
import { jaccard, normalizeText, tokensOf, trigramSet } from "../rules/text";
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
  const toRef = (r: (typeof NEWS_FIXTURES)[number]): NewsReference => ({ ...r });
  let all: NewsReference[];

  if (!isMongoConfigured()) {
    all = NEWS_FIXTURES.map(toRef);
  } else {
    try {
      const db = await getDb();
      const now = new Date();
      const docs = await db
        .collection("references")
        .find({
          kind: "news",
          status: "active",
          $or: [{ expiresAt: { $exists: false } }, { expiresAt: { $gt: now } }],
        })
        .limit(200)
        .toArray();
      all = docs.map((d) => ({
        id: String(d._id),
        claim: String(d.claim ?? d.matchKey ?? ""),
        finding: (d.finding ?? "mixed") as NewsReference["finding"],
        publisher: String(d.context ?? "Reviewed source"),
        evidenceUrl: String(d.evidenceUrl ?? ""),
        effectiveDate: d.effectiveDate ? String(d.effectiveDate) : undefined,
        place: d.place ? String(d.place) : undefined,
        reviewedAt: d.reviewedAt ? String(d.reviewedAt) : "",
      }));
    } catch (err) {
      if (err instanceof DependencyUnavailableError) throw err;
      throw new DependencyUnavailableError();
    }
  }

  const normalizedClaim = normalizeText(input.claim);
  const exactEligible = all.filter((ref) => {
    if (normalizeText(ref.claim) !== normalizedClaim) return false;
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
    return hit
      ? { expectedHandle: hit.expectedHandle, organizationDisplay: hit.organizationDisplay }
      : null;
  }
  try {
    const db = await getDb();
    const doc = await db.collection("references").findOne({
      kind: "social-directory",
      matchKey: `${input.platform}:${key}`,
      status: "active",
    });
    return doc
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
