import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Camera,
  ChevronLeft,
  ChevronRight,
  Keyboard,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  SkipBack,
  SkipForward,
  Subtitles,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  VideoLabBookmark,
  VideoLabKeyboardShortcuts,
  VideoLabSubtitleTrack,
  VideoLabVideoAsset,
} from '../../../types/videolab';
import { drawTacticalBroadcastSimFrame } from '../../../lib/videolabStorage';
import { formatTimecode } from '../../../lib/videoLabUtils';
import { VideoLabYouTubePlayer } from './VideoLabYouTubePlayer';

interface VideoLabProPlayerProps {
  video: VideoLabVideoAsset;
  resolvedVideoUrl: string | null;
  mediaLoadStatus?: 'idle' | 'loading' | 'ready' | 'error';
  mediaLoadError?: string;
  onRetryMedia?: () => void;
  onOpenLibrary?: () => void;
  bookmarks: VideoLabBookmark[];
  shortcuts: VideoLabKeyboardShortcuts;
  jumpSeconds: number;
  currentTimeSec: number;
  isPlaying: boolean;
  loopRange: { startSec: number; endSec: number; enabled: boolean };
  overlayNode?: React.ReactNode;
  onTimeChange: (sec: number) => void;
  onPlayingChange: (playing: boolean) => void;
  onLoopRangeChange: (next: { startSec: number; endSec: number; enabled: boolean }) => void;
  onJumpSecondsChange: (sec: number) => void;
  onAspectRatioChange: (ratio: VideoLabVideoAsset['aspectRatio']) => void;
  onAddBookmark: (timeSec: number, label: string, kind: VideoLabBookmark['kind']) => void;
  onUpdateShortcuts: (next: VideoLabKeyboardShortcuts) => void;
  onUpdateSubtitles: (next: VideoLabSubtitleTrack[]) => void;
  onCaptureFrame: (dataUrl: string, timeSec: number) => void;
  onDurationChange?: (duration: number) => void;
  onCaptureError?: (message: string) => void;
  onVideoElementReady?: (videoEl: HTMLVideoElement | null, simCanvasEl: HTMLCanvasElement | null) => void;
}

const SPEED_OPTIONS = [0.1, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3];
const ASPECT_OPTIONS: Array<{ id: VideoLabVideoAsset['aspectRatio']; label: string }> = [
  { id: 'auto', label: 'Original' },
  { id: '16:9', label: '16:9' },
  { id: '4:3', label: '4:3' },
  { id: '21:9', label: '21:9' },
  { id: '1:1', label: '1:1' },
];

export const VideoLabProPlayer: React.FC<VideoLabProPlayerProps> = ({
  video,
  resolvedVideoUrl,
  mediaLoadStatus = 'idle',
  mediaLoadError,
  onRetryMedia,
  onOpenLibrary,
  bookmarks,
  shortcuts,
  jumpSeconds,
  currentTimeSec,
  isPlaying,
  loopRange,
  overlayNode,
  onTimeChange,
  onPlayingChange,
  onLoopRangeChange,
  onJumpSecondsChange,
  onAspectRatioChange,
  onAddBookmark,
  onUpdateShortcuts,
  onUpdateSubtitles,
  onCaptureFrame,
  onDurationChange,
  onCaptureError,
  onVideoElementReady,
}) => {
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const simCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [playbackRate, setPlaybackRate] = useState(1);
  const [volume, setVolume] = useState(0.85);
  const [muted, setMuted] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const panOriginRef = useRef({ x: 0, y: 0, startX: 0, startY: 0 });

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [bookmarkModalOpen, setBookmarkModalOpen] = useState(false);
  const [bookmarkLabel, setBookmarkLabel] = useState('');
  const [bookmarkKind, setBookmarkKind] = useState<VideoLabBookmark['kind']>('tactical');

  const [subtitles, setSubtitles] = useState<VideoLabSubtitleTrack[]>(video.subtitles || []);
  const [activeSubtitleId, setActiveSubtitleId] = useState<string>('off');
  const [audioTracks, setAudioTracks] = useState<Array<{ id: string; label: string; enabled: boolean }>>([]);
  const [durationSec, setDurationSec] = useState(video.durationSec || 0);
  const [nativeAspect, setNativeAspect] = useState(16 / 9);
  const [corsFallback, setCorsFallback] = useState(false);
  const [mediaError, setMediaError] = useState('');
  useEffect(() => { setCorsFallback(false); setMediaError(''); }, [resolvedVideoUrl]);
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setViewportSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useEffect(() => { setNativeAspect(16 / 9); }, [video.id]);
  const mediaWidth = Math.min(viewportSize.width, viewportSize.height * nativeAspect);

  useEffect(() => {
    setDurationSec(video.durationSec || 0);
    setSubtitles(video.subtitles || []);
  }, [video.id, video.durationSec, video.subtitles]);

  // Timeline, event and comparison navigation can seek from outside the player.
  useEffect(() => {
    const el = videoRef.current;
    if (!el || !resolvedVideoUrl || el.readyState < 1) return;
    const tolerance = isPlaying ? 0.6 : 0.001;
    if (Math.abs(el.currentTime - currentTimeSec) > tolerance) {
      el.currentTime = Math.max(0, Math.min(Number.isFinite(el.duration) ? el.duration : currentTimeSec, currentTimeSec));
    }
  }, [currentTimeSec, isPlaying, resolvedVideoUrl]);

  useEffect(() => {
    onVideoElementReady?.(videoRef.current, simCanvasRef.current);
  }, [resolvedVideoUrl, video.id, onVideoElementReady, corsFallback]);

  // Preserve exact playback position whenever aspect ratio / zoom / source props re-sync
  const seekTo = useCallback(
    (targetSec: number) => {
      const clamped = Math.max(0, Math.min(durationSec, targetSec));
      onTimeChange(clamped);
      if (videoRef.current && resolvedVideoUrl) {
        if (Math.abs(videoRef.current.currentTime - clamped) > 0.03) {
          videoRef.current.currentTime = clamped;
        }
      }
    },
    [durationSec, onTimeChange, resolvedVideoUrl]
  );

  // Sync play/pause & speed on native HTML5 <video>
  useEffect(() => {
    const el = videoRef.current;
    if (!el || !resolvedVideoUrl) return;
    el.playbackRate = playbackRate;
    el.volume = muted ? 0 : volume;
    el.muted = muted;
    if (isPlaying) {
      void el.play().catch(() => onPlayingChange(false));
    } else {
      el.pause();
    }
  }, [isPlaying, playbackRate, volume, muted, resolvedVideoUrl, onPlayingChange, corsFallback]);

  // Simulation clock loop when playing tactical canvas mode
  useEffect(() => {
    if (resolvedVideoUrl || video.youtubeId || video.storageMode !== 'tactical_sim' || !isPlaying) return;
    let lastPerf = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = ((now - lastPerf) / 1000) * playbackRate;
      lastPerf = now;
      const next = currentTimeSec + dt;
      if (loopRange.enabled && next >= loopRange.endSec) {
        onTimeChange(loopRange.startSec);
      } else if (next >= durationSec) {
        onPlayingChange(false);
        onTimeChange(durationSec);
      } else {
        onTimeChange(next);
      }
    }, 45);
    return () => window.clearInterval(id);
  }, [
    resolvedVideoUrl,
    video.youtubeId,
    video.storageMode,
    isPlaying,
    playbackRate,
    currentTimeSec,
    durationSec,
    loopRange,
    onTimeChange,
    onPlayingChange,
  ]);

  // Render sim canvas whenever clock moves
  useEffect(() => {
    if (resolvedVideoUrl || video.youtubeId || video.storageMode !== 'tactical_sim') return;
    const canvas = simCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawTacticalBroadcastSimFrame(ctx, canvas.width, canvas.height, currentTimeSec, video.title, video.sportKind);
  }, [resolvedVideoUrl, video.youtubeId, video.storageMode, video.title, video.sportKind, currentTimeSec]);

  // Subtitle blob URLs
  const subtitleBlobUrls = useMemo(() => {
    return subtitles.map((s) => ({
      ...s,
      url: URL.createObjectURL(new Blob([s.vttContent], { type: 'text/vtt' })),
    }));
  }, [subtitles]);

  useEffect(() => {
    return () => {
      subtitleBlobUrls.forEach((s) => URL.revokeObjectURL(s.url));
    };
  }, [subtitleBlobUrls]);

  // Control textTrack visibility
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    const tracks = el.textTracks;
    for (let i = 0; i < tracks.length; i += 1) {
      const tr = tracks[i];
      tr.mode = activeSubtitleId !== 'off' && tr.label === activeSubtitleId ? 'showing' : 'disabled';
    }
  }, [activeSubtitleId, subtitleBlobUrls]);

  const stepFrame = useCallback(
    (dir: 1 | -1) => {
      onPlayingChange(false);
      const frameStep = 1 / Math.max(15, video.fps || 25);
      seekTo(currentTimeSec + dir * frameStep);
    },
    [currentTimeSec, video.fps, seekTo, onPlayingChange]
  );

  const captureCurrentFrame = useCallback(() => {
    const canvas = document.createElement('canvas');
    const source = videoRef.current;
    const ratio = source?.videoWidth && source.videoHeight ? source.videoWidth / source.videoHeight : 16 / 9;
    canvas.width = source?.videoWidth ? Math.min(1920, source.videoWidth) : 1280;
    canvas.height = Math.round(canvas.width / ratio);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (videoRef.current && resolvedVideoUrl) {
      try {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        onCaptureFrame(canvas.toDataURL('image/png'), currentTimeSec);
        return;
      } catch {
        // Fallback if remote video blocks tainted canvas read
      }
    }
    if (simCanvasRef.current) {
      ctx.drawImage(simCanvasRef.current, 0, 0, canvas.width, canvas.height);
      onCaptureFrame(canvas.toDataURL('image/png'), currentTimeSec);
    } else onCaptureError?.('No se puede capturar esta fuente. Abrí un archivo de video compatible.');
  }, [resolvedVideoUrl, currentTimeSec, onCaptureFrame, onCaptureError]);

  const toggleFullscreen = useCallback(() => {
    const el = stageContainerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      void el.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => undefined);
    } else {
      void document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => undefined);
    }
  }, []);

  // Configurable keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (e.code === shortcuts.playPause) {
        e.preventDefault();
        onPlayingChange(!isPlaying);
      } else if (e.code === shortcuts.frameBack) {
        e.preventDefault();
        if (e.shiftKey) seekTo(currentTimeSec - jumpSeconds);
        else stepFrame(-1);
      } else if (e.code === shortcuts.frameForward) {
        e.preventDefault();
        if (e.shiftKey) seekTo(currentTimeSec + jumpSeconds);
        else stepFrame(1);
      } else if (e.code === shortcuts.jumpBack) {
        e.preventDefault();
        seekTo(currentTimeSec - jumpSeconds);
      } else if (e.code === shortcuts.jumpForward) {
        e.preventDefault();
        seekTo(currentTimeSec + jumpSeconds);
      } else if (e.code === shortcuts.markIn) {
        e.preventDefault();
        onLoopRangeChange({ ...loopRange, startSec: currentTimeSec });
      } else if (e.code === shortcuts.markOut) {
        e.preventDefault();
        onLoopRangeChange({ ...loopRange, endSec: Math.max(currentTimeSec, loopRange.startSec + 1) });
      } else if (e.code === shortcuts.toggleLoop) {
        e.preventDefault();
        onLoopRangeChange({ ...loopRange, enabled: !loopRange.enabled });
      } else if (e.code === shortcuts.captureFrame) {
        e.preventDefault();
        captureCurrentFrame();
      } else if (e.code === shortcuts.resetZoom) {
        e.preventDefault();
        setZoom(1);
        setPan({ x: 0, y: 0 });
      } else if (e.code === shortcuts.fullscreen) {
        e.preventDefault();
        toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    shortcuts,
    isPlaying,
    currentTimeSec,
    jumpSeconds,
    loopRange,
    onPlayingChange,
    seekTo,
    stepFrame,
    onLoopRangeChange,
    captureCurrentFrame,
    toggleFullscreen,
  ]);

  const aspectClass =
    video.aspectRatio === '4:3'
      ? 'aspect-[4/3]'
      : video.aspectRatio === '21:9'
      ? 'aspect-[21/9]'
      : video.aspectRatio === '1:1'
      ? 'aspect-square max-h-[540px]'
      : 'aspect-video';

  return (
    <div
      ref={stageContainerRef}
      className="rounded-2xl border border-white/[0.08] bg-[#0B0F17] overflow-hidden flex flex-col"
    >
      {/* Video Viewport with Zoom/Pan and Overlay */}
      <div
        ref={viewportRef}
        onPointerDown={(e) => {
          if (zoom <= 1) return;
          setIsPanning(true);
          panOriginRef.current = { x: pan.x, y: pan.y, startX: e.clientX, startY: e.clientY };
        }}
        onPointerMove={(e) => {
          if (!isPanning) return;
          setPan({
            x: panOriginRef.current.x + (e.clientX - panOriginRef.current.startX),
            y: panOriginRef.current.y + (e.clientY - panOriginRef.current.startY),
          });
        }}
        onPointerUp={() => setIsPanning(false)}
        onPointerLeave={() => setIsPanning(false)}
        className={`relative w-full mx-auto bg-black overflow-hidden select-none ${aspectClass} ${
          zoom > 1 ? 'cursor-grab active:cursor-grabbing' : ''
        }`}
      >
        <div
          className="absolute left-1/2 top-1/2 origin-center"
          style={{ width: mediaWidth || '100%', height: mediaWidth ? mediaWidth / nativeAspect : '100%',
            transform: `translate(calc(-50% + ${pan.x}px), calc(-50% + ${pan.y}px)) scale(${zoom})` }}
        >
          {video.youtubeId ? (
            <VideoLabYouTubePlayer videoId={video.youtubeId} time={currentTimeSec} playing={isPlaying} rate={playbackRate}
              volume={volume} muted={muted} onPlaying={onPlayingChange} onTime={t => {
                if (loopRange.enabled && t >= loopRange.endSec) onTimeChange(loopRange.startSec); else onTimeChange(t);
              }}/>
          ) : resolvedVideoUrl ? (
            <video
              key={resolvedVideoUrl + (corsFallback ? ':direct' : ':cors')}
              ref={videoRef}
              src={resolvedVideoUrl}
              crossOrigin={corsFallback ? undefined : 'anonymous'}
              playsInline
              onError={() => {
                let external = false;
                try { external = new URL(resolvedVideoUrl, window.location.href).origin !== window.location.origin && /^https?:/i.test(resolvedVideoUrl); } catch { /* invalid URL */ }
                if (external && !corsFallback) {
                  setCorsFallback(true);
                  setMediaError('La fuente permite reproducción directa; la captura y el tracking pueden estar restringidos.');
                } else {
                  setMediaError('No se pudo reproducir este archivo. Revisá la URL o cargá un MP4/WebM compatible.');
                  onPlayingChange(false);
                }
              }}
              onLoadedMetadata={(e) => {
                const el = e.currentTarget;
                if (el.videoWidth && el.videoHeight) setNativeAspect(el.videoWidth / el.videoHeight);
                if (Number.isFinite(el.duration) && el.duration > 0) {
                  setDurationSec(el.duration);
                  onDurationChange?.(el.duration);
                }
                if (currentTimeSec > 0 && Math.abs(el.currentTime - currentTimeSec) > 0.2) {
                  el.currentTime = currentTimeSec;
                }
                const anyEl = el as unknown as {
                  audioTracks?: ArrayLike<{ id: string; label: string; enabled: boolean }>;
                };
                if (anyEl.audioTracks && anyEl.audioTracks.length > 0) {
                  const tracks: Array<{ id: string; label: string; enabled: boolean }> = [];
                  for (let i = 0; i < anyEl.audioTracks.length; i += 1) {
                    const tr = anyEl.audioTracks[i];
                    tracks.push({ id: tr.id || String(i), label: tr.label || `Pista ${i + 1}`, enabled: tr.enabled });
                  }
                  setAudioTracks(tracks);
                }
              }}
              onTimeUpdate={(e) => {
                const t = e.currentTarget.currentTime;
                onTimeChange(t);
                if (loopRange.enabled && t >= loopRange.endSec) {
                  e.currentTarget.currentTime = loopRange.startSec;
                  onTimeChange(loopRange.startSec);
                }
              }}
              onEnded={() => onPlayingChange(false)}
              className="w-full h-full object-contain"
            >
              {subtitleBlobUrls.map((sub) => (
                <track key={sub.id} kind="subtitles" label={sub.label} srcLang={sub.lang} src={sub.url} />
              ))}
            </video>
          ) : video.storageMode === 'tactical_sim' ? (
            <canvas ref={simCanvasRef} width={1280} height={720} className="w-full h-full object-contain" />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-sm text-slate-300">
              <p>{mediaLoadStatus === 'loading' ? 'Recuperando el archivo de video desde la nube…' :
                mediaLoadError || 'Este registro no tiene un archivo de video vinculado.'}</p>
              <div className="flex flex-wrap justify-center gap-2">
                {mediaLoadStatus === 'error' && onRetryMedia && <button type="button" onClick={onRetryMedia}
                  className="rounded-lg bg-sky-700 px-3 py-2 text-xs font-semibold text-white">Reintentar carga</button>}
                {mediaLoadStatus !== 'loading' && onOpenLibrary && <button type="button" onClick={onOpenLibrary}
                  className="rounded-lg border border-white/20 px-3 py-2 text-xs font-semibold">Ir a Biblioteca</button>}
              </div>
            </div>
          )}

          {/* Telestrator / Drawing SVG Layer */}
          {overlayNode}
        </div>

        {/* Top-Right HUD Info */}
        <div className="pointer-events-none absolute top-3 right-3 flex items-center gap-1.5">
          {loopRange.enabled && (
            <span className="px-2 py-0.5 rounded bg-[#C83246]/90 text-[10px] font-mono text-white">
              BUCLE {formatTimecode(loopRange.startSec)}–{formatTimecode(loopRange.endSec)}
            </span>
          )}
          {zoom > 1 && (
            <span className="px-2 py-0.5 rounded bg-black/75 border border-white/15 text-[10px] font-mono text-white">
              {zoom.toFixed(1)}x ZOOM
            </span>
          )}
        </div>
      </div>

      {mediaError && <p role="status" className="bg-amber-500/10 px-4 py-2 text-xs text-amber-200">{mediaError}</p>}
      {/* Scrubbing Timeline & Markers Bar */}
      <div className="px-4 pt-3 pb-2 bg-[#111722] border-t border-white/[0.08] space-y-2">
        <div className="relative flex items-center">
          <input
            type="range"
            min={0}
            max={Math.max(1, durationSec)}
            step={0.04}
            value={Math.min(currentTimeSec, durationSec)}
            onChange={(e) => seekTo(Number(e.target.value))}
            aria-label="Posición del video"
            className="w-full accent-[#C83246] cursor-pointer h-1.5"
          />
        </div>

        {/* Time Markers Pin Row */}
        {bookmarks.length > 0 && (
          <div className="relative h-5 border-b border-white/[0.05]">
            {bookmarks.map((bm) => {
              const leftPct = Math.max(0, Math.min(98, (bm.timeSec / Math.max(1, durationSec)) * 100));
              return (
                <button
                  key={bm.id}
                  type="button"
                  onClick={() => seekTo(bm.timeSec)}
                  title={`${bm.label} (${formatTimecode(bm.timeSec)})`}
                  style={{ left: `${leftPct}%`, borderColor: bm.color }}
                  className="absolute -translate-x-1/2 px-1.5 py-0.5 rounded bg-[#0B0F17] border text-[9px] font-mono text-slate-200 hover:text-white truncate max-w-[110px] cursor-pointer"
                >
                  {bm.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Primary & Precision Control Deck */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          {/* Playback, Frame Step & Jump Controls */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onPlayingChange(!isPlaying)}
              className="px-3 py-1.5 rounded-xl bg-[#C83246] hover:bg-[#B22B3D] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? 'Pausa' : 'Play'}</span>
            </button>

            <button
              type="button"
              onClick={() => seekTo(currentTimeSec - jumpSeconds)}
              className="px-2 py-1.5 rounded-lg border border-white/10 bg-[#0B0F17] text-[11px] text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
              title={`Retroceder ${jumpSeconds}s`}
            >
              <SkipBack className="w-3.5 h-3.5" />
              <span>-{jumpSeconds}s</span>
            </button>

            <button
              type="button"
              onClick={() => stepFrame(-1)}
              className="px-2 py-1.5 rounded-lg border border-white/10 bg-[#0B0F17] text-[11px] font-mono text-slate-300 hover:text-white inline-flex items-center gap-0.5 cursor-pointer"
              title="Retroceder 1 cuadro"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>1f</span>
            </button>

            <button
              type="button"
              onClick={() => stepFrame(1)}
              className="px-2 py-1.5 rounded-lg border border-white/10 bg-[#0B0F17] text-[11px] font-mono text-slate-300 hover:text-white inline-flex items-center gap-0.5 cursor-pointer"
              title="Avanzar 1 cuadro"
            >
              <span>1f</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => seekTo(currentTimeSec + jumpSeconds)}
              className="px-2 py-1.5 rounded-lg border border-white/10 bg-[#0B0F17] text-[11px] text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
              title={`Avanzar ${jumpSeconds}s`}
            >
              <span>+{jumpSeconds}s</span>
              <SkipForward className="w-3.5 h-3.5" />
            </button>

            <select
              value={jumpSeconds}
              onChange={(e) => onJumpSecondsChange(Number(e.target.value))}
              aria-label="Segundos de salto"
              className="px-1.5 py-1.5 rounded-lg bg-[#0B0F17] border border-white/10 text-[11px] font-mono text-slate-300"
            >
              {[2, 5, 10, 15, 30].map((s) => (
                <option key={s} value={s}>
                  Salto {s}s
                </option>
              ))}
            </select>

            <span className="px-2.5 py-1 rounded-lg bg-[#0B0F17] border border-white/10 font-mono text-xs tabular-nums text-white">
              {formatTimecode(currentTimeSec, true)} / {formatTimecode(durationSec)}
            </span>
          </div>

          {/* Speed, Loop A-B, Volume, Zoom, Frame Capture, Subtitles, Shortcuts, Fullscreen */}
          <div className="flex flex-wrap items-center gap-1.5">
            <select
              value={playbackRate}
              onChange={(e) => setPlaybackRate(Number(e.target.value))}
              aria-label="Velocidad de reproducción"
              className="px-2 py-1.5 rounded-lg bg-[#0B0F17] border border-white/10 text-[11px] font-mono text-slate-200"
            >
              {SPEED_OPTIONS.map((r) => (
                <option key={r} value={r}>
                  {r}x {r < 1 ? '(Lenta)' : r > 1 ? '(Rápida)' : ''}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => onLoopRangeChange({ ...loopRange, startSec: currentTimeSec })}
              className="px-2 py-1.5 rounded-lg border border-white/10 bg-[#0B0F17] text-[11px] font-mono text-slate-300 hover:text-white cursor-pointer"
              title="Fijar inicio A de repetición"
            >
              A
            </button>
            <button
              type="button"
              onClick={() =>
                onLoopRangeChange({ ...loopRange, endSec: Math.max(currentTimeSec, loopRange.startSec + 1) })
              }
              className="px-2 py-1.5 rounded-lg border border-white/10 bg-[#0B0F17] text-[11px] font-mono text-slate-300 hover:text-white cursor-pointer"
              title="Fijar fin B de repetición"
            >
              B
            </button>
            <button
              type="button"
              onClick={() => onLoopRangeChange({ ...loopRange, enabled: !loopRange.enabled })}
              className={`px-2 py-1.5 rounded-lg border text-[11px] inline-flex items-center gap-1 cursor-pointer ${
                loopRange.enabled
                  ? 'border-[#C83246] bg-[#C83246]/20 text-white'
                  : 'border-white/10 bg-[#0B0F17] text-slate-300'
              }`}
              title="Activar / desactivar repetición de fragmento en bucle"
            >
              <Repeat className="w-3.5 h-3.5" />
            </button>

            <div className="flex items-center gap-1 px-2 py-1 rounded-lg border border-white/10 bg-[#0B0F17]">
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                className="text-slate-300 hover:text-white cursor-pointer"
              >
                {muted || volume === 0 ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={(e) => {
                  setMuted(false);
                  setVolume(Number(e.target.value));
                }}
                aria-label="Volumen"
                className="w-14 accent-[#3B7DDD] cursor-pointer"
              />
            </div>

            <div className="flex items-center gap-0.5 rounded-lg border border-white/10 bg-[#0B0F17] p-0.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1))))}
                className="p-1 text-slate-300 hover:text-white cursor-pointer"
                title="Alejar zoom"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                }}
                className="px-1.5 text-[10px] font-mono text-slate-300 hover:text-white cursor-pointer"
                title="Restablecer zoom y desplazamiento"
              >
                {zoom.toFixed(1)}x
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(4, Number((z + 0.5).toFixed(1))))}
                className="p-1 text-slate-300 hover:text-white cursor-pointer"
                title="Acercar zoom"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            <select
              value={video.aspectRatio}
              onChange={(e) => onAspectRatioChange(e.target.value as VideoLabVideoAsset['aspectRatio'])}
              aria-label="Relación de aspecto"
              className="px-2 py-1.5 rounded-lg bg-[#0B0F17] border border-white/10 text-[11px] font-mono text-slate-200"
            >
              {ASPECT_OPTIONS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={captureCurrentFrame}
              className="px-2.5 py-1.5 rounded-lg border border-white/10 bg-[#0B0F17] text-[11px] text-slate-200 hover:text-white inline-flex items-center gap-1 cursor-pointer"
              title="Capturar fotograma actual"
            >
              <Camera className="w-3.5 h-3.5 text-[#3B7DDD]" />
              <span>Captura</span>
            </button>

            <button
              type="button"
              onClick={() => setBookmarkModalOpen(true)}
              className="p-1.5 rounded-lg border border-white/10 bg-[#0B0F17] text-slate-300 hover:text-white cursor-pointer"
              title="Agregar marcador de tiempo"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
            </button>

            {/* Subtitles Upload / Selector */}
            <label
              className="p-1.5 rounded-lg border border-white/10 bg-[#0B0F17] text-slate-300 hover:text-white cursor-pointer inline-flex items-center gap-1"
              title="Cargar subtítulos (.vtt / .srt)"
            >
              <Subtitles className="w-3.5 h-3.5" />
              <input
                type="file"
                accept=".vtt,.srt"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    const text = String(reader.result || '');
                    const vtt = text.startsWith('WEBVTT')
                      ? text
                      : `WEBVTT\n\n${text.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2')}`;
                    const track: VideoLabSubtitleTrack = {
                      id: `sub_${Date.now()}`,
                      label: f.name,
                      lang: 'es',
                      vttContent: vtt,
                    };
                    setSubtitles((prev) => {
                      const next = [...prev, track];
                      onUpdateSubtitles(next);
                      return next;
                    });
                    setActiveSubtitleId(track.label);
                  };
                  reader.readAsText(f);
                }}
              />
            </label>

            {subtitles.length > 0 && (
              <select
                value={activeSubtitleId}
                onChange={(e) => setActiveSubtitleId(e.target.value)}
                className="px-2 py-1 rounded-lg bg-[#0B0F17] border border-white/10 text-[11px] text-slate-200"
              >
                <option value="off">Sub: Off</option>
                {subtitles.map((s) => (
                  <option key={s.id} value={s.label}>
                    {s.label}
                  </option>
                ))}
              </select>
            )}

            {audioTracks.length > 1 && (
              <select
                onChange={(e) => {
                  const el = videoRef.current as unknown as {
                    audioTracks?: Array<{ id: string; enabled: boolean }>;
                  } | null;
                  if (!el?.audioTracks) return;
                  for (let i = 0; i < el.audioTracks.length; i += 1) {
                    el.audioTracks[i].enabled = el.audioTracks[i].id === e.target.value;
                  }
                }}
                className="px-2 py-1 rounded-lg bg-[#0B0F17] border border-white/10 text-[11px] text-slate-200"
              >
                {audioTracks.map((tr) => (
                  <option key={tr.id} value={tr.id}>
                    Audio: {tr.label}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => setShortcutsOpen(true)}
              className="p-1.5 rounded-lg border border-white/10 bg-[#0B0F17] text-slate-300 hover:text-white cursor-pointer"
              title="Configurar atajos de teclado"
            >
              <Keyboard className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              className="p-1.5 rounded-lg border border-white/10 bg-[#0B0F17] text-slate-300 hover:text-white cursor-pointer"
              title="Pantalla completa"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>

      {/* ADD BOOKMARK MODAL */}
      {bookmarkModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl border border-white/[0.12] bg-[#111722] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-white">Marcador en {formatTimecode(currentTimeSec)}</h4>
              <button type="button" onClick={() => setBookmarkModalOpen(false)} className="text-slate-400 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={bookmarkLabel}
              onChange={(e) => setBookmarkLabel(e.target.value)}
              placeholder="Ej: Ajuste táctico 4-2-3-1"
              className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/[0.1] text-xs text-white"
            />
            <select
              value={bookmarkKind}
              onChange={(e) => setBookmarkKind(e.target.value as VideoLabBookmark['kind'])}
              className="w-full px-3 py-2 rounded-xl bg-[#0B0F17] border border-white/[0.1] text-xs text-white"
            >
              <option value="tactical">Ajuste Táctico</option>
              <option value="goal">Gol / Conversión</option>
              <option value="kickoff">Inicio Tiempo</option>
              <option value="halftime">Entretiempo</option>
              <option value="sub">Cambio / Sustitución</option>
              <option value="note">Nota</option>
            </select>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBookmarkModalOpen(false)}
                className="px-3 py-1.5 rounded-xl border border-white/15 text-xs text-slate-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!bookmarkLabel.trim()) return;
                  onAddBookmark(currentTimeSec, bookmarkLabel.trim(), bookmarkKind);
                  setBookmarkLabel('');
                  setBookmarkModalOpen(false);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-[#3B7DDD] text-white text-xs font-semibold cursor-pointer"
              >
                Fijar Marcador
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIGURABLE SHORTCUTS MODAL */}
      {shortcutsOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/[0.12] bg-[#111722] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-white">Atajos de Teclado Configurables</h4>
              <button type="button" onClick={() => setShortcutsOpen(false)} className="text-slate-400 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[11px] text-slate-400">
              Haz clic en cualquier campo y presiona la tecla deseada (ej. Space, KeyK, ArrowLeft).
            </p>
            <div className="space-y-1.5 max-h-80 overflow-y-auto text-xs">
              {(
                [
                  ['playPause', 'Play / Pausa'],
                  ['frameBack', 'Retroceder 1 cuadro'],
                  ['frameForward', 'Avanzar 1 cuadro'],
                  ['jumpBack', 'Salto atrás'],
                  ['jumpForward', 'Salto adelante'],
                  ['markIn', 'Marcar punto A (Inicio)'],
                  ['markOut', 'Marcar punto B (Fin)'],
                  ['toggleLoop', 'Bucle A-B'],
                  ['captureFrame', 'Capturar fotograma'],
                  ['resetZoom', 'Restablecer zoom'],
                  ['fullscreen', 'Pantalla completa'],
                ] as Array<[keyof VideoLabKeyboardShortcuts, string]>
              ).map(([field, label]) => (
                <div
                  key={field}
                  className="px-3 py-2 rounded-xl border border-white/[0.08] bg-[#0B0F17] flex items-center justify-between gap-3"
                >
                  <span className="text-slate-300">{label}</span>
                  <input
                    type="text"
                    readOnly
                    value={shortcuts[field]}
                    onKeyDown={(e) => {
                      e.preventDefault();
                      onUpdateShortcuts({ ...shortcuts, [field]: e.code });
                    }}
                    className="w-28 text-center px-2 py-1 rounded bg-[#182132] border border-white/15 font-mono text-[11px] text-white cursor-pointer"
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-between pt-2">
              <button
                type="button"
                onClick={() => {
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                }}
                className="text-[11px] text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reset Zoom
              </button>
              <button
                type="button"
                onClick={() => setShortcutsOpen(false)}
                className="px-4 py-1.5 rounded-xl bg-[#3B7DDD] text-white text-xs font-semibold cursor-pointer"
              >
                Listo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
