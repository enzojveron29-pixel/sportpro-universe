import {
  type AthlonixOrgProfile,
  getDietaryAllergySafetyNotice,
  getOrgProfile,
} from '../data/athlonixOrgCatalog.ts';
import {
  type Ax02ClinicalTier,
  type Ax02RoleProfile,
  getAx02RoleProfile,
  isAx02ClinicalAuthorized,
} from '../data/athlonixRoleCatalog.ts';
import type {
  InstitutionMembershipRecord,
  SportProRole,
  UserProfile,
} from '../types/sportpro.ts';

export const CLINICAL_NON_DIAGNOSTIC_DISCLAIMER =
  'Protección Clínica ATHLONIX: los datos clínicos, kinésicos, nutricionales y psicológicos están restringidos a profesionales autorizados. Esta plataforma no genera diagnósticos médicos, tratamientos ni dietas terapéuticas automáticas.';

export interface AdaptiveOnboardingDraft {
  fullName: string;
  dni: string;
  email?: string;
  phone?: string;
  birthDateISO?: string;
  isMinorOverride?: boolean;
  role: SportProRole;
  ax02RoleCode?: string;
  roleLabel?: string;
  sedeId?: string;
  sedeName?: string;
  discipline: string;
  categoryName: string;
  guardianName?: string;
  guardianDni?: string;
  guardianPhone?: string;
  guardianEmail?: string;
  guardianRelation?: string;
  minorConsentAccepted?: boolean;
  clinicalPrivacyAck?: boolean;
  allergies?: string;
  allergySource?: string;
  dietaryValidatedBy?: string;
  professionalLicense?: string;
  expiresAtISO?: string;
  extraFields?: Record<string, string | boolean>;
}

export interface AdaptiveValidationResult {
  valid: boolean;
  isMinor: boolean;
  errors: string[];
  warnings: string[];
}

export function normalizeDniPure(raw?: string): string {
  return (raw || '').replace(/[^0-9A-Za-z]/g, '').trim().toUpperCase();
}

export function computeAgeFromIsoPure(birthDateISO?: string): number {
  if (!birthDateISO) return 24;
  const dt = new Date(birthDateISO);
  if (Number.isNaN(dt.getTime())) return 24;
  const today = new Date();
  let age = today.getFullYear() - dt.getFullYear();
  const m = today.getMonth() - dt.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dt.getDate())) {
    age--;
  }
  return age;
}

export function computeDedupeHashPure(dni?: string, email?: string, fullName?: string): string {
  const base = normalizeDniPure(dni) || (email || '').trim().toLowerCase() || (fullName || '').trim().toLowerCase();
  let h = 0x811c9dc5;
  for (let i = 0; i < base.length; i++) {
    h ^= base.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return `h_${(h >>> 0).toString(16).padStart(8, '0')}`;
}

export function computeDeterministicIdempotencyKeyPure(payload: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < payload.length; i++) {
    const ch = payload.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const partA = (h1 >>> 0).toString(16).padStart(8, '0');
  const partB = (h2 >>> 0).toString(16).padStart(8, '0');
  return `idem_${partA}${partB}`;
}

export function resolveMembershipForInstitutionPure(
  user: UserProfile | null,
  institutionId: string
): InstitutionMembershipRecord | null {
  if (!user) return null;
  if (user.memberships && user.memberships[institutionId]) {
    return user.memberships[institutionId];
  }
  if (user.role === 'Superadmin') {
    return {
      institutionId,
      userId: user.uid,
      role: 'Superadmin',
      roleLabel: 'Superadmin Global',
      status: 'active',
    };
  }
  return {
    institutionId,
    userId: user.uid,
    role: user.role,
    status: 'active',
  };
}

export function validateAdaptiveOnboardingPure(
  draft: AdaptiveOnboardingDraft,
  profile: AthlonixOrgProfile
): AdaptiveValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!draft.fullName || draft.fullName.trim().length < 2) {
    errors.push('Ingresá nombre y apellido completo (mínimo 2 caracteres).');
  }
  const cleanDni = normalizeDniPure(draft.dni);
  if (cleanDni.length < 5 || cleanDni.length > 24) {
    errors.push('Ingresá un DNI o documento válido (entre 5 y 24 caracteres).');
  }
  if (draft.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) {
    errors.push('El correo electrónico ingresado no tiene un formato válido.');
  }

  const isMinor =
    typeof draft.isMinorOverride === 'boolean'
      ? draft.isMinorOverride
      : draft.birthDateISO
      ? computeAgeFromIsoPure(draft.birthDateISO) < 18
      : profile.minorProtectionDefault === 'primary_minor_scope';

  if (isMinor) {
    if (!draft.guardianName || draft.guardianName.trim().length < 2) {
      errors.push('Para menores de edad es obligatorio registrar el nombre del responsable legal.');
    }
    if (!draft.guardianDni || normalizeDniPure(draft.guardianDni).length < 5) {
      errors.push('Para menores de edad es obligatorio ingresar el DNI del responsable legal.');
    }
    if (!draft.guardianPhone || draft.guardianPhone.trim().length < 6) {
      errors.push('Para menores de edad es obligatorio registrar un teléfono de contacto del responsable legal.');
    }
    if (!draft.minorConsentAccepted) {
      errors.push('Se requiere aceptación explícita del consentimiento digital del responsable legal.');
    }
  }

  const roleConfig =
    (draft.ax02RoleCode
      ? profile.adaptedRoles.find((r) => r.ax02Code === draft.ax02RoleCode)
      : undefined) || profile.adaptedRoles.find((r) => r.baseRole === draft.role);

  const ax02Role = draft.ax02RoleCode ? getAx02RoleProfile(draft.ax02RoleCode) : null;
  if (draft.ax02RoleCode && !ax02Role) {
    errors.push(`El rol institucional seleccionado no existe en el catálogo.`);
  }
  if (ax02Role && !ax02Role.compatibleSectors.includes(profile.sectorId)) {
    warnings.push(
      `El rol ${ax02Role.title} no es nativo del sector ${profile.sectorName}; revisá su alcance operativo.`
    );
  }

  const requiresLicense = Boolean(ax02Role?.requiresLicense || roleConfig?.requiresLicense);
  if (requiresLicense && !draft.professionalLicense?.trim()) {
    errors.push(
      `El rol "${ax02Role?.title || roleConfig?.displayLabel || draft.role}" requiere informar matrícula profesional habilitante.`
    );
  }

  if (ax02Role?.requiresExpiration) {
    if (!draft.expiresAtISO?.trim()) {
      errors.push(
        `El rol temporal "${ax02Role.title}" requiere una fecha de expiración obligatoria.`
      );
    } else {
      const exp = new Date(draft.expiresAtISO);
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      if (Number.isNaN(exp.getTime()) || exp.getTime() < todayStart.getTime()) {
        errors.push(`La fecha de expiración (${draft.expiresAtISO}) no es válida o ya venció.`);
      }
    }
  }

  if (
    ax02Role &&
    (ax02Role.clinicalAccessTier === 'wellness_non_clinical' &&
      draft.clinicalPrivacyAck === true &&
      draft.role === 'Usuario general')
  ) {
    warnings.push(
      `El rol ${ax02Role.title} tiene alcance no-clínico: no habilita historia clínica ni prescripción médica.`
    );
  }

  if (profile.clinicalScope === 'clinical_restricted' && draft.clinicalPrivacyAck === false) {
    errors.push('Debés confirmar la lectura del protocolo de confidencialidad clínica y no-diagnóstico.');
  }

  if (draft.allergies?.trim()) {
    if (!draft.allergySource?.trim()) {
      warnings.push('Especificá la fuente declarada para alergias o pautas alimentarias.');
    }
    if (!draft.dietaryValidatedBy?.trim()) {
      warnings.push('Pauta o alergia pendiente de validación por profesional de salud/nutrición.');
    }
  }

  if (profile.number === 97 && draft.extraFields?.obstetricClearanceDeclared?.toString().includes('Pendiente')) {
    warnings.push('Programa prenatal/posparto: requiere constancia obstétrica vigente antes de iniciar práctica.');
  }

  for (const field of profile.adaptiveFields) {
    if (field.required && field.type !== 'boolean') {
      if (
        (field.key === 'healthLicenseNumber' || field.key === 'nutritionLicense') &&
        !requiresLicense
      ) {
        continue;
      }
      const val =
        draft.extraFields?.[field.key] ??
        ((field.key === 'healthLicenseNumber' || field.key === 'nutritionLicense')
          ? draft.professionalLicense
          : undefined);
      if (!val || String(val).trim() === '') {
        errors.push(`Campo requerido por el perfil ${profile.title}: ${field.label}.`);
      }
    }
  }

  return {
    valid: errors.length === 0,
    isMinor,
    errors,
    warnings,
  };
}

export interface Ax02AssignmentEvaluationResult {
  valid: boolean;
  roleProfile: Ax02RoleProfile | null;
  orgProfileId: string;
  clinicalAccessTier: Ax02ClinicalTier;
  canViewClinicalDossier: boolean;
  canEditClinicalDossier: boolean;
  canApproveOnboarding: boolean;
  canApproveMinors: boolean;
  errors: string[];
  warnings: string[];
  disclaimer: string;
}

export function evaluateAx02RoleAssignmentPure(params: {
  ax02RoleCode: string;
  baseRole?: SportProRole;
  orgProfileId?: string;
  orgProfile?: AthlonixOrgProfile;
  sedeId?: string;
  disciplines?: string[];
  professionalLicense?: string;
  expiresAtISO?: string;
  isMinorSubject?: boolean;
  guardianApproved?: boolean;
  clinicalPrivacyAck?: boolean;
}): Ax02AssignmentEvaluationResult {
  const orgProfile = params.orgProfile || getOrgProfile(params.orgProfileId);
  const roleProfile = getAx02RoleProfile(params.ax02RoleCode);
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!roleProfile) {
    return {
      valid: false,
      roleProfile: null,
      orgProfileId: orgProfile.id,
      clinicalAccessTier: 'none',
      canViewClinicalDossier: false,
      canEditClinicalDossier: false,
      canApproveOnboarding: false,
      canApproveMinors: false,
      errors: [`El rol institucional seleccionado no existe en el catálogo maestro.`],
      warnings: [],
      disclaimer: CLINICAL_NON_DIAGNOSTIC_DISCLAIMER,
    };
  }

  if (!roleProfile.compatibleSectors.includes(orgProfile.sectorId)) {
    warnings.push(
      `El rol ${roleProfile.title} pertenece a otros sectores y se asigna en modo extendido sobre ${orgProfile.title}.`
    );
  }

  if (roleProfile.requiresLicense && !params.professionalLicense?.trim()) {
    errors.push(`Matrícula profesional obligatoria para ${roleProfile.title}.`);
  }

  if (
    roleProfile.clinicalAccessTier === 'clinical_restricted' &&
    params.clinicalPrivacyAck === false
  ) {
    errors.push('Se requiere aceptación explícita del protocolo de confidencialidad clínica.');
  }

  if (roleProfile.requiresExpiration) {
    if (!params.expiresAtISO?.trim()) {
      errors.push(`Fecha de expiración (expiresAtISO) obligatoria para ${roleProfile.code} (${roleProfile.title}).`);
    } else {
      const exp = new Date(params.expiresAtISO);
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      if (Number.isNaN(exp.getTime()) || exp.getTime() < todayStart.getTime()) {
        errors.push(`La vigencia temporal (${params.expiresAtISO}) está vencida o es inválida.`);
      }
    }
  }

  if (roleProfile.scopeLevel === 'branch' && !params.sedeId?.trim()) {
    warnings.push(`Se recomienda vincular una sede específica (${orgProfile.branchTerm}) para alcance branch.`);
  }

  if (params.isMinorSubject && !params.guardianApproved) {
    errors.push('Toda operación que involucra menores de edad requiere validación de responsable legal y consentimiento.');
  }

  const canEditClinicalDossier = isAx02ClinicalAuthorized(
    roleProfile.code,
    params.baseRole || roleProfile.baseRole
  );
  const canViewClinicalDossier =
    canEditClinicalDossier || roleProfile.clinicalAccessTier === 'derived_readonly';

  return {
    valid: errors.length === 0,
    roleProfile,
    orgProfileId: orgProfile.id,
    clinicalAccessTier: roleProfile.clinicalAccessTier,
    canViewClinicalDossier,
    canEditClinicalDossier,
    canApproveOnboarding: roleProfile.canApproveOnboarding,
    canApproveMinors: roleProfile.canApproveMinors,
    errors,
    warnings,
    disclaimer: CLINICAL_NON_DIAGNOSTIC_DISCLAIMER,
  };
}

export interface BulkRowParsed {
  rowIndex: number;
  fullName: string;
  dni: string;
  email: string;
  phone: string;
  birthDateISO: string;
  role: SportProRole;
  ax02RoleCode?: string;
  discipline: string;
  categoryName: string;
  sedeName?: string;
  isMinor: boolean;
  guardianName?: string;
  guardianDni?: string;
  guardianPhone?: string;
  minorConsentAccepted?: boolean;
  allergies?: string;
  allergySource?: string;
  professionalLicense?: string;
  expiresAtISO?: string;
  extraFields?: Record<string, string | boolean>;
}

export interface BulkPreviewRowResult {
  rowIndex: number;
  input: BulkRowParsed;
  status: 'create' | 'update_existing' | 'error';
  matchedPersonId?: string;
  errors: string[];
  warnings: string[];
  dedupeHash: string;
}

export interface BulkDryRunPreview {
  batchId: string;
  idempotencyKey: string;
  institutionId: string;
  orgProfileId: string;
  totalRows: number;
  validCreateCount: number;
  validUpdateCount: number;
  errorCount: number;
  rows: BulkPreviewRowResult[];
}

function splitDelimitedLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function buildBulkDryRunPreviewPure(params: {
  rawText: string;
  institutionId: string;
  orgProfileId: string;
  existingMatchers?: Array<{ id: string; fullName: string; dni?: string; email?: string; dedupeHash?: string }>;
}): BulkDryRunPreview {
  const profile = getOrgProfile(params.orgProfileId);
  const trimmed = params.rawText.trim();
  const parsedRows: BulkRowParsed[] = [];

  if (!trimmed) {
    return {
      batchId: `batch_empty`,
      idempotencyKey: computeDeterministicIdempotencyKeyPure(`${params.institutionId}:empty`),
      institutionId: params.institutionId,
      orgProfileId: profile.id,
      totalRows: 0,
      validCreateCount: 0,
      validUpdateCount: 0,
      errorCount: 0,
      rows: [],
    };
  }

  if (trimmed.startsWith('[')) {
    const arr = JSON.parse(trimmed) as Array<Record<string, unknown>>;
    arr.forEach((obj, idx) => {
      const birthISO = String(obj.birthDateISO || obj.birthDate || obj.fechaNacimiento || '1998-01-01');
      const minorRaw = obj.isMinor ?? obj.esMenor;
      const isMinor =
        typeof minorRaw === 'boolean'
          ? minorRaw
          : minorRaw === 'true' || minorRaw === 'si' || minorRaw === 'SI'
          ? true
          : computeAgeFromIsoPure(birthISO) < 18;
      const rawExtra =
        obj.extraFields && typeof obj.extraFields === 'object'
          ? { ...(obj.extraFields as Record<string, string | boolean>) }
          : {};
      if (obj.authorizedPickups) rawExtra.authorizedPickups = String(obj.authorizedPickups);
      if (obj.seasonTurn) rawExtra.seasonTurn = String(obj.seasonTurn);
      if (obj.professionalSpecialty) rawExtra.professionalSpecialty = String(obj.professionalSpecialty);
      if (obj.serviceModality) rawExtra.serviceModality = String(obj.serviceModality);
      const discipline = String(obj.discipline || obj.disciplina || profile.defaultDisciplinesOrServices[0] || 'General');
      if (profile.number === 100 && !rawExtra.professionalSpecialty && discipline) {
        rawExtra.professionalSpecialty = discipline;
      }
      const rawAx02 = obj.ax02RoleCode || obj.rolAx02 || obj.codigoRol;
      const ax02Prof = rawAx02 ? getAx02RoleProfile(String(rawAx02)) : null;
      parsedRows.push({
        rowIndex: idx + 1,
        fullName: String(obj.fullName || obj.nombre || ''),
        dni: String(obj.dni || obj.documento || ''),
        email: String(obj.email || ''),
        phone: String(obj.phone || obj.telefono || ''),
        birthDateISO: birthISO,
        role: (ax02Prof?.baseRole || String(obj.role || obj.rol || profile.adaptedRoles.at(-1)?.baseRole || 'Usuario general')) as SportProRole,
        ax02RoleCode: ax02Prof?.code || (rawAx02 ? String(rawAx02) : undefined),
        discipline,
        categoryName: String(obj.categoryName || obj.categoria || profile.defaultCategories[0] || 'General'),
        sedeName: obj.sedeName ? String(obj.sedeName) : undefined,
        isMinor,
        guardianName: obj.guardianName ? String(obj.guardianName) : undefined,
        guardianDni: obj.guardianDni ? String(obj.guardianDni) : undefined,
        guardianPhone: obj.guardianPhone ? String(obj.guardianPhone) : undefined,
        minorConsentAccepted:
          obj.minorConsentAccepted === true ||
          String(obj.minorConsentAccepted || '').toLowerCase() === 'si' ||
          String(obj.minorConsentAccepted || '').toLowerCase() === 'true',
        allergies: obj.allergies ? String(obj.allergies) : undefined,
        allergySource: obj.allergySource ? String(obj.allergySource) : undefined,
        professionalLicense: obj.professionalLicense ? String(obj.professionalLicense) : undefined,
        expiresAtISO: obj.expiresAtISO ? String(obj.expiresAtISO) : undefined,
        extraFields: Object.keys(rawExtra).length > 0 ? rawExtra : undefined,
      });
    });
  } else {
    const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
    const headerLine = lines[0];
    const delimiter = headerLine.includes(';') ? ';' : headerLine.includes('\t') ? '\t' : ',';
    const headers = splitDelimitedLine(headerLine, delimiter).map((h) => h.toLowerCase());
    const hasHeader = headers.some((h) => ['nombre', 'fullname', 'dni', 'email', 'rol', 'role'].includes(h));
    const dataLines = hasHeader ? lines.slice(1) : lines;

    const col = (cells: string[], aliases: string[], fallbackIdx: number) => {
      if (hasHeader) {
        const idx = headers.findIndex((h) => aliases.includes(h));
        if (idx >= 0) return cells[idx] ?? '';
      }
      return cells[fallbackIdx] ?? '';
    };

    dataLines.forEach((line, idx) => {
      const cells = splitDelimitedLine(line, delimiter);
      const birthISO = col(cells, ['fechanacimiento', 'birthdateiso', 'nacimiento'], 4) || '1998-01-01';
      const minorRaw = col(cells, ['esmenor', 'isminor'], 8).toLowerCase();
      const isMinor =
        minorRaw === 'si' || minorRaw === 'sí' || minorRaw === 'true' || minorRaw === '1'
          ? true
          : minorRaw === 'no' || minorRaw === 'false' || minorRaw === '0'
          ? false
          : computeAgeFromIsoPure(birthISO) < 18;
      const consentRaw = col(cells, ['consentimiento', 'minorconsentaccepted'], 12).toLowerCase();
      const discipline = col(cells, ['disciplina', 'servicio', 'discipline'], 6) || profile.defaultDisciplinesOrServices[0] || 'General';
      const extraFields: Record<string, string | boolean> = {};
      const pickups = col(cells, ['autorizados', 'authorizedpickups', 'retiros'], 16);
      if (pickups) extraFields.authorizedPickups = pickups;
      const seasonTurn = col(cells, ['temporada', 'turno', 'seasonturn', 'contingente'], 17);
      if (seasonTurn) extraFields.seasonTurn = seasonTurn;
      const specialty = col(cells, ['especialidad', 'professionalspecialty'], 18);
      if (specialty) extraFields.professionalSpecialty = specialty;
      else if (profile.number === 100 && discipline) extraFields.professionalSpecialty = discipline;
      const modality = col(cells, ['modalidad', 'servicemodality'], 19);
      if (modality) extraFields.serviceModality = modality;

      const rawAx02 = col(cells, ['rolax02', 'ax02rolecode', 'codigorol'], 21) || undefined;
      const ax02Prof = rawAx02 ? getAx02RoleProfile(rawAx02) : null;
      const fallbackBaseRole = (col(cells, ['rol', 'role'], 5) || profile.adaptedRoles.at(-1)?.baseRole || 'Usuario general') as SportProRole;

      parsedRows.push({
        rowIndex: idx + 1,
        fullName: col(cells, ['nombre', 'fullname', 'nombreapellido'], 0),
        dni: col(cells, ['dni', 'documento'], 1),
        email: col(cells, ['email', 'correo'], 2),
        phone: col(cells, ['telefono', 'phone'], 3),
        birthDateISO: birthISO,
        role: ax02Prof?.baseRole || fallbackBaseRole,
        ax02RoleCode: ax02Prof?.code || rawAx02,
        discipline,
        categoryName: col(cells, ['categoria', 'grupo', 'categoryname'], 7) || profile.defaultCategories[0] || 'General',
        isMinor,
        guardianName: col(cells, ['responsable', 'tutor', 'guardianname'], 9) || undefined,
        guardianDni: col(cells, ['dnitutor', 'dniresponsable', 'guardiandni'], 10) || undefined,
        guardianPhone: col(cells, ['telefonotutor', 'guardianphone'], 11) || undefined,
        minorConsentAccepted: consentRaw === 'si' || consentRaw === 'sí' || consentRaw === 'true' || consentRaw === '1',
        sedeName: col(cells, ['sede', 'sucursal', 'sedename'], 13) || undefined,
        allergies: col(cells, ['alergias', 'allergies'], 14) || undefined,
        allergySource: col(cells, ['fuentealergias', 'allergysource'], 15) || undefined,
        professionalLicense: col(cells, ['matricula', 'professionallicense'], 20) || undefined,
        expiresAtISO: col(cells, ['fechaexpiracion', 'expiresatiso', 'vencimiento'], 22) || undefined,
        extraFields: Object.keys(extraFields).length > 0 ? extraFields : undefined,
      });
    });
  }

  const seenBatchDnis = new Set<string>();
  const seenBatchEmails = new Set<string>();
  const matchers = params.existingMatchers || [];

  const rows: BulkPreviewRowResult[] = parsedRows.map((row) => {
    const validation = validateAdaptiveOnboardingPure(
      {
        fullName: row.fullName,
        dni: row.dni,
        email: row.email || undefined,
        phone: row.phone || undefined,
        birthDateISO: row.birthDateISO,
        isMinorOverride: row.isMinor,
        role: row.role,
        ax02RoleCode: row.ax02RoleCode,
        discipline: row.discipline,
        categoryName: row.categoryName,
        guardianName: row.guardianName,
        guardianDni: row.guardianDni,
        guardianPhone: row.guardianPhone,
        minorConsentAccepted: row.minorConsentAccepted,
        clinicalPrivacyAck: true,
        allergies: row.allergies,
        allergySource: row.allergySource,
        professionalLicense: row.professionalLicense,
        expiresAtISO: row.expiresAtISO,
        extraFields: row.extraFields,
      },
      profile
    );

    const errors = [...validation.errors];
    const warnings = [...validation.warnings];
    const cleanDni = normalizeDniPure(row.dni);
    const cleanEmail = row.email.trim().toLowerCase();

    if (cleanDni && seenBatchDnis.has(cleanDni)) {
      errors.push(`DNI duplicado dentro del mismo lote (${cleanDni}).`);
    }
    if (cleanDni) seenBatchDnis.add(cleanDni);

    if (cleanEmail && seenBatchEmails.has(cleanEmail)) {
      errors.push(`Email duplicado dentro del mismo lote (${cleanEmail}).`);
    }
    if (cleanEmail) seenBatchEmails.add(cleanEmail);

    const dedupeHash = computeDedupeHashPure(row.dni, row.email, row.fullName);
    const matched = matchers.find(
      (m) =>
        (cleanDni && normalizeDniPure(m.dni) === cleanDni) ||
        (cleanEmail && m.email && m.email.trim().toLowerCase() === cleanEmail) ||
        (m.dedupeHash && m.dedupeHash === dedupeHash)
    );

    if (matched) {
      warnings.push(`Coincide con registro existente (${matched.fullName}); se actualizará sin duplicar.`);
    }

    return {
      rowIndex: row.rowIndex,
      input: row,
      status: errors.length > 0 ? 'error' : matched ? 'update_existing' : 'create',
      matchedPersonId: matched?.id,
      errors,
      warnings,
      dedupeHash,
    };
  });

  const idempotencyKey = computeDeterministicIdempotencyKeyPure(
    `${params.institutionId}:${profile.id}:${parsedRows
      .map((r) => `${normalizeDniPure(r.dni)}|${r.fullName.trim().toLowerCase()}|${r.role}|${r.ax02RoleCode || ''}`)
      .join(';')}`
  );

  return {
    batchId: `batch_${idempotencyKey.replace('idem_', '')}`,
    idempotencyKey,
    institutionId: params.institutionId,
    orgProfileId: profile.id,
    totalRows: rows.length,
    validCreateCount: rows.filter((r) => r.status === 'create').length,
    validUpdateCount: rows.filter((r) => r.status === 'update_existing').length,
    errorCount: rows.filter((r) => r.status === 'error').length,
    rows,
  };
}

export { getDietaryAllergySafetyNotice };
