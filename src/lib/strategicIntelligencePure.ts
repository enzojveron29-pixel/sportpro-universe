import type {
  OrgEntityType,
  PlanningHorizon,
  StrategicAIEstimate,
  StrategicAIReport,
  StrategicAISuggestion,
  StrategicAITaskType,
  StrategicAIVerifiedFact,
  StrategicAIWeaknessRisk,
  StrategicAlertItem,
  StrategicImpactEval,
  StrategicKPI,
  StrategicObjective,
  StrategicProject,
  StrategicScenario,
  StrategicScopeType,
  StrategicSportProSnapshot,
  StrategicTask,
  StrategicToolId,
  StrategicToolItem,
  StrategicToolMeta,
  StrategicWorkspace,
} from '../types/strategicIntelligence';

export const STRATEGIC_TOOLS_CATALOG: StrategicToolMeta[] = [
  {
    id: 'foda',
    shortName: 'FODA',
    title: 'Análisis FODA (Fortalezas, Oportunidades, Debilidades, Amenazas)',
    categoryLabel: 'Diagnóstico Interno y Externo',
    explanation:
      'Evalúa capacidades internas controlables (Fortalezas y Debilidades) frente a factores externos del entorno (Oportunidades y Amenazas) con puntuación de impacto y urgencia.',
    whenToUse:
      'Al iniciar un ciclo anual/trienal/quinquenal, auditar una sede o definir la línea base estratégica antes de formular estrategias CAME.',
    dimensions: ['Fortalezas', 'Oportunidades', 'Debilidades', 'Amenazas'],
    accentHex: '#C83246',
  },
  {
    id: 'pestel',
    shortName: 'PESTEL',
    title: 'Análisis Macroentorno PESTEL',
    categoryLabel: 'Entorno Externo',
    explanation:
      'Examina fuerzas Políticas, Económicas, Socioculturales, Tecnológicas, Ecológicas y Legales que condicionan a clubes, gimnasios, federaciones o proyectos.',
    whenToUse:
      'Antes de expansiones de sede, cambios de aranceles, inversiones tecnológicas o adecuaciones normativas/sanitarias.',
    dimensions: ['Político', 'Económico', 'Sociocultural', 'Tecnológico', 'Ecológico', 'Legal'],
    accentHex: '#3B7DDD',
  },
  {
    id: 'came',
    shortName: 'CAME',
    title: 'Matriz Estratégica CAME (Corregir, Afrontar, Mantener, Explotar)',
    categoryLabel: 'Conversión a Acción',
    explanation:
      'Traduce los hallazgos del FODA en acciones concretas: Corregir debilidades, Afrontar amenazas, Mantener fortalezas y Explotar oportunidades.',
    whenToUse:
      'Inmediatamente después de cerrar el FODA para generar líneas estratégicas convertibles en Objetivos y Proyectos.',
    dimensions: [
      'Corregir Debilidades',
      'Afrontar Amenazas',
      'Mantener Fortalezas',
      'Explotar Oportunidades',
    ],
    accentHex: '#C96846',
  },
  {
    id: 'porter',
    shortName: '5 Fuerzas',
    title: 'Cinco Fuerzas Competitivas de Porter',
    categoryLabel: 'Estructura Sectorial',
    explanation:
      'Mide la intensidad competitiva del mercado deportivo o corporativo en 5 fuerzas (1 a 5) para estimar el atractivo estructural del sector.',
    whenToUse:
      'Al evaluar apertura de nuevas sedes, políticas de precios, diferenciación frente a otros clubes o negociación con sponsors/proveedores.',
    dimensions: [
      'Rivalidad entre Competidores',
      'Amenaza de Nuevos Entrantes',
      'Poder de Negociación de Socios/Clientes',
      'Poder de Proveedores y Sponsors',
      'Amenaza de Sustitutos',
    ],
    accentHex: '#735EC2',
  },
  {
    id: 'vrio',
    shortName: 'VRIO',
    title: 'Evaluación de Recursos y Capacidades VRIO',
    categoryLabel: 'Ventaja Competitiva',
    explanation:
      'Determina si cada recurso o capacidad es Valioso, Raro, Inimitable y Organizado para clasificarlo desde Paridad hasta Ventaja Competitiva Sostenible.',
    whenToUse:
      'Para identificar qué activos propios (metodología, cuerpo técnico, campus, tecnología, comunidad) sustentan el posicionamiento.',
    dimensions: ['Talento y Cuerpo Técnico', 'Infraestructura y Activos', 'Metodología y Datos', 'Marca y Comunidad'],
    accentHex: '#2E8B6D',
  },
  {
    id: 'bcg',
    shortName: 'Matriz BCG',
    title: 'Matriz BCG de Cartera de Programas y Unidades',
    categoryLabel: 'Portafolio y Asignación',
    explanation:
      'Ubica disciplinas, planes o líneas de negocio según Tasa de Crecimiento del mercado (%) y Participación Relativa en cuatro cuadrantes: Estrella, Vaca Lechera, Interrogante y Perro.',
    whenToUse:
      'Al decidir dónde concentrar presupuesto, becas, marketing o reconversión de servicios deportivos.',
    dimensions: ['Estrella', 'Vaca Lechera', 'Interrogante', 'Perro'],
    accentHex: '#C68A32',
  },
  {
    id: 'ansoff',
    shortName: 'Ansoff',
    title: 'Matriz Producto-Mercado de Ansoff',
    categoryLabel: 'Estrategia de Crecimiento',
    explanation:
      'Estructura opciones de expansión combinando servicios/programas actuales o nuevos con mercados actuales o nuevos.',
    whenToUse:
      'Para definir planes de crecimiento de socios, lanzamiento de clínicas/campus o apertura de nuevas sedes y segmentos.',
    dimensions: [
      'Penetración de Mercado',
      'Desarrollo de Mercado',
      'Desarrollo de Producto/Servicio',
      'Diversificación',
    ],
    accentHex: '#2B8499',
  },
  {
    id: 'bsc',
    shortName: 'BSC',
    title: 'Balanced Scorecard (Cuadro de Mando Integral)',
    categoryLabel: 'Alineación Estratégica',
    explanation:
      'Balancea metas e indicadores en cuatro perspectivas interconectadas: Financiera, Socios y Comunidad, Procesos e Infraestructura, y Aprendizaje y Talento.',
    whenToUse:
      'Para desplegar la estrategia institucional en métricas operativas equilibradas que eviten optimizar solo finanzas en detrimento del deporte o talento.',
    dimensions: [
      'Financiera',
      'Socios y Comunidad',
      'Procesos e Infraestructura',
      'Aprendizaje y Talento',
    ],
    accentHex: '#C83246',
  },
  {
    id: 'smart',
    shortName: 'SMART',
    title: 'Diseñador y Validador de Metas SMART',
    categoryLabel: 'Formulación Cuantitativa',
    explanation:
      'Valida que cada objetivo sea Específico, Medible, Alcanzable, Relevante y con Plazo Temporal (Time-bound) antes de aprobarlo en el plan.',
    whenToUse:
      'Al redactar objetivos anuales, trienales o quinquenales verificables y listos para seguimiento con KPIs.',
    dimensions: ['Deportivo / Técnico', 'Comercial y Socios', 'Operativo e Infraestructura', 'Financiero y Gobernanza'],
    accentHex: '#2E8B6D',
  },
  {
    id: 'riesgos',
    shortName: 'Riesgos 5×5',
    title: 'Matriz de Riesgos Operativos, Financieros y Deportivos (5×5)',
    categoryLabel: 'Gestión de Riesgos',
    explanation:
      'Cruza Probabilidad (1–5) × Impacto (1–5) para calcular severidad (Crítico, Alto, Medio, Bajo), asignar controles de mitigación y medir riesgo residual.',
    whenToUse:
      'En auditorías preventivas, habilitaciones, seguridad de menores, continuidad financiera o giras/torneos críticos.',
    dimensions: ['Financiero', 'Deportivo / Lesional', 'Legal y Cumplimiento', 'Operativo / Infraestructura', 'Reputacional'],
    accentHex: '#C83246',
  },
  {
    id: 'stakeholders',
    shortName: 'Stakeholders',
    title: 'Análisis de Grupos de Interés (Matriz Poder × Interés)',
    categoryLabel: 'Gobernanza y Alianzas',
    explanation:
      'Mapea actores internos y externos (socios, familias, sponsors, federaciones, staff, municipio) en cuadrantes Poder × Interés para diseñar su gestión.',
    whenToUse:
      'Antes de reformas estatutarias, negociaciones de sponsoreo, proyectos de obra o cambios institucionales sensibles.',
    dimensions: [
      'Gestionar de Cerca',
      'Mantener Satisfecho',
      'Mantener Informado',
      'Monitorear',
    ],
    accentHex: '#735EC2',
  },
  {
    id: 'canvas',
    shortName: 'Business Canvas',
    title: 'Business Model Canvas (9 Bloques)',
    categoryLabel: 'Modelo de Negocio y Valor',
    explanation:
      'Visualiza en nueve bloques cómo la organización crea, entrega y captura valor sostenible (propuesta de valor, segmentos, canales, ingresos y costos).',
    whenToUse:
      'Al diseñar una nueva unidad (Smart Gym, academia, campus, tienda), reestructurar ingresos o presentar el plan ante directiva/inversores.',
    dimensions: [
      'Socios Clave',
      'Actividades Clave',
      'Recursos Clave',
      'Propuesta de Valor',
      'Relación con Socios/Clientes',
      'Canales',
      'Segmentos',
      'Estructura de Costos',
      'Fuentes de Ingresos',
    ],
    accentHex: '#C68A32',
  },
];

export function getToolMeta(toolId: StrategicToolId): StrategicToolMeta {
  return (
    STRATEGIC_TOOLS_CATALOG.find((t) => t.id === toolId) ?? STRATEGIC_TOOLS_CATALOG[0]
  );
}

export function inferOrgEntityType(rubro: string): OrgEntityType {
  const low = (rubro || '').toLowerCase();
  if (low.includes('gimnasio') || low.includes('gym') || low.includes('box') || low.includes('fitness')) {
    return 'Gimnasio / Box';
  }
  if (low.includes('academia') || low.includes('escuela') || low.includes('formativa')) {
    return 'Academia / Escuela';
  }
  if (low.includes('federación') || low.includes('federacion') || low.includes('liga')) {
    return 'Federación / Liga';
  }
  if (low.includes('empresa') || low.includes('corp')) {
    return 'Empresa / Corporación';
  }
  return 'Club Deportivo';
}

export function createInitialWorkspace(params: {
  id: string;
  institutionId: string;
  institutionName: string;
  rubro: string;
  currency: string;
  ownerUid: string;
  scopeType?: StrategicScopeType;
  scopeId?: string;
  scopeName?: string;
  horizon?: PlanningHorizon;
  periodLabel?: string;
}): StrategicWorkspace {
  const now = new Date().toISOString();
  const horizon = params.horizon ?? 'Anual';
  const scopeType = params.scopeType ?? 'institucion';
  const scopeName = params.scopeName || params.institutionName;
  const year = new Date().getUTCFullYear();
  const defaultPeriod =
    horizon === 'Anual'
      ? `${year}`
      : horizon === 'Trienal'
      ? `${year}–${year + 2}`
      : `${year}–${year + 4}`;

  return {
    id: params.id,
    institutionId: params.institutionId,
    title: `Plan Estratégico ${horizon} · ${scopeName}`,
    scopeType,
    scopeId: params.scopeId || params.institutionId,
    scopeName,
    orgType: inferOrgEntityType(params.rubro),
    horizon,
    periodLabel: params.periodLabel || defaultPeriod,
    status: 'Borrador',
    isLocked: false,
    executiveSummary: '',
    conclusions: '',
    scenarioNotes: '',
    budgetTotalApproved: 0,
    currency: params.currency || 'ARS$',
    versionNumber: 1,
    toolSummaries: {},
    ownerUid: params.ownerUid || 'system',
    createdAtISO: now,
    updatedAtISO: now,
  };
}

// ============================================================================
// DETERMINISTIC STRATEGIC CALCULATORS
// ============================================================================

export function calculatePorterSummary(items: StrategicToolItem[]): {
  byForce: Array<{ force: string; avgScore: number; count: number }>;
  overallIntensity: number;
  attractivenessLabel: 'Alta' | 'Moderada' | 'Exigente' | 'Sin datos';
} {
  const meta = getToolMeta('porter');
  const porterItems = items.filter((i) => i.toolId === 'porter');
  const byForce = meta.dimensions.map((force) => {
    const matching = porterItems.filter((i) => i.dimension === force);
    if (matching.length === 0) return { force, avgScore: 0, count: 0 };
    const sum = matching.reduce((acc, cur) => acc + clampNumber(cur.impactScore ?? 3, 1, 5), 0);
    return {
      force,
      avgScore: round2(sum / matching.length),
      count: matching.length,
    };
  });
  const activeForces = byForce.filter((f) => f.count > 0);
  if (activeForces.length === 0) {
    return { byForce, overallIntensity: 0, attractivenessLabel: 'Sin datos' };
  }
  const overallIntensity = round2(
    activeForces.reduce((acc, f) => acc + f.avgScore, 0) / activeForces.length
  );
  const attractivenessLabel =
    overallIntensity <= 2.3 ? 'Alta' : overallIntensity <= 3.5 ? 'Moderada' : 'Exigente';
  return { byForce, overallIntensity, attractivenessLabel };
}

export type VrioTier =
  | 'Desventaja Competitiva'
  | 'Paridad Competitiva'
  | 'Ventaja Temporal'
  | 'Ventaja Potencial Subexplotada'
  | 'Ventaja Competitiva Sostenible';

export function classifyVrioItem(item: Pick<StrategicToolItem, 'vrioValuable' | 'vrioRare' | 'vrioInimitable' | 'vrioOrganized'>): {
  tier: VrioTier;
  score: number;
} {
  const v = Boolean(item.vrioValuable);
  const r = Boolean(item.vrioRare);
  const i = Boolean(item.vrioInimitable);
  const o = Boolean(item.vrioOrganized);

  if (!v) return { tier: 'Desventaja Competitiva', score: 1 };
  if (!r) return { tier: 'Paridad Competitiva', score: 2 };
  if (!i) return { tier: 'Ventaja Temporal', score: 3 };
  if (!o) return { tier: 'Ventaja Potencial Subexplotada', score: 4 };
  return { tier: 'Ventaja Competitiva Sostenible', score: 5 };
}

export type BcgQuadrant = 'Estrella' | 'Vaca Lechera' | 'Interrogante' | 'Perro';

export function classifyBcgQuadrant(
  relativeShare: number | undefined,
  growthRatePct: number | undefined,
  shareThreshold = 1.0,
  growthThreshold = 10
): BcgQuadrant {
  const share = Number.isFinite(relativeShare) ? Number(relativeShare) : 0.8;
  const growth = Number.isFinite(growthRatePct) ? Number(growthRatePct) : 5;
  const highShare = share >= shareThreshold;
  const highGrowth = growth >= growthThreshold;
  if (highShare && highGrowth) return 'Estrella';
  if (highShare && !highGrowth) return 'Vaca Lechera';
  if (!highShare && highGrowth) return 'Interrogante';
  return 'Perro';
}

export type RiskSeverity = 'Crítico' | 'Alto' | 'Medio' | 'Bajo';

export function calculateRiskMetrics(probability?: number, impact?: number): {
  probability: number;
  impact: number;
  score: number;
  severity: RiskSeverity;
} {
  const p = clampNumber(Math.round(probability ?? 3), 1, 5);
  const i = clampNumber(Math.round(impact ?? 3), 1, 5);
  const score = p * i;
  const severity: RiskSeverity =
    score >= 15 ? 'Crítico' : score >= 9 ? 'Alto' : score >= 4 ? 'Medio' : 'Bajo';
  return { probability: p, impact: i, score, severity };
}

export type MendelowQuadrant =
  | 'Gestionar de Cerca'
  | 'Mantener Satisfecho'
  | 'Mantener Informado'
  | 'Monitorear';

export function classifyStakeholderQuadrant(
  power?: number,
  interest?: number
): { power: number; interest: number; quadrant: MendelowQuadrant } {
  const p = clampNumber(power ?? 3, 1, 5);
  const intr = clampNumber(interest ?? 3, 1, 5);
  let quadrant: MendelowQuadrant;
  if (p >= 3 && intr >= 3) quadrant = 'Gestionar de Cerca';
  else if (p >= 3 && intr < 3) quadrant = 'Mantener Satisfecho';
  else if (p < 3 && intr >= 3) quadrant = 'Mantener Informado';
  else quadrant = 'Monitorear';
  return { power: p, interest: intr, quadrant };
}

export function validateSmartCompleteness(item: Partial<StrategicToolItem>): {
  completenessPct: number;
  hasSpecific: boolean;
  hasMeasurable: boolean;
  hasAchievable: boolean;
  hasRelevant: boolean;
  hasTimeBound: boolean;
  isQuantitativeValid: boolean;
  missingCriteria: string[];
} {
  const hasSpecific = Boolean(item.smartSpecific?.trim() || item.title?.trim());
  const hasQuantitativeNumbers =
    Number.isFinite(item.smartTarget) &&
    Number(item.smartTarget) !== Number(item.smartBaseline ?? NaN);
  const hasMeasurable = Boolean(item.smartMeasurable?.trim()) && hasQuantitativeNumbers;
  const hasAchievable = Boolean(item.smartAchievable?.trim());
  const hasRelevant = Boolean(item.smartRelevant?.trim());
  const hasTimeBound = Boolean(item.smartTimeBound?.trim());

  const checks = [
    { key: 'Específico (S)', ok: hasSpecific },
    { key: 'Medible cuantitativo (M)', ok: hasMeasurable },
    { key: 'Alcanzable (A)', ok: hasAchievable },
    { key: 'Relevante (R)', ok: hasRelevant },
    { key: 'Plazo temporal (T)', ok: hasTimeBound },
  ];
  const passed = checks.filter((c) => c.ok).length;
  return {
    completenessPct: Math.round((passed / checks.length) * 100),
    hasSpecific,
    hasMeasurable,
    hasAchievable,
    hasRelevant,
    hasTimeBound,
    isQuantitativeValid: hasQuantitativeNumbers,
    missingCriteria: checks.filter((c) => !c.ok).map((c) => c.key),
  };
}

export function calculateObjectiveProgressPct(obj: Pick<StrategicObjective, 'baseline' | 'target' | 'currentValue'>): number {
  const span = obj.target - obj.baseline;
  if (span === 0) {
    return obj.currentValue >= obj.target ? 100 : 0;
  }
  const pct = ((obj.currentValue - obj.baseline) / span) * 100;
  return Math.round(clampNumber(pct, 0, 150) * 10) / 10;
}

export function calculateKpiAttainmentPct(kpi: Pick<StrategicKPI, 'baseline' | 'target' | 'currentValue'>): number {
  const span = kpi.target - kpi.baseline;
  if (span === 0) {
    return kpi.currentValue >= kpi.target ? 100 : 0;
  }
  const pct = ((kpi.currentValue - kpi.baseline) / span) * 100;
  return Math.round(clampNumber(pct, 0, 150) * 10) / 10;
}

export function calculateBscPerspectiveSummary(
  objectives: StrategicObjective[],
  toolItems: StrategicToolItem[]
): Array<{
  perspective: string;
  objectivesCount: number;
  avgProgressPct: number;
  budgetAllocated: number;
  budgetExecuted: number;
}> {
  const perspectives = [
    'Financiera',
    'Socios y Comunidad',
    'Procesos e Infraestructura',
    'Aprendizaje y Talento',
    'Deportiva / Misional',
  ];
  const bscItems = toolItems.filter((i) => i.toolId === 'bsc');

  return perspectives.map((p) => {
    const matchingObj = objectives.filter((o) => o.perspective === p);
    const matchingBsc = bscItems.filter((i) => i.dimension === p);
    const avgObjPct =
      matchingObj.length > 0
        ? matchingObj.reduce((acc, o) => acc + calculateObjectiveProgressPct(o), 0) /
          matchingObj.length
        : 0;
    return {
      perspective: p,
      objectivesCount: matchingObj.length + matchingBsc.length,
      avgProgressPct: round2(avgObjPct),
      budgetAllocated: matchingObj.reduce((acc, o) => acc + (o.budgetAllocated || 0), 0),
      budgetExecuted: matchingObj.reduce((acc, o) => acc + (o.budgetExecuted || 0), 0),
    };
  });
}

export function computeScenarioProjection(input: {
  horizon: PlanningHorizon;
  baseRevenue: number;
  baseCost: number;
  growthPct: number;
  costDeltaPct: number;
  retentionDeltaPct: number;
  capexInvestment: number;
}): {
  projectedRevenue: number;
  projectedCost: number;
  projectedNet: number;
  riskScore: number;
  feasibilityScore: number;
} {
  const years = input.horizon === 'Anual' ? 1 : input.horizon === 'Trienal' ? 3 : 5;
  const retentionFactor = 1 + input.retentionDeltaPct / 100;
  const growthFactor = Math.pow(1 + input.growthPct / 100, years);
  const costFactor = Math.pow(1 + input.costDeltaPct / 100, years);

  const projectedRevenue = Math.round(input.baseRevenue * years * growthFactor * retentionFactor);
  const projectedCost = Math.round(input.baseCost * years * costFactor + input.capexInvestment);
  const projectedNet = projectedRevenue - projectedCost;

  const capexRatio = input.baseRevenue > 0 ? input.capexInvestment / input.baseRevenue : 1;
  const growthStretch = Math.max(0, input.growthPct - 12) * 1.4;
  const rawRisk = 25 + capexRatio * 28 + growthStretch + (projectedNet < 0 ? 22 : 0);
  const riskScore = Math.round(clampNumber(rawRisk, 5, 98));

  const marginRatio = projectedRevenue > 0 ? projectedNet / projectedRevenue : -0.5;
  const rawFeasibility = 72 + marginRatio * 45 - capexRatio * 18 - growthStretch * 0.6;
  const feasibilityScore = Math.round(clampNumber(rawFeasibility, 5, 98));

  return {
    projectedRevenue,
    projectedCost,
    projectedNet,
    riskScore,
    feasibilityScore,
  };
}

export function evaluateStrategicAlerts(params: {
  objectives: StrategicObjective[];
  projects: StrategicProject[];
  tasks: StrategicTask[];
  kpis: StrategicKPI[];
  toolItems: StrategicToolItem[];
  todayISO?: string;
}): StrategicAlertItem[] {
  const today = (params.todayISO || new Date().toISOString().slice(0, 10)).slice(0, 10);
  const alerts: StrategicAlertItem[] = [];

  for (const obj of params.objectives) {
    if (obj.budgetAllocated > 0) {
      const ratio = obj.budgetExecuted / obj.budgetAllocated;
      if (ratio > 1) {
        alerts.push({
          id: `alr_bgt_over_${obj.id}`,
          level: 'critical',
          category: 'Presupuesto',
          title: `Sobreejecución presupuestaria en "${obj.title}"`,
          detail: `Ejecutado ${Math.round(ratio * 100)}% (${obj.budgetExecuted} vs ${obj.budgetAllocated} asignados).`,
          sourceRef: `Objetivo ${obj.id}`,
        });
      } else if (ratio >= 0.85 && obj.status !== 'Cumplido') {
        alerts.push({
          id: `alr_bgt_warn_${obj.id}`,
          level: 'warning',
          category: 'Presupuesto',
          title: `Presupuesto al ${Math.round(ratio * 100)}% en "${obj.title}"`,
          detail: `Queda menos del 15% de margen presupuestario antes de cierre.`,
          sourceRef: `Objetivo ${obj.id}`,
        });
      }
    }
    if (obj.endDateISO && obj.endDateISO < today && obj.status !== 'Cumplido' && obj.status !== 'Suspendido') {
      alerts.push({
        id: `alr_due_obj_${obj.id}`,
        level: 'critical',
        category: 'Plazos',
        title: `Objetivo vencido: "${obj.title}"`,
        detail: `Fecha límite ${obj.endDateISO} superada en estado "${obj.status}".`,
        sourceRef: `Objetivo ${obj.id}`,
      });
    }
    if (obj.approvalStatus === 'Pendiente Aprobación') {
      alerts.push({
        id: `alr_app_obj_${obj.id}`,
        level: 'info',
        category: 'Aprobación',
        title: `Pendiente de autorización: "${obj.title}"`,
        detail: `Requiere aprobación directiva para habilitar ejecución presupuestaria.`,
        sourceRef: `Objetivo ${obj.id}`,
      });
    }
  }

  for (const proj of params.projects) {
    if (proj.budgetAllocated > 0 && proj.budgetExecuted > proj.budgetAllocated) {
      alerts.push({
        id: `alr_proj_bgt_${proj.id}`,
        level: 'critical',
        category: 'Presupuesto',
        title: `Desvío financiero en proyecto "${proj.title}"`,
        detail: `Gasto ejecutado (${proj.budgetExecuted}) excede presupuesto (${proj.budgetAllocated}).`,
        sourceRef: `Proyecto ${proj.id}`,
      });
    }
    if (proj.endDateISO && proj.endDateISO < today && proj.status !== 'Completado' && proj.status !== 'Pausado') {
      alerts.push({
        id: `alr_proj_due_${proj.id}`,
        level: 'warning',
        category: 'Plazos',
        title: `Proyecto fuera de fecha: "${proj.title}"`,
        detail: `Avance ${proj.progressPct}% con cierre programado al ${proj.endDateISO}.`,
        sourceRef: `Proyecto ${proj.id}`,
      });
    }
  }

  for (const task of params.tasks) {
    if (task.dueDateISO && task.dueDateISO < today && task.status !== 'Completada') {
      alerts.push({
        id: `alr_task_due_${task.id}`,
        level: 'warning',
        category: 'Plazos',
        title: `Tarea vencida (${task.responsibleName}): "${task.title}"`,
        detail: `Venció el ${task.dueDateISO} (${task.status}).`,
        sourceRef: `Tarea ${task.id}`,
      });
    }
  }

  for (const kpi of params.kpis) {
    const attainment = calculateKpiAttainmentPct(kpi);
    const warnThreshold = kpi.thresholdWarningPct || 70;
    if (attainment < warnThreshold) {
      alerts.push({
        id: `alr_kpi_${kpi.id}`,
        level: attainment < warnThreshold * 0.6 ? 'critical' : 'warning',
        category: 'KPIs',
        title: `KPI bajo umbral: ${kpi.name}`,
        detail: `Cumplimiento actual ${attainment}% (${kpi.currentValue} ${kpi.unit} vs meta ${kpi.target} ${kpi.unit}; umbral ${warnThreshold}%).`,
        sourceRef: `KPI ${kpi.id} · Fuente: ${kpi.dataSource || 'Sin fuente'}`,
      });
    }
  }

  for (const rItem of params.toolItems.filter((t) => t.toolId === 'riesgos')) {
    const risk = calculateRiskMetrics(rItem.urgencyOrProbScore, rItem.impactScore);
    if (risk.severity === 'Crítico' && !rItem.mitigationPlan?.trim()) {
      alerts.push({
        id: `alr_risk_${rItem.id}`,
        level: 'critical',
        category: 'Riesgos',
        title: `Riesgo crítico sin plan de mitigación: "${rItem.title}"`,
        detail: `Severidad ${risk.score}/25 (${risk.severity}) sin acciones de contención definidas.`,
        sourceRef: `Matriz Riesgos · ${rItem.dimension}`,
      });
    }
  }

  return alerts;
}

// ============================================================================
// ZERO-HALLUCINATION DETERMINISTIC SPORTPRO AUDIT & STRATEGIC ENGINE
// ============================================================================

export function buildDeterministicStrategicReport(params: {
  taskType: StrategicAITaskType;
  workspace: StrategicWorkspace;
  snapshot: StrategicSportProSnapshot;
  toolItems: StrategicToolItem[];
  objectives: StrategicObjective[];
  projects: StrategicProject[];
  tasks: StrategicTask[];
  kpis: StrategicKPI[];
  impacts: StrategicImpactEval[];
  scenarios: StrategicScenario[];
  userFocusPrompt?: string;
}): StrategicAIReport {
  const {
    taskType,
    workspace,
    snapshot,
    toolItems,
    objectives,
    projects,
    tasks,
    kpis,
    impacts,
    scenarios,
    userFocusPrompt,
  } = params;

  const now = new Date().toISOString();
  const verifiedFacts: StrategicAIVerifiedFact[] = [];
  const estimates: StrategicAIEstimate[] = [];
  const suggestions: StrategicAISuggestion[] = [];
  const weaknessesAndRisks: StrategicAIWeaknessRisk[] = [];
  const limitationsAndGaps: string[] = [];
  const sourcesSet = new Set<string>();

  // 1) Strictly Verified Facts from SportPro live data
  const instSource = `SportPro · Institución (${snapshot.institutionName})`;
  sourcesSet.add(instSource);
  verifiedFacts.push({
    statement: `Institución "${snapshot.institutionName}" (rubro: ${snapshot.rubro}, plan: ${snapshot.plan}, moneda: ${snapshot.currency}) con ${snapshot.branchesCount} sede(s) registrada(s).`,
    source: instSource,
    metric: `${snapshot.branchesCount} sedes`,
  });

  if (snapshot.totalOperationalItems > 0) {
    const areaBreakdown = Object.entries(snapshot.itemsByArea)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([area, count]) => `${area}: ${count}`)
      .join(', ');
    const opsSource = 'SportPro · Registros Operativos (moduleItems)';
    sourcesSet.add(opsSource);
    verifiedFacts.push({
      statement: `Existen ${snapshot.totalOperationalItems} registros operativos activos en SportPro (${areaBreakdown}).`,
      source: opsSource,
      metric: `${snapshot.totalOperationalItems} registros`,
    });
  } else {
    limitationsAndGaps.push(
      'No hay registros operativos en moduleItems para esta institución; el análisis no dispone de series históricas operativas en SportPro.'
    );
  }

  if (snapshot.openNotificationsCount > 0 || snapshot.unresolvedEmergenciesCount > 0) {
    const alertSource = 'SportPro · Centro de Alertas y Emergencias';
    sourcesSet.add(alertSource);
    verifiedFacts.push({
      statement: `Alertas abiertas: ${snapshot.openNotificationsCount} (${snapshot.criticalNotificationsCount} críticas) y ${snapshot.unresolvedEmergenciesCount} incidente(s) de emergencia sin cierre.`,
      source: alertSource,
      metric: `${snapshot.openNotificationsCount} alertas`,
    });
  }

  const wsSource = `Centro Estratégico · Espacio "${workspace.title}" (${workspace.horizon})`;
  sourcesSet.add(wsSource);

  const totalAllocated = objectives.reduce((acc, o) => acc + (o.budgetAllocated || 0), 0);
  const totalExecuted = objectives.reduce((acc, o) => acc + (o.budgetExecuted || 0), 0);
  verifiedFacts.push({
    statement: `El espacio estratégico "${workspace.title}" (alcance ${workspace.scopeType}: ${workspace.scopeName}, estado ${workspace.status}) registra ${toolItems.length} factores en matrices, ${objectives.length} objetivos, ${projects.length} proyectos, ${tasks.length} tareas y ${kpis.length} KPIs.`,
    source: wsSource,
    metric: `${objectives.length} obj · ${kpis.length} KPIs`,
  });

  if (totalAllocated > 0 || totalExecuted > 0) {
    const execPct = totalAllocated > 0 ? Math.round((totalExecuted / totalAllocated) * 100) : 0;
    verifiedFacts.push({
      statement: `Presupuesto asignado en objetivos: ${workspace.currency} ${totalAllocated.toLocaleString('es-AR')} · ejecutado: ${workspace.currency} ${totalExecuted.toLocaleString('es-AR')} (${execPct}%).`,
      source: `${wsSource} · Presupuesto`,
      metric: `${execPct}% ejecutado`,
    });
  } else {
    limitationsAndGaps.push(
      'No se han cargado presupuestos asignados ni ejecutados en los objetivos estratégicos todavía.'
    );
  }

  // Check framework coverage gaps
  const populatedTools = new Set(toolItems.map((t) => t.toolId));
  const missingTools = STRATEGIC_TOOLS_CATALOG.filter((t) => !populatedTools.has(t.id));
  if (missingTools.length > 0) {
    limitationsAndGaps.push(
      `Herramientas sin factores cargados aún (${missingTools.length}/12): ${missingTools.map((t) => t.shortName).join(', ')}.`
    );
  }
  if (kpis.length === 0) {
    limitationsAndGaps.push(
      'No hay indicadores KPI definidos todavía en el plan; no es posible calcular tasa de cumplimiento cuantitativa verificada.'
    );
  }
  if (impacts.length === 0) {
    limitationsAndGaps.push(
      'No existen evaluaciones de impacto posteriores registradas aún para comparar resultado esperado vs. observado.'
    );
  }

  // 2) Alerts & Risks Detection (grounded in real alerts & workspace)
  const alerts = evaluateStrategicAlerts({ objectives, projects, tasks, kpis, toolItems });
  for (const a of alerts.slice(0, 5)) {
    weaknessesAndRisks.push({
      title: a.title,
      severity: a.level === 'critical' ? 'Crítica' : a.level === 'warning' ? 'Alta' : 'Media',
      evidence: a.detail,
      source: a.sourceRef,
      mitigationSuggestion:
        a.category === 'Presupuesto'
          ? 'Solicitar reasignación formal con doble confirmación directiva y congelar gastos no esenciales.'
          : a.category === 'KPIs'
          ? 'Revisar plan de acción del responsable y ajustar frecuencia de seguimiento semanal.'
          : a.category === 'Riesgos'
          ? 'Documentar protocolo de contención y responsable asignado en la Matriz de Riesgos.'
          : 'Revisar cronograma y destrabar dependencias críticas en la reunión semanal de gestión.',
    });
  }

  if (snapshot.criticalNotificationsCount > 0) {
    weaknessesAndRisks.push({
      title: `${snapshot.criticalNotificationsCount} alerta(s) crítica(s) abierta(s) en operación diaria`,
      severity: 'Crítica',
      evidence: `Títulos activos: ${snapshot.notificationTitles.slice(0, 3).join(' | ') || 'ver Centro de Alertas'}.`,
      source: 'SportPro · Centro de Alertas',
      mitigationSuggestion:
        'Vincular la resolución de alertas operativas críticas como tareas prioritarias dentro del plan estratégico.',
    });
  }

  // 3) Transparent Estimates (explicitly labeled as Estimación, never disguised as verified fact)
  if (objectives.length > 0) {
    const avgObj = Math.round(
      objectives.reduce((acc, o) => acc + calculateObjectiveProgressPct(o), 0) / objectives.length
    );
    estimates.push({
      statement: `Avance promedio estimado del plan basado únicamente en los ${objectives.length} objetivos declarados.`,
      basis: `Promedio aritmético simple de progreso declarado en objetivos de "${workspace.title}".`,
      rangeOrValue: `${avgObj}%`,
      assumption: 'Asume ponderación equitativa entre todos los objetivos mientras no se defina peso diferencial.',
    });
  }
  if (scenarios.length >= 2) {
    const best = [...scenarios].sort((a, b) => b.projectedNet - a.projectedNet)[0];
    const stress = [...scenarios].sort((a, b) => b.riskScore - a.riskScore)[0];
    estimates.push({
      statement: `Brecha proyectada entre escenario más favorable ("${best.name}") y mayor estrés ("${stress.name}").`,
      basis: 'Simulación determinística sobre parámetros ingresados por el usuario en el Comparador de Escenarios.',
      rangeOrValue: `${workspace.currency} ${(best.projectedNet - stress.projectedNet).toLocaleString('es-AR')}`,
      assumption: 'Proyección paramétrica sujeta a cumplimiento efectivo de tasa de crecimiento, retención y contención de costos.',
    });
  } else {
    limitationsAndGaps.push(
      'Se requieren al menos 2 escenarios paramétricos (p. ej. Base y Estrés/Optimista) para estimar sensibilidad financiera.'
    );
  }

  // 4) Actionable Suggestions grounded in SportPro data & tool state
  const fodaItems = toolItems.filter((t) => t.toolId === 'foda');
  const weaknessCount = fodaItems.filter((t) => t.dimension === 'Debilidades').length;
  const cameCount = toolItems.filter((t) => t.toolId === 'came').length;

  if (snapshot.openNotificationsCount > 0 && fodaItems.length < 4) {
    suggestions.push({
      id: `sug_foda_alerts_${Date.now()}`,
      title: 'Incorporar focos de alertas abiertas como Debilidad / Riesgo en FODA',
      targetKind: 'tool_item',
      toolId: 'foda',
      dimension: 'Debilidades',
      description: `Se detectan ${snapshot.openNotificationsCount} alertas abiertas en SportPro (${snapshot.notificationTitles[0] || 'operación diaria'}). Registrarlas en el cuadrante Debilidades permite vincular acciones CAME.`,
      rationale: 'Conecta hallazgos reales de operación con el diagnóstico estratégico sin duplicar registros.',
      sources: ['SportPro · Centro de Alertas', wsSource],
      priority: snapshot.criticalNotificationsCount > 0 ? 'Alta' : 'Media',
    });
  }

  if (!populatedTools.has('pestel')) {
    suggestions.push({
      id: `sug_pestel_eco_${Date.now()}`,
      title: `Evaluar sensibilidad económica y regulatoria (${workspace.currency}) en PESTEL`,
      targetKind: 'tool_item',
      toolId: 'pestel',
      dimension: 'Económico',
      description: `Documentar variación de costos operativos, poder adquisitivo de socios/clientes y normativa aplicable al rubro "${snapshot.rubro}".`,
      rationale: 'La matriz PESTEL aún no cuenta con factores documentados en este espacio.',
      sources: [instSource, wsSource],
      priority: 'Alta',
    });
  }

  if ((weaknessCount > 0 || weaknessCount === 0) && cameCount === 0) {
    suggestions.push({
      id: `sug_came_action_${Date.now()}`,
      title: 'Estructurar línea CAME de Corregir Debilidades prioritarias',
      targetKind: 'tool_item',
      toolId: 'came',
      dimension: 'Corregir Debilidades',
      description:
        snapshot.openNotificationsCount > 0
          ? `Definir acción correctiva vinculada a las ${snapshot.openNotificationsCount} alertas operativas abiertas en SportPro.`
          : 'Definir la primera acción CAME para convertir el diagnóstico FODA en proyectos ejecutables.',
      rationale: 'La matriz CAME vincula el diagnóstico FODA con la ejecución de objetivos.',
      sources: [wsSource],
      priority: 'Alta',
    });
  }

  if (kpis.length < 2) {
    suggestions.push({
      id: `sug_kpi_ret_${Date.now()}`,
      title: 'Tasa de Cumplimiento Operativo y Retención Activa',
      targetKind: 'kpi',
      description:
        'Medir mensualmente el porcentaje de registros/socios activos sin alertas críticas ni mora sobre el total de la sede.',
      rationale: 'Permite monitorear estabilidad operativa desde los datos reales de SportPro.',
      sources: ['SportPro · Registros Operativos', 'SportPro · Alertas'],
      priority: 'Alta',
      suggestedUnit: '%',
      suggestedFormula: '(Activos sin mora ni alerta crítica / Total padrón activo) × 100',
    });
  }

  if (objectives.length === 0) {
    suggestions.push({
      id: `sug_obj_gov_${Date.now()}`,
      title: `Formalizar primer Objetivo SMART ${workspace.horizon} para ${workspace.scopeName}`,
      targetKind: 'objective',
      description:
        'Definir meta cuantitativa con línea base comprobada, responsable designado, fecha límite y presupuesto autorizado.',
      rationale: 'El plan estratégico aún no posee objetivos formalizados para seguimiento de cumplimiento.',
      sources: [wsSource],
      priority: 'Alta',
    });
  }

  const taskTitles: Record<StrategicAITaskType, string> = {
    audit_sportpro: `Auditoría Determinista de Datos SportPro · ${workspace.scopeName}`,
    propose_foda_pestel: `Propuesta Fundamentada para FODA y PESTEL · ${workspace.scopeName}`,
    detect_weaknesses_risks: `Detección de Debilidades y Riesgos Críticos · ${workspace.scopeName}`,
    suggest_came: `Estrategias CAME Derivadas del Diagnóstico · ${workspace.scopeName}`,
    compare_scenarios: `Comparativa Estructural de Escenarios · ${workspace.horizon}`,
    recommend_kpis: `Recomendación de Indicadores KPI Trazables`,
    executive_report: `Borrador de Informe Ejecutivo Basado en Evidencia · ${workspace.title}`,
  };

  const executiveReportDraft = [
    `INFORME EJECUTIVO BASADO EN EVIDENCIA — ${snapshot.institutionName.toUpperCase()}`,
    `Espacio: ${workspace.title} | Alcance: ${workspace.scopeType} (${workspace.scopeName}) | Horizonte: ${workspace.horizon} (${workspace.periodLabel}) | Estado: ${workspace.status}`,
    userFocusPrompt ? `Enfoque solicitado: ${userFocusPrompt}` : '',
    '',
    '1. HECHOS COMPROBADOS (FUENTES SPORTPRO Y PLAN ESTRATÉGICO):',
    ...verifiedFacts.map((f, i) => `  ${i + 1}. ${f.statement} [Fuente: ${f.source}]`),
    '',
    '2. DEBILIDADES Y RIESGOS DETECTADOS:',
    ...(weaknessesAndRisks.length > 0
      ? weaknessesAndRisks.map(
          (w, i) => `  ${i + 1}. [${w.severity}] ${w.title}: ${w.evidence} [Fuente: ${w.source}]`
        )
      : ['  Sin desvíos ni alertas críticas detectadas sobre los datos actualmente cargados.']),
    '',
    '3. ESTIMACIONES EXPLÍCITAS (NO COMPROBADAS COMO HECHO):',
    ...(estimates.length > 0
      ? estimates.map((e, i) => `  ${i + 1}. ${e.statement} -> ${e.rangeOrValue} (Base: ${e.basis})`)
      : ['  No se emitieron estimaciones por insuficiencia de objetivos o escenarios parametrizados.']),
    '',
    '4. BRECHAS DE INFORMACIÓN Y LIMITACIONES:',
    ...(limitationsAndGaps.length > 0
      ? limitationsAndGaps.map((g, i) => `  ${i + 1}. ${g}`)
      : ['  Todas las secciones analíticas mínimas cuentan con datos cargados.']),
  ]
    .filter(Boolean)
    .join('\n');

  return {
    id: `ai_rep_${Date.now()}`,
    taskType,
    engineUsed: 'sportpro-deterministic-audit',
    generatedAtISO: now,
    title: taskTitles[taskType],
    summary: `Análisis determinista ejecutado sobre ${verifiedFacts.length} hecho(s) comprobado(s) de SportPro, ${weaknessesAndRisks.length} alerta(s)/riesgo(s) detectado(s) y ${limitationsAndGaps.length} brecha(s) de datos documentada(s). Ninguna métrica fue inventada.`,
    verifiedFacts,
    estimates,
    suggestions,
    weaknessesAndRisks,
    executiveReportDraft,
    limitationsAndGaps,
    sourcesIndex: Array.from(sourcesSet),
  };
}

function clampNumber(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}
