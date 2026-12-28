import { setCloudLocalItem } from '../../lib/cloudLocalWrite';
import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, CheckCircle2, FileText, Landmark, Plus, Trash2, X } from 'lucide-react';
import { SYSTEM_MODULES } from '../../data/catalog';
import { useSportPro } from '../../context/SportProContext';
import { MediaAttachment } from '../../lib/mediaUtils';
import { MediaAttachmentGallery, MediaAttachmentUploader } from '../MediaAttachmentUploader';
import {
  FinanzasStoreState,
  buildEmptyFinanzasStore,
  exportFinanzasCSV,
} from '../../lib/finanzasUtils';
import { exportFinanzasExcelWorkbook } from '../../lib/finanzasExcelExporter';
import { FinanzasHeaderBar } from './finanzas/FinanzasHeaderBar';
import { FinanzasTreasuryTab } from './finanzas/FinanzasTreasuryTab';
import { FinanzasPosCommerceTab } from './finanzas/FinanzasPosCommerceTab';
import { FinanzasGovernanceTab } from './finanzas/FinanzasGovernanceTab';
import { Stage7CapabilityWorkbench } from './shared/Stage7CapabilityWorkbench';
import { Stage8CapabilityWorkbench } from './shared/Stage8CapabilityWorkbench';
import { Stage17CapabilityWorkbench } from './shared/Stage17CapabilityWorkbench';
import { Stage20CapabilityWorkbench } from './shared/Stage20CapabilityWorkbench';

export const FinanceSuiteModules: React.FC<{ moduleId: string }> = ({ moduleId }) => {
  const {
    moduleItems,
    createModuleItem,
    updateModuleItemStatus,
    softDeleteModuleItem,
    activeInstitution,
    user,
    theme,
    addNotification,
    logAudit,
    navigateTo,
  } = useSportPro();

  const isDark = theme === 'dark';
  const modInfo = SYSTEM_MODULES.find((m) => m.id === moduleId);
  const storageKey = `sportpro_finanzas_v2_${activeInstitution.id}`;

  const hydrateStore = (raw: string | null): FinanzasStoreState => {
    const empty = buildEmptyFinanzasStore();
    if (!raw) return empty;
    try {
      const parsed = JSON.parse(raw) as Partial<FinanzasStoreState>;
      if (parsed && Array.isArray(parsed.ledger)) {
        return {
          ledger: parsed.ledger,
          debtors: Array.isArray(parsed.debtors) ? parsed.debtors : empty.debtors,
          cashOpening: typeof parsed.cashOpening === 'number' ? parsed.cashOpening : empty.cashOpening,
          cashShiftCloses: Array.isArray(parsed.cashShiftCloses)
            ? parsed.cashShiftCloses
            : empty.cashShiftCloses,
          budgets: Array.isArray(parsed.budgets) ? parsed.budgets : empty.budgets,
          posProducts: Array.isArray(parsed.posProducts) ? parsed.posProducts : empty.posProducts,
          posSales: Array.isArray(parsed.posSales) ? parsed.posSales : empty.posSales,
          suppliers: Array.isArray(parsed.suppliers) ? parsed.suppliers : empty.suppliers,
          purchaseOrders: Array.isArray(parsed.purchaseOrders)
            ? parsed.purchaseOrders
            : empty.purchaseOrders,
          sponsors: Array.isArray(parsed.sponsors) ? parsed.sponsors : empty.sponsors,
          scholarships: Array.isArray(parsed.scholarships)
            ? parsed.scholarships
            : empty.scholarships,
          assemblies: Array.isArray(parsed.assemblies) ? parsed.assemblies : empty.assemblies,
          policies: Array.isArray(parsed.policies) ? parsed.policies : empty.policies,
          expedientes: Array.isArray(parsed.expedientes) ? parsed.expedientes : empty.expedientes,
          suiteExtras: Array.isArray(parsed.suiteExtras) ? parsed.suiteExtras : empty.suiteExtras,
        };
      }
    } catch {
      // Ignore parse error and fallback to empty
    }
    return empty;
  };

  const [store, setStore] = useState<FinanzasStoreState>(() => {
    try {
      return hydrateStore(localStorage.getItem(storageKey));
    } catch {
      return buildEmptyFinanzasStore();
    }
  });

  useEffect(() => {
    try {
      setStore(hydrateStore(localStorage.getItem(storageKey)));
    } catch {
      setStore(buildEmptyFinanzasStore());
    }
    const onFactoryReset = () => {
      setStore(buildEmptyFinanzasStore());
    };
    window.addEventListener('sportpro-factory-reset', onFactoryReset);
    return () => window.removeEventListener('sportpro-factory-reset', onFactoryReset);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  const updateStore = (updater: (prev: FinanzasStoreState) => FinanzasStoreState) => {
    setStore((prev) => {
      const next = updater(prev);
      try {
        setCloudLocalItem(storageKey, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      return next;
    });
  };

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [exportingExcel, setExportingExcel] = useState(false);
  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((curr) => (curr === msg ? null : curr)), 3200);
  };

  // Bottom ledger manual attachment state
  const [docTitle, setDocTitle] = useState('');
  const [docAmount, setDocAmount] = useState('');
  const [finMedia, setFinMedia] = useState<MediaAttachment[]>([]);

  const records = useMemo(() => {
    const scoped = moduleItems.filter(
      (i) => !i.deleted && i.institutionId === activeInstitution.id && i.areaId === 'area_finanzas'
    );
    if (
      ['suite_institucional', 'becas_beneficios', 'asambleas_actas', 'seguros_cumplimiento'].includes(
        moduleId
      )
    ) {
      return scoped;
    }
    const exact = scoped.filter((i) => i.moduleId === moduleId);
    return exact.length > 0 ? exact : scoped;
  }, [moduleItems, activeInstitution.id, moduleId]);

  const syncItem = (title: string, subtitle: string, status: string, metricValue?: string) => {
    void createModuleItem({
      moduleId,
      areaId: 'area_finanzas',
      title,
      subtitle,
      status,
      metricValue,
    });
    addNotification({
      title: modInfo?.shortTitle ?? 'Finanzas',
      body: `${title} · ${subtitle}`,
      level: 'info',
      moduleId,
    });
  };

  const handleAudit = (action: string, details: string) => {
    logAudit(action, moduleId, details);
  };

  const handleExportExcel = async () => {
    if (exportingExcel) return;
    setExportingExcel(true);
    try {
      const res = await exportFinanzasExcelWorkbook({
        institutionName: activeInstitution.name,
        currency: activeInstitution.currency || 'ARS$',
        moduleId,
        moduleTitle: modInfo?.title,
        preparedBy: user?.displayName || 'Tesorería SportPro',
        store,
        syncedRecords: records,
      });
      logAudit(
        'Exportar Excel Contable',
        moduleId,
        `${res.filename} (${res.sheetsCount} hojas, ${res.journalLinesCount} líneas de Libro Diario)`
      );
      showToast(
        `Excel contable exportado (${res.sheetsCount} hojas: Libro Diario, Mayor, Sumas y Saldos, Balance y Flujo).`
      );
    } catch (err) {
      showToast(
        `No se pudo generar el Excel: ${err instanceof Error ? err.message : 'Error inesperado'}`
      );
    } finally {
      setExportingExcel(false);
    }
  };

  const handleExportModuleCSV = () => {
    if (moduleId === 'finanzas') {
      exportFinanzasCSV(
        'finanzas_libro_diario',
        ['Comprobante', 'Fecha', 'Tipo', 'Rubro', 'Concepto', 'Medio', 'Monto', 'Estado'],
        store.ledger.map((t) => [
          t.receiptCode,
          t.dateISO,
          t.type,
          t.category,
          t.concept,
          t.paymentMethod,
          t.amount,
          t.status,
        ])
      );
      return;
    }
    if (moduleId === 'arqueo_caja') {
      exportFinanzasCSV(
        'arqueo_caja_cierres',
        ['Fecha', 'Turno', 'Apertura', 'EfectivoVentas', 'Digital', 'Contado', 'Diferencia', 'Responsable'],
        store.cashShiftCloses.map((c) => [
          c.dateISO,
          c.shiftName,
          c.openingAmount,
          c.cashSales,
          c.digitalSales,
          c.countedCash,
          c.difference,
          c.closedBy,
        ])
      );
      return;
    }
    if (moduleId === 'presupuesto_actividades') {
      exportFinanzasCSV(
        'presupuesto_actividades',
        ['Area', 'Periodo', 'Asignado', 'Ejecutado', 'Responsable'],
        store.budgets.map((b) => [b.area, b.period, b.assigned, b.spent, b.owner])
      );
      return;
    }
    if (moduleId === 'bufet_cantina' || moduleId === 'tienda_oficial') {
      const scope = moduleId === 'tienda_oficial' ? 'tienda' : 'cantina';
      exportFinanzasCSV(
        `${moduleId}_ventas`,
        ['Ticket', 'Hora', 'Detalle', 'MedioPago', 'Evento', 'Total'],
        store.posSales
          .filter((s) => s.scope === scope)
          .map((s) => [s.ticketCode, s.timestamp, s.summary, s.paymentMethod, s.eventLabel || '', s.total])
      );
      return;
    }
    if (moduleId === 'compras_proveedores') {
      exportFinanzasCSV(
        'compras_ordenes',
        ['Codigo', 'Fecha', 'Proveedor', 'Concepto', 'CentroCosto', 'Importe', 'Estado'],
        store.purchaseOrders.map((p) => [
          p.code,
          p.dateISO,
          p.supplierName,
          p.concept,
          p.costCenter,
          p.amount,
          p.status,
        ])
      );
      return;
    }
    if (moduleId === 'patrocinios_sponsors') {
      exportFinanzasCSV(
        'patrocinios_sponsors',
        ['Marca', 'Categoria', 'CanonMensual', 'TotalContrato', 'Vigencia', 'Estado'],
        store.sponsors.map((s) => [
          s.brand,
          s.tier,
          s.monthlyValue,
          s.totalContractValue,
          s.validUntilISO,
          s.status,
        ])
      );
      return;
    }
    if (moduleId === 'becas_beneficios') {
      exportFinanzasCSV(
        'becas_beneficios',
        ['Beneficiario', 'Motivo', 'Tipo', 'Valor', 'CuotaBase', 'Vigencia', 'Estado'],
        store.scholarships.map((b) => [
          b.beneficiary,
          b.reason,
          b.discountType,
          b.value,
          b.baseFee,
          b.validUntilISO,
          b.status,
        ])
      );
      return;
    }
    if (moduleId === 'seguros_cumplimiento') {
      exportFinanzasCSV(
        'seguros_cumplimiento',
        ['Poliza', 'Titulo', 'Entidad', 'Alcance', 'Vencimiento', 'Estado'],
        store.policies.map((p) => [
          p.policyNumber,
          p.title,
          p.provider,
          p.scope,
          p.expiryISO,
          p.status,
        ])
      );
      return;
    }
    exportFinanzasCSV(
      moduleId,
      ['Fecha', 'Titulo', 'Detalle', 'Estado', 'Importe'],
      records.map((r) => [r.dateStr || '', r.title, r.subtitle || '', r.status, r.metricValue || ''])
    );
  };

  const handleAttachAccountingDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim()) return;
    await createModuleItem({
      moduleId,
      areaId: 'area_finanzas',
      title: docTitle.trim(),
      subtitle: `${modInfo?.title ?? moduleId} · ${activeInstitution.name}`,
      status: 'Validado',
      metricValue: docAmount.trim() || 'Respaldo',
      mediaAttachments: finMedia,
    });
    logAudit('Respaldo Documental Finanzas', moduleId, docTitle.trim());
    setDocTitle('');
    setDocAmount('');
    setFinMedia([]);
    showToast('Comprobante guardado en el libro institucional.');
  };

  const surface = isDark ? 'sp-neon-card text-slate-100' : 'sp-neon-card text-slate-900';
  const inputCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-100 placeholder:text-slate-500'
    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400';

  const isTreasuryModule =
    moduleId === 'finanzas' || moduleId === 'arqueo_caja' || moduleId === 'presupuesto_actividades';
  const isPosOrCommerceModule =
    moduleId === 'bufet_cantina' ||
    moduleId === 'tienda_oficial' ||
    moduleId === 'compras_proveedores' ||
    moduleId === 'patrocinios_sponsors';

  return (
    <div className="space-y-5">
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white border border-emerald-500/40 shadow-xl text-xs font-semibold flex items-center gap-2 print:hidden">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMsg}</span>
          <button type="button" onClick={() => setToastMsg(null)} className="ml-1 text-slate-400 hover:text-white cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <FinanzasHeaderBar
        moduleId={moduleId}
        onExportExcel={handleExportExcel}
        exportingExcel={exportingExcel}
        onExportCsv={handleExportModuleCSV}
        isDark={isDark}
      />

      {(moduleId === 'suite_institucional' || moduleId === 'gestion_administrativa') && (
        <div
          className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
            isDark
              ? 'bg-[#12161F] border-[#C83246]/35 text-slate-100'
              : 'bg-white border-[#C83246]/30 text-slate-900 shadow-sm'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#C83246]/15 text-[#C83246] flex items-center justify-center shrink-0">
              <Landmark className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold">
                Nuevo Centro Unificado de Administración Institucional 360°
              </div>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Accede a los 20 módulos institucionales, Gemelo Digital, Organigrama, Semáforo, Riesgos, Expediente 360° y Asistente IA manteniendo todos estos registros sincronizados.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigateTo('administracion_institucional')}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#C83246] hover:bg-[#b0283a] text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5"
          >
            <span>Abrir Administración Institucional</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {isTreasuryModule && (
        <FinanzasTreasuryTab
          moduleId={moduleId}
          ledger={store.ledger}
          debtors={store.debtors}
          cashOpening={store.cashOpening}
          cashShiftCloses={store.cashShiftCloses}
          budgets={store.budgets}
          onChangeLedger={(ledger) => updateStore((s) => ({ ...s, ledger }))}
          onChangeDebtors={(debtors) => updateStore((s) => ({ ...s, debtors }))}
          onChangeCashOpening={(cashOpening) => updateStore((s) => ({ ...s, cashOpening }))}
          onChangeShiftCloses={(cashShiftCloses) => updateStore((s) => ({ ...s, cashShiftCloses }))}
          onChangeBudgets={(budgets) => updateStore((s) => ({ ...s, budgets }))}
          onSyncItem={syncItem}
          onAudit={handleAudit}
          onToast={showToast}
          isDark={isDark}
        />
      )}

      {isPosOrCommerceModule && (
        <FinanzasPosCommerceTab
          moduleId={moduleId}
          products={store.posProducts}
          sales={store.posSales}
          suppliers={store.suppliers}
          purchaseOrders={store.purchaseOrders}
          sponsors={store.sponsors}
          onChangeProducts={(posProducts) => updateStore((s) => ({ ...s, posProducts }))}
          onChangeSales={(posSales) => updateStore((s) => ({ ...s, posSales }))}
          onChangeSuppliers={(suppliers) => updateStore((s) => ({ ...s, suppliers }))}
          onChangeOrders={(purchaseOrders) => updateStore((s) => ({ ...s, purchaseOrders }))}
          onChangeSponsors={(sponsors) => updateStore((s) => ({ ...s, sponsors }))}
          onSyncItem={syncItem}
          onAudit={handleAudit}
          onToast={showToast}
          isDark={isDark}
        />
      )}

      {moduleId === 'bufet_cantina' && (
        <Stage7CapabilityWorkbench
          defaultCategoryIds={['7.1', '7.2', '7.3', '7.4', '7.6', '7.7', '7.10']}
          showAuditMatrix={true}
          compactMode={false}
          title="Cocina Central, Recetario, Menús, Producción, Comedor y Calidad HACCP"
          subtitle="Biblioteca de recetas con costos y fotografía, escalado automático, orden de producción diaria, servicio de comedor y control de calidad."
        />
      )}

      {moduleId === 'compras_proveedores' && (
        <>
          <Stage7CapabilityWorkbench
            defaultCategoryIds={['7.5', '7.10']}
            showAuditMatrix={false}
            compactMode={true}
            title="Organización de Compras Alimentarias, Recepción por Lote y Proveedores"
            subtitle="Consolidación de compras desde el menú semanal, control de vencimientos/lotes, recepción térmica y retiro preventivo."
          />
          <Stage17CapabilityWorkbench
            lockedCapabilityCodes={['AX-17-057', 'AX-17-060']}
            showAuditMatrix={false}
            compactMode={true}
            title="Proveedores de Aceites, Descartables y Lavandería de Cabinas"
            subtitle="Registro de proveedores habilitados e informe mensual de consumo e insumos de spa/recuperación."
          />
        </>
      )}

      {!isTreasuryModule && !isPosOrCommerceModule && (
        <FinanzasGovernanceTab
          moduleId={
            moduleId as
              | 'suite_institucional'
              | 'becas_beneficios'
              | 'asambleas_actas'
              | 'seguros_cumplimiento'
              | 'gestion_administrativa'
          }
          store={store}
          onChangeScholarships={(scholarships) => updateStore((s) => ({ ...s, scholarships }))}
          onChangeAssemblies={(assemblies) => updateStore((s) => ({ ...s, assemblies }))}
          onChangePolicies={(policies) => updateStore((s) => ({ ...s, policies }))}
          onChangeExpedientes={(expedientes) => updateStore((s) => ({ ...s, expedientes }))}
          onChangeSuiteExtras={(suiteExtras) => updateStore((s) => ({ ...s, suiteExtras }))}
          onSyncItem={syncItem}
          onAudit={handleAudit}
          onToast={showToast}
          isDark={isDark}
        />
      )}

      {(moduleId === 'finanzas' ||
        moduleId === 'presupuesto_actividades' ||
        moduleId === 'suite_institucional') && (
        <>
          <Stage8CapabilityWorkbench
            defaultCategoryIds={['8.1', '8.6', '8.10']}
            showAuditMatrix={false}
            compactMode={true}
            title="Modelo de Negocio, Planes, Prorrateo y Control Gerencial de Gimnasio"
            subtitle="Niveles de servicio, prorrateo de cambios/altas, presupuesto por áreas del gimnasio sincronizado con Finanzas, desvíos y cierre mensual."
          />
          <Stage20CapabilityWorkbench
            lockedCapabilityCodes={['AX-20-097']}
            showAuditMatrix={false}
            compactMode={true}
            title="Costo por Jornada y Participante en Colonias y Campamentos ARS$"
            subtitle="Cálculo financiero determinístico por día de turno y participante en salidas, traslados, comedor y staff."
          />
        </>
      )}

      {(moduleId === 'becas_beneficios' || moduleId === 'finanzas') && (
        <Stage17CapabilityWorkbench
          lockedCapabilityCodes={['AX-17-081', 'AX-17-084', 'AX-17-085', 'AX-17-090']}
          showAuditMatrix={false}
          compactMode={true}
          title="Paquetes por Objetivo, Membresías Zona Wellness, Beneficios Corporativos y Renovaciones"
          subtitle="Bonos de sesiones de bienestar con control de saldo, pases mensuales, convenios con empresas y revisión de objetivos."
        />
      )}

      {/* Respaldo Contable & Comprobantes Sincronizados */}
      <div
        style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
        className={`p-5 ${surface} space-y-4 print:hidden`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold">Comprobantes & Registros Contables Sincronizados</h3>
            <p className="text-xs text-slate-500">
              Facturas, comprobantes QR y documentación administrativa para {modInfo?.title ?? moduleId}
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400 tabular-nums">{records.length} registro(s)</span>
        </div>

        <form onSubmit={handleAttachAccountingDoc} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input
              type="text"
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              placeholder="Descripción del comprobante / factura..."
              className={`sm:col-span-2 px-3 py-2 rounded-lg border ${inputCls}`}
            />
            <input
              type="text"
              value={docAmount}
              onChange={(e) => setDocAmount(e.target.value)}
              placeholder="Importe ARS$ o referencia"
              className={`px-3 py-2 rounded-lg border font-mono ${inputCls}`}
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Adjuntar Respaldo</span>
            </button>
          </div>

          <MediaAttachmentUploader
            attachments={finMedia}
            onChange={setFinMedia}
            label="Adjuntar factura PDF, foto de ticket o comprobante de transferencia"
            compact
            maxItems={4}
            isDark={isDark}
          />
        </form>

        {records.length > 0 && (
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1 text-xs">
            {records.slice(0, 15).map((i) => (
              <div
                key={i.id}
                className="p-3 rounded-xl border border-slate-200/80 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-2"
              >
                <div className="flex items-start gap-2 min-w-0 flex-1">
                  <FileText className="w-4 h-4 text-rose-500 mt-0.5 shrink-0" />
                  <div className="space-y-1 min-w-0">
                    <p className="font-semibold truncate">{i.title}</p>
                    <p className="text-slate-500">{i.subtitle} · {i.status}</p>
                    <MediaAttachmentGallery entityId={i.id} compact />
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono font-semibold text-emerald-500 tabular-nums">{i.metricValue}</span>
                  <button
                    type="button"
                    onClick={() =>
                      void updateModuleItemStatus(
                        i.id,
                        i.status === 'Pagado' || i.status === 'Cobrado' || i.status === 'Resuelto'
                          ? 'Pendiente'
                          : i.moduleId === 'gestion_administrativa'
                          ? 'Resuelto'
                          : 'Pagado'
                      )
                    }
                    title="Avanzar estado"
                    className="p-1.5 rounded-lg border border-slate-200/80 dark:border-white/[0.1] text-emerald-500 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void softDeleteModuleItem(i.id)}
                    title="Mover a Papelera"
                    className="p-1.5 rounded-lg border border-slate-200/80 dark:border-white/[0.1] text-rose-500 cursor-pointer"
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
