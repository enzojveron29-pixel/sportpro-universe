import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Database,
  Eye,
  History,
  Layers,
  Lock,
  Palette,
  PhoneCall,
  Play,
  RefreshCw,
  Search,
  Shield,
  Sliders,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import { useUltraEditor } from '../../../context/UltraEditorContext';
import { SYSTEM_MODULES } from '../../../data/catalog';

export type UltraTabId =
  | 'overview'
  | 'visual_a11y'
  | 'drag_menus_sim'
  | 'modules_buttons'
  | 'contacts_docs'
  | 'auto_notif_flags'
  | 'db_backups_versions'
  | 'security_media_ai';

interface Props {
  onJumpTab: (tab: UltraTabId) => void;
}

export const UltraDashboardAndSearch: React.FC<Props> = ({ onJumpTab }) => {
  const { activeInstitution, institutions, theme, auditLogs } = useSportPro();
  const {
    draftBundle,
    publishedBundle,
    hasUnpublishedChanges,
    syncStatus,
    versions,
    backups,
    activeLocks,
    runtimeErrors,
    diagnosticReports,
    setEditorMode,
    runDiagnosticsNow,
    createBackup,
    updateDraft,
    sendQuickToast,
  } = useUltraEditor();

  const isDark = theme === 'dark';
  const [globalQuery, setGlobalQuery] = useState('');
  const [runningDiag, setRunningDiag] = useState(false);

  const unresolvedErrors = runtimeErrors.filter((e) => !e.resolved);

  const searchMatches = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{ id: string; kind: string; title: string; subtitle: string; tab: UltraTabId }> = [];

    SYSTEM_MODULES.forEach((m) => {
      if (m.title.toLowerCase().includes(q) || m.id.toLowerCase().includes(q)) {
        results.push({
          id: `sys_${m.id}`,
          kind: 'Módulo Sistema',
          title: m.title,
          subtitle: m.description,
          tab: 'visual_a11y',
        });
      }
    });

    draftBundle.customModules.forEach((cm) => {
      if (cm.name.toLowerCase().includes(q) || cm.description.toLowerCase().includes(q)) {
        results.push({
          id: cm.id,
          kind: 'Módulo Dinámico',
          title: cm.name,
          subtitle: `${cm.fields.length} campos · ${cm.published ? 'Publicado' : 'Borrador'}`,
          tab: 'modules_buttons',
        });
      }
    });

    draftBundle.buttons.forEach((b) => {
      if (b.name.toLowerCase().includes(q) || b.label.toLowerCase().includes(q) || b.targetValue.toLowerCase().includes(q)) {
        results.push({
          id: b.id,
          kind: 'Botón / Acción',
          title: `${b.label} (${b.name})`,
          subtitle: `${b.actionType} → ${b.targetValue}`,
          tab: 'modules_buttons',
        });
      }
    });

    draftBundle.contacts.forEach((c) => {
      if (c.label.toLowerCase().includes(q) || c.phone.includes(q) || c.category.toLowerCase().includes(q)) {
        results.push({
          id: c.id,
          kind: 'Contacto / Emergencia',
          title: c.label,
          subtitle: `${c.phone} · ${c.category}`,
          tab: 'contacts_docs',
        });
      }
    });

    draftBundle.automations.forEach((r) => {
      if (r.name.toLowerCase().includes(q) || r.actionMessage.toLowerCase().includes(q)) {
        results.push({
          id: r.id,
          kind: 'Automatización',
          title: r.name,
          subtitle: `${r.triggerEvent} → ${r.actionType}`,
          tab: 'auto_notif_flags',
        });
      }
    });

    return results.slice(0, 18);
  }, [globalQuery, draftBundle]);

  const cardBg = isDark ? 'bg-[#0E131D] border-white/[0.08]' : 'bg-white border-slate-200/90 shadow-xs';
  const subBg = isDark ? 'bg-[#090C12] border-white/[0.07]' : 'bg-slate-50 border-slate-200/80';

  return (
    <div className="space-y-5">
      {/* Global Intelligent Search Bar */}
      <div className={`rounded-2xl border p-4 space-y-3 ${cardBg}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-base flex items-center gap-2">
              <Search className="w-4 h-4 text-rose-500" />
              <span>Buscador Inteligente Global Ultra</span>
            </h2>
            <p className="text-xs text-slate-400">
              Encuentra cualquier módulo, botón, teléfono de emergencia, regla automática o parámetro y salta a editarlo en 1 clic.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono">
            <span
              className={`px-2.5 py-1 rounded-lg border ${
                syncStatus === 'synced'
                  ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-500'
                  : syncStatus === 'draft'
                  ? 'bg-amber-500/10 border-amber-500/35 text-amber-500'
                  : 'bg-sky-500/10 border-sky-500/35 text-sky-400'
              }`}
            >
              {syncStatus === 'synced'
                ? 'Sincronizado en Vivo'
                : syncStatus === 'draft'
                ? 'Cambios en Borrador'
                : syncStatus === 'syncing'
                ? 'Publicando...'
                : 'Modo Local Offline'}
            </span>
          </div>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-rose-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={globalQuery}
            onChange={(e) => setGlobalQuery(e.target.value)}
            placeholder="Buscar módulos, botones, teléfonos, alertas, automatizaciones o ajustes..."
            className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-xs focus:outline-none focus:border-rose-500 ${subBg}`}
          />
        </div>

        {globalQuery.trim() && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-64 overflow-y-auto pt-1">
            {searchMatches.length === 0 ? (
              <p className="text-xs text-slate-400 col-span-full py-3 text-center">
                Sin coincidencias para &ldquo;{globalQuery}&rdquo;.
              </p>
            ) : (
              searchMatches.map((res) => (
                <button
                  key={res.id}
                  type="button"
                  onClick={() => onJumpTab(res.tab)}
                  className={`p-2.5 rounded-xl border text-left hover:border-rose-500/50 transition cursor-pointer flex items-center justify-between gap-2 ${subBg}`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{res.title}</p>
                    <p className="text-[11px] text-slate-400 truncate">{res.subtitle}</p>
                  </div>
                  <span className="font-mono text-[10px] text-rose-500 shrink-0">{res.kind}</span>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className={`rounded-2xl border p-4 space-y-1 ${cardBg}`}>
          <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-rose-500" />
            <span>Módulos & Botones</span>
          </p>
          <p className="font-display text-2xl font-extrabold tabular-nums">
            {SYSTEM_MODULES.length + draftBundle.customModules.length}
          </p>
          <p className="text-[11px] text-slate-400">
            {draftBundle.customModules.length} no-code · {draftBundle.buttons.length} botones
          </p>
        </div>

        <div className={`rounded-2xl border p-4 space-y-1 ${cardBg}`}>
          <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
            <PhoneCall className="w-3.5 h-3.5 text-emerald-500" />
            <span>Directorio & Docs</span>
          </p>
          <p className="font-display text-2xl font-extrabold tabular-nums">{draftBundle.contacts.length}</p>
          <p className="text-[11px] text-slate-400">
            {draftBundle.documents.length} documentos · {institutions.length} sedes
          </p>
        </div>

        <div className={`rounded-2xl border p-4 space-y-1 ${cardBg}`}>
          <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
            <History className="w-3.5 h-3.5 text-sky-500" />
            <span>Versiones & Respaldos</span>
          </p>
          <p className="font-display text-2xl font-extrabold tabular-nums">v{publishedBundle.version}</p>
          <p className="text-[11px] text-slate-400">
            {versions.length} versiones · {backups.length} backups
          </p>
        </div>

        <div className={`rounded-2xl border p-4 space-y-1 ${cardBg}`}>
          <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
            <AlertTriangle className={`w-3.5 h-3.5 ${unresolvedErrors.length > 0 ? 'text-amber-500' : 'text-emerald-500'}`} />
            <span>Salud en Tiempo Real</span>
          </p>
          <p className="font-display text-2xl font-extrabold tabular-nums">{unresolvedErrors.length}</p>
          <p className="text-[11px] text-slate-400">
            errores abiertos · {activeLocks.length} bloqueos edición
          </p>
        </div>
      </div>

      {/* Quick Control Shortcuts + Live Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className={`lg:col-span-7 rounded-2xl border p-4 space-y-3 ${cardBg}`}>
          <h3 className="font-display font-bold text-sm flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>Accesos Directos a Editores & Acciones Seguras</span>
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
            {[
              { label: 'Editor Visual Total', icon: <Palette className="w-4 h-4 text-rose-500" />, onClick: () => onJumpTab('visual_a11y') },
              { label: 'Drag & Drop + Simulador', icon: <Sliders className="w-4 h-4 text-sky-500" />, onClick: () => onJumpTab('drag_menus_sim') },
              { label: 'Constructor No-Code', icon: <Layers className="w-4 h-4 text-emerald-500" />, onClick: () => onJumpTab('modules_buttons') },
              { label: 'Teléfonos y Emergencias', icon: <PhoneCall className="w-4 h-4 text-amber-500" />, onClick: () => onJumpTab('contacts_docs') },
              { label: 'Reglas, Push & Flags', icon: <Activity className="w-4 h-4 text-indigo-400" />, onClick: () => onJumpTab('auto_notif_flags') },
              { label: 'Base Datos & Backups', icon: <Database className="w-4 h-4 text-emerald-400" />, onClick: () => onJumpTab('db_backups_versions') },
              { label: 'Seguridad, Media & IA', icon: <Shield className="w-4 h-4 text-rose-400" />, onClick: () => onJumpTab('security_media_ai') },
              {
                label: 'Vista Previa en Vivo',
                icon: <Eye className="w-4 h-4 text-amber-400" />,
                onClick: () => {
                  setEditorMode('preview');
                  sendQuickToast('Vista previa de borrador activada en vivo.');
                },
              },
              {
                label: runningDiag ? 'Analizando...' : 'Diagnóstico 1 Clic',
                icon: <Wrench className="w-4 h-4 text-sky-400" />,
                onClick: () => {
                  setRunningDiag(true);
                  void runDiagnosticsNow().then((rep) => {
                    setRunningDiag(false);
                    sendQuickToast(`Diagnóstico completado: ${rep.overallStatus.toUpperCase()}`);
                  });
                },
              },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className={`p-3 rounded-xl border text-left hover:border-rose-500/50 transition cursor-pointer flex items-center gap-2.5 ${subBg}`}
              >
                <span className="shrink-0">{item.icon}</span>
                <span className="font-semibold leading-tight">{item.label}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/70 dark:border-white/[0.06]">
            <button
              type="button"
              onClick={() => {
                createBackup(`Manual ${activeInstitution.crestInitials}`, 'manual', 'global');
                sendQuickToast('Respaldo manual creado correctamente.');
              }}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Crear Backup Ahora</span>
            </button>
            <button
              type="button"
              onClick={() => {
                updateDraft((prev) => ({
                  ...prev,
                  maintenance: {
                    ...prev.maintenance,
                    globalEnabled: !prev.maintenance.globalEnabled,
                  },
                }));
                sendQuickToast(
                  draftBundle.maintenance.globalEnabled
                    ? 'Mantenimiento desactivado en borrador.'
                    : 'Mantenimiento global activado en borrador (Superadmin conserva acceso).'
                );
              }}
              className={`px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                draftBundle.maintenance.globalEnabled
                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                  : subBg
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
              <span>
                {draftBundle.maintenance.globalEnabled ? 'Desactivar Mantenimiento' : 'Activar Mantenimiento'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setEditorMode('test')}
              className={`px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${subBg}`}
            >
              <Play className="w-3.5 h-3.5 text-emerald-500" />
              <span>Modo Prueba Segura</span>
            </button>
          </div>
        </div>

        {/* Alerts & Recent History */}
        <div className={`lg:col-span-5 rounded-2xl border p-4 space-y-3 ${cardBg}`}>
          <h3 className="font-display font-bold text-sm flex items-center gap-2">
            <Activity className="w-4 h-4 text-rose-500" />
            <span>Alertas del Sistema & Historial Reciente</span>
          </h3>

          <div className="space-y-2 text-xs">
            {hasUnpublishedChanges && (
              <div className="p-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-400 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Tienes cambios en borrador pendientes de publicar.</span>
              </div>
            )}

            {diagnosticReports[0] && (
              <div className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${subBg}`}>
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Último Diagnóstico: {diagnosticReports[0].overallStatus.toUpperCase()}</span>
                </span>
                <span className="font-mono text-[10px] text-slate-400">
                  {diagnosticReports[0].checks.length} checks
                </span>
              </div>
            )}

            <div className="space-y-1.5 max-h-48 overflow-y-auto pt-1">
              {auditLogs.slice(0, 6).map((log) => (
                <div key={log.id} className={`p-2 rounded-xl border text-[11px] ${subBg}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold truncate">{log.action}</span>
                    <span className="font-mono text-[10px] text-slate-400 shrink-0">
                      {log.createdAt.slice(11, 16)}
                    </span>
                  </div>
                  <p className="text-slate-400 truncate">{log.details}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
