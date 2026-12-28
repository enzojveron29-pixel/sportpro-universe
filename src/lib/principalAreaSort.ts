import { setCloudLocalItem } from './cloudLocalWrite';
import { useCallback, useEffect, useState } from 'react';
import { getPrincipalAreaForAreaId, type PrincipalAreaDef } from './platformHierarchy';
import { FUNCTIONS_COUNT_BY_AREA_ID } from './platformCatalogExplorer';
import type { SystemArea } from '../types/sportpro';

export type PrincipalAreaSortMode =
  | 'default'
  | 'alpha_asc'
  | 'alpha_desc'
  | 'most_used'
  | 'recent'
  | 'most_subareas'
  | 'most_functions';

export interface PrincipalAreaUsageEntry {
  count: number;
  lastUsedAt: number;
}

export type PrincipalAreaUsageMap = Record<string, PrincipalAreaUsageEntry>;

export const PRINCIPAL_AREA_SORT_OPTIONS: Array<{
  value: PrincipalAreaSortMode;
  label: string;
  shortLabel: string;
}> = [
  { value: 'default', label: 'Orden original (1–12)', shortLabel: 'Original' },
  { value: 'alpha_asc', label: 'Alfabético (A–Z)', shortLabel: 'A–Z' },
  { value: 'alpha_desc', label: 'Alfabético (Z–A)', shortLabel: 'Z–A' },
  { value: 'most_used', label: 'Más usadas', shortLabel: 'Más usadas' },
  { value: 'recent', label: 'Usadas recientemente', shortLabel: 'Recientes' },
  { value: 'most_subareas', label: 'Más subáreas', shortLabel: 'Subáreas' },
  { value: 'most_functions', label: 'Más funciones', shortLabel: 'Funciones' },
];

const SORT_STORAGE_KEY = 'sportpro_principal_area_sort_v1';
const USAGE_STORAGE_KEY = 'sportpro_principal_area_usage_v1';
const SYNC_EVENT = 'sportpro-pa-sort-updated';

const VALID_MODES = new Set<PrincipalAreaSortMode>(
  PRINCIPAL_AREA_SORT_OPTIONS.map((o) => o.value)
);

export function loadPrincipalAreaSortMode(): PrincipalAreaSortMode {
  try {
    const raw = window.localStorage.getItem(SORT_STORAGE_KEY) as PrincipalAreaSortMode | null;
    if (raw && VALID_MODES.has(raw)) return raw;
  } catch {
    // ignore storage errors
  }
  return 'default';
}

export function savePrincipalAreaSortMode(mode: PrincipalAreaSortMode): void {
  try {
    setCloudLocalItem(SORT_STORAGE_KEY, mode);
    window.dispatchEvent(new CustomEvent(SYNC_EVENT));
  } catch {
    // ignore storage errors
  }
}

export function loadPrincipalAreaUsage(): PrincipalAreaUsageMap {
  try {
    const raw = window.localStorage.getItem(USAGE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as PrincipalAreaUsageMap;
  } catch {
    return {};
  }
}

export function recordPrincipalAreaUsage(areaOrPrincipalId: string): void {
  if (!areaOrPrincipalId) return;
  try {
    const pa = areaOrPrincipalId.startsWith('pa_')
      ? { id: areaOrPrincipalId }
      : getPrincipalAreaForAreaId(areaOrPrincipalId);
    if (!pa?.id) return;
    const map = loadPrincipalAreaUsage();
    const prev = map[pa.id] ?? { count: 0, lastUsedAt: 0 };
    map[pa.id] = {
      count: prev.count + 1,
      lastUsedAt: Date.now(),
    };
    setCloudLocalItem(USAGE_STORAGE_KEY, JSON.stringify(map));
    window.dispatchEvent(new CustomEvent(SYNC_EVENT));
  } catch {
    // ignore storage errors
  }
}

export function getPrincipalAreaFunctionCount(pa: PrincipalAreaDef): number {
  let total = 0;
  for (const subId of pa.subareaIds) {
    total += FUNCTIONS_COUNT_BY_AREA_ID[subId] ?? 0;
  }
  return total;
}

export function sortPrincipalAreas(
  areas: PrincipalAreaDef[],
  mode: PrincipalAreaSortMode,
  usage: PrincipalAreaUsageMap
): PrincipalAreaDef[] {
  const list = [...areas];
  switch (mode) {
    case 'alpha_asc':
      return list.sort((a, b) => a.title.localeCompare(b.title, 'es', { sensitivity: 'base' }));
    case 'alpha_desc':
      return list.sort((a, b) => b.title.localeCompare(a.title, 'es', { sensitivity: 'base' }));
    case 'most_used':
      return list.sort((a, b) => {
        const diff = (usage[b.id]?.count ?? 0) - (usage[a.id]?.count ?? 0);
        if (diff !== 0) return diff;
        const recDiff = (usage[b.id]?.lastUsedAt ?? 0) - (usage[a.id]?.lastUsedAt ?? 0);
        if (recDiff !== 0) return recDiff;
        return a.order - b.order;
      });
    case 'recent':
      return list.sort((a, b) => {
        const diff = (usage[b.id]?.lastUsedAt ?? 0) - (usage[a.id]?.lastUsedAt ?? 0);
        if (diff !== 0) return diff;
        return a.order - b.order;
      });
    case 'most_subareas':
      return list.sort((a, b) => {
        const diff = b.subareaIds.length - a.subareaIds.length;
        return diff !== 0 ? diff : a.order - b.order;
      });
    case 'most_functions':
      return list.sort((a, b) => {
        const diff = getPrincipalAreaFunctionCount(b) - getPrincipalAreaFunctionCount(a);
        return diff !== 0 ? diff : a.order - b.order;
      });
    case 'default':
    default:
      return list.sort((a, b) => a.order - b.order);
  }
}

export function sortSubareasByPrincipalOrder(
  subareas: SystemArea[],
  orderedPrincipalAreas: PrincipalAreaDef[],
  mode: PrincipalAreaSortMode
): SystemArea[] {
  if (mode === 'default') return subareas;
  const paRank = new Map<string, number>();
  orderedPrincipalAreas.forEach((pa, idx) => paRank.set(pa.id, idx));

  return [...subareas].sort((a, b) => {
    const paA = getPrincipalAreaForAreaId(a.id);
    const paB = getPrincipalAreaForAreaId(b.id);
    const rankDiff = (paRank.get(paA.id) ?? 999) - (paRank.get(paB.id) ?? 999);
    if (rankDiff !== 0) return rankDiff;
    if (mode === 'alpha_asc') {
      return a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });
    }
    if (mode === 'alpha_desc') {
      return b.name.localeCompare(a.name, 'es', { sensitivity: 'base' });
    }
    return a.number - b.number;
  });
}

export function formatPrincipalAreaOptionLabel(
  pa: PrincipalAreaDef,
  mode: PrincipalAreaSortMode,
  usage: PrincipalAreaUsageMap
): string {
  const base = mode === 'default' ? `${pa.order}. ${pa.title}` : pa.title;
  if (mode === 'most_used') {
    const count = usage[pa.id]?.count ?? 0;
    return `${base} (${count} ${count === 1 ? 'uso' : 'usos'})`;
  }
  if (mode === 'most_functions') {
    return `${base} (${getPrincipalAreaFunctionCount(pa)} func)`;
  }
  return `${base} (${pa.subareaIds.length})`;
}

export function usePrincipalAreaSort() {
  const [sortMode, setSortModeState] = useState<PrincipalAreaSortMode>(() =>
    loadPrincipalAreaSortMode()
  );
  const [usage, setUsage] = useState<PrincipalAreaUsageMap>(() => loadPrincipalAreaUsage());

  useEffect(() => {
    const sync = () => {
      setSortModeState(loadPrincipalAreaSortMode());
      setUsage(loadPrincipalAreaUsage());
    };
    window.addEventListener(SYNC_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(SYNC_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const setSortMode = useCallback((next: PrincipalAreaSortMode) => {
    setSortModeState(next);
    savePrincipalAreaSortMode(next);
  }, []);

  return { sortMode, setSortMode, usage };
}
