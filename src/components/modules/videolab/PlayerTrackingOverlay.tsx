import React, { useMemo, useRef, useState } from 'react';
import { AlertTriangle, Crosshair } from 'lucide-react';
import {
  FieldCalibration,
  PlayerTrackKeyframe,
  PlayerTrackTarget,
  TacticalLinkDistance,
  VideoLabPoint,
} from '../../../types/videolab';
import {
  computeDistanceMeters,
  computeInstantSpeedAt,
  interpolateTrackBox,
} from '../../../lib/playerTrackingAI';

export type TrackingOverlayMode = 'view' | 'select_player' | 'calibrate' | 'correct_anchor';

interface PlayerTrackingOverlayProps {
  videoId: string;
  currentTimeSec: number;
  tracks: PlayerTrackTarget[];
  links: TacticalLinkDistance[];
  calibration: FieldCalibration | undefined;
  interactiveMode: TrackingOverlayMode;
  selectedTrackId: string | null;
  pendingPickedBox?: { x: number; y: number; w: number; h: number; isClick: boolean } | null;
  onSelectTrackId: (id: string) => void;
  onPickPlayerBox: (box: { x: number; y: number; w: number; h: number; isClick: boolean }) => void;
  onPickCalibrationLine: (p1: VideoLabPoint, p2: VideoLabPoint) => void;
  onCorrectTrackAnchor: (trackId: string, x: number, y: number) => void;
  onJumpToLostTrack?: (track: PlayerTrackTarget) => void;
}

export const PlayerTrackingOverlay: React.FC<PlayerTrackingOverlayProps> = ({
  videoId,
  currentTimeSec,
  tracks,
  links,
  calibration,
  interactiveMode,
  selectedTrackId,
  pendingPickedBox,
  onSelectTrackId,
  onPickPlayerBox,
  onPickCalibrationLine,
  onCorrectTrackAnchor,
  onJumpToLostTrack,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [dragStart, setDragStart] = useState<VideoLabPoint | null>(null);
  const [dragEnd, setDragEnd] = useState<VideoLabPoint | null>(null);
  const [calPoint1, setCalPoint1] = useState<VideoLabPoint | null>(null);
  const [draggingTrackId, setDraggingTrackId] = useState<string | null>(null);

  const videoTracks = useMemo(
    () => tracks.filter((t) => t.videoId === videoId),
    [tracks, videoId]
  );

  const lostTracks = useMemo(
    () => videoTracks.filter((t) => t.status === 'lost'),
    [videoTracks]
  );

  const activeLinks = useMemo(
    () =>
      links.filter(
        (l) => l.videoId === videoId && currentTimeSec >= l.startSec && currentTimeSec <= l.endSec
      ),
    [links, videoId, currentTimeSec]
  );

  const toPercent = (e: React.PointerEvent<SVGSVGElement>): VideoLabPoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(100, Number((((e.clientX - rect.left) / rect.width) * 100).toFixed(2)))),
      y: Math.max(0, Math.min(100, Number((((e.clientY - rect.top) / rect.height) * 100).toFixed(2)))),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (interactiveMode === 'view') return;
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore pointer capture issues on synthetic pointers
    }
    const pt = toPercent(e);

    if (interactiveMode === 'calibrate') {
      if (!calPoint1) {
        setCalPoint1(pt);
      } else {
        onPickCalibrationLine(calPoint1, pt);
        setCalPoint1(null);
      }
      return;
    }

    if (interactiveMode === 'correct_anchor' && selectedTrackId) {
      setDraggingTrackId(selectedTrackId);
      onCorrectTrackAnchor(selectedTrackId, pt.x, pt.y);
      return;
    }

    if (interactiveMode === 'select_player') {
      setDragStart(pt);
      setDragEnd(pt);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const pt = toPercent(e);
    if (draggingTrackId && interactiveMode === 'correct_anchor') {
      e.stopPropagation();
      onCorrectTrackAnchor(draggingTrackId, pt.x, pt.y);
      return;
    }
    if (dragStart && interactiveMode === 'select_player') {
      e.stopPropagation();
      setDragEnd(pt);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
    if (draggingTrackId) {
      e.stopPropagation();
      setDraggingTrackId(null);
      return;
    }
    if (dragStart && dragEnd && interactiveMode === 'select_player') {
      e.stopPropagation();
      const dx = Math.abs(dragEnd.x - dragStart.x);
      const dy = Math.abs(dragEnd.y - dragStart.y);
      if (dx < 1.4 && dy < 1.8) {
        onPickPlayerBox({ x: dragStart.x, y: dragStart.y, w: 4.6, h: 12.0, isClick: true });
      } else {
        onPickPlayerBox({
          x: Number(((dragStart.x + dragEnd.x) / 2).toFixed(2)),
          y: Number(((dragStart.y + dragEnd.y) / 2).toFixed(2)),
          w: Number(Math.max(2.4, Math.min(22, dx)).toFixed(2)),
          h: Number(Math.max(5.5, Math.min(36, dy)).toFixed(2)),
          isClick: false,
        });
      }
      setDragStart(null);
      setDragEnd(null);
    }
  };

  const handlePointerCancel = () => {
    setDragStart(null);
    setDragEnd(null);
    setDraggingTrackId(null);
  };

  const isInteractive = interactiveMode !== 'view';

  return (
    <>
      <svg
        ref={svgRef}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        style={{ touchAction: isInteractive ? 'none' : undefined }}
        className={`absolute inset-0 w-full h-full ${
          !isInteractive
            ? 'z-10 pointer-events-none'
            : interactiveMode === 'correct_anchor'
            ? 'z-20 cursor-move'
            : 'z-20 cursor-crosshair'
        }`}
      >
        <defs>
          <filter id="pt-badge-shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="0.3" stdDeviation="0.45" floodColor="#000000" floodOpacity="0.6" />
          </filter>
        </defs>

        {/* Calibration reference line */}
        {calibration && interactiveMode === 'calibrate' && (
          <g>
            <line
              x1={calibration.p1.x}
              y1={calibration.p1.y}
              x2={calibration.p2.x}
              y2={calibration.p2.y}
              stroke="#22d3ee"
              strokeWidth="0.42"
              strokeDasharray="1.2 0.8"
            />
            <circle cx={calibration.p1.x} cy={calibration.p1.y} r="0.8" fill="#22d3ee" stroke="#fff" strokeWidth="0.2" />
            <circle cx={calibration.p2.x} cy={calibration.p2.y} r="0.8" fill="#22d3ee" stroke="#fff" strokeWidth="0.2" />
            <rect
              x={(calibration.p1.x + calibration.p2.x) / 2 - 4}
              y={(calibration.p1.y + calibration.p2.y) / 2 - 2.3}
              width="8"
              height="3.2"
              rx="0.6"
              fill="rgba(9,13,20,0.9)"
              stroke="#22d3ee"
              strokeWidth="0.22"
            />
            <text
              x={(calibration.p1.x + calibration.p2.x) / 2}
              y={(calibration.p1.y + calibration.p2.y) / 2 - 0.1}
              textAnchor="middle"
              fill="#67e8f9"
              fontSize="1.7"
              fontWeight="700"
              fontFamily="monospace"
            >
              {calibration.knownMeters}m
            </text>
          </g>
        )}

        {calPoint1 && interactiveMode === 'calibrate' && (
          <circle cx={calPoint1.x} cy={calPoint1.y} r="1.0" fill="#facc15" stroke="#fff" strokeWidth="0.25" />
        )}

        {/* Tactical distance links & passing triangles */}
        {activeLinks.map((link) => {
          const pts = link.trackIds
            .map((id) => videoTracks.find((t) => t.id === id))
            .filter((t): t is PlayerTrackTarget => Boolean(t))
            .map((t) => interpolateTrackBox(t, currentTimeSec, 0.9))
            .filter((k): k is PlayerTrackKeyframe => Boolean(k));
          if (pts.length < 2) return null;

          const pairs: Array<[PlayerTrackKeyframe, PlayerTrackKeyframe]> =
            link.kind === 'triangle' && pts.length === 3
              ? [
                  [pts[0], pts[1]],
                  [pts[1], pts[2]],
                  [pts[2], pts[0]],
                ]
              : [[pts[0], pts[1]]];

          return (
            <g key={link.id}>
              {link.kind === 'triangle' && pts.length === 3 && (
                <polygon
                  points={pts.map((p) => `${p.x},${p.y + p.h * 0.42}`).join(' ')}
                  fill={`${link.color}26`}
                  stroke="none"
                />
              )}
              {pairs.map(([a, b], idx) => {
                const x1 = a.x;
                const y1 = a.y + a.h * 0.42;
                const x2 = b.x;
                const y2 = b.y + b.h * 0.42;
                const dM = link.showDistance ? computeDistanceMeters(a, b, calibration) : null;
                const mx = (x1 + x2) / 2;
                const my = (y1 + y2) / 2;
                return (
                  <g key={`${link.id}_${idx}`}>
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={link.color}
                      strokeWidth="0.4"
                      strokeOpacity="0.92"
                    />
                    {dM !== null && (
                      <g filter="url(#pt-badge-shadow)">
                        <rect
                          x={mx - 2.6}
                          y={my - 1.5}
                          width="5.2"
                          height="2.8"
                          rx="0.6"
                          fill="rgba(9,13,20,0.92)"
                          stroke={link.color}
                          strokeWidth="0.2"
                        />
                        <text
                          x={mx}
                          y={my + 0.55}
                          textAnchor="middle"
                          fill="#ffffff"
                          fontSize="1.65"
                          fontWeight="700"
                          fontFamily="monospace"
                        >
                          {Math.round(dM)}m
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}

        {/* Player Tracking Indicators */}
        {videoTracks.map((track) => {
          const kf = interpolateTrackBox(track, currentTimeSec, 0.8);
          if (!kf) return null;
          const isSelected = track.id === selectedTrackId;
          const footY = kf.y + kf.h * 0.42;
          const pastTrail = track.keyframes.filter(
            (k) => k.timeSec <= currentTimeSec && k.timeSec >= currentTimeSec - 4.5
          );
          const futureTrail = track.keyframes.filter(
            (k) => k.timeSec >= currentTimeSec && k.timeSec <= currentTimeSec + 3.0
          );

          const hasName = track.indicators.includes('name');
          const hasJersey = track.indicators.includes('jersey');
          const hasBadge = track.indicators.includes('custom_badge');
          const speed = computeInstantSpeedAt(track, currentTimeSec, calibration);
          const topLine = [
            hasJersey && track.jerseyNumber ? track.jerseyNumber : '',
            hasName ? track.playerName.split(' ').slice(-1)[0].toUpperCase() : '',
          ]
            .filter(Boolean)
            .join(' ');
          const subLine = speed
            ? `${speed.value} ${speed.unit}`
            : hasBadge && track.roleLabel
            ? track.roleLabel
            : '';
          const plateW = Math.max(9.5, Math.max(topLine.length, subLine.length) * 1.15 + 3);
          const plateH = subLine ? 5.6 : 3.2;
          const plateY = Math.max(1.5, kf.y - kf.h * 0.55 - plateH - 1.5);

          return (
            <g
              key={track.id}
              onClick={
                interactiveMode === 'correct_anchor'
                  ? (e) => {
                      e.stopPropagation();
                      onSelectTrackId(track.id);
                    }
                  : undefined
              }
            >
              {/* Past Trace & Future Trail */}
              {track.indicators.includes('trail') && pastTrail.length > 1 && (
                <polyline
                  points={pastTrail.map((k) => `${k.x},${k.y + k.h * 0.42}`).join(' ')}
                  fill="none"
                  stroke={track.color}
                  strokeWidth="0.4"
                  strokeDasharray="1.1 0.8"
                  strokeOpacity="0.88"
                />
              )}
              {track.indicators.includes('trail') && futureTrail.length > 1 && (
                <polyline
                  points={futureTrail.map((k) => `${k.x},${k.y + k.h * 0.42}`).join(' ')}
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="0.42"
                  strokeOpacity="0.85"
                />
              )}

              {/* Ground Perspective Circle / Halo */}
              {track.indicators.includes('circle') && (
                <g>
                  <ellipse
                    cx={kf.x}
                    cy={footY}
                    rx={Math.max(2.1, kf.w * 0.6)}
                    ry={Math.max(0.85, kf.w * 0.21)}
                    fill={`${track.color}1F`}
                    stroke="#090D14"
                    strokeWidth="0.6"
                  />
                  <ellipse
                    cx={kf.x}
                    cy={footY}
                    rx={Math.max(2.1, kf.w * 0.6)}
                    ry={Math.max(0.85, kf.w * 0.21)}
                    fill="none"
                    stroke={track.color}
                    strokeWidth={isSelected ? '0.45' : '0.32'}
                  />
                </g>
              )}

              {/* Bounding Rectangle */}
              {track.indicators.includes('rect') && (
                <rect
                  x={kf.x - kf.w / 2}
                  y={kf.y - kf.h / 2}
                  width={kf.w}
                  height={kf.h}
                  rx="0.4"
                  fill="none"
                  stroke={track.color}
                  strokeWidth={isSelected ? '0.42' : '0.3'}
                  strokeDasharray={track.status === 'lost' ? '1.1 0.8' : undefined}
                />
              )}

              {/* Highlighted Silhouette */}
              {track.indicators.includes('silhouette') && (
                <ellipse
                  cx={kf.x}
                  cy={kf.y}
                  rx={kf.w * 0.46}
                  ry={kf.h * 0.5}
                  fill={`${track.color}38`}
                  stroke={track.color}
                  strokeWidth="0.28"
                />
              )}

              {/* Overhead Pointer Arrow */}
              {track.indicators.includes('arrow') && (
                <polygon
                  points={`${kf.x},${kf.y - kf.h * 0.52} ${kf.x - 1.05},${kf.y - kf.h * 0.68} ${
                    kf.x + 1.05
                  },${kf.y - kf.h * 0.68}`}
                  fill={track.color}
                  stroke="#090D14"
                  strokeWidth="0.22"
                />
              )}

              {/* Broadcast Player Plate (Jersey + Name + Speed / Custom Badge) */}
              {(hasName || hasJersey || hasBadge) && (
                <g filter="url(#pt-badge-shadow)">
                  <rect
                    x={kf.x - plateW / 2}
                    y={plateY}
                    width={plateW}
                    height={plateH}
                    rx="0.5"
                    fill="rgba(17,23,34,0.92)"
                    stroke={isSelected ? '#ffffff' : track.color}
                    strokeWidth={isSelected ? '0.28' : '0.22'}
                  />
                  {subLine && (
                    <line
                      x1={kf.x - plateW / 2}
                      y1={plateY + 3.0}
                      x2={kf.x + plateW / 2}
                      y2={plateY + 3.0}
                      stroke="rgba(255,255,255,0.16)"
                      strokeWidth="0.16"
                    />
                  )}
                  <text
                    x={kf.x}
                    y={plateY + 2.2}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="1.65"
                    fontWeight="700"
                    fontFamily="sans-serif"
                  >
                    {topLine || track.roleLabel || 'JUGADOR'}
                  </text>
                  {subLine && (
                    <text
                      x={kf.x}
                      y={plateY + 4.9}
                      textAnchor="middle"
                      fill="#e2e8f0"
                      fontSize="1.45"
                      fontWeight="600"
                      fontFamily="monospace"
                    >
                      {subLine}
                    </text>
                  )}
                </g>
              )}

              {/* Manual anchor correction drag handle */}
              {interactiveMode === 'correct_anchor' && isSelected && (
                <circle
                  cx={kf.x}
                  cy={kf.y}
                  r="1.35"
                  fill="rgba(59,125,221,0.35)"
                  stroke="#ffffff"
                  strokeWidth="0.32"
                />
              )}
            </g>
          );
        })}

        {/* Active selection rectangle draft */}
        {dragStart && dragEnd && interactiveMode === 'select_player' && (
          <rect
            x={Math.min(dragStart.x, dragEnd.x)}
            y={Math.min(dragStart.y, dragEnd.y)}
            width={Math.max(0.5, Math.abs(dragEnd.x - dragStart.x))}
            height={Math.max(0.5, Math.abs(dragEnd.y - dragStart.y))}
            fill="rgba(59,125,221,0.22)"
            stroke="#3B7DDD"
            strokeWidth="0.4"
            strokeDasharray="1.2 0.8"
          />
        )}

        {/* Confirmed-pending selection box preview (visible while naming/assigning the player) */}
        {pendingPickedBox && (
          <g>
            <rect
              x={pendingPickedBox.x - pendingPickedBox.w / 2}
              y={pendingPickedBox.y - pendingPickedBox.h / 2}
              width={pendingPickedBox.w}
              height={pendingPickedBox.h}
              rx="0.4"
              fill="rgba(34,211,238,0.16)"
              stroke="#22d3ee"
              strokeWidth="0.45"
              strokeDasharray="1.3 0.7"
            />
            {[
              [pendingPickedBox.x - pendingPickedBox.w / 2, pendingPickedBox.y - pendingPickedBox.h / 2],
              [pendingPickedBox.x + pendingPickedBox.w / 2, pendingPickedBox.y - pendingPickedBox.h / 2],
              [pendingPickedBox.x - pendingPickedBox.w / 2, pendingPickedBox.y + pendingPickedBox.h / 2],
              [pendingPickedBox.x + pendingPickedBox.w / 2, pendingPickedBox.y + pendingPickedBox.h / 2],
            ].map(([cx, cy], idx) => (
              <circle key={idx} cx={cx} cy={cy} r="0.7" fill="#22d3ee" stroke="#090D14" strokeWidth="0.2" />
            ))}
            <g filter="url(#pt-badge-shadow)">
              <rect
                x={pendingPickedBox.x - 6.5}
                y={Math.max(1.5, pendingPickedBox.y - pendingPickedBox.h / 2 - 4.2)}
                width="13"
                height="3.2"
                rx="0.6"
                fill="rgba(8,145,178,0.95)"
                stroke="#cffafe"
                strokeWidth="0.2"
              />
              <text
                x={pendingPickedBox.x}
                y={Math.max(3.7, pendingPickedBox.y - pendingPickedBox.h / 2 - 2.0)}
                textAnchor="middle"
                fill="#ffffff"
                fontSize="1.6"
                fontWeight="700"
              >
                FIJAR JUGADOR
              </text>
            </g>
          </g>
        )}
      </svg>

      {/* Interactive Mode Prompt Pill (top-center inside player) */}
      {isInteractive && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-full bg-[#090D14]/90 border border-[#3B7DDD]/70 text-[11px] font-semibold text-white flex items-center gap-1.5 pointer-events-none shadow-lg">
          <Crosshair className="w-3.5 h-3.5 text-[#3B7DDD]" />
          <span>
            {interactiveMode === 'select_player'
              ? 'Clic o arrastra un rectángulo sobre el jugador'
              : interactiveMode === 'calibrate'
              ? calPoint1
                ? 'Haz clic en el segundo punto de referencia'
                : 'Haz clic en el primer punto de referencia (ej. área o círculo)'
              : 'Arrastra o haz clic en la nueva posición real del jugador'}
          </span>
        </div>
      )}

      {/* Lost Tracking Alert Banner */}
      {lostTracks.length > 0 && (
        <div className="absolute bottom-14 left-3 right-3 sm:right-auto z-20 px-3 py-2 rounded-xl bg-amber-950/92 border border-amber-400/60 text-[11px] text-amber-100 flex flex-wrap items-center gap-2 shadow-xl">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            Seguimiento perdido: <strong>{lostTracks.map((t) => `#${t.jerseyNumber || '?'} ${t.playerName}`).join(', ')}</strong>
          </span>
          {onJumpToLostTrack && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onJumpToLostTrack(lostTracks[0]);
              }}
              className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-bold text-[10px] cursor-pointer"
            >
              Reseleccionar
            </button>
          )}
        </div>
      )}
    </>
  );
};
