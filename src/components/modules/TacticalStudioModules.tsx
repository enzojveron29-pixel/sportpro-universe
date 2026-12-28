import { setCloudLocalItem } from '../../lib/cloudLocalWrite';
import React, { useRef, useState } from 'react';
import {
  Activity,
  Compass,
  MousePointer,
  MoveRight,
  Play,
  RotateCcw,
  Save,
  Undo2,
  Users,
} from 'lucide-react';
import { useSportPro } from '../../context/SportProContext';
import { MediaAttachment } from '../../lib/mediaUtils';
import { MediaAttachmentGallery, MediaAttachmentUploader } from '../MediaAttachmentUploader';
import { TacticalArenaModule } from './TacticalArenaModule';
import { VideoLabModule } from './VideoLabModule';
import { Experiencia3DModule } from './Experiencia3DModule';
import { GemeloDigitalModule } from './GemeloDigitalModule';
import { CrimsonSectionBanner } from './shared/NeonArenaCard';

interface PlayerToken {
  id: string;
  label: string;
  x: number;
  y: number;
  team: 'home' | 'away' | 'ball';
}

interface DrawStroke {
  id: string;
  kind: 'arrow' | 'dashed' | 'zone';
  color: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

const FORMATIONS: Record<string, Array<{ label: string; x: number; y: number }>> = {
  '4-3-3': [
    { label: '1', x: 8, y: 50 },
    { label: '4', x: 26, y: 18 },
    { label: '2', x: 24, y: 40 },
    { label: '6', x: 24, y: 60 },
    { label: '3', x: 26, y: 82 },
    { label: '5', x: 46, y: 50 },
    { label: '8', x: 52, y: 28 },
    { label: '10', x: 54, y: 72 },
    { label: '7', x: 76, y: 20 },
    { label: '9', x: 80, y: 50 },
    { label: '11', x: 76, y: 80 },
  ],
  '4-4-2': [
    { label: '1', x: 8, y: 50 },
    { label: '4', x: 26, y: 16 },
    { label: '2', x: 24, y: 38 },
    { label: '6', x: 24, y: 62 },
    { label: '3', x: 26, y: 84 },
    { label: '7', x: 52, y: 18 },
    { label: '5', x: 48, y: 40 },
    { label: '8', x: 48, y: 60 },
    { label: '11', x: 52, y: 82 },
    { label: '9', x: 78, y: 38 },
    { label: '10', x: 78, y: 62 },
  ],
  '3-5-2': [
    { label: '1', x: 8, y: 50 },
    { label: '2', x: 25, y: 25 },
    { label: '6', x: 23, y: 50 },
    { label: '3', x: 25, y: 75 },
    { label: '7', x: 48, y: 14 },
    { label: '5', x: 46, y: 36 },
    { label: '10', x: 56, y: 50 },
    { label: '8', x: 46, y: 64 },
    { label: '11', x: 48, y: 86 },
    { label: '9', x: 78, y: 38 },
    { label: '19', x: 78, y: 62 },
  ],
};

const ABP_PRESETS: Record<string, { label: string; home: Array<{ label: string; x: number; y: number }>; away: Array<{ label: string; x: number; y: number }>; ball: { x: number; y: number } }> = {
  corner: {
    label: 'Córner Ofensivo',
    home: [
      { label: '1', x: 10, y: 50 },
      { label: '4', x: 52, y: 42 },
      { label: '3', x: 52, y: 58 },
      { label: '2', x: 86, y: 42 },
      { label: '6', x: 88, y: 50 },
      { label: '9', x: 90, y: 58 },
      { label: '5', x: 80, y: 46 },
      { label: '8', x: 76, y: 54 },
      { label: '10', x: 94, y: 10 },
      { label: '7', x: 84, y: 24 },
      { label: '11', x: 74, y: 66 },
    ],
    away: [
      { label: '1', x: 95, y: 50 },
      { label: '2', x: 91, y: 40 },
      { label: '6', x: 91, y: 48 },
      { label: '4', x: 91, y: 56 },
      { label: '3', x: 86, y: 34 },
      { label: '5', x: 85, y: 44 },
      { label: '8', x: 85, y: 54 },
      { label: '7', x: 88, y: 22 },
      { label: '11', x: 76, y: 48 },
      { label: '9', x: 60, y: 50 },
    ],
    ball: { x: 96, y: 8 },
  },
  tiro_libre: {
    label: 'Tiro Libre Frontal',
    home: [
      { label: '1', x: 10, y: 50 },
      { label: '4', x: 46, y: 30 },
      { label: '3', x: 46, y: 70 },
      { label: '2', x: 78, y: 34 },
      { label: '6', x: 78, y: 66 },
      { label: '5', x: 58, y: 50 },
      { label: '10', x: 68, y: 48 },
      { label: '8', x: 68, y: 54 },
      { label: '7', x: 82, y: 26 },
      { label: '9', x: 84, y: 50 },
      { label: '11', x: 82, y: 74 },
    ],
    away: [
      { label: '1', x: 95, y: 50 },
      { label: '2', x: 78, y: 46 },
      { label: '6', x: 78, y: 49 },
      { label: '4', x: 78, y: 52 },
      { label: '3', x: 78, y: 55 },
      { label: '5', x: 84, y: 36 },
      { label: '8', x: 84, y: 62 },
      { label: '9', x: 56, y: 50 },
    ],
    ball: { x: 69.5, y: 50 },
  },
  salida: {
    label: 'Salida de Presión',
    home: [
      { label: '1', x: 7, y: 50 },
      { label: '2', x: 16, y: 36 },
      { label: '6', x: 16, y: 64 },
      { label: '4', x: 24, y: 16 },
      { label: '3', x: 24, y: 84 },
      { label: '5', x: 26, y: 50 },
      { label: '8', x: 38, y: 32 },
      { label: '10', x: 38, y: 68 },
      { label: '7', x: 56, y: 20 },
      { label: '9', x: 62, y: 50 },
      { label: '11', x: 56, y: 80 },
    ],
    away: [
      { label: '9', x: 22, y: 46 },
      { label: '7', x: 24, y: 24 },
      { label: '11', x: 24, y: 74 },
      { label: '10', x: 31, y: 50 },
      { label: '8', x: 36, y: 32 },
      { label: '5', x: 36, y: 68 },
    ],
    ball: { x: 9, y: 50 },
  },
  penal: {
    label: 'Penal & Rebotes',
    home: [
      { label: '1', x: 10, y: 50 },
      { label: '4', x: 54, y: 44 },
      { label: '3', x: 54, y: 56 },
      { label: '9', x: 87, y: 50 },
      { label: '7', x: 78, y: 26 },
      { label: '11', x: 78, y: 74 },
      { label: '10', x: 77, y: 42 },
      { label: '8', x: 77, y: 58 },
    ],
    away: [
      { label: '1', x: 96, y: 50 },
      { label: '2', x: 79, y: 34 },
      { label: '6', x: 79, y: 66 },
      { label: '4', x: 76, y: 47 },
      { label: '3', x: 76, y: 53 },
    ],
    ball: { x: 89.5, y: 50 },
  },
};

export const TacticalStudioModules: React.FC<{ moduleId: string }> = ({ moduleId }) => {
  if (moduleId === 'tactica' || moduleId === 'abp_balon_parado') {
    return <TacticalArenaModule moduleId={moduleId} />;
  }
  if (moduleId === 'videolab') {
    return <VideoLabModule />;
  }
  if (moduleId === 'experiencia_interactiva') {
    return <Experiencia3DModule />;
  }
  if (moduleId === 'gemelo_digital_simulador') {
    return <GemeloDigitalModule />;
  }
  return <LegacyTacticalStudioInner moduleId={moduleId} />;
};

const LegacyTacticalStudioInner: React.FC<{ moduleId: string }> = ({ moduleId }) => {
  const { createModuleItem, moduleItems, activeInstitution, theme } = useSportPro();
  const isDark = theme === 'dark';
  const [tacticalMedia, setTacticalMedia] = useState<MediaAttachment[]>([]);

  // Tactical Board State
  const [formation, setFormation] = useState<'4-3-3' | '4-4-2' | '3-5-2'>('4-3-3');
  const [is3DPerspective, setIs3DPerspective] = useState(false);
  const [showAwayTeam, setShowAwayTeam] = useState(moduleId === 'abp_balon_parado');
  const [boardTool, setBoardTool] = useState<'move' | 'arrow' | 'dashed' | 'zone'>('move');
  const [drawColor, setDrawColor] = useState('#2E8B6D');
  const [playTitle, setPlayTitle] = useState('');
  const [tokens, setTokens] = useState<PlayerToken[]>(() => [
    ...FORMATIONS['4-3-3'].map((t, i) => ({ id: `h_${i}`, label: t.label, x: t.x, y: t.y, team: 'home' as const })),
    { id: 'ball', label: '⚽', x: 50, y: 50, team: 'ball' },
  ]);
  const [strokes, setStrokes] = useState<DrawStroke[]>([]);
  const [activeStroke, setActiveStroke] = useState<DrawStroke | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [animating, setAnimating] = useState(false);
  const pitchRef = useRef<HTMLDivElement | null>(null);

  const buildBoardTokens = (f: '4-3-3' | '4-4-2' | '3-5-2', includeAway: boolean): PlayerToken[] => {
    const home = FORMATIONS[f].map((t, i) => ({ id: `h_${i}`, label: t.label, x: t.x, y: t.y, team: 'home' as const }));
    const away = includeAway
      ? FORMATIONS[f].map((t, i) => ({
          id: `a_${i}`,
          label: t.label,
          x: Math.max(6, Math.min(94, 100 - t.x)),
          y: t.y,
          team: 'away' as const,
        }))
      : [];
    return [...home, ...away, { id: 'ball', label: '⚽', x: 50, y: 50, team: 'ball' }];
  };

  const applyFormation = (f: '4-3-3' | '4-4-2' | '3-5-2') => {
    setFormation(f);
    setTokens(buildBoardTokens(f, showAwayTeam));
  };

  const toggleAwayTeam = () => {
    const next = !showAwayTeam;
    setShowAwayTeam(next);
    setTokens((prev) => {
      const noAway = prev.filter((t) => t.team !== 'away');
      if (!next) return noAway;
      const away = FORMATIONS[formation].map((t, i) => ({
        id: `a_${i}`,
        label: t.label,
        x: Math.max(6, Math.min(94, 100 - t.x)),
        y: t.y,
        team: 'away' as const,
      }));
      return [...noAway, ...away];
    });
  };

  const applyAbpPreset = (presetKey: string) => {
    const preset = ABP_PRESETS[presetKey];
    if (!preset) return;
    setShowAwayTeam(true);
    setPlayTitle(preset.label);
    setTokens([
      ...preset.home.map((t, i) => ({ id: `h_${i}`, label: t.label, x: t.x, y: t.y, team: 'home' as const })),
      ...preset.away.map((t, i) => ({ id: `a_${i}`, label: t.label, x: t.x, y: t.y, team: 'away' as const })),
      { id: 'ball', label: '⚽', x: preset.ball.x, y: preset.ball.y, team: 'ball' as const },
    ]);
  };

  const getRelativePos = (clientX: number, clientY: number) => {
    if (!pitchRef.current) return { x: 50, y: 50 };
    const rect = pitchRef.current.getBoundingClientRect();
    return {
      x: Math.max(2, Math.min(98, ((clientX - rect.left) / rect.width) * 100)),
      y: Math.max(4, Math.min(96, ((clientY - rect.top) / rect.height) * 100)),
    };
  };

  const handlePitchPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (boardTool === 'move') return;
    const { x, y } = getRelativePos(e.clientX, e.clientY);
    setActiveStroke({
      id: `st_${Date.now()}`,
      kind: boardTool,
      color: drawColor,
      x1: x,
      y1: y,
      x2: x,
      y2: y,
    });
  };

  const handlePitchPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const { x, y } = getRelativePos(e.clientX, e.clientY);
    if (draggingId) {
      setTokens((prev) => prev.map((t) => (t.id === draggingId ? { ...t, x, y } : t)));
      return;
    }
    if (activeStroke) {
      setActiveStroke((prev) => (prev ? { ...prev, x2: x, y2: y } : null));
    }
  };

  const handlePitchPointerUp = () => {
    setDraggingId(null);
    if (activeStroke) {
      const dist = Math.hypot(activeStroke.x2 - activeStroke.x1, activeStroke.y2 - activeStroke.y1);
      if (dist > 2) {
        setStrokes((prev) => [...prev, activeStroke]);
      }
      setActiveStroke(null);
    }
  };

  const playAnimation = () => {
    setAnimating(true);
    setTokens((prev) =>
      prev.map((t) =>
        t.team === 'home'
          ? { ...t, x: Math.min(92, t.x + (t.x > 30 ? 8 : 3)) }
          : t.team === 'ball'
          ? { ...t, x: Math.min(94, t.x + 10) }
          : t
      )
    );
    window.setTimeout(() => setAnimating(false), 900);
  };

  // Pizarra Táctica PRO & Estrategia ABP
  const allSavedPlays = moduleItems.filter(
    (i) => !i.deleted && i.institutionId === activeInstitution.id && i.moduleId === moduleId
  );

  return (
    <div className="space-y-4">
      <CrimsonSectionBanner
        title={moduleId === 'abp_balon_parado' ? 'Estrategia ABP — Balón Parado' : 'Pizarra Táctica PRO 2D/3D'}
        subtitle={moduleId === 'abp_balon_parado' ? 'ESTRATEGIA ABP · BALÓN PARADO' : 'PIZARRA INTERACTIVA MODO ESTUDIO'}
        icon={<Compass className="w-5 h-5" />}
        helpId={moduleId}
        rightSlot={
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {(['4-3-3', '4-4-2', '3-5-2'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => applyFormation(f)}
                className={`px-3 py-1.5 rounded-lg border font-mono cursor-pointer ${
                  formation === f
                    ? 'border-emerald-400 bg-emerald-500 text-slate-950 font-bold'
                    : 'border-white/20 bg-black/30 text-white hover:bg-black/50'
                }`}
              >
                {f}
              </button>
            ))}
            <button
              type="button"
              onClick={toggleAwayTeam}
              className={`px-3 py-1.5 rounded-lg border flex items-center gap-1 cursor-pointer ${
                showAwayTeam
                  ? 'border-rose-400 bg-rose-500/25 text-white font-semibold'
                  : 'border-white/20 bg-black/30 text-white hover:bg-black/50'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>{showAwayTeam ? 'Ocultar Rival' : '+ Rival'}</span>
            </button>
            <button
              type="button"
              onClick={() => setIs3DPerspective(!is3DPerspective)}
              className="px-3 py-1.5 rounded-lg border border-white/20 bg-black/30 text-white hover:bg-black/50 cursor-pointer"
            >
              {is3DPerspective ? 'Vista 2D' : 'Perspectiva 3D'}
            </button>
            <button
              type="button"
              onClick={playAnimation}
              className="px-3 py-1.5 rounded-lg bg-sky-500 text-slate-950 font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Animar Jugada</span>
            </button>
            <button
              type="button"
              onClick={() => {
                applyFormation(formation);
                setStrokes([]);
              }}
              title="Resetear cancha"
              className="px-3 py-1.5 rounded-lg border border-white/20 bg-black/30 text-white hover:bg-black/50 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        }
      />

      {/* Drawing & ABP Toolbar */}
      <div
        className="sp-neon-card p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs"
        style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {([
            { id: 'move', label: 'Mover Fichas', icon: <MousePointer className="w-3.5 h-3.5" /> },
            { id: 'arrow', label: 'Pase / Flecha', icon: <MoveRight className="w-3.5 h-3.5" /> },
            { id: 'dashed', label: 'Desmarque', icon: <Activity className="w-3.5 h-3.5" /> },
            { id: 'zone', label: 'Zona Presión', icon: <Compass className="w-3.5 h-3.5" /> },
          ] as const).map((tool) => (
            <button
              key={tool.id}
              type="button"
              onClick={() => setBoardTool(tool.id)}
              className={`px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 cursor-pointer ${
                boardTool === tool.id
                  ? 'border-emerald-500 bg-emerald-500 text-slate-950 font-semibold'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              {tool.icon}
              <span>{tool.label}</span>
            </button>
          ))}
          <div className="flex items-center gap-1 px-2">
            {['#2E8B6D', '#C68A32', '#C83246', '#5A9BE2'].map((col) => (
              <button
                key={col}
                type="button"
                onClick={() => setDrawColor(col)}
                style={{ backgroundColor: col }}
                className={`w-5 h-5 rounded-full cursor-pointer border-2 ${drawColor === col ? 'border-white scale-110' : 'border-transparent opacity-70'}`}
                title="Color de trazo"
              />
            ))}
          </div>
          {strokes.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setStrokes((prev) => prev.slice(0, -1))}
                className="px-2 py-1 rounded border border-slate-200 dark:border-slate-800 flex items-center gap-1 cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>Deshacer</span>
              </button>
              <button
                type="button"
                onClick={() => setStrokes([])}
                className="px-2 py-1 rounded border border-slate-200 dark:border-slate-800 text-rose-400 cursor-pointer"
              >
                Borrar trazos
              </button>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {Object.entries(ABP_PRESETS).map(([k, p]) => (
            <button
              key={k}
              type="button"
              onClick={() => applyAbpPreset(k)}
              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-emerald-500/50 cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Pitch */}
      <div className="overflow-hidden py-2" style={{ perspective: '1000px' }}>
        <div
          ref={pitchRef}
          onPointerDown={handlePitchPointerDown}
          onPointerMove={handlePitchPointerMove}
          onPointerUp={handlePitchPointerUp}
          onPointerLeave={handlePitchPointerUp}
          className={`relative w-full aspect-[16/9] max-h-[540px] rounded-2xl bg-emerald-950 border-2 border-emerald-500/40 select-none overflow-hidden transition-transform duration-300 ${
            boardTool !== 'move' ? 'cursor-crosshair' : ''
          }`}
          style={is3DPerspective ? { transform: 'rotateX(28deg) scale(0.95)' } : undefined}
        >
          {/* Pitch Markings */}
          <div className="absolute inset-4 border-2 border-emerald-400/35 pointer-events-none">
            <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-emerald-400/35" />
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full border-2 border-emerald-400/35" />
            <div className="absolute left-0 top-1/4 bottom-1/4 w-24 border-2 border-l-0 border-emerald-400/35" />
            <div className="absolute right-0 top-1/4 bottom-1/4 w-24 border-2 border-r-0 border-emerald-400/35" />
          </div>

          {/* SVG Tactical Drawing Layer */}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none">
            <defs>
              {['#2E8B6D', '#C68A32', '#C83246', '#5A9BE2'].map((col) => (
                <marker
                  key={col}
                  id={`arrow_${col.replace('#', '')}`}
                  markerWidth="4"
                  markerHeight="4"
                  refX="3"
                  refY="2"
                  orient="auto"
                >
                  <polygon points="0 0, 4 2, 0 4" fill={col} />
                </marker>
              ))}
            </defs>
            {[...strokes, ...(activeStroke ? [activeStroke] : [])].map((st) => {
              if (st.kind === 'zone') {
                const rx = Math.abs(st.x2 - st.x1) / 2;
                const ry = Math.abs(st.y2 - st.y1) / 2;
                const cx = (st.x1 + st.x2) / 2;
                const cy = (st.y1 + st.y2) / 2;
                return (
                  <ellipse
                    key={st.id}
                    cx={cx}
                    cy={cy}
                    rx={rx}
                    ry={ry}
                    fill={st.color}
                    fillOpacity={0.22}
                    stroke={st.color}
                    strokeWidth={0.5}
                    strokeDasharray="1.5 1"
                  />
                );
              }
              return (
                <line
                  key={st.id}
                  x1={st.x1}
                  y1={st.y1}
                  x2={st.x2}
                  y2={st.y2}
                  stroke={st.color}
                  strokeWidth={0.7}
                  strokeDasharray={st.kind === 'dashed' ? '1.6 1.2' : undefined}
                  markerEnd={`url(#arrow_${st.color.replace('#', '')})`}
                />
              );
            })}
          </svg>

          {tokens.map((tok) => (
            <button
              key={tok.id}
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                if (boardTool === 'move') setDraggingId(tok.id);
              }}
              style={{ left: `${tok.x}%`, top: `${tok.y}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 font-mono font-bold shadow-lg flex items-center justify-center cursor-grab active:cursor-grabbing ${
                tok.team === 'ball'
                  ? 'w-7 h-7 rounded-full bg-white text-slate-950 text-sm border-2 border-slate-900 z-20'
                  : tok.team === 'away'
                  ? 'w-8 h-8 rounded-full bg-rose-500 text-white text-xs border-2 border-white z-10'
                  : 'w-9 h-9 rounded-full bg-emerald-400 text-slate-950 text-xs border-2 border-white z-10'
              } ${animating ? 'transition-all duration-700' : ''}`}
            >
              {tok.label}
            </button>
          ))}
        </div>
      </div>

      {/* Save Play Bar */}
      <div
        className="sp-neon-card p-3.5 space-y-3 text-xs"
        style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
      >
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={playTitle}
            onChange={(e) => setPlayTitle(e.target.value)}
            placeholder={`Nombre de la jugada o esquema (${formation})...`}
            className="flex-1 min-w-[200px] px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
          />
          <button
            type="button"
            onClick={async () => {
              const title = playTitle.trim() || `Pizarra ${formation} — ${activeInstitution.crestInitials}`;
              const id = await createModuleItem({
                moduleId,
                areaId: moduleId === 'abp_balon_parado' ? 'area_competicion' : 'area_entrenamiento',
                title,
                subtitle: `${formation} · ${strokes.length} trazos tácticos · ${showAwayTeam ? 'Con rival' : 'Solo propio'}`,
                category: formation,
                status: 'Guardado',
                mediaAttachments: tacticalMedia,
              });
              try {
                setCloudLocalItem(`sportpro_board_${id}`, JSON.stringify({ tokens, strokes, showAwayTeam, formation }));
              } catch {
                // Ignore storage error
              }
              setPlayTitle('');
              setTacticalMedia([]);
            }}
            className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Guardar Jugada</span>
          </button>
        </div>

        <MediaAttachmentUploader
          compact
          isDark={isDark}
          label="Adjuntar Foto, Video o GIF de referencia táctica al guardar"
          attachments={tacticalMedia}
          onChange={setTacticalMedia}
        />
      </div>

      {allSavedPlays.length > 0 && (
        <div
          className="sp-neon-card p-4 space-y-2 text-xs"
          style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
        >
          <p className="font-semibold text-slate-400">Esquemas y Jugadas Guardadas ({allSavedPlays.length})</p>
          {allSavedPlays.slice(0, 8).map((item) => {
            let hasBoardSnapshot = false;
            try {
              hasBoardSnapshot = Boolean(localStorage.getItem(`sportpro_board_${item.id}`));
            } catch {
              hasBoardSnapshot = false;
            }
            return (
              <div key={item.id} className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold">{item.title}</p>
                    <p className="text-slate-500">{item.subtitle}</p>
                  </div>
                  {hasBoardSnapshot && (
                    <button
                      type="button"
                      onClick={() => {
                        try {
                          const raw = localStorage.getItem(`sportpro_board_${item.id}`);
                          if (!raw) return;
                          const parsed = JSON.parse(raw);
                          if (Array.isArray(parsed.tokens)) setTokens(parsed.tokens);
                          if (Array.isArray(parsed.strokes)) setStrokes(parsed.strokes);
                          if (typeof parsed.showAwayTeam === 'boolean') setShowAwayTeam(parsed.showAwayTeam);
                          if (parsed.formation) setFormation(parsed.formation);
                        } catch {
                          // Ignore
                        }
                      }}
                      className="px-2.5 py-1 rounded bg-emerald-500/15 text-emerald-500 font-semibold cursor-pointer shrink-0"
                    >
                      Cargar en Pizarra
                    </button>
                  )}
                </div>
                <MediaAttachmentGallery entityId={item.id} compact />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
