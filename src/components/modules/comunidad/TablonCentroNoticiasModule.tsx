import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Newspaper,
  Pin,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  BoardTaskPriority,
  BoardTaskRecord,
  BoardTaskStatus,
  ComunidadStoreState,
  MURO_MEDIA_PRESETS,
} from '../../../lib/comunidadUtils';
import { useSportPro } from '../../../context/SportProContext';

interface TablonCentroNoticiasModuleProps {
  store: ComunidadStoreState;
  updateStore: (updater: (prev: ComunidadStoreState) => ComunidadStoreState) => void;
  onSync: (title: string, subtitle: string, metric?: string) => void;
  onToast: (msg: string) => void;
  isDark: boolean;
}

type NewsroomViewMode = 'editorial' | 'announcements' | 'tasks' | 'kanban';

const COVER_PRESETS: { label: string; url: string }[] = [
  { label: 'Sala de Prensa', url: MURO_MEDIA_PRESETS.pressBriefing },
  { label: 'Campus Central', url: MURO_MEDIA_PRESETS.academyCampus },
  { label: 'Entrenamiento', url: MURO_MEDIA_PRESETS.trainingSunset },
  { label: 'Estadio', url: MURO_MEDIA_PRESETS.matchdayHuddle },
  { label: 'Sin portada', url: '' },
];

export const TablonCentroNoticiasModule: React.FC<TablonCentroNoticiasModuleProps> = ({
  store,
  updateStore,
  onSync,
  onToast,
  isDark,
}) => {
  const { activeInstitution, user } = useSportPro();

  const [viewMode, setViewMode] = useState<NewsroomViewMode>('editorial');
  const [areaFilter, setAreaFilter] = useState<string>('Todas');
  const [statusFilter, setStatusFilter] = useState<'Todos' | BoardTaskStatus>('Todos');
  const [searchQuery, setSearchQuery] = useState('');

  // Composer Modal
  const [composerOpen, setComposerOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskSummary, setTaskSummary] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskAssignee, setTaskAssignee] = useState('Secretaría Técnica');
  const [taskArea, setTaskArea] = useState('Competencias');
  const [taskPriority, setTaskPriority] = useState<BoardTaskPriority>('Media');
  const [taskDue, setTaskDue] = useState(new Date().toISOString().slice(0, 10));
  const [taskAnnouncement, setTaskAnnouncement] = useState(true);
  const [taskPinned, setTaskPinned] = useState(false);
  const [taskCover, setTaskCover] = useState(MURO_MEDIA_PRESETS.pressBriefing);

  // Article / Task Reader Modal
  const [readerItemId, setReaderItemId] = useState<string | null>(null);

  const surface = isDark
    ? 'sp-neon-card text-slate-100'
    : 'rounded-2xl border bg-white border-slate-200/80 text-slate-900 shadow-[var(--sp-card-shadow)]';
  const modalCard = isDark
    ? 'rounded-2xl bg-[#121722] border border-white/[0.10] text-slate-100 shadow-2xl'
    : 'rounded-2xl bg-white border border-slate-200 text-slate-900 shadow-2xl';
  const mutedSurface = isDark
    ? 'bg-[#0B0E14] border-white/[0.08]'
    : 'bg-slate-50 border-slate-200/80';
  const inputCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-100 placeholder-slate-500 focus:border-rose-500/50'
    : 'bg-slate-50 border-slate-200/80 text-slate-900 placeholder-slate-400 focus:border-rose-500/50';

  const editionDateLabel = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('es-AR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(new Date());
    } catch {
      return new Date().toISOString().slice(0, 10);
    }
  }, []);

  const availableAreas = useMemo(() => {
    const set = new Set<string>(['Todas']);
    for (const t of store.tasks) {
      if (t.areaTag) set.add(t.areaTag);
    }
    return Array.from(set);
  }, [store.tasks]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = store.tasks.filter((t) => {
      if (viewMode === 'announcements' && !t.isAnnouncement) return false;
      if (viewMode === 'tasks' && t.isAnnouncement) return false;
      if (areaFilter !== 'Todas' && t.areaTag !== areaFilter) return false;
      if (statusFilter !== 'Todos' && t.status !== statusFilter) return false;
      if (q) {
        const hay = `${t.title} ${t.summary || ''} ${t.description} ${t.assignee} ${t.areaTag}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      if (a.pinned !== b.pinned) return Number(b.pinned) - Number(a.pinned);
      if (a.isAnnouncement !== b.isAnnouncement) return Number(b.isAnnouncement) - Number(a.isAnnouncement);
      return b.id.localeCompare(a.id);
    });
  }, [store.tasks, viewMode, areaFilter, statusFilter, searchQuery]);

  const stats = useMemo(() => {
    const total = store.tasks.length;
    const announcements = store.tasks.filter((t) => t.isAnnouncement).length;
    const pending = store.tasks.filter((t) => t.status === 'Pendiente').length;
    const inProgress = store.tasks.filter((t) => t.status === 'En Progreso').length;
    const completed = store.tasks.filter((t) => t.status === 'Completada').length;
    return { total, announcements, pending, inProgress, completed };
  }, [store.tasks]);

  const readerItem = useMemo(
    () => (readerItemId ? store.tasks.find((t) => t.id === readerItemId) ?? null : null),
    [readerItemId, store.tasks]
  );

  const handleCreateItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    const newItem: BoardTaskRecord = {
      id: `tsk_${Date.now()}`,
      title: taskTitle.trim(),
      summary: taskSummary.trim() || taskDesc.trim().slice(0, 120) || 'Actualización institucional.',
      description: taskDesc.trim() || 'Seguimiento operativo en el centro de noticias del club.',
      author: user?.displayName || taskAssignee.trim() || 'Redacción Institucional',
      coverImage: taskCover || undefined,
      readConfirmedByMe: true,
      readCount: 1,
      totalTarget: 32,
      assignee: taskAssignee.trim() || 'Equipo',
      areaTag: taskArea.trim() || 'General',
      dueDateISO: taskDue,
      priority: taskPriority,
      status: 'Pendiente',
      pinned: taskPinned,
      isAnnouncement: taskAnnouncement,
    };
    updateStore((prev) => ({ ...prev, tasks: [newItem, ...prev.tasks] }));
    onSync(
      `${newItem.isAnnouncement ? 'Comunicado' : 'Tarea'}: ${newItem.title}`,
      `${newItem.assignee} · ${newItem.areaTag}`,
      newItem.priority
    );
    setTaskTitle('');
    setTaskSummary('');
    setTaskDesc('');
    setTaskPinned(false);
    setComposerOpen(false);
    onToast('Publicado en el Centro de Noticias y Tablón.');
  };

  const cycleStatus = (id: string) => {
    const nextMap: Record<BoardTaskStatus, BoardTaskStatus> = {
      Pendiente: 'En Progreso',
      'En Progreso': 'Completada',
      Completada: 'Pendiente',
    };
    updateStore((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, status: nextMap[t.status] } : t)),
    }));
  };

  const togglePin = (id: string) => {
    updateStore((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, pinned: !t.pinned } : t)),
    }));
  };

  const confirmRead = (id: string) => {
    updateStore((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === id && !t.readConfirmedByMe
          ? {
              ...t,
              readConfirmedByMe: true,
              readCount: (t.readCount || 0) + 1,
            }
          : t
      ),
    }));
    onToast('Lectura confirmada en el registro editorial.');
  };

  const deleteItem = (id: string) => {
    updateStore((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }));
    if (readerItemId === id) setReaderItemId(null);
    onToast('Elemento eliminado del tablón.');
  };

  const priorityTone = (priority: BoardTaskPriority) => {
    if (priority === 'Alta') return 'text-rose-600 dark:text-rose-400';
    if (priority === 'Media') return 'text-amber-600 dark:text-amber-400';
    return 'text-emerald-600 dark:text-emerald-400';
  };

  const statusLabelTone = (status: BoardTaskStatus) => {
    if (status === 'Completada') return 'text-emerald-600 dark:text-emerald-400';
    if (status === 'En Progreso') return 'text-sky-600 dark:text-sky-400';
    return 'text-slate-500 dark:text-slate-400';
  };

  const leadStory = filteredTasks[0] ?? null;
  const secondaryStories = filteredTasks.slice(1, 3);
  const archiveItems = filteredTasks.slice(3);

  return (
    <div className="space-y-6">
      {/* Editorial Newsroom Masthead */}
      <header style={{ '--neon-accent': '#C83246' } as React.CSSProperties} className={`p-6 space-y-5 ${surface}`}>
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 dark:border-white/[0.08] pb-5">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-slate-900 dark:text-slate-200">
                {activeInstitution.name}
              </span>
              <span aria-hidden="true">·</span>
              <span className="capitalize">{editionDateLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{stats.announcements} comunicados activos</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-balance">
              Centro de Noticias y Coordinación Institucional
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-2xl">
              Edición diaria de comunicados oficiales, circulares prioritarias y seguimiento operativo por área.
            </p>
          </div>

          <div className="flex items-center gap-2.5 print:hidden">
            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-semibold text-xs flex items-center gap-2 cursor-pointer hover:opacity-90 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Redactar Comunicado / Tarea</span>
            </button>
          </div>
        </div>

        {/* Utility Toolbar: View Mode + Area Filter + Search */}
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div
            className={`flex items-center gap-1 p-1 rounded-lg border ${
              isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-100 border-slate-200/80'
            }`}
          >
            {(
              [
                { id: 'editorial', label: 'Portada Editorial', icon: Newspaper },
                { id: 'announcements', label: 'Comunicados', icon: BookOpen },
                { id: 'tasks', label: 'Tareas', icon: ClipboardList },
                { id: 'kanban', label: 'Tablero Kanban', icon: ArrowRight },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = viewMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setViewMode(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? isDark
                        ? 'bg-[#182032] text-white'
                        : 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium outline-none ${inputCls}`}
            >
              {availableAreas.map((area) => (
                <option key={area} value={area}>
                  {area === 'Todas' ? 'Todas las áreas' : area}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'Todos' | BoardTaskStatus)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium outline-none ${inputCls}`}
            >
              <option value="Todos">Todos los estados</option>
              <option value="Pendiente">Pendiente</option>
              <option value="En Progreso">En Progreso</option>
              <option value="Completada">Completada</option>
            </select>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar titular o responsable..."
                className={`pl-8 pr-3 py-1.5 rounded-lg border text-xs w-48 outline-none ${inputCls}`}
              />
            </div>
          </div>
        </div>
      </header>

      {/* Empty State */}
      {filteredTasks.length === 0 ? (
        <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`p-12 text-center space-y-3 ${surface}`}>
          <p className="text-base font-bold">No hay comunicados o tareas con estos filtros</p>
          <p className="text-xs text-slate-500">
            Ajustá los filtros de área y estado o redactá una nueva edición para el tablón.
          </p>
          <button
            type="button"
            onClick={() => {
              setAreaFilter('Todas');
              setStatusFilter('Todos');
              setSearchQuery('');
              setViewMode('editorial');
            }}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold cursor-pointer"
          >
            Restablecer portada
          </button>
        </div>
      ) : viewMode === 'kanban' ? (
        /* Kanban Operational Board View */
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {(['Pendiente', 'En Progreso', 'Completada'] as BoardTaskStatus[]).map((statusCol) => {
            const colItems = filteredTasks.filter((t) => t.status === statusCol);
            return (
              <div
                key={statusCol}
                style={{ '--neon-accent': statusCol === 'Completada' ? '#2E8B6D' : statusCol === 'En Progreso' ? '#3B7DDD' : '#C68A32' } as React.CSSProperties}
                className={`p-5 space-y-3 ${surface}`}
              >
                <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/[0.08]">
                  <h3 className="text-xs font-bold tracking-wide">{statusCol}</h3>
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    {colItems.length}
                  </span>
                </div>

                {colItems.length === 0 ? (
                  <p className="text-xs text-slate-500 py-8 text-center">Sin elementos en esta columna.</p>
                ) : (
                  <div className="space-y-3">
                    {colItems.map((item) => (
                      <div
                        key={item.id}
                        className={`p-4 rounded-xl border space-y-2.5 ${mutedSurface}`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                          <div className="flex items-center gap-1.5 min-w-0 truncate">
                            <span className={`font-semibold ${priorityTone(item.priority)}`}>
                              {item.priority}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{item.areaTag}</span>
                            {item.isAnnouncement && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-semibold text-sky-500">Comunicado</span>
                              </>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0 print:hidden">
                            <button
                              type="button"
                              onClick={() => togglePin(item.id)}
                              className={`p-1 rounded cursor-pointer ${
                                item.pinned ? 'text-amber-500' : 'text-slate-400 hover:text-slate-200'
                              }`}
                              title="Fijar"
                            >
                              <Pin className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteItem(item.id)}
                              className="p-1 rounded text-slate-400 hover:text-rose-500 cursor-pointer"
                              title="Eliminar"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setReaderItemId(item.id)}
                          className="text-left block w-full cursor-pointer group"
                        >
                          <h4 className="text-sm font-bold leading-snug group-hover:text-sky-500 transition-colors">
                            {item.title}
                          </h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                            {item.summary || item.description}
                          </p>
                        </button>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 dark:border-white/[0.08] text-[11px]">
                          <span className="text-slate-500 truncate">
                            {item.assignee} · <span className="font-mono tabular-nums">{item.dueDateISO}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => cycleStatus(item.id)}
                            className="text-sky-600 dark:text-sky-400 font-semibold hover:underline flex items-center gap-1 cursor-pointer shrink-0 print:hidden"
                          >
                            <span>Avanzar</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* Modern Newsroom 3-Tier Editorial Front Page */
        <div className="space-y-6">
          {/* Tier 1: Lead Story Hero Split */}
          {leadStory && (
            <article
              style={{ '--neon-accent': leadStory.priority === 'Alta' ? '#C83246' : '#3B7DDD' } as React.CSSProperties}
              className={`overflow-hidden ${surface}`}
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                <div className="lg:col-span-5 min-h-[240px] lg:min-h-[340px] bg-slate-900 relative overflow-hidden">
                  {leadStory.coverImage ? (
                    <img
                      src={leadStory.coverImage}
                      alt={leadStory.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-slate-800 via-slate-900 to-black p-8 flex flex-col justify-between text-white">
                      <span className="text-xs text-white/60">{leadStory.areaTag}</span>
                      <p className="text-2xl font-display font-bold leading-tight">
                        {leadStory.title}
                      </p>
                      <span className="text-xs text-white/60">{activeInstitution.name}</span>
                    </div>
                  )}
                </div>

                <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {leadStory.isAnnouncement ? 'Edición Principal' : 'Prioridad Operativa'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{leadStory.areaTag}</span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-semibold ${priorityTone(leadStory.priority)}`}>
                          Prioridad {leadStory.priority}
                        </span>
                        {leadStory.pinned && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-amber-500 font-semibold">Fijado en portada</span>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-1 print:hidden">
                        <button
                          type="button"
                          onClick={() => togglePin(leadStory.id)}
                          title="Fijar / Desfijar"
                          className={`p-1.5 rounded-lg border border-slate-200 dark:border-white/[0.08] cursor-pointer ${
                            leadStory.pinned ? 'text-amber-500' : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteItem(leadStory.id)}
                          title="Eliminar"
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-white/[0.08] text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setReaderItemId(leadStory.id)}
                      className="text-left block group cursor-pointer"
                    >
                      <h3 className="text-2xl sm:text-3xl font-display font-bold leading-tight tracking-tight text-balance group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors">
                        {leadStory.title}
                      </h3>
                    </button>

                    <p className="text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300 max-w-2xl">
                      {leadStory.summary || leadStory.description}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>Por {leadStory.author || leadStory.assignee}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{leadStory.dueDateISO}</span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-semibold ${statusLabelTone(leadStory.status)}`}>
                        {leadStory.status}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 print:hidden">
                      <button
                        type="button"
                        onClick={() => setReaderItemId(leadStory.id)}
                        className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Leer completo
                      </button>

                      {leadStory.isAnnouncement ? (
                        <button
                          type="button"
                          disabled={leadStory.readConfirmedByMe}
                          onClick={() => confirmRead(leadStory.id)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                            leadStory.readConfirmedByMe
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                              : 'bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>
                            {leadStory.readConfirmedByMe ? 'Lectura confirmada' : 'Confirmar lectura'}
                          </span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => cycleStatus(leadStory.id)}
                          className="px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <span>Avanzar estado</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </article>
          )}

          {/* Tier 2: Secondary Featured Dispatches */}
          {secondaryStories.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {secondaryStories.map((item) => (
                <article
                  key={item.id}
                  style={{ '--neon-accent': item.priority === 'Alta' ? '#C83246' : '#735EC2' } as React.CSSProperties}
                  className={`overflow-hidden flex flex-col justify-between ${surface}`}
                >
                  {item.coverImage && (
                    <div className="h-44 w-full bg-slate-900 overflow-hidden">
                      <img
                        src={item.coverImage}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <div className="flex items-center gap-2 truncate">
                          <span>{item.isAnnouncement ? 'Comunicado' : 'Tarea'}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.areaTag}</span>
                          <span aria-hidden="true">·</span>
                          <span className={`font-semibold ${priorityTone(item.priority)}`}>
                            {item.priority}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => togglePin(item.id)}
                          className={`p-1 rounded cursor-pointer print:hidden ${
                            item.pinned ? 'text-amber-500' : 'text-slate-400'
                          }`}
                          title="Fijar"
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setReaderItemId(item.id)}
                        className="text-left block group cursor-pointer"
                      >
                        <h3 className="text-lg font-display font-bold leading-snug text-balance group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors">
                          {item.title}
                        </h3>
                      </button>

                      <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300 line-clamp-3">
                        {item.summary || item.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-slate-500 dark:text-slate-400">
                        {item.assignee} · <span className="font-mono tabular-nums">{item.dueDateISO}</span>
                      </span>

                      <div className="flex items-center gap-3 print:hidden">
                        <span className={`font-semibold ${statusLabelTone(item.status)}`}>
                          {item.status}
                        </span>
                        <button
                          type="button"
                          onClick={() => cycleStatus(item.id)}
                          className="font-semibold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                        >
                          Cambiar estado
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* Tier 3: Editorial Dispatch Archive (8 cols) + Operational Digest Rail (4 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`lg:col-span-8 p-6 space-y-4 ${surface}`}>
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/[0.08] pb-3">
                <h3 className="text-sm font-display font-bold">
                  Despacho General y Seguimiento por Sector
                </h3>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {filteredTasks.length} notas
                </span>
              </div>

              <div className="divide-y divide-slate-200 dark:divide-white/10">
                {(archiveItems.length > 0 ? archiveItems : filteredTasks).map((item) => (
                  <div
                    key={item.id}
                    className="py-4 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {item.isAnnouncement ? 'Circular Oficial' : 'Tarea Operativa'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{item.areaTag}</span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-semibold ${priorityTone(item.priority)}`}>
                          {item.priority}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{item.dueDateISO}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setReaderItemId(item.id)}
                        className="text-left block group cursor-pointer"
                      >
                        <h4 className="text-sm sm:text-base font-bold leading-snug group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors">
                          {item.title}
                        </h4>
                      </button>

                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                        {item.summary || item.description}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 print:hidden">
                      <button
                        type="button"
                        onClick={() => cycleStatus(item.id)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap ${
                          item.status === 'Completada'
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                            : item.status === 'En Progreso'
                            ? 'border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-400'
                            : 'border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {item.status}
                      </button>
                      <button
                        type="button"
                        onClick={() => setReaderItemId(item.id)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/[0.08] text-xs font-semibold hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer whitespace-nowrap"
                      >
                        Abrir
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteItem(item.id)}
                        aria-label="Eliminar"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Right Margin Digest & Summary */}
            <aside className="lg:col-span-4 space-y-5">
              <div style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties} className={`p-6 space-y-4 ${surface}`}>
                <h3 className="text-sm font-display font-bold border-b border-slate-200 dark:border-white/[0.08] pb-2.5">
                  Resumen de Redacción
                </h3>
                <dl className="grid grid-cols-2 gap-4">
                  <div>
                    <dt className="text-xs text-slate-500">Pendientes</dt>
                    <dd className="text-2xl font-bold font-mono tabular-nums mt-0.5">
                      {stats.pending}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">En Curso</dt>
                    <dd className="text-2xl font-bold font-mono tabular-nums text-sky-500 mt-0.5">
                      {stats.inProgress}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Completadas</dt>
                    <dd className="text-2xl font-bold font-mono tabular-nums text-emerald-500 mt-0.5">
                      {stats.completed}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Comunicados</dt>
                    <dd className="text-2xl font-bold font-mono tabular-nums mt-0.5">
                      {stats.announcements}
                    </dd>
                  </div>
                </dl>
              </div>

              <div style={{ '--neon-accent': '#C68A32' } as React.CSSProperties} className={`p-6 space-y-3 ${surface}`}>
                <h3 className="text-sm font-display font-bold border-b border-slate-200 dark:border-white/[0.08] pb-2.5">
                  Agenda de Vencimientos
                </h3>
                <div className="space-y-3">
                  {store.tasks.slice(0, 4).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setReaderItemId(t.id)}
                      className="w-full text-left flex items-start justify-between gap-3 group cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate group-hover:text-sky-500 transition-colors">
                          {t.title}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {t.assignee} · {t.areaTag}
                        </p>
                      </div>
                      <span className="text-[11px] font-mono tabular-nums text-slate-500 shrink-0 flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        <span>{t.dueDateISO.slice(5)}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </div>
      )}

      {/* Composer Modal */}
      {composerOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className={`w-full max-w-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto ${modalCard}`}>
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/[0.08] pb-3">
              <h2 className="text-base font-display font-bold">
                Redactar Comunicado o Tarea de Tablón
              </h2>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateItem} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTaskAnnouncement(true)}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                    taskAnnouncement
                      ? 'border-sky-500 bg-sky-500/15 text-sky-500'
                      : 'border-slate-200 dark:border-white/[0.08]'
                  }`}
                >
                  Comunicado Oficial
                </button>
                <button
                  type="button"
                  onClick={() => setTaskAnnouncement(false)}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                    !taskAnnouncement
                      ? 'border-sky-500 bg-sky-500/15 text-sky-500'
                      : 'border-slate-200 dark:border-white/[0.08]'
                  }`}
                >
                  Tarea Operativa
                </button>
              </div>

              <input
                type="text"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="Titular principal..."
                required
                className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-semibold ${inputCls}`}
              />

              <input
                type="text"
                value={taskSummary}
                onChange={(e) => setTaskSummary(e.target.value)}
                placeholder="Bajada editorial / resumen ejecutivo (1-2 líneas)..."
                className={`w-full px-3.5 py-2 rounded-xl border text-xs ${inputCls}`}
              />

              <textarea
                rows={4}
                value={taskDesc}
                onChange={(e) => setTaskDesc(e.target.value)}
                placeholder="Desarrollo completo de la nota o instrucciones de la tarea..."
                className={`w-full px-3.5 py-2.5 rounded-xl border text-xs ${inputCls}`}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={taskAssignee}
                  onChange={(e) => setTaskAssignee(e.target.value)}
                  placeholder="Responsable / Emisor"
                  className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                />
                <input
                  type="text"
                  value={taskArea}
                  onChange={(e) => setTaskArea(e.target.value)}
                  placeholder="Área / Sector"
                  className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                />
                <select
                  value={taskPriority}
                  onChange={(e) => setTaskPriority(e.target.value as BoardTaskPriority)}
                  className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                >
                  <option value="Alta">Prioridad Alta</option>
                  <option value="Media">Prioridad Media</option>
                  <option value="Baja">Prioridad Baja</option>
                </select>
                <input
                  type="date"
                  value={taskDue}
                  onChange={(e) => setTaskDue(e.target.value)}
                  className={`px-3 py-2 rounded-xl border text-xs font-mono ${inputCls}`}
                />
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-slate-500">Imagen editorial de portada:</p>
                <div className="flex flex-wrap gap-1.5">
                  {COVER_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setTaskCover(preset.url)}
                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-medium cursor-pointer ${
                        taskCover === preset.url
                          ? 'border-sky-500 bg-sky-500/15 text-sky-500'
                          : 'border-slate-200 dark:border-white/[0.08]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-500 cursor-pointer">
                <input
                  type="checkbox"
                  checked={taskPinned}
                  onChange={(e) => setTaskPinned(e.target.checked)}
                />
                <span>Fijar como nota principal de portada</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/[0.08] text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold cursor-pointer"
                >
                  Publicar en Centro de Noticias
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Long-Form Editorial Reader Modal */}
      {readerItem && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setReaderItemId(null)}
        >
          <article
            className={`w-full max-w-2xl overflow-hidden max-h-[90vh] overflow-y-auto ${modalCard}`}
            onClick={(e) => e.stopPropagation()}
          >
            {readerItem.coverImage && (
              <div className="h-56 w-full bg-slate-900 overflow-hidden">
                <img
                  src={readerItem.coverImage}
                  alt={readerItem.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="p-6 sm:p-8 space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {readerItem.isAnnouncement ? 'Comunicado Oficial' : 'Tarea Operativa'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{readerItem.areaTag}</span>
                    <span aria-hidden="true">·</span>
                    <span className={`font-semibold ${priorityTone(readerItem.priority)}`}>
                      Prioridad {readerItem.priority}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{readerItem.dueDateISO}</span>
                  </div>
                  <h2 className="text-2xl font-display font-bold leading-tight text-balance">
                    {readerItem.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setReaderItemId(null)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {readerItem.summary && (
                <p className="text-sm sm:text-base font-medium text-slate-600 dark:text-slate-300 leading-relaxed border-y border-slate-200 dark:border-white/[0.08] py-3">
                  {readerItem.summary}
                </p>
              )}

              <p className="text-sm leading-loose text-slate-700 dark:text-slate-200 max-w-prose">
                {readerItem.description}
              </p>

              <div className="pt-4 border-t border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-slate-500">
                  Responsable: <span className="font-semibold text-slate-900 dark:text-slate-200">{readerItem.assignee}</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>Estado: </span>
                  <span className={`font-semibold ${statusLabelTone(readerItem.status)}`}>
                    {readerItem.status}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => cycleStatus(readerItem.id)}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold cursor-pointer"
                  >
                    Cambiar estado
                  </button>
                  {readerItem.isAnnouncement && (
                    <button
                      type="button"
                      disabled={readerItem.readConfirmedByMe}
                      onClick={() => confirmRead(readerItem.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 ${
                        readerItem.readConfirmedByMe
                          ? 'bg-emerald-500/15 text-emerald-500'
                          : 'bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>
                        {readerItem.readConfirmedByMe ? 'Lectura confirmada' : 'Confirmar lectura'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </article>
        </div>
      )}
    </div>
  );
};
