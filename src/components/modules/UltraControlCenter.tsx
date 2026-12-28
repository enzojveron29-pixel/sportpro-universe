import React, { useEffect, useState } from 'react';
import {
  Activity,
  CalendarClock,
  CheckCircle2,
  Database,
  Eye,
  LayoutGrid,
  Lock,
  Palette,
  PhoneCall,
  Play,
  Redo2,
  Rocket,
  RotateCcw,
  Shield,
  Sliders,
  Sparkles,
  Undo2,
  Zap,
} from 'lucide-react';
import { useSportPro } from '../../context/SportProContext';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { useUltraEditor, UltraEditorMode } from '../../context/UltraEditorContext';
import {
  UltraDashboardAndSearch,
  UltraTabId,
} from './ultra/UltraDashboardAndSearch';
import { UltraVisualAndAccessibilityTab } from './ultra/UltraVisualAndAccessibilityTab';
import { UltraDragDropMenusSimulatorTab } from './ultra/UltraDragDropMenusSimulatorTab';
import { UltraNoCodeModulesAndButtonsTab } from './ultra/UltraNoCodeModulesAndButtonsTab';
import { UltraContactsAndDocsTab } from './ultra/UltraContactsAndDocsTab';
import { UltraAutomationsNotificationsFlagsTab } from './ultra/UltraAutomationsNotificationsFlagsTab';
import { UltraDatabaseBackupsVersionsTab } from './ultra/UltraDatabaseBackupsVersionsTab';
import { UltraSecurityIntegrationsMediaAITab } from './ultra/UltraSecurityIntegrationsMediaAITab';

const ULTRA_TABS: Array<{ id: UltraTabId; label: string; icon: React.ReactNode }> = [
  { id: 'overview', label: 'Inicio & Buscador', icon: <Activity className="w-3.5 h-3.5" /> },
  { id: 'visual_a11y', label: 'Visual, Plantillas & A11y', icon: <Palette className="w-3.5 h-3.5" /> },
  { id: 'drag_menus_sim', label: 'Drag & Drop, Menús & Simulador', icon: <Sliders className="w-3.5 h-3.5" /> },
  { id: 'modules_buttons', label: 'Módulos No-Code & Botones', icon: <LayoutGrid className="w-3.5 h-3.5" /> },
  { id: 'contacts_docs', label: 'Emergencias, Contactos & Docs', icon: <PhoneCall className="w-3.5 h-3.5" /> },
  { id: 'auto_notif_flags', label: 'Automatización, Push, Flags & Mant.', icon: <Zap className="w-3.5 h-3.5" /> },
  { id: 'db_backups_versions', label: 'Datos, Backups & Versiones', icon: <Database className="w-3.5 h-3.5" /> },
  { id: 'security_media_ai', label: 'Seguridad, Media, Diagnóstico & IA', icon: <Shield className="w-3.5 h-3.5" /> },
];

export const UltraControlCenter: React.FC = () => {
  const { effectiveRole, activeInstitution, theme, user } = useSportPro();
  const {
    publishedBundle,
    hasUnpublishedChanges,
    syncStatus,
    editorMode,
    setEditorMode,
    canUndo,
    canRedo,
    undoDraft,
    redoDraft,
    discardDraft,
    publishDraft,
    activeLocks,
    acquireEditLock,
    releaseEditLock,
  } = useUltraEditor();

  const isDark = theme === 'dark';
  const [activeTab, setActiveTab] = useState<UltraTabId>('overview');
  const [publishScope, setPublishScope] = useState<'global' | 'institution'>('global');
  const [publishLabel, setPublishLabel] = useState('');
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduledDateTime, setScheduledDateTime] = useState('');
  const [publishing, setPublishing] = useState(false);

  // Acquire & release collaborative edit lock per active Ultra tab
  useEffect(() => {
    if (effectiveRole !== 'Superadmin') return;
    acquireEditLock(activeTab, activeInstitution.id);
    return () => {
      releaseEditLock();
    };
  }, [activeTab, activeInstitution.id, effectiveRole, acquireEditLock, releaseEditLock]);

  // Strict security gate: exclusive to Superadmin
  if (effectiveRole !== 'Superadmin') {
    return (
      <div
        className={`rounded-2xl border p-8 text-center space-y-3 ${
          isDark
            ? 'bg-[#0E131D] border-rose-500/30 text-slate-200'
            : 'bg-white border-rose-200 text-slate-900'
        }`}
      >
        <div className="w-12 h-12 rounded-2xl bg-rose-600/15 text-rose-500 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-extrabold">Acceso Exclusivo del Superadministrador</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          ULTRA LIVE APP EDITOR 3.0 solo puede operarse desde la sesión verificada del Superadministrador de plataforma.
        </p>
      </div>
    );
  }

  const externalLocks = activeLocks.filter(
    (l) => l.editorUid !== user?.uid && Date.parse(l.expiresAtISO) > Date.now()
  );

  const handlePublishNow = async (scheduled?: string) => {
    setPublishing(true);
    try {
      await publishDraft({
        label: publishLabel.trim() || undefined,
        scope: publishScope,
        institutionId: publishScope === 'institution' ? activeInstitution.id : undefined,
        scheduledPublishAtISO: scheduled ? new Date(scheduled).toISOString() : undefined,
      });
      setPublishLabel('');
      setScheduledDateTime('');
      setScheduleOpen(false);
    } finally {
      setPublishing(false);
    }
  };

  const cardSurface = isDark
    ? 'bg-[#0E131D] border-white/[0.08] text-slate-100'
    : 'bg-white border-slate-200/90 text-slate-900 shadow-xs';
  const inputCls = isDark
    ? 'bg-[#090C12] border-white/[0.1] text-slate-100 placeholder:text-slate-500'
    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400';

  return (
    <div className="space-y-4">
      {/* Studio Command Header */}
      <div className={`rounded-2xl border p-4 space-y-3 ${cardSurface}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-600 to-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm shadow-rose-600/25">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-extrabold tracking-tight text-sm sm:text-base">
                  ULTRA LIVE APP EDITOR 3.0
                </span>
                <HelpInfoButton helpId="ultra.workspace" label="Ultra Live App Editor 3.0" size="sm" />
                <span className="text-slate-400">·</span>
                <span className="font-mono text-[11px] text-emerald-500 tabular-nums">
                  Publicado v{publishedBundle.version}
                </span>
                <span className="text-slate-400">·</span>
                <span
                  className={`text-[11px] font-semibold ${
                    hasUnpublishedChanges
                      ? 'text-amber-400'
                      : syncStatus === 'synced'
                      ? 'text-emerald-500'
                      : 'text-slate-400'
                  }`}
                >
                  {hasUnpublishedChanges
                    ? 'Cambios pendientes en borrador'
                    : syncStatus === 'synced'
                    ? 'Sincronizado en vivo'
                    : syncStatus === 'syncing'
                    ? 'Publicando...'
                    : 'Modo caché local'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Sede en foco: {activeInstitution.name} ({activeInstitution.code}) · Operación multi-institución sin editar código fuente
              </p>
            </div>
          </div>

          {/* Undo / Redo / Mode / Discard */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1">
              <div className="inline-flex rounded-xl border border-slate-200 dark:border-white/[0.08] overflow-hidden">
                {(['edit', 'preview', 'test'] as UltraEditorMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setEditorMode(m)}
                    className={`px-2.5 py-1.5 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      editorMode === m
                        ? m === 'preview'
                          ? 'bg-amber-600 text-white'
                          : m === 'test'
                          ? 'bg-sky-600 text-white'
                          : 'bg-emerald-600 text-white'
                        : isDark
                        ? 'bg-[#090C12] text-slate-300 hover:bg-white/[0.05]'
                        : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {m === 'preview' && <Eye className="w-3 h-3" />}
                    {m === 'test' && <Play className="w-3 h-3" />}
                    <span>
                      {m === 'edit' ? 'Edición' : m === 'preview' ? 'Vista Previa' : 'Probar'}
                    </span>
                  </button>
                ))}
              </div>
              <HelpInfoButton helpId="ultra.btn_modo" label="Modo Edición / Vista Previa / Probar" size="xs" />
            </div>

            <button
              type="button"
              onClick={undoDraft}
              disabled={!canUndo}
              title="Deshacer último cambio en borrador"
              className={`p-2 rounded-xl border text-xs disabled:opacity-35 cursor-pointer ${
                isDark ? 'border-white/[0.1] hover:bg-white/[0.05]' : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={redoDraft}
              disabled={!canRedo}
              title="Rehacer cambio"
              className={`p-2 rounded-xl border text-xs disabled:opacity-35 cursor-pointer ${
                isDark ? 'border-white/[0.1] hover:bg-white/[0.05]' : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
            {hasUnpublishedChanges && (
              <button
                type="button"
                onClick={discardDraft}
                className="px-2.5 py-1.5 rounded-xl border border-rose-500/35 text-rose-400 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 hover:bg-rose-500/10"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Descartar</span>
              </button>
            )}
          </div>
        </div>

        {/* Publish Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2.5 border-t border-slate-200 dark:border-white/[0.08]">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
            <select
              value={publishScope}
              onChange={(e) => setPublishScope(e.target.value as 'global' | 'institution')}
              className={`px-3 py-1.5 rounded-xl border text-xs font-semibold ${inputCls}`}
            >
              <option value="global">Alcance: Plataforma Global</option>
              <option value="institution">Solo Sede Activa ({activeInstitution.code})</option>
            </select>
            <input
              type="text"
              value={publishLabel}
              onChange={(e) => setPublishLabel(e.target.value)}
              placeholder="Nota de versión (ej. Nuevo menú + colores 2026)"
              className={`flex-1 min-w-[180px] px-3 py-1.5 rounded-xl border text-xs ${inputCls}`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setScheduleOpen((v) => !v)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  isDark
                    ? 'border-white/[0.1] text-slate-300 hover:bg-white/[0.05]'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <CalendarClock className="w-3.5 h-3.5" />
                <span>Programar</span>
              </button>
              <HelpInfoButton helpId="ultra.btn_programar" label="Programar publicación" size="xs" />
            </div>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                disabled={publishing}
                onClick={() => void handlePublishNow()}
                className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 shadow-sm shadow-emerald-600/25"
              >
                {publishing ? (
                  <Sparkles className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Rocket className="w-3.5 h-3.5" />
                )}
                <span>{publishing ? 'Publicando...' : 'Publicar en Vivo'}</span>
              </button>
              <HelpInfoButton helpId="ultra.btn_publicar" label="Publicar en Vivo" isMandatoryWarning size="xs" />
            </div>
          </div>
        </div>

        {scheduleOpen && (
          <div className="flex flex-wrap items-center gap-2 pt-2 text-xs">
            <span>Publicación programada:</span>
            <input
              type="datetime-local"
              value={scheduledDateTime}
              onChange={(e) => setScheduledDateTime(e.target.value)}
              className={`px-3 py-1.5 rounded-xl border text-xs ${inputCls}`}
            />
            <button
              type="button"
              disabled={!scheduledDateTime || publishing}
              onClick={() => void handlePublishNow(scheduledDateTime)}
              className="px-3 py-1.5 rounded-xl bg-amber-600 text-white font-semibold cursor-pointer disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              Confirmar Programación
            </button>
          </div>
        )}

        {externalLocks.length > 0 && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-300 flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>
              Edición simultánea detectada: {externalLocks.map((l) => `${l.editorName} (${l.sectionKey})`).join(', ')}
            </span>
          </div>
        )}

        {!hasUnpublishedChanges && publishedBundle.publishedAtISO && (
          <p className="text-[11px] text-slate-400 inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            <span>
              Última publicación: {new Date(publishedBundle.publishedAtISO).toLocaleString('es-AR')} por{' '}
              {publishedBundle.publishedBy}
            </span>
          </p>
        )}
      </div>

      {/* Responsive Studio Tabs */}
      <div className={`rounded-2xl border p-2 overflow-x-auto ${cardSurface}`}>
        <div className="flex items-center gap-1.5 min-w-max">
          {ULTRA_TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <div key={t.id} className="inline-flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-rose-600 text-white shadow-sm shadow-rose-600/25'
                      : isDark
                      ? 'text-slate-300 hover:bg-white/[0.05]'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
                <HelpInfoButton helpId={`ultra.tab_${t.id}`} label={t.label} size="xs" />
              </div>
            );
          })}
        </div>
      </div>

      {/* Active Tab Content */}
      <div>
        {activeTab === 'overview' && <UltraDashboardAndSearch onJumpTab={setActiveTab} />}
        {activeTab === 'visual_a11y' && <UltraVisualAndAccessibilityTab />}
        {activeTab === 'drag_menus_sim' && <UltraDragDropMenusSimulatorTab />}
        {activeTab === 'modules_buttons' && <UltraNoCodeModulesAndButtonsTab />}
        {activeTab === 'contacts_docs' && <UltraContactsAndDocsTab />}
        {activeTab === 'auto_notif_flags' && <UltraAutomationsNotificationsFlagsTab />}
        {activeTab === 'db_backups_versions' && <UltraDatabaseBackupsVersionsTab />}
        {activeTab === 'security_media_ai' && <UltraSecurityIntegrationsMediaAITab />}
      </div>
    </div>
  );
};
