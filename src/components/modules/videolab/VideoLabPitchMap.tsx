import React, { useMemo, useState } from 'react';
import { Flame, MapPin, RotateCcw } from 'lucide-react';
import {
  VideoLabClip,
  VideoLabPoint,
  computePitchZoneMetrics,
  formatTimecode,
} from '../../../lib/videoLabUtils';

interface VideoLabPitchMapProps {
  clips?: VideoLabClip[];
  selectedPos?: VideoLabPoint | null;
  onSelectPos?: (pos: VideoLabPoint | undefined) => void;
  onJumpToClip?: (clip: VideoLabClip) => void;
  pickerOnly?: boolean;
  isDark?: boolean;
}

export const VideoLabPitchMap: React.FC<VideoLabPitchMapProps> = ({
  clips = [],
  selectedPos,
  onSelectPos,
  onJumpToClip,
  pickerOnly = false,
  isDark = true,
}) => {
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [hoveredClipId, setHoveredClipId] = useState<string | null>(null);

  const locatedClips = useMemo(
    () => clips.filter((c) => c.pitchPos),
    [clips]
  );

  const metrics = useMemo(() => computePitchZoneMetrics(clips), [clips]);

  const hoveredClip = useMemo(
    () => locatedClips.find((c) => c.id === hoveredClipId) ?? null,
    [locatedClips, hoveredClipId]
  );

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!onSelectPos) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(2, Math.min(98, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
    const y = Math.max(4, Math.min(96, Math.round(((e.clientY - rect.top) / rect.height) * 100)));
    onSelectPos({ x, y });
  };

  return (
    <div className="space-y-2.5 text-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-rose-500" />
          <span className="font-semibold">
            {pickerOnly
              ? selectedPos
                ? `Zona fijada (${selectedPos.x}%, ${selectedPos.y}%)`
                : 'Toca la cancha para ubicar la jugada'
              : `Mapa Táctico (${locatedClips.length} eventos)`}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {pickerOnly && selectedPos && onSelectPos && (
            <button
              type="button"
              onClick={() => onSelectPos(undefined)}
              className="text-[11px] text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Limpiar</span>
            </button>
          )}
          {!pickerOnly && (
            <button
              type="button"
              onClick={() => setShowHeatmap((v) => !v)}
              className={`px-2 py-1 rounded-md border text-[11px] inline-flex items-center gap-1 cursor-pointer ${
                showHeatmap
                  ? 'border-rose-500/50 bg-rose-500/15 text-rose-500 font-semibold'
                  : 'border-white/[0.08] text-slate-400'
              }`}
            >
              <Flame className="w-3 h-3" />
              <span>Calor</span>
            </button>
          )}
        </div>
      </div>

      {/* 2D Football Pitch SVG */}
      <div className="rounded-2xl overflow-hidden border border-white/[0.08] bg-[#0d2d1b]">
        <svg
          viewBox="0 0 100 64"
          onClick={handleSvgClick}
          className={`w-full block ${onSelectPos ? 'cursor-crosshair' : ''}`}
        >
          <defs>
            <radialGradient id="vlab-heat-red" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#C83246" stopOpacity="0.58" />
              <stop offset="60%" stopColor="#C68A32" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#C68A32" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="vlab-heat-green" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#2E8B6D" stopOpacity="0.55" />
              <stop offset="65%" stopColor="#5A9BE2" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#5A9BE2" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Mowed grass bands */}
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <rect
              key={i}
              x={i * 12.5}
              y={0}
              width={12.5}
              height={64}
              fill={i % 2 === 0 ? '#144428' : '#184f2f'}
            />
          ))}

          {/* Thirds grid guides */}
          <line x1={33.3} y1={2} x2={33.3} y2={62} stroke="rgba(255,255,255,0.12)" strokeWidth="0.3" strokeDasharray="1 1" />
          <line x1={66.6} y1={2} x2={66.6} y2={62} stroke="rgba(255,255,255,0.12)" strokeWidth="0.3" strokeDasharray="1 1" />

          {/* Pitch outline & markings */}
          <rect x={2} y={2} width={96} height={60} fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="0.45" />
          <line x1={50} y1={2} x2={50} y2={62} stroke="rgba(255,255,255,0.65)" strokeWidth="0.45" />
          <circle cx={50} cy={32} r={8.5} fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="0.45" />
          <circle cx={50} cy={32} r={0.7} fill="rgba(255,255,255,0.8)" />

          {/* Penalty boxes */}
          <rect x={2} y={14} width={15} height={36} fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="0.45" />
          <rect x={83} y={14} width={15} height={36} fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="0.45" />
          <rect x={2} y={23} width={5.5} height={18} fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="0.45" />
          <rect x={92.5} y={23} width={5.5} height={18} fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="0.45" />

          {/* Attack direction label */}
          <text x={50} y={59.8} textAnchor="middle" fill="rgba(255,255,255,0.45)" fontSize="2.7" fontFamily="monospace">
            ATAQUE PROPIO →
          </text>

          {/* Thermal heat blobs in explorer mode */}
          {!pickerOnly &&
            showHeatmap &&
            locatedClips.map((c) => {
              const px = c.pitchPos!.x;
              const py = (c.pitchPos!.y / 100) * 64;
              return (
                <circle
                  key={`heat-${c.id}`}
                  cx={px}
                  cy={py}
                  r={12}
                  fill={c.teamSide === 'Rival' ? 'url(#vlab-heat-red)' : 'url(#vlab-heat-green)'}
                />
              );
            })}

          {/* Event pins in explorer mode */}
          {!pickerOnly &&
            locatedClips.map((c, idx) => {
              const px = c.pitchPos!.x;
              const py = (c.pitchPos!.y / 100) * 64;
              const isHover = hoveredClipId === c.id;
              return (
                <g
                  key={c.id}
                  onMouseEnter={() => setHoveredClipId(c.id)}
                  onMouseLeave={() => setHoveredClipId(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    onJumpToClip?.(c);
                  }}
                  className="cursor-pointer"
                >
                  <circle
                    cx={px}
                    cy={py}
                    r={isHover ? 3.2 : 2.5}
                    fill={c.color}
                    stroke="#ffffff"
                    strokeWidth="0.55"
                  />
                  <text
                    x={px}
                    y={py + 0.85}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="2.1"
                    fontWeight="700"
                    fontFamily="monospace"
                  >
                    {idx + 1}
                  </text>
                </g>
              );
            })}

          {/* Active selected picker pin */}
          {selectedPos && (
            <g>
              <circle
                cx={selectedPos.x}
                cy={(selectedPos.y / 100) * 64}
                r={3.5}
                fill="rgba(200,50,70, 0.28)"
                stroke="#C83246"
                strokeWidth="0.6"
              />
              <circle
                cx={selectedPos.x}
                cy={(selectedPos.y / 100) * 64}
                r={1.6}
                fill="#C83246"
                stroke="#ffffff"
                strokeWidth="0.5"
              />
            </g>
          )}
        </svg>
      </div>

      {/* Hovered clip preview */}
      {!pickerOnly && hoveredClip && (
        <div
          className={`px-2.5 py-1.5 rounded-lg border text-[11px] flex items-center justify-between gap-2 ${
            isDark ? 'bg-[#0B0E14] border-white/[0.12] text-slate-200' : 'bg-slate-50 border-slate-200/80 text-slate-800'
          }`}
        >
          <span className="truncate font-semibold">{hoveredClip.tag}</span>
          <span className="font-mono text-rose-500 shrink-0">
            {formatTimecode(hoveredClip.startSec)}
          </span>
        </div>
      )}

      {/* Spatial Zones Breakdown (Tercios & Carriles) */}
      {!pickerOnly && metrics.total > 0 && (
        <div className="grid grid-cols-2 gap-2 pt-1">
          <div className={`p-2.5 rounded-xl border space-y-1.5 ${isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50 border-slate-200/80'}`}>
            <p className="text-[10px] font-mono uppercase text-slate-400">Tercios de Campo</p>
            {[
              { label: 'Inicio', val: metrics.thirds.propio, color: 'bg-sky-400' },
              { label: 'Medio', val: metrics.thirds.medio, color: 'bg-amber-400' },
              { label: 'Ofensivo', val: metrics.thirds.ofensivo, color: 'bg-rose-500' },
            ].map((row) => {
              const pct = Math.round((row.val / metrics.total) * 100);
              return (
                <div key={row.label} className="space-y-0.5">
                  <div className="flex justify-between text-[11px]">
                    <span>{row.label}</span>
                    <span className="font-mono tabular-nums text-slate-400">{pct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                    <div className={`h-full ${row.color}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className={`p-2.5 rounded-xl border space-y-1.5 ${isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50 border-slate-200/80'}`}>
            <p className="text-[10px] font-mono uppercase text-slate-400">Carriles</p>
            {[
              { label: 'Izquierdo', val: metrics.lanes.izquierdo, color: 'bg-emerald-400' },
              { label: 'Central', val: metrics.lanes.central, color: 'bg-violet-400' },
              { label: 'Derecho', val: metrics.lanes.derecho, color: 'bg-sky-400' },
            ].map((row) => {
              const pct = Math.round((row.val / metrics.total) * 100);
              return (
                <div key={row.label} className="space-y-0.5">
                  <div className="flex justify-between text-[11px]">
                    <span>{row.label}</span>
                    <span className="font-mono tabular-nums text-slate-400">{pct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                    <div className={`h-full ${row.color}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
