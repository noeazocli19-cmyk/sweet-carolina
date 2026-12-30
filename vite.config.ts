import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';
import fs from 'node:fs';
import type { Plugin } from 'vite';

const API = process.env.API_ORIGIN ?? 'http://localhost:3001';

const SITE_URL = (process.env.SITE_URL || '').replace(/\/$/, '');

function absoluteUrlsPlugin(): Plugin {
  return {
    name: 'sweet-carolina:absolute-urls',
    apply: 'build',
    closeBundle() {
      const file = path.resolve(import.meta.dirname, 'dist', 'sitemap.xml');
      if (!SITE_URL || !fs.existsSync(file)) return;
      fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(/<loc>\/(.*?)<\/loc>/g, `<loc>${SITE_URL}/$1</loc>`).replace('Sitemap: /sitemap.xml', `Sitemap: ${SITE_URL}/sitemap.xml`));
      const robots = path.resolve(import.meta.dirname, 'dist', 'robots.txt');
      if (fs.existsSync(robots)) fs.writeFileSync(robots, fs.readFileSync(robots, 'utf8').replace('Sitemap: /sitemap.xml', `Sitemap: ${SITE_URL}/sitemap.xml`));
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), absoluteUrlsPlugin()],
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, 'src'), '@shared': path.resolve(import.meta.dirname, 'shared') },
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    // La passerelle de préview envoie un en-tête Host différent : on accepte tout hôte.
    allowedHosts: true,
    proxy: {
      '/api': { target: API, changeOrigin: true },
      '/uploads': { target: API, changeOrigin: true },
    },
    hmr: { overlay: false },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 1600,
  },

});
