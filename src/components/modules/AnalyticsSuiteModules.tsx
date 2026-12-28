import { setCloudLocalItem } from '../../lib/cloudLocalWrite';
import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Plus, Trash2, X } from 'lucide-react';
import { SYSTEM_MODULES } from '../../data/catalog';
import { useSportPro } from '../../context/SportProContext';
import { MediaAttachment } from '../../lib/mediaUtils';
import { MediaAttachmentGallery, MediaAttachmentUploader } from '../MediaAttachmentUploader';
import {
  AnaliticaStoreState,
  buildSeedAnaliticaStore,
  exportAnaliticaCSV,
} from '../../lib/analiticaUtils';
import { AnaliticaHeaderBar } from './analitica/AnaliticaHeaderBar';
import { AnaliticaInsightsTab } from './analitica/AnaliticaInsightsTab';
import { AnaliticaReportesTab } from './analitica/AnaliticaReportesTab';
import { Stage6CapabilityWorkbench } from './shared/Stage6CapabilityWorkbench';
import { Stage7CapabilityWorkbench } from './shared/Stage7CapabilityWorkbench';
import { Stage8CapabilityWorkbench } from './shared/Stage8CapabilityWorkbench';
import { Stage9CapabilityWorkbench } from './shared/Stage9CapabilityWorkbench';
import { Stage10CapabilityWorkbench } from './shared/Stage10CapabilityWorkbench';
import { Stage11CapabilityWorkbench } from './shared/Stage11CapabilityWorkbench';
import { Stage12CapabilityWorkbench } from './shared/Stage12CapabilityWorkbench';
import { Stage13CapabilityWorkbench } from './shared/Stage13CapabilityWorkbench';
import { Stage14CapabilityWorkbench } from './shared/Stage14CapabilityWorkbench';
import { Stage15CapabilityWorkbench } from './shared/Stage15CapabilityWorkbench';
import { Stage17CapabilityWorkbench } from './shared/Stage17CapabilityWorkbench';
import { Stage20CapabilityWorkbench } from './shared/Stage20CapabilityWorkbench';

export const AnalyticsSuiteModules: React.FC<{ moduleId: string }> = ({ moduleId }) => {
  const {
    moduleItems,
    createModuleItem,
    updateModuleItemStatus,
    softDeleteModuleItem,
    activeInstitution,
    theme,
    addNotification,
    logAudit,
  } = useSportPro();

  const isDark = theme === 'dark';
  const modInfo = SYSTEM_MODULES.find((m) => m.id === moduleId);
  const storageKey = `sportpro_analitica_v2_${activeInstitution.id}`;

  const hydrateStore = (raw: string | null): AnaliticaStoreState => {
    const seed = buildSeedAnaliticaStore(activeInstitution.id);
    if (!raw) return seed;
    try {
      const parsed = JSON.parse(raw) as Partial<AnaliticaStoreState>;
      if (parsed && Array.isArray(parsed.squadMetrics)) {
        return {
          squadMetrics: parsed.squadMetrics,
          leaderboard: Array.isArray(parsed.leaderboard) ? parsed.leaderboard : seed.leaderboard,
          historicalPeriods: Array.isArray(parsed.historicalPeriods)
            ? parsed.historicalPeriods
            : seed.historicalPeriods,
          predictiveScenarios: Array.isArray(parsed.predictiveScenarios)
            ? parsed.predictiveScenarios
            : seed.predictiveScenarios,
          savedReports: Array.isArray(parsed.savedReports)
            ? parsed.savedReports
            : seed.savedReports,
        };
      }
    } catch {
      // Fallback to seed on parse failure
    }
    return seed;
  };

  const [store, setStore] = useState<AnaliticaStoreState>(() => {
    try {
      return hydrateStore(localStorage.getItem(storageKey));
    } catch {
      return buildSeedAnaliticaStore(activeInstitution.id);
    }
  });

  useEffect(() => {
    try {
      setStore(hydrateStore(localStorage.getItem(storageKey)));
    } catch {
      setStore(buildSeedAnaliticaStore(activeInstitution.id));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  const updateStore = (updater: (prev: AnaliticaStoreState) => AnaliticaStoreState) => {
    setStore((prev) => {
      const next = updater(prev);
      try {
        setCloudLocalItem(storageKey, JSON.stringify(next));
      } catch {
        // Ignore storage quota error
      }
      return next;
    });
  };

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((curr) => (curr === msg ? null : curr)), 3200);
  };

  // Bottom synced KPI note form
  const [kpiTitle, setKpiTitle] = useState('');
  const [kpiMetric, setKpiMetric] = useState('');
  const [kpiMedia, setKpiMedia] = useState<MediaAttachment[]>([]);

  const records = useMemo(() => {
    const scoped = moduleItems.filter(
      (i) => !i.deleted && i.institutionId === activeInstitution.id && i.areaId === 'area_analitica'
    );
    const exact = scoped.filter((i) => i.moduleId === moduleId);
    return exact.length > 0 ? exact : scoped;
  }, [moduleItems, activeInstitution.id, moduleId]);

  const syncItem = (
    title: string,
    subtitle: string,
    metricValue?: string,
    attachments?: MediaAttachment[]
  ) => {
    void createModuleItem({
      moduleId,
      areaId: 'area_analitica',
      title,
      subtitle,
      metricValue,
      status: 'Activo',
      mediaAttachments: attachments,
    });
    addNotification({
      title: modInfo?.shortTitle ?? 'Analítica',
      body: `${title} · ${subtitle}`,
      level: 'info',
      moduleId,
    });
    logAudit('analitica_sync', moduleId, title);
  };

  const handleExportCsv = () => {
    if (moduleId === 'estadisticas') {
      exportAnaliticaCSV(
        `estadisticas_individuales_${activeInstitution.id}.csv`,
        ['Deportista', 'Categoría', 'Puesto', 'Minutos', 'Asistencia %', 'Wellness', 'ACWR', 'Rating', 'Estado'],
        store.leaderboard.map((a) => [
          a.name,
          a.category,
          a.position,
          a.minutesPlayed,
          a.attendancePct,
          a.wellnessScore,
          a.acwr,
          a.matchRating,
          a.riskFlag,
        ])
      );
    } else if (moduleId === 'analitica_avanzada') {
      exportAnaliticaCSV(
        `analitica_predictiva_${activeInstitution.id}.csv`,
        ['Área', 'Indicador', 'Valor Actual', 'Proyección', 'Confianza %', 'Severidad', 'Recomendación'],
        store.predictiveScenarios.map((s) => [
          s.area,
          s.indicator,
          s.currentVal,
          s.projectedVal,
          s.confidencePct,
          s.severity,
          s.recommendation,
        ])
      );
    } else if (moduleId === 'comparativa') {
      exportAnaliticaCSV(
        `comparativa_historica_${activeInstitution.id}.csv`,
        ['Período', 'Temporada', 'Asistencia %', 'Efectividad %', 'Readiness', 'Activos', 'Lesiones %', 'Retención %'],
        store.historicalPeriods.map((p) => [
          p.label,
          p.season,
          p.attendancePct,
          p.winRatePct,
          p.readinessAvg,
          p.activeMembers,
          p.injuryRatePct,
          p.revenueRetentionPct,
        ])
      );
    } else {
      exportAnaliticaCSV(
        `reportes_ejecutivos_${activeInstitution.id}.csv`,
        ['Código', 'Título', 'Alcance', 'Fecha', 'Autor', 'Resumen'],
        store.savedReports.map((r) => [r.code, r.title, r.scope, r.generatedAt, r.author, r.kpisSummary])
      );
    }
    showToast('Reporte CSV exportado correctamente.');
  };

  const surface = isDark ? 'sp-neon-card text-slate-100' : 'sp-neon-card text-slate-900';
  const inputCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100 placeholder-slate-500'
    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400';

  const handleAddKpiNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!kpiTitle.trim()) return;
    syncItem(kpiTitle.trim(), 'Conclusión analítica guardada', kpiMetric.trim() || undefined, kpiMedia);
    setKpiTitle('');
    setKpiMetric('');
    setKpiMedia([]);
    showToast('Hallazgo guardado en bitácora analítica.');
  };

  return (
    <div className="space-y-6">
      <AnaliticaHeaderBar moduleId={moduleId} onExportCsv={handleExportCsv} isDark={isDark} />

      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-xs shadow-xl flex items-center gap-2 print:hidden">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMsg}</span>
          <button type="button" onClick={() => setToastMsg(null)} className="ml-1 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {(moduleId === 'estadisticas' ||
        moduleId === 'analitica_avanzada' ||
        moduleId === 'comparativa') && (
        <AnaliticaInsightsTab moduleId={moduleId} store={store} isDark={isDark} />
      )}

      {moduleId === 'reportes' && (
        <div className="space-y-4">
          <AnaliticaReportesTab
            store={store}
            updateStore={updateStore}
            onSync={syncItem}
            onToast={showToast}
            isDark={isDark}
          />
          <Stage6CapabilityWorkbench
            lockedCapabilityCodes={['AX-06-050', 'AX-06-098', 'AX-06-099']}
            showAuditMatrix={false}
            compactMode={true}
            title="Reportes Nutricionales Minimizados y Cierre Mensual del Consultorio"
            subtitle="Exportación CSV/PDF minimizada con DNI enmascarado y resumen de ocupación y adherencia sin exponer historia privada."
          />
          <Stage7CapabilityWorkbench
            lockedCapabilityCodes={[
              'AX-07-068',
              'AX-07-069',
              'AX-07-098',
              'AX-07-099',
              'AX-07-100',
            ]}
            showAuditMatrix={false}
            compactMode={true}
            title="Reportes de Comedor, Desperdicio, Satisfacción y Cierre Mensual de Calidad Alimentaria"
            subtitle="Consolidación mensual de desperdicio vs consumo, índice de satisfacción y exportación minimizada CSV/PDF."
          />
          <Stage8CapabilityWorkbench
            lockedCapabilityCodes={[
              'AX-08-030',
              'AX-08-091',
              'AX-08-098',
              'AX-08-099',
              'AX-08-100',
            ]}
            showAuditMatrix={false}
            compactMode={true}
            title="Informe de Utilización del Local, KPIs del Propietario y Cierre Mensual del Gimnasio"
            subtitle="Consolidación mensual de ingresos, retención, desvíos contra meta trimestral y exportación minimizada."
          />
          <Stage9CapabilityWorkbench
            lockedCapabilityCodes={['AX-09-049', 'AX-09-069', 'AX-09-070', 'AX-09-100']}
            showAuditMatrix={false}
            compactMode={true}
            title="Informes de Progresión PT, Cumplimiento Remoto y Resumen Ejecutivo de Entrenadores"
            subtitle="Reportes claros para clientes, seguimiento de constancia a distancia, estancamientos y cierre de desarrollo PT."
          />
          <Stage10CapabilityWorkbench
            lockedCapabilityCodes={['AX-10-092', 'AX-10-099', 'AX-10-100']}
            showAuditMatrix={false}
            compactMode={true}
            title="Reportes de Horarios Baja Ocupación, Cancelaciones y Resumen Semanal del Estudio"
            subtitle="Consolidado semanal de formatos grupales, franjas de baja asistencia, cancelaciones y balance ejecutivo."
          />
          <Stage11CapabilityWorkbench
            lockedCapabilityCodes={['AX-11-094', 'AX-11-099', 'AX-11-100']}
            showAuditMatrix={false}
            compactMode={true}
            title="Reportes Oficiales Ministeriales, Cobertura Curricular y Cierre Académico Anual"
            subtitle="Consolidación para supervisión oficial y cierre anual bloqueable con exportación minimizada sin datos clínicos."
          />
          <Stage12CapabilityWorkbench
            lockedCapabilityCodes={['AX-12-080', 'AX-12-096', 'AX-12-099', 'AX-12-100']}
            showAuditMatrix={false}
            compactMode={true}
            title="Reportes de Cumplimiento Obligatorio por Rol, Calidad Docente y Cierre Anual del Centro Formativo"
            subtitle="Consolidado de brechas obligatorias por rol, impacto formativo, exportación oficial y cierre anual bloqueable."
          />
          <Stage13CapabilityWorkbench
            lockedCapabilityCodes={['AX-13-090', 'AX-13-100']}
            showAuditMatrix={false}
            compactMode={true}
            title="Balance de Muestras Artísticas y Cierre Anual de Dirección Cultural"
            subtitle="Consolidado final de funciones, recaudación en ARS$, retención y memoria anual bloqueable sin exponer medidas ni jurado."
          />
          <Stage14CapabilityWorkbench
            lockedCapabilityCodes={['AX-14-050', 'AX-14-100']}
            showAuditMatrix={false}
            compactMode={true}
            title="Reporte Técnico Diario de Agua y Balance Mensual del Complejo Acuático"
            subtitle="Consolidado sanitario diario en PDF/CSV y métricas mensuales de ocupación de carriles, seguridad y retención."
          />
          <Stage15CapabilityWorkbench
            lockedCapabilityCodes={['AX-15-070', 'AX-15-100']}
            showAuditMatrix={false}
            compactMode={true}
            title="Informe de Estado de Academia y Archivo Histórico de Graduaciones Marciales"
            subtitle="Estado integral del dojo/academia por sede y memoria histórica bloqueable de exámenes de cinturón y eventos."
          />
          <Stage17CapabilityWorkbench
            lockedCapabilityCodes={['AX-17-040', 'AX-17-050', 'AX-17-060', 'AX-17-070', 'AX-17-100']}
            showAuditMatrix={false}
            compactMode={true}
            title="Reportes de Auditoría Interna, Circuitos, Consumo de Insumos, Ocupación y Calidad Spa"
            subtitle="Informes bloqueables de cumplimiento de protocolos, jornadas de circuito, consumo mensual de cabinas y calidad operativa."
          />
          <Stage20CapabilityWorkbench
            lockedCapabilityCodes={['AX-20-093', 'AX-20-094', 'AX-20-095', 'AX-20-098', 'AX-20-099', 'AX-20-100']}
            showAuditMatrix={false}
            compactMode={true}
            title="Informes de Cierre de Campamento, Comparativa por Temporada, Continuidad y Archivo Histórico"
            subtitle="Reportes consolidados de incidentes/aprendizajes, revisión de ratios reales, plan de mejoras y archivo inmutable de ediciones."
          />
        </div>
      )}

      {(moduleId === 'analitica_avanzada' || moduleId === 'comparativa') && (
        <div className="space-y-4">
          <Stage8CapabilityWorkbench
            defaultCategoryIds={['8.7', '8.10']}
            showAuditMatrix={false}
            compactMode={true}
            title="Comparador Multi-Sucursal, Rentabilidad por Espacio y Tablero Gerencial"
            subtitle="Comparativa entre sedes de gimnasio, rentabilidad por m² funcional, índice pico/valle, cohortes y seguimiento de metas."
          />
          <Stage9CapabilityWorkbench
            lockedCapabilityCodes={['AX-09-043', 'AX-09-044', 'AX-09-049', 'AX-09-100']}
            showAuditMatrix={false}
            compactMode={true}
            title="Analítica de Adherencia, Progresión por Ciclos y Competencias del Equipo PT"
            subtitle="Evolución agregada de cumplimiento semanal, delta por bloque de entrenamiento y desempeño de entrenadores."
          />
          <Stage10CapabilityWorkbench
            defaultCategoryIds={['10.10']}
            showAuditMatrix={false}
            compactMode={true}
            title="Gestión del Estudio: Rentabilidad por Formato ARS$, Retención y Packs Grupales"
            subtitle="Indicadores determinísticos por disciplina, punto de equilibrio por clase, migración entre actividades y tableros ejecutivos."
          />
          <Stage11CapabilityWorkbench
            defaultCategoryIds={['11.10']}
            showAuditMatrix={true}
            compactMode={false}
            title="Dirección Académica: Tablero de Promoción y Alertas Tempranas"
            subtitle="Alertas explicables locales por asistencia/cobertura/devolución, cumplimiento docente y PIME."
          />
          <Stage12CapabilityWorkbench
            defaultCategoryIds={['12.10']}
            showAuditMatrix={true}
            compactMode={false}
            title="Gestión del Centro Formativo: Cohortes, Rentabilidad ARS$ y Deserción"
            subtitle="Tablero determinístico de ocupación, egresos, margen ARS$ y matrices de staff obligatorio."
          />
          <Stage13CapabilityWorkbench
            defaultCategoryIds={['13.10']}
            showAuditMatrix={true}
            compactMode={false}
            title="Dirección Artística, Pedagogía y Retención Cultural"
            subtitle="Coherencia curricular artística, equidad de rotación en roles, carga no clínica de ensayos y becas."
          />
          <Stage14CapabilityWorkbench
            showAuditMatrix={true}
            compactMode={false}
            title="Complejo Acuático Integral: Calidad de Agua, Vigilancia, Carriles y Familias"
            subtitle="Suite completa de natación sin IA paga: escuela por niveles, guardavidas, control pH/cloro, Heat Sheets y programas especiales."
          />
          <Stage15CapabilityWorkbench
            showAuditMatrix={true}
            compactMode={false}
            title="Dojo, Artes Marciales y Coordinación de Combate"
            subtitle="Suite marcial completa sin IA paga: grados y katas, combate controlado, preparación por asaltos, torneos/pesaje, tatamis, salvaguarda e instructores."
          />
          <Stage17CapabilityWorkbench
            showAuditMatrix={true}
            compactMode={false}
            title="Masoterapia, Recuperación Física No Clínica, Spas y Cabinas"
            subtitle="Suite wellness completa sin IA paga: catálogo no invasivo, protocolos/crio, circuitos, insumos/alergias, cabinas, menores, paquetes y calidad."
          />
          <Stage20CapabilityWorkbench
            showAuditMatrix={true}
            compactMode={false}
            title="Colonias, Campamentos, Educación Ambiental y Salidas al Aire Libre"
            subtitle="Suite completa sin IA paga: inscripción con menores/alergias, programación, ratios y retiros, rutas, contingencias, equipo, alojamiento, educación ambiental sin GPS sensible, familias y cierre."
          />
        </div>
      )}

      {/* Synced Firestore Analytics Ledger */}
      <div
        style={{ '--neon-accent': '#735EC2' } as React.CSSProperties}
        className={`p-5 ${surface} space-y-4 print:hidden`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold">Bitácora de Hallazgos y Reportes Emitidos</h3>
            <p className="text-xs text-slate-500">
              Conclusiones estadísticas e informes archivados para {activeInstitution.name}.
            </p>
          </div>
          <span className="text-xs font-mono text-violet-400 tabular-nums">{records.length} registros</span>
        </div>

        <form onSubmit={handleAddKpiNote} className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <input
            type="text"
            value={kpiTitle}
            onChange={(e) => setKpiTitle(e.target.value)}
            placeholder="Registrar hallazgo o conclusión de rendimiento..."
            className={`md:col-span-6 px-3 py-2 rounded-lg border text-xs ${inputCls}`}
          />
          <input
            type="text"
            value={kpiMetric}
            onChange={(e) => setKpiMetric(e.target.value)}
            placeholder="Valor KPI (ej. +8% asist.)"
            className={`md:col-span-3 px-3 py-2 rounded-lg border text-xs ${inputCls}`}
          />
          <button
            type="submit"
            className="md:col-span-3 py-2 px-3 rounded-lg bg-violet-500 hover:bg-violet-600 text-white font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Guardar Hallazgo</span>
          </button>
          <div className="md:col-span-12">
            <MediaAttachmentUploader
              attachments={kpiMedia}
              onChange={setKpiMedia}
              label="Adjuntar captura o gráfico de respaldo"
              compact
              isDark={isDark}
            />
          </div>
        </form>

        {records.length > 0 && (
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {records.slice(0, 10).map((r) => (
              <div
                key={r.id}
                className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${
                  isDark ? 'bg-[#0B0E16] border-white/10' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold truncate">{r.title}</span>
                    {r.metricValue && <span className="font-mono text-violet-400 text-[11px]">{r.metricValue}</span>}
                  </div>
                  <p className="text-[11px] text-slate-500 truncate">
                    {r.subtitle} · {r.dateStr || ''}
                  </p>
                  <MediaAttachmentGallery entityId={r.id} compact />
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      updateModuleItemStatus(r.id, r.status === 'Activo' ? 'Resuelto' : 'Activo')
                    }
                    className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 text-[11px] font-semibold cursor-pointer"
                  >
                    {r.status}
                  </button>
                  <button
                    type="button"
                    onClick={() => softDeleteModuleItem(r.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 cursor-pointer"
                    title="Mover a papelera"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
