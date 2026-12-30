import { Hono } from 'hono';
import { logger } from 'hono/logger';
import { serveStatic } from '@hono/node-server/serve-static';
import path from 'node:path';
import fs from 'node:fs';
import { csrfGuard, type AppEnv } from './auth';
import { publicRoutes } from './routes/public';
import { admin } from './routes/admin';

export function createApp(options: { serveStaticFiles: boolean }) {
  const app = new Hono<AppEnv>();

  app.use('*', logger());
  app.use('/api/*', csrfGuard);

  app.get('/api/health', (c) => c.json({ ok: true, time: new Date().toISOString() }));
  app.route('/api', publicRoutes);
  app.route('/api/admin', admin);

  // Images téléversées par l'administrateur
  const dataDir = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.resolve(process.cwd(), 'data');
  app.use('/uploads/*', serveStatic({ root: path.relative(process.cwd(), dataDir) }));
  app.all('/uploads/*', (c) => c.text('Introuvable', 404));

  if (options.serveStaticFiles) {
    const dist = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(dist)) {
      app.use('*', serveStatic({ root: path.relative(process.cwd(), dist) }));
      // Historique du routeur (URLs propres) : tout ce qui n'est ni /api ni un fichier renvoie l'application.
      app.get('*', serveStatic({ path: path.relative(process.cwd(), path.join(dist, 'index.html')) }));
    }
  }

  app.notFound((c) => {
    if (c.req.path.startsWith('/api/')) return c.json({ error: 'Ressource introuvable.' }, 404);
    // Ni API ni fichier : on renvoie l'application (routeur côté client, page 404 personnalisée).
    if (c.req.path.startsWith('/uploads/') || /\.[a-z0-9]{2,5}$/i.test(c.req.path)) return c.text('Introuvable', 404);
    return c.html(fs.readFileSync(path.resolve(process.cwd(), 'dist', 'index.html'), 'utf8'), 200);
  });
  app.onError((err, c) => {
    console.error('[api]', err);
    return c.json({ error: 'Erreur interne du serveur. Réessayez dans un instant.' }, 500);
  });
  return app;
}
