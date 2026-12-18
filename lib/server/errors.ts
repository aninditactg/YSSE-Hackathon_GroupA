/** API error types mapped to HTTP status codes (SRS §10 error handling). */

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fields?: { path: string; message: string }[],
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** A dependency failure shall never return a clean verdict (NFR-07). */
export class DependencyUnavailableError extends ApiError {
  constructor(message = "Verification unavailable. Try again.") {
    super(503, "DEPENDENCY_UNAVAILABLE", message);
    this.name = "DependencyUnavailableError";
  }
}

export class RateLimitError extends ApiError {
  constructor(public retryAfterSeconds: number) {
    super(429, "RATE_LIMITED", "Too many checks. Please wait and try again.");
    this.name = "RateLimitError";
  }
}
