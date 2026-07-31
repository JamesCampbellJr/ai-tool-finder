// DEFERRED runtime endpoint: POST /api/contact (API_AND_DATA_SPEC.md §5.2).
//
// Inert for the static build; becomes live on Vercel/Netlify when CONTACT_TO_EMAIL
// + a mail provider key (RESEND_API_KEY) are set. Without a provider it returns
// "not_configured" so the page can render a mailto: fallback instead.

interface ContactBody {
  name?: string;
  email?: string;
  message?: string;
}

export const prerender = false;

export async function POST(request: Request): Promise<Response> {
  let body: ContactBody;
  try {
    body = (await request.json()) as ContactBody;
  } catch {
    return json({ ok: false, error: "invalid_body" }, 400);
  }

  const name = (body.name || "").trim();
  const email = (body.email || "").trim();
  const message = (body.message || "").trim();

  if (!name || !email || !message) {
    return json({ ok: false, error: "missing_fields" }, 400);
  }
  if (message.length > 2000) {
    return json({ ok: false, error: "message_too_long" }, 400);
  }

  const resendKey = import.meta.env.RESEND_API_KEY;
  const toEmail = import.meta.env.CONTACT_TO_EMAIL;
  if (!resendKey || !toEmail) {
    return json(
      {
        ok: false,
        error: "not_configured",
        message: "Contact form not configured.",
      },
      503,
    );
  }

  // Forward via Resend/SendGrid here (key stays server-side). Stub for now.
  return json({ ok: true }, 200);
}

function json(payload: unknown, status: number): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "content-type": "application/json" },
  });
}
