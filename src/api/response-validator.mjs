// src/api/response-validator.mjs
// Validate raw HTTP responses and extract account_id + scope for the
// registrar account creation flow (spec §5.4).
//
// Exports:
//   - validateResponse(rawResponse, opts?) → { account_id, scope } on 2xx
//   - validateResponse(rawResponse, opts?) → throws on non-2xx after retry
//
// The raw response is the object returned by createHttpClient():
//   { status_code, headers, body }  (success)
//   { error_type, message, timestamp }  (transport error)
//
// On a 2xx response the body is parsed as JSON and the
// account_id and scope fields are extracted and returned.
// Missing account_id returns null; scope must be present
// and project-scoped (starts with "prj_") — missing or
// invalid scope throws an invalid_scope error.
//
// On a non-2xx response the function retries once for transient
// failures (5xx, 429) before surfacing the error with
// full details.  The retry uses a provided `client` function
// (typically the post function from createHttpClient()) so callers
// can inject mocks in tests.

const DEFAULT_RETRY_DELAY_MS = 1_000;

// Valid scope values must start with "prj_" — project-scoped IDs
// (e.g. "prj_Qknr3SgKahzHRHdp1KiqrQUJFabj"). Global scope values
// like "global", "*", or empty/null are rejected.
const SCOPE_PREFIX = "prj_";
const GLOBAL_SCOPE_VALUES = new Set(["global", "*", "system", "org"]);

/**
 * Validate that a scope value is project-scoped, not global.
 *
 * @param {string | null | undefined} scope
 * @returns {{ valid: boolean, reason: string | null }}
 */
export function validateScope(scope) {
  if (scope === null || scope === undefined || scope === "") {
    return { valid: false, reason: "scope is missing or empty" };
  }
  if (GLOBAL_SCOPE_VALUES.has(scope)) {
    return { valid: false, reason: `scope is global: "${scope}"` };
  }
  if (typeof scope !== "string") {
    return { valid: false, reason: `scope is not a string: ${typeof scope}` };
  }
  if (!scope.startsWith(SCOPE_PREFIX)) {
    return { valid: false, reason: `scope is not project-scoped: "${scope}"` };
  }
  return { valid: true, reason: null };
}

/**
 * Validate a raw HTTP response and extract account_id + scope.
 *
 * @param {{ status_code: number, headers: Record<string, string>, body: string } | { error_type: string, message: string, timestamp: string }} rawResponse
 * @param {{ url?: string, body?: unknown, headers?: Record<string, string>, retryDelayMs?: number, client?: Function }} [opts]
 *  - url: the endpoint that was POSTed to (required for retry)
 *  - body: the request body (required for retry)
 *  - headers: extra request headers (optional, forwarded on retry)
 *  - retryDelayMs: ms to wait before retrying (default 1_000)
 *  - client: a POST client function(url, body, headers) returning a response (required for retry)
 * @returns {{ account_id: string | null, scope: string | null }}
 * @throws {{ error_type: string, message: string, status_code?: number, timestamp: string }}
 */
export async function validateResponse(rawResponse, opts = {}) {
  const {
    url,
    body,
    headers = {},
    retryDelayMs = DEFAULT_RETRY_DELAY_MS,
    client,
  } = opts;

  // ── Transport-level error (DNS, timeout, connection) ──────
  if (isTransportError(rawResponse)) {
    if (url && body !== undefined && client) {
      const retryResponse = await client(url, body, headers);
      return extractAccountFields(
        retryResponse,
        url,
        body,
        headers,
        retryDelayMs,
        client,
      );
    }
    throw {
      error_type: rawResponse.error_type,
      message: rawResponse.message,
      timestamp: rawResponse.timestamp,
    };
  }

  // ── HTTP response ──────────────────────────────────────────
  return extractAccountFields(
    rawResponse,
    url,
    body,
    headers,
    retryDelayMs,
    client,
  );
}

/**
 * Internal: handle the HTTP response (2xx → extract, non-2xx → retry or throw).
 * Tracks retry state via the `retried` flag to avoid infinite loops.
 */
async function extractAccountFields(
  rawResponse,
  url,
  body,
  headers,
  retryDelayMs,
  client,
  retried = false,
) {
  const { status_code, body: responseBody } = rawResponse;

  // ── Success (2xx) ──────────────────────────────────
  if (status_code >= 200 && status_code < 300) {
    return parseSuccessBody(responseBody);
  }

  // ── Non-2xx: retry once for transient failures ─────────────
  if (
    !retried &&
    shouldRetry(status_code) &&
    url &&
    body !== undefined &&
    client
  ) {
    await sleep(retryDelayMs);
    const retryResponse = await client(url, body, headers);
    return extractAccountFields(
      retryResponse,
      url,
      body,
      headers,
      retryDelayMs,
      client,
      true,
    );
  }

  // ── Non-2xx, non-retryable or retry exhausted ──────────────
  throw {
    error_type: "http_error",
    message: `Registrar API returned status ${status_code}`,
    status_code,
    timestamp: new Date().toISOString(),
    response_body: responseBody,
  };
}

/**
 * Parse a successful 2xx response body and extract account_id + scope.
 * Returns null for missing account_id. Throws when scope is missing,
 * null, empty, global, or non-project-scoped.
 */
function parseSuccessBody(responseBody) {
  let parsed;
  try {
    parsed = JSON.parse(responseBody);
  } catch {
    return { account_id: null, scope: null };
  }

  const account_id =
    parsed.account_id !== undefined && parsed.account_id !== null
      ? parsed.account_id
      : null;
  const scope =
    parsed.scope !== undefined && parsed.scope !== null ? parsed.scope : null;

  // Validate scope: it must be present and project-scoped.
  // A missing, null, empty, or non-project-scoped scope throws.
  const scopeValidation = validateScope(scope);
  if (!scopeValidation.valid) {
    throw {
      error_type: "invalid_scope",
      message: `Registrar API response scope is invalid: ${scopeValidation.reason}`,
      scope,
      timestamp: new Date().toISOString(),
    };
  }

  return { account_id, scope };
}

/**
 * Returns true if the raw response is a transport-level error
 * (DNS, timeout, connection) rather than an HTTP response.
 */
function isTransportError(response) {
  return (
    typeof response === "object" &&
    response !== null &&
    "error_type" in response
  );
}

/**
 * Returns true for status codes where a single retry is worthwhile.
 */
function shouldRetry(status_code) {
  return status_code >= 500 || status_code === 429;
}

/**
 * Sleep for the given number of milliseconds.
 */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
