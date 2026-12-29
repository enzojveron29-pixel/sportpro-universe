// All data and identities below exist only in an isolated in-memory database.
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { createServer as netServer } from 'node:net';
import { spawn } from 'node:child_process';
import { createHmac, randomBytes } from 'node:crypto';
import assert from 'node:assert/strict';

const reserve = netServer();
await new Promise(r => reserve.listen(0, '127.0.0.1', r));
const port = reserve.address().port;
await new Promise(r => reserve.close(r));
const db = await PGlite.create();
const socket = new PGLiteSocketServer({ db, host: '127.0.0.1', port });
await socket.start();
process.env.POSTGRES_URL = `postgres://postgres:postgres@127.0.0.1:${port}/postgres?sslmode=disable`;
process.env.SUPABASE_DATABASE_URL = process.env.POSTGRES_URL;
process.env.SESSION_SECRET = randomBytes(48).toString('hex');
process.env.VERCEL = '1';
try {
  const child = spawn(process.execPath, ['--import', 'tsx', 'scripts/supabase-setup.ts'], { env: process.env, stdio: 'pipe' });
  let output = '';
  child.stdout.on('data', d => output += d); child.stderr.on('data', d => output += d);
  const exit = await new Promise(r => child.on('exit', r));
  if (exit) throw new Error(`Setup aislado: ${output.slice(-1500)}`);
  const institutions = [{ id: 'inst_a', code: 'AAA', name: 'A', feeStatus: 'Vigente' }, { id: 'inst_b', code: 'BBB', name: 'B', feeStatus: 'Vigente' }];
  await db.query('insert into sportpro_app.snapshots(name,value) values ($1,$2::jsonb)', ['institutions', JSON.stringify(JSON.stringify(institutions))]);
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    if (String(url).includes('identitytoolkit.googleapis.com/v1/accounts:lookup')) {
      const token = JSON.parse(options.body).idToken;
      const n = /^fixture-(\d+)$/.exec(token)?.[1];
      return Response.json({ users: n ? [{ localId: `uid-${n}`, email: `fixture${n}@example.invalid`, emailVerified: true }] : [] });
    }
    return realFetch(url, options);
  };
  const { createServer } = await import('../server.ts');
  const apps = await Promise.all([createServer(), createServer()]);
  const servers = apps.map(app => app.listen(0, '127.0.0.1'));
  await Promise.all(servers.map(s => new Promise(r => s.listening ? r() : s.once('listening', r))));
  const base = servers.map(s => `http://127.0.0.1:${s.address().port}`);
  const req = async (instance, path, options = {}) => {
    const response = await realFetch(base[instance] + path, options);
    return { status: response.status, body: await response.json().catch(() => ({})) };
  };
  const post = (i, path, body, token) => req(i, path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
  const payload = Buffer.from(JSON.stringify({ sub: 'superadmin_enzo', username: 'fixture', role: 'Superadmin', exp: Date.now() + 600000 })).toString('base64url');
  const superToken = `sp_sa.${payload}.${createHmac('sha256', process.env.SESSION_SECRET).update(payload).digest('base64url')}`;
  const plans = await req(0, '/api/membership-plans');
  const plan = plans.body.plans[0].id;
  const upload = async (i, inst) => {
    const r = await req(i, '/api/registrations/receipt', { method: 'POST', headers: { 'Content-Type': 'application/pdf', 'X-Institution-Id': inst, 'X-File-Name': 'fixture.pdf', 'X-Mime-Type': 'application/pdf' }, body: Buffer.from('%PDF-fixture') });
    assert.equal(r.status, 200, JSON.stringify(r.body)); return r.body;
  };
  const register = async (n, i, inst, role = 'Atleta/Deportista') => {
    const receipt = await upload(i, inst === 'AAA' ? 'inst_a' : 'inst_b');
    const body = { fullName: `Fixture ${n}`, dni: String(100000 + n), email: `fixture${n}@example.invalid`, phone: '0000', password: 'isolated-password', role, joinCode: inst, institutionMode: 'join', disciplines: ['General'], membershipPlanId: plan, receipt };
    return { result: await post(i, '/api/auth/register-pending', body, `fixture-${n}`), body };
  };
  const a = await register(1, 0, 'AAA', 'Administrador'); assert.equal(a.result.status, 201, JSON.stringify(a.result.body));
  assert.equal((await db.query('select jsonb_typeof(document) as kind from sportpro_app.solicitudes_registro')).rows[0].kind, 'object');
  const legacy = (await db.query('select document from sportpro_app.solicitudes_registro')).rows.map(r => r.document);
  await db.query('insert into sportpro_app.snapshots(name,value) values ($1,$2::jsonb)', ['registrations', JSON.stringify(JSON.stringify(legacy))]);
  await db.query('delete from sportpro_app.solicitudes_registro');
  const b = await register(2, 1, 'BBB', 'Dueño de Gimnasio'); assert.equal(b.result.status, 201, JSON.stringify(b.result.body));
  const aid = a.result.body.registration.id, bid = b.result.body.registration.id;
  assert.equal((await post(1, '/api/auth/register-pending', a.body, 'fixture-1')).body.registration.id, aid);
  assert.equal((await post(1, `/api/registrations/${aid}/review`, { decision: 'Aprobado' }, superToken)).status, 200);
  assert.equal((await post(0, `/api/registrations/${bid}/review`, { decision: 'Aprobado' }, superToken)).status, 200);
  const login = async n => (await post(0, '/api/auth/login', { identifier: `fixture${n}@example.invalid`, password: 'isolated-password' })).body.token;
  const admin = await login(1), owner = await login(2); assert.ok(admin && owner);
  const concurrent = await Promise.all([register(3, 0, 'AAA'), register(4, 1, 'BBB'), register(5, 0, 'AAA')]);
  for (const c of concurrent) assert.equal(c.result.status, 201, JSON.stringify(c.result.body));
  const id3 = concurrent[0].result.body.registration.id, id4 = concurrent[1].result.body.registration.id;
  const list = async (i, token) => req(i, '/api/registrations', { headers: { Authorization: `Bearer ${token}` } });
  assert.equal((await list(1, superToken)).body.registrations.length, 5);
  assert.ok((await list(1, admin)).body.registrations.every(r => r.institutionId === 'inst_a'));
  assert.ok((await list(0, owner)).body.registrations.every(r => r.institutionId === 'inst_b'));
  assert.equal((await post(0, `/api/registrations/${id4}/review`, { decision: 'Aprobado' }, admin)).status, 403);
  assert.equal((await post(1, `/api/registrations/${id3}/review`, { decision: 'En revisión' }, admin)).status, 200);
  assert.equal((await post(1, `/api/registrations/${id3}/review`, { decision: 'Requiere corrección', note: 'Revisar' }, admin)).status, 200);
  assert.equal((await post(0, '/api/auth/register-pending', concurrent[0].body, 'fixture-3')).body.registration.id, id3);
  assert.equal((await post(0, `/api/registrations/${id3}/review`, { decision: 'Aprobado' }, admin)).status, 200);
  assert.equal((await post(1, `/api/registrations/${id4}/review`, { decision: 'Aprobado' }, owner)).status, 200);
  assert.equal((await post(0, '/api/auth/check-approval', { email: 'fixture1@example.invalid' })).status, 401);
  const receiptUrl = concurrent[0].body.receipt.url;
  assert.equal((await req(1, receiptUrl, { headers: { Authorization: `Bearer ${owner}` } })).status, 403);
  const receiptResponse = await realFetch(base[1] + receiptUrl, { headers: { Authorization: `Bearer ${admin}` } });
  assert.equal(receiptResponse.status, 200); assert.equal(await receiptResponse.text(), '%PDF-fixture');
  const data = Buffer.alloc(2 * 1024 * 1024 + 1, 65), uploadId = crypto.randomUUID();
  let chunkResult;
  for (let part = 0; part < 2; part++) {
    chunkResult = await req(part, '/api/registrations/receipt', { method: 'POST', headers: {
      'Content-Type': 'application/pdf', 'X-Institution-Id': 'inst_a', 'X-File-Name': 'large.pdf',
      'X-Upload-Id': uploadId, 'X-File-Size': String(data.length), 'X-Part-Index': String(part), 'X-Part-Count': '2'
    }, body: data.subarray(part * 2 * 1024 * 1024, (part + 1) * 2 * 1024 * 1024) });
    assert.equal(chunkResult.status, 200, JSON.stringify(chunkResult.body));
  }
  assert.ok(chunkResult.body.url);
  const large = await post(1, '/api/auth/register-pending', { ...a.body, fullName: 'Fixture 6', dni: '100006', email: 'fixture6@example.invalid', role: 'Atleta/Deportista', receipt: chunkResult.body }, 'fixture-6');
  assert.equal(large.status, 201, JSON.stringify(large.body));
  const largeDownload = await realFetch(base[0] + chunkResult.body.url, { headers: { Authorization: `Bearer ${admin}` } });
  assert.equal(largeDownload.status, 200); assert.equal((await largeDownload.arrayBuffer()).byteLength, data.length);
  console.log('OK: 2 instancias, 2 instituciones, registro concurrente, reintento, revisión, permisos y comprobante persistente.');
  await Promise.all(servers.map(s => new Promise(r => s.close(r))));
} finally {
  await socket.stop(); await db.close();
}
process.exit(0);
