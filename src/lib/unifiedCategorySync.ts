import { setCloudLocalItem } from './cloudLocalWrite';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  CategoriesStoreState,
  CategoryDivisionRecord,
  CategoryGroup,
  CategoryHistoryEntry,
  DisciplineRecord,
  PromotionHistoryEntry,
  ReconciliationItem,
  TrainingAreaRecord,
  TrainingSubareaRecord,
  buildDefaultTrainingAreasForInstitution,
  buildSeedCategoriesStore,
  getEffectiveArchiveStatus,
  inferFieldSchemaMode,
  normalizeBindings,
} from './categoriesUtils';
import {
  ExerciseCatalogItem,
  PlanningProStoreState,
  PlanningStoreState,
} from './planningUtils';
import { TrainingLabStore } from './trainingLabUtils';

const CATEGORIES_EVENT = 'sportpro-categories-updated';

function getCategoriesStorageKey(institutionId: string): string {
  return `sportpro_categories_v2_${institutionId}`;
}

function sanitizeId(raw: string): string {
  return (raw || '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map(stripUndefinedDeep) as unknown as T;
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

function sanitizeUrlForFirestore(url?: string): string | undefined {
  if (!url) return undefined;
  // Never store giant base64 blobs inside Firestore taxonomy docs; keep URLs or compact references
  if (url.startsWith('data:') && url.length > 2400) return undefined;
  return url;
}

export function readUnifiedCategoriesStore(institutionId: string): CategoriesStoreState {
  const key = getCategoriesStorageKey(institutionId);
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CategoriesStoreState>;
      if (parsed && Array.isArray(parsed.categories) && Array.isArray(parsed.disciplines)) {
        const disciplines = parsed.disciplines.map((d) => ({
          ...d,
          institutionId: d.institutionId || institutionId,
          fieldSchemaMode: d.fieldSchemaMode || inferFieldSchemaMode(d.name),
        }));
        const categories = parsed.categories.map((c) => ({
          ...c,
          institutionId: c.institutionId || institutionId,
          archiveStatus: getEffectiveArchiveStatus(c),
        }));
        const areas = Array.isArray(parsed.areas) ? parsed.areas : [];
        return {
          disciplines,
          categories,
          promotions: Array.isArray(parsed.promotions) ? parsed.promotions : [],
          areas,
        };
      }
    }
  } catch {
    // Fallback to institutional seed
  }
  return buildSeedCategoriesStore(institutionId);
}

const categoriesStoreCache = new Map<string, CategoriesStoreState>();

function getLatestCategoriesStore(institutionId: string): CategoriesStoreState {
  const cached = categoriesStoreCache.get(institutionId);
  if (cached) return cached;
  const loaded = readUnifiedCategoriesStore(institutionId);
  categoriesStoreCache.set(institutionId, loaded);
  return loaded;
}

function dispatchCategoriesEvent(institutionId: string, state: CategoriesStoreState): void {
  if (typeof window === 'undefined') return;
  const emit = () => {
    window.dispatchEvent(
      new CustomEvent(CATEGORIES_EVENT, { detail: { institutionId, store: state } })
    );
  };
  if (typeof queueMicrotask === 'function') {
    queueMicrotask(emit);
  } else {
    void Promise.resolve().then(emit);
  }
}

export function writeUnifiedCategoriesStore(
  institutionId: string,
  state: CategoriesStoreState
): void {
  categoriesStoreCache.set(institutionId, state);
  const key = getCategoriesStorageKey(institutionId);
  try {
    setCloudLocalItem(key, JSON.stringify(state));
    dispatchCategoriesEvent(institutionId, state);
  } catch {
    // Ignore storage quota error
  }
}

async function pushDisciplineToFirestore(
  institutionId: string,
  discipline: DisciplineRecord
): Promise<void> {
  if (!auth.currentUser?.uid || !auth.currentUser?.emailVerified) return;
  const uid = auth.currentUser.uid;
  const cleanId = sanitizeId(discipline.id);
  const path = `institutions/${institutionId}/sports/${cleanId}`;
  const payload = stripUndefinedDeep({
    id: cleanId,
    institutionId,
    name: discipline.name,
    code: discipline.code,
    coordinator: discipline.coordinator,
    modality: discipline.modality,
    fieldSchemaMode: discipline.fieldSchemaMode || inferFieldSchemaMode(discipline.name),
    mainVenue: discipline.mainVenue,
    defaultMonthlyFeeARS: discipline.defaultMonthlyFeeARS,
    active: discipline.active,
    color: discipline.color,
    imageUrl: sanitizeUrlForFirestore(discipline.imageUrl),
    isFavorite: Boolean(discipline.isFavorite),
    description: discipline.description,
    createdAtISO: discipline.createdAtISO,
    updatedAtISO: discipline.updatedAtISO || new Date().toISOString(),
  });
  const ref = doc(db, 'institutions', institutionId, 'sports', cleanId);
  const name = (discipline.name || 'Disciplina').slice(0, 120);
  const code = (discipline.code || 'DISC').slice(0, 32);
  const status = discipline.active ? 'active' : 'archived';
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        name,
        code,
        status,
        payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: cleanId,
        institutionId,
        ownerUid: uid,
        name,
        code,
        status,
        payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

async function pushCategoryToFirestore(
  institutionId: string,
  category: CategoryDivisionRecord
): Promise<void> {
  if (!auth.currentUser?.uid || !auth.currentUser?.emailVerified) return;
  const uid = auth.currentUser.uid;
  const cleanId = sanitizeId(category.id);
  const path = `institutions/${institutionId}/disciplineCategories/${cleanId}`;
  const archiveStatus = getEffectiveArchiveStatus(category);
  const payload = stripUndefinedDeep({
    ...category,
    id: cleanId,
    institutionId,
    imageUrl: sanitizeUrlForFirestore(category.imageUrl),
    archiveStatus,
    history: (category.history || []).slice(0, 30),
    waitlist: (category.waitlist || []).slice(0, 40),
  });
  const ref = doc(db, 'institutions', institutionId, 'disciplineCategories', cleanId);
  const sportId = sanitizeId(category.disciplineId);
  const name = (category.name || 'Categoría').slice(0, 140);
  const code = (category.code || 'CAT').slice(0, 32);
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        sportId,
        name,
        code,
        archiveStatus,
        payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: cleanId,
        institutionId,
        sportId,
        ownerUid: uid,
        name,
        code,
        archiveStatus,
        payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

async function pushTrainingAreaToFirestore(
  institutionId: string,
  area: TrainingAreaRecord
): Promise<void> {
  if (!auth.currentUser?.uid || !auth.currentUser?.emailVerified) return;
  const uid = auth.currentUser.uid;
  const cleanId = sanitizeId(area.id);
  const path = `institutions/${institutionId}/trainingAreas/${cleanId}`;
  const payload = stripUndefinedDeep({
    ...area,
    id: cleanId,
    institutionId,
  });
  const ref = doc(db, 'institutions', institutionId, 'trainingAreas', cleanId);
  const name = (area.name || 'Área').slice(0, 120);
  const status = area.active ? 'active' : 'archived';
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        name,
        status,
        payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: cleanId,
        institutionId,
        ownerUid: uid,
        name,
        status,
        payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

async function removeCategoryFromFirestore(
  institutionId: string,
  categoryId: string
): Promise<void> {
  if (!auth.currentUser?.uid || !auth.currentUser?.emailVerified) return;
  const cleanId = sanitizeId(categoryId);
  const path = `institutions/${institutionId}/disciplineCategories/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'institutions', institutionId, 'disciplineCategories', cleanId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

async function removeAreaFromFirestore(
  institutionId: string,
  areaId: string
): Promise<void> {
  if (!auth.currentUser?.uid || !auth.currentUser?.emailVerified) return;
  const cleanId = sanitizeId(areaId);
  const path = `institutions/${institutionId}/trainingAreas/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'institutions', institutionId, 'trainingAreas', cleanId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

function reassignReferencesAcrossStores(params: {
  institutionId: string;
  fromCategoryId: string;
  toCategory?: CategoryDivisionRecord;
  toDiscipline?: DisciplineRecord;
  mode: 'reassign' | 'sync_metadata';
}): { exercisesUpdated: number; workoutsUpdated: number; plansUpdated: number } {
  const { institutionId, fromCategoryId, toCategory, toDiscipline } = params;
  let exercisesUpdated = 0;
  let workoutsUpdated = 0;
  let plansUpdated = 0;
  const nowISO = new Date().toISOString();

  // 1. Update Exercise Library
  try {
    const exKey = `sportpro_exercises_v2_${institutionId}`;
    const rawEx = localStorage.getItem(exKey);
    if (rawEx) {
      const parsed = JSON.parse(rawEx) as ExerciseCatalogItem[];
      if (Array.isArray(parsed)) {
        const updated = parsed.map((ex) => {
          const bindings = normalizeBindings(ex);
          const hasRef =
            ex.categoryId === fromCategoryId ||
            (ex.categoryIds || []).includes(fromCategoryId) ||
            bindings.some((b) => b.categoryId === fromCategoryId);
          if (!hasRef) return ex;
          exercisesUpdated += 1;
          if (toCategory) {
            const nextBindings = bindings.map((b) =>
              b.categoryId === fromCategoryId
                ? {
                    ...b,
                    categoryId: toCategory.id,
                    sportId: toCategory.disciplineId,
                  }
                : b
            );
            const nextCatIds = Array.from(
              new Set(
                (ex.categoryIds || [ex.categoryId || ''])
                  .filter(Boolean)
                  .map((cid) => (cid === fromCategoryId ? toCategory.id : cid))
              )
            );
            return {
              ...ex,
              categoryId: ex.categoryId === fromCategoryId ? toCategory.id : ex.categoryId,
              category:
                ex.categoryId === fromCategoryId ? toCategory.name : ex.category,
              categoryIds: nextCatIds,
              sportId: ex.categoryId === fromCategoryId ? toCategory.disciplineId : ex.sportId,
              discipline:
                ex.categoryId === fromCategoryId && toDiscipline
                  ? toDiscipline.name
                  : ex.discipline,
              categoryBindings:
                nextBindings.length > 0
                  ? nextBindings
                  : [
                      {
                        sportId: toCategory.disciplineId,
                        categoryId: toCategory.id,
                        areaId: ex.areaId,
                        subareaId: ex.subareaId,
                      },
                    ],
              updatedAtISO: nowISO,
            };
          }
          return ex;
        });
        setCloudLocalItem(exKey, JSON.stringify(updated));
        window.dispatchEvent(new CustomEvent('sportpro-exercises-updated'));
      }
    }
  } catch {
    // ignore
  }

  // 2. Update Training Lab Store
  try {
    const labKey = `sportpro_training_lab_v1_${institutionId}`;
    const rawLab = localStorage.getItem(labKey);
    if (rawLab) {
      const parsed = JSON.parse(rawLab) as Partial<TrainingLabStore>;
      if (parsed && Array.isArray(parsed.workouts)) {
        const nextWorkouts = parsed.workouts.map((w) => {
          const bindings = normalizeBindings(w);
          const hasRef =
            w.categoryId === fromCategoryId ||
            (w.categoryIds || []).includes(fromCategoryId) ||
            bindings.some((b) => b.categoryId === fromCategoryId);
          if (!hasRef) return w;
          workoutsUpdated += 1;
          if (toCategory) {
            const nextBindings = bindings.map((b) =>
              b.categoryId === fromCategoryId
                ? { ...b, categoryId: toCategory.id, sportId: toCategory.disciplineId }
                : b
            );
            return {
              ...w,
              categoryId: w.categoryId === fromCategoryId ? toCategory.id : w.categoryId,
              categoryName:
                w.categoryId === fromCategoryId ? toCategory.name : w.categoryName,
              division: w.categoryId === fromCategoryId ? toCategory.name : w.division,
              teamName: w.categoryId === fromCategoryId ? toCategory.name : w.teamName,
              sportId:
                w.categoryId === fromCategoryId ? toCategory.disciplineId : w.sportId,
              sport:
                w.categoryId === fromCategoryId && toDiscipline
                  ? toDiscipline.name
                  : w.sport,
              categoryIds: (w.categoryIds || []).map((cid) =>
                cid === fromCategoryId ? toCategory.id : cid
              ),
              categoryBindings:
                nextBindings.length > 0
                  ? nextBindings
                  : [
                      {
                        sportId: toCategory.disciplineId,
                        categoryId: toCategory.id,
                        areaId: w.areaId,
                        subareaId: w.subareaId,
                      },
                    ],
              updatedAtISO: nowISO,
            };
          }
          return w;
        });
        setCloudLocalItem(
          labKey,
          JSON.stringify({ ...parsed, workouts: nextWorkouts })
        );
        window.dispatchEvent(new CustomEvent('sportpro-training-lab-updated'));
      }
    }
  } catch {
    // ignore
  }

  // 3. Update Planning Stores (v2 base + pro)
  try {
    const planKey = `sportpro_planning_v2_${institutionId}`;
    const rawPlan = localStorage.getItem(planKey);
    if (rawPlan) {
      const parsed = JSON.parse(rawPlan) as Partial<PlanningStoreState>;
      const nextMacros = (parsed.macrocycles || []).map((m) => {
        if (m.categoryId !== fromCategoryId || !toCategory) return m;
        plansUpdated += 1;
        return {
          ...m,
          sportId: toCategory.disciplineId,
          categoryId: toCategory.id,
          categoryName: toCategory.name,
          disciplineName: toDiscipline?.name || m.disciplineName,
        };
      });
      const nextSessions = (parsed.sessions || []).map((s) => {
        if (s.categoryId !== fromCategoryId || !toCategory) return s;
        return {
          ...s,
          categoryId: toCategory.id,
          categoryName: toCategory.name,
          sportId: toCategory.disciplineId,
          categoryBindings: (s.categoryBindings || []).map((b) =>
            b.categoryId === fromCategoryId
              ? { ...b, categoryId: toCategory.id, sportId: toCategory.disciplineId }
              : b
          ),
          updatedAtISO: nowISO,
        };
      });
      setCloudLocalItem(
        planKey,
        JSON.stringify({ ...parsed, macrocycles: nextMacros, sessions: nextSessions })
      );
    }

    const proKey = `sportpro_planning_pro_v1_${institutionId}`;
    const rawPro = localStorage.getItem(proKey);
    if (rawPro) {
      const parsedPro = JSON.parse(rawPro) as Partial<PlanningProStoreState>;
      const nextPlans = (parsedPro.plans || []).map((p) => {
        const hasRef =
          p.categoryId === fromCategoryId ||
          (p.categoryBindings || []).some((b) => b.categoryId === fromCategoryId);
        if (!hasRef || !toCategory) return p;
        plansUpdated += 1;
        return {
          ...p,
          categoryId: p.categoryId === fromCategoryId ? toCategory.id : p.categoryId,
          categoryName: p.categoryId === fromCategoryId ? toCategory.name : p.categoryName,
          sportId: p.categoryId === fromCategoryId ? toCategory.disciplineId : p.sportId,
          sport:
            p.categoryId === fromCategoryId && toDiscipline
              ? toDiscipline.name
              : p.sport,
          categoryBindings: (p.categoryBindings || []).map((b) =>
            b.categoryId === fromCategoryId
              ? { ...b, categoryId: toCategory.id, sportId: toCategory.disciplineId }
              : b
          ),
          updatedAtISO: nowISO,
        };
      });
      setCloudLocalItem(proKey, JSON.stringify({ ...parsedPro, plans: nextPlans }));
    }
    window.dispatchEvent(new CustomEvent('sportpro-planning-updated'));
    window.dispatchEvent(new CustomEvent('sportpro-planning-external-updated'));
  } catch {
    // ignore
  }

  return { exercisesUpdated, workoutsUpdated, plansUpdated };
}

function cascadeDisciplineMetadataAcrossStores(
  institutionId: string,
  discipline: DisciplineRecord
): void {
  const nowISO = new Date().toISOString();
  try {
    const exKey = `sportpro_exercises_v2_${institutionId}`;
    const rawEx = localStorage.getItem(exKey);
    if (rawEx) {
      const arr = JSON.parse(rawEx) as ExerciseCatalogItem[];
      if (Array.isArray(arr)) {
        const next = arr.map((ex) =>
          ex.sportId === discipline.id
            ? { ...ex, discipline: discipline.name, updatedAtISO: nowISO }
            : ex
        );
        setCloudLocalItem(exKey, JSON.stringify(next));
        window.dispatchEvent(new CustomEvent('sportpro-exercises-updated'));
      }
    }
  } catch {
    // ignore
  }

  try {
    const labKey = `sportpro_training_lab_v1_${institutionId}`;
    const rawLab = localStorage.getItem(labKey);
    if (rawLab) {
      const parsed = JSON.parse(rawLab) as Partial<TrainingLabStore>;
      if (parsed && Array.isArray(parsed.workouts)) {
        const nextWorkouts = parsed.workouts.map((w) =>
          w.sportId === discipline.id
            ? { ...w, sport: discipline.name, updatedAtISO: nowISO }
            : w
        );
        setCloudLocalItem(labKey, JSON.stringify({ ...parsed, workouts: nextWorkouts }));
        window.dispatchEvent(new CustomEvent('sportpro-training-lab-updated'));
      }
    }
  } catch {
    // ignore
  }

  try {
    const planKey = `sportpro_planning_v2_${institutionId}`;
    const rawPlan = localStorage.getItem(planKey);
    if (rawPlan) {
      const parsed = JSON.parse(rawPlan) as Partial<PlanningStoreState>;
      const nextMacros = (parsed.macrocycles || []).map((m) =>
        m.sportId === discipline.id ? { ...m, disciplineName: discipline.name } : m
      );
      setCloudLocalItem(planKey, JSON.stringify({ ...parsed, macrocycles: nextMacros }));
    }
    const proKey = `sportpro_planning_pro_v1_${institutionId}`;
    const rawPro = localStorage.getItem(proKey);
    if (rawPro) {
      const parsedPro = JSON.parse(rawPro) as Partial<PlanningProStoreState>;
      const nextPlans = (parsedPro.plans || []).map((p) =>
        p.sportId === discipline.id
          ? { ...p, sport: discipline.name, updatedAtISO: nowISO }
          : p
      );
      setCloudLocalItem(proKey, JSON.stringify({ ...parsedPro, plans: nextPlans }));
    }
    window.dispatchEvent(new CustomEvent('sportpro-planning-updated'));
    window.dispatchEvent(new CustomEvent('sportpro-planning-external-updated'));
  } catch {
    // ignore
  }
}

export function exportTaxonomyBackupJson(
  institutionId: string,
  institutionName: string,
  store: CategoriesStoreState
): void {
  const bundle = {
    version: 'sportpro-taxonomy-v2',
    exportedAtISO: new Date().toISOString(),
    institutionId,
    institutionName,
    store,
  };
  const blob = new Blob([JSON.stringify(bundle, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sportpro_respaldo_categorias_${institutionName
    .toLowerCase()
    .replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function useUnifiedCategoryRegistry(institutionId: string) {
  const [store, setStore] = useState<CategoriesStoreState>(() =>
    getLatestCategoriesStore(institutionId)
  );

  // Sync on institution change or cross-module updates
  useEffect(() => {
    const loaded = getLatestCategoriesStore(institutionId);
    setStore((prev) => (prev === loaded ? prev : loaded));
  }, [institutionId]);

  useEffect(() => {
    const onUpdated = (evt: Event) => {
      const customEvt = evt as CustomEvent<{
        institutionId?: string;
        store?: CategoriesStoreState;
      }>;
      if (!customEvt.detail?.institutionId || customEvt.detail.institutionId === institutionId) {
        const nextStore = customEvt.detail?.store ?? readUnifiedCategoriesStore(institutionId);
        categoriesStoreCache.set(institutionId, nextStore);
        setStore((prev) => (prev === nextStore ? prev : nextStore));
      }
    };
    window.addEventListener(CATEGORIES_EVENT, onUpdated);
    return () => window.removeEventListener(CATEGORIES_EVENT, onUpdated);
  }, [institutionId]);

  const commitStore = useCallback(
    (updater: (prev: CategoriesStoreState) => CategoriesStoreState) => {
      const current = getLatestCategoriesStore(institutionId);
      const next = updater(current);
      if (next === current) return;
      categoriesStoreCache.set(institutionId, next);
      setStore(next);
      writeUnifiedCategoriesStore(institutionId, next);
    },
    [institutionId]
  );

  // Real-time bounded Firestore subscriptions (guarded by verified email)
  useEffect(() => {
    const user = auth.currentUser;
    if (!user?.uid || !user.emailVerified || !institutionId) return;

    const qSports = query(
      collection(db, 'institutions', institutionId, 'sports'),
      where('institutionId', '==', institutionId),
      limit(200)
    );
    const qCats = query(
      collection(db, 'institutions', institutionId, 'disciplineCategories'),
      where('institutionId', '==', institutionId),
      limit(200)
    );
    const qAreas = query(
      collection(db, 'institutions', institutionId, 'trainingAreas'),
      where('institutionId', '==', institutionId),
      limit(200)
    );

    const unsubSports = onSnapshot(
      qSports,
      (snap) => {
        if (snap.empty) return;
        const remote = snap.docs
          .map((d) => {
            const raw = d.data() as Record<string, unknown>;
            const payload = (raw.payload && typeof raw.payload === 'object' ? raw.payload : {}) as Partial<DisciplineRecord>;
            return {
              ...payload,
              id: String(raw.id || d.id),
              institutionId,
              name: String(payload.name || raw.name || 'Disciplina'),
              code: String(payload.code || raw.code || 'DISC'),
            } as DisciplineRecord;
          })
          .filter((d) => Boolean(d.id && d.name));

        if (remote.length === 0) return;
        commitStore((prev) => {
          const map = new Map(prev.disciplines.map((d) => [d.id, d]));
          remote.forEach((r) => map.set(r.id, { ...map.get(r.id), ...r }));
          return { ...prev, disciplines: Array.from(map.values()) };
        });
      },
      () => {
        // Keep local responsive store on transient offline errors
      }
    );

    const unsubCats = onSnapshot(
      qCats,
      (snap) => {
        if (snap.empty) return;
        const remote = snap.docs
          .map((d) => {
            const raw = d.data() as Record<string, unknown>;
            const payload = (raw.payload && typeof raw.payload === 'object' ? raw.payload : {}) as Partial<CategoryDivisionRecord>;
            return {
              ...payload,
              id: String(raw.id || d.id),
              institutionId,
              disciplineId: String(payload.disciplineId || raw.sportId || ''),
              name: String(payload.name || raw.name || 'Categoría'),
              code: String(payload.code || raw.code || 'CAT'),
              archiveStatus:
                raw.archiveStatus === 'archived' || payload.archiveStatus === 'archived'
                  ? 'archived'
                  : 'active',
            } as CategoryDivisionRecord;
          })
          .filter((c) => Boolean(c.id && c.name));

        if (remote.length === 0) return;
        commitStore((prev) => {
          const map = new Map(prev.categories.map((c) => [c.id, c]));
          remote.forEach((r) => map.set(r.id, { ...map.get(r.id), ...r }));
          return { ...prev, categories: Array.from(map.values()) };
        });
      },
      () => {
        // Keep local responsive store
      }
    );

    const unsubAreas = onSnapshot(
      qAreas,
      (snap) => {
        if (snap.empty) return;
        const remote = snap.docs
          .map((d) => {
            const raw = d.data() as Record<string, unknown>;
            const payload = (raw.payload && typeof raw.payload === 'object' ? raw.payload : {}) as Partial<TrainingAreaRecord>;
            return {
              ...payload,
              id: String(raw.id || d.id),
              institutionId,
              name: String(payload.name || raw.name || 'Área'),
              code: String(payload.code || raw.code || 'AREA'),
              subareas: Array.isArray(payload.subareas) ? payload.subareas : [],
              active: payload.active !== false,
            } as TrainingAreaRecord;
          })
          .filter((a) => Boolean(a.id && a.name));

        if (remote.length === 0) return;
        commitStore((prev) => {
          const current = prev.areas || [];
          const map = new Map(current.map((a) => [a.id, a]));
          remote.forEach((r) => map.set(r.id, { ...map.get(r.id), ...r }));
          return {
            ...prev,
            areas: Array.from(map.values()).sort((a, b) => a.order - b.order),
          };
        });
      },
      () => {
        // Keep local responsive store
      }
    );

    return () => {
      unsubSports();
      unsubCats();
      unsubAreas();
    };
  }, [institutionId, commitStore]);

  const allDisciplines = store.disciplines;
  const activeDisciplines = useMemo(
    () => allDisciplines.filter((d) => d.active !== false),
    [allDisciplines]
  );

  const allCategories = store.categories;
  const activeCategories = useMemo(
    () => allCategories.filter((c) => getEffectiveArchiveStatus(c) === 'active'),
    [allCategories]
  );
  const archivedCategories = useMemo(
    () => allCategories.filter((c) => getEffectiveArchiveStatus(c) === 'archived'),
    [allCategories]
  );

  const allAreas = useMemo(() => store.areas || [], [store.areas]);
  const activeAreas = useMemo(
    () => allAreas.filter((a) => a.active !== false).sort((a, b) => a.order - b.order),
    [allAreas]
  );

  const upsertDiscipline = useCallback(
    (discipline: DisciplineRecord) => {
      const existing = store.disciplines.find((d) => d.id === discipline.id);
      const normalized: DisciplineRecord = {
        ...discipline,
        institutionId,
        fieldSchemaMode: discipline.fieldSchemaMode || inferFieldSchemaMode(discipline.name),
        updatedAtISO: new Date().toISOString(),
      };
      commitStore((prev) => {
        const exists = prev.disciplines.some((d) => d.id === normalized.id);
        return {
          ...prev,
          disciplines: exists
            ? prev.disciplines.map((d) => (d.id === normalized.id ? normalized : d))
            : [normalized, ...prev.disciplines],
        };
      });
      if (existing && existing.name !== normalized.name) {
        cascadeDisciplineMetadataAcrossStores(institutionId, normalized);
      }
      void pushDisciplineToFirestore(institutionId, normalized);
      return normalized;
    },
    [institutionId, store.disciplines, commitStore]
  );

  const upsertCategory = useCallback(
    (category: CategoryDivisionRecord, actorName = 'Cuerpo Técnico', actionLabel: CategoryHistoryEntry['action'] = 'editada') => {
      const nowISO = new Date().toISOString();
      const historyEntry: CategoryHistoryEntry = {
        id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        action: actionLabel,
        actor: actorName,
        summary:
          actionLabel === 'creada'
            ? `Categoría "${category.name}" creada y sincronizada en todos los módulos.`
            : `Actualización de datos / configuración de "${category.name}".`,
        createdAtISO: nowISO,
      };
      const existing = store.categories.find((c) => c.id === category.id);
      const normalized: CategoryDivisionRecord = {
        ...category,
        institutionId,
        archiveStatus: getEffectiveArchiveStatus(category),
        createdAtISO: category.createdAtISO || existing?.createdAtISO || nowISO,
        updatedAtISO: nowISO,
        history: [historyEntry, ...(existing?.history || category.history || [])].slice(0, 30),
      };

      commitStore((prev) => {
        const has = prev.categories.some((c) => c.id === normalized.id);
        return {
          ...prev,
          categories: has
            ? prev.categories.map((c) => (c.id === normalized.id ? normalized : c))
            : [normalized, ...prev.categories],
        };
      });

      if (
        existing &&
        (existing.name !== normalized.name || existing.disciplineId !== normalized.disciplineId)
      ) {
        const disc = store.disciplines.find((d) => d.id === normalized.disciplineId);
        reassignReferencesAcrossStores({
          institutionId,
          fromCategoryId: normalized.id,
          toCategory: normalized,
          toDiscipline: disc,
          mode: 'sync_metadata',
        });
      }

      void pushCategoryToFirestore(institutionId, normalized);
      return normalized;
    },
    [institutionId, store.categories, store.disciplines, commitStore]
  );

  const duplicateCategory = useCallback(
    (sourceCategoryId: string, actorName = 'Cuerpo Técnico'): CategoryDivisionRecord | null => {
      const source = store.categories.find((c) => c.id === sourceCategoryId);
      if (!source) return null;
      const nowISO = new Date().toISOString();
      const cloned: CategoryDivisionRecord = {
        ...source,
        id: `cat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: `${source.name} (Copia)`,
        code: `${source.code}-2`,
        enrolledOffset: 0,
        waitlist: [],
        archiveStatus: 'active',
        archivedAtISO: undefined,
        createdAtISO: nowISO,
        updatedAtISO: nowISO,
        history: [
          {
            id: `hist_${Date.now()}`,
            action: 'duplicada',
            actor: actorName,
            summary: `Duplicada desde "${source.name}".`,
            createdAtISO: nowISO,
          },
        ],
      };
      commitStore((prev) => ({
        ...prev,
        categories: [cloned, ...prev.categories],
      }));
      void pushCategoryToFirestore(institutionId, cloned);
      return cloned;
    },
    [institutionId, store.categories, commitStore]
  );

  const archiveCategorySafely = useCallback(
    (
      categoryId: string,
      mode: 'keep_archived' | 'reassign',
      targetCategoryId?: string,
      actorName = 'Cuerpo Técnico'
    ) => {
      const cat = store.categories.find((c) => c.id === categoryId);
      if (!cat) return { exercisesUpdated: 0, workoutsUpdated: 0, plansUpdated: 0 };

      const targetCat = targetCategoryId
        ? store.categories.find((c) => c.id === targetCategoryId)
        : undefined;
      const targetDisc = targetCat
        ? store.disciplines.find((d) => d.id === targetCat.disciplineId)
        : undefined;

      let counts = { exercisesUpdated: 0, workoutsUpdated: 0, plansUpdated: 0 };
      if (mode === 'reassign' && targetCat) {
        counts = reassignReferencesAcrossStores({
          institutionId,
          fromCategoryId: categoryId,
          toCategory: targetCat,
          toDiscipline: targetDisc,
          mode: 'reassign',
        });
      }

      const nowISO = new Date().toISOString();
      const updated: CategoryDivisionRecord = {
        ...cat,
        archiveStatus: 'archived',
        archivedAtISO: nowISO,
        updatedAtISO: nowISO,
        history: [
          {
            id: `hist_${Date.now()}`,
            action: (mode === 'reassign' ? 'reasignada' : 'archivada') as CategoryHistoryEntry['action'],
            actor: actorName,
            summary:
              mode === 'reassign' && targetCat
                ? `Archivada y contenidos reasignados a "${targetCat.name}" (${counts.exercisesUpdated} ejercicios, ${counts.workoutsUpdated} entrenamientos, ${counts.plansUpdated} planificaciones).`
                : 'Archivada conservando todos los ejercicios, entrenamientos y planificaciones históricas.',
            createdAtISO: nowISO,
          },
          ...(cat.history || []),
        ].slice(0, 30),
      };

      commitStore((prev) => ({
        ...prev,
        categories: prev.categories.map((c) => (c.id === categoryId ? updated : c)),
      }));
      void pushCategoryToFirestore(institutionId, updated);
      return counts;
    },
    [institutionId, store.categories, store.disciplines, commitStore]
  );

  const reactivateCategory = useCallback(
    (categoryId: string, actorName = 'Cuerpo Técnico') => {
      const cat = store.categories.find((c) => c.id === categoryId);
      if (!cat) return;
      const nowISO = new Date().toISOString();
      const updated: CategoryDivisionRecord = {
        ...cat,
        archiveStatus: 'active',
        archivedAtISO: undefined,
        updatedAtISO: nowISO,
        history: [
          {
            id: `hist_${Date.now()}`,
            action: 'reactivada' as CategoryHistoryEntry['action'],
            actor: actorName,
            summary: `Categoría "${cat.name}" reactivada para nuevas asignaciones.`,
            createdAtISO: nowISO,
          },
          ...(cat.history || []),
        ].slice(0, 30),
      };
      commitStore((prev) => ({
        ...prev,
        categories: prev.categories.map((c) => (c.id === categoryId ? updated : c)),
      }));
      void pushCategoryToFirestore(institutionId, updated);
    },
    [institutionId, store.categories, commitStore]
  );

  const deleteCategorySafely = useCallback(
    (categoryId: string, targetCategoryId?: string) => {
      if (targetCategoryId) {
        const targetCat = store.categories.find((c) => c.id === targetCategoryId);
        const targetDisc = targetCat
          ? store.disciplines.find((d) => d.id === targetCat.disciplineId)
          : undefined;
        if (targetCat) {
          reassignReferencesAcrossStores({
            institutionId,
            fromCategoryId: categoryId,
            toCategory: targetCat,
            toDiscipline: targetDisc,
            mode: 'reassign',
          });
        }
      }
      commitStore((prev) => ({
        ...prev,
        categories: prev.categories.filter((c) => c.id !== categoryId),
      }));
      void removeCategoryFromFirestore(institutionId, categoryId);
    },
    [institutionId, store.categories, store.disciplines, commitStore]
  );

  const upsertTrainingArea = useCallback(
    (area: TrainingAreaRecord) => {
      const normalized: TrainingAreaRecord = {
        ...area,
        institutionId,
        updatedAtISO: new Date().toISOString(),
        createdAtISO: area.createdAtISO || new Date().toISOString(),
      };
      commitStore((prev) => {
        const current = prev.areas || [];
        const exists = current.some((a) => a.id === normalized.id);
        return {
          ...prev,
          areas: exists
            ? current.map((a) => (a.id === normalized.id ? normalized : a))
            : [...current, normalized],
        };
      });
      void pushTrainingAreaToFirestore(institutionId, normalized);
      return normalized;
    },
    [institutionId, commitStore]
  );

  const upsertSubarea = useCallback(
    (areaId: string, subarea: TrainingSubareaRecord) => {
      const target = allAreas.find((a) => a.id === areaId);
      if (!target) return;
      const exists = target.subareas.some((s) => s.id === subarea.id);
      const updated: TrainingAreaRecord = {
        ...target,
        subareas: exists
          ? target.subareas.map((s) => (s.id === subarea.id ? subarea : s))
          : [...target.subareas, subarea],
        updatedAtISO: new Date().toISOString(),
      };
      upsertTrainingArea(updated);
    },
    [allAreas, upsertTrainingArea]
  );

  const deleteSubarea = useCallback(
    (areaId: string, subareaId: string) => {
      const target = allAreas.find((a) => a.id === areaId);
      if (!target) return;
      const updated: TrainingAreaRecord = {
        ...target,
        subareas: target.subareas.filter((s) => s.id !== subareaId),
        updatedAtISO: new Date().toISOString(),
      };
      upsertTrainingArea(updated);
    },
    [allAreas, upsertTrainingArea]
  );

  const deleteTrainingArea = useCallback(
    (areaId: string) => {
      commitStore((prev) => {
        const current = prev.areas || allAreas;
        return {
          ...prev,
          areas: current.filter((a) => a.id !== areaId),
        };
      });
      void removeAreaFromFirestore(institutionId, areaId);
    },
    [institutionId, allAreas, commitStore]
  );

  const updateCategoryGroups = useCallback(
    (categoryId: string, groups: CategoryGroup[], actorName = 'Cuerpo Técnico') => {
      const cat = store.categories.find((c) => c.id === categoryId);
      if (!cat) return;
      const nowISO = new Date().toISOString();
      const updated: CategoryDivisionRecord = {
        ...cat,
        groups,
        updatedAtISO: nowISO,
        history: [
          {
            id: `hist_${Date.now()}`,
            action: 'grupo_actualizado' as CategoryHistoryEntry['action'],
            actor: actorName,
            summary: `Actualizados ${groups.length} grupo(s) interno(s) en "${cat.name}".`,
            createdAtISO: nowISO,
          },
          ...(cat.history || []),
        ].slice(0, 30),
      };
      commitStore((prev) => ({
        ...prev,
        categories: prev.categories.map((c) => (c.id === categoryId ? updated : c)),
      }));
      void pushCategoryToFirestore(institutionId, updated);
    },
    [institutionId, store.categories, commitStore]
  );

  const updateCategoryEnabledAreas = useCallback(
    (categoryId: string, enabledAreaIds: string[], actorName = 'Cuerpo Técnico') => {
      const cat = store.categories.find((c) => c.id === categoryId);
      if (!cat) return;
      const nowISO = new Date().toISOString();
      const updated: CategoryDivisionRecord = {
        ...cat,
        enabledAreaIds,
        updatedAtISO: nowISO,
        history: [
          {
            id: `hist_${Date.now()}`,
            action: 'areas_actualizadas' as CategoryHistoryEntry['action'],
            actor: actorName,
            summary: `Configuradas ${enabledAreaIds.length} área(s) de entrenamiento en "${cat.name}".`,
            createdAtISO: nowISO,
          },
          ...(cat.history || []),
        ].slice(0, 30),
      };
      commitStore((prev) => ({
        ...prev,
        categories: prev.categories.map((c) => (c.id === categoryId ? updated : c)),
      }));
      void pushCategoryToFirestore(institutionId, updated);
    },
    [institutionId, store.categories, commitStore]
  );

  const addPromotion = useCallback(
    (entry: PromotionHistoryEntry) => {
      commitStore((prev) => ({
        ...prev,
        promotions: [entry, ...prev.promotions],
      }));
    },
    [commitStore]
  );

  const replaceFullStore = useCallback(
    (next: CategoriesStoreState) => {
      commitStore(() => next);
      next.disciplines.forEach((d) => void pushDisciplineToFirestore(institutionId, d));
      next.categories.forEach((c) => void pushCategoryToFirestore(institutionId, c));
      (next.areas || []).forEach((a) => void pushTrainingAreaToFirestore(institutionId, a));
    },
    [institutionId, commitStore]
  );

  const resolveReconciliation = useCallback(
    (
      items: ReconciliationItem[],
      assignmentsByEntityId: Record<string, { sportId: string; categoryId: string; areaId?: string }>
    ): number => {
      let resolvedCount = 0;
      const nowISO = new Date().toISOString();
      const exKey = `sportpro_exercises_v2_${institutionId}`;
      const labKey = `sportpro_training_lab_v1_${institutionId}`;
      const planKey = `sportpro_planning_v2_${institutionId}`;
      const proKey = `sportpro_planning_pro_v1_${institutionId}`;

      try {
        const rawEx = localStorage.getItem(exKey);
        if (rawEx) {
          const arr = JSON.parse(rawEx) as ExerciseCatalogItem[];
          const next = arr.map((ex) => {
            const assign = assignmentsByEntityId[ex.id];
            if (!assign || !assign.categoryId) return ex;
            resolvedCount += 1;
            const cat = allCategories.find((c) => c.id === assign.categoryId);
            const disc = allDisciplines.find((d) => d.id === (assign.sportId || cat?.disciplineId));
            const prevBindings = normalizeBindings(ex);
            const newBinding = {
              sportId: disc?.id || assign.sportId,
              categoryId: assign.categoryId,
              areaId: assign.areaId,
            };
            return {
              ...ex,
              sportId: disc?.id || assign.sportId,
              discipline: disc?.name || ex.discipline,
              categoryId: assign.categoryId,
              category: cat?.name || ex.category,
              categoryIds: Array.from(new Set([...(ex.categoryIds || []), assign.categoryId])),
              areaId: assign.areaId || ex.areaId,
              categoryBindings: [...prevBindings, newBinding],
              updatedAtISO: nowISO,
            };
          });
          setCloudLocalItem(exKey, JSON.stringify(next));
          window.dispatchEvent(new CustomEvent('sportpro-exercises-updated'));
        }
      } catch {
        // ignore
      }

      try {
        const rawLab = localStorage.getItem(labKey);
        if (rawLab) {
          const parsed = JSON.parse(rawLab) as Partial<TrainingLabStore>;
          if (parsed && Array.isArray(parsed.workouts)) {
            const nextWorkouts = parsed.workouts.map((w) => {
              const assign = assignmentsByEntityId[w.id];
              if (!assign || !assign.categoryId) return w;
              resolvedCount += 1;
              const cat = allCategories.find((c) => c.id === assign.categoryId);
              const disc = allDisciplines.find((d) => d.id === (assign.sportId || cat?.disciplineId));
              return {
                ...w,
                sportId: assign.sportId || cat?.disciplineId || w.sportId,
                sport: disc?.name || w.sport,
                categoryId: assign.categoryId,
                categoryName: cat?.name || w.categoryName,
                areaId: assign.areaId || w.areaId,
                categoryBindings: [
                  ...normalizeBindings(w),
                  {
                    sportId: assign.sportId || cat?.disciplineId || '',
                    categoryId: assign.categoryId,
                    areaId: assign.areaId,
                  },
                ],
                updatedAtISO: nowISO,
              };
            });
            setCloudLocalItem(labKey, JSON.stringify({ ...parsed, workouts: nextWorkouts }));
            window.dispatchEvent(new CustomEvent('sportpro-training-lab-updated'));
          }
        }
      } catch {
        // ignore
      }

      try {
        const rawPro = localStorage.getItem(proKey);
        const rawPlan = localStorage.getItem(planKey);
        if (rawPro) {
          const parsedPro = JSON.parse(rawPro) as Partial<PlanningProStoreState>;
          const nextPlans = (parsedPro.plans || []).map((p) => {
            const assign = assignmentsByEntityId[p.id];
            if (!assign || !assign.categoryId) return p;
            resolvedCount += 1;
            const cat = allCategories.find((c) => c.id === assign.categoryId);
            const disc = allDisciplines.find((d) => d.id === (assign.sportId || cat?.disciplineId));
            return {
              ...p,
              sportId: assign.sportId || cat?.disciplineId || p.sportId,
              sport: disc?.name || p.sport,
              categoryId: assign.categoryId,
              categoryName: cat?.name || p.categoryName,
              areaId: assign.areaId || p.areaId,
              categoryBindings: [
                ...(p.categoryBindings || []),
                {
                  sportId: assign.sportId || cat?.disciplineId || '',
                  categoryId: assign.categoryId,
                  areaId: assign.areaId,
                },
              ],
              updatedAtISO: nowISO,
            };
          });
          setCloudLocalItem(proKey, JSON.stringify({ ...parsedPro, plans: nextPlans }));
        }
        if (rawPlan) {
          const parsedPlan = JSON.parse(rawPlan) as Partial<PlanningStoreState>;
          setCloudLocalItem(planKey, JSON.stringify(parsedPlan));
        }
        if (items.some((i) => i.entityType === 'plan')) {
          window.dispatchEvent(new CustomEvent('sportpro-planning-updated'));
          window.dispatchEvent(new CustomEvent('sportpro-planning-external-updated'));
        }
      } catch {
        // ignore
      }

      return resolvedCount;
    },
    [institutionId, allCategories, allDisciplines]
  );

  const repairTaxonomyIntegrity = useCallback(
    (actorName = 'Auditoría Automática'): { repairedCount: number; summary: string } => {
      let repairedCount = 0;
      const nowISO = new Date().toISOString();
      const currentCats = store.categories;
      const currentDiscs = store.disciplines;
      const currentAreas = allAreas;
      const fallbackDisc = currentDiscs[0];
      const fallbackCat = activeCategories[0] || currentCats[0];
      const catById = new Map(currentCats.map((c) => [c.id, c]));
      const discById = new Map(currentDiscs.map((d) => [d.id, d]));

      // 1. Repair invalid category bounds or missing discipline/areas
      let catsChanged = false;
      const fixedCategories = currentCats.map((cat) => {
        const needsBoundsFix = cat.minAge > cat.maxAge || cat.capacity < 1;
        const needsDiscFix = fallbackDisc && !discById.has(cat.disciplineId);
        const hasNoAreas = Array.isArray(cat.enabledAreaIds) && cat.enabledAreaIds.length === 0;
        if (!needsBoundsFix && !needsDiscFix && !hasNoAreas) return cat;
        catsChanged = true;
        repairedCount += 1;
        const fixedMin = Math.min(Number(cat.minAge) || 6, Number(cat.maxAge) || 40);
        const fixedMax = Math.max(Number(cat.minAge) || 6, Number(cat.maxAge) || 40);
        const fixedCat: CategoryDivisionRecord = {
          ...cat,
          disciplineId: needsDiscFix && fallbackDisc ? fallbackDisc.id : cat.disciplineId,
          minAge: fixedMin,
          maxAge: fixedMax,
          capacity: Math.max(1, Number(cat.capacity) || 20),
          enabledAreaIds: hasNoAreas ? undefined : cat.enabledAreaIds,
          updatedAtISO: nowISO,
          history: [
            {
              id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
              action: 'editada' as const,
              actor: actorName,
              summary: 'Autocorrección de rango de edades, disciplina o áreas habilitadas.',
              createdAtISO: nowISO,
            },
            ...(cat.history || []),
          ].slice(0, 30),
        };
        void pushCategoryToFirestore(institutionId, fixedCat);
        return fixedCat;
      });
      if (catsChanged) {
        commitStore((prev) => ({ ...prev, categories: fixedCategories }));
      }

      const resolveBestCategory = (catId?: string, catName?: string, sportLabel?: string) => {
        if (catId && catById.has(catId)) return catById.get(catId)!;
        const clean = (catName || '').trim().toLowerCase();
        if (clean) {
          const byName =
            currentCats.find((c) => c.name.trim().toLowerCase() === clean) ||
            currentCats.find((c) => c.name.toLowerCase().includes(clean));
          if (byName) return byName;
        }
        const cleanSport = (sportLabel || '').trim().toLowerCase();
        if (cleanSport) {
          const discMatch = currentDiscs.find((d) =>
            d.name.toLowerCase().includes(cleanSport.split(' ')[0])
          );
          if (discMatch) {
            const catInDisc = currentCats.find((c) => c.disciplineId === discMatch.id);
            if (catInDisc) return catInDisc;
          }
        }
        return fallbackCat;
      };

      const defaultAreaId = currentAreas.find((a) => a.active !== false)?.id;

      // 2. Repair Exercises
      try {
        const exKey = `sportpro_exercises_v2_${institutionId}`;
        const rawEx = localStorage.getItem(exKey);
        if (rawEx && fallbackCat) {
          const arr = JSON.parse(rawEx) as ExerciseCatalogItem[];
          if (Array.isArray(arr)) {
            let changed = false;
            const next = arr.map((ex) => {
              const bindings = normalizeBindings(ex);
              const targetCat = resolveBestCategory(
                ex.categoryId || bindings[0]?.categoryId,
                ex.category,
                ex.discipline
              );
              if (!targetCat) return ex;
              const targetDisc = discById.get(targetCat.disciplineId);
              const needsFix =
                ex.categoryId !== targetCat.id ||
                ex.category !== targetCat.name ||
                (targetDisc && (ex.sportId !== targetDisc.id || ex.discipline !== targetDisc.name)) ||
                bindings.length === 0;
              if (!needsFix) return ex;
              changed = true;
              repairedCount += 1;
              return {
                ...ex,
                categoryId: targetCat.id,
                category: targetCat.name,
                categoryIds: Array.from(new Set([...(ex.categoryIds || []), targetCat.id])),
                sportId: targetDisc?.id || targetCat.disciplineId,
                discipline: targetDisc?.name || ex.discipline,
                areaId: ex.areaId || defaultAreaId,
                categoryBindings:
                  bindings.length > 0
                    ? bindings.map((b) =>
                        !b.categoryId || !catById.has(b.categoryId)
                          ? { ...b, categoryId: targetCat.id, sportId: targetCat.disciplineId }
                          : { ...b, sportId: catById.get(b.categoryId)!.disciplineId }
                      )
                    : [
                        {
                          sportId: targetCat.disciplineId,
                          categoryId: targetCat.id,
                          areaId: ex.areaId || defaultAreaId,
                          subareaId: ex.subareaId,
                        },
                      ],
                updatedAtISO: nowISO,
              };
            });
            if (changed) {
              setCloudLocalItem(exKey, JSON.stringify(next));
              window.dispatchEvent(new CustomEvent('sportpro-exercises-updated'));
            }
          }
        }
      } catch {
        // ignore
      }

      // 3. Repair Training Lab & Planning v2 + Planning Pro + broken Lab <-> Session links
      const labKey = `sportpro_training_lab_v1_${institutionId}`;
      const planKey = `sportpro_planning_v2_${institutionId}`;
      const proKey = `sportpro_planning_pro_v1_${institutionId}`;

      try {
        const rawLab = localStorage.getItem(labKey);
        const rawPlan = localStorage.getItem(planKey);
        const parsedLab = rawLab ? (JSON.parse(rawLab) as Partial<TrainingLabStore>) : null;
        const parsedPlan = rawPlan ? (JSON.parse(rawPlan) as Partial<PlanningStoreState>) : null;

        const existingWorkoutIds = new Set((parsedLab?.workouts || []).map((w) => w.id));
        const existingSessionIds = new Set((parsedPlan?.sessions || []).map((s) => s.id));

        if (parsedLab && Array.isArray(parsedLab.workouts) && fallbackCat) {
          let labChanged = false;
          const nextWorkouts = parsedLab.workouts.map((w) => {
            const bindings = normalizeBindings(w);
            const targetCat = resolveBestCategory(
              w.categoryId || bindings[0]?.categoryId,
              w.categoryName,
              w.sport
            );
            if (!targetCat) return w;
            const targetDisc = discById.get(targetCat.disciplineId);
            const brokenLink = Boolean(
              w.linkedPlanSessionId && !existingSessionIds.has(w.linkedPlanSessionId)
            );
            const needsFix =
              w.categoryId !== targetCat.id ||
              w.categoryName !== targetCat.name ||
              (targetDisc && (w.sportId !== targetDisc.id || w.sport !== targetDisc.name)) ||
              bindings.length === 0 ||
              brokenLink;
            if (!needsFix) return w;
            labChanged = true;
            repairedCount += 1;
            return {
              ...w,
              categoryId: targetCat.id,
              categoryName: targetCat.name,
              division: targetCat.division || targetCat.name,
              sportId: targetDisc?.id || targetCat.disciplineId,
              sport: targetDisc?.name || w.sport,
              areaId: w.areaId || defaultAreaId,
              linkedPlanSessionId: brokenLink ? undefined : w.linkedPlanSessionId,
              categoryBindings:
                bindings.length > 0
                  ? bindings.map((b) =>
                      !b.categoryId || !catById.has(b.categoryId)
                        ? { ...b, categoryId: targetCat.id, sportId: targetCat.disciplineId }
                        : { ...b, sportId: catById.get(b.categoryId)!.disciplineId }
                    )
                  : [
                      {
                        sportId: targetCat.disciplineId,
                        categoryId: targetCat.id,
                        areaId: w.areaId || defaultAreaId,
                        subareaId: w.subareaId,
                      },
                    ],
              updatedAtISO: nowISO,
            };
          });
          if (labChanged) {
            setCloudLocalItem(labKey, JSON.stringify({ ...parsedLab, workouts: nextWorkouts }));
            window.dispatchEvent(new CustomEvent('sportpro-training-lab-updated'));
          }
        }

        let planningChanged = false;
        if (parsedPlan && fallbackCat) {
          const nextMacros = (parsedPlan.macrocycles || []).map((m) => {
            const targetCat = resolveBestCategory(m.categoryId, m.categoryName, m.disciplineName);
            const targetDisc = targetCat ? discById.get(targetCat.disciplineId) : undefined;
            const invertedDates = m.startDateISO && m.endDateISO && m.endDateISO < m.startDateISO;
            const needsFix =
              (targetCat && (m.categoryId !== targetCat.id || m.categoryName !== targetCat.name)) ||
              (targetDisc && (m.sportId !== targetDisc.id || m.disciplineName !== targetDisc.name)) ||
              !m.categoryBindings?.length ||
              invertedDates;
            if (!needsFix || !targetCat) return m;
            planningChanged = true;
            repairedCount += 1;
            return {
              ...m,
              sportId: targetDisc?.id || targetCat.disciplineId,
              disciplineName: targetDisc?.name || m.disciplineName,
              categoryId: targetCat.id,
              categoryName: targetCat.name,
              endDateISO: invertedDates ? m.startDateISO : m.endDateISO,
              categoryBindings: [{ sportId: targetCat.disciplineId, categoryId: targetCat.id }],
            };
          });

          const nextSessions = (parsedPlan.sessions || []).map((s) => {
            const bindings = normalizeBindings(s);
            const targetCat = resolveBestCategory(s.categoryId || bindings[0]?.categoryId, s.categoryName);
            const targetDisc = targetCat ? discById.get(targetCat.disciplineId) : undefined;
            const brokenLink = Boolean(
              s.linkedWorkoutId && !existingWorkoutIds.has(s.linkedWorkoutId)
            );
            const needsFix =
              (!s.isRestDay &&
                targetCat &&
                (s.categoryId !== targetCat.id ||
                  s.categoryName !== targetCat.name ||
                  (targetDisc && s.sportId !== targetDisc.id) ||
                  bindings.length === 0)) ||
              brokenLink;
            if (!needsFix || !targetCat) return s;
            planningChanged = true;
            repairedCount += 1;
            return {
              ...s,
              sportId: targetDisc?.id || targetCat.disciplineId,
              categoryId: targetCat.id,
              categoryName: targetCat.name,
              linkedWorkoutId: brokenLink ? undefined : s.linkedWorkoutId,
              linkedWorkoutTitle: brokenLink ? undefined : s.linkedWorkoutTitle,
              categoryBindings:
                bindings.length > 0
                  ? bindings.map((b) =>
                      !b.categoryId || !catById.has(b.categoryId)
                        ? { ...b, categoryId: targetCat.id, sportId: targetCat.disciplineId }
                        : { ...b, sportId: catById.get(b.categoryId)!.disciplineId }
                    )
                  : [
                      {
                        sportId: targetCat.disciplineId,
                        categoryId: targetCat.id,
                        areaId: s.areaId || defaultAreaId,
                        subareaId: s.subareaId,
                      },
                    ],
              updatedAtISO: nowISO,
            };
          });

          if (planningChanged) {
            setCloudLocalItem(
              planKey,
              JSON.stringify({ ...parsedPlan, macrocycles: nextMacros, sessions: nextSessions })
            );
          }
        }

        const rawPro = localStorage.getItem(proKey);
        if (rawPro && fallbackCat) {
          const parsedPro = JSON.parse(rawPro) as Partial<PlanningProStoreState>;
          let proChanged = false;
          const nextPlans = (parsedPro.plans || []).map((p) => {
            const bindings = normalizeBindings(p);
            const targetCat = resolveBestCategory(
              p.categoryId || bindings[0]?.categoryId,
              p.categoryName,
              p.sport
            );
            if (!targetCat) return p;
            const targetDisc = discById.get(targetCat.disciplineId);
            const invertedDates = p.startDateISO && p.endDateISO && p.endDateISO < p.startDateISO;
            const needsFix =
              p.categoryId !== targetCat.id ||
              p.categoryName !== targetCat.name ||
              (targetDisc && (p.sportId !== targetDisc.id || p.sport !== targetDisc.name)) ||
              bindings.length === 0 ||
              invertedDates;
            if (!needsFix) return p;
            proChanged = true;
            planningChanged = true;
            repairedCount += 1;
            return {
              ...p,
              sportId: targetDisc?.id || targetCat.disciplineId,
              sport: targetDisc?.name || p.sport,
              categoryId: targetCat.id,
              categoryName: targetCat.name,
              endDateISO: invertedDates ? p.startDateISO : p.endDateISO,
              categoryBindings:
                bindings.length > 0
                  ? bindings.map((b) =>
                      !b.categoryId || !catById.has(b.categoryId)
                        ? { ...b, categoryId: targetCat.id, sportId: targetCat.disciplineId }
                        : { ...b, sportId: catById.get(b.categoryId)!.disciplineId }
                    )
                  : [
                      {
                        sportId: targetCat.disciplineId,
                        categoryId: targetCat.id,
                        areaId: p.areaId || defaultAreaId,
                        subareaId: p.subareaId,
                      },
                    ],
              updatedAtISO: nowISO,
            };
          });
          if (proChanged) {
            setCloudLocalItem(proKey, JSON.stringify({ ...parsedPro, plans: nextPlans }));
          }
        }

        if (planningChanged) {
          window.dispatchEvent(new CustomEvent('sportpro-planning-updated'));
          window.dispatchEvent(new CustomEvent('sportpro-planning-external-updated'));
        }
      } catch {
        // ignore
      }

      return {
        repairedCount,
        summary:
          repairedCount > 0
            ? `Se repararon ${repairedCount} inconsistencia(s) entre Categorías, Biblioteca, Training Lab y Planificación.`
            : 'El ecosistema ya estaba 100% íntegro sin errores.',
      };
    },
    [institutionId, store.categories, store.disciplines, allAreas, activeCategories, commitStore]
  );

  const promoteSeasonCohort = useCallback(
    (params: {
      sourceCategoryIds: string[];
      targetSeasonYear: number;
      archiveSourceCategories: boolean;
      actorName?: string;
    }): { createdCount: number; archivedCount: number } => {
      const {
        sourceCategoryIds,
        targetSeasonYear,
        archiveSourceCategories,
        actorName = 'Cuerpo Técnico',
      } = params;
      if (sourceCategoryIds.length === 0) return { createdCount: 0, archivedCount: 0 };

      const nowISO = new Date().toISOString();
      const existingNames = new Set(store.categories.map((c) => `${c.disciplineId}::${c.name.toLowerCase()}`));
      const existingCodes = new Set(store.categories.map((c) => c.code.toUpperCase()));
      const newCategories: CategoryDivisionRecord[] = [];
      let archivedCount = 0;

      const updatedCats = store.categories.map((cat) => {
        if (!sourceCategoryIds.includes(cat.id)) return cat;

        const bumpedBirthYear =
          cat.birthYear && /^\d{4}$/.test(cat.birthYear.trim())
            ? String(Number(cat.birthYear.trim()) + 1)
            : cat.birthYear;

        let candidateName = `${cat.name} (${targetSeasonYear})`;
        if (cat.birthYear && /^\d{4}$/.test(cat.birthYear.trim()) && cat.name.includes(cat.birthYear.trim())) {
          candidateName = cat.name.replace(cat.birthYear.trim(), String(Number(cat.birthYear.trim()) + 1));
        }
        let suffix = 2;
        while (existingNames.has(`${cat.disciplineId}::${candidateName.toLowerCase()}`)) {
          candidateName = `${cat.name} ${targetSeasonYear} (${suffix})`;
          suffix += 1;
        }
        existingNames.add(`${cat.disciplineId}::${candidateName.toLowerCase()}`);

        let candidateCode = `${cat.code}-${String(targetSeasonYear).slice(-2)}`;
        let codeIdx = 2;
        while (existingCodes.has(candidateCode.toUpperCase())) {
          candidateCode = `${cat.code}-${String(targetSeasonYear).slice(-2)}-${codeIdx}`;
          codeIdx += 1;
        }
        existingCodes.add(candidateCode.toUpperCase());

        const cloned: CategoryDivisionRecord = {
          ...cat,
          id: `cat_s${targetSeasonYear}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          name: candidateName,
          code: candidateCode,
          birthYear: bumpedBirthYear,
          enrolledOffset: 0,
          waitlist: [],
          archiveStatus: 'active',
          archivedAtISO: undefined,
          createdAtISO: nowISO,
          updatedAtISO: nowISO,
          history: [
            {
              id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
              action: 'creada' as const,
              actor: actorName,
              summary: `Creada por Pase de Temporada ${targetSeasonYear} desde "${cat.name}" conservando áreas y grupos.`,
              createdAtISO: nowISO,
            },
          ],
        };
        newCategories.push(cloned);
        void pushCategoryToFirestore(institutionId, cloned);

        if (archiveSourceCategories) {
          archivedCount += 1;
          const archivedSource: CategoryDivisionRecord = {
            ...cat,
            archiveStatus: 'archived',
            archivedAtISO: nowISO,
            updatedAtISO: nowISO,
            history: [
              {
                id: `hist_${Date.now()}_arch`,
                action: 'archivada' as const,
                actor: actorName,
                summary: `Archivada al cerrar pase hacia temporada ${targetSeasonYear}. Contenidos históricos protegidos.`,
                createdAtISO: nowISO,
              },
              ...(cat.history || []),
            ].slice(0, 30),
          };
          void pushCategoryToFirestore(institutionId, archivedSource);
          return archivedSource;
        }
        return cat;
      });

      commitStore((prev) => ({
        ...prev,
        categories: [...newCategories, ...updatedCats],
      }));

      return { createdCount: newCategories.length, archivedCount };
    },
    [institutionId, store.categories, commitStore]
  );

  const getCategoryById = useCallback(
    (categoryId?: string | null) =>
      categoryId ? allCategories.find((c) => c.id === categoryId) || null : null,
    [allCategories]
  );

  const getDisciplineById = useCallback(
    (sportId?: string | null) =>
      sportId ? allDisciplines.find((d) => d.id === sportId) || null : null,
    [allDisciplines]
  );

  const getAreaById = useCallback(
    (areaId?: string | null) =>
      areaId ? allAreas.find((a) => a.id === areaId) || null : null,
    [allAreas]
  );

  const getSubareaById = useCallback(
    (areaId?: string | null, subareaId?: string | null) => {
      if (!areaId || !subareaId) return null;
      const area = allAreas.find((a) => a.id === areaId);
      return area?.subareas.find((s) => s.id === subareaId) || null;
    },
    [allAreas]
  );

  return {
    store,
    disciplines: activeDisciplines,
    allDisciplines,
    categories: activeCategories,
    archivedCategories,
    allCategories,
    areas: activeAreas,
    allAreas,
    promotions: store.promotions,
    upsertDiscipline,
    upsertCategory,
    duplicateCategory,
    archiveCategorySafely,
    reactivateCategory,
    deleteCategorySafely,
    upsertTrainingArea,
    upsertSubarea,
    deleteSubarea,
    deleteTrainingArea,
    updateCategoryGroups,
    updateCategoryEnabledAreas,
    addPromotion,
    replaceFullStore,
    resolveReconciliation,
    repairTaxonomyIntegrity,
    promoteSeasonCohort,
    getCategoryById,
    getDisciplineById,
    getAreaById,
    getSubareaById,
  };
}
