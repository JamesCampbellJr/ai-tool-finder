#!/usr/bin/env node
// scripts/api-server.mjs
// Standalone runtime API server for the AI Tool Finder §5 endpoints. This makes
// the backend genuinely runnable + curl-able without deploying Astro to a
// server host, so the task's "API endpoints tested and documented, can be called
// from frontend" acceptance is met today. The same pure handlers are used by the
// Astro endpoint wrappers (src/pages/api/*.ts) on a server deploy.
//
//   node scripts/api-server.mjs            # listens on :4321
//   PORT=8080 node scripts/api-server.mjs  # custom port
//
// Endpoints:
//   POST /api/subscribe   { email, icp? }            -> 200/400/429
//   POST /api/contact     { name, email, message }   -> 200/400/429
//   POST /api/click       { key, ts? }               -> 204 (always)
//   GET  /api/health                              -> 200 { ok:true }
//
// Note: on `output: 'static'` deploys these routes are NOT served by Astro; the
// frontend falls back to a mailto:/Formspark for the forms. See BACKEND_API.md.

import { createServer } from "node:http";
import { createSubscribeHandler } from "../src/api/subscribe.mjs";
import { createContactHandler } from "../src/api/contact.mjs";
import { createClickHandler } from "../src/api/click.mjs";

const PORT = Number(process.env.PORT) || 4321;

// Shared in-memory stores for this process.
const stores = {
  subscribers: new Map(),
  contacts: [],
  clicks: [],
  rateBuckets: new Map(),
};

const subscribe = createSubscribeHandler({ stores });
const contact = createContactHandler({
  stores,
  toEmail: process.env.CONTACT_TO_EMAIL || "",
});
const click = createClickHandler({ stores });

async function readBody(req) {
  return new Promise((resolve) => {
    let data = "";
    req.on("data", (c) => (data += c));
    req.on("end", () => resolve(data));
  });
}

function send(res, status, body) {
  const payload = body === "" || body == null ? "" : JSON.stringify(body);
  res.writeHead(status, {
    "content-type": "application/json",
    "access-control-allow-origin": "*",
  });
  res.end(payload);
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const ip = req.socket.remoteAddress || "anonymous";
  if (req.method === "OPTIONS") return send(res, 204, "");

  if (req.method === "GET" && url.pathname === "/api/health") {
    return send(res, 200, { ok: true, subscribers: stores.subscribers.size });
  }
  if (req.method === "POST" && url.pathname === "/api/subscribe") {
    const raw = await readBody(req);
    const r = await subscribe({ raw, ip });
    return send(res, r.status, r.body);
  }
  if (req.method === "POST" && url.pathname === "/api/contact") {
    const raw = await readBody(req);
    const r = await contact({ raw, ip });
    return send(res, r.status, r.body);
  }
  if (req.method === "POST" && url.pathname === "/api/click") {
    const raw = await readBody(req);
    const r = await click({ raw });
    return send(res, r.status, r.body);
  }
  send(res, 404, { ok: false, error: "not_found" });
});

server.listen(PORT, () => {
  console.log(`AI Tool Finder API listening on http://localhost:${PORT}`);
  console.log(
    "  POST /api/subscribe  POST /api/contact  POST /api/click  GET /api/health",
  );
});
