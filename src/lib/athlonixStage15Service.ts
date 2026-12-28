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
import { getStage15Capability } from '../data/athlonixStage15Catalog';
import type { SportProRole } from '../types/sportpro';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  mapStage15RecordToMinimizedExportRowPure,
  sanitizeStage15RecordForViewerPure,
  type Stage15AccessLogEntry,
  type Stage15BatchRowInput,
  type Stage15CorrectionEntry,
  type Stage15HistoryEntry,
  type Stage15Record,
} from './athlonixStage15Pure';
import { type InstalacionesStoreState } from './instalacionesUtils';
import { type EmergencyStoreState } from './emergencyUtils';
import { type FamiliesPortalStoreState } from './familiesUtils';
import { type EnrollmentStoreState } from './enrollmentUtils';
import { type InstitutionalEvent } from './eventsUtils';

export * from './athlonixStage15Pure';

// ============================================================================
// PUENTE OPERATIVO REAL CON INSTALACIONES, EMERGENCIAS, FAMILIAS, INSCRIPCIONES Y EVENTOS
// ============================================================================
export interface Stage15OperationalBridgeSnapshot {
  tatamisCount: number;
  mainTatamiName: string;
  tatamiCapacity: number;
  tatamiOccupied: number;
  dojoTicketsCount: number;
  brigadeMembersCount: number;
  emergencyIncidentsCount: number;
  firstAidEquipmentCount: number;
  activeFamiliesCount: number;
  minorDependentsCount: number;
  martialEnrollmentsCount: number;
  sharedGearKitsCount: number;
  upcomingEventsCount: number;
}

export function loadMartialOperationalBridge(
  institutionId: string,
  _institutionName = 'Dojo & Academia ATHLONIX'
): Stage15OperationalBridgeSnapshot {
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
  const martialSpaces = spaces.filter((s) =>
    `${s.name} ${s.type} ${s.surface || ''}`.toLowerCase().match(/tatami|dojo|ring|combate|marcial|sala|saco/)
  );
  const mainTatami = martialSpaces[0] ?? spaces[0];
  const tickets = Array.isArray(instStore.maintenanceTickets) ? instStore.maintenanceTickets : [];
  const dojoTickets = tickets.filter((t) =>
    `${t.spaceName} ${t.title}`.toLowerCase().match(/tatami|ring|bolsa|saco|colchoneta|espejo|limpieza/)
  );
  const kits = Array.isArray(instStore.kitDeliveries) ? instStore.kitDeliveries : [];
  const families = Array.isArray(famStore.families) ? famStore.families : [];
  const dependents = families.reduce((acc, f) => acc + (Array.isArray(f.dependents) ? f.dependents.length : 0), 0);
  const enrollments = Array.isArray(enrollStore.enrollments) ? enrollStore.enrollments : [];
  const martialEnrollments = enrollments.filter((e) =>
    `${e.discipline || ''} ${e.category || ''}`.toLowerCase().match(/marcial|karate|taekwondo|judo|bjj|boxeo|mma|combate/)
  );

  return {
    tatamisCount: martialSpaces.length,
    mainTatamiName: mainTatami?.name || '',
    tatamiCapacity: Number(mainTatami?.capacity || 0),
    tatamiOccupied: Number(mainTatami?.occupied || 0),
    dojoTicketsCount: dojoTickets.length,
    brigadeMembersCount: Array.isArray(emerStore.brigade) ? emerStore.brigade.length : 0,
    emergencyIncidentsCount: Array.isArray(emerStore.incidents) ? emerStore.incidents.length : 0,
    firstAidEquipmentCount: Array.isArray(emerStore.equipment) ? emerStore.equipment.length : 0,
    activeFamiliesCount: families.length,
    minorDependentsCount: dependents,
    martialEnrollmentsCount: martialEnrollments.length || enrollments.length,
    sharedGearKitsCount: kits.length,
    upcomingEventsCount: eventsList.length,
  };
}

// ============================================================================
// PERSISTENCIA LOCAL + FIRESTORE (/institutions/{id}/martial_arts_records)
// ============================================================================
const STORAGE_PREFIX = 'athlonix_stage15_records_';

export function loadStage15LocalRecords(institutionId: string): Stage15Record[] {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${institutionId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Stage15Record[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

export function saveStage15LocalRecords(institutionId: string, records: Stage15Record[]): void {
  try {
    setCloudLocalItem(`${STORAGE_PREFIX}${institutionId}`, JSON.stringify(records));
  } catch {
    // ignore storage quota errors
  }
}

export function canSyncStage15ToFirestore(): boolean {
  const u = auth.currentUser;
  return Boolean(u && u.emailVerified);
}

export function sanitizeFirestoreValueStage15(val: unknown): unknown {
  if (val === undefined) return null;
  if (val === null || typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
    return val;
  }
  if (Array.isArray(val)) {
    return val.map((item) => sanitizeFirestoreValueStage15(item));
  }
  if (typeof val === 'object') {
    const proto = Object.getPrototypeOf(val);
    if (proto !== Object.prototype && proto !== null) {
      return val;
    }
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) out[k] = sanitizeFirestoreValueStage15(v);
    }
    return out;
  }
  return null;
}

export function subscribeStage15RecordsFromFirestore(
  institutionId: string,
  onData: (records: Stage15Record[]) => void,
  onError?: (err: unknown) => void
): () => void {
  if (!canSyncStage15ToFirestore() || !institutionId) {
    return () => {};
  }
  const colRef = collection(db, 'institutions', institutionId, 'martial_arts_records');
  const q = query(colRef, orderBy('updatedAtISO', 'desc'), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const rows: Stage15Record[] = [];
      snap.forEach((docSnap) => {
        const data = docSnap.data() as Record<string, unknown>;
        if (!data || !data.ax15Code) return;
        const cap = getStage15Capability(String(data.ax15Code));
        rows.push({
          id: docSnap.id,
          institutionId,
          ax15Code: String(data.ax15Code),
          categoryId: (data.categoryId as Stage15Record['categoryId']) ?? cap?.categoryId ?? '15.1',
          sedeName: String(data.sedeName || 'Dojo Central'),
          tatamiZone: String(data.tatamiZone || 'Tatami Principal A (80 m² · WKF/BJJ)'),
          disciplineOrService: String(data.disciplineOrService || 'Karate-Do Tradicional / WKF'),
          responsibleName: String(data.responsibleName || 'Maestro / Instructor'),
          beltOrGroup: data.beltOrGroup ? String(data.beltOrGroup) : undefined,
          participantId: data.participantId ? String(data.participantId) : undefined,
          participantName: data.participantName ? String(data.participantName) : undefined,
          participantUid: data.participantUid ? String(data.participantUid) : undefined,
          participantDniMasked: data.participantDniMasked ? String(data.participantDniMasked) : undefined,
          guardianUid: data.guardianUid ? String(data.guardianUid) : undefined,
          status: String(data.status || 'Activo'),
          privacyTier: (data.privacyTier as Stage15Record['privacyTier']) ?? cap?.privacyTier ?? 'combat_participant_shared',
          protectionLevel: (data.protectionLevel as Stage15Record['protectionLevel']) ?? cap?.protectionLevel ?? 'STANDARD',
          isMinor: Boolean(data.isMinor),
          guardianVerified: Boolean(data.guardianVerified),
          guardianConsentVerified: Boolean(data.guardianConsentVerified),
          contactAuthorizedVerified: Boolean(data.contactAuthorizedVerified),
          clinicalRestrictionActive: Boolean(data.clinicalRestrictionActive),
          externalProfessionalSource: data.externalProfessionalSource ? String(data.externalProfessionalSource) : undefined,
          restrictionUntilDate: data.restrictionUntilDate ? String(data.restrictionUntilDate) : undefined,
          directionApproved: Boolean(data.directionApproved),
          approvedByName: data.approvedByName ? String(data.approvedByName) : undefined,
          mediaUrl: data.mediaUrl ? String(data.mediaUrl) : undefined,
          isLocked: Boolean(data.isLocked),
          lockedAtISO: data.lockedAtISO ? String(data.lockedAtISO) : undefined,
          lockedByName: data.lockedByName ? String(data.lockedByName) : undefined,
          payload: (data.payload as Record<string, unknown>) ?? {},
          derivedMetrics: data.derivedMetrics as Stage15Record['derivedMetrics'],
          versionNumber: Number(data.versionNumber || 1),
          corrections: Array.isArray(data.corrections) ? (data.corrections as Stage15CorrectionEntry[]) : [],
          accessLogs: Array.isArray(data.accessLogs) ? (data.accessLogs as Stage15AccessLogEntry[]) : [],
          history: Array.isArray(data.history) ? (data.history as Stage15HistoryEntry[]) : [],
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
      handleFirestoreError(err, OperationType.LIST, `institutions/${institutionId}/martial_arts_records`);
    }
  );
}

export async function upsertStage15RecordToFirestore(record: Stage15Record): Promise<void> {
  if (!canSyncStage15ToFirestore()) return;
  const uid = auth.currentUser?.uid || record.createdByUid;
  const ref = doc(db, 'institutions', record.institutionId, 'martial_arts_records', record.id);
  try {
    const existing = await getDoc(ref);
    const sanitized = sanitizeFirestoreValueStage15({
      ...record,
      ownerUid: existing.exists() ? (existing.data().ownerUid || uid) : uid,
      isMinor: Boolean(record.isMinor),
      guardianVerified: Boolean(record.guardianVerified),
      guardianConsentVerified: Boolean(record.guardianConsentVerified),
      contactAuthorizedVerified: Boolean(record.contactAuthorizedVerified),
      clinicalRestrictionActive: Boolean(record.clinicalRestrictionActive),
      isLocked: Boolean(record.isLocked),
      updatedAt: serverTimestamp(),
      ...(existing.exists() ? {} : { createdAt: serverTimestamp() }),
    }) as Record<string, unknown>;
    await setDoc(ref, sanitized, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `institutions/${record.institutionId}/martial_arts_records/${record.id}`);
  }
}

export async function deleteStage15RecordFromFirestore(
  institutionId: string,
  recordId: string
): Promise<void> {
  if (!canSyncStage15ToFirestore()) return;
  const ref = doc(db, 'institutions', institutionId, 'martial_arts_records', recordId);
  try {
    await deleteDoc(ref);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `institutions/${institutionId}/martial_arts_records/${recordId}`);
  }
}

// ============================================================================
// CLIENTE API EXPRESS (/api/stage15/*)
// ============================================================================
export async function fetchStage15ServerRecords(params: {
  institutionId: string;
  viewerUid: string;
  viewerRole: SportProRole;
  viewerAx02RoleCode?: string;
  categoryId?: string;
  ax15Code?: string;
}): Promise<Stage15Record[] | null> {
  try {
    const qs = new URLSearchParams({
      institutionId: params.institutionId,
      viewerUid: params.viewerUid,
      viewerRole: params.viewerRole,
      ...(params.viewerAx02RoleCode ? { viewerAx02RoleCode: params.viewerAx02RoleCode } : {}),
      ...(params.categoryId ? { categoryId: params.categoryId } : {}),
      ...(params.ax15Code ? { ax15Code: params.ax15Code } : {}),
    });
    const resp = await fetch(`/api/stage15/records?${qs.toString()}`);
    if (!resp.ok) return null;
    const data = (await resp.json()) as { records?: Stage15Record[] };
    return Array.isArray(data.records) ? data.records : null;
  } catch {
    return null;
  }
}

export async function saveStage15ServerRecord(params: {
  record: Stage15Record;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage15Record; error?: string }> {
  try {
    const resp = await fetch('/api/stage15/records', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = (await resp.json()) as { record?: Stage15Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'Error al guardar registro en servidor.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true, record: params.record };
  }
}

export async function transitionStage15RecordOnServer(params: {
  institutionId: string;
  recordId: string;
  nextStatus: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage15Record; error?: string }> {
  try {
    const resp = await fetch(
      `/api/stage15/records/${encodeURIComponent(params.recordId)}/transition`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      }
    );
    const data = (await resp.json()) as { record?: Stage15Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo cambiar estado.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true };
  }
}

export async function lockStage15RecordOnServer(params: {
  institutionId: string;
  recordId: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage15Record; error?: string }> {
  try {
    const resp = await fetch(
      `/api/stage15/records/${encodeURIComponent(params.recordId)}/lock`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      }
    );
    const data = (await resp.json()) as { record?: Stage15Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo cerrar el registro.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true };
  }
}

export async function deleteStage15RecordOnServer(params: {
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
      `/api/stage15/records/${encodeURIComponent(params.recordId)}?${qs.toString()}`,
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

export async function appendStage15CorrectionOnServer(params: {
  institutionId: string;
  recordId: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  reason: string;
  correctionText: string;
}): Promise<{ ok: boolean; record?: Stage15Record; error?: string }> {
  try {
    const resp = await fetch(
      `/api/stage15/records/${encodeURIComponent(params.recordId)}/corrections`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      }
    );
    const data = (await resp.json()) as { record?: Stage15Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo registrar la enmienda.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true };
  }
}

export async function executeStage15BulkServer(params: {
  institutionId: string;
  ax15Code: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  idempotencyKey: string;
  rows: Stage15BatchRowInput[];
}): Promise<{
  ok: boolean;
  createdCount: number;
  skippedDuplicate: boolean;
  errorCount: number;
  records: Stage15Record[];
  errors: Array<{ rowNumber: number; error: string }>;
}> {
  try {
    const resp = await fetch('/api/stage15/records/bulk', {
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
// EXPORTACIÓN MINIMIZADA CSV/PDF + CREDENCIAL / ACTA DE GRADO + REPORTE DE SEGURIDAD DOJO
// ============================================================================
export function exportStage15MinimizedCSV(params: {
  institutionName: string;
  records: Stage15Record[];
  viewerUid: string;
  institutionId: string;
  viewerRole: SportProRole;
  viewerAx02Code?: string;
}): void {
  const rows = params.records
    .map((r) =>
      sanitizeStage15RecordForViewerPure(r, {
        uid: params.viewerUid,
        institutionId: params.institutionId,
        role: params.viewerRole,
        ax02Code: params.viewerAx02Code,
      })
    )
    .filter((r): r is Stage15Record => Boolean(r))
    .map(mapStage15RecordToMinimizedExportRowPure);

  const header = [
    'Codigo',
    'Categoria',
    'Capacidad',
    'Sede',
    'Tatami',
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
        r.tatami,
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
  link.download = `athlonix_etapa15_artes_marciales_${params.institutionId}_${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function exportStage15MinimizedPDF(params: {
  institutionName: string;
  records: Stage15Record[];
  viewerUid: string;
  institutionId: string;
  viewerRole: SportProRole;
  viewerAx02Code?: string;
}): void {
  const rows = params.records
    .map((r) =>
      sanitizeStage15RecordForViewerPure(r, {
        uid: params.viewerUid,
        institutionId: params.institutionId,
        role: params.viewerRole,
        ax02Code: params.viewerAx02Code,
      })
    )
    .filter((r): r is Stage15Record => Boolean(r))
    .map(mapStage15RecordToMinimizedExportRowPure);

  const docPdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  docPdf.setFontSize(14);
  docPdf.text(`${params.institutionName} · Artes Marciales, Dojos y Combate`, 14, 15);
  docPdf.setFontSize(8.5);
  docPdf.text(
    `Emitido ${new Date().toISOString().slice(0, 16)} · Reporte minimizado sin datos restringidos ni diagnósticos clínicos · Cero IA paga.`,
    14,
    21
  );

  autoTable(docPdf, {
    startY: 26,
    head: [['Código', 'Cat.', 'Sede', 'Tatami', 'Disciplina', 'Participante', 'Estado', 'Resumen']],
    body: rows.map((r) => [
      r.codigo,
      r.categoria,
      r.sede,
      r.tatami,
      r.disciplina,
      r.participante,
      r.estado,
      r.resumenCalculo,
    ]),
    styles: { fontSize: 7.8 },
  });

  docPdf.save(`athlonix_etapa15_artes_marciales_${params.institutionId}_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportStage15BeltExamCredentialPDF(params: {
  institutionName: string;
  record: Stage15Record;
}): void {
  const { record } = params;
  const docPdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  docPdf.setDrawColor(239, 68, 68);
  docPdf.setLineWidth(1.2);
  docPdf.rect(12, 12, 186, 273);

  docPdf.setFontSize(10);
  docPdf.text(params.institutionName.toUpperCase(), 105, 28, { align: 'center' });
  docPdf.setFontSize(18);
  docPdf.text('CREDENCIAL & ACTA DE GRADUACIÓN MARCIAL', 105, 40, { align: 'center' });
  docPdf.setFontSize(11);
  docPdf.text(`${record.disciplineOrService} · ${record.sedeName}`, 105, 50, { align: 'center' });

  const verifyCode = String(record.payload?.credentialVerifyCode || `AX15-${record.id.slice(-8).toUpperCase()}`);
  const grantedBelt = String(record.payload?.grantedBeltRank || record.beltOrGroup || record.payload?.currentBeltOrRank || 'Cinturón Validado');
  const examiners = String(record.payload?.examinerPanelNames || record.responsibleName);

  autoTable(docPdf, {
    startY: 62,
    head: [['Campo Oficial', 'Detalle Verificable']],
    body: [
      ['Titular / Practicante', record.participantName || 'Practicante Registrado'],
      ['Disciplina / Estilo', record.disciplineOrService],
      ['Grado / Cinturón Otorgado', grantedBelt],
      ['Código Interno Verificable', verifyCode],
      ['Estado de Acta', `${record.status} (${record.isLocked ? 'Inmovilizada' : 'Activa'})`],
      ['Mesa Examinadora / Maestro', examiners],
      ['Tatami / Sede', `${record.tatamiZone} · ${record.sedeName}`],
      ['Resumen Determinístico', record.derivedMetrics?.summaryLabel || 'Validado'],
      ['Observaciones', String(record.payload?.summaryNotes || '-')],
    ],
    styles: { fontSize: 9.5 },
  });

  docPdf.setFontSize(8.5);
  docPdf.text('Credencial verificable internamente dentro del sistema institucional.', 105, 272, {
    align: 'center',
  });
  docPdf.save(`credencial_grado_${verifyCode.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`);
}

export function exportStage15DojoSafetyReportPDF(params: {
  institutionName: string;
  records: Stage15Record[];
}): void {
  const safetyRows = params.records.filter(
    (r) => r.categoryId === '15.3' || r.categoryId === '15.7' || r.categoryId === '15.8'
  );
  const docPdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  docPdf.setFontSize(14);
  docPdf.text(`${params.institutionName} · Reporte de Combate Seguro, Tatamis y Salvaguarda`, 14, 15);
  docPdf.setFontSize(8.5);
  docPdf.text(
    `Consolidado operativo sin exposición de diagnósticos clínicos ni datos sensibles de terceros · Cero IA paga.`,
    14,
    21
  );

  autoTable(docPdf, {
    startY: 26,
    head: [['Código', 'Tatami / Área', 'Disciplina', 'Responsable', 'Menor Consent.', 'Estado', 'Evaluación']],
    body: safetyRows.map((r) => [
      r.ax15Code,
      r.tatamiZone,
      r.disciplineOrService,
      r.responsibleName,
      r.isMinor ? (r.guardianConsentVerified ? 'Verificado' : 'Pendiente') : 'Adulto',
      r.status,
      r.derivedMetrics?.summaryLabel || '-',
    ]),
    styles: { fontSize: 8 },
  });

  docPdf.save(`seguridad_dojo_ax15_${new Date().toISOString().slice(0, 10)}.pdf`);
}
