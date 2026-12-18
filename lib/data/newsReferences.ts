import { normalizeText } from "../rules/text";
import type { NewsFinding } from "../rules/news";

/**
 * M2 demo dataset (SRS §04/§10, module spec §10): fictional reviewed news
 * references. EVERY record is demonstration data — publishers are fictional,
 * evidence URLs use example.com, and nothing here is a real citation.
 * Reviewed/reference date: 2026-12-18. One record is intentionally expired.
 */

export type NewsLanguage = "en" | "bn" | "banglish";

export interface NewsReferenceRecord {
  id: string;
  claim: string;
  finding: NewsFinding;
  publisher: string;
  evidenceUrl: string;
  effectiveDate?: string;
  place?: string;
  subject: string;
  category: string;
  language: NewsLanguage;
  keywords: string[];
  explanation: string;
  reviewerId: string;
  status: "active" | "expired";
  reviewedAt: string;
  /** ISO date. Records at/past expiry are excluded from matching. */
  expiresAt: string;
  version: number;
}

const ACTIVE_EXPIRY = "2027-12-18";

type Draft = Omit<NewsReferenceRecord, "reviewerId" | "status" | "reviewedAt" | "expiresAt" | "version"> &
  Partial<Pick<NewsReferenceRecord, "reviewerId" | "status" | "reviewedAt" | "expiresAt" | "version">>;

function ref(draft: Draft): NewsReferenceRecord {
  return {
    reviewerId: "demo-reviewer",
    status: "active",
    reviewedAt: "2026-12-18",
    expiresAt: ACTIVE_EXPIRY,
    version: 1,
    ...draft,
  };
}

export const NEWS_REFERENCES: NewsReferenceRecord[] = [
  // --- Original SRS demo records (acceptance T02) ---
  ref({
    id: "demo-news-metro",
    claim: "Metro rail services in Dhaka will stop completely from Monday",
    finding: "contradicted",
    publisher: "Demo Fact Desk (fictional)",
    evidenceUrl: "https://example.com/fact-checks/metro-monday",
    place: "Dhaka",
    subject: "Metro rail",
    category: "public-services",
    language: "en",
    keywords: ["metro", "rail", "dhaka", "monday"],
    explanation: "The transport authority notice says metro services continue on the normal schedule from Monday.",
  }),
  ref({
    id: "demo-news-university",
    claim: "Dhaka University will remain closed on 8 July due to flooding",
    finding: "supported",
    publisher: "Demo University Notice (fictional)",
    evidenceUrl: "https://example.com/notices/university-8-july",
    effectiveDate: "2026-07-08",
    place: "Dhaka",
    subject: "Dhaka University",
    category: "university-notices",
    language: "en",
    keywords: ["dhaka", "university", "closed", "8", "july", "flooding"],
    explanation: "The university notice confirms closure on 8 July because of flooding. It does not cover 9 July.",
  }),
  ref({
    id: "demo-news-busfare-a",
    claim: "The bus fare in Dhaka is 20 taka on every route",
    finding: "supported",
    publisher: "Demo Transport Post (fictional)",
    evidenceUrl: "https://example.com/news/bus-fare-route",
    place: "Dhaka",
    subject: "Bus fare",
    category: "public-services",
    language: "en",
    keywords: ["bus", "fare", "dhaka", "20", "taka"],
    explanation: "A route notice lists a flat 20 taka fare on this route group.",
  }),
  ref({
    id: "demo-news-busfare-b",
    claim: "The bus fare in Dhaka is 20 taka on every route",
    finding: "contradicted",
    publisher: "Demo City Watch (fictional)",
    evidenceUrl: "https://example.com/news/bus-fare-city-watch",
    place: "Dhaka",
    subject: "Bus fare",
    category: "public-services",
    language: "en",
    keywords: ["bus", "fare", "dhaka", "20", "taka"],
    explanation: "The city transport office says fares vary by distance and are not flat-rate on every route.",
  }),

  // --- Education & university notices ---
  ref({
    id: "demo-news-exams-bn",
    claim: "বিশ্ববিদ্যালয়ের সব পরীক্ষা অনির্দিষ্টকালের জন্য বন্ধ ঘোষণা করা হয়েছে",
    finding: "contradicted",
    publisher: "Demo University Notice (fictional)",
    evidenceUrl: "https://example.com/notices/exams-postponed",
    subject: "বিশ্ববিদ্যালয় পরীক্ষা",
    category: "university-notices",
    language: "bn",
    keywords: ["বিশ্ববিদ্যালয়", "পরীক্ষা", "বন্ধ"],
    explanation: "The official notice postpones examinations by one week only; it does not cancel them indefinitely.",
  }),
  ref({
    id: "demo-news-library",
    claim: "Dhaka University library will remain open until midnight during exam week",
    finding: "supported",
    publisher: "Demo University Notice (fictional)",
    evidenceUrl: "https://example.com/notices/library-midnight",
    place: "Dhaka",
    subject: "Dhaka University library",
    category: "university-notices",
    language: "en",
    keywords: ["library", "midnight", "exam", "week"],
    explanation: "The library notice confirms midnight closing during exam week.",
  }),
  ref({
    id: "demo-news-admission-cancelled",
    claim: "Dhaka University has cancelled all admissions for this year",
    finding: "contradicted",
    publisher: "Demo Education Desk (fictional)",
    evidenceUrl: "https://example.com/news/admission-not-cancelled",
    place: "Dhaka",
    subject: "Admissions",
    category: "education",
    language: "en",
    keywords: ["admissions", "cancelled", "university"],
    explanation: "The admission circular remains in effect; no cancellation notice has been issued.",
  }),
  ref({
    id: "demo-news-primary-reopen",
    claim: "Primary schools will reopen after the winter holidays on 4 January",
    finding: "supported",
    publisher: "Demo Education Desk (fictional)",
    evidenceUrl: "https://example.com/news/primary-reopen",
    effectiveDate: "2027-01-04",
    subject: "Primary schools",
    category: "education",
    language: "en",
    keywords: ["primary", "schools", "reopen", "winter"],
    explanation: "The academic calendar confirms reopening on 4 January after winter holidays.",
  }),
  ref({
    id: "demo-news-textbooks",
    claim: "New textbooks will be distributed to all madrasas before the new session",
    finding: "mixed",
    publisher: "Demo Education Desk (fictional)",
    evidenceUrl: "https://example.com/news/textbooks-mixed",
    subject: "Textbooks",
    category: "education",
    language: "en",
    keywords: ["textbooks", "madrasas", "new", "session"],
    explanation: "Distribution has started in some districts, but the education board has not confirmed completion everywhere.",
  }),

  // --- Scholarship announcements ---
  ref({
    id: "demo-news-scholarship-close",
    claim: "The CampusAid scholarship application closes on 15 January",
    finding: "supported",
    publisher: "Demo CampusAid Notice (fictional)",
    evidenceUrl: "https://example.com/notices/scholarship-close",
    effectiveDate: "2026-01-15",
    subject: "CampusAid scholarship",
    category: "scholarships",
    language: "en",
    keywords: ["campusaid", "scholarship", "application", "closes"],
    explanation: "The scholarship notice confirms the application deadline of 15 January.",
  }),
  ref({
    id: "demo-news-scholarship-money",
    claim: "All students will receive the scholarship money today through mobile banking",
    finding: "contradicted",
    publisher: "Demo Fact Desk (fictional)",
    evidenceUrl: "https://example.com/fact-checks/scholarship-money",
    subject: "Scholarship payment",
    category: "scholarships",
    language: "en",
    keywords: ["scholarship", "money", "today", "mobile", "banking"],
    explanation: "Payments are made in batches after verification; there is no payment for all students today.",
  }),
  ref({
    id: "demo-news-admission-date-banglish",
    claim: "Admission er last date 30 December, abedon portal theke korte hobe",
    finding: "supported",
    publisher: "Demo Education Desk (fictional)",
    evidenceUrl: "https://example.com/notices/admission-last-date",
    effectiveDate: "2026-12-30",
    subject: "Admission",
    category: "education",
    language: "banglish",
    keywords: ["admission", "last", "date", "30", "december", "portal"],
    explanation: "The admission circular confirms 30 December as the last application date through the portal.",
  }),

  // --- Employment ---
  ref({
    id: "demo-news-bcs-result",
    claim: "The public service commission published the BCS preliminary result on 10 December",
    finding: "supported",
    publisher: "Demo Employment Desk (fictional)",
    evidenceUrl: "https://example.com/news/bcs-result",
    effectiveDate: "2026-12-10",
    subject: "BCS preliminary result",
    category: "employment",
    language: "en",
    keywords: ["bcs", "preliminary", "result", "10", "december"],
    explanation: "The commission notice confirms the result was published on 10 December.",
  }),
  ref({
    id: "demo-news-teacher-hiring",
    claim: "The government will hire 50000 teachers this year",
    finding: "mixed",
    publisher: "Demo Employment Desk (fictional)",
    evidenceUrl: "https://example.com/news/teacher-hiring",
    subject: "Teacher hiring",
    category: "employment",
    language: "en",
    keywords: ["teachers", "hire", "50000", "government"],
    explanation: "A recruitment plan exists, but the final approved number and timeline have not been published.",
  }),
  ref({
    id: "demo-news-abroad-job",
    claim: "An agency is hiring workers abroad without passport or interview",
    finding: "contradicted",
    publisher: "Demo Fact Desk (fictional)",
    evidenceUrl: "https://example.com/fact-checks/abroad-job-rumor",
    subject: "Overseas employment",
    category: "employment",
    language: "en",
    keywords: ["abroad", "hiring", "passport", "interview"],
    explanation: "Overseas employment requires a passport and official processing; offers without them are a known fraud pattern.",
  }),

  // --- Public services ---
  ref({
    id: "demo-news-passport-office",
    claim: "The passport office in Agargaon will remain closed on public holidays",
    finding: "supported",
    publisher: "Demo Public Service Notice (fictional)",
    evidenceUrl: "https://example.com/notices/passport-holidays",
    place: "Dhaka",
    subject: "Passport office",
    category: "public-services",
    language: "en",
    keywords: ["passport", "agargaon", "closed", "holidays"],
    explanation: "The office notice confirms closure on public holidays, as with other government offices.",
  }),
  ref({
    id: "demo-news-train-tickets",
    claim: "Train tickets for the holiday will be sold only online this year",
    finding: "mixed",
    publisher: "Demo Transport Post (fictional)",
    evidenceUrl: "https://example.com/news/train-tickets-online",
    subject: "Train tickets",
    category: "public-services",
    language: "en",
    keywords: ["train", "tickets", "holiday", "online"],
    explanation: "Most holiday tickets are online, but station counters still sell a limited quota.",
  }),
  ref({
    id: "demo-news-metro-bn",
    claim: "মেট্রোরেল ঢাকায় সোমবার থেকে স্বাভাবিকভাবে চলবে",
    finding: "supported",
    publisher: "Demo Fact Desk (fictional)",
    evidenceUrl: "https://example.com/notices/metro-normal",
    place: "ঢাকা",
    subject: "মেট্রোরেল",
    category: "public-services",
    language: "bn",
    keywords: ["মেট্রোরেল", "ঢাকা", "সোমবার"],
    explanation: "পরিবহন কর্তৃপক্ষের নোটিশ অনুযায়ী মেট্রোরেল সোমবার থেকে স্বাভাবিক সূচিতে চলবে।",
  }),

  // --- Technology ---
  ref({
    id: "demo-news-nid-app",
    claim: "The new national ID app will delete all old NID records from Monday",
    finding: "contradicted",
    publisher: "Demo Tech Desk (fictional)",
    evidenceUrl: "https://example.com/fact-checks/nid-app-delete",
    subject: "National ID app",
    category: "technology",
    language: "en",
    keywords: ["nid", "app", "delete", "records"],
    explanation: "The registry states records are migrated, not deleted, and old cards remain valid.",
  }),
  ref({
    id: "demo-news-weather-app",
    claim: "The national weather app now supports Bangla language alerts",
    finding: "supported",
    publisher: "Demo Tech Desk (fictional)",
    evidenceUrl: "https://example.com/news/weather-app-bangla",
    subject: "Weather app",
    category: "technology",
    language: "en",
    keywords: ["weather", "app", "bangla", "alerts"],
    explanation: "The app release notes confirm Bangla alerts in the latest version.",
  }),
  ref({
    id: "demo-news-5g",
    claim: "5G service will launch in all districts within three months",
    finding: "mixed",
    publisher: "Demo Tech Desk (fictional)",
    evidenceUrl: "https://example.com/news/5g-launch",
    subject: "5G",
    category: "technology",
    language: "en",
    keywords: ["5g", "launch", "districts", "three", "months"],
    explanation: "Operators confirm launches in major cities first; nationwide coverage within three months is not confirmed.",
  }),

  // --- Financial announcements ---
  ref({
    id: "demo-news-mobile-charges",
    claim: "Mobile banking charges will be removed for all transactions from next month",
    finding: "mixed",
    publisher: "Demo Finance Desk (fictional)",
    evidenceUrl: "https://example.com/news/mobile-charges",
    subject: "Mobile banking charges",
    category: "financial",
    language: "en",
    keywords: ["mobile", "banking", "charges", "removed"],
    explanation: "Some providers waive small-transfer fees, but a blanket removal for all transactions is not confirmed.",
  }),
  ref({
    id: "demo-news-pin-bonus",
    claim: "Send your PIN to receive the Eid bonus from the bank",
    finding: "contradicted",
    publisher: "Demo Fact Desk (fictional)",
    evidenceUrl: "https://example.com/fact-checks/pin-bonus",
    subject: "Bank bonus",
    category: "financial",
    language: "en",
    keywords: ["pin", "bonus", "bank", "send"],
    explanation: "Banks never ask for PINs. This matches a known fraud pattern; never share your PIN.",
  }),
  ref({
    id: "demo-news-wallet-closed",
    claim: "The central bank has closed all mobile wallets for one month",
    finding: "contradicted",
    publisher: "Demo Finance Desk (fictional)",
    evidenceUrl: "https://example.com/news/wallet-not-closed",
    subject: "Mobile wallets",
    category: "financial",
    language: "en",
    keywords: ["central", "bank", "mobile", "wallets", "closed"],
    explanation: "The central bank issued no such closure order; wallet services operate normally.",
  }),
  ref({
    id: "demo-news-savings-rate",
    claim: "The savings interest rate for senior citizens remains unchanged this quarter",
    finding: "supported",
    publisher: "Demo Finance Desk (fictional)",
    evidenceUrl: "https://example.com/news/savings-rate",
    subject: "Savings interest",
    category: "financial",
    language: "en",
    keywords: ["savings", "interest", "senior", "citizens"],
    explanation: "The published rate table confirms the senior citizen savings rate is unchanged this quarter.",
  }),

  // --- Emergency notices ---
  ref({
    id: "demo-news-flood-shelters",
    claim: "Flood shelter centres in Sunamganj will remain open until 20 December",
    finding: "supported",
    publisher: "Demo Emergency Desk (fictional)",
    evidenceUrl: "https://example.com/notices/flood-shelters",
    effectiveDate: "2026-12-20",
    place: "Sunamganj",
    subject: "Flood shelters",
    category: "emergency",
    language: "en",
    keywords: ["flood", "shelter", "sunamganj", "20", "december"],
    explanation: "The district administration notice confirms shelters stay open until 20 December.",
  }),
  ref({
    id: "demo-news-cyclone-rumor",
    claim: "A cyclone will hit Chattogram tonight with no warning signs",
    finding: "contradicted",
    publisher: "Demo Emergency Desk (fictional)",
    evidenceUrl: "https://example.com/fact-checks/cyclone-rumor",
    place: "Chattogram",
    subject: "Cyclone",
    category: "emergency",
    language: "en",
    keywords: ["cyclone", "chattogram", "tonight"],
    explanation: "The weather office reports no cyclone signal for tonight and advises checking official forecasts.",
  }),
  ref({
    id: "demo-news-flood-bn",
    claim: "বন্যা আশ্রয় কেন্দ্রগুলো আগামী সপ্তাহ পর্যন্ত খোলা থাকবে",
    finding: "supported",
    publisher: "Demo Emergency Desk (fictional)",
    evidenceUrl: "https://example.com/notices/flood-centres-bn",
    place: "সুনামগঞ্জ",
    subject: "বন্যা আশ্রয় কেন্দ্র",
    category: "emergency",
    language: "bn",
    keywords: ["বন্যা", "আশ্রয়", "কেন্দ্র", "খোলা"],
    explanation: "জেলা প্রশাসনের নোটিশে আশ্রয় কেন্দ্রগুলো আগামী সপ্তাহ পর্যন্ত খোলা রাখার কথা বলা হয়েছে।",
  }),

  // --- Social media rumors ---
  ref({
    id: "demo-news-free-phones",
    claim: "A celebrity announced free smartphones for everyone who shares the post",
    finding: "contradicted",
    publisher: "Demo Fact Desk (fictional)",
    evidenceUrl: "https://example.com/fact-checks/free-phones",
    subject: "Free smartphone rumor",
    category: "social-rumors",
    language: "en",
    keywords: ["celebrity", "free", "smartphones", "shares"],
    explanation: "No such announcement exists; share-to-win posts are a common engagement scam pattern.",
  }),
  ref({
    id: "demo-news-result-link-banglish",
    claim: "Result kalkei sobar age ekhane paben, link e click korun",
    finding: "contradicted",
    publisher: "Demo Fact Desk (fictional)",
    evidenceUrl: "https://example.com/fact-checks/result-link",
    subject: "Exam result",
    category: "social-rumors",
    language: "banglish",
    keywords: ["result", "kalkei", "link", "click"],
    explanation: "Results are published only on the official board site; early-result links are a phishing pattern.",
  }),
  ref({
    id: "demo-news-govt-exam-bn",
    claim: "সরকারি চাকরির লিখিত পরীক্ষা আগামী মাসে অনুষ্ঠিত হবে",
    finding: "mixed",
    publisher: "Demo Employment Desk (fictional)",
    evidenceUrl: "https://example.com/news/govt-exam-bn",
    subject: "সরকারি চাকরির পরীক্ষা",
    category: "employment",
    language: "bn",
    keywords: ["সরকারি", "চাকরি", "লিখিত", "পরীক্ষা"],
    explanation: "পরীক্ষার প্রক্রিয়া চলমান, তবে নির্দিষ্ট তারিখ এখনো আনুষ্ঠানিকভাবে ঘোষণা হয়নি।",
  }),
  ref({
    id: "demo-news-train-banglish",
    claim: "Train er ticket online ei pawa jabe, counter theke na",
    finding: "mixed",
    publisher: "Demo Transport Post (fictional)",
    evidenceUrl: "https://example.com/news/train-ticket-banglish",
    subject: "Train ticket",
    category: "public-services",
    language: "banglish",
    keywords: ["train", "ticket", "online", "counter"],
    explanation: "Besirbhag ticket online, tobe counter thekeo seemito quota pawa jay.",
  }),

  // --- Expired record (must be excluded from findings) ---
  ref({
    id: "demo-news-sports-expired",
    claim: "The district sports tournament will be held on 5 June",
    finding: "supported",
    publisher: "Demo Sports Desk (fictional)",
    evidenceUrl: "https://example.com/notices/sports-tournament",
    effectiveDate: "2026-06-05",
    subject: "Sports tournament",
    category: "education",
    language: "en",
    keywords: ["district", "sports", "tournament", "june"],
    explanation: "This notice was valid for the June tournament and has now expired.",
    status: "expired",
    expiresAt: "2026-06-30",
  }),
];

/**
 * Idempotent seed key (test #15): the seed script upserts by
 * (kind="news", matchKey). Same record -> same key, every run.
 */
export function newsSeedMatchKey(record: Pick<NewsReferenceRecord, "claim">): string {
  return normalizeText(record.claim);
}

export interface NewsSample {
  label: string;
  claim: string;
  publicationDate?: string;
}

/** One-click examples for the "Try an Example" button (module spec §10). */
export const NEWS_SAMPLES: NewsSample[] = [
  {
    label: "Contradicted (English)",
    claim: "Metro rail services in Dhaka will stop completely from Monday",
  },
  {
    label: "Supported (English)",
    claim: "The CampusAid scholarship application closes on 15 January",
    publicationDate: "2026-01-15",
  },
  {
    label: "Unverified — changed date",
    claim: "Dhaka University will remain closed on 9 July due to flooding",
  },
  {
    label: "Conflicting sources",
    claim: "The bus fare in Dhaka is 20 taka on every route",
  },
  {
    label: "Supported (বাংলা)",
    claim: "মেট্রোরেল ঢাকায় সোমবার থেকে স্বাভাবিকভাবে চলবে",
  },
  {
    label: "Supported (Banglish, বাংলা digits)",
    claim: "Admission er last date ৩০ December, abedon portal theke korte hobe",
  },
];
