import {
  isActivityAssignableCoach,
  isActivityRegistrationApprover,
} from './roleCapabilityMatrix.ts';

export type MembershipDurationUnit = 'days' | 'months';

export interface MembershipPlanOption {
  id: string;
  name: string;
  durationUnit: MembershipDurationUnit;
  durationValue: number;
  durationLabel: string;
  priceArs: number;
  priceLabel: string;
  description: string;
  badge?: string;
}

export function formatArsPriceLabel(priceArs: number): string {
  const safe = Number.isFinite(priceArs) ? Math.max(0, Math.round(priceArs)) : 0;
  return `$${safe.toLocaleString('es-AR')} ARS`;
}

export const MEMBERSHIP_PLANS: MembershipPlanOption[] = [
  {
    id: 'plan_7d',
    name: 'Pase Semanal',
    durationUnit: 'days',
    durationValue: 7,
    durationLabel: '7 días',
    priceArs: 12000,
    priceLabel: '$12.000 ARS',
    description: 'Acceso completo durante 7 días corridos desde la aprobación.',
  },
  {
    id: 'plan_15d',
    name: 'Pase Quincenal',
    durationUnit: 'days',
    durationValue: 15,
    durationLabel: '15 días',
    priceArs: 22000,
    priceLabel: '$22.000 ARS',
    description: 'Ideal para estadías cortas o pruebas de 15 días.',
  },
  {
    id: 'plan_1m',
    name: 'Membresía Mensual',
    durationUnit: 'months',
    durationValue: 1,
    durationLabel: '1 mes',
    priceArs: 38000,
    priceLabel: '$38.000 ARS',
    description: 'Plan estándar mensual con renovación cada 30/31 días.',
    badge: 'Recomendado',
  },
  {
    id: 'plan_3m',
    name: 'Membresía Trimestral',
    durationUnit: 'months',
    durationValue: 3,
    durationLabel: '3 meses',
    priceArs: 102000,
    priceLabel: '$102.000 ARS',
    description: 'Cobertura continua de 3 meses con tarifa bonificada.',
  },
  {
    id: 'plan_6m',
    name: 'Membresía Semestral',
    durationUnit: 'months',
    durationValue: 6,
    durationLabel: '6 meses',
    priceArs: 190000,
    priceLabel: '$190.000 ARS',
    description: 'Medio año completo de acceso deportivo y administrativo.',
  },
  {
    id: 'plan_12m',
    name: 'Membresía Anual',
    durationUnit: 'months',
    durationValue: 12,
    durationLabel: '12 meses',
    priceArs: 350000,
    priceLabel: '$350.000 ARS',
    description: 'Temporada completa de 12 meses continuos desde el alta.',
    badge: 'Mejor valor',
  },
];

export interface MembershipPlanPriceOverride {
  id: string;
  priceArs?: number;
  name?: string;
  description?: string;
  badge?: string;
}

export function mergeMembershipPlanOverrides(
  overrides?: MembershipPlanPriceOverride[] | null
): MembershipPlanOption[] {
  const byId = new Map<string, MembershipPlanPriceOverride>();
  if (Array.isArray(overrides)) {
    for (const item of overrides) {
      if (item && typeof item.id === 'string') {
        byId.set(item.id, item);
      }
    }
  }
  return MEMBERSHIP_PLANS.map((base) => {
    const ov = byId.get(base.id);
    const nextPrice =
      ov && typeof ov.priceArs === 'number' && Number.isFinite(ov.priceArs) && ov.priceArs >= 0
        ? Math.round(ov.priceArs)
        : base.priceArs;
    return {
      ...base,
      ...(ov?.name?.trim() ? { name: ov.name.trim().slice(0, 80) } : {}),
      ...(ov?.description?.trim() ? { description: ov.description.trim().slice(0, 220) } : {}),
      priceArs: nextPrice,
      priceLabel: formatArsPriceLabel(nextPrice),
    };
  });
}

export function getMembershipPlanById(
  planId?: string | null,
  customPlans?: MembershipPlanOption[] | null
): MembershipPlanOption | undefined {
  if (!planId) return undefined;
  const source = Array.isArray(customPlans) && customPlans.length > 0 ? customPlans : MEMBERSHIP_PLANS;
  return source.find((p) => p.id === planId);
}

/**
 * Only Owners / Institution Owners ("Dueño", "Dueño de Gimnasio", "Propietario de institución")
 * are exempt from entering an existing institution code to create a new institution.
 * All other roles (including Administrador, Profesor, Entrenador, Atleta, Cliente, etc.)
 * MUST enter a valid institution code.
 */
export function isInstitutionOwnerRole(
  role?: string | null,
  ax02RoleCode?: string | null,
  roleLabel?: string | null
): boolean {
  const code = (ax02RoleCode || '').trim().toUpperCase();
  if (code === 'AX-02-001' || code === 'AX-02-002') return true;
  if (code) return false;
  if (role === 'Dueño de Gimnasio') return true;
  if (role === 'Presidente') return true;
  const label = (roleLabel || '').toLowerCase();
  return label.includes('dueño') || label.includes('propietario');
}

export function isProfessorCoachRole(
  role?: string | null,
  ax02RoleCode?: string | null
): boolean {
  return isActivityAssignableCoach(role, ax02RoleCode);
}

export { isActivityRegistrationApprover };

/**
 * Only active participants who train/study/attend classes under a coach/teacher
 * (Atleta/Deportista, Alumno, Cliente—unless social supporter AX-02-096) need to select
 * an assigned professor/coach during institution registration.
 * Staff, health professionals, legal tutors, vendors, volunteers, and observers do not.
 */
export function doesRoleRequireAssignedProfessor(
  role?: string | null,
  ax02RoleCode?: string | null,
  roleLabel?: string | null
): boolean {
  if (!role) return false;
  if (isInstitutionOwnerRole(role, ax02RoleCode, roleLabel)) return false;
  if (isProfessorCoachRole(role, ax02RoleCode)) return false;
  const code = (ax02RoleCode || '').trim().toUpperCase();
  const nonStudentAx02Codes = new Set([
    'AX-02-091', // Tutor legal
    'AX-02-092', // Adulto autorizado
    'AX-02-093', // Delegado de equipo
    'AX-02-095', // Voluntario
    'AX-02-096', // Socio colaborador
    'AX-02-097', // Proveedor externo
    'AX-02-098', // Profesional derivante
    'AX-02-099', // Observador autorizado
    'AX-02-100', // Usuario invitado temporal
  ]);
  if (code && nonStudentAx02Codes.has(code)) return false;
  return role === 'Atleta/Deportista' || role === 'Alumno' || role === 'Cliente';
}

/**
 * Computes exact expiration timestamp starting automatically when approved.
 * - For days: exact 24h increments from approval timestamp.
 * - For months: calendar-accurate month addition preserving time of day and clamping end-of-month.
 */
export function computeMembershipExpiryISO(
  approvedAtISO: string,
  durationUnit: MembershipDurationUnit,
  durationValue: number
): string {
  const base = new Date(approvedAtISO);
  if (Number.isNaN(base.getTime())) {
    throw new Error('Fecha de aprobación inválida.');
  }
  const safeValue = Math.max(1, Math.floor(durationValue));
  if (durationUnit === 'days') {
    return new Date(base.getTime() + safeValue * 24 * 60 * 60 * 1000).toISOString();
  }

  const target = new Date(base.getTime());
  const originalDay = target.getUTCDate();
  target.setUTCDate(1);
  target.setUTCMonth(target.getUTCMonth() + safeValue);
  const lastDayOfTargetMonth = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)
  ).getUTCDate();
  target.setUTCDate(Math.min(originalDay, lastDayOfTargetMonth));
  return target.toISOString();
}

export interface MembershipRemainingInfo {
  valid: boolean;
  expired: boolean;
  totalMs: number;
  days: number;
  hours: number;
  minutes: number;
  compactLabel: string;
  fullLabel: string;
  urgency: 'healthy' | 'warning' | 'critical' | 'expired';
}

export function formatMembershipRemaining(
  expiresAtISO?: string | null,
  nowMs: number = Date.now()
): MembershipRemainingInfo {
  if (!expiresAtISO) {
    return {
      valid: false,
      expired: false,
      totalMs: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      compactLabel: '',
      fullLabel: '',
      urgency: 'healthy',
    };
  }

  const expiryMs = new Date(expiresAtISO).getTime();
  if (!Number.isFinite(expiryMs)) {
    return {
      valid: false,
      expired: false,
      totalMs: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      compactLabel: '',
      fullLabel: '',
      urgency: 'healthy',
    };
  }

  const diffMs = expiryMs - nowMs;
  if (diffMs <= 0) {
    return {
      valid: true,
      expired: true,
      totalMs: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      compactLabel: '0d 0h · Vencida',
      fullLabel: 'Membresía vencida',
      urgency: 'expired',
    };
  }

  const totalHours = Math.floor(diffMs / (60 * 60 * 1000));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  const minutes = Math.floor((diffMs % (60 * 60 * 1000)) / (60 * 1000));

  const urgency: MembershipRemainingInfo['urgency'] =
    days <= 2 ? 'critical' : days <= 7 ? 'warning' : 'healthy';

  const compactLabel = `${days}d ${hours}h`;
  const fullLabel = `${days} ${days === 1 ? 'día' : 'días'} y ${hours} ${
    hours === 1 ? 'hora' : 'horas'
  } restantes`;

  return {
    valid: true,
    expired: false,
    totalMs: diffMs,
    days,
    hours,
    minutes,
    compactLabel,
    fullLabel,
    urgency,
  };
}

export function getReceiptKindFromMeta(
  mimeType?: string,
  fileName?: string
): 'image' | 'pdf' | 'word' | 'document' {
  const mime = (mimeType || '').toLowerCase();
  const name = (fileName || '').toLowerCase();
  if (mime.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|heic|heif)$/.test(name)) {
    return 'image';
  }
  if (mime === 'application/pdf' || name.endsWith('.pdf')) {
    return 'pdf';
  }
  if (
    mime === 'application/msword' ||
    mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    /\.(docx?|odt|rtf)$/.test(name)
  ) {
    return 'word';
  }
  return 'document';
}
