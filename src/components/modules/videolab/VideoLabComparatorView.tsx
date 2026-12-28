import React, { useEffect, useMemo, useRef, useState } from 'react';
import { cloudFileObjectUrl } from '../../../lib/cloudFiles';
import {
  Camera,
  Columns2,
  Grid2x2,
  ListVideo,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  VideoLabEventClip,
  VideoLabPlaylist,
  VideoLabPoint,
  VideoLabVideoAsset,
} from '../../../types/videolab';
import { drawTacticalBroadcastSimFrame, getVideoBlobUrlLocal } from '../../../lib/videolabStorage';
import { formatTimecode } from '../../../lib/videoLabUtils';
import { VideoLabYouTubePlayer } from './VideoLabYouTubePlayer';

interface ComparatorSlotState {
  videoId: string;
  offsetSec: number;
  drawColor: string;
  strokes: Array<{ id: string; color: string; pts: VideoLabPoint[] }>;
}

interface VideoLabComparatorViewProps {
  videos: VideoLabVideoAsset[];
  clips: VideoLabEventClip[];
  playlists: VideoLabPlaylist[];
  activeVideoId: string;
  onCaptureComparisonFrames: (frames: Array<{ title: string; dataUrl: string; timeLabel: string }>) => void;
  onNotify: (msg: string) => void;
}

export const VideoLabComparatorView: React.FC<VideoLabComparatorViewProps> = ({
  videos,
  clips,
  playlists,
  activeVideoId,
  onCaptureComparisonFrames,
  onNotify,
}) => {
  const [layout, setLayout] = useState<'dual' | 'quad'>('dual');
  const [masterPlaying, setMasterPlaying] = useState(false);
  const [masterTimeSec, setMasterTimeSec] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [drawingSlotIndex, setDrawingSlotIndex] = useState<number | null>(null);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string>(playlists[0]?.id || '');

  const [slots, setSlots] = useState<ComparatorSlotState[]>(() => [
    { videoId: activeVideoId, offsetSec: 0, drawColor: '#C83246', strokes: [] },
    { videoId: videos[1]?.id || activeVideoId, offsetSec: 0, drawColor: '#3B7DDD', strokes: [] },
    { videoId: videos[0]?.id || activeVideoId, offsetSec: 30, drawColor: '#2E8B6D', strokes: [] },
    { videoId: videos[1]?.id || activeVideoId, offsetSec: 45, drawColor: '#C68A32', strokes: [] },
  ]);

  const [resolvedBlobUrls, setResolvedBlobUrls] = useState<Record<string, string>>({});
  const ownedUrls = useRef<string[]>([]);
  const pendingUrls = useRef(new Set<string>());
  const resolvedIds = useRef(new Set<string>());
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      ownedUrls.current.forEach((url) => URL.revokeObjectURL(url));
      ownedUrls.current = [];
      resolvedIds.current.clear();
      pendingUrls.current.clear();
    };
  }, []);
  const videoElsRef = useRef<Record<number, HTMLVideoElement | null>>({});
  const simElsRef = useRef<Record<number, HTMLCanvasElement | null>>({});
  const [draftPoints, setDraftPoints] = useState<{ slotIdx: number; pts: VideoLabPoint[] } | null>(null);

  const activeSlots = layout === 'dual' ? slots.slice(0, 2) : slots;

  // Resolve each selected video once, even when another slot finishes loading.
  useEffect(() => {
    const needed = (layout === 'dual' ? slots.slice(0, 2) : slots)
      .map((s) => videos.find((v) => v.id === s.videoId))
      .filter((v): v is VideoLabVideoAsset => Boolean(v && (v.localMediaKey || v.storagePath) && !v.streamUrl));

    needed.forEach((v) => {
      if (pendingUrls.current.has(v.id) || resolvedIds.current.has(v.id)) return;
      pendingUrls.current.add(v.id);
      const load = v.storagePath ? cloudFileObjectUrl(v.storagePath) : getVideoBlobUrlLocal(v.localMediaKey!);
      void load.then((url) => {
        if (mounted.current && url) {
          ownedUrls.current.push(url);
          resolvedIds.current.add(v.id);
          setResolvedBlobUrls((prev) => ({ ...prev, [v.id]: url }));
        } else if (url) URL.revokeObjectURL(url);
      }).catch(() => undefined).finally(() => pendingUrls.current.delete(v.id));
    });
  }, [layout, slots, videos]);

  // Master synced clock
  useEffect(() => {
    if (!masterPlaying) return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = ((now - last) / 1000) * playbackRate;
      last = now;
      setMasterTimeSec((prev) => prev + dt);
    }, 50);
    return () => window.clearInterval(id);
  }, [masterPlaying, playbackRate]);

  // Sync HTML5 video elements & sim canvases
  useEffect(() => {
    activeSlots.forEach((slot, idx) => {
      const vid = videos.find((v) => v.id === slot.videoId);
      const targetTime = Math.max(0, masterTimeSec + slot.offsetSec);
      const videoEl = videoElsRef.current[idx];
      if (videoEl) {
        videoEl.playbackRate = playbackRate;
        if (Math.abs(videoEl.currentTime - targetTime) > 0.35) {
          videoEl.currentTime = targetTime;
        }
        if (masterPlaying && videoEl.paused) void videoEl.play().catch(() => undefined);
        if (!masterPlaying && !videoEl.paused) videoEl.pause();
      }
      const canvasEl = simElsRef.current[idx];
      if (canvasEl && vid && !vid.streamUrl && !resolvedBlobUrls[vid.id] && !vid.youtubeId) {
        const ctx = canvasEl.getContext('2d');
        if (ctx) {
          drawTacticalBroadcastSimFrame(ctx, canvasEl.width, canvasEl.height, targetTime, vid.title, vid.sportKind, idx % 2 === 1);
        }
      }
    });
  }, [activeSlots, masterTimeSec, masterPlaying, playbackRate, videos, resolvedBlobUrls]);

  const selectedPlaylistClips = useMemo(() => {
    const pl = playlists.find((p) => p.id === selectedPlaylistId);
    if (!pl) return [];
    return pl.clipIds
      .map((id) => clips.find((c) => c.id === id))
      .filter((c): c is VideoLabEventClip => Boolean(c));
  }, [playlists, selectedPlaylistId, clips]);

  const handleCaptureAllScreens = () => {
    const captured: Array<{ title: string; dataUrl: string; timeLabel: string }> = [];
    activeSlots.forEach((slot, idx) => {
      const vid = videos.find((v) => v.id === slot.videoId);
      const t = Math.max(0, masterTimeSec + slot.offsetSec);
      const canvas = document.createElement('canvas');
      canvas.width = 960;
      canvas.height = 540;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const vEl = videoElsRef.current[idx];
      const sEl = simElsRef.current[idx];
      try {
        if (vEl && vEl.readyState >= 2) ctx.drawImage(vEl, 0, 0, 960, 540);
        else if (sEl) ctx.drawImage(sEl, 0, 0, 960, 540);
        else return;

        captured.push({
          title: `Comparador Cám ${idx + 1} · ${vid?.title || 'Sesión'}`,
          dataUrl: canvas.toDataURL('image/png'),
          timeLabel: formatTimecode(t, true),
        });
      } catch {
        // Ignore cross-origin blocked video read
      }
    });

    if (captured.length > 0) {
      onCaptureComparisonFrames(captured);
      onNotify(`${captured.length} fotogramas del comparador capturados para informes.`);
    }
  };

  const toPct = (e: React.PointerEvent<SVGSVGElement>): VideoLabPoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)),
      y: Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100)),
    };
  };

  return (
    <div className="space-y-4">
      {/* Comparator Control Header */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#111722] p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Columns2 className="w-4 h-4 text-[#3B7DDD]" />
            <span>Comparador Multi-Video Sincronizado</span>
          </h2>
          <p className="text-xs text-slate-400">
            Reproducción simultánea, calibración manual de desfase, diferencia temporal (Δ) y capas de dibujo independientes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setLayout('dual')}
            className={`px-3 py-1.5 rounded-xl border inline-flex items-center gap-1.5 cursor-pointer ${
              layout === 'dual' ? 'border-[#3B7DDD] bg-[#182338] text-white' : 'border-white/10 text-slate-400'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" />
            <span>2 Pantallas</span>
          </button>
          <button
            type="button"
            onClick={() => setLayout('quad')}
            className={`px-3 py-1.5 rounded-xl border inline-flex items-center gap-1.5 cursor-pointer ${
              layout === 'quad' ? 'border-[#3B7DDD] bg-[#182338] text-white' : 'border-white/10 text-slate-400'
            }`}
          >
            <Grid2x2 className="w-3.5 h-3.5" />
            <span>4 Pantallas</span>
          </button>

          <button
            type="button"
            onClick={() => setMasterPlaying((p) => !p)}
            className="px-3.5 py-1.5 rounded-xl bg-[#C83246] hover:bg-[#B22B3D] text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {masterPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{masterPlaying ? 'Pausar Sincronía' : 'Play Sincronizado'}</span>
          </button>

          <select
            value={playbackRate}
            onChange={(e) => setPlaybackRate(Number(e.target.value))}
            className="px-2.5 py-1.5 rounded-xl bg-[#0B0F17] border border-white/10 font-mono text-white"
          >
            {[0.25, 0.5, 1, 1.5, 2].map((r) => (
              <option key={r} value={r}>
                {r}x
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleCaptureAllScreens}
            className="px-3 py-1.5 rounded-xl border border-white/15 bg-[#161E2E] text-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5 text-[#3B7DDD]" />
            <span>Capturar Pantallas</span>
          </button>
        </div>
      </div>

      {/* Master Scrubber */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#111722] px-4 py-3 flex flex-wrap items-center gap-3 text-xs">
        <span className="font-mono tabular-nums text-white">Master: {formatTimecode(masterTimeSec, true)}</span>
        <input
          type="range"
          min={0}
          max={2700}
          step={0.1}
          value={masterTimeSec}
          onChange={(e) => setMasterTimeSec(Number(e.target.value))}
          className="flex-1 min-w-[180px] accent-[#C83246]"
        />
        <button
          type="button"
          onClick={() => {
            setMasterPlaying(false);
            setMasterTimeSec(0);
          }}
          className="px-2.5 py-1 rounded-lg border border-white/10 text-slate-300 inline-flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          <span>00:00</span>
        </button>

        {/* Playlist quick comparison loader */}
        {playlists.length > 0 && (
          <div className="flex items-center gap-1.5">
            <ListVideo className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedPlaylistId}
              onChange={(e) => setSelectedPlaylistId(e.target.value)}
              className="px-2 py-1 rounded-lg bg-[#0B0F17] border border-white/10 text-white"
            >
              {playlists.map((pl) => (
                <option key={pl.id} value={pl.id}>
                  Playlist: {pl.name}
                </option>
              ))}
            </select>
            {selectedPlaylistClips.length >= 2 && (
              <button
                type="button"
                onClick={() => {
                  const c1 = selectedPlaylistClips[0];
                  const c2 = selectedPlaylistClips[1];
                  setMasterPlaying(false);
                  setMasterTimeSec(c1.startSec);
                  setSlots((prev) =>
                    prev.map((s, idx) =>
                      idx === 0
                        ? { ...s, videoId: c1.videoId, offsetSec: 0 }
                        : idx === 1
                        ? { ...s, videoId: c2.videoId, offsetSec: c2.startSec - c1.startSec }
                        : s
                    )
                  );
                  onNotify('Clips de playlist cargados lado a lado para comparar.');
                }}
                className="px-2.5 py-1 rounded-lg bg-[#3B7DDD] text-white font-semibold cursor-pointer"
              >
                Comparar Top 2 Clips
              </button>
            )}
          </div>
        )}
      </div>

      {/* Multi-Viewport Grid */}
      <div className={`grid gap-4 ${layout === 'dual' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1 md:grid-cols-2'}`}>
        {activeSlots.map((slot, idx) => {
          const vid = videos.find((v) => v.id === slot.videoId) || videos[0];
          const url = vid?.streamUrl || (vid ? resolvedBlobUrls[vid.id] : undefined) || null;
          const slotTime = Math.max(0, masterTimeSec + slot.offsetSec);
          const deltaVsPrimary = slot.offsetSec - slots[0].offsetSec;
          const isDrawing = drawingSlotIndex === idx;

          return (
            <div key={idx} className="rounded-2xl border border-white/[0.08] bg-[#111722] p-3 space-y-2.5">
              {/* Viewport Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span className="px-2 py-0.5 rounded bg-[#182132] font-mono text-[10px] text-white shrink-0">
                    PANTALLA {idx + 1}
                  </span>
                  <select
                    value={slot.videoId}
                    onChange={(e) =>
                      setSlots((prev) => prev.map((s, i) => (i === idx ? { ...s, videoId: e.target.value } : s)))
                    }
                    className="flex-1 min-w-0 px-2.5 py-1 rounded-lg bg-[#0B0F17] border border-white/10 text-white truncate"
                  >
                    {videos.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.title}
                      </option>
                    ))}
                  </select>
                </div>

                <span className="font-mono tabular-nums text-[11px] text-slate-300">
                  {formatTimecode(slotTime, true)}
                  {idx > 0 && (
                    <span className="ml-1.5 text-[#3B7DDD]">
                      (Δ {deltaVsPrimary >= 0 ? '+' : ''}
                      {deltaVsPrimary.toFixed(1)}s)
                    </span>
                  )}
                </span>
              </div>

              {/* Viewport Media + Independent Drawing Layer */}
              <div className="relative aspect-video rounded-xl overflow-hidden bg-black border border-white/[0.08]">
                {vid?.youtubeId ? (
                  <VideoLabYouTubePlayer videoId={vid.youtubeId} time={slotTime} playing={masterPlaying} rate={playbackRate} muted/>
                ) : url ? (
                  <video
                    ref={(el) => {
                      videoElsRef.current[idx] = el;
                    }}
                    src={url}
                    muted
                    playsInline
                    crossOrigin="anonymous"
                    className="w-full h-full object-contain"
                  />
                ) : vid?.storageMode === 'tactical_sim' ? (
                  <canvas
                    ref={(el) => {
                      simElsRef.current[idx] = el;
                    }}
                    width={960}
                    height={540}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-slate-400">Video no disponible</div>
                )}

                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  onPointerDown={(e) => {
                    if (!isDrawing) return;
                    setDraftPoints({ slotIdx: idx, pts: [toPct(e)] });
                  }}
                  onPointerMove={(e) => {
                    if (!draftPoints || draftPoints.slotIdx !== idx) return;
                    setDraftPoints({ slotIdx: idx, pts: [...draftPoints.pts, toPct(e)] });
                  }}
                  onPointerUp={() => {
                    if (!draftPoints || draftPoints.slotIdx !== idx) return;
                    if (draftPoints.pts.length > 2) {
                      setSlots((prev) =>
                        prev.map((s, i) =>
                          i === idx
                            ? {
                                ...s,
                                strokes: [
                                  ...s.strokes,
                                  { id: `cs_${Date.now()}`, color: s.drawColor, pts: draftPoints.pts },
                                ],
                              }
                            : s
                        )
                      );
                    }
                    setDraftPoints(null);
                  }}
                  className={`absolute inset-0 w-full h-full ${
                    isDrawing ? 'cursor-crosshair' : 'pointer-events-none'
                  }`}
                >
                  {slot.strokes.map((st) => (
                    <path
                      key={st.id}
                      d={st.pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')}
                      fill="none"
                      stroke={st.color}
                      strokeWidth="0.7"
                      strokeLinecap="round"
                    />
                  ))}
                  {draftPoints && draftPoints.slotIdx === idx && (
                    <path
                      d={draftPoints.pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')}
                      fill="none"
                      stroke={slot.drawColor}
                      strokeWidth="0.7"
                      strokeLinecap="round"
                    />
                  )}
                </svg>
              </div>

              {/* Per-Screen Offset Calibration & Independent Drawing Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="flex items-center gap-1">
                  <span className="text-slate-400">Desfase:</span>
                  {[-1, -0.2, 0.2, 1].map((delta) => (
                    <button
                      key={delta}
                      type="button"
                      onClick={() =>
                        setSlots((prev) =>
                          prev.map((s, i) =>
                            i === idx ? { ...s, offsetSec: Number((s.offsetSec + delta).toFixed(1)) } : s
                          )
                        )
                      }
                      className="px-1.5 py-0.5 rounded bg-[#0B0F17] border border-white/10 font-mono text-slate-200 hover:text-white cursor-pointer"
                    >
                      {delta > 0 ? `+${delta}s` : `${delta}s`}
                    </button>
                  ))}
                  <input
                    type="number"
                    step={0.5}
                    value={slot.offsetSec}
                    onChange={(e) =>
                      setSlots((prev) =>
                        prev.map((s, i) => (i === idx ? { ...s, offsetSec: Number(e.target.value) } : s))
                      )
                    }
                    className="w-16 px-1.5 py-0.5 rounded bg-[#0B0F17] border border-white/10 font-mono text-white"
                  />
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setDrawingSlotIndex(isDrawing ? null : idx)}
                    className={`px-2 py-1 rounded-lg border inline-flex items-center gap-1 cursor-pointer ${
                      isDrawing
                        ? 'border-[#C83246] bg-[#C83246]/20 text-white'
                        : 'border-white/10 bg-[#0B0F17] text-slate-300'
                    }`}
                  >
                    <Pencil className="w-3 h-3" />
                    <span>{isDrawing ? 'Dibujando' : 'Dibujar'}</span>
                  </button>
                  {slot.strokes.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setSlots((prev) => prev.map((s, i) => (i === idx ? { ...s, strokes: [] } : s)))
                      }
                      className="p-1 rounded-lg border border-white/10 text-slate-400 hover:text-rose-400 cursor-pointer"
                      title="Borrar dibujo de esta pantalla"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
