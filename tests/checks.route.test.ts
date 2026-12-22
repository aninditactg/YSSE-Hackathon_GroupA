import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "../app/api/checks/route";
import { DependencyUnavailableError } from "../lib/server/errors";
import { runCheck } from "../lib/server/checkService";

vi.mock("../lib/server/checkService", () => ({
  runCheck: vi.fn(),
}));

vi.mock("../lib/server/rateLimit", () => ({
  assertWithinRateLimit: vi.fn(),
}));

const ENDPOINT = "http://localhost/api/checks";
const validSocialInput = {
  kind: "social",
  handle: "@CampusAid",
  platform: "facebook",
  claimedOrganization: "CampusAid",
  message: "Please check this message with the official office.",
};

function jsonRequest(value: unknown): Request {
  return new Request(ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(value),
  });
}

async function responseBody(response: Response) {
  const body = await response.json();
  expect(body.error.requestId).toBeTruthy();
  return body;
}

describe("POST /api/checks request hardening", () => {
  beforeEach(() => {
    vi.mocked(runCheck).mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("rejects a streamed body over 16 KiB without Content-Length", async () => {
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(16 * 1024 + 1));
        controller.close();
      },
    });
    const init: RequestInit & { duplex: "half" } = {
      method: "POST",
      body,
      duplex: "half",
    };
    const request = new Request(ENDPOINT, init);

    expect(request.headers.has("content-length")).toBe(false);
    const response = await POST(request);
    const json = await responseBody(response);

    expect(response.status).toBe(413);
    expect(json.error.code).toBe("PAYLOAD_TOO_LARGE");
    const loggedFields = JSON.parse(String(errorLog.mock.calls[0][0]));
    expect(loggedFields.module).toBe("unknown");
    expect(loggedFields.errorCode).toBe("PAYLOAD_TOO_LARGE");
  });

  it("returns 400 with a request ID for invalid JSON", async () => {
    const response = await POST(
      new Request(ENDPOINT, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "not valid json",
      }),
    );
    const json = await responseBody(response);

    expect(response.status).toBe(400);
    expect(json.error.code).toBe("INVALID_JSON");
  });

  it("rejects unknown keys with 400", async () => {
    const response = await POST(
      jsonRequest({ ...validSocialInput, extra: "DO_NOT_ECHO_THIS_VALUE" }),
    );
    const json = await responseBody(response);

    expect(response.status).toBe(400);
    expect(json.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects an unsupported kind with 400", async () => {
    const response = await POST(
      jsonRequest({ kind: "unsupported", marker: "DO_NOT_ECHO_THIS_VALUE" }),
    );
    const json = await responseBody(response);

    expect(response.status).toBe(400);
    expect(json.error.code).toBe("VALIDATION_ERROR");
  });

  it("does not echo submitted values in a validation error", async () => {
    const marker = "PRIVATE_SUBMITTED_VALUE_98127";
    const response = await POST(
      jsonRequest({
        ...validSocialInput,
        handle: marker,
        platform: "not-a-platform",
      }),
    );
    const responseText = await response.text();

    expect(response.status).toBe(400);
    expect(responseText).not.toContain(marker);
  });

  it("returns a safe 503 on dependency failure and logs only safe metadata", async () => {
    vi.mocked(runCheck).mockRejectedValue(
      new DependencyUnavailableError("Database unavailable."),
    );
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
    const marker = "PRIVATE_SUBMITTED_VALUE_98127";
    const response = await POST(
      jsonRequest({ ...validSocialInput, message: `Please review ${marker}.` }),
    );
    const responseText = await response.text();
    const json = JSON.parse(responseText);

    expect(response.status).toBe(503);
    expect(json.error.code).toBe("DEPENDENCY_UNAVAILABLE");
    expect(json.error.message).toMatch(/try again/i);
    expect(json).not.toHaveProperty("score");
    expect(json).not.toHaveProperty("verdict");
    expect(responseText).not.toContain(marker);

    expect(errorLog).toHaveBeenCalledTimes(1);
    const loggedLine = String(errorLog.mock.calls[0][0]);
    const loggedFields = JSON.parse(loggedLine);
    expect(Object.keys(loggedFields).sort()).toEqual(
      ["durationMs", "errorCode", "module", "requestId"].sort(),
    );
    expect(loggedFields.module).toBe("social");
    expect(loggedFields.errorCode).toBe("DEPENDENCY_UNAVAILABLE");
    expect(loggedLine).not.toContain(marker);
  });
});
