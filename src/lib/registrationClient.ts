import { getAuthBearerToken } from './firebase';
import type { Institution, InstitutionBranch, SportProRole } from '../types/sportpro';
import type { MembershipDurationUnit, MembershipPlanOption } from './membershipUtils';

export interface UploadedReceiptMeta {
  url: string;
  storedName?: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  kind: 'image' | 'pdf' | 'word' | 'document';
}

export interface ServerRegistrationItem {
  id: string;
  officialId: string;
  institutionId: string;
  institutionName?: string;
  joinCode?: string;
  institutionMode: 'join' | 'create';
  newInstitution?: Record<string, unknown>;
  fullName: string;
  username?: string;
  dni: string;
  email: string;
  firebaseUid?: string;
  phone: string;
  role: SportProRole;
  roleLabel?: string;
  ax02RoleCode?: string;
  sedeId?: string;
  sedeName?: string;
  disciplines: string[];
  assignedProfessorId?: string;
  assignedProfessorName?: string;
  birthDateISO?: string;
  isMinor: boolean;
  guardianName?: string;
  guardianPhone?: string;
  minorConsentAccepted?: boolean;
  allergies?: string;
  allergySource?: string;
  professionalLicense?: string;
  expiresAtISO?: string;
  membershipPlanId: string;
  membershipPlanName: string;
  membershipDurationUnit: MembershipDurationUnit;
  membershipDurationValue: number;
  membershipDurationLabel: string;
  membershipPriceLabel: string;
  receiptUrl: string;
  receiptName: string;
  receiptMimeType: string;
  receiptSizeBytes: number;
  receiptKind: 'image' | 'pdf' | 'word' | 'document';
  status: 'Pendiente' | 'En revisión' | 'Requiere corrección' | 'Aprobado' | 'Rechazado';
  reviewHistory?: Array<{ status: string; actor: string; at: string; note?: string }>;
  rejectionReason?: string;
  reviewedBy?: string;
  approvedAtISO: string | null;
  membershipExpiresAtISO: string | null;
  createdAtISO: string;
  updatedAtISO: string;
}

export interface InstitutionProfessorOption {
  id: string;
  officialId?: string;
  fullName: string;
  role: SportProRole;
  roleLabel?: string;
  disciplines: string[];
}

export interface InstitutionLookupResult {
  id: string;
  name: string;
  commercialName?: string;
  code: string;
  rubro: string;
  primaryColor: string;
  secondaryColor: string;
  crestInitials: string;
  plan: Institution['plan'];
  feeStatus: Institution['feeStatus'];
  currency: string;
  ownerId: string;
  orgProfileId?: string;
  sectorCode?: string;
  orgProfileTitle?: string;
  branches: InstitutionBranch[];
  enabledServices: string[];
  minorGuardianRequired?: boolean;
  clinicalPrivacyEnabled?: boolean;
  professors: InstitutionProfessorOption[];
  memberCount: number;
  professorCount: number;
}

export interface InstitutionMemberItem {
  id: string;
  officialId: string;
  institutionId: string;
  institutionName?: string;
  fullName: string;
  role: SportProRole;
  roleLabel?: string;
  ax02RoleCode?: string;
  sedeId?: string;
  sedeName?: string;
  disciplines: string[];
  assignedProfessorId?: string;
  assignedProfessorName?: string;
  isMinor?: boolean;
  membershipPlanId?: string;
  membershipPlanName?: string;
  membershipDurationLabel?: string;
  membershipPriceLabel?: string;
  approvedAtISO: string | null;
  membershipExpiresAtISO: string | null;
  status: 'Aprobado';
  email?: string;
  phone?: string;
  dni?: string;
}

export async function fetchMembershipPlans(): Promise<MembershipPlanOption[]> {
  const resp = await fetch('/api/membership-plans');
  if (!resp.ok) {
    throw new Error('No se pudieron cargar los planes de membresía.');
  }
  const data = (await resp.json().catch(() => ({}))) as { plans?: MembershipPlanOption[] };
  return Array.isArray(data.plans) ? data.plans : [];
}

export async function updateAdminMembershipPlans(
  plans: Array<{ id: string; priceArs: number; name?: string; description?: string }>
): Promise<MembershipPlanOption[]> {
  const token = await getAuthBearerToken();
  if (!token) {
    throw new Error('Sesión de Superadministrador requerida para editar precios.');
  }
  const resp = await fetch('/api/admin/membership-plans', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ plans }),
  });
  const data = (await resp.json().catch(() => ({}))) as {
    plans?: MembershipPlanOption[];
    error?: string;
  };
  if (!resp.ok || !Array.isArray(data.plans)) {
    throw new Error(data.error || 'No se pudieron actualizar los precios de membresía.');
  }
  return data.plans;
}

export async function fetchServerInstitutions(): Promise<InstitutionLookupResult[]> {
  const resp = await fetch('/api/institutions');
  if (!resp.ok) return [];
  const data = (await resp.json().catch(() => ({}))) as {
    institutions?: InstitutionLookupResult[];
  };
  return Array.isArray(data.institutions) ? data.institutions : [];
}

export async function lookupInstitutionByCode(code: string): Promise<InstitutionLookupResult> {
  const clean = code.trim().toUpperCase();
  const resp = await fetch(`/api/institutions/lookup?code=${encodeURIComponent(clean)}`);
  const data = (await resp.json().catch(() => ({}))) as {
    institution?: InstitutionLookupResult;
    error?: string;
  };
  if (!resp.ok || !data.institution) {
    throw new Error(data.error || `No encontramos una institución con el código "${clean}".`);
  }
  return data.institution;
}

export async function upsertServerInstitution(
  inst: Partial<Institution>
): Promise<InstitutionLookupResult> {
  const token = await getAuthBearerToken();
  if (!token) {
    throw new Error('Se requiere sesión autorizada para guardar instituciones.');
  }
  const resp = await fetch('/api/institutions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(inst),
  });
  const data = (await resp.json().catch(() => ({}))) as {
    institution?: InstitutionLookupResult;
    error?: string;
  };
  if (!resp.ok || !data.institution) {
    throw new Error(data.error || 'No se pudo guardar la institución.');
  }
  return data.institution;
}

export async function registerServerProfessor(
  institutionId: string,
  prof: {
    id?: string;
    officialId?: string;
    fullName: string;
    role: SportProRole;
    roleLabel?: string;
    disciplines: string[];
  }
): Promise<InstitutionProfessorOption[]> {
  const token = await getAuthBearerToken();
  if (!token) {
    throw new Error('Se requiere sesión autorizada para registrar profesores.');
  }
  const resp = await fetch(`/api/institutions/${encodeURIComponent(institutionId)}/professors`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(prof),
  });
  const data = (await resp.json().catch(() => ({}))) as {
    professors?: InstitutionProfessorOption[];
    error?: string;
  };
  if (!resp.ok || !Array.isArray(data.professors)) {
    throw new Error(data.error || 'No se pudo registrar el profesor.');
  }
  return data.professors;
}

export async function fetchInstitutionMembers(
  institutionId: string,
  professorId?: string
): Promise<{ members: InstitutionMemberItem[]; professors: InstitutionProfessorOption[] }> {
  const token = await getAuthBearerToken();
  if (!token || !institutionId) {
    return { members: [], professors: [] };
  }
  const qs = professorId ? `?professorId=${encodeURIComponent(professorId)}` : '';
  const resp = await fetch(`/api/institutions/${encodeURIComponent(institutionId)}/members${qs}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!resp.ok) {
    return { members: [], professors: [] };
  }
  const data = (await resp.json().catch(() => ({}))) as {
    members?: InstitutionMemberItem[];
    professors?: InstitutionProfessorOption[];
  };
  return {
    members: Array.isArray(data.members) ? data.members : [],
    professors: Array.isArray(data.professors) ? data.professors : [],
  };
}

export async function fetchAdminPlatformUsers(): Promise<ServerRegistrationItem[]> {
  const token = await getAuthBearerToken();
  if (!token) return [];
  const resp = await fetch('/api/admin/platform-users', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!resp.ok) return [];
  const data = (await resp.json().catch(() => ({}))) as {
    users?: ServerRegistrationItem[];
  };
  return Array.isArray(data.users) ? data.users : [];
}

export async function uploadRegistrationReceiptFile(
  file: File,
  institutionId: string
): Promise<UploadedReceiptMeta> {
  const health = await fetch('/api/health', { cache: 'no-store' });
  if (!health.ok) throw new Error('No se pudo conectar con el servidor de registros.');
  const cloud = (await health.json() as { database?: string }).database === 'supabase';
  const partSize = 2 * 1024 * 1024;
  const count = cloud ? Math.ceil(file.size / partSize) : 1;
  const uploadId = cloud ? crypto.randomUUID() : '';
  let data: UploadedReceiptMeta & { error?: string } = {} as UploadedReceiptMeta;
  for (let part = 0; part < count; part++) {
    const resp = await fetch('/api/registrations/receipt', {
      method: 'POST',
      headers: {
        'Content-Type': file.type || 'application/octet-stream',
        'X-Institution-Id': institutionId || 'pending_inst',
        'X-File-Name': encodeURIComponent(file.name),
        'X-Mime-Type': file.type || 'application/octet-stream',
        ...(cloud ? { 'X-Upload-Id': uploadId, 'X-File-Size': String(file.size),
          'X-Part-Index': String(part), 'X-Part-Count': String(count) } : {}),
      },
      body: cloud ? file.slice(part * partSize, (part + 1) * partSize) : file,
    });
    data = await resp.json().catch(() => ({})) as UploadedReceiptMeta & { error?: string };
    if (!resp.ok) throw new Error(data.error || 'No se pudo subir el comprobante de pago.');
  }
  if (!data.url) throw new Error('No se pudo confirmar el comprobante. Volvé a intentarlo.');
  return data;
}

export async function fetchServerRegistrations(
  institutionId?: string
): Promise<ServerRegistrationItem[]> {
  const token = await getAuthBearerToken();
  if (!token) return [];
  const qs = institutionId ? `?institutionId=${encodeURIComponent(institutionId)}` : '';
  const resp = await fetch(`/api/registrations${qs}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!resp.ok) {
    const error = await resp.json().catch(() => ({})) as { error?: string };
    throw new Error(error.error || 'No se pudieron sincronizar las solicitudes.');
  }
  const data = (await resp.json().catch(() => ({}))) as {
    registrations?: ServerRegistrationItem[];
  };
  return Array.isArray(data.registrations) ? data.registrations : [];
}

export async function reviewServerRegistration(
  registrationId: string,
  decision: 'Aprobado' | 'Rechazado' | 'En revisión' | 'Requiere corrección',
  note?: string
): Promise<ServerRegistrationItem> {
  const token = await getAuthBearerToken();
  if (!token) {
    throw new Error('Sesión de administrador requerida para aprobar o rechazar.');
  }
  const resp = await fetch(`/api/registrations/${encodeURIComponent(registrationId)}/review`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ decision, note }),
  });
  const data = (await resp.json().catch(() => ({}))) as {
    registration?: ServerRegistrationItem;
    error?: string;
  };
  if (!resp.ok || !data.registration) {
    throw new Error(data.error || 'No se pudo procesar la revisión de la solicitud.');
  }
  return data.registration;
}

export async function fetchAuthorizedReceiptBlobUrl(receiptUrl: string): Promise<string> {
  const token = await getAuthBearerToken();
  const resp = await fetch(receiptUrl, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!resp.ok) {
    const err = (await resp.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'No se pudo cargar el comprobante.');
  }
  const blob = await resp.blob();
  return URL.createObjectURL(blob);
}

export interface ServerAttendanceRecord {
  id: string;
  institutionId: string;
  institutionName?: string;
  institutionCode?: string;
  userId: string;
  officialId: string;
  fullName: string;
  dni?: string;
  email?: string;
  role: string;
  discipline: string;
  categoryName: string;
  professorId?: string;
  professorName?: string;
  sedeName?: string;
  turnSlot?: string;
  mark: 'P' | 'T';
  method: 'QR Pantalla TV' | 'QR Móvil' | 'Kiosko';
  notes?: string;
  dateISO: string;
  checkInTime: string;
  createdAtISO: string;
}

export interface ServerTvAttendanceItem {
  id: string;
  officialId: string;
  fullName: string;
  discipline: string;
  professorName?: string;
  turnSlot?: string;
  mark: 'P' | 'T';
  method: 'QR Pantalla TV' | 'QR Móvil' | 'Kiosko';
  dateISO: string;
  checkInTime: string;
  createdAtISO: string;
}

export interface AttendanceContextResponse {
  found: boolean;
  institution: InstitutionLookupResult;
}

export interface AttendanceCheckInPayload {
  institutionId?: string;
  institutionCode?: string;
  institutionName?: string;
  fullName?: string;
  dni?: string;
  discipline: string;
  categoryName?: string;
  professorId?: string;
  professorName?: string;
  sedeName?: string;
  turnSlot?: string;
  mark?: 'P' | 'T';
  method?: 'QR Pantalla TV' | 'QR Móvil' | 'Kiosko';
  notes?: string;
  dateISO?: string;
  checkInTime?: string;
}

export async function fetchAttendanceContext(
  institutionId?: string,
  code?: string
): Promise<AttendanceContextResponse> {
  const params = new URLSearchParams();
  if (institutionId) params.set('institutionId', institutionId);
  if (code) params.set('code', code);
  const qs = params.toString() ? `?${params.toString()}` : '';
  const resp = await fetch(`/api/attendance/context${qs}`);
  if (!resp.ok) {
    throw new Error('No se pudo cargar la información de la sede para registrar asistencia.');
  }
  return (await resp.json()) as AttendanceContextResponse;
}

export async function submitServerAttendanceCheckIn(
  payload: AttendanceCheckInPayload
): Promise<ServerAttendanceRecord> {
  const token = await getAuthBearerToken();
  if (!token) {
    throw new Error('Debés iniciar sesión primero para registrar tu asistencia.');
  }
  const resp = await fetch('/api/attendance/checkin', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const data = (await resp.json().catch(() => ({}))) as {
    record?: ServerAttendanceRecord;
    error?: string;
  };
  if (!resp.ok || !data.record) {
    throw new Error(data.error || 'No se pudo registrar la asistencia.');
  }
  return data.record;
}

export async function fetchServerAttendance(
  institutionId: string,
  opts?: { dateISO?: string; professorId?: string }
): Promise<ServerAttendanceRecord[]> {
  const token = await getAuthBearerToken();
  if (!token || !institutionId) return [];
  const params = new URLSearchParams({ institutionId });
  if (opts?.dateISO) params.set('dateISO', opts.dateISO);
  if (opts?.professorId) params.set('professorId', opts.professorId);
  const resp = await fetch(`/api/attendance?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!resp.ok) return [];
  const data = (await resp.json().catch(() => ({}))) as { records?: ServerAttendanceRecord[] };
  return Array.isArray(data.records) ? data.records : [];
}

export async function fetchTvAttendanceSummary(
  institutionId: string,
  dateISO?: string
): Promise<{ dateISO: string; todayCount: number; recent: ServerTvAttendanceItem[] }> {
  const token = await getAuthBearerToken();
  if (!token || !institutionId) {
    return { dateISO: dateISO || '', todayCount: 0, recent: [] };
  }
  const params = new URLSearchParams({ institutionId });
  if (dateISO) params.set('dateISO', dateISO);
  const resp = await fetch(`/api/attendance/tv-summary?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!resp.ok) {
    return { dateISO: dateISO || '', todayCount: 0, recent: [] };
  }
  const data = (await resp.json().catch(() => ({}))) as {
    dateISO?: string;
    todayCount?: number;
    recent?: ServerTvAttendanceItem[];
  };
  return {
    dateISO: data.dateISO || dateISO || '',
    todayCount: typeof data.todayCount === 'number' ? data.todayCount : 0,
    recent: Array.isArray(data.recent) ? data.recent : [],
  };
}

