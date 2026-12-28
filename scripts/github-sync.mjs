import { execFileSync } from 'node:child_process';
import { readFileSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const git = (args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', windowsHide: true, maxBuffer: 16 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] }).trimEnd();
const lock = path.resolve(root, git(['rev-parse', '--git-path', 'sportpro-sync.lock']));
function acquireLock() {
  try { writeFileSync(lock, String(process.pid), { flag: 'wx' }); return true; }
  catch (err) {
    if (err.code !== 'EEXIST') throw err;
    try { process.kill(Number(readFileSync(lock, 'utf8')), 0); return false; }
    catch { unlinkSync(lock); writeFileSync(lock, String(process.pid), { flag: 'wx' }); return true; }
  }
}
if (!acquireLock()) { console.log('[GitHub] Ya hay una sincronización activa.'); process.exit(0); }
process.on('exit', () => { try { if (readFileSync(lock, 'utf8') === String(process.pid)) unlinkSync(lock); } catch {} });
const split = (s) => s.split('\0').filter(Boolean);
const rootFiles = new Set(['package.json', 'package-lock.json', 'server.ts', 'vite.config.ts', 'vercel.json', 'tsconfig.json', 'index.html', 'firebase-applet-config.json', 'firebase-blueprint.json', 'eslint.config.js', '.gitignore', '.env.example', 'README.md', 'MIGRACION-CLOUD.md', 'SUPABASE-VERCEL.md', 'Abrir-SportPro.cmd', 'metadata.json', 'bun.lock']);
function projectFile(file) {
  if (file.split('/').some((part) => part === 'node_modules' || part.startsWith('.') && part !== '.env.example' && part !== '.gitignore')) return false;
  return rootFiles.has(file) || ['src/', 'public/', 'tests/', 'scripts/', 'api/'].some((prefix) => file.startsWith(prefix));
}
function changes() {
  return [...new Set([
    ...split(git(['diff', '--name-only', '--no-renames', '-z', 'HEAD'])),
    ...split(git(['ls-files', '--others', '--exclude-standard', '-z'])),
  ])].filter(projectFile).sort();
}
function fingerprint(files) {
  return files.map((file) => {
    try { const s = statSync(path.join(root, file)); return `${file}:${s.size}:${s.mtimeMs}`; }
    catch { return `${file}:deleted`; }
  }).join('\n');
}
let previous = '';
let stableSince = Date.now();
let lastError = '';
let nextAttempt = 0;
function tick() {
  try {
    if (git(['branch', '--show-current']) !== 'main') return;
    const remote = git(['remote', 'get-url', 'origin']);
    if (remote !== 'https://github.com/enzojveron29-pixel/sportpro-universe.git') throw new Error('El destino origin no coincide con SPORTPRO.');
    const files = changes();
    const stamp = fingerprint(files);
    if (stamp !== previous) { previous = stamp; stableSince = Date.now(); return; }
    if (Date.now() - stableSince < 30000 || Date.now() < nextAttempt) return;
    if (git(['diff', '--cached', '--name-only'])) throw new Error('Hay cambios preparados manualmente; se pausó la sincronización.');
    if (files.length) {
      git(['add', '-A', '--', ...files]);
      const identity = [];
      try { git(['var', 'GIT_AUTHOR_IDENT']); } catch { identity.push('-c', 'user.name=SportPro Local', '-c', 'user.email=sportpro@localhost'); }
      git([...identity, 'commit', '-m', 'Sincronización automática de SPORTPRO', '--', ...files]);
      console.log('[GitHub] Cambios locales registrados.');
    }
    if (git(['rev-list', '--count', 'origin/main..HEAD']) !== '0') {
      git(['push', 'origin', 'HEAD:main']);
      console.log('[GitHub] Cambios enviados a main.');
    }
    lastError = '';
  } catch (err) {
    const message = err instanceof Error ? err.message.split('\n')[0] : 'Error de sincronización.';
    if (message !== lastError) console.error('[GitHub] Sincronización pausada:', message);
    lastError = message;
    nextAttempt = Date.now() + 60000;
  }
}
console.log('[GitHub] Sincronización automática activa mientras SPORTPRO esté abierto.');
tick();
setInterval(tick, 15000);
