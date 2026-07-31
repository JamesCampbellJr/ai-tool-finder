// tests/api.test.mjs
// Contract tests for the §5 runtime API handlers (spec API_AND_DATA_SPEC.md §5).
// These exercise the SAME pure handlers used by the Astro endpoint wrappers and
// the standalone Node server, so a green run means the endpoints behave correctly
// end-to-end. No network / Astro runtime required.

import { describe, it, expect, beforeEach } from "vitest";
import { createSubscribeHandler } from "../src/api/subscribe.mjs";
import { createContactHandler } from "../src/api/contact.mjs";
import { createClickHandler } from "../src/api/click.mjs";
import {
  isValidEmail,
  parseJsonBody,
  rateLimit,
  createSubscribersStore,
  createContactsStore,
  createClicksStore,
} from "../src/api/_shared.mjs";

describe("shared helpers", () => {
  it("validates emails", () => {
    expect(isValidEmail("a@b.com")).toBe(true);
    expect(isValidEmail("nope")).toBe(false);
    expect(isValidEmail("")).toBe(false);
    expect(isValidEmail("  a@b.co ")).toBe(true);
  });

  it("parses json bodies, tolerating empty + malformed", () => {
    expect(parseJsonBody('{"a":1}')).toEqual({ a: 1 });
    expect(parseJsonBody("")).toEqual({});
    expect(parseJsonBody(null)).toEqual({});
    expect(parseJsonBody("{bad")).toBeNull();
    expect(parseJsonBody({ already: "object" })).toEqual({ already: "object" });
  });

  it("rate-limits within the window", () => {
    const buckets = new Map();
    expect(rateLimit(buckets, "k", 1000)).toBe(true);
    expect(rateLimit(buckets, "k", 1000)).toBe(false);
  });
});

describe("POST /api/subscribe", () => {
  let handler;
  let stores;
  beforeEach(() => {
    stores = { subscribers: createSubscribersStore(), rateBuckets: new Map() };
    handler = createSubscribeHandler({ stores, windowMs: 100000 });
  });

  it("accepts a valid email and stores it lowercased", async () => {
    const r = await handler({
      parsed: { email: "Me@Example.com" },
      ip: "1.2.3.4",
    });
    expect(r.status).toBe(200);
    expect(r.body.ok).toBe(true);
    expect(stores.subscribers.has("me@example.com")).toBe(true);
  });

  it("rejects a missing/invalid email with 400 invalid_email", async () => {
    const r = await handler({
      parsed: { email: "not-an-email" },
      ip: "1.2.3.4",
    });
    expect(r.status).toBe(400);
    expect(r.body.error).toBe("invalid_email");
  });

  it("rejects malformed json with 400 invalid_json", async () => {
    const r = await handler({ raw: "{not json", ip: "1.2.3.4" });
    expect(r.status).toBe(400);
    expect(r.body.error).toBe("invalid_json");
  });

  it("rate-limits repeat calls (1 req / window)", async () => {
    const r1 = await handler({ parsed: { email: "a@b.com" }, ip: "9.9.9.9" });
    const r2 = await handler({ parsed: { email: "a@b.com" }, ip: "9.9.9.9" });
    expect(r1.status).toBe(200);
    expect(r2.status).toBe(429);
    expect(r2.body.error).toBe("rate_limited");
  });
});

describe("POST /api/contact", () => {
  let handler;
  let stores;
  beforeEach(() => {
    stores = { contacts: createContactsStore(), rateBuckets: new Map() };
    handler = createContactHandler({ stores, windowMs: 100000 });
  });

  it("accepts a complete, valid message", async () => {
    const r = await handler({
      parsed: { name: "Bo", email: "bo@x.com", message: "hello there" },
      ip: "1.1.1.1",
    });
    expect(r.status).toBe(200);
    expect(r.body.ok).toBe(true);
    expect(stores.contacts.length).toBe(1);
  });

  it("rejects a missing name", async () => {
    const r = await handler({
      parsed: { email: "bo@x.com", message: "hi" },
      ip: "1.1.1.1",
    });
    expect(r.status).toBe(400);
    expect(r.body.error).toBe("missing_name");
  });

  it("rejects an invalid email", async () => {
    const r = await handler({
      parsed: { name: "Bo", email: "bad", message: "hi" },
      ip: "1.1.1.1",
    });
    expect(r.status).toBe(400);
    expect(r.body.error).toBe("invalid_email");
  });

  it("rejects messages over 2000 chars", async () => {
    const r = await handler({
      parsed: { name: "Bo", email: "bo@x.com", message: "x".repeat(2001) },
      ip: "1.1.1.1",
    });
    expect(r.status).toBe(400);
    expect(r.body.error).toBe("invalid_message");
  });
});

describe("POST /api/click", () => {
  it("always returns 204 and records the click", async () => {
    const stores = { clicks: createClicksStore() };
    const handler = createClickHandler({ stores });
    const r = await handler({
      parsed: { key: "jasper", ts: "2026-07-28T00:00:00Z" },
    });
    expect(r.status).toBe(204);
    expect(stores.clicks.length).toBe(1);
    expect(stores.clicks[0].key).toBe("jasper");

    // 204 even with garbage payload
    const r2 = await handler({ parsed: null });
    expect(r2.status).toBe(204);
  });
});
