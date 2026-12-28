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
  ATHLONIX_STAGE6_CAPABILITIES,
  getStage6Capability,
} from '../data/athlonixStage6Catalog';
import type { SportProRole } from '../types/sportpro';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  buildMinimizedNutritionExportPure,
  type Stage6AccessLogEntry,
  type Stage6BatchRowInput,
  type Stage6HistoryEntry,
  type Stage6NutritionCorrectionEntry,
  type Stage6NutritionVersionEntry,
  type Stage6Record,
} from './athlonixStage6Pure';
import {
  DailyWorkoutLab,
  LabWorkoutBlock,
  loadTrainingLabStore,
  saveTrainingLabStore,
} from './trainingLabUtils';
import { loadSharedExercises } from './planningUtils';

export * from './athlonixStage6Pure';

// ============================================================================
// NON-CLINICAL HYDRATION / FUELING BRIDGE TO TRAINING LAB (NO PRIVATE NOTES)
// ============================================================================
export function pushStage6NutritionGuidanceToTrainingLab(params: {
  institutionId: string;
  institutionName: string;
  record: Stage6Record;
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
  const cap = getStage6Capability(params.record.ax06Code);
  const nowISO = new Date().toISOString();
  const workoutId = `ses_ax06_${params.record.id.slice(-10)}_${Date.now().toString().slice(-4)}`;

  const safeSummary =
    String(params.record.payload.preSessionMealWindow || '') ||
    String(params.record.payload.hydrationReminderPlan || '') ||
    String(params.record.payload.nonClinicalStaffGuidance || '') ||
    params.record.derivedMetrics?.summaryLabel ||
    'Pauta operativa de hidratación / colación peri-entreno (sin historia clínica privada).';

  const block: LabWorkoutBlock = {
    id: `${workoutId}_blk_1`,
    name: `${cap?.title || 'Pausas de Hidratación y Reposición Operativa'}`,
    color: '#2B8499',
    order: 0,
    durationMin: 15,
    description: `${params.record.athleteName || 'Plantel'} · ${safeSummary}`,
    objective: 'Cumplir pausas de hidratación, agua fresca y colación peri-entreno tolerada.',
    intensityLabel: 'Baja',
    isCollapsed: false,
    groupMode: 'normal',
  };

  const dayNames: DailyWorkoutLab['dayLabel'][] = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const dayLabel = dayNames[new Date().getDay()] || 'Lun';

  const workout: DailyWorkoutLab = {
    id: workoutId,
    code: `NUT-${params.record.ax06Code.slice(-3)}`,
    title: `Hidratación/Nutrición: ${params.record.athleteName || cap?.title || 'Equipo'}`,
    sport: params.record.discipline || 'Multi-deporte',
    institutionId: params.institutionId,
    institutionName: params.institutionName,
    teamName: 'Plantel General',
    categoryId: 'cat_custom',
    categoryName: 'Plantel General',
    division: 'General',
    groupName: params.record.athleteName || 'Equipo',
    dateISO: nowISO.slice(0, 10),
    dayLabel,
    mdTag: 'MD-1',
    startTime: '17:30',
    endTime: '18:30',
    estimatedDurationMin: 60,
    venue: params.record.sedeName || 'Sede Central',
    headCoach: params.actorName,
    fitnessCoach: params.actorName,
    participantCount: 1,
    level: 'Intermedio',
    mainObjective: cap?.title || 'Pauta operativa nutricional peri-sesión',
    secondaryObjectives: [params.record.ax06Code],
    expectedIntensity: 'Media',
    targetRpe: 4,
    loadAu: 140,
    modality: 'Presencial',
    customTags: ['AX-06', params.record.ax06Code, 'Hidratación Operativa'],
    generalObservations: `${safeSummary} | Fuente: ${params.record.foodDataSource || 'Tabla nutricional declarada'}`,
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
        id: `hist_lab6_${Date.now()}`,
        workoutId: workout.id,
        workoutTitle: workout.title,
        action: 'creado' as const,
        actorName: params.actorName,
        actorRole: 'Nutricionista',
        summary: `Pauta no-clínica "${cap?.title || params.record.athleteName || 'Nutrición'}" integrada al Training Lab.`,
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
// SAFE OPERATIONAL ALLERGY & MENU BRIDGE FOR COMEDOR / GIRAS (ZERO CLINICAL DATA)
// ============================================================================
export interface Stage6AllergyOpsBrief {
  recordId: string;
  athleteName: string;
  allergiesDeclared: string;
  allergySeverity: string;
  foodDataSource: string;
  validatedByName: string;
  updatedAtISO: string;
}

export function extractSafeAllergyOpsBriefs(records: Stage6Record[]): Stage6AllergyOpsBrief[] {
  return records
    .filter(
      (r) =>
        (r.ax06Code === 'AX-06-004' ||
          r.ax06Code === 'AX-06-039' ||
          r.ax06Code === 'AX-06-086' ||
          r.privacyTier === 'operational_food_allergies') &&
        r.payload.visibleToKitchenOps !== false
    )
    .map((r) => ({
      recordId: r.id,
      athleteName: r.athleteName || 'Delegación / Plantel',
      allergiesDeclared: String(
        r.payload.allergiesDeclared ||
          r.payload.declaredAllergensInRecipe ||
          r.payload.kitchenMenuSummary ||
          'Ver declaración validada'
      ),
      allergySeverity: String(r.payload.allergySeverity || 'Operativa'),
      foodDataSource:
        r.foodDataSource || String(r.payload.foodDataSource || 'Declarada por atleta/tutor'),
      validatedByName:
        r.validatedByName || String(r.payload.validatedByName || 'Pendiente Nutricionista'),
      updatedAtISO: r.updatedAtISO,
    }));
}

// ============================================================================
// PERSISTENCE: LOCAL + SERVER API + FIRESTORE
// ============================================================================
export function stage6StorageKey(institutionId: string): string {
  return `athlonix_stage6_records_v1_${institutionId}`;
}

export function loadStage6LocalRecords(institutionId: string): Stage6Record[] {
  try {
    const raw = localStorage.getItem(stage6StorageKey(institutionId));
    if (raw) {
      const parsed = JSON.parse(raw) as Stage6Record[];
      if (Array.isArray(parsed)) {
        return parsed.filter((r) => r.institutionId === institutionId);
      }
    }
  } catch {
    // ignore storage read errors
  }
  return [];
}

export function saveStage6LocalRecords(institutionId: string, records: Stage6Record[]): void {
  try {
    const scoped = records.filter((r) => r.institutionId === institutionId);
    setCloudLocalItem(stage6StorageKey(institutionId), JSON.stringify(scoped));
    window.dispatchEvent(new CustomEvent('athlonix-stage6-updated', { detail: { institutionId } }));
  } catch {
    // ignore quota errors
  }
}

export function canSyncStage6ToFirestore(): boolean {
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

export async function upsertStage6RecordToFirestore(record: Stage6Record): Promise<void> {
  if (!canSyncStage6ToFirestore() || !auth.currentUser) return;
  const cleanId = record.id.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `institutions/${record.institutionId}/nutrition_records/${cleanId}`;
  const docRef = doc(db, 'institutions', record.institutionId, 'nutrition_records', cleanId);

  try {
    const existingSnap = await getDoc(docRef);
    const exists = existingSnap.exists();
    const existingData = existingSnap.data() as Record<string, unknown> | undefined;

    if (exists && existingData?.isLocked === true) {
      const correctionPatch = stripUndefinedDeep({
        corrections: (record.corrections || []).slice(0, 30),
        versionHistory: (record.versionHistory || []).slice(0, 20),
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
      ax06Code: record.ax06Code,
      categoryId: record.categoryId,
      sedeName: (record.sedeName || 'Sede Central').slice(0, 120),
      discipline: (record.discipline || 'General').slice(0, 120),
      athleteId: (record.athleteId || '').slice(0, 128),
      athleteName: (record.athleteName || '').slice(0, 140),
      status: record.status.slice(0, 64),
      privacyTier: record.privacyTier,
      protectionLevel: record.protectionLevel,
      ownerUid: exists ? String(existingData?.ownerUid || auth.currentUser.uid) : auth.currentUser.uid,
      treatingClinicianUid: record.treatingClinicianUid || auth.currentUser.uid,
      authorizedClinicianUids: (record.authorizedClinicianUids || []).slice(0, 10),
      isMinor: Boolean(record.isMinor),
      guardianVerified: Boolean(record.guardianVerified),
      guardianConsentVerified: Boolean(record.guardianConsentVerified),
      coordinatorApproved: Boolean(record.coordinatorApproved),
      foodDataSource: (record.foodDataSource || '').slice(0, 180),
      validatedByName: (record.validatedByName || '').slice(0, 140),
      isLocked: Boolean(record.isLocked),
      payload: record.payload || {},
      versionNumber: Number(record.versionNumber || 1),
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

export async function deleteStage6RecordFromFirestore(
  institutionId: string,
  recordId: string
): Promise<void> {
  if (!canSyncStage6ToFirestore()) return;
  const cleanId = recordId.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `institutions/${institutionId}/nutrition_records/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'institutions', institutionId, 'nutrition_records', cleanId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribeStage6RecordsFromFirestore(
  institutionId: string,
  onRecords: (records: Stage6Record[]) => void
): () => void {
  if (!canSyncStage6ToFirestore() || !institutionId) return () => {};
  const colRef = collection(db, 'institutions', institutionId, 'nutrition_records');
  const q = query(colRef, orderBy('updatedAt', 'desc'), limit(200));
  const path = `institutions/${institutionId}/nutrition_records`;

  return onSnapshot(
    q,
    (snap) => {
      const list: Stage6Record[] = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          const code = String(data.ax06Code || 'AX-06-001');
          const cap = getStage6Capability(code);
          if (!cap) return null;
          return {
            id: String(data.id || d.id),
            institutionId: String(data.institutionId || institutionId),
            ax06Code: code,
            categoryId: cap.categoryId,
            sedeName: typeof data.sedeName === 'string' ? data.sedeName : 'Sede Central',
            discipline: typeof data.discipline === 'string' ? data.discipline : 'General',
            athleteId: typeof data.athleteId === 'string' ? data.athleteId : undefined,
            athleteName: typeof data.athleteName === 'string' ? data.athleteName : undefined,
            status: String(data.status || cap.workflowStates[0]),
            privacyTier: cap.privacyTier,
            protectionLevel: cap.protectionLevel,
            isMinor: Boolean(data.isMinor),
            guardianVerified: Boolean(data.guardianVerified),
            guardianConsentVerified: Boolean(data.guardianConsentVerified),
            coordinatorApproved: Boolean(data.coordinatorApproved),
            treatingClinicianUid:
              typeof data.treatingClinicianUid === 'string' ? data.treatingClinicianUid : undefined,
            authorizedClinicianUids: Array.isArray(data.authorizedClinicianUids)
              ? data.authorizedClinicianUids.map(String)
              : [],
            foodDataSource: typeof data.foodDataSource === 'string' ? data.foodDataSource : undefined,
            validatedByName: typeof data.validatedByName === 'string' ? data.validatedByName : undefined,
            isLocked: Boolean(data.isLocked),
            payload:
              data.payload && typeof data.payload === 'object'
                ? (data.payload as Record<string, unknown>)
                : {},
            versionNumber: Number(data.versionNumber || 1),
            versionHistory: Array.isArray(data.versionHistory)
              ? (data.versionHistory as Stage6NutritionVersionEntry[])
              : [],
            corrections: Array.isArray(data.corrections)
              ? (data.corrections as Stage6NutritionCorrectionEntry[])
              : [],
            accessLogs: Array.isArray(data.accessLogs)
              ? (data.accessLogs as Stage6AccessLogEntry[])
              : [],
            history: Array.isArray(data.history)
              ? (data.history as Stage6HistoryEntry[])
              : [],
            createdByUid: String(data.ownerUid || ''),
            createdByName: String(data.validatedByName || 'Nutrición Institucional'),
            createdByRole: 'Nutricionista',
            createdAtISO: new Date().toISOString(),
            updatedAtISO: new Date().toISOString(),
          } as Stage6Record;
        })
        .filter((x): x is Stage6Record => Boolean(x));
      onRecords(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

// ============================================================================
// SERVER API HELPERS (/api/stage6/*)
// ============================================================================
export async function fetchStage6ServerRecords(params: {
  institutionId: string;
  actorUid: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  categoryId?: string;
  ax06Code?: string;
}): Promise<Stage6Record[] | null> {
  try {
    const qs = new URLSearchParams({
      institutionId: params.institutionId,
      actorUid: params.actorUid,
      actorRole: params.actorRole,
    });
    if (params.actorAx02RoleCode) qs.set('actorAx02RoleCode', params.actorAx02RoleCode);
    if (params.categoryId) qs.set('categoryId', params.categoryId);
    if (params.ax06Code) qs.set('ax06Code', params.ax06Code);

    const resp = await fetch(`/api/stage6/records?${qs.toString()}`);
    if (!resp.ok) return null;
    const data = (await resp.json()) as { records?: Stage6Record[] };
    return Array.isArray(data.records) ? data.records : null;
  } catch {
    return null;
  }
}

export async function saveStage6ServerRecord(params: {
  record: Stage6Record;
  actorUid: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage6Record; error?: string }> {
  try {
    const resp = await fetch('/api/stage6/records', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = (await resp.json()) as { record?: Stage6Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'Error validando registro en el servidor.' };
    }
    return { ok: true, record: data.record || params.record };
  } catch {
    return { ok: true, record: params.record };
  }
}

export async function lockStage6RecordOnServer(params: {
  recordId: string;
  institutionId: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage6Record; error?: string }> {
  try {
    const resp = await fetch(`/api/stage6/records/${encodeURIComponent(params.recordId)}/lock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = (await resp.json()) as { record?: Stage6Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo bloquear la historia nutricional.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true };
  }
}

export async function appendStage6CorrectionOnServer(params: {
  recordId: string;
  institutionId: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  reason: string;
  correctionText: string;
}): Promise<{ ok: boolean; record?: Stage6Record; error?: string }> {
  try {
    const resp = await fetch(
      `/api/stage6/records/${encodeURIComponent(params.recordId)}/corrections`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      }
    );
    const data = (await resp.json()) as { record?: Stage6Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo registrar la enmienda nutricional.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true };
  }
}

export async function executeStage6BulkServer(params: {
  institutionId: string;
  ax06Code: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  idempotencyKey: string;
  rows: Stage6BatchRowInput[];
}): Promise<{
  ok: boolean;
  createdCount: number;
  skippedDuplicate: boolean;
  errorCount: number;
  records: Stage6Record[];
  errors: Array<{ rowNumber: number; error: string }>;
}> {
  try {
    const resp = await fetch('/api/stage6/records/bulk', {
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
      errors: [{ rowNumber: 0, error: 'Sin conexión con el servidor Stage 6.' }],
    };
  }
}

// ============================================================================
// DATA-MINIMIZED EXPORTERS (AX-06-020 / AX-06-098)
// ============================================================================
export function exportStage6MinimizedCSV(
  institutionName: string,
  records: Stage6Record[],
  viewer: { uid: string; institutionId: string; role: SportProRole | string; ax02Code?: string }
): void {
  const rows = buildMinimizedNutritionExportPure(records, viewer);
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const headers = [
    'Código',
    'Área',
    'Título',
    'Sede',
    'Disciplina',
    'Iniciales',
    'DNI Enmascarado',
    'Estado',
    'Fuente Declarada',
    'Validado Por',
    'Síntesis Calculada (Orientativa)',
    'Fecha',
  ];
  const lines = [
    headers.map(esc).join(','),
    ...rows.map((r) =>
      [
        r.ax06Code,
        r.categoria,
        r.titulo,
        r.sede,
        r.disciplina,
        r.deportistaIniciales,
        r.dniEnmascarado,
        r.estado,
        r.fuenteDatos,
        r.validadoPor,
        r.resumenCalculado,
        r.fechaActualizacion,
      ]
        .map(esc)
        .join(',')
    ),
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ATHLONIX_Etapa6_Nutricion_Minimizado_${institutionName.replace(/\s+/g, '_')}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportStage6MinimizedPDF(
  institutionName: string,
  records: Stage6Record[],
  viewer: { uid: string; institutionId: string; role: SportProRole | string; ax02Code?: string }
): void {
  const rows = buildMinimizedNutritionExportPure(records, viewer);
  const docPdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  docPdf.setFontSize(14);
  docPdf.text(`ATHLONIX · Etapa 6 Nutrición & Antropometría — Reporte Minimizado (${institutionName})`, 14, 14);
  docPdf.setFontSize(8);
  docPdf.text(
    `Datos Minimizados · Registros: ${rows.length} · Catálogo: ${ATHLONIX_STAGE6_CAPABILITIES.length} funciones · ${rows[0]?.avisoNoDiagnostico || 'Estimación orientativa no diagnóstica'}`,
    14,
    20,
    { maxWidth: 265 }
  );

  autoTable(docPdf, {
    startY: 28,
    head: [['Código', 'Área', 'Título', 'Iniciales', 'DNI', 'Estado', 'Fuente', 'Validado Por', 'Resumen']],
    body: rows.map((r) => [
      r.ax06Code,
      r.categoria,
      r.titulo,
      r.deportistaIniciales,
      r.dniEnmascarado,
      r.estado,
      r.fuenteDatos,
      r.validadoPor,
      r.resumenCalculado,
    ]),
    styles: { fontSize: 7.5 },
    headStyles: { fillColor: [14, 165, 233] },
  });

  docPdf.save(`ATHLONIX_Etapa6_Nutricion_Minimizado_${institutionName.replace(/\s+/g, '_')}.pdf`);
}
