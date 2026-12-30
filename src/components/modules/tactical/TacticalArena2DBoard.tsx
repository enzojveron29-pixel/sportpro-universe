import React, { useRef, useState } from 'react';
import {
  FieldObjectKind,
  SPORT_FIELD_SPECS,
  TacticalArenaProject,
  evaluateSimulationAtTime,
} from '../../../lib/tacticalArenaUtils';
import { ArenaToolId, SelectedEntityRef } from './TacticalArena3DStage';

interface TacticalArena2DBoardProps {
  project: TacticalArenaProject;
  currentTimeSec: number;
  activeTool: ArenaToolId;
  drawColor: string;
  snapToGrid: boolean;
  selectedEntity: SelectedEntityRef | null;
  readOnly?: boolean;
  onSelectEntity: (entity: SelectedEntityRef | null) => void;
  onMovePlayer: (playerId: string, nx: number, nz: number) => void;
  onMovePlayerKeypoint: (playerId: string, keypointId: string, nx: number, nz: number) => void;
  onMoveBall: (ballId: string, nx: number, nz: number) => void;
  onMoveObject: (objId: string, nx: number, nz: number) => void;
  onPlacePlayer: (team: 'A' | 'B', nx: number, nz: number) => void;
  onPlaceObject: (kind: FieldObjectKind, nx: number, nz: number) => void;
  onPlaceBall: (nx: number, nz: number) => void;
  onAddStroke: (
    kind: 'arrow' | 'dashed' | 'shot' | 'line' | 'freehand' | 'text',
    pts: Array<{ x: number; z: number }>,
    text?: string
  ) => void;
  onAddZone: (kind: 'rect' | 'circle', p0: { x: number; z: number }, p1: { x: number; z: number }) => void;
  onDeleteEntity: (entity: SelectedEntityRef) => void;
}

export const TacticalArena2DBoard: React.FC<TacticalArena2DBoardProps> = ({
  project,
  currentTimeSec,
  activeTool,
  drawColor,
  snapToGrid,
  selectedEntity,
  readOnly,
  onSelectEntity,
  onMovePlayer,
  onMovePlayerKeypoint,
  onMoveBall,
  onMoveObject,
  onPlacePlayer,
  onPlaceObject,
  onPlaceBall,
  onAddStroke,
  onAddZone,
  onDeleteEntity,
}) => {
  const boardRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState<SelectedEntityRef | null>(null);
  const [draggingKeypoint, setDraggingKeypoint] = useState<{ playerId: string; keypointId: string } | null>(null);
  const [draftPoints, setDraftPoints] = useState<Array<{ x: number; z: number }>>([]);

  const spec = SPORT_FIELD_SPECS[project.sportId] || SPORT_FIELD_SPECS.futbol;
  const evalState = evaluateSimulationAtTime(project, currentTimeSec);

  const getPct = (ev: React.PointerEvent<HTMLDivElement>): { x: number; z: number } => {
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return { x: 50, z: 50 };
    const rawX = Math.max(0, Math.min(100, ((ev.clientX - rect.left) / rect.width) * 100));
    const rawZ = Math.max(0, Math.min(100, ((ev.clientY - rect.top) / rect.height) * 100));
    return {
      x: snapToGrid ? Math.round(rawX * 2) / 2 : Number(rawX.toFixed(1)),
      z: snapToGrid ? Math.round(rawZ * 2) / 2 : Number(rawZ.toFixed(1)),
    };
  };

  const handleBoardPointerDown = (ev: React.PointerEvent<HTMLDivElement>) => {
    if (readOnly) return;
    const pt = getPct(ev);
    if (activeTool === 'playerA') {
      onPlacePlayer('A', pt.x, pt.z);
      return;
    }
    if (activeTool === 'playerB') {
      onPlacePlayer('B', pt.x, pt.z);
      return;
    }
    if (activeTool === 'ball') {
      onPlaceBall(pt.x, pt.z);
      return;
    }
    if (
      ['cono', 'porteria', 'miniporteria', 'valla', 'escalera', 'aro', 'dummy', 'barrera', 'pica'].includes(
        activeTool
      )
    ) {
      onPlaceObject(activeTool as FieldObjectKind, pt.x, pt.z);
      return;
    }
    if (activeTool === 'text') {
      onAddStroke('text', [pt], 'Indicación');
      return;
    }
    if (['arrow', 'dashed', 'shot', 'line', 'zone', 'draw'].includes(activeTool)) {
      setDraftPoints([pt, pt]);
    } else {
      onSelectEntity(null);
    }
  };

  const handleBoardPointerMove = (ev: React.PointerEvent<HTMLDivElement>) => {
    if (readOnly) return;
    const pt = getPct(ev);
    if (draggingKeypoint) {
      onMovePlayerKeypoint(draggingKeypoint.playerId, draggingKeypoint.keypointId, pt.x, pt.z);
      return;
    }
    if (dragging) {
      if (dragging.type === 'player') onMovePlayer(dragging.id, pt.x, pt.z);
      else if (dragging.type === 'ball') onMoveBall(dragging.id, pt.x, pt.z);
      else if (dragging.type === 'object') onMoveObject(dragging.id, pt.x, pt.z);
      return;
    }
    if (draftPoints.length > 0) {
      if (activeTool === 'draw') {
        const last = draftPoints[draftPoints.length - 1];
        if (Math.hypot(pt.x - last.x, pt.z - last.z) > 1.0) {
          setDraftPoints((prev) => [...prev, pt]);
        }
      } else {
        setDraftPoints((prev) => [prev[0], pt]);
      }
    }
  };

  const handleBoardPointerUp = () => {
    if (draggingKeypoint) {
      setDraggingKeypoint(null);
      return;
    }
    if (dragging) {
      setDragging(null);
      return;
    }
    if (draftPoints.length >= 2) {
      const p0 = draftPoints[0];
      const p1 = draftPoints[draftPoints.length - 1];
      if (Math.hypot(p1.x - p0.x, p1.z - p0.z) > 1.4) {
        if (activeTool === 'zone') {
          onAddZone('rect', p0, p1);
        } else if (activeTool === 'draw') {
          onAddStroke('freehand', draftPoints);
        } else if (['arrow', 'dashed', 'shot', 'line'].includes(activeTool)) {
          onAddStroke(activeTool as 'arrow' | 'dashed' | 'shot' | 'line', [p0, p1]);
        }
      }
    }
    setDraftPoints([]);
  };

  return (
    <div className="w-full h-full flex items-center justify-center bg-[#090d16] p-4 sm:p-8 select-none">
      <div
        ref={boardRef}
        onPointerDown={handleBoardPointerDown}
        onPointerMove={handleBoardPointerMove}
        onPointerUp={handleBoardPointerUp}
        onPointerLeave={handleBoardPointerUp}
        style={{
          aspectRatio: `${spec.lengthM} / ${spec.widthM}`,
          backgroundColor: spec.primaryFieldColor,
        }}
        className={`relative w-full max-w-[1120px] max-h-full rounded-xl border-2 border-slate-700/80 shadow-2xl overflow-hidden ${
          activeTool !== 'select' && activeTool !== 'move' ? 'cursor-crosshair' : ''
        }`}
      >
        {/* Grass / Court Stripes SVG */}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none">
          {spec.surfaceType === 'grass' &&
            Array.from({ length: 14 }).map((_, idx) => (
              <rect
                key={idx}
                x={idx * (100 / 14)}
                y={0}
                width={100 / 14}
                height={100}
                fill={idx % 2 === 0 ? spec.primaryFieldColor : spec.secondaryFieldColor}
              />
            ))}

          {/* Snap Grid */}
          {snapToGrid && (
            <g stroke="rgba(255,255,255,0.08)" strokeWidth={0.18}>
              {Array.from({ length: 19 }).map((_, i) => (
                <line key={`gx_${i}`} x1={(i + 1) * 5} y1={0} x2={(i + 1) * 5} y2={100} />
              ))}
              {Array.from({ length: 9 }).map((_, i) => (
                <line key={`gz_${i}`} x1={0} y1={(i + 1) * 10} x2={100} y2={(i + 1) * 10} />
              ))}
            </g>
          )}

          {/* Regulation Field Lines */}
          <g stroke={spec.lineColor} strokeWidth={0.42} fill="none" strokeOpacity={0.85}>
            <rect x={2} y={3} width={96} height={94} />
            <line x1={50} y1={3} x2={50} y2={97} />
            <circle cx={50} cy={50} r={spec.id === 'basquet' ? 9 : 11} />
            <circle cx={50} cy={50} r={0.6} fill={spec.lineColor} />
            {spec.id === 'futbol' && (
              <>
                <rect x={2} y={22} width={16} height={56} />
                <rect x={2} y={37} width={5.5} height={26} />
                <rect x={82} y={22} width={16} height={56} />
                <rect x={92.5} y={37} width={5.5} height={26} />
                <circle cx={12.5} cy={50} r={0.5} fill={spec.lineColor} />
                <circle cx={87.5} cy={50} r={0.5} fill={spec.lineColor} />
              </>
            )}
            {(spec.id === 'futsal' || spec.id === 'handball' || spec.id === 'hockey') && (
              <>
                <path d="M 2 22 A 24 28 0 0 1 2 78" />
                <path d="M 98 22 A 24 28 0 0 0 98 78" />
              </>
            )}
            {spec.id === 'basquet' && (
              <>
                <rect x={2} y={34} width={19} height={32} fill="rgba(29,78,216,0.35)" />
                <rect x={79} y={34} width={19} height={32} fill="rgba(29,78,216,0.35)" />
              </>
            )}
          </g>

          {/* Tactical Zones */}
          {project.layers.zones &&
            project.zones.map((z) => {
              if (!z.visible || z.points.length < 2) return null;
              const p0 = z.points[0];
              const p1 = z.points[1];
              if (z.kind === 'circle') {
                const r = Math.max(2, Math.hypot(p1.x - p0.x, p1.z - p0.z));
                return (
                  <circle
                    key={z.id}
                    cx={p0.x}
                    cy={p0.z}
                    r={r}
                    fill={z.color}
                    fillOpacity={z.opacity}
                    stroke={z.color}
                    strokeWidth={0.45}
                    strokeDasharray="1.5 1"
                  />
                );
              }
              return (
                <rect
                  key={z.id}
                  x={Math.min(p0.x, p1.x)}
                  y={Math.min(p0.z, p1.z)}
                  width={Math.abs(p1.x - p0.x)}
                  height={Math.abs(p1.z - p0.z)}
                  fill={z.color}
                  fillOpacity={z.opacity}
                  stroke={z.color}
                  strokeWidth={0.45}
                />
              );
            })}

          {/* Keyframe Trajectories (Players & Ball) */}
          {project.layers.trajectories && (
            <g fill="none">
              {project.players.map((pl) => {
                if (!pl.visible || (pl.keypoints?.length || 0) < 2) return null;
                if (pl.team === 'A' && !project.teams.A.visible) return null;
                if (pl.team === 'B' && !project.teams.B.visible) return null;
                const d = [...pl.keypoints]
                  .sort((a, b) => a.timeSec - b.timeSec)
                  .map((k, idx) => `${idx === 0 ? 'M' : 'L'} ${k.x} ${k.z}`)
                  .join(' ');
                return (
                  <g key={`traj_${pl.id}`}>
                    <path
                      d={d}
                      stroke={pl.team === 'A' ? '#3B7DDD' : pl.team === 'B' ? '#C83246' : '#C68A32'}
                      strokeWidth={0.55}
                      strokeDasharray="1.4 1"
                      strokeOpacity={0.8}
                    />
                    {selectedEntity?.type === 'player' && selectedEntity.id === pl.id &&
                      [...pl.keypoints].sort((a, b) => a.timeSec - b.timeSec).slice(1).map((keypoint) => (
                        <circle
                          key={`traj-handle-${keypoint.id}`}
                          cx={keypoint.x}
                          cy={keypoint.z}
                          r={1.25}
                          fill="#f8fafc"
                          stroke={pl.team === 'A' ? '#3B7DDD' : pl.team === 'B' ? '#C83246' : '#C68A32'}
                          strokeWidth={0.6}
                          className="cursor-move"
                          onPointerDown={(event) => {
                            if (readOnly) return;
                            event.preventDefault();
                            event.stopPropagation();
                            setDraggingKeypoint({ playerId: pl.id, keypointId: keypoint.id });
                            event.currentTarget.setPointerCapture(event.pointerId);
                          }}
                        />
                      ))}
                  </g>
                );
              })}
              {project.balls.map((b) => {
                if (!b.visible || (b.keypoints?.length || 0) < 2) return null;
                const d = [...b.keypoints]
                  .sort((a, c) => a.timeSec - c.timeSec)
                  .map((k, idx) => `${idx === 0 ? 'M' : 'L'} ${k.x} ${k.z}`)
                  .join(' ');
                return (
                  <path
                    key={`btraj_${b.id}`}
                    d={d}
                    stroke="#ffffff"
                    strokeWidth={0.65}
                    strokeOpacity={0.88}
                  />
                );
              })}
            </g>
          )}

          {/* Arrows & Strokes */}
          <defs>
            {['#ffffff', '#C83246', '#3B7DDD', '#2E8B6D', '#C68A32', '#C96846', drawColor].map((col) => (
              <marker
                key={col}
                id={`arr2d_${col.replace('#', '')}`}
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
          {project.layers.indications &&
            project.strokes.map((st) => {
              if (!st.visible || st.points.length === 0) return null;
              if (st.kind === 'text') {
                return (
                  <text
                    key={st.id}
                    x={st.points[0].x}
                    y={st.points[0].z}
                    fill={st.color || '#ffffff'}
                    fontSize="2.8"
                    fontWeight="bold"
                  >
                    {st.text || 'Nota'}
                  </text>
                );
              }
              if (st.points.length < 2) return null;
              const d = st.points.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.z}`).join(' ');
              const cleanCol = (st.color || '#ffffff').replace('#', '');
              return (
                <path
                  key={st.id}
                  d={d}
                  fill="none"
                  stroke={st.color}
                  strokeWidth={st.kind === 'shot' ? 0.9 : 0.65}
                  strokeDasharray={st.kind === 'dashed' ? '1.6 1.2' : undefined}
                  markerEnd={st.kind !== 'line' && st.kind !== 'freehand' ? `url(#arr2d_${cleanCol})` : undefined}
                />
              );
            })}

          {/* Draft Shape Preview */}
          {draftPoints.length >= 2 && (
            <path
              d={draftPoints.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.z}`).join(' ')}
              fill={activeTool === 'zone' ? drawColor : 'none'}
              fillOpacity={0.2}
              stroke={drawColor}
              strokeWidth={0.7}
              strokeDasharray="1.5 1"
            />
          )}
        </svg>

        {/* Field Objects (Cones, Hurdles, Ladders, Dummies, Goals) */}
        {project.objects.map((obj) => {
          if (!obj.visible) return null;
          const isSel = selectedEntity?.type === 'object' && selectedEntity.id === obj.id;
          return (
            <button
              key={obj.id}
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                if (activeTool === 'erase') {
                  onDeleteEntity({ type: 'object', id: obj.id });
                  return;
                }
                onSelectEntity({ type: 'object', id: obj.id });
                if (!readOnly && (activeTool === 'select' || activeTool === 'move')) {
                  setDragging({ type: 'object', id: obj.id });
                }
              }}
              style={{ left: `${obj.x}%`, top: `${obj.z}%` }}
              title={obj.label}
              aria-label={obj.label}
              className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-grab active:cursor-grabbing z-10 ${
                isSel ? 'drop-shadow-[0_0_5px_rgba(34,211,238,0.9)]' : ''
              }`}
            >
              {obj.kind === 'cono' ? (
                <svg width="26" height="30" viewBox="0 0 26 30" aria-hidden="true">
                  <ellipse cx="13" cy="27" rx="10" ry="2" fill="#000" opacity=".32" />
                  <path d="M3 23.5 10 5.2a3.15 3.15 0 0 1 6 0l7 18.3Z" fill={obj.color} stroke={isSel ? '#67e8f9' : '#fff'} strokeWidth="1.5" />
                  <path d="m7.1 17.8 11.8-.1 2.1 5.8H4.9Z" fill="#fff" opacity=".88" />
                  <path d="M10 5.4a3.15 3.15 0 0 1 6 0l1.1 3H8.9Z" fill="#fff" opacity=".75" />
                  <ellipse cx="13" cy="24" rx="10" ry="2.4" fill={obj.color} stroke={isSel ? '#67e8f9' : '#fff'} strokeWidth="1.5" />
                </svg>
              ) : (
                <span
                  style={{ borderColor: isSel ? '#67e8f9' : obj.color, backgroundColor: `${obj.color}33` }}
                  className="px-1.5 py-0.5 rounded border text-[9px] font-mono font-bold text-white whitespace-nowrap"
                >
                  {obj.kind.slice(0, 4).toUpperCase()}
                </span>
              )}
            </button>
          );
        })}

        {/* Players */}
        {project.players.map((pl) => {
          const teamVis = pl.team === 'A' ? project.teams.A.visible : pl.team === 'B' ? project.teams.B.visible : true;
          if (!pl.visible || !teamVis) return null;
          const ev = evalState.players[pl.id];
          const px = ev ? ev.x : pl.x;
          const pz = ev ? ev.z : pl.z;
          const isSel = selectedEntity?.type === 'player' && selectedEntity.id === pl.id;
          const uniform = pl.team === 'B' ? project.teams.B : project.teams.A;
          const bg =
            pl.colorOverride ||
            (pl.team === 'neutral' ? '#C68A32' : pl.lineGroup === 'Arquero' ? uniform.gkColor : uniform.primaryColor);

          return (
            <button
              key={pl.id}
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                if (activeTool === 'erase') {
                  onDeleteEntity({ type: 'player', id: pl.id });
                  return;
                }
                onSelectEntity({ type: 'player', id: pl.id });
                if (!readOnly && (activeTool === 'select' || activeTool === 'move')) {
                  setDragging({ type: 'player', id: pl.id });
                }
              }}
              style={{ left: `${px}%`, top: `${pz}%`, backgroundColor: bg }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full border-2 font-mono text-xs font-bold text-white shadow-lg flex items-center justify-center cursor-grab active:cursor-grabbing z-20 ${
                isSel ? 'border-cyan-300 ring-2 ring-cyan-400/60 scale-110' : 'border-white/90'
              }`}
            >
              <span>{pl.number}</span>
              {project.layers.names && (
                <span className="absolute -bottom-4 left-1/2 -translate-x-1/2 px-1 rounded bg-slate-950/85 text-[9px] text-slate-200 whitespace-nowrap pointer-events-none">
                  {pl.name}
                </span>
              )}
            </button>
          );
        })}

        {/* Balls */}
        {project.balls.map((b) => {
          if (!b.visible) return null;
          const ev = evalState.balls[b.id];
          const bx = ev ? ev.x : b.x;
          const bz = ev ? ev.z : b.z;
          const isSel = selectedEntity?.type === 'ball' && selectedEntity.id === b.id;
          return (
            <button
              key={b.id}
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onSelectEntity({ type: 'ball', id: b.id });
                if (!readOnly && (activeTool === 'select' || activeTool === 'move')) {
                  setDragging({ type: 'ball', id: b.id });
                }
              }}
              style={{ left: `${bx}%`, top: `${bz}%`, backgroundColor: b.color || '#ffffff' }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full border-2 border-slate-950 shadow-xl z-30 cursor-grab active:cursor-grabbing ${
                isSel ? 'ring-2 ring-cyan-400 scale-125' : ''
              }`}
              title={b.label}
            />
          );
        })}
      </div>
    </div>
  );
};
