import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Circle,
  Copy,
  Eraser,
  Eye,
  EyeOff,
  Hash,
  MapPin,
  Minus,
  MousePointer,
  MoveRight,
  PenTool,
  Plus,
  Redo2,
  Save,
  Sparkles,
  Spline,
  Square,
  Target,
  Trash2,
  Triangle,
  Type,
  Undo2,
  User,
} from 'lucide-react';
import {
  TelestrationToolPro,
  VideoLabPoint,
  VideoLabTelestrationSequence,
  VideoLabTelestrationStroke,
} from '../../../types/videolab';

const PALETTE = ['#C83246', '#3B7DDD', '#2E8B6D', '#C68A32', '#F8FAFC', '#735EC2'];

interface VideoLabTelestratorOverlayProps {
  videoId: string;
  currentTimeSec: number;
  activeTool: TelestrationToolPro;
  color: string;
  strokeWidth: number;
  opacity: number;
  strokes: VideoLabTelestrationStroke[];
  interactive: boolean;
  onAddStroke: (stroke: Omit<VideoLabTelestrationStroke, 'id' | 'createdAtISO'>) => void;
  onDeleteStroke: (strokeId: string) => void;
}

function interpolateStrokeOffset(stroke: VideoLabTelestrationStroke, currentTimeSec: number): { dx: number; dy: number } {
  const kfs = stroke.keyframes;
  if (!kfs || kfs.length === 0) return { dx: 0, dy: 0 };
  const span = Math.max(0.2, stroke.endSec - stroke.startSec);
  const tNorm = Math.max(0, Math.min(1, (currentTimeSec - stroke.startSec) / span));
  const sorted = [...kfs].sort((a, b) => a.tNorm - b.tNorm);
  if (tNorm <= sorted[0].tNorm) {
    const ratio = sorted[0].tNorm > 0 ? tNorm / sorted[0].tNorm : 1;
    return { dx: sorted[0].dx * ratio, dy: sorted[0].dy * ratio };
  }
  for (let i = 0; i < sorted.length - 1; i += 1) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (tNorm >= a.tNorm && tNorm <= b.tNorm) {
      const seg = Math.max(0.001, b.tNorm - a.tNorm);
      const r = (tNorm - a.tNorm) / seg;
      return { dx: a.dx + (b.dx - a.dx) * r, dy: a.dy + (b.dy - a.dy) * r };
    }
  }
  const last = sorted[sorted.length - 1];
  return { dx: last.dx, dy: last.dy };
}

export const VideoLabTelestratorOverlay: React.FC<VideoLabTelestratorOverlayProps> = ({
  videoId,
  currentTimeSec,
  activeTool,
  color,
  strokeWidth,
  opacity,
  strokes,
  interactive,
  onAddStroke,
  onDeleteStroke,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [draftPoints, setDraftPoints] = useState<VideoLabPoint[] | null>(null);
  const [pendingLabelModal, setPendingLabelModal] = useState<{
    pt: VideoLabPoint;
    tool: 'text' | 'number' | 'marker' | 'player_icon';
  } | null>(null);
  const [labelInput, setLabelInput] = useState('');

  const visibleStrokes = useMemo(
    () =>
      strokes.filter(
        (s) =>
          s.videoId === videoId &&
          s.visible !== false &&
          currentTimeSec >= s.startSec &&
          currentTimeSec <= s.endSec
      ),
    [strokes, videoId, currentTimeSec]
  );

  const toPercent = (e: React.PointerEvent<SVGSVGElement>): VideoLabPoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(100, Number((((e.clientX - rect.left) / rect.width) * 100).toFixed(2)))),
      y: Math.max(0, Math.min(100, Number((((e.clientY - rect.top) / rect.height) * 100).toFixed(2)))),
    };
  };

  const isStampTool =
    activeTool === 'text' ||
    activeTool === 'number' ||
    activeTool === 'marker' ||
    activeTool === 'player_icon' ||
    activeTool === 'ball' ||
    activeTool === 'cone';

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!interactive || activeTool === 'select' || activeTool === 'eraser') return;
    e.stopPropagation();
    const pt = toPercent(e);

    if (activeTool === 'ball' || activeTool === 'cone') {
      onAddStroke({
        videoId,
        tool: activeTool,
        color,
        strokeWidth,
        opacity,
        startSec: Math.max(0, currentTimeSec - 0.5),
        endSec: currentTimeSec + 5.5,
        points: [pt],
      });
      return;
    }

    if (activeTool === 'text' || activeTool === 'number' || activeTool === 'marker' || activeTool === 'player_icon') {
      setLabelInput(activeTool === 'number' || activeTool === 'player_icon' ? '10' : '');
      setPendingLabelModal({ pt, tool: activeTool });
      return;
    }

    setDraftPoints([pt, pt]);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draftPoints) return;
    const pt = toPercent(e);
    if (activeTool === 'trajectory' || activeTool === 'freehand') {
      setDraftPoints((prev) => (prev ? [...prev, pt] : [pt]));
    } else {
      setDraftPoints((prev) => (prev ? [prev[0], pt] : [pt]));
    }
  };

  const handlePointerUp = () => {
    if (!draftPoints || activeTool === 'select' || activeTool === 'eraser' || isStampTool) {
      setDraftPoints(null);
      return;
    }
    const p0 = draftPoints[0];
    const p1 = draftPoints[draftPoints.length - 1];
    if (p0 && p1 && Math.hypot(p1.x - p0.x, p1.y - p0.y) > 0.8) {
      onAddStroke({
        videoId,
        tool: activeTool,
        color,
        strokeWidth,
        opacity,
        startSec: Math.max(0, currentTimeSec - 0.5),
        endSec: currentTimeSec + 5.5,
        points: draftPoints,
      });
    }
    setDraftPoints(null);
  };

  const renderStroke = (s: VideoLabTelestrationStroke, isDraft = false) => {
    const p0 = s.points[0];
    const p1 = s.points[s.points.length - 1];
    if (!p0) return null;
    const { dx, dy } = isDraft ? { dx: 0, dy: 0 } : interpolateStrokeOffset(s, currentTimeSec);
    const sw = s.strokeWidth * 0.24;
    const x0 = p0.x + dx;
    const y0 = p0.y + dy;
    const x1 = (p1?.x ?? p0.x) + dx;
    const y1 = (p1?.y ?? p0.y) + dy;

    const clickDeleteProps =
      !isDraft && activeTool === 'eraser'
        ? {
            onClick: (e: React.MouseEvent) => {
              e.stopPropagation();
              onDeleteStroke(s.id);
            },
            className: 'cursor-pointer hover:opacity-50',
          }
        : {};

    if (s.tool === 'arrow' || s.tool === 'line') {
      return (
        <g key={s.id} opacity={s.opacity} {...clickDeleteProps}>
          <line
            x1={x0}
            y1={y0}
            x2={x1}
            y2={y1}
            stroke={s.color}
            strokeWidth={sw}
            strokeLinecap="round"
            markerEnd={s.tool === 'arrow' ? `url(#vl-arrow-${s.color.replace('#', '')})` : undefined}
          />
        </g>
      );
    }

    if (s.tool === 'curve') {
      const mx = (x0 + x1) / 2;
      const my = Math.min(y0, y1) - Math.abs(x1 - x0) * 0.28;
      return (
        <g key={s.id} opacity={s.opacity} {...clickDeleteProps}>
          <path
            d={`M ${x0} ${y0} Q ${mx} ${my} ${x1} ${y1}`}
            fill="none"
            stroke={s.color}
            strokeWidth={sw}
            strokeLinecap="round"
            markerEnd={`url(#vl-arrow-${s.color.replace('#', '')})`}
          />
        </g>
      );
    }

    if (s.tool === 'trajectory' || s.tool === 'freehand') {
      const d = s.points.map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x + dx} ${pt.y + dy}`).join(' ');
      return (
        <path
          key={s.id}
          d={d}
          fill="none"
          stroke={s.color}
          strokeWidth={sw}
          strokeDasharray={s.tool === 'trajectory' ? '1.8 1.2' : undefined}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={s.opacity}
          {...clickDeleteProps}
        />
      );
    }

    if (s.tool === 'circle') {
      const r = Math.max(1.5, Math.hypot(x1 - x0, y1 - y0));
      return (
        <circle
          key={s.id}
          cx={x0}
          cy={y0}
          r={r}
          fill="none"
          stroke={s.color}
          strokeWidth={sw}
          opacity={s.opacity}
          {...clickDeleteProps}
        />
      );
    }

    if (s.tool === 'rect' || s.tool === 'color_zone' || s.tool === 'pressure_zone') {
      const rx = Math.min(x0, x1);
      const ry = Math.min(y0, y1);
      const rw = Math.max(2, Math.abs(x1 - x0));
      const rh = Math.max(2, Math.abs(y1 - y0));
      return (
        <g key={s.id} opacity={s.opacity} {...clickDeleteProps}>
          <rect
            x={rx}
            y={ry}
            width={rw}
            height={rh}
            rx={s.tool === 'pressure_zone' ? 1.5 : 0.4}
            fill={
              s.tool === 'color_zone'
                ? `${s.color}40`
                : s.tool === 'pressure_zone'
                ? `${s.color}4D`
                : 'none'
            }
            stroke={s.color}
            strokeWidth={sw}
            strokeDasharray={s.tool === 'pressure_zone' ? '1.6 1' : undefined}
          />
          {s.tool === 'pressure_zone' && (
            <text x={rx + rw / 2} y={ry + rh / 2 + 0.8} textAnchor="middle" fill="#fff" fontSize="2.2" fontWeight="700">
              PRESIÓN
            </text>
          )}
        </g>
      );
    }

    if (s.tool === 'text' || s.tool === 'marker') {
      return (
        <g key={s.id} opacity={s.opacity} {...clickDeleteProps}>
          {s.tool === 'marker' && <circle cx={x0} cy={y0} r="1.4" fill={s.color} stroke="#fff" strokeWidth="0.35" />}
          <rect
            x={x0 + (s.tool === 'marker' ? 2 : 0)}
            y={y0 - 2.6}
            width={Math.max(8, (s.text?.length || 4) * 1.45)}
            height={3.8}
            rx="0.8"
            fill="rgba(9,13,20,0.85)"
            stroke={s.color}
            strokeWidth="0.3"
          />
          <text
            x={x0 + (s.tool === 'marker' ? 3 : 1)}
            y={y0}
            fill="#ffffff"
            fontSize="2.2"
            fontWeight="700"
          >
            {s.text || 'Nota'}
          </text>
        </g>
      );
    }

    if (s.tool === 'number' || s.tool === 'player_icon') {
      return (
        <g key={s.id} opacity={s.opacity} {...clickDeleteProps}>
          <circle
            cx={x0}
            cy={y0}
            r={s.tool === 'player_icon' ? 2.6 : 2.1}
            fill={s.color}
            stroke="#ffffff"
            strokeWidth="0.45"
          />
          <text
            x={x0}
            y={y0 + 0.8}
            textAnchor="middle"
            fill="#ffffff"
            fontSize="2.1"
            fontWeight="700"
            fontFamily="monospace"
          >
            {s.numberLabel || s.text || '10'}
          </text>
        </g>
      );
    }

    if (s.tool === 'ball') {
      return (
        <g key={s.id} opacity={s.opacity} {...clickDeleteProps}>
          <circle cx={x0} cy={y0} r="1.8" fill="#ffffff" stroke="#0f172a" strokeWidth="0.5" />
          <circle cx={x0} cy={y0} r="0.65" fill="#0f172a" />
        </g>
      );
    }

    if (s.tool === 'cone') {
      return (
        <polygon
          key={s.id}
          points={`${x0},${y0 - 2} ${x0 - 1.6},${y0 + 1.5} ${x0 + 1.6},${y0 + 1.5}`}
          fill="#f97316"
          stroke="#ffffff"
          strokeWidth="0.35"
          opacity={s.opacity}
          {...clickDeleteProps}
        />
      );
    }

    return null;
  };

  return (
    <>
      <svg
        ref={svgRef}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className={`absolute inset-0 w-full h-full ${
          !interactive || activeTool === 'select'
            ? 'pointer-events-none'
            : activeTool === 'eraser'
            ? 'cursor-not-allowed'
            : 'cursor-crosshair'
        }`}
      >
        <defs>
          {PALETTE.map((hex) => (
            <marker
              key={hex}
              id={`vl-arrow-${hex.replace('#', '')}`}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="4.5"
              markerHeight="4.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill={hex} />
            </marker>
          ))}
        </defs>

        {visibleStrokes.map((s) => renderStroke(s, false))}

        {draftPoints &&
          activeTool !== 'select' &&
          activeTool !== 'eraser' &&
          renderStroke(
            {
              id: 'draft',
              videoId,
              tool: activeTool,
              color,
              strokeWidth,
              opacity,
              startSec: 0,
              endSec: 9999,
              points: draftPoints,
              createdAtISO: '',
            },
            true
          )}
      </svg>

      {pendingLabelModal && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute inset-0 z-30 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-xs rounded-xl border border-white/15 bg-[#111722] p-3.5 space-y-2.5 shadow-xl">
            <p className="text-xs font-bold text-white">
              {pendingLabelModal.tool === 'text'
                ? 'Texto Táctico en Video'
                : pendingLabelModal.tool === 'marker'
                ? 'Etiqueta de Marcador'
                : 'Dorsal / Número'}
            </p>
            <input
              type="text"
              autoFocus
              value={labelInput}
              onChange={(e) => setLabelInput(e.target.value)}
              placeholder={pendingLabelModal.tool === 'text' ? 'Ej: Hombre libre' : 'Ej: 10'}
              className="w-full px-3 py-1.5 rounded-lg bg-[#0B0F17] border border-white/15 text-xs text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingLabelModal(null)}
                className="px-2.5 py-1 rounded-lg border border-white/15 text-[11px] text-slate-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  onAddStroke({
                    videoId,
                    tool: pendingLabelModal.tool,
                    color,
                    strokeWidth,
                    opacity,
                    startSec: Math.max(0, currentTimeSec - 0.5),
                    endSec: currentTimeSec + 5.5,
                    points: [pendingLabelModal.pt],
                    text: labelInput.trim() || 'Nota',
                    numberLabel: labelInput.trim() || '10',
                  });
                  setPendingLabelModal(null);
                }}
                className="px-3 py-1 rounded-lg bg-[#C83246] text-white text-[11px] font-semibold cursor-pointer"
              >
                Colocar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

interface VideoLabTelestratorToolbarProps {
  videoId: string;
  currentTimeSec: number;
  activeTool: TelestrationToolPro;
  color: string;
  strokeWidth: number;
  opacity: number;
  strokes: VideoLabTelestrationStroke[];
  sequences: VideoLabTelestrationSequence[];
  canUndo: boolean;
  canRedo: boolean;
  onSelectTool: (tool: TelestrationToolPro) => void;
  onChangeColor: (color: string) => void;
  onChangeStrokeWidth: (w: number) => void;
  onChangeOpacity: (op: number) => void;
  onUndo: () => void;
  onRedo: () => void;
  onUpdateStroke: (strokeId: string, patch: Partial<VideoLabTelestrationStroke>) => void;
  onDeleteStroke: (strokeId: string) => void;
  onClearVideoStrokes: () => void;
  onSaveSequence: (name: string, strokesToSave: VideoLabTelestrationStroke[]) => void;
  onApplySequence: (seq: VideoLabTelestrationSequence, atTimeSec: number) => void;
}

export const VideoLabTelestratorToolbar: React.FC<VideoLabTelestratorToolbarProps> = ({
  videoId,
  currentTimeSec,
  activeTool,
  color,
  strokeWidth,
  opacity,
  strokes,
  sequences,
  canUndo,
  canRedo,
  onSelectTool,
  onChangeColor,
  onChangeStrokeWidth,
  onChangeOpacity,
  onUndo,
  onRedo,
  onUpdateStroke,
  onDeleteStroke,
  onClearVideoStrokes,
  onSaveSequence,
  onApplySequence,
}) => {
  const [seqName, setSeqName] = useState('');

  const videoStrokes = useMemo(
    () => strokes.filter((s) => s.videoId === videoId).sort((a, b) => a.startSec - b.startSec),
    [strokes, videoId]
  );

  const TOOLS: Array<{ id: TelestrationToolPro; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'select', label: 'Navegar', icon: MousePointer },
    { id: 'arrow', label: 'Flecha', icon: MoveRight },
    { id: 'line', label: 'Línea recta', icon: Minus },
    { id: 'curve', label: 'Curva', icon: Spline },
    { id: 'trajectory', label: 'Trayectoria', icon: ArrowUpRight },
    { id: 'freehand', label: 'Dibujo libre', icon: PenTool },
    { id: 'circle', label: 'Círculo', icon: Circle },
    { id: 'rect', label: 'Rectángulo', icon: Square },
    { id: 'color_zone', label: 'Zona color', icon: Square },
    { id: 'pressure_zone', label: 'Zona presión', icon: Target },
    { id: 'text', label: 'Texto', icon: Type },
    { id: 'number', label: 'Número', icon: Hash },
    { id: 'marker', label: 'Marcador', icon: MapPin },
    { id: 'player_icon', label: 'Jugador', icon: User },
    { id: 'ball', label: 'Balón', icon: Circle },
    { id: 'cone', label: 'Cono', icon: Triangle },
    { id: 'eraser', label: 'Borrador', icon: Eraser },
  ];

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Pizarra Táctica Sobre Video (17 Herramientas)
          </h3>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!canUndo}
              onClick={onUndo}
              className="px-2 py-1 rounded-lg border border-white/10 bg-[#0B0F17] text-xs text-slate-300 disabled:opacity-35 hover:text-white inline-flex items-center gap-1 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Deshacer</span>
            </button>
            <button
              type="button"
              disabled={!canRedo}
              onClick={onRedo}
              className="px-2 py-1 rounded-lg border border-white/10 bg-[#0B0F17] text-xs text-slate-300 disabled:opacity-35 hover:text-white inline-flex items-center gap-1 cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5" />
              <span>Rehacer</span>
            </button>
            <button
              type="button"
              onClick={onClearVideoStrokes}
              className="px-2 py-1 rounded-lg border border-rose-500/30 bg-rose-500/10 text-xs text-rose-300 hover:bg-rose-500/20 inline-flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Limpiar Todo</span>
            </button>
          </div>
        </div>

        {/* Tool Buttons */}
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
          {TOOLS.map((t) => {
            const Icon = t.icon;
            const active = activeTool === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectTool(t.id)}
                className={`px-2 py-2 rounded-xl border text-[11px] flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                  active
                    ? 'border-[#C83246] bg-[#C83246]/20 text-white font-semibold'
                    : 'border-white/[0.08] bg-[#0B0F17] text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="truncate w-full text-center">{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Color, Width, Opacity */}
        <div className="flex flex-wrap items-center gap-4 pt-1 border-t border-white/[0.07] text-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">Color:</span>
            {PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onChangeColor(c)}
                className={`w-5 h-5 rounded-full border-2 cursor-pointer ${
                  color === c ? 'border-white scale-110' : 'border-transparent'
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>

          <label className="flex items-center gap-2 text-slate-300">
            <span>Grosor ({strokeWidth}px)</span>
            <input
              type="range"
              min={1.5}
              max={8}
              step={0.5}
              value={strokeWidth}
              onChange={(e) => onChangeStrokeWidth(Number(e.target.value))}
              className="w-20 accent-[#3B7DDD]"
            />
          </label>

          <label className="flex items-center gap-2 text-slate-300">
            <span>Opacidad ({Math.round(opacity * 100)}%)</span>
            <input
              type="range"
              min={0.2}
              max={1}
              step={0.05}
              value={opacity}
              onChange={(e) => onChangeOpacity(Number(e.target.value))}
              className="w-20 accent-[#3B7DDD]"
            />
          </label>
        </div>
      </div>

      {/* Synchronized Strokes & Keyframe Animation List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-white">Dibujos Sincronizados ({videoStrokes.length})</h4>
            <span className="text-[11px] font-mono text-slate-400">Tiempo: {currentTimeSec.toFixed(1)}s</span>
          </div>
          {videoStrokes.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">
              Elige una herramienta y dibuja directamente sobre el reproductor.
            </p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {videoStrokes.map((s) => (
                <div
                  key={s.id}
                  className="p-2.5 rounded-xl border border-white/[0.08] bg-[#0B0F17] flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => onUpdateStroke(s.id, { visible: s.visible === false ? true : false })}
                      className="p-0.5 text-slate-400 hover:text-white cursor-pointer"
                      title={s.visible === false ? 'Mostrar anotación' : 'Ocultar anotación'}
                    >
                      {s.visible === false ? <EyeOff className="w-3.5 h-3.5 text-amber-400" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    <input
                      type="color"
                      value={s.color}
                      onChange={(e) => onUpdateStroke(s.id, { color: e.target.value })}
                      className="w-4 h-4 rounded cursor-pointer border-0 bg-transparent p-0"
                      title="Cambiar color"
                    />
                    <span className={`font-semibold uppercase text-[11px] ${s.visible === false ? 'text-slate-500 line-through' : 'text-white'}`}>
                      {s.tool}
                    </span>
                    {(s.tool === 'text' || s.tool === 'marker' || s.text) && (
                      <input
                        type="text"
                        value={s.text || ''}
                        onChange={(e) => onUpdateStroke(s.id, { text: e.target.value })}
                        placeholder="Etiqueta..."
                        className="w-24 px-1.5 py-0.5 rounded bg-[#161E2E] border border-white/10 text-[11px] text-white"
                      />
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      step={0.5}
                      value={Number(s.startSec.toFixed(1))}
                      onChange={(e) => onUpdateStroke(s.id, { startSec: Math.max(0, Number(e.target.value)) })}
                      className="w-14 px-1.5 py-0.5 rounded bg-[#161E2E] border border-white/10 font-mono text-[11px] text-white"
                      title="Aparece (seg)"
                    />
                    <span className="text-slate-500">–</span>
                    <input
                      type="number"
                      step={0.5}
                      value={Number(s.endSec.toFixed(1))}
                      onChange={(e) =>
                        onUpdateStroke(s.id, { endSec: Math.max(s.startSec + 0.5, Number(e.target.value)) })
                      }
                      className="w-14 px-1.5 py-0.5 rounded bg-[#161E2E] border border-white/10 font-mono text-[11px] text-white"
                      title="Desaparece (seg)"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateStroke(s.id, {
                          keyframes:
                            s.keyframes && s.keyframes.length > 0
                              ? undefined
                              : [
                                  { tNorm: 0, dx: 0, dy: 0 },
                                  { tNorm: 1, dx: 8, dy: -5 },
                                ],
                        })
                      }
                      className={`px-2 py-0.5 rounded border text-[10px] inline-flex items-center gap-1 cursor-pointer ${
                        s.keyframes && s.keyframes.length > 0
                          ? 'border-[#3B7DDD] bg-[#182338] text-white'
                          : 'border-white/10 text-slate-400'
                      }`}
                      title="Activar/desactivar animación progresiva en el tiempo"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Animar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteStroke(s.id)}
                      className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Save & Reuse Sequences */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-3.5 space-y-3">
          <h4 className="text-xs font-bold text-white">Guardar & Reutilizar Secuencias de Dibujo</h4>
          <div className="flex gap-2">
            <input
              type="text"
              value={seqName}
              onChange={(e) => setSeqName(e.target.value)}
              placeholder="Nombre de secuencia (ej. Presión 4-3-3)..."
              className="flex-1 px-3 py-1.5 rounded-xl bg-[#0B0F17] border border-white/[0.1] text-xs text-white"
            />
            <button
              type="button"
              disabled={videoStrokes.length === 0 || !seqName.trim()}
              onClick={() => {
                onSaveSequence(seqName.trim(), videoStrokes);
                setSeqName('');
              }}
              className="px-3 py-1.5 rounded-xl bg-[#3B7DDD] disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Guardar</span>
            </button>
          </div>
          <div className="space-y-1.5 max-h-44 overflow-y-auto">
            {sequences.map((seq) => (
              <div
                key={seq.id}
                className="px-3 py-2 rounded-xl border border-white/[0.08] bg-[#0B0F17] flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-white truncate">{seq.name}</p>
                  <p className="text-[11px] text-slate-400">{seq.strokes.length} trazos</p>
                </div>
                <button
                  type="button"
                  onClick={() => onApplySequence(seq, currentTimeSec)}
                  className="px-2.5 py-1 rounded-lg border border-white/15 bg-[#161E2E] hover:bg-[#1E2A40] text-[11px] text-white inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Plus className="w-3 h-3" />
                  <Copy className="w-3 h-3" />
                  <span>Insertar aquí</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
