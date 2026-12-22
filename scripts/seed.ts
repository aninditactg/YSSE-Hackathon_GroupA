/**
 * Seed fictional demo records into MongoDB Atlas (SRS §11, DEP-02).
 * Run:  npm run seed   (requires MONGODB_URI + MONGODB_DB in the environment)
 * Safe to re-run: documents are upserted by their natural keys.
 */
import { createHmac } from "node:crypto";
import { MongoClient } from "mongodb";
import {
  APP_WARNING_PACKAGES,
  APPROVED_DOMAINS,
  CAMPAIGN_FIXTURES,
  KNOWN_APPS,
  LINK_SHORTENERS,
  LINK_WARNING_HOSTS,
  M4_FIXTURE_IDS,
  PROTECTED_BRANDS,
  SOCIAL_DIRECTORY,
} from "../lib/data/fixtures";
import { NEWS_REFERENCES, newsSeedMatchKey } from "../lib/data/newsReferences";

function hmac(value: string): string {
  const key = process.env.MATCH_HMAC_KEY || "demo-only-match-key-change-in-production";
  return createHmac("sha256", key).update(value).digest("hex");
}

async function main() {
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.MONGODB_DB || "detectify_demo";
  if (!uri) {
    console.error("MONGODB_URI is not set. The demo runs on fixtures without it.");
    process.exit(1);
  }
  const expiresAt = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000);
  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db(dbName);
  const refs = db.collection("references");
  const campaigns = db.collection("campaigns");
  const upsertRef = (doc: Record<string, unknown>) =>
    refs.updateOne(
      { kind: doc.kind, matchKey: doc.matchKey },
      { $set: doc },
      { upsert: true },
    );

  // M2 news records (33 fictional). Upserted by referenceId so the
  // intentional conflicting pair (same claim, different finding/publisher)
  // both survive, and re-running the seed never duplicates records.
  for (const ref of NEWS_REFERENCES) {
    await refs.updateOne(
      { kind: "news", referenceId: ref.id },
      {
        $set: {
          kind: "news",
          referenceId: ref.id,
          matchKey: newsSeedMatchKey(ref),
          claim: ref.claim,
          finding: ref.finding,
          context: ref.publisher,
          publisher: ref.publisher,
          evidenceUrl: ref.evidenceUrl,
          effectiveDate: ref.effectiveDate,
          place: ref.place,
          subject: ref.subject,
          category: ref.category,
          language: ref.language,
          keywords: ref.keywords,
          explanation: ref.explanation,
          reviewerId: ref.reviewerId,
          status: ref.status,
          reviewedAt: new Date(ref.reviewedAt),
          expiresAt: new Date(ref.expiresAt),
          version: ref.version,
          createdAt: new Date(ref.reviewedAt),
          updatedAt: new Date(ref.reviewedAt),
        },
      },
      { upsert: true },
    );
  }
  for (const entry of SOCIAL_DIRECTORY) {
    await upsertRef({
      kind: "social-directory",
      matchKey: `${entry.platform}:${entry.organizationNormalized}`,
      expectedHandle: entry.expectedHandle,
      context: entry.context,
      reviewerId: entry.reviewerId,
      status: entry.status,
      reviewedAt: new Date(entry.reviewedAt),
      version: entry.version,
      ...(entry.expiresAt ? { expiresAt: new Date(entry.expiresAt) } : {}),
    });
  }
  // M4 fixtures — stable IDs are written to the documents for PR/handoff
  // traceability. Upsert keys stay unchanged, so re-running creates no duplicates.
  for (const [index, host] of LINK_WARNING_HOSTS.entries()) {
    await upsertRef({
      kind: "link-warning",
      matchKey: host,
      fixtureId: index === 0 ? M4_FIXTURE_IDS.linkWarning : `${M4_FIXTURE_IDS.linkWarning}.${index + 1}`,
      status: "active",
      expiresAt,
    });
  }
  for (const [index, host] of LINK_SHORTENERS.entries()) {
    await upsertRef({
      kind: "link-shortener",
      matchKey: host,
      fixtureId: `${M4_FIXTURE_IDS.linkShortener}.${index + 1}`,
      status: "active",
      expiresAt,
    });
  }
  for (const [index, brand] of PROTECTED_BRANDS.entries()) {
    await upsertRef({
      kind: "brand",
      matchKey: brand.label,
      protectedDomain: brand.domain,
      fixtureId: `${M4_FIXTURE_IDS.protectedBrand}.${index + 1}`,
      status: "active",
      expiresAt,
    });
  }
  for (const [index, domain] of APPROVED_DOMAINS.entries()) {
    await upsertRef({
      kind: "approved-domain",
      matchKey: domain,
      fixtureId: `${M4_FIXTURE_IDS.approvedDomain}.${index + 1}`,
      status: "active",
      expiresAt,
    });
  }
  for (const [index, app] of KNOWN_APPS.entries()) {
    await upsertRef({
      kind: "app",
      matchKey: app.appNameNormalized,
      fixtureId: index === 0 ? M4_FIXTURE_IDS.knownApp : `${M4_FIXTURE_IDS.knownApp}.${index + 1}`,
      appNameDisplay: app.appNameDisplay,
      publisher: app.publisher,
      platform: app.platform,
      packageId: app.packageId,
      storeUrl: app.storeUrl,
      status: "active",
      expiresAt,
    });
  }
  for (const [index, pkg] of APP_WARNING_PACKAGES.entries()) {
    await upsertRef({
      kind: "app-warning",
      matchKey: pkg,
      fixtureId: index === 0 ? M4_FIXTURE_IDS.warnedPackage : `${M4_FIXTURE_IDS.warnedPackage}.${index + 1}`,
      status: "active",
      expiresAt,
    });
  }
  for (const campaign of CAMPAIGN_FIXTURES) {
    await campaigns.updateOne(
      { campaignId: campaign.campaignId },
      {
        $set: {
          campaignId: campaign.campaignId,
          beneficiaryKey: campaign.beneficiaryAlias.toLowerCase(),
          paymentHmac: hmac(campaign.paymentNumber),
          story: campaign.story,
          sharedCollector: campaign.sharedCollector,
          reviewState: "approved",
        },
      },
      { upsert: true },
    );
  }

  await refs.createIndex({ kind: 1, matchKey: 1, status: 1 });
  await campaigns.createIndex({ campaignId: 1 }, { unique: true });
  await campaigns.createIndex({ paymentHmac: 1, reviewState: 1 });

  console.log(
    `Seeded fictional demo data into "${dbName}": ${NEWS_REFERENCES.length} news, ` +
      `${CAMPAIGN_FIXTURES.length} campaigns, ${KNOWN_APPS.length} apps, link lists.`,
  );
  await client.close();
}

main().catch((err) => {
  console.error("Seed failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
