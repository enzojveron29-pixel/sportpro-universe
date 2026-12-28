import { setCloudLocalItem } from './cloudLocalWrite';
import ExcelJS from 'exceljs';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  DEFAULT_EXERCISE_LEVELS,
  EXERCISE_BLOCK_TYPES,
  ExerciseBlockType,
  ExerciseCatalogItem,
  ExerciseDifficulty,
  ExerciseRecommendedParams,
  ExerciseScope,
  ExerciseType,
  SessionExerciseSlot,
  normalizeExerciseItem,
} from './planningUtils';

export interface ExerciseCategoryRecord {
  id: string;
  institutionId: string;
  name: string;
  color: string;
  description: string;
  scope: ExerciseScope;
  status: 'active' | 'archived';
  createdAtISO: string;
}

export interface ExerciseTagRecord {
  id: string;
  institutionId: string;
  name: string;
  color: string;
  description: string;
  status: 'active' | 'archived';
  createdAtISO: string;
}

export interface ExerciseVariantLink {
  id: string;
  institutionId: string;
  parentExerciseId: string;
  variantExerciseId: string;
  relationLabel: string;
  notes: string;
  createdAtISO: string;
}

export interface ExerciseProgressionNode {
  id: string;
  institutionId: string;
  exerciseId: string;
  level: string;
  branchName: string;
  previousExerciseIds: string[];
  nextExerciseIds: string[];
  requirements: string;
  objective: string;
  observations: string;
  recommendedParams?: ExerciseRecommendedParams;
  mediaAssetIds: string[];
  updatedAtISO: string;
}

export interface ExerciseCollectionRecord {
  id: string;
  institutionId: string;
  name: string;
  description: string;
  scope: 'personal' | 'institutional';
  color: string;
  exerciseIds: string[];
  ownerUid: string;
  ownerName: string;
  createdAtISO: string;
  updatedAtISO: string;
}

export interface ExerciseFavoriteRecord {
  id: string;
  institutionId: string;
  exerciseId: string;
  ownerUid: string;
  createdAtISO: string;
}

export interface ExerciseHistoryEntry {
  id: string;
  institutionId: string;
  exerciseId: string;
  exerciseName: string;
  action: 'creado' | 'editado' | 'duplicado' | 'eliminado' | 'importado' | 'progresion' | 'variante' | 'ia_aplicada' | 'multimedia';
  actorName: string;
  actorRole: string;
  summary: string;
  createdAtISO: string;
}

export interface ExercisePermissionPolicy {
  role: string;
  canViewGlobal: boolean;
  canManageGlobal: boolean;
  canViewInstitutional: boolean;
  canManageInstitutional: boolean;
  canManagePersonal: boolean;
  canImportBulk: boolean;
  canUseAI: boolean;
  canDelete: boolean;
}

export interface ExerciseLibraryProStore {
  categories: ExerciseCategoryRecord[];
  tags: ExerciseTagRecord[];
  variants: ExerciseVariantLink[];
  progressions: ExerciseProgressionNode[];
  progressionLevels: string[];
  collections: ExerciseCollectionRecord[];
  favorites: ExerciseFavoriteRecord[];
  history: ExerciseHistoryEntry[];
  rbacMatrix: ExercisePermissionPolicy[];
}

export interface ExerciseRoleCapabilities {
  canViewGlobal: boolean;
  canManageGlobal: boolean;
  canViewInstitutional: boolean;
  canManageInstitutional: boolean;
  canManagePersonal: boolean;
  canImportBulk: boolean;
  canUseAI: boolean;
  canDelete: boolean;
  isAthleteViewOnly: boolean;
}

export function buildDefaultExerciseRbacMatrix(): ExercisePermissionPolicy[] {
  return [
    {
      role: 'Superadmin',
      canViewGlobal: true,
      canManageGlobal: true,
      canViewInstitutional: true,
      canManageInstitutional: true,
      canManagePersonal: true,
      canImportBulk: true,
      canUseAI: true,
      canDelete: true,
    },
    {
      role: 'Presidente / Administrador / Dueño',
      canViewGlobal: true,
      canManageGlobal: false,
      canViewInstitutional: true,
      canManageInstitutional: true,
      canManagePersonal: true,
      canImportBulk: true,
      canUseAI: true,
      canDelete: true,
    },
    {
      role: 'DT / Entrenador / Preparador Físico / PF',
      canViewGlobal: true,
      canManageGlobal: false,
      canViewInstitutional: true,
      canManageInstitutional: true,
      canManagePersonal: true,
      canImportBulk: true,
      canUseAI: true,
      canDelete: true,
    },
    {
      role: 'Profesor / Fisioterapeuta / Nutricionista',
      canViewGlobal: true,
      canManageGlobal: false,
      canViewInstitutional: true,
      canManageInstitutional: true,
      canManagePersonal: true,
      canImportBulk: false,
      canUseAI: true,
      canDelete: false,
    },
    {
      role: 'Deportista / Alumno / Cliente',
      canViewGlobal: true,
      canManageGlobal: false,
      canViewInstitutional: true,
      canManageInstitutional: false,
      canManagePersonal: false,
      canImportBulk: false,
      canUseAI: false,
      canDelete: false,
    },
  ];
}

export function getExercisePermissionsForRole(
  role?: string | null,
  canEditContent = true
): ExerciseRoleCapabilities {
  if (!canEditContent) {
    return {
      canViewGlobal: true,
      canManageGlobal: false,
      canViewInstitutional: true,
      canManageInstitutional: false,
      canManagePersonal: false,
      canImportBulk: false,
      canUseAI: false,
      canDelete: false,
      isAthleteViewOnly: true,
    };
  }
  const r = (role || '').trim();
  if (r === 'Superadmin') {
    return {
      canViewGlobal: true,
      canManageGlobal: true,
      canViewInstitutional: true,
      canManageInstitutional: true,
      canManagePersonal: true,
      canImportBulk: true,
      canUseAI: true,
      canDelete: true,
      isAthleteViewOnly: false,
    };
  }
  const staffRoles = [
    'Presidente',
    'Administrador',
    'Dueño de Gimnasio',
    'Director Técnico (DT)',
    'Entrenador',
    'Preparador Físico',
    'Profesor',
    'Fisioterapeuta',
    'Nutricionista',
  ];
  if (staffRoles.includes(r)) {
    return {
      canViewGlobal: true,
      canManageGlobal: false,
      canViewInstitutional: true,
      canManageInstitutional: true,
      canManagePersonal: true,
      canImportBulk: true,
      canUseAI: true,
      canDelete: true,
      isAthleteViewOnly: false,
    };
  }
  return {
    canViewGlobal: true,
    canManageGlobal: false,
    canViewInstitutional: true,
    canManageInstitutional: false,
    canManagePersonal: false,
    canImportBulk: false,
    canUseAI: false,
    canDelete: false,
    isAthleteViewOnly: true,
  };
}

function sanitizeDocId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
}

function stripUndefinedDeep<T>(val: T): T {
  if (Array.isArray(val)) return val.map(stripUndefinedDeep) as unknown as T;
  if (val && typeof val === 'object') {
    const proto = Object.getPrototypeOf(val);
    if (proto !== Object.prototype && proto !== null) {
      return val;
    }
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) out[k] = stripUndefinedDeep(v);
    }
    return out as T;
  }
  return val;
}

export function buildSeedExerciseLibraryProStore(
  _institutionId: string,
  _exercises: ExerciseCatalogItem[]
): ExerciseLibraryProStore {
  return {
    categories: [],
    tags: [],
    variants: [],
    progressions: [],
    progressionLevels: [...DEFAULT_EXERCISE_LEVELS],
    collections: [],
    favorites: [],
    history: [],
    rbacMatrix: buildDefaultExerciseRbacMatrix(),
  };
}

export function loadExerciseLibraryProStore(
  institutionId: string,
  exercises: ExerciseCatalogItem[]
): ExerciseLibraryProStore {
  const key = `sportpro_exercise_pro_v1_${institutionId}`;
  const empty = buildSeedExerciseLibraryProStore(institutionId, exercises);
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ExerciseLibraryProStore>;
      return {
        categories: Array.isArray(parsed.categories) ? parsed.categories : [],
        tags: Array.isArray(parsed.tags) ? parsed.tags : [],
        variants: Array.isArray(parsed.variants) ? parsed.variants : [],
        progressions: Array.isArray(parsed.progressions) ? parsed.progressions : [],
        progressionLevels: Array.isArray(parsed.progressionLevels) && parsed.progressionLevels.length > 0 ? parsed.progressionLevels : empty.progressionLevels,
        collections: Array.isArray(parsed.collections) ? parsed.collections : [],
        favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
        history: Array.isArray(parsed.history) ? parsed.history : [],
        rbacMatrix: Array.isArray(parsed.rbacMatrix) && parsed.rbacMatrix.length > 0 ? parsed.rbacMatrix : empty.rbacMatrix,
      };
    }
  } catch {
    // fallback to empty
  }
  return empty;
}

export function saveExerciseLibraryProStore(
  institutionId: string,
  store: ExerciseLibraryProStore
): void {
  const key = `sportpro_exercise_pro_v1_${institutionId}`;
  try {
    setCloudLocalItem(key, JSON.stringify(store));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('sportpro-exercise-pro-updated'));
    }
  } catch {
    // ignore quota errors
  }
}

export function buildImmutableSessionSlotFromExercise(
  ex: ExerciseCatalogItem,
  targetBlockId: string,
  order: number,
  fallbackObjective: string
): SessionExerciseSlot {
  const normalized = normalizeExerciseItem(ex);
  const rp = normalized.recommendedParams;
  return {
    id: `slot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    exerciseId: normalized.id,
    exerciseName: normalized.name,
    blockType: normalized.blockType,
    blockId: targetBlockId,
    order,
    exerciseType: normalized.exerciseType,
    setsReps: rp?.reps || normalized.targetMetric,
    sets: rp?.sets ?? 4,
    reps: rp?.reps || normalized.targetMetric,
    loadKg: undefined,
    restBetweenSetsSec: 90,
    restBetweenExercisesSec: 120,
    durationMin: normalized.defaultDurationMin,
    intensityRpe: rp?.rpe ?? normalized.defaultRpe,
    intensityLabel:
      rp?.intensity ||
      (normalized.defaultRpe >= 8 ? 'Alta' : normalized.defaultRpe >= 5 ? 'Media' : 'Baja'),
    rir: rp?.rir,
    tempo: rp?.tempo,
    frequencyLabel: rp?.frequency,
    specificObjective: normalized.primaryObjective || normalized.objectives?.[0] || fallbackObjective,
    technicalCues: normalized.technicalRecommendations || normalized.instructions,
    variantLabel: normalized.variants?.[0],
    progressionLabel: normalized.progressionLevel || normalized.progressionLabel,
    groupMode: 'normal',
    mediaAssetIds: normalized.mediaAssetIds ? [...normalized.mediaAssetIds] : undefined,
    librarySnapshot: {
      code: normalized.code,
      name: normalized.name,
      nameEn: normalized.nameEn,
      discipline: normalized.discipline,
      muscleGroup: normalized.muscleGroup,
      equipment: normalized.equipment,
      imageUrl: normalized.imageUrl,
      gifUrl: normalized.gifUrl,
      videoUrl: normalized.videoUrl,
      technicalCues: normalized.technicalRecommendations || normalized.instructions,
      variantLabel: normalized.variants?.[0],
      progressionLevel: normalized.progressionLevel,
      capturedAtISO: new Date().toISOString(),
    },
    notes: normalized.instructions,
  };
}

// ---------- Firebase Multi-Collection Sync Helpers ----------

export async function syncExerciseToFirestore(
  institutionId: string,
  exercise: ExerciseCatalogItem
): Promise<void> {
  if (!auth.currentUser?.uid || !auth.currentUser?.emailVerified) return;
  const normalized = normalizeExerciseItem(exercise);
  const cleanId = sanitizeDocId(normalized.id);
  const scope: ExerciseScope = normalized.scope || 'institutional';
  const payload = stripUndefinedDeep({
    ...normalized,
    institutionId,
    ownerUid: normalized.ownerUid || auth.currentUser.uid,
  });

  if (scope === 'global') {
    const path = `global_exercises/${cleanId}`;
    const ref = doc(db, 'global_exercises', cleanId);
    try {
      const existingSnap = await getDoc(ref);
      if (existingSnap.exists()) {
        await updateDoc(ref, {
          code: normalized.code.slice(0, 40),
          name: normalized.name.slice(0, 180),
          status: normalized.status || 'publicado',
          permissions: normalized.permissions || { scope: 'global' },
          payload,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          id: cleanId,
          institutionId,
          ownerUid: auth.currentUser.uid,
          code: normalized.code.slice(0, 40),
          name: normalized.name.slice(0, 180),
          scope: 'global',
          status: normalized.status || 'publicado',
          permissions: normalized.permissions || { scope: 'global' },
          payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
    return;
  }

  const path = `institutions/${institutionId}/exercises/${cleanId}`;
  const ref = doc(db, 'institutions', institutionId, 'exercises', cleanId);
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        code: normalized.code.slice(0, 40),
        name: normalized.name.slice(0, 180),
        scope,
        status: normalized.status || 'publicado',
        permissions: normalized.permissions || { scope },
        payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: cleanId,
        institutionId,
        ownerUid: auth.currentUser.uid,
        code: normalized.code.slice(0, 40),
        name: normalized.name.slice(0, 180),
        scope,
        status: normalized.status || 'publicado',
        permissions: normalized.permissions || { scope },
        payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteExerciseFromFirestore(
  institutionId: string,
  exercise: ExerciseCatalogItem
): Promise<void> {
  if (!auth.currentUser?.uid || !auth.currentUser?.emailVerified) return;
  const cleanId = sanitizeDocId(exercise.id);
  if (exercise.scope === 'global') {
    const path = `global_exercises/${cleanId}`;
    try {
      await deleteDoc(doc(db, 'global_exercises', cleanId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
    return;
  }
  const path = `institutions/${institutionId}/exercises/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'institutions', institutionId, 'exercises', cleanId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function syncExerciseSubcollectionDoc(
  institutionId: string,
  collectionName:
    | 'exerciseCategories'
    | 'exerciseTags'
    | 'exerciseVariants'
    | 'exerciseProgressions'
    | 'exerciseCollections'
    | 'exerciseFavorites'
    | 'exerciseHistory',
  docId: string,
  data: Record<string, unknown>
): Promise<void> {
  if (!auth.currentUser?.uid || !auth.currentUser?.emailVerified) return;
  const cleanId = sanitizeDocId(docId);
  const path = `institutions/${institutionId}/${collectionName}/${cleanId}`;
  try {
    const cleanPayload = stripUndefinedDeep(data);
    const ref = doc(db, 'institutions', institutionId, collectionName, cleanId);

    if (collectionName === 'exerciseCategories' || collectionName === 'exerciseTags') {
      const existingSnap = await getDoc(ref);
      const mutable = {
        name: String(cleanPayload.name || 'Item').slice(0, 100),
        color: String(cleanPayload.color || '#C83246').slice(0, 24),
        description: String(cleanPayload.description || '').slice(0, 300),
        status: cleanPayload.status === 'archived' ? 'archived' : 'active',
        permissions: { scope: 'institutional' },
        updatedAt: serverTimestamp(),
      };
      if (existingSnap.exists()) {
        await updateDoc(ref, mutable);
      } else {
        await setDoc(ref, {
          id: cleanId,
          institutionId,
          ownerUid: auth.currentUser.uid,
          ...mutable,
          createdAt: serverTimestamp(),
        });
      }
      return;
    }

    if (collectionName === 'exerciseHistory') {
      await setDoc(ref, {
        id: cleanId,
        institutionId,
        ownerUid: auth.currentUser.uid,
        exerciseId: sanitizeDocId(String(cleanPayload.exerciseId || 'library')),
        action: String(cleanPayload.action || 'editado').slice(0, 80),
        summary: String(cleanPayload.summary || 'Actualización').slice(0, 400),
        status: 'logged',
        permissions: { scope: 'institutional' },
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return;
    }

    const existingSnap = await getDoc(ref);
    const mutable = {
      status: String(cleanPayload.status || 'active').slice(0, 40),
      permissions: { scope: String(cleanPayload.scope || 'institutional') },
      payload: cleanPayload,
      updatedAt: serverTimestamp(),
    };
    if (existingSnap.exists()) {
      await updateDoc(ref, mutable);
    } else {
      await setDoc(ref, {
        id: cleanId,
        institutionId,
        ownerUid: auth.currentUser.uid,
        ...mutable,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchRemoteExercisesForInstitution(
  institutionId: string
): Promise<ExerciseCatalogItem[]> {
  if (!auth.currentUser?.uid || !auth.currentUser?.emailVerified) return [];
  const merged: ExerciseCatalogItem[] = [];

  try {
    const instPath = `institutions/${institutionId}/exercises`;
    try {
      const qShared = query(
        collection(db, 'institutions', institutionId, 'exercises'),
        where('institutionId', '==', institutionId),
        where('scope', 'in', ['institutional', 'global']),
        limit(150)
      );
      const qPersonal = query(
        collection(db, 'institutions', institutionId, 'exercises'),
        where('institutionId', '==', institutionId),
        where('ownerUid', '==', auth.currentUser.uid),
        limit(80)
      );
      const [sharedSnap, personalSnap] = await Promise.all([
        getDocs(qShared),
        getDocs(qPersonal),
      ]);
      const seen = new Set<string>();
      for (const snap of [sharedSnap, personalSnap]) {
        snap.forEach((d) => {
          const raw = d.data() as Record<string, unknown>;
          if (raw.payload && typeof raw.payload === 'object' && !seen.has(d.id)) {
            seen.add(d.id);
            merged.push(normalizeExerciseItem(raw.payload as ExerciseCatalogItem));
          }
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, instPath);
    }

    const globalPath = 'global_exercises';
    try {
      const gq = query(
        collection(db, 'global_exercises'),
        where('scope', '==', 'global'),
        limit(120)
      );
      const gsnap = await getDocs(gq);
      gsnap.forEach((d) => {
        const raw = d.data() as Record<string, unknown>;
        if (raw.payload && typeof raw.payload === 'object') {
          merged.push(normalizeExerciseItem(raw.payload as ExerciseCatalogItem));
        }
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, globalPath);
    }
  } catch {
    // caller handles fallback gracefully
  }

  return merged;
}

// ---------- Excel (.xlsx) & CSV Bulk Importer ----------

export interface ParsedImportSpreadsheet {
  headers: string[];
  rows: Record<string, string>[];
}

export interface ExerciseImportColumnMapping {
  code?: string;
  name?: string;
  nameEn?: string;
  discipline?: string;
  category?: string;
  exerciseType?: string;
  muscleGroup?: string;
  primaryMuscles?: string;
  secondaryMuscles?: string;
  primaryObjective?: string;
  equipment?: string;
  difficulty?: string;
  level?: string;
  movementPattern?: string;
  laterality?: string;
  isBodyweight?: string;
  targetMetric?: string;
  sets?: string;
  reps?: string;
  load?: string;
  rest?: string;
  rpe?: string;
  tempo?: string;
  description?: string;
  initialPosition?: string;
  stepByStep?: string;
  technicalRecommendations?: string;
  tags?: string;
  imageUrl?: string;
  videoUrl?: string;
}

export const EXERCISE_IMPORT_FIELD_LABELS: Array<{
  field: keyof ExerciseImportColumnMapping;
  label: string;
  required?: boolean;
}> = [
  { field: 'name', label: 'Nombre (ES) *', required: true },
  { field: 'nameEn', label: 'Nombre (EN)' },
  { field: 'code', label: 'Código' },
  { field: 'discipline', label: 'Deporte / Disciplina' },
  { field: 'category', label: 'Categoría / Bloque' },
  { field: 'exerciseType', label: 'Tipo de ejercicio' },
  { field: 'muscleGroup', label: 'Grupo muscular' },
  { field: 'primaryMuscles', label: 'Músculos principales' },
  { field: 'secondaryMuscles', label: 'Músculos secundarios' },
  { field: 'primaryObjective', label: 'Objetivo principal' },
  { field: 'equipment', label: 'Equipamiento' },
  { field: 'difficulty', label: 'Dificultad' },
  { field: 'level', label: 'Nivel' },
  { field: 'movementPattern', label: 'Patrón de movimiento' },
  { field: 'laterality', label: 'Unilateral / Bilateral' },
  { field: 'isBodyweight', label: 'Peso corporal (Si/No)' },
  { field: 'targetMetric', label: 'Prescripción / Series x Reps' },
  { field: 'sets', label: 'Series' },
  { field: 'reps', label: 'Repeticiones' },
  { field: 'load', label: 'Carga' },
  { field: 'rest', label: 'Descanso' },
  { field: 'rpe', label: 'RPE (1-10)' },
  { field: 'tempo', label: 'Tempo' },
  { field: 'description', label: 'Descripción' },
  { field: 'initialPosition', label: 'Posición inicial' },
  { field: 'stepByStep', label: 'Ejecución paso a paso' },
  { field: 'technicalRecommendations', label: 'Recomendaciones técnicas' },
  { field: 'tags', label: 'Etiquetas (separadas por coma)' },
  { field: 'imageUrl', label: 'URL Imagen / GIF' },
  { field: 'videoUrl', label: 'URL Video' },
];

function parseCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export async function parseExerciseImportFile(file: File): Promise<ParsedImportSpreadsheet> {
  const lowerName = file.name.toLowerCase();
  if (lowerName.endsWith('.csv') || lowerName.endsWith('.txt')) {
    const text = await file.text();
    const lines = text
      .replace(/^\uFEFF/, '')
      .split(/\r?\n/)
      .filter((l) => l.trim().length > 0);
    if (lines.length < 2) {
      throw new Error('El archivo CSV debe incluir fila de encabezados y al menos una fila de datos.');
    }
    const headerLine = lines[0];
    const delimiter =
      (headerLine.match(/;/g)?.length || 0) > (headerLine.match(/,/g)?.length || 0) ? ';' : ',';
    const headers = parseCsvLine(headerLine, delimiter).map((h, idx) => h || `Columna_${idx + 1}`);
    const rows = lines.slice(1).map((line) => {
      const cells = parseCsvLine(line, delimiter);
      const obj: Record<string, string> = {};
      headers.forEach((h, idx) => {
        obj[h] = cells[idx] ?? '';
      });
      return obj;
    });
    return { headers, rows };
  }

  // Excel .xlsx via ExcelJS
  const buffer = await file.arrayBuffer();
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const sheet = workbook.worksheets[0];
  if (!sheet) {
    throw new Error('El archivo Excel no contiene hojas de cálculo.');
  }

  const headers: string[] = [];
  const rows: Record<string, string>[] = [];

  sheet.eachRow((row, rowNumber) => {
    const values: string[] = [];
    row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      const raw = cell.text ?? (cell.value !== null && cell.value !== undefined ? String(cell.value) : '');
      values[colNumber - 1] = raw.trim();
    });
    if (rowNumber === 1) {
      for (let i = 0; i < values.length; i++) {
        headers[i] = values[i] || `Columna_${i + 1}`;
      }
    } else if (values.some((v) => v.length > 0)) {
      const obj: Record<string, string> = {};
      headers.forEach((h, idx) => {
        obj[h] = values[idx] ?? '';
      });
      rows.push(obj);
    }
  });

  if (headers.length === 0 || rows.length === 0) {
    throw new Error('No se encontraron encabezados ni filas válidas en el archivo Excel.');
  }

  return { headers, rows };
}

export function autoGuessExerciseColumnMapping(headers: string[]): ExerciseImportColumnMapping {
  const mapping: ExerciseImportColumnMapping = {};
  const matchHeader = (patterns: string[]): string | undefined => {
    return headers.find((h) => {
      const low = h.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      return patterns.some((p) => low.includes(p));
    });
  };

  mapping.name = matchHeader(['nombre_es', 'nombre', 'ejercicio', 'exercise_name', 'title', 'name']);
  mapping.nameEn = matchHeader(['nombre_en', 'ingles', 'english', 'name_en']);
  mapping.code = matchHeader(['codigo', 'code', 'id_ej']);
  mapping.discipline = matchHeader(['deporte', 'disciplina', 'sport']);
  mapping.category = matchHeader(['categoria', 'bloque', 'category', 'block']);
  mapping.exerciseType = matchHeader(['tipo', 'type']);
  mapping.muscleGroup = matchHeader(['grupo_muscular', 'grupo muscular', 'muscle_group', 'musculo']);
  mapping.primaryMuscles = matchHeader(['musculos_principales', 'primary_muscles', 'principales']);
  mapping.secondaryMuscles = matchHeader(['musculos_secundarios', 'secondary_muscles', 'secundarios']);
  mapping.primaryObjective = matchHeader(['objetivo', 'objective']);
  mapping.equipment = matchHeader(['equipamiento', 'material', 'equipment']);
  mapping.difficulty = matchHeader(['dificultad', 'difficulty']);
  mapping.level = matchHeader(['nivel', 'level']);
  mapping.movementPattern = matchHeader(['patron', 'pattern']);
  mapping.laterality = matchHeader(['lateralidad', 'unilateral', 'bilateral']);
  mapping.isBodyweight = matchHeader(['peso_corporal', 'bodyweight']);
  mapping.targetMetric = matchHeader(['prescripcion', 'metrica', 'series_reps', 'metric']);
  mapping.sets = matchHeader(['series', 'sets']);
  mapping.reps = matchHeader(['repeticiones', 'reps']);
  mapping.load = matchHeader(['carga', 'load', 'peso']);
  mapping.rest = matchHeader(['descanso', 'pausa', 'rest']);
  mapping.rpe = matchHeader(['rpe']);
  mapping.tempo = matchHeader(['tempo']);
  mapping.description = matchHeader(['descripcion', 'description']);
  mapping.initialPosition = matchHeader(['posicion', 'initial']);
  mapping.stepByStep = matchHeader(['pasos', 'ejecucion', 'step']);
  mapping.technicalRecommendations = matchHeader(['recomendaciones', 'tecnica', 'cues']);
  mapping.tags = matchHeader(['etiquetas', 'tags']);
  mapping.imageUrl = matchHeader(['imagen', 'image', 'gif']);
  mapping.videoUrl = matchHeader(['video']);

  return mapping;
}

export async function downloadExerciseImportTemplate(): Promise<void> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Plantilla_Ejercicios');
  ws.columns = [
    { header: 'codigo', key: 'codigo', width: 12 },
    { header: 'nombre_es', key: 'nombre_es', width: 32 },
    { header: 'nombre_en', key: 'nombre_en', width: 28 },
    { header: 'deporte', key: 'deporte', width: 18 },
    { header: 'categoria', key: 'categoria', width: 22 },
    { header: 'tipo', key: 'tipo', width: 20 },
    { header: 'grupo_muscular', key: 'grupo_muscular', width: 20 },
    { header: 'musculos_principales', key: 'musculos_principales', width: 24 },
    { header: 'objetivo', key: 'objetivo', width: 20 },
    { header: 'equipamiento', key: 'equipamiento', width: 22 },
    { header: 'dificultad', key: 'dificultad', width: 14 },
    { header: 'patron', key: 'patron', width: 22 },
    { header: 'lateralidad', key: 'lateralidad', width: 14 },
    { header: 'peso_corporal', key: 'peso_corporal', width: 14 },
    { header: 'series', key: 'series', width: 10 },
    { header: 'reps', key: 'reps', width: 16 },
    { header: 'carga', key: 'carga', width: 16 },
    { header: 'descanso', key: 'descanso', width: 12 },
    { header: 'rpe', key: 'rpe', width: 8 },
    { header: 'descripcion', key: 'descripcion', width: 36 },
    { header: 'etiquetas', key: 'etiquetas', width: 24 },
  ];

  ws.addRow({
    codigo: 'EJ-101',
    nombre_es: 'Sentadilla Búlgara con Mancuernas',
    nombre_en: 'Dumbbell Bulgarian Split Squat',
    deporte: 'Multi-deporte',
    categoria: 'Fuerza & Potencia',
    tipo: 'Fuerza',
    grupo_muscular: 'Tren Inferior',
    musculos_principales: 'Cuádriceps, Glúteo mayor',
    objetivo: 'Fuerza explosiva',
    equipamiento: 'Mancuernas, banco',
    dificultad: 'Intermedio',
    patron: 'Dominante de rodilla',
    lateralidad: 'Unilateral',
    peso_corporal: 'No',
    series: '4',
    reps: '8 por pierna',
    carga: '2x16 kg',
    descanso: '90 s',
    rpe: '7',
    descripcion: 'Trabajo unilateral de fuerza y estabilidad de rodilla/cadera.',
    etiquetas: 'Unilateral, Fuerza, Prevención',
  });

  ws.addRow({
    codigo: 'EJ-102',
    nombre_es: 'Desplazamientos Defensivos + Closeout',
    nombre_en: 'Defensive Slides + Closeout Drill',
    deporte: 'Básquet',
    categoria: 'Técnico-Táctico',
    tipo: 'Velocidad / Sprint',
    grupo_muscular: 'Tren Inferior',
    musculos_principales: 'Aductores, Glúteo medio, Cuádriceps',
    objetivo: 'Agilidad',
    equipamiento: 'Peso corporal, conos',
    dificultad: 'Inicial',
    patron: 'Cambio de dirección / Agilidad',
    lateralidad: 'Bilateral',
    peso_corporal: 'Si',
    series: '5',
    reps: '20 s',
    carga: 'Peso corporal',
    descanso: '60 s',
    rpe: '6',
    descripcion: 'Desplazamientos laterales bajos con cierre rápido controlado.',
    etiquetas: 'Básquet, Agilidad, Defensa',
  });

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sportpro_plantilla_ejercicios.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function buildExerciseFromImportRow(params: {
  row: Record<string, string>;
  mapping: ExerciseImportColumnMapping;
  institutionId: string;
  index: number;
  existingCount: number;
  scope: ExerciseScope;
  ownerName: string;
}): ExerciseCatalogItem {
  const { row, mapping, institutionId, index, existingCount, scope, ownerName } = params;
  const val = (f: keyof ExerciseImportColumnMapping) =>
    mapping[f] ? (row[mapping[f]!] || '').trim() : '';

  const name = val('name') || `Ejercicio Importado ${index + 1}`;
  const code = val('code') || `EJ-${String(existingCount + index + 1).padStart(3, '0')}`;
  const catRaw = val('category');
  const matchedBlock =
    EXERCISE_BLOCK_TYPES.find((b) => b.toLowerCase() === catRaw.toLowerCase()) || 'Fuerza & Potencia';
  const diffRaw = val('difficulty');
  const difficulty: ExerciseDifficulty =
    diffRaw.toLowerCase().includes('avan')
      ? 'Avanzado'
      : diffRaw.toLowerCase().includes('inic') || diffRaw.toLowerCase().includes('bas')
      ? 'Inicial'
      : 'Intermedio';

  const typeRaw = val('exerciseType') as ExerciseType;
  const sets = Number(val('sets')) || 3;
  const reps = val('reps') || val('targetMetric') || '3x10';
  const rpe = Math.min(10, Math.max(1, Number(val('rpe')) || 6));
  const bwStr = val('isBodyweight').toLowerCase();
  const isBodyweight = bwStr === 'si' || bwStr === 'sí' || bwStr === 'true' || bwStr === '1';
  const latRaw = val('laterality').toLowerCase();
  const laterality = latRaw.includes('uni')
    ? 'Unilateral'
    : latRaw.includes('mix')
    ? 'Mixto'
    : 'Bilateral';

  const primaryMuscles = val('primaryMuscles')
    ? val('primaryMuscles').split(',').map((s) => s.trim()).filter(Boolean)
    : undefined;
  const secondaryMuscles = val('secondaryMuscles')
    ? val('secondaryMuscles').split(',').map((s) => s.trim()).filter(Boolean)
    : undefined;
  const tags = val('tags')
    ? val('tags').split(',').map((s) => s.trim()).filter(Boolean)
    : [val('discipline') || 'Multi-deporte', 'Importado'];
  const stepByStep = val('stepByStep')
    ? val('stepByStep').split(/\||;/).map((s) => s.trim()).filter(Boolean)
    : undefined;

  return normalizeExerciseItem({
    id: `${institutionId}_ex_imp_${Date.now()}_${index}`,
    code,
    name,
    nameEn: val('nameEn') || name,
    blockType: matchedBlock as ExerciseBlockType,
    category: catRaw || matchedBlock,
    discipline: val('discipline') || 'Multi-deporte',
    muscleGroup: val('muscleGroup') || primaryMuscles?.[0] || 'Cuerpo Completo / Funcional',
    primaryMuscles,
    secondaryMuscles,
    involvedMuscles: [...(primaryMuscles || []), ...(secondaryMuscles || [])],
    primaryObjective: val('primaryObjective') || 'Preparación física específica',
    objectives: val('primaryObjective') ? [val('primaryObjective')] : undefined,
    difficulty,
    level: val('level') || difficulty,
    exerciseType: typeRaw || undefined,
    movementPattern: val('movementPattern') || undefined,
    laterality,
    isBodyweight,
    tags,
    targetMetric: val('targetMetric') || `${sets}x${reps}`,
    defaultDurationMin: 18,
    defaultRpe: rpe,
    prRecord: 'Base importada',
    progressionLabel: 'Importado',
    equipment: val('equipment') || (isBodyweight ? 'Peso corporal' : 'Material estándar'),
    instructions: val('description') || 'Ejecución técnica supervisada.',
    description: val('description') || 'Ejercicio importado desde planilla.',
    initialPosition: val('initialPosition') || undefined,
    stepByStep,
    technicalRecommendations: val('technicalRecommendations') || undefined,
    recommendedParams: {
      sets,
      reps,
      load: val('load') || (isBodyweight ? 'Peso corporal' : 'Según RPE'),
      rest: val('rest') || '90 s',
      rpe,
      tempo: val('tempo') || '2-0-1-0',
      intensity: rpe >= 8 ? 'Alta' : rpe >= 5 ? 'Media' : 'Baja',
    },
    imageUrl: val('imageUrl') || undefined,
    videoUrl: val('videoUrl') || undefined,
    scope,
    status: 'publicado',
    ownerName,
    institutionId,
    isCustom: true,
    progressionHistory: [{ sem: 'S1', val: 100 }],
  });
}
