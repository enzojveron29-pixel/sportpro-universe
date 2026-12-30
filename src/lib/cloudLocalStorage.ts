import {
  collection, doc, getDocFromServer, getDocsFromServer, runTransaction,
  serverTimestamp, writeBatch,
} from 'firebase/firestore';
import { auth, db, getAuthBearerToken } from './firebase';
import { registerCloudWrites } from './cloudLocalWrite';
import { isCloudDataKey } from './cloudDataKeys';
import { migrateLocalMediaReferences } from './mediaUtils';

// Institution data only. Session, account and browser preference keys stay outside this bridge.
type Manifest = { key: string; revision: string; parts: number };
type Entry = { revision: string | null; pending: boolean; saving?: boolean; error?: string };
export type CloudState = { institutionId: string; loading: boolean; error?: string; entries: Record<string, Entry> };

let current: CloudState | null = null;
let generation = 0;
let useSupabase = false;
const listeners = new Set<() => void>();
const queues = new Map<string, Promise<void>>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const notify = () => listeners.forEach((fn) => fn());
export const subscribeCloud = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export const getCloudState = () => current;

function allowed(key: string, institutionId: string) {
  return isCloudDataKey(key, institutionId);
}
function manifestRef(id: string, key: string) {
  return doc(db, 'institutions', id, 'local_data_v1', encodeURIComponent(key));
}
async function cloudRequest(id: string, suffix = '', method = 'GET', body?: unknown, part?: number) {
  const token = await getAuthBearerToken();
  const response = await fetch(`/api/cloud/documents${suffix}?institutionId=${encodeURIComponent(id)}${part === undefined ? '' : `&part=${part}`}`, {
    method, credentials: 'same-origin', cache: 'no-store',
    headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (!response.ok) throw new Error(response.status === 409 ? 'Hay una copia nueva en la nube. Recargá antes de guardar.' : 'No se pudo acceder a la copia de Supabase.');
  return response.json();
}
async function getManifest(id: string, key: string): Promise<Manifest | null> {
  if (useSupabase) {
    const data = await cloudRequest(id);
    return (data.documents as Manifest[]).find((m) => m.key === key) ?? null;
  }
  const snap = await getDocFromServer(manifestRef(id, key));
  return snap.exists() ? snap.data() as Manifest : null;
}
function updateEntry(key: string, entry: Entry) {
  if (!current) return;
  current = { ...current, entries: { ...current.entries, [key]: entry } };
  notify();
}
async function readValue(id: string, m: Manifest): Promise<string> {
  if (useSupabase) {
    const data = await cloudRequest(id, `/${encodeURIComponent(m.key)}`);
    if (data.revision !== m.revision || !Number.isInteger(data.parts) || data.parts < 1 || data.parts > 100) throw new Error('La copia de nube cambió.');
    const parts: string[] = [];
    for (let part = 0; part < data.parts; part++) {
      const chunk = await cloudRequest(id, `/${encodeURIComponent(m.key)}`, 'GET', undefined, part);
      if (chunk.revision !== m.revision || typeof chunk.value !== 'string') throw new Error('Copia de nube incompleta.');
      parts.push(chunk.value);
    }
    return parts.join('');
  }
  return readFirebaseValue(id, m);
}
async function readFirebaseValue(id: string, m: Manifest): Promise<string> {
  if (!Number.isInteger(m.parts) || m.parts < 1 || m.parts > 100) throw new Error('Copia de nube incompleta.');
  const ref = manifestRef(id, m.key);
  const parts = await Promise.all(Array.from({ length: m.parts }, (_, i) =>
    getDocFromServer(doc(ref, 'versions', m.revision, 'parts', String(i)))));
  if (parts.some((p) => !p.exists() || typeof p.data()?.text !== 'string')) throw new Error('Falta parte de la copia.');
  return parts.map((p) => p.data()!.text as string).join('');
}
function splitValue(value: string): string[] {
  const parts: string[] = [];
  for (let start = 0; start < value.length;) {
    let end = Math.min(start + 120000, value.length);
    if (end < value.length && /[\uD800-\uDBFF]/.test(value[end - 1])) end--;
    parts.push(value.slice(start, end));
    start = end;
  }
  return parts.length ? parts : [''];
}
async function writeValue(id: string, key: string, value: string, expected: string | null) {
  if (new TextEncoder().encode(value).length > 6 * 1024 * 1024) {
    throw new Error('Esta copia supera 6 MB. Los archivos grandes necesitan almacenamiento de archivos.');
  }
  const parts = splitValue(value);
  if (parts.length > 100) throw new Error('El contenido supera el límite de esta copia.');
  if (useSupabase) {
    const revision = crypto.randomUUID();
    for (let index = 0; index < parts.length; index++) {
      await cloudRequest(id, '/chunks', 'POST', { key, revision, index, text: parts[index] });
    }
    await cloudRequest(id, `/${encodeURIComponent(key)}`, 'PUT', { revision, expected, parts: parts.length });
    return revision;
  }
  const ref = manifestRef(id, key);
  const revision = crypto.randomUUID();
  const batch = writeBatch(db);
  parts.forEach((part, i) => batch.set(doc(ref, 'versions', revision, 'parts', String(i)), { text: part }));
  await batch.commit();
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    const actual = snap.exists() ? String(snap.data().revision) : null;
    if (actual !== expected) throw new Error('Hay una versión nueva en la nube. Volvé a cargar antes de elegir.');
    tx.set(ref, { key, revision, parts: parts.length, updatedAt: serverTimestamp() });
  });
  return revision;
}

export async function startCloud(id: string) {
  timers.forEach(clearTimeout);
  timers.clear();
  const token = ++generation;
  current = { institutionId: id, loading: true, entries: {} };
  notify();
  try {
    const health = await fetch('/api/health', { cache: 'no-store' });
    if (!health.ok) throw new Error('No se pudo consultar la base de datos.');
    const provider = (await health.json() as { database?: string }).database;
    if (token !== generation) return;
    useSupabase = provider === 'supabase';
    const remote = new Map<string, { revision: string; value: string }>();
    const manifests: Manifest[] = useSupabase
      ? (await cloudRequest(id)).documents
      : (await getDocsFromServer(collection(db, 'institutions', id, 'local_data_v1'))).docs.map((snap) => snap.data() as Manifest);
    await Promise.all(manifests.map(async (m) => {
      if (typeof m.key !== 'string' || !allowed(m.key, id) || typeof m.revision !== 'string') return;
      remote.set(m.key, { revision: m.revision, value: await readValue(id, m) });
    }));
    const legacy = new Map<string, string>();
    if (useSupabase && auth.currentUser) {
      try {
        const old = await getDocsFromServer(collection(db, 'institutions', id, 'local_data_v1'));
        await Promise.all(old.docs.map(async (snap) => {
          const m = snap.data() as Manifest;
          if (typeof m.key !== 'string' || !allowed(m.key, id) || remote.has(m.key)) return;
          legacy.set(m.key, await readFirebaseValue(id, m));
        }));
      } catch { /* Existing Firebase copies remain available in Firebase. */ }
    }
    if (token !== generation) return;
    const entries: Record<string, Entry> = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !allowed(key, id)) continue;
      const r = remote.get(key);
      const isMediaRegistry = key === `sportpro_entity_media_v1_${id}`;
      entries[key] = { revision: r?.revision ?? null, pending: r ? localStorage.getItem(key) !== r.value : !isMediaRegistry };
    }
    for (const [key, r] of remote) {
      if (!entries[key]) {
        localStorage.setItem(key, r.value);
        entries[key] = { revision: r.revision, pending: false };
      }
    }
    for (const [key, value] of legacy) {
      if (!entries[key]) localStorage.setItem(key, value);
      entries[key] = { revision: null, pending: true };
    }
    current = { institutionId: id, loading: false, entries };
    void migrateLocalMediaReferences(id).finally(() => {
      const mediaKey = `sportpro_entity_media_v1_${id}`;
      if (current?.institutionId === id && current.entries[mediaKey]?.revision === null &&
          current.entries[mediaKey]?.pending === false && localStorage.getItem(mediaKey)) schedule(mediaKey);
    });
  } catch (err) {
    if (token !== generation) return;
    current = { institutionId: id, loading: false, entries: {}, error: err instanceof Error ? err.message : 'No se pudo leer la nube.' };
  }
  notify();
}
export function stopCloud() {
  generation++;
  timers.forEach(clearTimeout);
  timers.clear();
  current = null;
  notify();
}

function enqueue(key: string) {
  const state = current;
  if (!state || state.loading || state.error || !allowed(key, state.institutionId)) return;
  const token = generation;
  const previous = queues.get(key) ?? Promise.resolve();
  const task = previous.catch(() => {}).then(async () => {
    if (token !== generation || !current) return;
    const entry = current.entries[key] ?? { revision: null, pending: false };
    if (entry.pending) { updateEntry(key, entry); return; }
    const value = localStorage.getItem(key);
    if (value === null) return;
    try {
      const revision = await writeValue(state.institutionId, key, value, entry.revision);
      if (token === generation) {
        const changed = localStorage.getItem(key) !== value;
        updateEntry(key, { revision, pending: false, saving: changed });
        if (changed) schedule(key);
      }
    } catch (err) {
      if (token === generation) updateEntry(key, { ...entry, pending: true, error: err instanceof Error ? err.message : 'No se pudo guardar.' });
    }
  });
  queues.set(key, task);
  void task.finally(() => { if (queues.get(key) === task) queues.delete(key); });
}
function schedule(key: string) {
  const state = current;
  if (!state || state.loading || state.error || !allowed(key, state.institutionId)) return;
  const entry = state.entries[key] ?? { revision: null, pending: false };
  if (entry.pending) return;
  const timer = timers.get(key);
  if (timer) clearTimeout(timer);
  updateEntry(key, { ...entry, saving: true, error: undefined });
  timers.set(key, setTimeout(() => { timers.delete(key); enqueue(key); }, 800));
}
registerCloudWrites(schedule);

// Explicit choices for pre-existing or conflicting copies. Keep a local backup when using the cloud.
export async function resolveCloudEntry(key: string, choice: 'local' | 'cloud') {
  const state = current;
  if (!state || state.loading || state.error || !allowed(key, state.institutionId)) return;
  const token = generation;
  try {
    const m = await getManifest(state.institutionId, key);
    if (choice === 'cloud') {
      if (!m) throw new Error('No hay una copia en la nube.');
      const value = await readValue(state.institutionId, m);
      if (token !== generation) return;
      const old = localStorage.getItem(key);
      if (old !== null && old !== value) localStorage.setItem(`cloud_backup_${key}_${Date.now()}`, old);
      localStorage.setItem(key, value);
      updateEntry(key, { revision: m.revision, pending: false });
    } else {
      const value = localStorage.getItem(key);
      if (value === null) throw new Error('No hay una copia local.');
      const expected = state.entries[key]?.revision ?? null;
      if ((m?.revision ?? null) !== expected) {
        if (token === generation) updateEntry(key, {
          revision: m?.revision ?? null, pending: true,
          error: 'La copia de nube cambió. Revisá la elección antes de reemplazarla.',
        });
        return;
      }
      const revision = await writeValue(state.institutionId, key, value, expected);
      if (token === generation) updateEntry(key, { revision, pending: localStorage.getItem(key) !== value });
    }
  } catch (err) {
    if (token === generation) updateEntry(key, { ...(current?.entries[key] ?? { revision: null }), pending: true, error: err instanceof Error ? err.message : 'No se pudo sincronizar.' });
  }
}
