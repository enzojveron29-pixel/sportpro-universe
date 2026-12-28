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
import { getStage20Capability } from '../data/athlonixStage20Catalog';
import type { SportProRole } from '../types/sportpro';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  mapStage20RecordToMinimizedExportRowPure,
  sanitizeStage20RecordForViewerPure,
  type Stage20AccessLogEntry,
  type Stage20BatchRowInput,
  type Stage20CorrectionEntry,
  type Stage20HistoryEntry,
  type Stage20Record,
} from './athlonixStage20Pure';
import { type CampusStoreState } from './campusUtils';
import { type GirasStoreState } from './girasUtils';
import { type FamiliesPortalStoreState } from './familiesUtils';
import { type EmergencyStoreState } from './emergencyUtils';
import { type InstalacionesStoreState } from './instalacionesUtils';
import { type InstitutionalEvent } from './eventsUtils';

export * from './athlonixStage20Pure';

// ============================================================================
// PUENTE OPERATIVO REAL CON CAMPUS, GIRAS, FAMILIAS, EMERGENCIAS E INSTALACIONES
// ============================================================================
export interface Stage20OperationalBridgeSnapshot {
  campusEditionsCount: number;
  campusEnrolledCount: number;
  tripsCount: number;
  tripPassengersCount: number;
  activeFamiliesCount: number;
  minorDependentsCount: number;
  authorizedPickupsCount: number;
  safetyPointsCount: number;
  safetyEquipmentCount: number;
  emergencyIncidentsCount: number;
  campSpacesCount: number;
  lostItemsCount: number;
  outdoorEventsCount: number;
}

export function loadCampColonyOperationalBridge(
  institutionId: string,
  _institutionName = 'Colonia & Campamento ATHLONIX'
): Stage20OperationalBridgeSnapshot {
  let campusStore: Partial<CampusStoreState> = {};
  try {
    const raw = localStorage.getItem(`sportpro_campus_v2_${institutionId}`);
    if (raw) campusStore = JSON.parse(raw) as CampusStoreState;
  } catch {
    campusStore = {};
  }

  let girasStore: Partial<GirasStoreState> = {};
  try {
    const raw = localStorage.getItem(`sportpro_giras_v2_${institutionId}`);
    if (raw) girasStore = JSON.parse(raw) as GirasStoreState;
  } catch {
    girasStore = {};
  }

  let famStore: Partial<FamiliesPortalStoreState> = {};
  try {
    const raw = localStorage.getItem(`sportpro_families_v2_${institutionId}`);
    if (raw) famStore = JSON.parse(raw) as FamiliesPortalStoreState;
  } catch {
    famStore = {};
  }

  let emerStore: Partial<EmergencyStoreState> = {};
  try {
    const raw = localStorage.getItem(`sportpro_emergency_v2_${institutionId}`);
    if (raw) emerStore = JSON.parse(raw) as EmergencyStoreState;
  } catch {
    emerStore = {};
  }

  let instStore: Partial<InstalacionesStoreState> = {};
  try {
    const raw = localStorage.getItem(`sportpro_instalaciones_v2_${institutionId}`);
    if (raw) instStore = JSON.parse(raw) as InstalacionesStoreState;
  } catch {
    instStore = {};
  }

  let eventsList: InstitutionalEvent[] = [];
  try {
    const raw = localStorage.getItem(`sportpro_events_v2_${institutionId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as InstitutionalEvent[] | { events?: InstitutionalEvent[] };
      eventsList = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.events)
          ? parsed.events
          : [];
    }
  } catch {
    eventsList = [];
  }

  const editions = Array.isArray(campusStore.editions) ? campusStore.editions : [];
  const campusEnrolledCount = editions.reduce(
    (acc, ed) => acc + (Array.isArray(ed.registrations) ? ed.registrations.length : 0),
    0
  );
  const trips = Array.isArray(girasStore.trips) ? girasStore.trips : [];
  const tripPassengersCount = trips.reduce(
    (acc, t) => acc + (Array.isArray(t.passengers) ? t.passengers.length : 0),
    0
  );
  const families = Array.isArray(famStore.families) ? famStore.families : [];
  const minorDependentsCount = families.reduce(
    (acc, f) => acc + (Array.isArray(f.dependents) ? f.dependents.filter((d) => d.age < 18).length : 0),
    0
  );
  const authorizedPickupsCount = families.reduce(
    (acc, f) => acc + (Array.isArray(f.pickupContacts) ? f.pickupContacts.filter((p) => p.active).length : 0),
    0
  );
  const spaces = Array.isArray(instStore.spaces) ? instStore.spaces : [];
  const campSpaces = spaces.filter((s) =>
    `${s.name} ${s.type}`.toLowerCase().match(/parque|predio|bosque|pileta|aloj|caba|carpa|cancha|camp/)
  );

  return {
    campusEditionsCount: editions.length,
    campusEnrolledCount,
    tripsCount: trips.length,
    tripPassengersCount,
    activeFamiliesCount: families.length,
    minorDependentsCount,
    authorizedPickupsCount,
    safetyPointsCount: Array.isArray(emerStore.safetyPoints) ? emerStore.safetyPoints.length : 0,
    safetyEquipmentCount: Array.isArray(emerStore.equipment) ? emerStore.equipment.length : 0,
    emergencyIncidentsCount: Array.isArray(emerStore.incidents) ? emerStore.incidents.length : 0,
    campSpacesCount: Math.max(campSpaces.length, spaces.length),
    lostItemsCount: Array.isArray(instStore.lostItems) ? instStore.lostItems.length : 0,
    outdoorEventsCount: eventsList.length,
  };
}

// ============================================================================
// PERSISTENCIA LOCAL + FIRESTORE (/institutions/{id}/camp_colony_records)
// ============================================================================
const STORAGE_PREFIX = 'athlonix_stage20_records_';

export function loadStage20LocalRecords(institutionId: string): Stage20Record[] {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${institutionId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Stage20Record[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

export function saveStage20LocalRecords(institutionId: string, records: Stage20Record[]): void {
  try {
    setCloudLocalItem(`${STORAGE_PREFIX}${institutionId}`, JSON.stringify(records));
  } catch {
    // ignore storage quota errors
  }
}

export function canSyncStage20ToFirestore(): boolean {
  const u = auth.currentUser;
  return Boolean(u && u.emailVerified);
}

export function sanitizeFirestoreValueStage20(val: unknown): unknown {
  if (val === undefined) return null;
  if (val === null || typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
    return val;
  }
  if (Array.isArray(val)) {
    return val.map((item) => sanitizeFirestoreValueStage20(item));
  }
  if (typeof val === 'object') {
    const proto = Object.getPrototypeOf(val);
    if (proto !== Object.prototype && proto !== null) {
      return val;
    }
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) out[k] = sanitizeFirestoreValueStage20(v);
    }
    return out;
  }
  return null;
}

export function subscribeStage20RecordsFromFirestore(
  institutionId: string,
  onData: (records: Stage20Record[]) => void,
  onError?: (err: unknown) => void
): () => void {
  if (!canSyncStage20ToFirestore() || !institutionId) {
    return () => {};
  }
  const colRef = collection(db, 'institutions', institutionId, 'camp_colony_records');
  const q = query(colRef, orderBy('updatedAtISO', 'desc'), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const rows: Stage20Record[] = [];
      snap.forEach((docSnap) => {
        const data = docSnap.data() as Record<string, unknown>;
        if (!data || !data.ax20Code) return;
        const cap = getStage20Capability(String(data.ax20Code));
        rows.push({
          id: docSnap.id,
          institutionId,
          ax20Code: String(data.ax20Code),
          categoryId: (data.categoryId as Stage20Record['categoryId']) ?? cap?.categoryId ?? '20.1',
          sedeName: String(data.sedeName || 'Sede Predio Central'),
          campZone: String(data.campZone || 'Predio Central — Parque & Bosque Norte'),
          disciplineOrService: String(data.disciplineOrService || 'Colonia y Vida en la Naturaleza'),
          responsibleName: String(data.responsibleName || 'Coordinación Colonia'),
          turnOrProgram: data.turnOrProgram ? String(data.turnOrProgram) : undefined,
          groupName: data.groupName ? String(data.groupName) : undefined,
          participantId: data.participantId ? String(data.participantId) : undefined,
          participantName: data.participantName ? String(data.participantName) : undefined,
          participantUid: data.participantUid ? String(data.participantUid) : undefined,
          participantDniMasked: data.participantDniMasked ? String(data.participantDniMasked) : undefined,
          guardianUid: data.guardianUid ? String(data.guardianUid) : undefined,
          status: String(data.status || 'Activo'),
          privacyTier: (data.privacyTier as Stage20Record['privacyTier']) ?? cap?.privacyTier ?? 'camp_participant_shared',
          protectionLevel: (data.protectionLevel as Stage20Record['protectionLevel']) ?? cap?.protectionLevel ?? 'STANDARD',
          isMinor: Boolean(data.isMinor),
          guardianVerified: Boolean(data.guardianVerified),
          guardianConsentVerified: Boolean(data.guardianConsentVerified),
          outdoorActivityConsentVerified: Boolean(data.outdoorActivityConsentVerified),
          pickupAuthorizedVerified: Boolean(data.pickupAuthorizedVerified),
          imageConsentVerified: Boolean(data.imageConsentVerified),
          travelCommConsentVerified: Boolean(data.travelCommConsentVerified),
          declaredSource: data.declaredSource ? String(data.declaredSource) : undefined,
          professionalValidated: Boolean(data.professionalValidated),
          validatedByName: data.validatedByName ? String(data.validatedByName) : undefined,
          sensitiveGeodataBlocked: Boolean(data.sensitiveGeodataBlocked),
          mediaUrl: data.mediaUrl ? String(data.mediaUrl) : undefined,
          isLocked: Boolean(data.isLocked),
          lockedAtISO: data.lockedAtISO ? String(data.lockedAtISO) : undefined,
          lockedByName: data.lockedByName ? String(data.lockedByName) : undefined,
          payload: (data.payload as Record<string, unknown>) ?? {},
          derivedMetrics: data.derivedMetrics as Stage20Record['derivedMetrics'],
          versionNumber: Number(data.versionNumber || 1),
          corrections: Array.isArray(data.corrections) ? (data.corrections as Stage20CorrectionEntry[]) : [],
          accessLogs: Array.isArray(data.accessLogs) ? (data.accessLogs as Stage20AccessLogEntry[]) : [],
          history: Array.isArray(data.history) ? (data.history as Stage20HistoryEntry[]) : [],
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
      handleFirestoreError(err, OperationType.LIST, `institutions/${institutionId}/camp_colony_records`);
    }
  );
}

export async function upsertStage20RecordToFirestore(record: Stage20Record): Promise<void> {
  if (!canSyncStage20ToFirestore()) return;
  const uid = auth.currentUser?.uid || record.createdByUid;
  const ref = doc(db, 'institutions', record.institutionId, 'camp_colony_records', record.id);
  try {
    const existing = await getDoc(ref);
    const sanitized = sanitizeFirestoreValueStage20({
      ...record,
      ownerUid: existing.exists() ? (existing.data().ownerUid || uid) : uid,
      isMinor: Boolean(record.isMinor),
      guardianVerified: Boolean(record.guardianVerified),
      guardianConsentVerified: Boolean(record.guardianConsentVerified),
      outdoorActivityConsentVerified: Boolean(record.outdoorActivityConsentVerified),
      pickupAuthorizedVerified: Boolean(record.pickupAuthorizedVerified),
      imageConsentVerified: Boolean(record.imageConsentVerified),
      travelCommConsentVerified: Boolean(record.travelCommConsentVerified),
      sensitiveGeodataBlocked: Boolean(record.sensitiveGeodataBlocked),
      isLocked: Boolean(record.isLocked),
      updatedAt: serverTimestamp(),
      ...(existing.exists() ? {} : { createdAt: serverTimestamp() }),
    }) as Record<string, unknown>;
    await setDoc(ref, sanitized, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `institutions/${record.institutionId}/camp_colony_records/${record.id}`);
  }
}

export async function deleteStage20RecordFromFirestore(
  institutionId: string,
  recordId: string
): Promise<void> {
  if (!canSyncStage20ToFirestore()) return;
  const ref = doc(db, 'institutions', institutionId, 'camp_colony_records', recordId);
  try {
    await deleteDoc(ref);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `institutions/${institutionId}/camp_colony_records/${recordId}`);
  }
}

// ============================================================================
// CLIENTE API EXPRESS (/api/stage20/*)
// ============================================================================
export async function fetchStage20ServerRecords(params: {
  institutionId: string;
  viewerUid: string;
  viewerRole: SportProRole;
  viewerAx02RoleCode?: string;
  categoryId?: string;
  ax20Code?: string;
}): Promise<Stage20Record[] | null> {
  try {
    const qs = new URLSearchParams({
      institutionId: params.institutionId,
      viewerUid: params.viewerUid,
      viewerRole: params.viewerRole,
      ...(params.viewerAx02RoleCode ? { viewerAx02RoleCode: params.viewerAx02RoleCode } : {}),
      ...(params.categoryId ? { categoryId: params.categoryId } : {}),
      ...(params.ax20Code ? { ax20Code: params.ax20Code } : {}),
    });
    const resp = await fetch(`/api/stage20/records?${qs.toString()}`);
    if (!resp.ok) return null;
    const data = (await resp.json()) as { records?: Stage20Record[] };
    return Array.isArray(data.records) ? data.records : null;
  } catch {
    return null;
  }
}

export async function saveStage20ServerRecord(params: {
  record: Stage20Record;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage20Record; error?: string }> {
  try {
    const resp = await fetch('/api/stage20/records', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = (await resp.json()) as { record?: Stage20Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'Error al guardar registro en servidor.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true, record: params.record };
  }
}

export async function transitionStage20RecordOnServer(params: {
  institutionId: string;
  recordId: string;
  nextStatus: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage20Record; error?: string }> {
  try {
    const resp = await fetch(
      `/api/stage20/records/${encodeURIComponent(params.recordId)}/transition`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      }
    );
    const data = (await resp.json()) as { record?: Stage20Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo actualizar estado.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true };
  }
}

export async function lockStage20RecordOnServer(params: {
  institutionId: string;
  recordId: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage20Record; error?: string }> {
  try {
    const resp = await fetch(
      `/api/stage20/records/${encodeURIComponent(params.recordId)}/lock`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      }
    );
    const data = (await resp.json()) as { record?: Stage20Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo cerrar el registro.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true };
  }
}

export async function deleteStage20RecordOnServer(params: {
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
      `/api/stage20/records/${encodeURIComponent(params.recordId)}?${qs.toString()}`,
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

export async function appendStage20CorrectionOnServer(params: {
  institutionId: string;
  recordId: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  reason: string;
  correctionText: string;
}): Promise<{ ok: boolean; record?: Stage20Record; error?: string }> {
  try {
    const resp = await fetch(
      `/api/stage20/records/${encodeURIComponent(params.recordId)}/corrections`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      }
    );
    const data = (await resp.json()) as { record?: Stage20Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo registrar la enmienda.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true };
  }
}

export async function executeStage20BulkServer(params: {
  institutionId: string;
  ax20Code: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  idempotencyKey: string;
  rows: Stage20BatchRowInput[];
}): Promise<{
  ok: boolean;
  createdCount: number;
  skippedDuplicate: boolean;
  errorCount: number;
  records: Stage20Record[];
  errors: Array<{ rowNumber: number; error: string }>;
}> {
  try {
    const resp = await fetch('/api/stage20/records/bulk', {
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
// EXPORTACIÓN MINIMIZADA CSV/PDF + HOJA DE EXCURSIÓN Y ACTA DE TEMPORADA
// ============================================================================
export function exportStage20MinimizedCSV(params: {
  institutionName: string;
  records: Stage20Record[];
  viewerUid: string;
  institutionId: string;
  viewerRole: SportProRole;
  viewerAx02Code?: string;
}): void {
  const rows = params.records
    .map((r) =>
      sanitizeStage20RecordForViewerPure(r, {
        uid: params.viewerUid,
        institutionId: params.institutionId,
        role: params.viewerRole,
        ax02Code: params.viewerAx02Code,
      })
    )
    .filter((r): r is Stage20Record => Boolean(r))
    .map(mapStage20RecordToMinimizedExportRowPure);

  const header = [
    'Codigo',
    'Categoria',
    'Capacidad',
    'Sede',
    'Zona',
    'Servicio',
    'Participante_o_Grupo',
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
        r.zonaCampamento,
        r.actividadOServicio,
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
  link.download = `athlonix_etapa20_colonias_campamentos_${params.institutionId}_${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function exportStage20MinimizedPDF(params: {
  institutionName: string;
  records: Stage20Record[];
  viewerUid: string;
  institutionId: string;
  viewerRole: SportProRole;
  viewerAx02Code?: string;
}): void {
  const rows = params.records
    .map((r) =>
      sanitizeStage20RecordForViewerPure(r, {
        uid: params.viewerUid,
        institutionId: params.institutionId,
        role: params.viewerRole,
        ax02Code: params.viewerAx02Code,
      })
    )
    .filter((r): r is Stage20Record => Boolean(r))
    .map(mapStage20RecordToMinimizedExportRowPure);

  const docPdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  docPdf.setFontSize(14);
  docPdf.text(`${params.institutionName} · Colonias, Campamentos y Salidas al Aire Libre`, 14, 15);
  docPdf.setFontSize(8.5);
  docPdf.text(
    `Emitido ${new Date().toISOString().slice(0, 16)} · Reporte minimizado sin geodatos sensibles ni diagnósticos médicos · Cero IA paga.`,
    14,
    21
  );

  autoTable(docPdf, {
    startY: 26,
    head: [['Código', 'Bloque', 'Sede', 'Zona / Sector', 'Actividad', 'Participante / Grupo', 'Estado', 'Resumen']],
    body: rows.map((r) => [
      r.codigo,
      r.categoria,
      r.sede,
      r.zonaCampamento,
      r.actividadOServicio,
      r.participante,
      r.estado,
      r.resumenCalculo,
    ]),
    styles: { fontSize: 7.8 },
  });

  docPdf.save(`athlonix_etapa20_colonias_campamentos_${params.institutionId}_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportStage20ExcursionSheetPDF(params: {
  institutionName: string;
  record: Stage20Record;
}): void {
  const { record } = params;
  const docPdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  docPdf.setDrawColor(16, 185, 129);
  docPdf.setLineWidth(1.2);
  docPdf.rect(12, 12, 186, 273);

  docPdf.setFontSize(10);
  docPdf.text(params.institutionName.toUpperCase(), 105, 26, { align: 'center' });
  docPdf.setFontSize(16);
  docPdf.text('FICHA OPERATIVA DE SALIDA, COLONIA O CAMPAMENTO', 105, 38, { align: 'center' });
  docPdf.setFontSize(10);
  docPdf.text(`${record.campZone} · ${record.sedeName}`, 105, 46, { align: 'center' });

  autoTable(docPdf, {
    startY: 56,
    head: [['Campo Operativo', 'Valor Verificado']],
    body: [
      ['Turno / Grupo / Participante', record.participantName || record.groupName || record.turnOrProgram || 'Delegación'],
      ['Responsable Operativo', record.responsibleName],
      ['Estado de Flujo', `${record.status} (${record.isLocked ? 'Cerrado e Inmovilizado' : 'Activo'})`],
      ['Cálculo Determinístico', record.derivedMetrics?.summaryLabel || 'Conforme'],
      ['Salvaguarda Menores', record.isMinor ? (record.guardianConsentVerified ? 'Tutor y consentimiento verificados' : 'Pendiente verificación') : 'No aplica'],
      ['Fuente Declarada (Alergias/Menú)', record.declaredSource || 'N/A'],
      ['Observaciones', String(record.payload?.notes || '-')],
    ],
    styles: { fontSize: 9.2 },
  });

  docPdf.setFontSize(8);
  docPdf.text(
    'Documento operativo institucional · Alcance No Clínico · Sin geodatos sensibles.',
    105,
    272,
    { align: 'center' }
  );
  docPdf.save(`ficha_colonia_ax20_${record.id.slice(-8)}.pdf`);
}
