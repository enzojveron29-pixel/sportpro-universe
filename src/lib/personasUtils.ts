import { ModuleItem } from '../types/sportpro';

export type PersonProfileKind =
  | 'Deportista'
  | 'Socio Gym'
  | 'Cuerpo Técnico'
  | 'Staff Salud'
  | 'Directivo / Admin';

export type RosterSquadRole = 'Titular' | 'Alternativo' | 'Rotación' | 'En Observación' | 'Staff';

export type MedicalStatusBadge = 'Vigente' | 'Próximo a vencer' | 'Vencido' | 'Pendiente';

export type FeeComplianceStatus = 'Al día' | 'Próxima a vencer' | 'Vence hoy' | 'Pendiente' | 'Becado';

export interface PersonTimelineNote {
  id: string;
  author: string;
  area: 'Técnica' | 'Médica' | 'Administrativa' | 'General';
  text: string;
  createdAtISO: string;
}

export interface PersonExtendedProfile {
  personId: string;
  profileKind: PersonProfileKind;
  legajoCode: string;
  dni: string;
  birthDateISO: string;
  phone: string;
  email: string;
  positionOrSpecialty: string;
  jerseyNumber: string;
  dominantFootOrHand: 'Derecho' | 'Izquierdo' | 'Ambidiestro' | 'N/A';
  shirtSize: 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';
  lockerCode: string;
  squadRole: RosterSquadRole;
  availabilityPct: number;
  attendancePct: number;
  heightCm: number;
  weightKg: number;
  bloodType: string;
  medicalStatus: MedicalStatusBadge;
  medicalExpiryISO: string;
  allergies: string;
  feeStatus: FeeComplianceStatus;
  scholarshipPct: number;
  tutorName: string;
  tutorPhone: string;
  emergencyPhone: string;
  avatarUrl?: string;
  signatureDataUrl?: string;
  notes: PersonTimelineNote[];
  updatedAtISO: string;
}

export interface CallUpDraft {
  id: string;
  title: string;
  rivalOrEvent: string;
  dateISO: string;
  timeStr: string;
  meetingPoint: string;
  category: string;
  memberIds: string[];
  notes: string;
  createdAtISO: string;
}

export interface PersonasStoreState {
  profiles: Record<string, PersonExtendedProfile>;
  callUps: CallUpDraft[];
  customCategories: string[];
}

export const PERSON_PROFILE_KINDS: PersonProfileKind[] = [
  'Deportista',
  'Socio Gym',
  'Cuerpo Técnico',
  'Staff Salud',
  'Directivo / Admin',
];

export const PERSON_STATUS_OPTIONS = [
  'Habilitado',
  'Activo',
  'Rehabilitación',
  'Diferenciado',
  'Lesionado',
  'Suspendido',
] as const;

export const SQUAD_ROLES: RosterSquadRole[] = [
  'Titular',
  'Alternativo',
  'Rotación',
  'En Observación',
  'Staff',
];

export const DEFAULT_DISCIPLINES = [
  'Fútbol Primera / Sub-20',
  'Fútbol Femenino',
  'Fútbol Juvenil Sub-18',
  'Básquetbol',
  'Hockey sobre Césped',
  'Tenis & Pádel',
  'Smart Gym / Musculación',
  'Natación',
  'Staff & Cuerpo Técnico',
];

export function extractDniFromText(text?: string): string {
  if (!text) return '';
  const match = text.match(/DNI\s*([0-9.\-]{6,12})/i);
  return match ? match[1].replace(/\./g, '') : '';
}

export function extractLegajoFromText(text?: string, fallbackId?: string): string {
  if (text) {
    const match = text.match(/(USR-[A-Z0-9]+|LEG-[A-Z0-9-]+)/i);
    if (match) return match[1].toUpperCase();
  }
  const suffix = (fallbackId || '1000').slice(-4).toUpperCase();
  return `USR-${suffix}`;
}

export function computeAgeYears(birthDateISO: string): number {
  if (!birthDateISO) return 22;
  const dob = new Date(`${birthDateISO}T00:00:00`);
  if (Number.isNaN(dob.getTime())) return 22;
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const m = now.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) age -= 1;
  return Math.max(4, Math.min(90, age));
}

export function computeBmi(weightKg: number, heightCm: number): string {
  if (!weightKg || !heightCm || heightCm <= 0) return '—';
  const meters = heightCm / 100;
  return (weightKg / (meters * meters)).toFixed(1);
}

export function getMedicalExpiryEvaluation(expiryISO: string, currentBadge?: MedicalStatusBadge): {
  label: MedicalStatusBadge;
  daysRemaining: number | null;
} {
  if (currentBadge === 'Pendiente' && !expiryISO) {
    return { label: 'Pendiente', daysRemaining: null };
  }
  if (!expiryISO) {
    return { label: currentBadge || 'Pendiente', daysRemaining: null };
  }
  const target = new Date(`${expiryISO}T23:59:59`);
  if (Number.isNaN(target.getTime())) {
    return { label: currentBadge || 'Vigente', daysRemaining: null };
  }
  const diffDays = Math.ceil((target.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return { label: 'Vencido', daysRemaining: diffDays };
  if (diffDays <= 30) return { label: 'Próximo a vencer', daysRemaining: diffDays };
  return { label: 'Vigente', daysRemaining: diffDays };
}

export function buildDefaultProfileForItem(item: ModuleItem): PersonExtendedProfile {
  const nowISO = new Date().toISOString();
  const dni = extractDniFromText(item.subtitle);
  const legajoCode = extractLegajoFromText(item.subtitle, item.id);
  const parts = item.title.split('—').map((s) => s.trim());
  const posPart = parts[1]?.split('·')[0]?.trim() || '';

  const isRehab = /lesion|rehab|rtp|diferenciado/i.test(item.status);
  const isStaff = /dt|profesor|entrenador|nutricionista|fisioterapeuta|staff|coach/i.test(
    `${item.title} ${item.category || ''} ${item.subtitle || ''}`
  );
  const isGym = /gym|gimnasio|pase libre|socio/i.test(`${item.title} ${item.category || ''}`);

  return {
    personId: item.id,
    profileKind: isStaff ? 'Cuerpo Técnico' : isGym ? 'Socio Gym' : 'Deportista',
    legajoCode,
    dni,
    birthDateISO: '',
    phone: '',
    email: '',
    positionOrSpecialty: posPart,
    jerseyNumber: isStaff ? 'ST' : '',
    dominantFootOrHand: isStaff ? 'N/A' : 'Derecho',
    shirtSize: 'M',
    lockerCode: '',
    squadRole: isStaff ? 'Staff' : 'Titular',
    availabilityPct: isRehab ? 65 : 100,
    attendancePct: 0,
    heightCm: 0,
    weightKg: 0,
    bloodType: '',
    medicalStatus: item.subtitle?.toLowerCase().includes('venc') ? 'Próximo a vencer' : 'Pendiente',
    medicalExpiryISO: '',
    allergies: '',
    feeStatus: item.subtitle?.toLowerCase().includes('beca') ? 'Becado' : 'Pendiente',
    scholarshipPct: 0,
    tutorName: '',
    tutorPhone: '',
    emergencyPhone: '',
    notes: [],
    updatedAtISO: nowISO,
  };
}

export function buildSeedPersonasStore(_institutionId: string): PersonasStoreState {
  return {
    profiles: {},
    callUps: [],
    customCategories: [],
  };
}

export function exportPersonasCSV(
  rows: Array<{ item: ModuleItem; profile: PersonExtendedProfile }>,
  institutionName: string
): void {
  const header = [
    'Legajo',
    'Nombre Completo',
    'Tipo Perfil',
    'DNI',
    'Edad',
    'Categoría / Plantel',
    'Posición / Especialidad',
    'Dorsal',
    'Rol Plantel',
    'Estado Operativo',
    'Disponibilidad %',
    'Asistencia %',
    'Apto Médico',
    'Vencimiento Apto',
    'Estado Cuota',
    'Beca %',
    'Teléfono',
    'Tutor / Emergencia',
    'Métrica',
  ];

  const sanitize = (v: string | number | undefined) =>
    `"${String(v ?? '').replace(/"/g, '""')}"`;

  const lines = [
    header.map(sanitize).join(','),
    ...rows.map(({ item, profile }) =>
      [
        profile.legajoCode,
        item.title,
        profile.profileKind,
        profile.dni,
        computeAgeYears(profile.birthDateISO),
        item.category || 'Sin asignar',
        profile.positionOrSpecialty,
        profile.jerseyNumber,
        profile.squadRole,
        item.status,
        `${profile.availabilityPct}%`,
        `${profile.attendancePct}%`,
        profile.medicalStatus,
        profile.medicalExpiryISO,
        profile.feeStatus,
        `${profile.scholarshipPct}%`,
        profile.phone,
        profile.tutorName || profile.emergencyPhone,
        item.metricValue || '',
      ]
        .map(sanitize)
        .join(',')
    ),
  ];

  const blob = new Blob(['\uFEFF' + lines.join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `padron_personas_${institutionName.toLowerCase().replace(/\s+/g, '_')}_${new Date()
    .toISOString()
    .slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
