import React, { useRef, useState } from 'react';
import { Film, Maximize2, Play } from 'lucide-react';
import { PlanningMediaAsset } from '../../../lib/planningMedia';
import { ExerciseCatalogItem } from '../../../lib/planningUtils';
import { getEmbedVideoInfo, resolveExerciseMediaSummary } from './exerciseMediaHelper';

interface ExerciseMediaThumbProps {
  exercise: ExerciseCatalogItem;
  mediaAssets?: PlanningMediaAsset[];
  resolvedUrls?: Record<string, string>;
  variant: 'card' | 'grid' | 'list';
  isDark: boolean;
  onExpandMedia: () => void;
  onOpenDetail?: () => void;
  topLeftSlot?: React.ReactNode;
  topRightSlot?: React.ReactNode;
  bottomBadgeText?: string;
}

export const ExerciseMediaHeader: React.FC<ExerciseMediaThumbProps> = ({
  exercise,
  mediaAssets = [],
  resolvedUrls = {},
  variant,
  isDark,
  onExpandMedia,
  topLeftSlot,
  topRightSlot,
  bottomBadgeText,
}) => {
  const summary = resolveExerciseMediaSummary(exercise, mediaAssets, resolvedUrls);
  const activeVisual = summary.primaryPreview || summary.referenceFallback;
  const embedInfo = activeVisual.kind === 'video' ? getEmbedVideoInfo(activeVisual.url) : null;
  const isDirectVideo = activeVisual.kind === 'video' && !embedInfo;
  const isVideo = activeVisual.kind === 'video';
  const isGif = activeVisual.kind === 'gif';
  const isRef = Boolean(activeVisual.isReferenceFallback);

  const [imgFallback, setImgFallback] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const hoverVideoRef = useRef<HTMLVideoElement | null>(null);

  const resolvedImgSrc = imgFallback
    ? summary.referenceFallback.url
    : embedInfo?.thumbnailUrl || (isVideo ? summary.referenceFallback.url : activeVisual.url);

  const handleMouseEnter = () => {
    setIsHovered(true);
    if (isDirectVideo && hoverVideoRef.current) {
      hoverVideoRef.current.play().catch(() => undefined);
    }
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    if (isDirectVideo && hoverVideoRef.current) {
      hoverVideoRef.current.pause();
      hoverVideoRef.current.currentTime = 0;
    }
  };

  if (variant === 'list') {
    return (
      <div
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border border-slate-700/40 bg-[#0B0E14] group/media"
      >
        <button
          type="button"
          onClick={onExpandMedia}
          className="relative block h-full w-full cursor-pointer"
          title="Ver imagen o video en pantalla grande"
        >
          {isDirectVideo ? (
            <video
              ref={hoverVideoRef}
              src={activeVisual.url}
              muted
              loop
              playsInline
              preload="metadata"
              className="h-full w-full object-cover"
            />
          ) : (
            <img
              src={resolvedImgSrc}
              alt={exercise.name}
              referrerPolicy="no-referrer"
              onError={() => {
                if (!imgFallback) setImgFallback(true);
              }}
              className="h-full w-full object-cover transition-transform duration-300 group-hover/media:scale-105"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
          {isVideo ? (
            <span className="absolute left-1.5 bottom-1 inline-flex items-center gap-0.5 rounded bg-rose-600/95 px-1.5 py-0.5 font-mono text-[8px] font-bold text-white">
              <Play className="h-2.5 w-2.5 fill-current" /> VID
            </span>
          ) : isGif ? (
            <span className="absolute left-1.5 bottom-1 inline-flex items-center gap-0.5 rounded bg-fuchsia-600/95 px-1.5 py-0.5 font-mono text-[8px] font-bold text-white">
              <Film className="h-2.5 w-2.5" /> GIF
            </span>
          ) : null}
          <span className="absolute right-1 top-1 rounded-md bg-black/75 p-1 text-white opacity-90 group-hover/media:bg-rose-500 group-hover/media:opacity-100 transition">
            <Maximize2 className="h-3 w-3" />
          </span>
        </button>
      </div>
    );
  }

  const heightCls = variant === 'grid' ? 'h-32' : 'h-40';

  return (
    <div
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`relative ${heightCls} w-full overflow-hidden border-b ${
        isDark ? 'border-slate-800 bg-[#0B0E14]' : 'border-slate-200 bg-slate-900'
      }`}
    >
      <button
        type="button"
        onClick={onExpandMedia}
        className="relative block h-full w-full text-left cursor-pointer group/media"
        title="Abrir multimedia en pantalla grande"
      >
        {isDirectVideo ? (
          <video
            ref={hoverVideoRef}
            src={activeVisual.url}
            muted
            loop
            playsInline
            preload="metadata"
            className="h-full w-full object-cover"
          />
        ) : (
          <img
            src={resolvedImgSrc}
            alt={exercise.name}
            referrerPolicy="no-referrer"
            onError={() => {
              if (!imgFallback) setImgFallback(true);
            }}
            className="h-full w-full object-cover transition-transform duration-300 group-hover/media:scale-105"
          />
        )}
        <div
          className={`absolute inset-0 ${
            isRef
              ? 'bg-gradient-to-t from-[#0B0E14]/95 via-[#0B0E14]/45 to-black/25'
              : 'bg-gradient-to-t from-black/85 via-black/20 to-black/20'
          }`}
        />

        {/* Video Play Indicator or Hover Fullscreen Affordance */}
        {isVideo ? (
          <span
            className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-rose-500/95 text-white shadow-xl ring-2 ring-white/40 transition-transform ${
              isHovered ? 'scale-110' : ''
            }`}
          >
            <Play className="h-4 w-4 fill-current ml-0.5" />
          </span>
        ) : (
          <span
            className={`pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 rounded-xl bg-black/75 px-3 py-1.5 text-[11px] font-bold text-white backdrop-blur-sm border border-white/20 transition-opacity ${
              isHovered ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <Maximize2 className="h-3.5 w-3.5 text-rose-500" />
            Pantalla grande
          </span>
        )}
      </button>

      {/* Top Left / Top Right Interactive Slots */}
      {topLeftSlot && <div className="absolute left-2.5 top-2.5 z-10">{topLeftSlot}</div>}

      <div className="absolute right-2.5 top-2.5 z-10 flex items-center gap-1.5">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onExpandMedia();
          }}
          className="inline-flex items-center gap-1 rounded-lg bg-black/70 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-sm hover:bg-rose-500 transition cursor-pointer whitespace-nowrap shrink-0"
          title="Ver en pantalla grande"
        >
          <Maximize2 className="h-3 w-3" />
          <span className={variant === 'card' ? 'inline' : 'hidden sm:inline'}>Pantalla grande</span>
        </button>
        {topRightSlot}
      </div>

      {/* Bottom Media & Code Telemetry Overlay */}
      <div className="pointer-events-none absolute inset-x-3 bottom-2 flex items-center justify-between gap-2 text-white">
        <span className="truncate font-mono text-[10px] font-bold tracking-wide text-white/95">
          {bottomBadgeText || `${exercise.code} · ${exercise.discipline}`}
        </span>
        <div className="flex items-center gap-1 shrink-0 font-mono text-[9px] font-bold">
          {summary.hasVideo && (
            <span className="rounded bg-rose-600/90 px-1.5 py-0.5 text-white">VIDEO</span>
          )}
          {summary.hasGif && (
            <span className="rounded bg-fuchsia-600/90 px-1.5 py-0.5 text-white">GIF</span>
          )}
          {summary.items.length > 1 && (
            <span className="rounded bg-black/65 px-1.5 py-0.5 text-white tabular-nums">
              {summary.items.length} media
            </span>
          )}
          {isRef && !summary.hasVideo && !summary.hasGif && (
            <span className="rounded bg-black/55 px-1.5 py-0.5 text-slate-200">REF</span>
          )}
        </div>
      </div>
    </div>
  );
};
