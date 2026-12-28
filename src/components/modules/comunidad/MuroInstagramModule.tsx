import React, { useMemo, useRef, useState } from 'react';
import {
  BadgeCheck,
  Bookmark,
  Camera,
  ChevronLeft,
  ChevronRight,
  Copy,
  Grid3X3,
  Heart,
  ImagePlus,
  LayoutList,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Pin,
  Plus,
  Search,
  Send,
  Share2,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  ComunidadStoreState,
  MURO_MEDIA_PRESETS,
  SocialPostRecord,
  SocialStoryRecord,
} from '../../../lib/comunidadUtils';
import {
  MediaAttachment,
  getEntityMedia,
  saveEntityMedia,
} from '../../../lib/mediaUtils';
import { MediaAttachmentUploader } from '../../MediaAttachmentUploader';
import { useSportPro } from '../../../context/SportProContext';

interface MuroInstagramModuleProps {
  store: ComunidadStoreState;
  updateStore: (updater: (prev: ComunidadStoreState) => ComunidadStoreState) => void;
  onSync: (title: string, subtitle: string, metric?: string) => void;
  onToast: (msg: string) => void;
  isDark: boolean;
}

const CATEGORIES: Array<'Todas' | SocialPostRecord['category']> = [
  'Todas',
  'Partido',
  'Entrenamiento',
  'Logro',
  'Institucional',
  'Comunidad',
];

const STORY_GRADIENTS = [
  'from-rose-600 via-amber-500 to-slate-900',
  'from-sky-600 via-indigo-700 to-slate-950',
  'from-emerald-600 via-teal-800 to-slate-950',
  'from-slate-700 via-slate-900 to-black',
];

const CURATED_GALLERY_CHOICES: { label: string; url: string }[] = [
  { label: 'Entrenamiento atardecer', url: MURO_MEDIA_PRESETS.trainingSunset },
  { label: 'Plantel en cancha', url: MURO_MEDIA_PRESETS.matchdayHuddle },
  { label: 'Campo de juego', url: MURO_MEDIA_PRESETS.trainingField },
  { label: 'Gimnasio & Lab', url: MURO_MEDIA_PRESETS.gymHero },
  { label: 'Campus central', url: MURO_MEDIA_PRESETS.academyCampus },
];

export const MuroInstagramModule: React.FC<MuroInstagramModuleProps> = ({
  store,
  updateStore,
  onSync,
  onToast,
  isDark,
}) => {
  const { activeInstitution, user } = useSportPro();

  const [viewMode, setViewMode] = useState<'feed' | 'grid' | 'saved'>('feed');
  const [categoryFilter, setCategoryFilter] = useState<'Todas' | SocialPostRecord['category']>('Todas');
  const [searchQuery, setSearchQuery] = useState('');

  // Composer modal state
  const [composerOpen, setComposerOpen] = useState(false);
  const [postCategory, setPostCategory] = useState<SocialPostRecord['category']>('Entrenamiento');
  const [postLocation, setPostLocation] = useState('Cancha 1 · Predio Central');
  const [postContent, setPostContent] = useState('');
  const [postMedia, setPostMedia] = useState<MediaAttachment[]>([]);
  const [selectedPresetUrls, setSelectedPresetUrls] = useState<string[]>([]);
  const [pinOnCreate, setPinOnCreate] = useState(false);

  // Story modals
  const [activeStoryIndex, setActiveStoryIndex] = useState<number | null>(null);
  const [storyComposerOpen, setStoryComposerOpen] = useState(false);
  const [storyCaption, setStoryCaption] = useState('');
  const [storyMediaUrl, setStoryMediaUrl] = useState<string>(MURO_MEDIA_PRESETS.trainingSunset);
  const [storyGradient, setStoryGradient] = useState(STORY_GRADIENTS[0]);

  // Post interactions
  const [carouselIdx, setCarouselIdx] = useState<Record<string, number>>({});
  const [heartFlashId, setHeartFlashId] = useState<string | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [expandedPostIds, setExpandedPostIds] = useState<Record<string, boolean>>({});
  const [modalPostId, setModalPostId] = useState<string | null>(null);

  const storiesRailRef = useRef<HTMLDivElement>(null);

  const surface = isDark
    ? 'sp-neon-card text-slate-100'
    : 'rounded-2xl border bg-white border-slate-200/80 text-slate-900 shadow-[var(--sp-card-shadow)]';
  const modalCard = isDark
    ? 'rounded-2xl bg-[#121722] border border-white/[0.10] text-slate-100 shadow-2xl'
    : 'rounded-2xl bg-white border border-slate-200 text-slate-900 shadow-2xl';
  const subtleSurface = isDark
    ? 'bg-[#0B0E14] border-white/[0.08]'
    : 'bg-slate-50 border-slate-200/80';
  const inputCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-100 placeholder-slate-500 focus:border-rose-500/50'
    : 'bg-slate-50 border-slate-200/80 text-slate-900 placeholder-slate-400 focus:border-rose-500/50';

  const currentUserName = user?.displayName || 'Club Oficial';
  const currentUserRole = user?.role || 'Staff';
  const currentHandle = currentUserName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.|\.$/g, '');

  const getPostMediaItems = (post: SocialPostRecord): Array<{ url: string; kind: 'image' | 'video'; alt: string }> => {
    const items: Array<{ url: string; kind: 'image' | 'video'; alt: string }> = [];
    const savedAttachments = getEntityMedia(post.id);
    for (const att of savedAttachments) {
      if (att.dataUrl) {
        items.push({
          url: att.dataUrl,
          kind: att.kind === 'video' ? 'video' : 'image',
          alt: att.name,
        });
      }
    }
    if (post.mediaUrls && post.mediaUrls.length > 0) {
      for (const url of post.mediaUrls) {
        if (!items.some((i) => i.url === url)) {
          items.push({ url, kind: 'image', alt: post.content.slice(0, 60) });
        }
      }
    }
    return items;
  };

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = store.posts.filter((p) => {
      if (viewMode === 'saved' && !p.savedByMe) return false;
      if (categoryFilter !== 'Todas' && p.category !== categoryFilter) return false;
      if (q) {
        const hay = `${p.author} ${p.authorRole} ${p.category} ${p.location || ''} ${p.content}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return [...list].sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }, [store.posts, viewMode, categoryFilter, searchQuery]);

  const savedCount = useMemo(() => store.posts.filter((p) => p.savedByMe).length, [store.posts]);
  const totalLikes = useMemo(() => store.posts.reduce((acc, p) => acc + p.likes, 0), [store.posts]);
  const activeModalPost = useMemo(
    () => (modalPostId ? store.posts.find((p) => p.id === modalPostId) ?? null : null),
    [modalPostId, store.posts]
  );

  const activeStory =
    activeStoryIndex !== null ? store.stories[activeStoryIndex] ?? null : null;

  const openStoryAt = (idx: number) => {
    const target = store.stories[idx];
    if (!target) return;
    setActiveStoryIndex(idx);
    if (!target.viewedByMe) {
      updateStore((prev) => ({
        ...prev,
        stories: prev.stories.map((s) =>
          s.id === target.id ? { ...s, viewedByMe: true } : s
        ),
      }));
    }
  };

  const toggleStoryLike = (storyId: string) => {
    updateStore((prev) => ({
      ...prev,
      stories: prev.stories.map((s) => {
        if (s.id !== storyId) return s;
        const nextLiked = !s.likedByMe;
        return {
          ...s,
          likedByMe: nextLiked,
          likes: Math.max(0, s.likes + (nextLiked ? 1 : -1)),
        };
      }),
    }));
  };

  const handleCreateStory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!storyCaption.trim() && !storyMediaUrl) return;
    const newStory: SocialStoryRecord = {
      id: `st_${Date.now()}`,
      author: currentUserName,
      authorRole: currentUserRole,
      handle: currentHandle || 'club.oficial',
      caption: storyCaption.trim() || 'Momento del club',
      mediaUrl: storyMediaUrl || undefined,
      accentGradient: storyGradient,
      createdAtLabel: 'Ahora',
      viewedByMe: false,
      likes: 1,
      likedByMe: true,
    };
    updateStore((prev) => ({
      ...prev,
      stories: [newStory, ...(prev.stories || [])],
    }));
    onSync('Historia en Muro', newStory.caption.slice(0, 60), 'Historia 24h');
    setStoryCaption('');
    setStoryComposerOpen(false);
    onToast('Historia publicada en el carrusel superior.');
  };

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!postContent.trim() && postMedia.length === 0 && selectedPresetUrls.length === 0) return;

    const newId = `post_${Date.now()}`;
    const newPost: SocialPostRecord = {
      id: newId,
      author: currentUserName,
      authorRole: currentUserRole,
      category: postCategory,
      location: postLocation.trim() || activeInstitution.name,
      mediaUrls: selectedPresetUrls.length > 0 ? selectedPresetUrls : undefined,
      content: postContent.trim() || 'Nuevo momento compartido en el muro del club.',
      dateISO: new Date().toISOString().slice(0, 10),
      pinned: pinOnCreate,
      likes: 1,
      likedByMe: true,
      celebrates: 0,
      celebratedByMe: false,
      savedByMe: false,
      comments: [],
    };

    if (postMedia.length > 0) {
      saveEntityMedia(newId, postMedia);
    }

    updateStore((prev) => ({ ...prev, posts: [newPost, ...prev.posts] }));
    onSync(`Muro (${postCategory})`, newPost.content.slice(0, 70), 'Publicado');
    setPostContent('');
    setPostMedia([]);
    setSelectedPresetUrls([]);
    setPinOnCreate(false);
    setComposerOpen(false);
    onToast('Publicación compartida en el muro.');
  };

  const toggleLike = (postId: string, onlyIfUnliked = false) => {
    updateStore((prev) => ({
      ...prev,
      posts: prev.posts.map((p) => {
        if (p.id !== postId) return p;
        if (onlyIfUnliked && p.likedByMe) return p;
        const nextLiked = !p.likedByMe;
        return {
          ...p,
          likedByMe: nextLiked,
          likes: Math.max(0, p.likes + (nextLiked ? 1 : -1)),
        };
      }),
    }));
  };

  const handleDoubleTapMedia = (postId: string) => {
    toggleLike(postId, true);
    setHeartFlashId(postId);
    window.setTimeout(() => {
      setHeartFlashId((curr) => (curr === postId ? null : curr));
    }, 680);
  };

  const toggleSave = (postId: string) => {
    let becameSaved = false;
    updateStore((prev) => ({
      ...prev,
      posts: prev.posts.map((p) => {
        if (p.id !== postId) return p;
        becameSaved = !p.savedByMe;
        return { ...p, savedByMe: !p.savedByMe };
      }),
    }));
    onToast(becameSaved ? 'Guardado en tu colección.' : 'Quitado de guardados.');
  };

  const togglePin = (postId: string) => {
    updateStore((prev) => ({
      ...prev,
      posts: prev.posts.map((p) => (p.id === postId ? { ...p, pinned: !p.pinned } : p)),
    }));
    setOpenMenuId(null);
  };

  const deletePost = (postId: string) => {
    updateStore((prev) => ({
      ...prev,
      posts: prev.posts.filter((p) => p.id !== postId),
    }));
    setOpenMenuId(null);
    if (modalPostId === postId) setModalPostId(null);
    onToast('Publicación eliminada del muro.');
  };

  const sharePost = async (post: SocialPostRecord) => {
    const text = `${post.author} (${activeInstitution.name}): ${post.content}`;
    try {
      await navigator.clipboard.writeText(text);
      onToast('Enlace y texto copiados al portapapeles.');
    } catch {
      onToast('Publicación lista para compartir.');
    }
  };

  const addComment = (postId: string) => {
    const text = (commentDrafts[postId] || '').trim();
    if (!text) return;
    updateStore((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id === postId
          ? {
              ...p,
              comments: [
                ...p.comments,
                {
                  id: `cm_${Date.now()}`,
                  author: currentUserName,
                  text,
                  timeLabel: 'Ahora',
                },
              ],
            }
          : p
      ),
    }));
    setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
  };

  const togglePresetSelection = (url: string) => {
    setSelectedPresetUrls((prev) =>
      prev.includes(url) ? prev.filter((u) => u !== url) : [...prev, url].slice(0, 4)
    );
  };

  const renderInstagramCard = (post: SocialPostRecord, inModal = false) => {
    const mediaList = getPostMediaItems(post);
    const activeSlide = Math.min(carouselIdx[post.id] || 0, Math.max(0, mediaList.length - 1));
    const currentMedia = mediaList[activeSlide];
    const isExpanded = Boolean(expandedPostIds[post.id]);
    const isLong = post.content.length > 150;
    const displayedText =
      isLong && !isExpanded ? `${post.content.slice(0, 140).trimEnd()}...` : post.content;

    return (
      <article
        key={post.id}
        style={
          inModal
            ? undefined
            : ({ '--neon-accent': post.pinned ? '#C68A32' : '#C83246' } as React.CSSProperties)
        }
        className={`overflow-hidden ${
          inModal
            ? isDark
              ? 'bg-[#121722] text-slate-100'
              : 'bg-white text-slate-900'
            : surface
        }`}
      >
        {/* Top Row: Avatar + Username + Location + Menu */}
        <div className="px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full p-[2px] bg-gradient-to-tr from-amber-500 via-rose-500 to-fuchsia-600 shrink-0">
              <div
                className={`w-full h-full rounded-full flex items-center justify-center text-xs font-bold ${
                  isDark ? 'bg-[#121722] text-white' : 'bg-white text-slate-900'
                }`}
              >
                {post.author.charAt(0).toUpperCase()}
              </div>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-sm">
                <span className="font-bold truncate">{post.author}</span>
                <BadgeCheck className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                {post.pinned && (
                  <span className="text-[11px] font-medium text-amber-500 whitespace-nowrap">
                    · Fijado
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {post.location ? (
                  <>
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span className="truncate">{post.location}</span>
                    <span aria-hidden="true">·</span>
                  </>
                ) : (
                  <>
                    <span>{post.authorRole}</span>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                <span>{post.category}</span>
              </div>
            </div>
          </div>

          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setOpenMenuId((curr) => (curr === post.id ? null : post.id))}
              aria-label="Opciones de publicación"
              className="w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-center text-slate-500 cursor-pointer"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            {openMenuId === post.id && (
              <>
                <div className="fixed inset-0 z-20" onClick={() => setOpenMenuId(null)} />
                <div
                  className={`absolute right-0 mt-1 w-48 rounded-xl border shadow-xl py-1.5 z-30 text-xs font-medium ${
                    isDark ? 'bg-[#182032] border-white/[0.12] text-slate-100' : 'bg-white border-slate-200/80 text-slate-800'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => togglePin(post.id)}
                    className="w-full px-3.5 py-2 text-left hover:bg-slate-100 dark:hover:bg-white/5 flex items-center gap-2 cursor-pointer"
                  >
                    <Pin className="w-3.5 h-3.5 text-amber-500" />
                    <span>{post.pinned ? 'Desfijar del perfil' : 'Fijar arriba'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      toggleSave(post.id);
                      setOpenMenuId(null);
                    }}
                    className="w-full px-3.5 py-2 text-left hover:bg-slate-100 dark:hover:bg-white/5 flex items-center gap-2 cursor-pointer"
                  >
                    <Bookmark className="w-3.5 h-3.5 text-sky-500" />
                    <span>{post.savedByMe ? 'Quitar de guardados' : 'Guardar publicación'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void sharePost(post);
                      setOpenMenuId(null);
                    }}
                    className="w-full px-3.5 py-2 text-left hover:bg-slate-100 dark:hover:bg-white/5 flex items-center gap-2 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar texto</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deletePost(post.id)}
                    className="w-full px-3.5 py-2 text-left hover:bg-rose-500/10 text-rose-500 flex items-center gap-2 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Eliminar</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Visual Media Stage (Square / 4:5 Instagram Canvas) */}
        {mediaList.length > 0 && currentMedia ? (
          <div
            className="relative w-full aspect-square bg-slate-950 select-none overflow-hidden group"
            onDoubleClick={() => handleDoubleTapMedia(post.id)}
          >
            {currentMedia.kind === 'video' ? (
              <video
                src={currentMedia.url}
                controls
                className="w-full h-full object-cover"
              />
            ) : (
              <img
                src={currentMedia.url}
                alt={currentMedia.alt}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            )}

            {/* Double-tap heart burst */}
            {heartFlashId === post.id && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/15">
                <Heart className="w-20 h-20 text-white fill-white drop-shadow-2xl scale-110 transition-transform duration-200" />
              </div>
            )}

            {/* Carousel Controls */}
            {mediaList.length > 1 && (
              <>
                <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/65 text-white text-[11px] font-mono tabular-nums">
                  {activeSlide + 1}/{mediaList.length}
                </span>
                {activeSlide > 0 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setCarouselIdx((prev) => ({ ...prev, [post.id]: activeSlide - 1 }));
                    }}
                    aria-label="Imagen anterior"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                )}
                {activeSlide < mediaList.length - 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setCarouselIdx((prev) => ({ ...prev, [post.id]: activeSlide + 1 }));
                    }}
                    aria-label="Siguiente imagen"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
                <div className="absolute bottom-3 inset-x-0 flex items-center justify-center gap-1.5">
                  {mediaList.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCarouselIdx((prev) => ({ ...prev, [post.id]: idx }));
                      }}
                      aria-label={`Ir a imagen ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        idx === activeSlide ? 'w-4 bg-white' : 'w-1.5 bg-white/50'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        ) : (
          /* Editorial Typographic Visual Fallback for text-only posts */
          <div
            onDoubleClick={() => handleDoubleTapMedia(post.id)}
            className="relative w-full aspect-[4/3] bg-gradient-to-br from-slate-900 via-[#151D2F] to-slate-950 p-8 flex flex-col justify-between text-white select-none"
          >
            <div className="flex items-center justify-between text-xs text-white/60">
              <span>{activeInstitution.name}</span>
              <span>{post.category}</span>
            </div>
            <p className="text-lg sm:text-xl font-display font-semibold leading-snug text-balance">
              “{post.content}”
            </p>
            <div className="text-xs text-white/70">
              {post.author} · {post.dateISO}
            </div>
            {heartFlashId === post.id && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <Heart className="w-20 h-20 text-rose-500 fill-rose-500 drop-shadow-2xl" />
              </div>
            )}
          </div>
        )}

        {/* Instagram Action Row */}
        <div className="px-4 pt-3 pb-2 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => toggleLike(post.id)}
              aria-label="Me gusta"
              className={`flex items-center gap-1.5 cursor-pointer transition-transform active:scale-90 ${
                post.likedByMe ? 'text-rose-500' : 'hover:opacity-70'
              }`}
            >
              <Heart className={`w-6 h-6 ${post.likedByMe ? 'fill-rose-500' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => {
                if (!inModal) setModalPostId(post.id);
              }}
              aria-label="Comentar"
              className="hover:opacity-70 cursor-pointer transition-opacity"
            >
              <MessageCircle className="w-6 h-6" />
            </button>

            <button
              type="button"
              onClick={() => void sharePost(post)}
              aria-label="Compartir"
              className="hover:opacity-70 cursor-pointer transition-opacity"
            >
              <Share2 className="w-5 h-5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => toggleSave(post.id)}
            aria-label={post.savedByMe ? 'Quitar de guardados' : 'Guardar'}
            className={`cursor-pointer transition-opacity ${
              post.savedByMe ? 'text-sky-500' : 'hover:opacity-70'
            }`}
          >
            <Bookmark className={`w-6 h-6 ${post.savedByMe ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Likes, Caption & Comments */}
        <div className="px-4 pb-3 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
            <span>{post.likes.toLocaleString('es-AR')} Me gusta</span>
            <span className="text-[11px] font-normal text-slate-500">{post.dateISO}</span>
          </div>

          <div className="text-sm leading-relaxed">
            <span className="font-bold mr-1.5">{post.author}</span>
            <span className={isDark ? 'text-slate-200' : 'text-slate-700'}>{displayedText}</span>
            {isLong && (
              <button
                type="button"
                onClick={() =>
                  setExpandedPostIds((prev) => ({ ...prev, [post.id]: !isExpanded }))
                }
                className="ml-1.5 text-xs font-semibold text-slate-500 hover:text-slate-300 cursor-pointer"
              >
                {isExpanded ? 'menos' : 'más'}
              </button>
            )}
          </div>

          {post.comments.length > 0 && (
            <div className="space-y-1.5 pt-0.5">
              {!inModal && post.comments.length > 2 && (
                <button
                  type="button"
                  onClick={() => setModalPostId(post.id)}
                  className="text-xs text-slate-500 hover:underline cursor-pointer"
                >
                  Ver los {post.comments.length} comentarios
                </button>
              )}
              {(inModal ? post.comments : post.comments.slice(-2)).map((c) => (
                <div key={c.id} className="text-xs leading-snug flex items-baseline justify-between gap-2">
                  <p className="min-w-0">
                    <span className="font-bold mr-1.5">{c.author}</span>
                    <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>{c.text}</span>
                  </p>
                  <span className="text-[10px] text-slate-500 shrink-0">{c.timeLabel}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Inline Instagram Comment Bar */}
        <div
          className={`px-4 py-2.5 border-t flex items-center gap-2 ${
            isDark ? 'border-white/[0.08]' : 'border-slate-200/80'
          }`}
        >
          <input
            type="text"
            value={commentDrafts[post.id] || ''}
            onChange={(e) => setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addComment(post.id);
              }
            }}
            placeholder="Agrega un comentario..."
            className="flex-1 bg-transparent text-xs outline-none placeholder-slate-500"
          />
          <button
            type="button"
            disabled={!(commentDrafts[post.id] || '').trim()}
            onClick={() => addComment(post.id)}
            className="text-xs font-bold text-sky-500 disabled:opacity-35 hover:text-sky-400 cursor-pointer shrink-0"
          >
            Publicar
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Instagram-Style Stories Strip */}
      <div style={{ '--neon-accent': '#735EC2' } as React.CSSProperties} className={`p-4 ${surface}`}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              Historias y Momentos
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{store.stories?.length || 0} activas hoy</span>
          </div>
          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Nueva Publicación</span>
          </button>
        </div>

        <div
          ref={storiesRailRef}
          className="flex items-start gap-4 overflow-x-auto pb-1"
        >
          {/* Add Story Ring */}
          <button
            type="button"
            onClick={() => setStoryComposerOpen(true)}
            className="flex flex-col items-center gap-1.5 w-[72px] shrink-0 cursor-pointer group"
          >
            <div className="relative w-16 h-16 rounded-full border-2 border-dashed border-slate-300 dark:border-white/25 flex items-center justify-center group-hover:border-rose-500 transition-colors">
              <div className="w-14 h-14 rounded-full bg-slate-100 dark:bg-white/5 flex items-center justify-center text-sm font-bold">
                {currentUserName.charAt(0).toUpperCase()}
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-sky-500 text-white border-2 border-white dark:border-[#121722] flex items-center justify-center">
                <Plus className="w-3.5 h-3.5" />
              </span>
            </div>
            <span className="text-[11px] font-medium text-center truncate w-full">
              Tu historia
            </span>
          </button>

          {/* Story Circles */}
          {(store.stories || []).map((story, idx) => (
            <button
              key={story.id}
              type="button"
              onClick={() => openStoryAt(idx)}
              className="flex flex-col items-center gap-1.5 w-[72px] shrink-0 cursor-pointer group"
            >
              <div
                className={`w-16 h-16 rounded-full p-[2.5px] transition-transform group-hover:scale-105 ${
                  story.viewedByMe
                    ? 'bg-slate-300 dark:bg-white/20'
                    : 'bg-gradient-to-tr from-amber-500 via-rose-500 to-fuchsia-600'
                }`}
              >
                <div
                  className={`w-full h-full rounded-full p-[2px] ${
                    isDark ? 'bg-[#121722]' : 'bg-white'
                  }`}
                >
                  {story.mediaUrl ? (
                    <img
                      src={story.mediaUrl}
                      alt={story.author}
                      referrerPolicy="no-referrer"
                      className="w-full h-full rounded-full object-cover"
                    />
                  ) : (
                    <div
                      className={`w-full h-full rounded-full bg-gradient-to-br ${story.accentGradient} flex items-center justify-center text-white text-sm font-bold`}
                    >
                      {story.author.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
              </div>
              <span className="text-[11px] font-medium text-center truncate w-full">
                {story.author}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Filter & Layout Mode Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                categoryFilter === cat
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                  : isDark
                  ? 'bg-white/5 text-slate-300 hover:bg-white/10'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar en el muro..."
              className={`pl-8 pr-3 py-1.5 rounded-lg border text-xs w-44 sm:w-52 outline-none ${inputCls}`}
            />
          </div>

          <div
            className={`flex items-center gap-1 p-1 rounded-lg border ${
              isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-100 border-slate-200/80'
            }`}
          >
            <button
              type="button"
              onClick={() => setViewMode('feed')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                viewMode === 'feed'
                  ? isDark
                    ? 'bg-[#182032] text-white'
                    : 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              <LayoutList className="w-3.5 h-3.5" />
              <span>Feed</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                viewMode === 'grid'
                  ? isDark
                    ? 'bg-[#182032] text-white'
                    : 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              <Grid3X3 className="w-3.5 h-3.5" />
              <span>Grilla</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('saved')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                viewMode === 'saved'
                  ? isDark
                    ? 'bg-[#182032] text-white'
                    : 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span className="tabular-nums">Guardados ({savedCount})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area: Feed / 3-Col Instagram Grid + Right Club Profile Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_310px] gap-6 items-start">
        <div className="min-w-0">
          {filteredPosts.length === 0 ? (
            <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`p-10 text-center space-y-3 ${surface}`}>
              <p className="text-sm font-bold">No hay publicaciones para mostrar</p>
              <p className="text-xs text-slate-500">
                {viewMode === 'saved'
                  ? 'Todavía no guardaste publicaciones con el ícono de marcador.'
                  : 'Cambiá el filtro de categoría o compartí la primera foto en el muro.'}
              </p>
              <button
                type="button"
                onClick={() => setComposerOpen(true)}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
              >
                Crear primera publicación
              </button>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 sm:gap-2">
              {filteredPosts.map((post) => {
                const media = getPostMediaItems(post);
                const cover = media[0];
                return (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => setModalPostId(post.id)}
                    className="relative aspect-square overflow-hidden rounded-lg bg-slate-900 group cursor-pointer text-left"
                  >
                    {cover ? (
                      cover.kind === 'video' ? (
                        <video
                          src={cover.url}
                          muted
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <img
                          src={cover.url}
                          alt={post.content.slice(0, 50)}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      )
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-slate-800 to-slate-950 p-4 flex items-end text-white">
                        <p className="text-xs font-semibold line-clamp-3">{post.content}</p>
                      </div>
                    )}

                    {media.length > 1 && (
                      <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-black/65 text-white text-[10px] font-mono tabular-nums">
                        1/{media.length}
                      </span>
                    )}

                    <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-5 text-white text-xs font-bold tabular-nums">
                      <span className="flex items-center gap-1.5">
                        <Heart className="w-4 h-4 fill-white" />
                        <span>{post.likes}</span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <MessageCircle className="w-4 h-4 fill-white" />
                        <span>{post.comments.length}</span>
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="max-w-[540px] mx-auto space-y-6">
              {filteredPosts.map((post) => renderInstagramCard(post, false))}
            </div>
          )}
        </div>

        {/* Right Instagram Profile & Activity Sidebar */}
        <aside className="space-y-4 lg:sticky lg:top-4 print:hidden">
          <div style={{ '--neon-accent': '#C83246' } as React.CSSProperties} className={`p-5 space-y-4 ${surface}`}>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full p-[2px] bg-gradient-to-tr from-amber-500 via-rose-500 to-fuchsia-600 shrink-0">
                <div
                  className={`w-full h-full rounded-full flex items-center justify-center font-bold text-base ${
                    isDark ? 'bg-[#121722] text-white' : 'bg-white text-slate-900'
                  }`}
                >
                  {activeInstitution.name.charAt(0).toUpperCase()}
                </div>
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold truncate flex items-center gap-1">
                  <span className="truncate">{activeInstitution.name}</span>
                  <BadgeCheck className="w-4 h-4 text-sky-500 shrink-0" />
                </p>
                <p className="text-xs text-slate-500 truncate">
                  @{currentHandle || 'club.oficial'} · {currentUserRole}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-200/80 dark:border-white/[0.08] text-center">
              <div>
                <p className="text-base font-bold font-mono tabular-nums">{store.posts.length}</p>
                <p className="text-[11px] text-slate-500">Publicaciones</p>
              </div>
              <div>
                <p className="text-base font-bold font-mono tabular-nums">{totalLikes}</p>
                <p className="text-[11px] text-slate-500">Me gusta</p>
              </div>
              <div>
                <p className="text-base font-bold font-mono tabular-nums">{savedCount}</p>
                <p className="text-[11px] text-slate-500">Guardados</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-90"
            >
              <Plus className="w-4 h-4" />
              <span>Compartir Foto o Momento</span>
            </button>
          </div>

          <div style={{ '--neon-accent': '#C68A32' } as React.CSSProperties} className={`p-5 space-y-3 ${surface}`}>
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold">Publicaciones Destacadas</h3>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className="text-xs font-semibold text-sky-500 hover:underline cursor-pointer"
              >
                Ver grilla
              </button>
            </div>
            <div className="space-y-2.5">
              {[...store.posts]
                .sort((a, b) => b.likes - a.likes)
                .slice(0, 3)
                .map((p) => {
                  const thumb = getPostMediaItems(p)[0];
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setModalPostId(p.id)}
                      className={`w-full p-2.5 rounded-xl border flex items-center gap-3 text-left cursor-pointer hover:opacity-90 ${subtleSurface}`}
                    >
                      <div className="w-11 h-11 rounded-lg overflow-hidden bg-slate-900 shrink-0">
                        {thumb && thumb.kind === 'image' ? (
                          <img
                            src={thumb.url}
                            alt={p.author}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-white text-xs font-bold">
                            {p.author.charAt(0)}
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold truncate">{p.author}</p>
                        <p className="text-[11px] text-slate-500 truncate">{p.content}</p>
                        <p className="text-[10px] text-rose-500 font-mono tabular-nums mt-0.5">
                          {p.likes} me gusta · {p.comments.length} comentarios
                        </p>
                      </div>
                    </button>
                  );
                })}
            </div>
          </div>
        </aside>
      </div>

      {/* Create Instagram Post Modal */}
      {composerOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className={`w-full max-w-lg p-5 space-y-4 max-h-[90vh] overflow-y-auto ${modalCard}`}>
            <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/[0.08] pb-3">
              <h2 className="text-sm font-bold flex items-center gap-2">
                <Camera className="w-4 h-4 text-rose-500" />
                <span>Nueva Publicación en el Muro</span>
              </h2>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreatePost} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <select
                  value={postCategory}
                  onChange={(e) => setPostCategory(e.target.value as SocialPostRecord['category'])}
                  className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                >
                  <option value="Entrenamiento">Entrenamiento</option>
                  <option value="Partido">Partido / Jornada</option>
                  <option value="Logro">Logro Deportivo</option>
                  <option value="Institucional">Institucional</option>
                  <option value="Comunidad">Comunidad y Familias</option>
                </select>
                <input
                  type="text"
                  value={postLocation}
                  onChange={(e) => setPostLocation(e.target.value)}
                  placeholder="Ubicación (ej: Cancha 1)"
                  className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                />
              </div>

              <textarea
                rows={3}
                value={postContent}
                onChange={(e) => setPostContent(e.target.value)}
                placeholder="Escribí un pie de foto, crónica breve o novedad del club..."
                className={`w-full px-3 py-2.5 rounded-xl border text-xs ${inputCls}`}
              />

              <MediaAttachmentUploader
                attachments={postMedia}
                onChange={setPostMedia}
                label="Subir Fotos, Videos o GIFs"
                compact
                isDark={isDark}
              />

              {/* Curated Club Photography Quick Picker */}
              <div className="space-y-2">
                <p className="text-[11px] font-medium text-slate-500">
                  O seleccioná fotografías oficiales del predio ({selectedPresetUrls.length}/4):
                </p>
                <div className="grid grid-cols-5 gap-2">
                  {CURATED_GALLERY_CHOICES.map((choice) => {
                    const selected = selectedPresetUrls.includes(choice.url);
                    return (
                      <button
                        key={choice.url}
                        type="button"
                        onClick={() => togglePresetSelection(choice.url)}
                        className={`relative aspect-square rounded-lg overflow-hidden border-2 cursor-pointer transition-all ${
                          selected ? 'border-rose-500 scale-95' : 'border-transparent opacity-80 hover:opacity-100'
                        }`}
                        title={choice.label}
                      >
                        <img
                          src={choice.url}
                          alt={choice.label}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-500 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pinOnCreate}
                  onChange={(e) => setPinOnCreate(e.target.checked)}
                />
                <span>Fijar esta publicación al inicio del muro</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200/80 dark:border-white/[0.08] text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Compartir</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Story Modal */}
      {storyComposerOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className={`w-full max-w-md p-5 space-y-4 ${modalCard}`}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>Nueva Historia (24 horas)</span>
              </h3>
              <button
                type="button"
                onClick={() => setStoryComposerOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateStory} className="space-y-3.5">
              <div className="relative h-60 rounded-2xl overflow-hidden bg-slate-950 flex items-end p-4 text-white">
                {storyMediaUrl ? (
                  <img
                    src={storyMediaUrl}
                    alt="Vista previa"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                ) : (
                  <div className={`absolute inset-0 bg-gradient-to-br ${storyGradient}`} />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <p className="relative z-10 text-sm font-semibold leading-snug">
                  {storyCaption.trim() || 'Tu texto de historia aparecerá aquí...'}
                </p>
              </div>

              <input
                type="text"
                value={storyCaption}
                onChange={(e) => setStoryCaption(e.target.value)}
                placeholder="Mensaje breve de la historia..."
                maxLength={160}
                className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
              />

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {CURATED_GALLERY_CHOICES.slice(0, 4).map((choice) => (
                    <button
                      key={choice.url}
                      type="button"
                      onClick={() => setStoryMediaUrl(choice.url)}
                      className={`w-8 h-8 rounded-lg overflow-hidden border-2 cursor-pointer ${
                        storyMediaUrl === choice.url ? 'border-rose-500' : 'border-transparent opacity-70'
                      }`}
                    >
                      <img src={choice.url} alt={choice.label} className="w-full h-full object-cover" />
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setStoryMediaUrl('');
                      setStoryGradient((curr) =>
                        curr === STORY_GRADIENTS[0] ? STORY_GRADIENTS[1] : STORY_GRADIENTS[0]
                      );
                    }}
                    className="px-2 py-1 rounded-lg border border-slate-200/80 dark:border-white/[0.08] text-[11px] font-medium cursor-pointer flex items-center gap-1"
                  >
                    <ImagePlus className="w-3 h-3" />
                    <span>Solo texto</span>
                  </button>
                </div>

                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs cursor-pointer"
                >
                  Publicar Historia
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Fullscreen Story Viewer */}
      {activeStory && activeStoryIndex !== null && (
        <div className="fixed inset-0 z-50 bg-black/92 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative w-full max-w-sm h-[80vh] max-h-[680px] rounded-2xl overflow-hidden bg-slate-950 border border-white/15 flex flex-col justify-between">
            {activeStory.mediaUrl ? (
              <img
                src={activeStory.mediaUrl}
                alt={activeStory.author}
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <div className={`absolute inset-0 bg-gradient-to-br ${activeStory.accentGradient}`} />
            )}
            <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-transparent to-black/85" />

            <div className="relative z-10 p-4 space-y-3">
              <div className="flex gap-1">
                {store.stories.map((s, idx) => (
                  <div key={s.id} className="h-1 flex-1 rounded-full bg-white/25 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        idx <= activeStoryIndex ? 'bg-white w-full' : 'w-0'
                      }`}
                    />
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between text-white">
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate">{activeStory.author}</p>
                  <p className="text-[11px] text-white/75 truncate">
                    {activeStory.authorRole} · {activeStory.createdAtLabel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveStoryIndex(null)}
                  className="p-1.5 rounded-full hover:bg-white/15 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="relative z-10 p-4 space-y-3 text-white">
              <p className="text-sm font-medium leading-relaxed">{activeStory.caption}</p>
              <div className="flex items-center justify-between pt-2 border-t border-white/15 text-xs">
                <span className="text-white/70">@{activeStory.handle}</span>
                <button
                  type="button"
                  onClick={() => toggleStoryLike(activeStory.id)}
                  className={`px-3 py-1.5 rounded-full flex items-center gap-1.5 font-semibold cursor-pointer ${
                    activeStory.likedByMe ? 'bg-rose-600 text-white' : 'bg-white/15 text-white'
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${activeStory.likedByMe ? 'fill-white' : ''}`} />
                  <span className="tabular-nums">{activeStory.likes}</span>
                </button>
              </div>
            </div>

            {activeStoryIndex > 0 && (
              <button
                type="button"
                onClick={() => openStoryAt(activeStoryIndex - 1)}
                aria-label="Historia anterior"
                className="absolute left-2 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/55 text-white flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}
            {activeStoryIndex < store.stories.length - 1 && (
              <button
                type="button"
                onClick={() => openStoryAt(activeStoryIndex + 1)}
                aria-label="Siguiente historia"
                className="absolute right-2 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/55 text-white flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Post Detail Modal (for Grid clicks & "Ver todos los comentarios") */}
      {activeModalPost && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setModalPostId(null)}
        >
          <div
            className={`w-full max-w-xl overflow-hidden max-h-[92vh] overflow-y-auto relative ${modalCard}`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setModalPostId(null)}
              aria-label="Cerrar detalle"
              className="absolute top-3 right-12 z-30 w-8 h-8 rounded-full bg-black/50 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            {renderInstagramCard(activeModalPost, true)}
          </div>
        </div>
      )}
    </div>
  );
};
