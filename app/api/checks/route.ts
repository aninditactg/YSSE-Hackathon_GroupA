import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { checkRequestSchema, type ApiErrorBody } from "../../../lib/contracts/schemas";
import { runCheck } from "../../../lib/server/checkService";
import { ApiError, RateLimitError } from "../../../lib/server/errors";
import { assertWithinRateLimit } from "../../../lib/server/rateLimit";

export const runtime = "nodejs";

const MAX_BODY_BYTES = 16 * 1024; // NFR-03

function errorResponse(status: number, body: ApiErrorBody, headers?: HeadersInit) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
}

export async function POST(request: Request) {
  const requestId = randomUUID();

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_BODY_BYTES) {
    return errorResponse(413, {
      error: { code: "PAYLOAD_TOO_LARGE", message: "Request is too large.", requestId },
    });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return errorResponse(400, {
      error: { code: "INVALID_JSON", message: "Send a JSON body.", requestId },
    });
  }

  const parsed = checkRequestSchema.safeParse(raw);
  if (!parsed.success) {
    return errorResponse(400, {
      error: {
        code: "VALIDATION_ERROR",
        message: "Please correct the highlighted fields.",
        requestId,
        fields: parsed.error.issues.map((i) => ({
          path: i.path.join(".") || "request",
          message: i.message,
        })),
      },
    });
  }

  try {
    assertWithinRateLimit(parsed.data.kind, request.headers);
    const result = await runCheck(parsed.data);
    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    if (err instanceof RateLimitError) {
      return errorResponse(
        429,
        { error: { code: err.code, message: err.message, requestId } },
        { "Retry-After": String(err.retryAfterSeconds) },
      );
    }
    if (err instanceof ApiError) {
      return errorResponse(err.status, {
        error: { code: err.code, message: err.message, requestId, fields: err.fields },
      });
    }
    // Log only requestId + error name — never raw submitted evidence (NFR-05).
    console.error(JSON.stringify({ requestId, module: "checks", error: "INTERNAL" }));
    return errorResponse(503, {
      error: {
        code: "DEPENDENCY_UNAVAILABLE",
        message: "Verification unavailable. Try again.",
        requestId,
      },
    });
  }
}
