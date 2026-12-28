import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  ArrowUpRight,
  Bell,
  BellOff,
  Check,
  CheckCheck,
  Clock,
  MailOpen,
  Moon,
  Pin,
  Plus,
  Search,
  Settings2,
  ShieldAlert,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useSportPro } from '../context/SportProContext';
import { AlertCategory } from '../types/sportpro';
import { HelpInfoButton } from './help/HelpInfoButton';

type DrawerFilter = 'active' | 'unread' | 'pinned' | 'personal';

const QUICK_CATEGORIES: AlertCategory[] = [
  'Sistema',
  'Salud & Médica',
  'Tesorería & Cuotas',
  'Rendimiento & GPS',
  'Infraestructura',
  'Asistencia',
  'Seguridad & SOS',
];

function formatRelative(iso: string): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return 'Reciente';
  const diffMin = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (diffMin < 1) return 'Ahora';
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  return new Date(ts).toLocaleDateString('es-AR', { day: '2-digit', month: 'short' });
}

export const NotificationsSlideDrawer: React.FC = () => {
  const {
    user,
    activeInstitution,
    notificationsDrawerOpen,
    setNotificationsDrawerOpen,
    notifications,
    unreadNotificationsCount,
    userNotifPrefs,
    isQuietHoursNow,
    updateUserNotifPrefs,
    markAllNotificationsRead,
    markNotificationRead,
    togglePinNotification,
    snoozeNotification,
    archiveNotification,
    createPersonalReminder,
    setAlertCenterInitialTab,
    navigateTo,
    theme,
  } = useSportPro();

  const isDark = theme === 'dark';
  const [filter, setFilter] = useState<DrawerFilter>('active');
  const [search, setSearch] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [showQuickReminder, setShowQuickReminder] = useState(false);
  const [remTitle, setRemTitle] = useState('');
  const [remBody, setRemBody] = useState('');
  const [remLevel, setRemLevel] = useState<'info' | 'warning' | 'critical'>('info');
  const [remCategory, setRemCategory] = useState<AlertCategory>('Sistema');

  useEffect(() => {
    if (!notificationsDrawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotificationsDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [notificationsDrawerOpen, setNotificationsDrawerOpen]);

  const scoped = useMemo(
    () =>
      notifications.filter(
        (n) =>
          (!n.institutionId || n.institutionId === activeInstitution.id) &&
          !n.archived &&
          n.status !== 'resolved'
      ),
    [notifications, activeInstitution.id]
  );

  const counts = useMemo(
    () => ({
      active: scoped.length,
      unread: scoped.filter((n) => !n.read && !n.mutedByCategoryOrModule).length,
      pinned: scoped.filter((n) => n.pinned).length,
      personal: scoped.filter((n) => n.isPersonalReminder).length,
    }),
    [scoped]
  );

  const visibleList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scoped.filter((n) => {
      if (filter === 'unread' && n.read) return false;
      if (filter === 'pinned' && !n.pinned) return false;
      if (filter === 'personal' && !n.isPersonalReminder) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.body.toLowerCase().includes(q) ||
        (n.category ?? '').toLowerCase().includes(q)
      );
    });
  }, [scoped, filter, search]);

  if (!notificationsDrawerOpen) return null;

  const handleCreateQuickReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!remTitle.trim()) return;
    createPersonalReminder({
      title: remTitle.trim(),
      body: remBody.trim() || 'Recordatorio personal.',
      level: remLevel,
      category: remCategory,
    });
    setRemTitle('');
    setRemBody('');
    setShowQuickReminder(false);
    setFilter('personal');
  };

  return (
    <div
      className="fixed inset-0 z-50"
      onClick={(e) => {
        if (e.target === e.currentTarget) setNotificationsDrawerOpen(false);
      }}
    >
      <section
        role="dialog"
        aria-label="Centro de Notificaciones Personal"
        className={`fixed top-[60px] right-3 sm:right-5 w-[360px] max-w-[calc(100vw-1.5rem)] max-h-[min(490px,calc(100vh-5rem))] rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${
          isDark
            ? 'bg-[#0F141E] border-white/[0.12] text-slate-100'
            : 'bg-white border-slate-200/90 text-slate-900'
        }`}
      >
        {/* Compact Header */}
        <div
          className={`px-3.5 py-2.5 border-b space-y-2 ${
            isDark ? 'border-white/[0.08] bg-[#121722]' : 'border-slate-200/80 bg-slate-50/80'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="text-xs font-display font-bold tracking-tight">
                  Notificaciones
                </h3>
                <HelpInfoButton helpId="alertas" size="xs" />
                {unreadNotificationsCount > 0 && (
                  <span className="font-mono text-[11px] font-bold text-rose-500 tabular-nums">
                    · {unreadNotificationsCount}
                  </span>
                )}
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                {user?.displayName || 'Usuario'} · {activeInstitution.code}
              </p>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setShowSearch((v) => !v)}
                title="Buscar en notificaciones"
                className={`p-1 rounded-md border cursor-pointer transition-colors ${
                  showSearch
                    ? 'border-rose-500/40 bg-rose-500/10 text-rose-500'
                    : isDark
                    ? 'border-white/10 text-slate-400 hover:text-white'
                    : 'border-slate-200 text-slate-500 hover:text-slate-900'
                }`}
              >
                <Search className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setShowQuickReminder((v) => !v)}
                title="Nuevo recordatorio privado"
                className={`p-1 rounded-md border cursor-pointer transition-colors ${
                  showQuickReminder
                    ? 'border-violet-500/40 bg-violet-500/10 text-violet-500'
                    : isDark
                    ? 'border-white/10 text-slate-400 hover:text-white'
                    : 'border-slate-200 text-slate-500 hover:text-slate-900'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() =>
                  updateUserNotifPrefs({ dndEnabled: !userNotifPrefs.dndEnabled })
                }
                title={isQuietHoursNow ? 'No Molestar activo' : 'Activar No Molestar'}
                className={`p-1 rounded-md border cursor-pointer transition-colors ${
                  isQuietHoursNow
                    ? 'border-amber-500/40 bg-amber-500/15 text-amber-500'
                    : isDark
                    ? 'border-white/10 text-slate-400 hover:text-white'
                    : 'border-slate-200 text-slate-500 hover:text-slate-900'
                }`}
              >
                {isQuietHoursNow ? <Moon className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
              </button>

              <button
                type="button"
                onClick={() =>
                  updateUserNotifPrefs({ soundEnabled: !userNotifPrefs.soundEnabled })
                }
                title={userNotifPrefs.soundEnabled ? 'Silenciar sonidos' : 'Activar sonidos'}
                className={`p-1 rounded-md border cursor-pointer transition-colors ${
                  isDark
                    ? 'border-white/10 text-slate-400 hover:text-white'
                    : 'border-slate-200 text-slate-500 hover:text-slate-900'
                }`}
              >
                {userNotifPrefs.soundEnabled ? (
                  <Volume2 className="w-3.5 h-3.5 text-emerald-500" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setNotificationsDrawerOpen(false)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
                aria-label="Cerrar notificaciones"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {isQuietHoursNow && (
            <div
              className={`px-2.5 py-1 rounded-md border text-[10px] flex items-center justify-between gap-2 ${
                isDark
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                  : 'bg-amber-50 border-amber-200 text-amber-800'
              }`}
            >
              <span className="flex items-center gap-1 truncate">
                <BellOff className="w-3 h-3 shrink-0" />
                <span>
                  {userNotifPrefs.dndEnabled
                    ? 'No Molestar activo'
                    : `Silencio (${userNotifPrefs.quietHoursStart}–${userNotifPrefs.quietHoursEnd})`}
                </span>
              </span>
              {userNotifPrefs.dndEnabled && (
                <button
                  type="button"
                  onClick={() => updateUserNotifPrefs({ dndEnabled: false })}
                  className="font-semibold underline cursor-pointer shrink-0"
                >
                  Reanudar
                </button>
              )}
            </div>
          )}

          {/* Compact Filter Pills + Mark Read */}
          <div className="flex items-center justify-between gap-1.5">
            <div
              className={`flex items-center p-0.5 rounded-lg border text-[10px] overflow-x-auto ${
                isDark ? 'bg-[#0B0E14] border-white/10' : 'bg-white border-slate-200'
              }`}
            >
              {([
                { id: 'active', label: 'Activas', count: counts.active },
                { id: 'unread', label: 'Sin leer', count: counts.unread },
                { id: 'pinned', label: 'Fijadas', count: counts.pinned },
                { id: 'personal', label: 'Mías', count: counts.personal },
              ] as const).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-2 py-0.5 rounded-md cursor-pointer transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 ${
                    filter === tab.id
                      ? 'bg-rose-600 text-white font-semibold'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="font-mono tabular-nums opacity-80">{tab.count}</span>
                </button>
              ))}
            </div>

            {counts.unread > 0 && (
              <button
                type="button"
                onClick={markAllNotificationsRead}
                title="Marcar todas como leídas"
                className="px-1.5 py-0.5 rounded-md text-[10px] font-medium text-rose-500 hover:bg-rose-500/10 cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <CheckCheck className="w-3 h-3" />
                <span>Leídas</span>
              </button>
            )}
          </div>

          {/* Optional Search Input */}
          {showSearch && (
            <div className="relative">
              <Search className="w-3 h-3 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar alertas..."
                className={`w-full pl-7 pr-2.5 py-1 rounded-lg border text-[11px] outline-none focus:border-rose-500 ${
                  isDark
                    ? 'bg-[#0B0E14] border-white/10 text-white'
                    : 'bg-white border-slate-200 text-slate-900'
                }`}
              />
            </div>
          )}

          {/* Inline Compact Reminder Composer */}
          {showQuickReminder && (
            <form
              onSubmit={handleCreateQuickReminder}
              className={`p-2.5 rounded-xl border space-y-1.5 text-[11px] ${
                isDark ? 'bg-[#0B0E14] border-white/10' : 'bg-white border-slate-200'
              }`}
            >
              <span className="font-semibold flex items-center gap-1 text-violet-500">
                <Sparkles className="w-3 h-3" />
                <span>Recordatorio privado</span>
              </span>
              <input
                type="text"
                required
                value={remTitle}
                onChange={(e) => setRemTitle(e.target.value)}
                placeholder="Título del recordatorio..."
                className={`w-full px-2 py-1 rounded-md border text-[11px] outline-none focus:border-violet-500 ${
                  isDark ? 'bg-[#121722] border-white/10 text-white' : 'bg-slate-50 border-slate-200'
                }`}
              />
              <input
                type="text"
                value={remBody}
                onChange={(e) => setRemBody(e.target.value)}
                placeholder="Detalle opcional..."
                className={`w-full px-2 py-1 rounded-md border text-[11px] outline-none focus:border-violet-500 ${
                  isDark ? 'bg-[#121722] border-white/10 text-white' : 'bg-slate-50 border-slate-200'
                }`}
              />
              <div className="flex items-center gap-1.5">
                <select
                  value={remLevel}
                  onChange={(e) => setRemLevel(e.target.value as typeof remLevel)}
                  className={`flex-1 px-1.5 py-1 rounded-md border text-[10px] ${
                    isDark ? 'bg-[#121722] border-white/10 text-white' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <option value="info">Operativo</option>
                  <option value="warning">Prioritario</option>
                  <option value="critical">Urgente</option>
                </select>
                <select
                  value={remCategory}
                  onChange={(e) => setRemCategory(e.target.value as AlertCategory)}
                  className={`flex-1 px-1.5 py-1 rounded-md border text-[10px] ${
                    isDark ? 'bg-[#121722] border-white/10 text-white' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  {QUICK_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="px-2.5 py-1 rounded-md bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
                >
                  Guardar
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Compact Scrollable Feed */}
        <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-slate-200/80 dark:divide-white/[0.06]">
          {visibleList.length === 0 ? (
            <div className="py-8 px-4 text-center space-y-2">
              <Check className="w-6 h-6 text-emerald-500 mx-auto" />
              <p className="text-xs font-semibold">Sin alertas pendientes</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Tu bandeja personal está al día.
              </p>
            </div>
          ) : (
            visibleList.map((n) => {
              const levelText =
                n.level === 'critical'
                  ? 'Crítica'
                  : n.level === 'warning'
                  ? 'Aviso'
                  : 'Info';
              const levelColor =
                n.level === 'critical'
                  ? 'text-rose-500'
                  : n.level === 'warning'
                  ? 'text-amber-500'
                  : 'text-sky-500';
              return (
                <div
                  key={n.id}
                  className={`px-3.5 py-2.5 transition-colors ${
                    isDark ? 'hover:bg-white/[0.03]' : 'hover:bg-slate-50/90'
                  } ${n.read ? 'opacity-70' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (userNotifPrefs.autoMarkReadOnOpen) {
                          markNotificationRead(n.id, true);
                        }
                        navigateTo(n.moduleId ?? 'alertas');
                        setNotificationsDrawerOpen(false);
                      }}
                      className="flex-1 min-w-0 text-left space-y-0.5 cursor-pointer"
                    >
                      <div className="flex flex-wrap items-center gap-x-1.5 text-[10px] text-slate-500 dark:text-slate-400">
                        {n.level === 'critical' && (
                          <ShieldAlert className="w-3 h-3 text-rose-500 shrink-0" />
                        )}
                        <span className={`font-semibold ${levelColor}`}>{levelText}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate max-w-[110px]">{n.category ?? 'Sistema'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{formatRelative(n.createdAt)}</span>
                        {n.isPersonalReminder && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-violet-500 font-medium">Privado</span>
                          </>
                        )}
                        {!n.read && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-rose-500 font-semibold">Nueva</span>
                          </>
                        )}
                      </div>

                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {n.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                        {n.body}
                      </p>
                    </button>

                    <div className="flex items-center gap-0.5 shrink-0 pt-0.5">
                      <button
                        type="button"
                        onClick={() => togglePinNotification(n.id)}
                        title={n.pinned ? 'Desfijar' : 'Fijar arriba'}
                        className={`p-1 rounded cursor-pointer ${
                          n.pinned ? 'text-amber-500' : 'text-slate-400 hover:text-amber-500'
                        }`}
                      >
                        <Pin className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => markNotificationRead(n.id)}
                        title={n.read ? 'Marcar sin leer' : 'Marcar leída'}
                        className="p-1 rounded text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                      >
                        <MailOpen className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => snoozeNotification(n.id, '1h')}
                        title="Posponer 1h"
                        className="p-1 rounded text-slate-400 hover:text-sky-500 cursor-pointer"
                      >
                        <Clock className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => archiveNotification(n.id, true)}
                        title="Archivar"
                        className="p-1 rounded text-slate-400 hover:text-emerald-500 cursor-pointer"
                      >
                        <Archive className="w-3 h-3" />
                      </button>
                      {n.moduleId && (
                        <button
                          type="button"
                          onClick={() => {
                            if (userNotifPrefs.autoMarkReadOnOpen) {
                              markNotificationRead(n.id, true);
                            }
                            navigateTo(n.moduleId!);
                            setNotificationsDrawerOpen(false);
                          }}
                          title="Ir al módulo"
                          className="p-1 rounded text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Compact Footer */}
        <div
          className={`px-3 py-2 border-t flex items-center gap-2 ${
            isDark ? 'border-white/[0.08] bg-[#121722]' : 'border-slate-200/80 bg-slate-50/80'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setAlertCenterInitialTab('preferences');
              navigateTo('alertas');
              setNotificationsDrawerOpen(false);
            }}
            className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-medium flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              isDark
                ? 'border-white/10 text-slate-200 hover:bg-white/5'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Settings2 className="w-3 h-3" />
            <span>Preferencias</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAlertCenterInitialTab('inbox');
              navigateTo('alertas');
              setNotificationsDrawerOpen(false);
            }}
            className="flex-1 py-1.5 px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-semibold cursor-pointer transition-colors"
          >
            Abrir Centro Completo
          </button>
        </div>
      </section>
    </div>
  );
};
