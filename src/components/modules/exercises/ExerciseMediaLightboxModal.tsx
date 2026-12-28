import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Film,
  Image as ImageIcon,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
  StepBack,
  StepForward,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ExerciseMediaItem, getEmbedVideoInfo } from './exerciseMediaHelper';

interface ExerciseMediaLightboxModalProps {
  isOpen: boolean;
  title: string;
  subtitle?: string;
  items: ExerciseMediaItem[];
  initialIndex?: number;
  onClose: () => void;
}

const SPEED_OPTIONS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2];

function formatVideoTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const ExerciseMediaLightboxModal: React.FC<ExerciseMediaLightboxModalProps> = ({
  isOpen,
  title,
  subtitle,
  items,
  initialIndex = 0,
  onClose,
}) => {
  const safeItems = items;
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [cinemaMode, setCinemaMode] = useState(false);

  // Image / stage transform states
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [fitMode, setFitMode] = useState<'contain' | 'cover'>('contain');
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const touchSwipeRef = useRef<{ x: number; y: number } | null>(null);

  // Direct video controls
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [isLooping, setIsLooping] = useState(true);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [videoTime, setVideoTime] = useState(0);
  const [videoDuration, setVideoDuration] = useState(0);
  const [mediaLoadError, setMediaLoadError] = useState(false);

  const resetTransform = useCallback(() => {
    setZoom(1);
    setRotation(0);
    setFitMode('contain');
    setPan({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setActiveIndex(Math.max(0, Math.min(initialIndex, Math.max(0, safeItems.length - 1))));
    setCinemaMode(false);
    resetTransform();
    setMediaLoadError(false);
  }, [isOpen, initialIndex, safeItems.length, resetTransform]);

  // Reset transform & error on item switch
  useEffect(() => {
    resetTransform();
    setMediaLoadError(false);
    setVideoTime(0);
    setVideoDuration(0);
    setIsPlaying(true);
  }, [activeIndex, resetTransform]);

  const current = safeItems[activeIndex] || safeItems[0];
  const embedInfo = current?.kind === 'video' ? getEmbedVideoInfo(current.url) : null;
  const isDirectVideo = current?.kind === 'video' && !embedInfo;
  const isImageOrGif = current?.kind === 'image' || current?.kind === 'gif';
  const isPdf = current?.kind === 'pdf';

  useEffect(() => {
    if (videoRef.current && isDirectVideo) {
      videoRef.current.playbackRate = playbackRate;
      videoRef.current.muted = isMuted;
      videoRef.current.loop = isLooping;
    }
  }, [playbackRate, isMuted, isLooping, isDirectVideo, current?.url]);

  const handleToggleNativeFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement && containerRef.current) {
        await containerRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Fallback: modal already covers 100% viewport
    }
  }, []);

  const togglePlayPause = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => undefined);
      setIsPlaying(true);
    } else {
      v.pause();
      setIsPlaying(false);
    }
  }, []);

  const seekBy = useCallback((deltaSeconds: number) => {
    const v = videoRef.current;
    if (!v) return;
    const duration = Number.isFinite(v.duration) ? v.duration : 0;
    const next = Math.max(0, Math.min(duration || 99999, v.currentTime + deltaSeconds));
    v.currentTime = next;
    setVideoTime(next);
  }, []);

  const stepFrame = useCallback((direction: -1 | 1) => {
    const v = videoRef.current;
    if (!v) return;
    if (!v.paused) {
      v.pause();
      setIsPlaying(false);
    }
    const next = Math.max(0, Math.min(v.duration || 99999, v.currentTime + direction * 0.04));
    v.currentTime = next;
    setVideoTime(next);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (cinemaMode) {
          setCinemaMode(false);
        } else {
          onClose();
        }
      } else if (e.key === 'ArrowRight' && safeItems.length > 1) {
        setActiveIndex((prev) => (prev + 1) % safeItems.length);
      } else if (e.key === 'ArrowLeft' && safeItems.length > 1) {
        setActiveIndex((prev) => (prev - 1 + safeItems.length) % safeItems.length);
      } else if (e.key === ' ' && isDirectVideo) {
        e.preventDefault();
        togglePlayPause();
      } else if ((e.key === 'h' || e.key === 'H')) {
        setCinemaMode((prev) => !prev);
      } else if (e.key === 'f' || e.key === 'F') {
        handleToggleNativeFullscreen();
      } else if ((e.key === 'r' || e.key === 'R') && (isImageOrGif || isDirectVideo)) {
        setRotation((prev) => (prev + 90) % 360);
      } else if ((e.key === '+' || e.key === '=') && isImageOrGif) {
        setZoom((z) => Math.min(4, +(z + 0.5).toFixed(2)));
      } else if ((e.key === '-' || e.key === '_') && isImageOrGif) {
        setZoom((z) => {
          const next = Math.max(0.5, +(z - 0.5).toFixed(2));
          if (next <= 1) setPan({ x: 0, y: 0 });
          return next;
        });
      } else if (e.key === '0' && isImageOrGif) {
        resetTransform();
      } else if ((e.key === 'm' || e.key === 'M') && isDirectVideo) {
        setIsMuted((prev) => !prev);
      } else if ((e.key === 'j' || e.key === 'J') && isDirectVideo) {
        seekBy(-5);
      } else if ((e.key === 'l' || e.key === 'L') && isDirectVideo) {
        seekBy(5);
      }
    };

    const onFsChange = () => {
      setIsNativeFullscreen(Boolean(document.fullscreenElement));
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, [
    isOpen,
    safeItems.length,
    cinemaMode,
    isDirectVideo,
    isImageOrGif,
    onClose,
    togglePlayPause,
    handleToggleNativeFullscreen,
    resetTransform,
    seekBy,
  ]);

  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen || safeItems.length === 0 || !current || typeof document === 'undefined') return null;

  const isExternalHttp = /^https?:\/\//i.test(current.url);

  const handleWheelZoom = (e: React.WheelEvent) => {
    if (!isImageOrGif) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.25 : -0.25;
    setZoom((prev) => {
      const next = Math.max(0.5, Math.min(4, +(prev + delta).toFixed(2)));
      if (next <= 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!isImageOrGif || zoom <= 1) return;
    e.preventDefault();
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan({ x: dragStartRef.current.panX + dx, y: dragStartRef.current.panY + dy });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1 && zoom <= 1) {
      touchSwipeRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchSwipeRef.current || safeItems.length <= 1 || zoom > 1) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - touchSwipeRef.current.x;
    const dy = touch.clientY - touchSwipeRef.current.y;
    touchSwipeRef.current = null;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) {
        setActiveIndex((prev) => (prev + 1) % safeItems.length);
      } else {
        setActiveIndex((prev) => (prev - 1 + safeItems.length) % safeItems.length);
      }
    }
  };

  const modalContent = (
    <div
      ref={containerRef}
      className="fixed inset-0 z-[200] flex h-dvh w-screen flex-col overflow-hidden bg-[#0B0E14] text-white select-none"
      onClick={onClose}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* Top Studio Toolbar (auto-hidden in Cinema Mode) */}
      {!cinemaMode && (
        <header
          className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0B0E14] px-4 py-2.5 sm:px-6"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 font-mono text-[11px] text-rose-500 tabular-nums">
              {current.kind === 'video' ? (
                <Play className="h-3.5 w-3.5 fill-current shrink-0" />
              ) : current.kind === 'gif' ? (
                <Film className="h-3.5 w-3.5 shrink-0" />
              ) : current.kind === 'pdf' ? (
                <FileText className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <ImageIcon className="h-3.5 w-3.5 shrink-0" />
              )}
              <span className="font-bold uppercase tracking-wider whitespace-nowrap">
                {current.kind === 'video'
                  ? embedInfo
                    ? `Video ${embedInfo.provider}`
                    : 'Video Técnico'
                  : current.kind === 'gif'
                  ? 'Animación GIF'
                  : current.kind === 'pdf'
                  ? 'Documento PDF'
                  : current.isReferenceFallback
                  ? 'Vista de Referencia'
                  : 'Imagen Alta Definición'}
              </span>
              {safeItems.length > 1 && (
                <span className="text-slate-400 whitespace-nowrap">
                  · {activeIndex + 1} / {safeItems.length}
                </span>
              )}
            </div>
            <div className="flex items-baseline gap-2 truncate">
              <h3 className="truncate text-sm font-bold sm:text-base">{title}</h3>
              {(subtitle || current.subtitle) && (
                <span className="hidden md:inline truncate text-xs text-slate-400">
                  · {current.title !== title ? `${current.title} · ` : ''}
                  {current.subtitle || subtitle}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {/* Image / GIF Zoom & Fit Controls */}
            {isImageOrGif && (
              <>
                <div className="flex items-center rounded-lg border border-white/15 bg-[#182032] p-0.5">
                  <button
                    type="button"
                    onClick={() =>
                      setZoom((z) => {
                        const next = Math.max(0.5, +(z - 0.5).toFixed(2));
                        if (next <= 1) setPan({ x: 0, y: 0 });
                        return next;
                      })
                    }
                    className="rounded-md p-1.5 text-slate-200 hover:bg-white/10 transition cursor-pointer"
                    title="Alejar (-)"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={resetTransform}
                    className="px-2 font-mono text-[11px] font-bold text-white tabular-nums hover:text-rose-500 cursor-pointer whitespace-nowrap"
                    title="Restablecer vista (0)"
                  >
                    {Math.round(zoom * 100)}%
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(4, +(z + 0.5).toFixed(2)))}
                    className="rounded-md p-1.5 text-slate-200 hover:bg-white/10 transition cursor-pointer"
                    title="Acercar (+)"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setFitMode((m) => (m === 'contain' ? 'cover' : 'contain'))}
                  className={`hidden sm:inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                    fitMode === 'cover'
                      ? 'border-rose-500 bg-rose-500/20 text-white'
                      : 'border-white/15 bg-[#182032] text-slate-200 hover:border-white/30'
                  }`}
                  title="Alternar ajustar o rellenar pantalla"
                >
                  {fitMode === 'cover' ? 'Ajustar' : 'Llenar'}
                </button>
              </>
            )}

            {/* Rotate 90° for Images & Direct Videos */}
            {(isImageOrGif || isDirectVideo) && (
              <button
                type="button"
                onClick={() => setRotation((r) => (r + 90) % 360)}
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#182032] px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-white/30 hover:text-white transition cursor-pointer whitespace-nowrap"
                title="Rotar 90° (R)"
              >
                <RotateCw className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">{rotation > 0 ? `${rotation}°` : 'Rotar'}</span>
              </button>
            )}

            {/* Reset transforms if modified */}
            {(zoom !== 1 || rotation !== 0 || fitMode !== 'contain') && (
              <button
                type="button"
                onClick={resetTransform}
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#182032] px-2.5 py-1.5 text-xs font-semibold text-amber-300 hover:border-amber-400 transition cursor-pointer whitespace-nowrap"
                title="Restablecer (0)"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}

            {/* Cinema Mode (Hide UI for 100% view) */}
            <button
              type="button"
              onClick={() => setCinemaMode(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#182032] px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-rose-500 hover:text-white transition cursor-pointer whitespace-nowrap"
              title="Ocultar barras — Modo Cine (H)"
            >
              <EyeOff className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Modo Cine</span>
            </button>

            {/* Download / Open External */}
            {!current.isReferenceFallback && (
              <a
                href={current.url}
                download={current.title || 'recurso'}
                target={isExternalHttp ? '_blank' : undefined}
                rel={isExternalHttp ? 'noreferrer' : undefined}
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#182032] px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-white/30 hover:text-white transition whitespace-nowrap"
                title="Descargar o abrir archivo"
              >
                {isExternalHttp ? (
                  <ExternalLink className="h-3.5 w-3.5" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
              </a>
            )}

            {/* Native Browser Fullscreen */}
            <button
              type="button"
              onClick={handleToggleNativeFullscreen}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                isNativeFullscreen
                  ? 'border-rose-500 bg-rose-500 text-white'
                  : 'border-white/20 bg-white/10 text-white hover:border-rose-500 hover:bg-rose-500'
              }`}
              title={isNativeFullscreen ? 'Salir de pantalla completa (F)' : 'Pantalla completa del monitor (F)'}
            >
              {isNativeFullscreen ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Salir</span>
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Pantalla Completa</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-white/15 bg-[#182032] p-1.5 text-white hover:border-rose-500 hover:bg-rose-500 transition cursor-pointer"
              title="Cerrar (Esc)"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>
      )}

      {/* Cinema Mode Floating Minimal Exit Controls */}
      {cinemaMode && (
        <div
          className="fixed right-4 top-4 z-30 flex items-center gap-2 opacity-65 hover:opacity-100 transition-opacity"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => setCinemaMode(false)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-black/80 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md hover:border-rose-500 hover:bg-rose-500 transition cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5" />
            Mostrar controles
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/20 bg-black/80 p-1.5 text-white backdrop-blur-md hover:bg-rose-500 transition cursor-pointer"
            title="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Main Viewport Stage */}
      <div
        className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-[#0B0E14]"
        onClick={(e) => e.stopPropagation()}
        onWheel={handleWheelZoom}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Previous Arrow */}
        {safeItems.length > 1 && (
          <button
            type="button"
            onClick={() => setActiveIndex((prev) => (prev - 1 + safeItems.length) % safeItems.length)}
            className={`absolute left-3 sm:left-5 z-20 rounded-full border border-white/20 bg-black/75 p-3 text-white shadow-xl backdrop-blur-sm hover:border-rose-500 hover:bg-rose-500 transition cursor-pointer ${
              cinemaMode ? 'opacity-40 hover:opacity-100' : ''
            }`}
            title="Anterior (←)"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}

        {/* Stage Content */}
        {mediaLoadError ? (
          <div className="mx-4 flex max-w-md flex-col items-center gap-3 rounded-2xl border border-white/15 bg-[#121722] p-6 text-center">
            <ImageIcon className="h-10 w-10 text-slate-400" />
            <p className="text-sm font-bold text-white">No se pudo cargar este recurso en línea</p>
            <p className="text-xs text-slate-400 break-all">{current.title}</p>
            {isExternalHttp && (
              <a
                href={current.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500 px-4 py-2 text-xs font-bold text-white hover:bg-rose-600"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Abrir enlace externo
              </a>
            )}
          </div>
        ) : isPdf ? (
          <div className="h-full w-full p-2 sm:p-4">
            <iframe
              key={current.url}
              src={current.url}
              title={current.title || title}
              className="h-full w-full rounded-xl border border-white/15 bg-white"
            />
          </div>
        ) : embedInfo ? (
          <div className="flex h-full w-full items-center justify-center p-2 sm:p-6">
            <iframe
              key={embedInfo.embedUrl}
              src={embedInfo.embedUrl}
              title={current.title || title}
              allow="autoplay; fullscreen; picture-in-picture"
              allowFullScreen
              className="aspect-video w-full max-w-[96vw] max-h-full rounded-xl border border-white/15 bg-black shadow-2xl"
            />
          </div>
        ) : isDirectVideo ? (
          <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden p-2 sm:p-4">
            <video
              ref={videoRef}
              key={current.url}
              src={current.url}
              autoPlay
              playsInline
              loop={isLooping}
              muted={isMuted}
              onClick={togglePlayPause}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onTimeUpdate={(e) => setVideoTime(e.currentTarget.currentTime)}
              onLoadedMetadata={(e) => {
                setVideoDuration(e.currentTarget.duration || 0);
                e.currentTarget.playbackRate = playbackRate;
              }}
              onError={() => setMediaLoadError(true)}
              style={{
                transform: `rotate(${rotation}deg)`,
              }}
              className="max-h-full max-w-full w-full h-full object-contain transition-transform duration-200 cursor-pointer"
            />
          </div>
        ) : (
          <div
            onMouseDown={handleMouseDown}
            onDoubleClick={() => {
              if (zoom > 1) {
                resetTransform();
              } else {
                setZoom(2);
              }
            }}
            className={`flex h-full w-full justify-center overflow-hidden px-1 pt-1 pb-2 sm:px-3 sm:pt-2 sm:pb-3 ${
              zoom > 1 || fitMode === 'cover' ? 'items-center' : 'items-start'
            } ${zoom > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in'}`}
          >
            <img
              key={current.url}
              src={current.url}
              alt={current.title || title}
              referrerPolicy="no-referrer"
              draggable={false}
              onError={() => setMediaLoadError(true)}
              style={{
                transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom}) rotate(${rotation}deg)`,
              }}
              className={`max-h-full max-w-full transition-transform duration-150 ${
                fitMode === 'cover' ? 'h-full w-full object-cover' : 'h-auto w-auto object-contain'
              }`}
            />
          </div>
        )}

        {/* Next Arrow */}
        {safeItems.length > 1 && (
          <button
            type="button"
            onClick={() => setActiveIndex((prev) => (prev + 1) % safeItems.length)}
            className={`absolute right-3 sm:right-5 z-20 rounded-full border border-white/20 bg-black/75 p-3 text-white shadow-xl backdrop-blur-sm hover:border-rose-500 hover:bg-rose-500 transition cursor-pointer ${
              cinemaMode ? 'opacity-40 hover:opacity-100' : ''
            }`}
            title="Siguiente (→)"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Pro Video Biomechanics Transport Bar (for direct videos when not in Cinema Mode) */}
      {isDirectVideo && !cinemaMode && !mediaLoadError && (
        <div
          className="border-t border-white/10 bg-[#0B0E14] px-4 py-2.5 sm:px-6"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Scrubber Bar */}
          <div className="mb-2 flex items-center gap-3">
            <span className="font-mono text-[11px] font-bold text-slate-300 tabular-nums w-11">
              {formatVideoTime(videoTime)}
            </span>
            <input
              type="range"
              min={0}
              max={videoDuration || 100}
              step={0.05}
              value={Math.min(videoTime, videoDuration || 100)}
              onChange={(e) => {
                const t = Number(e.target.value);
                if (videoRef.current) videoRef.current.currentTime = t;
                setVideoTime(t);
              }}
              className="h-1.5 flex-1 cursor-pointer accent-rose-500"
            />
            <span className="font-mono text-[11px] text-slate-400 tabular-nums w-11 text-right">
              {formatVideoTime(videoDuration)}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Playback & Frame Step Controls */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={togglePlayPause}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-600 transition cursor-pointer"
                title="Reproducir / Pausar (Espacio)"
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
                <span>{isPlaying ? 'Pausar' : 'Reproducir'}</span>
              </button>

              <button
                type="button"
                onClick={() => seekBy(-5)}
                className="rounded-lg border border-white/15 bg-[#182032] p-1.5 text-slate-200 hover:border-white/30 cursor-pointer"
                title="Retroceder 5s (J)"
              >
                <SkipBack className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => stepFrame(-1)}
                className="rounded-lg border border-white/15 bg-[#182032] p-1.5 text-slate-200 hover:border-white/30 cursor-pointer"
                title="Cuadro anterior"
              >
                <StepBack className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => stepFrame(1)}
                className="rounded-lg border border-white/15 bg-[#182032] p-1.5 text-slate-200 hover:border-white/30 cursor-pointer"
                title="Cuadro siguiente"
              >
                <StepForward className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => seekBy(5)}
                className="rounded-lg border border-white/15 bg-[#182032] p-1.5 text-slate-200 hover:border-white/30 cursor-pointer"
                title="Adelantar 5s (L)"
              >
                <SkipForward className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setIsMuted((m) => !m)}
                className="rounded-lg border border-white/15 bg-[#182032] p-1.5 text-slate-200 hover:border-white/30 cursor-pointer"
                title="Silenciar / Sonido (M)"
              >
                {isMuted ? <VolumeX className="h-3.5 w-3.5 text-rose-400" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>

              <button
                type="button"
                onClick={() => setIsLooping((l) => !l)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                  isLooping
                    ? 'border-rose-500 bg-rose-500/20 text-white'
                    : 'border-white/15 bg-[#182032] text-slate-300'
                }`}
                title="Repetir en bucle"
              >
                <Repeat className="h-3 w-3" />
                <span className="hidden sm:inline">Bucle</span>
              </button>
            </div>

            {/* Slow Motion & Speed Selector */}
            <div className="flex items-center gap-1 rounded-lg border border-white/15 bg-[#182032] p-0.5">
              <span className="hidden sm:inline px-2 font-mono text-[10px] font-semibold text-slate-400">
                Velocidad
              </span>
              {SPEED_OPTIONS.map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => setPlaybackRate(rate)}
                  className={`rounded-md px-2 py-1 font-mono text-[11px] font-bold tabular-nums transition cursor-pointer ${
                    playbackRate === rate
                      ? 'bg-rose-500 text-white'
                      : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {rate}x
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Bottom Thumbnail Strip + Subtle Keyboard Shortcut Hint */}
      {!cinemaMode && (
        <div
          className="flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-white/10 bg-[#0B0E14] px-4 py-2"
          onClick={(e) => e.stopPropagation()}
        >
          {safeItems.length > 1 ? (
            <div className="flex items-center gap-2 overflow-x-auto py-0.5 max-w-full">
              {safeItems.map((it, idx) => {
                const itEmbed = it.kind === 'video' ? getEmbedVideoInfo(it.url) : null;
                return (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className={`relative h-12 w-18 shrink-0 overflow-hidden rounded-lg border-2 transition cursor-pointer ${
                      idx === activeIndex
                        ? 'border-rose-500 ring-2 ring-rose-500/40'
                        : 'border-white/15 opacity-60 hover:opacity-100'
                    }`}
                    title={it.title}
                  >
                    {it.kind === 'video' ? (
                      itEmbed?.thumbnailUrl ? (
                        <div className="relative h-full w-full">
                          <img src={itEmbed.thumbnailUrl} alt={it.title} className="h-full w-full object-cover" />
                          <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-white">
                            <Play className="h-4 w-4 fill-current" />
                          </span>
                        </div>
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-slate-900 text-rose-400">
                          <Play className="h-4 w-4 fill-current" />
                        </div>
                      )
                    ) : it.kind === 'pdf' ? (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-slate-900 text-amber-400">
                        <FileText className="h-4 w-4" />
                        <span className="text-[8px] font-bold">PDF</span>
                      </div>
                    ) : (
                      <img src={it.url} alt={it.title} className="h-full w-full object-cover" />
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <span className="text-[11px] text-slate-400 truncate">
              {isImageOrGif
                ? 'Doble clic o rueda del mouse para zoom · Arrastra para mover'
                : isDirectVideo
                ? 'Usa 0.25x / 0.5x o cuadro a cuadro para análisis técnico'
                : current.title}
            </span>
          )}

          <span className="hidden lg:inline font-mono text-[10px] text-slate-400 whitespace-nowrap shrink-0">
            Esc Cerrar · H Modo Cine · F Pantalla Completa · R Rotar
          </span>
        </div>
      )}
    </div>
  );

  return createPortal(modalContent, document.body);
};
