import React, { useMemo } from 'react';
import {
  Activity,
  ArrowRight,
  Calculator,
  Disc,
  Droplets,
  Dumbbell,
  Flame,
  FolderHeart,
  Gauge,
  HeartPulse,
  Image as ImageIcon,
  Layers,
  Shuffle,
  Star,
  Timer,
  Users,
} from 'lucide-react';
import type { SportToolTab } from './SportToolsModal';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getEntityMedia } from '../../../lib/mediaUtils';
import { PlanningMediaAsset } from '../../../lib/planningMedia';
import {
  EXERCISE_BLOCK_TYPES,
  ExerciseCatalogItem,
} from '../../../lib/planningUtils';
import {
  ExerciseCategoryRecord,
  ExerciseCollectionRecord,
} from '../../../lib/exerciseLibraryUtils';
import { CrimsonSectionBanner, NeonArenaCard, resolveSportCardVisual } from '../shared/NeonArenaCard';

interface ExerciseDashboardTabProps {
  isDark: boolean;
  exercises: ExerciseCatalogItem[];
  mediaAssets: PlanningMediaAsset[];
  collections: ExerciseCollectionRecord[];
  categories?: ExerciseCategoryRecord[];
  capabilities?: unknown;
  onCreateNew?: () => void;
  onOpenImport?: () => void;
  onOpenProgressions?: () => void;
  onOpenMediaFilter: () => void;
  onOpenAI?: () => void;
  onFilterBySport: (sport: string) => void;
  onFilterByScope: (scope: 'all' | 'global' | 'institutional' | 'personal' | 'favorites') => void;
  onOpenBlockCategory?: (categoryName: string, description?: string, color?: string) => void;
  onInspectExercise: (ex: ExerciseCatalogItem) => void;
  onNavigatePlanning?: () => void;
  onOpenSportTool?: (tab: SportToolTab) => void;
  onOpenCircuitGenerator?: () => void;
  onFilterByLinkedUser?: (userId: string) => void;
  onFilterByMuscleGroup?: (muscleGroup: string) => void;
}

export const ExerciseDashboardTab: React.FC<ExerciseDashboardTabProps> = ({
  isDark,
  exercises,
  mediaAssets,
  collections,
  categories = [],
  onOpenMediaFilter,
  onFilterBySport,
  onFilterByScope,
  onOpenBlockCategory,
  onInspectExercise,
  onOpenSportTool,
  onOpenCircuitGenerator,
  onFilterByLinkedUser,
  onFilterByMuscleGroup,
}) => {
  const cardCls = isDark
    ? 'bg-[#121722] border-white/[0.08] text-slate-100 shadow-[var(--sp-card-shadow)]'
    : 'bg-white border-slate-200/80 text-slate-900 shadow-[var(--sp-card-shadow)]';
  const subCardCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-200'
    : 'bg-slate-50 border-slate-200/80 text-slate-800';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-600';

  const blockCategories = useMemo(() => {
    const defaults = EXERCISE_BLOCK_TYPES.map((name) => {
      const match = categories.find((c) => c.name.toLowerCase() === name.toLowerCase());
      return {
        name,
        description: match?.description || 'Categoría técnica de entrenamiento',
        color: match?.color || '#C83246',
      };
    });
    const customs = categories
      .filter((c) => !EXERCISE_BLOCK_TYPES.some((b) => b.toLowerCase() === c.name.toLowerCase()))
      .map((c) => ({
        name: c.name,
        description: c.description || 'Categoría personalizada',
        color: c.color || '#3B7DDD',
      }));
    return [...defaults, ...customs].map((item) => ({
      ...item,
      count: exercises.filter(
        (ex) =>
          ex.blockType === item.name ||
          ex.category === item.name ||
          (ex.tags || []).some((t) => t.toLowerCase() === item.name.toLowerCase())
      ).length,
    }));
  }, [categories, exercises]);

  const stats = useMemo(() => {
    let personal = 0;
    let institutional = 0;
    let globalCount = 0;
    let favorites = 0;
    let withImage = 0;
    let withVideo = 0;
    let withGif = 0;
    const bySportMap = new Map<string, number>();

    exercises.forEach((ex) => {
      const scope = ex.scope || 'institutional';
      if (scope === 'personal') personal += 1;
      else if (scope === 'global') globalCount += 1;
      else institutional += 1;

      if (ex.isFavorite) favorites += 1;

      const linkedAssets = mediaAssets.filter(
        (m) => ex.mediaAssetIds?.includes(m.id) || m.relatedExerciseIds.includes(ex.id)
      );
      const legacy = getEntityMedia(ex.id);

      const hasImg =
        Boolean(ex.imageUrl) ||
        linkedAssets.some((m) => m.mediaType === 'image') ||
        legacy.some((l) => l.kind === 'image');
      const hasVid =
        Boolean(ex.videoUrl) ||
        linkedAssets.some((m) => m.mediaType === 'video') ||
        legacy.some((l) => l.kind === 'video');
      const hasGifFile =
        Boolean(ex.gifUrl) ||
        linkedAssets.some((m) => m.mediaType === 'gif') ||
        legacy.some((l) => l.kind === 'gif');

      if (hasImg) withImage += 1;
      if (hasVid) withVideo += 1;
      if (hasGifFile) withGif += 1;

      const sportName = ex.discipline || 'Multi-deporte';
      bySportMap.set(sportName, (bySportMap.get(sportName) || 0) + 1);
    });

    const bySport = Array.from(bySportMap.entries())
      .map(([sport, count]) => ({ sport, count }))
      .sort((a, b) => b.count - a.count);

    const recent = [...exercises]
      .sort((a, b) => (b.createdAtISO || '').localeCompare(a.createdAtISO || ''))
      .slice(0, 6);

    const byMuscleMap = new Map<string, number>();
    const byPatternMap = new Map<string, number>();
    const byDifficultyMap = new Map<string, number>();
    const linkedPeopleMap = new Map<string, { id: string; name: string; kind: string; count: number }>();

    exercises.forEach((ex) => {
      if (ex.muscleGroup) byMuscleMap.set(ex.muscleGroup, (byMuscleMap.get(ex.muscleGroup) || 0) + 1);
      if (ex.movementPattern) byPatternMap.set(ex.movementPattern, (byPatternMap.get(ex.movementPattern) || 0) + 1);
      if (ex.difficulty) byDifficultyMap.set(ex.difficulty, (byDifficultyMap.get(ex.difficulty) || 0) + 1);
      (ex.linkedUsers || []).forEach((u) => {
        const prev = linkedPeopleMap.get(u.id);
        if (prev) prev.count += 1;
        else linkedPeopleMap.set(u.id, { id: u.id, name: u.name, kind: u.kind, count: 1 });
      });
    });

    const byMuscle = Array.from(byMuscleMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
    const byPattern = Array.from(byPatternMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
    const byDifficulty = Array.from(byDifficultyMap.entries()).map(([name, count]) => ({ name, count }));
    const linkedPeople = Array.from(linkedPeopleMap.values()).sort((a, b) => b.count - a.count);

    return {
      total: exercises.length,
      personal,
      institutional,
      globalCount,
      favorites,
      withImage,
      withVideo,
      withGif,
      bySport,
      byMuscle,
      byPattern,
      byDifficulty,
      linkedPeople,
      recent,
      blockCategories,
    };
  }, [exercises, mediaAssets, blockCategories]);

  const summaryKpis = [
    {
      label: 'Total de Ejercicios',
      value: stats.total,
      sub: `${stats.globalCount} globales · ${stats.bySport.length} deportes`,
      icon: Dumbbell,
      accent: 'text-rose-500',
      onClick: () => onFilterByScope('all'),
    },
    {
      label: 'Institucionales y Personales',
      value: stats.institutional + stats.personal,
      sub: `${stats.institutional} institucionales · ${stats.personal} personales`,
      icon: Layers,
      accent: 'text-emerald-400',
      onClick: () => onFilterByScope('institutional'),
    },
    {
      label: 'Favoritos y Colecciones',
      value: stats.favorites,
      sub: `${collections.length} colecciones organizadas`,
      icon: Star,
      accent: 'text-amber-400',
      onClick: () => onFilterByScope('favorites'),
    },
    {
      label: 'Fichas con Multimedia',
      value: stats.withImage + stats.withVideo + stats.withGif,
      sub: `${stats.withImage} img · ${stats.withVideo} video · ${stats.withGif} GIF`,
      icon: ImageIcon,
      accent: 'text-sky-400',
      onClick: onOpenMediaFilter,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Segmented Athletic Metric Band */}
      <div
        className={`rounded-2xl border overflow-hidden grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x shadow-[var(--sp-card-shadow)] ${
          isDark
            ? 'border-white/[0.08] bg-[#121722] divide-white/[0.08]'
            : 'border-slate-200/80 bg-white divide-slate-200/80'
        }`}
      >
        {summaryKpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={kpi.onClick}
              className="group p-4 text-left transition-colors hover:bg-rose-500/[0.04] cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className={`text-xs font-medium ${mutedCls}`}>{kpi.label}</span>
                <Icon className={`h-4 w-4 ${kpi.accent}`} />
              </div>
              <p className="mt-1.5 font-mono text-2xl font-extrabold tracking-tight tabular-nums">
                {kpi.value}
              </p>
              <p className={`mt-1 text-[11px] leading-snug ${mutedCls}`}>{kpi.sub}</p>
            </button>
          );
        })}
      </div>

      {/* Quick Sport Tools Strip */}
      {(onOpenSportTool || onOpenCircuitGenerator) && (
        <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-rose-500" />
              <h3 className="text-sm font-bold">Herramientas Deportivas Rápidas</h3>
            </div>
            <span className={`text-[11px] ${mutedCls}`}>
              Cálculo y cronómetro local instantáneo
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {onOpenSportTool && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenSportTool('1rm')}
                  className={`flex items-center gap-2 rounded-xl border p-2.5 text-left text-xs font-semibold hover:border-rose-500 transition cursor-pointer ${subCardCls}`}
                >
                  <Calculator className="h-4 w-4 text-rose-500 shrink-0" />
                  <span className="truncate">Calc. 1RM</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenSportTool('plates')}
                  className={`flex items-center gap-2 rounded-xl border p-2.5 text-left text-xs font-semibold hover:border-sky-500 transition cursor-pointer ${subCardCls}`}
                >
                  <Disc className="h-4 w-4 text-sky-500 shrink-0" />
                  <span className="truncate">Discos Barra</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenSportTool('pacer')}
                  className={`flex items-center gap-2 rounded-xl border p-2.5 text-left text-xs font-semibold hover:border-emerald-500 transition cursor-pointer ${subCardCls}`}
                >
                  <Timer className="h-4 w-4 text-emerald-500 shrink-0" />
                  <span className="truncate">Tempo / HIIT</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenSportTool('zones')}
                  className={`flex items-center gap-2 rounded-xl border p-2.5 text-left text-xs font-semibold hover:border-amber-500 transition cursor-pointer ${subCardCls}`}
                >
                  <HeartPulse className="h-4 w-4 text-amber-500 shrink-0" />
                  <span className="truncate">FC / VAM</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenSportTool('tests')}
                  className={`flex items-center gap-2 rounded-xl border p-2.5 text-left text-xs font-semibold hover:border-cyan-500 transition cursor-pointer ${subCardCls}`}
                >
                  <Gauge className="h-4 w-4 text-cyan-500 shrink-0" />
                  <span className="truncate">Tests Físicos</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenSportTool('hydration')}
                  className={`flex items-center gap-2 rounded-xl border p-2.5 text-left text-xs font-semibold hover:border-blue-500 transition cursor-pointer ${subCardCls}`}
                >
                  <Droplets className="h-4 w-4 text-blue-500 shrink-0" />
                  <span className="truncate">Gasto & Agua</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenSportTool('ramp')}
                  className={`flex items-center gap-2 rounded-xl border p-2.5 text-left text-xs font-semibold hover:border-orange-500 transition cursor-pointer ${subCardCls}`}
                >
                  <Flame className="h-4 w-4 text-orange-500 shrink-0" />
                  <span className="truncate">Calentamiento</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenSportTool('converter')}
                  className={`flex items-center gap-2 rounded-xl border p-2.5 text-left text-xs font-semibold hover:border-violet-500 transition cursor-pointer ${subCardCls}`}
                >
                  <Layers className="h-4 w-4 text-violet-500 shrink-0" />
                  <span className="truncate">Conversores</span>
                </button>
              </>
            )}
            {onOpenCircuitGenerator && (
              <button
                type="button"
                onClick={onOpenCircuitGenerator}
                className="flex items-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-500 p-2.5 text-left text-xs font-bold text-white transition cursor-pointer"
              >
                <Shuffle className="h-4 w-4 shrink-0" />
                <span className="truncate">Armar Circuito</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Clickable Technical Block Categories -> Opens Full Window */}
      {onOpenBlockCategory && (
        <div className={`rounded-2xl border p-5 space-y-4 ${cardCls}`}>
          <CrimsonSectionBanner
            title="Categorías de Ejercicios (Bloques Técnicos)"
            subtitle="Haz clic en cualquier bloque para abrir la ventana completa con todos sus ejercicios y fichas técnicas"
            icon={<Dumbbell className="h-4 w-4 text-white" />}
            helpId="ejercicios.bloques_tecnicos"
            rightSlot={
              <span className="px-2.5 py-1 rounded-lg bg-black/30 border border-white/20 font-mono text-xs font-bold text-white tabular-nums">
                {stats.blockCategories.length} categorías
              </span>
            }
          />
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {stats.blockCategories.map((cat, idx) => {
              const visual = resolveSportCardVisual(cat.name, cat.color, idx);
              return (
                <NeonArenaCard
                  key={cat.name}
                  compact
                  title={cat.name}
                  subtitle={cat.description}
                  eyebrow={`${cat.count} ejercicios disponibles`}
                  imageUrl={visual.imageUrl}
                  accentColor={visual.accentHex}
                  onClick={() => onOpenBlockCategory(cat.name, cat.description, visual.accentHex)}
                  topLeftSlot={
                    <span className="px-2 py-0.5 rounded-md bg-black/65 border border-white/15 font-mono text-[10px] font-bold text-white tabular-nums backdrop-blur-xs">
                      {cat.count} fichas
                    </span>
                  }
                />
              );
            })}
          </div>
        </div>
      )}

      {/* Sport Breakdown + Recently Added */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Breakdown by sport */}
        <div className={`rounded-2xl border p-5 lg:col-span-7 ${cardCls}`}>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold">Distribución por Deporte / Disciplina</h3>
              <p className={`text-xs ${mutedCls}`}>
                Haz clic en una disciplina para filtrar directamente el catálogo técnico.
              </p>
            </div>
            <span className="font-mono text-xs font-bold text-rose-500 tabular-nums">
              {stats.bySport.length} disciplinas
            </span>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.bySport.slice(0, 8)}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1e293b' : '#e2e8f0'} />
                <XAxis
                  dataKey="sport"
                  stroke={isDark ? '#94a3b8' : '#64748b'}
                  fontSize={11}
                  tickLine={false}
                />
                <YAxis
                  stroke={isDark ? '#94a3b8' : '#64748b'}
                  fontSize={11}
                  allowDecimals={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#182032' : '#ffffff',
                    borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0',
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="count" name="Ejercicios" fill="#C83246" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {stats.bySport.map((item) => (
              <button
                key={item.sport}
                type="button"
                onClick={() => onFilterBySport(item.sport)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition hover:border-rose-500 cursor-pointer ${subCardCls}`}
              >
                {item.sport}{' '}
                <span className="ml-1 font-mono text-rose-500 tabular-nums">{item.count}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Recently added + Collections snapshot */}
        <div className={`rounded-2xl border overflow-hidden lg:col-span-5 ${cardCls}`}>
          <div
            className={`flex items-center justify-between px-5 py-4 border-b ${
              isDark ? 'border-slate-800/80' : 'border-slate-200'
            }`}
          >
            <div>
              <h3 className="text-sm font-bold">Recientemente Agregados</h3>
              <p className={`text-xs ${mutedCls}`}>Últimas fichas incorporadas o actualizadas.</p>
            </div>
            <span className={`inline-flex items-center gap-1 text-xs font-mono ${mutedCls}`}>
              <FolderHeart className="h-3.5 w-3.5 text-rose-500" />
              {collections.length} colecciones
            </span>
          </div>

          <div className={`divide-y ${isDark ? 'divide-slate-800/80' : 'divide-slate-200'}`}>
            {stats.recent.map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => onInspectExercise(ex)}
                className="group flex w-full items-center justify-between gap-3 px-5 py-3 text-left transition-colors hover:bg-rose-500/[0.04] cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="font-mono font-bold text-rose-500">{ex.code}</span>
                    <span className={mutedCls}>
                      · {ex.discipline} · {ex.scope === 'global' ? 'Global' : ex.scope === 'personal' ? 'Personal' : 'Institucional'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs font-bold leading-snug break-words group-hover:text-rose-500 transition-colors">
                    {ex.name}
                  </p>
                  <p className={`text-[11px] leading-snug ${mutedCls}`}>
                    {ex.muscleGroup} · {ex.recommendedParams?.reps || ex.targetMetric}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 shrink-0 text-[11px] font-semibold text-rose-500">
                  Abrir <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Muscle Coverage + Movement Patterns + Linked Athletes */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Muscle coverage */}
        <div className={`rounded-2xl border p-5 space-y-3 lg:col-span-5 ${cardCls}`}>
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold">Cobertura por Grupo Muscular</h3>
              <p className={`text-xs ${mutedCls}`}>Haz clic para filtrar el catálogo.</p>
            </div>
            <span className="font-mono text-xs font-bold text-rose-500 tabular-nums">
              {stats.byMuscle.length} grupos
            </span>
          </div>
          <div className="space-y-2">
            {stats.byMuscle.slice(0, 7).map((m) => {
              const pct = stats.total > 0 ? Math.round((m.count / stats.total) * 100) : 0;
              return (
                <button
                  key={m.name}
                  type="button"
                  onClick={() => onFilterByMuscleGroup?.(m.name)}
                  className="w-full text-left space-y-1 group cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold group-hover:text-rose-500 transition-colors">{m.name}</span>
                    <span className={`font-mono text-[11px] tabular-nums ${mutedCls}`}>
                      {m.count} ({pct}%)
                    </span>
                  </div>
                  <div className={`h-2 rounded-full overflow-hidden ${isDark ? 'bg-white/[0.08]' : 'bg-slate-200'}`}>
                    <div
                      className="h-full rounded-full bg-rose-500 transition-all"
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Patterns & Difficulty */}
        <div className={`rounded-2xl border p-5 space-y-4 lg:col-span-3 ${cardCls}`}>
          <div>
            <h3 className="text-sm font-bold">Patrones y Nivel</h3>
            <p className={`text-xs ${mutedCls}`}>Equilibrio de la biblioteca.</p>
          </div>
          <div className="space-y-2">
            {stats.byPattern.map((p) => (
              <div key={p.name} className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-xs ${subCardCls}`}>
                <span className="truncate font-medium">{p.name}</span>
                <span className="font-mono font-bold text-rose-500 tabular-nums">{p.count}</span>
              </div>
            ))}
          </div>
          {stats.byDifficulty.length > 0 && (
            <div className={`pt-3 border-t flex flex-wrap gap-1.5 ${isDark ? 'border-white/[0.08]' : 'border-slate-200'}`}>
              {stats.byDifficulty.map((d) => (
                <span key={d.name} className={`rounded-lg border px-2 py-1 text-[11px] font-semibold ${subCardCls}`}>
                  {d.name}: <span className="font-mono text-rose-500">{d.count}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Linked Athletes / Users Matrix */}
        <div className={`rounded-2xl border p-5 space-y-3 lg:col-span-4 ${cardCls}`}>
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold flex items-center gap-1.5">
                <Users className="h-4 w-4 text-rose-500" />
                Personas con Ejercicios
              </h3>
              <p className={`text-xs ${mutedCls}`}>Accesos directos a fichas vinculadas.</p>
            </div>
            <span className="font-mono text-xs font-bold text-rose-500 tabular-nums">
              {stats.linkedPeople.length}
            </span>
          </div>
          {stats.linkedPeople.length === 0 ? (
            <p className={`text-xs py-6 text-center ${mutedCls}`}>
              Aún no hay ejercicios vinculados a deportistas o alumnos. Al crear o editar un ejercicio puedes asignarlo opcionalmente.
            </p>
          ) : (
            <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
              {stats.linkedPeople.map((person) => (
                <button
                  key={person.id}
                  type="button"
                  onClick={() => onFilterByLinkedUser?.(person.id)}
                  className={`w-full flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs hover:border-rose-500 transition cursor-pointer ${subCardCls}`}
                >
                  <div className="min-w-0">
                    <p className="font-bold truncate">{person.name}</p>
                    <p className={`text-[10px] truncate ${mutedCls}`}>{person.kind}</p>
                  </div>
                  <span className="font-mono text-[11px] font-bold text-rose-500 whitespace-nowrap shrink-0">
                    {person.count} ej. →
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
