import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STRATEGIC_TOOLS_CATALOG,
  buildDeterministicStrategicReport,
  calculateBscPerspectiveSummary,
  calculateKpiAttainmentPct,
  calculateObjectiveProgressPct,
  calculatePorterSummary,
  calculateRiskMetrics,
  classifyBcgQuadrant,
  classifyStakeholderQuadrant,
  classifyVrioItem,
  computeScenarioProjection,
  createInitialWorkspace,
  evaluateStrategicAlerts,
  validateSmartCompleteness,
} from './strategicIntelligencePure';
import type {
  StrategicKPI,
  StrategicObjective,
  StrategicSportProSnapshot,
  StrategicToolItem,
} from '../types/strategicIntelligence';

test('STRATEGIC_TOOLS_CATALOG includes all 12 strategic frameworks', () => {
  assert.equal(STRATEGIC_TOOLS_CATALOG.length, 12);
  const ids = new Set(STRATEGIC_TOOLS_CATALOG.map((t) => t.id));
  for (const required of [
    'foda',
    'pestel',
    'came',
    'porter',
    'vrio',
    'bcg',
    'ansoff',
    'bsc',
    'smart',
    'riesgos',
    'stakeholders',
    'canvas',
  ]) {
    assert.ok(ids.has(required as never), `Missing framework ${required}`);
  }
});

test('VRIO, BCG, Risk 5x5, and Mendelow Stakeholders classify accurately', () => {
  assert.equal(
    classifyVrioItem({ vrioValuable: true, vrioRare: true, vrioInimitable: true, vrioOrganized: true }).tier,
    'Ventaja Competitiva Sostenible'
  );
  assert.equal(
    classifyVrioItem({ vrioValuable: true, vrioRare: false, vrioInimitable: false, vrioOrganized: false }).tier,
    'Paridad Competitiva'
  );

  assert.equal(classifyBcgQuadrant(1.8, 22), 'Estrella');
  assert.equal(classifyBcgQuadrant(1.5, 4), 'Vaca Lechera');
  assert.equal(classifyBcgQuadrant(0.5, 18), 'Interrogante');
  assert.equal(classifyBcgQuadrant(0.4, 2), 'Perro');

  const crit = calculateRiskMetrics(5, 4);
  assert.equal(crit.score, 20);
  assert.equal(crit.severity, 'Crítico');

  const low = calculateRiskMetrics(1, 2);
  assert.equal(low.score, 2);
  assert.equal(low.severity, 'Bajo');

  assert.equal(classifyStakeholderQuadrant(5, 4).quadrant, 'Gestionar de Cerca');
  assert.equal(classifyStakeholderQuadrant(4, 2).quadrant, 'Mantener Satisfecho');
  assert.equal(classifyStakeholderQuadrant(2, 4).quadrant, 'Mantener Informado');
  assert.equal(classifyStakeholderQuadrant(1, 1).quadrant, 'Monitorear');
});

test('SMART completeness validator requires quantitative target != baseline and all 5 criteria', () => {
  const incomplete = validateSmartCompleteness({
    title: 'Mejorar retención',
    smartSpecific: 'Reducir bajas',
    smartBaseline: 70,
    smartTarget: 70,
  });
  assert.equal(incomplete.isQuantitativeValid, false);
  assert.ok(incomplete.completenessPct < 100);

  const complete = validateSmartCompleteness({
    title: 'Aumentar retención trimestral',
    smartSpecific: 'Elevar la retención de socios activos en sala',
    smartMeasurable: 'Tasa mensual de renovaciones',
    smartAchievable: 'Con seguimiento de bajas tempranas y onboarding',
    smartRelevant: 'Sostiene flujo de caja recurrente',
    smartTimeBound: '31/12/2026',
    smartBaseline: 72,
    smartTarget: 85,
  });
  assert.equal(complete.isQuantitativeValid, true);
  assert.equal(complete.completenessPct, 100);
});

test('Porter, Scenario, and Strategic Alerts detect budget overruns, overdue dates, low KPIs, and unmitigated critical risks', () => {
  const items: StrategicToolItem[] = [
    {
      id: 'p1',
      institutionId: 'inst_1',
      workspaceId: 'ws_1',
      toolId: 'porter',
      dimension: 'Rivalidad entre Competidores',
      title: 'Alta competencia zonal',
      description: '3 clubes en radio de 2 km',
      evidenceSource: 'Relevamiento propio',
      confidence: 'Comprobado',
      status: 'Activo',
      priority: 'Alta',
      impactScore: 4,
      createdBy: 'u1',
      createdAtISO: '2026-01-01T00:00:00Z',
      updatedAtISO: '2026-01-01T00:00:00Z',
    },
    {
      id: 'r1',
      institutionId: 'inst_1',
      workspaceId: 'ws_1',
      toolId: 'riesgos',
      dimension: 'Financiero',
      title: 'Mora masiva',
      description: 'Caída de cobrabilidad',
      evidenceSource: 'Tesorería',
      confidence: 'Comprobado',
      status: 'Abierto',
      priority: 'Alta',
      impactScore: 5,
      urgencyOrProbScore: 4,
      mitigationPlan: '',
      createdBy: 'u1',
      createdAtISO: '2026-01-01T00:00:00Z',
      updatedAtISO: '2026-01-01T00:00:00Z',
    },
  ];
  const porter = calculatePorterSummary(items);
  assert.equal(porter.overallIntensity, 4);
  assert.equal(porter.attractivenessLabel, 'Exigente');

  const obj: StrategicObjective = {
    id: 'o1',
    institutionId: 'inst_1',
    workspaceId: 'ws_1',
    horizon: 'Anual',
    perspective: 'Financiera',
    title: 'Equilibrio financiero',
    smartDescription: 'Superar 10% margen',
    baseline: 0,
    target: 100,
    currentValue: 40,
    unit: '%',
    budgetAllocated: 1000,
    budgetExecuted: 1200,
    startDateISO: '2026-01-01',
    endDateISO: '2026-02-01',
    responsibleName: 'Enzo',
    status: 'En Curso',
    approvalStatus: 'Pendiente Aprobación',
    linkedSourceNote: 'Finanzas',
    isLocked: false,
    createdBy: 'u1',
    updatedAtISO: '2026-02-10T00:00:00Z',
  };

  const kpi: StrategicKPI = {
    id: 'k1',
    institutionId: 'inst_1',
    workspaceId: 'ws_1',
    objectiveId: 'o1',
    name: 'Cobranza a término',
    formula: 'Cobradas / Emitidas',
    unit: '%',
    baseline: 50,
    target: 90,
    currentValue: 60,
    frequency: 'Mensual',
    thresholdWarningPct: 75,
    dataSource: 'Tesorería',
    responsibleName: 'Enzo',
    history: [],
    updatedAtISO: '2026-02-10T00:00:00Z',
  };

  assert.equal(calculateObjectiveProgressPct(obj), 40);
  assert.equal(calculateKpiAttainmentPct(kpi), 25);

  const bsc = calculateBscPerspectiveSummary([obj], items);
  assert.equal(bsc[0].budgetAllocated, 1000);

  const proj = computeScenarioProjection({
    horizon: 'Trienal',
    baseRevenue: 100000,
    baseCost: 80000,
    growthPct: 10,
    costDeltaPct: 5,
    retentionDeltaPct: 2,
    capexInvestment: 20000,
  });
  assert.ok(proj.projectedRevenue > proj.projectedCost);
  assert.ok(proj.feasibilityScore > 0 && proj.riskScore > 0);

  const alerts = evaluateStrategicAlerts({
    objectives: [obj],
    projects: [],
    tasks: [],
    kpis: [kpi],
    toolItems: items,
    todayISO: '2026-06-01',
  });
  const categories = new Set(alerts.map((a) => a.category));
  assert.ok(categories.has('Presupuesto'));
  assert.ok(categories.has('Plazos'));
  assert.ok(categories.has('Aprobación'));
  assert.ok(categories.has('KPIs'));
  assert.ok(categories.has('Riesgos'));
});

test('Zero-hallucination deterministic audit never fabricates operational data on empty SportPro snapshot', () => {
  const ws = createInitialWorkspace({
    id: 'ws_empty',
    institutionId: 'inst_empty',
    institutionName: 'Club Prueba',
    rubro: 'Club Deportivo',
    currency: 'ARS$',
    ownerUid: 'u_test',
  });
  const emptySnapshot: StrategicSportProSnapshot = {
    institutionId: 'inst_empty',
    institutionName: 'Club Prueba',
    rubro: 'Club Deportivo',
    plan: 'Pro Club',
    currency: 'ARS$',
    branchesCount: 1,
    branchNames: ['Sede Central'],
    totalOperationalItems: 0,
    itemsByArea: {},
    itemsByModule: {},
    openNotificationsCount: 0,
    criticalNotificationsCount: 0,
    notificationTitles: [],
    emergencyAlertsCount: 0,
    unresolvedEmergenciesCount: 0,
    auditLogsCount: 0,
    recentAuditActions: [],
    sampleEvidenceItems: [],
  };

  const report = buildDeterministicStrategicReport({
    taskType: 'audit_sportpro',
    workspace: ws,
    snapshot: emptySnapshot,
    toolItems: [],
    objectives: [],
    projects: [],
    tasks: [],
    kpis: [],
    impacts: [],
    scenarios: [],
  });

  assert.equal(report.engineUsed, 'sportpro-deterministic-audit');
  assert.ok(report.limitationsAndGaps.some((g) => g.includes('moduleItems')));
  assert.ok(report.limitationsAndGaps.some((g) => g.includes('KPI')));
  assert.ok(report.verifiedFacts.every((f) => f.source.length > 0));
});
