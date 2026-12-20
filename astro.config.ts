import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

// https://astro.build/config
export default defineConfig({
  site: 'https://oxigram.dev',
  // The site is fully prerendered: no sessions, so the adapter skips its SESSION KV binding.
  session: false,
  adapter: cloudflare({
    // No runtime image transforms, so the adapter skips its IMAGES binding.
    imageService: 'passthrough',
  }),
});
