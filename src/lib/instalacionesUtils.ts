export type FacilityType = 'Campo / Cancha' | 'Sala Indoor' | 'Acuático' | 'Recuperación / Médico';
export type FacilityStatus = 'Operativa' | 'Reservada' | 'Mantenimiento' | 'Clausurada';
export type MaintenancePriority = 'Baja' | 'Media' | 'Alta' | 'Crítica';
export type MaintenanceStatus = 'Pendiente' | 'En Proceso' | 'Resuelto';

export interface FacilitySpaceRecord {
  id: string;
  code: string;
  name: string;
  venue: string;
  type: FacilityType;
  capacity: number;
  occupied: number;
  status: FacilityStatus;
  surface: string;
  manager: string;
  hourlyRate: number;
  nextSlot: string;
}

export interface FacilityMaintenanceTicket {
  id: string;
  spaceId: string;
  spaceName: string;
  title: string;
  priority: MaintenancePriority;
  status: MaintenanceStatus;
  assignedTo: string;
  createdAtISO: string;
  dueDateISO: string;
}

export type GymMembershipPlan =
  | 'Full Smart Gym'
  | 'Musculación + Campo'
  | 'Pase Libre Mensual'
  | 'Pase 12 Sesiones'
  | 'Plan Atleta Club';

export type GymMemberStatus = 'Al Día' | 'Por Vencer' | 'Vencido' | 'Congelado';

export interface GymMemberRecord {
  id: string;
  code: string;
  name: string;
  dni: string;
  plan: GymMembershipPlan;
  status: GymMemberStatus;
  validUntilISO: string;
  goal: string;
  routineTitle: string;
  routineExercises: string[];
  monthlyVisits: number;
  lastCheckIn: string;
  coach: string;
}

export type MachineStatus = 'Operativa' | 'En Uso' | 'Calibración' | 'Fuera de Servicio';

export interface SmartMachineRecord {
  id: string;
  code: string;
  name: string;
  zone: string;
  sensorType: string;
  status: MachineStatus;
  guide: string;
  cues: string[];
  muscles: string;
  targetLoad: string;
  cyclesToday: number;
  lastMaintenanceISO: string;
}

export type LockerStatus = 'Libre' | 'Ocupado' | 'Mantenimiento';

export interface LockerRecord {
  id: string;
  sector: string;
  holder: string;
  holderDni: string;
  keyTag: string;
  status: LockerStatus;
  assignedUntil: string;
}

export interface AccessGateLog {
  id: string;
  timestamp: string;
  personName: string;
  credentialCode: string;
  gate: string;
  direction: 'Ingreso' | 'Egreso';
  result: 'Permitido' | 'Denegado';
  reason: string;
}

export type InventoryCategory = 'Campo' | 'Tecnología' | 'Físico' | 'Gimnasio' | 'Médico / Botiquín';
export type InventoryStatus = 'Disponible' | 'Prestado' | 'Mantenimiento' | 'Stock Bajo';

export interface InventoryItemRecord {
  id: string;
  sku: string;
  name: string;
  category: InventoryCategory;
  qty: number;
  minStock: number;
  warehouse: string;
  holder: string;
  status: InventoryStatus;
  lastCheckISO: string;
}

export interface InventoryLoanRecord {
  id: string;
  itemId: string;
  itemName: string;
  qty: number;
  borrowerName: string;
  borrowerArea: string;
  loanDateISO: string;
  expectedReturnISO: string;
  status: 'Activo' | 'Devuelto' | 'Atrasado';
  notes: string;
}

export type KitSize = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';
export type KitDeliveryStatus = 'Entregado' | 'Pendiente' | 'Devuelto' | 'Lavandería';

export interface KitDeliveryRecord {
  id: string;
  playerName: string;
  category: string;
  dorsal: string;
  size: KitSize;
  kitName: string;
  pieces: string;
  deliveredDateISO: string;
  status: KitDeliveryStatus;
  receiptCode: string;
}

export interface KitStockRow {
  id: string;
  garment: string;
  season: string;
  stockBySize: Record<KitSize, number>;
}

export type LostItemCategory =
  | 'Indumentaria'
  | 'Calzado'
  | 'Electrónica / Relojes'
  | 'Accesorios / Botellas'
  | 'Documentación';

export type LostItemStatus = 'En Custodia' | 'Reclamado / En Revisión' | 'Entregado con Acta' | 'Donado / Baja';

export interface LostItemRecord {
  id: string;
  code: string;
  description: string;
  category: LostItemCategory;
  sector: string;
  foundDateISO: string;
  foundBy: string;
  status: LostItemStatus;
  notes: string;
  claimedBy?: string;
  claimedDni?: string;
  claimedDateISO?: string;
}

export interface InstalacionesStoreState {
  spaces: FacilitySpaceRecord[];
  maintenanceTickets: FacilityMaintenanceTicket[];
  gymMembers: GymMemberRecord[];
  smartMachines: SmartMachineRecord[];
  lockers: LockerRecord[];
  accessLogs: AccessGateLog[];
  inventoryItems: InventoryItemRecord[];
  inventoryLoans: InventoryLoanRecord[];
  kitDeliveries: KitDeliveryRecord[];
  kitStock: KitStockRow[];
  lostItems: LostItemRecord[];
}

export const KIT_SIZES: KitSize[] = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

export const INVENTORY_CATEGORIES: InventoryCategory[] = [
  'Campo',
  'Tecnología',
  'Físico',
  'Gimnasio',
  'Médico / Botiquín',
];

export const LOST_ITEM_CATEGORIES: LostItemCategory[] = [
  'Indumentaria',
  'Calzado',
  'Electrónica / Relojes',
  'Accesorios / Botellas',
  'Documentación',
];

export function exportInstalacionesCSV(
  filenamePrefix: string,
  headers: string[],
  rows: (string | number | boolean)[][]
): void {
  const escape = (val: string | number | boolean) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filenamePrefix}_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function buildSeedInstalacionesStore(_institutionId: string): InstalacionesStoreState {
  return {
    spaces: [],
    maintenanceTickets: [],
    gymMembers: [],
    smartMachines: [],
    lockers: [],
    accessLogs: [],
    inventoryItems: [],
    inventoryLoans: [],
    kitDeliveries: [],
    kitStock: [],
    lostItems: [],
  };
}
