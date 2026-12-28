/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bell,
  Building2,
  ChevronDown,
  Clock,
  HelpCircle,
  Layers,
  Mail,
  Menu,
  MessageSquare,
  MoreHorizontal,
  Palette,
  Search,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { SYSTEM_MODULES } from '../data/catalog';
import { useSportPro } from '../context/SportProContext';
import { useUltraEditor } from '../context/UltraEditorContext';
import { useOptionalHelpCenter } from '../context/HelpCenterContext';
import { formatMembershipRemaining } from '../lib/membershipUtils';
import { isActivityRegistrationApprover } from '../lib/roleCapabilityMatrix';
import { getPrincipalAreaForModule } from '../lib/platformHierarchy';
import { HelpInfoButton } from './help/HelpInfoButton';

export const Navbar: React.FC = React.memo(() => {
  const {
    institutions,
    activeInstitution,
    activeOrgProfile,
    activeMembership,
    switchInstitution,
    activeModuleId,
    navigateTo,
    isModuleAllowed,
    setCommandPaletteOpen,
    setTransitionsModalOpen,
    setNotificationsDrawerOpen,
    unreadNotificationsCount,
    isQuietHoursNow,
    setWingOpen,
    setWingTab,
    setMobileDrawerOpen,
    user,
    effectiveRole,
    simulatedRole,
    focusMode,
    theme,
    getModuleDisplayTitle,
    pendingRegistrationsCount,
    setQuickApprovalsOpen,
  } = useSportPro();

  const [instMenuOpen, setInstMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const instSwitcherRef = useRef<HTMLDivElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const [nowClock, setNowClock] = useState(() => new Date());
  const {
    liveBundle,
    effectiveVisual,
    effectiveMenus,
    getUltraModuleTitle,
    executeUltraButton,
    sendQuickToast,
  } = useUltraEditor();
  const canAuditHidden = effectiveRole === 'Superadmin' && !simulatedRole;
  const isModuleVisible = (id: string) =>
    isModuleAllowed(id) && (canAuditHidden || !effectiveMenus.hiddenModuleIds.includes(id));
  const helpCenter = useOptionalHelpCenter();

  useEffect(() => {
    const timer = window.setInterval(() => setNowClock(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!instMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (instSwitcherRef.current && !instSwitcherRef.current.contains(e.target as Node)) {
        setInstMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setInstMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [instMenuOpen]);

  useEffect(() => {
    if (!moreOpen) return;
    const closeOutside = (e: PointerEvent) => {
      if (!moreMenuRef.current?.contains(e.target as Node)) setMoreOpen(false);
    };
    const closeOnEscape = (e: KeyboardEvent) => { if (e.key === 'Escape') setMoreOpen(false); };
    document.addEventListener('pointerdown', closeOutside);
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [moreOpen]);

  const currentSystemMod = SYSTEM_MODULES.find((m) => m.id === activeModuleId);
  const currentCustomMod = liveBundle.customModules.find((m) => m.id === activeModuleId);
  const currentPrincipalArea = currentSystemMod
    ? getPrincipalAreaForModule(currentSystemMod.id)
    : null;
  const currentModuleTitle = currentCustomMod
    ? getUltraModuleTitle(currentCustomMod.id, currentCustomMod.name)
    : currentSystemMod
    ? getUltraModuleTitle(currentSystemMod.id, getModuleDisplayTitle(currentSystemMod.id))
    : getUltraModuleTitle(SYSTEM_MODULES[0].id, getModuleDisplayTitle(SYSTEM_MODULES[0].id));

  const sosOverride = liveBundle.buttons.find((b) => b.id === 'btn_nav_sos');
  const chatOverride = liveBundle.buttons.find((b) => b.id === 'btn_nav_chat');
  const customNavButtons = liveBundle.buttons.filter(
    (b) =>
      b.visible &&
      b.position === 'navbar' &&
      b.id !== 'btn_nav_sos' &&
      b.id !== 'btn_nav_chat' &&
      (b.institutionIds.includes('*') || b.institutionIds.includes(activeInstitution.id)) &&
      (effectiveRole === 'Superadmin' || b.allowedRoles.includes(effectiveRole))
  );

  const unreadCount = unreadNotificationsCount;
  const isDark = theme === 'dark';

  const membershipCountdown = formatMembershipRemaining(
    user?.membershipExpiresAtISO,
    nowClock.getTime()
  );

  const isStaffApprover = isActivityRegistrationApprover(
    effectiveRole,
    simulatedRole ? undefined : activeMembership?.ax02RoleCode
  );

  const initials = (user?.displayName || 'CAV')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <header
      id="ultra-top-navbar"
      data-ultra-id="nav-header"
      className={`sticky top-0 z-40 h-14 border-b flex items-center justify-between gap-1.5 px-2 sm:gap-3 sm:px-3 lg:px-6 transition-colors ${
        isDark
          ? 'bg-[#0F172A]/95 border-slate-800 text-slate-100'
          : 'bg-white/95 border-slate-200 text-slate-900 shadow-2xs'
      } backdrop-blur-sm`}
    >
      {/* Left Zone: Mobile Crest + Institution Selector + Global Search */}
      <div className="flex items-center gap-1 sm:gap-2 lg:gap-3.5 min-w-0 flex-1">
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          aria-label="Abrir centro de comando móvil"
          className="lg:hidden w-10 h-10 rounded-lg flex items-center justify-center shrink-0 cursor-pointer hover:bg-slate-500/10"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Institution Switcher + Current Module */}
        <div ref={instSwitcherRef} className="relative flex items-center gap-2 min-w-0 lg:shrink-0">
          <button
            type="button"
            onClick={() => setInstMenuOpen((v) => !v)}
            aria-label={`Cambiar sede: ${activeInstitution.name}`}
            aria-expanded={instMenuOpen}
            aria-haspopup="menu"
            className="lg:hidden flex items-center gap-1 min-w-0 h-10 rounded-lg px-1 text-xs font-semibold"
          >
            <span className="truncate">{effectiveVisual.headerTitle && effectiveVisual.headerTitle !== 'SPORTPRO UNIVERSE' ? effectiveVisual.headerTitle : activeInstitution.name}</span>
            <ChevronDown className={`w-3.5 h-3.5 shrink-0 ${instMenuOpen ? 'rotate-180' : ''}`} />
          </button>
          <div className="hidden lg:flex items-center gap-1 min-w-0">
            <button
              type="button"
              onClick={() => navigateTo('dashboard')}
              className="flex items-center gap-2 text-left min-w-0 cursor-pointer group"
            >
              {effectiveVisual.logoUrl && (
                <img
                  src={effectiveVisual.logoUrl}
                  alt={activeInstitution.name}
                  className="w-6 h-6 rounded-md object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                />
              )}
              <span
                data-ultra-id="nav-brand-title"
                className="hidden sm:block font-display text-sm font-bold tracking-tight group-hover:text-rose-800 dark:group-hover:text-rose-400 transition-colors truncate max-w-[190px] whitespace-nowrap"
              >
                {effectiveVisual.headerTitle && effectiveVisual.headerTitle !== 'SPORTPRO UNIVERSE'
                  ? effectiveVisual.headerTitle
                  : activeInstitution.name}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setInstMenuOpen((v) => !v)}
              title="Cambiar sede institucional"
              aria-expanded={instMenuOpen}
              aria-haspopup="menu"
              className="p-1 rounded-md text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
            >
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-150 ${
                  instMenuOpen ? 'rotate-180 text-rose-700' : ''
                }`}
              />
            </button>
            <HelpInfoButton helpId="chrome.institution_switcher" size="xs" />
          </div>

          <span className="hidden xl:inline text-slate-300 dark:text-slate-700" aria-hidden="true">
            /
          </span>
          {currentPrincipalArea && (
            <button
              type="button"
              onClick={() => {
                setWingTab('areas');
                setWingOpen(true);
              }}
              title={`Área Principal: ${currentPrincipalArea.title}`}
              className="hidden 2xl:inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white whitespace-nowrap cursor-pointer transition-colors"
            >
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: currentPrincipalArea.accentColor }}
              />
              <span>{currentPrincipalArea.shortTitle}</span>
              <span className="text-slate-300 dark:text-slate-700">/</span>
            </button>
          )}
          <span
            data-ultra-id="nav-current-module"
            className="hidden xl:inline text-xs font-semibold text-slate-700 dark:text-slate-200 truncate max-w-[160px] whitespace-nowrap"
          >
            {currentModuleTitle}
          </span>
          <span className="hidden lg:inline-flex"><HelpInfoButton helpId={currentSystemMod?.id || activeModuleId} size="xs" /></span>
          {focusMode && (
            <span className="hidden md:inline text-[11px] font-mono text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
              · Foco
            </span>
          )}

          <AnimatePresence>
            {instMenuOpen && (
              <motion.div
                role="menu"
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                transition={{ duration: 0.14 }}
                className={`absolute left-0 top-11 lg:top-10 w-64 max-w-[calc(100vw-4rem)] max-h-[70dvh] overflow-y-auto rounded-xl border p-1.5 shadow-xl z-50 ${
                  isDark
                    ? 'bg-[#162032] border-slate-700 text-slate-100'
                    : 'bg-white border-slate-200 text-slate-900'
                }`}
              >
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 px-2.5 py-1.5 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-rose-700 dark:text-rose-400" />
                  <span>Sedes disponibles</span>
                </p>
                {institutions.map((inst) => {
                  const instMembership = user?.memberships?.[inst.id];
                  return (
                    <button
                      key={inst.id}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        switchInstitution(inst.id);
                        setInstMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs cursor-pointer transition-colors ${
                        inst.id === activeInstitution.id
                          ? 'bg-rose-800/10 text-rose-800 dark:text-rose-400 font-semibold'
                          : isDark
                          ? 'hover:bg-slate-800 text-slate-300'
                          : 'hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      <div className="min-w-0 text-left">
                        <span className="block truncate">{inst.name}</span>
                        <span className="block text-[10px] text-slate-500 dark:text-slate-400 truncate">
                          {instMembership?.roleLabel || instMembership?.role || activeOrgProfile.sectorName}
                        </span>
                      </div>
                      <span className="font-mono text-[10px] text-rose-700 dark:text-rose-400 shrink-0">
                        {inst.code}
                      </span>
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Enterprise Global Search Trigger */}
        <div className="flex items-center gap-1 shrink-0 lg:shrink lg:w-full lg:max-w-[360px]">
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            title="Buscador global del sistema (⌘K)"
            aria-label="Buscar en el sistema"
            className={`flex items-center justify-center lg:justify-between gap-2 w-10 h-10 lg:w-full lg:h-auto lg:px-3.5 lg:py-1.5 rounded-full border text-xs cursor-pointer transition-colors ${
              isDark
                ? 'bg-slate-800/80 border-slate-700 text-slate-300 hover:border-slate-600'
                : 'bg-slate-100/90 border-slate-200 text-slate-500 hover:bg-slate-100 hover:border-slate-300'
            }`}
          >
            <span className="flex items-center gap-2 min-w-0">
              <Search className="w-5 h-5 lg:w-3.5 lg:h-3.5 text-slate-500 shrink-0" />
              <span className="hidden lg:inline truncate">Buscar en el sistema...</span>
            </span>
            <kbd className="hidden xl:inline font-mono text-[10px] text-slate-400 shrink-0">
              Ctrl + K
            </kbd>
          </button>
          <span className="hidden lg:inline-flex"><HelpInfoButton helpId="chrome.global_search" size="xs" /></span>
        </div>
      </div>

      {/* Right Zone: Membership Countdown (Days & Time only), Date/Time, Quick Actions, Notifications, Profile */}
      <div className="flex items-center gap-0.5 sm:gap-1 lg:gap-2 shrink-0">
        {membershipCountdown.valid && (
          <div
            title={`Vencimiento: ${membershipCountdown.fullLabel}`}
            className={`hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-mono tabular-nums whitespace-nowrap shrink-0 ${
              membershipCountdown.urgency === 'expired' || membershipCountdown.urgency === 'critical'
                ? 'bg-rose-500/15 border-rose-500/40 text-rose-400'
                : membershipCountdown.urgency === 'warning'
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
            }`}
          >
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span className="font-bold">
              {membershipCountdown.expired
                ? 'Vencida'
                : `${membershipCountdown.days}d ${membershipCountdown.hours}h`}
            </span>
          </div>
        )}

        {isStaffApprover && pendingRegistrationsCount > 0 && (
          <button
            type="button"
            onClick={() => setQuickApprovalsOpen(true)}
            title="Revisar solicitudes y comprobantes pendientes"
            className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/45 text-amber-300 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Pendientes</span>
            <span className="font-mono font-bold tabular-nums">{pendingRegistrationsCount}</span>
          </button>
        )}

        <span className="hidden 2xl:inline-flex items-center gap-1.5 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 px-2 whitespace-nowrap">
          <Clock className="w-3.5 h-3.5" />
          <span>
            {nowClock.toLocaleDateString('es-AR', { day: '2-digit', month: 'short' })} ·{' '}
            {nowClock.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}
          </span>
        </span>

        {customNavButtons.map((btn) => (
          <button
            key={btn.id}
            type="button"
            data-ultra-button-id={btn.id}
            onClick={() => {
              const res = executeUltraButton(btn);
              if (!res.ok) sendQuickToast(res.message);
            }}
            style={{ backgroundColor: btn.color || activeInstitution.primaryColor }}
            className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 hover:brightness-110 transition"
          >
            <span>{btn.label}</span>
          </button>
        ))}

        {isModuleVisible('emergencias') && (!sosOverride || sosOverride.visible) && (
          <div className="inline-flex items-center gap-1 shrink-0">
            <button
              type="button"
              data-ultra-id="nav-btn-sos"
              data-ultra-button-id="btn_nav_sos"
              onClick={() => {
                if (sosOverride) {
                  const res = executeUltraButton(sosOverride);
                  if (!res.ok) sendQuickToast(res.message);
                } else {
                  navigateTo('emergencias');
                }
              }}
              style={sosOverride?.color ? { backgroundColor: sosOverride.color } : undefined}
              title="Emergencia SOS / 112 / 080"
              aria-label="Emergencia SOS"
              className="inline-flex items-center justify-center gap-1.5 w-10 h-10 lg:w-auto lg:h-auto lg:px-2.5 lg:py-1.5 rounded-lg bg-[#991B1B] hover:bg-[#7F1D1D] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <ShieldAlert className="w-3 h-3 lg:w-3.5 lg:h-3.5" />
              <span className="text-[9px] lg:hidden">SOS</span>
              <span className="hidden lg:inline">{sosOverride?.label || 'SOS'}</span>
            </button>
            <span className="hidden lg:inline-flex"><HelpInfoButton helpId="emergencias" isMandatoryWarning size="xs" /></span>
          </div>
        )}

        {isModuleVisible('chat') && (!chatOverride || chatOverride.visible) && (
          <button
            type="button"
            data-ultra-id="nav-btn-chat"
            data-ultra-button-id="btn_nav_chat"
            onClick={() => {
              if (chatOverride) {
                const res = executeUltraButton(chatOverride);
                if (!res.ok) sendQuickToast(res.message);
              } else {
                navigateTo('chat');
              }
            }}
            title="Mensajería Institucional"
            className={`hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              isDark ? 'text-slate-200 hover:bg-slate-800' : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <MessageSquare className="w-4 h-4 text-slate-600 dark:text-slate-300" />
            <span className="hidden xl:inline">{chatOverride?.label || 'Chat'}</span>
          </button>
        )}

        {isModuleVisible('email_oficial') && (
          <button
            type="button"
            onClick={() => navigateTo('email_oficial')}
            title="Correo Institucional (Bandeja tipo Gmail)"
            className={`hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              activeModuleId === 'email_oficial'
                ? 'bg-blue-500/15 text-blue-600 dark:text-sky-300 font-semibold border border-blue-500/35'
                : isDark
                ? 'text-slate-200 hover:bg-slate-800'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Mail className="w-4 h-4 text-slate-600 dark:text-slate-300" />
            <span className="hidden xl:inline">Correos</span>
          </button>
        )}

        {isModuleVisible('centro_ayuda') && (
          <button
            type="button"
            onClick={() => {
              if (helpCenter) {
                helpCenter.openHelpHub('hub');
              } else {
                navigateTo('centro_ayuda');
              }
            }}
            title="Centro de Información, Ayuda y Preferencias"
            className={`hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              activeModuleId === 'centro_ayuda'
                ? 'bg-sky-500/15 text-sky-600 dark:text-sky-300 font-semibold border border-sky-500/35'
                : isDark
                ? 'text-sky-300 hover:bg-slate-800'
                : 'text-sky-700 hover:bg-sky-50'
            }`}
          >
            <HelpCircle className="w-4 h-4 shrink-0" />
            <span className="hidden xl:inline">Ayuda</span>
          </button>
        )}

        {isModuleVisible('personalizacion') && (
          <button
            type="button"
            onClick={() => navigateTo('personalizacion')}
            title="Diseño e Identidad"
            className={`hidden lg:inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              activeModuleId === 'personalizacion'
                ? 'bg-slate-100 dark:bg-slate-800 text-rose-800 dark:text-rose-400 font-semibold'
                : isDark
                ? 'text-slate-300 hover:bg-slate-800'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Palette className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={() => setTransitionsModalOpen(true)}
          title="Transiciones 3D y Atajos"
          className={`hidden lg:inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
            isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Layers className="w-4 h-4" />
        </button>

        {/* Secondary actions stay reachable in the compact toolbar. */}
        <div ref={moreMenuRef} className="lg:hidden">
          <button
            type="button"
            aria-label="Más opciones"
            aria-expanded={moreOpen}
            aria-controls="navbar-more-options"
            onClick={() => setMoreOpen((open) => !open)}
            className="relative w-10 h-10 flex items-center justify-center rounded-lg hover:bg-slate-500/10"
          >
            <MoreHorizontal className="w-5 h-5" />
            {isStaffApprover && pendingRegistrationsCount > 0 && <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-amber-500" />}
          </button>
          {moreOpen && (
            <div
              id="navbar-more-options"
              aria-label="Opciones de la barra"
              className={`absolute right-2 top-full mt-1 z-50 w-60 max-w-[calc(100vw-1rem)] max-h-[70dvh] overflow-y-auto rounded-xl border p-1.5 shadow-xl ${
                isDark ? 'bg-[#162032] border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
              }`}
            >
              {membershipCountdown.valid && <div className="px-3 py-2 text-xs text-slate-500 dark:text-slate-300">Vencimiento: {membershipCountdown.fullLabel}</div>}
              {[
                ...(isStaffApprover && pendingRegistrationsCount > 0 ? [{ label: `Solicitudes pendientes (${pendingRegistrationsCount})`, icon: UserCheck, action: () => setQuickApprovalsOpen(true) }] : []),
                ...(isModuleVisible('chat') && (!chatOverride || chatOverride.visible) ? [{ label: chatOverride?.label || 'Chat', icon: MessageSquare, action: () => {
                  if (chatOverride) { const result = executeUltraButton(chatOverride); if (!result.ok) sendQuickToast(result.message); }
                  else navigateTo('chat');
                } }] : []),
                ...(isModuleVisible('email_oficial') ? [{ label: 'Correo institucional', icon: Mail, action: () => navigateTo('email_oficial') }] : []),
                ...(isModuleVisible('centro_ayuda') ? [{ label: 'Ayuda', icon: HelpCircle, action: () => helpCenter ? helpCenter.openHelpHub('hub') : navigateTo('centro_ayuda') }] : []),
                ...(isModuleVisible('personalizacion') ? [{ label: 'Diseño e identidad', icon: Palette, action: () => navigateTo('personalizacion') }] : []),
                { label: 'Transiciones y atajos', icon: Layers, action: () => setTransitionsModalOpen(true) },
                ...customNavButtons.map((btn) => ({ label: btn.label, icon: Layers, action: () => {
                  const result = executeUltraButton(btn); if (!result.ok) sendQuickToast(result.message);
                } })),
              ].map(({ label, icon: Icon, action }, index) => (
                <button
                  key={`${label}-${index}`}
                  type="button"
                  onClick={() => { setMoreOpen(false); action(); }}
                  className="w-full min-h-11 flex items-center gap-3 px-3 rounded-lg text-left text-sm hover:bg-slate-500/10"
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Notifications Center */}
        <button
          type="button"
          onClick={() => setNotificationsDrawerOpen(true)}
          title={
            isQuietHoursNow
              ? 'Centro de notificaciones (Modo No Molestar activo)'
              : 'Centro de notificaciones'
          }
          aria-label="Notificaciones"
          className={`relative w-10 h-10 lg:w-auto lg:h-auto lg:p-2 flex items-center justify-center rounded-lg cursor-pointer shrink-0 transition-colors ${
            isDark ? 'text-slate-200 hover:bg-slate-800' : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Bell className={`w-4 h-4 ${isQuietHoursNow ? 'opacity-60' : ''}`} />
          {unreadCount > 0 && (
            <span
              className={`absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 rounded-full text-white font-mono text-[10px] font-bold flex items-center justify-center tabular-nums ${
                isQuietHoursNow ? 'bg-slate-600' : 'bg-[#991B1B]'
              }`}
            >
              {unreadCount}
            </span>
          )}
        </button>

        {/* Connected User & Role Profile Button */}
        <button
          type="button"
          onClick={() => {
            setWingTab('tools');
            setWingOpen(true);
          }}
          title="Perfil de usuario y herramientas"
          aria-label="Perfil de usuario y herramientas"
          className={`inline-flex items-center justify-center gap-2 w-10 h-10 lg:w-auto lg:h-auto lg:pl-1.5 lg:pr-2.5 lg:py-1 rounded-lg border text-left cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
            isDark
              ? 'border-slate-700 bg-slate-800/70 hover:bg-slate-800'
              : 'border-slate-200 bg-white hover:bg-slate-50'
          }`}
        >
          {user?.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.displayName || 'Usuario'}
              className="w-7 h-7 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
            />
          ) : (
            <span className="w-7 h-7 rounded-full bg-[#0F172A] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
              {initials || 'U'}
            </span>
          )}
          <div className="hidden md:block min-w-0 leading-tight">
            <span className="block text-xs font-semibold truncate max-w-[130px]">
              {user?.displayName || 'Usuario'}
            </span>
            <span className="block text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-[130px]">
              {activeMembership?.roleLabel || effectiveRole}
            </span>
          </div>
          <ChevronDown className="hidden md:block w-3.5 h-3.5 text-slate-400 shrink-0" />
        </button>
      </div>
    </header>
  );
});
