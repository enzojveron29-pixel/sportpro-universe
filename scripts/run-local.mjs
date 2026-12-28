import { spawn } from 'node:child_process';

const server = spawn(process.execPath, ['--import', 'tsx', 'server.ts'], { stdio: 'inherit' });
const sync = spawn(process.execPath, ['scripts/github-sync.mjs'], { stdio: 'inherit' });
const publish = spawn(process.execPath, ['scripts/vercel-sync.mjs'], { stdio: 'inherit' });
function stop() { server.kill(); sync.kill(); publish.kill(); }
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
server.on('exit', (code) => { sync.kill(); publish.kill(); process.exitCode = code ?? 1; });
server.on('error', (err) => { console.error(err.message); stop(); process.exitCode = 1; });
sync.on('error', (err) => console.error('[GitHub]', err.message));
publish.on('error', (err) => console.error('[Vercel]', err.message));
