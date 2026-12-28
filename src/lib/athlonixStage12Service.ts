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
import { getStage12Capability } from '../data/athlonixStage12Catalog';
import type { SportProRole } from '../types/sportpro';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  buildMinimizedStage12ExportPure,
  type Stage12AccessLogEntry,
  type Stage12BatchRowInput,
  type Stage12CorrectionEntry,
  type Stage12HistoryEntry,
  type Stage12Record,
} from './athlonixStage12Pure';
import { type ComunidadStoreState, type CourseRecord } from './comunidadUtils';
import { type HRStoreState, type StaffMemberRecord } from './hrUtils';
import { type CampusEdition, type CampusStoreState } from './campusUtils';
import { type EnrollmentStoreState } from './enrollmentUtils';

export * from './athlonixStage12Pure';

// ============================================================================
// PUENTES OPERATIVOS CON CURSOS, RRHH, CAMPUS E INSCRIPCIÓN INTEGRAL
// ============================================================================
export interface Stage12OperationalBridgeSnapshot {
  existingCourses: CourseRecord[];
  staffMembers: StaffMemberRecord[];
  campusEditions: CampusEdition[];
  activeEnrollmentsCount: number;
}

export function loadTrainingOperationalBridge(
  institutionId: string,
  _institutionName = 'Centro Formativo ATHLONIX'
): Stage12OperationalBridgeSnapshot {
  let comStore: Partial<ComunidadStoreState> = {};
  try {
    const raw = localStorage.getItem(`sportpro_comunidad_v2_${institutionId}`);
    if (raw) comStore = JSON.parse(raw) as ComunidadStoreState;
  } catch {
    comStore = {};
  }

  let hrStore: Partial<HRStoreState> = {};
  try {
    const raw = localStorage.getItem(`sportpro_hr_v2_${institutionId}`);
    if (raw) hrStore = JSON.parse(raw) as HRStoreState;
  } catch {
    hrStore = {};
  }

  let campusStore: Partial<CampusStoreState> = {};
  try {
    const raw = localStorage.getItem(`sportpro_campus_v2_${institutionId}`);
    if (raw) campusStore = JSON.parse(raw) as CampusStoreState;
  } catch {
    campusStore = {};
  }

  let enrollStore: Partial<EnrollmentStoreState> = {};
  try {
    const raw = localStorage.getItem(`sportpro_enrollment_v2_${institutionId}`);
    if (raw) enrollStore = JSON.parse(raw) as EnrollmentStoreState;
  } catch {
    enrollStore = {};
  }

  return {
    existingCourses: comStore.courses || [],
    staffMembers: hrStore.staff || [],
    campusEditions: campusStore.editions || [],
    activeEnrollmentsCount: (enrollStore.enrollments || []).length,
  };
}

// ============================================================================
// PERSISTENCIA LOCAL + FIRESTORE (/institutions/{id}/training_academy_records)
// ============================================================================
const STORAGE_PREFIX = 'athlonix_stage12_records_';

export function loadStage12LocalRecords(institutionId: string): Stage12Record[] {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${institutionId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Stage12Record[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

export function saveStage12LocalRecords(institutionId: string, records: Stage12Record[]): void {
  try {
    setCloudLocalItem(`${STORAGE_PREFIX}${institutionId}`, JSON.stringify(records));
  } catch {
    // ignore quota
  }
}

export function canSyncStage12ToFirestore(): boolean {
  const u = auth.currentUser;
  return Boolean(u && u.emailVerified);
}

export function sanitizeFirestoreValue(val: unknown): unknown {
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

export async function upsertStage12RecordToFirestore(
  institutionId: string,
  record: Stage12Record
): Promise<void> {
  if (!canSyncStage12ToFirestore()) return;
  const cleanId = record.id.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `institutions/${institutionId}/training_academy_records/${cleanId}`;
  try {
    const docRef = doc(db, 'institutions', institutionId, 'training_academy_records', cleanId);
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
      ax12Code: record.ax12Code,
      categoryId: record.categoryId,
      sedeName: (record.sedeName || 'Sede Central').slice(0, 120),
      disciplineOrService: (record.disciplineOrService || 'Capacitación').slice(0, 120),
      responsibleName: (record.responsibleName || 'Coordinador').slice(0, 120),
      courseCode: (record.courseCode || '').slice(0, 64),
      cohortCode: (record.cohortCode || '').slice(0, 64),
      participantId: (record.participantId || '').slice(0, 64),
      participantName: (record.participantName || '').slice(0, 140),
      participantUid: (record.participantUid || '').slice(0, 128),
      guardianUid: (record.guardianUid || '').slice(0, 128),
      credentialCode: (record.credentialCode || '').slice(0, 80),
      credentialKind: record.credentialKind || 'ninguno',
      credentialStatus: record.credentialStatus || 'Vigente',
      expiresAtISO: (record.expiresAtISO || '').slice(0, 32),
      status: record.status.slice(0, 64),
      privacyTier: record.privacyTier,
      protectionLevel: record.protectionLevel,
      ownerUid,
      isMinor: Boolean(record.isMinor),
      guardianVerified: Boolean(record.guardianVerified),
      guardianConsentVerified: Boolean(record.guardianConsentVerified),
      leadershipApproved: Boolean(record.leadershipApproved),
      clinicalSourceValidated: Boolean(record.clinicalSourceValidated),
      bibliographicSource: (record.bibliographicSource || '').slice(0, 200),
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

export async function deleteStage12RecordFromFirestore(
  institutionId: string,
  recordId: string
): Promise<void> {
  if (!canSyncStage12ToFirestore()) return;
  const cleanId = recordId.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `institutions/${institutionId}/training_academy_records/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'institutions', institutionId, 'training_academy_records', cleanId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribeStage12RecordsFromFirestore(
  institutionId: string,
  onRecords: (records: Stage12Record[]) => void
): () => void {
  if (!canSyncStage12ToFirestore() || !institutionId) return () => {};
  const colRef = collection(db, 'institutions', institutionId, 'training_academy_records');
  const q = query(colRef, orderBy('updatedAt', 'desc'), limit(200));
  const path = `institutions/${institutionId}/training_academy_records`;

  return onSnapshot(
    q,
    (snap) => {
      const list: Stage12Record[] = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          const code = String(data.ax12Code || 'AX-12-001');
          const cap = getStage12Capability(code);
          if (!cap) return null;
          return {
            id: String(data.id || d.id),
            institutionId: String(data.institutionId || institutionId),
            ax12Code: code,
            categoryId: cap.categoryId,
            sedeName: typeof data.sedeName === 'string' ? data.sedeName : 'Sede Central',
            disciplineOrService:
              typeof data.disciplineOrService === 'string' ? data.disciplineOrService : 'Capacitación',
            responsibleName:
              typeof data.responsibleName === 'string' ? data.responsibleName : 'Coordinador',
            courseCode: typeof data.courseCode === 'string' ? data.courseCode : undefined,
            cohortCode: typeof data.cohortCode === 'string' ? data.cohortCode : undefined,
            participantId: typeof data.participantId === 'string' ? data.participantId : undefined,
            participantName: typeof data.participantName === 'string' ? data.participantName : undefined,
            participantUid: typeof data.participantUid === 'string' ? data.participantUid : undefined,
            guardianUid: typeof data.guardianUid === 'string' ? data.guardianUid : undefined,
            credentialCode: typeof data.credentialCode === 'string' ? data.credentialCode : undefined,
            credentialKind: (data.credentialKind as Stage12Record['credentialKind']) || 'ninguno',
            credentialStatus: (data.credentialStatus as Stage12Record['credentialStatus']) || 'Vigente',
            expiresAtISO: typeof data.expiresAtISO === 'string' ? data.expiresAtISO : undefined,
            status: String(data.status || cap.workflowStates[0]),
            privacyTier: cap.privacyTier,
            protectionLevel: cap.protectionLevel,
            isMinor: Boolean(data.isMinor),
            guardianVerified: Boolean(data.guardianVerified),
            guardianConsentVerified: Boolean(data.guardianConsentVerified),
            leadershipApproved: Boolean(data.leadershipApproved),
            clinicalSourceValidated: Boolean(data.clinicalSourceValidated),
            bibliographicSource:
              typeof data.bibliographicSource === 'string' ? data.bibliographicSource : undefined,
            approvedByName: typeof data.approvedByName === 'string' ? data.approvedByName : undefined,
            mediaUrl: typeof data.mediaUrl === 'string' ? data.mediaUrl : undefined,
            isLocked: Boolean(data.isLocked),
            payload:
              data.payload && typeof data.payload === 'object'
                ? (data.payload as Record<string, unknown>)
                : {},
            versionNumber: Number(data.versionNumber || 1),
            corrections: Array.isArray(data.corrections)
              ? (data.corrections as Stage12CorrectionEntry[])
              : [],
            accessLogs: Array.isArray(data.accessLogs)
              ? (data.accessLogs as Stage12AccessLogEntry[])
              : [],
            history: Array.isArray(data.history) ? (data.history as Stage12HistoryEntry[]) : [],
            createdByUid: String(data.ownerUid || ''),
            createdByName: String(data.responsibleName || 'Coordinador'),
            createdByRole: 'Administrador',
            createdAtISO: new Date().toISOString(),
            updatedAtISO: new Date().toISOString(),
          } as Stage12Record;
        })
        .filter((x): x is Stage12Record => Boolean(x));
      onRecords(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

// ============================================================================
// SERVER API HELPERS (/api/stage12/*)
// ============================================================================
export async function fetchStage12ServerRecords(params: {
  institutionId: string;
  actorUid: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  categoryId?: string;
  ax12Code?: string;
}): Promise<Stage12Record[] | null> {
  try {
    const qs = new URLSearchParams({
      institutionId: params.institutionId,
      actorUid: params.actorUid,
      actorRole: params.actorRole,
    });
    if (params.actorAx02RoleCode) qs.set('actorAx02RoleCode', params.actorAx02RoleCode);
    if (params.categoryId) qs.set('categoryId', params.categoryId);
    if (params.ax12Code) qs.set('ax12Code', params.ax12Code);

    const resp = await fetch(`/api/stage12/records?${qs.toString()}`);
    if (!resp.ok) return null;
    const data = (await resp.json()) as { records?: Stage12Record[] };
    return Array.isArray(data.records) ? data.records : null;
  } catch {
    return null;
  }
}

export async function saveStage12ServerRecord(params: {
  record: Stage12Record;
  actorUid: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage12Record; error?: string }> {
  try {
    const resp = await fetch('/api/stage12/records', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = (await resp.json()) as { record?: Stage12Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'Error validando registro en el servidor.' };
    }
    return { ok: true, record: data.record || params.record };
  } catch {
    return { ok: true, record: params.record };
  }
}

export async function lockStage12RecordOnServer(params: {
  recordId: string;
  institutionId: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage12Record; error?: string }> {
  try {
    const resp = await fetch(`/api/stage12/records/${encodeURIComponent(params.recordId)}/lock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = (await resp.json()) as { record?: Stage12Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo bloquear el registro.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true };
  }
}

export async function transitionStage12RecordOnServer(params: {
  recordId: string;
  institutionId: string;
  nextStatus: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage12Record; error?: string }> {
  try {
    const resp = await fetch(
      `/api/stage12/records/${encodeURIComponent(params.recordId)}/transition`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      }
    );
    const data = (await resp.json()) as { record?: Stage12Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo cambiar el estado.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true };
  }
}

export async function deleteStage12RecordOnServer(params: {
  recordId: string;
  institutionId: string;
}): Promise<{ ok: boolean }> {
  try {
    await fetch(
      `/api/stage12/records/${encodeURIComponent(params.recordId)}?institutionId=${encodeURIComponent(
        params.institutionId
      )}`,
      { method: 'DELETE' }
    );
    return { ok: true };
  } catch {
    return { ok: true };
  }
}

export async function appendStage12CorrectionOnServer(params: {
  recordId: string;
  institutionId: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  reason: string;
  correctionText: string;
}): Promise<{ ok: boolean; record?: Stage12Record; error?: string }> {
  try {
    const resp = await fetch(
      `/api/stage12/records/${encodeURIComponent(params.recordId)}/corrections`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      }
    );
    const data = (await resp.json()) as { record?: Stage12Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo registrar la enmienda.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true };
  }
}

export async function executeStage12BulkServer(params: {
  institutionId: string;
  ax12Code: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  idempotencyKey: string;
  rows: Stage12BatchRowInput[];
}): Promise<{
  ok: boolean;
  createdCount: number;
  skippedDuplicate: boolean;
  errorCount: number;
  records: Stage12Record[];
  errors: Array<{ rowNumber: number; error: string }>;
}> {
  try {
    const resp = await fetch('/api/stage12/records/bulk', {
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
// EXPORTACIÓN MINIMIZADA CSV / PDF + CERTIFICADO Y CONSTANCIA OFICIAL PDF
// ============================================================================
export function exportStage12MinimizedCSV(params: {
  institutionName: string;
  records: Stage12Record[];
  viewerUid: string;
  institutionId: string;
  viewerRole: SportProRole;
  viewerAx02Code?: string;
}): void {
  const rows = buildMinimizedStage12ExportPure(params.records, {
    uid: params.viewerUid,
    institutionId: params.institutionId,
    role: params.viewerRole,
    ax02Code: params.viewerAx02Code,
  });

  const header = [
    'Codigo',
    'Categoria',
    'Sede',
    'Disciplina',
    'Cohorte',
    'Participante',
    'Credencial',
    'Estado',
    'Resumen',
    'FechaISO',
  ];
  const csvLines = [
    header.join(','),
    ...rows.map((r) =>
      [
        r.codigo,
        r.categoria,
        r.sede,
        r.disciplina,
        r.cohorte,
        r.participante,
        r.credencial,
        r.estado,
        r.resumen,
        r.fechaISO,
      ]
        .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
        .join(',')
    ),
  ];

  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `athlonix_etapa12_capacitacion_${params.institutionId}_${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function exportStage12MinimizedPDF(params: {
  institutionName: string;
  records: Stage12Record[];
  viewerUid: string;
  institutionId: string;
  viewerRole: SportProRole;
  viewerAx02Code?: string;
}): void {
  const rows = buildMinimizedStage12ExportPure(params.records, {
    uid: params.viewerUid,
    institutionId: params.institutionId,
    role: params.viewerRole,
    ax02Code: params.viewerAx02Code,
  });

  const docPdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  docPdf.setFontSize(14);
  docPdf.text(`${params.institutionName} · Capacitación y Certificación`, 14, 15);
  docPdf.setFontSize(8.5);
  docPdf.text(
    `Emitido ${new Date().toISOString().slice(0, 16)} · Reporte minimizado no clínico · Cero IA paga.`,
    14,
    21
  );

  autoTable(docPdf, {
    startY: 26,
    head: [['Código', 'Cat.', 'Sede', 'Disciplina', 'Cohorte', 'Participante', 'Credencial', 'Estado', 'Resumen']],
    body: rows.map((r) => [
      r.codigo,
      r.categoria,
      r.sede,
      r.disciplina,
      r.cohorte,
      r.participante,
      r.credencial,
      r.estado,
      r.resumen,
    ]),
    styles: { fontSize: 8 },
  });

  docPdf.save(
    `athlonix_etapa12_capacitacion_${params.institutionId}_${new Date().toISOString().slice(0, 10)}.pdf`
  );
}

export function exportTrainingCredentialPDF(params: {
  institutionName: string;
  participantName: string;
  courseTitle: string;
  cohortCode: string;
  credentialCode: string;
  documentKind: 'Certificado de Aprobación por Competencias' | 'Constancia de Asistencia (Sin Aprobación Evaluativa)';
  totalHours: number;
  authorityName: string;
}): void {
  const isApproval = params.documentKind.includes('Aprobación');
  const docPdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  docPdf.setDrawColor(isApproval ? 16 : 14, isApproval ? 185 : 165, isApproval ? 129 : 233);
  docPdf.setLineWidth(1.5);
  docPdf.rect(12, 12, 273, 186);

  docPdf.setFontSize(11);
  docPdf.text(params.institutionName.toUpperCase(), 148.5, 32, { align: 'center' });
  docPdf.setFontSize(22);
  docPdf.text(
    isApproval ? 'CERTIFICADO DE APROBACIÓN POR COMPETENCIAS' : 'CONSTANCIA OFICIAL DE ASISTENCIA',
    148.5,
    52,
    { align: 'center' }
  );

  docPdf.setFontSize(12);
  docPdf.text('Se deja constancia institucional de que:', 148.5, 72, { align: 'center' });
  docPdf.setFontSize(20);
  docPdf.text(params.participantName, 148.5, 88, { align: 'center' });

  docPdf.setFontSize(11);
  const body = isApproval
    ? `Ha completado y APROBADO todas las instancias evaluativas por competencias del programa "${params.courseTitle}" (Cohorte ${params.cohortCode}), acreditando una carga horaria total de ${params.totalHours} horas.`
    : `Ha participado en calidad de asistente del programa "${params.courseTitle}" (Cohorte ${params.cohortCode}) con ${params.totalHours} horas registradas. Esta constancia acredita asistencia y NO implica aprobación evaluativa de competencias.`;
  const lines = docPdf.splitTextToSize(body, 220);
  docPdf.text(lines, 148.5, 108, { align: 'center' });

  docPdf.setFontSize(10);
  docPdf.text(`Código Verificable: ${params.credentialCode}`, 30, 168);
  docPdf.text(`Autoridad Certificante: ${params.authorityName}`, 267, 168, { align: 'right' });

  docPdf.setFontSize(8);
  docPdf.text(
    'Verificable mediante Hub SmartQR ATHLONIX · Emisión sujeta a control anti-duplicación y reválida.',
    148.5,
    185,
    { align: 'center' }
  );

  docPdf.save(
    `${isApproval ? 'certificado' : 'constancia_asistencia'}_${params.credentialCode}.pdf`
  );
}
