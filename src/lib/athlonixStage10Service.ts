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
import { getStage10Capability } from '../data/athlonixStage10Catalog';
import type { SportProRole } from '../types/sportpro';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  buildMinimizedStage10ExportPure,
  type Stage10AccessLogEntry,
  type Stage10BatchRowInput,
  type Stage10CorrectionEntry,
  type Stage10HistoryEntry,
  type Stage10Record,
} from './athlonixStage10Pure';
import type {
  FacilitySpaceRecord,
  GymMemberRecord,
  InstalacionesStoreState,
  InventoryItemRecord,
  SmartMachineRecord,
} from './instalacionesUtils';
import type { BookingSlot, BookingsStoreState } from './bookingsUtils';
import type { HRStoreState, StaffMemberRecord } from './hrUtils';
import { loadSharedExercises } from './planningUtils';
import type { ExerciseCatalogItem } from './planningUtils';

export * from './athlonixStage10Pure';

// ============================================================================
// PUENTES REALES CON SALAS, SMART GYM, INVENTARIO, TURNOS, EJERCICIOS Y RRHH
// ============================================================================
export interface Stage10OperationalBridgeSnapshot {
  gymMembers: GymMemberRecord[];
  smartMachines: SmartMachineRecord[];
  spaces: FacilitySpaceRecord[];
  inventoryItems: InventoryItemRecord[];
  exercises: ExerciseCatalogItem[];
  bookingSlots: BookingSlot[];
  instructors: StaffMemberRecord[];
}

export function loadStudioOperationalBridge(
  institutionId: string
): Stage10OperationalBridgeSnapshot {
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
    spaces: instStore.spaces || [],
    inventoryItems: instStore.inventoryItems || [],
    exercises,
    bookingSlots: bookingsStore.slots || [],
    instructors: (hrStore.staff || []).filter(
      (s) =>
        s.department !== 'Administración' ||
        /profesor|entrenador|instructor|pilates|yoga|ciclismo|ritmos/i.test(s.roleTitle)
    ),
  };
}

export function publishStudioClassToBookings(params: {
  institutionId: string;
  activityTitle: string;
  facilityName: string;
  coachName: string;
  dateISO: string;
  startTime: string;
  endTime: string;
  capacity: number;
  price: number;
  notes: string;
}): BookingSlot {
  const key = `sportpro_bookings_v2_${params.institutionId}`;
  let store: Partial<BookingsStoreState> = {};
  try {
    const raw = localStorage.getItem(key);
    if (raw) store = JSON.parse(raw) as BookingsStoreState;
  } catch {
    store = {};
  }

  const slot: BookingSlot = {
    id: `slot_ax10_${Date.now()}`,
    facilityId: `fac_ax10_${params.facilityName.toLowerCase().replace(/[^a-z0-9]/g, '_').slice(0, 24)}`,
    facilityName: params.facilityName || 'Estudio Clases Grupales',
    zone: 'Clases Grupales',
    activityTitle: params.activityTitle,
    dateISO: params.dateISO || new Date().toISOString().slice(0, 10),
    startTime: params.startTime || '18:00',
    endTime: params.endTime || '18:55',
    coachName: params.coachName || 'Instructor Estudio',
    capacity: Math.max(1, params.capacity || 16),
    price: Math.max(0, params.price || 0),
    status: 'Abierto',
    notes: params.notes || 'Clase grupal publicada desde Estudio',
    attendees: [],
  };

  try {
    setCloudLocalItem(key, JSON.stringify({ ...store, slots: [slot, ...(store.slots || [])] }));
    window.dispatchEvent(
      new CustomEvent('sportpro-bookings-updated', { detail: { institutionId: params.institutionId } })
    );
  } catch {
    // ignore storage quota
  }

  return slot;
}

// ============================================================================
// PERSISTENCIA LOCAL + FIRESTORE (INSTITUTIONS/{ID}/STUDIO_CLASS_RECORDS)
// ============================================================================
const STORAGE_PREFIX = 'athlonix_stage10_records_';

export function loadStage10LocalRecords(institutionId: string): Stage10Record[] {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${institutionId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Stage10Record[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

export function saveStage10LocalRecords(institutionId: string, records: Stage10Record[]): void {
  try {
    setCloudLocalItem(`${STORAGE_PREFIX}${institutionId}`, JSON.stringify(records));
  } catch {
    // ignore quota
  }
}

export function canSyncStage10ToFirestore(): boolean {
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

export async function upsertStage10RecordToFirestore(
  institutionId: string,
  record: Stage10Record
): Promise<void> {
  if (!canSyncStage10ToFirestore()) return;
  const cleanId = record.id.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `institutions/${institutionId}/studio_class_records/${cleanId}`;
  try {
    const docRef = doc(db, 'institutions', institutionId, 'studio_class_records', cleanId);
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
      ax10Code: record.ax10Code,
      categoryId: record.categoryId,
      sedeName: (record.sedeName || 'Estudio Central').slice(0, 120),
      disciplineOrService: (record.disciplineOrService || 'Clases Grupales').slice(0, 120),
      responsibleName: (record.responsibleName || 'Instructor Estudio').slice(0, 120),
      participantId: record.participantId || '',
      participantName: (record.participantName || '').slice(0, 140),
      participantUid: record.participantUid || '',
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
      mediaUrl: (record.mediaUrl || '').slice(0, 300),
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

export async function deleteStage10RecordFromFirestore(
  institutionId: string,
  recordId: string
): Promise<void> {
  if (!canSyncStage10ToFirestore()) return;
  const cleanId = recordId.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `institutions/${institutionId}/studio_class_records/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'institutions', institutionId, 'studio_class_records', cleanId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribeStage10RecordsFromFirestore(
  institutionId: string,
  onRecords: (records: Stage10Record[]) => void
): () => void {
  if (!canSyncStage10ToFirestore() || !institutionId) return () => {};
  const colRef = collection(db, 'institutions', institutionId, 'studio_class_records');
  const q = query(colRef, orderBy('updatedAt', 'desc'), limit(200));
  const path = `institutions/${institutionId}/studio_class_records`;

  return onSnapshot(
    q,
    (snap) => {
      const list: Stage10Record[] = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          const code = String(data.ax10Code || 'AX-10-001');
          const cap = getStage10Capability(code);
          if (!cap) return null;
          return {
            id: String(data.id || d.id),
            institutionId: String(data.institutionId || institutionId),
            ax10Code: code,
            categoryId: cap.categoryId,
            sedeName: typeof data.sedeName === 'string' ? data.sedeName : 'Estudio Central',
            disciplineOrService:
              typeof data.disciplineOrService === 'string'
                ? data.disciplineOrService
                : 'Clases Grupales',
            responsibleName:
              typeof data.responsibleName === 'string' ? data.responsibleName : 'Instructor Estudio',
            participantId: typeof data.participantId === 'string' ? data.participantId : undefined,
            participantName:
              typeof data.participantName === 'string' ? data.participantName : undefined,
            participantUid:
              typeof data.participantUid === 'string' ? data.participantUid : undefined,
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
            mediaUrl: typeof data.mediaUrl === 'string' ? data.mediaUrl : undefined,
            isLocked: Boolean(data.isLocked),
            payload:
              data.payload && typeof data.payload === 'object'
                ? (data.payload as Record<string, unknown>)
                : {},
            versionNumber: Number(data.versionNumber || 1),
            corrections: Array.isArray(data.corrections)
              ? (data.corrections as Stage10CorrectionEntry[])
              : [],
            accessLogs: Array.isArray(data.accessLogs)
              ? (data.accessLogs as Stage10AccessLogEntry[])
              : [],
            history: Array.isArray(data.history) ? (data.history as Stage10HistoryEntry[]) : [],
            createdByUid: String(data.ownerUid || ''),
            createdByName: String(data.responsibleName || 'Instructor'),
            createdByRole: 'Profesor',
            createdAtISO: new Date().toISOString(),
            updatedAtISO: new Date().toISOString(),
          } as Stage10Record;
        })
        .filter((x): x is Stage10Record => Boolean(x));
      onRecords(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

// ============================================================================
// SERVER API HELPERS (/api/stage10/*)
// ============================================================================
export async function fetchStage10ServerRecords(params: {
  institutionId: string;
  actorUid: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  categoryId?: string;
  ax10Code?: string;
}): Promise<Stage10Record[] | null> {
  try {
    const qs = new URLSearchParams({
      institutionId: params.institutionId,
      actorUid: params.actorUid,
      actorRole: params.actorRole,
    });
    if (params.actorAx02RoleCode) qs.set('actorAx02RoleCode', params.actorAx02RoleCode);
    if (params.categoryId) qs.set('categoryId', params.categoryId);
    if (params.ax10Code) qs.set('ax10Code', params.ax10Code);

    const resp = await fetch(`/api/stage10/records?${qs.toString()}`);
    if (!resp.ok) return null;
    const data = (await resp.json()) as { records?: Stage10Record[] };
    return Array.isArray(data.records) ? data.records : null;
  } catch {
    return null;
  }
}

export async function saveStage10ServerRecord(params: {
  record: Stage10Record;
  actorUid: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage10Record; error?: string }> {
  try {
    const resp = await fetch('/api/stage10/records', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = (await resp.json()) as { record?: Stage10Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'Error validando registro en el servidor.' };
    }
    return { ok: true, record: data.record || params.record };
  } catch {
    return { ok: true, record: params.record };
  }
}

export async function lockStage10RecordOnServer(params: {
  recordId: string;
  institutionId: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage10Record; error?: string }> {
  try {
    const resp = await fetch(`/api/stage10/records/${encodeURIComponent(params.recordId)}/lock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = (await resp.json()) as { record?: Stage10Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo bloquear el registro.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true };
  }
}

export async function transitionStage10RecordOnServer(params: {
  recordId: string;
  institutionId: string;
  nextStatus: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage10Record; error?: string }> {
  try {
    const resp = await fetch(
      `/api/stage10/records/${encodeURIComponent(params.recordId)}/transition`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      }
    );
    const data = (await resp.json()) as { record?: Stage10Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo cambiar el estado.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true };
  }
}

export async function deleteStage10RecordOnServer(params: {
  recordId: string;
  institutionId: string;
}): Promise<{ ok: boolean }> {
  try {
    await fetch(
      `/api/stage10/records/${encodeURIComponent(params.recordId)}?institutionId=${encodeURIComponent(
        params.institutionId
      )}`,
      { method: 'DELETE' }
    );
    return { ok: true };
  } catch {
    return { ok: true };
  }
}

export async function appendStage10CorrectionOnServer(params: {
  recordId: string;
  institutionId: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  reason: string;
  correctionText: string;
}): Promise<{ ok: boolean; record?: Stage10Record; error?: string }> {
  try {
    const resp = await fetch(
      `/api/stage10/records/${encodeURIComponent(params.recordId)}/corrections`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      }
    );
    const data = (await resp.json()) as { record?: Stage10Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo registrar la enmienda.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true };
  }
}

export async function executeStage10BulkServer(params: {
  institutionId: string;
  ax10Code: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  idempotencyKey: string;
  rows: Stage10BatchRowInput[];
}): Promise<{
  ok: boolean;
  createdCount: number;
  skippedDuplicate: boolean;
  errorCount: number;
  records: Stage10Record[];
  errors: Array<{ rowNumber: number; error: string }>;
}> {
  try {
    const resp = await fetch('/api/stage10/records/bulk', {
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
// EXPORTACIÓN MINIMIZADA CSV / PDF + CERTIFICADO DE TALLER (AX-10-089)
// ============================================================================
export function exportStage10MinimizedCSV(params: {
  institutionName: string;
  records: Stage10Record[];
  viewerUid: string;
  institutionId: string;
  viewerRole: SportProRole;
  viewerAx02Code?: string;
}): void {
  const rows = buildMinimizedStage10ExportPure(params.records, {
    uid: params.viewerUid,
    institutionId: params.institutionId,
    role: params.viewerRole,
    ax02Code: params.viewerAx02Code,
  });

  const header = [
    'Codigo',
    'Categoria',
    'Titulo',
    'Disciplina',
    'Sede',
    'Participante',
    'DNIEnmascarado',
    'Estado',
    'ResumenCalculado',
    'Fecha',
  ];
  const csvLines = [
    header.join(','),
    ...rows.map((r) =>
      [
        r.codigo,
        r.categoria,
        r.titulo,
        r.disciplina,
        r.sede,
        r.participante,
        r.dniEnmascarado,
        r.estado,
        r.resumenCalculado,
        r.fecha,
      ]
        .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
        .join(',')
    ),
  ];

  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `athlonix_etapa10_estudio_clases_${params.institutionId}_${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function exportStage10MinimizedPDF(params: {
  institutionName: string;
  records: Stage10Record[];
  viewerUid: string;
  institutionId: string;
  viewerRole: SportProRole;
  viewerAx02Code?: string;
}): void {
  const rows = buildMinimizedStage10ExportPure(params.records, {
    uid: params.viewerUid,
    institutionId: params.institutionId,
    role: params.viewerRole,
    ax02Code: params.viewerAx02Code,
  });

  const docPdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  docPdf.setFontSize(14);
  docPdf.text(`${params.institutionName} · Estudio & Clases Grupales`, 14, 15);
  docPdf.setFontSize(8.5);
  docPdf.text(
    `Emitido ${new Date().toISOString().slice(0, 16)} · Alcance educativo/recreativo no clínico · Cero IA paga.`,
    14,
    21
  );

  autoTable(docPdf, {
    startY: 26,
    head: [['Código', 'Cat.', 'Título', 'Disciplina', 'Sede', 'Participante', 'Estado', 'Resumen']],
    body: rows.map((r) => [
      r.codigo,
      r.categoria,
      r.titulo,
      r.disciplina,
      r.sede,
      r.participante,
      r.estado,
      r.resumenCalculado,
    ]),
    styles: { fontSize: 8 },
  });

  docPdf.save(
    `athlonix_etapa10_estudio_clases_${params.institutionId}_${new Date().toISOString().slice(0, 10)}.pdf`
  );
}

export function exportWorkshopCertificatePDF(params: {
  institutionName: string;
  participantName: string;
  workshopTitle: string;
  hoursCompleted: number;
  instructorName: string;
  dateISO: string;
}): void {
  const docPdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  docPdf.setDrawColor(217, 20, 47);
  docPdf.setLineWidth(1.5);
  docPdf.rect(12, 12, 273, 186);
  docPdf.setFontSize(12);
  docPdf.text(params.institutionName.toUpperCase(), 148.5, 36, { align: 'center' });
  docPdf.setFontSize(24);
  docPdf.text('CERTIFICADO DE PARTICIPACIÓN EN TALLER', 148.5, 62, { align: 'center' });
  docPdf.setFontSize(12);
  docPdf.text('Se deja constancia que', 148.5, 84, { align: 'center' });
  docPdf.setFontSize(20);
  docPdf.text(params.participantName, 148.5, 100, { align: 'center' });
  docPdf.setFontSize(12);
  docPdf.text(
    `ha participado satisfactoriamente en el taller "${params.workshopTitle}" (${params.hoursCompleted} hs)`,
    148.5,
    120,
    { align: 'center' }
  );
  docPdf.text(
    `Dictado por ${params.instructorName} · Fecha: ${params.dateISO}`,
    148.5,
    134,
    { align: 'center' }
  );
  docPdf.setFontSize(9);
  docPdf.text(
    'Constancia interna de asistencia a experiencia formativa de estudio (no habilitante clínico).',
    148.5,
    176,
    { align: 'center' }
  );
  docPdf.save(`certificado_taller_${params.participantName.replace(/\s+/g, '_').toLowerCase()}.pdf`);
}
