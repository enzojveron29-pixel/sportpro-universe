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
  ATHLONIX_STAGE4_CAPABILITIES,
  getStage4Capability,
} from '../data/athlonixStage4Catalog';
import type { SportProRole } from '../types/sportpro';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  computeStage4DerivedMetricsPure,
  type Stage4BatchRowInput,
  type Stage4HistoryEntry,
  type Stage4Record,
} from './athlonixStage4Pure';
import {
  DailyWorkoutLab,
  LabWorkoutBlock,
  loadTrainingLabStore,
  saveTrainingLabStore,
} from './trainingLabUtils';
import { loadSharedExercises } from './planningUtils';

export * from './athlonixStage4Pure';

// ============================================================================
// INTEGRATION BRIDGE: PUSH STAGE 4 S&C BLOCK INTO TRAINING LAB (ENTRENAMIENTOS)
// ============================================================================
export function pushStage4BlockToTrainingLab(params: {
  institutionId: string;
  institutionName: string;
  record: Stage4Record;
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
  const cap = getStage4Capability(params.record.ax04Code);
  const derived = cap ? computeStage4DerivedMetricsPure(cap, params.record.payload) : null;
  const nowISO = new Date().toISOString();
  const workoutId = `ses_ax04_${params.record.id.slice(-10)}_${Date.now().toString().slice(-4)}`;

  const blockColor =
    params.record.categoryId === '4.1' || params.record.categoryId === '4.8'
      ? '#C83246'
      : params.record.categoryId === '4.2'
      ? '#3B7DDD'
      : params.record.categoryId === '4.3'
      ? '#B63A4E'
      : params.record.categoryId === '4.5'
      ? '#2B8499'
      : '#735EC2';

  const block: LabWorkoutBlock = {
    id: `${workoutId}_blk_1`,
    name: `${cap?.title || cap?.categoryName || 'Prep. Física'}`,
    color: blockColor,
    order: 0,
    durationMin: 25,
    description: `${params.record.title}${derived ? ` · ${derived.headline}` : ''}`,
    objective: cap?.description || 'Estímulo de preparación física individualizada.',
    intensityLabel: derived?.severity === 'alert' ? 'Baja' : 'Alta',
    isCollapsed: false,
    groupMode: 'normal',
  };

  const dayNames: DailyWorkoutLab['dayLabel'][] = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const dayLabel = dayNames[new Date().getDay()] || 'Lun';

  const workout: DailyWorkoutLab = {
    id: workoutId,
    code: `PF-${params.record.ax04Code.slice(-3)}`,
    title: `${params.record.title}`,
    sport: params.record.discipline || 'Multi-deporte',
    institutionId: params.institutionId,
    institutionName: params.institutionName,
    teamName: params.record.categoryName || 'Plantel General',
    categoryId: 'cat_custom',
    categoryName: params.record.categoryName || 'Plantel General',
    division: params.record.categoryName || 'General',
    groupName: params.record.personName || 'Plantel',
    dateISO: nowISO.slice(0, 10),
    dayLabel,
    mdTag: 'MD-3',
    startTime: '09:30',
    endTime: '10:30',
    estimatedDurationMin: 45,
    venue: params.record.sedeName || 'Sala / Campo PF',
    headCoach: params.actorName,
    fitnessCoach: params.actorName,
    participantCount: 1,
    level: 'Intermedio',
    mainObjective: cap?.title || params.record.title,
    secondaryObjectives: [params.record.ax04Code],
    expectedIntensity: 'Alta',
    targetRpe: 7,
    loadAu: 315,
    modality: 'Presencial',
    customTags: ['AX-04', params.record.ax04Code, 'Prep. Física'],
    generalObservations:
      Object.entries(params.record.payload)
        .filter(([k]) => k !== 'clinicalPrivateNotes')
        .map(([k, v]) => `${k}: ${String(v)}`)
        .join(' | ')
        .slice(0, 600),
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
        id: `hist_lab_${Date.now()}`,
        workoutId: workout.id,
        workoutTitle: workout.title,
        action: 'creado' as const,
        actorName: params.actorName,
        actorRole: 'Preparador Físico',
        summary: `Bloque "${cap?.title || params.record.title}" integrado al Training Lab.`,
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
export function stage4StorageKey(institutionId: string): string {
  return `athlonix_stage4_records_v1_${institutionId}`;
}

export function loadStage4LocalRecords(institutionId: string): Stage4Record[] {
  try {
    const raw = localStorage.getItem(stage4StorageKey(institutionId));
    if (raw) {
      const parsed = JSON.parse(raw) as Stage4Record[];
      if (Array.isArray(parsed)) {
        return parsed.filter((r) => r.institutionId === institutionId);
      }
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

export function saveStage4LocalRecords(institutionId: string, records: Stage4Record[]): void {
  try {
    const scoped = records.filter((r) => r.institutionId === institutionId);
    setCloudLocalItem(stage4StorageKey(institutionId), JSON.stringify(scoped));
    window.dispatchEvent(new CustomEvent('athlonix-stage4-updated', { detail: { institutionId } }));
  } catch {
    // ignore quota errors
  }
}

export function canSyncStage4ToFirestore(): boolean {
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

export async function upsertStage4RecordToFirestore(record: Stage4Record): Promise<void> {
  if (!canSyncStage4ToFirestore() || !auth.currentUser) return;
  const cleanId = record.id.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `institutions/${record.institutionId}/physical_conditioning_records/${cleanId}`;
  const docRef = doc(db, 'institutions', record.institutionId, 'physical_conditioning_records', cleanId);

  try {
    const existingSnap = await getDoc(docRef);
    const exists = existingSnap.exists();
    const safePayload: Record<string, string | number | boolean> = {};
    for (const [k, v] of Object.entries(record.payload || {})) {
      if (k !== 'clinicalPrivateNotes') {
        safePayload[k] = v;
      }
    }

    const baseBody = stripUndefinedDeep({
      id: cleanId,
      institutionId: record.institutionId,
      ax04Code: record.ax04Code,
      categoryId: record.categoryId,
      title: record.title.slice(0, 200),
      status: record.status.slice(0, 64),
      privacyTier: record.privacyTier,
      clinicalRestrictionMode: record.clinicalRestrictionMode,
      ownerUid: exists ? String(existingSnap.data()?.ownerUid || auth.currentUser.uid) : auth.currentUser.uid,
      linkedUserId: record.linkedUserId || '',
      guardianUids: record.guardianUids.slice(0, 10),
      isMinorSubject: record.isMinorSubject,
      guardianConsentVerified: record.guardianConsentVerified,
      coordinatorApproved: record.coordinatorApproved,
      functionalRestrictionsSummary: (record.functionalRestrictionsSummary || '').slice(0, 600),
      payload: safePayload,
      history: record.history.slice(0, 20),
      updatedAt: serverTimestamp(),
      ...(exists ? {} : { createdAt: serverTimestamp() }),
    });

    await setDoc(docRef, baseBody, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteStage4RecordFromFirestore(
  institutionId: string,
  recordId: string
): Promise<void> {
  if (!canSyncStage4ToFirestore()) return;
  const cleanId = recordId.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `institutions/${institutionId}/physical_conditioning_records/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'institutions', institutionId, 'physical_conditioning_records', cleanId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribeStage4RecordsFromFirestore(
  institutionId: string,
  onRecords: (records: Stage4Record[]) => void
): () => void {
  if (!canSyncStage4ToFirestore() || !institutionId) return () => {};
  const colRef = collection(db, 'institutions', institutionId, 'physical_conditioning_records');
  const q = query(colRef, orderBy('updatedAt', 'desc'), limit(200));
  const path = `institutions/${institutionId}/physical_conditioning_records`;

  return onSnapshot(
    q,
    (snap) => {
      const list: Stage4Record[] = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          const code = String(data.ax04Code || 'AX-04-001');
          const cap = getStage4Capability(code);
          if (!cap) return null;
          return {
            id: String(data.id || d.id),
            institutionId: String(data.institutionId || institutionId),
            ax04Code: code,
            categoryId: cap.categoryId,
            title: String(data.title || cap.title),
            status: String(data.status || cap.workflowStates[0]),
            privacyTier: cap.privacyTier,
            clinicalRestrictionMode: cap.clinicalRestrictionMode,
            guardianUids: Array.isArray(data.guardianUids) ? data.guardianUids.map(String) : [],
            isMinorSubject: Boolean(data.isMinorSubject),
            guardianConsentVerified: Boolean(data.guardianConsentVerified),
            coordinatorApproved: Boolean(data.coordinatorApproved),
            linkedUserId: typeof data.linkedUserId === 'string' ? data.linkedUserId : undefined,
            functionalRestrictionsSummary:
              typeof data.functionalRestrictionsSummary === 'string'
                ? data.functionalRestrictionsSummary
                : undefined,
            responsibleUid: String(data.ownerUid || ''),
            responsibleName: 'Staff PF Institucional',
            responsibleRole: 'Preparador Físico',
            ownerUid: String(data.ownerUid || ''),
            payload:
              data.payload && typeof data.payload === 'object'
                ? (data.payload as Record<string, string | number | boolean>)
                : {},
            history: Array.isArray(data.history)
              ? (data.history as Stage4HistoryEntry[])
              : [],
            createdAtISO: new Date().toISOString(),
            updatedAtISO: new Date().toISOString(),
          } as Stage4Record;
        })
        .filter((x): x is Stage4Record => Boolean(x));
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
export async function fetchStage4ServerRecords(params: {
  institutionId: string;
  actorUid: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  categoryId?: string;
  ax04Code?: string;
}): Promise<Stage4Record[] | null> {
  try {
    const qs = new URLSearchParams({
      institutionId: params.institutionId,
      actorUid: params.actorUid,
      actorRole: params.actorRole,
    });
    if (params.actorAx02RoleCode) qs.set('actorAx02RoleCode', params.actorAx02RoleCode);
    if (params.categoryId) qs.set('categoryId', params.categoryId);
    if (params.ax04Code) qs.set('ax04Code', params.ax04Code);

    const resp = await fetch(`/api/stage4/records?${qs.toString()}`);
    if (!resp.ok) return null;
    const data = (await resp.json()) as { records?: Stage4Record[] };
    return Array.isArray(data.records) ? data.records : null;
  } catch {
    return null;
  }
}

export async function saveStage4ServerRecord(params: {
  record: Stage4Record;
  actorUid: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage4Record; error?: string }> {
  try {
    const resp = await fetch('/api/stage4/records', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        record: params.record,
        actorUid: params.actorUid,
        actorRole: params.actorRole,
        actorAx02RoleCode: params.actorAx02RoleCode,
      }),
    });
    const data = (await resp.json()) as { record?: Stage4Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'Error validando registro en el servidor.' };
    }
    return { ok: true, record: data.record || params.record };
  } catch {
    return { ok: true, record: params.record };
  }
}

export async function executeStage4BulkServer(params: {
  institutionId: string;
  ax04Code: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  idempotencyKey: string;
  rows: Stage4BatchRowInput[];
}): Promise<{
  ok: boolean;
  createdCount: number;
  skippedDuplicate: boolean;
  errorCount: number;
  records: Stage4Record[];
  errors: Array<{ rowNumber: number; error: string }>;
}> {
  try {
    const resp = await fetch('/api/stage4/records/bulk', {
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
      errors: [{ rowNumber: 0, error: 'Sin conexión con el servidor Stage 4.' }],
    };
  }
}

// ============================================================================
// EXPORTERS (CSV & PDF)
// ============================================================================
export function exportStage4CSV(institutionName: string, records: Stage4Record[]): void {
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const headers = [
    'Código',
    'Área',
    'Título',
    'Estado',
    'Categoría/Grupo',
    'Deportista/Socio',
    'Cálculo / Resultado',
    'Responsable',
    'Actualizado',
  ];
  const lines = [
    headers.map(esc).join(','),
    ...records.map((r) => {
      const cap = getStage4Capability(r.ax04Code);
      const calc = cap ? computeStage4DerivedMetricsPure(cap, r.payload) : null;
      return [
        r.ax04Code,
        r.categoryId,
        r.title,
        r.status,
        r.categoryName || 'General',
        r.personName || '-',
        calc?.headline || '-',
        `${r.responsibleName} (${r.responsibleRole})`,
        r.updatedAtISO.slice(0, 10),
      ]
        .map(esc)
        .join(',');
    }),
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ATHLONIX_Etapa4_PF_${institutionName.replace(/\s+/g, '_')}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportStage4PDF(institutionName: string, records: Stage4Record[]): void {
  const docPdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  docPdf.setFontSize(14);
  docPdf.text(`ATHLONIX · Etapa 4 Preparación Física (${institutionName})`, 14, 14);
  docPdf.setFontSize(9);
  docPdf.text(
    `Registros exportados: ${records.length} · Catálogo completo: ${ATHLONIX_STAGE4_CAPABILITIES.length} capacidades · Generado: ${new Date().toLocaleDateString('es-AR')}`,
    14,
    20
  );

  autoTable(docPdf, {
    startY: 25,
    head: [['Código', 'Área', 'Título', 'Estado', 'Categoría', 'Deportista', 'Indicador Calculado', 'Fecha']],
    body: records.map((r) => {
      const cap = getStage4Capability(r.ax04Code);
      const calc = cap ? computeStage4DerivedMetricsPure(cap, r.payload) : null;
      return [
        r.ax04Code,
        r.categoryId,
        r.title,
        r.status,
        r.categoryName || 'General',
        r.personName || '-',
        calc?.headline || '-',
        r.updatedAtISO.slice(0, 10),
      ];
    }),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [217, 20, 47] },
  });

  docPdf.save(`ATHLONIX_Etapa4_PF_${institutionName.replace(/\s+/g, '_')}.pdf`);
}
