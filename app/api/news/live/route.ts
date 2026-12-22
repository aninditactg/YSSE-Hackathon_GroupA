import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { fetchLiveNews } from "../../../../lib/server/liveNews";
import { assertWithinRateLimit } from "../../../../lib/server/rateLimit";
import { RateLimitError } from "../../../../lib/server/errors";

export const runtime = "nodejs";

/**
 * GET /api/news/live?claim=...  (M2)
 * Real live-news coverage search for a claim. Read-only; the fixed Google
 * News feed host is queried server-side, never the user's own URLs.
 * Always 200 with status "ok" | "unavailable" so the UI can degrade cleanly.
 */
export async function GET(request: Request) {
  const requestId = randomUUID();
  const claim = new URL(request.url).searchParams.get("claim")?.trim() ?? "";

  if (claim.length < 10 || claim.length > 2000) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Provide a claim of 10-2,000 characters.",
          requestId,
        },
      },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    assertWithinRateLimit("news-live", request.headers);
  } catch (err) {
    if (err instanceof RateLimitError) {
      return NextResponse.json(
        { error: { code: err.code, message: err.message, requestId } },
        {
          status: 429,
          headers: { "Cache-Control": "no-store", "Retry-After": String(err.retryAfterSeconds) },
        },
      );
    }
    throw err;
  }

  const result = await fetchLiveNews(claim);
  // Log nothing about the claim itself (NFR-05).
  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
}
