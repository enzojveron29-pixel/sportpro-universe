import {
  ATHLONIX_STAGE10_CAPABILITIES,
  type Ax10CapabilityProfile,
  type Ax10CategoryId,
  STAGE10_CYCLING_PROFILES,
  STAGE10_FUNCTIONAL_STATIONS,
  STAGE10_LOCAL_ANALYTICS_NOTICE,
  STAGE10_NON_CLINICAL_BOUNDARY_NOTICE,
  STAGE10_PILATES_REPERTOIRE,
  STAGE10_STUDIO_LAYOUT_STANDARDS,
  STAGE10_YOGA_ASANAS,
  type Stage10PrivacyTier,
  type Stage10ProtectionLevel,
  getStage10Capability,
} from '../data/athlonixStage10Catalog.ts';
import type { SportProRole } from '../types/sportpro.ts';

export { STAGE10_LOCAL_ANALYTICS_NOTICE, STAGE10_NON_CLINICAL_BOUNDARY_NOTICE };

export interface Stage10HistoryEntry {
  id: string;
  atISO: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  action: string;
  summary: string;
}

export interface Stage10CorrectionEntry {
  id: string;
  atISO: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  reason: string;
  correctionText: string;
}

export interface Stage10AccessLogEntry {
  id: string;
  atISO: string;
  viewerUid: string;
  viewerRole: string;
  viewerAx02Code?: string;
  action: string;
}

export interface Stage10DerivedMetrics {
  severity: 'ok' | 'warning' | 'alert';
  summaryLabel: string;
  computedValues: Record<string, string | number | boolean>;
  disclaimer: string;
}

export interface Stage10Record {
  id: string;
  institutionId: string;
  ax10Code: string;
  categoryId: Ax10CategoryId;
  sedeName: string;
  disciplineOrService: string;
  responsibleName: string;
  participantId?: string;
  participantName?: string;
  participantDniMasked?: string;
  participantUid?: string;
  status: string;
  privacyTier: Stage10PrivacyTier;
  protectionLevel: Stage10ProtectionLevel;
  isMinor?: boolean;
  guardianVerified?: boolean;
  guardianConsentVerified?: boolean;
  leadershipApproved?: boolean;
  healthReferralRequired?: boolean;
  healthReferralTarget?: string;
  approvedByName?: string;
  mediaUrl?: string;
  isLocked?: boolean;
  lockedAtISO?: string;
  lockedByName?: string;
  payload: Record<string, unknown>;
  derivedMetrics?: Stage10DerivedMetrics;
  versionNumber: number;
  corrections: Stage10CorrectionEntry[];
  accessLogs: Stage10AccessLogEntry[];
  history: Stage10HistoryEntry[];
  createdByUid: string;
  createdByName: string;
  createdByRole: SportProRole;
  createdAtISO: string;
  updatedAtISO: string;
}

export interface Stage10ViewerContext {
  uid: string;
  institutionId: string;
  role: SportProRole | string;
  ax02Code?: string;
  sedeName?: string;
}

export interface Stage10AccessDecision {
  allowed: boolean;
  readOnly: boolean;
  redactedPrivateFields: boolean;
  reason?: string;
}

export const FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE10 =
  /(diagn[oó]stico\s+(m[eé]dico|cl[ií]nico|postural\s+m[eé]dico)|prescripci[oó]n\s+m[eé]dica|tratamiento\s+(kin[eé]sico|m[eé]dico|farmacol[oó]gico)|rehabilitaci[oó]n\s+cl[ií]nica|dieta\s+terap[eé]utica|historia\s+cl[ií]nica|receta\s+m[eé]dica|cura\s+cl[ií]nica|patolog[ií]a\s+diagnosticada)/i;

const LEADERSHIP_ROLES_STAGE10: string[] = [
  'Superadmin',
  'Presidente',
  'Administrador',
  'Dueño de Gimnasio',
];

const INSTRUCTOR_STAFF_ROLES_STAGE10: string[] = [
  ...LEADERSHIP_ROLES_STAGE10,
  'Profesor',
  'Entrenador',
  'Preparador Físico',
  'Director Técnico (DT)',
];

const HEALTH_ROLES_STAGE10: string[] = ['Fisioterapeuta', 'Nutricionista', 'Superadmin'];

const MEMBER_ROLES_STAGE10: string[] = [
  'Cliente',
  'Atleta/Deportista',
  'Alumno',
  'Usuario general',
];

export function isDerivedViewerStage10Pure(ax02Code?: string): boolean {
  return ax02Code === 'AX-02-098';
}

export function isLeadershipStage10Pure(role: string, ax02Code?: string): boolean {
  if (isDerivedViewerStage10Pure(ax02Code)) return false;
  if (ax02Code === 'AX-02-001' || ax02Code === 'AX-02-002' || ax02Code === 'AX-02-009') {
    return true;
  }
  return LEADERSHIP_ROLES_STAGE10.includes(role);
}

export function isHealthProfessionalStage10Pure(role: string, ax02Code?: string): boolean {
  if (isDerivedViewerStage10Pure(ax02Code)) return false;
  if (ax02Code && /^AX-02-0(4[0-9]|5[0-9])$/.test(ax02Code)) {
    return HEALTH_ROLES_STAGE10.includes(role);
  }
  return HEALTH_ROLES_STAGE10.includes(role);
}

export function isInstructorOrStaffStage10Pure(role: string, ax02Code?: string): boolean {
  if (isDerivedViewerStage10Pure(ax02Code)) return false;
  if (ax02Code === 'AX-02-098') return false;
  return INSTRUCTOR_STAFF_ROLES_STAGE10.includes(role);
}

export function isMemberClientStage10Pure(role: string): boolean {
  return MEMBER_ROLES_STAGE10.includes(role);
}

export function maskDniStage10Pure(rawDni?: string): string {
  const digits = String(rawDni || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length <= 3) return `•••${digits}`;
  return `••••${digits.slice(-3)}`;
}

export function isHttpsMediaUrlStage10Pure(url?: string): boolean {
  const trimmed = String(url || '').trim();
  if (!trimmed) return true;
  if (trimmed.length > 300) return false;
  return /^https:\/\/[a-zA-Z0-9.-]+/.test(trimmed);
}

export function evaluateStage10AccessPure(
  record: Pick<
    Stage10Record,
    'institutionId' | 'privacyTier' | 'protectionLevel' | 'createdByUid' | 'participantUid' | 'isMinor' | 'guardianConsentVerified'
  >,
  viewer: Stage10ViewerContext
): Stage10AccessDecision {
  if (!viewer.institutionId || record.institutionId !== viewer.institutionId) {
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Aislamiento institucional: el registro pertenece a otra institución.',
    };
  }

  const leadership = isLeadershipStage10Pure(viewer.role, viewer.ax02Code);
  const staff = isInstructorOrStaffStage10Pure(viewer.role, viewer.ax02Code);
  const derivedReadOnly = isDerivedViewerStage10Pure(viewer.ax02Code);
  const member = isMemberClientStage10Pure(viewer.role);
  const isOwner = record.createdByUid === viewer.uid || record.participantUid === viewer.uid;

  if (record.isMinor && !record.guardianConsentVerified && !leadership && !staff) {
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Menor sin consentimiento de tutor legal verificado.',
    };
  }

  if (derivedReadOnly) {
    if (record.privacyTier === 'studio_leadership_private' || record.privacyTier === 'instructor_private_notes') {
      return {
        allowed: false,
        readOnly: true,
        redactedPrivateFields: true,
        reason: 'Rol derivado AX-02-098 sin acceso a métricas ejecutivas o notas privadas de instructor.',
      };
    }
    return {
      allowed: true,
      readOnly: true,
      redactedPrivateFields: true,
    };
  }

  if (leadership) {
    return {
      allowed: true,
      readOnly: false,
      redactedPrivateFields: false,
    };
  }

  if (record.privacyTier === 'studio_leadership_private') {
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Indicadores ejecutivos y rentabilidad ARS$ restringidos a Dirección / Dueño del Estudio.',
    };
  }

  if (record.privacyTier === 'coach_dev_scoped') {
    if (staff || isOwner) {
      return {
        allowed: true,
        readOnly: !staff && !isOwner,
        redactedPrivateFields: !isOwner,
      };
    }
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Evaluaciones y observaciones pedagógicas restringidas a instructores y dirección.',
    };
  }

  if (record.privacyTier === 'instructor_private_notes') {
    if (staff || isOwner) {
      return {
        allowed: true,
        readOnly: false,
        redactedPrivateFields: false,
      };
    }
    return {
      allowed: false,
      readOnly: true,
      redactedPrivateFields: true,
      reason: 'Bitácora interna de instructores restringida al staff del estudio.',
    };
  }

  if (record.privacyTier === 'equipment_hygiene_ops') {
    if (staff) {
      return {
        allowed: true,
        readOnly: false,
        redactedPrivateFields: false,
      };
    }
    if (member) {
      return {
        allowed: true,
        readOnly: true,
        redactedPrivateFields: true,
      };
    }
  }

  // studio_member_shared
  if (staff) {
    return {
      allowed: true,
      readOnly: false,
      redactedPrivateFields: false,
    };
  }

  if (member) {
    return {
      allowed: true,
      readOnly: !isOwner && !record.participantUid,
      redactedPrivateFields: !isOwner,
    };
  }

  return {
    allowed: false,
    readOnly: true,
    redactedPrivateFields: true,
    reason: 'Rol sin permisos sobre clases grupales y estudio.',
  };
}

export function canWriteStage10RecordPure(
  viewer: Stage10ViewerContext,
  cap: Ax10CapabilityProfile
): boolean {
  if (isDerivedViewerStage10Pure(viewer.ax02Code)) return false;
  const leadership = isLeadershipStage10Pure(viewer.role, viewer.ax02Code);
  if (leadership) return true;
  if (cap.privacyTier === 'studio_leadership_private' || cap.requiresLeadershipApproval) {
    return false;
  }
  if (isInstructorOrStaffStage10Pure(viewer.role, viewer.ax02Code)) return true;
  if (cap.privacyTier === 'studio_member_shared' && isMemberClientStage10Pure(viewer.role)) {
    return cap.allowedRoles.includes(viewer.role as SportProRole);
  }
  return false;
}

export function sanitizeStage10RecordForViewerPure(
  record: Stage10Record,
  viewer: Stage10ViewerContext
): Stage10Record | null {
  const decision = evaluateStage10AccessPure(record, viewer);
  if (!decision.allowed) return null;
  if (!decision.redactedPrivateFields) return record;

  const clonedPayload = { ...(record.payload || {}) };
  delete clonedPayload.instructorCostArs;
  delete clonedPayload.netMarginArs;
  delete clonedPayload.internalStaffNotes;

  return {
    ...record,
    participantDniMasked: maskDniStage10Pure(record.participantDniMasked),
    payload: clonedPayload,
  };
}

// ============================================================================
// CALCULADORES DETERMINÍSTICOS LOCALES (CERO IA PAGA)
// ============================================================================
export interface PilatesYogaSequenceInput {
  modality: 'Pilates Mat' | 'Pilates Reformer' | 'Pilates Cadillac' | 'Yoga' | 'Yoga en Silla';
  level: 'Inicial' | 'Intermedio' | 'Avanzado';
  durationMin: number;
  propsAvailable: string[];
  discomfortDeclared?: boolean;
}

export interface PilatesYogaSequenceResult {
  modality: string;
  level: string;
  totalDurationMin: number;
  warmupMin: number;
  mainMin: number;
  cooldownMin: number;
  blocks: Array<{
    name: string;
    apparatusOrStyle: string;
    springsOrBreath: string;
    propAdaptation: string;
    minutes: number;
  }>;
  safetyBoundaryNote: string;
  healthReferralRecommended: boolean;
}

export function buildPilatesAndYogaSequencePure(
  input: PilatesYogaSequenceInput
): PilatesYogaSequenceResult {
  const totalMin = Math.min(90, Math.max(25, Math.round(input.durationMin || 50)));
  const warmupMin = Math.max(5, Math.round(totalMin * 0.16));
  const cooldownMin = Math.max(6, Math.round(totalMin * 0.14));
  const mainMin = totalMin - warmupMin - cooldownMin;

  if (input.modality.startsWith('Pilates')) {
    const appFilter = input.modality.includes('Reformer')
      ? 'Reformer'
      : input.modality.includes('Cadillac')
      ? 'Cadillac'
      : 'Mat';
    const candidates = STAGE10_PILATES_REPERTOIRE.filter(
      (item) =>
        item.apparatus === appFilter ||
        item.apparatus === 'Props' ||
        (input.level === 'Inicial' && item.level === 'Inicial')
    ).slice(0, 5);

    const blocks = candidates.map((c, idx) => ({
      name: c.name,
      apparatusOrStyle: c.apparatus,
      springsOrBreath:
        input.level === 'Inicial'
          ? `${c.defaultSprings} (Asistencia cómoda)`
          : c.defaultSprings,
      propAdaptation:
        input.propsAvailable.length > 0
          ? `${c.propOption} · Prop activo: ${input.propsAvailable[idx % input.propsAvailable.length]}`
          : c.propOption,
      minutes: Math.max(3, Math.round(mainMin / Math.max(1, candidates.length))),
    }));

    return {
      modality: input.modality,
      level: input.level,
      totalDurationMin: totalMin,
      warmupMin,
      mainMin,
      cooldownMin,
      blocks,
      safetyBoundaryNote: input.discomfortDeclared
        ? 'Se limitó rango articular intenso y se sugiere derivación preventiva a profesional de Salud antes de cargar resistencia.'
        : 'Secuencia postural educativa y recreativa. Sin carácter clínico ni rehabilitador.',
      healthReferralRecommended: Boolean(input.discomfortDeclared),
    };
  }

  const stylePref = input.modality === 'Yoga en Silla' ? 'Yoga en Silla' : undefined;
  const asanas = STAGE10_YOGA_ASANAS.filter((a) =>
    stylePref ? a.style === 'Yoga en Silla' || a.id === 'yog_savasana' : a.level === 'Inicial' || input.level !== 'Inicial'
  ).slice(0, 5);

  const blocks = asanas.map((a) => ({
    name: a.name,
    apparatusOrStyle: a.style,
    springsOrBreath: a.breathPattern,
    propAdaptation: a.propSupport,
    minutes: Math.max(3, Math.round(a.holdSec / 60) + 2),
  }));

  return {
    modality: input.modality,
    level: input.level,
    totalDurationMin: totalMin,
    warmupMin,
    mainMin,
    cooldownMin,
    blocks,
    safetyBoundaryNote: input.discomfortDeclared
      ? 'Aplicar versión con bloques/silla evitando flexiones o cargas profundas y consultar profesional de Salud si persiste molestia.'
      : 'Práctica de movimiento consciente y respiración nasal no clínica.',
    healthReferralRecommended: Boolean(input.discomfortDeclared),
  };
}

export interface IndoorCyclingInput {
  profileId?: string;
  durationMin: number;
  baseFtpWatts: number;
  participantLevel: 'Inicial' | 'Intermedio' | 'Avanzado';
  bikeCount?: number;
}

export interface IndoorCyclingResult {
  profileName: string;
  routeStyle: string;
  durationMin: number;
  estimatedKcal: number;
  recommendedBpmBand: string;
  levelCadenceAdjustment: string;
  bikeCapacityAlert: string;
  blocks: Array<{
    label: string;
    durationMin: number;
    targetRpm: string;
    ftpZone: string;
    targetWatts: number;
    rpeTarget: number;
    resistanceHint: string;
  }>;
}

export function buildIndoorCyclingProfilePure(input: IndoorCyclingInput): IndoorCyclingResult {
  const tpl =
    STAGE10_CYCLING_PROFILES.find((p) => p.id === input.profileId) || STAGE10_CYCLING_PROFILES[0];
  const baseDur = tpl.blocks.reduce((acc, b) => acc + b.durationMin, 0) || 45;
  const targetDur = Math.min(90, Math.max(25, Math.round(input.durationMin || 45)));
  const factor = targetDur / baseDur;
  const ftp = Math.min(450, Math.max(90, Math.round(input.baseFtpWatts || 190)));
  const levelFactor =
    input.participantLevel === 'Inicial' ? 0.85 : input.participantLevel === 'Avanzado' ? 1.08 : 1.0;

  const blocks = tpl.blocks.map((b) => {
    const dur = Math.max(3, Math.round(b.durationMin * factor));
    const ftpPct =
      b.rpeTarget >= 9 ? 1.08 : b.rpeTarget >= 7 ? 0.9 : b.rpeTarget >= 5 ? 0.75 : 0.58;
    return {
      label: b.label,
      durationMin: dur,
      targetRpm: b.targetRpm,
      ftpZone: b.ftpZone,
      targetWatts: Math.round(ftp * ftpPct * levelFactor),
      rpeTarget: b.rpeTarget,
      resistanceHint: b.resistanceHint,
    };
  });

  const finalDur = blocks.reduce((acc, b) => acc + b.durationMin, 0);
  const avgWatts = Math.round(
    blocks.reduce((acc, b) => acc + b.targetWatts * b.durationMin, 0) / Math.max(1, finalDur)
  );
  const estimatedKcal = Math.round(avgWatts * 0.06 * finalDur);

  return {
    profileName: tpl.name,
    routeStyle: tpl.routeStyle,
    durationMin: finalDur,
    estimatedKcal,
    recommendedBpmBand: tpl.routeStyle === 'Montaña / Fuerza' ? '118-132 BPM' : '126-142 BPM',
    levelCadenceAdjustment:
      input.participantLevel === 'Inicial'
        ? 'Mantener -8 a -10 RPM en picos y evitar sprints sin control pélvico.'
        : input.participantLevel === 'Avanzado'
        ? 'Sostener límite superior RPM + resistencia progresiva en puertos.'
        : 'Seguir rango nominal con resistencia moderada fluida.',
    bikeCapacityAlert:
      (input.bikeCount || 20) > 28
        ? 'Sala de alta densidad: verificar ventilación y corredor central.'
        : 'Capacidad de bicis dentro de estándar confortable.',
    blocks,
  };
}

export interface FunctionalCircuitInput {
  stationCount: number;
  rounds: number;
  workSec: number;
  restSec: number;
  roundBreakSec?: number;
  participantsCount: number;
  zoneAreaM2: number;
  missingEquipmentKeyword?: string;
}

export interface FunctionalCircuitResult {
  stationCount: number;
  rounds: number;
  totalDurationMin: number;
  effectiveWorkMin: number;
  workRestRatio: string;
  participantsPerStation: number;
  highDensityProtocol: string;
  spacePerPersonM2: number;
  spaceSafetyOk: boolean;
  stationsPlan: Array<{
    slot: number;
    name: string;
    pattern: string;
    equipment: string;
    substituteApplied: string;
    beginnerOption: string;
    advancedOption: string;
  }>;
}

export function designFunctionalCircuitAndRotationPure(
  input: FunctionalCircuitInput
): FunctionalCircuitResult {
  const stations = Math.min(10, Math.max(3, Math.round(input.stationCount || 5)));
  const rounds = Math.min(8, Math.max(1, Math.round(input.rounds || 3)));
  const workSec = Math.min(180, Math.max(15, Math.round(input.workSec || 40)));
  const restSec = Math.min(120, Math.max(10, Math.round(input.restSec || 20)));
  const roundBreakSec = Math.min(180, Math.max(0, Math.round(input.roundBreakSec ?? 60)));
  const participants = Math.max(1, Math.round(input.participantsCount || 12));
  const areaM2 = Math.max(15, Number(input.zoneAreaM2 || 65));

  const effectiveWorkSec = stations * rounds * workSec;
  const totalSec =
    effectiveWorkSec + stations * rounds * restSec + Math.max(0, rounds - 1) * roundBreakSec;
  const perStation = Number((participants / stations).toFixed(1));
  const spacePerPerson = Number((areaM2 / participants).toFixed(2));
  const spaceSafetyOk = spacePerPerson >= 3.2;

  const missingKw = String(input.missingEquipmentKeyword || '').trim().toLowerCase();

  const stationsPlan = Array.from({ length: stations }, (_, idx) => {
    const base = STAGE10_FUNCTIONAL_STATIONS[idx % STAGE10_FUNCTIONAL_STATIONS.length];
    const isMissing =
      missingKw.length >= 2 &&
      (base.defaultEquipment.toLowerCase().includes(missingKw) ||
        base.name.toLowerCase().includes(missingKw));
    return {
      slot: idx + 1,
      name: base.name,
      pattern: base.pattern,
      equipment: isMissing ? base.quickSubstitute : base.defaultEquipment,
      substituteApplied: isMissing ? `Sustituido (${base.quickSubstitute})` : base.quickSubstitute,
      beginnerOption: base.beginnerOption,
      advancedOption: base.advancedOption,
    };
  });

  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const g = gcd(workSec, restSec);

  return {
    stationCount: stations,
    rounds,
    totalDurationMin: Number((totalSec / 60).toFixed(1)),
    effectiveWorkMin: Number((effectiveWorkSec / 60).toFixed(1)),
    workRestRatio: `${workSec / g}:${restSec / g}`,
    participantsPerStation: perStation,
    highDensityProtocol:
      perStation > 2.2
        ? 'Activar formato Parejas IGo-YouGo o Estación Espejo A/B'
        : 'Rotación simple 1→N en sentido horario',
    spacePerPersonM2: spacePerPerson,
    spaceSafetyOk,
    stationsPlan,
  };
}

export interface DanceChoreoInput {
  title: string;
  rhythmStyle: string;
  bpm: number;
  durationMin: number;
  difficulty: 'Básica' | 'Intermedia' | 'Avanzada';
}

export interface DanceChoreoResult {
  title: string;
  rhythmStyle: string;
  bpm: number;
  totalBlocks32Count: number;
  estimatedTracksNeeded: number;
  segments: Array<{
    phase: string;
    minutes: number;
    bpmBand: string;
    countStructure: string;
    lowImpactVariant: string;
    highImpactOption: string;
  }>;
}

export function buildDanceChoreoSegmentsPure(input: DanceChoreoInput): DanceChoreoResult {
  const bpm = Math.min(165, Math.max(85, Math.round(input.bpm || 130)));
  const dur = Math.min(90, Math.max(25, Math.round(input.durationMin || 50)));
  const barsPerMin = bpm / 4; // 4/4 signature
  const blocks32 = Math.round((barsPerMin * dur) / 8); // 32 counts = 8 bars

  return {
    title: input.title || 'Clase Ritmos Fitness',
    rhythmStyle: input.rhythmStyle || 'Ritmos Latinos / Mix Urbano',
    bpm,
    totalBlocks32Count: blocks32,
    estimatedTracksNeeded: Math.max(6, Math.round(dur / 3.8)),
    segments: [
      {
        phase: 'Entrada en Calor Rítmica',
        minutes: Math.round(dur * 0.16),
        bpmBand: `${Math.max(108, bpm - 12)} BPM`,
        countStructure: 'Bloques de 16 y 32 tiempos (Marcha + Step Touch)',
        lowImpactVariant: 'Paso plano sin elevación de talones',
        highImpactOption: 'Rebote elástico y doble desplazamiento',
      },
      {
        phase: 'Bloque Coreográfico Base',
        minutes: Math.round(dur * 0.34),
        bpmBand: `${bpm} BPM`,
        countStructure: '4 frases de 8 tiempos (32 cuentas) con adición progresiva',
        lowImpactVariant: 'Mambo y grapevine al ras del suelo',
        highImpactOption: 'Chassé amplio y giro controlado',
      },
      {
        phase: 'Pico Cardio Rítmico',
        minutes: Math.round(dur * 0.34),
        bpmBand: `${Math.min(150, bpm + 8)} BPM`,
        countStructure: 'Bloques de 32 tiempos + cambio de frente',
        lowImpactVariant: 'Rodillas al frente sin salto con braceo activo',
        highImpactOption: 'Jumping jack rítmico o rodilla arriba con impulso',
      },
      {
        phase: 'Vuelta a la Calma & Elongación',
        minutes: Math.max(5, dur - Math.round(dur * 0.84)),
        bpmBand: '88-96 BPM',
        countStructure: 'Respiración y movilidad fluida 8 tiempos por lado',
        lowImpactVariant: 'Estiramiento suave de pie con apoyo',
        highImpactOption: 'Transición lenta a suelo para elongación',
      },
    ],
  };
}

export interface StudioLayoutInput {
  roomTypeId: string;
  widthM: number;
  lengthM: number;
  requestedSpots: number;
}

export interface StudioLayoutResult {
  roomLabel: string;
  areaM2: number;
  recommendedMaxCapacity: number;
  requestedSpots: number;
  withinSafeCapacity: boolean;
  rows: number;
  spotsPerRow: number;
  sanitizingMinutesBetweenClasses: number;
}

export function evaluateStudioRoomCapacityAndLayoutPure(
  input: StudioLayoutInput
): StudioLayoutResult {
  const std =
    STAGE10_STUDIO_LAYOUT_STANDARDS.find((s) => s.id === input.roomTypeId) ||
    STAGE10_STUDIO_LAYOUT_STANDARDS[0];
  const width = Math.max(3, Number(input.widthM || 8));
  const length = Math.max(3, Number(input.lengthM || 10));
  const area = Number((width * length).toFixed(1));
  const netArea = area * 0.86; // corridor & instructor zone 14%
  const maxCap = Math.max(2, Math.floor(netArea / std.m2PerPerson));
  const requested = Math.max(1, Math.round(input.requestedSpots || maxCap));
  const rows = Math.max(1, Math.round(Math.sqrt(Math.min(requested, maxCap) * (length / width))));
  const perRow = Math.max(1, Math.ceil(Math.min(requested, maxCap) / rows));

  return {
    roomLabel: std.label,
    areaM2: area,
    recommendedMaxCapacity: maxCap,
    requestedSpots: requested,
    withinSafeCapacity: requested <= maxCap,
    rows,
    spotsPerRow: perRow,
    sanitizingMinutesBetweenClasses: Math.max(8, Math.ceil(Math.min(requested, maxCap) * 0.45)),
  };
}

export interface SubstituteAndWaitlistInput {
  discipline: string;
  preferredWindow: string;
  instructorAssignedWeeklyHours: number;
  instructorMaxCapHours: number;
  candidateInstructors: Array<{ name: string; disciplines: string[]; weeklyHours: number; maxCap: number }>;
  availableAlternativeSlots: Array<{ id: string; title: string; discipline: string; window: string; freeSpots: number }>;
}

export interface SubstituteAndWaitlistResult {
  capStatus: 'Dentro de tope' | 'Tope alcanzado';
  eligibleSubstitutes: Array<{ name: string; remainingHours: number }>;
  backupClassTitle: string;
  recommendedAlternativeSlots: Array<{ id: string; title: string; reason: string; freeSpots: number }>;
}

export function findSubstituteAndWaitlistAlternativesPure(
  input: SubstituteAndWaitlistInput
): SubstituteAndWaitlistResult {
  const discLower = input.discipline.toLowerCase();
  const eligible = input.candidateInstructors
    .filter(
      (c) =>
        c.weeklyHours < c.maxCap &&
        (c.disciplines.length === 0 ||
          c.disciplines.some((d) => d.toLowerCase().includes(discLower) || discLower.includes(d.toLowerCase())))
    )
    .map((c) => ({ name: c.name, remainingHours: Math.max(0, c.maxCap - c.weeklyHours) }));

  const backupClassTitle = discLower.includes('pilates')
    ? 'Backup Express · Pilates Control Central 45m (Sin props complejos)'
    : discLower.includes('yoga')
    ? 'Backup Express · Hatha Movilidad & Calma 50m'
    : discLower.includes('ciclo') || discLower.includes('ciclismo')
    ? 'Backup Express · Ruta Mixta 45m (85-100 RPM)'
    : discLower.includes('ritmos') || discLower.includes('danza')
    ? 'Backup Express · Cardio Mix 32-Count 45m'
    : 'Backup Express · Circuito 5 Estaciones 40/20s';

  const alternatives = input.availableAlternativeSlots
    .filter((s) => s.freeSpots > 0)
    .map((s) => {
      const sameDisc = s.discipline.toLowerCase().includes(discLower);
      const sameWin = s.window.toLowerCase() === input.preferredWindow.toLowerCase();
      const score = (sameDisc ? 2 : 0) + (sameWin ? 1 : 0);
      return {
        id: s.id,
        title: s.title,
        freeSpots: s.freeSpots,
        score,
        reason: sameDisc && sameWin
          ? 'Misma disciplina y misma franja horaria'
          : sameDisc
          ? 'Misma disciplina en horario cercano'
          : 'Formato afín en tu franja horaria',
      };
    })
    .sort((a, b) => b.score - a.score || b.freeSpots - a.freeSpots)
    .slice(0, 4)
    .map(({ id, title, reason, freeSpots }) => ({ id, title, reason, freeSpots }));

  return {
    capStatus:
      input.instructorAssignedWeeklyHours >= input.instructorMaxCapHours
        ? 'Tope alcanzado'
        : 'Dentro de tope',
    eligibleSubstitutes: eligible,
    backupClassTitle,
    recommendedAlternativeSlots: alternatives,
  };
}

export interface StudioProfitabilityInput {
  classFormat: string;
  avgAttendees: number;
  capacity: number;
  feePerAttendeeArs: number;
  instructorCostArs: number;
  propWearCostArs: number;
  monthlyRetentionPct?: number;
  cancellationRatePct?: number;
}

export interface StudioProfitabilityResult {
  classFormat: string;
  grossRevenueArs: number;
  totalDirectCostArs: number;
  netMarginArs: number;
  marginPct: number;
  occupancyPct: number;
  breakEvenAttendees: number;
  healthSignal: 'Rentable y Sano' | 'Ajustar Ocupación' | 'Revisar Costos/Horario';
}

export function evaluateStudioClassProfitabilityAndRetentionPure(
  input: StudioProfitabilityInput
): StudioProfitabilityResult {
  const attendees = Math.max(0, Math.round(input.avgAttendees || 0));
  const cap = Math.max(1, Math.round(input.capacity || 15));
  const fee = Math.max(0, Number(input.feePerAttendeeArs || 0));
  const instr = Math.max(0, Number(input.instructorCostArs || 0));
  const wear = Math.max(0, Number(input.propWearCostArs || 0));

  const gross = Math.round(attendees * fee);
  const direct = Math.round(instr + wear);
  const net = gross - direct;
  const marginPct = gross > 0 ? Math.round((net / gross) * 100) : net < 0 ? -100 : 0;
  const occPct = Math.min(100, Math.round((attendees / cap) * 100));
  const breakEven = fee > 0 ? Math.ceil(direct / fee) : 0;

  let healthSignal: StudioProfitabilityResult['healthSignal'] = 'Rentable y Sano';
  if (net < 0 || occPct < 40 || (input.cancellationRatePct ?? 0) > 28) {
    healthSignal = 'Revisar Costos/Horario';
  } else if (occPct < 65 || marginPct < 25) {
    healthSignal = 'Ajustar Ocupación';
  }

  return {
    classFormat: input.classFormat,
    grossRevenueArs: gross,
    totalDirectCostArs: direct,
    netMarginArs: net,
    marginPct,
    occupancyPct: occPct,
    breakEvenAttendees: breakEven,
    healthSignal,
  };
}

// ============================================================================
// VALIDACIÓN DE DRAFT, WORKFLOW, CANDADO Y ENMIENDAS ADITIVAS
// ============================================================================
export function validateStage10DraftPure(params: {
  cap: Ax10CapabilityProfile;
  payload: Record<string, unknown>;
  actorRole: SportProRole | string;
  actorAx02Code?: string;
  sedeName?: string;
  disciplineOrService?: string;
  responsibleName?: string;
  isMinor?: boolean;
  guardianVerified?: boolean;
  guardianConsentVerified?: boolean;
  mediaUrl?: string;
}): { ok: boolean; errors: string[]; healthReferralTriggered: boolean } {
  const errors: string[] = [];

  if (isDerivedViewerStage10Pure(params.actorAx02Code)) {
    errors.push('El rol derivado AX-02-098 es de solo lectura y no puede crear ni editar registros.');
  }

  if (!String(params.sedeName || '').trim()) {
    errors.push('Indicá la sede institucional.');
  }
  if (!String(params.disciplineOrService || '').trim()) {
    errors.push('Indicá la disciplina o estudio correspondiente.');
  }
  if (!String(params.responsibleName || '').trim()) {
    errors.push('Indicá el instructor o responsable.');
  }

  if (!isHttpsMediaUrlStage10Pure(params.mediaUrl || String(params.payload.mediaUrl || ''))) {
    errors.push('La URL de video o foto referencial debe comenzar obligatoriamente con https:// (máx 300 caracteres).');
  }

  if (params.isMinor && !(params.guardianVerified && params.guardianConsentVerified)) {
    errors.push('Para participantes menores de edad es obligatorio verificar responsable legal y consentimiento firmado.');
  }

  const fullText = JSON.stringify(params.payload || {});
  if (FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE10.test(fullText)) {
    errors.push(
      'Bloqueado por límite profesional: el módulo no permite diagnósticos médicos, tratamientos kinésicos, rehabilitación clínica ni recetas automáticas.'
    );
  }

  for (const field of params.cap.fields) {
    if (field.required) {
      const val = params.payload[field.key];
      if (val === undefined || val === null || String(val).trim() === '') {
        errors.push(`Campo requerido: ${field.label}.`);
      }
    }
  }

  const discomfortFlag = Boolean(params.payload.discomfortFlag);

  return {
    ok: errors.length === 0,
    errors,
    healthReferralTriggered: Boolean(params.cap.requiresHealthReferralIfFlagged && discomfortFlag),
  };
}

export function computeStage10DerivedMetricsPure(
  ax10Code: string,
  payload: Record<string, unknown>
): Stage10DerivedMetrics {
  const cap = getStage10Capability(ax10Code);
  const categoryId = cap?.categoryId || '10.1';

  if (categoryId === '10.1' || categoryId === '10.2') {
    const discomfort = Boolean(payload.discomfortFlag);
    const dur = Number(payload.durationMin || payload.relaxDurationMin || 50);
    return {
      severity: discomfort ? 'alert' : 'ok',
      summaryLabel: discomfort ? 'Adaptación suave + sugerencia de Salud' : `Práctica guiada ${dur} min`,
      computedValues: {
        durationMin: dur,
        requiresHealthReferral: discomfort,
      },
      disclaimer: STAGE10_NON_CLINICAL_BOUNDARY_NOTICE,
    };
  }

  if (categoryId === '10.3') {
    const rpe = Number(payload.sessionRpe || 7);
    const ftpPct = Number(payload.avgFtpPct || 78);
    const brakeOut = String(payload.brakeStatus || '').includes('Fuera');
    return {
      severity: brakeOut ? 'alert' : rpe >= 9 ? 'warning' : 'ok',
      summaryLabel: brakeOut ? 'Unidad bloqueada para service' : `Ciclo ${ftpPct}% FTP · RPE ${rpe}`,
      computedValues: {
        sessionRpe: rpe,
        avgFtpPct: ftpPct,
        bikeOutOfService: brakeOut,
      },
      disclaimer: STAGE10_LOCAL_ANALYTICS_NOTICE,
    };
  }

  if (categoryId === '10.4') {
    const work = Number(payload.workSec || 40);
    const rest = Number(payload.restSec || 20);
    const rounds = Number(payload.rounds || 3);
    const stations = Number(payload.stationCount || payload.stationsPlanned || 5);
    const totalMin = Number((((work + rest) * stations * rounds) / 60).toFixed(1));
    return {
      severity: 'ok',
      summaryLabel: `${stations} estaciones x ${rounds}v · ${totalMin} min`,
      computedValues: {
        stations,
        rounds,
        totalDurationMin: totalMin,
      },
      disclaimer: STAGE10_LOCAL_ANALYTICS_NOTICE,
    };
  }

  if (categoryId === '10.5') {
    const bpm = Number(payload.bpm || 130);
    return {
      severity: 'ok',
      summaryLabel: `Ritmos ${bpm} BPM · Bloques 8/32`,
      computedValues: {
        bpm,
      },
      disclaimer: STAGE10_LOCAL_ANALYTICS_NOTICE,
    };
  }

  if (categoryId === '10.6') {
    const assigned = Number(payload.assignedWeeklyClasses || 10);
    const maxCap = Number(payload.maxWeeklyCap || 14);
    const overloaded = assigned > maxCap;
    return {
      severity: overloaded ? 'warning' : 'ok',
      summaryLabel: overloaded ? `Excede tope (${assigned}/${maxCap} clases)` : `Carga docente ${assigned}/${maxCap}`,
      computedValues: {
        assignedWeeklyClasses: assigned,
        maxWeeklyCap: maxCap,
        overloaded,
      },
      disclaimer: STAGE10_LOCAL_ANALYTICS_NOTICE,
    };
  }

  if (categoryId === '10.8') {
    const worn = Number(payload.wornUnits || 0);
    const total = Number(payload.unitsTotal || 0);
    const usable = Number(payload.unitsUsable || total);
    const shortage = total > 0 && usable < Math.ceil(total * 0.7);
    return {
      severity: worn >= 4 || shortage ? 'warning' : 'ok',
      summaryLabel: worn > 0 ? `${worn} unidad(es) con desgaste` : 'Sala y accesorios en regla',
      computedValues: {
        wornUnits: worn,
        usableRatioPct: total > 0 ? Math.round((usable / total) * 100) : 100,
      },
      disclaimer: STAGE10_LOCAL_ANALYTICS_NOTICE,
    };
  }

  if (categoryId === '10.10') {
    const avgAtt = Number(payload.avgAttendees || 0);
    const fee = Number(payload.feePerAttendeeArs || 0);
    const instrCost = Number(payload.instructorCostArs || 0);
    const wearCost = Number(payload.propWearCostArs || 0);
    if (fee > 0 || instrCost > 0) {
      const prof = evaluateStudioClassProfitabilityAndRetentionPure({
        classFormat: String(payload.classFormat || payload.title || 'Clase Estudio'),
        avgAttendees: avgAtt,
        capacity: Number(payload.capacity || 18),
        feePerAttendeeArs: fee,
        instructorCostArs: instrCost,
        propWearCostArs: wearCost,
      });
      return {
        severity: prof.netMarginArs < 0 ? 'alert' : prof.marginPct < 25 ? 'warning' : 'ok',
        summaryLabel: `Margen ARS$ ${prof.netMarginArs.toLocaleString('es-AR')} (${prof.marginPct}%)`,
        computedValues: {
          netMarginArs: prof.netMarginArs,
          marginPct: prof.marginPct,
          occupancyPct: prof.occupancyPct,
        },
        disclaimer: STAGE10_LOCAL_ANALYTICS_NOTICE,
      };
    }
  }

  return {
    severity: 'ok',
    summaryLabel: cap ? `${cap.title} · Operativo` : 'Registro válido',
    computedValues: {},
    disclaimer: STAGE10_LOCAL_ANALYTICS_NOTICE,
  };
}

export function transitionStage10WorkflowPure(params: {
  record: Stage10Record;
  nextStatus: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole | string;
  actorAx02Code?: string;
}): { ok: boolean; record?: Stage10Record; error?: string } {
  const cap = getStage10Capability(params.record.ax10Code);
  if (!cap) return { ok: false, error: 'Función no encontrada.' };

  if (params.record.isLocked) {
    return { ok: false, error: 'El registro está bloqueado. Utilizá una enmienda aditiva.' };
  }
  if (isDerivedViewerStage10Pure(params.actorAx02Code)) {
    return { ok: false, error: 'Rol derivante externo de solo lectura.' };
  }
  if (
    (params.nextStatus === 'Aprobado' || cap.requiresLeadershipApproval) &&
    !isLeadershipStage10Pure(params.actorRole, params.actorAx02Code)
  ) {
    return { ok: false, error: 'Solo Dirección o Dueño de Gimnasio puede aprobar/cambiar este estado.' };
  }

  const nowISO = new Date().toISOString();
  const updated: Stage10Record = {
    ...params.record,
    status: params.nextStatus,
    leadershipApproved:
      params.nextStatus === 'Aprobado' ? true : params.record.leadershipApproved,
    approvedByName:
      params.nextStatus === 'Aprobado' ? params.actorName : params.record.approvedByName,
    versionNumber: params.record.versionNumber + 1,
    updatedAtISO: nowISO,
    history: [
      {
        id: `h10_${Date.now()}`,
        atISO: nowISO,
        actorUid: params.actorUid,
        actorName: params.actorName,
        actorRole: String(params.actorRole),
        action: 'CAMBIO_ESTADO',
        summary: `${params.record.status} → ${params.nextStatus}`,
      },
      ...params.record.history,
    ].slice(0, 30),
  };

  return { ok: true, record: updated };
}

export function closeAndLockStage10RecordPure(params: {
  record: Stage10Record;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole | string;
  actorAx02Code?: string;
}): { ok: boolean; record?: Stage10Record; error?: string } {
  if (isDerivedViewerStage10Pure(params.actorAx02Code)) {
    return { ok: false, error: 'Rol derivado AX-02-098 no puede cerrar ni bloquear registros.' };
  }
  if (
    !isLeadershipStage10Pure(params.actorRole, params.actorAx02Code) &&
    !isInstructorOrStaffStage10Pure(params.actorRole, params.actorAx02Code)
  ) {
    return { ok: false, error: 'Solo instructores o dirección pueden bloquear este registro.' };
  }

  const nowISO = new Date().toISOString();
  const updated: Stage10Record = {
    ...params.record,
    isLocked: true,
    lockedAtISO: nowISO,
    lockedByName: params.actorName,
    status: params.record.status === 'Borrador' ? 'Cerrado' : params.record.status,
    versionNumber: params.record.versionNumber + 1,
    updatedAtISO: nowISO,
    history: [
      {
        id: `lk10_${Date.now()}`,
        atISO: nowISO,
        actorUid: params.actorUid,
        actorName: params.actorName,
        actorRole: String(params.actorRole),
        action: 'CIERRE_Y_BLOQUEO',
        summary: `Registro bloqueado por ${params.actorName}`,
      },
      ...params.record.history,
    ].slice(0, 30),
  };
  return { ok: true, record: updated };
}

export function appendStage10CorrectionPure(params: {
  record: Stage10Record;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole | string;
  actorAx02Code?: string;
  reason: string;
  correctionText: string;
}): { ok: boolean; record?: Stage10Record; error?: string } {
  if (!isLeadershipStage10Pure(params.actorRole, params.actorAx02Code)) {
    return { ok: false, error: 'Solo Dirección o Dueño del Estudio puede emitir enmiendas aditivas.' };
  }
  if (!params.reason.trim() || !params.correctionText.trim()) {
    return { ok: false, error: 'Indicá el motivo y el texto de la enmienda aditiva.' };
  }
  if (FORBIDDEN_CLINICAL_AUTO_REGEX_STAGE10.test(`${params.reason} ${params.correctionText}`)) {
    return { ok: false, error: 'La enmienda infringe los límites no clínicos del módulo.' };
  }

  const nowISO = new Date().toISOString();
  const correction: Stage10CorrectionEntry = {
    id: `c10_${Date.now()}`,
    atISO: nowISO,
    actorUid: params.actorUid,
    actorName: params.actorName,
    actorRole: String(params.actorRole),
    reason: params.reason.trim(),
    correctionText: params.correctionText.trim(),
  };

  const updated: Stage10Record = {
    ...params.record,
    corrections: [correction, ...params.record.corrections],
    versionNumber: params.record.versionNumber + 1,
    updatedAtISO: nowISO,
    history: [
      {
        id: `hc10_${Date.now()}`,
        atISO: nowISO,
        actorUid: params.actorUid,
        actorName: params.actorName,
        actorRole: String(params.actorRole),
        action: 'ENMIENDA_ADITIVA',
        summary: `${correction.reason}: ${correction.correctionText.slice(0, 80)}`,
      },
      ...params.record.history,
    ].slice(0, 30),
  };
  return { ok: true, record: updated };
}

// ============================================================================
// PREVIEW DE CARGA MASIVA, EXPORTACIÓN MINIMIZADA Y ANALÍTICA DE ESTUDIO
// ============================================================================
export interface Stage10BatchRowInput {
  title: string;
  sedeName?: string;
  disciplineOrService?: string;
  responsibleName?: string;
  participantName?: string;
  payload?: Record<string, unknown>;
}

export interface Stage10BatchPreviewResult {
  validRows: Array<{ rowNumber: number; title: string; payload: Record<string, unknown> }>;
  invalidRows: Array<{ rowNumber: number; title: string; errors: string[] }>;
}

export function buildStage10BatchPreviewPure(params: {
  ax10Code: string;
  actorRole: SportProRole | string;
  actorAx02Code?: string;
  rows: Stage10BatchRowInput[];
}): Stage10BatchPreviewResult {
  const cap = getStage10Capability(params.ax10Code);
  const validRows: Stage10BatchPreviewResult['validRows'] = [];
  const invalidRows: Stage10BatchPreviewResult['invalidRows'] = [];

  if (!cap) {
    return {
      validRows: [],
      invalidRows: [{ rowNumber: 1, title: 'Capacidad inválida', errors: ['Código AX-10 desconocido.'] }],
    };
  }

  params.rows.forEach((row, idx) => {
    const payload = { ...(row.payload || {}), title: row.title };
    const check = validateStage10DraftPure({
      cap,
      payload,
      actorRole: params.actorRole,
      actorAx02Code: params.actorAx02Code,
      sedeName: row.sedeName || 'Sede Central',
      disciplineOrService: row.disciplineOrService || cap.categoryTitle,
      responsibleName: row.responsibleName || 'Instructor Estudio',
    });
    if (check.ok) {
      validRows.push({ rowNumber: idx + 1, title: row.title, payload });
    } else {
      invalidRows.push({ rowNumber: idx + 1, title: row.title || `Fila #${idx + 1}`, errors: check.errors });
    }
  });

  return { validRows, invalidRows };
}

export interface MinimizedStage10ExportRow {
  codigo: string;
  categoria: string;
  titulo: string;
  disciplina: string;
  sede: string;
  participante: string;
  dniEnmascarado: string;
  estado: string;
  resumenCalculado: string;
  fecha: string;
}

export function buildMinimizedStage10ExportPure(
  records: Stage10Record[],
  viewer: Stage10ViewerContext
): MinimizedStage10ExportRow[] {
  return records
    .map((r) => sanitizeStage10RecordForViewerPure(r, viewer))
    .filter((r): r is Stage10Record => Boolean(r))
    .map((r) => ({
      codigo: r.ax10Code,
      categoria: r.categoryId,
      titulo: String(r.payload.title || r.ax10Code),
      disciplina: r.disciplineOrService,
      sede: r.sedeName,
      participante: r.participantName || 'Grupo / Sala',
      dniEnmascarado: maskDniStage10Pure(r.participantDniMasked),
      estado: r.isLocked ? `${r.status} (Bloqueado)` : r.status,
      resumenCalculado: r.derivedMetrics?.summaryLabel || '-',
      fecha: r.updatedAtISO.slice(0, 10),
    }));
}

export interface Stage10AnalyticsSnapshot {
  totalRecords: number;
  lockedCount: number;
  healthReferralAlerts: number;
  byCategory: Array<{ categoryId: Ax10CategoryId; shortTitle: string; count: number }>;
  occupancyByDiscipline: Array<{ discipline: string; occupancyPct: number; marginArs: number }>;
}

export function computeStage10AnalyticsPure(records: Stage10Record[]): Stage10AnalyticsSnapshot {
  const catCounts = new Map<Ax10CategoryId, number>();
  for (const r of records) {
    catCounts.set(r.categoryId, (catCounts.get(r.categoryId) || 0) + 1);
  }

  const byCategory = [
    { categoryId: '10.1' as const, shortTitle: 'Pilates', count: catCounts.get('10.1') || 0 },
    { categoryId: '10.2' as const, shortTitle: 'Yoga', count: catCounts.get('10.2') || 0 },
    { categoryId: '10.3' as const, shortTitle: 'Ciclismo', count: catCounts.get('10.3') || 0 },
    { categoryId: '10.4' as const, shortTitle: 'Funcional', count: catCounts.get('10.4') || 0 },
    { categoryId: '10.5' as const, shortTitle: 'Ritmos', count: catCounts.get('10.5') || 0 },
    { categoryId: '10.6' as const, shortTitle: 'Instructores', count: catCounts.get('10.6') || 0 },
    { categoryId: '10.7' as const, shortTitle: 'Experiencia', count: catCounts.get('10.7') || 0 },
    { categoryId: '10.8' as const, shortTitle: 'Salas/Props', count: catCounts.get('10.8') || 0 },
    { categoryId: '10.9' as const, shortTitle: 'Talleres', count: catCounts.get('10.9') || 0 },
    { categoryId: '10.10' as const, shortTitle: 'Gestión', count: catCounts.get('10.10') || 0 },
  ];

  const defaultFormats = [
    { discipline: 'Pilates Reformer', occupancyPct: 88, marginArs: 64500 },
    { discipline: 'Ciclismo Indoor', occupancyPct: 79, marginArs: 52000 },
    { discipline: 'Funcional Grupo', occupancyPct: 84, marginArs: 58200 },
    { discipline: 'Yoga & Movilidad', occupancyPct: 74, marginArs: 41800 },
    { discipline: 'Danza & Ritmos', occupancyPct: 77, marginArs: 44600 },
  ];

  return {
    totalRecords: records.length,
    lockedCount: records.filter((r) => Boolean(r.isLocked)).length,
    healthReferralAlerts: records.filter((r) => Boolean(r.healthReferralRequired)).length,
    byCategory,
    occupancyByDiscipline: defaultFormats,
  };
}

// ============================================================================
// SEMILLAS INICIALES REALISTAS POR INSTITUCIÓN (SIN DATOS CLÍNICOS INVENTADOS)
// ============================================================================
export function buildDevSeedStage10Records(institutionId: string): Stage10Record[] {
  const now = new Date().toISOString();
  const seeds: Array<{
    id: string;
    ax10Code: string;
    sedeName: string;
    disciplineOrService: string;
    responsibleName: string;
    participantName?: string;
    participantDniMasked?: string;
    status: string;
    isMinor?: boolean;
    guardianVerified?: boolean;
    guardianConsentVerified?: boolean;
    payload: Record<string, unknown>;
  }> = [
    {
      id: `${institutionId}_ax10_seed_002`,
      ax10Code: 'AX-10-002',
      sedeName: 'Estudio Central',
      disciplineOrService: 'Pilates Reformer',
      responsibleName: 'Prof. Sofía Pellegrini',
      status: 'Publicado',
      payload: {
        title: 'Reformer Control & Postura · Nivel Inicial/Intermedio',
        reformerCount: 8,
        footbarPosition: 'Media',
        blocksSummary: 'Footwork 2R+1A · Cien en correas 1R+1A · Long Stretch 1R+1Am',
        notes: 'Incluir almohadilla cervical opcional.',
      },
    },
    {
      id: `${institutionId}_ax10_seed_011`,
      ax10Code: 'AX-10-011',
      sedeName: 'Sala Calma Piso 2',
      disciplineOrService: 'Yoga & Movimiento Consciente',
      responsibleName: 'Inst. Camila Ferreyra',
      status: 'Publicado',
      payload: {
        title: 'Hatha Fluido + Movilidad Torácica (55 min)',
        yogaStyle: 'Hatha',
        sessionPace: 'Moderado Fluido',
        durationMin: 55,
        notes: 'Disponer 2 bloques de corcho y 1 correa por mat.',
      },
    },
    {
      id: `${institutionId}_ax10_seed_021`,
      ax10Code: 'AX-10-021',
      sedeName: 'Sala Cycling LED',
      disciplineOrService: 'Ciclismo Indoor',
      responsibleName: 'Inst. Tomás Rivarola',
      status: 'En Curso',
      payload: {
        title: 'Ruta Costera 45m · Cadencia & Puertos Z3-Z5',
        profileName: 'Ruta Costera 45m',
        totalMinutes: 45,
        avgFtpPct: 82,
        rpmRange: '82-105 RPM',
        sessionRpe: 8,
      },
    },
    {
      id: `${institutionId}_ax10_seed_031`,
      ax10Code: 'AX-10-031',
      sedeName: 'Box Funcional Principal',
      disciplineOrService: 'Entrenamiento Funcional Grupo',
      responsibleName: 'PF Nicolás Ibarra',
      status: 'Publicado',
      payload: {
        title: 'Circuito 5 Estaciones · 40s/20s x 4 Vueltas',
        stationCount: 5,
        rounds: 4,
        workSec: 40,
        restSec: 20,
        notes: 'Variante pareja IGo-YouGo habilitada para cupo completo de 16 alumnos.',
      },
    },
    {
      id: `${institutionId}_ax10_seed_044`,
      ax10Code: 'AX-10-044',
      sedeName: 'Salón Espejos',
      disciplineOrService: 'Danza Fitness & Ritmos',
      responsibleName: 'Inst. Valeria Méndez',
      status: 'Publicado',
      payload: {
        title: 'Mix Latino 132 BPM · Bloques 32 Tiempos + Opción Bajo Impacto',
        countsPerBlock: '4 bloques de 8 (32 tiempos)',
        bpm: 132,
        cueingNotes: '1-8 Paso base + brazo · 9-16 Grapevine · 17-24 Mambo · 25-32 Giro sin salto',
      },
    },
    {
      id: `${institutionId}_ax10_seed_052`,
      ax10Code: 'AX-10-052',
      sedeName: 'Estudio Central',
      disciplineOrService: 'Programación Instructores',
      responsibleName: 'Coordinación Estudio',
      status: 'Publicado',
      payload: {
        title: 'Suplencia Pilates Reformer 19:00 hs · Cubierta con Backup',
        absentInstructor: 'Prof. Sofía Pellegrini',
        substituteInstructor: 'Prof. Lucía Ávalos',
        classDate: now.slice(0, 10),
        reason: 'Capacitación técnica en sede norte',
      },
    },
    {
      id: `${institutionId}_ax10_seed_063`,
      ax10Code: 'AX-10-063',
      sedeName: 'Estudio Central',
      disciplineOrService: 'Experiencia Participantes',
      responsibleName: 'Recepción & Instructores',
      participantName: 'Luciana Benítez',
      participantDniMasked: '••••418',
      status: 'Publicado',
      payload: {
        title: 'Guía Primera Clase · Pilates Reformer & Cycling',
        discipline: 'Pilates Reformer',
        itemsRequired: 'Medias antideslizantes, toalla chica y botella 750ml',
        guideContent: 'Llegar 10 minutos antes para ajustar barra de pies, resortes y altura de sillín.',
      },
    },
    {
      id: `${institutionId}_ax10_seed_075`,
      ax10Code: 'AX-10-075',
      sedeName: 'Sala Calma Piso 2',
      disciplineOrService: 'Salas & Materiales',
      responsibleName: 'Equipo Operativo Sala',
      status: 'Cerrado',
      payload: {
        title: 'Higiene Lote Post-Turno 18:00 hs',
        roomName: 'Sala Calma + Cycling',
        sanitizedBatch: '22 mats + 18 aros mágicos + 20 manillares de bici',
        disinfectantOk: true,
      },
    },
    {
      id: `${institutionId}_ax10_seed_081`,
      ax10Code: 'AX-10-081',
      sedeName: 'Estudio Central',
      disciplineOrService: 'Talleres & Experiencias',
      responsibleName: 'Dirección Estudio',
      status: 'Publicado',
      payload: {
        title: 'Masterclass Sábado · Movilidad Torácica & Vinyasa Invitado',
        masterclassTitle: 'Movilidad & Vinyasa 90m',
        guestInstructor: 'Maestro Invitado Martín Cabrera',
        eventDate: now.slice(0, 10),
        capacity: 24,
      },
    },
    {
      id: `${institutionId}_ax10_seed_094`,
      ax10Code: 'AX-10-094',
      sedeName: 'Estudio Central',
      disciplineOrService: 'Gestión del Estudio',
      responsibleName: 'Dueño de Gimnasio',
      status: 'Aprobado',
      payload: {
        title: 'Rentabilidad Unitaria · Clase Pilates Reformer Horario Central',
        classFormat: 'Pilates Reformer',
        avgAttendees: 8,
        capacity: 8,
        feePerAttendeeArs: 9500,
        instructorCostArs: 16500,
        propWearCostArs: 2800,
      },
    },
  ];

  return seeds.map((s) => {
    const cap = getStage10Capability(s.ax10Code)!;
    return {
      id: s.id,
      institutionId,
      ax10Code: cap.code,
      categoryId: cap.categoryId,
      sedeName: s.sedeName,
      disciplineOrService: s.disciplineOrService,
      responsibleName: s.responsibleName,
      participantName: s.participantName,
      participantDniMasked: s.participantDniMasked,
      status: s.status,
      privacyTier: cap.privacyTier,
      protectionLevel: cap.protectionLevel,
      isMinor: Boolean(s.isMinor),
      guardianVerified: Boolean(s.guardianVerified),
      guardianConsentVerified: Boolean(s.guardianConsentVerified),
      leadershipApproved: s.status === 'Aprobado',
      healthReferralRequired: false,
      isLocked: false,
      payload: s.payload,
      derivedMetrics: computeStage10DerivedMetricsPure(cap.code, s.payload),
      versionNumber: 1,
      corrections: [],
      accessLogs: [],
      history: [
        {
          id: `seed10_${cap.code}`,
          atISO: now,
          actorUid: 'system_seed',
          actorName: s.responsibleName,
          actorRole: 'Profesor',
          action: 'INICIALIZACION',
          summary: `${cap.code} · ${String(s.payload.title || cap.title)}`,
        },
      ],
      createdByUid: 'system_seed',
      createdByName: s.responsibleName,
      createdByRole: 'Profesor',
      createdAtISO: now,
      updatedAtISO: now,
    };
  });
}

export { ATHLONIX_STAGE10_CAPABILITIES };
