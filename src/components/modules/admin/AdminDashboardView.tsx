import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Layers,
  Pin,
  Printer,
  Settings2,
  ShieldAlert,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import {
  ADMIN_MODULES,
  ADVANCED_ADMIN_TOOLS,
  computeDaysUntilISO,
  exportInstitutionalExcel,
  exportInstitutionalTableCSV,
  exportInstitutionalTablePDF,
} from '../../../lib/institutionalAdminPure';
import type { AdminModuleKey } from '../../../types/institutionalAdmin';
import { AdminSharedProps, getSemaforoColor } from './adminViewProps';

const DEFAULT_PINNED: AdminModuleKey[] = [
  'm01_identidad',
  'm05_miembros',
  'm06_roles_permisos',
  'm09_finanzas',
  'm12_documentacion',
  'm13_inscripciones_admisiones',
];

export const AdminDashboardView: React.FC<AdminSharedProps> = ({
  isDark,
  selectedSede,
  bundle,
  identity,
  saveRecord,
  finanzas,
  hr,
  instalaciones,
  registry,
  categoryRegistry,
  semaforo,
  decisions,
  digitalTwin,
  onSelectModule,
  onSelectTool,
  cardCls,
  subCardCls,
  btnPrimaryCls,
  btnSecondaryCls,
  textPrimary,
  textMuted,
}) => {
  const { activeInstitution, auditLogs, logAudit, addNotification } = useSportPro();
  const [configuringPins, setConfiguringPins] = useState(false);

  const pinnedKeys = useMemo<AdminModuleKey[]>(() => {
    const saved = bundle.prefs?.pinnedModuleKeys;
    return Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_PINNED;
  }, [bundle.prefs]);

  const sedeFilter = selectedSede === 'Todas las Sedes' ? '' : selectedSede.toLowerCase();

  const filteredPersons = useMemo(() => {
    if (!sedeFilter) return registry.persons;
    return registry.persons.filter((p) =>
      (p.sedeName || 'Sede Central').toLowerCase().includes(sedeFilter)
    );
  }, [registry.persons, sedeFilter]);

  const totalIngresos = useMemo(
    () =>
      finanzas.ledger
        .filter((t) => t.type === 'Ingreso')
        .reduce((acc, t) => acc + t.amount, 0),
    [finanzas.ledger]
  );

  const totalEgresos = useMemo(
    () =>
      finanzas.ledger
        .filter((t) => t.type === 'Egreso')
        .reduce((acc, t) => acc + t.amount, 0),
    [finanzas.ledger]
  );

  const totalMora = useMemo(
    () =>
      finanzas.debtors
        .filter((d) => d.status === 'Mora')
        .reduce((acc, d) => acc + d.amount, 0),
    [finanzas.debtors]
  );

  const expiringDocs = useMemo(() => {
    const docs = bundle.documents
      .map((d) => ({
        id: d.id,
        title: d.title,
        kind: d.docType,
        expiresAtISO: d.expiresAtISO || '—',
        days: computeDaysUntilISO(d.expiresAtISO),
        status: d.status,
      }))
      .filter((d) => d.status === 'Vencido' || d.status === 'Por Vencer' || (d.days !== null && d.days <= 45));

    const policies = finanzas.policies
      .filter((p) => p.status === 'Vencido' || p.status === 'Por Vencer')
      .map((p) => ({
        id: p.id,
        title: `${p.title} (${p.policyNumber})`,
        kind: 'Póliza / Seguro',
        expiresAtISO: p.expiryISO,
        days: computeDaysUntilISO(p.expiryISO),
        status: p.status,
      }));

    return [...docs, ...policies].sort((a, b) => (a.days ?? 999) - (b.days ?? 999));
  }, [bundle.documents, finanzas.policies]);

  const openTasks = useMemo(
    () => bundle.tasks.filter((t) => t.status !== 'Completada'),
    [bundle.tasks]
  );

  const criticalAlerts = useMemo(() => {
    const out: Array<{ id: string; area: string; message: string; severity: 'alta' | 'media'; moduleKey: AdminModuleKey }> = [];
    semaforo.forEach((dim) => {
      dim.alerts.forEach((al, i) => {
        out.push({
          id: `${dim.key}_${i}`,
          area: dim.label,
          message: al,
          severity: dim.status === 'rojo' ? 'alta' : 'media',
          moduleKey: dim.targetModuleKey,
        });
      });
    });
    return out;
  }, [semaforo]);

  const financeChartData = useMemo(() => {
    const map = new Map<string, { period: string; Ingresos: number; Egresos: number }>();
    for (const tx of finanzas.ledger) {
      const month = (tx.dateISO || '').slice(0, 7) || 'Sin fecha';
      const entry = map.get(month) || { period: month, Ingresos: 0, Egresos: 0 };
      if (tx.type === 'Ingreso') entry.Ingresos += tx.amount;
      else entry.Egresos += tx.amount;
      map.set(month, entry);
    }
    const sorted = Array.from(map.values()).sort((a, b) => a.period.localeCompare(b.period)).slice(-6);
    if (sorted.length === 0) {
      return [
        {
          period: new Date().toISOString().slice(0, 7),
          Ingresos: totalIngresos,
          Egresos: totalEgresos,
        },
      ];
    }
    return sorted;
  }, [finanzas.ledger, totalIngresos, totalEgresos]);

  const disciplineChartData = useMemo(() => {
    return categoryRegistry.disciplines.slice(0, 8).map((d) => {
      const catsCount = categoryRegistry.categories.filter((c) => c.disciplineId === d.id).length;
      const membersCount = filteredPersons.filter(
        (p) =>
          p.primaryDiscipline.toLowerCase() === d.name.toLowerCase() ||
          p.disciplineIds.includes(d.id)
      ).length;
      return {
        name: d.name.slice(0, 14),
        Miembros: membersCount,
        Categorías: catsCount,
      };
    });
  }, [categoryRegistry.disciplines, categoryRegistry.categories, filteredPersons]);

  const togglePin = async (key: AdminModuleKey) => {
    const exists = pinnedKeys.includes(key);
    const nextKeys = exists
      ? pinnedKeys.filter((k) => k !== key)
      : [...pinnedKeys, key].slice(0, 10);
    const prefsObj = {
      id: `prefs_${activeInstitution.id}`,
      institutionId: activeInstitution.id,
      pinnedModuleKeys: nextKeys,
      selectedBranchName: selectedSede,
      updatedAtISO: new Date().toISOString(),
    };
    await saveRecord(
      'dashboard_prefs',
      'Preferencias Tablero Institucional',
      'Activo',
      prefsObj,
      (prev) => ({ ...prev, prefs: prefsObj })
    );
    addNotification({
      title: 'Accesos Rápidos',
      body: 'Accesos rápidos actualizados',
      level: 'info',
      moduleId: 'administracion_institucional',
    });
  };

  const handleExportSummary = async (format: 'csv' | 'pdf' | 'excel') => {
    const headers = ['Indicador', 'Valor Actual', 'Detalle / Estado'];
    const rows: (string | number)[][] = [
      ['Razón Social', identity.legalName || activeInstitution.name, `CUIT: ${identity.taxId || 'Pendiente'}`],
      ['Alcance de Sede', selectedSede, `${digitalTwin.length} sede(s) configurada(s)`],
      ['Miembros Activos / Padrón', filteredPersons.length, `Habilitados: ${filteredPersons.filter((p) => p.status === 'Habilitado').length}`],
      ['Personal RRHH', hr.staff.length, `Licencias pendientes: ${hr.leaves.filter((l) => l.status === 'Pendiente').length}`],
      ['Disciplinas y Categorías', `${categoryRegistry.disciplines.length} / ${categoryRegistry.categories.length}`, 'Registro unificado'],
      ['Ingresos Acumulados', `${activeInstitution.currency} ${Math.round(totalIngresos).toLocaleString('es-AR')}`, 'Tesorería'],
      ['Egresos Acumulados', `${activeInstitution.currency} ${Math.round(totalEgresos).toLocaleString('es-AR')}`, 'Tesorería'],
      ['Morosidad Activa', `${activeInstitution.currency} ${Math.round(totalMora).toLocaleString('es-AR')}`, `${finanzas.debtors.filter((d) => d.status === 'Mora').length} cuentas`],
      ['Decisiones Pendientes', decisions.length, 'Centro de Decisiones'],
      ['Documentos por Vencer/Vencidos', expiringDocs.length, 'Control documental'],
    ];

    if (format === 'csv') {
      exportInstitutionalTableCSV(`resumen_institucional_${activeInstitution.code}`, headers, rows);
    } else if (format === 'pdf') {
      exportInstitutionalTablePDF({
        institutionName: identity.legalName || activeInstitution.name,
        title: 'Tablero Ejecutivo de Administración Institucional',
        subtitle: `Sede: ${selectedSede} · Emitido: ${new Date().toLocaleDateString('es-AR')}`,
        headers,
        rows,
        filenamePrefix: `resumen_institucional_${activeInstitution.code}`,
      });
    } else {
      await exportInstitutionalExcel({
        institutionName: identity.legalName || activeInstitution.name,
        sheetTitle: 'Resumen Ejecutivo',
        headers,
        rows,
        filenamePrefix: `resumen_institucional_${activeInstitution.code}`,
      });
    }
    logAudit('Exportación Ejecutiva', 'Admin Institucional', `Exportó tablero resumen en formato ${format.toUpperCase()}`);
    addNotification({
      title: 'Exportación Ejecutiva',
      body: `Resumen institucional exportado (${format.toUpperCase()})`,
      level: 'info',
      moduleId: 'administracion_institucional',
    });
  };

  return (
    <div className="space-y-5">
      {/* Institutional Executive Banner + Action Toolbar */}
      <div className={cardCls}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            {identity.logoDataUrl ? (
              <img
                src={identity.logoDataUrl}
                alt={identity.legalName}
                className="w-14 h-14 rounded-xl object-cover border border-white/15 shrink-0"
              />
            ) : (
              <div
                className="w-14 h-14 rounded-xl flex items-center justify-center font-black text-lg text-white shrink-0 shadow-inner"
                style={{
                  background: `linear-gradient(135deg, ${activeInstitution.primaryColor}, ${activeInstitution.secondaryColor})`,
                }}
              >
                {activeInstitution.crestInitials}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className={`text-lg sm:text-xl font-bold tracking-tight ${textPrimary}`}>
                  {identity.legalName || activeInstitution.name}
                </h2>
                <span className={`text-xs font-mono px-2 py-0.5 rounded border ${isDark ? 'border-white/15 text-slate-300' : 'border-slate-300 text-slate-700'}`}>
                  {activeInstitution.code} · {selectedSede}
                </span>
              </div>
              <p className={`text-xs mt-1 ${textMuted}`}>
                {identity.legalStatus || activeInstitution.rubro}
                {identity.taxId ? ` · CUIT/ID: ${identity.taxId}` : ''}
                {identity.officialEmail ? ` · ${identity.officialEmail}` : ''}
                {identity.legalAddress ? ` · ${identity.legalAddress}` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfiguringPins((v) => !v)}
              className={btnSecondaryCls}
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>Personalizar accesos</span>
            </button>
            <button
              type="button"
              onClick={() => handleExportSummary('csv')}
              className={btnSecondaryCls}
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={() => void handleExportSummary('excel')}
              className={btnSecondaryCls}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Excel</span>
            </button>
            <button
              type="button"
              onClick={() => handleExportSummary('pdf')}
              className={btnSecondaryCls}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>PDF</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className={btnPrimaryCls}
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir</span>
            </button>
          </div>
        </div>

        {configuringPins && (
          <div className={`mt-4 pt-4 border-t ${isDark ? 'border-white/10' : 'border-slate-200'}`}>
            <div className="flex items-center justify-between mb-2">
              <p className={`text-xs font-semibold ${textPrimary}`}>
                Selecciona hasta 10 accesos rápidos directos para tu tablero (guardado por institución):
              </p>
              <button
                type="button"
                onClick={() => setConfiguringPins(false)}
                className={`text-xs underline ${textMuted}`}
              >
                Cerrar
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2">
              {ADMIN_MODULES.map((m) => {
                const pinned = pinnedKeys.includes(m.key);
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => void togglePin(m.key)}
                    className={`text-left px-2.5 py-2 rounded-lg border text-xs transition flex items-center justify-between gap-1.5 ${
                      pinned
                        ? 'bg-[#C83246]/15 border-[#C83246]/50 text-[#C83246] font-semibold'
                        : isDark
                        ? 'bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/[0.06]'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="truncate">{m.number}. {m.shortTitle}</span>
                    <Pin className="w-3 h-3 shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 6 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-6 gap-3.5">
        <div className={subCardCls}>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className={textMuted}>Socios y Miembros</span>
            <Users className="w-4 h-4 text-[#3B7DDD]" />
          </div>
          <p className={`text-2xl font-bold tabular-nums ${textPrimary}`}>
            {filteredPersons.length}
          </p>
          <p className={`text-[11px] mt-1 ${textMuted}`}>
            {filteredPersons.filter((p) => p.status === 'Habilitado').length} habilitados ·{' '}
            {filteredPersons.filter((p) => p.feeStatus === 'Pendiente' || p.feeStatus === 'Vence hoy').length} mora/pend. cuota
          </p>
        </div>

        <div className={subCardCls}>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className={textMuted}>Personal Activo</span>
            <Building2 className="w-4 h-4 text-emerald-500" />
          </div>
          <p className={`text-2xl font-bold tabular-nums ${textPrimary}`}>
            {hr.staff.filter((s) => s.status !== 'Inactivo').length}
          </p>
          <p className={`text-[11px] mt-1 ${textMuted}`}>
            De {hr.staff.length} legajos · {hr.leaves.filter((l) => l.status === 'Pendiente').length} licencias pend.
          </p>
        </div>

        <div className={subCardCls}>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className={textMuted}>Disciplinas / Cat.</span>
            <Layers className="w-4 h-4 text-amber-500" />
          </div>
          <p className={`text-2xl font-bold tabular-nums ${textPrimary}`}>
            {categoryRegistry.disciplines.length} / {categoryRegistry.categories.length}
          </p>
          <p className={`text-[11px] mt-1 ${textMuted}`}>
            {instalaciones.spaces.length} espacios en {digitalTwin.length} sede(s)
          </p>
        </div>

        <div className={subCardCls}>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className={textMuted}>Balance Financiero</span>
            <Wallet className="w-4 h-4 text-emerald-500" />
          </div>
          <p className={`text-xl font-bold tabular-nums truncate ${totalIngresos - totalEgresos >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
            {activeInstitution.currency} {Math.round(totalIngresos - totalEgresos).toLocaleString('es-AR')}
          </p>
          <p className={`text-[11px] mt-1 tabular-nums ${textMuted}`}>
            Ing: {Math.round(totalIngresos).toLocaleString('es-AR')} · Egr: {Math.round(totalEgresos).toLocaleString('es-AR')}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onSelectTool('centro_decisiones')}
          className={`${subCardCls} text-left hover:border-[#C83246]/50 transition`}
        >
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className={textMuted}>Solicitudes Pend.</span>
            <TrendingUp className="w-4 h-4 text-[#C83246]" />
          </div>
          <p className={`text-2xl font-bold tabular-nums ${decisions.length > 0 ? 'text-[#C83246]' : textPrimary}`}>
            {decisions.length}
          </p>
          <p className={`text-[11px] mt-1 ${textMuted}`}>
            Abrir Centro de Decisiones →
          </p>
        </button>

        <button
          type="button"
          onClick={() => onSelectModule('m12_documentacion')}
          className={`${subCardCls} text-left hover:border-amber-500/50 transition`}
        >
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className={textMuted}>Docs. por Vencer</span>
            <ShieldAlert className="w-4 h-4 text-amber-500" />
          </div>
          <p className={`text-2xl font-bold tabular-nums ${expiringDocs.length > 0 ? 'text-amber-500' : textPrimary}`}>
            {expiringDocs.length}
          </p>
          <p className={`text-[11px] mt-1 ${textMuted}`}>
            Revisar Archivo Documental →
          </p>
        </button>
      </div>

      {/* Semáforo Institucional 6-Dimension Strip */}
      <div className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className={`text-sm font-bold ${textPrimary}`}>
              Semáforo Institucional en Tiempo Real
            </h3>
            <p className={`text-xs ${textMuted}`}>
              Diagnóstico continuo por área operativa. Haz clic en una dimensión para actuar.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSelectTool('semaforo')}
            className={btnSecondaryCls}
          >
            <span>Ver análisis completo</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
          {semaforo.map((dim) => {
            const hex = getSemaforoColor(dim.status);
            return (
              <button
                key={dim.key}
                type="button"
                onClick={() => onSelectModule(dim.targetModuleKey)}
                className={`${subCardCls} text-left hover:border-[#C83246]/40 transition flex flex-col justify-between`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className={`text-xs font-semibold truncate ${textPrimary}`}>
                      {dim.label}
                    </span>
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: hex }}
                      aria-label={`Estado ${dim.status}`}
                    />
                  </div>
                  <p className={`text-[11px] line-clamp-2 ${textMuted}`}>{dim.summary}</p>
                </div>
                <div className="mt-3">
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="uppercase font-bold" style={{ color: hex }}>
                      {dim.status}
                    </span>
                    <span className={`font-semibold tabular-nums ${textPrimary}`}>
                      {dim.scorePct}%
                    </span>
                  </div>
                  <div className={`h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-white/10' : 'bg-slate-200'}`}>
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${dim.scorePct}%`, backgroundColor: hex }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Configurable Quick Shortcuts & Advanced Pro Tools Strip */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className={`xl:col-span-7 ${cardCls}`}>
          <div className="flex items-center justify-between mb-3">
            <h3 className={`text-sm font-bold ${textPrimary}`}>
              Accesos Rápidos Configurables
            </h3>
            <span className={`text-xs ${textMuted}`}>{pinnedKeys.length} fijados</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {pinnedKeys.map((key) => {
              const mod = ADMIN_MODULES.find((m) => m.key === key);
              if (!mod) return null;
              return (
                <button
                  key={mod.key}
                  type="button"
                  onClick={() => onSelectModule(mod.key)}
                  className={`${subCardCls} text-left hover:border-[#C83246]/50 transition group`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#C83246]">
                      Módulo {mod.number}
                    </span>
                    <ArrowUpRight className={`w-3.5 h-3.5 opacity-60 group-hover:opacity-100 ${textMuted}`} />
                  </div>
                  <p className={`text-xs font-semibold mt-1 ${textPrimary}`}>{mod.shortTitle}</p>
                  <p className={`text-[11px] mt-0.5 line-clamp-1 ${textMuted}`}>{mod.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className={`xl:col-span-5 ${cardCls}`}>
          <div className="flex items-center justify-between mb-3">
            <h3 className={`text-sm font-bold ${textPrimary}`}>
              Suite Estratégica y Gobierno Pro (9 Herramientas)
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {ADVANCED_ADMIN_TOOLS.map((tool) => (
              <button
                key={tool.key}
                type="button"
                onClick={() => onSelectTool(tool.key)}
                className={`${subCardCls} text-left hover:border-[#3B7DDD]/60 transition p-2.5`}
              >
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#3B7DDD]">
                  {tool.code}. Pro
                </span>
                <p className={`text-xs font-semibold mt-0.5 truncate ${textPrimary}`}>
                  {tool.shortTitle}
                </p>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className={cardCls}>
          <h3 className={`text-sm font-bold mb-1 ${textPrimary}`}>
            Flujo Económico: Ingresos vs Egresos
          </h3>
          <p className={`text-xs mb-4 ${textMuted}`}>
            Datos en vivo desde Administración Financiera y Libro Diario ({activeInstitution.currency}).
          </p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={financeChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1e293b' : '#e2e8f0'} />
                <XAxis dataKey="period" tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#475569' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#0f172a' : '#ffffff',
                    borderColor: isDark ? '#334155' : '#cbd5e1',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Ingresos" fill="#10B981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Egresos" fill="#C83246" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={cardCls}>
          <h3 className={`text-sm font-bold mb-1 ${textPrimary}`}>
            Estructura Deportiva: Miembros y Categorías por Disciplina
          </h3>
          <p className={`text-xs mb-4 ${textMuted}`}>
            Sincronizado con Padrón Central de Personas y Categorías.
          </p>
          {disciplineChartData.length === 0 ? (
            <div className={`h-60 flex items-center justify-center text-xs ${textMuted}`}>
              Sin disciplinas registradas aún. Crea la primera en Gestión de Personas → Disciplinas.
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={disciplineChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1e293b' : '#e2e8f0'} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#475569' }} />
                  <YAxis tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#475569' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#0f172a' : '#ffffff',
                      borderColor: isDark ? '#334155' : '#cbd5e1',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="Miembros" fill="#3B7DDD" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Categorías" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Bottom 3-Column Operational Feeds: Alerts + Tasks + Audit */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Critical Alerts & Expiring Docs */}
        <div className={cardCls}>
          <div className="flex items-center justify-between mb-3">
            <h3 className={`text-sm font-bold flex items-center gap-2 ${textPrimary}`}>
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <span>Alertas Críticas y Vencimientos</span>
            </h3>
            <span className={`text-xs font-semibold tabular-nums ${textMuted}`}>
              {criticalAlerts.length}
            </span>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {criticalAlerts.length === 0 ? (
              <div className={`text-xs py-6 text-center ${textMuted}`}>
                <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto mb-1.5" />
                Sin alertas críticas activas en este momento.
              </div>
            ) : (
              criticalAlerts.map((al) => (
                <button
                  key={al.id}
                  type="button"
                  onClick={() => onSelectModule(al.moduleKey)}
                  className={`w-full text-left p-2.5 rounded-lg border text-xs transition ${
                    al.severity === 'alta'
                      ? 'border-red-500/35 bg-red-500/10 text-red-400'
                      : 'border-amber-500/35 bg-amber-500/10 text-amber-400'
                  }`}
                >
                  <p className="font-bold text-[11px] uppercase">{al.area}</p>
                  <p className={`mt-0.5 ${textPrimary}`}>{al.message}</p>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Pending Tasks */}
        <div className={cardCls}>
          <div className="flex items-center justify-between mb-3">
            <h3 className={`text-sm font-bold ${textPrimary}`}>Tareas Pendientes</h3>
            <button
              type="button"
              onClick={() => onSelectTool('responsabilidades')}
              className="text-xs font-semibold text-[#C83246] hover:underline"
            >
              Abrir Tablero →
            </button>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {openTasks.length === 0 ? (
              <p className={`text-xs py-6 text-center ${textMuted}`}>
                No hay tareas pendientes. Crea responsabilidades directivas desde el Tablero de Responsabilidades.
              </p>
            ) : (
              openTasks.slice(0, 8).map((t) => (
                <div key={t.id} className={`${subCardCls} p-2.5`}>
                  <div className="flex items-center justify-between gap-2">
                    <p className={`text-xs font-semibold truncate ${textPrimary}`}>{t.title}</p>
                    <span className="text-[11px] font-bold tabular-nums text-[#C83246] shrink-0">
                      {t.progressPct}%
                    </span>
                  </div>
                  <p className={`text-[11px] mt-0.5 ${textMuted}`}>
                    {t.assigneeName} · Límite {t.dueDateISO} · {t.priority}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Institutional Activity (Audit Trail) */}
        <div className={cardCls}>
          <div className="flex items-center justify-between mb-3">
            <h3 className={`text-sm font-bold ${textPrimary}`}>Actividad Reciente</h3>
            <button
              type="button"
              onClick={() => onSelectModule('m18_seguridad_auditoria')}
              className="text-xs font-semibold text-[#3B7DDD] hover:underline"
            >
              Auditoría Completa →
            </button>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {auditLogs.length === 0 ? (
              <p className={`text-xs py-6 text-center ${textMuted}`}>
                Sin eventos registrados en esta sesión todavía.
              </p>
            ) : (
              auditLogs.slice(0, 10).map((log) => (
                <div key={log.id} className={`${subCardCls} p-2.5 text-xs`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`font-semibold truncate ${textPrimary}`}>
                      {log.action} · {log.moduleId}
                    </span>
                    <span className={`text-[10px] tabular-nums shrink-0 ${textMuted}`}>
                      {log.createdAt.slice(11, 16)}
                    </span>
                  </div>
                  <p className={`text-[11px] mt-0.5 line-clamp-1 ${textMuted}`}>
                    {log.actorName}: {log.details}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Tabular Summary of Branches (Digital Twin Snapshot) */}
      <div className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className={`text-sm font-bold ${textPrimary}`}>
              Resumen Operativo por Sede
            </h3>
            <p className={`text-xs ${textMuted}`}>
              Estado consolidado de sedes, espacios, capacidad, personal e incidencias abiertas.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSelectTool('gemelo_digital')}
            className={btnSecondaryCls}
          >
            <span>Abrir Gemelo Digital</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className={`border-b text-left ${isDark ? 'border-white/10 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                <th className="py-2 pr-3 font-semibold">Sede</th>
                <th className="py-2 pr-3 font-semibold">Dirección</th>
                <th className="py-2 pr-3 font-semibold text-right">Espacios</th>
                <th className="py-2 pr-3 font-semibold text-right">Ocupación / Cap.</th>
                <th className="py-2 pr-3 font-semibold text-right">Socios</th>
                <th className="py-2 pr-3 font-semibold text-right">Staff</th>
                <th className="py-2 pr-3 font-semibold text-right">Incidencias</th>
                <th className="py-2 font-semibold">Estado</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-white/10' : 'divide-slate-200'}`}>
              {digitalTwin.map((b) => (
                <tr key={b.branchId}>
                  <td className={`py-2.5 pr-3 font-semibold ${textPrimary}`}>
                    {b.branchName} {b.isMain ? '(Principal)' : ''}
                  </td>
                  <td className={`py-2.5 pr-3 ${textMuted}`}>{b.address || '—'}</td>
                  <td className={`py-2.5 pr-3 text-right tabular-nums ${textPrimary}`}>{b.spacesCount}</td>
                  <td className={`py-2.5 pr-3 text-right tabular-nums ${textPrimary}`}>
                    {b.currentOccupancy} / {b.totalCapacity}
                  </td>
                  <td className={`py-2.5 pr-3 text-right tabular-nums ${textPrimary}`}>{b.membersCount}</td>
                  <td className={`py-2.5 pr-3 text-right tabular-nums ${textPrimary}`}>{b.staffCount}</td>
                  <td className={`py-2.5 pr-3 text-right tabular-nums ${b.openDamageReports + b.maintenanceTickets > 0 ? 'text-amber-500 font-semibold' : textMuted}`}>
                    {b.openDamageReports + b.maintenanceTickets}
                  </td>
                  <td className="py-2.5">
                    <span
                      className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase"
                      style={{ color: getSemaforoColor(b.healthStatus) }}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: getSemaforoColor(b.healthStatus) }}
                      />
                      {b.healthStatus}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
