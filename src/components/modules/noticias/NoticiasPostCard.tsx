import React, { useMemo, useRef, useState } from 'react';
import {
  BadgeCheck,
  Bookmark,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Edit3,
  EyeOff,
  FileText,
  Globe,
  Lock,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Pin,
  Reply,
  Send,
  Share2,
  Star,
  ThumbsUp,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { FeedComment, FeedPost, FeedReactionType } from '../../../types/sportpro';
import {
  FEED_BACKGROUNDS,
  FEED_REACTIONS,
  canEditOrDeletePost,
  canStaffPublishOfficial,
  formatBytesCompact,
  formatRelativeFeedTime,
  getTopReactionTypes,
  getTotalReactionsCount,
  getUserReaction,
} from '../../../lib/feedService';

interface NoticiasPostCardProps {
  post: FeedPost;
  currentUserId: string;
  currentUserName: string;
  currentUserRole: string;
  currentUserAvatar?: string;
  isSaved: boolean;
  isDark: boolean;
  onReact: (postId: string, reaction: FeedReactionType) => void;
  onComment: (
    postId: string,
    text: string,
    replyToCommentId?: string,
    replyToAuthorName?: string
  ) => void;
  onLikeComment: (postId: string, commentId: string) => void;
  onDeleteComment: (postId: string, commentId: string) => void;
  onVotePoll: (postId: string, optionId: string) => void;
  onRsvpEvent: (postId: string, status: 'going' | 'interested') => void;
  onAcknowledgeRead: (postId: string) => void;
  onTogglePin: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onHidePost: (postId: string) => void;
  onSharePost: (post: FeedPost) => void;
  onEditPost: (post: FeedPost) => void;
  onDeletePost: (postId: string) => void;
}

export const NoticiasPostCard: React.FC<NoticiasPostCardProps> = ({
  post,
  currentUserId,
  currentUserName,
  currentUserRole,
  currentUserAvatar,
  isSaved,
  isDark,
  onReact,
  onComment,
  onLikeComment,
  onDeleteComment,
  onVotePoll,
  onRsvpEvent,
  onAcknowledgeRead,
  onTogglePin,
  onToggleSave,
  onHidePost,
  onSharePost,
  onEditPost,
  onDeletePost,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [expandedText, setExpandedText] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(post.comments.length > 0 && post.comments.length <= 4);
  const [commentDraft, setCommentDraft] = useState('');
  const [replyTarget, setReplyTarget] = useState<{ id: string; authorName: string } | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const pickerTimerRef = useRef<number | null>(null);
  const commentInputRef = useRef<HTMLInputElement>(null);

  const isStaff = canStaffPublishOfficial(currentUserRole);
  const canModify = canEditOrDeletePost(post, currentUserId, currentUserRole);
  const userReaction = getUserReaction(post, currentUserId);
  const activeReactionMeta = FEED_REACTIONS.find((r) => r.key === userReaction);
  const totalReactions = getTotalReactionsCount(post.reactions);
  const topReactionKeys = getTopReactionTypes(post.reactions);

  const images = useMemo(() => post.media.filter((m) => m.kind === 'image'), [post.media]);
  const videos = useMemo(() => post.media.filter((m) => m.kind === 'video'), [post.media]);
  const docs = useMemo(() => post.media.filter((m) => m.kind === 'document'), [post.media]);

  const bgObj =
    post.backgroundStyle && post.backgroundStyle !== 'none' && post.media.length === 0
      ? FEED_BACKGROUNDS.find((b) => b.key === post.backgroundStyle)
      : undefined;

  const isLongBody = post.body.length > 360;
  const displayedBody =
    isLongBody && !expandedText ? `${post.body.slice(0, 340).trimEnd()}...` : post.body;

  const hasReadAck = post.readAckUids.includes(currentUserId);
  const readPct = Math.min(100, Math.round((post.readAckUids.length / Math.max(1, post.totalTarget)) * 100));

  const rootComments = useMemo(
    () => post.comments.filter((c) => !c.replyToCommentId),
    [post.comments]
  );
  const repliesByParent = useMemo(() => {
    const map = new Map<string, FeedComment[]>();
    for (const c of post.comments) {
      if (!c.replyToCommentId) continue;
      const list = map.get(c.replyToCommentId) ?? [];
      list.push(c);
      map.set(c.replyToCommentId, list);
    }
    return map;
  }, [post.comments]);

  const openPickerHover = () => {
    if (pickerTimerRef.current) window.clearTimeout(pickerTimerRef.current);
    pickerTimerRef.current = window.setTimeout(() => setPickerOpen(true), 220);
  };

  const closePickerHover = () => {
    if (pickerTimerRef.current) window.clearTimeout(pickerTimerRef.current);
    pickerTimerRef.current = window.setTimeout(() => setPickerOpen(false), 260);
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = commentDraft.trim();
    if (!clean) return;
    onComment(post.id, clean, replyTarget?.id, replyTarget?.authorName);
    setCommentDraft('');
    setReplyTarget(null);
    setCommentsOpen(true);
  };

  const surface = isDark
    ? 'sp-neon-card text-slate-100'
    : 'rounded-2xl border bg-white border-slate-200/80 shadow-[var(--sp-card-shadow)] text-slate-900';
  const commentBubble = isDark ? 'bg-[#182032] text-slate-100' : 'bg-[#F0F2F5] text-slate-900';

  const AudienceIcon =
    post.audienceSegment === 'Todos' || post.audienceSegment === 'Socios'
      ? Globe
      : post.audienceSegment === 'Staff Técnico'
      ? Lock
      : Users;

  const postTypeLabel =
    post.postType === 'comunicado'
      ? 'Comunicado Oficial'
      : post.postType === 'evento'
      ? 'Evento del Club'
      : post.postType === 'encuesta'
      ? 'Encuesta'
      : post.postType === 'logro'
      ? 'Reconocimiento'
      : 'Novedad';

  const neonAccent =
    post.urgency === 'Urgente'
      ? '#C83246'
      : post.pinned
      ? '#C68A32'
      : post.postType === 'comunicado'
      ? '#3B7DDD'
      : post.postType === 'evento'
      ? '#735EC2'
      : post.postType === 'logro'
      ? '#2E8B6D'
      : '#3B7DDD';

  return (
    <article
      id={`feed-post-${post.id}`}
      style={{ '--neon-accent': neonAccent } as React.CSSProperties}
      className={`${surface} transition-colors`}
    >
      {/* Top Pin / Urgency Strip (Crisp text indicator, no thick border-l-4) */}
      {(post.pinned || post.urgency === 'Urgente') && (
        <div className="px-4 pt-3 pb-0 flex items-center gap-3 text-[11px] font-semibold">
          {post.pinned && (
            <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
              <Pin className="w-3.5 h-3.5" />
              <span>Publicación fijada</span>
            </span>
          )}
          {post.pinned && post.urgency === 'Urgente' && (
            <span className="text-slate-400" aria-hidden="true">·</span>
          )}
          {post.urgency === 'Urgente' && (
            <span className="text-rose-600 dark:text-rose-400">
              Aviso prioritario de lectura recomendada
            </span>
          )}
        </div>
      )}

      {/* Post Header */}
      <div className="p-4 pb-2.5 flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-[#1877F2] text-white font-bold text-sm flex items-center justify-center shrink-0 overflow-hidden">
            {post.authorAvatarUrl ? (
              <img src={post.authorAvatarUrl} alt={post.authorName} className="w-full h-full object-cover" />
            ) : (
              post.authorName.charAt(0).toUpperCase()
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-sm">
              <span className="font-bold leading-snug">{post.authorName}</span>
              {canStaffPublishOfficial(post.authorRole) && (
                <BadgeCheck className="w-4 h-4 text-[#1877F2] shrink-0" />
              )}
              {post.feelingOrTag && (
                <span className="text-xs text-slate-500 dark:text-slate-400 font-normal">
                  · {post.feelingOrTag}
                </span>
              )}
            </div>

            {/* Quiet typographic metadata line */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              <span>{post.authorRole}</span>
              <span aria-hidden="true">·</span>
              <span>{postTypeLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{formatRelativeFeedTime(post.createdAt)}</span>
              {post.editedAt && <span className="italic">(editado)</span>}
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1" title={`Audiencia: ${post.audienceSegment}`}>
                <AudienceIcon className="w-3 h-3" />
                <span>{post.audienceSegment}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Context Menu */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Opciones de publicación"
            className="w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-center text-slate-500 cursor-pointer"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>

          {menuOpen && (
            <>
              <div className="fixed inset-0 z-20" onClick={() => setMenuOpen(false)} />
              <div
                className={`absolute right-0 mt-1 w-52 rounded-xl border shadow-xl py-1.5 z-30 text-xs font-medium ${
                  isDark ? 'bg-[#182032] border-white/[0.12] text-slate-100' : 'bg-white border-slate-200/80 text-slate-800'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onToggleSave(post.id);
                    setMenuOpen(false);
                  }}
                  className="w-full px-3.5 py-2 text-left hover:bg-slate-100 dark:hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                >
                  <Bookmark className={`w-4 h-4 ${isSaved ? 'text-[#1877F2] fill-current' : ''}`} />
                  <span>{isSaved ? 'Quitar de guardados' : 'Guardar publicación'}</span>
                </button>

                {isStaff && (
                  <button
                    type="button"
                    onClick={() => {
                      onTogglePin(post.id);
                      setMenuOpen(false);
                    }}
                    className="w-full px-3.5 py-2 text-left hover:bg-slate-100 dark:hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                  >
                    <Pin className="w-4 h-4 text-amber-500" />
                    <span>{post.pinned ? 'Desfijar del muro' : 'Fijar arriba del muro'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onSharePost(post);
                    setMenuOpen(false);
                  }}
                  className="w-full px-3.5 py-2 text-left hover:bg-slate-100 dark:hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                >
                  <Copy className="w-4 h-4" />
                  <span>Copiar texto para compartir</span>
                </button>

                {canModify && (
                  <button
                    type="button"
                    onClick={() => {
                      onEditPost(post);
                      setMenuOpen(false);
                    }}
                    className="w-full px-3.5 py-2 text-left hover:bg-slate-100 dark:hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4 text-sky-500" />
                    <span>Editar publicación</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onHidePost(post.id);
                    setMenuOpen(false);
                  }}
                  className="w-full px-3.5 py-2 text-left hover:bg-slate-100 dark:hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                >
                  <EyeOff className="w-4 h-4" />
                  <span>Ocultar de mi feed</span>
                </button>

                {canModify && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeletePost(post.id);
                      setMenuOpen(false);
                    }}
                    className="w-full px-3.5 py-2 text-left hover:bg-rose-500/10 text-rose-500 flex items-center gap-2.5 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Eliminar publicación</span>
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Headline & Body */}
      <div className="px-4 pb-3 space-y-2">
        {post.title && (
          <h3 className="text-[15px] font-bold tracking-tight leading-snug">{post.title}</h3>
        )}

        {bgObj ? (
          <div className={`rounded-xl px-6 py-10 text-center ${bgObj.cardClass}`}>
            <p className="text-lg sm:text-xl font-bold leading-snug whitespace-pre-line">
              {post.body}
            </p>
          </div>
        ) : (
          post.body && (
            <div className="text-sm leading-relaxed whitespace-pre-line text-slate-700 dark:text-slate-200">
              {displayedBody}
              {isLongBody && (
                <button
                  type="button"
                  onClick={() => setExpandedText((v) => !v)}
                  className="ml-1.5 font-semibold text-[#1877F2] dark:text-sky-400 hover:underline cursor-pointer"
                >
                  {expandedText ? 'Ver menos' : 'Ver más'}
                </button>
              )}
            </div>
          )
        )}
      </div>

      {/* Facebook Photo Grid */}
      {images.length > 0 && (
        <div
          className={`grid gap-1 overflow-hidden border-y border-slate-200 dark:border-white/10 ${
            images.length === 1
              ? 'grid-cols-1'
              : images.length === 2
              ? 'grid-cols-2'
              : 'grid-cols-2'
          }`}
        >
          {images.slice(0, 4).map((img, idx) => {
            const isHeroFirst = images.length === 3 && idx === 0;
            const remainingExtra = images.length > 4 && idx === 3 ? images.length - 4 : 0;
            return (
              <button
                key={img.id}
                type="button"
                onClick={() => setLightboxIndex(idx)}
                className={`relative overflow-hidden bg-slate-900 cursor-pointer group ${
                  isHeroFirst ? 'col-span-2 h-64 sm:h-72' : images.length === 1 ? 'max-h-[420px]' : 'h-52 sm:h-60'
                }`}
              >
                <img
                  src={img.url}
                  alt={img.caption || img.name}
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                />
                {remainingExtra > 0 && (
                  <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
                    <span className="text-2xl font-bold text-white">+{remainingExtra}</span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Video Attachments */}
      {videos.length > 0 && (
        <div className="px-4 pb-3 space-y-2">
          {videos.map((v) => (
            <video
              key={v.id}
              src={v.url}
              controls
              className="w-full max-h-96 rounded-xl bg-black border border-slate-200 dark:border-white/10"
            />
          ))}
        </div>
      )}

      {/* Document Attachments */}
      {docs.length > 0 && (
        <div className="px-4 pb-3 space-y-2">
          {docs.map((d) => (
            <a
              key={d.id}
              href={d.url}
              target="_blank"
              rel="noopener noreferrer"
              download={d.name}
              className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] hover:bg-slate-100 dark:hover:bg-white/[0.06] transition"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{d.name}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Documento adjunto {d.sizeBytes ? `· ${formatBytesCompact(d.sizeBytes)}` : ''}
                  </p>
                </div>
              </div>
              <Download className="w-4 h-4 text-slate-400 shrink-0" />
            </a>
          ))}
        </div>
      )}

      {/* Interactive Poll Block */}
      {post.poll && (
        <div className="mx-4 mb-3 p-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.03] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold">{post.poll.question}</p>
            <span className="text-[11px] text-slate-500 shrink-0">
              {post.poll.options.reduce((a, o) => a + o.voterUids.length, 0)} votos
            </span>
          </div>

          <div className="space-y-2">
            {(() => {
              const totalVotes = Math.max(
                1,
                post.poll.options.reduce((a, o) => a + o.voterUids.length, 0)
              );
              const anyTotal = post.poll.options.reduce((a, o) => a + o.voterUids.length, 0);
              return post.poll.options.map((opt) => {
                const chosen = opt.voterUids.includes(currentUserId);
                const pct = anyTotal === 0 ? 0 : Math.round((opt.voterUids.length / totalVotes) * 100);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onVotePoll(post.id, opt.id)}
                    className={`relative w-full text-left px-3 py-2 rounded-xl border overflow-hidden transition cursor-pointer ${
                      chosen
                        ? 'border-[#1877F2] bg-[#1877F2]/5'
                        : 'border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20'
                    }`}
                  >
                    <div
                      className={`absolute inset-y-0 left-0 transition-all duration-300 ${
                        chosen ? 'bg-[#1877F2]/15' : 'bg-slate-200/60 dark:bg-white/5'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                    <div className="relative z-10 flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold flex items-center gap-1.5">
                        {chosen && <Check className="w-3.5 h-3.5 text-[#1877F2]" />}
                        <span>{opt.label}</span>
                      </span>
                      <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {pct}% ({opt.voterUids.length})
                      </span>
                    </div>
                  </button>
                );
              });
            })()}
          </div>
        </div>
      )}

      {/* Event RSVP Block */}
      {post.eventMeta && (
        <div className="mx-4 mb-3 p-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.03] flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-bold flex items-center gap-1.5 text-[#1877F2] dark:text-sky-400">
              <Calendar className="w-3.5 h-3.5" />
              <span>{post.eventMeta.dateLabel}</span>
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-rose-500" />
              <span>{post.eventMeta.location}</span>
              <span className="text-slate-400">·</span>
              <span className="text-slate-500 dark:text-slate-400">
                {post.eventMeta.rsvpGoingUids.length} asisten
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onRsvpEvent(post.id, 'going')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition ${
                post.eventMeta.rsvpGoingUids.includes(currentUserId)
                  ? 'bg-[#1877F2] text-white'
                  : 'border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Asistiré</span>
            </button>

            <button
              type="button"
              onClick={() => onRsvpEvent(post.id, 'interested')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition ${
                post.eventMeta.rsvpInterestedUids.includes(currentUserId)
                  ? 'bg-amber-500 text-slate-950'
                  : 'border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5'
              }`}
            >
              <Star className="w-3.5 h-3.5" />
              <span>Me interesa</span>
            </button>
          </div>
        </div>
      )}

      {/* Institutional Read Confirmation Bar */}
      {post.requiresReadAck && (
        <div className="mx-4 mb-3 p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02] flex flex-wrap items-center justify-between gap-3">
          <div className="flex-1 min-w-[180px] space-y-1">
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-medium">
              <span>Lectura institucional confirmada</span>
              <span className="font-mono">
                {post.readAckUids.length}/{post.totalTarget} ({readPct}%)
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${readPct}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            disabled={hasReadAck}
            onClick={() => onAcknowledgeRead(post.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 shrink-0 transition ${
              hasReadAck
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 cursor-default'
                : 'bg-emerald-500 hover:bg-emerald-600 text-slate-950 cursor-pointer'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{hasReadAck ? 'Lectura confirmada' : 'Confirmar lectura'}</span>
          </button>
        </div>
      )}

      {/* Reactions & Counters Summary Row */}
      {(totalReactions > 0 || post.comments.length > 0 || post.sharesCount > 0) && (
        <div className="px-4 py-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-1.5">
            {topReactionKeys.length > 0 && (
              <div className="flex items-center -space-x-1">
                {topReactionKeys.map((k) => {
                  const meta = FEED_REACTIONS.find((r) => r.key === k);
                  return (
                    <span
                      key={k}
                      className="w-5 h-5 rounded-full bg-slate-100 dark:bg-[#182032] border border-white dark:border-[#121722] flex items-center justify-center text-[11px]"
                    >
                      {meta?.emoji}
                    </span>
                  );
                })}
              </div>
            )}
            {totalReactions > 0 && <span>{totalReactions}</span>}
          </div>

          <div className="flex items-center gap-3">
            {post.comments.length > 0 && (
              <button
                type="button"
                onClick={() => setCommentsOpen((v) => !v)}
                className="hover:underline cursor-pointer"
              >
                {post.comments.length} {post.comments.length === 1 ? 'comentario' : 'comentarios'}
              </button>
            )}
            {post.sharesCount > 0 && <span>{post.sharesCount} compartidos</span>}
          </div>
        </div>
      )}

      {/* Facebook Action Bar (Like w/ Hover Picker, Comment, Share, Save) */}
      <div className="mx-4 py-1 border-t border-slate-200 dark:border-white/10 grid grid-cols-4 gap-1 relative">
        <div
          className="relative"
          onMouseEnter={openPickerHover}
          onMouseLeave={closePickerHover}
        >
          {pickerOpen && (
            <div
              onMouseEnter={() => {
                if (pickerTimerRef.current) window.clearTimeout(pickerTimerRef.current);
              }}
              className={`absolute bottom-full left-0 mb-1.5 px-2 py-1.5 rounded-full border shadow-xl flex items-center gap-1.5 z-30 ${
                isDark ? 'bg-[#182032] border-white/[0.12]' : 'bg-white border-slate-200/80'
              }`}
            >
              {FEED_REACTIONS.map((r) => (
                <button
                  key={r.key}
                  type="button"
                  onClick={() => {
                    onReact(post.id, r.key);
                    setPickerOpen(false);
                  }}
                  title={r.label}
                  className="w-9 h-9 rounded-full hover:scale-125 transition-transform flex items-center justify-center text-xl cursor-pointer"
                >
                  {r.emoji}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => onReact(post.id, userReaction ?? 'like')}
            className={`w-full py-2 px-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition ${
              activeReactionMeta ? activeReactionMeta.textClass : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {activeReactionMeta ? (
              <span className="text-sm leading-none">{activeReactionMeta.emoji}</span>
            ) : (
              <ThumbsUp className="w-4 h-4" />
            )}
            <span className="truncate">{activeReactionMeta ? activeReactionMeta.label : 'Me gusta'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setCommentsOpen(true);
            window.setTimeout(() => commentInputRef.current?.focus(), 60);
          }}
          className="py-2 px-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 text-xs font-semibold flex items-center justify-center gap-1.5 text-slate-600 dark:text-slate-300 cursor-pointer transition"
        >
          <MessageCircle className="w-4 h-4" />
          <span className="hidden sm:inline">Comentar</span>
        </button>

        <button
          type="button"
          onClick={() => onSharePost(post)}
          className="py-2 px-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 text-xs font-semibold flex items-center justify-center gap-1.5 text-slate-600 dark:text-slate-300 cursor-pointer transition"
        >
          <Share2 className="w-4 h-4" />
          <span className="hidden sm:inline">Compartir</span>
        </button>

        <button
          type="button"
          onClick={() => onToggleSave(post.id)}
          className={`py-2 px-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition ${
            isSaved ? 'text-[#1877F2] dark:text-sky-400' : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
          <span className="hidden sm:inline">{isSaved ? 'Guardado' : 'Guardar'}</span>
        </button>
      </div>

      {/* Comments & Threaded Replies Section */}
      {commentsOpen && (
        <div className="px-4 pb-4 pt-2 border-t border-slate-200 dark:border-white/10 space-y-3">
          {rootComments.map((cmt) => {
            const replies = repliesByParent.get(cmt.id) ?? [];
            const cmtLiked = cmt.likedBy.includes(currentUserId);
            const canDelCmt = cmt.authorUid === currentUserId || isStaff;
            return (
              <div key={cmt.id} className="space-y-2">
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-slate-700 text-white text-xs font-bold flex items-center justify-center shrink-0 overflow-hidden mt-0.5">
                    {cmt.authorAvatarUrl ? (
                      <img src={cmt.authorAvatarUrl} alt={cmt.authorName} className="w-full h-full object-cover" />
                    ) : (
                      cmt.authorName.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className={`inline-block rounded-2xl px-3.5 py-2 max-w-full ${commentBubble}`}>
                      <p className="text-xs font-bold leading-snug">
                        {cmt.authorName}{' '}
                        <span className="font-normal text-[11px] text-slate-500 dark:text-slate-400">
                          · {cmt.authorRole}
                        </span>
                      </p>
                      <p className="text-xs leading-relaxed mt-0.5 break-words">{cmt.text}</p>
                    </div>
                    <div className="flex items-center gap-3 px-2 mt-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      <span>{formatRelativeFeedTime(cmt.createdAt)}</span>
                      <button
                        type="button"
                        onClick={() => onLikeComment(post.id, cmt.id)}
                        className={`hover:underline cursor-pointer ${cmtLiked ? 'text-[#1877F2]' : ''}`}
                      >
                        Me gusta {cmt.likedBy.length > 0 ? `(${cmt.likedBy.length})` : ''}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setReplyTarget({ id: cmt.id, authorName: cmt.authorName });
                          commentInputRef.current?.focus();
                        }}
                        className="hover:underline cursor-pointer flex items-center gap-1"
                      >
                        <Reply className="w-3 h-3" />
                        <span>Responder</span>
                      </button>
                      {canDelCmt && (
                        <button
                          type="button"
                          onClick={() => onDeleteComment(post.id, cmt.id)}
                          className="hover:text-rose-500 cursor-pointer"
                        >
                          Eliminar
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Indented Nested Replies */}
                {replies.length > 0 && (
                  <div className="ml-10 space-y-2">
                    {replies.map((rep) => {
                      const repLiked = rep.likedBy.includes(currentUserId);
                      const canDelRep = rep.authorUid === currentUserId || isStaff;
                      return (
                        <div key={rep.id} className="flex items-start gap-2">
                          <div className="w-6 h-6 rounded-full bg-slate-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0 overflow-hidden mt-0.5">
                            {rep.authorAvatarUrl ? (
                              <img src={rep.authorAvatarUrl} alt={rep.authorName} className="w-full h-full object-cover" />
                            ) : (
                              rep.authorName.charAt(0).toUpperCase()
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className={`inline-block rounded-2xl px-3 py-1.5 max-w-full ${commentBubble}`}>
                              <p className="text-[11px] font-bold">
                                {rep.authorName}{' '}
                                <span className="font-normal text-slate-500 dark:text-slate-400">
                                  · {rep.authorRole}
                                </span>
                              </p>
                              <p className="text-xs leading-relaxed mt-0.5 break-words">{rep.text}</p>
                            </div>
                            <div className="flex items-center gap-3 px-2 mt-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                              <span>{formatRelativeFeedTime(rep.createdAt)}</span>
                              <button
                                type="button"
                                onClick={() => onLikeComment(post.id, rep.id)}
                                className={`hover:underline cursor-pointer ${repLiked ? 'text-[#1877F2]' : ''}`}
                              >
                                Me gusta {rep.likedBy.length > 0 ? `(${rep.likedBy.length})` : ''}
                              </button>
                              {canDelRep && (
                                <button
                                  type="button"
                                  onClick={() => onDeleteComment(post.id, rep.id)}
                                  className="hover:text-rose-500 cursor-pointer"
                                >
                                  Eliminar
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {/* Comment Composer */}
          <form onSubmit={handleCommentSubmit} className="space-y-1.5 pt-1">
            {replyTarget && (
              <div className="flex items-center justify-between px-3 py-1 rounded-lg bg-[#1877F2]/10 text-[11px] text-[#1877F2] dark:text-sky-400">
                <span>Respondiendo a {replyTarget.authorName}</span>
                <button
                  type="button"
                  onClick={() => setReplyTarget(null)}
                  className="hover:underline cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            )}
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-[#1877F2] text-white text-xs font-bold flex items-center justify-center shrink-0 overflow-hidden">
                {currentUserAvatar ? (
                  <img src={currentUserAvatar} alt={currentUserName} className="w-full h-full object-cover" />
                ) : (
                  currentUserName.charAt(0).toUpperCase()
                )}
              </div>
              <div className="flex-1 flex items-center gap-1.5 rounded-full px-3.5 py-1.5 bg-[#F0F2F5] dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]">
                <input
                  ref={commentInputRef}
                  type="text"
                  value={commentDraft}
                  onChange={(e) => setCommentDraft(e.target.value)}
                  maxLength={1200}
                  placeholder={
                    replyTarget
                      ? `Responder a ${replyTarget.authorName}...`
                      : 'Escribí un comentario...'
                  }
                  className="flex-1 bg-transparent text-xs outline-none placeholder-slate-500"
                />
                <button
                  type="submit"
                  disabled={!commentDraft.trim()}
                  aria-label="Enviar comentario"
                  className="p-1.5 rounded-full text-[#1877F2] disabled:opacity-35 hover:bg-[#1877F2]/10 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Photo Lightbox Modal */}
      {lightboxIndex !== null && images[lightboxIndex] && (
        <div className="fixed inset-0 z-50 bg-black/92 backdrop-blur-xs flex items-center justify-center p-4">
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {lightboxIndex > 0 && (
            <button
              type="button"
              onClick={() => setLightboxIndex(lightboxIndex - 1)}
              className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
          )}

          {lightboxIndex < images.length - 1 && (
            <button
              type="button"
              onClick={() => setLightboxIndex(lightboxIndex + 1)}
              className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          )}

          <div className="max-w-4xl w-full flex flex-col items-center gap-3">
            <img
              src={images[lightboxIndex].url}
              alt={images[lightboxIndex].caption || images[lightboxIndex].name}
              className="max-h-[80vh] w-auto rounded-xl object-contain"
            />
            <div className="flex items-center justify-between w-full max-w-xl text-white text-xs px-2">
              <span className="truncate">
                {images[lightboxIndex].caption || images[lightboxIndex].name}
              </span>
              <a
                href={images[lightboxIndex].url}
                download={images[lightboxIndex].name}
                className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 flex items-center gap-1.5 shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </article>
  );
};
