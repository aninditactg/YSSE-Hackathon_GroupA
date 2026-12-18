import { REFERENCE_DATE } from "../rules/scoring";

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

export type NewsFinding = "supported" | "contradicted" | "mixed";

export interface NewsFixture {
  id: string;
  claim: string;
  finding: NewsFinding;
  publisher: string;
  evidenceUrl: string;
  /** Qualifier. A verdict requires a compatible date when supplied. */
  effectiveDate?: string;
  place?: string;
  reviewedAt: string;
}

export const NEWS_FIXTURES: NewsFixture[] = [
  {
    id: "demo-news-metro",
    claim: "Metro rail services in Dhaka will stop completely from Monday",
    finding: "contradicted",
    publisher: "Demo Fact Desk (fictional)",
    evidenceUrl: "https://example.com/fact-checks/metro-monday",
    place: "Dhaka",
    reviewedAt: "2026-12-18",
  },
  {
    id: "demo-news-university",
    claim: "Dhaka University will remain closed on 8 July due to flooding",
    finding: "supported",
    publisher: "Demo University Notice (fictional)",
    evidenceUrl: "https://example.com/notices/university-8-july",
    effectiveDate: "2026-07-08",
    place: "Dhaka",
    reviewedAt: "2026-12-18",
  },
  {
    id: "demo-news-busfare-a",
    claim: "The bus fare in Dhaka is 20 taka on every route",
    finding: "supported",
    publisher: "Demo Transport Post (fictional)",
    evidenceUrl: "https://example.com/news/bus-fare-route",
    place: "Dhaka",
    reviewedAt: "2026-12-18",
  },
  {
    id: "demo-news-busfare-b",
    claim: "The bus fare in Dhaka is 20 taka on every route",
    finding: "contradicted",
    publisher: "Demo City Watch (fictional)",
    evidenceUrl: "https://example.com/news/bus-fare-city-watch",
    place: "Dhaka",
    reviewedAt: "2026-12-18",
  },
];

export interface SocialDirectoryFixture {
  platform: string;
  organizationNormalized: string;
  organizationDisplay: string;
  expectedHandle: string;
}

export const SOCIAL_DIRECTORY: SocialDirectoryFixture[] = [
  {
    platform: "facebook",
    organizationNormalized: "campusaid",
    organizationDisplay: "CampusAid",
    expectedHandle: "@CampusAid",
  },
  {
    platform: "instagram",
    organizationNormalized: "campusaid",
    organizationDisplay: "CampusAid",
    expectedHandle: "@campusaid.official",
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

export const FIXTURE_COUNTS = {
  campaigns: CAMPAIGN_FIXTURES.length,
  newsReferences: NEWS_FIXTURES.length,
  socialDirectory: SOCIAL_DIRECTORY.length,
  linkWarnings: LINK_WARNING_HOSTS.length,
  knownApps: KNOWN_APPS.length,
  referenceDate: REFERENCE_DATE_LABEL,
};
