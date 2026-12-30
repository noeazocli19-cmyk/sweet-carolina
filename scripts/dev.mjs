// Démarre l'API (tsx watch, port 3001) et le front Vite (port 3000, proxy /api et /uploads).
// Multiplateforme : Windows (tsx.cmd via shell), macOS et Linux.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const isWin = process.platform === 'win32';
const bin = (name) => path.join(root, 'node_modules', '.bin', isWin ? `${name}.cmd` : name);
const quote = (s) => (isWin ? `"${s}"` : s);
const procs = [];

function run(name, cmdPath, args, extraEnv = {}) {
  // Windows : les shims .cmd exigent un shell. Unix : exécutable + tableau d'arguments.
  const p = isWin
    ? spawn([quote(cmdPath), ...args.map((a) => (/\s/.test(a) ? `"${a}"` : a))].join(' '), {
        cwd: root, stdio: 'inherit', shell: true,
        env: { ...process.env, FORCE_COLOR: '0', NO_COLOR: '1', ...extraEnv },
      })
    : spawn(cmdPath, args, {
        cwd: root, stdio: 'inherit',
        env: { ...process.env, FORCE_COLOR: '0', NO_COLOR: '1', ...extraEnv },
      });
  p.on('exit', (code) => console.log(`[${name}] exited with code ${code}`));
  p.on('error', (e) => console.error(`[${name}] impossible de démarrer :`, e.message));
  procs.push(p);
  return p;
}

run('api', bin('tsx'), ['watch', '--ignore', 'data', '--ignore', 'public', '--ignore', 'dist', 'server/index.ts'], { API_PORT: '3001', API_ONLY: '1' });
run('web', bin('vite'), ['--host', '0.0.0.0', '--port', '3000', '--strictPort']);

fs.mkdirSync(path.join(root, 'data'), { recursive: true });
fs.writeFileSync(path.join(root, 'data', 'dev.pid'), String(process.pid));

const shutdown = () => {
  for (const p of procs) {
    try {
      if (isWin) p.kill();
      else process.kill(-p.pid, 'SIGTERM');
    } catch {
      p.kill('SIGTERM');
    }
  }
  setTimeout(() => process.exit(0), 500);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);