// src/api/register.mjs
// POST /api/register — domain registrar registration (spec §5.4).
// Pure handler: takes (input, deps) and returns a JSON response object.
// Includes idempotency deduplication — duplicate requests with the same
// Idempotency-Key return the cached response instead of creating a
// duplicate registration.
//
// Idempotency key resolution:
//   1. Header `Idempotency-Key` (preferred, explicit client control)
//   2. Auto-generated UUID v4 if header absent (server-side key)
//
// TTL for idempotency entries: configurable (default 24 hours).
// The handler stores the full response (status + body) so duplicate
// requests get the exact same result.

import {
  parseJsonBody,
  json,
  idempotencyKey,
  createIdempotencyStore,
  getIdempotencyResponse,
  setIdempotencyResponse,
  logRequest,
  logResponse,
} from "./_shared.mjs";

const DEFAULT_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const IDEMPOTENCY_HEADER = "idempotency-key";

export function createRegisterHandler(opts = {}) {
  const stores = opts.stores || {};
  const idempotencyStore =
    stores.idempotency || createIdempotencyStore();
  const ttlMs = opts.ttlMs ?? DEFAULT_TTL_MS;

  /**
   * @param {object} args
   *  - parsed: pre-parsed body object (tests), OR
   *  - raw: JSON string / Request (server), OR
   *  - idempotencyKey: explicit idempotency key from header
   *  - ip: client key for logging / rate limiting
   */
  return async function handleRegister(args = {}) {
    // ── Log the incoming request ──────────────────────────
    const rawBody =
      args.parsed !== undefined ? args.parsed : args.raw;
    const reqHeaders =
      args.headers || {};
    logRequest({
      method: "POST",
      url: "/api/register",
      headers: reqHeaders,
      body: rawBody,
    });

    // ── Resolve idempotency key ──────────────────────────
    const providedKey =
      args.idempotencyKey ||
      (args.headers && args.headers[IDEMPOTENCY_HEADER]) ||
      null;
    const key = providedKey || idempotencyKey();

    // ── Check for cached response ────────────────────────────────
    const cached = getIdempotencyResponse(idempotencyStore, key, ttlMs);
    if (cached !== undefined) {
      logResponse({ status: cached.status, body: cached.body });
      return { ...cached, idempotencyKey: key, cached: true };
    }

    // ── Parse body ───────────────────────────────────────────────
    const body =
      args.parsed !== undefined ? args.parsed : parseJsonBody(args.raw);
    if (body === null) {
      const resp = { status: 400, body: { ok: false, error: "invalid_json" } };
      setIdempotencyResponse(idempotencyStore, key, resp);
      logResponse({ status: resp.status, body: resp.body });
      return { ...resp, idempotencyKey: key, cached: false };
    }

    // ── Validate required fields ─────────────────────────────────
    const domain = typeof body.domain === "string" ? body.domain.trim() : "";
    const registrar =
      typeof body.registrar === "string" ? body.registrar.trim() : "";
    const contactEmail =
      typeof body.contactEmail === "string"
        ? body.contactEmail.trim()
        : "";

    if (!domain) {
      const resp = {
        status: 400,
        body: { ok: false, error: "missing_domain" },
      };
      setIdempotencyResponse(idempotencyStore, key, resp);
      logResponse({ status: resp.status, body: resp.body });
      return { ...resp, idempotencyKey: key, cached: false };
    }
    if (!registrar) {
      const resp = {
        status: 400,
        body: { ok: false, error: "missing_registrar" },
      };
      setIdempotencyResponse(idempotencyStore, key, resp);
      logResponse({ status: resp.status, body: resp.body });
      return { ...resp, idempotencyKey: key, cached: false };
    }
    if (!contactEmail) {
      const resp = {
        status: 400,
        body: { ok: false, error: "missing_contact_email" },
      };
      setIdempotencyResponse(idempotencyStore, key, resp);
      logResponse({ status: resp.status, body: resp.body });
      return { ...resp, idempotencyKey: key, cached: false };
    }

    // ── Process registration ─────────────────────────────────────
    // In a real deployment this would call the registrar API.
    // For now, store the registration record and return success.
    const projectEntityId = body.projectEntityId || null;
    const scope = projectEntityId || body.scope || null;
    const accountId = projectEntityId
      ? `reg-acct-${registrar}-${projectEntityId}`
      : null;

    const registration = {
      domain,
      registrar,
      contactEmail: contactEmail.toLowerCase(),
      tld: body.tld || ".com",
      registrationPeriodYears: body.registrationPeriodYears || 1,
      privacyProtection: body.privacyProtection ?? true,
      autoRenew: body.autoRenew ?? true,
      registeredAt: new Date().toISOString(),
      idempotencyKey: key,
    };

    const resp = {
      status: 201,
      body: {
        ok: true,
        account_id: accountId,
        scope: scope,
        registration,
        message: "Domain registration submitted.",
      },
    };
    setIdempotencyResponse(idempotencyStore, key, resp);
    logResponse({ status: resp.status, body: resp.body });
    return { ...resp, idempotencyKey: key, cached: false };
  };
}