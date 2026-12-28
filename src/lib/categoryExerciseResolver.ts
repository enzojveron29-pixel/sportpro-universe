import {
  CategoryDivisionRecord,
  DisciplineRecord,
  TrainingAreaRecord,
  doesItemMatchTaxonomyFilter,
  normalizeBindings,
} from './categoriesUtils';
import { ExerciseCollectionRecord } from './exerciseLibraryUtils';
import {
  ExerciseCatalogItem,
  normalizeExerciseItem,
} from './planningUtils';

export type CategoryExercisesWindowTarget =
  | {
      kind: 'institutional_category';
      categoryId: string;
      sportId?: string | null;
      areaId?: string | null;
      subareaId?: string | null;
    }
  | {
      kind: 'training_area';
      areaId: string;
      subareaId?: string | null;
      categoryId?: string | null;
      sportId?: string | null;
    }
  | {
      kind: 'exercise_block';
      categoryName: string;
      description?: string;
      color?: string;
    }
  | {
      kind: 'discipline';
      sportId?: string | null;
      sportName: string;
    }
  | {
      kind: 'collection';
      collectionId: string;
    }
  | {
      kind: 'scope';
      scope: 'all' | 'global' | 'institutional' | 'personal' | 'favorites';
      title?: string;
    };

export interface ResolvedCategoryExercisesResult {
  allExercises: ExerciseCatalogItem[];
  explicitExercises: ExerciseCatalogItem[];
  compatibleExercises: ExerciseCatalogItem[];
  explicitIds: Set<string>;
}

function normalizeToken(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function doesExerciseMatchDisciplineName(
  exerciseDiscipline: string | undefined,
  targetDisciplineName: string | undefined
): boolean {
  if (!targetDisciplineName) return true;
  const exNorm = normalizeToken(exerciseDiscipline || '');
  const tgtNorm = normalizeToken(targetDisciplineName);
  if (!exNorm || !tgtNorm) return false;
  if (exNorm === tgtNorm) return true;
  if (
    exNorm === 'multi-deporte' ||
    exNorm === 'multideporte' ||
    exNorm === 'general' ||
    exNorm === 'preparacion fisica'
  ) {
    return true;
  }
  const exFirst = exNorm.split(/[\s/&,-]+/).find((w) => w.length >= 3);
  const tgtFirst = tgtNorm.split(/[\s/&,-]+/).find((w) => w.length >= 3);
  if (exNorm.includes(tgtNorm) || tgtNorm.includes(exNorm)) return true;
  if (exFirst && tgtFirst && exFirst === tgtFirst) return true;
  // Gym / strength disciplines share Multi-deporte & gym exercises
  if (
    (tgtNorm.includes('gimnas') ||
      tgtNorm.includes('muscul') ||
      tgtNorm.includes('cross') ||
      tgtNorm.includes('funcional')) &&
    (exNorm.includes('multi') || exNorm.includes('fuerza') || exNorm.includes('gimnas'))
  ) {
    return true;
  }
  return false;
}

export function doesExerciseMatchAreaSemantic(
  ex: ExerciseCatalogItem,
  area: TrainingAreaRecord | null | undefined,
  subareaName?: string | null
): boolean {
  if (!area) return true;
  const areaNorm = normalizeToken(`${area.name} ${area.code} ${area.description}`);
  const exBlob = normalizeToken(
    `${ex.blockType} ${ex.category || ''} ${ex.exerciseType || ''} ${ex.movementPattern || ''} ${(ex.objectives || []).join(' ')} ${(ex.tags || []).join(' ')} ${ex.name}`
  );

  if (subareaName) {
    const subTokens = normalizeToken(subareaName)
      .split(/[\s/&,-]+/)
      .filter((t) => t.length >= 4);
    if (subTokens.some((tok) => exBlob.includes(tok))) return true;
  }

  if (areaNorm.includes('fuerza') || areaNorm.includes('potencia') || areaNorm.includes('gimnas')) {
    if (ex.blockType === 'Fuerza & Potencia' || ex.exerciseType === 'Fuerza' || ex.exerciseType === 'Potencia / Pliometría') {
      return true;
    }
  }
  if (areaNorm.includes('activacion') || areaNorm.includes('movilidad') || areaNorm.includes('calor')) {
    if (ex.blockType === 'Activación / Movilidad' || ex.exerciseType === 'Movilidad / Flexibilidad') {
      return true;
    }
  }
  if (areaNorm.includes('tactic') || areaNorm.includes('tecnic') || areaNorm.includes('campo') || areaNorm.includes('cancha')) {
    if (ex.blockType === 'Técnico-Táctico' || ex.blockType === 'ABP / Balón Parado' || ex.exerciseType === 'Técnico-Táctico') {
      return true;
    }
  }
  if (areaNorm.includes('metabolic') || areaNorm.includes('resistencia') || areaNorm.includes('cardio') || areaNorm.includes('fisic')) {
    if (
      ex.blockType === 'Metabólico / Resistencia' ||
      ex.exerciseType === 'Cardio / Metabólico' ||
      ex.blockType === 'Fuerza & Potencia'
    ) {
      return true;
    }
  }
  if (areaNorm.includes('abp') || areaNorm.includes('pelota parada') || areaNorm.includes('balon parado')) {
    if (ex.blockType === 'ABP / Balón Parado' || exBlob.includes('abp') || exBlob.includes('pelota parada')) {
      return true;
    }
  }
  if (areaNorm.includes('recupera') || areaNorm.includes('preven') || areaNorm.includes('kine') || areaNorm.includes('salud')) {
    if (
      ex.blockType === 'Recuperación' ||
      ex.exerciseType === 'Recuperación' ||
      exBlob.includes('prevencion')
    ) {
      return true;
    }
  }

  const keywords = normalizeToken(area.name)
    .split(/[\s/&,-]+/)
    .filter((w) => w.length >= 4);
  return keywords.some((kw) => exBlob.includes(kw));
}

export function resolveExercisesForTarget(params: {
  target: CategoryExercisesWindowTarget;
  exercises: ExerciseCatalogItem[];
  disciplines?: DisciplineRecord[];
  categories?: CategoryDivisionRecord[];
  areas?: TrainingAreaRecord[];
  collections?: ExerciseCollectionRecord[];
  activeAreaId?: string | null;
  activeSubareaId?: string | null;
}): ResolvedCategoryExercisesResult {
  const {
    target,
    exercises,
    disciplines = [],
    categories = [],
    areas = [],
    collections = [],
    activeAreaId,
    activeSubareaId,
  } = params;

  const normalized = exercises.map(normalizeExerciseItem);
  const explicitIds = new Set<string>();
  const explicitExercises: ExerciseCatalogItem[] = [];
  const compatibleExercises: ExerciseCatalogItem[] = [];

  if (target.kind === 'institutional_category') {
    const cat = categories.find((c) => c.id === target.categoryId) || null;
    const sportId = target.sportId || cat?.disciplineId || null;
    const disc = disciplines.find((d) => d.id === sportId) || null;
    const areaId = activeAreaId !== undefined ? activeAreaId : target.areaId || null;
    const subareaId = activeSubareaId !== undefined ? activeSubareaId : target.subareaId || null;
    const areaObj = areaId ? areas.find((a) => a.id === areaId) || null : null;
    const subareaObj = areaObj && subareaId ? areaObj.subareas.find((s) => s.id === subareaId) || null : null;

    normalized.forEach((ex) => {
      const isDirect = doesItemMatchTaxonomyFilter(ex, {
        sportId,
        disciplineName: disc?.name || null,
        categoryId: target.categoryId,
        areaId,
        subareaId,
      });

      if (isDirect) {
        explicitIds.add(ex.id);
        explicitExercises.push(ex);
        return;
      }

      // Check if explicitly bound to another category only (with no transversal match), or compatible via discipline / multi-sport
      const bindings = normalizeBindings(ex);
      const isBoundOnlyToOtherCat =
        bindings.length > 0 &&
        !bindings.some((b) => !b.categoryId || b.categoryId === target.categoryId);

      // Even if bound to sibling category of same discipline, still compatible if discipline matches and not excluded,
      // OR transversal (no category bindings) matching the discipline
      const disciplineMatches = doesExerciseMatchDisciplineName(ex.discipline, disc?.name);
      const areaMatches = doesExerciseMatchAreaSemantic(ex, areaObj, subareaObj?.name);

      if ((!isBoundOnlyToOtherCat || disciplineMatches) && disciplineMatches && areaMatches) {
        compatibleExercises.push(ex);
      }
    });
  } else if (target.kind === 'training_area') {
    const areaObj = areas.find((a) => a.id === target.areaId) || null;
    const subId = activeSubareaId !== undefined ? activeSubareaId : target.subareaId || null;
    const subObj = areaObj && subId ? areaObj.subareas.find((s) => s.id === subId) || null : null;
    const cat = target.categoryId ? categories.find((c) => c.id === target.categoryId) || null : null;
    const sportId = target.sportId || cat?.disciplineId || areaObj?.sportId || null;
    const disc = sportId ? disciplines.find((d) => d.id === sportId) || null : null;

    normalized.forEach((ex) => {
      const isDirect = doesItemMatchTaxonomyFilter(ex, {
        sportId,
        disciplineName: disc?.name || null,
        categoryId: target.categoryId || null,
        areaId: target.areaId,
        subareaId: subId,
      });
      if (isDirect) {
        explicitIds.add(ex.id);
        explicitExercises.push(ex);
        return;
      }
      const disciplineMatches = !disc || doesExerciseMatchDisciplineName(ex.discipline, disc.name);
      const areaMatches = doesExerciseMatchAreaSemantic(ex, areaObj, subObj?.name);
      if (disciplineMatches && areaMatches) {
        compatibleExercises.push(ex);
      }
    });
  } else if (target.kind === 'exercise_block') {
    const tgtNorm = normalizeToken(target.categoryName);
    normalized.forEach((ex) => {
      const blockNorm = normalizeToken(ex.blockType || '');
      const catNorm = normalizeToken(ex.category || '');
      const tagMatch = (ex.tags || []).some((t) => normalizeToken(t) === tgtNorm);
      if (blockNorm === tgtNorm || catNorm === tgtNorm || tagMatch) {
        explicitIds.add(ex.id);
        explicitExercises.push(ex);
      } else if (
        blockNorm.includes(tgtNorm) ||
        tgtNorm.includes(blockNorm) ||
        normalizeToken(ex.exerciseType || '').includes(tgtNorm)
      ) {
        compatibleExercises.push(ex);
      }
    });
  } else if (target.kind === 'discipline') {
    const tgtNorm = normalizeToken(target.sportName);
    normalized.forEach((ex) => {
      const exNorm = normalizeToken(ex.discipline || '');
      const isExact =
        (target.sportId && ex.sportId === target.sportId) ||
        exNorm === tgtNorm ||
        (tgtNorm.includes(exNorm) && exNorm.length >= 4);
      if (isExact) {
        explicitIds.add(ex.id);
        explicitExercises.push(ex);
      } else if (doesExerciseMatchDisciplineName(ex.discipline, target.sportName)) {
        compatibleExercises.push(ex);
      }
    });
  } else if (target.kind === 'collection') {
    const col = collections.find((c) => c.id === target.collectionId);
    const idSet = new Set(col?.exerciseIds || []);
    normalized.forEach((ex) => {
      if (idSet.has(ex.id) || (ex.collectionIds || []).includes(target.collectionId)) {
        explicitIds.add(ex.id);
        explicitExercises.push(ex);
      }
    });
  } else if (target.kind === 'scope') {
    normalized.forEach((ex) => {
      const match =
        target.scope === 'all' ||
        (target.scope === 'favorites' && Boolean(ex.isFavorite)) ||
        (target.scope === 'global' && ex.scope === 'global') ||
        (target.scope === 'institutional' && ex.scope === 'institutional') ||
        (target.scope === 'personal' && ex.scope === 'personal');
      if (match) {
        explicitIds.add(ex.id);
        explicitExercises.push(ex);
      }
    });
  }

  return {
    allExercises: [...explicitExercises, ...compatibleExercises],
    explicitExercises,
    compatibleExercises,
    explicitIds,
  };
}
