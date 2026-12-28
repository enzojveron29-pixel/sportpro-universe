import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Copy,
  Pencil,
  Plus,
  QrCode,
  Search,
  SlidersHorizontal,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import { formatARS } from '../domains/domainUtils';
import { useSportPro } from '../../../context/SportProContext';
import { HelpInfoButton } from '../../help/HelpInfoButton';
import { CrudBulkActionsBar } from '../../shared/CrudBulkActionsBar';
import { UniversalExportButton } from '../../shared/UniversalExportButton';
import {
  ModernEmptyState,
  ModernSegmentedTabs,
  ModernWorkspaceHeader,
} from './ModernFunctionKit';

export type ModuleLayoutArchetype =
  | 'kanban_lanes'
  | 'matrix_grid'
  | 'timeline_schedule'
  | 'split_inspector'
  | 'comparison_table'
  | 'interactive_calculator'
  | 'live_timer_console'
  | 'meter_bars'
  | 'pass_qr_cards'
  | 'voting_poll_board'
  | 'checklist_onboarding'
  | 'compact_accordion_faq';

export type ModuleAccentTheme =
  | 'rose'
  | 'emerald'
  | 'sky'
  | 'amber'
  | 'violet'
  | 'cyan'
  | 'indigo'
  | 'teal';

export interface UnifiedDomainRecord {
  id: string;
  primary: string;
  secondary: string;
  metric: number;
  status: string;
  checkedSteps: string[];
  createdAt: string;
  votes?: number;
  zoneTag?: string;
}

export interface UnifiedModuleSpec {
  layout: ModuleLayoutArchetype;
  accent: ModuleAccentTheme;
  areaLabel: string;
  title: string;
  subtitle: string;
  primaryLabel: string;
  primaryPlaceholder: string;
  secondaryLabel: string;
  secondaryPlaceholder: string;
  metricLabel: string;
  metricUnit: string;
  defaultMetric: number;
  metricTarget?: number;
  statuses: [string, string, string];
  presets: string[];
  checklist: string[];
  matrixSlots?: string[];
  ctaLabel?: string;
}

const ACCENT_CLASSES: Record<
  ModuleAccentTheme,
  { text: string; bgBtn: string; bgSoft: string; border: string; bar: string }
> = {
  rose: {
    text: 'text-rose-600 dark:text-rose-400',
    bgBtn: 'bg-rose-600 hover:bg-rose-700 text-white',
    bgSoft: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
    border: 'border-rose-500/35',
    bar: 'bg-rose-500',
  },
  emerald: {
    text: 'text-emerald-600 dark:text-emerald-400',
    bgBtn: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    bgSoft: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    border: 'border-emerald-500/35',
    bar: 'bg-emerald-500',
  },
  sky: {
    text: 'text-sky-600 dark:text-sky-400',
    bgBtn: 'bg-sky-600 hover:bg-sky-700 text-white',
    bgSoft: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
    border: 'border-sky-500/35',
    bar: 'bg-sky-500',
  },
  amber: {
    text: 'text-amber-600 dark:text-amber-400',
    bgBtn: 'bg-amber-600 hover:bg-amber-700 text-white',
    bgSoft: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    border: 'border-amber-500/35',
    bar: 'bg-amber-500',
  },
  violet: {
    text: 'text-violet-600 dark:text-violet-400',
    bgBtn: 'bg-violet-600 hover:bg-violet-700 text-white',
    bgSoft: 'bg-violet-500/10 text-violet-600 dark:text-violet-400',
    border: 'border-violet-500/35',
    bar: 'bg-violet-500',
  },
  cyan: {
    text: 'text-cyan-600 dark:text-cyan-400',
    bgBtn: 'bg-cyan-600 hover:bg-cyan-700 text-white',
    bgSoft: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400',
    border: 'border-cyan-500/35',
    bar: 'bg-cyan-500',
  },
  indigo: {
    text: 'text-indigo-600 dark:text-indigo-400',
    bgBtn: 'bg-indigo-600 hover:bg-indigo-700 text-white',
    bgSoft: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
    border: 'border-indigo-500/35',
    bar: 'bg-indigo-500',
  },
  teal: {
    text: 'text-teal-600 dark:text-teal-400',
    bgBtn: 'bg-teal-600 hover:bg-teal-700 text-white',
    bgSoft: 'bg-teal-500/10 text-teal-600 dark:text-teal-400',
    border: 'border-teal-500/35',
    bar: 'bg-teal-500',
  },
};

export const LAYOUT_DISPLAY_LABELS: Record<ModuleLayoutArchetype, string> = {
  kanban_lanes: 'Tablero Kanban por Etapas',
  matrix_grid: 'Matriz de Zonas y Sectores',
  timeline_schedule: 'Agenda Cronológica',
  split_inspector: 'Maestro-Detalle Editable',
  comparison_table: 'Planilla Comparativa Tabular',
  interactive_calculator: 'Estudio de Cálculo en Vivo',
  live_timer_console: 'Consola de Tiempos y Rondas',
  meter_bars: 'Medidores de Meta y Desgaste',
  pass_qr_cards: 'Tarjetas QR y Comprobantes',
  voting_poll_board: 'Tablón Participativo con Votos',
  checklist_onboarding: 'Protocolo Guiado Paso a Paso',
  compact_accordion_faq: 'Catálogo Desplegable y Archivo',
};

interface DomainTemplateViewProps {
  moduleId: string;
  spec: UnifiedModuleSpec;
  items: UnifiedDomainRecord[];
  setItems: React.Dispatch<React.SetStateAction<UnifiedDomainRecord[]>>;
  isDark: boolean;
  customInteractivePanel?: React.ReactNode;
  fnQuickStrip?: React.ReactNode;
}

function formatMetricValue(val: number, unit: string): string {
  if (unit === 'ARS') return formatARS(val);
  return `${val} ${unit}`;
}

export const DomainTemplateShell: React.FC<DomainTemplateViewProps> = ({
  moduleId,
  spec,
  items,
  setItems,
  isDark: _isDark,
  customInteractivePanel,
  fnQuickStrip,
}) => {
  const { canEditContent } = useSportPro();
  const accent = ACCENT_CLASSES[spec.accent];
  const [primary, setPrimary] = useState('');
  const [secondary, setSecondary] = useState('');
  const [metric, setMetric] = useState<number>(spec.defaultMetric);
  const [status, setStatus] = useState<string>(spec.statuses[0]);
  const [zoneTag, setZoneTag] = useState<string>(spec.matrixSlots?.[0] ?? '');
  const [checkedSteps, setCheckedSteps] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeZoneFilter, setActiveZoneFilter] = useState<string>('ALL');
  const [sortMetricDesc, setSortMetricDesc] = useState<boolean>(true);
  const [onboardingChecked, setOnboardingChecked] = useState<string[]>([]);
  const [composerOpen, setComposerOpen] = useState<boolean>(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((it) => {
      if (statusFilter !== 'ALL' && it.status !== statusFilter) return false;
      if (activeZoneFilter !== 'ALL' && (it.zoneTag || '') !== activeZoneFilter) return false;
      if (!q) return true;
      return `${it.primary} ${it.secondary} ${it.status} ${it.zoneTag ?? ''}`
        .toLowerCase()
        .includes(q);
    });
    if (spec.layout === 'voting_poll_board') {
      return [...list].sort((a, b) => (b.votes ?? 1) - (a.votes ?? 1));
    }
    if (spec.layout === 'comparison_table') {
      return [...list].sort((a, b) => (sortMetricDesc ? b.metric - a.metric : a.metric - b.metric));
    }
    return list;
  }, [items, search, statusFilter, activeZoneFilter, spec.layout, sortMetricDesc]);

  const totalMetric = items.reduce((acc, it) => acc + (Number(it.metric) || 0), 0);
  const avgMetric = items.length ? Math.round(totalMetric / items.length) : 0;
  const isArs = spec.metricUnit === 'ARS';
  const primaryStatusCount = items.filter((it) => it.status === spec.statuses[0]).length;

  const addRecord = (
    p: string,
    s: string,
    m: number,
    st: string,
    z?: string,
    chks: string[] = checkedSteps
  ) => {
    if (!canEditContent || !p.trim()) return;
    const rec: UnifiedDomainRecord = {
      id: `${moduleId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      primary: p.trim(),
      secondary: s.trim() || `${spec.areaLabel} · Registro activo`,
      metric: Number.isFinite(m) ? m : spec.defaultMetric,
      status: st,
      checkedSteps: chks,
      createdAt: new Date().toLocaleDateString('es-AR'),
      votes: 1,
      zoneTag: z || zoneTag || undefined,
    };
    setItems((prev) => [rec, ...prev]);
    setSelectedId(rec.id);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditContent || !primary.trim()) return;
    if (editingId) {
      setItems((prev) =>
        prev.map((row) =>
          row.id === editingId
            ? {
                ...row,
                primary: primary.trim(),
                secondary: secondary.trim() || row.secondary,
                metric: Number.isFinite(metric) ? metric : row.metric,
                status,
                zoneTag: zoneTag || row.zoneTag,
                checkedSteps,
              }
            : row
        )
      );
      setEditingId(null);
    } else {
      addRecord(primary, secondary, metric, status, zoneTag, checkedSteps);
    }
    setPrimary('');
    setSecondary('');
    setMetric(spec.defaultMetric);
    setCheckedSteps([]);
  };

  const startEdit = (row: UnifiedDomainRecord) => {
    if (!canEditContent) return;
    setEditingId(row.id);
    setPrimary(row.primary);
    setSecondary(row.secondary);
    setMetric(row.metric);
    setStatus(row.status);
    setZoneTag(row.zoneTag || spec.matrixSlots?.[0] || '');
    setCheckedSteps(row.checkedSteps || []);
    setComposerOpen(true);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setPrimary('');
    setSecondary('');
    setMetric(spec.defaultMetric);
    setStatus(spec.statuses[0]);
    setCheckedSteps([]);
  };

  const cycleStatus = (id: string) => {
    if (!canEditContent) return;
    setItems((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        const idx = spec.statuses.indexOf(row.status);
        const nextStatus = spec.statuses[(idx + 1) % spec.statuses.length];
        return { ...row, status: nextStatus };
      })
    );
  };

  const setExactStatus = (id: string, nextStatus: string) => {
    if (!canEditContent) return;
    setItems((prev) => prev.map((row) => (row.id === id ? { ...row, status: nextStatus } : row)));
  };

  const bumpMetric = (id: string, delta: number) => {
    if (!canEditContent) return;
    setItems((prev) =>
      prev.map((row) =>
        row.id === id ? { ...row, metric: Math.max(0, Number(row.metric) + delta) } : row
      )
    );
  };

  const upvoteItem = (id: string) => {
    if (!canEditContent) return;
    setItems((prev) =>
      prev.map((row) => (row.id === id ? { ...row, votes: (row.votes ?? 1) + 1 } : row))
    );
  };

  const removeItem = (id: string) => {
    if (!canEditContent) return;
    setItems((prev) => prev.filter((row) => row.id !== id));
    setSelectedIds((prev) => prev.filter((x) => x !== id));
    if (selectedId === id) setSelectedId(null);
    if (editingId === id) cancelEdit();
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const allVisibleSelected =
    filteredItems.length > 0 && filteredItems.every((r) => selectedIds.includes(r.id));

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredItems.map((r) => r.id));
    }
  };

  const deleteSelected = () => {
    if (!canEditContent || selectedIds.length === 0) return;
    const toRemove = new Set(selectedIds);
    setItems((prev) => prev.filter((row) => !toRemove.has(row.id)));
    if (selectedId && toRemove.has(selectedId)) setSelectedId(null);
    if (editingId && toRemove.has(editingId)) cancelEdit();
    setSelectedIds([]);
  };

  const deleteAll = () => {
    if (!canEditContent) return;
    setItems([]);
    setSelectedIds([]);
    setSelectedId(null);
    cancelEdit();
  };

  const handleCopyText = (id: string, text: string) => {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(text);
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1600);
  };

  const selectedRecord =
    filteredItems.find((i) => i.id === selectedId) ?? filteredItems[0] ?? null;

  const matrixSlots =
    spec.matrixSlots && spec.matrixSlots.length > 0
      ? spec.matrixSlots
      : ['Sector A', 'Sector B', 'Sector C', 'Sector D', 'Sector E', 'Sector F'];

  return (
    <div className="space-y-5">
      {/* Unified Modern Editorial Header with Hairline KPI Band */}
      <ModernWorkspaceHeader
        metaSegments={[
          spec.areaLabel,
          LAYOUT_DISPLAY_LABELS[spec.layout],
          `${items.length} registros`,
        ]}
        title={spec.title}
        subtitle={spec.subtitle}
        helpId={moduleId}
        notice={
          !canEditContent ? (
            <div className="inline-flex items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.1] bg-slate-100/80 dark:bg-white/[0.04] px-3 py-1.5 text-[11px] font-medium text-[var(--sp-text-muted)]">
              <span>Modo solo lectura · Tu perfil permite consultar y exportar sin editar registros.</span>
            </div>
          ) : undefined
        }
        actions={
          <>
            {canEditContent && (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    if (editingId) cancelEdit();
                    setComposerOpen((v) => !v);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${accent.bgBtn}`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{composerOpen ? 'Ocultar Formulario' : spec.ctaLabel || 'Nuevo Registro'}</span>
                </button>
                <HelpInfoButton helpId={`${moduleId}:btn_nuevo`} size="xs" />
              </div>
            )}
            <div className="inline-flex items-center gap-1">
              <UniversalExportButton
                label="Exportar / Imprimir"
                buildDocument={() => ({
                  fileBaseName: moduleId,
                  title: spec.title,
                  subtitle: `${spec.areaLabel} · ${LAYOUT_DISPLAY_LABELS[spec.layout]}`,
                  metadata: [
                    { label: 'Área', value: spec.areaLabel },
                    { label: 'Vista', value: LAYOUT_DISPLAY_LABELS[spec.layout] },
                    { label: 'Registros totales', value: String(items.length) },
                    { label: 'Visibles con filtro', value: String(filteredItems.length) },
                  ],
                  kpis: [
                    { label: 'Total Registros', value: String(items.length) },
                    {
                      label: spec.statuses[0],
                      value: `${primaryStatusCount} (${items.length ? Math.round((primaryStatusCount / items.length) * 100) : 0}%)`,
                    },
                    {
                      label: isArs ? 'Total Acumulado' : `Promedio ${spec.metricLabel}`,
                      value: isArs
                        ? formatARS(totalMetric)
                        : formatMetricValue(avgMetric, spec.metricUnit),
                    },
                  ],
                  columns: [
                    { key: 'primary', label: spec.primaryLabel, width: 28 },
                    { key: 'secondary', label: spec.secondaryLabel, width: 34 },
                    { key: 'metric', label: spec.metricLabel, width: 16 },
                    { key: 'status', label: 'Estado', width: 18 },
                    { key: 'zoneTag', label: 'Zona / Grupo', width: 18 },
                    { key: 'createdAt', label: 'Fecha', width: 14 },
                  ],
                  rows: filteredItems.map((r) => ({
                    primary: r.primary,
                    secondary: r.secondary,
                    metric: r.metric,
                    status: r.status,
                    zoneTag: r.zoneTag ?? '-',
                    createdAt: r.createdAt,
                  })),
                  checklist: spec.checklist,
                  notes: spec.subtitle,
                  blankRowCount: 16,
                  signatureLabels: ['Responsable / Firma', 'Supervisión / V°B°', 'Fecha y Sello'],
                })}
              />
              <HelpInfoButton helpId={`${moduleId}:btn_csv`} size="xs" />
            </div>
          </>
        }
        kpis={[
          {
            label: 'Total Registros',
            value: items.length,
            hint: `${filteredItems.length} visibles`,
          },
          {
            label: spec.statuses[0],
            value: primaryStatusCount,
            accent: 'emerald',
            hint: `${items.length ? Math.round((primaryStatusCount / items.length) * 100) : 0}% del total`,
          },
          {
            label: isArs ? 'Total Acumulado' : `Promedio ${spec.metricLabel}`,
            value: isArs ? formatARS(totalMetric) : formatMetricValue(avgMetric, spec.metricUnit),
            accent: spec.accent === 'rose' ? 'rose' : 'sky',
            hint: spec.metricLabel,
          },
        ]}
        footerSlot={fnQuickStrip}
      />

      {/* Bespoke Interactive Domain Console when supplied */}
      {customInteractivePanel}

      {/* Matrix Zone Selector strip for matrix_grid layout */}
      {spec.layout === 'matrix_grid' && (
        <section className="sp-modern-shell p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-xs font-bold text-[var(--sp-text)] inline-flex items-center gap-1.5">
              <span>Mapa de Sectores / Zonas Activas (clic para filtrar o asignar)</span>
              <HelpInfoButton helpId={`${moduleId}:matriz_zonas`} size="xs" />
            </h3>
            {activeZoneFilter !== 'ALL' && (
              <button
                type="button"
                onClick={() => setActiveZoneFilter('ALL')}
                className={`text-xs font-semibold cursor-pointer hover:underline ${accent.text}`}
              >
                Ver todas las zonas
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {matrixSlots.map((slot) => {
              const slotItems = items.filter((it) => it.zoneTag === slot);
              const isSelected = activeZoneFilter === slot;
              return (
                <button
                  key={slot}
                  type="button"
                  onClick={() => {
                    setZoneTag(slot);
                    setActiveZoneFilter(isSelected ? 'ALL' : slot);
                  }}
                  className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                    isSelected
                      ? `${accent.bgSoft} ${accent.border}`
                      : 'border-[var(--sp-border)] bg-[var(--sp-surface-3)]/60 hover:border-[var(--sp-border-strong)] text-[var(--sp-text)]'
                  }`}
                >
                  <div className="text-xs font-bold truncate">{slot}</div>
                  <div className="font-mono text-[11px] text-[var(--sp-text-muted)] tabular-nums mt-1">
                    {slotItems.length} registros
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Step-by-step induction bar for checklist_onboarding layout */}
      {spec.layout === 'checklist_onboarding' && (
        <section className="sp-modern-shell p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-xs font-bold text-[var(--sp-text)] inline-flex items-center gap-1.5">
              <span>Lista de Verificación Rápida del Módulo</span>
              <HelpInfoButton helpId={`${moduleId}:checklist`} size="xs" />
            </h3>
            <span className={`font-mono text-xs font-bold tabular-nums ${accent.text}`}>
              {Math.round((onboardingChecked.length / Math.max(1, spec.checklist.length)) * 100)}% completado
            </span>
          </div>
          <div className="h-2 rounded-full bg-[var(--sp-surface-3)] overflow-hidden">
            <div
              className={`h-full transition-all duration-200 ${accent.bar}`}
              style={{
                width: `${Math.round(
                  (onboardingChecked.length / Math.max(1, spec.checklist.length)) * 100
                )}%`,
              }}
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {spec.checklist.map((step, idx) => {
              const done = onboardingChecked.includes(step);
              return (
                <button
                  key={step}
                  type="button"
                  disabled={!canEditContent}
                  onClick={() =>
                    canEditContent &&
                    setOnboardingChecked((prev) =>
                      prev.includes(step) ? prev.filter((x) => x !== step) : [...prev, step]
                    )
                  }
                  className={`rounded-xl border p-3 text-left flex items-start gap-2.5 transition-colors ${
                    canEditContent ? 'cursor-pointer' : 'cursor-default opacity-85'
                  } ${
                    done
                      ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
                      : 'border-[var(--sp-border)] bg-[var(--sp-surface-3)]/55 text-[var(--sp-text)] hover:border-[var(--sp-border-strong)]'
                  }`}
                >
                  <span className="font-mono text-[11px] font-bold mt-0.5 tabular-nums">
                    0{idx + 1}.
                  </span>
                  <span className="text-xs font-medium flex-1">{step}</span>
                  {done && <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Compact Collapsible Composer Form */}
      {canEditContent && composerOpen && (
        <form onSubmit={handleSubmit} className="sp-modern-shell p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--sp-border)]">
            <span className="font-display text-xs font-bold text-[var(--sp-text)] inline-flex items-center gap-1.5">
              <span>{editingId ? 'Editar registro' : 'Crear nuevo registro'}</span>
              <HelpInfoButton helpId={`${moduleId}:formulario`} size="xs" />
            </span>
            <div className="flex items-center gap-3">
              {editingId && (
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
                >
                  Cancelar edición
                </button>
              )}
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="text-[11px] font-medium text-[var(--sp-text-soft)] hover:text-[var(--sp-text)] inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Minimizar</span>
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className={spec.layout === 'matrix_grid' ? 'md:col-span-3' : 'md:col-span-4'}>
              <label className="text-[11px] font-medium text-[var(--sp-text-muted)] block mb-1">
                {spec.primaryLabel}
              </label>
              <input
                value={primary}
                onChange={(e) => setPrimary(e.target.value)}
                placeholder={spec.primaryPlaceholder}
                className="sp-input w-full px-3 py-2 text-xs"
              />
            </div>
            <div className={spec.layout === 'matrix_grid' ? 'md:col-span-3' : 'md:col-span-4'}>
              <label className="text-[11px] font-medium text-[var(--sp-text-muted)] block mb-1">
                {spec.secondaryLabel}
              </label>
              <input
                value={secondary}
                onChange={(e) => setSecondary(e.target.value)}
                placeholder={spec.secondaryPlaceholder}
                className="sp-input w-full px-3 py-2 text-xs"
              />
            </div>
            {spec.layout === 'matrix_grid' && (
              <div className="md:col-span-2">
                <label className="text-[11px] font-medium text-[var(--sp-text-muted)] block mb-1">
                  Zona / Sector
                </label>
                <select
                  value={zoneTag || matrixSlots[0]}
                  onChange={(e) => setZoneTag(e.target.value)}
                  className="sp-input w-full px-2.5 py-2 text-xs"
                >
                  {matrixSlots.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="md:col-span-2">
              <label className="text-[11px] font-medium text-[var(--sp-text-muted)] block mb-1">
                {spec.metricLabel}
              </label>
              <input
                type="number"
                value={metric}
                onChange={(e) => setMetric(Number(e.target.value))}
                className="sp-input w-full px-3 py-2 text-xs font-mono tabular-nums"
              />
            </div>
            <div className="md:col-span-2">
              <label className="text-[11px] font-medium text-[var(--sp-text-muted)] block mb-1">
                Estado inicial
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="sp-input w-full px-2.5 py-2 text-xs"
              >
                {spec.statuses.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {spec.checklist.map((chk) => {
                const checked = checkedSteps.includes(chk);
                return (
                  <label
                    key={chk}
                    className="inline-flex items-center gap-1.5 text-xs cursor-pointer select-none"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setCheckedSteps((prev) =>
                          prev.includes(chk) ? prev.filter((x) => x !== chk) : [...prev, chk]
                        )
                      }
                      className="rounded accent-rose-600"
                    />
                    <span
                      className={
                        checked
                          ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                          : 'text-[var(--sp-text-muted)]'
                      }
                    >
                      {chk}
                    </span>
                  </label>
                );
              })}
            </div>
            <div className="inline-flex items-center gap-1">
              <button
                type="submit"
                className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${accent.bgBtn}`}
              >
                {editingId ? <Pencil className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                <span>{editingId ? 'Guardar cambios' : spec.ctaLabel || 'Registrar'}</span>
              </button>
              <HelpInfoButton helpId={`${moduleId}:btn_guardar`} size="xs" />
            </div>
          </div>
        </form>
      )}

      {/* Filter Toolbar & Active Workspace Surface */}
      <div className="sp-modern-shell p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-3.5 h-3.5 text-[var(--sp-text-soft)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre, detalle o estado..."
              className="sp-input w-full pl-8 pr-3 py-1.5 text-xs"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ModernSegmentedTabs
              value={statusFilter}
              onChange={setStatusFilter}
              items={[
                { id: 'ALL', label: 'Todos', count: items.length },
                ...spec.statuses.map((st) => ({
                  id: st,
                  label: st,
                  count: items.filter((it) => it.status === st).length,
                })),
              ]}
            />
              <HelpInfoButton helpId={`${moduleId}:filtros`} size="xs" />
            {canEditContent && !composerOpen && (
              <button
                type="button"
                onClick={() => setComposerOpen(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--sp-border-strong)] text-xs font-semibold text-[var(--sp-text)] hover:bg-[var(--sp-surface-3)] cursor-pointer"
              >
                <ChevronDown className="w-3.5 h-3.5" />
                <span>Cargar</span>
              </button>
            )}
          </div>
        </div>

        {canEditContent && items.length > 0 && (
          <CrudBulkActionsBar
            totalCount={items.length}
            selectedCount={selectedIds.length}
            allSelected={allVisibleSelected}
            onToggleSelectAll={toggleSelectAll}
            onClearSelection={() => setSelectedIds([])}
            onEditSelected={
              selectedIds.length === 1
                ? () => {
                    const target = items.find((x) => x.id === selectedIds[0]);
                    if (target) startEdit(target);
                  }
                : undefined
            }
            onDeleteSelected={deleteSelected}
            onDeleteAll={deleteAll}
            helpIdPrefix={`${moduleId}:crud`}
            itemLabelPlural="registros"
          />
        )}

        {/* Empty State */}
        {filteredItems.length === 0 ? (
          <ModernEmptyState
            icon={<ClipboardCheck className="w-5 h-5" />}
            title={`Sin registros todavía en ${spec.title}`}
            description={
              canEditContent
                ? 'Elige una plantilla rápida arriba o carga tu primer registro para comenzar a operar en este módulo.'
                : 'Aún no hay registros publicados en esta sección para consultar.'
            }
            actionLabel={canEditContent && spec.presets[0] ? `Crear "${spec.presets[0]}"` : undefined}
            onAction={
              canEditContent && spec.presets[0]
                ? () =>
                    addRecord(
                      spec.presets[0],
                      `${spec.areaLabel} · Carga rápida`,
                      spec.defaultMetric,
                      spec.statuses[0]
                    )
                : undefined
            }
          />
        ) : (
          /* ================= 12 DISTINCT LAYOUT RENDERERS ================= */
          <>
            {/* 1. KANBAN 3-COLUMN WORKFLOW */}
            {spec.layout === 'kanban_lanes' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                {spec.statuses.map((laneStatus) => {
                  const laneRows = filteredItems.filter((r) => r.status === laneStatus);
                  return (
                    <div
                      key={laneStatus}
                      className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-3)]/55 p-3 space-y-2.5"
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-[var(--sp-border)]">
                        <span className="font-display text-xs font-bold text-[var(--sp-text)]">
                          {laneStatus}
                        </span>
                        <span className="font-mono text-[11px] text-[var(--sp-text-muted)] tabular-nums">
                          {laneRows.length}
                        </span>
                      </div>
                      {laneRows.length === 0 ? (
                        <p className="text-[11px] text-[var(--sp-text-soft)] py-4 text-center">
                          Sin ítems en esta etapa
                        </p>
                      ) : (
                        laneRows.map((row) => (
                          <div
                            key={row.id}
                            className={`rounded-lg border p-3 space-y-2 ${
                              selectedIds.includes(row.id)
                                ? 'border-rose-500/50 bg-rose-500/[0.04]'
                                : 'border-[var(--sp-border)] bg-[var(--sp-surface-2)]'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2 min-w-0">
                                {canEditContent && (
                                  <input
                                    type="checkbox"
                                    checked={selectedIds.includes(row.id)}
                                    onChange={() => toggleSelect(row.id)}
                                    aria-label={`Seleccionar ${row.primary}`}
                                    className="mt-0.5 rounded accent-rose-600 cursor-pointer shrink-0"
                                  />
                                )}
                                <p className="text-xs font-semibold text-[var(--sp-text)] leading-snug">
                                  {row.primary}
                                </p>
                              </div>
                              <span
                                className={`font-mono text-xs font-bold tabular-nums shrink-0 ${accent.text}`}
                              >
                                {formatMetricValue(row.metric, spec.metricUnit)}
                              </span>
                            </div>
                            <p className="text-[11px] text-[var(--sp-text-muted)]">
                              {row.secondary}
                            </p>
                            <div className="flex items-center justify-between pt-1.5 border-t border-[var(--sp-border)]">
                              <span className="font-mono text-[10px] text-[var(--sp-text-soft)]">
                                {row.createdAt}
                              </span>
                              {canEditContent && (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => cycleStatus(row.id)}
                                    className="px-2 py-0.5 rounded border border-[var(--sp-border-strong)] text-[10px] font-semibold text-[var(--sp-text)] inline-flex items-center gap-1 cursor-pointer hover:bg-[var(--sp-surface-3)]"
                                  >
                                    <span>Mover</span>
                                    <ArrowRight className="w-2.5 h-2.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => startEdit(row)}
                                    className="p-1 text-[var(--sp-text-soft)] hover:text-sky-500 cursor-pointer"
                                    title="Editar"
                                  >
                                    <Pencil className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => removeItem(row.id)}
                                    className="p-1 text-[var(--sp-text-soft)] hover:text-rose-500 cursor-pointer"
                                    title="Eliminar"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* 2. DENSE FINANCIAL / COMPARISON TABLE */}
            {spec.layout === 'comparison_table' && (
              <div className="overflow-x-auto">
                <table className="sp-modern-table w-full text-left border-collapse text-xs">
                  <thead>
                    <tr>
                      {canEditContent && (
                        <th className="py-2.5 px-3 w-8">
                          <input
                            type="checkbox"
                            checked={allVisibleSelected}
                            onChange={toggleSelectAll}
                            aria-label="Seleccionar todos los registros"
                            className="rounded accent-rose-600 cursor-pointer"
                          />
                        </th>
                      )}
                      <th className="py-2.5 px-3">{spec.primaryLabel}</th>
                      <th className="py-2.5 px-3">{spec.secondaryLabel}</th>
                      <th className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => setSortMetricDesc((v) => !v)}
                          className="inline-flex items-center gap-1 cursor-pointer hover:text-[var(--sp-text)]"
                        >
                          <span>{spec.metricLabel}</span>
                          {sortMetricDesc ? (
                            <ChevronDown className="w-3 h-3" />
                          ) : (
                            <ChevronUp className="w-3 h-3" />
                          )}
                        </button>
                      </th>
                      <th className="py-2.5 px-3">Estado</th>
                      <th className="py-2.5 px-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredItems.map((row) => (
                      <tr key={row.id} className={selectedIds.includes(row.id) ? 'bg-rose-500/[0.04]' : ''}>
                        {canEditContent && (
                          <td className="py-3 px-3">
                            <input
                              type="checkbox"
                              checked={selectedIds.includes(row.id)}
                              onChange={() => toggleSelect(row.id)}
                              aria-label={`Seleccionar ${row.primary}`}
                              className="rounded accent-rose-600 cursor-pointer"
                            />
                          </td>
                        )}
                        <td className="py-3 px-3 font-semibold text-[var(--sp-text)]">
                          {row.primary}
                        </td>
                        <td className="py-3 px-3 text-[var(--sp-text-muted)]">
                          {row.secondary}
                        </td>
                        <td
                          className={`py-3 px-3 text-right font-mono font-bold tabular-nums ${accent.text}`}
                        >
                          {formatMetricValue(row.metric, spec.metricUnit)}
                        </td>
                        <td className="py-3 px-3">
                          {canEditContent ? (
                            <button
                              type="button"
                              onClick={() => cycleStatus(row.id)}
                              className="text-xs font-medium text-[var(--sp-text)] underline decoration-dotted cursor-pointer"
                            >
                              {row.status}
                            </button>
                          ) : (
                            <span className="text-xs font-medium text-[var(--sp-text)]">{row.status}</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          {canEditContent ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => startEdit(row)}
                                className="p-1 text-[var(--sp-text-soft)] hover:text-sky-500 cursor-pointer"
                                title="Editar"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeItem(row.id)}
                                className="p-1 text-[var(--sp-text-soft)] hover:text-rose-500 cursor-pointer"
                                title="Eliminar"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-[var(--sp-text-soft)]">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-[var(--sp-border-strong)] font-bold">
                      <td className="py-3 px-3 text-[var(--sp-text)]" colSpan={canEditContent ? 3 : 2}>
                        Total ({filteredItems.length} filas)
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-[var(--sp-text)]">
                        {formatMetricValue(
                          filteredItems.reduce((s, r) => s + r.metric, 0),
                          spec.metricUnit
                        )}
                      </td>
                      <td colSpan={2} />
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}

            {/* 3. CHRONOLOGICAL TIMELINE SCHEDULE */}
            {spec.layout === 'timeline_schedule' && (
              <div className="relative pl-5 space-y-2.5 before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-px before:bg-[var(--sp-border-strong)]">
                {filteredItems.map((row) => (
                  <div
                    key={row.id}
                    className="relative rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-3)]/50 px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <span
                      className={`w-2.5 h-2.5 rounded-full absolute -left-[17px] top-4 ring-4 ring-[var(--sp-surface-2)] ${accent.bar}`}
                    />
                    <div className="flex items-start gap-3 min-w-[220px] flex-1">
                      {canEditContent && (
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(row.id)}
                          onChange={() => toggleSelect(row.id)}
                          aria-label={`Seleccionar ${row.primary}`}
                          className="mt-1 rounded accent-rose-600 cursor-pointer shrink-0"
                        />
                      )}
                      <CalendarClock className={`w-4 h-4 mt-0.5 shrink-0 ${accent.text}`} />
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-bold text-[var(--sp-text)]">{row.primary}</span>
                          <span aria-hidden="true" className="text-[var(--sp-text-soft)]">
                            ·
                          </span>
                          <span className="font-mono text-[11px] text-[var(--sp-text-soft)]">
                            {row.createdAt}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--sp-text-muted)]">{row.secondary}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs font-bold tabular-nums text-[var(--sp-text)]">
                        {formatMetricValue(row.metric, spec.metricUnit)}
                      </span>
                      {canEditContent ? (
                        <>
                          <button
                            type="button"
                            onClick={() => cycleStatus(row.id)}
                            className="px-2.5 py-1 rounded-lg border border-[var(--sp-border-strong)] text-[11px] font-semibold text-[var(--sp-text)] hover:bg-[var(--sp-surface-2)] cursor-pointer"
                          >
                            {row.status}
                          </button>
                          <button
                            type="button"
                            onClick={() => startEdit(row)}
                            className="p-1 text-[var(--sp-text-soft)] hover:text-sky-500 cursor-pointer"
                            title="Editar"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeItem(row.id)}
                            className="p-1 text-[var(--sp-text-soft)] hover:text-rose-500 cursor-pointer"
                            title="Eliminar"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      ) : (
                        <span className="px-2.5 py-1 rounded-lg border border-[var(--sp-border)] text-[11px] font-semibold text-[var(--sp-text-muted)]">
                          {row.status}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* 4. MASTER-DETAIL SPLIT INSPECTOR */}
            {spec.layout === 'split_inspector' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-5 divide-y divide-[var(--sp-border)] border border-[var(--sp-border)] rounded-xl max-h-96 overflow-y-auto sp-scroll-contain">
                  {filteredItems.map((row) => {
                    const isSel = selectedRecord?.id === row.id;
                    return (
                      <button
                        key={row.id}
                        type="button"
                        onClick={() => setSelectedId(row.id)}
                        className={`w-full text-left px-3.5 py-3 transition-colors cursor-pointer ${
                          isSel
                            ? `${accent.bgSoft}`
                            : 'bg-[var(--sp-surface-2)] hover:bg-[var(--sp-surface-3)]/60 text-[var(--sp-text)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold truncate">{row.primary}</span>
                          <span className="font-mono text-xs font-bold tabular-nums shrink-0">
                            {formatMetricValue(row.metric, spec.metricUnit)}
                          </span>
                        </div>
                        <div className="text-[11px] text-[var(--sp-text-muted)] truncate mt-0.5">
                          {row.status} · {row.createdAt}
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div className="lg:col-span-7 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-3)]/45 p-4 sm:p-5 space-y-4">
                  {selectedRecord && (
                    <>
                      <div className="flex items-start justify-between gap-3 border-b border-[var(--sp-border)] pb-3">
                        <div>
                          <div className="text-[11px] font-mono text-[var(--sp-text-muted)]">
                            Inspector Detallado · {selectedRecord.createdAt}
                          </div>
                          <h4 className="font-display text-base font-bold text-[var(--sp-text)] mt-0.5">
                            {selectedRecord.primary}
                          </h4>
                        </div>
                        {canEditContent && (
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => startEdit(selectedRecord)}
                              className="text-xs font-semibold text-sky-500 hover:underline cursor-pointer inline-flex items-center gap-1"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>Editar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => removeItem(selectedRecord.id)}
                              className="text-xs font-semibold text-rose-500 hover:underline cursor-pointer"
                            >
                              Eliminar
                            </button>
                          </div>
                        )}
                      </div>
                      <p className="text-xs text-[var(--sp-text-muted)] leading-relaxed">
                        {selectedRecord.secondary}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="text-[11px] font-medium text-[var(--sp-text-muted)] block mb-1.5">
                            {canEditContent ? `Ajuste rápido (${spec.metricLabel})` : spec.metricLabel}
                          </label>
                          <div className="flex items-center gap-2">
                            {canEditContent && (
                              <button
                                type="button"
                                onClick={() => bumpMetric(selectedRecord.id, -1)}
                                className="px-2.5 py-1 rounded-lg border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] text-xs font-bold text-[var(--sp-text)] cursor-pointer"
                              >
                                -1
                              </button>
                            )}
                            <span className="font-mono text-sm font-bold tabular-nums text-[var(--sp-text)]">
                              {formatMetricValue(selectedRecord.metric, spec.metricUnit)}
                            </span>
                            {canEditContent && (
                              <button
                                type="button"
                                onClick={() => bumpMetric(selectedRecord.id, 1)}
                                className="px-2.5 py-1 rounded-lg border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] text-xs font-bold text-[var(--sp-text)] cursor-pointer"
                              >
                                +1
                              </button>
                            )}
                          </div>
                        </div>
                        <div>
                          <label className="text-[11px] font-medium text-[var(--sp-text-muted)] block mb-1.5">
                            {canEditContent ? 'Cambiar estado' : 'Estado'}
                          </label>
                          <div className="flex flex-wrap gap-1.5">
                            {spec.statuses.map((st) => (
                              <button
                                key={st}
                                type="button"
                                disabled={!canEditContent}
                                onClick={() => canEditContent && setExactStatus(selectedRecord.id, st)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                                  canEditContent ? 'cursor-pointer' : 'cursor-default opacity-85'
                                } ${
                                  selectedRecord.status === st
                                    ? accent.bgBtn
                                    : 'border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] text-[var(--sp-text)]'
                                }`}
                              >
                                {st}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* 5. PROGRESS METERS / WEAR GAUGES */}
            {spec.layout === 'meter_bars' && (
              <div className="divide-y divide-[var(--sp-border)] border border-[var(--sp-border)] rounded-xl overflow-hidden">
                {filteredItems.map((row) => {
                  const target = spec.metricTarget ?? Math.max(100, spec.defaultMetric * 2);
                  const pct = Math.min(100, Math.round((row.metric / target) * 100));
                  const stepInc = spec.metricUnit === 'ml' ? 250 : spec.metricUnit === 'km' ? 10 : 1;
                  return (
                    <div
                      key={row.id}
                      className="p-4 bg-[var(--sp-surface-2)] space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-xs font-bold text-[var(--sp-text)]">{row.primary}</span>
                          <span className="text-xs text-[var(--sp-text-muted)] ml-2">
                            {row.secondary}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 font-mono text-xs font-bold tabular-nums text-[var(--sp-text)]">
                          <span>
                            {formatMetricValue(row.metric, spec.metricUnit)} /{' '}
                            {formatMetricValue(target, spec.metricUnit)}
                          </span>
                          <span className={accent.text}>({pct}%)</span>
                        </div>
                      </div>
                      <div className="h-2 rounded-full bg-[var(--sp-surface-3)] overflow-hidden">
                        <div
                          className={`h-full transition-all duration-200 ${
                            pct >= 85 ? 'bg-amber-500' : accent.bar
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <div className="flex items-center gap-2">
                          {canEditContent && (
                            <button
                              type="button"
                              onClick={() => bumpMetric(row.id, stepInc)}
                              className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${accent.bgSoft}`}
                            >
                              +{stepInc} {spec.metricUnit}
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={!canEditContent}
                            onClick={() => canEditContent && cycleStatus(row.id)}
                            className={`px-2.5 py-1 rounded-lg border border-[var(--sp-border-strong)] text-[var(--sp-text)] font-semibold ${
                              canEditContent ? 'cursor-pointer' : 'cursor-default'
                            }`}
                          >
                            {row.status}
                          </button>
                        </div>
                        {canEditContent && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => toggleSelect(row.id)}
                              className="text-[var(--sp-text-soft)] hover:text-rose-500 cursor-pointer"
                            >
                              {selectedIds.includes(row.id) ? 'Deseleccionar' : 'Seleccionar'}
                            </button>
                            <button
                              type="button"
                              onClick={() => startEdit(row)}
                              className="text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              onClick={() => removeItem(row.id)}
                              className="text-[var(--sp-text-soft)] hover:text-rose-500 cursor-pointer"
                            >
                              Eliminar
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* 6. QR PASS / CERTIFICATE / COUPON CARDS */}
            {spec.layout === 'pass_qr_cards' && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredItems.map((row) => {
                  const qrCode = `${moduleId.slice(0, 4).toUpperCase()}-${row.id.slice(-4).toUpperCase()}`;
                  return (
                    <div
                      key={row.id}
                      className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-3)]/50 p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="text-[11px] font-mono text-[var(--sp-text-soft)]">
                            {qrCode} · {row.createdAt}
                          </div>
                          <h4 className="font-display text-sm font-bold text-[var(--sp-text)] leading-snug">
                            {row.primary}
                          </h4>
                          <p className="text-xs text-[var(--sp-text-muted)]">{row.secondary}</p>
                        </div>
                        <div className="w-12 h-12 rounded-xl border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] flex items-center justify-center shrink-0">
                          <QrCode className={`w-7 h-7 ${accent.text}`} />
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-2.5 border-t border-[var(--sp-border)] text-xs">
                        <span className="font-mono font-bold tabular-nums text-[var(--sp-text)]">
                          {formatMetricValue(row.metric, spec.metricUnit)}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleCopyText(row.id, qrCode)}
                            className="px-2 py-1 rounded border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] text-[11px] text-[var(--sp-text)] flex items-center gap-1 cursor-pointer"
                          >
                            {copiedId === row.id ? (
                              <Check className="w-3 h-3 text-emerald-500" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                            <span>{copiedId === row.id ? 'Copiado' : 'Copiar'}</span>
                          </button>
                          {canEditContent ? (
                            <>
                              <button
                                type="button"
                                onClick={() => cycleStatus(row.id)}
                                className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${accent.bgSoft}`}
                              >
                                {row.status}
                              </button>
                              <button
                                type="button"
                                onClick={() => startEdit(row)}
                                className="p-1 text-[var(--sp-text-soft)] hover:text-sky-500 cursor-pointer"
                                title="Editar"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeItem(row.id)}
                                className="p-1 text-[var(--sp-text-soft)] hover:text-rose-500 cursor-pointer"
                                title="Eliminar"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : (
                            <span className={`px-2 py-1 rounded text-[11px] font-semibold ${accent.bgSoft}`}>
                              {row.status}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* 7. PARTICIPATORY VOTING & COMMUNITY BOARD */}
            {spec.layout === 'voting_poll_board' && (
              <div className="divide-y divide-[var(--sp-border)] border border-[var(--sp-border)] rounded-xl overflow-hidden">
                {filteredItems.map((row, idx) => (
                  <div
                    key={row.id}
                    className="p-3.5 bg-[var(--sp-surface-2)] flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-[220px] flex-1">
                      <button
                        type="button"
                        disabled={!canEditContent}
                        onClick={() => canEditContent && upvoteItem(row.id)}
                        className={`px-2.5 py-2 rounded-xl border flex flex-col items-center min-w-[52px] ${
                          canEditContent ? 'cursor-pointer' : 'cursor-default opacity-80'
                        } ${accent.bgSoft} ${accent.border}`}
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        <span className="font-mono text-xs font-bold tabular-nums mt-0.5">
                          {row.votes ?? 1}
                        </span>
                      </button>
                      <div>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-mono text-[11px] text-[var(--sp-text-soft)]">
                            #{idx + 1}
                          </span>
                          <span className="font-bold text-[var(--sp-text)]">{row.primary}</span>
                        </div>
                        <p className="text-xs text-[var(--sp-text-muted)] mt-0.5">
                          {row.secondary}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {canEditContent ? (
                        <>
                          <button
                            type="button"
                            onClick={() => cycleStatus(row.id)}
                            className="px-2.5 py-1 rounded-lg border border-[var(--sp-border-strong)] text-[11px] font-semibold text-[var(--sp-text)] cursor-pointer"
                          >
                            {row.status}
                          </button>
                          <button
                            type="button"
                            onClick={() => startEdit(row)}
                            className="p-1 text-[var(--sp-text-soft)] hover:text-sky-500 cursor-pointer"
                            title="Editar"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeItem(row.id)}
                            className="p-1 text-[var(--sp-text-soft)] hover:text-rose-500 cursor-pointer"
                            title="Eliminar"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      ) : (
                        <span className="px-2.5 py-1 rounded-lg border border-[var(--sp-border)] text-[11px] font-semibold text-[var(--sp-text-muted)]">
                          {row.status}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* 8. EXPANDABLE ACCORDION CATALOG / FAQ / ARCHIVE */}
            {spec.layout === 'compact_accordion_faq' && (
              <div className="divide-y divide-[var(--sp-border)] border border-[var(--sp-border)] rounded-xl overflow-hidden">
                {filteredItems.map((row) => {
                  const open = expandedIds.includes(row.id);
                  return (
                    <div key={row.id} className="bg-[var(--sp-surface-2)]">
                      <div className="p-3.5 flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedIds((prev) =>
                              prev.includes(row.id)
                                ? prev.filter((x) => x !== row.id)
                                : [...prev, row.id]
                            )
                          }
                          className="flex-1 text-left flex items-center gap-2.5 cursor-pointer"
                        >
                          {open ? (
                            <ChevronUp className={`w-4 h-4 shrink-0 ${accent.text}`} />
                          ) : (
                            <ChevronDown className="w-4 h-4 shrink-0 text-[var(--sp-text-soft)]" />
                          )}
                          <span className="text-xs font-bold text-[var(--sp-text)]">
                            {row.primary}
                          </span>
                        </button>
                        <div className="flex items-center gap-2.5 shrink-0 text-xs">
                          <span className="font-mono text-[var(--sp-text-muted)] tabular-nums">
                            {formatMetricValue(row.metric, spec.metricUnit)}
                          </span>
                          {canEditContent ? (
                            <>
                              <button
                                type="button"
                                onClick={() => cycleStatus(row.id)}
                                className="text-[11px] font-semibold text-[var(--sp-text)] underline decoration-dotted cursor-pointer"
                              >
                                {row.status}
                              </button>
                              <button
                                type="button"
                                onClick={() => startEdit(row)}
                                className="p-1 text-[var(--sp-text-soft)] hover:text-sky-500 cursor-pointer"
                                title="Editar"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeItem(row.id)}
                                className="p-1 text-[var(--sp-text-soft)] hover:text-rose-500 cursor-pointer"
                                title="Eliminar"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : (
                            <span className="text-[11px] font-semibold text-[var(--sp-text-muted)]">
                              {row.status}
                            </span>
                          )}
                        </div>
                      </div>
                      {open && (
                        <div className="px-10 pb-3.5 text-xs text-[var(--sp-text-muted)] space-y-1">
                          <p>{row.secondary}</p>
                          <p className="font-mono text-[11px]">Registrado: {row.createdAt}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* 9, 10, 11, 12. REMAINING ARCHETYPES */}
            {(spec.layout === 'matrix_grid' ||
              spec.layout === 'interactive_calculator' ||
              spec.layout === 'live_timer_console' ||
              spec.layout === 'checklist_onboarding') && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredItems.map((row) => (
                  <div
                    key={row.id}
                    className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-3)]/50 p-4 flex flex-col justify-between gap-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-bold text-[var(--sp-text)]">{row.primary}</span>
                          {row.zoneTag && (
                            <span className={`font-mono text-[11px] ${accent.text}`}>
                              · {row.zoneTag}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[var(--sp-text-muted)] mt-1">
                          {row.secondary}
                        </p>
                      </div>
                      <span className="font-mono text-xs font-bold tabular-nums text-[var(--sp-text)] shrink-0">
                        {formatMetricValue(row.metric, spec.metricUnit)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-2.5 border-t border-[var(--sp-border)] text-[11px]">
                      <span className="font-mono text-[var(--sp-text-soft)]">{row.createdAt}</span>
                      <div className="flex items-center gap-2">
                        {canEditContent ? (
                          <>
                            <button
                              type="button"
                              onClick={() => cycleStatus(row.id)}
                              className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${accent.bgSoft}`}
                            >
                              {row.status}
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleSelect(row.id)}
                              className="p-1 text-[var(--sp-text-soft)] hover:text-rose-500 cursor-pointer text-[10px] font-semibold"
                              title="Seleccionar"
                            >
                              {selectedIds.includes(row.id) ? '✓' : '☐'}
                            </button>
                            <button
                              type="button"
                              onClick={() => startEdit(row)}
                              className="p-1 text-[var(--sp-text-soft)] hover:text-sky-500 cursor-pointer"
                              title="Editar"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeItem(row.id)}
                              className="p-1 text-[var(--sp-text-soft)] hover:text-rose-500 cursor-pointer"
                              title="Eliminar"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <span className={`px-2 py-0.5 rounded font-semibold ${accent.bgSoft}`}>
                            {row.status}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export const QuickSliderBadge: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="flex items-center justify-between text-xs py-1.5 border-b border-[var(--sp-border)]">
    <span className="text-[var(--sp-text-muted)] flex items-center gap-1.5">
      <SlidersHorizontal className="w-3.5 h-3.5" />
      {label}
    </span>
    <span className="font-mono font-bold tabular-nums text-[var(--sp-text)]">{value}</span>
  </div>
);
