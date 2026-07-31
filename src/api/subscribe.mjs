// src/api/subscribe.mjs
// POST /api/subscribe — newsletter capture (spec §5.1, DEFERRED runtime endpoint).
// Pure handler: takes (input, deps) and returns a JSON response object. The
// Astro endpoint wrapper and the standalone Node server both call this.

import {
  isValidEmail,
  parseJsonBody,
  json,
  rateLimit,
  createSubscribersStore,
} from "./_shared.mjs";

const DEFAULT_WINDOW_MS = 5000; // 1 req / 5s / IP

export function createSubscribeHandler(opts = {}) {
  const stores = opts.stores || {};
  const subscribers = stores.subscribers || createSubscribersStore();
  const rateBuckets = stores.rateBuckets || new Map();
  const windowMs = opts.windowMs ?? DEFAULT_WINDOW_MS;

  /** @param {object} args
   *  - parsed: pre-parsed body object (tests), OR
   *  - raw: JSON string / Request (server), OR
   *  - ip: client key for rate limiting */
  return async function handleSubscribe(args = {}) {
    const ip = args.ip || "anonymous";
    if (!rateLimit(rateBuckets, `subscribe:${ip}`, windowMs)) {
      return json(429, { ok: false, error: "rate_limited" });
    }

    const body =
      args.parsed !== undefined ? args.parsed : parseJsonBody(args.raw);
    if (body === null) {
      return json(400, { ok: false, error: "invalid_json" });
    }

    const email = typeof body.email === "string" ? body.email.trim() : "";
    if (!isValidEmail(email)) {
      return json(400, { ok: false, error: "invalid_email" });
    }

    const icp = typeof body.icp === "string" ? body.icp : undefined;
    subscribers.set(email.toLowerCase(), {
      email: email.toLowerCase(),
      icp,
      subscribedAt: new Date().toISOString(),
    });

    // Integration point: forward to Buttondown / Mailchimp / ConvertKit using
    // NEWSLETTER_API_KEY. Kept as a no-op here so the endpoint is runnable with
    // zero config. See BACKEND_API.md §5.
    return json(200, {
      ok: true,
      message: "Subscribed. Check your inbox to confirm.",
    });
  };
}
