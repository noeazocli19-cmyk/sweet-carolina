import { serve } from '@hono/node-server';
import fs from 'node:fs';
import path from 'node:path';
import { createApp } from './app';

const port = Number(process.env.API_PORT ?? process.env.PORT ?? 3000);
const hostname = process.env.HOST || '0.0.0.0';
// En développement, Vite sert le front (port 3000) et proxyfie /api vers ce serveur.
const serveStaticFiles = process.env.API_ONLY !== '1' && fs.existsSync(path.resolve(process.cwd(), 'dist', 'index.html'));

const app = createApp({ serveStaticFiles });

serve({ fetch: app.fetch, port, hostname }, (info) => {
  console.log(`✔ API SWEET CAROLINA : http://${hostname}:${info.port}${serveStaticFiles ? ' (front + API)' : ' (API seule)'}`);
});
