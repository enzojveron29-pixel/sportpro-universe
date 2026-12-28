import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Copy,
  Dumbbell,
  Edit3,
  FileText,
  Film,
  GitBranch,
  Layers,
  Maximize2,
  Presentation,
  ShieldAlert,
  Star,
  Timer,
  Users,
  Wind,
  X,
} from 'lucide-react';
import { getEntityMedia, MediaAttachment } from '../../../lib/mediaUtils';
import { PlanningMediaAsset, resolveMediaPreviewUrl } from '../../../lib/planningMedia';
import { ExerciseCatalogItem, normalizeExerciseItem } from '../../../lib/planningUtils';
import { resolveExerciseMediaSummary } from './exerciseMediaHelper';
import { ExerciseMediaLightboxModal } from './ExerciseMediaLightboxModal';
import {
  ExerciseProgressionNode,
  ExerciseRoleCapabilities,
  ExerciseVariantLink,
} from '../../../lib/exerciseLibraryUtils';
import {
  CategoryAreaBinding,
  CategoryDivisionRecord,
  DisciplineRecord,
  TrainingAreaRecord,
  normalizeBindings,
  resolveCanonicalCategoryName,
} from '../../../lib/categoriesUtils';

interface ExerciseDetailSheetModalProps {
  isDark: boolean;
  exercise: ExerciseCatalogItem | null;
  allExercises: ExerciseCatalogItem[];
  mediaAssets: PlanningMediaAsset[];
  progressions: ExerciseProgressionNode[];
  variants: ExerciseVariantLink[];
  capabilities: ExerciseRoleCapabilities;
  disciplines?: DisciplineRecord[];
  activeCategories?: CategoryDivisionRecord[];
  allCategories?: CategoryDivisionRecord[];
  trainingAreas?: TrainingAreaRecord[];
  onBindToCategory?: (exerciseId: string, binding: CategoryAreaBinding) => void;
  onUnbindFromCategory?: (exerciseId: string, bindingIndex: number) => void;
  onClose: () => void;
  onEdit: (ex: ExerciseCatalogItem) => void;
  onDuplicate: (ex: ExerciseCatalogItem) => void;
  onCreateVariant: (ex: ExerciseCatalogItem) => void;
  onToggleFavorite: (exerciseId: string) => void;
  onSelectExercise: (ex: ExerciseCatalogItem) => void;
  onOpenProgressionTree: (exerciseId: string) => void;
  onUseInPlanning: () => void;
  onOpenInTacticalBoard?: (ex: ExerciseCatalogItem) => void;
  onOpenTool?: (tab: '1rm' | 'plates' | 'pacer', ex: ExerciseCatalogItem) => void;
}

export const ExerciseDetailSheetModal: React.FC<ExerciseDetailSheetModalProps> = ({
  isDark,
  exercise,
  allExercises,
  mediaAssets,
  progressions,
  variants,
  capabilities,
  disciplines = [],
  activeCategories = [],
  allCategories = [],
  trainingAreas = [],
  onBindToCategory,
  onUnbindFromCategory,
  onClose,
  onEdit,
  onDuplicate,
  onCreateVariant,
  onToggleFavorite,
  onSelectExercise,
  onOpenProgressionTree,
  onUseInPlanning,
  onOpenInTacticalBoard,
  onOpenTool,
}) => {
  const [quickCatId, setQuickCatId] = useState('');
  const [quickAreaId, setQuickAreaId] = useState('');
  const [resolvedUrls, setResolvedUrls] = useState<Record<string, string>>({});
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [presentationMode, setPresentationMode] = useState(false);

  const normalized = exercise ? normalizeExerciseItem(exercise) : null;

  const linkedAssets = normalized
    ? mediaAssets.filter(
        (m) =>
          normalized.mediaAssetIds?.includes(m.id) ||
          m.relatedExerciseIds.includes(normalized.id)
      )
    : [];
  const legacyMedia: MediaAttachment[] = normalized ? getEntityMedia(normalized.id) : [];

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const next: Record<string, string> = {};
      for (const asset of linkedAssets) {
        try {
          next[asset.id] = await resolveMediaPreviewUrl(asset);
        } catch {
          next[asset.id] = asset.downloadUrl;
        }
      }
      if (!cancelled) setResolvedUrls(next);
    };
    if (linkedAssets.length > 0) load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [normalized?.id, linkedAssets.length]);

  if (!normalized) return null;

  const canEditThis =
    capabilities.canManageGlobal ||
    (normalized.scope === 'institutional' && capabilities.canManageInstitutional) ||
    (normalized.scope === 'personal' && capabilities.canManagePersonal);

  const progNode = progressions.find((p) => p.exerciseId === normalized.id);
  const prevExercises = (progNode?.previousExerciseIds || normalized.previousExerciseIds || [])
    .map((id) => allExercises.find((e) => e.id === id))
    .filter(Boolean) as ExerciseCatalogItem[];
  const nextExercises = (progNode?.nextExerciseIds || normalized.nextExerciseIds || [])
    .map((id) => allExercises.find((e) => e.id === id))
    .filter(Boolean) as ExerciseCatalogItem[];

  const linkedVariantDocs = variants
    .filter(
      (v) => v.parentExerciseId === normalized.id || v.variantExerciseId === normalized.id
    )
    .map((v) => {
      const otherId =
        v.parentExerciseId === normalized.id ? v.variantExerciseId : v.parentExerciseId;
      return {
        link: v,
        exercise: allExercises.find((e) => e.id === otherId),
      };
    })
    .filter((x) => Boolean(x.exercise));

  const mediaSummary = resolveExerciseMediaSummary(normalized, mediaAssets, resolvedUrls);
  const openMediaByUrl = (url?: string) => {
    if (!url) {
      setLightboxIndex(0);
      return;
    }
    const visual = mediaSummary.items.filter((i) => i.kind !== 'pdf');
    const idx = visual.findIndex((i) => i.url === url);
    setLightboxIndex(idx >= 0 ? idx : 0);
  };

  const modalBg = isDark
    ? 'bg-[#121722] border-white/[0.12] text-slate-100'
    : 'bg-white border-slate-200/80 text-slate-900';
  const boxCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-100'
    : 'bg-slate-50 border-slate-200/80 text-slate-900';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-600';
  const rp = normalized.recommendedParams || {};

  return (
    <div className="fixed inset-0 z-[65] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm">
      <div
        className={`flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border shadow-2xl ${modalBg}`}
      >
        {/* Top Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/80 dark:border-white/[0.08] px-6 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
              <span className="rounded bg-rose-500/15 px-2 py-0.5 font-bold text-rose-500">
                {normalized.code}
              </span>
              <span className={`uppercase ${mutedCls}`}>ID: {normalized.id}</span>
              <span className="rounded border border-slate-700/60 px-2 py-0.5 text-[10px] font-semibold">
                {normalized.scope === 'global'
                  ? 'Global SportPro'
                  : normalized.scope === 'personal'
                  ? 'Personal'
                  : 'Institucional'}
              </span>
              <span
                className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                  normalized.status === 'borrador'
                    ? 'bg-amber-500/15 text-amber-400'
                    : 'bg-emerald-500/15 text-emerald-400'
                }`}
              >
                {normalized.status === 'borrador' ? 'Borrador' : 'Publicado'}
              </span>
            </div>
            <h2 className="mt-1.5 font-display text-xl font-bold tracking-tight">{normalized.name}</h2>
            <p className={`text-xs italic ${mutedCls}`}>
              {normalized.nameEn} · {normalized.discipline} · {normalized.category || normalized.blockType}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!capabilities.isAthleteViewOnly && (
              <button
                type="button"
                onClick={() => onToggleFavorite(normalized.id)}
                className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold ${
                  normalized.isFavorite
                    ? 'border-amber-500 bg-amber-500/15 text-amber-400'
                    : isDark
                    ? 'border-slate-700 text-slate-300'
                    : 'border-slate-300 text-slate-700'
                }`}
              >
                <Star className={`h-3.5 w-3.5 ${normalized.isFavorite ? 'fill-amber-400' : ''}`} />
                Favorito
              </button>
            )}
            {canEditThis && (
              <button
                type="button"
                onClick={() => onEdit(normalized)}
                className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold ${
                  isDark ? 'border-slate-700 hover:border-rose-500' : 'border-slate-300 hover:border-rose-500'
                }`}
              >
                <Edit3 className="h-3.5 w-3.5" />
                Editar
              </button>
            )}
            {!capabilities.isAthleteViewOnly && (
              <>
                <button
                  type="button"
                  onClick={() => onDuplicate(normalized)}
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold ${
                    isDark ? 'border-slate-700 hover:border-rose-500' : 'border-slate-300 hover:border-rose-500'
                  }`}
                >
                  <Copy className="h-3.5 w-3.5" />
                  Duplicar
                </button>
                <button
                  type="button"
                  onClick={() => onCreateVariant(normalized)}
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold ${
                    isDark ? 'border-slate-700 hover:border-sky-500' : 'border-slate-300 hover:border-sky-500'
                  }`}
                >
                  <Layers className="h-3.5 w-3.5 text-sky-400" />
                  Crear Variante
                </button>
              </>
            )}
            {onOpenInTacticalBoard && (
              <button
                type="button"
                onClick={() => onOpenInTacticalBoard(normalized)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer ${
                  isDark ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20' : 'border-emerald-500/40 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                }`}
              >
                <Activity className="h-3.5 w-3.5" />
                Pizarra 3D
              </button>
            )}
            {!capabilities.isAthleteViewOnly && (
              <button
                type="button"
                onClick={onUseInPlanning}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-600"
              >
                <Dumbbell className="h-3.5 w-3.5" />
                Planificar
              </button>
            )}
            {onOpenTool && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenTool('1rm', normalized)}
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer ${
                    isDark ? 'border-slate-700 text-slate-200 hover:border-sky-500' : 'border-slate-300 text-slate-800 hover:border-sky-500'
                  }`}
                  title="Calculadora 1RM y porcentajes"
                >
                  <Calculator className="h-3.5 w-3.5 text-sky-500" />
                  1RM
                </button>
                <button
                  type="button"
                  onClick={() => onOpenTool('pacer', normalized)}
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer ${
                    isDark ? 'border-slate-700 text-slate-200 hover:border-emerald-500' : 'border-slate-300 text-slate-800 hover:border-emerald-500'
                  }`}
                  title="Pacer de tempo y descanso"
                >
                  <Timer className="h-3.5 w-3.5 text-emerald-500" />
                  Tempo
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setPresentationMode((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer ${
                presentationMode
                  ? 'border-amber-500 bg-amber-500/15 text-amber-500'
                  : isDark
                  ? 'border-slate-700 text-slate-200 hover:border-amber-500'
                  : 'border-slate-300 text-slate-800 hover:border-amber-500'
              }`}
              title="Modo presentación en pantalla grande"
            >
              <Presentation className="h-3.5 w-3.5" />
              {presentationMode ? 'Vista normal' : 'Presentar'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className={`rounded-xl p-2 ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Presentation Mode Overlay */}
        {presentationMode && (
          <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6">
            <div className={`rounded-2xl border p-6 text-center space-y-3 ${boxCls}`}>
              <p className="font-mono text-sm font-bold text-rose-500 uppercase tracking-wider">
                {normalized.code} · {normalized.muscleGroup} · {normalized.equipment}
              </p>
              <h3 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
                {normalized.name}
              </h3>
              <p className="font-mono text-2xl font-extrabold text-emerald-500">
                {rp.sets ?? 4} × {rp.reps || normalized.targetMetric} · RPE {rp.rpe ?? normalized.defaultRpe}
                {rp.rest ? ` · Descanso ${rp.rest}` : ''}
                {rp.tempo ? ` · Tempo ${rp.tempo}` : ''}
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className={`rounded-2xl border p-5 space-y-2.5 ${boxCls}`}>
                <p className="text-sm font-bold uppercase text-rose-500">Ejecución Paso a Paso</p>
                <ol className="space-y-2 text-base leading-relaxed list-decimal list-inside">
                  {(normalized.stepByStep || []).map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </div>
              <div className={`rounded-2xl border p-5 space-y-4 ${boxCls}`}>
                <div>
                  <p className="text-sm font-bold uppercase text-sky-500">Respiración</p>
                  <p className="mt-1 text-base leading-relaxed">{normalized.breathing}</p>
                </div>
                <div>
                  <p className="text-sm font-bold uppercase text-amber-500">Errores a evitar</p>
                  <ul className="mt-1 space-y-1.5 text-base list-disc list-inside">
                    {(normalized.commonErrors || []).map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Body */}
        {!presentationMode && (
        <div className="flex-1 space-y-5 overflow-y-auto p-6 text-xs">
          {/* Taxonomy Grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className={`rounded-xl border p-3 ${boxCls}`}>
              <p className={`text-[10px] font-bold uppercase tracking-wider ${mutedCls}`}>Clasificación</p>
              <p className="mt-1 font-bold">{normalized.exerciseType}</p>
              <p className={`text-[11px] ${mutedCls}`}>
                Dificultad: {normalized.difficulty} · Nivel: {normalized.level}
              </p>
            </div>
            <div className={`rounded-xl border p-3 ${boxCls}`}>
              <p className={`text-[10px] font-bold uppercase tracking-wider ${mutedCls}`}>Biomecánica</p>
              <p className="mt-1 font-bold">{normalized.movementPattern}</p>
              <p className={`text-[11px] ${mutedCls}`}>
                {normalized.laterality} · {normalized.isBodyweight ? 'Peso corporal' : 'Con carga / equipo'}
              </p>
            </div>
            <div className={`rounded-xl border p-3 ${boxCls}`}>
              <p className={`text-[10px] font-bold uppercase tracking-wider ${mutedCls}`}>Musculatura</p>
              <p className="mt-1 font-bold">{normalized.muscleGroup}</p>
              <p className={`text-[11px] ${mutedCls}`}>
                Princ: {(normalized.primaryMuscles || []).join(', ')}
                {(normalized.secondaryMuscles || []).length > 0 &&
                  ` · Sec: ${(normalized.secondaryMuscles || []).join(', ')}`}
              </p>
            </div>
            <div className={`rounded-xl border p-3 ${boxCls}`}>
              <p className={`text-[10px] font-bold uppercase tracking-wider ${mutedCls}`}>Equipamiento & Objetivos</p>
              <p className="mt-1 font-bold">{normalized.equipment}</p>
              <p className={`text-[11px] ${mutedCls}`}>
                Obj: {normalized.primaryObjective}
                {(normalized.secondaryObjectives || []).length > 0 &&
                  ` (+${normalized.secondaryObjectives!.length})`}
              </p>
            </div>
          </div>

          {/* Linked Users / Athletes (optional) */}
          {Array.isArray(normalized.linkedUsers) && normalized.linkedUsers.length > 0 && (
            <div className={`rounded-2xl border p-4 space-y-2 ${boxCls}`}>
              <p className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-rose-500">
                <Users className="h-3.5 w-3.5" />
                Personas vinculadas ({normalized.linkedUsers.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {normalized.linkedUsers.map((person) => (
                  <span
                    key={person.id}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                      isDark ? 'border-white/[0.12] bg-[#121722]' : 'border-slate-300 bg-white'
                    }`}
                  >
                    <span>{person.name}</span>
                    <span className={`font-normal text-[10px] ${mutedCls}`}>· {person.kind}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Centralized Categories & Training Areas Bindings */}
          {(allCategories.length > 0 || normalizeBindings(normalized).length > 0) && (
            <div className={`rounded-2xl border p-4 space-y-2.5 ${boxCls}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold uppercase tracking-wider text-rose-500">
                  Categorías & Áreas de Entrenamiento Vinculadas
                </p>
                {onBindToCategory && activeCategories.length > 0 && !capabilities.isAthleteViewOnly && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <select
                      value={quickCatId}
                      onChange={(e) => setQuickCatId(e.target.value)}
                      className={`rounded-lg border px-2 py-1 text-[11px] ${
                        isDark ? 'border-slate-700 bg-[#121722]' : 'border-slate-300 bg-white'
                      }`}
                    >
                      <option value="">Vincular categoría...</option>
                      {activeCategories.map((c) => {
                        const d = disciplines.find((disc) => disc.id === c.disciplineId);
                        return (
                          <option key={c.id} value={c.id}>
                            {c.name} ({d?.name || 'Disciplina'})
                          </option>
                        );
                      })}
                    </select>
                    <select
                      value={quickAreaId}
                      onChange={(e) => setQuickAreaId(e.target.value)}
                      className={`rounded-lg border px-2 py-1 text-[11px] ${
                        isDark ? 'border-slate-700 bg-[#121722]' : 'border-slate-300 bg-white'
                      }`}
                    >
                      <option value="">Área (opcional)</option>
                      {trainingAreas.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!quickCatId}
                      onClick={() => {
                        const cat = activeCategories.find((c) => c.id === quickCatId);
                        if (!cat) return;
                        onBindToCategory(normalized.id, {
                          sportId: cat.disciplineId,
                          categoryId: cat.id,
                          areaId: quickAreaId || undefined,
                        });
                        setQuickCatId('');
                        setQuickAreaId('');
                      }}
                      className="rounded-lg bg-rose-500 px-2.5 py-1 text-[11px] font-bold text-white disabled:opacity-40"
                    >
                      + Vincular
                    </button>
                  </div>
                )}
              </div>

              {normalizeBindings(normalized).length === 0 ? (
                <p className={`text-[11px] ${mutedCls}`}>
                  Ejercicio transversal (Multi-categoría). Usa «Vincular categoría...» para asignarlo a categorías o áreas específicas sin duplicarlo.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {normalizeBindings(normalized).map((b, idx) => {
                    const resolved = resolveCanonicalCategoryName(
                      b.categoryId,
                      undefined,
                      allCategories
                    );
                    const disc = disciplines.find(
                      (d) => d.id === (b.sportId || resolved.category?.disciplineId)
                    );
                    const area = trainingAreas.find((a) => a.id === b.areaId);
                    const sub = area?.subareas.find((s) => s.id === b.subareaId);
                    return (
                      <span
                        key={`${b.categoryId}_${b.areaId || 'any'}_${idx}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/60 px-2.5 py-1 text-[11px] font-semibold"
                      >
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: resolved.color || area?.color || '#C83246' }}
                        />
                        <span>
                          {disc?.name ? `${disc.name} · ` : ''}
                          {b.categoryId ? resolved.name : 'General'}
                          {resolved.isArchived ? ' (Archivada)' : ''}
                          {area ? ` · ${area.name}` : ''}
                          {sub ? ` (${sub.name})` : ''}
                        </span>
                        {onUnbindFromCategory && !capabilities.isAthleteViewOnly && (
                          <button
                            type="button"
                            onClick={() => onUnbindFromCategory(normalized.id, idx)}
                            className="ml-0.5 text-slate-400 hover:text-rose-400"
                            title="Quitar vínculo"
                          >
                            ×
                          </button>
                        )}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Multimedia Gallery (Firebase Storage + Legacy Media + GIF + Video + PDF + Reference) */}
          <div className={`rounded-2xl border p-4 ${boxCls}`}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-2 font-bold uppercase tracking-wider text-rose-500">
                <Film className="h-4 w-4" />
                Centro Multimedia del Ejercicio
              </p>
              <button
                type="button"
                onClick={() => setLightboxIndex(0)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-[11px] font-bold text-rose-500 hover:bg-rose-500 hover:text-white transition cursor-pointer"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                Ver en pantalla grande
              </button>
            </div>

            {normalized.imageUrl ||
            normalized.gifUrl ||
            normalized.videoUrl ||
            linkedAssets.length > 0 ||
            legacyMedia.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {normalized.imageUrl && (
                  <div className={`overflow-hidden rounded-xl border ${isDark ? 'border-slate-700 bg-[#121722]' : 'border-slate-200 bg-white'}`}>
                    <button
                      type="button"
                      onClick={() => openMediaByUrl(normalized.imageUrl)}
                      className="group relative block w-full text-left cursor-pointer"
                    >
                      <img
                        src={normalized.imageUrl}
                        alt={normalized.name}
                        className="h-44 w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-lg bg-black/70 px-2 py-1 text-[10px] font-bold text-white">
                        <Maximize2 className="h-3 w-3" /> Pantalla grande
                      </span>
                    </button>
                    <div className="p-2 text-[11px] font-semibold">Imagen demostrativa</div>
                  </div>
                )}
                {normalized.gifUrl && (
                  <div className={`overflow-hidden rounded-xl border ${isDark ? 'border-slate-700 bg-[#121722]' : 'border-slate-200 bg-white'}`}>
                    <button
                      type="button"
                      onClick={() => openMediaByUrl(normalized.gifUrl)}
                      className="group relative block w-full text-left cursor-pointer"
                    >
                      <img
                        src={normalized.gifUrl}
                        alt={`${normalized.name} GIF`}
                        className="h-44 w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-lg bg-black/70 px-2 py-1 text-[10px] font-bold text-white">
                        <Maximize2 className="h-3 w-3" /> Pantalla grande
                      </span>
                    </button>
                    <div className="p-2 text-[11px] font-semibold text-fuchsia-400">GIF Animado</div>
                  </div>
                )}
                {normalized.videoUrl && (
                  <div className={`overflow-hidden rounded-xl border ${isDark ? 'border-slate-700 bg-[#121722]' : 'border-slate-200 bg-white'}`}>
                    <div className="relative">
                      <video src={normalized.videoUrl} controls className="h-44 w-full bg-black object-contain" />
                      <button
                        type="button"
                        onClick={() => openMediaByUrl(normalized.videoUrl)}
                        className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-lg bg-black/75 px-2 py-1 text-[10px] font-bold text-white hover:bg-rose-500 cursor-pointer"
                      >
                        <Maximize2 className="h-3 w-3" /> Pantalla grande
                      </button>
                    </div>
                    <div className="p-2 text-[11px] font-semibold text-rose-400">Video técnico</div>
                  </div>
                )}

                {linkedAssets.map((asset) => {
                  const src = resolvedUrls[asset.id] || asset.downloadUrl;
                  return (
                    <div
                      key={asset.id}
                      className={`overflow-hidden rounded-xl border ${isDark ? 'border-slate-700 bg-[#121722]' : 'border-slate-200 bg-white'}`}
                    >
                      {asset.mediaType === 'video' ? (
                        <div className="relative">
                          <video src={src} controls className="h-44 w-full bg-black object-contain" />
                          <button
                            type="button"
                            onClick={() => openMediaByUrl(src)}
                            className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-lg bg-black/75 px-2 py-1 text-[10px] font-bold text-white hover:bg-rose-500 cursor-pointer"
                          >
                            <Maximize2 className="h-3 w-3" /> Pantalla grande
                          </button>
                        </div>
                      ) : asset.mediaType === 'pdf' ? (
                        <a
                          href={src}
                          target="_blank"
                          rel="noreferrer"
                          className="flex h-44 flex-col items-center justify-center gap-2 bg-slate-900/40 p-4 text-center hover:bg-slate-900/60"
                        >
                          <FileText className="h-10 w-10 text-emerald-400" />
                          <span className="font-semibold">Abrir PDF Técnico</span>
                          <span className={`text-[10px] ${mutedCls}`}>{asset.fileName}</span>
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openMediaByUrl(src)}
                          className="group relative block w-full cursor-pointer"
                        >
                          <img src={src} alt={asset.title} className="h-44 w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                          <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-lg bg-black/70 px-2 py-1 text-[10px] font-bold text-white">
                            <Maximize2 className="h-3 w-3" /> Pantalla grande
                          </span>
                        </button>
                      )}
                      <div className="p-2">
                        <p className="truncate font-semibold">{asset.title}</p>
                        {asset.description && (
                          <p className={`truncate text-[10px] ${mutedCls}`}>{asset.description}</p>
                        )}
                      </div>
                    </div>
                  );
                })}

                {legacyMedia.map((att) => (
                  <div
                    key={att.id}
                    className={`overflow-hidden rounded-xl border ${isDark ? 'border-slate-700 bg-[#121722]' : 'border-slate-200 bg-white'}`}
                  >
                    {att.kind === 'video' && att.dataUrl ? (
                      <div className="relative">
                        <video src={att.dataUrl} controls className="h-44 w-full bg-black object-contain" />
                        <button
                          type="button"
                          onClick={() => openMediaByUrl(att.dataUrl)}
                          className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-lg bg-black/75 px-2 py-1 text-[10px] font-bold text-white hover:bg-rose-500 cursor-pointer"
                        >
                          <Maximize2 className="h-3 w-3" /> Pantalla grande
                        </button>
                      </div>
                    ) : att.dataUrl ? (
                      <button
                        type="button"
                        onClick={() => openMediaByUrl(att.dataUrl)}
                        className="group relative block w-full cursor-pointer"
                      >
                        <img src={att.dataUrl} alt={att.name} className="h-44 w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                        <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-lg bg-black/70 px-2 py-1 text-[10px] font-bold text-white">
                          <Maximize2 className="h-3 w-3" /> Pantalla grande
                        </span>
                      </button>
                    ) : (
                      <div className="flex h-44 items-center justify-center p-3 text-center text-[11px]">
                        Archivo previo registrado ({att.name})
                      </div>
                    )}
                    <div className="p-2">
                      <p className="truncate font-semibold">{att.name}</p>
                      <p className={`text-[10px] ${mutedCls}`}>Archivo heredado · {att.sizeLabel}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className={`overflow-hidden rounded-xl border ${isDark ? 'border-slate-700 bg-[#121722]' : 'border-slate-200 bg-white'}`}>
                <button
                  type="button"
                  onClick={() => setLightboxIndex(0)}
                  className="group relative block w-full text-left cursor-pointer"
                >
                  <img
                    src={mediaSummary.referenceFallback.url}
                    alt={normalized.name}
                    className="h-48 w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                  <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-lg bg-black/75 px-2.5 py-1 text-[11px] font-bold text-white">
                    <Maximize2 className="h-3.5 w-3.5" /> Pantalla grande
                  </span>
                  <div className="absolute inset-x-4 bottom-3 text-white">
                    <p className="font-mono text-[10px] font-bold uppercase text-rose-500">
                      Vista de referencia · {normalized.discipline}
                    </p>
                    <p className="text-sm font-bold">{mediaSummary.referenceFallback.subtitle}</p>
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* Description + Initial Position + Breathing */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className={`rounded-2xl border p-4 ${boxCls}`}>
              <p className="font-bold uppercase tracking-wider text-rose-500">Descripción General</p>
              <p className="mt-1.5 leading-relaxed">{normalized.description}</p>
              <p className="mt-3 font-bold uppercase tracking-wider text-sky-400">Posición Inicial</p>
              <p className="mt-1 leading-relaxed">{normalized.initialPosition}</p>
              <p className="mt-3 flex items-center gap-1.5 font-bold uppercase tracking-wider text-cyan-400">
                <Wind className="h-3.5 w-3.5" />
                Respiración
              </p>
              <p className="mt-1 leading-relaxed">{normalized.breathing}</p>
            </div>

            <div className={`rounded-2xl border p-4 ${boxCls}`}>
              <p className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Ejecución Paso a Paso
              </p>
              <ol className="mt-2 list-decimal space-y-1.5 pl-4">
                {(normalized.stepByStep || []).map((st, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {st}
                  </li>
                ))}
              </ol>

              <p className="mt-4 flex items-center gap-1.5 font-bold uppercase tracking-wider text-rose-400">
                <AlertTriangle className="h-3.5 w-3.5" />
                Errores Frecuentes
              </p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4">
                {(normalized.commonErrors || []).map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Recommendations + Precautions */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className={`rounded-2xl border p-4 ${boxCls}`}>
              <p className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-amber-400">
                <Activity className="h-3.5 w-3.5" />
                Recomendaciones Técnicas
              </p>
              <p className="mt-1.5 leading-relaxed">{normalized.technicalRecommendations}</p>
            </div>
            <div className={`rounded-2xl border p-4 ${boxCls}`}>
              <p className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-rose-400">
                <ShieldAlert className="h-3.5 w-3.5" />
                Precauciones y Contraindicaciones
              </p>
              <p className="mt-1.5 leading-relaxed">{normalized.precautions}</p>
            </div>
          </div>

          {/* Recommended Parameters */}
          <div className={`rounded-2xl border p-4 ${boxCls}`}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="font-bold uppercase tracking-wider text-rose-500">
                Parámetros Recomendados (Editables al insertar en sesión)
              </p>
              <span className={`text-[11px] ${mutedCls}`}>
                Frecuencia sugerida: <strong>{rp.frequency || '2x / semana'}</strong>
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 lg:grid-cols-10">
              {[
                { label: 'Series', val: String(rp.sets ?? 4) },
                { label: 'Reps / Métrica', val: rp.reps || normalized.targetMetric },
                { label: 'Carga', val: rp.load || '-' },
                { label: 'Tiempo', val: rp.time || `${normalized.defaultDurationMin} min` },
                { label: 'Distancia', val: rp.distance || 'N/A' },
                { label: 'Descanso', val: rp.rest || '90 s' },
                { label: 'Intensidad', val: rp.intensity || 'Media' },
                { label: 'RPE', val: `${rp.rpe ?? normalized.defaultRpe}/10` },
                { label: 'RIR', val: String(rp.rir ?? 2) },
                { label: 'Tempo', val: rp.tempo || '2-0-X-0' },
              ].map((cell) => (
                <div
                  key={cell.label}
                  className={`rounded-xl border p-2.5 ${
                    isDark ? 'border-slate-800 bg-[#121722]' : 'border-slate-200 bg-white'
                  }`}
                >
                  <p className={`text-[10px] uppercase ${mutedCls}`}>{cell.label}</p>
                  <p className="mt-0.5 truncate font-mono text-xs font-bold tabular-nums">{cell.val}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Progressions & Variants Connections */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className={`rounded-2xl border p-4 ${boxCls}`}>
              <div className="mb-2 flex items-center justify-between">
                <p className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-sky-400">
                  <GitBranch className="h-4 w-4" />
                  Progresión ({progNode?.level || normalized.progressionLevel})
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenProgressionTree(normalized.id);
                  }}
                  className="text-[11px] font-semibold text-rose-500 hover:underline"
                >
                  Abrir Árbol Visual
                </button>
              </div>
              {prevExercises.length > 0 && (
                <div className="mb-2">
                  <p className={`text-[11px] font-semibold ${mutedCls}`}>Ejercicios anteriores (regresión):</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {prevExercises.map((pe) => (
                      <button
                        key={pe.id}
                        type="button"
                        onClick={() => onSelectExercise(pe)}
                        className="rounded-lg border border-slate-700/70 px-2 py-1 text-[11px] font-semibold hover:border-rose-500"
                      >
                        ← {pe.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {nextExercises.length > 0 && (
                <div>
                  <p className={`text-[11px] font-semibold ${mutedCls}`}>Siguientes progresiones:</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {nextExercises.map((ne) => (
                      <button
                        key={ne.id}
                        type="button"
                        onClick={() => onSelectExercise(ne)}
                        className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-[11px] font-semibold text-emerald-400 hover:border-emerald-400"
                      >
                        → {ne.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {prevExercises.length === 0 && nextExercises.length === 0 && (
                <p className={mutedCls}>
                  Sin nodos vinculados aún en el árbol. Puedes enlazar ejercicios anteriores/siguientes en el Árbol de Progresiones.
                </p>
              )}
            </div>

            <div className={`rounded-2xl border p-4 ${boxCls}`}>
              <p className="mb-2 flex items-center gap-1.5 font-bold uppercase tracking-wider text-violet-400">
                <Layers className="h-4 w-4" />
                Variantes y Etiquetas
              </p>
              {linkedVariantDocs.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {linkedVariantDocs.map(({ link, exercise: vx }) => (
                    <button
                      key={link.id}
                      type="button"
                      onClick={() => vx && onSelectExercise(vx)}
                      className="rounded-lg border border-violet-500/40 bg-violet-500/10 px-2.5 py-1 text-[11px] font-semibold text-violet-300 hover:border-violet-400"
                    >
                      {vx?.name} ({link.relationLabel})
                    </button>
                  ))}
                </div>
              )}
              <ul className="list-disc space-y-1 pl-4">
                {(normalized.variants || []).map((v, i) => (
                  <li key={i}>{v}</li>
                ))}
              </ul>
              {(normalized.tags || []).length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {normalized.tags?.map((t) => (
                    <span
                      key={t}
                      className="rounded-md border border-slate-700/60 px-2 py-0.5 font-mono text-[10px]"
                    >
                      #{t}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
        )}
      </div>

      {/* Fullscreen Media Lightbox (Images, GIFs & Videos) */}
      <ExerciseMediaLightboxModal
        isOpen={lightboxIndex !== null}
        title={normalized.name}
        subtitle={`${normalized.code} · ${normalized.discipline}`}
        items={
          mediaSummary.items.some((i) => i.kind !== 'pdf')
            ? mediaSummary.items
            : [mediaSummary.referenceFallback]
        }
        initialIndex={lightboxIndex ?? 0}
        onClose={() => setLightboxIndex(null)}
      />
    </div>
  );
};
