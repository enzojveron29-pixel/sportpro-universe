import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Publish the commit on GitHub, never the working directory or local data.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const git = (args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const gitDir = path.resolve(root, git(['rev-parse', '--git-dir']));
const lock = path.join(gitDir, 'sportpro-vercel-sync.lock');
const state = path.join(gitDir, 'sportpro-vercel-revision');
try {
  writeFileSync(lock, String(process.pid), { flag: 'wx' });
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
  try { process.kill(Number(readFileSync(lock, 'utf8')), 0); process.exit(0); }
  catch (err) {
    if (err.code !== 'ESRCH') throw err;
    rmSync(lock);
    writeFileSync(lock, String(process.pid), { flag: 'wx' });
  }
}
process.on('exit', () => {
  try { if (readFileSync(lock, 'utf8') === String(process.pid)) rmSync(lock); } catch {}
});

const project = {
  projectId: 'prj_mQAUrFWs73kfgLCIucBoo8yubJYM',
  orgId: 'team_m0twkzqWAnWhw7t4p86cIOUb',
  projectName: 'sportpro-universe-app',
};
let busy = false;
let lastError = '';
async function publish(revision) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'sportpro-publish-'));
  try {
    const archive = path.join(dir, 'source.tar');
    const source = path.join(dir, 'source');
    mkdirSync(source);
    git(['archive', '--format=tar', '--output', archive, revision]);
    execFileSync('tar', ['-xf', archive, '-C', source], { windowsHide: true, stdio: 'pipe' });
    mkdirSync(path.join(source, '.vercel'));
    writeFileSync(path.join(source, '.vercel', 'project.json'), JSON.stringify(project));
    await new Promise((resolve, reject) => {
      const child = spawn('npx', ['--yes', 'vercel', 'deploy', '--prod', '--scope', 'enzojveron-5261', '--yes'], {
        cwd: source, shell: process.platform === 'win32', windowsHide: true, stdio: 'ignore',
      });
      child.on('error', reject);
      child.on('exit', (code) => code === 0 ? resolve() : reject(new Error(`Vercel terminó con código ${code}.`)));
    });
    writeFileSync(state, revision);
    console.log(`[Vercel] Publicado ${revision.slice(0, 7)}.`);
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
  }
}
async function tick() {
  if (busy) return;
  busy = true;
  try {
    if (git(['remote', 'get-url', 'origin']) !== 'https://github.com/enzojveron29-pixel/sportpro-universe.git') {
      throw new Error('El repositorio de origen no coincide con SPORTPRO.');
    }
    const remote = git(['ls-remote', 'origin', 'refs/heads/main']).split(/\s+/)[0];
    let published = '';
    try { published = readFileSync(state, 'utf8').trim(); } catch {}
    if (!remote || remote === published) return;
    git(['fetch', '--no-tags', 'origin', 'main']);
    const revision = git(['rev-parse', 'FETCH_HEAD']);
    await publish(revision);
    lastError = '';
  } catch (error) {
    const message = error instanceof Error ? error.message.split('\n')[0] : 'No se pudo publicar.';
    if (message !== lastError) console.error('[Vercel] Publicación pendiente:', message);
    lastError = message;
  } finally { busy = false; }
}
console.log('[Vercel] Publicación automática activa mientras este proceso esté abierto.');
void tick();
setInterval(() => void tick(), 120000);
