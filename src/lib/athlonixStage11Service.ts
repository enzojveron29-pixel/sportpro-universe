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
import { getStage11Capability } from '../data/athlonixStage11Catalog';
import type { SportProRole } from '../types/sportpro';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  buildMinimizedStage11ExportPure,
  type Stage11AccessLogEntry,
  type Stage11BatchRowInput,
  type Stage11CorrectionEntry,
  type Stage11HistoryEntry,
  type Stage11Record,
} from './athlonixStage11Pure';
import {
  type FamiliesPortalStoreState,
  type FamilyCircular,
  type FamilyGroupAccount,
  type FamilyPickupContact,
} from './familiesUtils';
import { type PlanningStoreState } from './planningUtils';
import { type HRStoreState, type StaffMemberRecord } from './hrUtils';
import { getAttendanceStorageKey, type StoredAttendanceSystem } from './attendanceQuickSync';

export * from './athlonixStage11Pure';

// ============================================================================
// PUENTES OPERATIVOS CON FAMILIAS, PLANIFICACIONES, ASISTENCIA Y RRHH
// ============================================================================
export interface Stage11OperationalBridgeSnapshot {
  families: FamilyGroupAccount[];
  pickupContactsCount: number;
  circulars: FamilyCircular[];
  planningMacrocyclesCount: number;
  teachingStaff: StaffMemberRecord[];
  attendanceStudentsCount: number;
}

export function loadAcademicOperationalBridge(
  institutionId: string,
  _institutionName = 'Institución Educativa'
): Stage11OperationalBridgeSnapshot {
  let famStore: Partial<FamiliesPortalStoreState> = {};
  try {
    const raw = localStorage.getItem(`sportpro_families_v2_${institutionId}`);
    if (raw) famStore = JSON.parse(raw) as FamiliesPortalStoreState;
  } catch {
    famStore = {};
  }

  let planStore: Partial<PlanningStoreState> = {};
  try {
    const raw = localStorage.getItem(`sportpro_planning_v2_${institutionId}`);
    if (raw) planStore = JSON.parse(raw) as PlanningStoreState;
  } catch {
    planStore = {};
  }

  let hrStore: Partial<HRStoreState> = {};
  try {
    const raw = localStorage.getItem(`sportpro_hr_v2_${institutionId}`);
    if (raw) hrStore = JSON.parse(raw) as HRStoreState;
  } catch {
    hrStore = {};
  }

  let attendanceStudentsCount = 0;
  try {
    const rawAtt = localStorage.getItem(getAttendanceStorageKey(institutionId));
    if (rawAtt) {
      const parsed = JSON.parse(rawAtt) as Partial<StoredAttendanceSystem>;
      attendanceStudentsCount = Array.isArray(parsed.players) ? parsed.players.length : 0;
    }
  } catch {
    attendanceStudentsCount = 0;
  }

  const pickupContactsCount = (famStore.families || []).reduce(
    (sum, fam) => sum + ((fam.pickupContacts || []).filter((p: FamilyPickupContact) => p.active).length),
    0
  );

  return {
    families: famStore.families || [],
    pickupContactsCount,
    circulars: famStore.circulars || [],
    planningMacrocyclesCount: (planStore.macrocycles || []).length,
    teachingStaff: (hrStore.staff || []).filter(
      (s) =>
        s.department !== 'Administración' ||
        /profesor|docente|rector|tutor|preceptor|coordinador/i.test(s.roleTitle)
    ),
    attendanceStudentsCount,
  };
}

// ============================================================================
// PERSISTENCIA LOCAL + FIRESTORE (/institutions/{id}/academic_education_records)
// ============================================================================
const STORAGE_PREFIX = 'athlonix_stage11_records_';

export function loadStage11LocalRecords(institutionId: string): Stage11Record[] {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${institutionId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Stage11Record[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

export function saveStage11LocalRecords(institutionId: string, records: Stage11Record[]): void {
  try {
    setCloudLocalItem(`${STORAGE_PREFIX}${institutionId}`, JSON.stringify(records));
  } catch {
    // ignore quota
  }
}

export function canSyncStage11ToFirestore(): boolean {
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

export async function upsertStage11RecordToFirestore(
  institutionId: string,
  record: Stage11Record
): Promise<void> {
  if (!canSyncStage11ToFirestore()) return;
  const cleanId = record.id.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `institutions/${institutionId}/academic_education_records/${cleanId}`;
  try {
    const docRef = doc(db, 'institutions', institutionId, 'academic_education_records', cleanId);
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
      ax11Code: record.ax11Code,
      categoryId: record.categoryId,
      sedeName: (record.sedeName || 'Sede Central').slice(0, 120),
      disciplineOrService: (record.disciplineOrService || 'Educación').slice(0, 120),
      responsibleName: (record.responsibleName || 'Docente').slice(0, 120),
      studentId: record.studentId || '',
      studentName: (record.studentName || '').slice(0, 140),
      studentUid: record.studentUid || '',
      guardianUid: record.guardianUid || '',
      status: record.status.slice(0, 64),
      privacyTier: record.privacyTier,
      protectionLevel: record.protectionLevel,
      ownerUid,
      isMinor: Boolean(record.isMinor),
      guardianVerified: Boolean(record.guardianVerified),
      guardianConsentVerified: Boolean(record.guardianConsentVerified),
      leadershipApproved: Boolean(record.leadershipApproved),
      orientationReferralRequired: Boolean(record.orientationReferralRequired),
      orientationReferralTarget: (record.orientationReferralTarget || '').slice(0, 100),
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

export async function deleteStage11RecordFromFirestore(
  institutionId: string,
  recordId: string
): Promise<void> {
  if (!canSyncStage11ToFirestore()) return;
  const cleanId = recordId.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `institutions/${institutionId}/academic_education_records/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'institutions', institutionId, 'academic_education_records', cleanId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribeStage11RecordsFromFirestore(
  institutionId: string,
  onRecords: (records: Stage11Record[]) => void
): () => void {
  if (!canSyncStage11ToFirestore() || !institutionId) return () => {};
  const colRef = collection(db, 'institutions', institutionId, 'academic_education_records');
  const q = query(colRef, orderBy('updatedAt', 'desc'), limit(200));
  const path = `institutions/${institutionId}/academic_education_records`;

  return onSnapshot(
    q,
    (snap) => {
      const list: Stage11Record[] = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          const code = String(data.ax11Code || 'AX-11-001');
          const cap = getStage11Capability(code);
          if (!cap) return null;
          return {
            id: String(data.id || d.id),
            institutionId: String(data.institutionId || institutionId),
            ax11Code: code,
            categoryId: cap.categoryId,
            sedeName: typeof data.sedeName === 'string' ? data.sedeName : 'Sede Central',
            disciplineOrService:
              typeof data.disciplineOrService === 'string' ? data.disciplineOrService : 'Educación',
            responsibleName:
              typeof data.responsibleName === 'string' ? data.responsibleName : 'Docente',
            studentId: typeof data.studentId === 'string' ? data.studentId : undefined,
            studentName: typeof data.studentName === 'string' ? data.studentName : undefined,
            studentUid: typeof data.studentUid === 'string' ? data.studentUid : undefined,
            guardianUid: typeof data.guardianUid === 'string' ? data.guardianUid : undefined,
            status: String(data.status || cap.workflowStates[0]),
            privacyTier: cap.privacyTier,
            protectionLevel: cap.protectionLevel,
            isMinor: Boolean(data.isMinor),
            guardianVerified: Boolean(data.guardianVerified),
            guardianConsentVerified: Boolean(data.guardianConsentVerified),
            leadershipApproved: Boolean(data.leadershipApproved),
            orientationReferralRequired: Boolean(data.orientationReferralRequired),
            orientationReferralTarget:
              typeof data.orientationReferralTarget === 'string' ? data.orientationReferralTarget : undefined,
            approvedByName: typeof data.approvedByName === 'string' ? data.approvedByName : undefined,
            mediaUrl: typeof data.mediaUrl === 'string' ? data.mediaUrl : undefined,
            isLocked: Boolean(data.isLocked),
            payload:
              data.payload && typeof data.payload === 'object'
                ? (data.payload as Record<string, unknown>)
                : {},
            versionNumber: Number(data.versionNumber || 1),
            corrections: Array.isArray(data.corrections)
              ? (data.corrections as Stage11CorrectionEntry[])
              : [],
            accessLogs: Array.isArray(data.accessLogs)
              ? (data.accessLogs as Stage11AccessLogEntry[])
              : [],
            history: Array.isArray(data.history) ? (data.history as Stage11HistoryEntry[]) : [],
            createdByUid: String(data.ownerUid || ''),
            createdByName: String(data.responsibleName || 'Docente'),
            createdByRole: 'Profesor',
            createdAtISO: new Date().toISOString(),
            updatedAtISO: new Date().toISOString(),
          } as Stage11Record;
        })
        .filter((x): x is Stage11Record => Boolean(x));
      onRecords(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

// ============================================================================
// SERVER API HELPERS (/api/stage11/*)
// ============================================================================
export async function fetchStage11ServerRecords(params: {
  institutionId: string;
  actorUid: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  categoryId?: string;
  ax11Code?: string;
}): Promise<Stage11Record[] | null> {
  try {
    const qs = new URLSearchParams({
      institutionId: params.institutionId,
      actorUid: params.actorUid,
      actorRole: params.actorRole,
    });
    if (params.actorAx02RoleCode) qs.set('actorAx02RoleCode', params.actorAx02RoleCode);
    if (params.categoryId) qs.set('categoryId', params.categoryId);
    if (params.ax11Code) qs.set('ax11Code', params.ax11Code);

    const resp = await fetch(`/api/stage11/records?${qs.toString()}`);
    if (!resp.ok) return null;
    const data = (await resp.json()) as { records?: Stage11Record[] };
    return Array.isArray(data.records) ? data.records : null;
  } catch {
    return null;
  }
}

export async function saveStage11ServerRecord(params: {
  record: Stage11Record;
  actorUid: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage11Record; error?: string }> {
  try {
    const resp = await fetch('/api/stage11/records', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = (await resp.json()) as { record?: Stage11Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'Error validando registro en el servidor.' };
    }
    return { ok: true, record: data.record || params.record };
  } catch {
    return { ok: true, record: params.record };
  }
}

export async function lockStage11RecordOnServer(params: {
  recordId: string;
  institutionId: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage11Record; error?: string }> {
  try {
    const resp = await fetch(`/api/stage11/records/${encodeURIComponent(params.recordId)}/lock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = (await resp.json()) as { record?: Stage11Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo bloquear el registro.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true };
  }
}

export async function transitionStage11RecordOnServer(params: {
  recordId: string;
  institutionId: string;
  nextStatus: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage11Record; error?: string }> {
  try {
    const resp = await fetch(
      `/api/stage11/records/${encodeURIComponent(params.recordId)}/transition`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      }
    );
    const data = (await resp.json()) as { record?: Stage11Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo cambiar el estado.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true };
  }
}

export async function deleteStage11RecordOnServer(params: {
  recordId: string;
  institutionId: string;
}): Promise<{ ok: boolean }> {
  try {
    await fetch(
      `/api/stage11/records/${encodeURIComponent(params.recordId)}?institutionId=${encodeURIComponent(
        params.institutionId
      )}`,
      { method: 'DELETE' }
    );
    return { ok: true };
  } catch {
    return { ok: true };
  }
}

export async function appendStage11CorrectionOnServer(params: {
  recordId: string;
  institutionId: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  reason: string;
  correctionText: string;
}): Promise<{ ok: boolean; record?: Stage11Record; error?: string }> {
  try {
    const resp = await fetch(
      `/api/stage11/records/${encodeURIComponent(params.recordId)}/corrections`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      }
    );
    const data = (await resp.json()) as { record?: Stage11Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo registrar la enmienda.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true };
  }
}

export async function executeStage11BulkServer(params: {
  institutionId: string;
  ax11Code: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  idempotencyKey: string;
  rows: Stage11BatchRowInput[];
}): Promise<{
  ok: boolean;
  createdCount: number;
  skippedDuplicate: boolean;
  errorCount: number;
  records: Stage11Record[];
  errors: Array<{ rowNumber: number; error: string }>;
}> {
  try {
    const resp = await fetch('/api/stage11/records/bulk', {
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
// EXPORTACIÓN MINIMIZADA CSV / PDF + INFORME DESCRIPTIVO + CERTIFICADO
// ============================================================================
export function exportStage11MinimizedCSV(params: {
  institutionName: string;
  records: Stage11Record[];
  viewerUid: string;
  institutionId: string;
  viewerRole: SportProRole;
  viewerAx02Code?: string;
}): void {
  const rows = buildMinimizedStage11ExportPure(params.records, {
    uid: params.viewerUid,
    institutionId: params.institutionId,
    role: params.viewerRole,
    ax02Code: params.viewerAx02Code,
  });

  const header = [
    'Codigo',
    'Categoria',
    'Sede',
    'EspacioONivel',
    'Responsable',
    'Estudiante',
    'DNIEnmascarado',
    'Estado',
    'ResumenCalculado',
    'Bloqueado',
    'ActualizadoISO',
  ];
  const csvLines = [
    header.join(','),
    ...rows.map((r) =>
      [
        r.codigo,
        r.categoria,
        r.sede,
        r.espacioONivel,
        r.responsable,
        r.estudiante,
        r.dniEnmascarado,
        r.estado,
        r.resumenCalculado,
        r.bloqueado,
        r.actualizadoISO,
      ]
        .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
        .join(',')
    ),
  ];

  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `athlonix_etapa11_educacion_${params.institutionId}_${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function exportStage11MinimizedPDF(params: {
  institutionName: string;
  records: Stage11Record[];
  viewerUid: string;
  institutionId: string;
  viewerRole: SportProRole;
  viewerAx02Code?: string;
}): void {
  const rows = buildMinimizedStage11ExportPure(params.records, {
    uid: params.viewerUid,
    institutionId: params.institutionId,
    role: params.viewerRole,
    ax02Code: params.viewerAx02Code,
  });

  const docPdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  docPdf.setFontSize(14);
  docPdf.text(`${params.institutionName} · Gestión Pedagógica y Académica`, 14, 15);
  docPdf.setFontSize(8.5);
  docPdf.text(
    `Emitido ${new Date().toISOString().slice(0, 16)} · Reporte minimizado no clínico · Cero IA paga.`,
    14,
    21
  );

  autoTable(docPdf, {
    startY: 26,
    head: [['Código', 'Cat.', 'Sede', 'Espacio/Nivel', 'Responsable', 'Estudiante', 'Estado', 'Resumen']],
    body: rows.map((r) => [
      r.codigo,
      r.categoria,
      r.sede,
      r.espacioONivel,
      r.responsable,
      r.estudiante,
      r.estado,
      r.resumenCalculado,
    ]),
    styles: { fontSize: 8 },
  });

  docPdf.save(
    `athlonix_etapa11_educacion_${params.institutionId}_${new Date().toISOString().slice(0, 10)}.pdf`
  );
}

export function exportAcademicDescriptiveTrajectoryPDF(params: {
  institutionName: string;
  studentName: string;
  periodLabel: string;
  rubricUsed: string;
  finalScorePct: number;
  achievementTier: string;
  attendancePct: number;
  narrativeSummary: string;
  authorName: string;
}): void {
  const docPdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  docPdf.setDrawColor(14, 165, 233);
  docPdf.setLineWidth(1.2);
  docPdf.rect(12, 12, 186, 273);
  docPdf.setFontSize(11);
  docPdf.text(params.institutionName.toUpperCase(), 105, 28, { align: 'center' });
  docPdf.setFontSize(18);
  docPdf.text('INFORME DESCRIPTIVO DE TRAYECTORIA ESCOLAR', 105, 44, { align: 'center' });
  docPdf.setFontSize(11);
  docPdf.text(`Estudiante: ${params.studentName}`, 22, 64);
  docPdf.text(`Período: ${params.periodLabel}`, 22, 72);
  docPdf.text(`Instrumento / Rúbrica: ${params.rubricUsed}`, 22, 80);
  docPdf.text(`Nivel alcanzado: ${params.achievementTier} (${params.finalScorePct}%)`, 22, 88);
  docPdf.text(`Presentismo del período: ${params.attendancePct}%`, 22, 96);

  docPdf.setFontSize(12);
  docPdf.text('Síntesis Pedagógica Descriptiva:', 22, 114);
  docPdf.setFontSize(10.5);
  const split = docPdf.splitTextToSize(params.narrativeSummary, 166);
  docPdf.text(split, 22, 124);

  docPdf.setFontSize(9.5);
  docPdf.text(`Responsable emisor: ${params.authorName}`, 22, 245);
  docPdf.setFontSize(8);
  docPdf.text(
    'Documento estrictamente pedagógico y no clínico emitido localmente.',
    105,
    274,
    { align: 'center' }
  );

  docPdf.save(
    `informe_trayectoria_${params.studentName.replace(/\s+/g, '_').toLowerCase()}.pdf`
  );
}
