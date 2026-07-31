// OPTIONAL runtime endpoint: POST /api/click — affiliate click analytics (§5.3).
// Always 204. Feeds a future dashboard. Deferred; does not affect static build.
export const prerender = false;

export async function POST(_request: Request): Promise<Response> {
  // Stub: record { key, ts } to a future analytics sink.
  return new Response(null, { status: 204 });
}
