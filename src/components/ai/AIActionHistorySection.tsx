import React, { useCallback, useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { getAuthBearerToken } from '../../lib/firebase';
import type { AIActionAuditRecord } from '../../lib/sportproAI/adminActionTypes';

/* ============================================================================
 * SPORTPRO AI CENTRAL — HISTORIAL DE ACCIONES DE IA
 * Sección auditable persistente con filtros y detalle antes/después (sin secretos).
 * ============================================================================ */

export const AIActionHistorySection: React.FC<{ isDark: boolean }> = ({ isDark }) => {
  const [records, setRecords] = useState<AIActionAuditRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [resultFilter, setResultFilter] = useState('all');
  const [toolFilter, setToolFilter] = useState('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getAuthBearerToken();
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (resultFilter !== 'all') params.set('result', resultFilter);
      if (toolFilter !== 'all') params.set('toolName', toolFilter);
      params.set('limit', '150');

      const res = await fetch(`/api/ai-central/admin-actions/history?${params.toString()}`, {
        credentials: 'include',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'No se pudo cargar el historial de acciones.');
      setRecords(Array.isArray(data.records) ? data.records : []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al consultar el historial.');
    } finally {
      setLoading(false);
    }
  }, [search, resultFilter, toolFilter]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const cardClass = `rounded-2xl border p-4 ${
    isDark ? 'border-white/[0.08] bg-[#121722]' : 'border-slate-200 bg-white'
  }`;

  const resultBadge = (result: AIActionAuditRecord['result']) => {
    if (result === 'ok') return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
    if (result === 'cancelled') return 'bg-slate-500/15 text-slate-400 border-slate-500/30';
    if (result === 'denied') return 'bg-violet-500/15 text-violet-400 border-violet-500/30';
    return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
  };

  return (
    <div className={`${cardClass} space-y-3`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className={`text-sm font-display font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
            <ShieldCheck className="w-4 h-4 text-[#C83246]" />
            HISTORIAL DE ACCIONES DE IA ({records.length})
          </h3>
          <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            Registro auditable persistente de operaciones ejecutadas, confirmadas, canceladas o bloqueadas. Sin contraseñas ni credenciales.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadHistory()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium text-sky-400 border-sky-500/30 hover:bg-sky-500/10 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Actualizar
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar admin, registro, operación..."
            className={`w-full pl-8 pr-2.5 py-1.5 rounded-lg border text-xs outline-none ${
              isDark ? 'bg-[#0B0E14] border-white/[0.1] text-white placeholder:text-slate-500' : 'bg-slate-50 border-slate-300 text-slate-900'
            }`}
          />
        </div>
        <select
          value={resultFilter}
          onChange={(e) => setResultFilter(e.target.value)}
          className={`px-2.5 py-1.5 rounded-lg border text-xs outline-none ${
            isDark ? 'bg-[#0B0E14] border-white/[0.1] text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
          }`}
        >
          <option value="all">Todos los resultados</option>
          <option value="ok">Exitosas (ok)</option>
          <option value="cancelled">Canceladas</option>
          <option value="denied">Bloqueadas por permiso</option>
          <option value="error">Con error</option>
        </select>
        <select
          value={toolFilter}
          onChange={(e) => setToolFilter(e.target.value)}
          className={`px-2.5 py-1.5 rounded-lg border text-xs outline-none ${
            isDark ? 'bg-[#0B0E14] border-white/[0.1] text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
          }`}
        >
          <option value="all">Todas las herramientas</option>
          <option value="admin_create_user">Crear usuario</option>
          <option value="admin_update_user">Modificar usuario</option>
          <option value="admin_toggle_user_status">Estado de usuario</option>
          <option value="admin_delete_user">Eliminar usuario</option>
          <option value="admin_create_exercises">Crear ejercicios</option>
          <option value="admin_update_exercise">Modificar ejercicio</option>
          <option value="admin_duplicate_exercise">Duplicar ejercicio</option>
          <option value="admin_delete_exercise">Eliminar ejercicio</option>
          <option value="admin_create_category">Crear categoría</option>
          <option value="admin_audit_platform_health">Auditoría proactiva</option>
        </select>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
          {error}
        </div>
      )}

      <div className="overflow-x-auto max-h-96">
        <table className="w-full text-[11px]">
          <thead className={isDark ? 'text-slate-400 border-b border-white/[0.08]' : 'text-slate-500 border-b border-slate-200'}>
            <tr>
              <th className="py-2 w-6" />
              <th className="py-2 text-left font-medium">Fecha y hora</th>
              <th className="py-2 text-left font-medium">Administrador</th>
              <th className="py-2 text-left font-medium">Operación</th>
              <th className="py-2 text-left font-medium">Registro afectado</th>
              <th className="py-2 text-left font-medium">Confirmación</th>
              <th className="py-2 text-right font-medium">Resultado</th>
            </tr>
          </thead>
          <tbody className={`divide-y ${isDark ? 'divide-white/[0.05]' : 'divide-slate-100'}`}>
            {records.map((rec) => {
              const isOpen = expandedId === rec.id;
              return (
                <React.Fragment key={rec.id}>
                  <tr
                    className={`cursor-pointer transition ${isDark ? 'hover:bg-white/[0.03]' : 'hover:bg-slate-50'}`}
                    onClick={() => setExpandedId(isOpen ? null : rec.id)}
                  >
                    <td className="py-2 text-slate-400">
                      {isOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                    </td>
                    <td className="py-2 font-mono whitespace-nowrap">
                      {new Date(rec.timestampISO).toLocaleString('es-AR', {
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-2">
                      <span className="font-medium">{rec.adminName}</span>
                      <span className="block text-[10px] text-slate-400">{rec.adminRole}</span>
                    </td>
                    <td className="py-2 font-mono text-[10.5px]">{rec.operation}</td>
                    <td className="py-2 max-w-[200px] truncate">{rec.targetLabel}</td>
                    <td className="py-2 text-[10.5px] capitalize">{rec.confirmationStatus.replace('_', ' ')}</td>
                    <td className="py-2 text-right">
                      <span className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-medium ${resultBadge(rec.result)}`}>
                        {rec.result}
                      </span>
                    </td>
                  </tr>
                  {isOpen && (
                    <tr className={isDark ? 'bg-[#0B0E14]' : 'bg-slate-50'}>
                      <td colSpan={7} className="p-3 space-y-2 text-[11px]">
                        <p className={isDark ? 'text-slate-300' : 'text-slate-700'}>
                          <strong>Resumen:</strong> {rec.summary}
                        </p>
                        <p className="text-[10.5px] text-slate-400 font-mono">
                          Herramienta: {rec.toolName} · Riesgo: {rec.riskLevel} · Institución: {rec.institutionName} · ID: {rec.id}
                        </p>
                        {rec.errorMessage && (
                          <p className="text-rose-400">
                            <strong>Error:</strong> {rec.errorMessage}
                          </p>
                        )}
                        {(rec.beforeSnapshot || rec.afterSnapshot) && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
                            {rec.beforeSnapshot && (
                              <div className={`rounded-lg border p-2 ${isDark ? 'border-white/[0.08] bg-[#121722]' : 'border-slate-200 bg-white'}`}>
                                <p className="text-[10px] font-semibold text-rose-400 mb-1">Datos previos</p>
                                <pre className="text-[10px] font-mono overflow-x-auto whitespace-pre-wrap break-all">
                                  {JSON.stringify(rec.beforeSnapshot, null, 2)}
                                </pre>
                              </div>
                            )}
                            {rec.afterSnapshot && (
                              <div className={`rounded-lg border p-2 ${isDark ? 'border-white/[0.08] bg-[#121722]' : 'border-slate-200 bg-white'}`}>
                                <p className="text-[10px] font-semibold text-emerald-400 mb-1">Datos posteriores</p>
                                <pre className="text-[10px] font-mono overflow-x-auto whitespace-pre-wrap break-all">
                                  {JSON.stringify(rec.afterSnapshot, null, 2)}
                                </pre>
                              </div>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
            {records.length === 0 && !loading && (
              <tr>
                <td colSpan={7} className="py-6 text-center text-slate-400">
                  No hay acciones administrativas registradas con estos filtros.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
