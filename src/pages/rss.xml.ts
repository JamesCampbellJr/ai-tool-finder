// Auto-generated RSS feed (API_AND_DATA_SPEC.md §7): blog + guides, newest first.
import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { getAllPosts, getAllGuides } from "../lib/content";

export async function GET(context: APIContext) {
  const posts = await getAllPosts();
  const guides = await getAllGuides();
  const items = [
    ...posts.map((p) => ({
      title: p.title,
      description: p.description,
      link: `/blog/${p.slug}`,
      pubDate: new Date(p.pubDate),
    })),
    ...guides.map((g) => ({
      title: g.title,
      description: g.description,
      link: `/guides/${g.slug}`,
      pubDate: new Date(g.updated),
    })),
  ].sort((a, b) => (a.pubDate < b.pubDate ? 1 : -1));

  return rss({
    title: "AI Tool Finder",
    description: "Honest AI tool comparisons, reviews, and buying guides.",
    site: context.site ?? "https://ai-tool-finder.com",
    items,
  });
}
