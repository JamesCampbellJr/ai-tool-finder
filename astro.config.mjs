import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import tailwind from "@astrojs/tailwind";
import sitemap from "@astrojs/sitemap";

// `site` drives canonical URLs, the auto-generated sitemap, and RSS links.
export default defineConfig({
  site: "https://ai-tool-finder.com",
  integrations: [mdx(), tailwind(), sitemap()],
  // Vercel/Netlify auto-detect Astro and set this automatically; kept explicit for clarity.
  output: "static",
  // In-site search (spec §4.4) is powered by Pagefind, run as a postbuild step:
  //   pagefind --site dist   (see "scripts": { "build": "astro build && node_modules/.bin/pagefind --site dist" })
  // Pagefind builds its static index from the rendered HTML so no runtime server is needed.
});
