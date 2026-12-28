import React, { useMemo, useState } from 'react';
import { CheckSquare, Download, FileSpreadsheet, FileText, Plus, Printer, Square } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AnaliticaStoreState,
  ExecutiveReportSnapshot,
  exportAnaliticaCSV,
} from '../../../lib/analiticaUtils';
import { useSportPro } from '../../../context/SportProContext';

interface Props {
  store: AnaliticaStoreState;
  updateStore: (updater: (prev: AnaliticaStoreState) => AnaliticaStoreState) => void;
  onSync: (title: string, subtitle: string, metric?: string) => void;
  onToast: (msg: string) => void;
  isDark: boolean;
}

const REPORT_SECTIONS = [
  { id: 'deportivo', label: 'Resumen Deportivo & Categorías' },
  { id: 'salud', label: 'Carga ACWR, Readiness & Prevención' },
  { id: 'operacion', label: 'Actividad Institucional en Vivo' },
  { id: 'comparativa', label: 'Evolución Histórica de Temporadas' },
  { id: 'auditoria', label: 'Trazabilidad & Auditoría Reciente' },
];

export const AnaliticaReportesTab: React.FC<Props> = ({
  store,
  updateStore,
  onSync,
  onToast,
  isDark,
}) => {
  const { activeInstitution, moduleItems, auditLogs, user } = useSportPro();
  const surface = isDark ? 'sp-neon-card text-slate-100' : 'sp-neon-card text-slate-900';
  const inputCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-100 placeholder-slate-500'
    : 'bg-slate-50 border-slate-200/80 text-slate-900 placeholder-slate-400';

  const [reportTitle, setReportTitle] = useState(
    `Informe Ejecutivo Integral · ${activeInstitution.name}`
  );
  const [reportScope, setReportScope] = useState('Todas las áreas');
  const [selectedSections, setSelectedSections] = useState<string[]>(
    REPORT_SECTIONS.map((s) => s.id)
  );

  const scopedItems = useMemo(
    () => moduleItems.filter((i) => !i.deleted && i.institutionId === activeInstitution.id),
    [moduleItems, activeInstitution.id]
  );

  const areaDistribution = useMemo(() => {
    const counts: Record<string, number> = {};
    scopedItems.forEach((i) => {
      const k = i.areaId.replace('area_', '').toUpperCase();
      counts[k] = (counts[k] || 0) + 1;
    });
    return Object.entries(counts).map(([area, cantidad]) => ({ area, cantidad }));
  }, [scopedItems]);

  const toggleSection = (id: string) => {
    setSelectedSections((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSaveSnapshot = (e: React.FormEvent) => {
    e.preventDefault();
    const code = `INF-${activeInstitution.id.slice(0, 3).toUpperCase()}-${String(
      store.savedReports.length + 1
    ).padStart(2, '0')}`;
    const snap: ExecutiveReportSnapshot = {
      id: `rep_${Date.now()}`,
      code,
      title: reportTitle.trim() || 'Informe Ejecutivo',
      scope: reportScope,
      generatedAt: new Date().toISOString().slice(0, 10),
      author: user?.displayName || 'Dirección Deportiva',
      sectionsCount: selectedSections.length,
      kpisSummary: `${scopedItems.length} registros activos · ${store.squadMetrics.length} planteles · ${auditLogs.length} eventos`,
    };
    updateStore((prev) => ({ ...prev, savedReports: [snap, ...prev.savedReports] }));
    onSync(`Reporte: ${snap.title}`, `${snap.code} · ${snap.sectionsCount} secciones`, snap.code);
    onToast(`Dossier ${code} archivado en historial.`);
  };

  const latestPeriod = store.historicalPeriods[store.historicalPeriods.length - 1];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Report Configurator */}
        <form
          onSubmit={handleSaveSnapshot}
          style={{ '--neon-accent': '#735EC2' } as React.CSSProperties}
          className={`lg:col-span-5 p-5 ${surface} space-y-3 h-fit print:hidden`}
        >
          <h2 className="text-sm font-bold flex items-center gap-2">
            <FileText className="w-4 h-4 text-violet-400" />
            <span>Constructor de Dossier Ejecutivo</span>
          </h2>

          <input
            type="text"
            value={reportTitle}
            onChange={(e) => setReportTitle(e.target.value)}
            placeholder="Título del informe..."
            className={`w-full px-3 py-2 rounded-lg border text-xs font-semibold ${inputCls}`}
          />

          <select
            value={reportScope}
            onChange={(e) => setReportScope(e.target.value)}
            className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
          >
            <option value="Todas las áreas">Todas las áreas</option>
            <option value="Deportivo & Metodología">Deportivo & Metodología</option>
            <option value="Salud & Rendimiento">Salud & Rendimiento</option>
            <option value="Dirección & Finanzas">Dirección & Finanzas</option>
          </select>

          <div className="space-y-1.5 pt-1">
            <p className="text-[11px] font-mono text-slate-500">SECCIONES INCLUIDAS</p>
            {REPORT_SECTIONS.map((sec) => {
              const checked = selectedSections.includes(sec.id);
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => toggleSection(sec.id)}
                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg border text-xs text-left cursor-pointer ${
                    checked
                      ? 'border-violet-500/40 bg-violet-500/10 text-violet-300 font-semibold'
                      : 'border-white/[0.08] text-slate-400'
                  }`}
                >
                  {checked ? (
                    <CheckSquare className="w-4 h-4 text-violet-400 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-500 shrink-0" />
                  )}
                  <span>{sec.label}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2">
            <button
              type="submit"
              className="py-2.5 rounded-xl bg-violet-500 hover:bg-violet-600 text-white font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Archivar Snapshot</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="py-2.5 rounded-xl border border-slate-300 dark:border-white/15 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir / PDF</span>
            </button>
          </div>

          <div className="pt-2 border-t border-white/[0.08] space-y-2">
            <p className="text-[11px] font-mono text-slate-500">PAQUETES EXCEL / CSV</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  exportAnaliticaCSV(
                    `reporte_planteles_${activeInstitution.id}.csv`,
                    ['Categoría', 'Deportistas', 'Asistencia %', 'Readiness', 'ACWR', 'Victorias', 'Derrotas'],
                    store.squadMetrics.map((s) => [
                      s.category,
                      s.athletesCount,
                      s.attendancePct,
                      s.readinessAvg,
                      s.acwrAvg,
                      s.wins,
                      s.losses,
                    ])
                  )
                }
                className="px-3 py-2 rounded-lg border border-white/[0.08] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer hover:bg-white/5"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                <span>CSV Planteles</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  exportAnaliticaCSV(
                    `reporte_auditoria_${activeInstitution.id}.csv`,
                    ['Acción', 'Módulo', 'Detalle', 'Actor', 'Fecha'],
                    auditLogs.map((l) => [l.action, l.moduleId, l.details, l.actorName, l.createdAt])
                  )
                }
                className="px-3 py-2 rounded-lg border border-white/[0.08] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer hover:bg-white/5"
              >
                <Download className="w-3.5 h-3.5 text-sky-400" />
                <span>CSV Auditoría</span>
              </button>
            </div>
          </div>
        </form>

        {/* Printable Executive Dossier Preview */}
        <div className="lg:col-span-7 p-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white text-slate-900 space-y-5">
          <div className="border-b border-slate-200 pb-4 flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-xs font-mono text-violet-700 font-semibold">{activeInstitution.name}</p>
              <h2 className="text-xl font-bold mt-0.5">{reportTitle}</h2>
              <p className="text-xs text-slate-500">Alcance: {reportScope}</p>
            </div>
            <div className="text-right text-xs font-mono text-slate-500">
              <p>{new Date().toLocaleDateString('es-AR')}</p>
              <p>{user?.displayName || 'Dirección'}</p>
            </div>
          </div>

          {selectedSections.includes('deportivo') && (
            <div className="space-y-2">
              <h3 className="text-xs font-mono font-bold uppercase text-slate-500">
                1. Resumen Deportivo por Categoría
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {store.squadMetrics.map((sq) => (
                  <div key={sq.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-[11px] font-bold truncate">{sq.category}</p>
                    <p className="text-sm font-mono font-bold text-violet-700 mt-1">
                      {sq.attendancePct}% asist.
                    </p>
                    <p className="text-[10px] font-mono text-slate-500">
                      {sq.wins}G · {sq.draws}E · {sq.losses}P
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {selectedSections.includes('salud') && (
            <div className="space-y-2">
              <h3 className="text-xs font-mono font-bold uppercase text-slate-500">
                2. Indicadores de Carga y Prevención
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {store.predictiveScenarios.slice(0, 2).map((sc) => (
                  <div key={sc.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                    <div className="flex justify-between font-bold">
                      <span>{sc.area}</span>
                      <span className="font-mono text-violet-700">{sc.severity}</span>
                    </div>
                    <p className="text-slate-600 mt-0.5">
                      {sc.indicator}: {sc.currentVal} → {sc.projectedVal}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {selectedSections.includes('operacion') && (
            <div className="space-y-2">
              <h3 className="text-xs font-mono font-bold uppercase text-slate-500">
                3. Volumen Operativo por Área ({scopedItems.length} registros)
              </h3>
              {areaDistribution.length > 0 ? (
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={areaDistribution}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="area" tick={{ fontSize: 10, fill: '#475569' }} />
                      <YAxis tick={{ fontSize: 10, fill: '#475569' }} />
                      <Tooltip />
                      <Bar dataKey="cantidad" fill="#735EC2" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-xs text-slate-500">Operación sincronizada en tiempo real.</p>
              )}
            </div>
          )}

          {selectedSections.includes('comparativa') && latestPeriod && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex flex-wrap justify-between gap-2">
              <span>
                <strong>{latestPeriod.label}:</strong> {latestPeriod.activeMembers} activos ·{' '}
                {latestPeriod.trainingHours} hs entrenadas
              </span>
              <span className="font-mono font-bold text-emerald-700">
                Retención {latestPeriod.revenueRetentionPct}%
              </span>
            </div>
          )}

          {selectedSections.includes('auditoria') && (
            <div className="space-y-1.5">
              <h3 className="text-xs font-mono font-bold uppercase text-slate-500">
                4. Últimos Eventos de Trazabilidad ({auditLogs.length})
              </h3>
              {auditLogs.slice(0, 4).map((l) => (
                <div key={l.id} className="text-[11px] flex justify-between border-b border-slate-100 py-1">
                  <span>
                    <strong>{l.action}</strong> · {l.details}
                  </span>
                  <span className="font-mono text-slate-500">{l.actorName}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Saved executive snapshots */}
      <div
        style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
        className={`p-5 ${surface} space-y-3 print:hidden`}
      >
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Informes Ejecutivos Archivados ({store.savedReports.length})
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {store.savedReports.map((rep) => (
            <div
              key={rep.id}
              style={{ '--neon-accent': '#735EC2' } as React.CSSProperties}
              className="sp-neon-card p-3.5"
            >
              <div className="flex items-center justify-between text-[11px] font-mono text-violet-400">
                <span>{rep.code}</span>
                <span>{rep.generatedAt}</span>
              </div>
              <p className="text-xs font-bold mt-1">{rep.title}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">{rep.kpisSummary}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
