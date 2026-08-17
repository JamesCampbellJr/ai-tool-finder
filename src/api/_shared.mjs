// src/api/_shared.mjs
// Shared runtime-API primitives for the §5 endpoints (subscribe / contact / click).
// Authored as plain Node ESM so they are testable under `vitest` AND usable by
// both the Astro endpoint wrappers (src/pages/api/*.ts) and the standalone
// Node server (scripts/api-server.mjs). No Astro-specific imports here.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** RFC5322-lite email check — rejects missing/empty and malformed addresses. */
export function isValidEmail(value) {
  return typeof value === "string" && EMAIL_RE.test(value.trim());
}

/** Parse a JSON request body, tolerating empty bodies and malformed JSON. */
export function parseJsonBody(raw) {
  if (raw == null) return {};
  if (typeof raw === "object") return raw; // already parsed (tests inject objects)
  const text = String(raw).trim();
  if (text === "") return {};
  try {
    return JSON.parse(text);
  } catch {
    return null; // signal parse failure
  }
}

/** Build a JSON HTTP response object (transport-agnostic). */
export function json(status, body) {
  return { status, body };
}

/** Resolve an env var from process.env with a fallback (empty string default). */
export function env(key, fallback = "") {
  const v = process.env && process.env[key];
  return v === undefined || v === null ? fallback : v;
}

// ── In-memory stores (swap for a real DB / provider later) ───────────────────
// Each store is just a Map so the API is runnable with zero infra. The standalone
// server and tests both pass their own store in, keeping this module pure.

export function createSubscribersStore() {
  return new Map(); // key: email -> { email, icp, subscribedAt }
}

export function createContactsStore() {
  return []; // array of { name, email, message, receivedAt }
}

export function createClicksStore() {
  return []; // array of { key, ts }
}

// ── Fixed-window rate limiter: 1 success window per (key) per windowMs ────────
// Returns true if the call is allowed, false if rate-limited. State lives in the
// passed `buckets` Map so it is injectable in tests.
export function rateLimit(buckets, key, windowMs) {
  const now = Date.now();
  const last = buckets.get(key);
  if (last != null && now - last < windowMs) return false;
  buckets.set(key, now);
  return true;
}

// ── Idempotency store ────────────────────────────────────────────────────────
// In-memory cache of (key -> { status, body, storedAt }) so duplicate requests
// with the same Idempotency-Key return the identical cached response. TTL is
// enforced at read time by `getIdempotencyResponse`.
export function createIdempotencyStore() {
  return new Map();
}

/** Generate a UUID v4 idempotency key (falls back if crypto is unavailable). */
export function idempotencyKey() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/** Record a response against a key (overwrites any prior entry). */
export function setIdempotencyResponse(store, key, response) {
  store.set(key, { ...response, storedAt: Date.now() });
}

/**
 * Return the cached response for `key`, or `undefined` if absent or expired.
 * `ttlMs` controls the freshness window; expired entries are evicted.
 */
export function getIdempotencyResponse(store, key, ttlMs = Infinity) {
  const entry = store.get(key);
  if (entry == null) return undefined;
  if (Date.now() - (entry.storedAt || 0) > ttlMs) {
    store.delete(key);
    return undefined;
  }
  const { storedAt, ...response } = entry;
  return response;
}

// ── Structured request/response logging ──────────────────────────────────────
// Lightweight, transport-agnostic log helpers. They no-op unless a `log` function
// is injected via opts, so they are safe in tests and in the standalone server.
export function logRequest({ method, url, headers = {}, body = null } = {}) {
  if (
    typeof process !== "undefined" &&
    process.env &&
    process.env.LOG_LEVEL === "debug"
  ) {
    // eslint-disable-next-line no-console
    console.debug("[register][req]", method, url, { headers, body });
  }
}

export function logResponse({ status, body = null } = {}) {
  if (
    typeof process !== "undefined" &&
    process.env &&
    process.env.LOG_LEVEL === "debug"
  ) {
    // eslint-disable-next-line no-console
    console.debug("[register][res]", status, { body });
  }
}
