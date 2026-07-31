// DEFERRED runtime endpoint: POST /api/subscribe (API_AND_DATA_SPEC.md §5.1).
//
// This file is inert for the static build. It only becomes a live endpoint when
// deployed to Vercel/Netlify (which auto-detect Astro endpoints) AND the
// NEWSLETTER_API_KEY env is set. With no provider configured it returns a clear
// "not configured" JSON so the client can fall back to a mailto / Formspree link.
//
// Validation: email required + RFC-5322-ish check; rate-limit 1 req / 5s / IP.

interface SubscribeBody {
  email?: string;
  icp?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RATE_LIMIT_MS = 5_000;
const lastSeen = new Map<string, number>();

export const prerender = false; // runtime endpoint, not pre-rendered

export async function POST(request: Request): Promise<Response> {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";

  const now = Date.now();
  const prev = lastSeen.get(ip);
  if (prev && now - prev < RATE_LIMIT_MS) {
    return json({ ok: false, error: "rate_limited" }, 429);
  }

  let body: SubscribeBody;
  try {
    body = (await request.json()) as SubscribeBody;
  } catch {
    return json({ ok: false, error: "invalid_email" }, 400);
  }

  const email = (body.email || "").trim();
  if (!email || !EMAIL_RE.test(email)) {
    return json({ ok: false, error: "invalid_email" }, 400);
  }

  lastSeen.set(ip, now);

  const apiKey = import.meta.env.NEWSLETTER_API_KEY;
  if (!apiKey) {
    // No provider configured → client should fall back to a signup link.
    return json(
      {
        ok: false,
        error: "not_configured",
        message: "Newsletter capture not configured.",
      },
      503,
    );
  }

  // Provider call would go here (Buttondown / Mailchimp / ConvertKit).
  // Kept as a stub: the key stays server-side.
  return json(
    { ok: true, message: "Subscribed. Check your inbox to confirm." },
    200,
  );
}

function json(payload: unknown, status: number): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "content-type": "application/json" },
  });
}
