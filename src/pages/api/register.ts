// POST /api/register — domain registrar registration (spec §5.4).
// Runtime endpoint; inert for the static build. Becomes live on
// Vercel/Netlify when deployed. On a static host the page falls
// back to a mailto:/Formspark link.
//
// Idempotency: the handler reads the `Idempotency-Key` header.
// If absent, a UUID v4 is generated server-side. Duplicate
// requests with the same key return the cached response.

import { createRegisterHandler } from "../../api/register.mjs";

export const prerender = false;

const handler = createRegisterHandler({
  ttlMs: 24 * 60 * 60 * 1000, // 24 hours
});

export async function POST(request: Request): Promise<Response> {
  let raw: string | null = null;
  try {
    raw = await request.text();
  } catch {
    // body may be empty or unreadable
  }

  const idempotencyKey =
    request.headers.get("idempotency-key") || undefined;

  const r = await handler({
    raw,
    headers: idempotencyKey
      ? { "idempotency-key": idempotencyKey }
      : {},
    ip:
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "unknown",
  });

  return new Response(JSON.stringify(r.body), {
    status: r.status,
    headers: {
      "content-type": "application/json",
      "access-control-allow-origin": "*",
      ...(r.idempotencyKey
        ? { "idempotency-key": r.idempotencyKey }
        : {}),
    },
  });
}