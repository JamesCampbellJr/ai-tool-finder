// src/api/transport.mjs
// Reusable HTTP POST transport with structured error handling.
// Provides createHttpClient() factory that returns a reusable POST client.
// The client returns either a captured response object or a structured
// error object — never throws. Designed for the registrar registration
// POST (spec §5), but generic enough for any JSON POST endpoint.
//
// Error categories (error_type):
//   - timeout          : request exceeded the configurable timeout
//   - connection_error : TCP connection refused/reset/network unreachable
//   - dns_resolution_error : hostname could not be resolved
//
// On every successful HTTP POST the full raw response is captured
// (status_code, headers, body) before any parsing or transformation
// and logged at debug level via the structured JSON logger so it is
// available for debugging.
//
// Usage:
//   const client = createHttpClient({ timeoutMs: 5000 });
//   const result = await client("https://registrar.example.com/api", { email: "a@b.com" });
//   if (result.error_type) { /* handle error */ }
//   else { /* result.status_code, result.headers, result.body */ }

import { lookup } from "node:dns";
import { promisify } from "node:util";
import { createPairLogger } from "../lib/logger.mjs";

const lookupAsync = promisify(lookup);
const DEFAULT_TIMEOUT_MS = 10_000;

/**
 * Create a reusable HTTP POST client.
 * @param {{ timeoutMs?: number, fetch?: Function }} opts
 *  - timeoutMs: per-request timeout in ms (default 10_000)
 *  - fetch: injectable fetch implementation (defaults to global fetch)
 */
export function createHttpClient(opts = {}) {
  const timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const fetchFn = opts.fetch ?? globalThis.fetch;
  const { correlationId, logRequest, logResponse } = createPairLogger();

  /**
   * Send a JSON POST request. Returns either a response object or an error object.
   * @param {string} url - Full URL to POST to
   * @param {unknown} body - JSON-serializable request body
   * @param {Record<string, string>} [headers] - Extra request headers
   * @returns {Promise<{status_code: number, headers: Record<string, string>, body: string} | {error_type: string, message: string, timestamp: string}>}
   */
  return async function post(url, body, headers = {}) {
    const parsedUrl = new URL(url);

    // ── Log the outgoing request ─────────────────────────
    logRequest({
      correlationId,
      method: "POST",
      url,
      headers,
      body,
    });

    // ── DNS resolution ──────────────────────────────────
    try {
      await lookupAsync(parsedUrl.hostname);
    } catch (err) {
      return {
        error_type: "dns_resolution_error",
        message: `DNS resolution failed for ${parsedUrl.hostname}: ${err.message}`,
        timestamp: new Date().toISOString(),
      };
    }

    // ── HTTP POST with timeout ──────────────────────────
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetchFn(url, {
        method: "POST",
        body: JSON.stringify(body),
        headers: {
          "Content-Type": "application/json",
          ...headers,
        },
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      // Capture raw response before any parsing
      const responseBody = await response.text();
      const responseHeaders = {};
      response.headers.forEach((value, key) => {
        responseHeaders[key] = value;
      });

      const result = {
        status_code: response.status,
        headers: responseHeaders,
        body: responseBody,
      };

      // Log the full raw response at debug level for troubleshooting.
      logResponse({
        correlationId,
        status: result.status_code,
        headers: result.headers,
        body: result.body,
      });

      return result;
    } catch (err) {
      clearTimeout(timeoutId);

      if (err.name === "AbortError") {
        return {
          error_type: "timeout",
          message: `Request timed out after ${timeoutMs}ms`,
          timestamp: new Date().toISOString(),
        };
      }

      // Classify remaining errors as connection failures
      return {
        error_type: "connection_error",
        message: `Connection failed: ${err.message}`,
        timestamp: new Date().toISOString(),
      };
    }
  };
}
