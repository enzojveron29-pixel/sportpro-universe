import { setCloudLocalItem } from './cloudLocalWrite';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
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
} from 'firebase/firestore';
import { getStage9Capability } from '../data/athlonixStage9Catalog';
import type { SportProRole } from '../types/sportpro';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  buildMinimizedStage9ExportPure,
  type Stage9AccessLogEntry,
  type Stage9BatchRowInput,
  type Stage9CorrectionEntry,
  type Stage9HistoryEntry,
  type Stage9Record,
} from './athlonixStage9Pure';
import type {
  GymMemberRecord,
  InstalacionesStoreState,
  SmartMachineRecord,
} from './instalacionesUtils';
import type { BookingSlot, BookingsStoreState } from './bookingsUtils';
import type { HRStoreState, StaffMemberRecord } from './hrUtils';
import { loadSharedExercises } from './planningUtils';
import type { ExerciseCatalogItem } from './planningUtils';

export * from './athlonixStage9Pure';

// ============================================================================
// PUENTES REALES CON GIMNASIO, SMART GYM, EJERCICIOS, TURNOS Y RRHH
// ============================================================================
export interface Stage9OperationalBridgeSnapshot {
  gymMembers: GymMemberRecord[];
  smartMachines: SmartMachineRecord[];
  exercises: ExerciseCatalogItem[];
  bookingSlots: BookingSlot[];
  trainers: StaffMemberRecord[];
}

export function loadTrainerOperationalBridge(institutionId: string): Stage9OperationalBridgeSnapshot {
  let instStore: Partial<InstalacionesStoreState> = {};
  try {
    const raw = localStorage.getItem(`sportpro_instalaciones_v2_${institutionId}`);
    if (raw) instStore = JSON.parse(raw) as InstalacionesStoreState;
  } catch {
    instStore = {};
  }

  let bookingsStore: Partial<BookingsStoreState> = {};
  try {
    const raw = localStorage.getItem(`sportpro_bookings_v2_${institutionId}`);
    if (raw) bookingsStore = JSON.parse(raw) as BookingsStoreState;
  } catch {
    bookingsStore = {};
  }

  let hrStore: Partial<HRStoreState> = {};
  try {
    const raw = localStorage.getItem(`sportpro_hr_v2_${institutionId}`);
    if (raw) hrStore = JSON.parse(raw) as HRStoreState;
  } catch {
    hrStore = {};
  }

  let exercises: ExerciseCatalogItem[] = [];
  try {
    exercises = loadSharedExercises(institutionId);
  } catch {
    exercises = [];
  }

  return {
    gymMembers: instStore.gymMembers || [],
    smartMachines: instStore.smartMachines || [],
    exercises,
    bookingSlots: bookingsStore.slots || [],
    trainers: (hrStore.staff || []).filter(
      (s) => s.department !== 'Administración' || /profesor|entrenador|preparador/i.test(s.roleTitle)
    ),
  };
}

export function pushRoutineToGymMember(params: {
  institutionId: string;
  memberIdOrName: string;
  routineTitle: string;
  routineExercises: string[];
  goal?: string;
}): GymMemberRecord | null {
  const key = `sportpro_instalaciones_v2_${params.institutionId}`;
  let store: Partial<InstalacionesStoreState> = {};
  try {
    const raw = localStorage.getItem(key);
    if (raw) store = JSON.parse(raw) as InstalacionesStoreState;
  } catch {
    store = {};
  }

  const targetLower = params.memberIdOrName.trim().toLowerCase();
  let updated: GymMemberRecord | null = null;
  const nextMembers = (store.gymMembers || []).map((m) => {
    if (m.id === params.memberIdOrName || m.name.toLowerCase() === targetLower) {
      updated = {
        ...m,
        routineTitle: params.routineTitle,
        routineExercises: params.routineExercises,
        goal: params.goal || m.goal,
      };
      return updated;
    }
    return m;
  });

  if (!updated) return null;

  try {
    setCloudLocalItem(key, JSON.stringify({ ...store, gymMembers: nextMembers }));
    window.dispatchEvent(new CustomEvent('sportpro-instalaciones-updated', { detail: { institutionId: params.institutionId } }));
  } catch {
    // ignore quota
  }
  return updated;
}

// ============================================================================
// PERSISTENCIA LOCAL + FIRESTORE (INSTITUTIONS/{ID}/PERSONAL_TRAINING_RECORDS)
// ============================================================================
const STORAGE_PREFIX = 'athlonix_stage9_records_';

export function loadStage9LocalRecords(institutionId: string): Stage9Record[] {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${institutionId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Stage9Record[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

export function saveStage9LocalRecords(institutionId: string, records: Stage9Record[]): void {
  try {
    setCloudLocalItem(`${STORAGE_PREFIX}${institutionId}`, JSON.stringify(records));
  } catch {
    // ignore quota
  }
}

export function canSyncStage9ToFirestore(): boolean {
  const u = auth.currentUser;
  return Boolean(u && u.emailVerified);
}

function sanitizeFirestoreValue(val: unknown): unknown {
  if (val === undefined) return null;
  if (val === null || typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
    return val;
  }
  if (Array.isArray(val)) {
    return val.map((item) => sanitizeFirestoreValue(item));
  }
  if (typeof val === 'object') {
    const proto = Object.getPrototypeOf(val);
    if (proto !== Object.prototype && proto !== null) {
      return val;
    }
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) out[k] = sanitizeFirestoreValue(v);
    }
    return out;
  }
  return String(val);
}

export async function upsertStage9RecordToFirestore(
  institutionId: string,
  record: Stage9Record
): Promise<void> {
  if (!canSyncStage9ToFirestore()) return;
  const cleanId = record.id.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `institutions/${institutionId}/personal_training_records/${cleanId}`;
  try {
    const docRef = doc(db, 'institutions', institutionId, 'personal_training_records', cleanId);
    const snap = await getDoc(docRef);
    const exists = snap.exists();
    if (exists && snap.data()?.isLocked === true) {
      const amendPatch = sanitizeFirestoreValue({
        versionNumber: Number(record.versionNumber || 1),
        corrections: (record.corrections || []).slice(0, 25),
        accessLogs: (record.accessLogs || []).slice(0, 30),
        history: (record.history || []).slice(0, 30),
        updatedAt: serverTimestamp(),
      }) as Record<string, unknown>;
      await setDoc(docRef, amendPatch, { merge: true });
      return;
    }
    const ownerUid =
      exists && typeof snap.data()?.ownerUid === 'string'
        ? String(snap.data()?.ownerUid)
        : auth.currentUser?.uid || record.createdByUid;

    const baseBody = sanitizeFirestoreValue({
      id: cleanId,
      institutionId,
      ax09Code: record.ax09Code,
      categoryId: record.categoryId,
      sedeName: (record.sedeName || 'Sede Central').slice(0, 120),
      disciplineOrService: (record.disciplineOrService || 'Entrenamiento Personal').slice(0, 120),
      responsibleName: (record.responsibleName || 'Entrenador Titular').slice(0, 120),
      clientId: record.clientId || '',
      clientName: (record.clientName || '').slice(0, 140),
      clientUid: record.clientUid || '',
      status: record.status.slice(0, 64),
      privacyTier: record.privacyTier,
      protectionLevel: record.protectionLevel,
      ownerUid,
      isMinor: Boolean(record.isMinor),
      guardianVerified: Boolean(record.guardianVerified),
      guardianConsentVerified: Boolean(record.guardianConsentVerified),
      leadershipApproved: Boolean(record.leadershipApproved),
      healthReferralRequired: Boolean(record.healthReferralRequired),
      healthReferralTarget: (record.healthReferralTarget || '').slice(0, 100),
      approvedByName: (record.approvedByName || '').slice(0, 140),
      photoReferenceUrl: (record.photoReferenceUrl || '').slice(0, 300),
      isLocked: Boolean(record.isLocked),
      payload: record.payload || {},
      versionNumber: Number(record.versionNumber || 1),
      corrections: (record.corrections || []).slice(0, 25),
      accessLogs: (record.accessLogs || []).slice(0, 30),
      history: (record.history || []).slice(0, 30),
      updatedAt: serverTimestamp(),
      ...(exists ? {} : { createdAt: serverTimestamp() }),
    }) as Record<string, unknown>;

    await setDoc(docRef, baseBody, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteStage9RecordFromFirestore(
  institutionId: string,
  recordId: string
): Promise<void> {
  if (!canSyncStage9ToFirestore()) return;
  const cleanId = recordId.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `institutions/${institutionId}/personal_training_records/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'institutions', institutionId, 'personal_training_records', cleanId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribeStage9RecordsFromFirestore(
  institutionId: string,
  onRecords: (records: Stage9Record[]) => void
): () => void {
  if (!canSyncStage9ToFirestore() || !institutionId) return () => {};
  const colRef = collection(db, 'institutions', institutionId, 'personal_training_records');
  const q = query(colRef, orderBy('updatedAt', 'desc'), limit(200));
  const path = `institutions/${institutionId}/personal_training_records`;

  return onSnapshot(
    q,
    (snap) => {
      const list: Stage9Record[] = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          const code = String(data.ax09Code || 'AX-09-001');
          const cap = getStage9Capability(code);
          if (!cap) return null;
          return {
            id: String(data.id || d.id),
            institutionId: String(data.institutionId || institutionId),
            ax09Code: code,
            categoryId: cap.categoryId,
            sedeName: typeof data.sedeName === 'string' ? data.sedeName : 'Sede Central',
            disciplineOrService:
              typeof data.disciplineOrService === 'string'
                ? data.disciplineOrService
                : 'Entrenamiento Personal',
            responsibleName:
              typeof data.responsibleName === 'string' ? data.responsibleName : 'Entrenador Titular',
            clientId: typeof data.clientId === 'string' ? data.clientId : undefined,
            clientName: typeof data.clientName === 'string' ? data.clientName : undefined,
            clientUid: typeof data.clientUid === 'string' ? data.clientUid : undefined,
            status: String(data.status || cap.workflowStates[0]),
            privacyTier: cap.privacyTier,
            protectionLevel: cap.protectionLevel,
            isMinor: Boolean(data.isMinor),
            guardianVerified: Boolean(data.guardianVerified),
            guardianConsentVerified: Boolean(data.guardianConsentVerified),
            leadershipApproved: Boolean(data.leadershipApproved),
            healthReferralRequired: Boolean(data.healthReferralRequired),
            healthReferralTarget:
              typeof data.healthReferralTarget === 'string' ? data.healthReferralTarget : undefined,
            approvedByName: typeof data.approvedByName === 'string' ? data.approvedByName : undefined,
            photoReferenceUrl:
              typeof data.photoReferenceUrl === 'string' ? data.photoReferenceUrl : undefined,
            isLocked: Boolean(data.isLocked),
            payload:
              data.payload && typeof data.payload === 'object'
                ? (data.payload as Record<string, unknown>)
                : {},
            versionNumber: Number(data.versionNumber || 1),
            corrections: Array.isArray(data.corrections)
              ? (data.corrections as Stage9CorrectionEntry[])
              : [],
            accessLogs: Array.isArray(data.accessLogs)
              ? (data.accessLogs as Stage9AccessLogEntry[])
              : [],
            history: Array.isArray(data.history) ? (data.history as Stage9HistoryEntry[]) : [],
            createdByUid: String(data.ownerUid || ''),
            createdByName: String(data.responsibleName || 'Entrenador'),
            createdByRole: 'Profesor',
            createdAtISO: new Date().toISOString(),
            updatedAtISO: new Date().toISOString(),
          } as Stage9Record;
        })
        .filter((x): x is Stage9Record => Boolean(x));
      onRecords(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

// ============================================================================
// SERVER API HELPERS (/api/stage9/*)
// ============================================================================
export async function fetchStage9ServerRecords(params: {
  institutionId: string;
  actorUid: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  categoryId?: string;
  ax09Code?: string;
}): Promise<Stage9Record[] | null> {
  try {
    const qs = new URLSearchParams({
      institutionId: params.institutionId,
      actorUid: params.actorUid,
      actorRole: params.actorRole,
    });
    if (params.actorAx02RoleCode) qs.set('actorAx02RoleCode', params.actorAx02RoleCode);
    if (params.categoryId) qs.set('categoryId', params.categoryId);
    if (params.ax09Code) qs.set('ax09Code', params.ax09Code);

    const resp = await fetch(`/api/stage9/records?${qs.toString()}`);
    if (!resp.ok) return null;
    const data = (await resp.json()) as { records?: Stage9Record[] };
    return Array.isArray(data.records) ? data.records : null;
  } catch {
    return null;
  }
}

export async function saveStage9ServerRecord(params: {
  record: Stage9Record;
  actorUid: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage9Record; error?: string }> {
  try {
    const resp = await fetch('/api/stage9/records', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = (await resp.json()) as { record?: Stage9Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'Error validando registro en el servidor.' };
    }
    return { ok: true, record: data.record || params.record };
  } catch {
    return { ok: true, record: params.record };
  }
}

export async function lockStage9RecordOnServer(params: {
  recordId: string;
  institutionId: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage9Record; error?: string }> {
  try {
    const resp = await fetch(`/api/stage9/records/${encodeURIComponent(params.recordId)}/lock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = (await resp.json()) as { record?: Stage9Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo cerrar ni bloquear el registro.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true };
  }
}

export async function appendStage9CorrectionOnServer(params: {
  recordId: string;
  institutionId: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  reason: string;
  correctionText: string;
}): Promise<{ ok: boolean; record?: Stage9Record; error?: string }> {
  try {
    const resp = await fetch(
      `/api/stage9/records/${encodeURIComponent(params.recordId)}/corrections`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      }
    );
    const data = (await resp.json()) as { record?: Stage9Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo registrar la enmienda.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true };
  }
}

export async function executeStage9BulkServer(params: {
  institutionId: string;
  ax09Code: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  idempotencyKey: string;
  rows: Stage9BatchRowInput[];
}): Promise<{
  ok: boolean;
  createdCount: number;
  skippedDuplicate: boolean;
  errorCount: number;
  records: Stage9Record[];
  errors: Array<{ rowNumber: number; error: string }>;
}> {
  try {
    const resp = await fetch('/api/stage9/records/bulk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = await resp.json();
    if (!resp.ok) {
      return {
        ok: false,
        createdCount: 0,
        skippedDuplicate: false,
        errorCount: params.rows.length,
        records: [],
        errors: [{ rowNumber: 0, error: data.error || 'Error en lote masivo.' }],
      };
    }
    return data;
  } catch {
    return {
      ok: false,
      createdCount: 0,
      skippedDuplicate: false,
      errorCount: 1,
      records: [],
      errors: [{ rowNumber: 0, error: 'Sin conexión con servidor Express; ejecute en modo local.' }],
    };
  }
}

// ============================================================================
// EXPORTACIÓN MINIMIZADA CSV / PDF
// ============================================================================
export function exportStage9MinimizedCSV(params: {
  institutionName: string;
  records: Stage9Record[];
  viewerUid: string;
  institutionId: string;
  viewerRole: SportProRole;
  viewerAx02Code?: string;
}): void {
  const rows = buildMinimizedStage9ExportPure(params.records, {
    uid: params.viewerUid,
    institutionId: params.institutionId,
    role: params.viewerRole,
    ax02Code: params.viewerAx02Code,
  });

  const header = [
    'Codigo',
    'Categoria',
    'Sede',
    'Cliente',
    'DNIEnmascarado',
    'Responsable',
    'Estado',
    'Bloqueado',
    'ResumenCalculado',
    'Actualizado',
    'AvisoAlcanceNoClinico',
  ];
  const csvLines = [
    header.join(','),
    ...rows.map((r) =>
      [
        r.codigo,
        r.categoria,
        r.sede,
        r.cliente,
        r.dniEnmascarado,
        r.responsable,
        r.estado,
        r.bloqueado,
        r.resumenCalculado,
        r.actualizado,
        r.avisoAlcanceNoClinico,
      ]
        .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
        .join(',')
    ),
  ];

  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `athlonix_etapa9_entrenamiento_personal_${params.institutionId}_${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function exportStage9MinimizedPDF(params: {
  institutionName: string;
  records: Stage9Record[];
  viewerUid: string;
  institutionId: string;
  viewerRole: SportProRole;
  viewerAx02Code?: string;
}): void {
  const rows = buildMinimizedStage9ExportPure(params.records, {
    uid: params.viewerUid,
    institutionId: params.institutionId,
    role: params.viewerRole,
    ax02Code: params.viewerAx02Code,
  });

  const docPdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  docPdf.setFontSize(14);
  docPdf.text(`${params.institutionName} · Entrenamiento Personal y Rutinas Individuales`, 14, 15);
  docPdf.setFontSize(8.5);
  docPdf.text(
    `Emitido ${new Date().toISOString().slice(0, 16)} · Alcance PT no clínico · Cero IA paga.`,
    14,
    21
  );

  autoTable(docPdf, {
    startY: 26,
    head: [['Código', 'Cat.', 'Sede', 'Cliente', 'Responsable', 'Estado', 'Cierre', 'Resumen']],
    body: rows.map((r) => [
      r.codigo,
      r.categoria,
      r.sede,
      r.cliente,
      r.responsable,
      r.estado,
      r.bloqueado,
      r.resumenCalculado,
    ]),
    styles: { fontSize: 8 },
  });

  docPdf.save(`athlonix_etapa9_entrenamiento_personal_${params.institutionId}_${new Date().toISOString().slice(0, 10)}.pdf`);
}
