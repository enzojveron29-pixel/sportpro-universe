import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Pause,
  Play,
  Repeat,
  X,
} from 'lucide-react';
import {
  VideoLabClip,
  VideoLabPlaylist,
  VideoLabProject,
  VideoLabTelestration,
  computeAngleDeg,
  formatTimecode,
} from '../../../lib/videoLabUtils';

interface VideoLabPresentationModalProps {
  project: VideoLabProject;
  playlist: VideoLabPlaylist | null;
  clips: VideoLabClip[];
  resolvedVideoUrl: string | null;
  resolvedYoutubeId: string | null;
  drawSimFrame: (ctx: CanvasRenderingContext2D, w: number, h: number, timeSec: number, label: string) => void;
  onClose: () => void;
}

export const VideoLabPresentationModal: React.FC<VideoLabPresentationModalProps> = ({
  project,
  playlist,
  clips,
  resolvedVideoUrl,
  resolvedYoutubeId,
  drawSimFrame,
  onClose,
}) => {
  const [slideIndex, setSlideIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [loopClip, setLoopClip] = useState(true);
  const [laserEnabled, setLaserEnabled] = useState(true);
  const [laserPos, setLaserPos] = useState<{ x: number; y: number } | null>(null);
  const [clockSec, setClockSec] = useState<number>(() => clips[0]?.startSec ?? 0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const simRef = useRef<HTMLCanvasElement | null>(null);

  const activeClip = clips[slideIndex] ?? clips[0];

  // Jump to slide start when changing slides
  useEffect(() => {
    if (!activeClip) return;
    setClockSec(activeClip.startSec);
    if (videoRef.current && resolvedVideoUrl) {
      videoRef.current.currentTime = activeClip.startSec;
      if (playing) void videoRef.current.play();
    }
  }, [slideIndex, activeClip, resolvedVideoUrl, playing]);

  // Playback loop for simulation clock
  useEffect(() => {
    if (!playing || !activeClip || resolvedVideoUrl) return;
    const id = window.setInterval(() => {
      setClockSec((prev) => {
        const next = prev + 0.1;
        if (next >= activeClip.endSec) {
          if (loopClip) return activeClip.startSec;
          if (slideIndex + 1 < clips.length) {
            setSlideIndex((i) => i + 1);
            return clips[slideIndex + 1].startSec;
          }
          setPlaying(false);
          return activeClip.endSec;
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [playing, activeClip, resolvedVideoUrl, loopClip, slideIndex, clips]);

  // Render sim canvas when active
  useEffect(() => {
    if (resolvedVideoUrl || resolvedYoutubeId) return;
    const canvas = simRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawSimFrame(ctx, canvas.width, canvas.height, clockSec, `${project.title} · Presentación`);
  }, [resolvedVideoUrl, resolvedYoutubeId, clockSec, project.title, drawSimFrame]);

  // Keyboard navigation inside presentation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') setSlideIndex((i) => Math.min(clips.length - 1, i + 1));
      else if (e.key === 'ArrowLeft') setSlideIndex((i) => Math.max(0, i - 1));
      else if (e.code === 'Space') {
        e.preventDefault();
        setPlaying((p) => {
          const next = !p;
          if (videoRef.current && resolvedVideoUrl) {
            if (next) void videoRef.current.play();
            else videoRef.current.pause();
          }
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [clips.length, onClose, resolvedVideoUrl]);

  if (!activeClip) return null;

  const activeTelestrations: VideoLabTelestration[] = project.telestrations.filter(
    (t) => clockSec >= t.timeSec - 1.5 && clockSec <= t.timeSec + t.durationSec
  );

  return (
    <div className="fixed inset-0 z-[70] bg-[#0B0E14] text-white flex flex-col">
      {/* Presentation Header */}
      <div className="px-5 py-3 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3 bg-[#121722]">
        <div className="min-w-0">
          <p className="text-[11px] font-mono uppercase tracking-wider text-rose-500">
            MODO VESTUARIO · {playlist ? playlist.name : project.title}
          </p>
          <h2 className="font-display text-lg font-bold truncate">
            {slideIndex + 1} / {clips.length} — {activeClip.tag}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLaserEnabled((v) => !v)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
              laserEnabled ? 'border-rose-500 bg-rose-500/15 text-rose-400' : 'border-white/[0.12] text-slate-300'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>Puntero Láser</span>
          </button>

          <button
            type="button"
            onClick={() => setLoopClip((v) => !v)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
              loopClip ? 'border-amber-400/60 bg-amber-400/15 text-amber-300' : 'border-white/15 text-slate-300'
            }`}
          >
            <Repeat className="w-3.5 h-3.5" />
            <span>Bucle Clip</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg border border-white/15 hover:border-white/35 text-xs inline-flex items-center gap-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>Salir (ESC)</span>
          </button>
        </div>
      </div>

      {/* Main Theater Viewport */}
      <div className="flex-1 min-h-0 p-4 flex items-center justify-center bg-black">
        <div
          onMouseMove={(e) => {
            if (!laserEnabled) return;
            const rect = e.currentTarget.getBoundingClientRect();
            setLaserPos({
              x: ((e.clientX - rect.left) / rect.width) * 100,
              y: ((e.clientY - rect.top) / rect.height) * 100,
            });
          }}
          onMouseLeave={() => setLaserPos(null)}
          className={`relative w-full max-w-6xl aspect-video rounded-2xl overflow-hidden border border-white/10 bg-black ${
            laserEnabled ? 'cursor-none' : ''
          }`}
        >
          {resolvedYoutubeId ? (
            <iframe
              title={activeClip.tag}
              src={`https://www.youtube.com/embed/${resolvedYoutubeId}?start=${Math.floor(activeClip.startSec)}&autoplay=1&rel=0`}
              allowFullScreen
              className="w-full h-full border-0"
            />
          ) : resolvedVideoUrl ? (
            <video
              ref={videoRef}
              src={resolvedVideoUrl}
              onTimeUpdate={(e) => {
                const t = e.currentTarget.currentTime;
                setClockSec(t);
                if (t >= activeClip.endSec) {
                  if (loopClip) {
                    e.currentTarget.currentTime = activeClip.startSec;
                  } else if (slideIndex + 1 < clips.length) {
                    setSlideIndex((i) => i + 1);
                  } else {
                    e.currentTarget.pause();
                    setPlaying(false);
                  }
                }
              }}
              className="w-full h-full object-contain"
            />
          ) : (
            <canvas ref={simRef} width={1280} height={720} className="w-full h-full object-cover" />
          )}

          {/* Telestration SVG Overlay */}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 w-full h-full">
            {activeTelestrations.map((s) => {
              const p0 = s.points[0];
              const p1 = s.points[s.points.length - 1];
              if (!p0 || !p1) return null;
              const sw = s.strokeWidth * 0.22;
              if (s.tool === 'freehand') {
                const d = s.points.map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`).join(' ');
                return <path key={s.id} d={d} fill="none" stroke={s.color} strokeWidth={sw} strokeLinecap="round" />;
              }
              if (s.tool === 'arrow' || s.tool === 'dashed') {
                return (
                  <line
                    key={s.id}
                    x1={p0.x}
                    y1={p0.y}
                    x2={p1.x}
                    y2={p1.y}
                    stroke={s.color}
                    strokeWidth={sw}
                    strokeDasharray={s.tool === 'dashed' ? '2 1.2' : undefined}
                  />
                );
              }
              if (s.tool === 'angle' && s.points.length >= 3) {
                const [a, v, b] = s.points;
                const deg = computeAngleDeg(a, v, b);
                return (
                  <g key={s.id}>
                    <polyline points={`${a.x},${a.y} ${v.x},${v.y} ${b.x},${b.y}`} fill="none" stroke={s.color} strokeWidth={sw} />
                    <text x={v.x + 2} y={v.y - 2} fill="#fff" fontSize="2.8" fontWeight="700">{deg}°</text>
                  </g>
                );
              }
              if (s.tool === 'circle' || s.tool === 'spotlight') {
                const r = Math.max(1.5, Math.hypot(p1.x - p0.x, p1.y - p0.y));
                return (
                  <circle
                    key={s.id}
                    cx={p0.x}
                    cy={p0.y}
                    r={r}
                    fill={s.tool === 'spotlight' ? 'rgba(250,204,21,0.22)' : 'none'}
                    stroke={s.color}
                    strokeWidth={sw}
                  />
                );
              }
              if (s.tool === 'rect') {
                return (
                  <rect
                    key={s.id}
                    x={Math.min(p0.x, p1.x)}
                    y={Math.min(p0.y, p1.y)}
                    width={Math.abs(p1.x - p0.x)}
                    height={Math.abs(p1.y - p0.y)}
                    fill={`${s.color}26`}
                    stroke={s.color}
                    strokeWidth={sw}
                  />
                );
              }
              if (s.tool === 'triangle' && s.points.length >= 3) {
                const [a, v, b] = s.points;
                return (
                  <polygon
                    key={s.id}
                    points={`${a.x},${a.y} ${v.x},${v.y} ${b.x},${b.y}`}
                    fill={`${s.color}26`}
                    stroke={s.color}
                    strokeWidth={sw}
                  />
                );
              }
              if (s.tool === 'player_pin') {
                return (
                  <g key={s.id}>
                    <circle cx={p0.x} cy={p0.y} r="2.2" fill={s.color} stroke="#ffffff" strokeWidth="0.45" />
                    <text x={p0.x} y={p0.y + 0.8} textAnchor="middle" fill="#ffffff" fontSize="2" fontWeight="700">
                      {s.text || '#'}
                    </text>
                  </g>
                );
              }
              if (s.tool === 'text' && s.text) {
                return <text key={s.id} x={p0.x} y={p0.y} fill={s.color} fontSize="2.8" fontWeight="700">{s.text}</text>;
              }
              return null;
            })}
          </svg>

          {/* Tactical Laser Pointer Dot */}
          {laserEnabled && laserPos && (
            <div
              className="pointer-events-none absolute w-4 h-4 -ml-2 -mt-2 rounded-full bg-rose-500 shadow-lg ring-2 ring-white/90"
              style={{ left: `${laserPos.x}%`, top: `${laserPos.y}%` }}
            />
          )}
        </div>
      </div>

      {/* Bottom Slide Control & Tactical Note Deck */}
      <div className="px-5 py-3.5 border-t border-white/[0.08] bg-[#121722] flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-0.5 max-w-3xl">
          <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
            <span className="px-2 py-0.5 rounded bg-white/10 text-white">{activeClip.phase}</span>
            <span>{formatTimecode(clockSec)} / {formatTimecode(activeClip.endSec)}</span>
            {activeClip.players.length > 0 && (
              <span className="text-sky-400">· {activeClip.players.join(', ')}</span>
            )}
          </div>
          <p className="text-sm text-slate-100 font-medium">{activeClip.note}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={slideIndex === 0}
            onClick={() => setSlideIndex((i) => Math.max(0, i - 1))}
            className="px-3 py-2 rounded-xl border border-white/15 disabled:opacity-35 hover:border-white/40 inline-flex items-center gap-1 text-xs cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Anterior</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !playing;
              setPlaying(next);
              if (videoRef.current && resolvedVideoUrl) {
                if (next) void videoRef.current.play();
                else videoRef.current.pause();
              }
            }}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{playing ? 'Pausar' : 'Reproducir'}</span>
          </button>

          <button
            type="button"
            disabled={slideIndex >= clips.length - 1}
            onClick={() => setSlideIndex((i) => Math.min(clips.length - 1, i + 1))}
            className="px-3 py-2 rounded-xl border border-white/15 disabled:opacity-35 hover:border-white/40 inline-flex items-center gap-1 text-xs cursor-pointer"
          >
            <span>Siguiente</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
