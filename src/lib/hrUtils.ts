export type StaffDepartment =
  | 'Cuerpo Técnico'
  | 'Salud & Ciencias'
  | 'Gimnasio & Sala'
  | 'Administración'
  | 'Infraestructura & Seguridad';

export type StaffContractType =
  | 'Relación de Dependencia'
  | 'Monotributo / Honorarios'
  | 'Por Hora Cátedra'
  | 'Ad Honorem';

export type StaffStatus = 'Activo' | 'En Licencia' | 'Guardia Activa' | 'Inactivo';

export interface StaffCertification {
  id: string;
  name: string;
  codeOrLicense: string;
  expiryISO: string;
  status: 'Vigente' | 'Por Vencer' | 'Vencida';
}

export interface StaffMemberRecord {
  id: string;
  legajoCode: string;
  fullName: string;
  dni: string;
  cuil: string;
  roleTitle: string;
  department: StaffDepartment;
  contractType: StaffContractType;
  status: StaffStatus;
  hourlyRateARS: number;
  fixedMonthlyARS: number;
  weeklyTargetHours: number;
  loggedHoursMonth: number;
  bankAlias: string;
  phone: string;
  email: string;
  hireDateISO: string;
  assignedCategories: string;
  certifications: StaffCertification[];
  signatureDataUrl?: string;
  updatedAtISO: string;
}

export interface PayrollLiquidationRecord {
  id: string;
  staffId: string;
  staffName: string;
  department: StaffDepartment;
  periodLabel: string;
  hoursWorked: number;
  baseAmountARS: number;
  bonusARS: number;
  deductionsARS: number;
  netAmountARS: number;
  status: 'Pendiente' | 'Aprobada' | 'Pagada';
  paymentRef?: string;
  signatureDataUrl?: string;
  notes?: string;
  createdAtISO: string;
}

export interface ShiftGuardRecord {
  id: string;
  staffId: string;
  staffName: string;
  backupStaffName: string;
  sector: string;
  dayLabel: string;
  dateISO: string;
  timeRange: string;
  shiftType: 'Entrenamiento / Campo' | 'Guardia Sala Gym' | 'Guardia Médica / DEA' | 'Evento / Partido' | 'Portería & Accesos';
  status: 'Programada' | 'En Curso' | 'Cubierta';
  notes?: string;
}

export interface LeaveRequestRecord {
  id: string;
  staffId: string;
  staffName: string;
  leaveType: 'Vacaciones' | 'Licencia Médica' | 'Capacitación / Congreso' | 'Franco Compensatorio' | 'Permiso Particular';
  startDateISO: string;
  endDateISO: string;
  replacementName: string;
  reason: string;
  status: 'Pendiente' | 'Aprobada' | 'Rechazada';
  createdAtISO: string;
}

export interface HRStoreState {
  staff: StaffMemberRecord[];
  payrolls: PayrollLiquidationRecord[];
  shifts: ShiftGuardRecord[];
  leaves: LeaveRequestRecord[];
}

export const STAFF_DEPARTMENTS: StaffDepartment[] = [
  'Cuerpo Técnico',
  'Salud & Ciencias',
  'Gimnasio & Sala',
  'Administración',
  'Infraestructura & Seguridad',
];

export const STAFF_CONTRACT_TYPES: StaffContractType[] = [
  'Relación de Dependencia',
  'Monotributo / Honorarios',
  'Por Hora Cátedra',
  'Ad Honorem',
];

export const STAFF_STATUSES: StaffStatus[] = [
  'Activo',
  'Guardia Activa',
  'En Licencia',
  'Inactivo',
];

export function evaluateCertExpiry(expiryISO: string): 'Vigente' | 'Por Vencer' | 'Vencida' {
  if (!expiryISO) return 'Vigente';
  const target = new Date(`${expiryISO}T23:59:59`);
  if (Number.isNaN(target.getTime())) return 'Vigente';
  const diffDays = Math.ceil((target.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return 'Vencida';
  if (diffDays <= 45) return 'Por Vencer';
  return 'Vigente';
}

export function buildSeedHRStore(_institutionId: string): HRStoreState {
  return {
    staff: [],
    payrolls: [],
    shifts: [],
    leaves: [],
  };
}

export function exportHrPayrollCSV(
  staff: StaffMemberRecord[],
  payrolls: PayrollLiquidationRecord[],
  institutionName: string
): void {
  const header = [
    'Tipo',
    'Legajo / ID',
    'Colaborador',
    'Departamento',
    'Periodo / Contrato',
    'Horas',
    'Neto ARS$',
    'Estado',
  ];
  const sanitize = (v: string | number | undefined) =>
    `"${String(v ?? '').replace(/"/g, '""')}"`;

  const rows: Array<Array<string | number>> = [
    ...staff.map((s) => [
      'Staff Activo',
      s.legajoCode,
      s.fullName,
      s.department,
      s.contractType,
      s.loggedHoursMonth,
      s.fixedMonthlyARS || s.hourlyRateARS * s.loggedHoursMonth,
      s.status,
    ]),
    ...payrolls.map((p) => [
      'Liquidación',
      p.id,
      p.staffName,
      p.department,
      p.periodLabel,
      p.hoursWorked,
      p.netAmountARS,
      p.status,
    ]),
  ];

  const csv = [
    header.map(sanitize).join(','),
    ...rows.map((r) => r.map(sanitize).join(',')),
  ].join('\n');

  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `rrhh_honorarios_${institutionName
    .toLowerCase()
    .replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
