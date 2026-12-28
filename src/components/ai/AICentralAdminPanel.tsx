import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Cpu,
  Database,
  RefreshCw,
  Save,
  ShieldCheck,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import { getAuthBearerToken } from '../../lib/firebase';
import type { AIAdminOverview, AIProviderId } from '../../lib/sportproAI/types';
import { AIActionHistorySection } from './AIActionHistorySection';

/* ============================================================================
 * SPORTPRO AI CENTRAL — Panel de Administración (Exclusivo Superadmin)
 * NO muestra ni permite ingresar claves API en el frontend.
 * ============================================================================ */

export const AICentralAdminPanel: React.FC<{ isDark: boolean }> = ({ isDark }) => {
  const [overview, setOverview] = useState<AIAdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'warn' | 'err'; text: string } | null>(null);

  const [selectedProvider, setSelectedProvider] = useState<AIProviderId>('local_deterministic');
  const [perUserMin, setPerUserMin] = useState(25);
  const [perUserDay, setPerUserDay] = useState(200);
  const [perInstHour, setPerInstHour] = useState(240);
  const [globalHour, setGlobalHour] = useState(1200);
  const [readOnlyMode, setReadOnlyMode] = useState(true);

  const loadAdmin = useCallback(async () => {
    setLoading(true);
    try {
      const token = await getAuthBearerToken();
      const res = await fetch('/api/ai-central/admin', {
        credentials: 'include',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'No se pudo cargar el panel de administración.');
      }
      const data = (await res.json()) as AIAdminOverview;
      setOverview(data);
      setSelectedProvider(data.config.activeProvider);
      setPerUserMin(data.config.rateLimits.perUserPerMinute);
      setPerUserDay(data.config.rateLimits.perUserPerDay ?? 200);
      setPerInstHour(data.config.rateLimits.perInstitutionPerHour);
      setGlobalHour(data.config.rateLimits.globalPerHour);
      setReadOnlyMode(data.config.readOnlyActionsMode);
    } catch (e) {
      setFeedback({ type: 'err', text: e instanceof Error ? e.message : 'Error cargando administración.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAdmin();
  }, [loadAdmin]);

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const token = await getAuthBearerToken();
      const res = await fetch('/api/ai-central/admin/config', {
        method: 'PATCH',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          activeProvider: selectedProvider,
          readOnlyActionsMode: readOnlyMode,
          rateLimits: {
            perUserPerMinute: perUserMin,
            perUserPerDay: perUserDay,
            perInstitutionPerHour: perInstHour,
            globalPerHour: globalHour,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo guardar.');
      if (data.overview) setOverview(data.overview);
      setSelectedProvider(data.config?.activeProvider || selectedProvider);
      setFeedback({
        type: data.warning ? 'warn' : 'ok',
        text: data.warning || 'Configuración de IA Central guardada correctamente.',
      });
    } catch (e) {
      setFeedback({ type: 'err', text: e instanceof Error ? e.message : 'Error al guardar.' });
    } finally {
      setSaving(false);
    }
  };

  const handleSyncDocs = async () => {
    setSyncing(true);
    setFeedback(null);
    try {
      const token = await getAuthBearerToken();
      const res = await fetch('/api/ai-central/admin/sync-docs', {
        method: 'POST',
        credentials: 'include',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo sincronizar.');
      if (data.overview) setOverview(data.overview);
      setFeedback({ type: 'ok', text: 'Base de conocimiento sincronizada con el catálogo real de SportPro.' });
    } catch (e) {
      setFeedback({ type: 'err', text: e instanceof Error ? e.message : 'Error al sincronizar.' });
    } finally {
      setSyncing(false);
    }
  };

  const cardClass = `rounded-2xl border p-4 ${
    isDark ? 'bg-[#121722] border-white/[0.08]' : 'bg-white border-slate-200'
  }`;

  if (loading && !overview) {
    return <div className="p-8 text-center text-xs text-slate-400">Cargando panel administrativo de IA Central...</div>;
  }

  if (!overview) {
    return (
      <div className="p-6 text-center text-sm text-rose-400">
        {feedback?.text || 'Solo el Superadministrador puede acceder a esta sección.'}
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-8">
      {feedback && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs flex items-center gap-2 ${
            feedback.type === 'ok'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
              : feedback.type === 'warn'
              ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-400'
          }`}
        >
          {feedback.type === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <ShieldAlert className="w-4 h-4 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Consultas totales', value: overview.usage.totalRequests, sub: `${overview.usage.activeUsersCount} usuarios activos` },
          { label: 'Errores / Bloqueos', value: overview.usage.totalErrors, sub: `${overview.usage.totalRateLimited} frenadas por límite` },
          { label: 'Tokens reportados', value: overview.usage.totalTokensReported, sub: 'Solo proveedores externos' },
          { label: 'Módulos indexados', value: overview.knowledgeStats.totalModules, sub: `${overview.knowledgeStats.totalFunctions} funciones` },
        ].map((k, i) => (
          <div key={i} className={cardClass}>
            <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{k.label}</p>
            <p className={`text-2xl font-display font-bold font-mono tabular-nums mt-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {k.value.toLocaleString('es-AR')}
            </p>
            <p className={`text-[11px] mt-0.5 ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>{k.sub}</p>
          </div>
        ))}
      </div>

      {/* Providers & Policy Gate */}
      <div className="grid lg:grid-cols-2 gap-4">
        <div className={`${cardClass} space-y-3`}>
          <div className="flex items-center justify-between">
            <h3 className={`text-sm font-display font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
              <Cpu className="w-4 h-4 text-[#C83246]" />
              Proveedores de IA intercambiables
            </h3>
            <span className="text-[10.5px] font-mono text-emerald-400">Sin claves expuestas</span>
          </div>

          <div className="space-y-2">
            {overview.providers.map((p) => {
              const selected = selectedProvider === p.providerId;
              return (
                <button
                  key={p.providerId}
                  type="button"
                  onClick={() => setSelectedProvider(p.providerId)}
                  className={`w-full text-left rounded-xl border p-3 transition cursor-pointer ${
                    selected
                      ? 'border-[#C83246] bg-[#C83246]/[0.08]'
                      : isDark
                      ? 'border-white/[0.08] bg-[#0B0E14] hover:border-white/[0.18]'
                      : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                      {p.providerId === 'local_deterministic'
                        ? 'Motor Central Local (Recomendado / Menor-Safe)'
                        : p.providerId === 'ollama_local'
                        ? 'Ollama Local Propio'
                        : 'Gemini API Oficial (Backend)'}
                    </span>
                    <span
                      className={`text-[10.5px] font-mono ${
                        p.available && p.policyApproved ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {p.available && p.policyApproved ? 'Listo' : p.available ? 'Requiere política' : 'No config.'}
                    </span>
                  </div>
                  <p className={`text-[11px] mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{p.policyNote}</p>
                  <p className={`text-[10.5px] font-mono mt-1 ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
                    Modelo: {p.configuredModel} · Llamadas: {p.totalCalls} · Errores: {p.totalErrors}
                  </p>
                </button>
              );
            })}
          </div>

          <p className={`text-[11px] leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            Las credenciales (<code className="font-mono">GEMINI_API_KEY</code>, <code className="font-mono">GEMINI_MODEL</code>,{' '}
            <code className="font-mono">GEMINI_MINORS_POLICY_APPROVED</code>) se configuran exclusivamente en variables de entorno
            del servidor. Este panel jamás lee ni almacena claves API.
          </p>
        </div>

        {/* Limits & Safety Controls */}
        <div className={`${cardClass} space-y-3`}>
          <h3 className={`text-sm font-display font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            Límites de uso y seguridad operativa
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <label className="space-y-1">
              <span className={`text-[11px] block ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Usuario / día</span>
              <input
                type="number"
                min={5}
                max={5000}
                value={perUserDay}
                onChange={(e) => setPerUserDay(Number(e.target.value))}
                className={`w-full px-2.5 py-1.5 rounded-lg border text-xs font-mono ${
                  isDark ? 'bg-[#0B0E14] border-white/[0.1] text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                }`}
              />
            </label>
            <label className="space-y-1">
              <span className={`text-[11px] block ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Usuario / min</span>
              <input
                type="number"
                min={1}
                max={200}
                value={perUserMin}
                onChange={(e) => setPerUserMin(Number(e.target.value))}
                className={`w-full px-2.5 py-1.5 rounded-lg border text-xs font-mono ${
                  isDark ? 'bg-[#0B0E14] border-white/[0.1] text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                }`}
              />
            </label>
            <label className="space-y-1">
              <span className={`text-[11px] block ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Institución / h</span>
              <input
                type="number"
                min={10}
                max={5000}
                value={perInstHour}
                onChange={(e) => setPerInstHour(Number(e.target.value))}
                className={`w-full px-2.5 py-1.5 rounded-lg border text-xs font-mono ${
                  isDark ? 'bg-[#0B0E14] border-white/[0.1] text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                }`}
              />
            </label>
            <label className="space-y-1">
              <span className={`text-[11px] block ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Global / h</span>
              <input
                type="number"
                min={20}
                max={20000}
                value={globalHour}
                onChange={(e) => setGlobalHour(Number(e.target.value))}
                className={`w-full px-2.5 py-1.5 rounded-lg border text-xs font-mono ${
                  isDark ? 'bg-[#0B0E14] border-white/[0.1] text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                }`}
              />
            </label>
          </div>

          <label className="flex items-start gap-2.5 pt-2 cursor-pointer">
            <input
              type="checkbox"
              checked={readOnlyMode}
              onChange={(e) => setReadOnlyMode(e.target.checked)}
              className="mt-0.5 accent-[#C83246]"
            />
            <span className={`text-xs ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              <strong>Modo solo lectura obligatorio</strong> — las acciones de creación/edición/borrado siempre se preparan como vista
              previa y requieren confirmación humana.
            </span>
          </label>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C83246] hover:bg-[#b02b3d] text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Guardando...' : 'Guardar configuración'}
            </button>
            <button
              type="button"
              onClick={handleSyncDocs}
              disabled={syncing}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-medium transition cursor-pointer disabled:opacity-50 ${
                isDark
                  ? 'border-white/[0.12] text-slate-200 hover:bg-white/[0.06]'
                  : 'border-slate-300 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
              Sincronizar módulos ({overview.knowledgeStats.totalModules})
            </button>
          </div>
          <p className={`text-[10.5px] font-mono ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
            Última sincronización documental: {new Date(overview.config.lastDocSyncISO).toLocaleString('es-AR')}
          </p>
        </div>
      </div>

      {/* Tool Health */}
      <div className={`${cardClass} space-y-3`}>
        <h3 className={`text-sm font-display font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
          <Wrench className="w-4 h-4 text-sky-400" />
          Herramientas conectadas ({overview.tools.length})
        </h3>
        <div className="overflow-x-auto max-h-60">
          <table className="w-full text-xs">
            <thead className={isDark ? 'text-slate-400 border-b border-white/[0.08]' : 'text-slate-500 border-b border-slate-200'}>
              <tr>
                <th className="py-2 text-left font-medium">Herramienta</th>
                <th className="py-2 text-left font-medium">Categoría</th>
                <th className="py-2 text-left font-medium">Acceso</th>
                <th className="py-2 text-right font-medium">Llamadas</th>
                <th className="py-2 text-right font-medium">Estado</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-white/[0.05]' : 'divide-slate-100'}`}>
              {overview.tools.map((t) => (
                <tr key={t.name}>
                  <td className="py-2 font-mono text-[11px]">{t.name}</td>
                  <td className="py-2 capitalize">{t.category}</td>
                  <td className="py-2 text-[11px]">{t.readOnly ? 'Solo lectura' : 'Escritura'}</td>
                  <td className="py-2 text-right font-mono tabular-nums">{t.callCount}</td>
                  <td className="py-2 text-right text-emerald-400 font-medium">Operativa</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Technical Audit Log */}
      <div className={`${cardClass} space-y-3`}>
        <div className="flex items-center justify-between">
          <h3 className={`text-sm font-display font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
            <Activity className="w-4 h-4 text-emerald-400" />
            Registro técnico y auditoría ({overview.recentAudit.length})
          </h3>
          <button
            type="button"
            onClick={loadAdmin}
            className="text-[11px] text-sky-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <Database className="w-3 h-3" /> Actualizar
          </button>
        </div>
        <div className="overflow-x-auto max-h-64">
          <table className="w-full text-[11px]">
            <thead className={isDark ? 'text-slate-400 border-b border-white/[0.08]' : 'text-slate-500 border-b border-slate-200'}>
              <tr>
                <th className="py-1.5 text-left font-medium">Hora</th>
                <th className="py-1.5 text-left font-medium">Rol</th>
                <th className="py-1.5 text-left font-medium">Alcance</th>
                <th className="py-1.5 text-left font-medium">Categoría</th>
                <th className="py-1.5 text-left font-medium">Proveedor</th>
                <th className="py-1.5 text-right font-medium">ms</th>
                <th className="py-1.5 text-right font-medium">Estado</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-white/[0.05]' : 'divide-slate-100'}`}>
              {overview.recentAudit.map((entry) => (
                <tr key={entry.id}>
                  <td className="py-1.5 font-mono whitespace-nowrap">
                    {new Date(entry.timestampISO).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </td>
                  <td className="py-1.5">{entry.userRole}</td>
                  <td className="py-1.5 font-mono">{entry.mode === 'global_superadmin' ? 'GLOBAL' : entry.institutionId}</td>
                  <td className="py-1.5">{entry.queryCategory}</td>
                  <td className="py-1.5 font-mono">{entry.providerId}</td>
                  <td className="py-1.5 text-right font-mono tabular-nums">{entry.latencyMs}</td>
                  <td className="py-1.5 text-right">{entry.status}</td>
                </tr>
              ))}
              {overview.recentAudit.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-4 text-center text-slate-400">
                    Todavía no hay consultas auditadas.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Persistent Auditable AI Action History ("HISTORIAL DE ACCIONES DE IA") */}
      <AIActionHistorySection isDark={isDark} />
    </div>
  );
};
