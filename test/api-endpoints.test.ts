// Tests for the §5 runtime endpoint handlers (src/api/*.mjs). These are pure,
// transport-agnostic functions shared by both the Astro endpoint wrappers and
// the standalone Node server (scripts/api-server.mjs), so they're testable under
// vitest without deploying anything.
import { describe, it, expect } from "vitest";
import { createSubscribeHandler } from "../src/api/subscribe.mjs";
import { createContactHandler } from "../src/api/contact.mjs";
import { createClickHandler } from "../src/api/click.mjs";
import { isValidEmail, parseJsonBody, rateLimit } from "../src/api/_shared.mjs";

function makeStores() {
  return {
    subscribers: new Map(),
    contacts: [],
    clicks: [],
    rateBuckets: new Map(),
  };
}

describe("§5 shared helpers", () => {
  it("isValidEmail accepts and rejects", () => {
    expect(isValidEmail("a@b.com")).toBe(true);
    expect(isValidEmail("nope")).toBe(false);
    expect(isValidEmail("")).toBe(false);
  });
  it("parseJsonBody tolerates empty / malformed", () => {
    expect(parseJsonBody("")).toEqual({});
    expect(parseJsonBody("{}")).toEqual({});
    expect(parseJsonBody("not json")).toBeNull();
    expect(parseJsonBody({ a: 1 })).toEqual({ a: 1 });
  });
  it("rateLimit allows then blocks within window", () => {
    const buckets = new Map();
    expect(rateLimit(buckets, "k", 1000)).toBe(true);
    expect(rateLimit(buckets, "k", 1000)).toBe(false);
  });
});

describe("§5.1 POST /api/subscribe", () => {
  it("accepts a valid email", async () => {
    const h = createSubscribeHandler({ stores: makeStores() });
    const r = await h({ parsed: { email: "me@example.com" }, ip: "1.1.1.1" });
    expect(r.status).toBe(200);
    expect(r.body.ok).toBe(true);
  });
  it("rejects invalid email with 400", async () => {
    const h = createSubscribeHandler({ stores: makeStores() });
    const r = await h({ parsed: { email: "bad" }, ip: "1.1.1.2" });
    expect(r.status).toBe(400);
    expect(r.body.error).toBe("invalid_email");
  });
  it("rate-limits repeat calls (1 / 5s / IP)", async () => {
    const h = createSubscribeHandler({ stores: makeStores() });
    const ip = "1.1.1.3";
    expect((await h({ parsed: { email: "a@b.com" }, ip })).status).toBe(200);
    const r2 = await h({ parsed: { email: "c@d.com" }, ip });
    expect(r2.status).toBe(429);
    expect(r2.body.error).toBe("rate_limited");
  });
  it("accepts optional icp field", async () => {
    const stores = makeStores();
    const h = createSubscribeHandler({ stores });
    await h({ parsed: { email: "x@y.com", icp: "student" }, ip: "1.1.1.4" });
    expect(stores.subscribers.get("x@y.com").icp).toBe("student");
  });
});

describe("§5.2 POST /api/contact", () => {
  it("accepts a complete message", async () => {
    const h = createContactHandler({
      stores: makeStores(),
      toEmail: "hi@site.com",
    });
    const r = await h({
      parsed: { name: "Bo", email: "bo@ex.com", message: "Hello there" },
      ip: "2.2.2.2",
    });
    expect(r.status).toBe(200);
    expect(r.body.ok).toBe(true);
  });
  it("rejects missing name", async () => {
    const h = createContactHandler({ stores: makeStores() });
    const r = await h({
      parsed: { email: "bo@ex.com", message: "hi" },
      ip: "2.2.2.3",
    });
    expect(r.status).toBe(400);
    expect(r.body.error).toBe("missing_name");
  });
  it("rejects over-long message (>2000)", async () => {
    const h = createContactHandler({ stores: makeStores() });
    const r = await h({
      parsed: { name: "Bo", email: "bo@ex.com", message: "x".repeat(2001) },
      ip: "2.2.2.4",
    });
    expect(r.status).toBe(400);
    expect(r.body.error).toBe("invalid_message");
  });
  it("rejects bad email", async () => {
    const h = createContactHandler({ stores: makeStores() });
    const r = await h({
      parsed: { name: "Bo", email: "nope", message: "hi" },
      ip: "2.2.2.5",
    });
    expect(r.status).toBe(400);
    expect(r.body.error).toBe("invalid_email");
  });
});

describe("§5.3 POST /api/click", () => {
  it("always returns 204 and records the click", async () => {
    const stores: any = makeStores();
    const h = createClickHandler({ stores });
    const r = await h({
      parsed: { key: "jasper", ts: "2026-07-28T00:00:00Z" },
    });
    expect(r.status).toBe(204);
    expect(stores.clicks).toHaveLength(1);
    expect(stores.clicks[0].key).toBe("jasper");
  });
  it("records even with empty body", async () => {
    const stores: any = makeStores();
    const h = createClickHandler({ stores });
    const r = await h({ parsed: {} });
    expect(r.status).toBe(204);
    expect(stores.clicks[0].key).toBe("unknown");
  });
});
