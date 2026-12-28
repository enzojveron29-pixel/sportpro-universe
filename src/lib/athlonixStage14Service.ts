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
import { getStage14Capability } from '../data/athlonixStage14Catalog';
import type { SportProRole } from '../types/sportpro';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  mapStage14RecordToMinimizedExportRowPure,
  sanitizeStage14RecordForViewerPure,
  type Stage14AccessLogEntry,
  type Stage14BatchRowInput,
  type Stage14CorrectionEntry,
  type Stage14HistoryEntry,
  type Stage14Record,
  type SwimMeetHeatAssignmentItem,
} from './athlonixStage14Pure';
import { type InstalacionesStoreState } from './instalacionesUtils';
import { type EmergencyStoreState } from './emergencyUtils';
import { type FamiliesPortalStoreState } from './familiesUtils';
import { type EnrollmentStoreState } from './enrollmentUtils';
import { type InstitutionalEvent } from './eventsUtils';

export * from './athlonixStage14Pure';

// ============================================================================
// PUENTE OPERATIVO REAL CON INSTALACIONES, EMERGENCIAS, FAMILIAS, INSCRIPCIONES Y EVENTOS
// ============================================================================
export interface Stage14OperationalBridgeSnapshot {
  poolsCount: number;
  poolMainName: string;
  poolCapacity: number;
  poolOccupied: number;
  waterTicketsCount: number;
  brigadeMembersCount: number;
  emergencyIncidentsCount: number;
  rescueEquipmentCount: number;
  activeFamiliesCount: number;
  minorDependentsCount: number;
  aquaticEnrollmentsCount: number;
  aquaticLostItemsCount: number;
  aquaticKitsCount: number;
  upcomingEventsCount: number;
}

export function loadAquaticOperationalBridge(
  institutionId: string,
  _institutionName = 'Natatorio ATHLONIX'
): Stage14OperationalBridgeSnapshot {
  let instStore: Partial<InstalacionesStoreState> = {};
  try {
    const raw = localStorage.getItem(`sportpro_instalaciones_v2_${institutionId}`);
    if (raw) instStore = JSON.parse(raw) as InstalacionesStoreState;
  } catch {
    instStore = {};
  }

  let emerStore: Partial<EmergencyStoreState> = {};
  try {
    const raw = localStorage.getItem(`sportpro_emergency_v2_${institutionId}`);
    if (raw) emerStore = JSON.parse(raw) as EmergencyStoreState;
  } catch {
    emerStore = {};
  }

  let famStore: Partial<FamiliesPortalStoreState> = {};
  try {
    const raw = localStorage.getItem(`sportpro_families_v2_${institutionId}`);
    if (raw) famStore = JSON.parse(raw) as FamiliesPortalStoreState;
  } catch {
    famStore = {};
  }

  let enrollStore: Partial<EnrollmentStoreState> = {};
  try {
    const raw = localStorage.getItem(`sportpro_enrollment_v2_${institutionId}`);
    if (raw) enrollStore = JSON.parse(raw) as EnrollmentStoreState;
  } catch {
    enrollStore = {};
  }

  let eventsList: InstitutionalEvent[] = [];
  try {
    const raw = localStorage.getItem(`sportpro_events_v2_${institutionId}`);
    const parsed = raw ? (JSON.parse(raw) as unknown) : null;
    eventsList = Array.isArray(parsed) ? (parsed as InstitutionalEvent[]) : [];
  } catch {
    eventsList = [];
  }

  const spaces = Array.isArray(instStore.spaces) ? instStore.spaces : [];
  const aquaticSpaces = spaces.filter((s) =>
    `${s.name} ${s.type} ${s.surface || ''}`.toLowerCase().match(/piscina|pileta|natatorio|andarivel|agua/)
  );
  const mainPool = aquaticSpaces[0] ?? spaces[0];
  const tickets = Array.isArray(instStore.maintenanceTickets) ? instStore.maintenanceTickets : [];
  const waterTickets = tickets.filter((t) =>
    `${t.spaceName} ${t.title}`.toLowerCase().match(/piscina|pileta|ph|cloro|caldera|agua/)
  );
  const lostItems = Array.isArray(instStore.lostItems) ? instStore.lostItems : [];
  const aquaticLost = lostItems.filter((l) =>
    `${l.sector || ''} ${l.description || ''}`.toLowerCase().match(/piscina|pileta|vestuario|antiparra|gorra/)
  );
  const kits = Array.isArray(instStore.kitDeliveries) ? instStore.kitDeliveries : [];
  const families = Array.isArray(famStore.families) ? famStore.families : [];
  const dependents = families.reduce((acc, f) => acc + (Array.isArray(f.dependents) ? f.dependents.length : 0), 0);
  const enrollments = Array.isArray(enrollStore.enrollments) ? enrollStore.enrollments : [];
  const aquaticEnrollments = enrollments.filter((e) =>
    `${e.discipline || ''} ${e.category || ''}`.toLowerCase().match(/nataci|aquagym|matro|pileta/)
  );

  return {
    poolsCount: aquaticSpaces.length,
    poolMainName: mainPool?.name || '',
    poolCapacity: Number(mainPool?.capacity || 0),
    poolOccupied: Number(mainPool?.occupied || 0),
    waterTicketsCount: waterTickets.length,
    brigadeMembersCount: Array.isArray(emerStore.brigade) ? emerStore.brigade.length : 0,
    emergencyIncidentsCount: Array.isArray(emerStore.incidents) ? emerStore.incidents.length : 0,
    rescueEquipmentCount: Array.isArray(emerStore.equipment) ? emerStore.equipment.length : 0,
    activeFamiliesCount: families.length,
    minorDependentsCount: dependents,
    aquaticEnrollmentsCount: aquaticEnrollments.length || enrollments.length,
    aquaticLostItemsCount: aquaticLost.length,
    aquaticKitsCount: kits.length,
    upcomingEventsCount: eventsList.length,
  };
}

// ============================================================================
// PERSISTENCIA LOCAL + FIRESTORE (/institutions/{id}/aquatic_center_records)
// ============================================================================
const STORAGE_PREFIX = 'athlonix_stage14_records_';

export function loadStage14LocalRecords(institutionId: string): Stage14Record[] {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${institutionId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Stage14Record[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

export function saveStage14LocalRecords(institutionId: string, records: Stage14Record[]): void {
  try {
    setCloudLocalItem(`${STORAGE_PREFIX}${institutionId}`, JSON.stringify(records));
  } catch {
    // ignore storage quota errors
  }
}

export function canSyncStage14ToFirestore(): boolean {
  const u = auth.currentUser;
  return Boolean(u && u.emailVerified);
}

export function sanitizeFirestoreValueStage14(val: unknown): unknown {
  if (val === undefined) return null;
  if (val === null || typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
    return val;
  }
  if (Array.isArray(val)) {
    return val.map((item) => sanitizeFirestoreValueStage14(item));
  }
  if (typeof val === 'object') {
    const proto = Object.getPrototypeOf(val);
    if (proto !== Object.prototype && proto !== null) {
      return val;
    }
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) out[k] = sanitizeFirestoreValueStage14(v);
    }
    return out;
  }
  return null;
}

export function subscribeStage14RecordsFromFirestore(
  institutionId: string,
  onData: (records: Stage14Record[]) => void,
  onError?: (err: unknown) => void
): () => void {
  if (!canSyncStage14ToFirestore() || !institutionId) {
    return () => {};
  }
  const colRef = collection(db, 'institutions', institutionId, 'aquatic_center_records');
  const q = query(colRef, orderBy('updatedAtISO', 'desc'), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const rows: Stage14Record[] = [];
      snap.forEach((docSnap) => {
        const data = docSnap.data() as Record<string, unknown>;
        if (!data || !data.ax14Code) return;
        const cap = getStage14Capability(String(data.ax14Code));
        rows.push({
          id: docSnap.id,
          institutionId,
          ax14Code: String(data.ax14Code),
          categoryId: (data.categoryId as Stage14Record['categoryId']) ?? cap?.categoryId ?? '14.1',
          sedeName: String(data.sedeName || 'Sede Principal'),
          basinName: String(data.basinName || 'Piscina Climatizada 25m (6 carriles)'),
          disciplineOrService: String(data.disciplineOrService || 'Escuela de Natación'),
          responsibleName: String(data.responsibleName || 'Staff Acuático'),
          laneGroup: data.laneGroup ? String(data.laneGroup) : undefined,
          participantId: data.participantId ? String(data.participantId) : undefined,
          participantName: data.participantName ? String(data.participantName) : undefined,
          participantUid: data.participantUid ? String(data.participantUid) : undefined,
          participantDniMasked: data.participantDniMasked ? String(data.participantDniMasked) : undefined,
          guardianUid: data.guardianUid ? String(data.guardianUid) : undefined,
          status: String(data.status || 'Activo'),
          privacyTier: (data.privacyTier as Stage14Record['privacyTier']) ?? cap?.privacyTier ?? 'aquatic_participant_shared',
          protectionLevel: (data.protectionLevel as Stage14Record['protectionLevel']) ?? cap?.protectionLevel ?? 'STANDARD',
          isMinor: Boolean(data.isMinor),
          guardianVerified: Boolean(data.guardianVerified),
          guardianConsentVerified: Boolean(data.guardianConsentVerified),
          aptitudeClearanceVerified: Boolean(data.aptitudeClearanceVerified),
          aptitudeCertificateRef: data.aptitudeCertificateRef ? String(data.aptitudeCertificateRef) : undefined,
          aptitudeExpiryDate: data.aptitudeExpiryDate ? String(data.aptitudeExpiryDate) : undefined,
          directionApproved: Boolean(data.directionApproved),
          approvedByName: data.approvedByName ? String(data.approvedByName) : undefined,
          mediaUrl: data.mediaUrl ? String(data.mediaUrl) : undefined,
          isLocked: Boolean(data.isLocked),
          lockedAtISO: data.lockedAtISO ? String(data.lockedAtISO) : undefined,
          lockedByName: data.lockedByName ? String(data.lockedByName) : undefined,
          payload: (data.payload as Record<string, unknown>) ?? {},
          derivedMetrics: data.derivedMetrics as Stage14Record['derivedMetrics'],
          versionNumber: Number(data.versionNumber || 1),
          corrections: Array.isArray(data.corrections) ? (data.corrections as Stage14CorrectionEntry[]) : [],
          accessLogs: Array.isArray(data.accessLogs) ? (data.accessLogs as Stage14AccessLogEntry[]) : [],
          history: Array.isArray(data.history) ? (data.history as Stage14HistoryEntry[]) : [],
          createdByUid: String(data.createdByUid || ''),
          createdByName: String(data.createdByName || 'Staff'),
          createdByRole: (data.createdByRole as SportProRole) ?? 'Profesor',
          createdAtISO: String(data.createdAtISO || new Date().toISOString()),
          updatedAtISO: String(data.updatedAtISO || new Date().toISOString()),
        });
      });
      if (rows.length > 0) {
        onData(rows);
      }
    },
    (err) => {
      onError?.(err);
      handleFirestoreError(err, OperationType.LIST, `institutions/${institutionId}/aquatic_center_records`);
    }
  );
}

export async function upsertStage14RecordToFirestore(record: Stage14Record): Promise<void> {
  if (!canSyncStage14ToFirestore()) return;
  const uid = auth.currentUser?.uid || record.createdByUid;
  const ref = doc(db, 'institutions', record.institutionId, 'aquatic_center_records', record.id);
  try {
    const existing = await getDoc(ref);
    const sanitized = sanitizeFirestoreValueStage14({
      ...record,
      ownerUid: existing.exists() ? (existing.data().ownerUid || uid) : uid,
      isMinor: Boolean(record.isMinor),
      guardianVerified: Boolean(record.guardianVerified),
      guardianConsentVerified: Boolean(record.guardianConsentVerified),
      aptitudeClearanceVerified: Boolean(record.aptitudeClearanceVerified),
      isLocked: Boolean(record.isLocked),
      updatedAt: serverTimestamp(),
      ...(existing.exists() ? {} : { createdAt: serverTimestamp() }),
    }) as Record<string, unknown>;
    await setDoc(ref, sanitized, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `institutions/${record.institutionId}/aquatic_center_records/${record.id}`);
  }
}

export async function deleteStage14RecordFromFirestore(
  institutionId: string,
  recordId: string
): Promise<void> {
  if (!canSyncStage14ToFirestore()) return;
  const ref = doc(db, 'institutions', institutionId, 'aquatic_center_records', recordId);
  try {
    await deleteDoc(ref);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `institutions/${institutionId}/aquatic_center_records/${recordId}`);
  }
}

// ============================================================================
// CLIENTE API EXPRESS (/api/stage14/*)
// ============================================================================
export async function fetchStage14ServerRecords(params: {
  institutionId: string;
  viewerUid: string;
  viewerRole: SportProRole;
  viewerAx02RoleCode?: string;
  categoryId?: string;
  ax14Code?: string;
}): Promise<Stage14Record[] | null> {
  try {
    const qs = new URLSearchParams({
      institutionId: params.institutionId,
      viewerUid: params.viewerUid,
      viewerRole: params.viewerRole,
      ...(params.viewerAx02RoleCode ? { viewerAx02RoleCode: params.viewerAx02RoleCode } : {}),
      ...(params.categoryId ? { categoryId: params.categoryId } : {}),
      ...(params.ax14Code ? { ax14Code: params.ax14Code } : {}),
    });
    const resp = await fetch(`/api/stage14/records?${qs.toString()}`);
    if (!resp.ok) return null;
    const data = (await resp.json()) as { records?: Stage14Record[] };
    return Array.isArray(data.records) ? data.records : null;
  } catch {
    return null;
  }
}

export async function saveStage14ServerRecord(params: {
  record: Stage14Record;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage14Record; error?: string }> {
  try {
    const resp = await fetch('/api/stage14/records', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = (await resp.json()) as { record?: Stage14Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'Error al guardar registro en servidor.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true, record: params.record };
  }
}

export async function transitionStage14RecordOnServer(params: {
  institutionId: string;
  recordId: string;
  nextStatus: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage14Record; error?: string }> {
  try {
    const resp = await fetch(
      `/api/stage14/records/${encodeURIComponent(params.recordId)}/transition`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      }
    );
    const data = (await resp.json()) as { record?: Stage14Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo cambiar estado.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true };
  }
}

export async function lockStage14RecordOnServer(params: {
  institutionId: string;
  recordId: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage14Record; error?: string }> {
  try {
    const resp = await fetch(
      `/api/stage14/records/${encodeURIComponent(params.recordId)}/lock`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      }
    );
    const data = (await resp.json()) as { record?: Stage14Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo cerrar el registro.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true };
  }
}

export async function deleteStage14RecordOnServer(params: {
  institutionId: string;
  recordId: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; error?: string }> {
  try {
    const qs = new URLSearchParams({
      institutionId: params.institutionId,
      actorUid: params.actorUid,
      actorName: params.actorName,
      actorRole: params.actorRole,
      ...(params.actorAx02RoleCode ? { actorAx02RoleCode: params.actorAx02RoleCode } : {}),
    });
    const resp = await fetch(
      `/api/stage14/records/${encodeURIComponent(params.recordId)}?${qs.toString()}`,
      { method: 'DELETE' }
    );
    const data = (await resp.json()) as { error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo eliminar registro.' };
    }
    return { ok: true };
  } catch {
    return { ok: true };
  }
}

export async function appendStage14CorrectionOnServer(params: {
  institutionId: string;
  recordId: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  reason: string;
  correctionText: string;
}): Promise<{ ok: boolean; record?: Stage14Record; error?: string }> {
  try {
    const resp = await fetch(
      `/api/stage14/records/${encodeURIComponent(params.recordId)}/corrections`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      }
    );
    const data = (await resp.json()) as { record?: Stage14Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo registrar la enmienda.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true };
  }
}

export async function executeStage14BulkServer(params: {
  institutionId: string;
  ax14Code: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  idempotencyKey: string;
  rows: Stage14BatchRowInput[];
}): Promise<{
  ok: boolean;
  createdCount: number;
  skippedDuplicate: boolean;
  errorCount: number;
  records: Stage14Record[];
  errors: Array<{ rowNumber: number; error: string }>;
}> {
  try {
    const resp = await fetch('/api/stage14/records/bulk', {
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
// EXPORTACIÓN MINIMIZADA CSV/PDF + HEAT SHEET DE TORNEO + REPORTE DIARIO DE AGUA
// ============================================================================
export function exportStage14MinimizedCSV(params: {
  institutionName: string;
  records: Stage14Record[];
  viewerUid: string;
  institutionId: string;
  viewerRole: SportProRole;
  viewerAx02Code?: string;
}): void {
  const rows = params.records
    .map((r) =>
      sanitizeStage14RecordForViewerPure(r, {
        uid: params.viewerUid,
        institutionId: params.institutionId,
        role: params.viewerRole,
        ax02Code: params.viewerAx02Code,
      })
    )
    .filter((r): r is Stage14Record => Boolean(r))
    .map(mapStage14RecordToMinimizedExportRowPure);

  const header = [
    'Codigo',
    'Categoria',
    'Capacidad',
    'Sede',
    'Pileta',
    'Disciplina',
    'Participante',
    'Estado',
    'Proteccion',
    'Resumen',
    'Bloqueado',
    'Actualizado',
  ];
  const csvLines = [
    header.join(','),
    ...rows.map((r) =>
      [
        r.codigo,
        r.categoria,
        r.capacidad,
        r.sede,
        r.pileta,
        r.disciplina,
        r.participante,
        r.estado,
        r.nivelProteccion,
        r.resumenCalculo,
        r.bloqueado,
        r.actualizado,
      ]
        .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
        .join(',')
    ),
  ];

  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `athlonix_etapa14_natacion_${params.institutionId}_${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function exportStage14MinimizedPDF(params: {
  institutionName: string;
  records: Stage14Record[];
  viewerUid: string;
  institutionId: string;
  viewerRole: SportProRole;
  viewerAx02Code?: string;
}): void {
  const rows = params.records
    .map((r) =>
      sanitizeStage14RecordForViewerPure(r, {
        uid: params.viewerUid,
        institutionId: params.institutionId,
        role: params.viewerRole,
        ax02Code: params.viewerAx02Code,
      })
    )
    .filter((r): r is Stage14Record => Boolean(r))
    .map(mapStage14RecordToMinimizedExportRowPure);

  const docPdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  docPdf.setFontSize(14);
  docPdf.text(`${params.institutionName} · Natación y Actividades Acuáticas`, 14, 15);
  docPdf.setFontSize(8.5);
  docPdf.text(
    `Emitido ${new Date().toISOString().slice(0, 16)} · Reporte minimizado sin datos restringidos ni diagnósticos clínicos · Cero IA paga.`,
    14,
    21
  );

  autoTable(docPdf, {
    startY: 26,
    head: [['Código', 'Cat.', 'Sede', 'Pileta', 'Disciplina', 'Participante', 'Estado', 'Resumen']],
    body: rows.map((r) => [
      r.codigo,
      r.categoria,
      r.sede,
      r.pileta,
      r.disciplina,
      r.participante,
      r.estado,
      r.resumenCalculo,
    ]),
    styles: { fontSize: 7.8 },
  });

  docPdf.save(`athlonix_etapa14_natacion_${params.institutionId}_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportStage14HeatSheetPDF(params: {
  institutionName: string;
  meetTitle: string;
  basinName: string;
  eventDate: string;
  assignments: SwimMeetHeatAssignmentItem[];
}): void {
  const docPdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  docPdf.setDrawColor(14, 165, 233);
  docPdf.setLineWidth(1.0);
  docPdf.rect(12, 12, 186, 273);

  docPdf.setFontSize(10);
  docPdf.text(params.institutionName.toUpperCase(), 105, 26, { align: 'center' });
  docPdf.setFontSize(18);
  docPdf.text('PROGRAMA OFICIAL DE SERIES (HEAT SHEET)', 105, 38, { align: 'center' });
  docPdf.setFontSize(12);
  docPdf.text(params.meetTitle, 105, 48, { align: 'center' });
  docPdf.setFontSize(9.5);
  docPdf.text(`${params.basinName} · ${params.eventDate}`, 105, 55, { align: 'center' });

  autoTable(docPdf, {
    startY: 64,
    head: [['Serie (Heat)', 'Andarivel', 'Nadador / Equipo', 'Tiempo Base (seg)', 'Tiempo Oficial']],
    body: params.assignments.map((a) => [
      `Serie ${a.heatNumber}`,
      `Carril ${a.lane}`,
      a.swimmerName,
      `${a.seedTimeSec.toFixed(2)}s`,
      '____ : ____ . ____',
    ]),
    styles: { fontSize: 9 },
  });

  docPdf.setFontSize(8.5);
  docPdf.text('Generado localmente · Programa oficial de series.', 105, 275, { align: 'center' });
  docPdf.save(`heat_sheet_${params.meetTitle.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 32)}.pdf`);
}

export function exportStage14WaterQualityDailyPDF(params: {
  institutionName: string;
  records: Stage14Record[];
}): void {
  const waterRows = params.records.filter((r) => r.categoryId === '14.5');
  const docPdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  docPdf.setFontSize(14);
  docPdf.text(`${params.institutionName} · Reporte Técnico Diario de Calidad de Agua`, 14, 15);
  docPdf.setFontSize(8.5);
  docPdf.text(
    `Parámetros de referencia: pH 7.2–7.6 · Cloro libre 1.0–3.0 ppm · Cloro combinado <= 0.4 ppm · Turbidez <= 0.5 NTU`,
    14,
    21
  );

  autoTable(docPdf, {
    startY: 26,
    head: [['Código', 'Pileta', 'Franja', 'pH', 'Cloro Libre', 'Temp °C', 'Estado Sanitario', 'Observación']],
    body: waterRows.map((r) => [
      r.ax14Code,
      r.basinName,
      String(r.payload?.measurementHour ?? '-'),
      String(r.payload?.phValue ?? '-'),
      String(r.payload?.freeChlorinePpm ?? '-'),
      String(r.payload?.waterTempC ?? '-'),
      String(r.derivedMetrics?.computedValues?.estadoSanitario ?? r.status),
      String(r.payload?.summaryNotes ?? '-').slice(0, 60),
    ]),
    styles: { fontSize: 8 },
  });

  docPdf.save(`calidad_agua_ax14_${new Date().toISOString().slice(0, 10)}.pdf`);
}
