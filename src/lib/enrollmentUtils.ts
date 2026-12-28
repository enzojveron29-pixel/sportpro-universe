import { setCloudLocalItem } from './cloudLocalWrite';
import { MediaAttachment } from './mediaUtils';

export type EnrollmentStatus =
  | 'Borrador'
  | 'Pendiente Documentación'
  | 'Revisión Médica'
  | 'Habilitado'
  | 'Becado / Bonificado';

export type MedicalClearanceStatus =
  | 'Vigente'
  | 'Provisorio 15 días'
  | 'Pendiente'
  | 'Observado';

export type BillingCycle = 'Mensual' | 'Trimestral' | 'Anual';

export type PaymentMethodOption =
  | 'Débito Automático'
  | 'Transferencia'
  | 'Mercado Pago / QR'
  | 'Efectivo / Caja';

export interface EnrollmentDocCheck {
  id: string;
  label: string;
  requiredForMinorOnly?: boolean;
  verified: boolean;
}

export interface EnrollmentPlanConfig {
  id: string;
  name: string;
  description: string;
  monthlyFee: number;
  enrollmentFee: number;
  defaultDiscountPct: number;
  includesMedicalInsurance: boolean;
}

export type EnrollmentTypeOption = 'Nueva inscripción' | 'Renovación';

export type AuthorizationDecision = 'Aceptada' | 'Rechazada' | 'Pendiente';

export interface EnrollmentCustomAuthorizationItem {
  id: string;
  label: string;
  decision: AuthorizationDecision;
  textSnapshot?: string;
}

export interface EnrollmentAuthorizations {
  privacyPolicy: AuthorizationDecision;
  dataProcessing: AuthorizationDecision;
  institutionalRegulation: AuthorizationDecision;
  participation: AuthorizationDecision;
  photoVideo: AuthorizationDecision;
  customAuthorizations?: EnrollmentCustomAuthorizationItem[];
  acceptedAtISO?: string;
  legalDocVersion?: string;
  legalDocumentTextSnapshot?: string;
}

export interface EnrollmentRecord {
  id: string;
  legajoCode: string;
  status: EnrollmentStatus;
  enrollmentType?: EnrollmentTypeOption;
  enrollmentDateISO?: string;
  emissionDateISO?: string;
  createdAtISO: string;
  updatedAtISO: string;
  syncedToRoster: boolean;
  smartQrCode: string;

  // 1. Personal & Sports
  fullName: string;
  dni: string;
  nationality?: string;
  birthDateISO: string;
  locality?: string;
  isMinor: boolean;
  gender: 'Masculino' | 'Femenino' | 'Otro';
  email: string;
  phone: string;
  address: string;
  discipline: string;
  category: string;
  team?: string;
  groupName?: string;
  coachName?: string;
  shift?: string;
  schedule?: string;
  activity?: string;
  startDateISO?: string;
  additionalInfo?: string;
  shirtSize: 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';
  previousClub?: string;

  // 2. Medical & Emergency
  bloodType: string;
  medicalInsurance: string;
  allergiesOrNotes: string;
  medicalClearanceStatus: MedicalClearanceStatus;
  medicalExpiryISO: string;
  emergencyContactName: string;
  emergencyContactPhone: string;

  // 3. Family / Tutor
  tutorName: string;
  tutorDni: string;
  tutorPhone: string;
  tutorEmail?: string;
  tutorAddress?: string;
  tutorAddressNumber?: string;
  tutorExtraContact?: string;
  tutorRelation: string;

  // 4. Plan, Billing & Administrative Tracking
  planId: string;
  planName: string;
  billingCycle: BillingCycle;
  baseFee: number;
  enrollmentFee: number;
  discountPercent: number;
  finalMonthlyFee: number;
  paymentMethod: PaymentMethodOption;
  firstPaymentStatus: 'Pagado' | 'Pendiente' | 'Exento / Beca';
  lastPaymentDateISO?: string;
  amountPaid?: number;
  nextDueDateISO?: string;
  adminNotes?: string;

  // 5. Docs, Authorizations, Media & Signatures
  docs: EnrollmentDocCheck[];
  authorizations?: EnrollmentAuthorizations;
  profileMedia?: MediaAttachment;
  mediaAttachments?: MediaAttachment[];
  jerseyNumber?: string;
  lockerCode?: string;
  kitDelivered?: boolean;
  signatureAccepted: boolean;
  signatureDataUrl?: string;
  tutorSignatureDataUrl?: string;
  institutionSignatureDataUrl?: string;
  signedByName?: string;
  signerDni?: string;
  institutionSignerName?: string;
  institutionSignerDni?: string;
  sedeName?: string;
  extraFields?: Record<string, string | boolean>;
  notes?: string;
  timeline?: { id: string; atISO: string; actor: string; note: string }[];
}

export interface PreRegistrationLead {
  id: string;
  fullName: string;
  dni: string;
  phone: string;
  birthDateISO: string;
  discipline: string;
  tutorName?: string;
  notes?: string;
  createdAtISO: string;
  status: 'Pendiente' | 'Convertido';
}

export interface EnrollmentStoreState {
  enrollments: EnrollmentRecord[];
  plans: EnrollmentPlanConfig[];
  preRegistrations?: PreRegistrationLead[];
}

export const ENROLLMENT_STATUSES: EnrollmentStatus[] = [
  'Borrador',
  'Pendiente Documentación',
  'Revisión Médica',
  'Habilitado',
  'Becado / Bonificado',
];

export const MEDICAL_CLEARANCE_OPTIONS: MedicalClearanceStatus[] = [
  'Vigente',
  'Provisorio 15 días',
  'Pendiente',
  'Observado',
];

export const ENROLLMENT_DISCIPLINES = [
  'Fútbol Formativo',
  'Fútbol Competitivo',
  'Smart Gym / Musculación',
  'CrossFit & Funcional',
  'Tenis / Pádel',
  'Natación & Aquagym',
  'Básquetbol',
  'Hockey sobre Césped',
  'Atletismo & Running',
];

export const ENROLLMENT_CATEGORIES = [
  'Infantil (Sub-10 / Sub-12)',
  'Cadetes (Sub-14 / Sub-16)',
  'Juveniles (Sub-18 / Sub-20)',
  'Mayores / Primera',
  'Femenino',
  'Socio Fitness / Recreativo',
];

export const BLOOD_TYPES = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'A confirmar'];

export function createDefaultDocsChecklist(isMinor: boolean): EnrollmentDocCheck[] {
  return [
    { id: 'doc_dni', label: 'DNI / Documento de Identidad (frente y dorso)', verified: false },
    { id: 'doc_med', label: 'Certificado de Apto Médico / Ergométrico', verified: false },
    { id: 'doc_reg', label: 'Reglamento Interno y Deslinde de Responsabilidad', verified: false },
    {
      id: 'doc_tut',
      label: 'Autorización de Padre/Tutor y Uso de Imagen (Menores)',
      requiredForMinorOnly: true,
      verified: !isMinor,
    },
    { id: 'doc_pay', label: 'Comprobante de Matrícula / Cuota Inicial', verified: false },
  ];
}

export function calculateAgeAtDateISO(birthDateISO: string, referenceDateISO?: string): number {
  if (!birthDateISO) return 18;
  const birth = new Date(birthDateISO);
  if (Number.isNaN(birth.getTime())) return 18;
  const ref = referenceDateISO ? new Date(referenceDateISO) : new Date();
  const safeRef = Number.isNaN(ref.getTime()) ? new Date() : ref;
  let age = safeRef.getFullYear() - birth.getFullYear();
  const m = safeRef.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && safeRef.getDate() < birth.getDate())) {
    age--;
  }
  return Math.max(0, age);
}

export function calculateAgeFromISO(birthDateISO: string): number {
  return calculateAgeAtDateISO(birthDateISO);
}

export function calculateEnrollmentTotals(
  baseFee: number,
  enrollmentFee: number,
  discountPercent: number,
  billingCycle: BillingCycle
): {
  discountAmount: number;
  finalMonthlyFee: number;
  cycleMultiplier: number;
  initialTotalDue: number;
} {
  const safeBase = Math.max(0, Number(baseFee) || 0);
  const safeEnroll = Math.max(0, Number(enrollmentFee) || 0);
  const safeDisc = Math.min(100, Math.max(0, Number(discountPercent) || 0));

  const discountAmount = Math.round((safeBase * safeDisc) / 100);
  const finalMonthlyFee = Math.max(0, safeBase - discountAmount);
  const cycleMultiplier = billingCycle === 'Anual' ? 12 : billingCycle === 'Trimestral' ? 3 : 1;
  const cycleDiscountFactor = billingCycle === 'Anual' ? 0.9 : billingCycle === 'Trimestral' ? 0.95 : 1;
  const periodSubtotal = Math.round(finalMonthlyFee * cycleMultiplier * cycleDiscountFactor);
  const initialTotalDue = periodSubtotal + safeEnroll;

  return {
    discountAmount,
    finalMonthlyFee,
    cycleMultiplier,
    initialTotalDue,
  };
}

export function getLegajoCompleteness(record: EnrollmentRecord): {
  percent: number;
  missingItems: string[];
} {
  const missingItems: string[] = [];
  let points = 0;
  const totalPoints = 6;

  if (record.fullName.trim() && record.dni.trim() && record.phone.trim()) {
    points++;
  } else {
    missingItems.push('Datos personales básicos');
  }

  if (record.medicalClearanceStatus === 'Vigente' || record.medicalClearanceStatus === 'Provisorio 15 días') {
    points++;
  } else {
    missingItems.push('Apto médico vigente o provisorio');
  }

  if (!record.isMinor || (record.tutorName.trim() && record.tutorPhone.trim())) {
    points++;
  } else {
    missingItems.push('Datos de Tutor / Responsable legal');
  }

  if (record.firstPaymentStatus === 'Pagado' || record.firstPaymentStatus === 'Exento / Beca') {
    points++;
  } else {
    missingItems.push('Pago inicial / Beca');
  }

  const relevantDocs = record.docs.filter((d) => !d.requiredForMinorOnly || record.isMinor);
  const verifiedDocs = relevantDocs.filter((d) => d.verified).length;
  if (relevantDocs.length > 0 && verifiedDocs === relevantDocs.length) {
    points++;
  } else {
    missingItems.push(`Documentación (${verifiedDocs}/${relevantDocs.length})`);
  }

  if (record.signatureAccepted) {
    points++;
  } else {
    missingItems.push('Firma de consentimiento');
  }

  return {
    percent: Math.round((points / totalPoints) * 100),
    missingItems,
  };
}

export function nextLegajoCode(existing: EnrollmentRecord[]): string {
  const year = new Date().getFullYear();
  let maxSeq = 140;
  existing.forEach((e) => {
    const match = e.legajoCode.match(/(\d+)$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxSeq) maxSeq = n;
    }
  });
  return `LEG-${year}-${String(maxSeq + 1).padStart(4, '0')}`;
}

export function exportEnrollmentsCSV(
  enrollments: EnrollmentRecord[],
  institutionName: string,
  currency: string
): void {
  const esc = (v: string | number | boolean | undefined) =>
    `"${String(v ?? '').replace(/"/g, '""')}"`;

  const rows: string[] = [
    ['Institución', institutionName, 'Exportado', new Date().toISOString().slice(0, 16).replace('T', ' ')].map(esc).join(','),
    '',
    [
      'Legajo',
      'Nombre Completo',
      'DNI',
      'Menor',
      'Disciplina',
      'Categoría',
      'Estado',
      'Apto Médico',
      'Plan',
      `Cuota Neta (${currency})`,
      'Pago Inicial',
      'Tutor',
      'Completitud (%)',
      'Carnet QR',
    ]
      .map(esc)
      .join(','),
  ];

  enrollments.forEach((r) => {
    const comp = getLegajoCompleteness(r);
    rows.push(
      [
        r.legajoCode,
        r.fullName,
        r.dni,
        r.isMinor ? 'Sí' : 'No',
        r.discipline,
        r.category,
        r.status,
        r.medicalClearanceStatus,
        r.planName,
        r.finalMonthlyFee,
        r.firstPaymentStatus,
        r.isMinor ? `${r.tutorName} (${r.tutorPhone})` : 'Titular',
        `${comp.percent}%`,
        r.smartQrCode,
      ]
        .map(esc)
        .join(',')
    );
  });

  const blob = new Blob([`\ufeff${rows.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `SportPro_Inscripciones_${institutionName.replace(/\s+/g, '_')}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildDefaultPlans(_institutionId: string): EnrollmentPlanConfig[] {
  return [];
}

export function buildSeedEnrollmentsState(_institutionId: string): EnrollmentStoreState {
  return { enrollments: [], plans: [], preRegistrations: [] };
}

export const ENROLLMENT_UPDATED_EVENT = 'sportpro-enrollment-updated';

export function getEnrollmentStorageKey(institutionId: string): string {
  return `sportpro_enrollment_v2_${institutionId}`;
}

export function loadEnrollmentStoreLocal(institutionId: string): EnrollmentStoreState {
  try {
    const raw = localStorage.getItem(getEnrollmentStorageKey(institutionId));
    if (!raw) return { enrollments: [], plans: [], preRegistrations: [] };
    const parsed = JSON.parse(raw) as Partial<EnrollmentStoreState>;
    if (parsed && Array.isArray(parsed.enrollments) && Array.isArray(parsed.plans)) {
      return {
        enrollments: parsed.enrollments,
        plans: parsed.plans,
        preRegistrations: Array.isArray(parsed.preRegistrations) ? parsed.preRegistrations : [],
      };
    }
  } catch {
    // Fallback to empty
  }
  return { enrollments: [], plans: [], preRegistrations: [] };
}

export function saveEnrollmentStoreLocal(institutionId: string, state: EnrollmentStoreState): void {
  try {
    setCloudLocalItem(getEnrollmentStorageKey(institutionId), JSON.stringify(state));
    window.dispatchEvent(
      new CustomEvent(ENROLLMENT_UPDATED_EVENT, {
        detail: { institutionId },
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}

