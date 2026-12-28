import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  Check,
  Clock,
  Compass,
  Filter,
  Layers,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  Target,
  Users,
  X,
} from 'lucide-react';
import { ExerciseCatalogItem, normalizeExerciseItem } from '../../../lib/planningUtils';
import {
  buildTacticalStepsFromProject,
  convertArenaProjectToExerciseItem,
  CuadernoDtTacticalSketch,
  loadCuadernoDtTacticalSketches,
  loadTacticalArenaProjects,
  loadTacticalArenaProjectsFromFirestore,
  mergeTacticalProjectsByRecency,
  renderTacticalProjectThumbnailDataUrl,
  SPORT_FIELD_SPECS,
  TacticalArenaProject,
  TacticalSportId,
} from '../../../lib/tacticalArenaUtils';

export interface TacticalImportSelectionPayload {
  project: TacticalArenaProject | null;
  converted: ExerciseCatalogItem;
  image2dDataUrl: string;
  image3dDataUrl?: string;
  chosenImageDataUrl: string;
  preferredMode: '2d' | '3d';
  sourceLabel: string;
}

interface TacticalBoardImportModalProps {
  isOpen: boolean;
  isDark: boolean;
  institutionId: string;
  onClose: () => void;
  onSelectImport: (payload: TacticalImportSelectionPayload) => void;
}

function loadLinkedExerciseBoardsFallback(institutionId: string): TacticalArenaProject[] {
  if (typeof localStorage === 'undefined') return [];
  const results: TacticalArenaProject[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith('sportpro_exercise_board_')) continue;
      const raw = localStorage.getItem(k);
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw) as TacticalArenaProject;
        if (
          parsed &&
          parsed.id &&
          Array.isArray(parsed.players) &&
          (!parsed.institutionId || parsed.institutionId === institutionId)
        ) {
          results.push(parsed);
        }
      } catch {
        // skip invalid
      }
    }
  } catch {
    // ignore storage access issues
  }
  return results;
}

function convertSketchToProjectAndExercise(
  sketch: CuadernoDtTacticalSketch,
  institutionId: string
): { project: TacticalArenaProject; converted: ExerciseCatalogItem } {
  const now = new Date().toISOString();
  const homePlayers = sketch.pitchMarkers
    .filter((m) => m.kind === 'home')
    .map((m, i) => ({
      id: `sk_h_${i}`,
      name: m.label || `J${i + 1}`,
      number: String(i + 1),
      roleLabel: 'JUG',
      lineGroup: 'Mediocampistas' as const,
      team: 'A' as const,
      visible: true,
      x: m.x,
      z: m.y,
      yawDeg: 90,
      keypoints: [],
    }));
  const awayPlayers = sketch.pitchMarkers
    .filter((m) => m.kind === 'away')
    .map((m, i) => ({
      id: `sk_a_${i}`,
      name: m.label || `R${i + 1}`,
      number: String(i + 1),
      roleLabel: 'RIV',
      lineGroup: 'Mediocampistas' as const,
      team: 'B' as const,
      visible: true,
      x: m.x,
      z: m.y,
      yawDeg: -90,
      keypoints: [],
    }));
  const balls = sketch.pitchMarkers
    .filter((m) => m.kind === 'ball')
    .map((m, i) => ({
      id: `sk_b_${i}`,
      label: m.label || 'Balón',
      x: m.x,
      y: 0.115,
      z: m.y,
      color: '#ffffff',
      visible: true,
      keypoints: [],
    }));
  const zones = sketch.pitchMarkers
    .filter((m) => m.kind === 'zone')
    .map((m, i) => ({
      id: `sk_z_${i}`,
      kind: 'circle' as const,
      label: m.label || 'Zona',
      color: '#fbbf24',
      opacity: 0.28,
      points: [
        { x: m.x, z: m.y },
        { x: Math.min(96, m.x + 8), z: m.y },
      ],
      visible: true,
    }));

  const synthProject: TacticalArenaProject = {
    id: `sketch_${sketch.id}`,
    title: sketch.title,
    moduleOrigin: sketch.category.toLowerCase().includes('abp') ? 'abp_balon_parado' : 'tactica',
    sportId: 'futbol',
    categoryName: sketch.category || 'General',
    areaName: 'Táctica',
    objective: sketch.title,
    description: sketch.content || `Ejercicio táctico importado desde Cuaderno DT (${sketch.title}).`,
    durationMin: 15,
    intensity: 'Media',
    tags: sketch.tags.length > 0 ? sketch.tags.map((t) => t.replace(/^#/, '')) : ['Táctica', 'Cuaderno DT'],
    coachNotes: sketch.content || 'Respetar ocupación de espacios y perfiles orientados.',
    coachingRules: 'Controlar pausas entre series para sostener precisión técnica.',
    progressions: 'Limitar toques o incorporar presión tras pérdida.',
    dateISO: sketch.dateISO,
    ownerName: sketch.author,
    institutionId,
    durationSec: 12,
    teams: {
      A: { name: 'Equipo Local', primaryColor: '#3B7DDD', secondaryColor: '#f8fafc', shortsColor: '#1e3a8a', socksColor: '#3B7DDD', gkColor: '#2E8B6D', visible: true },
      B: { name: 'Equipo Rival', primaryColor: '#C94040', secondaryColor: '#ffffff', shortsColor: '#7f1d1d', socksColor: '#C94040', gkColor: '#C68A32', visible: true },
    },
    players: [...homePlayers, ...awayPlayers],
    balls,
    objects: [],
    zones,
    strokes: [],
    layers: {
      trajectories: true,
      zones: true,
      indications: true,
      markers: true,
      distances: false,
      influence: false,
      names: true,
    },
    stadium: {
      environment: 'cancha_entrenamiento',
      lighting: 'dia',
      quality: 'alta',
      clubName: 'Club Deportivo',
      crestInitials: 'SP',
      stadiumName: 'Pizarra Cuaderno DT',
      boardColor: '#0b0e14',
      accentColor: '#C83246',
      showCrowd: false,
      showPerimeterAds: false,
      showScoreboard: false,
      showFloodlights: false,
    },
    savedCameras: [],
    thumbnailDataUrl: sketch.thumbnailDataUrl,
    createdAtISO: now,
    updatedAtISO: now,
  };

  const converted = normalizeExerciseItem({
    ...convertArenaProjectToExerciseItem(synthProject, sketch.thumbnailDataUrl),
    stepByStep: buildTacticalStepsFromProject(synthProject),
  });
  return { project: synthProject, converted };
}

export const TacticalBoardImportModal: React.FC<TacticalBoardImportModalProps> = ({
  isOpen,
  isDark,
  institutionId,
  onClose,
  onSelectImport,
}) => {
  const [projects, setProjects] = useState<TacticalArenaProject[]>([]);
  const [sketches, setSketches] = useState<CuadernoDtTacticalSketch[]>([]);
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [search, setSearch] = useState('');
  const [originFilter, setOriginFilter] = useState<'all' | 'tactica' | 'abp' | 'favorites' | 'cuaderno'>('all');
  const [sportFilter, setSportFilter] = useState<'all' | TacticalSportId>('all');
  const [viewModeById, setViewModeById] = useState<Record<string, '2d' | '3d'>>({});

  useEffect(() => {
    if (!isOpen || !institutionId) return;
    let cancelled = false;

    const localArena = loadTacticalArenaProjects(institutionId, '', '', '#C83246', 'tactica');
    const linkedFallbacks = loadLinkedExerciseBoardsFallback(institutionId);
    const initialMerged = mergeTacticalProjectsByRecency(localArena, linkedFallbacks);
    setProjects(initialMerged);
    setSketches(loadCuadernoDtTacticalSketches(institutionId));

    setLoadingCloud(true);
    loadTacticalArenaProjectsFromFirestore(institutionId)
      .then((cloudProjects) => {
        if (cancelled) return;
        if (cloudProjects.length > 0) {
          setProjects((prev) => mergeTacticalProjectsByRecency(cloudProjects, prev));
        }
      })
      .catch(() => {
        // local data stays active
      })
      .finally(() => {
        if (!cancelled) setLoadingCloud(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, institutionId]);

  const projectPreviews = useMemo(() => {
    const map: Record<string, { img2d: string; img3d?: string }> = {};
    for (const p of projects) {
      const img2d = renderTacticalProjectThumbnailDataUrl(p, { width: 800, height: 466 });
      const hasDistinctSavedSnapshot =
        Boolean(p.thumbnailDataUrl) &&
        p.thumbnailDataUrl!.startsWith('data:image/') &&
        p.thumbnailDataUrl !== img2d;
      map[p.id] = {
        img2d: img2d || p.thumbnailDataUrl || '',
        img3d: hasDistinctSavedSnapshot ? p.thumbnailDataUrl : undefined,
      };
    }
    return map;
  }, [projects]);

  const filteredProjects = useMemo(() => {
    if (originFilter === 'cuaderno') return [];
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (originFilter === 'tactica' && p.moduleOrigin !== 'tactica') return false;
      if (originFilter === 'abp' && p.moduleOrigin !== 'abp_balon_parado') return false;
      if (originFilter === 'favorites' && !p.isFavorite) return false;
      if (sportFilter !== 'all' && p.sportId !== sportFilter) return false;
      if (!q) return true;
      const hay = `${p.title} ${p.objective} ${p.description} ${p.categoryName || ''} ${(p.tags || []).join(' ')} ${p.ownerName || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [projects, originFilter, sportFilter, search]);

  const filteredSketches = useMemo(() => {
    if (originFilter !== 'all' && originFilter !== 'cuaderno') return [];
    if (sportFilter !== 'all' && sportFilter !== 'futbol') return [];
    const q = search.trim().toLowerCase();
    return sketches.filter((s) => {
      if (!q) return true;
      return `${s.title} ${s.category} ${s.content} ${s.tags.join(' ')}`.toLowerCase().includes(q);
    });
  }, [sketches, originFilter, sportFilter, search]);

  if (!isOpen) return null;

  const totalCount = projects.length + sketches.length;
  const shownCount = filteredProjects.length + filteredSketches.length;

  const modalBg = isDark
    ? 'bg-[#121722] border-white/[0.12] text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';
  const cardBg = isDark
    ? 'border-white/[0.08] bg-[#0B0E14] hover:border-rose-500/60'
    : 'border-slate-200 bg-slate-50 hover:border-rose-400';
  const inputCls = isDark
    ? 'rounded-xl border border-white/[0.10] bg-[#0B0E14] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-rose-500 focus:outline-none'
    : 'rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-rose-500 focus:outline-none';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-600';

  const handleRefreshCloud = async () => {
    setLoadingCloud(true);
    try {
      const localArena = loadTacticalArenaProjects(institutionId, '', '', '#C83246', 'tactica');
      const linkedFallbacks = loadLinkedExerciseBoardsFallback(institutionId);
      const cloud = await loadTacticalArenaProjectsFromFirestore(institutionId);
      setProjects(mergeTacticalProjectsByRecency(cloud, mergeTacticalProjectsByRecency(localArena, linkedFallbacks)));
      setSketches(loadCuadernoDtTacticalSketches(institutionId));
    } catch {
      // ignore
    } finally {
      setLoadingCloud(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm">
      <div
        className={`flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border shadow-2xl ${modalBg}`}
      >
        {/* Header */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 border-b px-6 py-4 ${
            isDark ? 'border-white/[0.08]' : 'border-slate-200'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/15 text-rose-500">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-rose-500">
                SINCRONIZACIÓN PIZARRA TÁCTICA PRO → EJERCICIO MULTI-DEPORTE
              </p>
              <h3 className="text-base font-display font-bold">
                Importar Ejercicio Creado en Pizarra Táctica
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRefreshCloud}
              disabled={loadingCloud}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                isDark ? 'border-white/[0.10] hover:bg-[#182032]' : 'border-slate-200 hover:bg-slate-100'
              }`}
              title="Actualizar pizarras guardadas"
            >
              {loadingCloud ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-rose-500" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              Sincronizar
            </button>
            <button
              type="button"
              onClick={onClose}
              className={`rounded-xl p-2 cursor-pointer ${
                isDark ? 'hover:bg-[#182032]' : 'hover:bg-slate-100'
              }`}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2.5 border-b px-6 py-3 ${
            isDark ? 'border-white/[0.08] bg-[#0B0E14]/60' : 'border-slate-200 bg-slate-50/70'
          }`}
        >
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: `Todas (${totalCount})` },
              {
                id: 'tactica',
                label: `Pizarra Táctica (${projects.filter((p) => p.moduleOrigin === 'tactica').length})`,
              },
              {
                id: 'abp',
                label: `ABP / Balón Parado (${projects.filter((p) => p.moduleOrigin === 'abp_balon_parado').length})`,
              },
              {
                id: 'favorites',
                label: `Favoritas (${projects.filter((p) => p.isFavorite).length})`,
              },
              ...(sketches.length > 0
                ? [{ id: 'cuaderno', label: `Cuaderno DT (${sketches.length})` }]
                : []),
            ].map((tabItem) => (
              <button
                key={tabItem.id}
                type="button"
                onClick={() => setOriginFilter(tabItem.id as typeof originFilter)}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                  originFilter === tabItem.id
                    ? 'bg-rose-600 text-white'
                    : isDark
                    ? 'bg-[#182032] text-slate-300 hover:text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                }`}
              >
                {tabItem.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar pizarra, objetivo o tag..."
                className={`${inputCls} w-56 pl-8`}
              />
            </div>
            <div className="flex items-center gap-1">
              <Filter className="h-3.5 w-3.5 text-slate-400" />
              <select
                value={sportFilter}
                onChange={(e) => setSportFilter(e.target.value as typeof sportFilter)}
                className={inputCls}
              >
                <option value="all">Todos los deportes</option>
                {(Object.keys(SPORT_FIELD_SPECS) as TacticalSportId[]).map((sid) => (
                  <option key={sid} value={sid}>
                    {SPORT_FIELD_SPECS[sid].label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Body Grid */}
        <div className="flex-1 overflow-y-auto p-6">
          {shownCount === 0 ? (
            <div
              className={`flex flex-col items-center justify-center rounded-2xl border border-dashed p-10 text-center ${
                isDark ? 'border-white/[0.10] bg-[#0B0E14]' : 'border-slate-300 bg-slate-50'
              }`}
            >
              <Compass className="mb-3 h-10 w-10 text-rose-500/70" />
              <h4 className="text-sm font-bold">
                {totalCount === 0
                  ? 'Aún no hay ejercicios guardados en Pizarra Táctica'
                  : 'No se encontraron pizarras con los filtros actuales'}
              </h4>
              <p className={`mt-1.5 max-w-md text-xs ${mutedCls}`}>
                {totalCount === 0
                  ? 'Creá y guardá una jugada o ejercicio en el módulo «Pizarra Táctica PRO 2D/3D» o «ABP / Balón Parado». Al guardarlo, aparecerá acá automáticamente con su diseño real, jugadores, consignas y parámetros.'
                  : 'Probá limpiando la búsqueda o seleccionando otro deporte u origen.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredProjects.map((proj) => {
                const spec = SPORT_FIELD_SPECS[proj.sportId] || SPORT_FIELD_SPECS.futbol;
                const preview = projectPreviews[proj.id] || { img2d: '', img3d: undefined };
                const has3d = Boolean(preview.img3d);
                const selectedMode = viewModeById[proj.id] || (has3d ? '3d' : '2d');
                const activeImage =
                  selectedMode === '3d' && preview.img3d ? preview.img3d : preview.img2d;

                const visA = (proj.players || []).filter((p) => p.visible && p.team === 'A').length;
                const visB = (proj.players || []).filter((p) => p.visible && p.team === 'B').length;
                const visN = (proj.players || []).filter((p) => p.visible && p.team === 'neutral').length;
                const eqCount = (proj.objects || []).filter((o) => o.visible).length;
                const animCount =
                  (proj.players || []).filter((p) => (p.keypoints?.length || 0) > 1).length +
                  (proj.balls || []).filter((b) => (b.keypoints?.length || 0) > 1).length;

                return (
                  <div
                    key={proj.id}
                    className={`group flex flex-col overflow-hidden rounded-2xl border transition ${cardBg}`}
                  >
                    {/* Visual Image of the Created Tactical Exercise */}
                    <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-950">
                      {activeImage ? (
                        <img
                          src={activeImage}
                          alt={proj.title}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs text-slate-500">
                          Vista previa táctica
                        </div>
                      )}

                      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 bg-gradient-to-b from-black/80 via-black/35 to-transparent p-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow">
                            {proj.moduleOrigin === 'abp_balon_parado' ? 'ABP / Balón Parado' : 'Pizarra Táctica'}
                          </span>
                          <span className="rounded-md bg-black/75 px-2 py-0.5 text-[10px] font-semibold text-slate-100 backdrop-blur">
                            {spec.label}
                          </span>
                          {proj.categoryName && (
                            <span className="rounded-md bg-sky-500/80 px-2 py-0.5 text-[10px] font-semibold text-white">
                              {proj.categoryName}
                            </span>
                          )}
                        </div>
                        {proj.isFavorite && (
                          <Star className="h-4 w-4 fill-amber-400 text-amber-400 drop-shadow" />
                        )}
                      </div>

                      {has3d && (
                        <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1 rounded-lg border border-white/20 bg-black/80 p-0.5 backdrop-blur-md">
                          <button
                            type="button"
                            onClick={() =>
                              setViewModeById((prev) => ({ ...prev, [proj.id]: '2d' }))
                            }
                            className={`rounded-md px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                              selectedMode === '2d'
                                ? 'bg-rose-600 text-white'
                                : 'text-slate-300 hover:text-white'
                            }`}
                          >
                            Diagrama 2D
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setViewModeById((prev) => ({ ...prev, [proj.id]: '3d' }))
                            }
                            className={`rounded-md px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                              selectedMode === '3d'
                                ? 'bg-rose-600 text-white'
                                : 'text-slate-300 hover:text-white'
                            }`}
                          >
                            Captura 3D
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Metadata & Complete Import Action */}
                    <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-sm font-bold leading-snug">{proj.title}</h4>
                          <span className="shrink-0 font-mono text-[10px] text-slate-400">
                            {(proj.updatedAtISO || proj.dateISO || '').slice(0, 10)}
                          </span>
                        </div>
                        <p className={`line-clamp-2 text-[11px] ${mutedCls}`}>
                          {proj.description?.trim() ||
                            proj.objective?.trim() ||
                            `Diseño táctico en ${spec.label} con ${visA + visB + visN} jugadores y ${eqCount} elementos.`}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold">
                        <span className="inline-flex items-center gap-1 rounded-md border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-sky-400">
                          <Users className="h-3 w-3" />
                          {visA}v{visB}
                          {visN > 0 ? `+${visN}` : ''}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-emerald-400">
                          <Clock className="h-3 w-3" />
                          {proj.durationMin || 15} min · {proj.durationSec || 12}s anim
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-amber-400">
                          <Activity className="h-3 w-3" />
                          {proj.intensity || 'Media'}
                        </span>
                        {eqCount > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-purple-500/30 bg-purple-500/10 px-2 py-0.5 text-purple-400">
                            <Layers className="h-3 w-3" />
                            {eqCount} elem.
                          </span>
                        )}
                        {animCount > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-rose-400">
                            <Sparkles className="h-3 w-3" />
                            {animCount} mov.
                          </span>
                        )}
                      </div>

                      {(proj.objective || proj.coachNotes) && (
                        <div
                          className={`rounded-xl border px-3 py-2 text-[11px] ${
                            isDark ? 'border-white/[0.06] bg-white/[0.02]' : 'border-slate-200 bg-white'
                          }`}
                        >
                          {proj.objective && (
                            <p className="truncate">
                              <Target className="mr-1 inline h-3 w-3 text-rose-500" />
                              <span className="font-semibold">Objetivo:</span> {proj.objective}
                            </p>
                          )}
                          {proj.coachNotes && (
                            <p className={`mt-0.5 truncate ${mutedCls}`}>
                              <Award className="mr-1 inline h-3 w-3 text-amber-400" />
                              <span className="font-semibold">Consignas:</span> {proj.coachNotes}
                            </p>
                          )}
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          const converted = convertArenaProjectToExerciseItem(proj, activeImage);
                          onSelectImport({
                            project: proj,
                            converted,
                            image2dDataUrl: preview.img2d || activeImage,
                            image3dDataUrl: preview.img3d,
                            chosenImageDataUrl: activeImage,
                            preferredMode: selectedMode === '3d' && preview.img3d ? '3d' : '2d',
                            sourceLabel:
                              proj.moduleOrigin === 'abp_balon_parado'
                                ? 'ABP / Balón Parado'
                                : 'Pizarra Táctica PRO',
                          });
                        }}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-rose-500 cursor-pointer"
                      >
                        <Check className="h-4 w-4" />
                        Importar Ejercicio Completo e Imagen
                      </button>
                    </div>
                  </div>
                );
              })}

              {filteredSketches.map((sketch) => (
                <div
                  key={sketch.id}
                  className={`group flex flex-col overflow-hidden rounded-2xl border transition ${cardBg}`}
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-950">
                    <img
                      src={sketch.thumbnailDataUrl}
                      alt={sketch.title}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                    />
                    <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 bg-gradient-to-b from-black/80 via-black/35 to-transparent p-3">
                      <span className="rounded-md bg-amber-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-950 shadow">
                        Cuaderno DT · Pizarra Rápida
                      </span>
                      <span className="rounded-md bg-black/75 px-2 py-0.5 text-[10px] font-semibold text-slate-100">
                        {sketch.category}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                    <div className="space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-sm font-bold leading-snug">{sketch.title}</h4>
                        <span className="shrink-0 font-mono text-[10px] text-slate-400">
                          {sketch.dateISO}
                        </span>
                      </div>
                      <p className={`line-clamp-2 text-[11px] ${mutedCls}`}>
                        {sketch.content || `${sketch.pitchMarkers.length} marcadores tácticos registrados.`}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const { project, converted } = convertSketchToProjectAndExercise(
                          sketch,
                          institutionId
                        );
                        onSelectImport({
                          project,
                          converted,
                          image2dDataUrl: sketch.thumbnailDataUrl,
                          chosenImageDataUrl: sketch.thumbnailDataUrl,
                          preferredMode: '2d',
                          sourceLabel: 'Cuaderno DT',
                        });
                      }}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-rose-500 cursor-pointer"
                    >
                      <Check className="h-4 w-4" />
                      Importar Boceto Táctico e Imagen
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
