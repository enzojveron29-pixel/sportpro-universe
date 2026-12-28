import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  GitBranch,
  Layers,
  Plus,
  Save,
  Settings2,
  Trash2,
} from 'lucide-react';
import { PlanningMediaAsset } from '../../../lib/planningMedia';
import { ExerciseCatalogItem } from '../../../lib/planningUtils';
import {
  ExerciseProgressionNode,
  ExerciseRoleCapabilities,
} from '../../../lib/exerciseLibraryUtils';
import { CrimsonSectionBanner, resolveSportCardVisual } from '../shared/NeonArenaCard';

interface ExerciseProgressionTreeTabProps {
  isDark: boolean;
  institutionId: string;
  exercises: ExerciseCatalogItem[];
  mediaAssets: PlanningMediaAsset[];
  progressions: ExerciseProgressionNode[];
  progressionLevels: string[];
  capabilities: ExerciseRoleCapabilities;
  initialFocusExerciseId?: string | null;
  onSaveProgressions: (next: ExerciseProgressionNode[], nextLevels?: string[]) => void;
  onInspectExercise: (ex: ExerciseCatalogItem) => void;
}

export const ExerciseProgressionTreeTab: React.FC<ExerciseProgressionTreeTabProps> = ({
  isDark,
  institutionId,
  exercises,
  mediaAssets,
  progressions,
  progressionLevels,
  capabilities,
  initialFocusExerciseId,
  onSaveProgressions,
  onInspectExercise,
}) => {
  const branches = useMemo(() => {
    const set = new Set<string>(['Ruta Fuerza & Potencia Tren Inferior']);
    progressions.forEach((p) => {
      if (p.branchName) set.add(p.branchName);
    });
    return Array.from(set);
  }, [progressions]);

  const [selectedBranch, setSelectedBranch] = useState<string>(branches[0] || 'Ruta Fuerza & Potencia Tren Inferior');
  const [newBranchName, setNewBranchName] = useState('');
  const [selectedNodeId, setSelectedNodeId] = useState<string>(() => {
    if (initialFocusExerciseId) {
      const match = progressions.find((p) => p.exerciseId === initialFocusExerciseId);
      if (match) return match.id;
    }
    return progressions[0]?.id || '';
  });
  const [showLevelManager, setShowLevelManager] = useState(false);
  const [newLevelLabel, setNewLevelLabel] = useState('');
  const [addExerciseId, setAddExerciseId] = useState(exercises[0]?.id || '');
  const [addLevel, setAddLevel] = useState(progressionLevels[0] || 'Inicial');

  const branchNodes = useMemo(
    () => progressions.filter((p) => p.branchName === selectedBranch),
    [progressions, selectedBranch]
  );

  const selectedNode =
    branchNodes.find((n) => n.id === selectedNodeId) || branchNodes[0] || null;

  // Draft editing state keyed directly from selectedNode
  const [reqDraft, setReqDraft] = useState<string | null>(null);
  const [objDraft, setObjDraft] = useState<string | null>(null);
  const [obsDraft, setObsDraft] = useState<string | null>(null);
  const [levelDraft, setLevelDraft] = useState<string | null>(null);

  const cardCls = isDark
    ? 'bg-[#121722] border-white/[0.08] text-slate-100 shadow-[var(--sp-card-shadow)]'
    : 'bg-white border-slate-200/80 text-slate-900 shadow-[var(--sp-card-shadow)]';
  const boxCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-100'
    : 'bg-slate-50 border-slate-200/80 text-slate-900';
  const inputCls = isDark
    ? 'w-full rounded-xl border border-white/[0.10] bg-[#0B0E14] px-3 py-1.5 text-xs text-slate-100 focus:border-rose-500 focus:outline-none'
    : 'w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-rose-500 focus:outline-none';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-600';

  const selectNode = (node: ExerciseProgressionNode) => {
    setSelectedNodeId(node.id);
    setReqDraft(null);
    setObjDraft(null);
    setObsDraft(null);
    setLevelDraft(null);
  };

  const handleAddNodeToBranch = () => {
    if (!addExerciseId) return;
    const node: ExerciseProgressionNode = {
      id: `${institutionId}_prog_${Date.now()}`,
      institutionId,
      exerciseId: addExerciseId,
      level: addLevel || progressionLevels[0] || 'Inicial',
      branchName: selectedBranch,
      previousExerciseIds: [],
      nextExerciseIds: [],
      requirements: 'Dominio postural previo y estabilidad articular sin compensaciones.',
      objective: 'Avanzar progresivamente hacia mayor complejidad/potencia.',
      observations: 'Validar calidad técnica antes de habilitar el siguiente escalón.',
      mediaAssetIds: [],
      updatedAtISO: new Date().toISOString(),
    };
    onSaveProgressions([...progressions, node]);
    selectNode(node);
  };

  const handleCreateBranch = () => {
    const clean = newBranchName.trim();
    if (!clean) return;
    const firstEx = exercises[0];
    if (firstEx) {
      const starter: ExerciseProgressionNode = {
        id: `${institutionId}_prog_${Date.now()}`,
        institutionId,
        exerciseId: firstEx.id,
        level: progressionLevels[0] || 'Inicial',
        branchName: clean,
        previousExerciseIds: [],
        nextExerciseIds: [],
        requirements: 'Evaluación inicial de rango y control motor.',
        objective: 'Establecer punto de partida de la ruta.',
        observations: 'Caminos configurables multi-nivel.',
        mediaAssetIds: [],
        updatedAtISO: new Date().toISOString(),
      };
      onSaveProgressions([...progressions, starter]);
      setSelectedNodeId(starter.id);
    }
    setSelectedBranch(clean);
    setNewBranchName('');
  };

  const handleSaveNodeEdits = () => {
    if (!selectedNode) return;
    const next = progressions.map((p) =>
      p.id === selectedNode.id
        ? {
            ...p,
            level: levelDraft ?? p.level,
            requirements: reqDraft ?? p.requirements,
            objective: objDraft ?? p.objective,
            observations: obsDraft ?? p.observations,
            updatedAtISO: new Date().toISOString(),
          }
        : p
    );
    onSaveProgressions(next);
    setReqDraft(null);
    setObjDraft(null);
    setObsDraft(null);
    setLevelDraft(null);
  };

  const toggleLinkExercise = (
    targetExerciseId: string,
    direction: 'prev' | 'next'
  ) => {
    if (!selectedNode || targetExerciseId === selectedNode.exerciseId) return;
    const next = progressions.map((p) => {
      if (p.id !== selectedNode.id) return p;
      const listKey = direction === 'prev' ? 'previousExerciseIds' : 'nextExerciseIds';
      const exists = p[listKey].includes(targetExerciseId);
      return {
        ...p,
        [listKey]: exists
          ? p[listKey].filter((id) => id !== targetExerciseId)
          : [...p[listKey], targetExerciseId],
        updatedAtISO: new Date().toISOString(),
      };
    });
    onSaveProgressions(next);
  };

  const handleToggleMediaOnNode = (assetId: string) => {
    if (!selectedNode) return;
    const next = progressions.map((p) => {
      if (p.id !== selectedNode.id) return p;
      const exists = p.mediaAssetIds.includes(assetId);
      return {
        ...p,
        mediaAssetIds: exists
          ? p.mediaAssetIds.filter((id) => id !== assetId)
          : [...p.mediaAssetIds, assetId],
        updatedAtISO: new Date().toISOString(),
      };
    });
    onSaveProgressions(next);
  };

  const handleDeleteNode = (nodeId: string) => {
    const next = progressions.filter((p) => p.id !== nodeId);
    onSaveProgressions(next);
    if (selectedNodeId === nodeId) {
      setSelectedNodeId(next[0]?.id || '');
    }
  };

  const activeEx = selectedNode
    ? exercises.find((e) => e.id === selectedNode.exerciseId)
    : null;

  return (
    <div className="space-y-4">
      {/* Top Toolbar: Branch Selector + Customizable Levels Manager */}
      <div className={`space-y-3 rounded-2xl border p-4 ${cardCls}`}>
        <CrimsonSectionBanner
          title="Sistema Visual de Progresiones Multicamino"
          subtitle="Personalizá niveles, creá rutas y conectá ejercicios con requisitos técnicos."
          icon={<GitBranch className="h-4 w-4" />}
          helpId="ejercicios.progresiones"
          rightSlot={
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
                className="max-w-xs rounded-xl border border-white/25 bg-black/35 px-3 py-1.5 text-xs font-semibold text-white focus:border-white focus:outline-none"
              >
                {branches.map((b) => (
                  <option key={b} value={b} className="bg-[#0B0E14] text-white">
                    {b}
                  </option>
                ))}
              </select>
              {!capabilities.isAthleteViewOnly && (
                <button
                  type="button"
                  onClick={() => setShowLevelManager((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-black/30 px-3 py-1.5 text-xs font-semibold text-white hover:bg-black/45 cursor-pointer"
                >
                  <Settings2 className="h-3.5 w-3.5 text-sky-300" />
                  Niveles ({progressionLevels.length})
                </button>
              )}
            </div>
          }
        />

        {/* Custom Branches & Levels Panel */}
        {showLevelManager && (
          <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-800/70 bg-black/20 p-4 md:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-bold text-sky-400">
                Niveles Configurables (no obligatorios, editables)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {progressionLevels.map((lvl, idx) => (
                  <span
                    key={lvl}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] font-semibold"
                  >
                    <span className="font-mono text-rose-500">{idx + 1}.</span>
                    {lvl}
                    {progressionLevels.length > 2 && (
                      <button
                        type="button"
                        onClick={() =>
                          onSaveProgressions(
                            progressions,
                            progressionLevels.filter((x) => x !== lvl)
                          )
                        }
                        className="text-slate-400 hover:text-rose-400"
                      >
                        ×
                      </button>
                    )}
                  </span>
                ))}
              </div>
              <div className="mt-2 flex gap-2">
                <input
                  value={newLevelLabel}
                  onChange={(e) => setNewLevelLabel(e.target.value)}
                  placeholder="Nuevo nivel personalizado (ej. Élite / Readaptación)"
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() => {
                    const clean = newLevelLabel.trim();
                    if (!clean || progressionLevels.includes(clean)) return;
                    onSaveProgressions(progressions, [...progressionLevels, clean]);
                    setNewLevelLabel('');
                  }}
                  className="shrink-0 rounded-xl bg-sky-500 px-3 py-1.5 text-xs font-bold text-slate-950"
                >
                  + Nivel
                </button>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-bold text-rose-500">
                Crear Nuevo Camino / Ruta de Progresión
              </p>
              <div className="flex gap-2">
                <input
                  value={newBranchName}
                  onChange={(e) => setNewBranchName(e.target.value)}
                  placeholder="Ej. Ruta Readaptación Tobillo / Ruta Velocidad"
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={handleCreateBranch}
                  className="shrink-0 rounded-xl bg-rose-500 px-3 py-1.5 text-xs font-bold text-white"
                >
                  Crear Ruta
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Quick add exercise node */}
        {!capabilities.isAthleteViewOnly && (
          <div className="flex flex-wrap items-center gap-2 border-t border-slate-800/50 pt-3">
            <span className={`text-xs font-semibold ${mutedCls}`}>Agregar nodo a "{selectedBranch}":</span>
            <select
              value={addExerciseId}
              onChange={(e) => setAddExerciseId(e.target.value)}
              className={`${inputCls} max-w-xs`}
            >
              {exercises.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.code} · {ex.name}
                </option>
              ))}
            </select>
            <select
              value={addLevel}
              onChange={(e) => setAddLevel(e.target.value)}
              className={`${inputCls} max-w-[160px]`}
            >
              {progressionLevels.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleAddNodeToBranch}
              className="inline-flex items-center gap-1 rounded-xl bg-rose-500 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-rose-600"
            >
              <Plus className="h-3.5 w-3.5" />
              Añadir al Árbol
            </button>
          </div>
        )}
      </div>

      {/* Visual Interactive Progression Tree Columns */}
      <div className={`overflow-x-auto rounded-2xl border p-5 ${cardCls}`}>
        <div className="flex min-w-[780px] gap-4">
          {progressionLevels.map((lvl, lvlIdx) => {
            const nodesInCol = branchNodes.filter((n) => n.level === lvl);
            return (
              <div
                key={lvl}
                className={`flex min-w-[210px] flex-1 flex-col rounded-2xl border p-3 ${boxCls}`}
              >
                <div className="mb-3 flex items-center justify-between border-b border-slate-800/60 pb-2">
                  <div className="flex items-center gap-1.5">
                    <span className="flex h-5 w-5 items-center justify-center rounded-md bg-rose-500/15 font-mono text-[10px] font-bold text-rose-500">
                      {lvlIdx + 1}
                    </span>
                    <span className="text-xs font-bold uppercase tracking-wide">{lvl}</span>
                  </div>
                  <span className={`font-mono text-[10px] ${mutedCls}`}>{nodesInCol.length}</span>
                </div>

                <div className="space-y-3">
                  {nodesInCol.length === 0 ? (
                    <p className={`py-8 text-center text-[11px] ${mutedCls}`}>
                      Sin nodos en {lvl}
                    </p>
                  ) : (
                    nodesInCol.map((node, nodeIdx) => {
                      const ex = exercises.find((e) => e.id === node.exerciseId);
                      const isSelected = selectedNode?.id === node.id;
                      const isUpstream =
                        selectedNode?.previousExerciseIds.includes(node.exerciseId) ?? false;
                      const isDownstream =
                        selectedNode?.nextExerciseIds.includes(node.exerciseId) ?? false;
                      const visual = resolveSportCardVisual(
                        ex?.discipline || ex?.blockType || node.level,
                        isSelected
                          ? '#C83246'
                          : isUpstream
                          ? '#3B7DDD'
                          : isDownstream
                          ? '#2E8B6D'
                          : undefined,
                        nodeIdx + lvlIdx
                      );

                      return (
                        <button
                          key={node.id}
                          type="button"
                          onClick={() => selectNode(node)}
                          style={{ '--neon-accent': visual.accentHex } as React.CSSProperties}
                          className={`group sp-neon-card w-full p-3 text-left cursor-pointer ${
                            isSelected ? 'ring-2 ring-rose-500/80' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span
                              className="font-mono text-[10px] font-extrabold"
                              style={{ color: visual.accentHex }}
                            >
                              {ex?.code || 'EJ'}
                            </span>
                            <div className="flex items-center gap-1">
                              {isUpstream && (
                                <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[9px] font-bold text-sky-400">
                                  Anterior
                                </span>
                              )}
                              {isDownstream && (
                                <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-400">
                                  Siguiente
                                </span>
                              )}
                              <span
                                aria-hidden="true"
                                style={{ '--neon-accent': visual.accentHex } as React.CSSProperties}
                                className="sp-neon-arrow-btn h-5 w-5 rounded-full flex items-center justify-center shrink-0"
                              >
                                <ArrowRight className="h-2.5 w-2.5" />
                              </span>
                            </div>
                          </div>
                          <p className="mt-1 text-xs font-display font-bold leading-snug">
                            {ex?.name || 'Ejercicio eliminado'}
                          </p>
                          <p className={`mt-1 line-clamp-2 text-[10px] ${mutedCls}`}>
                            Req: {node.requirements}
                          </p>
                          <div className="mt-2 pt-1.5 border-t border-[var(--sp-border)] flex items-center justify-between text-[10px] font-mono tabular-nums">
                            <span className="text-sky-400">
                              ← {node.previousExerciseIds.length} ant.
                            </span>
                            <span className="text-emerald-400">
                              {node.nextExerciseIds.length} sig. →
                            </span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Node Inspector & Editor */}
      {selectedNode && (
        <div className={`rounded-2xl border p-5 text-xs ${cardCls}`}>
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800/60 pb-4">
            <div>
              <div className="flex items-center gap-2 font-mono text-[11px]">
                <GitBranch className="h-4 w-4 text-rose-500" />
                <span className="font-bold text-rose-500">{selectedNode.branchName}</span>
                <span>· Nivel {selectedNode.level}</span>
              </div>
              <h4 className="mt-1 text-base font-bold">
                {activeEx?.name || 'Nodo de Progresión'}
              </h4>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {activeEx && (
                <button
                  type="button"
                  onClick={() => onInspectExercise(activeEx)}
                  className={`rounded-xl border px-3 py-1.5 font-semibold ${
                    isDark ? 'border-slate-700 hover:border-rose-500' : 'border-slate-300'
                  }`}
                >
                  Ver Ficha Completa
                </button>
              )}
              {!capabilities.isAthleteViewOnly && (
                <>
                  <button
                    type="button"
                    onClick={handleSaveNodeEdits}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-3.5 py-1.5 font-bold text-slate-950 hover:bg-emerald-400"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Guardar Cambios del Nodo
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteNode(selectedNode.id)}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-500/40 px-3 py-1.5 font-semibold text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Quitar Nodo
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Links Previous & Next */}
            <div className="space-y-3 lg:col-span-5">
              <div className={`rounded-xl border p-3 ${boxCls}`}>
                <p className="mb-2 flex items-center gap-1.5 font-bold text-sky-400">
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Vincular Ejercicio(s) Anterior(es) (Regresión)
                </p>
                <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto">
                  {exercises
                    .filter((e) => e.id !== selectedNode.exerciseId)
                    .map((ex) => {
                      const active = selectedNode.previousExerciseIds.includes(ex.id);
                      return (
                        <button
                          key={ex.id}
                          type="button"
                          disabled={capabilities.isAthleteViewOnly}
                          onClick={() => toggleLinkExercise(ex.id, 'prev')}
                          className={`rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                            active
                              ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                              : isDark
                              ? 'border-slate-800 text-slate-400 hover:border-slate-600'
                              : 'border-slate-300 text-slate-700'
                          }`}
                        >
                          {ex.code} · {ex.name}
                        </button>
                      );
                    })}
                </div>
              </div>

              <div className={`rounded-xl border p-3 ${boxCls}`}>
                <p className="mb-2 flex items-center gap-1.5 font-bold text-emerald-400">
                  <ArrowRight className="h-3.5 w-3.5" />
                  Vincular Ejercicio(s) Siguiente(s) (Progresión)
                </p>
                <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto">
                  {exercises
                    .filter((e) => e.id !== selectedNode.exerciseId)
                    .map((ex) => {
                      const active = selectedNode.nextExerciseIds.includes(ex.id);
                      return (
                        <button
                          key={ex.id}
                          type="button"
                          disabled={capabilities.isAthleteViewOnly}
                          onClick={() => toggleLinkExercise(ex.id, 'next')}
                          className={`rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                            active
                              ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                              : isDark
                              ? 'border-slate-800 text-slate-400 hover:border-slate-600'
                              : 'border-slate-300 text-slate-700'
                          }`}
                        >
                          {ex.code} · {ex.name}
                        </button>
                      );
                    })}
                </div>
              </div>
            </div>

            {/* Requirements, Objectives, Observations, Media */}
            <div className="space-y-3 lg:col-span-7">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold">Nivel en la Ruta</label>
                  <select
                    value={levelDraft ?? selectedNode.level}
                    disabled={capabilities.isAthleteViewOnly}
                    onChange={(e) => setLevelDraft(e.target.value)}
                    className={inputCls}
                  >
                    {progressionLevels.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold">Parámetros Base del Ejercicio</label>
                  <div className={`rounded-xl border px-3 py-1.5 font-mono text-[11px] ${boxCls}`}>
                    {activeEx?.recommendedParams?.sets ?? 4}x
                    {activeEx?.recommendedParams?.reps || activeEx?.targetMetric || '8'} · RPE{' '}
                    {activeEx?.recommendedParams?.rpe ?? activeEx?.defaultRpe ?? 7}
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-semibold">Requisitos Técnicos para Desbloquear</label>
                <input
                  value={reqDraft ?? selectedNode.requirements}
                  disabled={capabilities.isAthleteViewOnly}
                  onChange={(e) => setReqDraft(e.target.value)}
                  className={inputCls}
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold">Objetivo de esta Progresión</label>
                <input
                  value={objDraft ?? selectedNode.objective}
                  disabled={capabilities.isAthleteViewOnly}
                  onChange={(e) => setObjDraft(e.target.value)}
                  className={inputCls}
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold">Observaciones Metodológicas</label>
                <textarea
                  rows={2}
                  value={obsDraft ?? selectedNode.observations}
                  disabled={capabilities.isAthleteViewOnly}
                  onChange={(e) => setObsDraft(e.target.value)}
                  className={inputCls}
                />
              </div>

              {mediaAssets.length > 0 && (
                <div>
                  <label className="mb-1 block font-semibold">
                    Multimedia Vinculada al Nodo ({selectedNode.mediaAssetIds.length})
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {mediaAssets.slice(0, 8).map((asset) => {
                      const linked = selectedNode.mediaAssetIds.includes(asset.id);
                      return (
                        <button
                          key={asset.id}
                          type="button"
                          disabled={capabilities.isAthleteViewOnly}
                          onClick={() => handleToggleMediaOnNode(asset.id)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                            linked
                              ? 'border-rose-500 bg-rose-500/15 text-rose-500'
                              : isDark
                              ? 'border-slate-800 text-slate-400'
                              : 'border-slate-300 text-slate-600'
                          }`}
                        >
                          <Layers className="h-3 w-3" />
                          {asset.title}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
