import { defineConfig } from 'astro/config';
import tailwind from '@astrojs/tailwind';

// Update `site` once the real domain is registered (see README §Provisioning).
// `site` drives canonical URLs, the auto-generated sitemap, and RSS links.
export default defineConfig({
  site: 'https://ai-tool-finder.com',
  integrations: [tailwind()],
  // Vercel/Netlify auto-detect Astro and set this automatically; kept explicit for clarity.
  output: 'static',
});
