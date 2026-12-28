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
import { getStage8Capability } from '../data/athlonixStage8Catalog';
import type { SportProRole } from '../types/sportpro';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  buildMinimizedStage8ExportPure,
  type Stage8AccessLogEntry,
  type Stage8BatchRowInput,
  type Stage8CorrectionEntry,
  type Stage8HistoryEntry,
  type Stage8Record,
} from './athlonixStage8Pure';
import type {
  AccessGateLog,
  FacilitySpaceRecord,
  GymMemberRecord,
  GymMembershipPlan,
  InstalacionesStoreState,
  SmartMachineRecord,
} from './instalacionesUtils';
import type { ActivityBudgetRecord, FinanzasStoreState } from './finanzasUtils';
import type { HRStoreState, StaffMemberRecord } from './hrUtils';
import type { BookingsStoreState, BookingSlot } from './bookingsUtils';

export * from './athlonixStage8Pure';

// ============================================================================
// PUENTES REALES CON MÓDULOS EXISTENTES (GIMNASIO, ESPACIOS, FINANZAS, RRHH, TURNOS)
// ============================================================================
export interface Stage8OperationalBridgeSnapshot {
  spaces: FacilitySpaceRecord[];
  gymMembers: GymMemberRecord[];
  smartMachines: SmartMachineRecord[];
  accessLogs: AccessGateLog[];
  budgets: ActivityBudgetRecord[];
  staff: StaffMemberRecord[];
  bookingSlots: BookingSlot[];
  monthlyIncomeARS: number;
  monthlyExpenseARS: number;
}

export function loadGymOperationalBridge(institutionId: string): Stage8OperationalBridgeSnapshot {
  let instStore: Partial<InstalacionesStoreState> = {};
  try {
    const raw = localStorage.getItem(`sportpro_instalaciones_v2_${institutionId}`);
    if (raw) instStore = JSON.parse(raw) as InstalacionesStoreState;
  } catch {
    instStore = {};
  }

  let finStore: Partial<FinanzasStoreState> = {};
  try {
    const raw = localStorage.getItem(`sportpro_finanzas_v2_${institutionId}`);
    if (raw) finStore = JSON.parse(raw) as FinanzasStoreState;
  } catch {
    finStore = {};
  }

  let hrStore: Partial<HRStoreState> = {};
  try {
    const raw = localStorage.getItem(`sportpro_hr_v2_${institutionId}`);
    if (raw) hrStore = JSON.parse(raw) as HRStoreState;
  } catch {
    hrStore = {};
  }

  let bookingsStore: Partial<BookingsStoreState> = {};
  try {
    const raw = localStorage.getItem(`sportpro_bookings_v2_${institutionId}`);
    if (raw) bookingsStore = JSON.parse(raw) as BookingsStoreState;
  } catch {
    bookingsStore = {};
  }

  const monthlyIncomeARS = (finStore.ledger || [])
    .filter((l) => l.type === 'Ingreso')
    .reduce((acc, l) => acc + (Number(l.amount) || 0), 0);
  const monthlyExpenseARS = (finStore.ledger || [])
    .filter((l) => l.type === 'Egreso')
    .reduce((acc, l) => acc + (Number(l.amount) || 0), 0);

  return {
    spaces: instStore.spaces || [],
    gymMembers: instStore.gymMembers || [],
    smartMachines: instStore.smartMachines || [],
    accessLogs: instStore.accessLogs || [],
    budgets: finStore.budgets || [],
    staff: hrStore.staff || [],
    bookingSlots: bookingsStore.slots || [],
    monthlyIncomeARS,
    monthlyExpenseARS,
  };
}

export function applyGymPlanChangeToStore(params: {
  institutionId: string;
  memberId: string;
  newPlan: GymMembershipPlan;
  newStatus?: GymMemberRecord['status'];
}): GymMemberRecord | null {
  const key = `sportpro_instalaciones_v2_${params.institutionId}`;
  let store: Partial<InstalacionesStoreState> = {};
  try {
    const raw = localStorage.getItem(key);
    if (raw) store = JSON.parse(raw) as InstalacionesStoreState;
  } catch {
    store = {};
  }
  let updatedMember: GymMemberRecord | null = null;
  const nextMembers = (store.gymMembers || []).map((m) => {
    if (m.id !== params.memberId) return m;
    updatedMember = {
      ...m,
      plan: params.newPlan,
      status: params.newStatus ?? m.status,
    };
    return updatedMember;
  });
  if (!updatedMember) return null;

  try {
    setCloudLocalItem(key, JSON.stringify({ ...store, gymMembers: nextMembers }));
    window.dispatchEvent(new CustomEvent('sportpro-instalaciones-updated', { detail: { institutionId: params.institutionId } }));
  } catch {
    // ignore quota
  }
  return updatedMember;
}

export function pushGymAreaBudgetToFinanzas(params: {
  institutionId: string;
  area: string;
  period: string;
  assigned: number;
  spent: number;
  owner: string;
}): ActivityBudgetRecord {
  const key = `sportpro_finanzas_v2_${params.institutionId}`;
  let store: Partial<FinanzasStoreState> = {};
  try {
    const raw = localStorage.getItem(key);
    if (raw) store = JSON.parse(raw) as FinanzasStoreState;
  } catch {
    store = {};
  }

  const entry: ActivityBudgetRecord = {
    id: `bdg_ax08_${Date.now()}`,
    area: params.area,
    period: params.period,
    assigned: Math.max(0, Number(params.assigned) || 0),
    spent: Math.max(0, Number(params.spent) || 0),
    owner: params.owner || 'Gerencia Gym',
  };

  const nextStore: FinanzasStoreState = {
    ledger: store.ledger ?? [],
    debtors: store.debtors ?? [],
    cashOpening: store.cashOpening ?? 0,
    cashShiftCloses: store.cashShiftCloses ?? [],
    budgets: [entry, ...(store.budgets || [])],
    posProducts: store.posProducts ?? [],
    posSales: store.posSales ?? [],
    suppliers: store.suppliers ?? [],
    purchaseOrders: store.purchaseOrders ?? [],
    sponsors: store.sponsors ?? [],
    scholarships: store.scholarships ?? [],
    assemblies: store.assemblies ?? [],
    policies: store.policies ?? [],
    expedientes: store.expedientes ?? [],
    suiteExtras: store.suiteExtras ?? [],
  };

  try {
    setCloudLocalItem(key, JSON.stringify(nextStore));
    window.dispatchEvent(new CustomEvent('sportpro-finanzas-updated', { detail: { institutionId: params.institutionId } }));
  } catch {
    // ignore quota
  }
  return entry;
}

// ============================================================================
// PERSISTENCIA LOCAL + FIRESTORE (INSTITUTIONS/{ID}/GYM_OPERATIONS_RECORDS)
// ============================================================================
const STORAGE_PREFIX = 'athlonix_stage8_records_';

export function loadStage8LocalRecords(institutionId: string): Stage8Record[] {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${institutionId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Stage8Record[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

export function saveStage8LocalRecords(institutionId: string, records: Stage8Record[]): void {
  try {
    setCloudLocalItem(`${STORAGE_PREFIX}${institutionId}`, JSON.stringify(records));
  } catch {
    // ignore quota errors
  }
}

export function canSyncStage8ToFirestore(): boolean {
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

export async function upsertStage8RecordToFirestore(
  institutionId: string,
  record: Stage8Record
): Promise<void> {
  if (!canSyncStage8ToFirestore()) return;
  const cleanId = record.id.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `institutions/${institutionId}/gym_operations_records/${cleanId}`;
  try {
    const docRef = doc(db, 'institutions', institutionId, 'gym_operations_records', cleanId);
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
      ax08Code: record.ax08Code,
      categoryId: record.categoryId,
      sedeName: (record.sedeName || 'Sede Central').slice(0, 120),
      disciplineOrService: (record.disciplineOrService || 'Gimnasio General').slice(0, 120),
      responsibleName: (record.responsibleName || 'Encargado de Sede').slice(0, 120),
      memberId: record.memberId || '',
      memberName: (record.memberName || '').slice(0, 140),
      status: record.status.slice(0, 64),
      privacyTier: record.privacyTier,
      protectionLevel: record.protectionLevel,
      ownerUid,
      isMinor: Boolean(record.isMinor),
      guardianVerified: Boolean(record.guardianVerified),
      guardianConsentVerified: Boolean(record.guardianConsentVerified),
      leadershipApproved: Boolean(record.leadershipApproved),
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

export async function deleteStage8RecordFromFirestore(
  institutionId: string,
  recordId: string
): Promise<void> {
  if (!canSyncStage8ToFirestore()) return;
  const cleanId = recordId.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `institutions/${institutionId}/gym_operations_records/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'institutions', institutionId, 'gym_operations_records', cleanId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribeStage8RecordsFromFirestore(
  institutionId: string,
  onRecords: (records: Stage8Record[]) => void
): () => void {
  if (!canSyncStage8ToFirestore() || !institutionId) return () => {};
  const colRef = collection(db, 'institutions', institutionId, 'gym_operations_records');
  const q = query(colRef, orderBy('updatedAt', 'desc'), limit(200));
  const path = `institutions/${institutionId}/gym_operations_records`;

  return onSnapshot(
    q,
    (snap) => {
      const list: Stage8Record[] = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          const code = String(data.ax08Code || 'AX-08-001');
          const cap = getStage8Capability(code);
          if (!cap) return null;
          return {
            id: String(data.id || d.id),
            institutionId: String(data.institutionId || institutionId),
            ax08Code: code,
            categoryId: cap.categoryId,
            sedeName: typeof data.sedeName === 'string' ? data.sedeName : 'Sede Central',
            disciplineOrService:
              typeof data.disciplineOrService === 'string' ? data.disciplineOrService : 'Gimnasio General',
            responsibleName:
              typeof data.responsibleName === 'string' ? data.responsibleName : 'Encargado de Sede',
            memberId: typeof data.memberId === 'string' ? data.memberId : undefined,
            memberName: typeof data.memberName === 'string' ? data.memberName : undefined,
            status: String(data.status || cap.workflowStates[0]),
            privacyTier: cap.privacyTier,
            protectionLevel: cap.protectionLevel,
            isMinor: Boolean(data.isMinor),
            guardianVerified: Boolean(data.guardianVerified),
            guardianConsentVerified: Boolean(data.guardianConsentVerified),
            leadershipApproved: Boolean(data.leadershipApproved),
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
              ? (data.corrections as Stage8CorrectionEntry[])
              : [],
            accessLogs: Array.isArray(data.accessLogs)
              ? (data.accessLogs as Stage8AccessLogEntry[])
              : [],
            history: Array.isArray(data.history) ? (data.history as Stage8HistoryEntry[]) : [],
            createdByUid: String(data.ownerUid || ''),
            createdByName: String(data.responsibleName || 'Operación Gym'),
            createdByRole: 'Dueño de Gimnasio',
            createdAtISO: new Date().toISOString(),
            updatedAtISO: new Date().toISOString(),
          } as Stage8Record;
        })
        .filter((x): x is Stage8Record => Boolean(x));
      onRecords(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

// ============================================================================
// SERVER API HELPERS (/api/stage8/*)
// ============================================================================
export async function fetchStage8ServerRecords(params: {
  institutionId: string;
  actorUid: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  categoryId?: string;
  ax08Code?: string;
}): Promise<Stage8Record[] | null> {
  try {
    const qs = new URLSearchParams({
      institutionId: params.institutionId,
      actorUid: params.actorUid,
      actorRole: params.actorRole,
    });
    if (params.actorAx02RoleCode) qs.set('actorAx02RoleCode', params.actorAx02RoleCode);
    if (params.categoryId) qs.set('categoryId', params.categoryId);
    if (params.ax08Code) qs.set('ax08Code', params.ax08Code);

    const resp = await fetch(`/api/stage8/records?${qs.toString()}`);
    if (!resp.ok) return null;
    const data = (await resp.json()) as { records?: Stage8Record[] };
    return Array.isArray(data.records) ? data.records : null;
  } catch {
    return null;
  }
}

export async function saveStage8ServerRecord(params: {
  record: Stage8Record;
  actorUid: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage8Record; error?: string }> {
  try {
    const resp = await fetch('/api/stage8/records', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = (await resp.json()) as { record?: Stage8Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'Error validando registro en el servidor.' };
    }
    return { ok: true, record: data.record || params.record };
  } catch {
    return { ok: true, record: params.record };
  }
}

export async function lockStage8RecordOnServer(params: {
  recordId: string;
  institutionId: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage8Record; error?: string }> {
  try {
    const resp = await fetch(`/api/stage8/records/${encodeURIComponent(params.recordId)}/lock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = (await resp.json()) as { record?: Stage8Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo cerrar ni bloquear el registro.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true };
  }
}

export async function appendStage8CorrectionOnServer(params: {
  recordId: string;
  institutionId: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  reason: string;
  correctionText: string;
}): Promise<{ ok: boolean; record?: Stage8Record; error?: string }> {
  try {
    const resp = await fetch(
      `/api/stage8/records/${encodeURIComponent(params.recordId)}/corrections`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      }
    );
    const data = (await resp.json()) as { record?: Stage8Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo registrar la enmienda.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true };
  }
}

export async function executeStage8BulkServer(params: {
  institutionId: string;
  ax08Code: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  idempotencyKey: string;
  rows: Stage8BatchRowInput[];
}): Promise<{
  ok: boolean;
  createdCount: number;
  skippedDuplicate: boolean;
  errorCount: number;
  records: Stage8Record[];
  errors: Array<{ rowNumber: number; error: string }>;
}> {
  try {
    const resp = await fetch('/api/stage8/records/bulk', {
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
export function exportStage8MinimizedCSV(params: {
  institutionName: string;
  records: Stage8Record[];
  viewerUid: string;
  institutionId: string;
  viewerRole: SportProRole;
  viewerAx02Code?: string;
}): void {
  const rows = buildMinimizedStage8ExportPure(params.records, {
    uid: params.viewerUid,
    institutionId: params.institutionId,
    role: params.viewerRole,
    ax02Code: params.viewerAx02Code,
  });

  const header = [
    'Codigo',
    'Categoria',
    'Sede',
    'Servicio',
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
        r.servicio,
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
  link.download = `athlonix_etapa8_gimnasio_${params.institutionId}_${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function exportStage8MinimizedPDF(params: {
  institutionName: string;
  records: Stage8Record[];
  viewerUid: string;
  institutionId: string;
  viewerRole: SportProRole;
  viewerAx02Code?: string;
}): void {
  const rows = buildMinimizedStage8ExportPure(params.records, {
    uid: params.viewerUid,
    institutionId: params.institutionId,
    role: params.viewerRole,
    ax02Code: params.viewerAx02Code,
  });

  const docPdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  docPdf.setFontSize(14);
  docPdf.text(`${params.institutionName} · Negocio, Operación y Aforo de Gimnasios`, 14, 15);
  docPdf.setFontSize(8.5);
  docPdf.text(
    `Emitido ${new Date().toISOString().slice(0, 16)} · Alcance operativo/comercial no clínico · Cero IA paga.`,
    14,
    21
  );

  autoTable(docPdf, {
    startY: 26,
    head: [['Código', 'Cat.', 'Sede', 'Servicio / Área', 'Responsable', 'Estado', 'Cierre', 'Resumen']],
    body: rows.map((r) => [
      r.codigo,
      r.categoria,
      r.sede,
      r.servicio,
      r.responsable,
      r.estado,
      r.bloqueado,
      r.resumenCalculado,
    ]),
    styles: { fontSize: 8 },
  });

  docPdf.save(`athlonix_etapa8_gimnasio_${params.institutionId}_${new Date().toISOString().slice(0, 10)}.pdf`);
}
