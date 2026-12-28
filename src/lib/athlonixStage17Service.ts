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
import { getStage17Capability } from '../data/athlonixStage17Catalog';
import type { SportProRole } from '../types/sportpro';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  mapStage17RecordToMinimizedExportRowPure,
  sanitizeStage17RecordForViewerPure,
  type Stage17AccessLogEntry,
  type Stage17BatchRowInput,
  type Stage17CorrectionEntry,
  type Stage17HistoryEntry,
  type Stage17Record,
} from './athlonixStage17Pure';
import { type InstalacionesStoreState } from './instalacionesUtils';
import { type EmergencyStoreState } from './emergencyUtils';
import { type FamiliesPortalStoreState } from './familiesUtils';
import { type BookingsStoreState } from './bookingsUtils';
import { type SaludStoreState } from './saludUtils';
import { type HRStoreState } from './hrUtils';

export * from './athlonixStage17Pure';

// ============================================================================
// PUENTE OPERATIVO REAL CON INSTALACIONES, TURNOS, EMERGENCIAS, FAMILIAS, SALUD Y RRHH
// ============================================================================
export interface Stage17OperationalBridgeSnapshot {
  cabinsCount: number;
  mainCabinName: string;
  cabinTotalCapacity: number;
  cabinOccupiedCount: number;
  cabinTicketsCount: number;
  bookedWellnessSlotsCount: number;
  therapistProfilesCount: number;
  brigadeMembersCount: number;
  emergencyIncidentsCount: number;
  activeFamiliesCount: number;
  minorDependentsCount: number;
  activeKineCasesCount: number;
  suppliesItemsCount: number;
}

export function loadWellnessOperationalBridge(
  institutionId: string,
  _institutionName = 'Centro de Masoterapia & Recuperación ATHLONIX'
): Stage17OperationalBridgeSnapshot {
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

  let bookingsStore: Partial<BookingsStoreState> = {};
  try {
    const raw = localStorage.getItem(`sportpro_bookings_v2_${institutionId}`);
    if (raw) bookingsStore = JSON.parse(raw) as BookingsStoreState;
  } catch {
    bookingsStore = {};
  }

  let saludStore: Partial<SaludStoreState> = {};
  try {
    const raw = localStorage.getItem(`sportpro_salud_v2_${institutionId}`);
    if (raw) saludStore = JSON.parse(raw) as SaludStoreState;
  } catch {
    saludStore = {};
  }

  let hrStore: Partial<HRStoreState> = {};
  try {
    const raw = localStorage.getItem(`sportpro_hr_v2_${institutionId}`);
    if (raw) hrStore = JSON.parse(raw) as HRStoreState;
  } catch {
    hrStore = {};
  }

  const spaces = Array.isArray(instStore.spaces) ? instStore.spaces : [];
  const cabinSpaces = spaces.filter((s) =>
    `${s.name} ${s.type} ${s.surface || ''}`.toLowerCase().match(/cabina|spa|wellness|masaje|recuper|hidro|sauna|consult/)
  );
  const mainCabin = cabinSpaces[0] ?? spaces[0];
  const tickets = Array.isArray(instStore.maintenanceTickets) ? instStore.maintenanceTickets : [];
  const cabinTickets = tickets.filter((t) =>
    `${t.spaceName} ${t.title}`.toLowerCase().match(/cabina|camilla|sauna|hidro|termo|crio|higiene|preso/)
  );
  const kits = Array.isArray(instStore.kitDeliveries) ? instStore.kitDeliveries : [];
  const families = Array.isArray(famStore.families) ? famStore.families : [];
  const dependents = families.reduce((acc, f) => acc + (Array.isArray(f.dependents) ? f.dependents.length : 0), 0);
  const slots = Array.isArray(bookingsStore.slots) ? bookingsStore.slots : [];
  const kineCases = Array.isArray(saludStore.injuries) ? saludStore.injuries : [];
  const staffList = Array.isArray(hrStore.staff) ? hrStore.staff : [];

  return {
    cabinsCount: cabinSpaces.length,
    mainCabinName: mainCabin?.name || '',
    cabinTotalCapacity: Number(mainCabin?.capacity || 0),
    cabinOccupiedCount: Number(mainCabin?.occupied || 0),
    cabinTicketsCount: cabinTickets.length,
    bookedWellnessSlotsCount: slots.length,
    therapistProfilesCount: staffList.length,
    brigadeMembersCount: Array.isArray(emerStore.brigade) ? emerStore.brigade.length : 0,
    emergencyIncidentsCount: Array.isArray(emerStore.incidents) ? emerStore.incidents.length : 0,
    activeFamiliesCount: families.length,
    minorDependentsCount: dependents,
    activeKineCasesCount: kineCases.length,
    suppliesItemsCount: kits.length,
  };
}

// ============================================================================
// PERSISTENCIA LOCAL + FIRESTORE (/institutions/{id}/wellness_recovery_records)
// ============================================================================
const STORAGE_PREFIX = 'athlonix_stage17_records_';

export function loadStage17LocalRecords(institutionId: string): Stage17Record[] {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${institutionId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Stage17Record[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

export function saveStage17LocalRecords(institutionId: string, records: Stage17Record[]): void {
  try {
    setCloudLocalItem(`${STORAGE_PREFIX}${institutionId}`, JSON.stringify(records));
  } catch {
    // ignore storage quota errors
  }
}

export function canSyncStage17ToFirestore(): boolean {
  const u = auth.currentUser;
  return Boolean(u && u.emailVerified);
}

export function sanitizeFirestoreValueStage17(val: unknown): unknown {
  if (val === undefined) return null;
  if (val === null || typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
    return val;
  }
  if (Array.isArray(val)) {
    return val.map((item) => sanitizeFirestoreValueStage17(item));
  }
  if (typeof val === 'object') {
    const proto = Object.getPrototypeOf(val);
    if (proto !== Object.prototype && proto !== null) {
      return val;
    }
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) out[k] = sanitizeFirestoreValueStage17(v);
    }
    return out;
  }
  return null;
}

export function subscribeStage17RecordsFromFirestore(
  institutionId: string,
  onData: (records: Stage17Record[]) => void,
  onError?: (err: unknown) => void
): () => void {
  if (!canSyncStage17ToFirestore() || !institutionId) {
    return () => {};
  }
  const colRef = collection(db, 'institutions', institutionId, 'wellness_recovery_records');
  const q = query(colRef, orderBy('updatedAtISO', 'desc'), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const rows: Stage17Record[] = [];
      snap.forEach((docSnap) => {
        const data = docSnap.data() as Record<string, unknown>;
        if (!data || !data.ax17Code) return;
        const cap = getStage17Capability(String(data.ax17Code));
        rows.push({
          id: docSnap.id,
          institutionId,
          ax17Code: String(data.ax17Code),
          categoryId: (data.categoryId as Stage17Record['categoryId']) ?? cap?.categoryId ?? '17.1',
          sedeName: String(data.sedeName || 'Sede Spa Central'),
          cabinZone: String(data.cabinZone || 'Cabina 1 — Masoterapia Deportiva'),
          disciplineOrService: String(data.disciplineOrService || 'Masaje Deportivo'),
          responsibleName: String(data.responsibleName || 'Masoterapeuta'),
          programOrPackage: data.programOrPackage ? String(data.programOrPackage) : undefined,
          participantId: data.participantId ? String(data.participantId) : undefined,
          participantName: data.participantName ? String(data.participantName) : undefined,
          participantUid: data.participantUid ? String(data.participantUid) : undefined,
          participantDniMasked: data.participantDniMasked ? String(data.participantDniMasked) : undefined,
          guardianUid: data.guardianUid ? String(data.guardianUid) : undefined,
          status: String(data.status || 'Activo'),
          privacyTier: (data.privacyTier as Stage17Record['privacyTier']) ?? cap?.privacyTier ?? 'wellness_participant_shared',
          protectionLevel: (data.protectionLevel as Stage17Record['protectionLevel']) ?? cap?.protectionLevel ?? 'STANDARD',
          isMinor: Boolean(data.isMinor),
          guardianVerified: Boolean(data.guardianVerified),
          guardianConsentVerified: Boolean(data.guardianConsentVerified),
          modalityConsentVerified: Boolean(data.modalityConsentVerified),
          protocolVerified: Boolean(data.protocolVerified),
          operatorCredentialVerified: Boolean(data.operatorCredentialVerified),
          hasDeclaredContraindication: Boolean(data.hasDeclaredContraindication),
          declaredSource: data.declaredSource ? String(data.declaredSource) : undefined,
          reviewedByOperator: Boolean(data.reviewedByOperator),
          directionApproved: Boolean(data.directionApproved),
          approvedByName: data.approvedByName ? String(data.approvedByName) : undefined,
          mediaUrl: data.mediaUrl ? String(data.mediaUrl) : undefined,
          isLocked: Boolean(data.isLocked),
          lockedAtISO: data.lockedAtISO ? String(data.lockedAtISO) : undefined,
          lockedByName: data.lockedByName ? String(data.lockedByName) : undefined,
          payload: (data.payload as Record<string, unknown>) ?? {},
          derivedMetrics: data.derivedMetrics as Stage17Record['derivedMetrics'],
          versionNumber: Number(data.versionNumber || 1),
          corrections: Array.isArray(data.corrections) ? (data.corrections as Stage17CorrectionEntry[]) : [],
          accessLogs: Array.isArray(data.accessLogs) ? (data.accessLogs as Stage17AccessLogEntry[]) : [],
          history: Array.isArray(data.history) ? (data.history as Stage17HistoryEntry[]) : [],
          createdByUid: String(data.createdByUid || ''),
          createdByName: String(data.createdByName || 'Staff'),
          createdByRole: (data.createdByRole as SportProRole) ?? 'Fisioterapeuta',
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
      handleFirestoreError(err, OperationType.LIST, `institutions/${institutionId}/wellness_recovery_records`);
    }
  );
}

export async function upsertStage17RecordToFirestore(record: Stage17Record): Promise<void> {
  if (!canSyncStage17ToFirestore()) return;
  const uid = auth.currentUser?.uid || record.createdByUid;
  const ref = doc(db, 'institutions', record.institutionId, 'wellness_recovery_records', record.id);
  try {
    const existing = await getDoc(ref);
    const sanitized = sanitizeFirestoreValueStage17({
      ...record,
      ownerUid: existing.exists() ? (existing.data().ownerUid || uid) : uid,
      isMinor: Boolean(record.isMinor),
      guardianVerified: Boolean(record.guardianVerified),
      guardianConsentVerified: Boolean(record.guardianConsentVerified),
      modalityConsentVerified: Boolean(record.modalityConsentVerified),
      protocolVerified: Boolean(record.protocolVerified),
      operatorCredentialVerified: Boolean(record.operatorCredentialVerified),
      hasDeclaredContraindication: Boolean(record.hasDeclaredContraindication),
      isLocked: Boolean(record.isLocked),
      updatedAt: serverTimestamp(),
      ...(existing.exists() ? {} : { createdAt: serverTimestamp() }),
    }) as Record<string, unknown>;
    await setDoc(ref, sanitized, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `institutions/${record.institutionId}/wellness_recovery_records/${record.id}`);
  }
}

export async function deleteStage17RecordFromFirestore(
  institutionId: string,
  recordId: string
): Promise<void> {
  if (!canSyncStage17ToFirestore()) return;
  const ref = doc(db, 'institutions', institutionId, 'wellness_recovery_records', recordId);
  try {
    await deleteDoc(ref);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `institutions/${institutionId}/wellness_recovery_records/${recordId}`);
  }
}

// ============================================================================
// CLIENTE API EXPRESS (/api/stage17/*)
// ============================================================================
export async function fetchStage17ServerRecords(params: {
  institutionId: string;
  viewerUid: string;
  viewerRole: SportProRole;
  viewerAx02RoleCode?: string;
  categoryId?: string;
  ax17Code?: string;
}): Promise<Stage17Record[] | null> {
  try {
    const qs = new URLSearchParams({
      institutionId: params.institutionId,
      viewerUid: params.viewerUid,
      viewerRole: params.viewerRole,
      ...(params.viewerAx02RoleCode ? { viewerAx02RoleCode: params.viewerAx02RoleCode } : {}),
      ...(params.categoryId ? { categoryId: params.categoryId } : {}),
      ...(params.ax17Code ? { ax17Code: params.ax17Code } : {}),
    });
    const resp = await fetch(`/api/stage17/records?${qs.toString()}`);
    if (!resp.ok) return null;
    const data = (await resp.json()) as { records?: Stage17Record[] };
    return Array.isArray(data.records) ? data.records : null;
  } catch {
    return null;
  }
}

export async function saveStage17ServerRecord(params: {
  record: Stage17Record;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage17Record; error?: string }> {
  try {
    const resp = await fetch('/api/stage17/records', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = (await resp.json()) as { record?: Stage17Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'Error al guardar registro en servidor.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true, record: params.record };
  }
}

export async function transitionStage17RecordOnServer(params: {
  institutionId: string;
  recordId: string;
  nextStatus: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage17Record; error?: string }> {
  try {
    const resp = await fetch(
      `/api/stage17/records/${encodeURIComponent(params.recordId)}/transition`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      }
    );
    const data = (await resp.json()) as { record?: Stage17Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo actualizar estado.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true };
  }
}

export async function lockStage17RecordOnServer(params: {
  institutionId: string;
  recordId: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage17Record; error?: string }> {
  try {
    const resp = await fetch(
      `/api/stage17/records/${encodeURIComponent(params.recordId)}/lock`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      }
    );
    const data = (await resp.json()) as { record?: Stage17Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo cerrar el registro.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true };
  }
}

export async function deleteStage17RecordOnServer(params: {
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
      `/api/stage17/records/${encodeURIComponent(params.recordId)}?${qs.toString()}`,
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

export async function appendStage17CorrectionOnServer(params: {
  institutionId: string;
  recordId: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  reason: string;
  correctionText: string;
}): Promise<{ ok: boolean; record?: Stage17Record; error?: string }> {
  try {
    const resp = await fetch(
      `/api/stage17/records/${encodeURIComponent(params.recordId)}/corrections`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      }
    );
    const data = (await resp.json()) as { record?: Stage17Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo registrar la enmienda.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true };
  }
}

export async function executeStage17BulkServer(params: {
  institutionId: string;
  ax17Code: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  idempotencyKey: string;
  rows: Stage17BatchRowInput[];
}): Promise<{
  ok: boolean;
  createdCount: number;
  skippedDuplicate: boolean;
  errorCount: number;
  records: Stage17Record[];
  errors: Array<{ rowNumber: number; error: string }>;
}> {
  try {
    const resp = await fetch('/api/stage17/records/bulk', {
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
// EXPORTACIÓN MINIMIZADA CSV/PDF + HOJA DE CIERRE DE SESIÓN + REPORTE DE CALIDAD
// ============================================================================
export function exportStage17MinimizedCSV(params: {
  institutionName: string;
  records: Stage17Record[];
  viewerUid: string;
  institutionId: string;
  viewerRole: SportProRole;
  viewerAx02Code?: string;
}): void {
  const rows = params.records
    .map((r) =>
      sanitizeStage17RecordForViewerPure(r, {
        uid: params.viewerUid,
        institutionId: params.institutionId,
        role: params.viewerRole,
        ax02Code: params.viewerAx02Code,
      })
    )
    .filter((r): r is Stage17Record => Boolean(r))
    .map(mapStage17RecordToMinimizedExportRowPure);

  const header = [
    'Codigo',
    'Categoria',
    'Capacidad',
    'Sede',
    'Cabina',
    'Servicio',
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
        r.cabina,
        r.servicio,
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
  link.download = `athlonix_etapa17_bienestar_spa_${params.institutionId}_${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function exportStage17MinimizedPDF(params: {
  institutionName: string;
  records: Stage17Record[];
  viewerUid: string;
  institutionId: string;
  viewerRole: SportProRole;
  viewerAx02Code?: string;
}): void {
  const rows = params.records
    .map((r) =>
      sanitizeStage17RecordForViewerPure(r, {
        uid: params.viewerUid,
        institutionId: params.institutionId,
        role: params.viewerRole,
        ax02Code: params.viewerAx02Code,
      })
    )
    .filter((r): r is Stage17Record => Boolean(r))
    .map(mapStage17RecordToMinimizedExportRowPure);

  const docPdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  docPdf.setFontSize(14);
  docPdf.text(`${params.institutionName} · Masoterapia, Recuperación y Spas Deportivos`, 14, 15);
  docPdf.setFontSize(8.5);
  docPdf.text(
    `Emitido ${new Date().toISOString().slice(0, 16)} · Reporte minimizado no clínico sin diagnósticos médicos ni exposición de alergias privadas · Cero IA paga.`,
    14,
    21
  );

  autoTable(docPdf, {
    startY: 26,
    head: [['Código', 'Cat.', 'Sede', 'Cabina / Zona', 'Servicio', 'Usuario', 'Estado', 'Resumen']],
    body: rows.map((r) => [
      r.codigo,
      r.categoria,
      r.sede,
      r.cabina,
      r.servicio,
      r.participante,
      r.estado,
      r.resumenCalculo,
    ]),
    styles: { fontSize: 7.8 },
  });

  docPdf.save(`athlonix_etapa17_bienestar_spa_${params.institutionId}_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportStage17SessionClosingSheetPDF(params: {
  institutionName: string;
  record: Stage17Record;
}): void {
  const { record } = params;
  const docPdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  docPdf.setDrawColor(16, 185, 129);
  docPdf.setLineWidth(1.2);
  docPdf.rect(12, 12, 186, 273);

  docPdf.setFontSize(10);
  docPdf.text(params.institutionName.toUpperCase(), 105, 28, { align: 'center' });
  docPdf.setFontSize(17);
  docPdf.text('HOJA DE CIERRE NO CLÍNICA DE SESIÓN & BIENESTAR', 105, 40, { align: 'center' });
  docPdf.setFontSize(10.5);
  docPdf.text(`${record.disciplineOrService} · ${record.cabinZone} · ${record.sedeName}`, 105, 49, { align: 'center' });

  autoTable(docPdf, {
    startY: 60,
    head: [['Sección Operativa', 'Detalle Registrado']],
    body: [
      ['Titular / Participante', record.participantName || 'Usuario Registrado'],
      ['Servicio / Modalidad', record.disciplineOrService],
      ['Profesional Responsable', record.responsibleName],
      ['Estado de Registro', `${record.status} (${record.isLocked ? 'Cerrado e Inmovilizado' : 'Activo'})`],
      ['Evaluación de Seguridad / Confort', record.derivedMetrics?.summaryLabel || 'Conforme'],
      ['Alcance No Clínico', 'Pautas generales de hidratación y descanso. No constituye diagnóstico ni indicación médica.'],
      ['Observaciones', String(record.payload?.summaryNotes || '-')],
    ],
    styles: { fontSize: 9.5 },
  });

  docPdf.setFontSize(8.5);
  docPdf.text('Documento operativo institucional (Alcance No Clínico).', 105, 272, {
    align: 'center',
  });
  docPdf.save(`hoja_cierre_wellness_${record.id.slice(-8)}.pdf`);
}

export function exportStage17QualityAuditReportPDF(params: {
  institutionName: string;
  records: Stage17Record[];
}): void {
  const qualityRows = params.records.filter(
    (r) => r.categoryId === '17.4' || r.categoryId === '17.6' || r.categoryId === '17.10'
  );
  const docPdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  docPdf.setFontSize(14);
  docPdf.text(`${params.institutionName} · Informe de Calidad, Seguridad de Cabinas e Insumos`, 14, 15);
  docPdf.setFontSize(8.5);
  docPdf.text(
    `Consolidado operativo de higiene, temperatura, insumos y privacidad de cabinas sin exposición de datos clínicos · Cero IA paga.`,
    14,
    21
  );

  autoTable(docPdf, {
    startY: 26,
    head: [['Código', 'Cabina / Zona', 'Servicio', 'Responsable', 'Protocolo / Menor', 'Estado', 'Evaluación']],
    body: qualityRows.map((r) => [
      r.ax17Code,
      r.cabinZone,
      r.disciplineOrService,
      r.responsibleName,
      r.isMinor ? (r.guardianConsentVerified ? 'Menor Consent. OK' : 'Menor Pendiente') : r.protocolVerified ? 'Protocolo OK' : 'Estándar',
      r.status,
      r.derivedMetrics?.summaryLabel || '-',
    ]),
    styles: { fontSize: 8 },
  });

  docPdf.save(`calidad_seguridad_spa_ax17_${new Date().toISOString().slice(0, 10)}.pdf`);
}
