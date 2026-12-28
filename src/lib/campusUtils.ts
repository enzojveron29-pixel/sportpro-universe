import { addDaysToISO, toLocalDateISO } from './calendarUtils';

export type CampusKind =
  | 'Campus Intensivo'
  | 'Clínica Técnica'
  | 'Campus Pretemporada'
  | 'Campus Especialistas'
  | 'Stage Formativo'
  | 'Evaluación & Captación';

export type CampusStatus =
  | 'Planificación'
  | 'Inscripciones Abiertas'
  | 'Últimos Cupos'
  | 'Cupo Completo'
  | 'En Curso'
  | 'Finalizado'
  | 'Cancelado';

export type CampusModality =
  | 'Doble Turno (Jornada Completa)'
  | 'Media Jornada'
  | 'Concentración / Pensión Completa'
  | 'Híbrido Campo + VideoLab';

export type CampusFeeTier =
  | 'General'
  | 'Anticipado'
  | 'Socio Club'
  | 'Hermano / Familiar'
  | 'Becado';

export type CampusPaymentMethod =
  | 'Transferencia'
  | 'Efectivo'
  | 'Tarjeta / Link Pago'
  | 'Débito Automático';

export type CampusPaymentStatus =
  | 'Pagado'
  | 'Señado / Parcial'
  | 'Pendiente'
  | 'Becado 100%';

export type CampusSeatStatus = 'Confirmado' | 'Lista de Espera' | 'Baja';

export type KitSize = 'XS' | 'S' | 'M' | 'L' | 'XL';

export type CampusSessionArea =
  | 'Técnico-Táctico'
  | 'Preparación Física'
  | 'VideoLab & Análisis'
  | 'Evaluación & Métricas'
  | 'Nutrición & Charla'
  | 'Hidratación & Almuerzo';

export type CampusStaffRole =
  | 'Director de Campus'
  | 'Entrenador Principal'
  | 'Preparador Físico'
  | 'Entrenador Específico'
  | 'Médico / Kinesiólogo'
  | 'VideoLab & Acreditación';

export type CampusExpenseCategory =
  | 'Honorarios Staff'
  | 'Indumentaria & Kits'
  | 'Hidratación & Catering'
  | 'Alquiler / Sedes'
  | 'Material Deportivo'
  | 'Seguros & Médica';

export interface CampusRegistration {
  id: string;
  enrollmentCode: string;
  participantName: string;
  dni: string;
  category: string;
  guardianName: string;
  guardianPhone: string;
  tier: CampusFeeTier;
  promoCodeApplied?: string;
  appliedFee: number;
  discountPct: number;
  paidAmount: number;
  installmentsTotal: number;
  installmentsPaid: number;
  paymentMethod: CampusPaymentMethod;
  paymentStatus: CampusPaymentStatus;
  seatStatus: CampusSeatStatus;
  medicalCleared: boolean;
  waiverSigned: boolean;
  kitSize: KitSize;
  kitDelivered: boolean;
  checkedInDays: string[];
  technicalRating: number;
  coachFeedback: string;
  certificateIssued: boolean;
  createdAtISO: string;
}

export interface CampusSessionSlot {
  id: string;
  dayNumber: number;
  dateISO: string;
  timeRange: string;
  title: string;
  area: CampusSessionArea;
  zone: string;
  coachName: string;
  groupTag: string;
  completed: boolean;
}

export interface CampusStaffMember {
  id: string;
  name: string;
  role: CampusStaffRole;
  assignedGroup: string;
  feeAmount: number;
  feePaid: boolean;
  phone: string;
}

export interface CampusExpense {
  id: string;
  concept: string;
  category: CampusExpenseCategory;
  amount: number;
  paid: boolean;
  dateISO: string;
}

export interface CampusPromoRule {
  id: string;
  code: string;
  name: string;
  discountPct: number;
  fixedDiscount: number;
  condition: string;
  active: boolean;
  maxUses: number;
}

export interface CampusEdition {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  kind: CampusKind;
  status: CampusStatus;
  modality: CampusModality;
  discipline: string;
  targetCategories: string[];
  startDateISO: string;
  endDateISO: string;
  scheduleSummary: string;
  venue: string;
  coordinator: string;
  headCoach: string;
  capacity: number;
  waitlistLimit: number;
  feeBase: number;
  feeEarlyBird: number;
  earlyBirdDeadlineISO: string;
  feeMemberDiscountPct: number;
  feeSiblingDiscountPct: number;
  allowInstallments: boolean;
  maxInstallments: number;
  includesKit: boolean;
  includesLunch: boolean;
  includesVideoReport: boolean;
  includesMedicalInsurance: boolean;
  budgetCap: number;
  description: string;
  bannerImage?: string;
  registrations: CampusRegistration[];
  schedule: CampusSessionSlot[];
  staff: CampusStaffMember[];
  expenses: CampusExpense[];
  updatedAtISO: string;
}

export interface CampusStoreState {
  editions: CampusEdition[];
  promoRules: CampusPromoRule[];
}

export interface CampusBlueprint {
  id: string;
  title: string;
  kind: CampusKind;
  modality: CampusModality;
  durationDays: number;
  defaultCapacity: number;
  defaultFeeBase: number;
  defaultFeeEarlyBird: number;
  defaultBudgetCap: number;
  summary: string;
  includesKit: boolean;
  includesLunch: boolean;
  includesVideoReport: boolean;
  includesMedicalInsurance: boolean;
  staffRoles: CampusStaffRole[];
  sampleSlots: Array<{
    dayOffset: number;
    timeRange: string;
    title: string;
    area: CampusSessionArea;
    zone: string;
    groupTag: string;
  }>;
}

export const CAMPUS_KINDS: CampusKind[] = [
  'Campus Intensivo',
  'Clínica Técnica',
  'Campus Pretemporada',
  'Campus Especialistas',
  'Stage Formativo',
  'Evaluación & Captación',
];

export const CAMPUS_STATUSES: CampusStatus[] = [
  'Planificación',
  'Inscripciones Abiertas',
  'Últimos Cupos',
  'Cupo Completo',
  'En Curso',
  'Finalizado',
  'Cancelado',
];

export const CAMPUS_MODALITIES: CampusModality[] = [
  'Doble Turno (Jornada Completa)',
  'Media Jornada',
  'Concentración / Pensión Completa',
  'Híbrido Campo + VideoLab',
];

export const CAMPUS_FEE_TIERS: CampusFeeTier[] = [
  'General',
  'Anticipado',
  'Socio Club',
  'Hermano / Familiar',
  'Becado',
];

export const CAMPUS_PAYMENT_METHODS: CampusPaymentMethod[] = [
  'Transferencia',
  'Efectivo',
  'Tarjeta / Link Pago',
  'Débito Automático',
];

export const CAMPUS_KIT_SIZES: KitSize[] = ['XS', 'S', 'M', 'L', 'XL'];

export const CAMPUS_SESSION_AREAS: CampusSessionArea[] = [
  'Técnico-Táctico',
  'Preparación Física',
  'VideoLab & Análisis',
  'Evaluación & Métricas',
  'Nutrición & Charla',
  'Hidratación & Almuerzo',
];

export const CAMPUS_STAFF_ROLES: CampusStaffRole[] = [
  'Director de Campus',
  'Entrenador Principal',
  'Preparador Físico',
  'Entrenador Específico',
  'Médico / Kinesiólogo',
  'VideoLab & Acreditación',
];

export const CAMPUS_EXPENSE_CATEGORIES: CampusExpenseCategory[] = [
  'Honorarios Staff',
  'Indumentaria & Kits',
  'Hidratación & Catering',
  'Alquiler / Sedes',
  'Material Deportivo',
  'Seguros & Médica',
];

export const CAMPUS_BLUEPRINTS: CampusBlueprint[] = [
  {
    id: 'bp_campus_5d',
    title: 'Campus Pretemporada Intensivo (5 Días · Doble Turno)',
    kind: 'Campus Pretemporada',
    modality: 'Doble Turno (Jornada Completa)',
    durationDays: 5,
    defaultCapacity: 40,
    defaultFeeBase: 68000,
    defaultFeeEarlyBird: 56000,
    defaultBudgetCap: 950000,
    summary:
      'Bloque semanal completo con evaluaciones físicas iniciales, doble turno táctico, almuerzo deportivo, kit oficial e informe VideoLab.',
    includesKit: true,
    includesLunch: true,
    includesVideoReport: true,
    includesMedicalInsurance: true,
    staffRoles: [
      'Director de Campus',
      'Entrenador Principal',
      'Preparador Físico',
      'Médico / Kinesiólogo',
      'VideoLab & Acreditación',
    ],
    sampleSlots: [
      {
        dayOffset: 0,
        timeRange: '08:30 - 09:30',
        title: 'Acreditación QR, entrega de kit y control médico',
        area: 'Evaluación & Métricas',
        zone: 'Hall Central & Vestuarios',
        groupTag: 'Todos',
      },
      {
        dayOffset: 0,
        timeRange: '09:45 - 11:45',
        title: 'Batería física inicial y técnica analítica por estaciones',
        area: 'Preparación Física',
        zone: 'Campo Principal',
        groupTag: 'Grupos A / B',
      },
      {
        dayOffset: 0,
        timeRange: '12:30 - 14:00',
        title: 'Almuerzo deportivo y charla de hidratación',
        area: 'Hidratación & Almuerzo',
        zone: 'Comedor / SUM',
        groupTag: 'Todos',
      },
      {
        dayOffset: 0,
        timeRange: '14:30 - 16:45',
        title: 'Bloque táctico reducido y toma de clips VideoLab',
        area: 'Técnico-Táctico',
        zone: 'Cancha 1 y 2',
        groupTag: 'Por Categoría',
      },
      {
        dayOffset: 1,
        timeRange: '09:00 - 11:30',
        title: 'Velocidad de decisión, perfiles y duelo 1v1 / 2v2',
        area: 'Técnico-Táctico',
        zone: 'Campo Principal',
        groupTag: 'Grupos A / B',
      },
      {
        dayOffset: 1,
        timeRange: '15:00 - 17:00',
        title: 'Devolución audiovisual individual en sala táctica',
        area: 'VideoLab & Análisis',
        zone: 'Sala VideoLab',
        groupTag: 'Rotativo',
      },
    ],
  },
  {
    id: 'bp_clinica_especialistas',
    title: 'Clínica de Tecnificación & Especialistas (2 Días)',
    kind: 'Clínica Técnica',
    modality: 'Híbrido Campo + VideoLab',
    durationDays: 2,
    defaultCapacity: 24,
    defaultFeeBase: 36000,
    defaultFeeEarlyBird: 29500,
    defaultBudgetCap: 340000,
    summary:
      'Grupos reducidos por puesto o gesto específico con corrección biomecánica en vivo y reporte técnico descargable.',
    includesKit: true,
    includesLunch: false,
    includesVideoReport: true,
    includesMedicalInsurance: true,
    staffRoles: ['Entrenador Específico', 'Preparador Físico', 'VideoLab & Acreditación'],
    sampleSlots: [
      {
        dayOffset: 0,
        timeRange: '09:00 - 11:15',
        title: 'Diagnóstico técnico y filmación frontal/lateral',
        area: 'VideoLab & Análisis',
        zone: 'Estación Técnica 1',
        groupTag: 'Sub-grupos 6x',
      },
      {
        dayOffset: 0,
        timeRange: '11:30 - 13:00',
        title: 'Corrección de gesto bajo fatiga controlada',
        area: 'Técnico-Táctico',
        zone: 'Campo Auxiliar',
        groupTag: 'Todos',
      },
      {
        dayOffset: 1,
        timeRange: '09:30 - 12:30',
        title: 'Transferencia a situación real y entrega de certificados',
        area: 'Evaluación & Métricas',
        zone: 'Campo Principal',
        groupTag: 'Todos',
      },
    ],
  },
  {
    id: 'bp_stage_formativo',
    title: 'Campus Vacaciones Formativo (3 Días · Media Jornada)',
    kind: 'Stage Formativo',
    modality: 'Media Jornada',
    durationDays: 3,
    defaultCapacity: 50,
    defaultFeeBase: 42000,
    defaultFeeEarlyBird: 35000,
    defaultBudgetCap: 520000,
    summary:
      'Formato ágil de mañana para categorías formativas con juegos modificados, nutrición infanto-juvenil y torneo cierre.',
    includesKit: true,
    includesLunch: false,
    includesVideoReport: false,
    includesMedicalInsurance: true,
    staffRoles: ['Director de Campus', 'Entrenador Principal', 'Médico / Kinesiólogo'],
    sampleSlots: [
      {
        dayOffset: 0,
        timeRange: '09:00 - 10:45',
        title: 'Circuitos coordinativos y fundamentos técnicos',
        area: 'Preparación Física',
        zone: 'Cancha Sintética',
        groupTag: 'Sub-12 / Sub-14',
      },
      {
        dayOffset: 0,
        timeRange: '11:00 - 12:30',
        title: 'Taller lúdico de hábitos e hidratación',
        area: 'Nutrición & Charla',
        zone: 'SUM Club',
        groupTag: 'Todos',
      },
      {
        dayOffset: 2,
        timeRange: '10:30 - 12:45',
        title: 'Festival de cierre con familias y diplomas',
        area: 'Técnico-Táctico',
        zone: 'Estadio Central',
        groupTag: 'Todas las categorías',
      },
    ],
  },
  {
    id: 'bp_captacion',
    title: 'Campus de Evaluación & Captación Abierta (2 Días)',
    kind: 'Evaluación & Captación',
    modality: 'Media Jornada',
    durationDays: 2,
    defaultCapacity: 60,
    defaultFeeBase: 18000,
    defaultFeeEarlyBird: 14000,
    defaultBudgetCap: 260000,
    summary:
      'Jornadas de pruebas abiertas con dorsal numerado, planilla de scouting, partidos evaluativos y seguimiento de talentos.',
    includesKit: false,
    includesLunch: false,
    includesVideoReport: true,
    includesMedicalInsurance: true,
    staffRoles: ['Director de Campus', 'Entrenador Principal', 'Médico / Kinesiólogo', 'VideoLab & Acreditación'],
    sampleSlots: [
      {
        dayOffset: 0,
        timeRange: '14:00 - 15:00',
        title: 'Check-in QR, asignación de pechera y apto médico',
        area: 'Evaluación & Métricas',
        zone: 'Acceso Norte',
        groupTag: 'Aspirantes',
      },
      {
        dayOffset: 0,
        timeRange: '15:15 - 18:00',
        title: 'Partidos evaluativos 2x25 min con planilla de scouting',
        area: 'Técnico-Táctico',
        zone: 'Cancha Principal',
        groupTag: 'Por puesto',
      },
    ],
  },
];

export function createCampusCode(index: number): string {
  const year = new Date().getFullYear();
  return `CMP-${year}-${String(index).padStart(2, '0')}`;
}

export function createCampusRegCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `CREG-${num}`;
}

export function formatCurrencyAmount(amount: number, currency = 'ARS$'): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${currency} ${safe.toLocaleString('es-AR')}`;
}

export function getCampusDays(edition: CampusEdition): string[] {
  if (!edition.startDateISO) return [];
  const start = new Date(`${edition.startDateISO}T00:00:00`);
  const end = new Date(`${(edition.endDateISO || edition.startDateISO)}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return [edition.startDateISO];
  const diffDays = Math.max(0, Math.min(14, Math.round((end.getTime() - start.getTime()) / 86400000)));
  const out: string[] = [];
  for (let i = 0; i <= diffDays; i++) {
    out.push(addDaysToISO(edition.startDateISO, i));
  }
  return out;
}

export function getConfirmedRegistrations(edition: CampusEdition): CampusRegistration[] {
  return edition.registrations.filter((r) => r.seatStatus === 'Confirmado');
}

export function getWaitlistRegistrations(edition: CampusEdition): CampusRegistration[] {
  return edition.registrations.filter((r) => r.seatStatus === 'Lista de Espera');
}

export function getConfirmedCount(edition: CampusEdition): number {
  return getConfirmedRegistrations(edition).length;
}

export function getWaitlistCount(edition: CampusEdition): number {
  return getWaitlistRegistrations(edition).length;
}

export function getAvailableSeats(edition: CampusEdition): number {
  return Math.max(0, edition.capacity - getConfirmedCount(edition));
}

export function getOccupancyPct(edition: CampusEdition): number {
  if (edition.capacity <= 0) return 0;
  return Math.min(100, Math.round((getConfirmedCount(edition) / edition.capacity) * 100));
}

export function getCollectedRevenue(edition: CampusEdition): number {
  return edition.registrations
    .filter((r) => r.seatStatus !== 'Baja')
    .reduce((acc, r) => acc + Math.max(0, r.paidAmount || 0), 0);
}

export function getProjectedRevenue(edition: CampusEdition): number {
  return edition.registrations
    .filter((r) => r.seatStatus === 'Confirmado')
    .reduce((acc, r) => acc + Math.max(0, r.appliedFee || 0), 0);
}

export function getPendingReceivable(edition: CampusEdition): number {
  return edition.registrations
    .filter((r) => r.seatStatus === 'Confirmado')
    .reduce((acc, r) => acc + Math.max(0, (r.appliedFee || 0) - (r.paidAmount || 0)), 0);
}

export function getTotalExpenses(edition: CampusEdition): number {
  const op = edition.expenses.reduce((acc, e) => acc + Math.max(0, e.amount || 0), 0);
  const staff = edition.staff.reduce((acc, s) => acc + Math.max(0, s.feeAmount || 0), 0);
  return op + staff;
}

export function getPaidExpenses(edition: CampusEdition): number {
  const op = edition.expenses.filter((e) => e.paid).reduce((acc, e) => acc + Math.max(0, e.amount || 0), 0);
  const staff = edition.staff.filter((s) => s.feePaid).reduce((acc, s) => acc + Math.max(0, s.feeAmount || 0), 0);
  return op + staff;
}

export function getKitSizeTally(edition: CampusEdition): Record<KitSize, number> {
  const tally: Record<KitSize, number> = { XS: 0, S: 0, M: 0, L: 0, XL: 0 };
  for (const r of edition.registrations) {
    if (r.seatStatus === 'Confirmado') {
      tally[r.kitSize] = (tally[r.kitSize] || 0) + 1;
    }
  }
  return tally;
}

export function calculateFeeQuote(params: {
  edition: CampusEdition;
  tier: CampusFeeTier;
  promoRule?: CampusPromoRule | null;
  installments?: number;
}): {
  baseFee: number;
  discountPct: number;
  fixedDiscount: number;
  finalFee: number;
  installments: number;
  perInstallment: number;
} {
  const { edition, tier, promoRule } = params;
  const maxInst = edition.allowInstallments ? Math.max(1, edition.maxInstallments) : 1;
  const installments = Math.min(maxInst, Math.max(1, params.installments || 1));

  let baseFee = edition.feeBase;
  let discountPct = 0;

  if (tier === 'Anticipado') {
    baseFee = edition.feeEarlyBird > 0 ? edition.feeEarlyBird : edition.feeBase;
  } else if (tier === 'Socio Club') {
    discountPct = edition.feeMemberDiscountPct || 0;
  } else if (tier === 'Hermano / Familiar') {
    discountPct = edition.feeSiblingDiscountPct || 0;
  } else if (tier === 'Becado') {
    discountPct = 100;
  }

  let fixedDiscount = 0;
  if (promoRule && promoRule.active && tier !== 'Becado') {
    discountPct = Math.min(100, discountPct + (promoRule.discountPct || 0));
    fixedDiscount = promoRule.fixedDiscount || 0;
  }

  const afterPct = Math.round(baseFee * (1 - discountPct / 100));
  const finalFee = Math.max(0, afterPct - fixedDiscount);
  const perInstallment = installments > 0 ? Math.round(finalFee / installments) : finalFee;

  return {
    baseFee,
    discountPct,
    fixedDiscount,
    finalFee,
    installments,
    perInstallment,
  };
}

export function buildSeedCampusStore(
  _institutionId: string,
  _coordinatorDefault: string
): CampusStoreState {
  return { editions: [], promoRules: [] };
}

export function exportCampusDossierCSV(edition: CampusEdition, currency = 'ARS$'): void {
  const esc = (v: string | number | boolean) => `"${String(v).replace(/"/g, '""')}"`;
  const header = [
    'Campus',
    'Codigo',
    'Inscripto',
    'DNI',
    'Categoria',
    'Responsable',
    'Telefono',
    'Estado Cupo',
    'Tarifa / Tier',
    `Arancel Aplicado (${currency})`,
    `Pagado (${currency})`,
    'Estado Pago',
    'Cuotas',
    'Medio Pago',
    'Apto Medico',
    'Deslinde',
    'Talle Kit',
    'Kit Entregado',
    'Puntaje Tecnico',
    'Certificado',
  ];
  const rows = edition.registrations.map((r) => [
    edition.title,
    r.enrollmentCode,
    r.participantName,
    r.dni,
    r.category,
    r.guardianName,
    r.guardianPhone,
    r.seatStatus,
    r.tier,
    r.appliedFee,
    r.paidAmount,
    r.paymentStatus,
    `${r.installmentsPaid}/${r.installmentsTotal}`,
    r.paymentMethod,
    r.medicalCleared ? 'Si' : 'Pendiente',
    r.waiverSigned ? 'Firmado' : 'Pendiente',
    r.kitSize,
    r.kitDelivered ? 'Si' : 'No',
    r.technicalRating,
    r.certificateIssued ? 'Emitido' : 'Pendiente',
  ]);
  const csv = [header, ...rows].map((row) => row.map(esc).join(',')).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sportpro_campus_${edition.code.toLowerCase()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportAllCampusesCSV(editions: CampusEdition[], currency = 'ARS$'): void {
  const esc = (v: string | number | boolean) => `"${String(v).replace(/"/g, '""')}"`;
  const header = [
    'Codigo',
    'Titulo',
    'Tipo',
    'Estado',
    'Disciplina',
    'Modalidad',
    'Inicio',
    'Fin',
    'Sede',
    'Confirmados',
    'Cupo Max',
    'Lista Espera',
    `Arancel Base (${currency})`,
    `Recaudado (${currency})`,
    `Saldo Pendiente (${currency})`,
    `Egresos (${currency})`,
  ];
  const rows = editions.map((ed) => [
    ed.code,
    ed.title,
    ed.kind,
    ed.status,
    ed.discipline,
    ed.modality,
    ed.startDateISO,
    ed.endDateISO,
    ed.venue,
    getConfirmedCount(ed),
    ed.capacity,
    getWaitlistCount(ed),
    ed.feeBase,
    getCollectedRevenue(ed),
    getPendingReceivable(ed),
    getTotalExpenses(ed),
  ]);
  const csv = [header, ...rows].map((row) => row.map(esc).join(',')).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sportpro_campus_consolidado_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function formatCampusWhatsAppSummary(edition: CampusEdition, currency = 'ARS$'): string {
  const confirmed = getConfirmedCount(edition);
  const available = getAvailableSeats(edition);
  const waitlist = getWaitlistCount(edition);
  const lines = [
    `*${edition.title}* (${edition.code})`,
    `Fechas: ${edition.startDateISO} al ${edition.endDateISO} · ${edition.scheduleSummary}`,
    `Sede: ${edition.venue} · Disciplina: ${edition.discipline}`,
    `Cupos: ${confirmed}/${edition.capacity} confirmados (${available} disponibles · ${waitlist} en espera)`,
    `Arancel general: ${formatCurrencyAmount(edition.feeBase, currency)} · Anticipado: ${formatCurrencyAmount(edition.feeEarlyBird, currency)}`,
    `Beneficios: Socios -${edition.feeMemberDiscountPct}% · Hermanos -${edition.feeSiblingDiscountPct}%${edition.allowInstallments ? ` · Hasta ${edition.maxInstallments} cuotas` : ''}`,
    `Incluye: ${[
      edition.includesKit ? 'Kit oficial' : null,
      edition.includesLunch ? 'Almuerzo deportivo' : null,
      edition.includesVideoReport ? 'Informe VideoLab' : null,
      edition.includesMedicalInsurance ? 'Cobertura médica' : null,
    ]
      .filter(Boolean)
      .join(', ') || 'Actividades de campo'}`,
  ];
  return lines.join('\n');
}
