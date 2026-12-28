import { setCloudLocalItem } from './cloudLocalWrite';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  MacrocyclePlan,
  MesocycleBlock,
  MicrocycleWeek,
  PlanStatus,
  PlanTemplate,
  PlannedSession,
  TrainingPlan,
  addDaysISO,
  diffDaysISO,
  getMondayISO,
  getWeekDayShortFromISO,
} from './planningUtils';

export type PhysicalCapacityCategory =
  | 'Fuerza'
  | 'Resistencia'
  | 'Velocidad'
  | 'Potencia'
  | 'Flexibilidad'
  | 'Coordinación'
  | 'Agilidad'
  | 'Equilibrio'
  | 'Capacidades Técnicas'
  | 'Capacidades Tácticas';

export const PHYSICAL_CAPACITIES_CATALOG: PhysicalCapacityCategory[] = [
  'Fuerza',
  'Resistencia',
  'Velocidad',
  'Potencia',
  'Flexibilidad',
  'Coordinación',
  'Agilidad',
  'Equilibrio',
  'Capacidades Técnicas',
  'Capacidades Tácticas',
];

export type ObjectiveStatus = 'Pendiente' | 'En Progreso' | 'Cumplido' | 'Atrasado';

export interface PlanningObjective {
  id: string;
  planId: string;
  periodId?: string;
  athleteId?: string;
  athleteName?: string;
  categoryId?: string;
  capacity: PhysicalCapacityCategory;
  title: string;
  description: string;
  indicatorName: string;
  baselineValue: string;
  currentValue: string;
  targetValue: string;
  unit: string;
  progressPct: number;
  targetDateISO: string;
  responsible: string;
  status: ObjectiveStatus;
  updatedAtISO: string;
}

export type CompetitionEventKind =
  | 'Competencia'
  | 'Torneo'
  | 'Partido'
  | 'Encuentro'
  | 'Concentración'
  | 'Evento Deportivo'
  | 'Fecha Importante';

export interface PlanningCompetitionEvent {
  id: string;
  planId?: string;
  macrocycleId?: string;
  mesocycleId?: string;
  categoryId?: string;
  categoryName: string;
  discipline: string;
  kind: CompetitionEventKind;
  title: string;
  dateISO: string;
  endDateISO?: string;
  timeRange: string;
  venue: string;
  opponentOrDetail: string;
  preObjectives: string[];
  resultSummary: string;
  scoreOrMark: string;
  status: 'Programado' | 'En Curso' | 'Finalizado' | 'Suspendido';
  observations: string;
  updatedAtISO: string;
}

export interface PlanningEvaluationLink {
  id: string;
  planId?: string;
  periodId?: string;
  objectiveId?: string;
  athleteId: string;
  athleteName: string;
  categoryName: string;
  battery: string;
  testName: string;
  scheduledDateISO: string;
  status: 'Pendiente' | 'Realizada';
  linkedSaludEvaluationId?: string;
  notes?: string;
  createdAtISO: string;
}

export interface PlanningAthleteNote {
  id: string;
  athleteId: string;
  athleteName: string;
  planId?: string;
  dateISO: string;
  author: string;
  authorRole: string;
  focusArea: 'Físico' | 'Técnico' | 'Táctico' | 'Carga / Bienestar' | 'General';
  note: string;
}

export type ResourceItemKind =
  | 'sesion'
  | 'microciclo'
  | 'mesociclo'
  | 'modelo_plan'
  | 'documento'
  | 'audiovisual';

export interface PlanningResourceItem {
  id: string;
  kind: ResourceItemKind;
  title: string;
  discipline: string;
  categoryName: string;
  description: string;
  tags: string[];
  isFavorite: boolean;
  url?: string;
  payload?: Record<string, unknown>;
  createdBy: string;
  createdAtISO: string;
}

export interface PlanningAlertConfig {
  upcomingDaysThreshold: number;
  periodEndingDaysThreshold: number;
  highLoadAuThreshold: number;
  acwrDeviationRatio: number;
  maxDaysWithoutLog: number;
  enableScheduleConflictAlerts: boolean;
  enableMissingCoachAlerts: boolean;
}

export interface PlanningAlertResolution {
  resolvedAtISO: string;
  resolvedBy: string;
  note?: string;
}

export interface PlanningAuditEntry {
  id: string;
  timestampISO: string;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: 'plan' | 'period' | 'session' | 'objective' | 'competition' | 'execution' | 'alert' | 'permission' | 'resource';
  entityId: string;
  entityName: string;
  detail: string;
}

export interface PlanningHubV3State {
  objectives: PlanningObjective[];
  competitions: PlanningCompetitionEvent[];
  evaluationLinks: PlanningEvaluationLink[];
  athleteNotes: PlanningAthleteNote[];
  resources: PlanningResourceItem[];
  alertConfig: PlanningAlertConfig;
  resolvedAlerts: Record<string, PlanningAlertResolution>;
  auditLogs: PlanningAuditEntry[];
  updatedAtISO: string;
}

export interface ComputedPlanningAlert {
  key: string;
  severity: 'critical' | 'warning' | 'info';
  category:
    | 'inicio_proximo'
    | 'periodo_por_finalizar'
    | 'sesion_sin_completar'
    | 'evaluacion_pendiente'
    | 'objetivo_atrasado'
    | 'conflicto_horario'
    | 'sin_responsable'
    | 'carga_desviacion';
  title: string;
  description: string;
  targetTab: string;
  entityId?: string;
  dateISO?: string;
  resolved?: PlanningAlertResolution;
}

export const DEFAULT_PLANNING_ALERT_CONFIG: PlanningAlertConfig = {
  upcomingDaysThreshold: 7,
  periodEndingDaysThreshold: 7,
  highLoadAuThreshold: 2800,
  acwrDeviationRatio: 1.35,
  maxDaysWithoutLog: 5,
  enableScheduleConflictAlerts: true,
  enableMissingCoachAlerts: true,
};

export function buildEmptyPlanningHubV3(): PlanningHubV3State {
  return {
    objectives: [],
    competitions: [],
    evaluationLinks: [],
    athleteNotes: [],
    resources: [],
    alertConfig: { ...DEFAULT_PLANNING_ALERT_CONFIG },
    resolvedAlerts: {},
    auditLogs: [],
    updatedAtISO: new Date().toISOString(),
  };
}

export function getPlanningHubV3StorageKey(institutionId: string): string {
  return `sportpro_planning_hub_v3_${institutionId}`;
}

export function loadPlanningHubV3(institutionId: string): PlanningHubV3State {
  const empty = buildEmptyPlanningHubV3();
  try {
    const raw = localStorage.getItem(getPlanningHubV3StorageKey(institutionId));
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<PlanningHubV3State>;
    return {
      objectives: Array.isArray(parsed.objectives) ? parsed.objectives : [],
      competitions: Array.isArray(parsed.competitions) ? parsed.competitions : [],
      evaluationLinks: Array.isArray(parsed.evaluationLinks) ? parsed.evaluationLinks : [],
      athleteNotes: Array.isArray(parsed.athleteNotes) ? parsed.athleteNotes : [],
      resources: Array.isArray(parsed.resources) ? parsed.resources : [],
      alertConfig: parsed.alertConfig
        ? { ...DEFAULT_PLANNING_ALERT_CONFIG, ...parsed.alertConfig }
        : { ...DEFAULT_PLANNING_ALERT_CONFIG },
      resolvedAlerts:
        parsed.resolvedAlerts && typeof parsed.resolvedAlerts === 'object'
          ? parsed.resolvedAlerts
          : {},
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
      updatedAtISO: parsed.updatedAtISO || empty.updatedAtISO,
    };
  } catch {
    return empty;
  }
}

export function savePlanningHubV3(institutionId: string, state: PlanningHubV3State): void {
  try {
    setCloudLocalItem(getPlanningHubV3StorageKey(institutionId), JSON.stringify(state));
  } catch {
    // ignore storage quota
  }
}

function stripUndefinedDeep<T>(val: T): T {
  if (Array.isArray(val)) return val.map(stripUndefinedDeep) as unknown as T;
  if (val && typeof val === 'object') {
    const proto = Object.getPrototypeOf(val);
    if (proto !== Object.prototype && proto !== null) return val;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) out[k] = stripUndefinedDeep(v);
    }
    return out as T;
  }
  return val;
}

export async function loadPlanningHubV3FromFirestore(
  institutionId: string
): Promise<PlanningHubV3State | null> {
  if (!auth.currentUser?.uid || !auth.currentUser?.emailVerified || !institutionId) {
    return null;
  }
  const docId = `planning_hub_v3_${institutionId.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
  const path = `institutions/${institutionId}/dynamic_module_records/${docId}`;
  try {
    const snap = await getDoc(doc(db, 'institutions', institutionId, 'dynamic_module_records', docId));
    if (!snap.exists()) return null;
    const raw = snap.data()?.data as Partial<PlanningHubV3State> | undefined;
    if (!raw || typeof raw !== 'object') return null;
    const merged: PlanningHubV3State = {
      objectives: Array.isArray(raw.objectives) ? raw.objectives : [],
      competitions: Array.isArray(raw.competitions) ? raw.competitions : [],
      evaluationLinks: Array.isArray(raw.evaluationLinks) ? raw.evaluationLinks : [],
      athleteNotes: Array.isArray(raw.athleteNotes) ? raw.athleteNotes : [],
      resources: Array.isArray(raw.resources) ? raw.resources : [],
      alertConfig: raw.alertConfig
        ? { ...DEFAULT_PLANNING_ALERT_CONFIG, ...raw.alertConfig }
        : { ...DEFAULT_PLANNING_ALERT_CONFIG },
      resolvedAlerts:
        raw.resolvedAlerts && typeof raw.resolvedAlerts === 'object'
          ? raw.resolvedAlerts
          : {},
      auditLogs: Array.isArray(raw.auditLogs) ? raw.auditLogs : [],
      updatedAtISO: raw.updatedAtISO || new Date().toISOString(),
    };
    savePlanningHubV3(institutionId, merged);
    return merged;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function syncPlanningHubV3ToFirestore(
  institutionId: string,
  state: PlanningHubV3State
): Promise<void> {
  if (!auth.currentUser?.uid || !auth.currentUser?.emailVerified || !institutionId) {
    return;
  }
  const docId = `planning_hub_v3_${institutionId.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
  const path = `institutions/${institutionId}/dynamic_module_records/${docId}`;
  const ref = doc(db, 'institutions', institutionId, 'dynamic_module_records', docId);
  const cleanData = stripUndefinedDeep({
    ...state,
    auditLogs: state.auditLogs.slice(0, 120),
  });
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        data: cleanData,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: docId,
        institutionId,
        moduleId: 'planning_hub_v3',
        category: 'planificaciones',
        subcategory: 'hub_v3',
        ownerUid: auth.currentUser.uid,
        ownerName: auth.currentUser.displayName || 'Cuerpo Técnico',
        data: cleanData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function computeEffectivePlanStatus(plan: TrainingPlan, todayISO: string): PlanStatus {
  if (plan.status === 'Archivada') return 'Archivada';
  if (plan.status === 'Finalizada') return 'Finalizada';
  if (plan.status === 'Borrador') return 'Borrador';
  if (plan.status === 'Pendiente') return 'Pendiente';
  if (plan.endDateISO < todayISO) return 'Finalizada';
  return plan.status;
}

export function computePlanningAlerts(params: {
  todayISO: string;
  plans: TrainingPlan[];
  macrocycles: MacrocyclePlan[];
  mesocycles: MesocycleBlock[];
  microcycles: MicrocycleWeek[];
  sessions: PlannedSession[];
  objectives: PlanningObjective[];
  evaluationLinks: PlanningEvaluationLink[];
  executions: Array<{ dateISO: string; actualLoadAu: number; sessionId: string }>;
  config: PlanningAlertConfig;
  resolvedAlerts: Record<string, PlanningAlertResolution>;
}): ComputedPlanningAlert[] {
  const {
    todayISO,
    plans,
    mesocycles,
    microcycles,
    sessions,
    objectives,
    evaluationLinks,
    executions,
    config,
    resolvedAlerts,
  } = params;

  const alerts: ComputedPlanningAlert[] = [];
  const upcomingLimitISO = addDaysISO(todayISO, Math.max(1, config.upcomingDaysThreshold));
  const endingLimitISO = addDaysISO(todayISO, Math.max(1, config.periodEndingDaysThreshold));

  // 1. Planificaciones próximas a comenzar & sin responsable
  plans.forEach((plan) => {
    if (plan.status === 'Archivada' || plan.status === 'Finalizada') return;
    if (plan.startDateISO >= todayISO && plan.startDateISO <= upcomingLimitISO) {
      const key = `plan_start_${plan.id}`;
      alerts.push({
        key,
        severity: 'info',
        category: 'inicio_proximo',
        title: `Planificación próxima a comenzar: ${plan.name}`,
        description: `Inicia el ${plan.startDateISO} (${plan.sport} · ${plan.categoryName}).`,
        targetTab: 'planificaciones',
        entityId: plan.id,
        dateISO: plan.startDateISO,
        resolved: resolvedAlerts[key],
      });
    }
    if (config.enableMissingCoachAlerts && (!plan.headCoach?.trim() || plan.headCoach === 'Sin asignar')) {
      const key = `plan_nocoach_${plan.id}`;
      alerts.push({
        key,
        severity: 'warning',
        category: 'sin_responsable',
        title: `Planificación sin responsable asignado`,
        description: `"${plan.name}" no tiene un entrenador responsable definido.`,
        targetTab: 'planificaciones',
        entityId: plan.id,
        resolved: resolvedAlerts[key],
      });
    }
  });

  // 2. Períodos (microciclos / mesociclos) por finalizar
  microcycles.forEach((mic) => {
    if (mic.status === 'Completado') return;
    if (mic.endDateISO >= todayISO && mic.endDateISO <= endingLimitISO) {
      const key = `micro_end_${mic.id}`;
      alerts.push({
        key,
        severity: 'info',
        category: 'periodo_por_finalizar',
        title: `Período por finalizar: ${mic.name}`,
        description: `Finaliza el ${mic.endDateISO} (${mic.microType}). Revisar carga y cierre.`,
        targetTab: 'periodizacion',
        entityId: mic.id,
        dateISO: mic.endDateISO,
        resolved: resolvedAlerts[key],
      });
    }
  });

  mesocycles.forEach((mes) => {
    if (mes.endDateISO && mes.endDateISO >= todayISO && mes.endDateISO <= endingLimitISO) {
      const key = `meso_end_${mes.id}`;
      alerts.push({
        key,
        severity: 'info',
        category: 'periodo_por_finalizar',
        title: `Etapa por finalizar: ${mes.name}`,
        description: `${mes.phase} concluye el ${mes.endDateISO}.`,
        targetTab: 'periodizacion',
        entityId: mes.id,
        dateISO: mes.endDateISO,
        resolved: resolvedAlerts[key],
      });
    }
  });

  // 3. Sesiones pasadas sin completar
  sessions.forEach((ses) => {
    if (ses.isRestDay) return;
    if (ses.dateISO < todayISO && ses.status !== 'Completada') {
      const key = `ses_incomplete_${ses.id}`;
      alerts.push({
        key,
        severity: 'warning',
        category: 'sesion_sin_completar',
        title: `Sesión sin completar: ${ses.title}`,
        description: `Programada para el ${ses.dateISO} (${ses.categoryName}) aún figura como "${ses.status}".`,
        targetTab: 'sesiones',
        entityId: ses.id,
        dateISO: ses.dateISO,
        resolved: resolvedAlerts[key],
      });
    }
  });

  // 4. Evaluaciones pendientes
  evaluationLinks.forEach((ev) => {
    if (ev.status === 'Pendiente') {
      const overdue = ev.scheduledDateISO < todayISO;
      const key = `eval_pending_${ev.id}`;
      alerts.push({
        key,
        severity: overdue ? 'critical' : 'warning',
        category: 'evaluacion_pendiente',
        title: `Evaluación pendiente: ${ev.testName}`,
        description: `${ev.athleteName} (${ev.categoryName}) · Fecha prevista ${ev.scheduledDateISO}.`,
        targetTab: 'deportistas',
        entityId: ev.id,
        dateISO: ev.scheduledDateISO,
        resolved: resolvedAlerts[key],
      });
    }
  });

  // 5. Objetivos atrasados
  objectives.forEach((obj) => {
    if (obj.status !== 'Cumplido' && (obj.status === 'Atrasado' || obj.targetDateISO < todayISO)) {
      const key = `obj_overdue_${obj.id}`;
      alerts.push({
        key,
        severity: 'critical',
        category: 'objetivo_atrasado',
        title: `Objetivo atrasado: ${obj.title}`,
        description: `${obj.capacity} · Fecha prevista ${obj.targetDateISO} · Avance ${obj.progressPct}%.`,
        targetTab: 'objetivos_cargas',
        entityId: obj.id,
        dateISO: obj.targetDateISO,
        resolved: resolvedAlerts[key],
      });
    }
  });

  // 6. Conflictos de horarios / sedes entre sesiones en la misma fecha y franja
  if (config.enableScheduleConflictAlerts) {
    for (let i = 0; i < sessions.length; i++) {
      for (let j = i + 1; j < sessions.length; j++) {
        const a = sessions[i];
        const b = sessions[j];
        if (a.isRestDay || b.isRestDay) continue;
        if (a.dateISO !== b.dateISO) continue;
        if (a.timeRange !== b.timeRange) continue;
        const sameVenue = Boolean(a.venue && b.venue && a.venue.toLowerCase() === b.venue.toLowerCase());
        const sameCoach = Boolean(a.responsible && b.responsible && a.responsible.toLowerCase() === b.responsible.toLowerCase());
        if (sameVenue || sameCoach) {
          const key = `conflict_${a.id}_${b.id}`;
          alerts.push({
            key,
            severity: 'critical',
            category: 'conflicto_horario',
            title: `Conflicto de horario (${a.dateISO} · ${a.timeRange})`,
            description: `${a.title} y ${b.title} coinciden en ${sameVenue ? `espacio "${a.venue}"` : `entrenador "${a.responsible}"`}.`,
            targetTab: 'calendario',
            entityId: a.id,
            dateISO: a.dateISO,
            resolved: resolvedAlerts[key],
          });
        }
      }
    }
  }

  // 7. Carga semanal elevada o desviación entre planificado y realizado
  const currentMonday = getMondayISO(new Date(`${todayISO}T12:00:00`));
  const currentSunday = addDaysISO(currentMonday, 6);
  const weekSessions = sessions.filter((s) => !s.isRestDay && s.dateISO >= currentMonday && s.dateISO <= currentSunday);
  const weekPlannedAu = weekSessions.reduce((acc, s) => acc + (s.loadAu || 0), 0);
  if (weekPlannedAu > config.highLoadAuThreshold) {
    const key = `load_high_${currentMonday}`;
    alerts.push({
      key,
      severity: 'warning',
      category: 'carga_desviacion',
      title: `Carga semanal elevada (${weekPlannedAu} AU)`,
      description: `Supera el umbral configurado de ${config.highLoadAuThreshold} AU para la semana del ${currentMonday}.`,
      targetTab: 'objetivos_cargas',
      dateISO: currentMonday,
      resolved: resolvedAlerts[key],
    });
  }

  if (weekSessions.length > 0 && executions.length === 0) {
    const key = `load_nologs_${currentMonday}`;
    alerts.push({
      key,
      severity: 'info',
      category: 'carga_desviacion',
      title: `Sesiones sin registros de carga realizada`,
      description: `Hay ${weekSessions.length} sesiones programadas esta semana sin registros de RPE/carga.`,
      targetTab: 'objetivos_cargas',
      dateISO: currentMonday,
      resolved: resolvedAlerts[key],
    });
  }

  return alerts.sort((a, b) => {
    const aRes = a.resolved ? 1 : 0;
    const bRes = b.resolved ? 1 : 0;
    if (aRes !== bRes) return aRes - bRes;
    const sevWeight = { critical: 0, warning: 1, info: 2 };
    return sevWeight[a.severity] - sevWeight[b.severity];
  });
}

export function buildPlanFromTemplateAssistant(params: {
  institutionId: string;
  institutionName: string;
  name: string;
  sport: string;
  sportId?: string;
  categoryId: string;
  categoryName: string;
  groupName: string;
  season: string;
  year: number;
  headCoach: string;
  fitnessCoach: string;
  startDateISO: string;
  endDateISO: string;
  generalObjective: string;
  actorName: string;
  template?: PlanTemplate | null;
}): {
  plan: TrainingPlan;
  macro: MacrocyclePlan;
  mesos: MesocycleBlock[];
  sessions: PlannedSession[];
} {
  const now = new Date().toISOString();
  const planId = `${params.institutionId}_plan_${Date.now()}`;
  const macroId = `macro_${Date.now()}`;
  const safeEnd = params.endDateISO < params.startDateISO ? params.startDateISO : params.endDateISO;
  const totalDays = diffDaysISO(params.startDateISO, safeEnd);
  const weeksCount = Math.max(1, Math.ceil(totalDays / 7));

  const plan: TrainingPlan = {
    id: planId,
    code: `PLN-${params.year}-${String(Math.floor(100 + Math.random() * 899))}`,
    name: params.name.trim() || `Planificación ${params.categoryName}`,
    sport: params.sport,
    sportId: params.sportId,
    institutionId: params.institutionId,
    teamName: params.institutionName,
    categoryId: params.categoryId,
    categoryName: params.categoryName,
    groupName: params.groupName || 'Principal',
    headCoach: params.headCoach,
    fitnessCoach: params.fitnessCoach,
    startDateISO: params.startDateISO,
    endDateISO: safeEnd,
    totalDays,
    weeksCount,
    season: params.season,
    year: params.year,
    level: params.template?.level || 'Intermedio',
    planType: params.template?.planType || 'Grupal',
    scopeKind: 'Temporada',
    status: 'Activa',
    generalObjective:
      params.generalObjective.trim() ||
      params.template?.description ||
      'Planificación integral por etapas y objetivos.',
    specificObjectives: params.template?.snapshot.plan?.specificObjectives || [],
    objectiveTags: params.template?.objectiveTags || ['Preparación física general'],
    customObjectives: [],
    observations: '',
    assignedAthleteIds: [],
    mediaAssetIds: [],
    macrocycleId: macroId,
    sharedWithCoaches: [params.headCoach, params.fitnessCoach].filter(Boolean),
    createdAtISO: now,
    updatedAtISO: now,
    updatedBy: params.actorName,
  };

  const macro: MacrocyclePlan = {
    id: macroId,
    code: `MAC-${params.year}`,
    title: `${plan.name} · Macrociclo`,
    seasonYear: params.year,
    categoryId: params.categoryId,
    categoryName: params.categoryName,
    disciplineName: params.sport,
    sportId: params.sportId,
    headCoach: params.headCoach,
    fitnessCoach: params.fitnessCoach,
    modelType: 'ATR (Acumulación-Transformación-Realización)',
    startDateISO: params.startDateISO,
    endDateISO: safeEnd,
    primaryObjective: plan.generalObjective,
    competitions: params.season,
    status: 'En Curso',
  };

  // Build proportional stages only if template provides mesocycles or user requested standard structure
  const sourceMesos = params.template?.snapshot.mesocycles;
  const mesos: MesocycleBlock[] =
    sourceMesos && sourceMesos.length > 0
      ? sourceMesos.map((m, idx) => ({
          ...structuredClone(m),
          id: `meso_${Date.now()}_${idx}`,
          macrocycleId: macroId,
        }))
      : [
          {
            id: `meso_${Date.now()}_0`,
            macrocycleId: macroId,
            name: 'Preparación General',
            phase: 'Preparatorio General',
            stageType: 'Preparación General',
            startWeek: 1,
            weeksCount: Math.max(1, Math.round(weeksCount * 0.25)),
            startDateISO: params.startDateISO,
            endDateISO: addDaysISO(params.startDateISO, Math.max(6, Math.round(totalDays * 0.25) - 1)),
            focusVolumePct: 80,
            focusIntensityPct: 60,
            targetAcwrMin: 0.85,
            targetAcwrMax: 1.25,
            objective: 'Base aeróbica, estabilidad articular y técnica fundamental.',
            physicalCapacities: ['Resistencia', 'Fuerza', 'Flexibilidad'],
          },
          {
            id: `meso_${Date.now()}_1`,
            macrocycleId: macroId,
            name: 'Preparación Específica',
            phase: 'Preparatorio Específico',
            stageType: 'Preparación Específica',
            startWeek: Math.max(2, Math.round(weeksCount * 0.25) + 1),
            weeksCount: Math.max(1, Math.round(weeksCount * 0.25)),
            startDateISO: addDaysISO(params.startDateISO, Math.max(7, Math.round(totalDays * 0.25))),
            endDateISO: addDaysISO(params.startDateISO, Math.max(13, Math.round(totalDays * 0.5) - 1)),
            focusVolumePct: 70,
            focusIntensityPct: 80,
            targetAcwrMin: 0.9,
            targetAcwrMax: 1.3,
            objective: 'Transferencia a potencia específica, velocidad y modelo técnico-táctico.',
            physicalCapacities: ['Potencia', 'Velocidad', 'Capacidades Tácticas'],
          },
          {
            id: `meso_${Date.now()}_2`,
            macrocycleId: macroId,
            name: 'Etapa Competitiva',
            phase: 'Competitivo',
            stageType: 'Competitiva',
            startWeek: Math.max(3, Math.round(weeksCount * 0.5) + 1),
            weeksCount: Math.max(1, Math.round(weeksCount * 0.35)),
            startDateISO: addDaysISO(params.startDateISO, Math.max(14, Math.round(totalDays * 0.5))),
            endDateISO: addDaysISO(params.startDateISO, Math.max(20, Math.round(totalDays * 0.85) - 1)),
            focusVolumePct: 55,
            focusIntensityPct: 90,
            targetAcwrMin: 0.85,
            targetAcwrMax: 1.25,
            objective: 'Mantenimiento neuromuscular, puesta a punto y rendimiento competitivo.',
            physicalCapacities: ['Velocidad', 'Agilidad', 'Capacidades Tácticas'],
          },
          {
            id: `meso_${Date.now()}_3`,
            macrocycleId: macroId,
            name: 'Transición y Recuperación',
            phase: 'Transición / Descarga',
            stageType: 'Transición',
            startWeek: Math.max(4, Math.round(weeksCount * 0.85) + 1),
            weeksCount: Math.max(1, weeksCount - Math.round(weeksCount * 0.85)),
            startDateISO: addDaysISO(params.startDateISO, Math.max(21, Math.round(totalDays * 0.85))),
            endDateISO: safeEnd,
            focusVolumePct: 40,
            focusIntensityPct: 50,
            targetAcwrMin: 0.7,
            targetAcwrMax: 1.05,
            objective: 'Descarga planificada, recuperación integral y evaluación de cierre.',
            physicalCapacities: ['Flexibilidad', 'Equilibrio'],
          },
        ];

  const sessions: PlannedSession[] = (params.template?.snapshot.sessions || []).map((s, idx) => {
    const dt = addDaysISO(params.startDateISO, idx * 2);
    return {
      ...structuredClone(s),
      id: `ses_tpl_${Date.now()}_${idx}`,
      planId,
      macrocycleId: macroId,
      categoryId: params.categoryId,
      categoryName: params.categoryName,
      groupName: params.groupName || 'Principal',
      responsible: params.headCoach,
      dateISO: dt,
      dayLabel: getWeekDayShortFromISO(dt),
      status: 'Planificada',
      syncedModuleItemId: undefined,
    };
  });

  return { plan, macro, mesos, sessions };
}
