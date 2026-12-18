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
  NEWS_FIXTURES,
  PROTECTED_BRANDS,
  SOCIAL_DIRECTORY,
} from "../lib/data/fixtures";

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

  for (const ref of NEWS_FIXTURES) {
    await upsertRef({
      kind: "news",
      matchKey: ref.claim.toLowerCase(),
      claim: ref.claim,
      finding: ref.finding,
      context: ref.publisher,
      evidenceUrl: ref.evidenceUrl,
      effectiveDate: ref.effectiveDate,
      place: ref.place,
      reviewerId: "demo-reviewer",
      status: "active",
      reviewedAt: new Date(ref.reviewedAt),
      expiresAt,
    });
  }
  for (const entry of SOCIAL_DIRECTORY) {
    await upsertRef({
      kind: "social-directory",
      matchKey: `${entry.platform}:${entry.organizationNormalized}`,
      expectedHandle: entry.expectedHandle,
      context: entry.organizationDisplay,
      reviewerId: "demo-reviewer",
      status: "active",
      reviewedAt: new Date(),
      expiresAt,
    });
  }
  for (const host of LINK_WARNING_HOSTS) {
    await upsertRef({ kind: "link-warning", matchKey: host, status: "active", expiresAt });
  }
  for (const host of LINK_SHORTENERS) {
    await upsertRef({ kind: "link-shortener", matchKey: host, status: "active", expiresAt });
  }
  for (const brand of PROTECTED_BRANDS) {
    await upsertRef({
      kind: "brand",
      matchKey: brand.label,
      protectedDomain: brand.domain,
      status: "active",
      expiresAt,
    });
  }
  for (const domain of APPROVED_DOMAINS) {
    await upsertRef({ kind: "approved-domain", matchKey: domain, status: "active", expiresAt });
  }
  for (const app of KNOWN_APPS) {
    await upsertRef({
      kind: "app",
      matchKey: app.appNameNormalized,
      appNameDisplay: app.appNameDisplay,
      publisher: app.publisher,
      platform: app.platform,
      packageId: app.packageId,
      storeUrl: app.storeUrl,
      status: "active",
      expiresAt,
    });
  }
  for (const pkg of APP_WARNING_PACKAGES) {
    await upsertRef({ kind: "app-warning", matchKey: pkg, status: "active", expiresAt });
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
    `Seeded fictional demo data into "${dbName}": ${NEWS_FIXTURES.length} news, ` +
      `${CAMPAIGN_FIXTURES.length} campaigns, ${KNOWN_APPS.length} apps, link lists.`,
  );
  await client.close();
}

main().catch((err) => {
  console.error("Seed failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
