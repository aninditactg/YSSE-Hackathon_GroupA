import { evaluateNews, type NewsRuleOutput } from "../rules/news";
import { ApiError, DependencyUnavailableError } from "./errors";
import { searchNews, type NewsSearchResult } from "./repositories";

/**
 * M2 news verification service (module spec §8). The shared dispatcher
 * (`POST /api/checks`, maintained by Istiak Ashan) already routes
 * `kind: "news"` to this service from `checkService.ts` — no route changes
 * were needed and no other module's handler was touched.
 *
 * Guest claims are processed in memory and discarded; nothing is stored.
 * A repository/DB failure surfaces as 503 so the UI shows a retry state —
 * never a fabricated verdict (module spec §11).
 */

export interface NewsServiceDeps {
  search: (input: { claim: string; publicationDate?: string }) => Promise<NewsSearchResult>;
}

const defaultDeps: NewsServiceDeps = { search: searchNews };

function assertValidSourceUrl(sourceUrl?: string): void {
  if (!sourceUrl) return;
  let parsed: URL;
  try {
    parsed = new URL(sourceUrl);
  } catch {
    throw new ApiError(400, "INVALID_SOURCE_URL", "Enter a valid http(s) source URL, or leave it empty.", [
      { path: "sourceUrl", message: "Enter a valid http(s) source URL." },
    ]);
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new ApiError(400, "INVALID_SOURCE_URL", "Only http(s) source URLs are accepted.", [
      { path: "sourceUrl", message: "Only http(s) source URLs are accepted." },
    ]);
  }
}

export async function verifyNews(
  input: { claim: string; publicationDate?: string; sourceUrl?: string },
  deps: NewsServiceDeps = defaultDeps,
): Promise<NewsRuleOutput> {
  if (!input.claim || input.claim.trim().length < 10) {
    throw new ApiError(400, "VALIDATION_ERROR", "Please enter a claim of at least 10 characters.", [
      { path: "claim", message: "Enter at least 10 characters." },
    ]);
  }
  assertValidSourceUrl(input.sourceUrl);

  let result: NewsSearchResult;
  try {
    result = await deps.search({
      claim: input.claim,
      publicationDate: input.publicationDate,
    });
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new DependencyUnavailableError();
  }

  return evaluateNews(
    { claim: input.claim, publicationDate: input.publicationDate },
    result.exactEligible,
    result.candidates,
  );
}
