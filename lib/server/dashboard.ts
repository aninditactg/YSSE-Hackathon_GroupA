import "server-only";

import { getDb, isMongoConfigured } from "./mongodb";
import { FIXTURE_COUNTS } from "../data/fixtures";
import { DependencyUnavailableError } from "./errors";
import { cache } from "react";

/**
 * Detectify — M5 Dashboard Summary
 * Server-side public reference statistics.
 * Only aggregated counts and review dates are returned.
 */

export interface DashboardSummary {
  campaigns: number;
  newsReferences: number;
  socialDirectory: number;
  linkWarnings: number;
  knownApps: number;
  referenceDate: string | null;
  dataSource: "mongodb" | "fixtures";
}

// Demo statistics when MongoDB is not configured
function getFixtureSummary(): DashboardSummary {
  return {
    campaigns: FIXTURE_COUNTS.campaigns,
    newsReferences: FIXTURE_COUNTS.newsReferences,
    socialDirectory: FIXTURE_COUNTS.socialDirectory,
    linkWarnings: FIXTURE_COUNTS.linkWarnings,
    knownApps: FIXTURE_COUNTS.knownApps,
    referenceDate: FIXTURE_COUNTS.referenceDate,
    dataSource: "fixtures",
  };
}

// Retrieve public dashboard statistics
async function loadDashboardSummary(): Promise<DashboardSummary> {

  // Use fictional demo data when MongoDB is absent
  if (!process.env.MONGODB_URI && !process.env.MONGODB_DB) {
    return getFixtureSummary();
  }

  // Reject incomplete database configuration
  if (!isMongoConfigured()) {
    throw new DependencyUnavailableError(
      "Dashboard database configuration is incomplete."
    );
  }

  try {

    const db = await getDb();

    const campaigns = db.collection("campaigns");
    const references = db.collection("references");

    // Execute independent database queries concurrently
    const [
      campaignCount,
      newsCount,
      socialCount,
      linkWarningCount,
      appCount,
      latestReference,
      latestCampaign,
    ] = await Promise.all([

      // Approved donation campaigns
      campaigns.countDocuments({
        reviewState: "approved",
      }),

      // News reference records
      references.countDocuments({
        kind: "news",
      }),

      // Social directory records
      references.countDocuments({
        kind: "social-directory",
        status: "active",
      }),

      // Known suspicious link hosts
      references.countDocuments({
        kind: "link-warning",
        status: "active",
      }),

      // Known application records
      references.countDocuments({
        kind: "app",
        status: "active",
      }),

      // Latest available reference review date
      references.findOne(
        {
          reviewedAt: { $type: "date" },
        },
        {
          projection: {
            _id: 0,
            reviewedAt: 1,
          },
          sort: {
            reviewedAt: -1,
          },
        }
      ),

      // Latest approved campaign review date
      campaigns.findOne(
        {
          reviewState: "approved",
          reviewedAt: { $type: "date" },
        },
        {
          projection: {
            _id: 0,
            reviewedAt: 1,
          },
          sort: {
            reviewedAt: -1,
          },
        }
      ),
    ]);

    // Collect valid review dates
    const reviewDates = [
      latestReference?.reviewedAt,
      latestCampaign?.reviewedAt,
    ].filter(
      (date): date is Date =>
        date instanceof Date &&
        !Number.isNaN(date.getTime())
    );

    // Determine the most recent review date
    const latestDate =
      reviewDates.length > 0
        ? new Date(
            Math.max(
              ...reviewDates.map((date) =>
                date.getTime()
              )
            )
          )
            .toISOString()
            .split("T")[0]
        : null;

    // Return only public summary information
    return {
      campaigns: campaignCount,
      newsReferences: newsCount,
      socialDirectory: socialCount,
      linkWarnings: linkWarningCount,
      knownApps: appCount,
      referenceDate: latestDate,
      dataSource: "mongodb",
    };

  } catch {
    // Avoid exposing database credentials or raw records
    throw new DependencyUnavailableError(
      "Dashboard statistics are temporarily unavailable."
    );
  }
}
export const getDashboardSummary = cache(loadDashboardSummary);
