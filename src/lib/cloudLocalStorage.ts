import {
  collection, doc, getDocFromServer, getDocsFromServer, runTransaction,
  serverTimestamp, writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import { registerCloudWrites } from './cloudLocalWrite';

// Institution data only. Session, account and browser preference keys stay outside this bridge.
const PREFIXES = [
  'sportpro_attendance_sys_v3_', 'sportpro_tv_schedule_', 'sp_competencias_store_v1_',
  'sportpro_enrollment_doc_templates_v1_', 'sportpro_enrollment_emitted_docs_v1_',
  'sportpro_enrollment_v2_', 'sportpro_eval_fisica_pro_v2_', 'sportpro_exercise_pro_v1_',
  'sportpro_facilities_pro_v1_', 'sportpro_bookings_v2_', 'sportpro_gym_hub_v1_',
  'sportpro_partidos_sheets_v1_', 'sportpro_planning_media_v1_',
  'sportpro_planning_media_folders_v1_', 'sportpro_categories_v2_', 'sportpro_exercises_v2_',
  'sportpro_planning_pro_v1_', 'sportpro_planning_hub_v3_', 'sportpro_tactical_arena_v2_',
  'sportpro_cuaderno_dt_v2_', 'sp_torneos_pro_v2_', 'sportpro_training_lab_v1_',
  'sportpro_planning_v2_', 'sportpro_videolab_pro_v3_', 'sportpro_hr_v2_',
  'sportpro_finanzas_v2_', 'sportpro_instalaciones_v2_',
  'sportpro_analitica_v2_', 'sportpro_arbitraje_v2_', 'sportpro_calendar_v2_',
  'sportpro_campus_v2_', 'sportpro_centro_dt_v2_', 'sportpro_clearances_v2_',
  'sportpro_comunidad_v2_', 'sportpro_contracts_v2_', 'sportpro_emergency_v2_',
  'sportpro_events_v2_', 'sportpro_families_v2_', 'sportpro_fan_engagement_v2_',
  'sportpro_giras_v2_', 'sportpro_helpdesk_v2_', 'sportpro_rewards_v2_',
  'sportpro_scouting_v2_', 'sportpro_salud_v2_', 'sportpro_disciplina_v2_', 'sportpro_tv_config_',
];

type Manifest = { key: string; revision: string; parts: number };
type Entry = { revision: string | null; pending: boolean; saving?: boolean; error?: string };
export type CloudState = { institutionId: string; loading: boolean; error?: string; entries: Record<string, Entry> };

let current: CloudState | null = null;
let generation = 0;
const listeners = new Set<() => void>();
const queues = new Map<string, Promise<void>>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const notify = () => listeners.forEach((fn) => fn());
export const subscribeCloud = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export const getCloudState = () => current;

function allowed(key: string, institutionId: string) {
  return !!institutionId && institutionId !== 'default' && PREFIXES.some((p) => key === p + institutionId);
}
function manifestRef(id: string, key: string) {
  return doc(db, 'institutions', id, 'local_data_v1', encodeURIComponent(key));
}
function updateEntry(key: string, entry: Entry) {
  if (!current) return;
  current = { ...current, entries: { ...current.entries, [key]: entry } };
  notify();
}
async function readValue(id: string, m: Manifest): Promise<string> {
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
    const snapshots = await getDocsFromServer(collection(db, 'institutions', id, 'local_data_v1'));
    const remote = new Map<string, { revision: string; value: string }>();
    await Promise.all(snapshots.docs.map(async (snap) => {
      const m = snap.data() as Manifest;
      if (typeof m.key !== 'string' || !allowed(m.key, id) || typeof m.revision !== 'string') return;
      remote.set(m.key, { revision: m.revision, value: await readValue(id, m) });
    }));
    if (token !== generation) return;
    const entries: Record<string, Entry> = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !allowed(key, id)) continue;
      const r = remote.get(key);
      entries[key] = { revision: r?.revision ?? null, pending: !r || localStorage.getItem(key) !== r.value };
    }
    for (const [key, r] of remote) {
      if (!entries[key]) {
        localStorage.setItem(key, r.value);
        entries[key] = { revision: r.revision, pending: false };
      }
    }
    current = { institutionId: id, loading: false, entries };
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
    const snap = await getDocFromServer(manifestRef(state.institutionId, key));
    const m = snap.exists() ? snap.data() as Manifest : null;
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
