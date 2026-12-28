import React, { useState } from 'react';
import {
  Bell,
  Flag,
  Play,
  Plus,
  Send,
  ShieldAlert,
  Trash2,
  Wrench,
  Zap,
} from 'lucide-react';
import { ALL_ROLES, SYSTEM_MODULES } from '../../../data/catalog';
import { useSportPro } from '../../../context/SportProContext';
import { useUltraEditor } from '../../../context/UltraEditorContext';
import {
  UltraAutomationAction,
  UltraAutomationRule,
  UltraAutomationTrigger,
  UltraFeatureFlag,
} from '../../../types/ultraEditor';
import { SportProRole } from '../../../types/sportpro';

const TRIGGERS: Array<{ id: UltraAutomationTrigger; label: string }> = [
  { id: 'member_registered', label: 'Socio / Atleta Registrado' },
  { id: 'fee_expiring', label: 'Cuota Próxima a Vencer' },
  { id: 'payment_received', label: 'Pago Recibido' },
  { id: 'institution_created', label: 'Nueva Institución Creada' },
  { id: 'event_upcoming', label: 'Evento / Partido Próximo' },
  { id: 'runtime_error', label: 'Error de Sistema Detectado' },
  { id: 'critical_config_changed', label: 'Cambio Crítico de Configuración' },
  { id: 'scheduled_daily', label: 'Rutina Diaria Programada' },
];

const ACTIONS: Array<{ id: UltraAutomationAction; label: string }> = [
  { id: 'in_app_notification', label: 'Notificación Interna In-App' },
  { id: 'web_push', label: 'Notificación Push Navegador' },
  { id: 'audit_log', label: 'Registrar en Auditoría Oficial' },
  { id: 'emergency_alert', label: 'Alerta Prioritaria Emergencia' },
  { id: 'webhook_post', label: 'Enviar a Webhook Externo' },
  { id: 'auto_tag', label: 'Etiquetar Registro' },
];

export const UltraAutomationsNotificationsFlagsTab: React.FC = () => {
  const { institutions, activeInstitution, theme, user } = useSportPro();
  const {
    draftBundle,
    updateDraft,
    automationLogs,
    triggerAutomationEvent,
    campaigns,
    sendNotificationCampaign,
    sendQuickToast,
  } = useUltraEditor();
  const isDark = theme === 'dark';

  const [subTab, setSubTab] = useState<'automations' | 'notifications' | 'flags' | 'maintenance'>(
    'automations'
  );

  // Campaign composer state
  const [campTitle, setCampTitle] = useState('');
  const [campBody, setCampBody] = useState('');
  const [campTargetType, setCampTargetType] = useState<
    'all_institutions' | 'institution' | 'roles' | 'users'
  >('all_institutions');
  const [campInstIds, setCampInstIds] = useState<string[]>([activeInstitution.id]);
  const [campRoles, setCampRoles] = useState<SportProRole[]>(['Administrador', 'Profesor']);
  const [campUserIdsRaw, setCampUserIdsRaw] = useState('');
  const [campLinkMod, setCampLinkMod] = useState('dashboard');
  const [campUrgent, setCampUrgent] = useState(false);
  const [campScheduledISO, setCampScheduledISO] = useState('');

  // Feature Flag new state
  const [newFlagName, setNewFlagName] = useState('');
  const [newFlagKey, setNewFlagKey] = useState('');

  const cardSurface = isDark
    ? 'bg-[#0E131D] border-white/[0.08] text-slate-100'
    : 'bg-white border-slate-200/90 text-slate-900 shadow-xs';
  const inputCls = isDark
    ? 'bg-[#090C12] border-white/[0.1] text-slate-100 placeholder:text-slate-500'
    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400';

  const addAutomationRule = () => {
    const newRule: UltraAutomationRule = {
      id: `auto_${Date.now()}`,
      name: 'Nueva Regla Automática',
      description: 'Se ejecuta automáticamente cuando ocurre el disparador seleccionado.',
      enabled: true,
      institutionIds: ['*'],
      triggerEvent: 'member_registered',
      conditionField: 'status',
      conditionOperator: 'always',
      conditionValue: '',
      actionType: 'in_app_notification',
      actionTarget: 'dashboard',
      actionMessage: 'Evento automático registrado por Centro Ultra.',
      frequency: 'realtime',
      runCount: 0,
    };
    updateDraft((prev) => ({
      ...prev,
      automations: [newRule, ...prev.automations],
    }));
    sendQuickToast('Regla automática agregada al borrador.');
  };

  const patchRule = (id: string, patch: Partial<UltraAutomationRule>) => {
    updateDraft((prev) => ({
      ...prev,
      automations: prev.automations.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
  };

  const deleteRule = (id: string) => {
    updateDraft((prev) => ({
      ...prev,
      automations: prev.automations.filter((r) => r.id !== id),
    }));
  };

  const handleSendCampaign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!campTitle.trim() || !campBody.trim()) {
      sendQuickToast('Completa título y mensaje de la campaña.');
      return;
    }
    sendNotificationCampaign({
      title: campTitle.trim(),
      body: campBody.trim(),
      iconName: 'Bell',
      color: campUrgent ? '#B63A4E' : '#2E8B6D',
      linkModuleId: campLinkMod || undefined,
      targetType: campTargetType,
      targetInstitutionIds:
        campTargetType === 'all_institutions' ? institutions.map((i) => i.id) : campInstIds,
      targetRoles: campRoles,
      targetUserIds: campUserIdsRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      urgent: campUrgent,
      scheduledForISO: campScheduledISO ? new Date(campScheduledISO).toISOString() : undefined,
      createdBy: user?.displayName ?? 'Superadmin',
    });
    setCampTitle('');
    setCampBody('');
    setCampScheduledISO('');
    sendQuickToast('Notificación emitida / programada correctamente.');
  };

  const addFeatureFlag = () => {
    const cleanName = newFlagName.trim();
    const cleanKey = (newFlagKey.trim() || cleanName)
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, '_');
    if (!cleanName || !cleanKey) return;
    const flag: UltraFeatureFlag = {
      id: `ff_${Date.now()}`,
      key: cleanKey,
      name: cleanName,
      description: 'Control progresivo de funcionalidad administrado desde Centro Ultra.',
      enabled: true,
      scope: 'global',
      targetInstitutionIds: [activeInstitution.id],
      betaUserIds: [],
      rolloutPct: 100,
      killSwitchTriggered: false,
      errorCount: 0,
    };
    updateDraft((prev) => ({
      ...prev,
      featureFlags: [flag, ...prev.featureFlags],
    }));
    setNewFlagName('');
    setNewFlagKey('');
    sendQuickToast(`Feature Flag "${cleanName}" agregado.`);
  };

  const patchFlag = (id: string, patch: Partial<UltraFeatureFlag>) => {
    updateDraft((prev) => ({
      ...prev,
      featureFlags: prev.featureFlags.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    }));
  };

  const instMaint = draftBundle.maintenance.byInstitution[activeInstitution.id] ?? {
    enabled: false,
    message: 'Esta sede está temporalmente en mantenimiento administrativo.',
    disabledModuleIds: [],
  };

  const updateInstMaint = (patch: Partial<typeof instMaint>) => {
    updateDraft((prev) => ({
      ...prev,
      maintenance: {
        ...prev.maintenance,
        byInstitution: {
          ...prev.maintenance.byInstitution,
          [activeInstitution.id]: {
            ...instMaint,
            ...patch,
          },
        },
      },
    }));
  };

  return (
    <div className="space-y-4">
      <div className={`rounded-2xl border p-4 flex flex-wrap items-center gap-2 ${cardSurface}`}>
        <button
          type="button"
          onClick={() => setSubTab('automations')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
            subTab === 'automations'
              ? 'bg-emerald-600 text-white'
              : isDark
              ? 'bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
              : 'bg-slate-100 text-slate-700'
          }`}
        >
          <Zap className="w-4 h-4" />
          <span>Automatizaciones ({draftBundle.automations.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('notifications')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
            subTab === 'notifications'
              ? 'bg-emerald-600 text-white'
              : isDark
              ? 'bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
              : 'bg-slate-100 text-slate-700'
          }`}
        >
          <Bell className="w-4 h-4" />
          <span>Centro Notificaciones ({campaigns.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('flags')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
            subTab === 'flags'
              ? 'bg-emerald-600 text-white'
              : isDark
              ? 'bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
              : 'bg-slate-100 text-slate-700'
          }`}
        >
          <Flag className="w-4 h-4" />
          <span>Feature Flags & Kill-Switch ({draftBundle.featureFlags.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('maintenance')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
            subTab === 'maintenance'
              ? 'bg-rose-600 text-white'
              : isDark
              ? 'bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
              : 'bg-slate-100 text-slate-700'
          }`}
        >
          <Wrench className="w-4 h-4" />
          <span>Modo Mantenimiento</span>
        </button>
      </div>

      {/* AUTOMATIONS */}
      {subTab === 'automations' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className={`xl:col-span-8 rounded-2xl border p-4 space-y-3 ${cardSurface}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold">Constructor Visual CUANDO → SI → EJECUTAR</h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Automatiza avisos internos, push del navegador, auditoría y alertas sin código.
                </p>
              </div>
              <button
                type="button"
                onClick={addAutomationRule}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nueva Regla</span>
              </button>
            </div>

            <div className="space-y-3">
              {draftBundle.automations.map((rule) => (
                <div
                  key={rule.id}
                  className={`p-3.5 rounded-xl border space-y-3 ${
                    isDark ? 'border-white/[0.07] bg-white/[0.02]' : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <input
                      type="text"
                      value={rule.name}
                      onChange={(e) => patchRule(rule.id, { name: e.target.value })}
                      className={`font-semibold text-xs px-2.5 py-1.5 rounded-lg border flex-1 min-w-[200px] ${inputCls}`}
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={rule.enabled}
                          onChange={(e) => patchRule(rule.id, { enabled: e.target.checked })}
                        />
                        <span>Activa</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const count = triggerAutomationEvent(rule.triggerEvent, {
                            label: `Prueba manual: ${rule.name}`,
                            institutionId: activeInstitution.id,
                          });
                          sendQuickToast(`Disparador ejecutado (${count} regla/s activada/s).`);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-sky-600/20 text-sky-400 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Play className="w-3 h-3" />
                        <span>Probar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteRule(rule.id)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                        aria-label="Eliminar regla"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-semibold uppercase text-emerald-500 mb-1">
                        1. CUANDO (Disparador)
                      </label>
                      <select
                        value={rule.triggerEvent}
                        onChange={(e) =>
                          patchRule(rule.id, { triggerEvent: e.target.value as UltraAutomationTrigger })
                        }
                        className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                      >
                        {TRIGGERS.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold uppercase text-amber-500 mb-1">
                        2. SI (Condición)
                      </label>
                      <div className="flex gap-1">
                        <select
                          value={rule.conditionOperator}
                          onChange={(e) =>
                            patchRule(rule.id, {
                              conditionOperator: e.target.value as UltraAutomationRule['conditionOperator'],
                            })
                          }
                          className={`w-1/2 px-2 py-1.5 rounded-lg border text-xs ${inputCls}`}
                        >
                          <option value="always">Siempre</option>
                          <option value="equals">Igual a</option>
                          <option value="contains">Contiene</option>
                          <option value="lt">Menor que</option>
                          <option value="gt">Mayor que</option>
                        </select>
                        <input
                          type="text"
                          value={rule.conditionValue}
                          onChange={(e) => patchRule(rule.id, { conditionValue: e.target.value })}
                          placeholder="Valor"
                          className={`w-1/2 px-2 py-1.5 rounded-lg border text-xs ${inputCls}`}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold uppercase text-sky-400 mb-1">
                        3. EJECUTAR (Acción)
                      </label>
                      <select
                        value={rule.actionType}
                        onChange={(e) =>
                          patchRule(rule.id, { actionType: e.target.value as UltraAutomationAction })
                        }
                        className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                      >
                        {ACTIONS.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      value={rule.actionMessage}
                      onChange={(e) => patchRule(rule.id, { actionMessage: e.target.value })}
                      placeholder="Mensaje o payload de la acción..."
                      className={`sm:col-span-2 px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                    />
                    <select
                      value={rule.frequency}
                      onChange={(e) =>
                        patchRule(rule.id, {
                          frequency: e.target.value as UltraAutomationRule['frequency'],
                        })
                      }
                      className={`px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                    >
                      <option value="realtime">Tiempo Real</option>
                      <option value="hourly">Cada Hora</option>
                      <option value="daily">Diaria</option>
                      <option value="weekly">Semanal</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={`xl:col-span-4 rounded-2xl border p-4 space-y-3 ${cardSurface}`}>
            <h3 className="text-sm font-bold">Historial de Ejecuciones</h3>
            <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
              {automationLogs.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Aún no se dispararon reglas en esta sesión. Usa &quot;Probar&quot; en cualquier regla para verificarla.
                </p>
              ) : (
                automationLogs.map((log) => (
                  <div
                    key={log.id}
                    className={`p-2.5 rounded-xl border text-xs ${
                      isDark ? 'border-white/[0.06] bg-white/[0.02]' : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold truncate">{log.ruleName}</span>
                      <span className="text-[10px] text-emerald-500 uppercase font-mono">
                        {log.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">{log.summary}</p>
                    <p className="text-[10px] text-slate-500 mt-1 tabular-nums">
                      {new Date(log.timestampISO).toLocaleTimeString('es-AR')} · Sede {log.institutionId}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* NOTIFICATIONS CENTER */}
      {subTab === 'notifications' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <form
            onSubmit={handleSendCampaign}
            className={`xl:col-span-7 rounded-2xl border p-4 space-y-3 ${cardSurface}`}
          >
            <h3 className="text-sm font-bold">Emisor de Notificaciones Internas & Web Push</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  Título del Aviso
                </label>
                <input
                  type="text"
                  value={campTitle}
                  onChange={(e) => setCampTitle(e.target.value)}
                  placeholder="Ej. Suspensión por lluvia / Cambio de horario"
                  className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  Mensaje
                </label>
                <textarea
                  rows={3}
                  value={campBody}
                  onChange={(e) => setCampBody(e.target.value)}
                  placeholder="Escribe el comunicado oficial..."
                  className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  Alcance / Segmentación
                </label>
                <select
                  value={campTargetType}
                  onChange={(e) =>
                    setCampTargetType(
                      e.target.value as 'all_institutions' | 'institution' | 'roles' | 'users'
                    )
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                >
                  <option value="all_institutions">Todas las instituciones</option>
                  <option value="institution">Instituciones específicas</option>
                  <option value="roles">Roles específicos</option>
                  <option value="users">Usuarios específicos (IDs)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  Enlace directo al tocar (Módulo)
                </label>
                <select
                  value={campLinkMod}
                  onChange={(e) => setCampLinkMod(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                >
                  {SYSTEM_MODULES.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title}
                    </option>
                  ))}
                  {draftBundle.customModules.map((cm) => (
                    <option key={cm.id} value={cm.id}>
                      {cm.name} (Dinámico)
                    </option>
                  ))}
                </select>
              </div>

              {campTargetType === 'institution' && (
                <div className="sm:col-span-2 flex flex-wrap gap-1.5">
                  {institutions.map((inst) => {
                    const checked = campInstIds.includes(inst.id);
                    return (
                      <button
                        key={inst.id}
                        type="button"
                        onClick={() =>
                          setCampInstIds((prev) =>
                            prev.includes(inst.id)
                              ? prev.filter((x) => x !== inst.id)
                              : [...prev, inst.id]
                          )
                        }
                        className={`px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer ${
                          checked ? 'bg-emerald-600 text-white border-emerald-500' : 'border-white/10'
                        }`}
                      >
                        {inst.name}
                      </button>
                    );
                  })}
                </div>
              )}

              {campTargetType === 'roles' && (
                <div className="sm:col-span-2 flex flex-wrap gap-1.5">
                  {ALL_ROLES.map((r) => {
                    const checked = campRoles.includes(r);
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() =>
                          setCampRoles((prev) =>
                            prev.includes(r) ? prev.filter((x) => x !== r) : [...prev, r]
                          )
                        }
                        className={`px-2 py-1 rounded-lg border text-[11px] cursor-pointer ${
                          checked ? 'bg-sky-600 text-white border-sky-500' : 'border-white/10'
                        }`}
                      >
                        {r}
                      </button>
                    );
                  })}
                </div>
              )}

              {campTargetType === 'users' && (
                <div className="sm:col-span-2">
                  <input
                    type="text"
                    value={campUserIdsRaw}
                    onChange={(e) => setCampUserIdsRaw(e.target.value)}
                    placeholder="IDs o UIDs separados por coma (ej. USR-1042, USR-1002)"
                    className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                  />
                </div>
              )}

              <div>
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  Programar envío futuro (opcional)
                </label>
                <input
                  type="datetime-local"
                  value={campScheduledISO}
                  onChange={(e) => setCampScheduledISO(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                />
              </div>

              <div className="flex items-end">
                <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer pb-2">
                  <input
                    type="checkbox"
                    checked={campUrgent}
                    onChange={(e) => setCampUrgent(e.target.checked)}
                  />
                  <span>Marcar como Alerta Urgente / Crítica</span>
                </label>
              </div>
            </div>

            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{campScheduledISO ? 'Programar Notificación' : 'Enviar Ahora (In-App + Web Push)'}</span>
            </button>
          </form>

          <div className={`xl:col-span-5 rounded-2xl border p-4 space-y-3 ${cardSurface}`}>
            <h3 className="text-sm font-bold">Historial & Estadísticas de Envío</h3>
            <div className="space-y-2 max-h-[440px] overflow-y-auto pr-1">
              {campaigns.length === 0 ? (
                <p className="text-xs text-slate-500">Sin notificaciones emitidas todavía.</p>
              ) : (
                campaigns.map((c) => (
                  <div
                    key={c.id}
                    className={`p-3 rounded-xl border text-xs ${
                      isDark ? 'border-white/[0.06] bg-white/[0.02]' : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold truncate">{c.title}</span>
                      <span className="font-mono text-[10px] uppercase text-emerald-500 shrink-0">
                        {c.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">{c.body}</p>
                    <p className="text-[10px] text-slate-500 mt-1.5 tabular-nums">
                      Alcance: {c.targetType} · Entregados: {c.deliveredCount} · Lecturas:{' '}
                      {c.readByUserIds.length}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* FEATURE FLAGS */}
      {subTab === 'flags' && (
        <div className={`rounded-2xl border p-4 space-y-4 ${cardSurface}`}>
          <div className="flex flex-wrap items-end gap-2.5">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                Nombre de Funcionalidad (Feature Flag)
              </label>
              <input
                type="text"
                value={newFlagName}
                onChange={(e) => setNewFlagName(e.target.value)}
                placeholder="Ej. Pagos QR Automáticos v2"
                className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
              />
            </div>
            <div className="w-56">
              <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                Clave técnica
              </label>
              <input
                type="text"
                value={newFlagKey}
                onChange={(e) => setNewFlagKey(e.target.value)}
                placeholder="qr_payments_v2"
                className={`w-full px-3 py-2 rounded-xl border text-xs font-mono ${inputCls}`}
              />
            </div>
            <button
              type="button"
              onClick={addFeatureFlag}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Crear Flag</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {draftBundle.featureFlags.map((flag) => (
              <div
                key={flag.id}
                className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
                  flag.killSwitchTriggered
                    ? 'border-rose-500/50 bg-rose-500/10'
                    : isDark
                    ? 'border-white/[0.07] bg-white/[0.02]'
                    : 'border-slate-200 bg-slate-50'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold">{flag.name}</span>
                    <span className="font-mono text-[11px] text-slate-400">{flag.key}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {flag.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <select
                    value={flag.scope}
                    onChange={(e) =>
                      patchFlag(flag.id, {
                        scope: e.target.value as UltraFeatureFlag['scope'],
                      })
                    }
                    className={`px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                  >
                    <option value="global">Global</option>
                    <option value="institution">Solo Sedes Seleccionadas</option>
                    <option value="beta_users">Usuarios Beta</option>
                  </select>

                  <label className="text-xs inline-flex items-center gap-1.5 tabular-nums">
                    <span>Despliegue %</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={flag.rolloutPct}
                      onChange={(e) =>
                        patchFlag(flag.id, {
                          rolloutPct: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                        })
                      }
                      className={`w-16 px-2 py-1 rounded-lg border text-xs ${inputCls}`}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => patchFlag(flag.id, { enabled: !flag.enabled })}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                      flag.enabled && !flag.killSwitchTriggered
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-600 text-slate-200'
                    }`}
                  >
                    {flag.enabled ? 'Habilitado' : 'Desactivado'}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      patchFlag(flag.id, {
                        killSwitchTriggered: !flag.killSwitchTriggered,
                        enabled: flag.killSwitchTriggered ? true : false,
                      })
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                      flag.killSwitchTriggered
                        ? 'bg-rose-600 text-white'
                        : 'border border-rose-500/40 text-rose-400 hover:bg-rose-500/10'
                    }`}
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>{flag.killSwitchTriggered ? 'Restaurar Kill-Switch' : 'Kill-Switch'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MAINTENANCE */}
      {subTab === 'maintenance' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className={`rounded-2xl border p-4 space-y-3 ${cardSurface}`}>
            <h3 className="text-sm font-bold">Mantenimiento Global de Plataforma</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Bloquea el acceso operativo de usuarios finales mostrando aviso personalizado y conserva acceso para Superadmin.
            </p>
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={draftBundle.maintenance.globalEnabled}
                onChange={(e) =>
                  updateDraft((prev) => ({
                    ...prev,
                    maintenance: { ...prev.maintenance, globalEnabled: e.target.checked },
                  }))
                }
              />
              <span>Activar Modo Mantenimiento Global</span>
            </label>

            <label className="block inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={draftBundle.maintenance.allowSuperadminBypass}
                onChange={(e) =>
                  updateDraft((prev) => ({
                    ...prev,
                    maintenance: { ...prev.maintenance, allowSuperadminBypass: e.target.checked },
                  }))
                }
              />
              <span>Permitir acceso normal del Superadministrador (Bypass)</span>
            </label>

            <div>
              <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                Mensaje visible durante el mantenimiento
              </label>
              <textarea
                rows={3}
                value={draftBundle.maintenance.globalMessage}
                onChange={(e) =>
                  updateDraft((prev) => ({
                    ...prev,
                    maintenance: { ...prev.maintenance, globalMessage: e.target.value },
                  }))
                }
                className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  Inicio programado
                </label>
                <input
                  type="datetime-local"
                  value={draftBundle.maintenance.scheduledStartISO?.slice(0, 16) ?? ''}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      maintenance: {
                        ...prev.maintenance,
                        scheduledStartISO: e.target.value
                          ? new Date(e.target.value).toISOString()
                          : undefined,
                      },
                    }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  Fin estimado
                </label>
                <input
                  type="datetime-local"
                  value={draftBundle.maintenance.scheduledEndISO?.slice(0, 16) ?? ''}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      maintenance: {
                        ...prev.maintenance,
                        scheduledEndISO: e.target.value
                          ? new Date(e.target.value).toISOString()
                          : undefined,
                      },
                    }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                />
              </div>
            </div>
          </div>

          <div className={`rounded-2xl border p-4 space-y-3 ${cardSurface}`}>
            <h3 className="text-sm font-bold">Mantenimiento por Sede: {activeInstitution.name}</h3>
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={instMaint.enabled}
                onChange={(e) => updateInstMaint({ enabled: e.target.checked })}
              />
              <span>Poner en mantenimiento únicamente esta sede</span>
            </label>

            <div>
              <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                Mensaje específico de sede
              </label>
              <textarea
                rows={2}
                value={instMaint.message}
                onChange={(e) => updateInstMaint({ message: e.target.value })}
                className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
              />
            </div>

            <div>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                Desactivar módulos específicos temporalmente en esta sede
              </p>
              <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto">
                {SYSTEM_MODULES.filter((m) => m.id !== 'superadmin_ultra').map((mod) => {
                  const disabled = instMaint.disabledModuleIds.includes(mod.id);
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => {
                        const next = disabled
                          ? instMaint.disabledModuleIds.filter((x) => x !== mod.id)
                          : [...instMaint.disabledModuleIds, mod.id];
                        updateInstMaint({ disabledModuleIds: next });
                      }}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer ${
                        disabled
                          ? 'bg-rose-600 border-rose-500 text-white'
                          : isDark
                          ? 'border-white/[0.08] text-slate-300'
                          : 'border-slate-200 text-slate-700'
                      }`}
                    >
                      {mod.shortTitle}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
