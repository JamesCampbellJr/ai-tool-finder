// Auto-generated robots.txt (API_AND_DATA_SPEC.md §7): allow all, point to sitemap.
export const prerender = true;
export function GET() {
  const sitemapUrl = "https://ai-tool-finder.com/sitemap-index.xml";
  const body = `User-agent: *\nAllow: /\n\nSitemap: ${sitemapUrl}\n`;
  return new Response(body, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
