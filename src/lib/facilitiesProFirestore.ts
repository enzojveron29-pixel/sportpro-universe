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
import {
  FacilityAssetRecord,
  FacilityLayoutConfig,
  FacilityMaintenanceRecord,
  FacilityRecord,
  FacilityReservationRecord,
} from '../types/facilitiesPro';

export type FacilitiesProRecordKind =
  | 'facility'
  | 'asset'
  | 'reservation'
  | 'maintenance'
  | 'layout';

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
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

function cleanDocId(prefix: string, id: string): string {
  const safe = (id || `${prefix}_${Date.now()}`).replace(/[^a-zA-Z0-9_\-]/g, '_');
  return (safe.startsWith(`${prefix}_`) ? safe : `${prefix}_${safe}`).slice(0, 128);
}

export function canSyncFacilitiesToFirestore(): boolean {
  return Boolean(auth.currentUser?.uid && auth.currentUser?.emailVerified);
}

async function upsertProDoc(
  institutionId: string,
  docId: string,
  recordKind: FacilitiesProRecordKind,
  data: Record<string, unknown>
): Promise<void> {
  if (!canSyncFacilitiesToFirestore() || !auth.currentUser) return;
  const path = `institutions/${institutionId}/facilities_pro/${docId}`;
  const ref = doc(db, 'institutions', institutionId, 'facilities_pro', docId);
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const { createdAt: _c, ownerUid: _o, id: _i, institutionId: _inst, recordKind: _rk, ...mutable } = data;
      await updateDoc(ref, stripUndefinedDeep({
        ...mutable,
        updatedAt: serverTimestamp(),
      }));
    } else {
      const payload = stripUndefinedDeep({
        ...data,
        id: docId,
        institutionId,
        recordKind,
        ownerUid: auth.currentUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(ref, payload);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

async function deleteProDoc(institutionId: string, docId: string): Promise<void> {
  if (!canSyncFacilitiesToFirestore()) return;
  const path = `institutions/${institutionId}/facilities_pro/${docId}`;
  try {
    await deleteDoc(doc(db, 'institutions', institutionId, 'facilities_pro', docId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function upsertFacilityDoc(institutionId: string, facility: FacilityRecord): Promise<void> {
  const docId = cleanDocId('fac', facility.id);
  await upsertProDoc(institutionId, docId, 'facility', {
    ...facility,
    rawId: facility.id,
  });
}

export async function deleteFacilityDoc(institutionId: string, facilityId: string): Promise<void> {
  await deleteProDoc(institutionId, cleanDocId('fac', facilityId));
}

export async function upsertFacilityAssetDoc(institutionId: string, asset: FacilityAssetRecord): Promise<void> {
  const docId = cleanDocId('ast', asset.id);
  await upsertProDoc(institutionId, docId, 'asset', {
    ...asset,
    rawId: asset.id,
  });
}

export async function deleteFacilityAssetDoc(institutionId: string, assetId: string): Promise<void> {
  await deleteProDoc(institutionId, cleanDocId('ast', assetId));
}

export async function upsertFacilityReservationDoc(
  institutionId: string,
  reservation: FacilityReservationRecord
): Promise<void> {
  const docId = cleanDocId('fres', reservation.id);
  await upsertProDoc(institutionId, docId, 'reservation', {
    ...reservation,
    rawId: reservation.id,
  });
}

export async function upsertFacilityMaintenanceDoc(
  institutionId: string,
  record: FacilityMaintenanceRecord
): Promise<void> {
  const docId = cleanDocId('fmnt', record.id);
  await upsertProDoc(institutionId, docId, 'maintenance', {
    ...record,
    rawId: record.id,
  });
}

export async function upsertFacilityLayoutDoc(
  institutionId: string,
  layout: FacilityLayoutConfig
): Promise<void> {
  const docId = cleanDocId('layout', layout.id || institutionId);
  const safeOverlay =
    layout.blueprintOverlay && layout.blueprintOverlay.url.length > 220_000
      ? { ...layout.blueprintOverlay, url: '' }
      : layout.blueprintOverlay;
  await upsertProDoc(institutionId, docId, 'layout', {
    ...layout,
    blueprintOverlay: safeOverlay,
    rawId: layout.id,
  });
}

export function subscribeFacilitiesProCollections(
  institutionId: string,
  callbacks: {
    onFacilities?: (items: FacilityRecord[]) => void;
    onAssets?: (items: FacilityAssetRecord[]) => void;
    onReservations?: (items: FacilityReservationRecord[]) => void;
    onMaintenance?: (items: FacilityMaintenanceRecord[]) => void;
    onLayout?: (layout: FacilityLayoutConfig | null) => void;
  }
): () => void {
  if (!canSyncFacilitiesToFirestore() || !institutionId) {
    return () => {};
  }

  const colPath = `institutions/${institutionId}/facilities_pro`;
  const q = query(
    collection(db, 'institutions', institutionId, 'facilities_pro'),
    orderBy('updatedAt', 'desc'),
    limit(400)
  );

  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) return;
      const facilities: FacilityRecord[] = [];
      const assets: FacilityAssetRecord[] = [];
      const reservations: FacilityReservationRecord[] = [];
      const maintenance: FacilityMaintenanceRecord[] = [];
      let layout: FacilityLayoutConfig | null = null;

      snap.docs.forEach((d) => {
        const data = d.data() as Record<string, unknown>;
        const kind = data.recordKind as FacilitiesProRecordKind | undefined;
        const normalized = { ...data, id: String(data.rawId || data.id || d.id) };
        if (kind === 'facility') facilities.push(normalized as unknown as FacilityRecord);
        else if (kind === 'asset') assets.push(normalized as unknown as FacilityAssetRecord);
        else if (kind === 'reservation') reservations.push(normalized as unknown as FacilityReservationRecord);
        else if (kind === 'maintenance') maintenance.push(normalized as unknown as FacilityMaintenanceRecord);
        else if (kind === 'layout' && !layout) layout = normalized as unknown as FacilityLayoutConfig;
      });

      if (facilities.length > 0 && callbacks.onFacilities) callbacks.onFacilities(facilities);
      if (assets.length > 0 && callbacks.onAssets) callbacks.onAssets(assets);
      if (reservations.length > 0 && callbacks.onReservations) callbacks.onReservations(reservations);
      if (maintenance.length > 0 && callbacks.onMaintenance) callbacks.onMaintenance(maintenance);
      if (layout && callbacks.onLayout) callbacks.onLayout(layout);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, colPath)
  );
}
