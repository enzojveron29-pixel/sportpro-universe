
export type TripStatus =
  | 'Planificación'
  | 'Documentación Pendiente'
  | 'Lista para Partir'
  | 'En Tránsito / En Gira'
  | 'Finalizada'
  | 'Cancelada';

export type TripCategoryType =
  | 'Torneo Nacional / Federal'
  | 'Gira Amistosa / Pretemporada'
  | 'Partido Oficial Visitante'
  | 'Concentración Cerrada';

export type PassengerRole = 'Deportista' | 'Director Técnico' | 'Preparador Físico' | 'Médico / Kine' | 'Delegado / Tutor' | 'Chofer / Logística';

export type TripExpenseCategory =
  | 'Transporte & Micro'
  | 'Hotelería & Alojamiento'
  | 'Alimentación & Viandas'
  | 'Inscripciones & Aranceles'
  | 'Peajes & Combustible'
  | 'Médica & Farmacia';

export interface TripChecklist {
  autorizaciones: boolean;
  seguros: boolean;
  aptosMedicos: boolean;
  botiquin: boolean;
  indumentaria: boolean;
  vouchers: boolean;
  listaBuenaFe: boolean;
  viaticos: boolean;
}

export interface TripPassenger {
  id: string;
  fullName: string;
  dni: string;
  role: PassengerRole;
  category: string;
  roomNumber: string;
  seatNumber: string;
  emergencyPhone: string;
  medicalCleared: boolean;
  minorAuthSigned: boolean;
  kitPacked: boolean;
  contributionAmount: number;
  contributionPaid: boolean;
}

export interface TripItineraryItem {
  id: string;
  dayISO: string;
  timeStr: string;
  title: string;
  location: string;
  responsible: string;
  done: boolean;
}

export interface TripExpense {
  id: string;
  concept: string;
  category: TripExpenseCategory;
  amount: number;
  paid: boolean;
  dateISO: string;
}

export interface SportsTrip {
  id: string;
  code: string;
  title: string;
  destination: string;
  tripType: TripCategoryType;
  status: TripStatus;
  discipline: string;
  categoriesLabel: string;
  departureDateISO: string;
  returnDateISO: string;
  departurePoint: string;
  departureTime: string;
  transportCompany: string;
  vehicleInfo: string;
  driverName: string;
  hotelName: string;
  hotelAddress: string;
  mealPlan: string;
  coordinator: string;
  budgetCap: number;
  feePerAthlete: number;
  checklist: TripChecklist;
  passengers: TripPassenger[];
  itinerary: TripItineraryItem[];
  expenses: TripExpense[];
  notes: string;
  updatedAtISO: string;
}

export interface GirasStoreState {
  trips: SportsTrip[];
}

export const TRIP_STATUSES: TripStatus[] = [
  'Planificación',
  'Documentación Pendiente',
  'Lista para Partir',
  'En Tránsito / En Gira',
  'Finalizada',
  'Cancelada',
];

export const TRIP_TYPES: TripCategoryType[] = [
  'Torneo Nacional / Federal',
  'Gira Amistosa / Pretemporada',
  'Partido Oficial Visitante',
  'Concentración Cerrada',
];

export const PASSENGER_ROLES: PassengerRole[] = [
  'Deportista',
  'Director Técnico',
  'Preparador Físico',
  'Médico / Kine',
  'Delegado / Tutor',
  'Chofer / Logística',
];

export const TRIP_EXPENSE_CATEGORIES: TripExpenseCategory[] = [
  'Transporte & Micro',
  'Hotelería & Alojamiento',
  'Alimentación & Viandas',
  'Inscripciones & Aranceles',
  'Peajes & Combustible',
  'Médica & Farmacia',
];

export const CHECKLIST_LABELS: Array<{ key: keyof TripChecklist; label: string }> = [
  { key: 'autorizaciones', label: 'Autorizaciones de Menores' },
  { key: 'seguros', label: 'Póliza Seguro Viaje Vigente' },
  { key: 'aptosMedicos', label: 'Aptos Médicos Verificados' },
  { key: 'botiquin', label: 'Botiquín & DEA Portátil' },
  { key: 'indumentaria', label: 'Bolsos & Kits x2 (Tit/Alt)' },
  { key: 'vouchers', label: 'Vouchers Transporte & Hotel' },
  { key: 'listaBuenaFe', label: 'Lista de Buena Fe / Carnets' },
  { key: 'viaticos', label: 'Viáticos & Caja Chica' },
];

export function formatMoneyTrip(amount: number, currency = 'ARS$'): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${currency} ${safe.toLocaleString('es-AR')}`;
}

export function getTripChecklistProgress(chk: TripChecklist): { done: number; total: number; pct: number } {
  const vals = Object.values(chk);
  const total = vals.length;
  const done = vals.filter(Boolean).length;
  return {
    done,
    total,
    pct: total > 0 ? Math.round((done / total) * 100) : 0,
  };
}

export function getTripTotalExpenses(trip: SportsTrip): number {
  return trip.expenses.reduce((acc, e) => acc + Math.max(0, e.amount || 0), 0);
}

export function getTripCollectedContributions(trip: SportsTrip): number {
  return trip.passengers
    .filter((p) => p.contributionPaid)
    .reduce((acc, p) => acc + Math.max(0, p.contributionAmount || 0), 0);
}

export function buildSeedGirasStore(_institutionId: string, _coordinatorName: string): GirasStoreState {
  return { trips: [] };
}

export function exportTripManifestCSV(trip: SportsTrip, currency = 'ARS$'): void {
  const esc = (v: string | number | boolean) => `"${String(v).replace(/"/g, '""')}"`;
  const header = [
    'Gira',
    'Destino',
    'Pasajero',
    'DNI',
    'Rol',
    'Categoria',
    'Habitacion',
    'Butaca',
    'Tel Emergencia',
    'Apto Medico',
    'Autorizacion Menor',
    'Bolso/Kit',
    `Aporte (${currency})`,
    'Estado Aporte',
  ];
  const rows = trip.passengers.map((p) => [
    trip.title,
    trip.destination,
    p.fullName,
    p.dni,
    p.role,
    p.category,
    p.roomNumber,
    p.seatNumber,
    p.emergencyPhone,
    p.medicalCleared ? 'Vigente' : 'Pendiente',
    p.minorAuthSigned ? 'Firmada' : 'Pendiente',
    p.kitPacked ? 'OK' : 'Pendiente',
    p.contributionAmount,
    p.contributionPaid ? 'Pagado' : 'Pendiente',
  ]);
  const csv = [header, ...rows].map((r) => r.map(esc).join(',')).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sportpro_manifiesto_${trip.code.toLowerCase()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function formatTripWhatsAppBrief(trip: SportsTrip, currency = 'ARS$'): string {
  const chk = getTripChecklistProgress(trip.checklist);
  return [
    `*${trip.title}* (${trip.code})`,
    `Destino: ${trip.destination} · ${trip.departureDateISO} al ${trip.returnDateISO}`,
    `Salida: ${trip.departureTime} hs desde ${trip.departurePoint}`,
    `Transporte: ${trip.transportCompany} (${trip.vehicleInfo})`,
    `Alojamiento: ${trip.hotelName} · ${trip.mealPlan}`,
    `Delegación: ${trip.passengers.length} personas · Checklist pre-viaje: ${chk.done}/${chk.total} (${chk.pct}%)`,
    `Aporte sugerido: ${trip.feePerAthlete > 0 ? formatMoneyTrip(trip.feePerAthlete, currency) : 'Cubierto por Institución'}`,
  ].join('\n');
}
