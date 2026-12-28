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
import {
  ATHLONIX_STAGE5_CAPABILITIES,
  getStage5Capability,
} from '../data/athlonixStage5Catalog';
import type { SportProRole } from '../types/sportpro';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  buildMinimizedClinicalExportPure,
  computeStage5DerivedMetricsPure,
  type Stage5AccessLogEntry,
  type Stage5BatchRowInput,
  type Stage5ClinicalCorrectionEntry,
  type Stage5ClinicalVersionEntry,
  type Stage5HistoryEntry,
  type Stage5Record,
} from './athlonixStage5Pure';
import {
  DailyWorkoutLab,
  LabWorkoutBlock,
  loadTrainingLabStore,
  saveTrainingLabStore,
} from './trainingLabUtils';
import { loadSharedExercises } from './planningUtils';

export * from './athlonixStage5Pure';

// ============================================================================
// NON-CLINICAL FUNCTIONAL BRIDGE TO TRAINING LAB (NEVER LEAKS CLINICAL NOTES)
// ============================================================================
export function pushStage5FunctionalGuidanceToTrainingLab(params: {
  institutionId: string;
  institutionName: string;
  record: Stage5Record;
  actorUid: string;
  actorName: string;
}): DailyWorkoutLab {
  const store = loadTrainingLabStore(
    params.institutionId,
    params.institutionName,
    [],
    [],
    loadSharedExercises(params.institutionId)
  );
  const cap = getStage5Capability(params.record.ax05Code);
  const nowISO = new Date().toISOString();
  const workoutId = `ses_ax05_${params.record.id.slice(-10)}_${Date.now().toString().slice(-4)}`;

  // Strictly non-clinical operational summary only
  const safeGuidance =
    params.record.functionalRestrictionsSummary ||
    String(params.record.payload.coachOperationalNote || '') ||
    String(params.record.payload.operationalSummaryForStaff || '') ||
    String(params.record.payload.sessionConditions || '') ||
    'Adaptación funcional operativa emitida por Kinesiología (sin datos clínicos sensibles).';

  const block: LabWorkoutBlock = {
    id: `${workoutId}_blk_1`,
    name: `${cap?.title || 'Readaptación / Restricciones Operativas'}`,
    color: '#2E8B6D',
    order: 0,
    durationMin: Number(params.record.payload.allowedMinutes || params.record.payload.suggestedMaxMinutes || 30),
    description: `${params.record.personName || 'Deportista'} · ${safeGuidance}`,
    objective: 'Reintegro progresivo respetando restricciones funcionales vigentes.',
    intensityLabel: 'Media',
    isCollapsed: false,
    groupMode: 'normal',
  };

  const dayNames: DailyWorkoutLab['dayLabel'][] = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const dayLabel = dayNames[new Date().getDay()] || 'Lun';

  const workout: DailyWorkoutLab = {
    id: workoutId,
    code: `KIN-${params.record.ax05Code.slice(-3)}`,
    title: `Readaptación: ${params.record.personName || params.record.title}`,
    sport: params.record.discipline || 'Multi-deporte',
    institutionId: params.institutionId,
    institutionName: params.institutionName,
    teamName: params.record.categoryName || 'Plantel General',
    categoryId: 'cat_custom',
    categoryName: params.record.categoryName || 'Plantel General',
    division: params.record.categoryName || 'General',
    groupName: params.record.personName || 'Readaptación',
    dateISO: nowISO.slice(0, 10),
    dayLabel,
    mdTag: 'MD-2',
    startTime: '10:00',
    endTime: '10:45',
    estimatedDurationMin: Number(params.record.payload.allowedMinutes || params.record.payload.suggestedMaxMinutes || 35),
    venue: params.record.sedeName || 'Campo / Sala Readaptación',
    headCoach: params.actorName,
    fitnessCoach: params.actorName,
    participantCount: 1,
    level: 'Intermedio',
    mainObjective: cap?.title || 'Pauta operativa de retorno funcional',
    secondaryObjectives: [params.record.ax05Code],
    expectedIntensity: 'Media',
    targetRpe: 5,
    loadAu: 180,
    modality: 'Presencial',
    customTags: ['AX-05', params.record.ax05Code, 'Readaptación Operativa'],
    generalObservations: safeGuidance.slice(0, 500),
    viewMode: 'lista',
    blocks: [block],
    exercises: [],
    groups: [],
    participants: [],
    materials: [],
    mediaAssetIds: [],
    mediaLinks: [],
    timers: [],
    diagrams: [],
    execution: {
      actualStartTime: '',
      actualEndTime: '',
      actualDurationMin: 0,
      completedExerciseIds: [],
      skippedExerciseIds: [],
      modifiedExerciseNotes: {},
      perceivedTeamRpe: 0,
      organizationalIncidents: '',
      generalObservations: '',
    },
    status: 'Programado',
    scope: 'institutional',
    ownerUid: params.actorUid,
    ownerName: params.actorName,
    version: 1,
    isFavorite: false,
    createdAtISO: nowISO,
    updatedAtISO: nowISO,
  };

  const nextStore = {
    ...store,
    workouts: [workout, ...store.workouts],
    history: [
      {
        id: `hist_lab5_${Date.now()}`,
        workoutId: workout.id,
        workoutTitle: workout.title,
        action: 'creado' as const,
        actorName: params.actorName,
        actorRole: 'Fisioterapeuta',
        summary: `Pauta no-clínica "${cap?.title || params.record.title}" integrada al Training Lab.`,
        version: 1,
        createdAtISO: nowISO,
      },
      ...store.history,
    ].slice(0, 50),
  };
  saveTrainingLabStore(params.institutionId, nextStore);
  return workout;
}

// ============================================================================
// PERSISTENCE: LOCAL + SERVER API + FIRESTORE
// ============================================================================
export function stage5StorageKey(institutionId: string): string {
  return `athlonix_stage5_records_v1_${institutionId}`;
}

export function loadStage5LocalRecords(institutionId: string): Stage5Record[] {
  try {
    const raw = localStorage.getItem(stage5StorageKey(institutionId));
    if (raw) {
      const parsed = JSON.parse(raw) as Stage5Record[];
      if (Array.isArray(parsed)) {
        return parsed.filter((r) => r.institutionId === institutionId);
      }
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

export function saveStage5LocalRecords(institutionId: string, records: Stage5Record[]): void {
  try {
    const scoped = records.filter((r) => r.institutionId === institutionId);
    setCloudLocalItem(stage5StorageKey(institutionId), JSON.stringify(scoped));
    window.dispatchEvent(new CustomEvent('athlonix-stage5-updated', { detail: { institutionId } }));
  } catch {
    // ignore quota errors
  }
}

export function canSyncStage5ToFirestore(): boolean {
  return Boolean(auth.currentUser?.uid && auth.currentUser?.emailVerified);
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) {
      return value;
    }
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

export async function upsertStage5RecordToFirestore(record: Stage5Record): Promise<void> {
  if (!canSyncStage5ToFirestore() || !auth.currentUser) return;
  const cleanId = record.id.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `institutions/${record.institutionId}/kinesiology_records/${cleanId}`;
  const docRef = doc(db, 'institutions', record.institutionId, 'kinesiology_records', cleanId);

  try {
    const existingSnap = await getDoc(docRef);
    const exists = existingSnap.exists();
    const existingData = existingSnap.data() as Record<string, unknown> | undefined;

    // Respect closed-note lock even before Firestore rules reject mutation
    if (exists && existingData?.isLocked === true) {
      const correctionPatch = stripUndefinedDeep({
        corrections: (record.corrections || []).slice(0, 30),
        accessLogs: (record.accessLogs || []).slice(0, 40),
        history: (record.history || []).slice(0, 30),
        updatedAt: serverTimestamp(),
      });
      await setDoc(docRef, correctionPatch, { merge: true });
      return;
    }

    const baseBody = stripUndefinedDeep({
      id: cleanId,
      institutionId: record.institutionId,
      ax05Code: record.ax05Code,
      categoryId: record.categoryId,
      title: record.title.slice(0, 200),
      status: record.status.slice(0, 64),
      privacyTier: record.privacyTier,
      clinicalProtectionLevel: record.clinicalProtectionLevel,
      ownerUid: exists ? String(existingData?.ownerUid || auth.currentUser.uid) : auth.currentUser.uid,
      treatingClinicianUid: record.treatingClinicianUid || auth.currentUser.uid,
      authorizedClinicianUids: (record.authorizedClinicianUids || []).slice(0, 10),
      linkedUserId: record.linkedUserId || '',
      guardianUids: (record.guardianUids || []).slice(0, 10),
      isMinorSubject: record.isMinorSubject,
      guardianConsentVerified: record.guardianConsentVerified,
      coordinatorApproved: record.coordinatorApproved,
      isLocked: Boolean(record.isLocked),
      functionalRestrictionsSummary: (record.functionalRestrictionsSummary || '').slice(0, 600),
      payload: record.payload || {},
      versionHistory: (record.versionHistory || []).slice(0, 20),
      corrections: (record.corrections || []).slice(0, 20),
      accessLogs: (record.accessLogs || []).slice(0, 30),
      history: (record.history || []).slice(0, 25),
      updatedAt: serverTimestamp(),
      ...(exists ? {} : { createdAt: serverTimestamp() }),
    });

    await setDoc(docRef, baseBody, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteStage5RecordFromFirestore(
  institutionId: string,
  recordId: string
): Promise<void> {
  if (!canSyncStage5ToFirestore()) return;
  const cleanId = recordId.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `institutions/${institutionId}/kinesiology_records/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'institutions', institutionId, 'kinesiology_records', cleanId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribeStage5RecordsFromFirestore(
  institutionId: string,
  onRecords: (records: Stage5Record[]) => void
): () => void {
  if (!canSyncStage5ToFirestore() || !institutionId) return () => {};
  const colRef = collection(db, 'institutions', institutionId, 'kinesiology_records');
  const q = query(colRef, orderBy('updatedAt', 'desc'), limit(200));
  const path = `institutions/${institutionId}/kinesiology_records`;

  return onSnapshot(
    q,
    (snap) => {
      const list: Stage5Record[] = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          const code = String(data.ax05Code || 'AX-05-001');
          const cap = getStage5Capability(code);
          if (!cap) return null;
          return {
            id: String(data.id || d.id),
            institutionId: String(data.institutionId || institutionId),
            ax05Code: code,
            categoryId: cap.categoryId,
            title: String(data.title || cap.title),
            status: String(data.status || cap.workflowStates[0]),
            privacyTier: cap.privacyTier,
            clinicalProtectionLevel: cap.clinicalProtectionLevel,
            guardianUids: Array.isArray(data.guardianUids) ? data.guardianUids.map(String) : [],
            isMinorSubject: Boolean(data.isMinorSubject),
            guardianConsentVerified: Boolean(data.guardianConsentVerified),
            coordinatorApproved: Boolean(data.coordinatorApproved),
            linkedUserId: typeof data.linkedUserId === 'string' ? data.linkedUserId : undefined,
            treatingClinicianUid:
              typeof data.treatingClinicianUid === 'string' ? data.treatingClinicianUid : undefined,
            authorizedClinicianUids: Array.isArray(data.authorizedClinicianUids)
              ? data.authorizedClinicianUids.map(String)
              : [],
            isLocked: Boolean(data.isLocked),
            functionalRestrictionsSummary:
              typeof data.functionalRestrictionsSummary === 'string'
                ? data.functionalRestrictionsSummary
                : undefined,
            responsibleUid: String(data.ownerUid || ''),
            responsibleName: 'Kinesiología Institucional',
            responsibleRole: 'Fisioterapeuta',
            ownerUid: String(data.ownerUid || ''),
            payload:
              data.payload && typeof data.payload === 'object'
                ? (data.payload as Record<string, string | number | boolean>)
                : {},
            versionHistory: Array.isArray(data.versionHistory)
              ? (data.versionHistory as Stage5ClinicalVersionEntry[])
              : [],
            corrections: Array.isArray(data.corrections)
              ? (data.corrections as Stage5ClinicalCorrectionEntry[])
              : [],
            accessLogs: Array.isArray(data.accessLogs)
              ? (data.accessLogs as Stage5AccessLogEntry[])
              : [],
            history: Array.isArray(data.history)
              ? (data.history as Stage5HistoryEntry[])
              : [],
            createdAtISO: new Date().toISOString(),
            updatedAtISO: new Date().toISOString(),
          } as Stage5Record;
        })
        .filter((x): x is Stage5Record => Boolean(x));
      onRecords(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

// ============================================================================
// SERVER API HELPERS
// ============================================================================
export async function fetchStage5ServerRecords(params: {
  institutionId: string;
  actorUid: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  categoryId?: string;
  ax05Code?: string;
}): Promise<Stage5Record[] | null> {
  try {
    const qs = new URLSearchParams({
      institutionId: params.institutionId,
      actorUid: params.actorUid,
      actorRole: params.actorRole,
    });
    if (params.actorAx02RoleCode) qs.set('actorAx02RoleCode', params.actorAx02RoleCode);
    if (params.categoryId) qs.set('categoryId', params.categoryId);
    if (params.ax05Code) qs.set('ax05Code', params.ax05Code);

    const resp = await fetch(`/api/stage5/records?${qs.toString()}`);
    if (!resp.ok) return null;
    const data = (await resp.json()) as { records?: Stage5Record[] };
    return Array.isArray(data.records) ? data.records : null;
  } catch {
    return null;
  }
}

export async function saveStage5ServerRecord(params: {
  record: Stage5Record;
  actorUid: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage5Record; error?: string }> {
  try {
    const resp = await fetch('/api/stage5/records', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = (await resp.json()) as { record?: Stage5Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'Error validando registro en el servidor.' };
    }
    return { ok: true, record: data.record || params.record };
  } catch {
    return { ok: true, record: params.record };
  }
}

export async function lockStage5RecordOnServer(params: {
  recordId: string;
  institutionId: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage5Record; error?: string }> {
  try {
    const resp = await fetch(`/api/stage5/records/${encodeURIComponent(params.recordId)}/lock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = (await resp.json()) as { record?: Stage5Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo bloquear la nota clínica.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true };
  }
}

export async function appendCorrectionOnServer(params: {
  recordId: string;
  institutionId: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  reason: string;
  addendumText: string;
}): Promise<{ ok: boolean; record?: Stage5Record; error?: string }> {
  try {
    const resp = await fetch(`/api/stage5/records/${encodeURIComponent(params.recordId)}/corrections`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = (await resp.json()) as { record?: Stage5Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo registrar la corrección aditiva.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true };
  }
}

export async function executeStage5BulkServer(params: {
  institutionId: string;
  ax05Code: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  idempotencyKey: string;
  rows: Stage5BatchRowInput[];
}): Promise<{
  ok: boolean;
  createdCount: number;
  skippedDuplicate: boolean;
  errorCount: number;
  records: Stage5Record[];
  errors: Array<{ rowNumber: number; error: string }>;
}> {
  try {
    const resp = await fetch('/api/stage5/records/bulk', {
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
      errors: [{ rowNumber: 0, error: 'Sin conexión con el servidor Stage 5.' }],
    };
  }
}

// ============================================================================
// DATA-MINIMIZED EXPORTERS (AX-05-075)
// ============================================================================
export function exportStage5MinimizedCSV(
  institutionName: string,
  records: Stage5Record[],
  includeFunctionalOnly = false
): void {
  const minimized = buildMinimizedClinicalExportPure({
    records,
    includeFunctionalRestrictionsOnly: includeFunctionalOnly,
  });
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const headers = [
    'Código',
    'Área',
    'Título',
    'Iniciales Paciente',
    'DNI Enmascarado',
    'Estado',
    'Síntesis Funcional / Operativa (Minimizada)',
    'Fecha',
  ];
  const lines = [
    headers.map(esc).join(','),
    ...minimized.rows.map((row) =>
      [
        row.code,
        row.categoryId,
        row.title,
        row.patientInitials,
        row.maskedDni,
        row.status,
        row.functionalSummary,
        row.updatedAtISO.slice(0, 10),
      ]
        .map(esc)
        .join(',')
    ),
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ATHLONIX_Etapa5_Kinesiologia_Minimizado_${institutionName.replace(/\s+/g, '_')}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportStage5MinimizedPDF(
  institutionName: string,
  records: Stage5Record[],
  includeFunctionalOnly = false
): void {
  const minimized = buildMinimizedClinicalExportPure({
    records,
    includeFunctionalRestrictionsOnly: includeFunctionalOnly,
  });
  const docPdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  docPdf.setFontSize(14);
  docPdf.text(`ATHLONIX · Etapa 5 Kinesiología — Reporte Minimizado (${institutionName})`, 14, 14);
  docPdf.setFontSize(8);
  docPdf.text(
    `Datos Minimizados · Registros: ${minimized.rows.length} · Catálogo: ${ATHLONIX_STAGE5_CAPABILITIES.length} funciones · ${minimized.disclaimer}`,
    14,
    20,
    { maxWidth: 265 }
  );

  autoTable(docPdf, {
    startY: 28,
    head: [['Código', 'Área', 'Título', 'Iniciales', 'DNI', 'Estado', 'Resumen Funcional', 'Fecha']],
    body: minimized.rows.map((row) => [
      row.code,
      row.categoryId,
      row.title,
      row.patientInitials,
      row.maskedDni,
      row.status,
      row.functionalSummary,
      row.updatedAtISO.slice(0, 10),
    ]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [16, 185, 129] },
  });

  docPdf.save(`ATHLONIX_Etapa5_Kinesiologia_Minimizado_${institutionName.replace(/\s+/g, '_')}.pdf`);
}

export function computeStage5DerivedBadge(code: string, payload: Record<string, string | number | boolean>) {
  const cap = getStage5Capability(code);
  return cap ? computeStage5DerivedMetricsPure(cap, payload) : null;
}
