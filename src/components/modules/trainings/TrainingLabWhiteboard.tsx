import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  Eraser,
  Maximize2,
  MousePointer,
  Paperclip,
  PenTool,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Type as TypeIcon,
} from 'lucide-react';
import {
  LabWhiteboardDiagram,
  WhiteboardElement,
  WorkoutFieldSurface,
} from '../../../lib/trainingLabUtils';

interface TrainingLabWhiteboardProps {
  isDark: boolean;
  canEdit: boolean;
  diagrams: LabWhiteboardDiagram[];
  onSaveDiagram: (diagram: LabWhiteboardDiagram) => void;
  onDeleteDiagram: (diagramId: string) => void;
  onToggleAttachDiagram: (diagramId: string) => void;
}

const FIELD_SURFACES: WorkoutFieldSurface[] = [
  'Fútbol',
  'Fútbol reducido',
  'Básquet',
  'Vóley',
  'Handball',
  'Cancha genérica',
  'Gimnasio',
  'Espacio personalizado',
];

type ToolKind = WhiteboardElement['kind'] | 'select';

const TOOLS: Array<{ id: ToolKind; label: string }> = [
  { id: 'player_a', label: 'Jugador A' },
  { id: 'player_b', label: 'Jugador B' },
  { id: 'gk', label: 'Arquero' },
  { id: 'cone', label: 'Cono' },
  { id: 'ball', label: 'Pelota' },
  { id: 'goal', label: 'Arco' },
  { id: 'circuit_num', label: 'Estación #' },
  { id: 'zone', label: 'Zona / Rect.' },
  { id: 'arrow', label: 'Flecha' },
  { id: 'path', label: 'Trazo libre' },
  { id: 'text', label: 'Texto' },
];

const COLORS = ['#C83246', '#C68A32', '#5A9BE2', '#2E8B6D', '#ffffff', '#735EC2'];

function drawSurfaceBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  surface: WorkoutFieldSurface
) {
  // Base turf / parquet / dark gym floor
  if (surface === 'Fútbol' || surface === 'Fútbol reducido') {
    ctx.fillStyle = '#0e4628';
  } else if (surface === 'Básquet' || surface === 'Handball') {
    ctx.fillStyle = '#5c3d24';
  } else if (surface === 'Vóley') {
    ctx.fillStyle = '#1e3a5f';
  } else if (surface === 'Gimnasio') {
    ctx.fillStyle = '#171a21';
  } else {
    ctx.fillStyle = '#121a26';
  }
  ctx.fillRect(0, 0, w, h);

  // Pitch / Court markings
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  const pad = 28;
  ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

  if (surface === 'Fútbol' || surface === 'Fútbol reducido' || surface === 'Cancha genérica') {
    // Halfway line + center circle
    ctx.beginPath();
    ctx.moveTo(w / 2, pad);
    ctx.lineTo(w / 2, h - pad);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 54, 0, Math.PI * 2);
    ctx.stroke();

    // Penalty boxes
    ctx.strokeRect(pad, h * 0.25, 86, h * 0.5);
    ctx.strokeRect(w - pad - 86, h * 0.25, 86, h * 0.5);
    if (surface === 'Fútbol') {
      ctx.strokeRect(pad, h * 0.37, 36, h * 0.26);
      ctx.strokeRect(w - pad - 36, h * 0.37, 36, h * 0.26);
    }
  } else if (surface === 'Básquet') {
    ctx.beginPath();
    ctx.moveTo(w / 2, pad);
    ctx.lineTo(w / 2, h - pad);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 48, 0, Math.PI * 2);
    ctx.stroke();
    // 3-pt arcs
    ctx.beginPath();
    ctx.arc(pad + 20, h / 2, 120, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w - pad - 20, h / 2, 120, Math.PI / 2, (3 * Math.PI) / 2);
    ctx.stroke();
    ctx.strokeRect(pad, h * 0.36, 95, h * 0.28);
    ctx.strokeRect(w - pad - 95, h * 0.36, 95, h * 0.28);
  } else if (surface === 'Vóley') {
    // Net + 3m lines
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(w / 2, pad - 6);
    ctx.lineTo(w / 2, h - pad + 6);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.35, pad);
    ctx.lineTo(w * 0.35, h - pad);
    ctx.moveTo(w * 0.65, pad);
    ctx.lineTo(w * 0.65, h - pad);
    ctx.stroke();
  } else if (surface === 'Handball') {
    ctx.beginPath();
    ctx.moveTo(w / 2, pad);
    ctx.lineTo(w / 2, h - pad);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(pad, h / 2, 115, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w - pad, h / 2, 115, Math.PI / 2, (3 * Math.PI) / 2);
    ctx.stroke();
  } else if (surface === 'Gimnasio') {
    // Grid tiles + racks zones
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    for (let x = pad + 60; x < w - pad; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, pad);
      ctx.lineTo(x, h - pad);
      ctx.stroke();
    }
    for (let y = pad + 60; y < h - pad; y += 60) {
      ctx.beginPath();
      ctx.moveTo(pad, y);
      ctx.lineTo(w - pad, y);
      ctx.stroke();
    }
  }
}

function drawWhiteboardElements(
  ctx: CanvasRenderingContext2D,
  elements: WhiteboardElement[]
) {
  elements.forEach((el) => {
    ctx.save();
    if (el.kind === 'player_a' || el.kind === 'player_b' || el.kind === 'gk') {
      ctx.fillStyle = el.color;
      ctx.beginPath();
      ctx.arc(el.x, el.y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0B0E14';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#0B0E14';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(el.label || (el.kind === 'gk' ? 'GK' : 'J'), el.x, el.y);
    } else if (el.kind === 'cone') {
      ctx.fillStyle = el.color;
      ctx.beginPath();
      ctx.moveTo(el.x, el.y - 10);
      ctx.lineTo(el.x + 9, el.y + 8);
      ctx.lineTo(el.x - 9, el.y + 8);
      ctx.closePath();
      ctx.fill();
    } else if (el.kind === 'ball') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(el.x, el.y, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (el.kind === 'goal') {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.strokeRect(el.x - 24, el.y - 12, 48, 24);
    } else if (el.kind === 'circuit_num') {
      ctx.fillStyle = '#C83246';
      ctx.fillRect(el.x - 14, el.y - 14, 28, 28);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(el.x - 14, el.y - 14, 28, 28);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(el.label || 'E1', el.x, el.y);
    } else if (el.kind === 'zone' && el.x2 !== undefined && el.y2 !== undefined) {
      ctx.fillStyle = `${el.color}28`;
      ctx.strokeStyle = el.color;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      const rx = Math.min(el.x, el.x2);
      const ry = Math.min(el.y, el.y2);
      const rw = Math.abs(el.x2 - el.x);
      const rh = Math.abs(el.y2 - el.y);
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeRect(rx, ry, rw, rh);
      ctx.setLineDash([]);
    } else if (el.kind === 'arrow' && el.x2 !== undefined && el.y2 !== undefined) {
      ctx.strokeStyle = el.color;
      ctx.fillStyle = el.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(el.x, el.y);
      ctx.lineTo(el.x2, el.y2);
      ctx.stroke();
      const angle = Math.atan2(el.y2 - el.y, el.x2 - el.x);
      ctx.beginPath();
      ctx.moveTo(el.x2, el.y2);
      ctx.lineTo(el.x2 - 12 * Math.cos(angle - Math.PI / 6), el.y2 - 12 * Math.sin(angle - Math.PI / 6));
      ctx.lineTo(el.x2 - 12 * Math.cos(angle + Math.PI / 6), el.y2 - 12 * Math.sin(angle + Math.PI / 6));
      ctx.closePath();
      ctx.fill();
    } else if (el.kind === 'path' && el.points && el.points.length > 1) {
      ctx.strokeStyle = el.color;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(el.points[0].x, el.points[0].y);
      el.points.forEach((pt) => ctx.lineTo(pt.x, pt.y));
      ctx.stroke();
    } else if (el.kind === 'text') {
      ctx.fillStyle = el.color;
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(el.label || 'Nota', el.x, el.y);
    }
    ctx.restore();
  });
}

export const TrainingLabWhiteboard: React.FC<TrainingLabWhiteboardProps> = ({
  isDark,
  canEdit,
  diagrams,
  onSaveDiagram,
  onDeleteDiagram,
  onToggleAttachDiagram,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [activeDiagramId, setActiveDiagramId] = useState<string>(diagrams[0]?.id || '');
  const [title, setTitle] = useState('Esquema Táctico / Circuito Principal');
  const [surface, setSurface] = useState<WorkoutFieldSurface>('Fútbol');
  const [tool, setTool] = useState<ToolKind>('player_a');
  const [color, setColor] = useState<string>('#C83246');
  const [textStamp, setTextStamp] = useState('Presión');
  const [elements, setElements] = useState<WhiteboardElement[]>([]);
  const [draftShape, setDraftShape] = useState<WhiteboardElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  const selectedDiagram = useMemo(
    () => diagrams.find((d) => d.id === activeDiagramId),
    [diagrams, activeDiagramId]
  );

  useEffect(() => {
    if (selectedDiagram) {
      setTitle(selectedDiagram.title);
      setSurface(selectedDiagram.surface);
      setElements(selectedDiagram.elements);
    }
  }, [selectedDiagram]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawSurfaceBackground(ctx, canvas.width, canvas.height, surface);
    const list = draftShape ? [...elements, draftShape] : elements;
    drawWhiteboardElements(ctx, list);
  }, [surface, elements, draftShape]);

  const getLogicalCoords = (e: React.PointerEvent<HTMLCanvasElement>): { x: number; y: number } => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: Math.round((e.clientX - rect.left) * scaleX),
      y: Math.round((e.clientY - rect.top) * scaleY),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canEdit || tool === 'select') return;
    const { x, y } = getLogicalCoords(e);
    if (tool === 'arrow' || tool === 'zone') {
      setIsDrawing(true);
      setDraftShape({
        id: `el_${Date.now()}`,
        kind: tool,
        x,
        y,
        x2: x,
        y2: y,
        color,
      });
      return;
    }
    if (tool === 'path') {
      setIsDrawing(true);
      setDraftShape({
        id: `el_${Date.now()}`,
        kind: 'path',
        x,
        y,
        points: [{ x, y }],
        color,
      });
      return;
    }

    // Stamp tools
    const nextNum = elements.filter((el) => el.kind === tool).length + 1;
    let label = '';
    if (tool === 'player_a') label = `A${nextNum}`;
    if (tool === 'player_b') label = `B${nextNum}`;
    if (tool === 'gk') label = 'GK';
    if (tool === 'circuit_num') label = `E${nextNum}`;
    if (tool === 'text') label = textStamp.trim() || 'Nota';

    setElements((prev) => [
      ...prev,
      {
        id: `el_${Date.now()}_${nextNum}`,
        kind: tool,
        x,
        y,
        color:
          tool === 'player_a'
            ? '#C83246'
            : tool === 'player_b'
            ? '#5A9BE2'
            : tool === 'gk'
            ? '#C68A32'
            : tool === 'cone'
            ? '#C96846'
            : color,
        label,
      },
    ]);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !draftShape) return;
    const { x, y } = getLogicalCoords(e);
    if (draftShape.kind === 'arrow' || draftShape.kind === 'zone') {
      setDraftShape((prev) => (prev ? { ...prev, x2: x, y2: y } : null));
    } else if (draftShape.kind === 'path') {
      setDraftShape((prev) =>
        prev ? { ...prev, points: [...(prev.points || []), { x, y }] } : null
      );
    }
  };

  const handlePointerUp = () => {
    if (!isDrawing || !draftShape) return;
    setElements((prev) => [...prev, draftShape]);
    setDraftShape(null);
    setIsDrawing(false);
  };

  const handleSaveCurrent = () => {
    const canvas = canvasRef.current;
    const previewDataUrl = canvas ? canvas.toDataURL('image/png') : undefined;
    const diagramId = selectedDiagram?.id || `diag_${Date.now()}`;
    onSaveDiagram({
      id: diagramId,
      title: title.trim() || 'Diagrama Táctico SportPro',
      surface,
      elements,
      previewDataUrl,
      attachedToWorkout: selectedDiagram?.attachedToWorkout ?? true,
      updatedAtISO: new Date().toISOString(),
    });
    setActiveDiagramId(diagramId);
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = `${title.replace(/\s+/g, '_') || 'pizarra'}.png`;
    link.click();
  };

  const cardBg = isDark
    ? 'sp-neon-card text-slate-100'
    : 'sp-neon-card text-slate-900';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputCls = isDark
    ? 'rounded-xl border border-white/[0.10] bg-[#0B0E14] px-3 py-1.5 text-xs text-slate-100 focus:border-rose-500 focus:outline-none'
    : 'rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-rose-500 focus:outline-none';

  return (
    <div className="space-y-5">
      <div
        style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
        className={`p-5 ${cardBg}`}
      >
        {/* Header & Surface Selector */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-rose-500">
              <PenTool className="h-4 w-4" />
              Pizarra Táctica & Diseñador Espacial SportPro
            </h3>
            <p className={`text-xs ${mutedCls}`}>
              8 superficies deportivas interactivas · Adjunta diagramas directamente al entrenamiento y exportaciones PDF/Word
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              disabled={!canEdit}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Título del esquema..."
              className={`${inputCls} min-w-[200px]`}
            />
            <select
              disabled={!canEdit}
              value={surface}
              onChange={(e) => setSurface(e.target.value as WorkoutFieldSurface)}
              className={inputCls}
            >
              {FIELD_SURFACES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            {canEdit && (
              <button
                type="button"
                onClick={handleSaveCurrent}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-500"
              >
                <Save className="h-3.5 w-3.5" />
                Guardar & Adjuntar
              </button>
            )}
            <button
              type="button"
              onClick={handleDownloadPng}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                isDark ? 'border-white/[0.10] hover:bg-white/[0.06]' : 'border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Download className="h-3.5 w-3.5" />
              PNG
            </button>
          </div>
        </div>

        {/* Drawing Toolbar */}
        {canEdit && (
          <div className={`mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border p-2.5 ${isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200/90 bg-slate-50'}`}>
            <div className="flex flex-wrap items-center gap-1">
              {TOOLS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTool(t.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                    tool === t.id
                      ? 'bg-rose-600 text-white'
                      : isDark
                      ? 'text-slate-300 hover:bg-white/[0.06]'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {tool === 'text' && (
                <input
                  type="text"
                  value={textStamp}
                  onChange={(e) => setTextStamp(e.target.value)}
                  placeholder="Etiqueta texto"
                  className={`${inputCls} w-28`}
                />
              )}
              <div className="flex items-center gap-1">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`h-4 w-4 rounded-full border border-slate-500 ${color === c ? 'ring-2 ring-rose-500' : ''}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => setElements((prev) => prev.slice(0, -1))}
                disabled={elements.length === 0}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold disabled:opacity-40 ${
                  isDark ? 'border-white/[0.10]' : 'border-slate-200'
                }`}
              >
                <RotateCcw className="h-3 w-3" />
                Deshacer
              </button>
              <button
                type="button"
                onClick={() => setElements([])}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 px-2.5 py-1 text-[11px] font-semibold text-rose-400"
              >
                <Eraser className="h-3 w-3" />
                Limpiar
              </button>
            </div>
          </div>
        )}

        {/* Responsive Interactive Canvas */}
        <div className={`overflow-hidden rounded-xl border ${isDark ? 'border-white/[0.08]' : 'border-slate-200'}`}>
          <canvas
            ref={canvasRef}
            width={820}
            height={460}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            className="block w-full cursor-crosshair touch-none"
          />
        </div>
      </div>

      {/* Saved Diagrams Gallery */}
      <div
        style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
        className={`p-5 ${cardBg}`}
      >
        <div className="mb-3 flex items-center justify-between">
          <h4 className="font-display text-xs font-bold uppercase tracking-wider">
            Diagramas Guardados de la Sesión ({diagrams.length})
          </h4>
          {canEdit && (
            <button
              type="button"
              onClick={() => {
                setActiveDiagramId('');
                setTitle(`Esquema #${diagrams.length + 1}`);
                setElements([]);
              }}
              className="inline-flex items-center gap-1 text-xs font-bold text-rose-500 hover:underline"
            >
              <Plus className="h-3.5 w-3.5" /> Nuevo lienzo limpio
            </button>
          )}
        </div>

        {diagrams.length === 0 ? (
          <p className={`py-4 text-center text-xs ${mutedCls}`}>
            Aún no hay diagramas guardados. Dibuja arriba y pulsa "Guardar & Adjuntar".
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {diagrams.map((d) => (
              <div
                key={d.id}
                className={`overflow-hidden rounded-xl border p-3 ${
                  activeDiagramId === d.id
                    ? 'border-rose-500 bg-rose-500/[0.06]'
                    : isDark
                    ? 'border-white/[0.08] bg-[#0B0E14]'
                    : 'border-slate-200/90 bg-slate-50'
                }`}
              >
                {d.previewDataUrl && (
                  <img
                    src={d.previewDataUrl}
                    alt={d.title}
                    onClick={() => setActiveDiagramId(d.id)}
                    className="mb-2 h-32 w-full cursor-pointer rounded-lg object-cover"
                  />
                )}
                <p className="truncate text-xs font-bold">{d.title}</p>
                <p className={`text-[11px] ${mutedCls}`}>
                  {d.surface} · {d.elements.length} elementos
                </p>
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleAttachDiagram(d.id)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                      d.attachedToWorkout
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : isDark
                        ? 'bg-white/[0.06] text-slate-400'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {d.attachedToWorkout ? <Check className="h-3 w-3" /> : <Paperclip className="h-3 w-3" />}
                    {d.attachedToWorkout ? 'Adjunto a Exportación' : 'Adjuntar'}
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setActiveDiagramId(d.id)}
                      className={`rounded-lg border px-2 py-1 text-[11px] font-semibold ${isDark ? 'border-white/[0.10]' : 'border-slate-200'}`}
                    >
                      Abrir
                    </button>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => onDeleteDiagram(d.id)}
                        className="rounded-lg border border-rose-500/30 p-1 text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
