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
import { getStage13Capability } from '../data/athlonixStage13Catalog';
import type { SportProRole } from '../types/sportpro';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  mapStage13RecordToMinimizedExportRowPure,
  sanitizeStage13RecordForViewerPure,
  type Stage13AccessLogEntry,
  type Stage13BatchRowInput,
  type Stage13CorrectionEntry,
  type Stage13HistoryEntry,
  type Stage13Record,
} from './athlonixStage13Pure';
import { type EnrollmentStoreState } from './enrollmentUtils';
import { type InstitutionalEvent } from './eventsUtils';

export * from './athlonixStage13Pure';

// ============================================================================
// PUENTE OPERATIVO CON EVENTOS, INSCRIPCIÓN INTEGRAL, CATEGORÍAS Y ROPERO
// ============================================================================
export interface Stage13OperationalBridgeSnapshot {
  existingEvents: InstitutionalEvent[];
  activeEnrollmentsCount: number;
  minorEnrollmentsCount: number;
  kitItemsCount: number;
  inventoryItemsCount: number;
}

export function loadArtisticOperationalBridge(
  institutionId: string,
  _institutionName = 'Centro Cultural ATHLONIX'
): Stage13OperationalBridgeSnapshot {
  let eventsList: InstitutionalEvent[] = [];
  try {
    const raw = localStorage.getItem(`sportpro_events_v2_${institutionId}`);
    const parsed = raw ? (JSON.parse(raw) as unknown) : null;
    eventsList = Array.isArray(parsed) ? (parsed as InstitutionalEvent[]) : [];
  } catch {
    eventsList = [];
  }

  let enrollStore: Partial<EnrollmentStoreState> = {};
  try {
    const raw = localStorage.getItem(`sportpro_enrollment_v2_${institutionId}`);
    if (raw) enrollStore = JSON.parse(raw) as EnrollmentStoreState;
  } catch {
    enrollStore = {};
  }

  let kitItemsCount = 0;
  let inventoryItemsCount = 0;
  try {
    const rawInst = localStorage.getItem(`sportpro_instalaciones_v2_${institutionId}`);
    if (rawInst) {
      const parsedInst = JSON.parse(rawInst) as { kitDeliveries?: unknown[]; inventoryItems?: unknown[] };
      kitItemsCount = Array.isArray(parsedInst.kitDeliveries) ? parsedInst.kitDeliveries.length : 0;
      inventoryItemsCount = Array.isArray(parsedInst.inventoryItems) ? parsedInst.inventoryItems.length : 0;
    }
  } catch {
    kitItemsCount = 0;
    inventoryItemsCount = 0;
  }

  const enrollments = enrollStore.enrollments || [];
  const minorEnrollmentsCount = enrollments.filter((e) => e.isMinor).length;

  return {
    existingEvents: eventsList,
    activeEnrollmentsCount: enrollments.length,
    minorEnrollmentsCount,
    kitItemsCount,
    inventoryItemsCount,
  };
}

// ============================================================================
// PERSISTENCIA LOCAL + FIRESTORE (/institutions/{id}/artistic_academy_records)
// ============================================================================
const STORAGE_PREFIX = 'athlonix_stage13_records_';

export function loadStage13LocalRecords(institutionId: string): Stage13Record[] {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${institutionId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Stage13Record[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

export function saveStage13LocalRecords(institutionId: string, records: Stage13Record[]): void {
  try {
    setCloudLocalItem(`${STORAGE_PREFIX}${institutionId}`, JSON.stringify(records));
  } catch {
    // ignore quota errors
  }
}

export function canSyncStage13ToFirestore(): boolean {
  const u = auth.currentUser;
  return Boolean(u && u.emailVerified);
}

export function sanitizeFirestoreValueStage13(val: unknown): unknown {
  if (val === undefined) return null;
  if (val === null || typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
    return val;
  }
  if (Array.isArray(val)) {
    return val.map((item) => sanitizeFirestoreValueStage13(item));
  }
  if (typeof val === 'object') {
    const proto = Object.getPrototypeOf(val);
    if (proto !== Object.prototype && proto !== null) {
      return val;
    }
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) out[k] = sanitizeFirestoreValueStage13(v);
    }
    return out;
  }
  return String(val);
}

export async function upsertStage13RecordToFirestore(
  institutionId: string,
  record: Stage13Record
): Promise<void> {
  if (!canSyncStage13ToFirestore()) return;
  const cleanId = record.id.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `institutions/${institutionId}/artistic_academy_records/${cleanId}`;
  try {
    const docRef = doc(db, 'institutions', institutionId, 'artistic_academy_records', cleanId);
    const snap = await getDoc(docRef);
    const exists = snap.exists();
    if (exists && snap.data()?.isLocked === true) {
      const amendPatch = sanitizeFirestoreValueStage13({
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

    const baseBody = sanitizeFirestoreValueStage13({
      id: cleanId,
      institutionId,
      ax13Code: record.ax13Code,
      categoryId: record.categoryId,
      sedeName: (record.sedeName || 'Sede Cultural').slice(0, 120),
      disciplineOrService: (record.disciplineOrService || 'Arte y Expresión').slice(0, 120),
      responsibleName: (record.responsibleName || 'Dirección Artística').slice(0, 120),
      productionTitle: (record.productionTitle || '').slice(0, 140),
      castGroup: (record.castGroup || '').slice(0, 80),
      artistId: (record.artistId || '').slice(0, 64),
      artistName: (record.artistName || '').slice(0, 140),
      artistUid: (record.artistUid || '').slice(0, 128),
      guardianUid: (record.guardianUid || '').slice(0, 128),
      status: record.status.slice(0, 64),
      privacyTier: record.privacyTier,
      protectionLevel: record.protectionLevel,
      ownerUid,
      isMinor: Boolean(record.isMinor),
      guardianVerified: Boolean(record.guardianVerified),
      guardianConsentVerified: Boolean(record.guardianConsentVerified),
      directionApproved: Boolean(record.directionApproved),
      pedagogicalSourceValidated: Boolean(record.pedagogicalSourceValidated),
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

export async function deleteStage13RecordFromFirestore(
  institutionId: string,
  recordId: string
): Promise<void> {
  if (!canSyncStage13ToFirestore()) return;
  const cleanId = recordId.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `institutions/${institutionId}/artistic_academy_records/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'institutions', institutionId, 'artistic_academy_records', cleanId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribeStage13RecordsFromFirestore(
  institutionId: string,
  onRecords: (records: Stage13Record[]) => void
): () => void {
  if (!canSyncStage13ToFirestore() || !institutionId) return () => {};
  const colRef = collection(db, 'institutions', institutionId, 'artistic_academy_records');
  const q = query(colRef, orderBy('updatedAt', 'desc'), limit(200));
  const path = `institutions/${institutionId}/artistic_academy_records`;

  return onSnapshot(
    q,
    (snap) => {
      const list: Stage13Record[] = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          const code = String(data.ax13Code || 'AX-13-001');
          const cap = getStage13Capability(code);
          if (!cap) return null;
          return {
            id: String(data.id || d.id),
            institutionId: String(data.institutionId || institutionId),
            ax13Code: code,
            categoryId: cap.categoryId,
            sedeName: typeof data.sedeName === 'string' ? data.sedeName : 'Sede Cultural',
            disciplineOrService:
              typeof data.disciplineOrService === 'string' ? data.disciplineOrService : 'Arte y Expresión',
            responsibleName:
              typeof data.responsibleName === 'string' ? data.responsibleName : 'Dirección Artística',
            productionTitle: typeof data.productionTitle === 'string' ? data.productionTitle : undefined,
            castGroup: typeof data.castGroup === 'string' ? data.castGroup : undefined,
            artistId: typeof data.artistId === 'string' ? data.artistId : undefined,
            artistName: typeof data.artistName === 'string' ? data.artistName : undefined,
            artistUid: typeof data.artistUid === 'string' ? data.artistUid : undefined,
            guardianUid: typeof data.guardianUid === 'string' ? data.guardianUid : undefined,
            status: String(data.status || cap.workflowStates[0]),
            privacyTier: cap.privacyTier,
            protectionLevel: cap.protectionLevel,
            isMinor: Boolean(data.isMinor),
            guardianVerified: Boolean(data.guardianVerified),
            guardianConsentVerified: Boolean(data.guardianConsentVerified),
            directionApproved: Boolean(data.directionApproved),
            pedagogicalSourceValidated: Boolean(data.pedagogicalSourceValidated),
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
              ? (data.corrections as Stage13CorrectionEntry[])
              : [],
            accessLogs: Array.isArray(data.accessLogs)
              ? (data.accessLogs as Stage13AccessLogEntry[])
              : [],
            history: Array.isArray(data.history) ? (data.history as Stage13HistoryEntry[]) : [],
            createdByUid: String(data.ownerUid || ''),
            createdByName: String(data.responsibleName || 'Dirección Artística'),
            createdByRole: 'Director Técnico (DT)',
            createdAtISO: new Date().toISOString(),
            updatedAtISO: new Date().toISOString(),
          } as Stage13Record;
        })
        .filter((x): x is Stage13Record => Boolean(x));
      onRecords(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

// ============================================================================
// SERVER API HELPERS (/api/stage13/*)
// ============================================================================
export async function fetchStage13ServerRecords(params: {
  institutionId: string;
  actorUid: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  categoryId?: string;
  ax13Code?: string;
}): Promise<Stage13Record[] | null> {
  try {
    const qs = new URLSearchParams({
      institutionId: params.institutionId,
      actorUid: params.actorUid,
      actorRole: params.actorRole,
    });
    if (params.actorAx02RoleCode) qs.set('actorAx02RoleCode', params.actorAx02RoleCode);
    if (params.categoryId) qs.set('categoryId', params.categoryId);
    if (params.ax13Code) qs.set('ax13Code', params.ax13Code);

    const resp = await fetch(`/api/stage13/records?${qs.toString()}`);
    if (!resp.ok) return null;
    const data = (await resp.json()) as { records?: Stage13Record[] };
    return Array.isArray(data.records) ? data.records : null;
  } catch {
    return null;
  }
}

export async function saveStage13ServerRecord(params: {
  record: Stage13Record;
  actorUid: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage13Record; error?: string }> {
  try {
    const resp = await fetch('/api/stage13/records', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = (await resp.json()) as { record?: Stage13Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'Error validando registro en el servidor.' };
    }
    return { ok: true, record: data.record || params.record };
  } catch {
    return { ok: true, record: params.record };
  }
}

export async function lockStage13RecordOnServer(params: {
  recordId: string;
  institutionId: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage13Record; error?: string }> {
  try {
    const resp = await fetch(`/api/stage13/records/${encodeURIComponent(params.recordId)}/lock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = (await resp.json()) as { record?: Stage13Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo bloquear el registro.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true };
  }
}

export async function transitionStage13RecordOnServer(params: {
  recordId: string;
  institutionId: string;
  nextStatus: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage13Record; error?: string }> {
  try {
    const resp = await fetch(
      `/api/stage13/records/${encodeURIComponent(params.recordId)}/transition`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      }
    );
    const data = (await resp.json()) as { record?: Stage13Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo cambiar el estado.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true };
  }
}

export async function deleteStage13RecordOnServer(params: {
  recordId: string;
  institutionId: string;
}): Promise<{ ok: boolean }> {
  try {
    await fetch(
      `/api/stage13/records/${encodeURIComponent(params.recordId)}?institutionId=${encodeURIComponent(
        params.institutionId
      )}`,
      { method: 'DELETE' }
    );
    return { ok: true };
  } catch {
    return { ok: true };
  }
}

export async function appendStage13CorrectionOnServer(params: {
  recordId: string;
  institutionId: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  reason: string;
  correctionText: string;
}): Promise<{ ok: boolean; record?: Stage13Record; error?: string }> {
  try {
    const resp = await fetch(
      `/api/stage13/records/${encodeURIComponent(params.recordId)}/corrections`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      }
    );
    const data = (await resp.json()) as { record?: Stage13Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo registrar la enmienda.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true };
  }
}

export async function executeStage13BulkServer(params: {
  institutionId: string;
  ax13Code: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  idempotencyKey: string;
  rows: Stage13BatchRowInput[];
}): Promise<{
  ok: boolean;
  createdCount: number;
  skippedDuplicate: boolean;
  errorCount: number;
  records: Stage13Record[];
  errors: Array<{ rowNumber: number; error: string }>;
}> {
  try {
    const resp = await fetch('/api/stage13/records/bulk', {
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
// EXPORTACIÓN MINIMIZADA CSV / PDF + PROGRAMA DE MANO DIGITAL DE GALA PDF
// ============================================================================
export function exportStage13MinimizedCSV(params: {
  institutionName: string;
  records: Stage13Record[];
  viewerUid: string;
  institutionId: string;
  viewerRole: SportProRole;
  viewerAx02Code?: string;
}): void {
  const rows = params.records
    .map((r) =>
      sanitizeStage13RecordForViewerPure(r, {
        uid: params.viewerUid,
        institutionId: params.institutionId,
        role: params.viewerRole,
        ax02Code: params.viewerAx02Code,
      })
    )
    .filter((r): r is Stage13Record => Boolean(r))
    .map(mapStage13RecordToMinimizedExportRowPure);

  const header = [
    'Codigo',
    'Categoria',
    'Sede',
    'Disciplina',
    'Obra',
    'Estado',
    'Resumen',
    'Bloqueado',
    'FechaActualizacion',
  ];
  const csvLines = [
    header.join(','),
    ...rows.map((r) =>
      [
        r.codigo,
        r.categoria,
        r.sede,
        r.disciplina,
        r.obra,
        r.estado,
        r.resumen,
        r.bloqueado,
        r.fechaActualizacion,
      ]
        .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
        .join(',')
    ),
  ];

  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `athlonix_etapa13_arte_cultura_${params.institutionId}_${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function exportStage13MinimizedPDF(params: {
  institutionName: string;
  records: Stage13Record[];
  viewerUid: string;
  institutionId: string;
  viewerRole: SportProRole;
  viewerAx02Code?: string;
}): void {
  const rows = params.records
    .map((r) =>
      sanitizeStage13RecordForViewerPure(r, {
        uid: params.viewerUid,
        institutionId: params.institutionId,
        role: params.viewerRole,
        ax02Code: params.viewerAx02Code,
      })
    )
    .filter((r): r is Stage13Record => Boolean(r))
    .map(mapStage13RecordToMinimizedExportRowPure);

  const docPdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  docPdf.setFontSize(14);
  docPdf.text(`${params.institutionName} · Arte, Cultura y Expresión`, 14, 15);
  docPdf.setFontSize(8.5);
  docPdf.text(
    `Emitido ${new Date().toISOString().slice(0, 16)} · Reporte minimizado sin datos restringidos ni clínicos · Cero IA paga.`,
    14,
    21
  );

  autoTable(docPdf, {
    startY: 26,
    head: [['Código', 'Cat.', 'Sede', 'Disciplina', 'Obra / Muestra', 'Estado', 'Resumen', 'Bloqueado']],
    body: rows.map((r) => [
      r.codigo,
      r.categoria,
      r.sede,
      r.disciplina,
      r.obra,
      r.estado,
      r.resumen,
      r.bloqueado,
    ]),
    styles: { fontSize: 8 },
  });

  docPdf.save(
    `athlonix_etapa13_arte_cultura_${params.institutionId}_${new Date().toISOString().slice(0, 10)}.pdf`
  );
}

export function exportStage13ProgramHandbillPDF(params: {
  institutionName: string;
  productionTitle: string;
  venueName: string;
  galaDate: string;
  directorName: string;
  numbers: Array<{ order: number; title: string; durationMin: number; castTag: string }>;
}): void {
  const docPdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  docPdf.setDrawColor(217, 20, 47);
  docPdf.setLineWidth(1.2);
  docPdf.rect(12, 12, 186, 273);

  docPdf.setFontSize(10);
  docPdf.text(params.institutionName.toUpperCase(), 105, 28, { align: 'center' });
  docPdf.setFontSize(20);
  docPdf.text('PROGRAMA OFICIAL DE MUESTRA', 105, 42, { align: 'center' });
  docPdf.setFontSize(14);
  docPdf.text(params.productionTitle, 105, 54, { align: 'center' });
  docPdf.setFontSize(10);
  docPdf.text(`${params.venueName} · ${params.galaDate}`, 105, 62, { align: 'center' });

  autoTable(docPdf, {
    startY: 72,
    head: [['Orden', 'Cuadro / Pieza Escénica', 'Elenco / Cátedra', 'Duración']],
    body: params.numbers.map((n) => [
      `#${n.order}`,
      n.title,
      n.castTag,
      `${n.durationMin} min`,
    ]),
    styles: { fontSize: 9 },
  });

  docPdf.setFontSize(9);
  docPdf.text(`Dirección Artística: ${params.directorName}`, 20, 268);
  docPdf.text('Programa digital · Generado localmente.', 105, 276, { align: 'center' });

  docPdf.save(`programa_${params.productionTitle.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 32)}.pdf`);
}
