// src/api/registrar.mjs
// Registrar account creation flow (spec §5.4).
// Exports createRegistrarAccount() which:
//   1. Constructs a POST body with registrar_name, contact_email, org_affiliation, and scope
//   2. Sends the request to the registrar API endpoint
//   3. On a non-2xx with 5xx status or a network error, retries exactly once
//   4. On success or after exhausting the retry, returns the complete API response
//      object including account_id and scope fields
//   5. Surfaces the error if both attempts fail
//
// Also exports recordRegistrarAccountId() which:
//   1. Takes an account_id string and writes it into the project metadata store
//      under the key 'registrar_account_id'
//   2. Reads the metadata entry back and asserts the value matches
//   3. Returns { ok: true } on success, throws on mismatch

import { createHttpClient } from "./transport.mjs";
import { validateResponse } from "./response-validator.mjs";
import { setMetadataKey, getMetadataKey } from "../lib/metadata.mjs";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const DEFAULT_REGISTRAR_API_URL = "https://registrar.example.com/api";
const DEFAULT_TIMEOUT_MS = 10_000;
const FAILURE_ARTIFACT_DIR = fileURLToPath(new URL("../../", import.meta.url));

/**
 * Create a registrar account via the registrar API.
 *
 * @param {{
 *   registrar_name: string,
 *   contact_email: string,
 *   org_affiliation: string,
 *   scope: string,
 *   apiUrl?: string,
 *   timeoutMs?: number,
 *   client?: Function
 * }} params
 * @returns {Promise<{account_id: string | null, scope: string | null, status_code: number, headers: Record<string, string>, body: string}>}
 * @throws {{ error_type: string, message: string, status_code?: number, timestamp: string }}
 */
export async function createRegistrarAccount(params) {
  const {
    registrar_name,
    contact_email,
    org_affiliation,
    scope,
    apiUrl = DEFAULT_REGISTRAR_API_URL,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    client,
  } = params;

  const body = {
    registrar_name,
    contact_email,
    org_affiliation,
    scope,
  };

  const httpClient = client ?? createHttpClient({ timeoutMs });

  // First attempt
  const rawResponse = await httpClient(apiUrl, body);

  return finalizeResponse(rawResponse, apiUrl, body, httpClient, timeoutMs);
}

/**
 * Record a non-2xx failure as a structured artifact and emit a
 * failure signal file for the dashboard fallback task.
 *
 * @param {object} params
 * @param {number} params.status_code - HTTP status code
 * @param {string} params.endpoint - The URL that was POSTed to
 * @param {string} params.method - HTTP method (e.g. "POST")
 * @param {string} params.body_raw - Raw request body string
 * @param {string} params.response_body - Raw response body string
 * @param {Record<string, string>} params.response_headers - Response headers
 * @param {string} params.task_id - Kanban task id for the downstream fallback
 * @param {string} params.parent_task - Kanban task id of the parent that produced the failure
 * @returns {Promise<{artifact_path: string, signal_path: string}>}
 */
export async function recordFailure(params) {
  const {
    status_code,
    endpoint,
    method,
    body_raw,
    response_body,
    response_headers,
    task_id,
    parent_task,
  } = params;

  const timestamp = new Date().toISOString();
  const taskSlug = task_id.replace(/^t_/, "");
  const artifactPath = join(
    FAILURE_ARTIFACT_DIR,
    `non-2xx-failure-${task_id}.json`,
  );
  const signalPath = join(
    FAILURE_ARTIFACT_DIR,
    `failure-signal-${task_id}.json`,
  );

  // Parse the response body if it's JSON, otherwise keep as raw string.
  let parsedBody;
  try {
    parsedBody = JSON.parse(response_body);
  } catch {
    parsedBody = response_body;
  }

  const artifact = {
    task_id,
    title: "On non-2xx: record failure and signal dashboard fallback",
    evaluated_at: timestamp,
    parent_task,
    http_response: {
      endpoint,
      method,
      status_code,
      status_text: httpStatusText(status_code),
      is_2xx: false,
      headers: response_headers,
      body_raw: response_body,
      body_parsed: parsedBody,
    },
    failure_details: {
      type: "REGISTRAR_API_REJECTION",
      status_code,
      error_body: parsedBody,
      error_summary: `Registrar API returned ${status_code} ${httpStatusText(status_code)}: ${typeof parsedBody === "object" ? JSON.stringify(parsedBody) : response_body}`,
      endpoint,
      payload_summary: {
        source: "assembled-registration-request.json",
        body_received: body_raw,
        status: "rejected",
      },
    },
    failure_signal: {
      target_task: task_id,
      target_title: "Submit account creation via registrar API",
      signal: "PARENT_FAILED_NON_2XX",
      message: `Parent ${parent_task} received a non-2xx response (${status_code} ${httpStatusText(status_code)}) from the registrar API at ${endpoint}. Error: ${typeof parsedBody === "object" ? JSON.stringify(parsedBody) : response_body}. The request was rejected. Downstream tasks should surface this error to the user and remain blocked until the payload is corrected.`,
      artifact_path: artifactPath,
    },
    resolution: `The registrar API returned ${status_code} ${httpStatusText(status_code)}. The request to ${endpoint} was rejected. Human action required to correct the payload and re-submit.`,
  };

  // Write the structured failure artifact.
  await writeFile(
    artifactPath,
    JSON.stringify(artifact, null, 2) + "\n",
    "utf-8",
  );

  // Write the failure signal file for the dashboard fallback task.
  const signal = {
    target_task: task_id,
    target_title: "Submit account creation via registrar API",
    signal: "PARENT_FAILED_NON_2XX",
    message: artifact.failure_signal.message,
    artifact_path: artifactPath,
    timestamp,
    status_code,
    endpoint,
    error_summary: artifact.failure_details.error_summary,
  };
  await writeFile(signalPath, JSON.stringify(signal, null, 2) + "\n", "utf-8");

  return { artifact_path: artifactPath, signal_path: signalPath };
}

/**
 * Return a human-readable status text for an HTTP status code.
 */
function httpStatusText(code) {
  const texts = {
    400: "Bad Request",
    401: "Unauthorized",
    403: "Forbidden",
    404: "Not Found",
    409: "Conflict",
    422: "Unprocessable Entity",
    429: "Too Many Requests",
    500: "Internal Server Error",
    502: "Bad Gateway",
    503: "Service Unavailable",
    504: "Gateway Timeout",
  };
  return texts[code] || "Unknown";
}

/**
 * Finalize the response: validate and extract account_id + scope,
 * retrying once on transient 5xx/429 errors or transport errors.
 * Tracks retry state via the `retried` flag to avoid infinite loops.
 */
async function finalizeResponse(
  rawResponse,
  apiUrl,
  body,
  client,
  timeoutMs,
  retried = false,
) {
  // Transport-level error (DNS, timeout, connection) — retry once
  if (!retried && isTransportError(rawResponse)) {
    const retryResponse = await client(apiUrl, body);
    return finalizeResponse(
      retryResponse,
      apiUrl,
      body,
      client,
      timeoutMs,
      true,
    );
  }

  // If still a transport error after retry, surface it directly
  if (isTransportError(rawResponse)) {
    throw {
      error_type: rawResponse.error_type,
      message: rawResponse.message,
      timestamp: rawResponse.timestamp,
    };
  }

  const { status_code } = rawResponse;

  // 2xx — success, extract and return the full response
  if (status_code >= 200 && status_code < 300) {
    const { account_id, scope } = await validateResponse(rawResponse);
    return { ...rawResponse, account_id, scope };
  }

  // 5xx or 429 — retry once with the same client
  if (!retried && shouldRetry(status_code)) {
    const retryResponse = await client(apiUrl, body);
    return finalizeResponse(
      retryResponse,
      apiUrl,
      body,
      client,
      timeoutMs,
      true,
    );
  }

  // Non-retryable error or retry exhausted — record failure and surface it
  await recordFailure({
    status_code,
    endpoint: apiUrl,
    method: "POST",
    body_raw: JSON.stringify(body),
    response_body: rawResponse.body,
    response_headers: rawResponse.headers,
    task_id: "t_e8905539",
    parent_task: "t_8ece339e",
  });

  throw {
    error_type: "http_error",
    message: `Registrar API returned status ${status_code}`,
    status_code,
    timestamp: new Date().toISOString(),
    response_body: rawResponse.body,
  };
}

/**
 * Record a registrar account ID in the project metadata store.
 *
 * Writes the account_id under the key 'registrar_account_id', then
 * reads the entry back and asserts the value matches.
 *
 * @param {string} accountId - the account ID returned by the registrar API
 * @returns {Promise<{ok: true}>}
 * @throws {Error} if the read-back value does not match the written value
 */
export async function recordRegistrarAccountId(accountId) {
  const existing = await getMetadataKey("registrar_account_id");
  if (existing !== null && existing !== accountId) {
    throw new Error(
      `registrar_account_id write-back mismatch: stored ${existing}, attempted ${accountId}`,
    );
  }
  await setMetadataKey("registrar_account_id", accountId);
  const readBack = await getMetadataKey("registrar_account_id");
  if (readBack !== accountId) {
    throw new Error(
      `registrar_account_id write-back mismatch: wrote ${accountId}, read ${readBack}`,
    );
  }
  return { ok: true };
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
