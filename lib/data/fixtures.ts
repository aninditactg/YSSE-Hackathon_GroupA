import { REFERENCE_DATE } from "../rules/scoring";
import { NEWS_REFERENCES } from "./newsReferences";

/**
 * Fictional demo fixtures (SRS §01.3, §13). Small curated dataset — its size
 * and date are shown to judges on the home page. Payment numbers here are
 * fictional; repositories store/compare only a keyed HMAC digest of them.
 */

export const REFERENCE_DATE_LABEL = REFERENCE_DATE;

export const RAFI_STORY =
  "My father is seriously ill and needs urgent surgery at a Dhaka hospital. " +
  "Our family cannot afford the treatment cost. Please help us with any amount " +
  "through mobile banking. Your small donation can save a life today.";

export interface CampaignFixture {
  campaignId: string;
  beneficiaryAlias: string;
  /** Fictional demo number. Never returned by the API (digest only). */
  paymentNumber: string;
  story: string;
  sharedCollector: boolean;
}

export const CAMPAIGN_FIXTURES: CampaignFixture[] = [
  {
    campaignId: "demo-camp-rafi",
    beneficiaryAlias: "Rafi",
    paymentNumber: "01712345678",
    story: RAFI_STORY,
    sharedCollector: false,
  },
  {
    campaignId: "demo-camp-tanvir",
    beneficiaryAlias: "Tanvir",
    paymentNumber: "01712345678",
    story:
      "My younger sister needs emergency heart treatment this month in Chattogram. " +
      "Our family has already spent our savings on tests and medicines. Any help " +
      "through mobile banking will be used only for her treatment and medicines.",
    sharedCollector: false,
  },
  {
    campaignId: "demo-camp-collector-a",
    beneficiaryAlias: "Community Collector A",
    paymentNumber: "01812345678",
    story:
      "A community collection account managed by a registered neighbourhood " +
      "collectors group for several verified local families in Barishal this winter.",
    sharedCollector: true,
  },
  {
    campaignId: "demo-camp-collector-b",
    beneficiaryAlias: "Community Collector B",
    paymentNumber: "01812345678",
    story:
      "A community collection account managed by a registered neighbourhood " +
      "collectors group for several verified local families in Barishal this winter.",
    sharedCollector: true,
  },
  {
    campaignId: "demo-camp-clean",
    beneficiaryAlias: "Sabrina",
    paymentNumber: "01912345678",
    story:
      "I am raising funds for my mother's cataract operation at a district " +
      "hospital clinic next month. The estimate is attached with the appeal by " +
      "our local mosque committee office for anyone who wants to verify it.",
    sharedCollector: false,
  },
];

/** Back-compat alias: the M2 dataset now lives in newsReferences.ts (33 records). */
export const NEWS_FIXTURES = NEWS_REFERENCES;

export interface SocialDirectoryFixture {
  platform: string;
  organizationNormalized: string;
  organizationDisplay: string;
  expectedHandle: string;
  kind: "social-directory";
  matchKey: string;
  context: string;
  reviewerId: string;
  status: "active" | "inactive" | "expired";
  reviewedAt: string;
  expiresAt?: string | null;
  version: number;
}

export const SOCIAL_DIRECTORY: SocialDirectoryFixture[] = [
  {
    platform: "facebook",
    organizationNormalized: "campusaid",
    organizationDisplay: "CampusAid (fictional demo organization)",
    expectedHandle: "@CampusAid",
    kind: "social-directory",
    matchKey: "facebook:campusaid",
    context: "CampusAid (fictional demo organization)",
    reviewerId: "demo-reviewer",
    status: "active",
    reviewedAt: "2026-12-18",
    expiresAt: "2027-12-31",
    version: 1,
  },
  {
    platform: "instagram",
    organizationNormalized: "campusaid",
    organizationDisplay: "CampusAid (fictional demo organization)",
    expectedHandle: "@campusaid.official",
    kind: "social-directory",
    matchKey: "instagram:campusaid",
    context: "CampusAid (fictional demo organization)",
    reviewerId: "demo-reviewer",
    status: "active",
    reviewedAt: "2026-12-18",
    expiresAt: "2027-12-31",
    version: 1,
  },
  {
    platform: "x",
    organizationNormalized: "careerbridge",
    organizationDisplay: "CareerBridge (fictional demo organization)",
    expectedHandle: "@CareerBridge",
    kind: "social-directory",
    matchKey: "x:careerbridge",
    context: "CareerBridge (fictional demo organization)",
    reviewerId: "demo-reviewer",
    status: "active",
    reviewedAt: "2026-12-18",
    expiresAt: "2027-12-31",
    version: 1,
  },
];

export const TEST_SOCIAL_DIRECTORY_FIXTURES: SocialDirectoryFixture[] = [
  {
    platform: "facebook",
    organizationNormalized: "expiredaid",
    organizationDisplay: "ExpiredAid (fictional demo organization)",
    expectedHandle: "@ExpiredAid",
    kind: "social-directory",
    matchKey: "facebook:expiredaid",
    context: "ExpiredAid (fictional demo organization)",
    reviewerId: "demo-reviewer",
    status: "active",
    reviewedAt: "2026-12-01",
    expiresAt: "2026-12-19",
    version: 1,
  },
  {
    platform: "facebook",
    organizationNormalized: "inactiveaid",
    organizationDisplay: "InactiveAid (fictional demo organization)",
    expectedHandle: "@InactiveAid",
    kind: "social-directory",
    matchKey: "facebook:inactiveaid",
    context: "InactiveAid (fictional demo organization)",
    reviewerId: "demo-reviewer",
    status: "inactive",
    reviewedAt: "2026-12-18",
    expiresAt: "2099-12-31",
    version: 1,
  },
  {
    platform: "facebook",
    organizationNormalized: "nullaid",
    organizationDisplay: "NullExpiryAid (fictional demo organization)",
    expectedHandle: "@NullExpiryAid",
    kind: "social-directory",
    matchKey: "facebook:nullaid",
    context: "NullExpiryAid (fictional demo organization)",
    reviewerId: "demo-reviewer",
    status: "active",
    reviewedAt: "2026-12-18",
    expiresAt: null,
    version: 1,
  },
  {
    platform: "facebook",
    organizationNormalized: "absentaid",
    organizationDisplay: "AbsentExpiryAid (fictional demo organization)",
    expectedHandle: "@AbsentExpiryAid",
    kind: "social-directory",
    matchKey: "facebook:absentaid",
    context: "AbsentExpiryAid (fictional demo organization)",
    reviewerId: "demo-reviewer",
    status: "active",
    reviewedAt: "2026-12-18",
    version: 1,
  },
];

export const LINK_WARNING_HOSTS = ["offer.example"];

export const LINK_SHORTENERS = ["bit.ly", "tinyurl.com", "cutt.ly", "s.id"];

export interface ProtectedBrand {
  label: string;
  domain: string;
}

export const PROTECTED_BRANDS: ProtectedBrand[] = [
  { label: "bkash", domain: "bkash.com" },
  { label: "nagad", domain: "nagad.com.bd" },
  { label: "facebook", domain: "facebook.com" },
];

export const APPROVED_DOMAINS = [
  "bkash.com",
  "nagad.com.bd",
  "facebook.com",
  "youtube.com",
  "google.com",
  "example.com",
];

export interface AppFixture {
  appNameNormalized: string;
  appNameDisplay: string;
  publisher: string;
  platform: string;
  packageId: string;
  storeUrl: string;
}

export const KNOWN_APPS: AppFixture[] = [
  {
    appNameNormalized: "campusaid",
    appNameDisplay: "CampusAid",
    publisher: "CampusAid Official",
    platform: "android",
    packageId: "com.campusaid.official",
    storeUrl: "https://example.com/store/campusaid",
  },
  {
    appNameNormalized: "safepay wallet",
    appNameDisplay: "SafePay Wallet",
    publisher: "SafePay Ltd",
    platform: "android",
    packageId: "com.safepay.wallet",
    storeUrl: "https://example.com/store/safepay",
  },
];

/** Reviewed package warnings (A4, 70 pts). Fictional package IDs. */
export const APP_WARNING_PACKAGES = ["com.example.fakewallet"];

/**
 * Stable M4 fixture IDs used in the seed documents, PR notes and tests.
 * All values are fictional demo records — no real hosts, apps or people.
 */
export const M4_FIXTURE_IDS = {
  linkWarning: "M4-LINK-01", // offer.example — L1 (70)
  linkShortener: "M4-LINK-02", // bit.ly, tinyurl.com, cutt.ly, s.id — L3 (10)
  protectedBrand: "M4-LINK-03", // bkash / nagad / facebook — L2 (25)
  approvedDomain: "M4-LINK-04", // bkash.com etc. — reviewed, no points
  knownApp: "M4-APP-01", // CampusAid — reviewed listing
  mismatchedApp: "M4-APP-02", // different publisher + package (A1 + A2 = 60)
  warnedPackage: "M4-APP-03", // com.example.fakewallet — A4 (70)
} as const;

/** The mismatched-listing demo case (T05), kept beside the other M4 fixtures. */
export const APP_MISMATCH_EXAMPLE = {
  fixtureId: M4_FIXTURE_IDS.mismatchedApp,
  appName: "CampusAid",
  claimedPublisher: "CampusAid Help Desk",
  platform: "android",
  installSource: "external-file",
  packageId: "com.campusaid.help",
  unsolicitedExternalInstall: true,
  remoteControlRequest: false,
} as const;

export const FIXTURE_COUNTS = {
  campaigns: CAMPAIGN_FIXTURES.length,
  newsReferences: NEWS_FIXTURES.length,
  socialDirectory: SOCIAL_DIRECTORY.length,
  linkWarnings: LINK_WARNING_HOSTS.length,
  knownApps: KNOWN_APPS.length,
  referenceDate: REFERENCE_DATE_LABEL,
};
