import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: process.env.SITE_ORIGIN || 'http://localhost:4321',
  base: process.env.SITE_BASE || '/',
  output: 'static',
  trailingSlash: 'always',
  integrations: [sitemap({ filter: (url) => !/\/(dossier|search|workspace)\//.test(url) })],
  build: { inlineStylesheets: 'never' },
});
