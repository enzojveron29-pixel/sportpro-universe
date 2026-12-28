import React, { useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  ImagePlus,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { FeedAudienceSegment, FeedStory } from '../../../types/sportpro';
import {
  FEED_SEGMENTS,
  STORY_GRADIENTS,
  canStaffPublishOfficial,
  formatRelativeFeedTime,
  uploadFeedFileWithProgress,
} from '../../../lib/feedService';

interface NoticiasStoriesBarProps {
  stories: FeedStory[];
  currentUserId: string;
  currentUserName: string;
  currentUserRole: string;
  currentUserAvatar?: string;
  institutionId: string;
  isDark: boolean;
  onCreateStory: (storyPayload: Partial<FeedStory>) => Promise<void>;
  onInteractStory: (storyId: string, action: 'view' | 'react') => void;
  onDeleteStory: (storyId: string) => void;
}

export const NoticiasStoriesBar: React.FC<NoticiasStoriesBarProps> = ({
  stories,
  currentUserId,
  currentUserName,
  currentUserRole,
  currentUserAvatar,
  institutionId,
  isDark,
  onCreateStory,
  onInteractStory,
  onDeleteStory,
}) => {
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  // Story creator form state
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [gradientClass, setGradientClass] = useState(STORY_GRADIENTS[0]);
  const [segment, setSegment] = useState<FeedAudienceSegment>('Todos');
  const [mediaUrl, setMediaUrl] = useState<string | undefined>(undefined);
  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cancelUploadRef = useRef<(() => void) | null>(null);
  const stripRef = useRef<HTMLDivElement>(null);

  const activeStory = viewerIndex !== null ? stories[viewerIndex] ?? null : null;

  const openStory = (index: number) => {
    const s = stories[index];
    if (!s) return;
    setViewerIndex(index);
    if (!s.viewedByUids.includes(currentUserId)) {
      onInteractStory(s.id, 'view');
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploadPct(1);
    const ctrl = uploadFeedFileWithProgress(institutionId, file, (pct) => setUploadPct(pct));
    cancelUploadRef.current = ctrl.cancel;
    try {
      const uploaded = await ctrl.promise;
      if (uploaded.kind !== 'image') {
        setUploadError('Las historias solo admiten imágenes (JPG, PNG, WEBP, GIF).');
      } else {
        setMediaUrl(uploaded.url);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Error subiendo imagen.');
    } finally {
      setUploadPct(null);
      cancelUploadRef.current = null;
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmitStory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !mediaUrl) return;
    setSubmitting(true);
    try {
      await onCreateStory({
        institutionId,
        authorUid: currentUserId,
        authorName: currentUserName,
        authorRole: currentUserRole,
        authorAvatarUrl: currentUserAvatar,
        title: title.trim() || 'Momento del Club',
        caption: caption.trim() || undefined,
        mediaUrl,
        mediaKind: mediaUrl ? 'image' : 'text',
        gradientClass,
        audienceSegment: segment,
      });
      setTitle('');
      setCaption('');
      setMediaUrl(undefined);
      setCreateOpen(false);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'No se pudo crear la historia.');
    } finally {
      setSubmitting(false);
    }
  };

  const cardSurface = isDark
    ? 'sp-neon-card text-slate-100'
    : 'rounded-2xl border bg-white border-slate-200/80 shadow-[var(--sp-card-shadow)]';

  return (
    <>
      <div className="relative group">
        <div
          ref={stripRef}
          className="flex items-stretch gap-2.5 overflow-x-auto pb-1 scrollbar-thin"
        >
          {/* Facebook "+ Create Story" Card */}
          <button
            type="button"
            onClick={() => {
              setUploadError(null);
              setCreateOpen(true);
            }}
            style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
            className={`relative w-28 sm:w-32 h-48 overflow-hidden shrink-0 flex flex-col cursor-pointer transition-transform duration-150 hover:scale-[1.015] ${cardSurface}`}
          >
            <div className="h-[68%] w-full bg-gradient-to-br from-[#1877F2]/20 via-sky-500/15 to-indigo-600/25 flex items-center justify-center overflow-hidden">
              {currentUserAvatar ? (
                <img
                  src={currentUserAvatar}
                  alt={currentUserName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="w-12 h-12 rounded-full bg-[#1877F2] text-white font-bold text-lg flex items-center justify-center">
                  {currentUserName.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div className="relative flex-1 flex flex-col items-center justify-end pb-2.5 px-2">
              <span className="absolute -top-4 w-8 h-8 rounded-full bg-[#1877F2] text-white border-4 border-white dark:border-[#121722] flex items-center justify-center shadow-sm">
                <Plus className="w-4 h-4 stroke-[2.5]" />
              </span>
              <span className="text-[11px] font-semibold text-center leading-tight">
                Crear historia
              </span>
            </div>
          </button>

          {/* Active Stories */}
          {stories.map((story, idx) => {
            const viewed = story.viewedByUids.includes(currentUserId);
            return (
              <button
                key={story.id}
                type="button"
                onClick={() => openStory(idx)}
                style={{ '--neon-accent': viewed ? '#64748B' : '#C83246' } as React.CSSProperties}
                className={`relative w-28 sm:w-32 h-48 overflow-hidden shrink-0 text-left cursor-pointer group/story transition-transform duration-150 hover:scale-[1.015] ${
                  isDark ? 'sp-neon-card' : 'rounded-2xl border border-slate-200'
                }`}
              >
                {story.mediaUrl ? (
                  <img
                    src={story.mediaUrl}
                    alt={story.title}
                    className="absolute inset-0 w-full h-full object-cover group-hover/story:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className={`absolute inset-0 bg-gradient-to-br ${story.gradientClass}`} />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/25" />

                {/* Author Ring */}
                <div
                  className={`absolute top-2.5 left-2.5 w-8 h-8 rounded-full p-0.5 ${
                    viewed ? 'bg-white/40' : 'bg-[#1877F2]'
                  }`}
                >
                  <div className="w-full h-full rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center overflow-hidden">
                    {story.authorAvatarUrl ? (
                      <img
                        src={story.authorAvatarUrl}
                        alt={story.authorName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      story.authorName.charAt(0).toUpperCase()
                    )}
                  </div>
                </div>

                {/* Text overlay for text-only stories */}
                {!story.mediaUrl && (
                  <div className="absolute inset-x-2.5 top-12 bottom-10 flex items-center">
                    <p className="text-[11px] font-semibold text-white line-clamp-4 leading-snug drop-shadow">
                      {story.caption || story.title}
                    </p>
                  </div>
                )}

                <div className="absolute inset-x-2.5 bottom-2.5">
                  <p className="text-[11px] font-semibold text-white truncate leading-tight">
                    {story.authorName}
                  </p>
                  <p className="text-[10px] text-white/80 truncate">{story.title}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Scroll Controls on Desktop */}
        {stories.length > 3 && (
          <button
            type="button"
            onClick={() => stripRef.current?.scrollBy({ left: 260, behavior: 'smooth' })}
            aria-label="Desplazar historias"
            className="hidden sm:flex absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white dark:bg-[#182032] border border-slate-200/80 dark:border-white/[0.12] shadow-md items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/10 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Create Story Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className={`w-full max-w-md rounded-2xl border p-5 space-y-4 ${
              isDark ? 'bg-[#121722] border-white/[0.12] text-slate-100' : 'bg-white border-slate-200/80 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#1877F2]" />
                <span>Crear Historia (24 hs)</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  cancelUploadRef.current?.();
                  setCreateOpen(false);
                }}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitStory} className="space-y-3.5">
              {/* Live Story Preview */}
              <div className="relative h-52 w-full rounded-xl overflow-hidden border border-slate-200 dark:border-white/10 flex items-center justify-center p-5 text-center">
                {mediaUrl ? (
                  <img src={mediaUrl} alt="Vista previa" className="absolute inset-0 w-full h-full object-cover" />
                ) : (
                  <div className={`absolute inset-0 bg-gradient-to-br ${gradientClass}`} />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/20" />
                <div className="relative z-10 text-white space-y-1.5">
                  <p className="text-base font-bold leading-snug drop-shadow">
                    {title.trim() || 'Título de tu historia'}
                  </p>
                  {caption.trim() && (
                    <p className="text-xs text-white/90 line-clamp-3 drop-shadow">{caption}</p>
                  )}
                </div>
                {mediaUrl && (
                  <button
                    type="button"
                    onClick={() => setMediaUrl(undefined)}
                    className="absolute top-2.5 right-2.5 z-10 px-2.5 py-1 rounded-lg bg-black/60 text-white text-[11px] font-semibold hover:bg-black/80 cursor-pointer"
                  >
                    Quitar foto
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={100}
                  placeholder="Título corto (ej: Entrenamiento en Cancha 1)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0E14] text-xs outline-none focus:ring-2 focus:ring-[#1877F2]/40"
                />
                <textarea
                  rows={2}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  maxLength={240}
                  placeholder="Mensaje breve para el club..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0E14] text-xs outline-none focus:ring-2 focus:ring-[#1877F2]/40 resize-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {STORY_GRADIENTS.map((grad) => (
                    <button
                      key={grad}
                      type="button"
                      onClick={() => setGradientClass(grad)}
                      aria-label="Cambiar color de fondo"
                      className={`w-6 h-6 rounded-full bg-gradient-to-br ${grad} cursor-pointer ${
                        gradientClass === grad ? 'ring-2 ring-offset-2 ring-[#1877F2]' : 'opacity-75 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={segment}
                    onChange={(e) => setSegment(e.target.value as FeedAudienceSegment)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0E14] text-xs outline-none"
                  >
                    {FEED_SEGMENTS.map((seg) => (
                      <option key={seg} value={seg}>
                        {seg}
                      </option>
                    ))}
                  </select>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadPct !== null}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
                  >
                    {uploadPct !== null ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1877F2]" />
                        <span>{uploadPct}%</span>
                      </>
                    ) : (
                      <>
                        <ImagePlus className="w-3.5 h-3.5 text-emerald-500" />
                        <span>Foto</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {uploadError && <p className="text-xs text-rose-500 font-medium">{uploadError}</p>}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting || uploadPct !== null || (!title.trim() && !mediaUrl)}
                  className="px-4 py-2 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                >
                  {submitting ? 'Publicando...' : 'Compartir Historia'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Fullscreen Story Viewer */}
      {activeStory && viewerIndex !== null && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative w-full max-w-sm h-[82vh] max-h-[680px] rounded-2xl overflow-hidden shadow-2xl border border-white/15 bg-slate-950 flex flex-col justify-between">
            {activeStory.mediaUrl ? (
              <img
                src={activeStory.mediaUrl}
                alt={activeStory.title}
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <div className={`absolute inset-0 bg-gradient-to-br ${activeStory.gradientClass}`} />
            )}
            <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-transparent to-black/80" />

            {/* Top Progress Segments & Author Info */}
            <div className="relative z-10 p-4 space-y-3">
              <div className="flex gap-1">
                {stories.map((s, idx) => (
                  <div key={s.id} className="h-1 flex-1 rounded-full bg-white/30 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        idx <= viewerIndex ? 'bg-white w-full' : 'w-0'
                      }`}
                    />
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between gap-2 text-white">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-[#1877F2] flex items-center justify-center font-bold text-sm shrink-0 overflow-hidden">
                    {activeStory.authorAvatarUrl ? (
                      <img
                        src={activeStory.authorAvatarUrl}
                        alt={activeStory.authorName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      activeStory.authorName.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{activeStory.authorName}</p>
                    <p className="text-[11px] text-white/75 truncate">
                      {activeStory.authorRole} · {formatRelativeFeedTime(activeStory.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  {(activeStory.authorUid === currentUserId || canStaffPublishOfficial(currentUserRole)) && (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteStory(activeStory.id);
                        setViewerIndex(null);
                      }}
                      title="Eliminar historia"
                      className="p-2 rounded-full hover:bg-white/15 text-white/80 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setViewerIndex(null)}
                    className="p-2 rounded-full hover:bg-white/15 text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Center Caption (if text card) */}
            {!activeStory.mediaUrl && (
              <div className="relative z-10 px-6 text-center text-white space-y-2">
                <h4 className="text-xl font-bold leading-snug drop-shadow">{activeStory.title}</h4>
                {activeStory.caption && (
                  <p className="text-sm text-white/90 leading-relaxed drop-shadow">{activeStory.caption}</p>
                )}
              </div>
            )}

            {/* Bottom Controls */}
            <div className="relative z-10 p-4 space-y-3 text-white">
              {activeStory.mediaUrl && (
                <div>
                  <h4 className="text-sm font-bold">{activeStory.title}</h4>
                  {activeStory.caption && (
                    <p className="text-xs text-white/85 mt-0.5">{activeStory.caption}</p>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-white/15">
                <span className="text-[11px] text-white/75">
                  {activeStory.viewedByUids.length} vistas · {activeStory.audienceSegment}
                </span>

                <button
                  type="button"
                  onClick={() => onInteractStory(activeStory.id, 'react')}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition ${
                    activeStory.reactedByUids.includes(currentUserId)
                      ? 'bg-rose-500 text-white'
                      : 'bg-white/15 hover:bg-white/25 text-white'
                  }`}
                >
                  <Heart className="w-3.5 h-3.5 fill-current" />
                  <span>{activeStory.reactedByUids.length}</span>
                </button>
              </div>
            </div>

            {/* Prev / Next Navigation Buttons */}
            {viewerIndex > 0 && (
              <button
                type="button"
                onClick={() => openStory(viewerIndex - 1)}
                aria-label="Historia anterior"
                className="absolute left-2 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/50 hover:bg-black/70 text-white flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}
            {viewerIndex < stories.length - 1 && (
              <button
                type="button"
                onClick={() => openStory(viewerIndex + 1)}
                aria-label="Siguiente historia"
                className="absolute right-2 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/50 hover:bg-black/70 text-white flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
};
