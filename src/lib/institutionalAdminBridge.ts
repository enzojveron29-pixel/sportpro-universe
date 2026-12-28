import { setCloudLocalItem } from './cloudLocalWrite';
import {
  buildEmptyFinanzasStore,
  type FinanzasStoreState,
} from './finanzasUtils';
import {
  buildSeedHRStore,
  type HRStoreState,
} from './hrUtils';
import {
  buildSeedInstalacionesStore,
  type InstalacionesStoreState,
} from './instalacionesUtils';

export function loadFinanzasStoreLocal(institutionId: string): FinanzasStoreState {
  const empty = buildEmptyFinanzasStore();
  if (!institutionId || typeof window === 'undefined') return empty;
  try {
    const raw = window.localStorage.getItem(`sportpro_finanzas_v2_${institutionId}`);
    if (!raw) return empty;
    const p = JSON.parse(raw) as Partial<FinanzasStoreState>;
    return {
      ...empty,
      ...p,
      ledger: Array.isArray(p.ledger) ? p.ledger : [],
      debtors: Array.isArray(p.debtors) ? p.debtors : [],
      cashShiftCloses: Array.isArray(p.cashShiftCloses) ? p.cashShiftCloses : [],
      budgets: Array.isArray(p.budgets) ? p.budgets : [],
      posProducts: Array.isArray(p.posProducts) ? p.posProducts : [],
      posSales: Array.isArray(p.posSales) ? p.posSales : [],
      suppliers: Array.isArray(p.suppliers) ? p.suppliers : [],
      purchaseOrders: Array.isArray(p.purchaseOrders) ? p.purchaseOrders : [],
      sponsors: Array.isArray(p.sponsors) ? p.sponsors : [],
      scholarships: Array.isArray(p.scholarships) ? p.scholarships : [],
      assemblies: Array.isArray(p.assemblies) ? p.assemblies : [],
      policies: Array.isArray(p.policies) ? p.policies : [],
      expedientes: Array.isArray(p.expedientes) ? p.expedientes : [],
      suiteExtras: Array.isArray(p.suiteExtras) ? p.suiteExtras : [],
    };
  } catch {
    return empty;
  }
}

export function saveFinanzasStoreLocal(institutionId: string, state: FinanzasStoreState): void {
  if (!institutionId || typeof window === 'undefined') return;
  try {
    setCloudLocalItem(`sportpro_finanzas_v2_${institutionId}`, JSON.stringify(state));
    window.dispatchEvent(new CustomEvent('sportpro-finanzas-updated', { detail: { institutionId } }));
  } catch {
    // ignore storage quota errors
  }
}

export function loadHRStoreLocal(institutionId: string): HRStoreState {
  const fallback: HRStoreState = { staff: [], payrolls: [], shifts: [], leaves: [] };
  if (!institutionId || typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(`sportpro_hr_v2_${institutionId}`);
    if (!raw) return buildSeedHRStore(institutionId);
    const p = JSON.parse(raw) as Partial<HRStoreState>;
    return {
      staff: Array.isArray(p.staff) ? p.staff : [],
      payrolls: Array.isArray(p.payrolls) ? p.payrolls : [],
      shifts: Array.isArray(p.shifts) ? p.shifts : [],
      leaves: Array.isArray(p.leaves) ? p.leaves : [],
    };
  } catch {
    return fallback;
  }
}

export function saveHRStoreLocal(institutionId: string, state: HRStoreState): void {
  if (!institutionId || typeof window === 'undefined') return;
  try {
    setCloudLocalItem(`sportpro_hr_v2_${institutionId}`, JSON.stringify(state));
    window.dispatchEvent(new CustomEvent('sportpro-hr-updated', { detail: { institutionId } }));
  } catch {
    // ignore storage quota errors
  }
}

export function loadInstalacionesStoreLocal(institutionId: string): InstalacionesStoreState {
  const seed = buildSeedInstalacionesStore(institutionId || 'default');
  if (!institutionId || typeof window === 'undefined') return seed;
  try {
    const raw = window.localStorage.getItem(`sportpro_instalaciones_v2_${institutionId}`);
    if (!raw) return seed;
    const p = JSON.parse(raw) as Partial<InstalacionesStoreState>;
    return {
      ...seed,
      ...p,
      spaces: Array.isArray(p.spaces) ? p.spaces : seed.spaces,
      maintenanceTickets: Array.isArray(p.maintenanceTickets) ? p.maintenanceTickets : seed.maintenanceTickets,
      inventoryItems: Array.isArray(p.inventoryItems) ? p.inventoryItems : seed.inventoryItems,
      inventoryLoans: Array.isArray(p.inventoryLoans) ? p.inventoryLoans : seed.inventoryLoans,
      lockers: Array.isArray(p.lockers) ? p.lockers : seed.lockers,
      accessLogs: Array.isArray(p.accessLogs) ? p.accessLogs : seed.accessLogs,
    };
  } catch {
    return seed;
  }
}

export function saveInstalacionesStoreLocal(institutionId: string, state: InstalacionesStoreState): void {
  if (!institutionId || typeof window === 'undefined') return;
  try {
    setCloudLocalItem(`sportpro_instalaciones_v2_${institutionId}`, JSON.stringify(state));
    window.dispatchEvent(new CustomEvent('sportpro-instalaciones-updated', { detail: { institutionId } }));
  } catch {
    // ignore storage quota errors
  }
}
