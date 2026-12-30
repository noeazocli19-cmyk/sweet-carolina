// Compile l'API TypeScript en un bundle Node ESM (dist-server/index.mjs).
import { build } from 'esbuild';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');

await build({
  entryPoints: [path.join(root, 'server/index.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  outfile: path.join(root, 'dist-server', 'index.mjs'),
  external: ['@prisma/client', '.prisma/client', 'prisma'],
  sourcemap: false,
  logLevel: 'info',
  banner: {
    js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);",
  },
});
console.log('✔ API compilée dans dist-server/index.mjs');
