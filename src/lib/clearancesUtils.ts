export type ClearanceStatus =
  | 'Habilitado'
  | 'Condicional / Observado'
  | 'Pendiente Documental'
  | 'Suspendido'
  | 'Vencido';

export type PassType =
  | 'Pase Definitivo Entrante'
  | 'Pase Definitivo Saliente'
  | 'Préstamo Interligas'
  | 'Pase Libre / Juvenil';

export type PassStage =
  | 'Solicitud Iniciada'
  | 'Libre Deuda Origen'
  | 'Validación Liga / Federación'
  | 'CTI / TMS Aprobado'
  | 'Habilitado en Lista';

export interface ClearanceRequirements {
  medicalOk: boolean;
  insuranceOk: boolean;
  idDocOk: boolean;
  federationCardOk: boolean;
  debtFreeOk: boolean;
}

export interface ClearanceLogEntry {
  id: string;
  dateISO: string;
  authorName: string;
  summary: string;
}

export interface ClearanceRecord {
  id: string;
  code: string;
  personName: string;
  dni: string;
  discipline: string;
  category: string;
  licenseNumber: string;
  status: ClearanceStatus;
  licenseExpiryISO: string;
  medicalExpiryISO: string;
  insuranceExpiryISO: string;
  shirtNumber?: number;
  notes: string;
  requirements: ClearanceRequirements;
  logs: ClearanceLogEntry[];
}

export interface InterClubPassRecord {
  id: string;
  code: string;
  playerName: string;
  birthYear: number;
  discipline: string;
  category: string;
  passType: PassType;
  stage: PassStage;
  originClub: string;
  destinationClub: string;
  federationRef: string;
  feeAmountUsd: number;
  deadlineISO: string;
  debtFreeCleared: boolean;
  medicalAttached: boolean;
  consentSigned: boolean;
  notes: string;
  updatedAtISO: string;
}

export interface ClearancesStoreState {
  clearances: ClearanceRecord[];
  passes: InterClubPassRecord[];
}

export const CLEARANCE_STATUSES: ClearanceStatus[] = [
  'Habilitado',
  'Condicional / Observado',
  'Pendiente Documental',
  'Suspendido',
  'Vencido',
];

export const PASS_TYPES: PassType[] = [
  'Pase Definitivo Entrante',
  'Pase Definitivo Saliente',
  'Préstamo Interligas',
  'Pase Libre / Juvenil',
];

export const PASS_STAGES: PassStage[] = [
  'Solicitud Iniciada',
  'Libre Deuda Origen',
  'Validación Liga / Federación',
  'CTI / TMS Aprobado',
  'Habilitado en Lista',
];

export function countRequirementsMet(req: ClearanceRequirements): number {
  return [
    req.medicalOk,
    req.insuranceOk,
    req.idDocOk,
    req.federationCardOk,
    req.debtFreeOk,
  ].filter(Boolean).length;
}

export function getMissingRequirements(req: ClearanceRequirements): string[] {
  const missing: string[] = [];
  if (!req.medicalOk) missing.push('Apto Médico');
  if (!req.insuranceOk) missing.push('Seguro Deportivo');
  if (!req.idDocOk) missing.push('DNI / Autorización');
  if (!req.federationCardOk) missing.push('Carnet Liga');
  if (!req.debtFreeOk) missing.push('Libre Deuda');
  return missing;
}

export function daysUntilClearanceDate(dateISO: string): number {
  const ts = new Date(`${dateISO}T12:00:00`).getTime();
  if (Number.isNaN(ts)) return 999;
  return Math.ceil((ts - Date.now()) / (1000 * 60 * 60 * 24));
}

export function addOneYearISO(baseISO: string): string {
  const d = new Date(`${baseISO}T12:00:00`);
  if (Number.isNaN(d.getTime())) {
    const fallback = new Date();
    fallback.setFullYear(fallback.getFullYear() + 1);
    return fallback.toISOString().slice(0, 10);
  }
  d.setFullYear(d.getFullYear() + 1);
  return d.toISOString().slice(0, 10);
}

function offsetDaysISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function buildSeedClearancesStore(_institutionId: string): ClearancesStoreState {
  return { clearances: [], passes: [] };
}

export function exportClearancesCSV(clearances: ClearanceRecord[]): void {
  const headers = [
    'Codigo',
    'Deportista',
    'DNI',
    'Disciplina',
    'Categoria',
    'Carnet / Licencia',
    'Estado',
    'Vencimiento Carnet',
    'Vencimiento Medico',
    'Vencimiento Seguro',
    'Requisitos Cumplidos',
    'Faltantes',
  ];

  const rows = clearances.map((c) => [
    c.code,
    c.personName,
    c.dni,
    c.discipline,
    c.category,
    c.licenseNumber,
    c.status,
    c.licenseExpiryISO,
    c.medicalExpiryISO,
    c.insuranceExpiryISO,
    `${countRequirementsMet(c.requirements)}/5`,
    getMissingRequirements(c.requirements).join(' | ') || 'Completo',
  ]);

  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');

  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sportpro_habilitaciones_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
