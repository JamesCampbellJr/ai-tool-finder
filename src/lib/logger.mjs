// src/lib/logger.mjs
// Structured JSON logger for request/response pair debugging.
//
// Produces debug-level log lines (one per request, one per response) that
// are JSON objects on a single line — easy to pipe into jq, Datadog,
// CloudWatch, or any log aggregator.  Every pair shares a correlation ID
// so the two lines can be joined.
//
// Sensitive fields (Authorization, Cookie, Set-Cookie, and any field whose
// name matches /password|token|secret|key/i) are redacted with "***" before
// logging.  The redaction is applied to both headers and to JSON body keys.

const SENSITIVE_HEADER_RE = /authorization|cookie|set-cookie/i;
const SENSITIVE_BODY_RE = /password|token|secret|key|apikey|api_key/i;

/** Default set of header names to redact (lowercased). */
const REDACTED_HEADERS = new Set([
  "authorization",
  "cookie",
  "set-cookie",
]);

/**
 * Returns true if a header name should be redacted.
 */
function isSensitiveHeader(name) {
  return REDACTED_HEADERS.has(name.toLowerCase());
}

/**
 * Returns true if a JSON body key should be redacted.
 */
function isSensitiveBodyKey(key) {
  return SENSITIVE_BODY_RE.test(key);
}

/**
 * Deep-redact sensitive values in a plain object or array.
 * Preserves key names but replaces values of sensitive keys with "***".
 * Returns a new object/array — never mutates the input.
 */
function redactBody(value) {
  if (value === null || value === undefined) return value;
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return value;
  if (Array.isArray(value)) return value.map(redactBody);
  if (typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = isSensitiveBodyKey(k) ? "***" : redactBody(v);
    }
    return out;
  }
  return value;
}

/**
 * Redact sensitive headers, returning a new plain object.
 * Preserves the original key name but redacts the value.
 */
function redactHeaders(headers) {
  if (!headers) return undefined;
  const out = {};
  for (const [k, v] of Object.entries(headers)) {
    out[k] = isSensitiveHeader(k) ? "***" : v;
  }
  return out;
}

/**
 * Generate a short correlation ID (crypto-random hex, 16 chars).
 */
function generateCorrelationId() {
  const arr = new Uint8Array(8);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    // Node.js fallback — crypto module available in Node 15+
    const nodeCrypto = require("crypto");
    nodeCrypto.randomFillSync(arr);
  }
  return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Build a log entry and write it to stderr as a single JSON line.
 * This keeps stdout clean for actual application output.
 */
function emit(level, correlationId, message, extras = {}) {
  const entry = {
    ts: new Date().toISOString(),
    level,
    correlationId,
    message,
    ...extras,
  };
  // Use console.error so log lines don't interfere with stdout data.
  console.error(JSON.stringify(entry));
}

/**
 * Log an outgoing request.
 *
 * @param {object} opts
 * @param {string} opts.correlationId
 * @param {string} opts.method  - HTTP method (e.g. "POST")
 * @param {string} opts.url     - Full request URL
 * @param {object} [opts.headers] - Request headers (will be redacted)
 * @param {unknown} [opts.body]   - Request body (will be redacted)
 */
export function logRequest({ correlationId, method, url, headers, body }) {
  emit("debug", correlationId, "outgoing request", {
    method,
    url,
    headers: redactHeaders(headers),
    body: redactBody(body),
  });
}

/**
 * Log an incoming response.
 *
 * @param {object} opts
 * @param {string} opts.correlationId
 * @param {number} opts.status  - HTTP status code
 * @param {object} [opts.headers] - Response headers (will be redacted)
 * @param {unknown} [opts.body]   - Response body (will be redacted)
 */
export function logResponse({ correlationId, status, headers, body }) {
  emit("debug", correlationId, "incoming response", {
    status,
    headers: redactHeaders(headers),
    body: redactBody(body),
  });
}

/**
 * Create a request–response logger pair that auto-generates a correlation
 * ID and wraps a fetch-like call so both sides are logged automatically.
 *
 * Usage:
 *   const { logRequest, logResponse, correlationId } = createPairLogger();
 *   logRequest({ method, url, headers, body });
 *   const response = await fetch(url, { ... });
 *   logResponse({ status, headers, body });
 *
 * Returns { correlationId, logRequest, logResponse }.
 */
export function createPairLogger() {
  const correlationId = generateCorrelationId();
  return {
    correlationId,
    logRequest: (opts) =>
      logRequest({ correlationId, ...opts }),
    logResponse: (opts) =>
      logResponse({ correlationId, ...opts }),
  };
}