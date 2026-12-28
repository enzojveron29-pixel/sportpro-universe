import { spawn } from 'node:child_process';

const server = spawn(process.execPath, ['--import', 'tsx', 'server.ts'], { stdio: 'inherit' });
const sync = spawn(process.execPath, ['scripts/github-sync.mjs'], { stdio: 'inherit' });
function stop() { server.kill(); sync.kill(); }
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
server.on('exit', (code) => { sync.kill(); process.exitCode = code ?? 1; });
server.on('error', (err) => { console.error(err.message); stop(); process.exitCode = 1; });
sync.on('error', (err) => console.error('[GitHub]', err.message));
