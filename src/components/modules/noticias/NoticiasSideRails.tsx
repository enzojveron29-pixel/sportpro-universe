import React from 'react';
import {
  BarChart3,
  Bookmark,
  Calendar,
  Flame,
  Megaphone,
  Pin,
  Plus,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import { FeedAudienceSegment, FeedPost } from '../../../types/sportpro';
import { FEED_SEGMENTS } from '../../../lib/feedService';

export type FeedViewFilter = 'all' | 'official' | 'events_polls' | 'saved' | 'mine';

interface NoticiasLeftRailProps {
  currentUserName: string;
  currentUserRole: string;
  currentUserAvatar?: string;
  institutionName: string;
  activeView: FeedViewFilter;
  onSelectView: (view: FeedViewFilter) => void;
  segmentFilter: FeedAudienceSegment | 'Todos';
  onSelectSegment: (seg: FeedAudienceSegment) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  savedCount: number;
  officialCount: number;
  onOpenComposer: () => void;
  isDark: boolean;
}

export const NoticiasLeftRail: React.FC<NoticiasLeftRailProps> = ({
  currentUserName,
  currentUserRole,
  currentUserAvatar,
  institutionName,
  activeView,
  onSelectView,
  segmentFilter,
  onSelectSegment,
  searchQuery,
  onSearchChange,
  savedCount,
  officialCount,
  onOpenComposer,
  isDark,
}) => {
  const cardSurface = isDark
    ? 'sp-neon-card text-slate-100'
    : 'rounded-2xl border bg-white border-slate-200/80 shadow-[var(--sp-card-shadow)] text-slate-900';

  const navItems: Array<{
    id: FeedViewFilter;
    label: string;
    icon: React.ElementType;
    count?: number;
  }> = [
    { id: 'all', label: 'Feed del Club', icon: Flame },
    { id: 'official', label: 'Comunicados Oficiales', icon: Megaphone, count: officialCount },
    { id: 'events_polls', label: 'Eventos y Encuestas', icon: Calendar },
    { id: 'saved', label: 'Publicaciones Guardadas', icon: Bookmark, count: savedCount },
    { id: 'mine', label: 'Mis Publicaciones', icon: Sparkles },
  ];

  return (
    <aside className="hidden xl:flex flex-col gap-3 sticky top-4 self-start">
      {/* User Card */}
      <div style={{ '--neon-accent': '#C83246' } as React.CSSProperties} className={`p-4 ${cardSurface} space-y-3`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#C83246] text-white font-bold flex items-center justify-center shrink-0 overflow-hidden">
            {currentUserAvatar ? (
              <img src={currentUserAvatar} alt={currentUserName} className="w-full h-full object-cover" />
            ) : (
              currentUserName.charAt(0).toUpperCase()
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold truncate">{currentUserName}</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {currentUserRole} · {institutionName}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenComposer}
          className="w-full py-2 px-3 rounded-xl bg-[#C83246] hover:bg-[#A8273A] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition"
        >
          <Plus className="w-4 h-4" />
          <span>Nueva publicación</span>
        </button>
      </div>

      {/* Search & Views */}
      <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`p-3 ${cardSurface} space-y-3`}>
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar noticias, autores..."
            className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#F0F2F5] dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08] text-xs outline-none focus:ring-2 focus:ring-[#1877F2]/40"
          />
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 transition cursor-pointer ${
                  active
                    ? 'bg-[#1877F2]/12 text-[#1877F2] dark:text-sky-400'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span className="text-[11px] font-mono opacity-80">{item.count}</span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Audience Filter */}
      <div style={{ '--neon-accent': '#735EC2' } as React.CSSProperties} className={`p-3 ${cardSurface} space-y-2`}>
        <p className="px-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5" />
          <span>Canales y Audiencias</span>
        </p>
        <div className="space-y-1">
          {FEED_SEGMENTS.map((seg) => {
            const active = segmentFilter === seg;
            return (
              <button
                key={seg}
                type="button"
                onClick={() => onSelectSegment(seg)}
                className={`w-full px-3 py-1.5 rounded-lg text-left text-xs font-medium transition cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                }`}
              >
                {seg}
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
};

interface NoticiasRightRailProps {
  posts: FeedPost[];
  onlinePeersCount: number;
  institutionName: string;
  isDark: boolean;
  onJumpToPost: (postId: string) => void;
}

export const NoticiasRightRail: React.FC<NoticiasRightRailProps> = ({
  posts,
  onlinePeersCount,
  institutionName,
  isDark,
  onJumpToPost,
}) => {
  const cardSurface = isDark
    ? 'sp-neon-card text-slate-100'
    : 'rounded-2xl border bg-white border-slate-200/80 shadow-[var(--sp-card-shadow)] text-slate-900';

  const pinnedOrUrgent = posts
    .filter((p) => p.pinned || p.urgency === 'Urgente')
    .slice(0, 3);
  const activePolls = posts.filter((p) => Boolean(p.poll)).slice(0, 2);
  const upcomingEvents = posts.filter((p) => Boolean(p.eventMeta)).slice(0, 2);

  return (
    <aside className="hidden lg:flex flex-col gap-3 sticky top-4 self-start">
      {/* Pinned Official Announcements */}
      <div style={{ '--neon-accent': '#C68A32' } as React.CSSProperties} className={`p-4 ${cardSurface} space-y-3`}>
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
          <Pin className="w-3.5 h-3.5 text-amber-500" />
          <span>Comunicados Fijados</span>
        </h4>

        {pinnedOrUrgent.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            No hay avisos fijados en este momento.
          </p>
        ) : (
          <div className="space-y-2.5">
            {pinnedOrUrgent.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onJumpToPost(p.id)}
                className="w-full text-left p-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] hover:bg-slate-100 dark:hover:bg-white/[0.06] transition cursor-pointer space-y-1"
              >
                <p className="text-xs font-bold line-clamp-2 leading-snug">
                  {p.title || p.body}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {p.authorName} · {p.audienceSegment}
                </p>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Upcoming Club Events */}
      {upcomingEvents.length > 0 && (
        <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`p-4 ${cardSurface} space-y-3`}>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#1877F2]" />
            <span>Agenda Próxima</span>
          </h4>
          <div className="space-y-2">
            {upcomingEvents.map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => onJumpToPost(ev.id)}
                className="w-full text-left p-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] hover:bg-slate-100 dark:hover:bg-white/[0.06] transition cursor-pointer space-y-0.5"
              >
                <p className="text-xs font-bold line-clamp-1">{ev.title || ev.body}</p>
                <p className="text-[11px] text-[#1877F2] dark:text-sky-400 font-medium">
                  {ev.eventMeta?.dateLabel}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {ev.eventMeta?.location} · {ev.eventMeta?.rsvpGoingUids.length ?? 0} asistentes
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Active Polls */}
      {activePolls.length > 0 && (
        <div style={{ '--neon-accent': '#C96846' } as React.CSSProperties} className={`p-4 ${cardSurface} space-y-3`}>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <BarChart3 className="w-3.5 h-3.5 text-amber-500" />
            <span>Encuestas Abiertas</span>
          </h4>
          <div className="space-y-2">
            {activePolls.map((pl) => {
              const votes = pl.poll?.options.reduce((a, o) => a + o.voterUids.length, 0) ?? 0;
              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => onJumpToPost(pl.id)}
                  className="w-full text-left p-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] hover:bg-slate-100 dark:hover:bg-white/[0.06] transition cursor-pointer space-y-0.5"
                >
                  <p className="text-xs font-bold line-clamp-2">{pl.poll?.question}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {votes} votos registrados · {pl.audienceSegment}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Active Peers Summary */}
      <div style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties} className={`p-4 ${cardSurface} space-y-1.5`}>
        <div className="flex items-center justify-between text-xs font-bold">
          <span>Comunidad en vivo</span>
          <span className="text-emerald-500 font-mono">{Math.max(1, onlinePeersCount)} activos</span>
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          Muro sincronizado en tiempo real para {institutionName}.
        </p>
      </div>
    </aside>
  );
};
