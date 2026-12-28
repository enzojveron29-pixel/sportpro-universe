import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Layers,
  Lock,
  Search,
  Sparkles,
} from 'lucide-react';
import { SYSTEM_AREAS, SYSTEM_MODULES } from '../../../data/catalog';
import { useSportPro } from '../../../context/SportProContext';
import {
  FUNCTIONS_BY_MODULE_ID,
  type NormalizedModuleFunction,
} from '../../../lib/platformCatalogExplorer';
import { isFunctionAllowedForActivity } from '../../../lib/roleCapabilityMatrix';
import { HelpInfoButton } from '../../help/HelpInfoButton';

export interface HeaderKpiItem {
  label: string;
  value: React.ReactNode;
  hint?: string;
  accent?: 'default' | 'emerald' | 'amber' | 'rose' | 'sky' | 'violet';
  helpId?: string;
}

const KPI_TONE_CLASS: Record<NonNullable<HeaderKpiItem['accent']>, string> = {
  default: 'text-[var(--sp-text)]',
  emerald: 'text-emerald-600 dark:text-emerald-400',
  amber: 'text-amber-600 dark:text-amber-400',
  rose: 'text-rose-600 dark:text-rose-400',
  sky: 'text-sky-600 dark:text-sky-400',
  violet: 'text-violet-600 dark:text-violet-400',
};

export const ModernWorkspaceHeader: React.FC<{
  metaSegments: Array<string | number | null | undefined>;
  title: string;
  subtitle?: string;
  helpId?: string;
  actions?: React.ReactNode;
  notice?: React.ReactNode;
  kpis?: HeaderKpiItem[];
  topLeftAction?: React.ReactNode;
  footerSlot?: React.ReactNode;
}> = ({
  metaSegments,
  title,
  subtitle,
  helpId,
  actions,
  notice,
  kpis,
  topLeftAction,
  footerSlot,
}) => {
  const cleanMeta = metaSegments.filter(
    (s): s is string | number => s !== null && s !== undefined && String(s).trim() !== ''
  );

  return (
    <header className="sp-modern-shell sp-modern-header overflow-visible relative z-20">
      <div className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-[var(--sp-text-muted)]">
              {topLeftAction}
              {cleanMeta.map((seg, idx) => (
                <React.Fragment key={`${seg}-${idx}`}>
                  {(idx > 0 || topLeftAction) && (
                    <span aria-hidden="true" className="text-[var(--sp-text-soft)] opacity-50">
                      ·
                    </span>
                  )}
                  <span
                    className={
                      idx === 0
                        ? 'font-semibold text-[var(--sp-accent)]'
                        : 'font-mono text-[11px] tabular-nums'
                    }
                  >
                    {seg}
                  </span>
                </React.Fragment>
              ))}
            </div>

            <div className="flex items-start gap-2 min-w-0">
              <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--sp-text)] leading-tight">
                {title}
              </h2>
              {helpId && (
                <div className="pt-0.5 shrink-0">
                  <HelpInfoButton helpId={helpId} size="sm" />
                </div>
              )}
            </div>

            {subtitle && (
              <p className="text-xs sm:text-[13px] text-[var(--sp-text-muted)] max-w-3xl leading-relaxed">
                {subtitle}
              </p>
            )}

            {notice && <div className="pt-1">{notice}</div>}
          </div>

          {actions && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
          )}
        </div>
      </div>

      {kpis && kpis.length > 0 && (
        <div
          className={`border-t border-[var(--sp-border)] bg-[var(--sp-surface-3)]/65 grid divide-y sm:divide-y-0 sm:divide-x divide-[var(--sp-border)] ${
            kpis.length >= 6
              ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'
              : kpis.length === 5
              ? 'grid-cols-2 sm:grid-cols-5'
              : kpis.length === 4
              ? 'grid-cols-2 sm:grid-cols-4'
              : kpis.length === 3
              ? 'grid-cols-1 sm:grid-cols-3'
              : 'grid-cols-1 sm:grid-cols-2'
          }`}
        >
          {kpis.map((kpi, idx) => (
            <div key={kpi.label} className="px-5 py-3.5 min-w-0">
              <div className="flex items-center justify-between gap-1.5 min-w-0">
                <div className="text-[11px] font-medium text-[var(--sp-text-muted)] truncate">
                  {kpi.label}
                </div>
                {(kpi.helpId || helpId) && (
                  <HelpInfoButton
                    helpId={kpi.helpId ?? `${helpId}:kpi_${idx}`}
                    size="xs"
                    className="shrink-0"
                  />
                )}
              </div>
              <div
                className={`font-display text-lg sm:text-xl font-bold tracking-tight tabular-nums mt-0.5 truncate ${
                  KPI_TONE_CLASS[kpi.accent ?? 'default']
                }`}
              >
                {kpi.value}
              </div>
              {kpi.hint && (
                <div className="text-[10px] text-[var(--sp-text-soft)] truncate mt-0.5">
                  {kpi.hint}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {footerSlot && (
        <div className="border-t border-[var(--sp-border)] px-5 py-3 bg-[var(--sp-surface-2)]">
          {footerSlot}
        </div>
      )}
    </header>
  );
};

export interface SegmentedTabItem<T extends string = string> {
  id: T;
  label: string;
  count?: number;
  icon?: React.ReactNode;
  helpId?: string;
}

export function ModernSegmentedTabs<T extends string>({
  items,
  value,
  onChange,
  className = '',
}: {
  items: Array<SegmentedTabItem<T>>;
  value: T;
  onChange: (next: T) => void;
  className?: string;
}) {
  return (
    <div
      className={`sp-segmented inline-flex flex-wrap items-center gap-1 max-w-full overflow-x-auto ${className}`}
      role="tablist"
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all duration-150 ${
              active
                ? 'bg-white dark:bg-[#162032] text-[var(--sp-text)] shadow-xs border border-[var(--sp-border)]'
                : 'text-[var(--sp-text-muted)] hover:text-[var(--sp-text)] border border-transparent'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
            {typeof item.count === 'number' && (
              <span
                className={`font-mono text-[10px] tabular-nums ${
                  active ? 'text-[var(--sp-accent)]' : 'text-[var(--sp-text-soft)]'
                }`}
              >
                {item.count}
              </span>
            )}
            {item.helpId && (
              <HelpInfoButton helpId={item.helpId} size="xs" className="ml-0.5 shrink-0" />
            )}
          </button>
        );
      })}
    </div>
  );
}

export const ModernEmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ icon, title, description, actionLabel, onAction }) => (
  <div className="py-12 px-4 text-center rounded-xl border border-dashed border-[var(--sp-border-strong)] bg-[var(--sp-surface-3)]/40">
    {icon && (
      <div className="w-10 h-10 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-2)] text-[var(--sp-text-muted)] flex items-center justify-center mx-auto mb-3">
        {icon}
      </div>
    )}
    <h4 className="font-display text-sm font-bold text-[var(--sp-text)]">{title}</h4>
    <p className="text-xs text-[var(--sp-text-muted)] max-w-md mx-auto mt-1 leading-relaxed">
      {description}
    </p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--sp-accent)] hover:bg-[var(--sp-accent-hover)] text-white text-xs font-semibold cursor-pointer transition-colors"
      >
        <Sparkles className="w-3.5 h-3.5" />
        <span>{actionLabel}</span>
      </button>
    )}
  </div>
);

/**
 * Universal in-module launcher displaying all permitted functions of the active module.
 * Replaces static text strips with a searchable, clean modern dock.
 */
export const ModuleFunctionsDock: React.FC<{
  moduleId: string;
  compact?: boolean;
}> = ({ moduleId, compact = false }) => {
  const {
    effectiveRole,
    simulatedRole,
    activeMembership,
    navigateWithContext,
    moduleHandoff,
  } = useSportPro();

  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState('');

  const mod = useMemo(
    () => SYSTEM_MODULES.find((m) => m.id === moduleId),
    [moduleId]
  );
  const area = useMemo(
    () => (mod ? SYSTEM_AREAS.find((a) => a.id === mod.areaId) : undefined),
    [mod]
  );

  const permittedFunctions = useMemo<NormalizedModuleFunction[]>(() => {
    const all = FUNCTIONS_BY_MODULE_ID[moduleId] ?? [];
    if (all.length === 0) return [];
    return all.filter((fn) =>
      isFunctionAllowedForActivity(fn, {
        baseRole: effectiveRole,
        ax02RoleCode: simulatedRole ? undefined : activeMembership?.ax02RoleCode,
        roleLabel: simulatedRole ? undefined : activeMembership?.roleLabel,
      })
    );
  }, [moduleId, effectiveRole, simulatedRole, activeMembership?.ax02RoleCode, activeMembership?.roleLabel]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return permittedFunctions;
    return permittedFunctions.filter((fn) =>
      `${fn.code} ${fn.title} ${fn.categoryTitle} ${fn.description}`.toLowerCase().includes(q)
    );
  }, [permittedFunctions, query]);

  if (permittedFunctions.length === 0) return null;

  const visibleLimit = expanded ? filtered.length : compact ? 4 : 6;
  const shown = filtered.slice(0, visibleLimit);
  const activeFnCode =
    moduleHandoff?.targetModuleId === moduleId ? moduleHandoff.subareaId : undefined;

  return (
    <section
      aria-label="Funciones operativas del módulo"
      className="sp-modern-shell px-4 py-3 space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0 text-xs">
          <span className="inline-flex items-center gap-1.5 font-display font-bold text-[var(--sp-text)]">
            <Layers className="w-3.5 h-3.5 text-[var(--sp-accent)]" />
            <span>Funciones de {mod?.shortTitle ?? 'este módulo'}</span>
            <HelpInfoButton helpId={`dock:${moduleId}`} size="xs" />
          </span>
          <span aria-hidden="true" className="text-[var(--sp-text-soft)]">
            ·
          </span>
          <span className="font-mono text-[11px] text-[var(--sp-text-muted)] tabular-nums">
            {permittedFunctions.length} disponibles
          </span>
          {area && (
            <>
              <span aria-hidden="true" className="hidden sm:inline text-[var(--sp-text-soft)]">
                ·
              </span>
              <span className="hidden sm:inline text-[11px] text-[var(--sp-text-soft)] truncate max-w-[240px]">
                {area.name}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          {permittedFunctions.length > 6 && (
            <div className="relative">
              <Search className="w-3 h-3 text-[var(--sp-text-soft)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (!expanded) setExpanded(true);
                }}
                placeholder="Filtrar función..."
                className="sp-input pl-7 pr-2.5 py-1 text-[11px] w-40 sm:w-48"
              />
            </div>
          )}
          {permittedFunctions.length > visibleLimit || expanded ? (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--sp-border)] text-[11px] font-semibold text-[var(--sp-text-muted)] hover:text-[var(--sp-text)] hover:bg-[var(--sp-surface-3)] cursor-pointer transition-colors whitespace-nowrap"
            >
              <span>{expanded ? 'Contraer' : `Ver todas (${filtered.length})`}</span>
              {expanded ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          ) : null}
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="text-xs text-[var(--sp-text-muted)] py-2">
          Sin coincidencias para &ldquo;{query}&rdquo;.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2">
          {shown.map((fn) => {
            const isSelected = activeFnCode === fn.code;
            return (
              <button
                key={fn.id}
                type="button"
                onClick={() =>
                  navigateWithContext({
                    targetModuleId: moduleId,
                    subareaId: fn.code,
                  })
                }
                title={fn.description}
                className={`group text-left px-3 py-2 rounded-lg border transition-all duration-150 flex items-center justify-between gap-2 cursor-pointer ${
                  isSelected
                    ? 'border-[var(--sp-accent)] bg-[var(--sp-accent-soft)] text-[var(--sp-text)]'
                    : 'border-[var(--sp-border)] bg-[var(--sp-surface-3)]/55 hover:bg-[var(--sp-surface-3)] hover:border-[var(--sp-border-strong)] text-[var(--sp-text)]'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[10px] font-medium text-[var(--sp-text-soft)]">
                    {fn.requiresClinicalRestriction && (
                      <Lock className="w-2.5 h-2.5 text-amber-500 shrink-0" />
                    )}
                    <span className="truncate">{fn.categoryTitle}</span>
                  </div>
                  <p className="text-xs font-semibold truncate mt-0.5">{fn.title}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <HelpInfoButton helpId={`fn:${fn.id}`} size="xs" />
                  <ArrowUpRight className="w-3.5 h-3.5 text-[var(--sp-text-soft)] group-hover:text-[var(--sp-accent)] shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
};
