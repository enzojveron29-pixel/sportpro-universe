import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

export type PlanningRecordType =
  | 'plan'
  | 'macrocycle'
  | 'mesocycle'
  | 'microcycle'
  | 'session'
  | 'assignment'
  | 'execution'
  | 'template'
  | 'version'
  | 'permission'
  | 'exercise'
  | 'media_folder';

export interface PlanningFirestoreDoc {
  id: string;
  institutionId: string;
  recordType: PlanningRecordType;
  title: string;
  status: string;
  categoryId?: string;
  planId?: string;
  ownerUid: string;
  payload: Record<string, unknown>;
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) {
      return value;
    }
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

export function canSyncPlanningToFirestore(): boolean {
  return Boolean(auth.currentUser?.uid && auth.currentUser?.emailVerified);
}

export async function upsertPlanningRecord(params: {
  institutionId: string;
  id: string;
  recordType: PlanningRecordType;
  title: string;
  status: string;
  categoryId?: string;
  planId?: string;
  payload: Record<string, unknown>;
}): Promise<void> {
  if (!canSyncPlanningToFirestore() || !auth.currentUser) return;

  const cleanId = params.id.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `institutions/${params.institutionId}/planning_records/${cleanId}`;
  const ref = doc(db, 'institutions', params.institutionId, 'planning_records', cleanId);
  const title = (params.title || 'Registro').slice(0, 200);
  const status = (params.status || 'Activo').slice(0, 60);
  const cleanPayload = stripUndefinedDeep(params.payload);

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const updateBody: Record<string, unknown> = {
        title,
        status,
        payload: cleanPayload,
        updatedAt: serverTimestamp(),
      };
      if (params.categoryId) updateBody.categoryId = params.categoryId.slice(0, 128);
      if (params.planId) updateBody.planId = params.planId.slice(0, 128);
      await updateDoc(ref, updateBody);
    } else {
      const createBody: Record<string, unknown> = {
        id: cleanId,
        institutionId: params.institutionId,
        recordType: params.recordType,
        title,
        status,
        ownerUid: auth.currentUser.uid,
        payload: cleanPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (params.categoryId) createBody.categoryId = params.categoryId.slice(0, 128);
      if (params.planId) createBody.planId = params.planId.slice(0, 128);
      await setDoc(ref, createBody);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deletePlanningRecord(
  institutionId: string,
  recordId: string
): Promise<void> {
  if (!canSyncPlanningToFirestore()) return;
  const cleanId = recordId.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `institutions/${institutionId}/planning_records/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'institutions', institutionId, 'planning_records', cleanId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribePlanningRecords(
  institutionId: string,
  onRecords: (records: PlanningFirestoreDoc[]) => void
): () => void {
  if (!canSyncPlanningToFirestore() || !institutionId) {
    return () => {};
  }

  const colRef = collection(db, 'institutions', institutionId, 'planning_records');
  const q = query(colRef, orderBy('updatedAt', 'desc'), limit(250));
  const path = `institutions/${institutionId}/planning_records`;

  return onSnapshot(
    q,
    (snap) => {
      const list: PlanningFirestoreDoc[] = snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          id: String(data.id || d.id),
          institutionId: String(data.institutionId || institutionId),
          recordType: (data.recordType as PlanningRecordType) || 'plan',
          title: String(data.title || 'Registro'),
          status: String(data.status || 'Activo'),
          categoryId: typeof data.categoryId === 'string' ? data.categoryId : undefined,
          planId: typeof data.planId === 'string' ? data.planId : undefined,
          ownerUid: String(data.ownerUid || ''),
          payload:
            data.payload && typeof data.payload === 'object'
              ? (data.payload as Record<string, unknown>)
              : {},
        };
      });
      onRecords(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}
