export type AuthorizationCategory =
  | 'Gira / Viaje Deportivo'
  | 'Partido / Torneo Oficial'
  | 'Autorización Médica / Emergencia'
  | 'Uso de Imagen Institucional'
  | 'Salida Anticipada / Traslado';

export type AuthorizationStatus = 'Pendiente de Firma' | 'Autorizado' | 'Observado';

export interface FamilyDependent {
  id: string;
  linkedModuleItemId?: string;
  fullName: string;
  dni: string;
  age: number;
  category: string;
  discipline: string;
  coachName: string;
  attendancePct: number;
  medicalStatus: 'Vigente' | 'Próximo a vencer' | 'Pendiente';
  medicalExpiryISO: string;
  nextActivity: string;
  monthlyFeeARS: number;
  siblingDiscountPct: number;
}

export interface FamilyPickupContact {
  id: string;
  fullName: string;
  dni: string;
  relation: string;
  phone: string;
  active: boolean;
  notes?: string;
  createdAtISO: string;
}

export interface FamilyAuthorization {
  id: string;
  title: string;
  category: AuthorizationCategory;
  dependentId: string;
  dependentName: string;
  eventDateISO: string;
  location: string;
  description: string;
  status: AuthorizationStatus;
  signedBy?: string;
  signedAtISO?: string;
  signatureDataUrl?: string;
  observationNote?: string;
  createdAtISO: string;
}

export interface AbsenceJustification {
  id: string;
  dependentId: string;
  dependentName: string;
  dateISO: string;
  reasonType: 'Certificado Médico' | 'Compromiso Escolar' | 'Viaje Familiar' | 'Otro';
  detail: string;
  status: 'Recibido' | 'Justificada';
  submittedBy: string;
  createdAtISO: string;
}

export interface FamilyFeeInvoice {
  id: string;
  periodLabel: string;
  dependentId: string;
  dependentName: string;
  concept: string;
  baseAmountARS: number;
  discountPct: number;
  finalAmountARS: number;
  dueDateISO: string;
  status: 'Pagada' | 'Pendiente' | 'En Verificación';
  paymentMethod?: string;
  paidAtISO?: string;
}

export interface FamilyCircular {
  id: string;
  title: string;
  audience: string;
  author: string;
  priority: 'Informativa' | 'Importante' | 'Urgente';
  body: string;
  acknowledgedBy: string[];
  createdAtISO: string;
}

export interface FamilyThreadMessage {
  id: string;
  senderName: string;
  senderRole: 'Familia / Tutor' | 'Cuerpo Técnico' | 'Administración' | 'Área Médica';
  dependentName: string;
  targetArea: 'Cuerpo Técnico' | 'Administración' | 'Área Médica';
  body: string;
  createdAtISO: string;
}

export interface FamilyGroupAccount {
  id: string;
  familyTitle: string;
  tutorName: string;
  tutorDni: string;
  tutorPhone: string;
  tutorEmail: string;
  dependents: FamilyDependent[];
  pickupContacts: FamilyPickupContact[];
}

export interface FamiliesPortalStoreState {
  families: FamilyGroupAccount[];
  authorizations: FamilyAuthorization[];
  justifications: AbsenceJustification[];
  invoices: FamilyFeeInvoice[];
  circulars: FamilyCircular[];
  messages: FamilyThreadMessage[];
}

export const AUTHORIZATION_CATEGORIES: AuthorizationCategory[] = [
  'Gira / Viaje Deportivo',
  'Partido / Torneo Oficial',
  'Autorización Médica / Emergencia',
  'Uso de Imagen Institucional',
  'Salida Anticipada / Traslado',
];

export function buildSeedFamiliesStore(
  _institutionId: string,
  _institutionName: string
): FamiliesPortalStoreState {
  return {
    families: [],
    authorizations: [],
    justifications: [],
    invoices: [],
    circulars: [],
    messages: [],
  };
}

export function exportFamiliesCSV(
  family: FamilyGroupAccount,
  invoices: FamilyFeeInvoice[],
  authorizations: FamilyAuthorization[],
  institutionName: string
): void {
  const header = ['Sección', 'Integrante', 'Detalle', 'Fecha', 'Estado', 'Monto ARS$'];
  const sanitize = (v: string | number | undefined) =>
    `"${String(v ?? '').replace(/"/g, '""')}"`;

  const rows: Array<Array<string | number>> = [];
  family.dependents.forEach((d) => {
    rows.push([
      'Grupo Familiar',
      d.fullName,
      `${d.discipline} · ${d.category} · Asist. ${d.attendancePct}%`,
      d.medicalExpiryISO,
      `Apto ${d.medicalStatus}`,
      d.monthlyFeeARS,
    ]);
  });
  invoices
    .filter((inv) => family.dependents.some((d) => d.id === inv.dependentId))
    .forEach((inv) => {
      rows.push([
        'Cuota / Arancel',
        inv.dependentName,
        `${inv.periodLabel} · ${inv.concept}`,
        inv.dueDateISO,
        inv.status,
        inv.finalAmountARS,
      ]);
    });
  authorizations
    .filter((a) => family.dependents.some((d) => d.id === a.dependentId))
    .forEach((a) => {
      rows.push([
        'Autorización',
        a.dependentName,
        `${a.category} · ${a.title}`,
        a.eventDateISO,
        a.status,
        '',
      ]);
    });

  const csv = [
    header.map(sanitize).join(','),
    ...rows.map((r) => r.map(sanitize).join(',')),
  ].join('\n');

  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `portal_familias_${family.familyTitle
    .toLowerCase()
    .replace(/\s+/g, '_')}_${institutionName.toLowerCase().replace(/\s+/g, '_')}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
