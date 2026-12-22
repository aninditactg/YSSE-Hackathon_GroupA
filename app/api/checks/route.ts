import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import {
  checkRequestSchema,
  type ApiErrorBody,
  type CheckKind,
} from "../../../lib/contracts/schemas";
import { runCheck } from "../../../lib/server/checkService";
import { ApiError, RateLimitError } from "../../../lib/server/errors";
import { assertWithinRateLimit } from "../../../lib/server/rateLimit";

export const runtime = "nodejs";

const MAX_BODY_BYTES = 16 * 1024; // NFR-03
type LogModule = CheckKind | "unknown";
type SafeErrorCode =
  | "PAYLOAD_TOO_LARGE"
  | "INVALID_JSON"
  | "VALIDATION_ERROR"
  | "RATE_LIMITED"
  | "API_ERROR"
  | "DEPENDENCY_UNAVAILABLE"
  | "INTERNAL";

function errorResponse(status: number, body: ApiErrorBody, headers?: HeadersInit) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
}

function logRequestFailure(
  requestId: string,
  startedAt: number,
  module: LogModule,
  errorCode: SafeErrorCode,
): void {
  console.error(
    JSON.stringify({
      requestId,
      durationMs: Date.now() - startedAt,
      module,
      errorCode,
    }),
  );
}

function safeErrorCode(error: unknown): SafeErrorCode {
  if (error instanceof RateLimitError) return "RATE_LIMITED";
  if (error instanceof ApiError) {
    return error.status === 503 ? "DEPENDENCY_UNAVAILABLE" : "API_ERROR";
  }
  return "INTERNAL";
}

type BodyReadResult =
  | { kind: "ok"; value: unknown }
  | { kind: "invalid-json" }
  | { kind: "too-large" };

async function readJsonBody(request: Request): Promise<BodyReadResult> {
  const reader = request.body?.getReader();
  if (!reader) return { kind: "invalid-json" };

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      totalBytes += value.byteLength;
      if (totalBytes > MAX_BODY_BYTES) {
        try {
          await reader.cancel();
        } catch {
          // The body is already over budget; cancellation failure cannot change the 413.
        }
        return { kind: "too-large" };
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return { kind: "ok", value: JSON.parse(text) };
  } catch {
    return { kind: "invalid-json" };
  }
}

export async function POST(request: Request) {
  const requestId = randomUUID();
  const startedAt = Date.now();

  const contentLengthHeader = request.headers.get("content-length");
  if (
    contentLengthHeader !== null &&
    Number.isFinite(Number(contentLengthHeader)) &&
    Number(contentLengthHeader) > MAX_BODY_BYTES
  ) {
    logRequestFailure(requestId, startedAt, "unknown", "PAYLOAD_TOO_LARGE");
    return errorResponse(413, {
      error: { code: "PAYLOAD_TOO_LARGE", message: "Request is too large.", requestId },
    });
  }

  let body: BodyReadResult;
  try {
    body = await readJsonBody(request);
  } catch {
    logRequestFailure(requestId, startedAt, "unknown", "INVALID_JSON");
    return errorResponse(400, {
      error: { code: "INVALID_JSON", message: "Send a JSON body.", requestId },
    });
  }
  if (body.kind === "too-large") {
    logRequestFailure(requestId, startedAt, "unknown", "PAYLOAD_TOO_LARGE");
    return errorResponse(413, {
      error: { code: "PAYLOAD_TOO_LARGE", message: "Request is too large.", requestId },
    });
  }
  if (body.kind === "invalid-json") {
    logRequestFailure(requestId, startedAt, "unknown", "INVALID_JSON");
    return errorResponse(400, {
      error: { code: "INVALID_JSON", message: "Send a JSON body.", requestId },
    });
  }

  const parsed = checkRequestSchema.safeParse(body.value);
  if (!parsed.success) {
    logRequestFailure(requestId, startedAt, "unknown", "VALIDATION_ERROR");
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

  const module = parsed.data.kind;
  try {
    assertWithinRateLimit(parsed.data.kind, request.headers);
    const result = await runCheck(parsed.data);
    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    logRequestFailure(requestId, startedAt, module, safeErrorCode(err));

    if (err instanceof RateLimitError) {
      return errorResponse(
        429,
        { error: { code: err.code, message: err.message, requestId } },
        { "Retry-After": String(err.retryAfterSeconds) },
      );
    }
    if (err instanceof ApiError) {
      if (err.status === 503) {
        return errorResponse(503, {
          error: {
            code: err.code,
            message: "Verification unavailable. Try again.",
            requestId,
          },
        });
      }
      return errorResponse(err.status, {
        error: { code: err.code, message: err.message, requestId, fields: err.fields },
      });
    }
    return errorResponse(503, {
      error: {
        code: "DEPENDENCY_UNAVAILABLE",
        message: "Verification unavailable. Try again.",
        requestId,
      },
    });
  }
}
