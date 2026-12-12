// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

const site = process.env.PUBLIC_SITE_URL || 'https://tlrexpress.pe';

// https://astro.build/config
export default defineConfig({
  site,
  output: 'static',
  trailingSlash: 'always',
  compressHTML: true,
  build: {
    format: 'directory',
  },
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/404'),
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
    build: {
      // Keep vendor prefixes for the supported browser matrix.
      cssTarget: ['chrome111', 'edge111', 'firefox114', 'safari16.4', 'ios16.4'],
      // Emit every script as an external file. Astro otherwise inlines small
      // scripts into the HTML, and the strict CSP in public/_headers
      // (`script-src 'self'`, no 'unsafe-inline') would block them.
      assetsInlineLimit: 0,
    },
  },
});
