import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardPaste,
  Clock,
  Copy,
  Eye,
  EyeOff,
  Film,
  GripVertical,
  Link2,
  Lock,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  SkipBack,
  SkipForward,
  Square,
  Trash2,
  Unlink2,
  Unlock,
  Video,
} from 'lucide-react';
import {
  StagePlaybackSpeed,
  StageTransitionType,
  TacticalAnimationStage,
  TacticalPlayer,
} from '../../../lib/tacticalArenaUtils';
import {
  STAGE_SPEED_OPTIONS,
  STAGE_TRANSITION_OPTIONS,
  SequenceTimelineSummary,
  getStageProgressStatus,
} from '../../../lib/tacticalSequenceUtils';

export interface TacticalSequenceStripProps {
  stages: TacticalAnimationStage[];
  activeStageIndex: number;
  currentTimeSec: number;
  isPlaying: boolean;
  playMode: 'sequence' | 'single';
  isInTransitionPause: boolean;
  pauseRemainingSec: number;
  sequenceFinished: boolean;
  globalSpeed: StagePlaybackSpeed;
  timelineSummary: SequenceTimelineSummary;
  readOnly?: boolean;
  onPlayAll: () => void;
  onPlaySingle: () => void;
  onPauseResume: () => void;
  onStop: () => void;
  onRestartSequence: () => void;
  onPrevStage: () => void;
  onNextStage: () => void;
  onSelectStage: (stageId: string) => void;
  onGlobalSpeedChange: (speed: StagePlaybackSpeed) => void;
  onAddStage: () => void;
  onReorderStages: (fromIdx: number, toIdx: number) => void;
  onOpenSequenceEditor: () => void;
  isRecordingSequence?: boolean;
  onRecordFullSequence?: () => void;
}

export const TacticalSequenceStrip: React.FC<TacticalSequenceStripProps> = ({
  stages,
  activeStageIndex,
  currentTimeSec,
  isPlaying,
  playMode,
  isInTransitionPause,
  pauseRemainingSec,
  sequenceFinished,
  globalSpeed,
  timelineSummary,
  readOnly,
  onPlayAll,
  onPlaySingle,
  onPauseResume,
  onStop,
  onRestartSequence,
  onPrevStage,
  onNextStage,
  onSelectStage,
  onGlobalSpeedChange,
  onAddStage,
  onReorderStages,
  onOpenSequenceEditor,
  isRecordingSequence,
  onRecordFullSequence,
}) => {
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  const activeStage = stages[activeStageIndex];
  const stagePct = activeStage
    ? Math.min(100, Math.max(0, (currentTimeSec / Math.max(1, activeStage.durationSec)) * 100))
    : 0;

  return (
    <div className="px-2.5 py-2 rounded-xl border border-slate-800/95 bg-[#0b0e14]/96 shadow-2xl space-y-1.5 backdrop-blur-md">
      {/* Row 1: Sequence Title + Full Playback Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Film className="w-3.5 h-3.5 text-rose-500 shrink-0" />
          <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-slate-200 whitespace-nowrap">
            Secuencia de animaciones
          </span>
          <span className="px-1.5 py-0.5 rounded bg-slate-800/90 text-[10px] font-mono tabular-nums text-slate-300 whitespace-nowrap">
            {stages.length} {stages.length === 1 ? 'etapa' : 'etapas'} · {timelineSummary.totalDurationSec.toFixed(1)}s
          </span>
          {isInTransitionPause && (
            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-[10px] font-mono text-amber-300 animate-pulse whitespace-nowrap">
              Pausa {pauseRemainingSec.toFixed(1)}s
            </span>
          )}
          {sequenceFinished && !isPlaying && (
            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-[10px] font-mono text-emerald-300 whitespace-nowrap">
              Secuencia completada
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {/* Primary Play All button */}
          <button
            type="button"
            onClick={onPlayAll}
            title="Reproducir toda la secuencia desde la Animación 1 hasta la última"
            className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10.5px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shadow-md transition-colors"
          >
            <Play className="w-3 h-3 fill-white" />
            <span>Reproducir todo</span>
          </button>

          {/* Pause / Continue */}
          <button
            type="button"
            onClick={onPauseResume}
            title={isPlaying ? 'Pausar' : 'Continuar'}
            className={`p-1 rounded-lg border text-xs cursor-pointer transition-colors ${
              isPlaying
                ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                : 'border-slate-700 bg-[#121722] text-slate-200 hover:border-slate-500'
            }`}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>

          {/* Stop */}
          <button
            type="button"
            onClick={onStop}
            title="Detener"
            className="p-1 rounded-lg border border-slate-700 bg-[#121722] hover:border-slate-500 text-slate-300 cursor-pointer"
          >
            <Square className="w-3 h-3 fill-current" />
          </button>

          {/* Restart from beginning */}
          <button
            type="button"
            onClick={onRestartSequence}
            title="Reiniciar desde Animación 1"
            className="p-1 rounded-lg border border-slate-700 bg-[#121722] hover:border-slate-500 text-slate-300 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          {/* Prev Stage */}
          <button
            type="button"
            onClick={onPrevStage}
            disabled={activeStageIndex <= 0}
            title="Animación anterior"
            className="p-1 rounded-lg border border-slate-700 bg-[#121722] hover:border-slate-500 text-slate-300 disabled:opacity-35 cursor-pointer"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>

          {/* Next Stage */}
          <button
            type="button"
            onClick={onNextStage}
            disabled={activeStageIndex >= stages.length - 1}
            title="Animación siguiente"
            className="p-1 rounded-lg border border-slate-700 bg-[#121722] hover:border-slate-500 text-slate-300 disabled:opacity-35 cursor-pointer"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>

          {/* Play only current stage */}
          <button
            type="button"
            onClick={onPlaySingle}
            title="Reproducir solo la etapa seleccionada"
            className={`px-2 py-1 rounded-lg border text-[10px] font-semibold cursor-pointer whitespace-nowrap ${
              isPlaying && playMode === 'single'
                ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                : 'border-slate-700 bg-[#121722] text-slate-300 hover:border-slate-500'
            }`}
          >
            Solo etapa
          </button>

          {/* Speed selector */}
          <select
            value={globalSpeed}
            onChange={(e) => onGlobalSpeedChange(Number(e.target.value) as StagePlaybackSpeed)}
            title="Velocidad global de reproducción"
            className="px-1.5 py-1 rounded-lg bg-[#121722] border border-slate-700 text-[10.5px] font-mono tabular-nums text-slate-200 cursor-pointer"
          >
            {STAGE_SPEED_OPTIONS.map((sp) => (
              <option key={sp} value={sp}>
                {sp}x
              </option>
            ))}
          </select>

          {onRecordFullSequence && (
            <button
              type="button"
              onClick={onRecordFullSequence}
              title={isRecordingSequence ? 'Detener exportación de video' : 'Exportar secuencia completa como video WebM (3D)'}
              className={`p-1 rounded-lg border cursor-pointer transition-colors ${
                isRecordingSequence
                  ? 'border-rose-500 bg-rose-600/25 text-rose-400 animate-pulse'
                  : 'border-slate-700 bg-[#121722] text-slate-300 hover:border-rose-500/60 hover:text-rose-400'
              }`}
            >
              <Video className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSequenceEditor}
            title="Abrir editor detallado de etapas y tiempos"
            className="px-2 py-1 rounded-lg border border-slate-700 bg-[#121722] hover:border-rose-500/60 text-[10px] font-semibold text-slate-200 cursor-pointer whitespace-nowrap"
          >
            Editar etapas
          </button>
        </div>
      </div>

      {/* Row 2: Visual Stage Timeline Strip (Drag-and-Drop) */}
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
        {stages.map((st, idx) => {
          const status = getStageProgressStatus(idx, activeStageIndex, sequenceFinished);
          const isDragOver = dragOverIdx === idx && dragIdx !== null && dragIdx !== idx;
          const borderClass =
            status === 'active'
              ? 'border-rose-500 bg-rose-600/18 text-white shadow-[0_0_0_1px_rgba(244,63,94,0.35)]'
              : status === 'completed'
              ? 'border-emerald-500/50 bg-emerald-500/12 text-emerald-100'
              : 'border-slate-700/80 bg-[#121722] text-slate-300 hover:border-slate-500';

          return (
            <React.Fragment key={st.id}>
              <button
                type="button"
                draggable={!readOnly}
                onDragStart={() => setDragIdx(idx)}
                onDragOver={(e) => {
                  if (readOnly) return;
                  e.preventDefault();
                  setDragOverIdx(idx);
                }}
                onDragLeave={() => setDragOverIdx(null)}
                onDrop={(e) => {
                  if (readOnly) return;
                  e.preventDefault();
                  if (dragIdx !== null && dragIdx !== idx) {
                    onReorderStages(dragIdx, idx);
                  }
                  setDragIdx(null);
                  setDragOverIdx(null);
                }}
                onDragEnd={() => {
                  setDragIdx(null);
                  setDragOverIdx(null);
                }}
                onClick={() => onSelectStage(st.id)}
                title={`${st.name} · ${st.durationSec}s (${st.speedMultiplier}x)${st.objective ? ` — ${st.objective}` : ''}`}
                className={`relative px-2 py-1 rounded-lg border text-left shrink-0 min-w-[112px] max-w-[165px] cursor-pointer transition-all overflow-hidden ${borderClass} ${
                  isDragOver ? 'ring-2 ring-sky-400 scale-[1.03]' : ''
                }`}
              >
                {/* Live inner progress bar for active/completed */}
                <span
                  style={{
                    width:
                      status === 'completed'
                        ? '100%'
                        : status === 'active'
                        ? `${stagePct}%`
                        : '0%',
                  }}
                  className={`absolute left-0 bottom-0 h-[2px] transition-all duration-75 ${
                    status === 'completed' ? 'bg-emerald-400' : 'bg-rose-500'
                  }`}
                />
                <div className="flex items-center justify-between gap-1">
                  <span className="flex items-center gap-1 min-w-0">
                    {!readOnly && <GripVertical className="w-2.5 h-2.5 text-slate-500 shrink-0" />}
                    {status === 'completed' ? (
                      <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                    ) : (
                      <span
                        className={`w-3.5 h-3.5 rounded-full text-[9px] font-mono font-bold flex items-center justify-center shrink-0 ${
                          status === 'active'
                            ? 'bg-rose-600 text-white'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {idx + 1}
                      </span>
                    )}
                    <span className="text-[10.5px] font-semibold truncate">
                      {st.name}
                    </span>
                  </span>
                </div>
                <div className="flex items-center justify-between text-[9px] font-mono text-slate-400 mt-0.5 pl-0.5">
                  <span>{st.durationSec}s · {st.speedMultiplier}x</span>
                  {idx < stages.length - 1 && st.pauseAfterSec > 0 && (
                    <span className="text-amber-400/90">+{st.pauseAfterSec}s</span>
                  )}
                </div>
              </button>

              {idx < stages.length - 1 && (
                <ArrowRight
                  className={`w-3 h-3 shrink-0 ${
                    idx < activeStageIndex ? 'text-emerald-400' : 'text-slate-600'
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}

        {!readOnly && (
          <button
            type="button"
            onClick={onAddStage}
            title="Crear nueva etapa encadenada desde el final de la actual"
            className="px-2.5 py-2 rounded-lg border border-dashed border-slate-700 hover:border-rose-500 bg-[#121722]/60 hover:bg-rose-600/15 text-[10.5px] font-semibold text-slate-300 hover:text-white flex items-center gap-1 shrink-0 cursor-pointer whitespace-nowrap transition-colors"
          >
            <Plus className="w-3.5 h-3.5 text-rose-500" />
            <span>Nueva etapa</span>
          </button>
        )}
      </div>
    </div>
  );
};

export interface TacticalSequenceInspectorTabProps {
  stages: TacticalAnimationStage[];
  activeStage: TacticalAnimationStage;
  activeStageIndex: number;
  hasClipboardStage: boolean;
  sequenceFinished: boolean;
  timelineSummary: SequenceTimelineSummary;
  copyDrawingsOnNewStage: boolean;
  onToggleCopyDrawingsOnNewStage: () => void;
  readOnly?: boolean;
  onSelectStage: (stageId: string) => void;
  onAddStage: () => void;
  onDuplicateStage: (stageId: string) => void;
  onCopyStage: (stageId: string) => void;
  onPasteStage: () => void;
  onDeleteStage: (stageId: string) => void;
  onReorderStages: (fromIdx: number, toIdx: number) => void;
  onUpdateStageMeta: (
    stageId: string,
    patch: Partial<
      Pick<
        TacticalAnimationStage,
        | 'name'
        | 'description'
        | 'objective'
        | 'notes'
        | 'durationSec'
        | 'speedMultiplier'
        | 'pauseAfterSec'
        | 'transitionType'
        | 'inheritPositionsFromPrev'
        | 'manualStartOverride'
      >
    >
  ) => void;
  onRescaleStageDuration: (stageId: string, newDurationSec: number, scaleKeypoints: boolean) => void;
  onSyncFromPrevStage: (stageId: string) => void;
  onTogglePlayerVisibility: (playerId: string) => void;
  onTogglePlayerStationary: (playerId: string, makeStationary: boolean) => void;
  onSetPlayerSpeedType: (
    playerId: string,
    speedType: 'lento' | 'medio' | 'rapido' | 'sprint'
  ) => void;
  onPlaySingle: () => void;
  onPlayAll: () => void;
  onRecordFullSequence?: () => void;
  isRecordingSequence?: boolean;
}

export const TacticalSequenceInspectorTab: React.FC<TacticalSequenceInspectorTabProps> = ({
  stages,
  activeStage,
  activeStageIndex,
  hasClipboardStage,
  sequenceFinished,
  timelineSummary,
  copyDrawingsOnNewStage,
  onToggleCopyDrawingsOnNewStage,
  readOnly,
  onSelectStage,
  onAddStage,
  onDuplicateStage,
  onCopyStage,
  onPasteStage,
  onDeleteStage,
  onReorderStages,
  onUpdateStageMeta,
  onRescaleStageDuration,
  onSyncFromPrevStage,
  onTogglePlayerVisibility,
  onTogglePlayerStationary,
  onSetPlayerSpeedType,
  onPlaySingle,
  onPlayAll,
  onRecordFullSequence,
  isRecordingSequence,
}) => {
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [showPlayersPanel, setShowPlayersPanel] = useState(false);

  const commitRename = (stageId: string) => {
    const clean = renameDraft.trim();
    if (clean) onUpdateStageMeta(stageId, { name: clean });
    setRenamingId(null);
  };

  const getPlayerSpeed = (pl: TacticalPlayer): 'lento' | 'medio' | 'rapido' | 'sprint' => {
    const found = pl.keypoints.find((k) => k.speedType)?.speedType;
    return found || 'medio';
  };

  return (
    <div className="space-y-3 text-[11px]">
      {/* Header & Global Actions */}
      <div className="flex items-center justify-between gap-1">
        <div>
          <p className="font-bold text-slate-100">Etapas ({stages.length})</p>
          <p className="text-[10px] text-slate-400 font-mono tabular-nums">
            Total: {timelineSummary.totalDurationSec.toFixed(1)}s ({timelineSummary.totalEffectiveSec.toFixed(1)}s real)
          </p>
        </div>
        {!readOnly && (
          <div className="flex items-center gap-1">
            {hasClipboardStage && (
              <button
                type="button"
                onClick={onPasteStage}
                title="Pegar etapa copiada después de la actual"
                className="p-1.5 rounded-md border border-sky-500/40 bg-sky-500/15 text-sky-300 hover:bg-sky-500/25 cursor-pointer"
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onAddStage}
              className="px-2 py-1 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>Etapa</span>
            </button>
          </div>
        )}
      </div>

      {/* Stage List with Drag & Drop + CRUD */}
      <div className="space-y-1 max-h-44 overflow-y-auto pr-0.5">
        {stages.map((st, idx) => {
          const status = getStageProgressStatus(idx, activeStageIndex, sequenceFinished);
          const isRenaming = renamingId === st.id;
          return (
            <div
              key={st.id}
              draggable={!readOnly && !isRenaming}
              onDragStart={() => setDragIdx(idx)}
              onDragOver={(e) => {
                if (!readOnly) e.preventDefault();
              }}
              onDrop={(e) => {
                if (readOnly) return;
                e.preventDefault();
                if (dragIdx !== null && dragIdx !== idx) {
                  onReorderStages(dragIdx, idx);
                }
                setDragIdx(null);
              }}
              onDragEnd={() => setDragIdx(null)}
              className={`p-1.5 rounded-lg border flex items-center gap-1.5 transition-colors ${
                status === 'active'
                  ? 'border-rose-500 bg-rose-600/15'
                  : status === 'completed'
                  ? 'border-emerald-500/40 bg-emerald-500/10'
                  : 'border-slate-800 bg-[#121722] hover:border-slate-700'
              }`}
            >
              {!readOnly && (
                <GripVertical className="w-3 h-3 text-slate-500 shrink-0 cursor-grab" />
              )}
              <div className="flex-1 min-w-0">
                {isRenaming ? (
                  <input
                    autoFocus
                    value={renameDraft}
                    onChange={(e) => setRenameDraft(e.target.value)}
                    onBlur={() => commitRename(st.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitRename(st.id);
                      if (e.key === 'Escape') setRenamingId(null);
                    }}
                    className="w-full px-1.5 py-0.5 rounded bg-[#070a10] border border-rose-500 text-[10.5px] text-white"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => onSelectStage(st.id)}
                    className="w-full text-left cursor-pointer"
                  >
                    <p className="font-semibold text-slate-100 truncate">
                      {idx + 1}. {st.name}
                    </p>
                    <p className="text-[9.5px] font-mono text-slate-400">
                      {st.durationSec}s · {st.speedMultiplier}x · pausa {st.pauseAfterSec}s
                    </p>
                  </button>
                )}
              </div>

              {!readOnly && (
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setRenamingId(st.id);
                      setRenameDraft(st.name);
                    }}
                    title="Renombrar"
                    className="p-1 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicateStage(st.id)}
                    title="Duplicar etapa"
                    className="p-1 text-slate-400 hover:text-sky-400 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onCopyStage(st.id)}
                    title="Copiar al portapapeles"
                    className="p-1 text-slate-400 hover:text-amber-400 cursor-pointer text-[9px] font-mono"
                  >
                    CP
                  </button>
                  {stages.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteStage(st.id)}
                      title="Eliminar etapa"
                      className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Active Stage Configuration */}
      <div className="pt-2.5 border-t border-slate-800 space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-bold text-rose-400">
            Etapa {activeStageIndex + 1} activa
          </span>
          <span className="text-[9.5px] text-emerald-400 font-mono">Autoguardado</span>
        </div>

        <div>
          <label className="text-[10px] text-slate-400 block mb-0.5">Nombre de la etapa</label>
          <input
            disabled={readOnly}
            value={activeStage.name}
            onChange={(e) => onUpdateStageMeta(activeStage.id, { name: e.target.value })}
            placeholder="Ej: Salida desde el fondo"
            className="w-full px-2 py-1 rounded bg-[#121722] border border-slate-800 text-slate-100"
          />
        </div>

        <div>
          <label className="text-[10px] text-slate-400 block mb-0.5">Objetivo táctico</label>
          <input
            disabled={readOnly}
            value={activeStage.objective}
            onChange={(e) => onUpdateStageMeta(activeStage.id, { objective: e.target.value })}
            placeholder="Ej: Superar primera línea de presión"
            className="w-full px-2 py-1 rounded bg-[#121722] border border-slate-800 text-slate-100"
          />
        </div>

        <div>
          <label className="text-[10px] text-slate-400 block mb-0.5">Descripción / Explicación</label>
          <textarea
            disabled={readOnly}
            rows={2}
            value={activeStage.description}
            onChange={(e) => onUpdateStageMeta(activeStage.id, { description: e.target.value })}
            placeholder="Indicaciones de la etapa..."
            className="w-full px-2 py-1 rounded bg-[#121722] border border-slate-800 text-slate-100 resize-none"
          />
        </div>

        {/* Timing Controls */}
        <div className="p-2 rounded-lg bg-[#121722] border border-slate-800 space-y-2">
          <p className="text-[10px] font-bold text-slate-300 flex items-center gap-1">
            <Clock className="w-3 h-3 text-sky-400" />
            <span>Control de Tiempos y Transición</span>
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            <div>
              <label className="text-[9.5px] text-slate-400 block mb-0.5">Duración (seg)</label>
              <input
                disabled={readOnly}
                type="number"
                min={1}
                max={120}
                step={0.5}
                value={activeStage.durationSec}
                onChange={(e) =>
                  onRescaleStageDuration(activeStage.id, Number(e.target.value) || 1, false)
                }
                className="w-full px-2 py-1 rounded bg-[#0b0e14] border border-slate-700 font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="text-[9.5px] text-slate-400 block mb-0.5">Pausa antes sig. (s)</label>
              <input
                disabled={readOnly}
                type="number"
                min={0}
                max={10}
                step={0.1}
                value={activeStage.pauseAfterSec}
                onChange={(e) =>
                  onUpdateStageMeta(activeStage.id, {
                    pauseAfterSec: Math.max(0, Math.min(10, Number(e.target.value) || 0)),
                  })
                }
                className="w-full px-2 py-1 rounded bg-[#0b0e14] border border-slate-700 font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <div>
              <label className="text-[9.5px] text-slate-400 block mb-0.5">Velocidad etapa</label>
              <select
                disabled={readOnly}
                value={activeStage.speedMultiplier}
                onChange={(e) =>
                  onUpdateStageMeta(activeStage.id, {
                    speedMultiplier: Number(e.target.value) as StagePlaybackSpeed,
                  })
                }
                className="w-full px-1.5 py-1 rounded bg-[#0b0e14] border border-slate-700 font-mono"
              >
                {STAGE_SPEED_OPTIONS.map((sp) => (
                  <option key={sp} value={sp}>
                    {sp}x
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[9.5px] text-slate-400 block mb-0.5">Transición</label>
              <select
                disabled={readOnly}
                value={activeStage.transitionType}
                onChange={(e) =>
                  onUpdateStageMeta(activeStage.id, {
                    transitionType: e.target.value as StageTransitionType,
                  })
                }
                className="w-full px-1.5 py-1 rounded bg-[#0b0e14] border border-slate-700"
              >
                {STAGE_TRANSITION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {!readOnly && (
            <button
              type="button"
              onClick={() =>
                onRescaleStageDuration(activeStage.id, activeStage.durationSec, true)
              }
              title="Ajusta los hitos proporcionalmente a la duración actual"
              className="w-full py-1 rounded border border-slate-700 hover:border-sky-500 text-[10px] text-slate-300 cursor-pointer"
            >
              Reescalar hitos a {activeStage.durationSec}s
            </button>
          )}
        </div>

        {/* Continuity Controls */}
        {activeStageIndex > 0 && (
          <div className="p-2 rounded-lg bg-[#121722] border border-slate-800 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold text-slate-300 flex items-center gap-1">
                {activeStage.inheritPositionsFromPrev !== false && !activeStage.manualStartOverride ? (
                  <Link2 className="w-3 h-3 text-emerald-400" />
                ) : (
                  <Unlink2 className="w-3 h-3 text-amber-400" />
                )}
                <span>Continuidad automática</span>
              </span>
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => {
                    const isLinked =
                      activeStage.inheritPositionsFromPrev !== false && !activeStage.manualStartOverride;
                    onUpdateStageMeta(activeStage.id, {
                      inheritPositionsFromPrev: !isLinked,
                      manualStartOverride: isLinked,
                    });
                  }}
                  className={`px-1.5 py-0.5 rounded text-[9.5px] font-semibold border cursor-pointer ${
                    activeStage.inheritPositionsFromPrev !== false && !activeStage.manualStartOverride
                      ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                      : 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                  }`}
                >
                  {activeStage.inheritPositionsFromPrev !== false && !activeStage.manualStartOverride
                    ? 'Vinculada'
                    : 'Manual'}
                </button>
              )}
            </div>
            <p className="text-[9.5px] text-slate-400 leading-snug">
              Posiciones iniciales de jugadores y balón heredadas del final de la etapa {activeStageIndex}.
            </p>
            {!readOnly && (
              <button
                type="button"
                onClick={() => onSyncFromPrevStage(activeStage.id)}
                className="w-full py-1 rounded border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 text-[10px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Sincronizar desde etapa {activeStageIndex}</span>
              </button>
            )}
          </div>
        )}

        {!readOnly && (
          <label className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-[#121722] border border-slate-800 cursor-pointer">
            <span className="text-[10px] text-slate-300">Copiar flechas/zonas al crear etapa</span>
            <input
              type="checkbox"
              checked={copyDrawingsOnNewStage}
              onChange={onToggleCopyDrawingsOnNewStage}
              className="accent-rose-500"
            />
          </label>
        )}

        {/* Per-stage Player Controls (Visibility, Stationary/Moving, Speed) */}
        <div className="rounded-lg bg-[#121722] border border-slate-800 overflow-hidden">
          <button
            type="button"
            onClick={() => setShowPlayersPanel((v) => !v)}
            className="w-full px-2 py-1.5 flex items-center justify-between text-[10.5px] font-bold text-slate-200 cursor-pointer hover:bg-slate-800/40"
          >
            <span>Jugadores en esta etapa ({activeStage.players.length})</span>
            <span className="text-[9.5px] text-slate-400">{showPlayersPanel ? 'Ocultar' : 'Configurar'}</span>
          </button>
          {showPlayersPanel && (
            <div className="p-1.5 pt-0 space-y-1 max-h-44 overflow-y-auto">
              {activeStage.players.map((pl) => {
                const isLocked = Boolean(pl.locked);
                return (
                  <div
                    key={pl.id}
                    className="px-1.5 py-1 rounded bg-[#0b0e14] border border-slate-800/80 flex items-center justify-between gap-1"
                  >
                    <span className="flex items-center gap-1 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          pl.team === 'A' ? 'bg-sky-400' : pl.team === 'B' ? 'bg-rose-500' : 'bg-amber-400'
                        }`}
                      />
                      <span className="text-[10px] font-mono truncate">
                        #{pl.number} {pl.roleLabel}
                      </span>
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      {!readOnly && (
                        <select
                          value={getPlayerSpeed(pl)}
                          onChange={(e) =>
                            onSetPlayerSpeedType(
                              pl.id,
                              e.target.value as 'lento' | 'medio' | 'rapido' | 'sprint'
                            )
                          }
                          title="Velocidad individual de movimiento"
                          className="px-1 py-0.5 rounded bg-[#121722] border border-slate-700 text-[9px] text-slate-200"
                        >
                          <option value="lento">Lento</option>
                          <option value="medio">Medio</option>
                          <option value="rapido">Rápido</option>
                          <option value="sprint">Sprint</option>
                        </select>
                      )}
                      {!readOnly && (
                        <button
                          type="button"
                          onClick={() => onTogglePlayerStationary(pl.id, !isLocked)}
                          title={isLocked ? 'Quieto (clic para liberar movimiento)' : 'En movimiento (clic para dejar quieto)'}
                          className={`p-0.5 rounded cursor-pointer ${
                            isLocked ? 'text-amber-400' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {isLocked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onTogglePlayerVisibility(pl.id)}
                        title={pl.visible ? 'Participa (clic para ocultar en esta etapa)' : 'Oculto (clic para mostrar)'}
                        className={`p-0.5 rounded cursor-pointer ${
                          pl.visible ? 'text-emerald-400' : 'text-slate-600'
                        }`}
                      >
                        {pl.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Preview & Video Export Actions */}
        <div className="grid grid-cols-2 gap-1.5 pt-1">
          <button
            type="button"
            onClick={onPlaySingle}
            className="py-1.5 rounded-lg border border-sky-500/50 bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 text-[10px] font-semibold cursor-pointer"
          >
            Probar etapa
          </button>
          <button
            type="button"
            onClick={onPlayAll}
            className="py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold cursor-pointer"
          >
            Reproducir todo
          </button>
        </div>

        {onRecordFullSequence && (
          <button
            type="button"
            onClick={onRecordFullSequence}
            className={`w-full py-1.5 rounded-lg border text-[10px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
              isRecordingSequence
                ? 'border-rose-500 bg-rose-600/25 text-rose-300 animate-pulse'
                : 'border-slate-700 bg-[#121722] hover:border-rose-500/60 text-slate-200'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            <span>
              {isRecordingSequence ? 'Grabando secuencia... (Detener)' : 'Exportar secuencia WebM (3D)'}
            </span>
          </button>
        )}
      </div>
    </div>
  );
};
