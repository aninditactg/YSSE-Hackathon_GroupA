import { convertBengaliDigits } from "../rules/text";

/**
 * Real live-news search for a claim (module M2 enhancement).
 *
 * Uses the public Google News RSS search feed - no API key required - so the
 * result list is REAL coverage, not generated text. These items are NOT
 * reviewed by Detectify: they never change the verdict or the risk score and
 * are clearly labelled in the UI. Only this fixed feed host is fetched;
 * user-submitted URLs are never requested.
 *
 * A keyed news API (e.g. NewsAPI) can replace the feed later without changing
 * the route contract: implement the same fetchLiveNews signature.
 */

export interface LiveNewsItem {
  title: string;
  link: string;
  source: string;
  publishedAt?: string;
}

export type LiveNewsStatus = "ok" | "unavailable";

export interface LiveNewsResult {
  status: LiveNewsStatus;
  query: string;
  items: LiveNewsItem[];
  note: string;
}

const STOPWORDS = new Set([
  "the", "a", "an", "is", "are", "was", "were", "will", "be", "been", "to",
  "of", "in", "on", "for", "and", "or", "not", "no", "from", "by", "at",
  "this", "that", "with", "as", "has", "have", "had", "it", "its", "all",
  "every", "due", "after", "before", "remain", "remains", "said", "says",
  "ei", "er", "ta", "hobe", "hoy", "kore", "chilo", "ache", "keno", "kobe",
]);

/** Build a short search query from the claim: key tokens, no stopwords. */
export function buildSearchQuery(claim: string): string {
  const tokens = convertBengaliDigits(claim.normalize("NFC"))
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .filter((t) => !STOPWORDS.has(t));
  const unique = [...new Set(tokens)];
  // Numbers and names matter most; keep their original order, max 8 tokens.
  return unique.slice(0, 8).join(" ");
}

function decodeEntities(value: string): string {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)));
}

function pickTag(block: string, tag: string): string | undefined {
  const match = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i"));
  return match ? decodeEntities(match[1].replace(/<!\[CDATA\[|\]\]>/g, "").trim()) : undefined;
}

/** Parse Google News RSS into items (tolerant of namespaces/attributes). */
export function parseGoogleNewsRss(xml: string): LiveNewsItem[] {
  const items: LiveNewsItem[] = [];
  const itemBlocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? [];
  for (const block of itemBlocks) {
    const rawTitle = pickTag(block, "title");
    const link = pickTag(block, "link");
    if (!rawTitle || !link) continue;
    if (!/^https?:\/\//i.test(link)) continue;
    // Google News titles end with " - Publisher"; show the publisher separately.
    const sourceTag = pickTag(block, "source");
    const publishedAt = pickTag(block, "pubDate");
    let title = rawTitle;
    let source = sourceTag ?? "";
    const dash = rawTitle.lastIndexOf(" - ");
    if (dash > 0) {
      title = rawTitle.slice(0, dash).trim();
      if (!source) source = rawTitle.slice(dash + 3).trim();
    }
    items.push({ title, link, source, publishedAt });
  }
  return items;
}

function feedUrl(query: string, bangla: boolean): string {
  const params = bangla
    ? `hl=bn&gl=BD&ceid=BD:bn`
    : `hl=en-US&gl=US&ceid=US:en`;
  return `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&${params}`;
}

export async function fetchLiveNews(
  claim: string,
  options: {
    fetchImpl?: typeof fetch;
    timeoutMs?: number;
    limit?: number;
  } = {},
): Promise<LiveNewsResult> {
  const { fetchImpl = fetch, timeoutMs = 4000, limit = 5 } = options;
  const query = buildSearchQuery(claim);
  const unavailable = (): LiveNewsResult => ({
    status: "unavailable",
    query,
    items: [],
    note: "Live news search is unavailable right now. The reviewed-reference result above is unaffected.",
  });

  if (!query) {
    return { status: "ok", query, items: [], note: "Nothing distinctive to search for." };
  }

  const isBangla = /[\u0980-\u09FF]/.test(claim);
  const urls = [feedUrl(query, isBangla), ...(isBangla ? [feedUrl(query, false)] : [])];

  const seenLinks = new Set<string>();
  const items: LiveNewsItem[] = [];

  for (const url of urls) {
    try {
      const response = await fetchImpl(url, {
        headers: { "user-agent": "DetectifyDemo/1.0 (hackathon project)" },
        signal: AbortSignal.timeout(timeoutMs),
        cache: "no-store",
      });
      if (!response.ok) continue;
      const xml = (await response.text()).slice(0, 500_000);
      for (const item of parseGoogleNewsRss(xml)) {
        if (seenLinks.has(item.link) || items.length >= limit) continue;
        seenLinks.add(item.link);
        items.push(item);
      }
    } catch {
      // Try the next feed; if everything fails the result stays unavailable.
    }
    if (items.length >= limit) break;
  }

  if (items.length === 0) {
    // Distinguish "search ran, nothing found" only when at least one feed
    // responded; a total network failure must not look like an empty search.
    let anyFeedWorked = false;
    try {
      const probe = await fetchImpl(urls[0], {
        signal: AbortSignal.timeout(timeoutMs),
        cache: "no-store",
      });
      anyFeedWorked = probe.ok;
    } catch {
      anyFeedWorked = false;
    }
    if (!anyFeedWorked) return unavailable();
  }

  return {
    status: "ok",
    query,
    items,
    note: "Live search results are real news coverage but are NOT reviewed by Detectify. They do not change the verdict or the score above.",
  };
}
