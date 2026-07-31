// src/api/click.mjs
// POST /api/click — affiliate click tracking (spec §5.3, optional analytics).
// 204 No Content always (fire-and-forget). Feeds a future dashboard. Optional;
// must not block launch. Pure handler appends to an injectable store.

import { parseJsonBody, createClicksStore } from "./_shared.mjs";

export function createClickHandler(opts = {}) {
  const stores = opts.stores || {};
  const clicks = stores.clicks || createClicksStore();

  return async function handleClick(args = {}) {
    const body =
      args.parsed !== undefined ? args.parsed : parseJsonBody(args.raw);
    if (body && typeof body === "object") {
      clicks.push({
        key: typeof body.key === "string" ? body.key : "unknown",
        ts: typeof body.ts === "string" ? body.ts : new Date().toISOString(),
      });
    }
    // 204 always, regardless of payload validity.
    return { status: 204, body: "" };
  };
}
