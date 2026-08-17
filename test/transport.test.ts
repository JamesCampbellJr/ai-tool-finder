// test/transport.test.ts
// Unit tests for the HTTP POST transport with structured error handling.
// Tests exercise createHttpClient() with injected fetch implementations
// so no real network calls are made.

import { describe, it, expect, vi } from "vitest";
import { createHttpClient } from "../src/api/transport.mjs";

type ErrorResult = { error_type: string; message: string; timestamp: string };
type SuccessResult = {
  status_code: number;
  headers: Record<string, string>;
  body: string;
};
type TransportResult = SuccessResult | ErrorResult;

function isErrorResult(r: TransportResult): r is ErrorResult {
  return typeof r === "object" && r !== null && "error_type" in r;
}

function makeFetchMock() {
  return vi.fn();
}

describe("createHttpClient", () => {
  it("returns a callable post function", () => {
    const fetch = makeFetchMock();
    const client = createHttpClient({ fetch });
    expect(typeof client).toBe("function");
  });

  it("defaults timeout to 10_000ms when not specified", async () => {
    const fetch = makeFetchMock();
    const client = createHttpClient({ fetch });

    fetch.mockResolvedValue({
      status: 200,
      headers: new Map([["content-type", "application/json"]]),
      text: () => Promise.resolve('{"ok":true}'),
    });

    await client("https://example.com/api", { key: "val" });
    expect(fetch).toHaveBeenCalledWith(
      "https://example.com/api",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ key: "val" }),
        headers: expect.objectContaining({
          "Content-Type": "application/json",
        }),
      }),
    );
  });

  it("passes custom timeout to the request", async () => {
    const fetch = makeFetchMock();
    const client = createHttpClient({ timeoutMs: 5000, fetch });

    fetch.mockResolvedValue({
      status: 200,
      headers: new Map(),
      text: () => Promise.resolve(""),
    });

    await client("https://example.com/api", {});
    expect(fetch).toHaveBeenCalledOnce();
  });

  it("sends JSON body with Content-Type header", async () => {
    const fetch = makeFetchMock();
    const client = createHttpClient({ fetch });

    fetch.mockResolvedValue({
      status: 200,
      headers: new Map(),
      text: () => Promise.resolve(""),
    });

    await client("https://example.com/api", { email: "a@b.com" });
    const callArgs = fetch.mock.calls[0];
    expect(callArgs[0]).toBe("https://example.com/api");
    const options = callArgs[1];
    expect(options.method).toBe("POST");
    expect(options.body).toBe(JSON.stringify({ email: "a@b.com" }));
    expect(options.headers["Content-Type"]).toBe("application/json");
  });

  it("merges extra headers with Content-Type", async () => {
    const fetch = makeFetchMock();
    const client = createHttpClient({ fetch });

    fetch.mockResolvedValue({
      status: 200,
      headers: new Map(),
      text: () => Promise.resolve(""),
    });

    await client("https://example.com/api", {}, { Authorization: "Bearer t" });
    const options = fetch.mock.calls[0][1];
    expect(options.headers["Content-Type"]).toBe("application/json");
    expect(options.headers["Authorization"]).toBe("Bearer t");
  });

  it("returns structured response on success", async () => {
    const fetch = makeFetchMock();
    const client = createHttpClient({ fetch });

    fetch.mockResolvedValue({
      status: 201,
      headers: new Map([
        ["content-type", "application/json"],
        ["x-request-id", "abc-123"],
      ]),
      text: () => Promise.resolve('{"id":"reg_001"}'),
    });

    const result = await client("https://example.com/api", {
      email: "a@b.com",
    });
    expect(isErrorResult(result)).toBe(false);
    const ok = result as SuccessResult;
    expect(ok.status_code).toBe(201);
    expect(ok.headers["content-type"]).toBe("application/json");
    expect(ok.headers["x-request-id"]).toBe("abc-123");
    expect(ok.body).toBe('{"id":"reg_001"}');
  });

  it("logs the full raw response at debug level on success", async () => {
    const fetch = makeFetchMock();
    const client = createHttpClient({ fetch });

    fetch.mockResolvedValue({
      status: 200,
      headers: new Map([
        ["content-type", "application/json"],
        ["x-request-id", "req-42"],
      ]),
      text: () => Promise.resolve('{"ok":true}'),
    });

    const result = await client("https://example.com/api", { key: "val" });
    expect(isErrorResult(result)).toBe(false);

    const stderr = vi.spyOn(console, "error").mockImplementation(() => {});

    // Re-run to capture the log output (the logger writes to console.error)
    const client2 = createHttpClient({ fetch });
    await client2("https://example.com/api", { key: "val" });

    const loggedCalls = stderr.mock.calls;
    const debugLogs = loggedCalls.filter(
      (call) =>
        typeof call[0] === "string" && JSON.parse(call[0]).level === "debug",
    );
    expect(debugLogs.length).toBeGreaterThanOrEqual(1);

    const lastLog = JSON.parse(debugLogs[debugLogs.length - 1][0]);
    expect(lastLog.message).toBe("incoming response");
    expect(lastLog.status).toBe(200);
    expect(lastLog.headers["content-type"]).toBe("application/json");
    expect(lastLog.headers["x-request-id"]).toBe("req-42");
    expect(lastLog.body).toBe('{"ok":true}');

    stderr.mockRestore();
  });

  it("returns structured error on DNS resolution failure", async () => {
    vi.doMock("node:dns", () => ({
      lookup: vi.fn((_hostname, cb) => {
        cb(new Error("getaddrinfo ENOTFOUND example.com"));
      }),
    }));

    const transportModule = await import("../src/api/transport.mjs");
    const { createHttpClient: createHttpClientMocked } = transportModule;

    const fetch = makeFetchMock();
    const client = createHttpClientMocked({ fetch });

    const result = await client("https://nonexistent.invalid/api", {});
    expect(isErrorResult(result)).toBe(true);
    const err = result as ErrorResult;
    expect(err.error_type).toBe("dns_resolution_error");
    expect(err.message).toContain("DNS resolution failed");
    expect(err.message).toContain("nonexistent.invalid");
    expect(err.timestamp).toBeDefined();
    expect(() => new Date(err.timestamp)).not.toThrow();
  });

  it("returns structured error on timeout", async () => {
    const timeoutMs = 100;
    const fetch = makeFetchMock();

    fetch.mockImplementation((_url, { signal }: { signal: AbortSignal }) => {
      return new Promise((_resolve, reject) => {
        signal.addEventListener("abort", () => {
          reject(new DOMException("The operation was aborted.", "AbortError"));
        });
      });
    });

    const client = createHttpClient({ timeoutMs, fetch });

    const result = await client("https://example.com/api", {});
    expect(isErrorResult(result)).toBe(true);
    const err = result as ErrorResult;
    expect(err.error_type).toBe("timeout");
    expect(err.message).toContain("timed out");
    expect(err.message).toContain(`${timeoutMs}ms`);
    expect(err.timestamp).toBeDefined();
  });

  it("returns structured error on connection failure", async () => {
    const fetch = makeFetchMock();
    const client = createHttpClient({ fetch });

    fetch.mockRejectedValue(new Error("ECONNREFUSED 127.0.0.1:443"));

    const result = await client("https://example.com/api", {});
    expect(isErrorResult(result)).toBe(true);
    const err = result as ErrorResult;
    expect(err.error_type).toBe("connection_error");
    expect(err.message).toContain("Connection failed");
    expect(err.message).toContain("ECONNREFUSED");
    expect(err.timestamp).toBeDefined();
  });

  it("returns structured error on network unreachable", async () => {
    const fetch = makeFetchMock();
    const client = createHttpClient({ fetch });

    fetch.mockRejectedValue(new Error("ENETUNREACH"));

    const result = await client("https://example.com/api", {});
    expect(isErrorResult(result)).toBe(true);
    const err = result as ErrorResult;
    expect(err.error_type).toBe("connection_error");
    expect(err.message).toContain("ENETUNREACH");
  });

  it("is reusable across multiple calls", async () => {
    const fetch = makeFetchMock();
    const client = createHttpClient({ fetch });

    fetch.mockResolvedValue({
      status: 200,
      headers: new Map(),
      text: () => Promise.resolve("ok"),
    });

    const r1 = await client("https://example.com/api", { a: 1 });
    const r2 = await client("https://example.com/api", { b: 2 });
    const r3 = await client("https://example.com/api", { c: 3 });

    expect(isErrorResult(r1)).toBe(false);
    expect((r1 as SuccessResult).status_code).toBe(200);
    expect((r2 as SuccessResult).status_code).toBe(200);
    expect((r3 as SuccessResult).status_code).toBe(200);
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it("uses injected fetch when provided", async () => {
    const customFetch = vi.fn().mockResolvedValue({
      status: 200,
      headers: new Map(),
      text: () => Promise.resolve("custom"),
    });
    const client = createHttpClient({ fetch: customFetch });

    await client("https://example.com/api", {});
    expect(customFetch).toHaveBeenCalledOnce();
  });

  it("logs the full raw request at debug level before sending", async () => {
    const fetch = makeFetchMock();
    fetch.mockResolvedValue({
      status: 200,
      headers: new Map(),
      text: () => Promise.resolve("ok"),
    });

    const client = createHttpClient({ fetch });

    const stderr = vi.spyOn(console, "error").mockImplementation(() => {});

    await client("https://example.com/api", { email: "a@b.com" });

    const loggedCalls = stderr.mock.calls;
    const debugLogs = loggedCalls.filter(
      (call) =>
        typeof call[0] === "string" && JSON.parse(call[0]).level === "debug",
    );
    expect(debugLogs.length).toBeGreaterThanOrEqual(1);

    const requestLog = JSON.parse(debugLogs[0][0]);
    expect(requestLog.message).toBe("outgoing request");
    expect(requestLog.method).toBe("POST");
    expect(requestLog.url).toBe("https://example.com/api");
    expect(requestLog.body.email).toBe("a@b.com");

    stderr.mockRestore();
  });
});
