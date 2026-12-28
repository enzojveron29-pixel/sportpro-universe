import { getDietaryAllergySafetyNotice } from '../data/athlonixOrgCatalog.ts';
import {
  getAx02RoleProfile,
  isAx02ClinicalAuthorized,
} from '../data/athlonixRoleCatalog.ts';
import {
  ATHLONIX_STAGE3_CAPABILITIES,
  type Ax03CapabilityProfile,
  type Ax03CategoryId,
  type Ax03ClinicalRestrictionMode,
  type Ax03PrivacyTier,
  getStage3Capability,
} from '../data/athlonixStage3Catalog.ts';
import type { SportProRole } from '../types/sportpro.ts';
import {
  CLINICAL_NON_DIAGNOSTIC_DISCLAIMER,
  computeDeterministicIdempotencyKeyPure,
} from './athlonixValidation.ts';

export interface Stage3HistoryEntry {
  id: string;
  atISO: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  action: string;
  fromStatus?: string;
  toStatus?: string;
  note?: string;
}

export interface Stage3Record {
  id: string;
  institutionId: string;
  ax03Code: string; // 'AX-03-001' .. 'AX-03-100'
  categoryId: Ax03CategoryId;
  title: string;
  status: string;
  privacyTier: Ax03PrivacyTier;
  clinicalRestrictionMode: Ax03ClinicalRestrictionMode;
  sedeId?: string;
  sedeName?: string;
  discipline?: string;
  categoryIdRef?: string;
  categoryName?: string;
  personId?: string;
  personName?: string;
  linkedUserId?: string;
  guardianUids: string[];
  isMinorSubject: boolean;
  guardianConsentVerified: boolean;
  coordinatorApproved: boolean;
  matchId?: string;
  sessionId?: string;
  responsibleUid: string;
  responsibleName: string;
  responsibleRole: string;
  ownerUid: string;
  payload: Record<string, string | number | boolean>;
  clinicalPrivateEvaluation?: string;
  functionalRestrictionsSummary?: string;
  allergySource?: string;
  dietaryValidatedByProfessional?: boolean;
  safetyNotice?: string;
  idempotencyKey?: string;
  isDevSeed?: boolean;
  history: Stage3HistoryEntry[];
  createdAtISO: string;
  updatedAtISO: string;
}

export interface Stage3AccessCheckResult {
  allowed: boolean;
  reason?: string;
  redactedClinical: boolean;
  canEditClinical: boolean;
}

export interface Stage3ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  safetyNotice?: string;
}

export interface Stage3BatchRowInput {
  title: string;
  personId?: string;
  personName?: string;
  linkedUserId?: string;
  categoryName?: string;
  isMinorSubject?: boolean;
  guardianConsentVerified?: boolean;
  coordinatorApproved?: boolean;
  payload: Record<string, string | number | boolean>;
}

export interface Stage3BatchPreviewRow {
  rowNumber: number;
  title: string;
  personName?: string;
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export interface Stage3BatchPreviewResult {
  ax03Code: string;
  institutionId: string;
  idempotencyKey: string;
  totalRows: number;
  validRows: number;
  errorRows: number;
  rows: Stage3BatchPreviewRow[];
}

const LEADERSHIP_ROLES: SportProRole[] = ['Superadmin', 'Presidente', 'Administrador', 'Dueño de Gimnasio'];
const COACH_ROLES: SportProRole[] = ['Director Técnico (DT)', 'Entrenador', 'Profesor', 'Preparador Físico'];
const HEALTH_BASE_ROLES: SportProRole[] = ['Fisioterapeuta', 'Nutricionista'];

export function isHealthClinicalViewerPure(
  baseRole: SportProRole,
  ax02RoleCode?: string
): boolean {
  if (ax02RoleCode) {
    return isAx02ClinicalAuthorized(ax02RoleCode);
  }
  return LEADERSHIP_ROLES.includes(baseRole) || HEALTH_BASE_ROLES.includes(baseRole);
}

export function isDerivedClinicalViewerPure(ax02RoleCode?: string): boolean {
  return ax02RoleCode === 'AX-02-098';
}

export function evaluateStage3AccessPure(params: {
  capability: Ax03CapabilityProfile;
  viewerRole: SportProRole;
  viewerAx02RoleCode?: string;
  viewerUid: string;
  viewerInstitutionId: string;
  recordInstitutionId: string;
  recordPrivacyTier?: Ax03PrivacyTier;
  recordOwnerUid?: string;
  recordLinkedUserId?: string;
  recordGuardianUids?: string[];
  isMinorSubject?: boolean;
  guardianConsentVerified?: boolean;
  coordinatorApproved?: boolean;
}): Stage3AccessCheckResult {
  if (params.viewerInstitutionId !== params.recordInstitutionId && params.viewerRole !== 'Superadmin') {
    return {
      allowed: false,
      reason: 'Aislamiento multi-institución: el registro pertenece a otra institución.',
      redactedClinical: true,
      canEditClinical: false,
    };
  }

  const isLeader = LEADERSHIP_ROLES.includes(params.viewerRole);
  const isCoach = COACH_ROLES.includes(params.viewerRole);
  const isHealth = isHealthClinicalViewerPure(params.viewerRole, params.viewerAx02RoleCode);
  const isDerivedReadOnly = isDerivedClinicalViewerPure(params.viewerAx02RoleCode);
  const canEditClinical = isHealth && !isDerivedReadOnly;

  // Base role membership in capability allowedRoles
  if (!isLeader && !params.capability.allowedRoles.includes(params.viewerRole)) {
    return {
      allowed: false,
      reason: `El rol "${params.viewerRole}" no tiene permisos para "${params.capability.code} — ${params.capability.title}".`,
      redactedClinical: true,
      canEditClinical: false,
    };
  }

  const privacyTier = params.recordPrivacyTier || params.capability.privacyTier;
  const isOwnerOrStaff = isLeader || isCoach || isHealth;

  if (privacyTier === 'staff_internal' && !isOwnerOrStaff) {
    return {
      allowed: false,
      reason: 'Contenido técnico interno restringido al cuerpo técnico y dirección.',
      redactedClinical: true,
      canEditClinical: false,
    };
  }

  if (privacyTier === 'athlete_shared' && !isOwnerOrStaff) {
    const isLinkedSelf = Boolean(params.recordLinkedUserId && params.recordLinkedUserId === params.viewerUid);
    const isCreator = Boolean(params.recordOwnerUid && params.recordOwnerUid === params.viewerUid);
    const isGuardian = Boolean(params.recordGuardianUids?.includes(params.viewerUid));
    if (!isLinkedSelf && !isCreator && !isGuardian) {
      return {
        allowed: false,
        reason: 'Acceso restringido: solo el deportista vinculado, su responsable legal o el cuerpo técnico pueden ver este registro.',
        redactedClinical: true,
        canEditClinical: false,
      };
    }
  }

  if (privacyTier === 'family_authorized' && !isOwnerOrStaff) {
    const isLinkedGuardian = Boolean(params.recordGuardianUids?.includes(params.viewerUid));
    const isLinkedAthlete = Boolean(params.recordLinkedUserId && params.recordLinkedUserId === params.viewerUid);
    if (!isLinkedGuardian && !isLinkedAthlete) {
      return {
        allowed: false,
        reason: 'Solo el responsable legal vinculado o staff autorizado puede consultar informes familiares.',
        redactedClinical: true,
        canEditClinical: false,
      };
    }
    if (!params.coordinatorApproved) {
      return {
        allowed: false,
        reason: 'Este informe de sesión requiere autorización previa de Coordinación / Dirección antes de mostrarse a familias.',
        redactedClinical: true,
        canEditClinical: false,
      };
    }
    if (params.isMinorSubject && !params.guardianConsentVerified) {
      return {
        allowed: false,
        reason: 'Protección de menores: se requiere consentimiento vigente del responsable legal.',
        redactedClinical: true,
        canEditClinical: false,
      };
    }
  }

  if (privacyTier === 'interdisciplinary_clinical') {
    if (!isOwnerOrStaff) {
      const isLinkedSelf = Boolean(params.recordLinkedUserId && params.recordLinkedUserId === params.viewerUid);
      if (!isLinkedSelf) {
        return {
          allowed: false,
          reason: 'Información interdisciplinaria confidencial reservada al equipo profesional.',
          redactedClinical: true,
          canEditClinical: false,
        };
      }
    }
    const redactedClinical = !(isHealth || isDerivedReadOnly);
    return {
      allowed: true,
      redactedClinical,
      canEditClinical,
    };
  }

  return {
    allowed: true,
    redactedClinical: !isHealth && !isDerivedReadOnly,
    canEditClinical,
  };
}

export function sanitizeInterdisciplinaryRecordForViewerPure(
  record: Stage3Record,
  viewerRole: SportProRole,
  viewerAx02RoleCode?: string
): Stage3Record {
  const isHealth = isHealthClinicalViewerPure(viewerRole, viewerAx02RoleCode);
  const isDerived = isDerivedClinicalViewerPure(viewerAx02RoleCode);
  const allowClinicalText = isHealth || isDerived;

  if (record.categoryId !== '3.9' && record.clinicalRestrictionMode === 'none') {
    return record;
  }

  const sanitizedPayload = { ...record.payload };
  if (!allowClinicalText && 'clinicalPrivateEvaluation' in sanitizedPayload) {
    sanitizedPayload.clinicalPrivateEvaluation =
      '[RESERVADO ÁREA DE SALUD — Consulte restricciones funcionales operativas]';
  }

  return {
    ...record,
    payload: sanitizedPayload,
    clinicalPrivateEvaluation: allowClinicalText
      ? record.clinicalPrivateEvaluation
      : '[RESERVADO ÁREA DE SALUD — No visible para rol técnico/no-clínico]',
    safetyNotice:
      record.ax03Code === 'AX-03-083'
        ? `${CLINICAL_NON_DIAGNOSTIC_DISCLAIMER} ${getDietaryAllergySafetyNotice().estimationDisclaimer}`
        : CLINICAL_NON_DIAGNOSTIC_DISCLAIMER,
  };
}

export function validateStage3DraftPure(
  capability: Ax03CapabilityProfile,
  draft: {
    title: string;
    institutionId: string;
    isMinorSubject?: boolean;
    guardianConsentVerified?: boolean;
    coordinatorApproved?: boolean;
    responsibleRole?: SportProRole;
    responsibleAx02RoleCode?: string;
    clinicalPrivateEvaluation?: string;
    functionalRestrictionsSummary?: string;
    allergySource?: string;
    dietaryValidatedByProfessional?: boolean;
    payload: Record<string, string | number | boolean>;
  }
): Stage3ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!draft.institutionId?.trim()) {
    errors.push('Falta institutionId para garantizar aislamiento multi-institución.');
  }
  if (!draft.title?.trim() || draft.title.trim().length < 3) {
    errors.push('Ingresá un título descriptivo de al menos 3 caracteres.');
  }

  for (const field of capability.fields) {
    if (!field.required) continue;
    const raw = draft.payload[field.key];
    if (field.type === 'boolean') {
      continue;
    }
    if (raw === undefined || raw === null || String(raw).trim() === '') {
      errors.push(`El campo obligatorio "${field.label}" debe completarse.`);
    }
  }

  // Minor protection safeguards
  if (capability.requiresMinorConsentCheck && draft.isMinorSubject) {
    const consentFlag = Boolean(
      draft.guardianConsentVerified || draft.payload.guardianConsentVerified === true
    );
    if (!consentFlag) {
      errors.push(
        `Protección de menores (${capability.code}): es obligatorio contar con consentimiento digital verificado del responsable legal.`
      );
    }
  }

  // Family report authorization gate (AX-03-052)
  if (capability.code === 'AX-03-052') {
    const consentFlag = Boolean(
      draft.guardianConsentVerified || draft.payload.guardianConsentVerified === true
    );
    const coordFlag = Boolean(
      draft.coordinatorApproved || draft.payload.coordinatorApproved === true
    );
    if (!consentFlag) {
      warnings.push('El informe quedará retenido en borrador hasta verificar el consentimiento del responsable legal.');
    }
    if (!coordFlag) {
      warnings.push('Requiere aprobación de Coordinación / Dirección antes de publicarse en Portal de Familias.');
    }
  }

  // Clinical / Nutrition / Psychology safeguards (3.9)
  let safetyNotice: string | undefined;
  if (capability.categoryId === '3.9') {
    safetyNotice = CLINICAL_NON_DIAGNOSTIC_DISCLAIMER;

    if (
      draft.clinicalPrivateEvaluation?.trim() &&
      draft.responsibleRole &&
      !isHealthClinicalViewerPure(draft.responsibleRole, draft.responsibleAx02RoleCode)
    ) {
      errors.push(
        'Solo profesionales de salud habilitados pueden redactar evaluaciones clínicas/psicológicas reservadas; utilizá el campo operativo no-clínico.'
      );
    }

    if (capability.code === 'AX-03-083') {
      const dietaryNotice = getDietaryAllergySafetyNotice();
      safetyNotice = `${CLINICAL_NON_DIAGNOSTIC_DISCLAIMER} ${dietaryNotice.estimationDisclaimer} ${dietaryNotice.sourceLabel}`;
      const allergyText = String(draft.payload.allergyDeclared || '').trim();
      const sourceText = String(draft.allergySource || draft.payload.allergySource || '').trim();
      const validated = Boolean(
        draft.dietaryValidatedByProfessional ?? draft.payload.validatedByNutritionist
      );
      if (allergyText && !sourceText) {
        errors.push('En alergias o intolerancias declaradas es obligatorio indicar la fuente de información.');
      }
      if (!validated) {
        warnings.push(
          'Pauta nutricional estimada: permanece marcada como pendiente de validación por Nutricionista matriculado (no constituye dieta clínica automática).'
        );
      }
    }
  }

  // Approval workflow verification for AX-03-058 / AX-03-046
  if (capability.code === 'AX-03-058') {
    const roleProfile = draft.responsibleAx02RoleCode
      ? getAx02RoleProfile(draft.responsibleAx02RoleCode)
      : null;
    if (roleProfile && roleProfile.clinicalAccessTier === 'none' && roleProfile.categoryId === '2.10') {
      errors.push('Los roles externos o familiares no pueden iniciar planes técnicos institucionales.');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    safetyNotice,
  };
}

export function transitionStage3WorkflowPure(params: {
  record: Stage3Record;
  nextStatus: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  actorAx02RoleCode?: string;
  note?: string;
}): { ok: boolean; record?: Stage3Record; error?: string } {
  const cap = getStage3Capability(params.record.ax03Code);
  if (!cap) {
    return { ok: false, error: 'Capacidad AX-03 inválida.' };
  }

  const isApprovalTransition =
    params.nextStatus === 'Aprobado' ||
    params.nextStatus === 'Aprobado Dirección' ||
    params.nextStatus === 'Aprobado por Coordinación' ||
    params.nextStatus === 'Publicado a Familias' ||
    params.nextStatus === 'Caso Cerrado';

  if (isApprovalTransition) {
    const isLeadershipOrCoordinator =
      LEADERSHIP_ROLES.includes(params.actorRole as SportProRole) ||
      params.actorRole === 'Director Técnico (DT)' ||
      params.actorAx02RoleCode === 'AX-02-021' ||
      params.actorAx02RoleCode === 'AX-02-022' ||
      params.actorAx02RoleCode === 'AX-02-004';
    if (!isLeadershipOrCoordinator) {
      return {
        ok: false,
        error: `El estado "${params.nextStatus}" requiere aprobación de Dirección, Coordinación Deportiva o DT responsable.`,
      };
    }
  }

  if (
    params.record.ax03Code === 'AX-03-052' &&
    params.nextStatus === 'Publicado a Familias' &&
    params.record.isMinorSubject &&
    !params.record.guardianConsentVerified
  ) {
    return {
      ok: false,
      error: 'Bloqueo de menores: no puede publicarse a familias sin consentimiento verificado del responsable legal.',
    };
  }

  const nowISO = new Date().toISOString();
  const nextCoordinatorApproved =
    params.record.coordinatorApproved ||
    params.nextStatus === 'Autorizado Coordinación' ||
    params.nextStatus === 'Publicado a Familias' ||
    params.nextStatus === 'Aprobado';

  const historyEntry: Stage3HistoryEntry = {
    id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    atISO: nowISO,
    actorUid: params.actorUid,
    actorName: params.actorName,
    actorRole: params.actorRole,
    action: 'Cambio de estado',
    fromStatus: params.record.status,
    toStatus: params.nextStatus,
    note: params.note?.trim() || undefined,
  };

  return {
    ok: true,
    record: {
      ...params.record,
      status: params.nextStatus,
      coordinatorApproved: nextCoordinatorApproved,
      updatedAtISO: nowISO,
      history: [historyEntry, ...params.record.history].slice(0, 40),
    },
  };
}

export function buildStage3BatchPreviewPure(params: {
  ax03Code: string;
  institutionId: string;
  rows: Stage3BatchRowInput[];
}): Stage3BatchPreviewResult {
  const cap = getStage3Capability(params.ax03Code);
  if (!cap) {
    throw new Error(`Capacidad desconocida: ${params.ax03Code}`);
  }
  const previewRows: Stage3BatchPreviewRow[] = params.rows.map((r, idx) => {
    const check = validateStage3DraftPure(cap, {
      title: r.title,
      institutionId: params.institutionId,
      isMinorSubject: r.isMinorSubject,
      guardianConsentVerified: r.guardianConsentVerified,
      coordinatorApproved: r.coordinatorApproved,
      payload: r.payload,
    });
    return {
      rowNumber: idx + 1,
      title: r.title,
      personName: r.personName,
      valid: check.valid,
      errors: check.errors,
      warnings: check.warnings,
    };
  });

  const digestSource = JSON.stringify({
    ax03Code: params.ax03Code,
    institutionId: params.institutionId,
    rows: params.rows.map((r) => `${r.title}|${r.personId || ''}|${r.categoryName || ''}`),
  });

  return {
    ax03Code: params.ax03Code,
    institutionId: params.institutionId,
    idempotencyKey: computeDeterministicIdempotencyKeyPure(digestSource),
    totalRows: previewRows.length,
    validRows: previewRows.filter((r) => r.valid).length,
    errorRows: previewRows.filter((r) => !r.valid).length,
    rows: previewRows,
  };
}

export interface Stage3ComputedAnalytics {
  totalRecords: number;
  byCategory: Record<Ax03CategoryId, number>;
  avgEffectivePracticeRatioPct: number | null;
  avgTargetVsActualVarianceMin: number | null;
  avgMatchTransferScore: number | null;
  avgCoachPedagogyIndex: number | null;
  openInterdisciplinaryCount: number;
  pendingApprovalsCount: number;
}

export function computeStage3AnalyticsPure(records: Stage3Record[]): Stage3ComputedAnalytics {
  const byCategory: Record<Ax03CategoryId, number> = {
    '3.1': 0,
    '3.2': 0,
    '3.3': 0,
    '3.4': 0,
    '3.5': 0,
    '3.6': 0,
    '3.7': 0,
    '3.8': 0,
    '3.9': 0,
    '3.10': 0,
  };

  const practiceRatios: number[] = [];
  const variances: number[] = [];
  const transfers: number[] = [];
  const pedagogyScores: number[] = [];
  let openInterdisciplinaryCount = 0;
  let pendingApprovalsCount = 0;

  for (const r of records) {
    byCategory[r.categoryId] = (byCategory[r.categoryId] || 0) + 1;

    if (r.ax03Code === 'AX-03-064') {
      const total = Number(r.payload.totalDurationMin || 0);
      const useful = Number(r.payload.usefulPracticeMin || 0);
      if (total > 0 && useful >= 0) {
        practiceRatios.push(Math.min(100, Math.round((useful / total) * 100)));
      }
    }
    if (r.ax03Code === 'AX-03-066') {
      const planned = Number(r.payload.plannedMin || 0);
      const actual = Number(r.payload.actualMin || 0);
      variances.push(actual - planned);
    }
    if (r.ax03Code === 'AX-03-067') {
      const s = Number(r.payload.transferScore || 0);
      if (s > 0) transfers.push(s);
    }
    if (r.ax03Code === 'AX-03-100') {
      const avg =
        (Number(r.payload.planningScore || 0) +
          Number(r.payload.pedagogyScore || 0) +
          Number(r.payload.teamworkScore || 0)) /
        3;
      if (avg > 0) pedagogyScores.push(Number(avg.toFixed(1)));
    }
    if (r.categoryId === '3.9' && r.status !== 'Caso Cerrado' && r.status !== 'Cerrada') {
      openInterdisciplinaryCount += 1;
    }
    if (
      ['En Revisión', 'Borrador DT', 'Solicitada', 'Derivada', 'En Evaluación'].includes(r.status)
    ) {
      pendingApprovalsCount += 1;
    }
  }

  const mean = (arr: number[]): number | null =>
    arr.length === 0 ? null : Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1));

  return {
    totalRecords: records.length,
    byCategory,
    avgEffectivePracticeRatioPct: mean(practiceRatios),
    avgTargetVsActualVarianceMin: mean(variances),
    avgMatchTransferScore: mean(transfers),
    avgCoachPedagogyIndex: mean(pedagogyScores),
    openInterdisciplinaryCount,
    pendingApprovalsCount,
  };
}

// ============================================================================
// DETERMINISTIC SEED RECORDS FOR DEVELOPMENT (CLEARLY TAGGED DEV_ / isDevSeed)
// ============================================================================
export function buildDevSeedStage3Records(institutionId: string): Stage3Record[] {
  const nowISO = '2026-12-10T09:00:00.000Z';
  const todayISO = '2026-12-10';
  const isGym = institutionId === 'inst_apex_gym';
  const isAcademy = institutionId === 'inst_academia_elite';
  const defaultDiscipline = isGym ? 'Fuerza & Acondicionamiento' : isAcademy ? 'Tenis / Pádel' : 'Fútbol';
  const defaultCategory = isGym ? 'Fuerza Funcional' : isAcademy ? 'Sub-16 Pro' : 'Primera División';

  const makeSeed = (
    idSuffix: string,
    ax03Code: string,
    title: string,
    status: string,
    payload: Record<string, string | number | boolean>,
    extra?: Partial<Stage3Record>
  ): Stage3Record => {
    const cap = getStage3Capability(ax03Code)!;
    return {
      id: `dev_st3_${institutionId}_${idSuffix}`,
      institutionId,
      ax03Code,
      categoryId: cap.categoryId,
      title,
      status,
      privacyTier: cap.privacyTier,
      clinicalRestrictionMode: cap.clinicalRestrictionMode,
      sedeId: 'sede_central',
      sedeName: 'Sede Central (DEV)',
      discipline: defaultDiscipline,
      categoryName: defaultCategory,
      guardianUids: extra?.guardianUids || [],
      isMinorSubject: Boolean(extra?.isMinorSubject),
      guardianConsentVerified: Boolean(extra?.guardianConsentVerified),
      coordinatorApproved: extra?.coordinatorApproved ?? true,
      responsibleUid: 'dev_dt_1',
      responsibleName: 'DEV_DT Responsable',
      responsibleRole: 'Director Técnico (DT)',
      ownerUid: 'dev_dt_1',
      payload,
      isDevSeed: true,
      history: [
        {
          id: `hist_seed_${idSuffix}`,
          atISO: nowISO,
          actorUid: 'dev_dt_1',
          actorName: 'DEV_DT Responsable',
          actorRole: 'Director Técnico (DT)',
          action: 'Creación dato de desarrollo',
          toStatus: status,
        },
      ],
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
      ...extra,
    };
  };

  return [
    makeSeed('001', 'AX-03-001', `DEV_Agenda semanal ${defaultCategory}`, 'Publicada', {
      weekStartISO: todayISO,
      mdContext: 'Semana estándar 1 partido',
      sessionsPlanned: 4,
      weeklyScheduleNotes: 'Lun Activación 17:30 · Mar Táctica Presión · Jue ABP · Sáb Competencia.',
    }),
    makeSeed('011', 'AX-03-011', 'DEV_Objetivo perfil izquierdo — Mateo Valenzuela', 'En Progreso', {
      technicalGoal: 'Control orientado y pase progresivo con pierna izquierda',
      baselineScore: 6,
      targetScore: 8,
      targetDateISO: '2026-12-30',
      drillsAssigned: 'Rondos 4v2 perfilado + cambio de orientación 25m',
    }, { personId: 'dev_ath_1', personName: 'DEV_Mateo Valenzuela' }),
    makeSeed('023', 'AX-03-023', 'DEV_Regla de presión en campo rival', 'Vigente', {
      pressingZone: 'Bloque Alto (Zona 3)',
      triggers: 'Pase lateral hacia marcador de punta o control hacia atrás del volante',
      coverRules: 'Extremo salta cerrando línea de pase interior; interno compensa pasillo.',
    }),
    makeSeed('052', 'AX-03-052', 'DEV_Informe pedagógico semanal Sub-14 (Pendiente consentimiento)', 'Borrador DT', {
      sessionDateISO: todayISO,
      pedagogicalSummary: 'Trabajo de toma de decisiones y juego asociativo en espacios reducidos.',
      nextSchedule: 'Próxima práctica: Miércoles 17:00 con canilleras.',
      guardianConsentVerified: true,
      coordinatorApproved: false,
    }, {
      isMinorSubject: true,
      guardianConsentVerified: true,
      coordinatorApproved: false,
      guardianUids: ['demo_fam_1'],
      personName: 'DEV_Plantel Formativo Sub-14',
    }),
    makeSeed('058', 'AX-03-058', 'DEV_Aprobación Microciclo Competitivo MD-4', 'En Revisión', {
      planReference: 'Microciclo 14 · Modelo Juego',
      periodScope: '10 al 16 Dic 2026',
      technicalSummary: 'Énfasis en salida de 3+1 y cobertura defensiva en banda derecha.',
      directorFeedback: '',
    }),
    makeSeed('064', 'AX-03-064', 'DEV_Tiempo útil bloque principal Martes', 'Registrado', {
      totalDurationMin: 80,
      usefulPracticeMin: 61,
      explanationWasteMin: 12,
      notes: 'Pizarra breve previa al ingreso redujo pausas en 6 min.',
    }),
    makeSeed('082', 'AX-03-082', 'DEV_Derivación preventiva sobrecarga posterior', 'Pauta Operativa Emitida', {
      reportedDiscomfortZone: 'Carga posterior muslo derecho al final de bloque',
      functionalRestrictions: 'Evitar aceleraciones >85% y remates máximos por 72h; mantener rondos sin cambio brusco.',
      clinicalPrivateEvaluation: 'Evaluación kinésica reservada: test de palpación sin lesión estructural, descarga 48h.',
    }, {
      personId: 'dev_ath_1',
      personName: 'DEV_Mateo Valenzuela',
      functionalRestrictionsSummary: 'Evitar aceleraciones >85% y remates máximos por 72h.',
      clinicalPrivateEvaluation: 'Evaluación kinésica reservada: test de palpación sin lesión estructural, descarga 48h.',
      safetyNotice: CLINICAL_NON_DIAGNOSTIC_DISCLAIMER,
    }),
    makeSeed('083', 'AX-03-083', 'DEV_Interconsulta hidratación gira de verano', 'Pauta Validada', {
      consultObjective: 'Reposición hídrica post-turno doble temperatura >29°C',
      allergyDeclared: 'Intolerancia leve a lactosa',
      allergySource: 'Declaración jurada firmada en ficha médica institucional',
      validatedByNutritionist: true,
      functionalRestrictions: 'Priorizar agua + sales minerales cada 20 min; evitar batidos lácteos.',
      clinicalPrivateEvaluation: 'Control nutricional reservado: hidratación 650 ml/h validada por Lic. Nutrición.',
    }, {
      personId: 'dev_ath_2',
      personName: 'DEV_Lucas Pereyra',
      allergySource: 'Declaración jurada firmada en ficha médica institucional',
      dietaryValidatedByProfessional: true,
      functionalRestrictionsSummary: 'Hidratación isotónica sin lácteos cada 20 min.',
      clinicalPrivateEvaluation: 'Control nutricional reservado: hidratación 650 ml/h validada por Lic. Nutrición.',
      safetyNotice: `${CLINICAL_NON_DIAGNOSTIC_DISCLAIMER} ${getDietaryAllergySafetyNotice().estimationDisclaimer}`,
    }),
  ];
}

export { ATHLONIX_STAGE3_CAPABILITIES, getStage3Capability };
