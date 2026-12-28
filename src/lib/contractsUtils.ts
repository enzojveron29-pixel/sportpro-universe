export type ContractType =
  | 'Profesional'
  | 'Formativo / Juvenil'
  | 'Préstamo / Cesión'
  | 'Cuerpo Técnico'
  | 'Convenio / Beca';

export type ContractStatus =
  | 'Vigente'
  | 'Por Vencer'
  | 'En Renovación'
  | 'Suspendido'
  | 'Finalizado';

export type TransferDirection =
  | 'Incorporación'
  | 'Préstamo Saliente'
  | 'Venta / Traspaso';

export type TransferStage =
  | 'Sondeo'
  | 'Oferta Enviada'
  | 'Negociación'
  | 'Revisión Médica'
  | 'Firma & Habilitación'
  | 'Descartado';

export type TransferPriority = 'Prioritaria' | 'Estratégica' | 'Oportunidad';

export type ContractCurrency = 'USD' | 'ARS' | 'EUR';

export interface ContractMilestone {
  id: string;
  title: string;
  condition: string;
  bonusAmount: number;
  currency: ContractCurrency;
  achieved: boolean;
  dueDateISO: string;
}

export interface ContractAddendum {
  id: string;
  dateISO: string;
  authorName: string;
  summary: string;
  type: 'Adenda' | 'Renovación' | 'Habilitación' | 'Observación Legal';
}

export interface ContractRecord {
  id: string;
  code: string;
  personName: string;
  dni: string;
  roleOrPosition: string;
  discipline: string;
  category: string;
  contractType: ContractType;
  status: ContractStatus;
  startDateISO: string;
  endDateISO: string;
  currency: ContractCurrency;
  monthlyCompensation: number;
  signingBonus: number;
  releaseClause: number;
  federationPassCode: string;
  agentName: string;
  agentPhone: string;
  autoRenewClause: boolean;
  medicalClearanceOk: boolean;
  legalSigned: boolean;
  notes: string;
  milestones: ContractMilestone[];
  history: ContractAddendum[];
}

export interface TransferOperation {
  id: string;
  code: string;
  playerName: string;
  position: string;
  birthYear: number;
  originClub: string;
  targetCategory: string;
  direction: TransferDirection;
  stage: TransferStage;
  priority: TransferPriority;
  currency: ContractCurrency;
  operationFee: number;
  salaryOfferMonthly: number;
  contractYears: number;
  windowName: string;
  deadlineISO: string;
  agentOrIntermediary: string;
  medicalPassed: boolean;
  tmsCleared: boolean;
  notes: string;
  updatedAtISO: string;
}

export interface ContractsStoreState {
  contracts: ContractRecord[];
  transfers: TransferOperation[];
  monthlyBudgetCapUsd: number;
}

export const CONTRACT_TYPES: ContractType[] = [
  'Profesional',
  'Formativo / Juvenil',
  'Préstamo / Cesión',
  'Cuerpo Técnico',
  'Convenio / Beca',
];

export const CONTRACT_STATUSES: ContractStatus[] = [
  'Vigente',
  'Por Vencer',
  'En Renovación',
  'Suspendido',
  'Finalizado',
];

export const TRANSFER_STAGES: TransferStage[] = [
  'Sondeo',
  'Oferta Enviada',
  'Negociación',
  'Revisión Médica',
  'Firma & Habilitación',
  'Descartado',
];

export const TRANSFER_DIRECTIONS: TransferDirection[] = [
  'Incorporación',
  'Préstamo Saliente',
  'Venta / Traspaso',
];

export const TRANSFER_PRIORITIES: TransferPriority[] = [
  'Prioritaria',
  'Estratégica',
  'Oportunidad',
];

const CURRENCY_TO_USD: Record<ContractCurrency, number> = {
  USD: 1,
  EUR: 1.08,
  ARS: 0.001,
};

export function toUsdEquivalent(amount: number, currency: ContractCurrency): number {
  return Math.round(amount * (CURRENCY_TO_USD[currency] ?? 1));
}

export function formatMoney(amount: number, currency: ContractCurrency): string {
  const prefix = currency === 'EUR' ? 'EUR ' : currency === 'ARS' ? 'ARS$ ' : 'USD ';
  return `${prefix}${Math.round(amount).toLocaleString('es-AR')}`;
}

export function daysUntilDate(dateISO: string): number {
  const target = new Date(`${dateISO}T12:00:00`).getTime();
  if (Number.isNaN(target)) return 999;
  const now = Date.now();
  return Math.ceil((target - now) / (1000 * 60 * 60 * 24));
}

export function computeExpiringRisk(
  c: ContractRecord
): 'Finalizado' | 'Vencido' | 'Crítico (≤30d)' | 'Alerta (≤90d)' | 'Seguro' {
  if (c.status === 'Finalizado') return 'Finalizado';
  const days = daysUntilDate(c.endDateISO);
  if (days < 0) return 'Vencido';
  if (days <= 30) return 'Crítico (≤30d)';
  if (days <= 90) return 'Alerta (≤90d)';
  return 'Seguro';
}

export function addMonthsToISO(baseISO: string, months: number): string {
  const parsed = new Date(`${baseISO}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    const fallback = new Date();
    fallback.setMonth(fallback.getMonth() + months);
    return fallback.toISOString().slice(0, 10);
  }
  parsed.setMonth(parsed.getMonth() + months);
  return parsed.toISOString().slice(0, 10);
}

export function buildSeedContractsStore(_institutionId: string): ContractsStoreState {
  return {
    contracts: [],
    transfers: [],
    monthlyBudgetCapUsd: 0,
  };
}

export function exportContractsCSV(contracts: ContractRecord[]): void {
  const headers = [
    'Codigo',
    'Persona',
    'DNI',
    'Posicion / Rol',
    'Disciplina',
    'Categoria',
    'Tipo Contrato',
    'Estado',
    'Inicio',
    'Vencimiento',
    'Moneda',
    'Compensacion Mensual',
    'Prima Firma',
    'Clausula Rescision',
    'Codigo Pase',
    'Representante',
  ];

  const rows = contracts.map((c) => [
    c.code,
    c.personName,
    c.dni,
    c.roleOrPosition,
    c.discipline,
    c.category,
    c.contractType,
    c.status,
    c.startDateISO,
    c.endDateISO,
    c.currency,
    String(c.monthlyCompensation),
    String(c.signingBonus),
    String(c.releaseClause),
    c.federationPassCode,
    c.agentName,
  ]);

  const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');

  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sportpro_contratos_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
