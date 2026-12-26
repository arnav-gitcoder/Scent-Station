import { defineConfig } from 'vite';

// Vercel provides the public address while it builds. Set SITE_URL yourself to build for another host.
const host = process.env.SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);

/** Fills in the site's address where links must be absolute. Without one, those tags are left out. */
const siteUrl = {
  name: 'site-url',
  transformIndexHtml: { order: 'pre', handler: (html) => (host ? html.replaceAll('%SITE_URL%', host.replace(/\/$/, '')) : html.replace(/^.*%SITE_URL%.*\n/gm, '')) },
};

export default defineConfig({
  base: './',
  plugins: [siteUrl],
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  // Libraries that are imported late. Listing them stops the first `npm run dev` from reloading the page halfway through.
  optimizeDeps: { include: ['three', 'three/addons/geometries/RoundedBoxGeometry.js', 'three/addons/utils/BufferGeometryUtils.js', 'gsap', 'gsap/ScrollTrigger', 'lenis', 'lucide'] },
  server: { warmup: { clientFiles: ['./src/main.js', './src/components/*.js', './src/animations/*.js', './src/three/*.js'] } },
});
