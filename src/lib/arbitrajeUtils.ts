import { addDaysToISO, toLocalDateISO } from './calendarUtils';

export type OfficialRole =
  | 'Árbitro Principal'
  | 'Árbitro Asistente 1'
  | 'Árbitro Asistente 2'
  | '4º Árbitro / Reserva'
  | 'Oficial de Mesa / Planillero'
  | 'Comisario Deportivo / VAR';

export type OfficialLicense =
  | 'Asociación Nacional'
  | 'Federación Regional'
  | 'Liga Local'
  | 'Oficial Interno Club';

export type DesignationStatus =
  | 'Programado'
  | 'Confirmado'
  | 'En Cancha'
  | 'Evaluado'
  | 'Liquidado'
  | 'Reemplazo';

export interface RefereeOfficial {
  id: string;
  code: string;
  fullName: string;
  dni: string;
  phone: string;
  primaryRole: OfficialRole;
  license: OfficialLicense;
  discipline: string;
  bankAlias: string;
  medicalValid: boolean;
  active: boolean;
  baseFee: number;
  matchesOfficiated: number;
  avgRating: number;
  notes: string;
}

export interface DesignationMember {
  id: string;
  officialId?: string;
  name: string;
  role: OfficialRole;
  confirmed: boolean;
  feeAmount: number;
  travelAllowance: number;
  paid: boolean;
}

export interface RefereeDesignation {
  id: string;
  code: string;
  matchTitle: string;
  competition: string;
  category: string;
  discipline: string;
  dateISO: string;
  timeStr: string;
  venue: string;
  status: DesignationStatus;
  crew: DesignationMember[];
  ratingTechnical: number;
  ratingDiscipline: number;
  ratingPunctuality: number;
  evaluationNotes: string;
  incidentReport: string;
  updatedAtISO: string;
}

export interface FeeTariffRule {
  id: string;
  categoryLabel: string;
  role: OfficialRole;
  baseFee: number;
  travelAllowance: number;
}

export interface ArbitrajeStoreState {
  officials: RefereeOfficial[];
  designations: RefereeDesignation[];
  tariffs: FeeTariffRule[];
}

export const OFFICIAL_ROLES: OfficialRole[] = [
  'Árbitro Principal',
  'Árbitro Asistente 1',
  'Árbitro Asistente 2',
  '4º Árbitro / Reserva',
  'Oficial de Mesa / Planillero',
  'Comisario Deportivo / VAR',
];

export const OFFICIAL_LICENSES: OfficialLicense[] = [
  'Asociación Nacional',
  'Federación Regional',
  'Liga Local',
  'Oficial Interno Club',
];

export const DESIGNATION_STATUSES: DesignationStatus[] = [
  'Programado',
  'Confirmado',
  'En Cancha',
  'Evaluado',
  'Liquidado',
  'Reemplazo',
];

export function formatMoneyARB(amount: number, currency = 'ARS$'): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${currency} ${safe.toLocaleString('es-AR')}`;
}

export function getDesignationTotalFee(des: RefereeDesignation): number {
  return des.crew.reduce(
    (acc, m) => acc + Math.max(0, m.feeAmount || 0) + Math.max(0, m.travelAllowance || 0),
    0
  );
}

export function getDesignationPaidFee(des: RefereeDesignation): number {
  return des.crew
    .filter((m) => m.paid)
    .reduce(
      (acc, m) => acc + Math.max(0, m.feeAmount || 0) + Math.max(0, m.travelAllowance || 0),
      0
    );
}

export function getDesignationAvgRating(des: RefereeDesignation): number {
  const avg = (des.ratingTechnical + des.ratingDiscipline + des.ratingPunctuality) / 3;
  return Math.round(avg * 10) / 10;
}

export function buildSeedArbitrajeStore(_institutionId: string): ArbitrajeStoreState {
  return { officials: [], designations: [], tariffs: [] };
}

export function exportArbitrajeCSV(designations: RefereeDesignation[], currency = 'ARS$'): void {
  const esc = (v: string | number | boolean) => `"${String(v).replace(/"/g, '""')}"`;
  const header = [
    'Codigo',
    'Partido',
    'Competencia',
    'Categoria',
    'Fecha',
    'Hora',
    'Sede',
    'Estado',
    'Terna / Oficial',
    'Rol',
    'Confirmado',
    `Honorario (${currency})`,
    `Viatico (${currency})`,
    'Liquidado',
    'Nota Promedio',
  ];
  const rows: Array<Array<string | number | boolean>> = [];
  for (const d of designations) {
    const avg = getDesignationAvgRating(d);
    if (d.crew.length === 0) {
      rows.push([d.code, d.matchTitle, d.competition, d.category, d.dateISO, d.timeStr, d.venue, d.status, 'Sin asignar', '-', false, 0, 0, false, avg]);
    } else {
      for (const m of d.crew) {
        rows.push([
          d.code,
          d.matchTitle,
          d.competition,
          d.category,
          d.dateISO,
          d.timeStr,
          d.venue,
          d.status,
          m.name,
          m.role,
          m.confirmed ? 'Si' : 'No',
          m.feeAmount,
          m.travelAllowance,
          m.paid ? 'Pagado' : 'Pendiente',
          avg,
        ]);
      }
    }
  }
  const csv = [header, ...rows].map((r) => r.map(esc).join(',')).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sportpro_arbitraje_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
