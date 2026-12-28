import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Eye, Search } from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import {
  FeedAudienceSegment,
  FeedPost,
  FeedPostType,
  FeedReactionType,
  FeedStory,
  FeedUserPrefs,
} from '../../../types/sportpro';
import {
  FEED_SEGMENTS,
  createFeedStoryApi,
  deleteFeedPostApi,
  deleteFeedPostFromFirestore,
  deleteFeedStoryApi,
  interactFeedPostApi,
  interactFeedStoryApi,
  persistFeedPostToFirestore,
  persistFeedPrefsToFirestore,
  persistFeedStoryToFirestore,
  saveFeedPrefsApi,
  subscribeFirestoreFeedPosts,
  subscribeFirestoreFeedPrefs,
  subscribeFirestoreFeedStories,
  syncFeedFromBackend,
  upsertFeedPostApi,
} from '../../../lib/feedService';
import { NoticiasStoriesBar } from './NoticiasStoriesBar';
import { NoticiasComposerBox } from './NoticiasComposerModal';
import { NoticiasPostCard } from './NoticiasPostCard';
import { FeedViewFilter, NoticiasLeftRail, NoticiasRightRail } from './NoticiasSideRails';

interface NoticiasFacebookModuleProps {
  onToast: (msg: string) => void;
  onSyncAudit: (title: string, subtitle: string, metricValue?: string) => void;
  onPostsChange?: (posts: FeedPost[]) => void;
}

export const NoticiasFacebookModule: React.FC<NoticiasFacebookModuleProps> = ({
  onToast,
  onSyncAudit,
  onPostsChange,
}) => {
  const { user, effectiveRole, activeInstitution, theme, onlinePeersCount } = useSportPro();
  const isDark = theme === 'dark';

  const currentUid = user?.uid ?? 'demo_user';
  const currentName = user?.displayName ?? 'Miembro SportPro';
  const currentAvatar = user?.avatarUrl;
  const instId = activeInstitution.id;

  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [stories, setStories] = useState<FeedStory[]>([]);
  const [prefs, setPrefs] = useState<FeedUserPrefs>({ savedPostIds: [], hiddenPostIds: [] });
  const [loading, setLoading] = useState(true);

  const [activeView, setActiveView] = useState<FeedViewFilter>('all');
  const [segmentFilter, setSegmentFilter] = useState<FeedAudienceSegment>('Todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingPost, setEditingPost] = useState<FeedPost | null>(null);
  const [forceOpenMode, setForceOpenMode] = useState<FeedPostType | null>(null);

  const sortPosts = useCallback((list: FeedPost[]) => {
    return [...list].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, []);

  const mergePosts = useCallback(
    (incoming: FeedPost[]) => {
      setPosts((prev) => {
        const map = new Map<string, FeedPost>();
        for (const p of prev) map.set(p.id, p);
        for (const p of incoming) map.set(p.id, p);
        return sortPosts(Array.from(map.values()));
      });
    },
    [sortPosts]
  );

  // Initial sync from backend + Firestore listeners + live WS updates
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setPosts([]);
    setStories([]);

    void syncFeedFromBackend(instId, currentUid, effectiveRole).then((res) => {
      if (cancelled || !res) {
        setLoading(false);
        return;
      }
      setPosts(sortPosts(res.posts));
      setStories(res.stories);
      setPrefs(res.prefs);
      setLoading(false);
    });

    const unsubFsPosts = subscribeFirestoreFeedPosts(instId, (fsPosts) => {
      if (!cancelled && fsPosts.length > 0) mergePosts(fsPosts);
    });
    const unsubFsStories = subscribeFirestoreFeedStories(instId, (fsStories) => {
      if (!cancelled && fsStories.length > 0) {
        setStories((prev) => {
          const map = new Map<string, FeedStory>();
          for (const s of prev) map.set(s.id, s);
          for (const s of fsStories) map.set(s.id, s);
          return Array.from(map.values()).sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        });
      }
    });
    const unsubFsPrefs = subscribeFirestoreFeedPrefs(currentUid, instId, (fsPrefs) => {
      if (!cancelled) setPrefs(fsPrefs);
    });

    const handleWsPacket = (ev: Event) => {
      const msg = (ev as CustomEvent).detail as {
        type?: string;
        institutionId?: string;
        payload?: Record<string, unknown>;
      };
      if (!msg || msg.institutionId !== instId) return;

      if (msg.type === 'feed:post_upsert' && msg.payload?.post) {
        const incomingPost = msg.payload.post as FeedPost;
        mergePosts([incomingPost]);
      } else if (msg.type === 'feed:post_delete' && typeof msg.payload?.postId === 'string') {
        const delId = msg.payload.postId;
        setPosts((prev) => prev.filter((p) => p.id !== delId));
      } else if (msg.type === 'feed:story_upsert' && msg.payload?.story) {
        const incomingStory = msg.payload.story as FeedStory;
        setStories((prev) => {
          const filtered = prev.filter((s) => s.id !== incomingStory.id);
          return [incomingStory, ...filtered].sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        });
      } else if (msg.type === 'feed:story_delete' && typeof msg.payload?.storyId === 'string') {
        const delStoryId = msg.payload.storyId;
        setStories((prev) => prev.filter((s) => s.id !== delStoryId));
      }
    };

    window.addEventListener('sportpro-ws-packet', handleWsPacket);

    return () => {
      cancelled = true;
      unsubFsPosts();
      unsubFsStories();
      unsubFsPrefs();
      window.removeEventListener('sportpro-ws-packet', handleWsPacket);
    };
  }, [instId, currentUid, effectiveRole, mergePosts, sortPosts]);

  useEffect(() => {
    onPostsChange?.(posts);
  }, [posts, onPostsChange]);

  const handleSavePost = async (payload: Partial<FeedPost>) => {
    const isEdit = Boolean(payload.id);
    const saved = await upsertFeedPostApi({
      ...payload,
      institutionId: instId,
      actorUid: currentUid,
      actorRole: effectiveRole,
    });
    if (saved) {
      mergePosts([saved]);
      void persistFeedPostToFirestore(saved);
      onSyncAudit(
        saved.title || saved.body.slice(0, 60),
        `${saved.audienceSegment} · ${saved.postType}`,
        saved.urgency
      );
      onToast(isEdit ? 'Publicación actualizada.' : 'Noticia publicada en el muro.');
    }
    setEditingPost(null);
  };

  const handleDeletePost = async (postId: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    try {
      await deleteFeedPostApi(postId, instId, currentUid, effectiveRole);
      void deleteFeedPostFromFirestore(instId, postId);
      onToast('Publicación eliminada.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'No se pudo eliminar.');
    }
  };

  const handleInteractPost = async (
    postId: string,
    extra: Parameters<typeof interactFeedPostApi>[1]
  ) => {
    const updated = await interactFeedPostApi(postId, extra);
    if (updated) {
      mergePosts([updated]);
      void persistFeedPostToFirestore(updated);
    }
  };

  const handleReact = (postId: string, reaction: FeedReactionType) => {
    // Optimistic reaction update
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const hadSame = p.reactions[reaction]?.includes(currentUid);
        const nextReactions = { ...p.reactions };
        (['like', 'love', 'celebrate', 'wow', 'fire'] as FeedReactionType[]).forEach((k) => {
          nextReactions[k] = (nextReactions[k] ?? []).filter((u) => u !== currentUid);
        });
        if (!hadSame) {
          nextReactions[reaction] = [...nextReactions[reaction], currentUid];
        }
        return { ...p, reactions: nextReactions };
      })
    );

    void handleInteractPost(postId, {
      institutionId: instId,
      actorUid: currentUid,
      actorName: currentName,
      actorRole: effectiveRole,
      actorAvatarUrl: currentAvatar,
      action: 'react',
      reaction,
    });
  };

  const handleComment = (
    postId: string,
    text: string,
    replyToCommentId?: string,
    replyToAuthorName?: string
  ) => {
    void handleInteractPost(postId, {
      institutionId: instId,
      actorUid: currentUid,
      actorName: currentName,
      actorRole: effectiveRole,
      actorAvatarUrl: currentAvatar,
      action: 'comment',
      text,
      replyToCommentId,
      replyToAuthorName,
    });
  };

  const handleLikeComment = (postId: string, commentId: string) => {
    void handleInteractPost(postId, {
      institutionId: instId,
      actorUid: currentUid,
      actorName: currentName,
      actorRole: effectiveRole,
      action: 'like_comment',
      commentId,
    });
  };

  const handleDeleteComment = (postId: string, commentId: string) => {
    void handleInteractPost(postId, {
      institutionId: instId,
      actorUid: currentUid,
      actorName: currentName,
      actorRole: effectiveRole,
      action: 'delete_comment',
      commentId,
    });
  };

  const handleVotePoll = (postId: string, optionId: string) => {
    void handleInteractPost(postId, {
      institutionId: instId,
      actorUid: currentUid,
      actorName: currentName,
      actorRole: effectiveRole,
      action: 'vote_poll',
      optionId,
    });
  };

  const handleRsvpEvent = (postId: string, status: 'going' | 'interested') => {
    void handleInteractPost(postId, {
      institutionId: instId,
      actorUid: currentUid,
      actorName: currentName,
      actorRole: effectiveRole,
      action: 'rsvp_event',
      rsvpStatus: status,
    });
  };

  const handleAcknowledgeRead = (postId: string) => {
    void handleInteractPost(postId, {
      institutionId: instId,
      actorUid: currentUid,
      actorName: currentName,
      actorRole: effectiveRole,
      action: 'acknowledge_read',
    });
    onToast('Lectura institucional confirmada.');
  };

  const handleTogglePin = (postId: string) => {
    void handleInteractPost(postId, {
      institutionId: instId,
      actorUid: currentUid,
      actorName: currentName,
      actorRole: effectiveRole,
      action: 'toggle_pin',
    });
  };

  const handleSharePost = async (post: FeedPost) => {
    const shareText = `${post.title ? `${post.title}\n` : ''}${post.body}\n— ${post.authorName} (${activeInstitution.name})`;
    try {
      await navigator.clipboard.writeText(shareText);
      onToast('Texto copiado para compartir.');
    } catch {
      onToast('Publicación marcada como compartida.');
    }
    void handleInteractPost(post.id, {
      institutionId: instId,
      actorUid: currentUid,
      actorName: currentName,
      actorRole: effectiveRole,
      action: 'share',
    });
  };

  const updateUserPrefs = (next: FeedUserPrefs) => {
    setPrefs(next);
    void saveFeedPrefsApi(instId, currentUid, next);
    void persistFeedPrefsToFirestore(currentUid, instId, next);
  };

  const handleToggleSave = (postId: string) => {
    const exists = prefs.savedPostIds.includes(postId);
    const nextSaved = exists
      ? prefs.savedPostIds.filter((id) => id !== postId)
      : [...prefs.savedPostIds, postId];
    updateUserPrefs({ ...prefs, savedPostIds: nextSaved });
    onToast(exists ? 'Publicación quitada de guardados.' : 'Publicación guardada en tu colección.');
  };

  const handleHidePost = (postId: string) => {
    if (prefs.hiddenPostIds.includes(postId)) return;
    updateUserPrefs({ ...prefs, hiddenPostIds: [...prefs.hiddenPostIds, postId] });
    onToast('Publicación oculta de tu feed.');
  };

  const handleCreateStory = async (storyPayload: Partial<FeedStory>) => {
    const created = await createFeedStoryApi(storyPayload);
    if (created) {
      setStories((prev) => [created, ...prev.filter((s) => s.id !== created.id)]);
      void persistFeedStoryToFirestore(created);
      onToast('Historia compartida por 24 horas.');
    }
  };

  const handleInteractStory = (storyId: string, action: 'view' | 'react') => {
    void interactFeedStoryApi(storyId, instId, currentUid, action).then((updated) => {
      if (updated) {
        setStories((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
        void persistFeedStoryToFirestore(updated);
      }
    });
  };

  const handleDeleteStory = (storyId: string) => {
    setStories((prev) => prev.filter((s) => s.id !== storyId));
    void deleteFeedStoryApi(storyId, instId, currentUid, effectiveRole);
    onToast('Historia eliminada.');
  };

  const handleJumpToPost = (postId: string) => {
    setActiveView('all');
    setSegmentFilter('Todos');
    window.setTimeout(() => {
      document.getElementById(`feed-post-${postId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
  };

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((p) => {
      if (prefs.hiddenPostIds.includes(p.id)) return false;
      if (activeView === 'official' && p.postType !== 'comunicado' && p.urgency !== 'Urgente') return false;
      if (activeView === 'events_polls' && p.postType !== 'evento' && p.postType !== 'encuesta') return false;
      if (activeView === 'saved' && !prefs.savedPostIds.includes(p.id)) return false;
      if (activeView === 'mine' && p.authorUid !== currentUid) return false;
      if (segmentFilter !== 'Todos' && p.audienceSegment !== segmentFilter) return false;
      if (q) {
        const hay = `${p.title || ''} ${p.body} ${p.authorName} ${p.authorRole} ${p.audienceSegment}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [posts, prefs, activeView, segmentFilter, searchQuery, currentUid]);

  const officialCount = useMemo(
    () => posts.filter((p) => p.postType === 'comunicado' || p.urgency === 'Urgente').length,
    [posts]
  );

  return (
    <div className="space-y-4">
      {/* Mobile / Tablet Compact Filter Strip (hidden on xl where left rail shows) */}
      <div
        style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
        className={`xl:hidden p-3 space-y-2.5 ${
          isDark ? 'sp-neon-card text-slate-100' : 'rounded-2xl border bg-white border-slate-200/80 shadow-[var(--sp-card-shadow)]'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar noticias, comunicados, autores..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[#F0F2F5] dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08] text-xs outline-none"
            />
          </div>

          <select
            value={segmentFilter}
            onChange={(e) => setSegmentFilter(e.target.value as FeedAudienceSegment)}
            className="px-2.5 py-1.5 rounded-xl bg-[#F0F2F5] dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08] text-xs font-semibold outline-none"
          >
            {FEED_SEGMENTS.map((seg) => (
              <option key={seg} value={seg}>
                {seg}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {(
            [
              { id: 'all', label: 'Feed del Club' },
              { id: 'official', label: 'Oficiales' },
              { id: 'events_polls', label: 'Eventos y Encuestas' },
              { id: 'saved', label: `Guardados (${prefs.savedPostIds.length})` },
              { id: 'mine', label: 'Mis Publicaciones' },
            ] as Array<{ id: FeedViewFilter; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveView(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition ${
                activeView === tab.id
                  ? 'bg-[#C83246] text-white'
                  : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Facebook 3-Column Feed Shell */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[260px_minmax(0,1fr)_300px] gap-5 items-start">
        <NoticiasLeftRail
          currentUserName={currentName}
          currentUserRole={effectiveRole}
          currentUserAvatar={currentAvatar}
          institutionName={activeInstitution.name}
          activeView={activeView}
          onSelectView={setActiveView}
          segmentFilter={segmentFilter}
          onSelectSegment={setSegmentFilter}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          savedCount={prefs.savedPostIds.length}
          officialCount={officialCount}
          onOpenComposer={() => setForceOpenMode('novedad')}
          isDark={isDark}
        />

        {/* Center Facebook Feed Stream */}
        <div className="w-full max-w-2xl mx-auto space-y-4 min-w-0">
          <NoticiasStoriesBar
            stories={stories}
            currentUserId={currentUid}
            currentUserName={currentName}
            currentUserRole={effectiveRole}
            currentUserAvatar={currentAvatar}
            institutionId={instId}
            isDark={isDark}
            onCreateStory={handleCreateStory}
            onInteractStory={handleInteractStory}
            onDeleteStory={handleDeleteStory}
          />

          <NoticiasComposerBox
            institutionId={instId}
            currentUserId={currentUid}
            currentUserName={currentName}
            currentUserRole={effectiveRole}
            currentUserAvatar={currentAvatar}
            isDark={isDark}
            editingPost={editingPost}
            forceOpenMode={forceOpenMode}
            onCloseForceOpen={() => {
              setEditingPost(null);
              setForceOpenMode(null);
            }}
            onSavePost={handleSavePost}
          />

          {loading ? (
            <div className="space-y-4">
              {[1, 2].map((n) => (
                <div
                  key={n}
                  className={`p-5 rounded-2xl border animate-pulse space-y-3 ${
                    isDark ? 'bg-[#121722] border-white/[0.08]' : 'bg-white border-slate-200/80'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-white/10" />
                    <div className="space-y-1.5 flex-1">
                      <div className="h-3 w-40 rounded bg-slate-200 dark:bg-white/10" />
                      <div className="h-2.5 w-24 rounded bg-slate-200 dark:bg-white/10" />
                    </div>
                  </div>
                  <div className="h-16 rounded-xl bg-slate-100 dark:bg-white/5" />
                </div>
              ))}
            </div>
          ) : filteredPosts.length === 0 ? (
            <div
              style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
              className={`p-10 text-center space-y-2 ${
                isDark ? 'sp-neon-card text-slate-100' : 'rounded-2xl border bg-white border-slate-200/80 shadow-[var(--sp-card-shadow)]'
              }`}
            >
              <p className="text-sm font-bold">No hay publicaciones para mostrar aquí</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Probá cambiando el filtro de audiencia o creá una nueva publicación para el club.
              </p>
              {prefs.hiddenPostIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => updateUserPrefs({ ...prefs, hiddenPostIds: [] })}
                  className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-white/10 text-xs font-semibold cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Restaurar {prefs.hiddenPostIds.length} ocultas</span>
                </button>
              )}
            </div>
          ) : (
            filteredPosts.map((post) => (
              <NoticiasPostCard
                key={post.id}
                post={post}
                currentUserId={currentUid}
                currentUserName={currentName}
                currentUserRole={effectiveRole}
                currentUserAvatar={currentAvatar}
                isSaved={prefs.savedPostIds.includes(post.id)}
                isDark={isDark}
                onReact={handleReact}
                onComment={handleComment}
                onLikeComment={handleLikeComment}
                onDeleteComment={handleDeleteComment}
                onVotePoll={handleVotePoll}
                onRsvpEvent={handleRsvpEvent}
                onAcknowledgeRead={handleAcknowledgeRead}
                onTogglePin={handleTogglePin}
                onToggleSave={handleToggleSave}
                onHidePost={handleHidePost}
                onSharePost={handleSharePost}
                onEditPost={(p) => setEditingPost(p)}
                onDeletePost={handleDeletePost}
              />
            ))
          )}
        </div>

        <NoticiasRightRail
          posts={posts}
          onlinePeersCount={onlinePeersCount}
          institutionName={activeInstitution.name}
          isDark={isDark}
          onJumpToPost={handleJumpToPost}
        />
      </div>
    </div>
  );
};
