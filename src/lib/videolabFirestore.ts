import { doc, getDoc, onSnapshot, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import type { VideoLabWorkspaceState } from '../types/videolab';
import { hasSupabaseFiles } from './cloudFiles';

const COLLECTION = 'dynamic_module_records';
const ROOT = 'videolab_pro_workspace';
const CHARS_PER_PART = 100_000;
const queues = new Map<string, Promise<void>>();
const pending = new Map<string, { workspace: VideoLabWorkspaceState; timer: ReturnType<typeof setTimeout>; resolve: Array<() => void>; reject: Array<(error: unknown) => void> }>();
type Manifest = { payloadJson?: string; payloadRevision?: string; partCount?: number; updatedAtISO?: string };
const record = (institution: string, id: string) => doc(db, 'institutions', institution, COLLECTION, id);
const partId = (revision: string, index: number) => `videolab_pro_${revision}_${index}`;

async function writeWorkspace(ws: VideoLabWorkspaceState): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !ws.institutionId) return;
  const root = record(ws.institutionId, ROOT);
  const rootSnap = await getDoc(root);
  const rootData = rootSnap.data();
  const existing = rootData?.data as Manifest | undefined;
  if (existing?.updatedAtISO && existing.updatedAtISO > ws.updatedAtISO) return;
  const payload = JSON.stringify(ws);
  const inline = new TextEncoder().encode(payload).byteLength < 500_000;
  const revision = inline ? '' : crypto.randomUUID();
  const count = inline ? 0 : Math.ceil(payload.length / CHARS_PER_PART);
  if (count > 400) throw new Error('El proyecto supera el tamaño máximo de sincronización. Exportá una copia y reducí las capturas.');
  const common = { institutionId: ws.institutionId, moduleId: 'videolab', category: 'videolab_workspace', subcategory: 'pro',
    ownerUid: user.uid, ownerName: user.displayName || user.email || 'Staff', updatedAt: serverTimestamp() };
  // Write immutable parts before publishing the manifest. Readers always see a complete revision.
  for (let first = 0; first < count; first += 20) {
    const batch = writeBatch(db);
    for (let i = first; i < Math.min(count, first + 20); i++) {
      const id = partId(revision, i);
      batch.set(record(ws.institutionId, id), { ...common, id, data: { payloadJson: payload.slice(i * CHARS_PER_PART, (i + 1) * CHARS_PER_PART) }, createdAt: serverTimestamp() });
    }
    await batch.commit();
  }
  await setDoc(root, { ...common, ownerUid: rootData?.ownerUid || user.uid, ownerName: rootData?.ownerName || common.ownerName,
    id: ROOT, ...(rootSnap.exists() ? {} : { createdAt: serverTimestamp() }),
    data: { payloadJson: inline ? payload : '', payloadRevision: revision, partCount: count, updatedAtISO: ws.updatedAtISO } }, { merge: true });
}

export async function syncVideoLabWorkspaceToFirestore(ws: VideoLabWorkspaceState): Promise<void> {
  // The cloud store bridge persists the workspace when Supabase is active.
  if (await hasSupabaseFiles()) return;
  if (!auth.currentUser?.emailVerified) return Promise.resolve();
  return new Promise<void>((resolve, reject) => {
    const key = ws.institutionId;
    const existing = pending.get(key);
    if (existing) { clearTimeout(existing.timer); existing.workspace = ws; existing.resolve.push(resolve); existing.reject.push(reject); }
    const entry = existing || { workspace: ws, timer: undefined as unknown as ReturnType<typeof setTimeout>, resolve: [resolve], reject: [reject] };
    entry.timer = setTimeout(() => {
      pending.delete(key);
      const previous = queues.get(key) || Promise.resolve();
      const next = previous.catch(() => undefined).then(() => writeWorkspace(entry.workspace));
      queues.set(key, next);
      void next.then(() => entry.resolve.forEach(fn => fn()), err => entry.reject.forEach(fn => fn(err)))
        .finally(() => { if (queues.get(key) === next) queues.delete(key); });
    }, 700);
    pending.set(key, entry);
  });
}

function subscribeLegacyWorkspace(institutionId: string, onRemoteWorkspace: (ws: VideoLabWorkspaceState) => void): () => void {
  if (!auth.currentUser?.emailVerified || !institutionId) return () => {};
  let generation = 0;
  const unsubscribe = onSnapshot(record(institutionId, ROOT), snap => {
    const current = ++generation;
    if (!snap.exists()) return;
    const data = snap.data() as { data?: Manifest; payloadJson?: string };
    const manifest: Manifest = data.data || { payloadJson: data.payloadJson };
    void (async () => {
      let raw = manifest.payloadJson || '';
      if (manifest.payloadRevision && manifest.partCount && manifest.partCount <= 400) {
        const parts: string[] = [];
        for (let i = 0; i < manifest.partCount; i += 20) {
          const docs = await Promise.all(Array.from({ length: Math.min(20, manifest.partCount - i) }, (_, j) =>
            getDoc(record(institutionId, partId(manifest.payloadRevision!, i + j)))));
          for (const part of docs) {
            const value = part.data()?.data?.payloadJson;
            if (typeof value !== 'string') return;
            parts.push(value);
          }
        }
        raw = parts.join('');
      }
      if (!raw || current !== generation) return;
      const parsed = JSON.parse(raw) as VideoLabWorkspaceState;
      if (Array.isArray(parsed.videos) && Array.isArray(parsed.clips)) onRemoteWorkspace(parsed);
    })().catch(() => undefined);
  }, err => handleFirestoreError(err, OperationType.GET, `institutions/${institutionId}/${COLLECTION}/${ROOT}`));
  return () => { generation++; unsubscribe(); };
}

export function subscribeVideoLabWorkspaceFirestore(institutionId: string, onRemoteWorkspace: (ws: VideoLabWorkspaceState) => void): () => void {
  let cancelled = false;
  let unsubscribe: (() => void) | undefined;
  void hasSupabaseFiles().then(supabase => {
    if (!cancelled && !supabase) unsubscribe = subscribeLegacyWorkspace(institutionId, onRemoteWorkspace);
  });
  return () => { cancelled = true; unsubscribe?.(); };
}
