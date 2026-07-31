// src/api/contact.mjs
// POST /api/contact — contact form (spec §5.2, DEFERRED runtime endpoint).
// Pure handler returning a JSON response object. Falls back to a mailto link on
// the page when no provider is configured (handled by the page, not this fn).

import {
  isValidEmail,
  parseJsonBody,
  json,
  rateLimit,
  createContactsStore,
} from "./_shared.mjs";

const DEFAULT_WINDOW_MS = 10000; // be a bit gentler than subscribe
const MAX_MESSAGE = 2000;

export function createContactHandler(opts = {}) {
  const stores = opts.stores || {};
  const contacts = stores.contacts || createContactsStore();
  const rateBuckets = stores.rateBuckets || new Map();
  const windowMs = opts.windowMs ?? DEFAULT_WINDOW_MS;
  const toEmail = opts.toEmail || ""; // CONTACT_TO_EMAIL when provider configured

  return async function handleContact(args = {}) {
    const ip = args.ip || "anonymous";
    if (!rateLimit(rateBuckets, `contact:${ip}`, windowMs)) {
      return json(429, { ok: false, error: "rate_limited" });
    }

    const body =
      args.parsed !== undefined ? args.parsed : parseJsonBody(args.raw);
    if (body === null) {
      return json(400, { ok: false, error: "invalid_json" });
    }

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const message = typeof body.message === "string" ? body.message : "";

    if (!name) return json(400, { ok: false, error: "missing_name" });
    if (!isValidEmail(email))
      return json(400, { ok: false, error: "invalid_email" });
    if (!message || message.length > MAX_MESSAGE) {
      return json(400, { ok: false, error: "invalid_message" });
    }

    contacts.push({
      name,
      email,
      message,
      to: toEmail || undefined,
      receivedAt: new Date().toISOString(),
    });

    // Integration point: forward via Resend/SendGrid using CONTACT_TO_EMAIL, or
    // log to an issue tracker. No-op here so it runs with zero config.
    return json(200, { ok: true });
  };
}
