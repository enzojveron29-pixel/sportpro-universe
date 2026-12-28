import { doc, getDoc, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { VideoLabWorkspaceState } from '../types/videolab';

function stripHeavyInlineMedia(ws: VideoLabWorkspaceState): VideoLabWorkspaceState {
  return {
    ...ws,
    videos: ws.videos.map((v) => ({
      ...v,
      // Keep compact thumbnails or clear oversized inline thumbnails before storing in Firestore 1MB doc
      thumbnailDataUrl:
        v.thumbnailDataUrl && v.thumbnailDataUrl.length < 32000 ? v.thumbnailDataUrl : undefined,
    })),
    clips: ws.clips.map((c) => ({
      ...c,
      audioDataUrl: c.audioDataUrl && c.audioDataUrl.length < 48000 ? c.audioDataUrl : undefined,
    })),
    reports: ws.reports.map((r) => ({
      ...r,
      capturedFrames: r.capturedFrames.slice(0, 3).map((f) => ({
        ...f,
        dataUrl: f.dataUrl && f.dataUrl.length < 60000 ? f.dataUrl : '',
      })),
    })),
  };
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) return value.map(stripUndefinedDeep) as unknown as T;
  if (value && typeof value === 'object') {
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) return value;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) out[k] = stripUndefinedDeep(v);
    }
    return out as T;
  }
  return value;
}

export async function syncVideoLabWorkspaceToFirestore(ws: VideoLabWorkspaceState): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified || !ws.institutionId) return;

  const docPath = `institutions/${ws.institutionId}/dynamic_module_records/videolab_pro_workspace`;
  const ref = doc(db, 'institutions', ws.institutionId, 'dynamic_module_records', 'videolab_pro_workspace');
  try {
    const clean = stripUndefinedDeep(stripHeavyInlineMedia(ws));
    const payloadJson = JSON.stringify(clean).slice(0, 880_000);
    const dataMap = {
      title: 'VideoLab PRO Workspace',
      payloadJson,
      updatedAtISO: clean.updatedAtISO,
    };
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        category: 'videolab_workspace',
        subcategory: 'pro',
        ownerName: fbUser.displayName || fbUser.email || 'Staff',
        data: dataMap,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: 'videolab_pro_workspace',
        institutionId: ws.institutionId,
        moduleId: 'videolab',
        category: 'videolab_workspace',
        subcategory: 'pro',
        ownerUid: fbUser.uid,
        ownerName: fbUser.displayName || fbUser.email || 'Staff',
        data: dataMap,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, docPath);
  }
}

export function subscribeVideoLabWorkspaceFirestore(
  institutionId: string,
  onRemoteWorkspace: (ws: VideoLabWorkspaceState) => void
): () => void {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified || !institutionId) return () => {};

  const docPath = `institutions/${institutionId}/dynamic_module_records/videolab_pro_workspace`;
  const ref = doc(db, 'institutions', institutionId, 'dynamic_module_records', 'videolab_pro_workspace');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) return;
      const docData = snap.data() as { payloadJson?: string; data?: { payloadJson?: string } };
      const rawJson = docData?.data?.payloadJson || docData?.payloadJson;
      if (!rawJson) return;
      try {
        const parsed = JSON.parse(rawJson) as VideoLabWorkspaceState;
        if (parsed && Array.isArray(parsed.videos) && Array.isArray(parsed.clips)) {
          onRemoteWorkspace(parsed);
        }
      } catch {
        // Ignore invalid remote JSON
      }
    },
    (err) => {
      handleFirestoreError(err, OperationType.GET, docPath);
    }
  );
}
