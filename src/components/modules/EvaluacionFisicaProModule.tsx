/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  Dumbbell,
  FileText,
  Gauge,
  Heart,
  History,
  Info,
  Lightbulb,
  Move,
  Pencil,
  Play,
  Plus,
  Printer,
  Scale,
  Search,
  Send,
  Star,
  Target,
  Trash2,
  TrendingDown,
  TrendingUp,
  Trophy,
  UserPlus,
  Users,
  X,
  Zap,
  Crosshair,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSportPro } from '../../context/SportProContext';
import { RecommendedExerciseVideos } from './RecommendedExerciseVideos';
import type { Component } from '../../lib/physicalProGuides';
import { toLocalDateISO } from '../../lib/calendarUtils';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { CrudBulkActionsBar, CrudConfirmModal } from '../shared/CrudBulkActionsBar';
import {
  DEFAULT_TEST_LIBRARY,
  EVAL_CATEGORIES,
  EVAL_IMAGES,
  type EvalAthleteOption,
  type EvaluationRecord,
  type EvaluacionFisicaProStore,
  type ImprovementPlan,
  type PhysicalTestCategory,
  type PhysicalTestDef,
  type RecommendedWorkout,
  computeEvaluationMetrics,
  exportEvaluacionPDF,
  exportEvaluacionesCSV,
  formatDisplayDate,
  formatNumericValue,
  loadAthletesFromSaludStore,
  loadEvaluacionStore,
  saveEvaluacionStore,
} from '../../lib/evaluacionFisicaProUtils';

type ModuleTab = 'dashboard' | 'biblioteca' | 'evaluaciones' | 'planes' | 'informes';
type AnalysisTab = 'analisis' | 'recomendaciones' | 'plan';

const CATEGORY_ICONS: Record<PhysicalTestCategory, React.FC<{ className?: string }>> = {
  'Resistencia Aeróbica': Activity,
  Velocidad: Gauge,
  Fuerza: Dumbbell,
  Potencia: Zap,
  Agilidad: Target,
  Movilidad: Move,
  Equilibrio: Scale,
  Coordinación: Crosshair,
  'Tests por Deporte': Trophy,
};

const SafeEvalImage: React.FC<{
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}> = ({ src, alt, className = 'w-full h-full object-cover', fallbackLabel }) => {
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    setErrored(false);
  }, [src]);

  if (errored || !src) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-slate-800 via-slate-900 to-rose-950 flex flex-col items-center justify-center p-3 text-center">
        <Activity className="w-7 h-7 text-rose-400/80 mb-1" />
        {fallbackLabel && (
          <span className="text-[11px] font-medium text-slate-300 line-clamp-1">{fallbackLabel}</span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={className}
    />
  );
};

const PerformanceGauge: React.FC<{
  scorePct: number;
  statusLevel: string;
  isDark: boolean;
}> = ({ scorePct, statusLevel, isDark }) => {
  const clamped = Math.max(0, Math.min(100, scorePct));
  const size = 132;
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  // Open bottom arc (240deg sweep)
  const arcFraction = 240 / 360;
  const arcLength = circumference * arcFraction;
  const dashOffset = arcLength - (arcLength * clamped) / 100;

  const statusColor =
    clamped >= 82
      ? '#22c55e'
      : clamped >= 68
      ? '#22c55e'
      : clamped >= 56
      ? '#f59e0b'
      : '#ef4444';

  const statusTextCls =
    clamped >= 68
      ? 'text-emerald-600 dark:text-emerald-400'
      : clamped >= 56
      ? 'text-amber-600 dark:text-amber-400'
      : 'text-rose-600 dark:text-rose-400';

  return (
    <div className="relative flex flex-col items-center justify-center shrink-0" style={{ width: size, height: 118 }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="overflow-visible"
        aria-label={`Rendimiento ${clamped} por ciento: ${statusLevel}`}
      >
        <defs>
          <linearGradient id="evalGaugeGrad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#16a34a" />
            <stop offset="58%" stopColor="#22c55e" />
            <stop offset="100%" stopColor={clamped >= 80 ? '#22c55e' : '#eab308'} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.1)'}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${arcLength} ${circumference}`}
          transform={`rotate(150 ${size / 2} ${size / 2})`}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={clamped < 56 ? statusColor : 'url(#evalGaugeGrad)'}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${arcLength} ${circumference}`}
          strokeDashoffset={dashOffset}
          transform={`rotate(150 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset 450ms cubic-bezier(0.16, 1, 0.3, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center pt-2 text-center">
        <span className="text-[28px] font-extrabold leading-none tracking-tight tabular-nums text-slate-900 dark:text-white">
          {clamped}%
        </span>
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-1">
          Rendimiento
        </span>
        <span className={`text-xs font-bold mt-0.5 ${statusTextCls}`}>
          {statusLevel}
        </span>
      </div>
    </div>
  );
};

function LegacyTestInfo({ test, open }: { test: PhysicalTestDef; open: (test: PhysicalTestDef) => void }) {
  return <button type="button" onClick={() => open(test)} title={'Información sobre ' + test.name}
    aria-label={'Información sobre ' + test.name} aria-haspopup="dialog"
    className="shrink-0 rounded-lg p-2 text-sky-600 hover:bg-sky-500/15 dark:text-sky-400 focus-visible:ring-2 focus-visible:ring-sky-500">
    <Info size={18}/>
  </button>;
}

export const EvaluacionFisicaProModule: React.FC = () => {
  const { activeInstitution, addNotification, logAudit, theme, createModuleItem } = useSportPro();
  const isDark = theme === 'dark';

  const [store, setStore] = useState<EvaluacionFisicaProStore>(() =>
    loadEvaluacionStore(activeInstitution.id)
  );

  // Sync store when institution switches
  useEffect(() => {
    const loaded = loadEvaluacionStore(activeInstitution.id);
    const freshAthletes = loadAthletesFromSaludStore(activeInstitution.id);
    setStore({
      ...loaded,
      athletes: freshAthletes.length > 0 ? freshAthletes : loaded.athletes,
    });
  }, [activeInstitution.id]);

  // Persist changes
  useEffect(() => {
    saveEvaluacionStore(activeInstitution.id, store);
  }, [activeInstitution.id, store]);

  const allTests = useMemo<PhysicalTestDef[]>(() => {
    return [...DEFAULT_TEST_LIBRARY, ...store.customTests];
  }, [store.customTests]);

  const [activeTab, setActiveTab] = useState<ModuleTab>('dashboard');
  const [analysisTab, setAnalysisTab] = useState<AnalysisTab>('analisis');
  const [selectedAthleteId, setSelectedAthleteId] = useState<string>(
    () => store.athletes[0]?.id || ''
  );
  const [selectedCategory, setSelectedCategory] = useState<PhysicalTestCategory>('Resistencia Aeróbica');
  const [selectedTestId, setSelectedTestId] = useState<string>('test_cooper');
  const [searchQuery, setSearchQuery] = useState('');
  const [libraryCategoryFilter, setLibraryCategoryFilter] = useState<'Todas' | PhysicalTestCategory>('Todas');
  const [historyScope, setHistoryScope] = useState<'athlete' | 'all'>('athlete');
  const [historyTestFilter, setHistoryTestFilter] = useState<string>('all');
  const [plansScope, setPlansScope] = useState<'athlete' | 'all'>('athlete');

  // Bulk selection & wipe state
  const [selectedEvalIds, setSelectedEvalIds] = useState<string[]>([]);
  const [selectedPlanIds, setSelectedPlanIds] = useState<string[]>([]);
  const [showWipeAllModal, setShowWipeAllModal] = useState<boolean>(false);
  const [showClearCustomTestsModal, setShowClearCustomTestsModal] = useState<boolean>(false);

  // Form state
  const [formDateISO, setFormDateISO] = useState<string>(() => toLocalDateISO(new Date()));
  const [formPrimaryValue, setFormPrimaryValue] = useState<string>('2850');
  const [formSecondaryValue, setFormSecondaryValue] = useState<string>('182');
  const [formEvaluator, setFormEvaluator] = useState<string>('PF Lic. Romero');
  const [formNotes, setFormNotes] = useState<string>('');

  // Modals & toast
  const [toastMsg, setToastMsg] = useState<string>('');
  const [instructionsModalTest, setInstructionsModalTest] = useState<PhysicalTestDef | null>(null);
  const [workoutModal, setWorkoutModal] = useState<RecommendedWorkout | null>(null);
  const [showScheduleModal, setShowScheduleModal] = useState<boolean>(false);
  const [scheduleDateInput, setScheduleDateInput] = useState<string>(store.nextEvaluationDateISO);
  const [scheduleTestInput, setScheduleTestInput] = useState<string>(store.nextEvaluationTestName);
  const [showCustomTestModal, setShowCustomTestModal] = useState<boolean>(false);
  const [editingCustomTestId, setEditingCustomTestId] = useState<string | null>(null);

  // Create athlete modal
  const [showAthleteModal, setShowAthleteModal] = useState<boolean>(false);
  const [newAthName, setNewAthName] = useState('');
  const [newAthSport, setNewAthSport] = useState('Fútbol');
  const [newAthCategory, setNewAthCategory] = useState('Primera');
  const [newAthTeam, setNewAthTeam] = useState('');

  // Edit evaluation modal
  const [editingEval, setEditingEval] = useState<EvaluationRecord | null>(null);
  const [editEvalDate, setEditEvalDate] = useState('');
  const [editEvalPrimary, setEditEvalPrimary] = useState('');
  const [editEvalSecondary, setEditEvalSecondary] = useState('');
  const [editEvalEvaluator, setEditEvalEvaluator] = useState('');
  const [editEvalNotes, setEditEvalNotes] = useState('');

  // Edit plan modal
  const [editingPlan, setEditingPlan] = useState<ImprovementPlan | null>(null);
  const [editPlanTitle, setEditPlanTitle] = useState('');
  const [editPlanGoal, setEditPlanGoal] = useState('');
  const [editPlanStatus, setEditPlanStatus] = useState<ImprovementPlan['status']>('Activo');

  // Custom test form
  const [customName, setCustomName] = useState('');
  const [customCategory, setCustomCategory] = useState<PhysicalTestCategory>('Tests por Deporte');
  const [customUnit, setCustomUnit] = useState('pts');
  const [customBenchmark, setCustomBenchmark] = useState('80');
  const [customHigherIsBetter, setCustomHigherIsBetter] = useState(true);
  const [customDuration, setCustomDuration] = useState('10 min');
  const [customObjective, setCustomObjective] = useState('');
  const [customMaterials, setCustomMaterials] = useState('Conos, cronómetro');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3200);
  };

  // Ensure valid athlete selection
  const activeAthlete = useMemo(() => {
    return store.athletes.find((a) => a.id === selectedAthleteId) || store.athletes[0];
  }, [store.athletes, selectedAthleteId]);

  const selectedTest = useMemo(() => {
    return allTests.find((t) => t.id === selectedTestId) || allTests[0];
  }, [allTests, selectedTestId]);

  // Sync input defaults when selected test changes
  useEffect(() => {
    setFormPrimaryValue(String(selectedTest.defaultSampleValue));
    setFormSecondaryValue(
      selectedTest.secondaryDefaultValue !== undefined ? String(selectedTest.secondaryDefaultValue) : ''
    );
  }, [selectedTest.id, selectedTest.defaultSampleValue, selectedTest.secondaryDefaultValue]);

  const handleSelectCategory = (cat: PhysicalTestCategory) => {
    setSelectedCategory(cat);
    const firstInCat = allTests.find((t) => t.capacityCategory === cat);
    if (firstInCat) setSelectedTestId(firstInCat.id);
  };

  const categoryTests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      return allTests.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.capacityCategory.toLowerCase().includes(q) ||
          t.objective.toLowerCase().includes(q)
      );
    }
    return allTests.filter((t) => t.capacityCategory === selectedCategory);
  }, [allTests, selectedCategory, searchQuery]);

  const libraryTests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allTests.filter((t) => {
      const catOk = libraryCategoryFilter === 'Todas' || t.capacityCategory === libraryCategoryFilter;
      const qOk =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.capacityCategory.toLowerCase().includes(q) ||
        t.objective.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [allTests, libraryCategoryFilter, searchQuery]);

  const athleteEvaluations = useMemo(() => {
    if (!activeAthlete) return [];
    return store.evaluations
      .filter((e) => e.athleteId === activeAthlete.id)
      .sort((a, b) => b.dateISO.localeCompare(a.dateISO));
  }, [store.evaluations, activeAthlete]);

  // Active evaluation to display in gauge & right panel
  const featuredEvaluation = useMemo<EvaluationRecord | null>(() => {
    if (!activeAthlete) return null;
    const sameTest = athleteEvaluations.find((e) => e.testId === selectedTest.id);
    return sameTest || athleteEvaluations[0] || null;
  }, [athleteEvaluations, activeAthlete, selectedTest.id]);

  // KPI metrics calculated from real store data
  const totalEvaluations = store.evaluations.length;
  const distinctAthletesEvaluated = useMemo(() => {
    return new Set(store.evaluations.map((e) => e.athleteId)).size;
  }, [store.evaluations]);
  const averageScorePct = useMemo(() => {
    if (store.evaluations.length === 0) return 0;
    const sum = store.evaluations.reduce((acc, e) => acc + e.scorePct, 0);
    return Math.round(sum / store.evaluations.length);
  }, [store.evaluations]);
  const lastEvalDateISO = athleteEvaluations[0]?.dateISO || store.evaluations[0]?.dateISO || '';
  const latestEvolution = featuredEvaluation?.evolutionPct ?? null;

  const filteredHistory = useMemo(() => {
    return store.evaluations
      .filter((e) => (historyScope === 'athlete' ? e.athleteId === activeAthlete?.id : true))
      .filter((e) => (historyTestFilter === 'all' ? true : e.testId === historyTestFilter))
      .sort((a, b) => b.dateISO.localeCompare(a.dateISO));
  }, [store.evaluations, historyScope, historyTestFilter, activeAthlete]);

  const evolutionChartData = useMemo(() => {
    const asc = [...filteredHistory].sort((a, b) => a.dateISO.localeCompare(b.dateISO));
    return asc.map((r) => ({
      date: formatDisplayDate(r.dateISO).slice(0, 5),
      puntaje: r.scorePct,
      valor: r.primaryValue,
      test: r.testName,
    }));
  }, [filteredHistory]);

  const visiblePlans = useMemo(() => {
    return store.improvementPlans.filter((p) =>
      plansScope === 'athlete' ? p.athleteId === activeAthlete?.id : true
    );
  }, [store.improvementPlans, plansScope, activeAthlete]);

  const activeAthletePlan = useMemo(() => {
    return store.improvementPlans.find((p) => p.athleteId === activeAthlete?.id);
  }, [store.improvementPlans, activeAthlete]);

  // Handlers
  const handleEvaluatePerformance = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!activeAthlete) return;
    const parsedPrimary = Number(String(formPrimaryValue).replace(',', '.'));
    if (!Number.isFinite(parsedPrimary) || parsedPrimary <= 0) {
      showToast('Ingresá un resultado numérico válido mayor a cero.');
      return;
    }
    const parsedSecondary = formSecondaryValue.trim()
      ? Number(String(formSecondaryValue).replace(',', '.'))
      : undefined;

    const previousSameTest = athleteEvaluations.find((ev) => ev.testId === selectedTest.id);
    const newRecord = computeEvaluationMetrics({
      test: selectedTest,
      athlete: activeAthlete,
      primaryValue: parsedPrimary,
      secondaryValue: Number.isFinite(parsedSecondary) ? parsedSecondary : undefined,
      previousSameTest,
      dateISO: formDateISO || toLocalDateISO(new Date()),
      evaluator: formEvaluator.trim() || 'Preparador Físico',
      notes: formNotes.trim() || `Evaluación realizada en ${activeInstitution.name}.`,
      institutionId: activeInstitution.id,
    });

    setStore((prev) => ({
      ...prev,
      evaluations: [newRecord, ...prev.evaluations],
    }));

    void createModuleItem({
      moduleId: 'evaluaciones',
      areaId: 'area_salud',
      title: `${selectedTest.shortName} — ${activeAthlete.name}`,
      subtitle: `${selectedTest.capacityCategory} · ${newRecord.statusLevel}`,
      category: activeAthlete.category,
      status: 'Validado',
      metricValue: formatNumericValue(newRecord.primaryValue, newRecord.unit),
    });

    addNotification({
      title: 'Evaluación Física Registrada',
      body: `${activeAthlete.name} · ${selectedTest.name}: ${formatNumericValue(newRecord.primaryValue, newRecord.unit)} (${newRecord.statusLevel}).`,
      level: 'info',
      moduleId: 'evaluaciones',
    });
    logAudit('Evaluación Física PRO', 'evaluaciones', `${selectedTest.name} · ${activeAthlete.name} · ${newRecord.scorePct}%`);
    setFormNotes('');
    showToast(`Evaluación guardada: ${newRecord.scorePct}% (${newRecord.statusLevel}).`);
  };

  const handleGeneratePlan = () => {
    if (!activeAthlete) return;
    const baseWorkouts = selectedTest.recommendedWorkouts;
    const newPlan: ImprovementPlan = {
      id: `plan_${Date.now()}`,
      institutionId: activeInstitution.id,
      athleteId: activeAthlete.id,
      athleteName: activeAthlete.name,
      testId: selectedTest.id,
      testName: selectedTest.name,
      title: `Plan de Mejora: ${selectedTest.capacityCategory}`,
      targetCapacity: selectedTest.capacityCategory,
      goalSummary: `Optimizar el rendimiento de ${activeAthlete.name} en ${selectedTest.name} superando la referencia de ${selectedTest.defaultBenchmark} ${selectedTest.unit}.`,
      sessions: baseWorkouts.map((w, idx) => ({
        sessionNumber: idx + 1,
        title: w.title,
        description: w.subtitle,
        exercises: w.exercises,
        durationOrVolume: w.duration,
        frequency: w.frequency,
        intensity: w.intensity,
        recovery: w.recovery,
      })),
      createdAtISO: toLocalDateISO(new Date()),
      status: 'Activo',
    };

    setStore((prev) => ({
      ...prev,
      improvementPlans: [newPlan, ...prev.improvementPlans],
    }));
    addNotification({
      title: 'Plan de Mejora Generado',
      body: `${newPlan.title} asignado a ${activeAthlete.name}.`,
      level: 'info',
      moduleId: 'evaluaciones',
    });
    setAnalysisTab('plan');
    showToast(`Plan de mejora creado para ${activeAthlete.name}.`);
  };

  const handleAddWorkoutToPlan = (workout: RecommendedWorkout) => {
    if (!activeAthlete) return;
    setStore((prev) => {
      const existing = prev.improvementPlans.find((p) => p.athleteId === activeAthlete.id);
      if (existing) {
        const already = existing.sessions.some((s) => s.title === workout.title);
        if (already) return prev;
        return {
          ...prev,
          improvementPlans: prev.improvementPlans.map((p) =>
            p.id === existing.id
              ? {
                  ...p,
                  sessions: [
                    ...p.sessions,
                    {
                      sessionNumber: p.sessions.length + 1,
                      title: workout.title,
                      description: workout.subtitle,
                      exercises: workout.exercises,
                      durationOrVolume: workout.duration,
                      frequency: workout.frequency,
                      intensity: workout.intensity,
                      recovery: workout.recovery,
                    },
                  ],
                }
              : p
          ),
        };
      }
      const created: ImprovementPlan = {
        id: `plan_${Date.now()}`,
        institutionId: activeInstitution.id,
        athleteId: activeAthlete.id,
        athleteName: activeAthlete.name,
        testId: selectedTest.id,
        testName: selectedTest.name,
        title: `Plan de Mejora: ${selectedTest.capacityCategory}`,
        targetCapacity: selectedTest.capacityCategory,
        goalSummary: `Programa personalizado orientado a ${selectedTest.name}.`,
        sessions: [
          {
            sessionNumber: 1,
            title: workout.title,
            description: workout.subtitle,
            exercises: workout.exercises,
            durationOrVolume: workout.duration,
            frequency: workout.frequency,
            intensity: workout.intensity,
            recovery: workout.recovery,
          },
        ],
        createdAtISO: toLocalDateISO(new Date()),
        status: 'Activo',
      };
      return { ...prev, improvementPlans: [created, ...prev.improvementPlans] };
    });
    setWorkoutModal(null);
    showToast(`"${workout.title}" agregado al plan de mejora.`);
  };

  const handleSendPlanToPlanning = async (plan: ImprovementPlan) => {
    await createModuleItem({
      moduleId: 'planificacion',
      areaId: 'area_entrenamiento',
      title: `${plan.title} — ${plan.athleteName}`,
      subtitle: `${plan.sessions.length} sesiones · ${plan.targetCapacity}`,
      status: 'Programado',
      metricValue: `${plan.sessions.length} ses.`,
    });
    addNotification({
      title: 'Plan Enviado a Planificación',
      body: `${plan.title} para ${plan.athleteName} quedó vinculado en Planificación.`,
      level: 'info',
      moduleId: 'planificacion',
    });
    showToast('Plan transferido al módulo de Planificación.');
  };

  const handleDeleteEvaluation = (id: string) => {
    setStore((prev) => ({
      ...prev,
      evaluations: prev.evaluations.filter((e) => e.id !== id),
    }));
    setSelectedEvalIds((prev) => prev.filter((x) => x !== id));
    showToast('Evaluación eliminada del historial.');
  };

  const handleDeleteSelectedEvaluations = () => {
    const toRemove = new Set(selectedEvalIds);
    setStore((prev) => ({
      ...prev,
      evaluations: prev.evaluations.filter((e) => !toRemove.has(e.id)),
    }));
    setSelectedEvalIds([]);
    showToast(`${toRemove.size} evaluación(es) eliminada(s).`);
  };

  const handleDeleteAllEvaluations = () => {
    setStore((prev) => ({
      ...prev,
      evaluations: [],
    }));
    setSelectedEvalIds([]);
    showToast('Se eliminaron todas las evaluaciones registradas.');
  };

  const openEditEvaluation = (ev: EvaluationRecord) => {
    setEditingEval(ev);
    setEditEvalDate(ev.dateISO);
    setEditEvalPrimary(String(ev.primaryValue));
    setEditEvalSecondary(ev.secondaryValue !== undefined ? String(ev.secondaryValue) : '');
    setEditEvalEvaluator(ev.evaluator);
    setEditEvalNotes(ev.notes);
  };

  const handleSaveEditEvaluation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEval) return;
    const parsedPrimary = Number(String(editEvalPrimary).replace(',', '.'));
    if (!Number.isFinite(parsedPrimary) || parsedPrimary <= 0) {
      showToast('Ingresá un valor numérico válido.');
      return;
    }
    const parsedSecondary = editEvalSecondary.trim()
      ? Number(String(editEvalSecondary).replace(',', '.'))
      : undefined;
    const testDef = allTests.find((t) => t.id === editingEval.testId) || selectedTest;
    const athRef: EvalAthleteOption = store.athletes.find((a) => a.id === editingEval.athleteId) || {
      id: editingEval.athleteId,
      name: editingEval.athleteName,
      sport: editingEval.sport,
      category: editingEval.category,
      team: editingEval.team,
    };
    const previousSame = store.evaluations
      .filter((ev) => ev.id !== editingEval.id && ev.athleteId === editingEval.athleteId && ev.testId === editingEval.testId && ev.dateISO <= editEvalDate)
      .sort((a, b) => b.dateISO.localeCompare(a.dateISO))[0];

    const recomputed = computeEvaluationMetrics({
      test: testDef,
      athlete: athRef,
      primaryValue: parsedPrimary,
      secondaryValue: Number.isFinite(parsedSecondary) ? parsedSecondary : undefined,
      previousSameTest: previousSame,
      dateISO: editEvalDate || editingEval.dateISO,
      evaluator: editEvalEvaluator.trim() || 'Preparador Físico',
      notes: editEvalNotes.trim(),
      institutionId: activeInstitution.id,
    });

    setStore((prev) => ({
      ...prev,
      evaluations: prev.evaluations.map((ev) =>
        ev.id === editingEval.id ? { ...recomputed, id: editingEval.id } : ev
      ),
    }));
    setEditingEval(null);
    showToast('Evaluación actualizada.');
  };

  const handleCreateAthlete = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAthName.trim()) return;
    const created: EvalAthleteOption = {
      id: `ath_${Date.now()}`,
      name: newAthName.trim(),
      sport: newAthSport.trim() || 'Fútbol',
      category: newAthCategory.trim() || 'General',
      team: newAthTeam.trim() || activeInstitution.name,
    };
    setStore((prev) => ({
      ...prev,
      athletes: [...prev.athletes, created],
    }));
    setSelectedAthleteId(created.id);
    setNewAthName('');
    setShowAthleteModal(false);
    showToast(`Deportista "${created.name}" agregado.`);
  };

  const handleDeletePlan = (id: string) => {
    setStore((prev) => ({
      ...prev,
      improvementPlans: prev.improvementPlans.filter((p) => p.id !== id),
    }));
    setSelectedPlanIds((prev) => prev.filter((x) => x !== id));
    showToast('Plan eliminado.');
  };

  const handleDeleteSelectedPlans = () => {
    const toRemove = new Set(selectedPlanIds);
    setStore((prev) => ({
      ...prev,
      improvementPlans: prev.improvementPlans.filter((p) => !toRemove.has(p.id)),
    }));
    setSelectedPlanIds([]);
    showToast(`${toRemove.size} plan(es) eliminado(s).`);
  };

  const handleDeleteAllPlans = () => {
    setStore((prev) => ({
      ...prev,
      improvementPlans: [],
    }));
    setSelectedPlanIds([]);
    showToast('Se eliminaron todos los planes de mejora.');
  };

  const openEditPlan = (plan: ImprovementPlan) => {
    setEditingPlan(plan);
    setEditPlanTitle(plan.title);
    setEditPlanGoal(plan.goalSummary);
    setEditPlanStatus(plan.status);
  };

  const handleSaveEditPlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlan || !editPlanTitle.trim()) return;
    setStore((prev) => ({
      ...prev,
      improvementPlans: prev.improvementPlans.map((p) =>
        p.id === editingPlan.id
          ? {
              ...p,
              title: editPlanTitle.trim(),
              goalSummary: editPlanGoal.trim(),
              status: editPlanStatus,
            }
          : p
      ),
    }));
    setEditingPlan(null);
    showToast('Plan actualizado.');
  };

  const handleWipeAllModuleData = () => {
    setStore({
      athletes: [],
      evaluations: [],
      improvementPlans: [],
      customTests: [],
      nextEvaluationDateISO: '',
      nextEvaluationTestName: '',
    });
    setSelectedAthleteId('');
    setSelectedEvalIds([]);
    setSelectedPlanIds([]);
    setShowWipeAllModal(false);
    showToast('Todos los datos de Evaluación Física PRO fueron eliminados.');
  };

  const handleCyclePlanStatus = (id: string) => {
    const order: ImprovementPlan['status'][] = ['Activo', 'En revisión', 'Completado'];
    setStore((prev) => ({
      ...prev,
      improvementPlans: prev.improvementPlans.map((p) => {
        if (p.id !== id) return p;
        const nextIdx = (order.indexOf(p.status) + 1) % order.length;
        return { ...p, status: order[nextIdx] };
      }),
    }));
  };

  const handleSaveSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    setStore((prev) => ({
      ...prev,
      nextEvaluationDateISO: scheduleDateInput,
      nextEvaluationTestName: scheduleTestInput.trim() || selectedTest.shortName,
    }));
    setShowScheduleModal(false);
    showToast('Próxima evaluación programada.');
  };

  const openEditCustomTest = (t: PhysicalTestDef) => {
    setEditingCustomTestId(t.id);
    setCustomName(t.name);
    setCustomCategory(t.capacityCategory);
    setCustomUnit(t.unit);
    setCustomBenchmark(String(t.defaultBenchmark));
    setCustomHigherIsBetter(t.higherIsBetter);
    setCustomDuration(t.durationLabel);
    setCustomObjective(t.objective);
    setCustomMaterials(t.materials.join(', '));
    setShowCustomTestModal(true);
  };

  const handleDeleteCustomTest = (id: string) => {
    setStore((prev) => ({
      ...prev,
      customTests: prev.customTests.filter((t) => t.id !== id),
    }));
    if (selectedTestId === id) setSelectedTestId(DEFAULT_TEST_LIBRARY[0].id);
    showToast('Test personalizado eliminado.');
  };

  const handleDeleteAllCustomTests = () => {
    setStore((prev) => ({
      ...prev,
      customTests: [],
    }));
    setSelectedTestId(DEFAULT_TEST_LIBRARY[0].id);
    setShowClearCustomTestsModal(false);
    showToast('Todos los tests personalizados fueron eliminados.');
  };

  const handleCreateCustomTest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    const bench = Number(customBenchmark) || 80;
    const materialsList = customMaterials.split(',').map((m) => m.trim()).filter(Boolean);

    if (editingCustomTestId) {
      setStore((prev) => ({
        ...prev,
        customTests: prev.customTests.map((t) =>
          t.id === editingCustomTestId
            ? {
                ...t,
                name: customName.trim(),
                shortName: customName.trim(),
                capacityCategory: customCategory,
                unit: customUnit.trim() || 'pts',
                primaryFieldLabel: `Resultado (${customUnit.trim() || 'pts'})`,
                defaultSampleValue: bench,
                defaultBenchmark: bench,
                higherIsBetter: customHigherIsBetter,
                durationLabel: customDuration.trim() || '10 min',
                objective: customObjective.trim() || t.objective,
                description: customObjective.trim() || t.description,
                materials: materialsList.length > 0 ? materialsList : t.materials,
              }
            : t
        ),
      }));
      setEditingCustomTestId(null);
      setShowCustomTestModal(false);
      setCustomName('');
      setCustomObjective('');
      showToast('Test personalizado actualizado.');
      return;
    }

    const newTest: PhysicalTestDef = {
      id: `test_custom_${Date.now()}`,
      name: customName.trim(),
      shortName: customName.trim(),
      capacityCategory: customCategory,
      sportScope: activeAthlete?.sport || 'Todos',
      objective: customObjective.trim() || `Evaluación institucional personalizada de ${customCategory.toLowerCase()}.`,
      description: customObjective.trim() || 'Protocolo definido por el cuerpo técnico del club.',
      protocol: 'Ejecutar según criterio y estandarización del preparador físico de la institución.',
      materials: materialsList,
      durationLabel: customDuration.trim() || '10 min',
      attempts: 2,
      recoveryTime: '2 min entre intentos',
      unit: customUnit.trim() || 'pts',
      primaryFieldLabel: `Resultado (${customUnit.trim() || 'pts'})`,
      primaryStep: 1,
      defaultSampleValue: bench,
      secondaryFieldLabel: 'Frecuencia Cardíaca',
      secondaryUnit: 'lpm',
      secondaryDefaultValue: 165,
      defaultBenchmark: bench,
      higherIsBetter: customHigherIsBetter,
      imageUrl: EVAL_IMAGES.field,
      commonErrors: ['No respetar la pausa reglamentaria entre intentos'],
      safetyTips: ['Realizar entrada en calor general y específica previa'],
      recommendedWorkouts: DEFAULT_TEST_LIBRARY[0].recommendedWorkouts,
      isCustom: true,
    };

    setStore((prev) => ({
      ...prev,
      customTests: [newTest, ...prev.customTests],
    }));
    setSelectedCategory(newTest.capacityCategory);
    setSelectedTestId(newTest.id);
    setShowCustomTestModal(false);
    setCustomName('');
    setCustomObjective('');
    showToast(`Test "${newTest.name}" añadido a la biblioteca.`);
  };

  const handleExportPdf = () => {
    if (!activeAthlete) return;
    exportEvaluacionPDF({
      institutionName: activeInstitution.name,
      athlete: activeAthlete,
      evaluations: athleteEvaluations,
      activePlan: activeAthletePlan,
    });
    showToast('Informe PDF descargado correctamente.');
  };

  // Surface styling tokens paired cleanly for light & dark mode
  const cardCls =
    'rounded-2xl border border-slate-200 dark:border-white/[0.09] bg-white dark:bg-[#11151d] shadow-sm dark:shadow-none';
  const subSurfaceCls =
    'rounded-xl border border-slate-200 dark:border-white/[0.07] bg-slate-50 dark:bg-[#0b0e14]';
  const inputCls =
    'w-full rounded-xl border border-slate-300 dark:border-white/[0.12] bg-white dark:bg-[#0b0e14] px-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-500/40 focus:border-rose-500';
  const mutedTextCls = 'text-slate-500 dark:text-slate-400';

  const statusTone = (level: EvaluationRecord['statusLevel']) => {
    if (level === 'Excelente' || level === 'Muy bueno' || level === 'Bueno') {
      return 'text-emerald-600 dark:text-emerald-400';
    }
    if (level === 'Adecuado') return 'text-amber-600 dark:text-amber-400';
    return 'text-rose-600 dark:text-rose-400';
  };

  const statusIconBg = (level: EvaluationRecord['statusLevel']) => {
    if (level === 'Excelente' || level === 'Muy bueno' || level === 'Bueno') {
      return 'bg-emerald-500 text-white';
    }
    if (level === 'Adecuado') return 'bg-amber-500 text-white';
    return 'bg-rose-500 text-white';
  };

  const evalToRender = featuredEvaluation;

  return (
    <div className="space-y-4 pb-10 text-slate-900 dark:text-slate-100">
      {/* HEADER */}
      <div className={`${cardCls} overflow-hidden`}>
        <div className="relative px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-[#161219] to-[#1a0d11] text-white dark:from-[#12161f] dark:via-[#191117] dark:to-[#1d0e13]">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-rose-600/20 border border-rose-500/35 flex items-center justify-center text-rose-400 shrink-0">
              <Activity className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight leading-tight flex items-center gap-2 min-w-0">
                <span className="truncate">Evaluación Física PRO</span>
                <HelpInfoButton helpId="evaluaciones" size="sm" />
              </h1>
              <p className="text-xs text-slate-300 truncate">
                Test, análisis y recomendaciones personalizadas
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-black/35 px-3 py-1.5">
              <Users className="w-4 h-4 text-rose-400 shrink-0" />
              <label htmlFor="eval-athlete-select" className="sr-only">
                Seleccionar deportista
              </label>
              <select
                id="eval-athlete-select"
                value={activeAthlete?.id || ''}
                onChange={(e) => setSelectedAthleteId(e.target.value)}
                className="bg-transparent text-xs font-semibold text-white focus:outline-none cursor-pointer pr-1"
              >
                {store.athletes.length === 0 ? (
                  <option value="" className="bg-slate-900 text-slate-300">
                    Sin deportistas cargados
                  </option>
                ) : (
                  store.athletes.map((ath) => (
                    <option key={ath.id} value={ath.id} className="bg-slate-900 text-white">
                      {ath.name} · {ath.category}
                    </option>
                  ))
                )}
              </select>
            </div>
            <div className="inline-flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => setShowAthleteModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5 shrink-0" />
                <span>Deportista</span>
              </button>
              <HelpInfoButton helpId="evaluaciones:agregar_deportista" size="xs" />
            </div>
            {(store.evaluations.length > 0 || store.improvementPlans.length > 0 || store.customTests.length > 0 || store.athletes.length > 0) && (
              <div className="inline-flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => setShowWipeAllModal(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 hover:bg-rose-500/25 text-xs font-semibold text-rose-200 whitespace-nowrap cursor-pointer"
                  title="Eliminar todos los datos del módulo"
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">Eliminar todo</span>
                </button>
                <HelpInfoButton helpId="evaluaciones:eliminar_todo_modulo" size="xs" isMandatoryWarning />
              </div>
            )}
          </div>
        </div>

        {/* NAVIGATION TABS */}
        <div className="px-3 sm:px-5 border-t border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#0d1118] flex items-center gap-1 overflow-x-auto">
          {(
            [
              { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
              { id: 'biblioteca', label: 'Biblioteca de Tests', icon: Trophy },
              { id: 'evaluaciones', label: 'Mis Evaluaciones', icon: History },
              { id: 'planes', label: 'Planes de Mejora', icon: Calendar },
              { id: 'informes', label: 'Informes', icon: FileText },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-rose-600 text-rose-700 dark:text-white bg-rose-600/[0.08] dark:bg-gradient-to-t dark:from-rose-600/25 dark:to-transparent'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-rose-600 dark:text-rose-400' : ''}`} />
                <span>{tab.label}</span>
                <HelpInfoButton helpId={`evaluaciones:tab_${tab.id}`} size="xs" className="ml-0.5" />
              </button>
            );
          })}
        </div>
      </div>

      {/* TOAST */}
      {toastMsg && (
        <div
          role="status"
          className="px-4 py-2.5 rounded-xl border border-emerald-500/35 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 text-xs font-medium flex items-center justify-between gap-2"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {toastMsg}
          </span>
          <button type="button" onClick={() => setToastMsg('')} className="cursor-pointer p-0.5">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* TAB 1: DASHBOARD */}
      {activeTab === 'dashboard' && (
        <>
          {/* 4-COLUMN KPI STRIP */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
            <div className={`${cardCls} px-4 py-3.5 flex items-center gap-3.5`}>
              <div className="w-11 h-11 rounded-xl bg-rose-500/10 border border-rose-500/25 flex items-center justify-center text-rose-600 dark:text-rose-400 shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className={`text-[11px] font-medium ${mutedTextCls} flex items-center justify-between gap-1`}>
                  <span className="truncate">Evaluaciones Realizadas</span>
                  <HelpInfoButton helpId="evaluaciones:kpi_total" size="xs" />
                </p>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-2xl font-bold tabular-nums">{totalEvaluations}</span>
                </div>
              </div>
            </div>

            <div className={`${cardCls} px-4 py-3.5 flex items-center gap-3.5`}>
              <div className="w-11 h-11 rounded-xl bg-sky-500/10 border border-sky-500/25 flex items-center justify-center text-sky-600 dark:text-sky-400 shrink-0">
                <Activity className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className={`text-[11px] font-medium ${mutedTextCls} flex items-center justify-between gap-1`}>
                  <span className="truncate">Deportistas Evaluados</span>
                  <HelpInfoButton helpId="evaluaciones:kpi_deportistas" size="xs" />
                </p>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-2xl font-bold tabular-nums">{distinctAthletesEvaluated}</span>
                  <span className={`text-[11px] ${mutedTextCls} tabular-nums whitespace-nowrap`}>
                    de {store.athletes.length} plantel
                  </span>
                </div>
              </div>
            </div>

            <div className={`${cardCls} px-4 py-3.5 flex items-center gap-3.5`}>
              <div className="w-11 h-11 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                <Star className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className={`text-[11px] font-medium ${mutedTextCls} flex items-center justify-between gap-1`}>
                  <span className="truncate">Rendimiento General</span>
                  <HelpInfoButton helpId="evaluaciones:kpi_rendimiento" size="xs" />
                </p>
                <div className="flex items-center gap-2.5 mt-0.5">
                  <span className="text-2xl font-bold tabular-nums">{averageScorePct}%</span>
                  <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden max-w-[110px]">
                    <div
                      className="h-full bg-emerald-500 rounded-full transition-all"
                      style={{ width: `${averageScorePct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className={`${cardCls} px-4 py-3.5 flex items-center justify-between gap-2`}>
              <div className="flex items-center gap-3.5 min-w-0 flex-1">
                <div className="w-11 h-11 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                  <Trophy className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className={`text-[11px] font-medium ${mutedTextCls} flex items-center gap-1`}>
                    <span className="truncate">Próxima Evaluación</span>
                    <HelpInfoButton helpId="evaluaciones:kpi_proxima" size="xs" />
                  </p>
                  <p className="text-lg font-bold tabular-nums leading-tight mt-0.5">
                    {store.nextEvaluationDateISO ? formatDisplayDate(store.nextEvaluationDateISO) : 'Sin programar'}
                  </p>
                  <p className={`text-[11px] ${mutedTextCls} truncate`}>
                    {store.nextEvaluationTestName || 'Agendar fecha'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setScheduleDateInput(store.nextEvaluationDateISO || toLocalDateISO(new Date()));
                  setScheduleTestInput(store.nextEvaluationTestName);
                  setShowScheduleModal(true);
                }}
                title="Programar próxima evaluación"
                className="p-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer shrink-0"
              >
                <Calendar className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 3-COLUMN PRO WORKBENCH */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* LEFT COLUMN: SELECCIONAR TEST */}
            <aside className={`${cardCls} lg:col-span-3 p-4 flex flex-col gap-3`}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-sm font-bold inline-flex items-center gap-1.5">
                  <span>Seleccionar Test</span>
                  <HelpInfoButton helpId="evaluaciones:seleccionar_test" size="xs" />
                </h2>
                <span className={`text-[11px] tabular-nums ${mutedTextCls}`}>{allTests.length} tests</span>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar test..."
                  className={`${inputCls} pl-8`}
                />
              </div>

              {searchQuery.trim() ? (
                <div className="space-y-1 flex-1 overflow-y-auto max-h-[380px] pr-0.5">
                  {categoryTests.length === 0 ? (
                    <p className={`text-xs ${mutedTextCls} py-6 text-center`}>
                      No hay tests que coincidan con "{searchQuery}".
                    </p>
                  ) : (
                    categoryTests.map((t) => {
                      const active = t.id === selectedTest.id;
                      return (
                        <div key={t.id} className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCategory(t.capacityCategory);
                            setSelectedTestId(t.id);
                          }}
                          className={`min-w-0 flex-1 text-left px-3 py-2.5 rounded-xl text-xs transition-colors flex items-center justify-between cursor-pointer ${
                            active
                              ? 'bg-rose-600 text-white font-semibold'
                              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                          }`}
                        >
                          <span className="truncate">{t.name}</span>
                          <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-75" />
                        </button>
                        <LegacyTestInfo test={t} open={setInstructionsModalTest}/>
                        </div>
                      );
                    })
                  )}
                </div>
              ) : (
                <div className="space-y-1 flex-1">
                  {EVAL_CATEGORIES.map((cat) => {
                    const Icon = CATEGORY_ICONS[cat];
                    const active = selectedCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => handleSelectCategory(cat)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-gradient-to-r from-rose-700 to-rose-600 text-white shadow-sm'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]'
                        }`}
                      >
                        <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-slate-400'}`} />
                        <span className="truncate">{cat}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Active category test switcher if multiple */}
              {!searchQuery.trim() && categoryTests.length > 1 && (
                <div className="pt-2 border-t border-slate-200 dark:border-white/[0.08] space-y-1.5">
                  <p className={`text-[11px] font-medium ${mutedTextCls}`}>Pruebas de {selectedCategory}</p>
                  <div className="flex flex-col gap-1">
                    {categoryTests.map((t) => (
                      <div key={t.id} className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setSelectedTestId(t.id)}
                        className={`min-w-0 flex-1 text-left px-2.5 py-1.5 rounded-lg text-[11px] transition-colors flex items-center justify-between cursor-pointer ${
                          t.id === selectedTest.id
                            ? 'bg-slate-900 text-white dark:bg-white/10 dark:text-white font-semibold'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5'
                        }`}
                      >
                        <span className="truncate">{t.shortName}</span>
                        <span className="tabular-nums opacity-70 ml-2 shrink-0">{t.unit}</span>
                      </button>
                      <LegacyTestInfo test={t} open={setInstructionsModalTest}/>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-1.5 mt-auto">
                <button
                  type="button"
                  onClick={() => setInstructionsModalTest(selectedTest)}
                  className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-rose-700 to-rose-600 hover:from-rose-600 hover:to-rose-500 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current shrink-0" />
                  <span className="whitespace-nowrap">Ver Instrucciones del Test</span>
                </button>
                <HelpInfoButton helpId="evaluaciones:btn_instrucciones" size="xs" />
              </div>
            </aside>

            {/* CENTER COLUMN: TEST CARD + FORM + RESULT GAUGE */}
            <div className="lg:col-span-5 flex flex-col gap-4">
              {/* TEST INFO CARD */}
              <section className={`${cardCls} p-4 space-y-3.5`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                      <Activity className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-display text-lg font-bold leading-tight truncate">
                        {selectedTest.name}
                      </h2>
                      <p className={`text-xs ${mutedTextCls} truncate`}>
                        {selectedTest.capacityCategory} · {selectedTest.sportScope}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setHistoryTestFilter(selectedTest.id);
                      setActiveTab('evaluaciones');
                    }}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/12 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <History className="w-3.5 h-3.5" />
                    <span>Historial</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-stretch">
                  <div className="sm:col-span-7 rounded-xl overflow-hidden bg-slate-900 aspect-[16/10] sm:aspect-auto sm:min-h-[148px]">
                    <SafeEvalImage
                      src={selectedTest.imageUrl}
                      alt={selectedTest.name}
                      fallbackLabel={selectedTest.shortName}
                    />
                  </div>
                  <div className="sm:col-span-5 flex flex-col justify-between gap-3">
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {selectedTest.objective}
                    </p>
                    <div className={`${subSurfaceCls} p-2.5 space-y-1.5 text-[11px]`}>
                      <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">Duración: {selectedTest.durationLabel}</span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                        <Target className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <span className="truncate">
                          Materiales: {selectedTest.materials.slice(0, 2).join(', ')}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* REGISTRAR RESULTADOS CARD */}
              <form onSubmit={handleEvaluatePerformance} className={`${cardCls} p-4 space-y-3`}>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold flex items-center gap-2">
                    <Plus className="w-4 h-4 text-rose-500" />
                    <span>Registrar Resultados</span>
                    <HelpInfoButton helpId="evaluaciones:registrar_resultados" size="xs" />
                  </h3>
                  <span className={`text-[11px] ${mutedTextCls} truncate`}>
                    {activeAthlete ? `${activeAthlete.name} · ${activeAthlete.category}` : 'Agregá un deportista para evaluar'}
                  </span>
                </div>
                {!activeAthlete && (
                  <div className="rounded-xl border border-dashed border-rose-500/40 bg-rose-500/[0.06] px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-slate-700 dark:text-slate-200">
                      Todavía no hay deportistas registrados en este módulo.
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowAthleteModal(true)}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Agregar Deportista</span>
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                  <div className="sm:col-span-4 space-y-1">
                    <label htmlFor="eval-date-input" className={`block text-[11px] font-medium ${mutedTextCls}`}>
                      Fecha
                    </label>
                    <input
                      id="eval-date-input"
                      type="date"
                      value={formDateISO}
                      onChange={(e) => setFormDateISO(e.target.value)}
                      className={`${inputCls} tabular-nums`}
                      required
                    />
                  </div>

                  <div className="sm:col-span-3 space-y-1">
                    <label htmlFor="eval-primary-input" className={`block text-[11px] font-medium ${mutedTextCls} truncate`}>
                      {selectedTest.primaryFieldLabel}
                    </label>
                    <input
                      id="eval-primary-input"
                      type="number"
                      step={selectedTest.primaryStep}
                      value={formPrimaryValue}
                      onChange={(e) => setFormPrimaryValue(e.target.value)}
                      className={`${inputCls} font-semibold tabular-nums`}
                      required
                    />
                  </div>

                  <div className="sm:col-span-3 space-y-1">
                    <label htmlFor="eval-secondary-input" className={`block text-[11px] font-medium ${mutedTextCls} truncate`}>
                      {selectedTest.secondaryFieldLabel || 'FC'}
                    </label>
                    <div className="relative">
                      <Heart className="w-3.5 h-3.5 text-rose-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="eval-secondary-input"
                        type="number"
                        step="any"
                        value={formSecondaryValue}
                        onChange={(e) => setFormSecondaryValue(e.target.value)}
                        placeholder={selectedTest.secondaryUnit || 'lpm'}
                        className={`${inputCls} pl-7 tabular-nums`}
                      />
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      disabled={!activeAthlete}
                      className="w-full h-[36px] px-3 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-45 disabled:cursor-not-allowed text-white text-[11px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Evaluar</span>
                    </button>
                  </div>
                </div>
              </form>

              {/* RESULTADO DE LA EVALUACIÓN GAUGE CARD */}
              <section className={`${cardCls} p-4 flex-1 flex flex-col justify-between gap-3`}>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold flex items-center gap-2">
                    <Award className="w-4 h-4 text-rose-500" />
                    <span>Resultado de la Evaluación</span>
                    <HelpInfoButton helpId="evaluaciones:resultado_gauge" size="xs" />
                  </h3>
                  {evalToRender?.vo2MaxEstimate && (
                    <span className={`text-[11px] font-medium tabular-nums ${mutedTextCls}`}>
                      VO2max est.: {evalToRender.vo2MaxEstimate} ml/kg/min
                    </span>
                  )}
                </div>

                {evalToRender ? (
                  <div className="flex flex-col sm:flex-row items-center gap-5">
                    <PerformanceGauge
                      scorePct={evalToRender.scorePct}
                      statusLevel={evalToRender.statusLevel}
                      isDark={isDark}
                    />
                    <div className="flex-1 w-full space-y-2 text-xs">
                      <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/[0.06] pb-1.5">
                        <span className={mutedTextCls}>Referencia (Cat. {evalToRender.category})</span>
                        <span className="font-semibold tabular-nums">
                          {selectedTest.higherIsBetter ? '≥ ' : '≤ '}
                          {formatNumericValue(evalToRender.benchmark, evalToRender.unit)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/[0.06] pb-1.5">
                        <span className={mutedTextCls}>Resultado Obtenido</span>
                        <span className="font-bold tabular-nums">
                          {formatNumericValue(evalToRender.primaryValue, evalToRender.unit)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/[0.06] pb-1.5">
                        <span className={mutedTextCls}>Diferencia</span>
                        <span className={`font-bold tabular-nums ${statusTone(evalToRender.statusLevel)}`}>
                          {evalToRender.differenceText}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-0.5">
                        <span className={`${mutedTextCls} flex items-center gap-1.5`}>
                          {evalToRender.evolutionPct !== null && evalToRender.evolutionPct < 0 ? (
                            <TrendingDown className="w-3.5 h-3.5 text-rose-500" />
                          ) : (
                            <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
                          )}
                          Evolución
                        </span>
                        <span
                          className={`font-semibold tabular-nums ${
                            evalToRender.evolutionPct === null
                              ? mutedTextCls
                              : evalToRender.evolutionPct >= 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {evalToRender.evolutionPct === null
                            ? 'Evaluación base'
                            : `${evalToRender.evolutionPct > 0 ? '+' : ''}${evalToRender.evolutionPct}% vs. anterior`}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="py-8 text-center text-xs text-slate-500">
                    Aún no hay evaluaciones registradas para {activeAthlete?.name}. Cargá el primer resultado arriba.
                  </div>
                )}
              </section>
            </div>

            {/* RIGHT COLUMN: ANALYSIS / RECOMMENDATIONS / PLAN */}
            <aside className={`${cardCls} lg:col-span-4 flex flex-col overflow-hidden`}>
              <div className="grid grid-cols-3 border-b border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#0d1118]">
                {(
                  [
                    { id: 'analisis', label: 'Análisis', icon: BarChart3 },
                    { id: 'recomendaciones', label: 'Guía', icon: Lightbulb },
                    { id: 'plan', label: 'Plan de Mejora', icon: Calendar },
                  ] as const
                ).map((t) => {
                  const Icon = t.icon;
                  const active = analysisTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setAnalysisTab(t.id)}
                      className={`flex items-center justify-center gap-1.5 px-2 py-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
                        active
                          ? 'border-rose-600 text-rose-700 dark:text-white bg-white dark:bg-rose-600/15'
                          : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="p-4 flex-1 flex flex-col gap-4 overflow-y-auto">
                {analysisTab === 'analisis' && (
                  <>
                    {evalToRender ? (
                      <>
                        <div className="flex items-start gap-3">
                          <div
                            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${statusIconBg(evalToRender.statusLevel)}`}
                          >
                            {evalToRender.scorePct >= 58 ? (
                              <CheckCircle2 className="w-5 h-5" />
                            ) : (
                              <AlertTriangle className="w-5 h-5" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-display text-base font-bold leading-snug">
                              Estado Físico:{' '}
                              <span className={statusTone(evalToRender.statusLevel)}>
                                {evalToRender.statusLevel}
                              </span>
                            </h3>
                            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 mt-1">
                              {evalToRender.diagnosisText}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <h4 className="text-xs font-bold flex items-center gap-1.5 text-slate-800 dark:text-slate-200">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            Aspectos a Mejorar
                          </h4>
                          <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                            {evalToRender.aspectsToImprove.map((item, idx) => (
                              <li key={idx} className="flex items-start gap-2 leading-snug">
                                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="space-y-2 pt-1 border-t border-slate-100 dark:border-white/[0.06]">
                          <h4 className="text-xs font-bold flex items-center gap-1.5 text-slate-800 dark:text-slate-200">
                            <Dumbbell className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            Planes de entrenamiento
                          </h4>
                          <RecommendedExerciseVideos categories={[({
                            'Resistencia Aeróbica':'Cardiovascular', Velocidad:'Cardiovascular', Fuerza:'Fuerza',
                            Potencia:'Fuerza', Agilidad:'Movilidad', Movilidad:'Movilidad',
                            Equilibrio:'Movilidad', Coordinación:'Movilidad', 'Tests por Deporte':'Resistencia muscular'
                          } as Record<string,Component>)[selectedTest.capacityCategory]]}/>
                          <div className="space-y-2">
                            {selectedTest.recommendedWorkouts.map((w) => (
                              <button
                                key={w.id}
                                type="button"
                                onClick={() => setWorkoutModal(w)}
                                className={`w-full ${subSurfaceCls} p-2 flex items-center gap-2.5 text-left hover:border-rose-500/40 transition-colors cursor-pointer`}
                              >
                                <div className="w-16 h-11 rounded-lg overflow-hidden bg-slate-900 shrink-0">
                                  <SafeEvalImage src={w.imageUrl} alt={w.title} fallbackLabel={w.title} />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-bold truncate">{w.title}</p>
                                  <p className={`text-[11px] truncate ${mutedTextCls}`}>{w.subtitle}</p>
                                </div>
                                <span className="text-[10px] font-semibold px-2 py-1 rounded-md bg-rose-600 text-white whitespace-nowrap shrink-0">
                                  {w.frequency}
                                </span>
                                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              </button>
                            ))}
                          </div>
                        </div>
                      </>
                    ) : (
                      <p className={`text-xs ${mutedTextCls} py-10 text-center`}>
                        Evaluá al deportista para visualizar el diagnóstico y los entrenamientos recomendados.
                      </p>
                    )}
                  </>
                )}

                {analysisTab === 'recomendaciones' && (
                  <div className="space-y-3">
                    <h3 className="font-display text-sm font-bold">Guía Metodológica y Cuidados</h3>
                    <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                      {(evalToRender?.recommendations || selectedTest.safetyTips).map((rec, i) => (
                        <li key={i} className={`${subSurfaceCls} p-3 flex items-start gap-2.5`}>
                          <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                          <span className="leading-relaxed">{rec}</span>
                        </li>
                      ))}
                    </ul>
                    <div className={`${subSurfaceCls} p-3 space-y-1.5 text-xs`}>
                      <p className="font-bold text-slate-800 dark:text-slate-200">Seguridad del Protocolo</p>
                      {selectedTest.safetyTips.map((tip, i) => (
                        <p key={i} className={mutedTextCls}>· {tip}</p>
                      ))}
                    </div>
                  </div>
                )}

                {analysisTab === 'plan' && (
                  <div className="space-y-3 flex-1 flex flex-col">
                    {activeAthletePlan ? (
                      <>
                        <div>
                          <h3 className="font-display text-sm font-bold">{activeAthletePlan.title}</h3>
                          <p className={`text-[11px] ${mutedTextCls} mt-0.5`}>{activeAthletePlan.goalSummary}</p>
                        </div>
                        <div className="space-y-2">
                          {activeAthletePlan.sessions.map((s) => (
                            <div key={s.sessionNumber} className={`${subSurfaceCls} p-3 space-y-1 text-xs`}>
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold truncate">
                                  {s.sessionNumber}. {s.title}
                                </span>
                                <span className="text-[11px] text-rose-600 dark:text-rose-400 font-semibold whitespace-nowrap">
                                  {s.frequency}
                                </span>
                              </div>
                              <p className={`text-[11px] ${mutedTextCls}`}>
                                {s.durationOrVolume} · {s.intensity}
                              </p>
                            </div>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleSendPlanToPlanning(activeAthletePlan)}
                          className="mt-auto w-full py-2.5 rounded-xl bg-slate-900 dark:bg-white/10 hover:bg-slate-800 dark:hover:bg-white/15 text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Enviar a Planificación</span>
                        </button>
                      </>
                    ) : (
                      <div className="py-8 text-center space-y-3">
                        <p className={`text-xs ${mutedTextCls}`}>
                          {activeAthlete?.name} todavía no tiene un plan de mejora activo.
                        </p>
                        <button
                          type="button"
                          onClick={handleGeneratePlan}
                          className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
                        >
                          Crear Plan Ahora
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </aside>
          </div>

          {/* BOTTOM ACTION STRIP */}
          <div className={`${cardCls} px-4 py-3 flex flex-wrap items-center justify-between gap-3`}>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
              <span className="flex items-center gap-2 whitespace-nowrap">
                <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
                <span className={mutedTextCls}>Última Evaluación:</span>
                <strong className="tabular-nums">{formatDisplayDate(lastEvalDateISO)}</strong>
              </span>
              <span className="flex items-center gap-2 whitespace-nowrap">
                <Target className="w-4 h-4 text-slate-400 shrink-0" />
                <span className={mutedTextCls}>Próxima:</span>
                <strong className="tabular-nums">{formatDisplayDate(store.nextEvaluationDateISO)}</strong>
              </span>
              <span className="flex items-center gap-2 whitespace-nowrap">
                <BarChart3 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span className={mutedTextCls}>Mejora:</span>
                <strong className={`tabular-nums ${latestEvolution !== null && latestEvolution < 0 ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'}`}>
                  {latestEvolution !== null ? `${latestEvolution > 0 ? '+' : ''}${latestEvolution}%` : 'Base'}
                </strong>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  disabled={!activeAthlete}
                  onClick={handleGeneratePlan}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/[0.09] disabled:opacity-45 disabled:cursor-not-allowed text-xs font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <Calendar className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>Generar Plan de Mejora</span>
                </button>
                <HelpInfoButton helpId="evaluaciones:btn_generar_plan" size="xs" />
              </div>
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  disabled={!activeAthlete}
                  onClick={handleExportPdf}
                  className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-bold flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>Exportar Informe</span>
                </button>
                <HelpInfoButton helpId="evaluaciones:btn_exportar_pdf" size="xs" />
              </div>
            </div>
          </div>
        </>
      )}

      {/* TAB 2: BIBLIOTECA DE TESTS */}
      {activeTab === 'biblioteca' && (
        <div className="space-y-4">
          <div className={`${cardCls} p-4 flex flex-col md:flex-row md:items-center justify-between gap-3`}>
            <div>
              <h2 className="font-display text-lg font-bold inline-flex items-center gap-1.5">
                <span>Biblioteca de Tests Físicos</span>
                <HelpInfoButton helpId="evaluaciones:biblioteca" size="xs" />
              </h2>
              <p className={`text-xs ${mutedTextCls}`}>
                {allTests.length} protocolos estandarizados ({store.customTests.length} personalizados).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative w-full sm:w-56">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar test..."
                  className={`${inputCls} pl-8`}
                />
              </div>
              {store.customTests.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowClearCustomTestsModal(true)}
                  className="px-3 py-2 rounded-xl border border-rose-500/35 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Borrar personalizados ({store.customTests.length})</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setEditingCustomTestId(null);
                  setCustomName('');
                  setCustomObjective('');
                  setShowCustomTestModal(true);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Nuevo Test</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {(['Todas', ...EVAL_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setLibraryCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  libraryCategoryFilter === cat
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-200/70 dark:bg-white/[0.06] text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {libraryTests.map((t) => (
              <div key={t.id} className={`${cardCls} overflow-hidden flex flex-col`}>
                <div className="h-36 bg-slate-900 relative">
                  <SafeEvalImage src={t.imageUrl} alt={t.name} fallbackLabel={t.name} />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                  <div className="absolute bottom-2.5 left-3 right-3 text-white">
                    <p className="text-[11px] text-slate-200">
                      {t.capacityCategory} · {t.sportScope}
                    </p>
                    <div className="flex items-center gap-1"><h3 className="font-display text-sm font-bold truncate">{t.name}</h3>
                      <LegacyTestInfo test={t} open={setInstructionsModalTest}/></div>
                  </div>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                    {t.objective}
                  </p>
                  <div className={`text-[11px] ${mutedTextCls} flex items-center gap-3 tabular-nums`}>
                    <span>Ref: {t.defaultBenchmark} {t.unit}</span>
                    <span>·</span>
                    <span>{t.durationLabel}</span>
                    <span>·</span>
                    <span>{t.attempts} int.</span>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory(t.capacityCategory);
                        setSelectedTestId(t.id);
                        setActiveTab('dashboard');
                      }}
                      className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                    >
                      Evaluar
                    </button>
                    <button
                      type="button"
                      onClick={() => setInstructionsModalTest(t)}
                      className="px-3 py-2 rounded-xl border border-slate-300 dark:border-white/12 text-xs font-medium hover:bg-slate-100 dark:hover:bg-white/5 flex items-center gap-1.5 cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Protocolo</span>
                    </button>
                    {t.isCustom && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditCustomTest(t)}
                          title="Editar test personalizado"
                          className="p-2 rounded-xl border border-slate-300 dark:border-white/12 text-sky-600 dark:text-sky-400 hover:bg-sky-500/10 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomTest(t.id)}
                          title="Eliminar test personalizado"
                          className="p-2 rounded-xl border border-slate-300 dark:border-white/12 text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: MIS EVALUACIONES */}
      {activeTab === 'evaluaciones' && (
        <div className="space-y-4">
          <div className={`${cardCls} p-4 flex flex-col md:flex-row md:items-center justify-between gap-3`}>
            <div>
              <h2 className="font-display text-lg font-bold">
                Historial de Evaluaciones
              </h2>
              <p className={`text-xs ${mutedTextCls}`}>
                {historyScope === 'athlete' ? `Mostrando registros de ${activeAthlete?.name}` : 'Mostrando todo el plantel'} · {filteredHistory.length} registros
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center rounded-xl bg-slate-100 dark:bg-white/[0.06] p-1">
                <button
                  type="button"
                  onClick={() => setHistoryScope('athlete')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    historyScope === 'athlete' ? 'bg-white dark:bg-rose-600 text-slate-900 dark:text-white shadow-sm' : mutedTextCls
                  }`}
                >
                  Deportista actual
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryScope('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    historyScope === 'all' ? 'bg-white dark:bg-rose-600 text-slate-900 dark:text-white shadow-sm' : mutedTextCls
                  }`}
                >
                  Todo el plantel
                </button>
              </div>
              <select
                value={historyTestFilter}
                onChange={(e) => setHistoryTestFilter(e.target.value)}
                className="rounded-xl border border-slate-300 dark:border-white/12 bg-white dark:bg-[#0b0e14] px-3 py-2 text-xs text-slate-900 dark:text-slate-100 cursor-pointer"
              >
                <option value="all">Todos los tests</option>
                {allTests.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.shortName}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => exportEvaluacionesCSV(filteredHistory)}
                className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-white/12 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-white/5 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
            </div>
          </div>

          {evolutionChartData.length >= 2 && (
            <div className={`${cardCls} p-4 space-y-2`}>
              <h3 className="font-display text-sm font-bold">Evolución del Índice de Rendimiento (%)</h3>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={evolutionChartData} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="evalAreaFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#c83246" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#c83246" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'} />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#475569' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#475569' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? '#0f172a' : '#ffffff',
                        borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#cbd5e1',
                        borderRadius: '10px',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="puntaje"
                      name="Índice %"
                      stroke="#c83246"
                      strokeWidth={2.5}
                      fill="url(#evalAreaFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {store.evaluations.length > 0 && (
            <CrudBulkActionsBar
              totalCount={store.evaluations.length}
              selectedCount={selectedEvalIds.length}
              allSelected={
                filteredHistory.length > 0 &&
                filteredHistory.every((ev) => selectedEvalIds.includes(ev.id))
              }
              onToggleSelectAll={() => {
                const allSel =
                  filteredHistory.length > 0 &&
                  filteredHistory.every((ev) => selectedEvalIds.includes(ev.id));
                setSelectedEvalIds(allSel ? [] : filteredHistory.map((ev) => ev.id));
              }}
              onClearSelection={() => setSelectedEvalIds([])}
              onEditSelected={
                selectedEvalIds.length === 1
                  ? () => {
                      const target = store.evaluations.find((ev) => ev.id === selectedEvalIds[0]);
                      if (target) openEditEvaluation(target);
                    }
                  : undefined
              }
              onDeleteSelected={handleDeleteSelectedEvaluations}
              onDeleteAll={handleDeleteAllEvaluations}
              helpIdPrefix="evaluaciones:crud_eval"
              itemLabelPlural="evaluaciones"
            />
          )}

          <div className={`${cardCls} overflow-hidden`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-black/30 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    <th className="py-3 px-3 w-8">
                      <input
                        type="checkbox"
                        checked={
                          filteredHistory.length > 0 &&
                          filteredHistory.every((ev) => selectedEvalIds.includes(ev.id))
                        }
                        onChange={() => {
                          const allSel =
                            filteredHistory.length > 0 &&
                            filteredHistory.every((ev) => selectedEvalIds.includes(ev.id));
                          setSelectedEvalIds(allSel ? [] : filteredHistory.map((ev) => ev.id));
                        }}
                        aria-label="Seleccionar todas las evaluaciones"
                        className="rounded accent-rose-600 cursor-pointer"
                      />
                    </th>
                    <th className="py-3 px-4">Fecha</th>
                    <th className="py-3 px-4">Deportista</th>
                    <th className="py-3 px-4">Test</th>
                    <th className="py-3 px-4 text-right">Resultado</th>
                    <th className="py-3 px-4 text-right">Índice</th>
                    <th className="py-3 px-4">Estado</th>
                    <th className="py-3 px-4">Evaluador</th>
                    <th className="py-3 px-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
                  {filteredHistory.length === 0 ? (
                    <tr>
                      <td colSpan={9} className={`py-10 text-center ${mutedTextCls}`}>
                        Sin evaluaciones registradas.
                      </td>
                    </tr>
                  ) : (
                    filteredHistory.map((ev) => (
                      <tr
                        key={ev.id}
                        className={
                          selectedEvalIds.includes(ev.id)
                            ? 'bg-rose-500/[0.06]'
                            : 'hover:bg-slate-50 dark:hover:bg-white/[0.02]'
                        }
                      >
                        <td className="py-3 px-3">
                          <input
                            type="checkbox"
                            checked={selectedEvalIds.includes(ev.id)}
                            onChange={() =>
                              setSelectedEvalIds((prev) =>
                                prev.includes(ev.id)
                                  ? prev.filter((x) => x !== ev.id)
                                  : [...prev, ev.id]
                              )
                            }
                            aria-label={`Seleccionar evaluación ${ev.testName}`}
                            className="rounded accent-rose-600 cursor-pointer"
                          />
                        </td>
                        <td className="py-3 px-4 tabular-nums whitespace-nowrap">{formatDisplayDate(ev.dateISO)}</td>
                        <td className="py-3 px-4 font-semibold whitespace-nowrap">{ev.athleteName}</td>
                        <td className="py-3 px-4">
                          <span className="font-medium">{ev.testName}</span>
                          <span className={`block text-[11px] ${mutedTextCls}`}>{ev.capacityCategory}</span>
                        </td>
                        <td className="py-3 px-4 text-right font-bold tabular-nums whitespace-nowrap">
                          {formatNumericValue(ev.primaryValue, ev.unit)}
                          <span className={`block text-[11px] font-medium ${statusTone(ev.statusLevel)}`}>
                            {ev.differenceText}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-semibold tabular-nums">{ev.scorePct}%</td>
                        <td className={`py-3 px-4 font-semibold whitespace-nowrap ${statusTone(ev.statusLevel)}`}>
                          {ev.statusLevel}
                        </td>
                        <td className={`py-3 px-4 whitespace-nowrap ${mutedTextCls}`}>{ev.evaluator}</td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedAthleteId(ev.athleteId);
                                setSelectedCategory(ev.capacityCategory);
                                setSelectedTestId(ev.testId);
                                setActiveTab('dashboard');
                              }}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-[11px] font-medium hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
                            >
                              Abrir
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditEvaluation(ev)}
                              title="Editar evaluación"
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-sky-600 dark:text-sky-400 hover:bg-sky-500/10 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteEvaluation(ev.id)}
                              title="Eliminar evaluación"
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: PLANES DE MEJORA */}
      {activeTab === 'planes' && (
        <div className="space-y-4">
          <div className={`${cardCls} p-4 flex flex-col md:flex-row md:items-center justify-between gap-3`}>
            <div>
              <h2 className="font-display text-lg font-bold">Planes de Mejora</h2>
              <p className={`text-xs ${mutedTextCls}`}>
                Programas personalizados generados desde las evaluaciones físicas.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center rounded-xl bg-slate-100 dark:bg-white/[0.06] p-1">
                <button
                  type="button"
                  onClick={() => setPlansScope('athlete')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    plansScope === 'athlete' ? 'bg-white dark:bg-rose-600 text-slate-900 dark:text-white shadow-sm' : mutedTextCls
                  }`}
                >
                  {activeAthlete?.name.split(' ')[0]}
                </button>
                <button
                  type="button"
                  onClick={() => setPlansScope('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    plansScope === 'all' ? 'bg-white dark:bg-rose-600 text-slate-900 dark:text-white shadow-sm' : mutedTextCls
                  }`}
                >
                  Todos ({store.improvementPlans.length})
                </button>
              </div>
              <button
                type="button"
                onClick={handleGeneratePlan}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Generar Nuevo Plan</span>
              </button>
            </div>
          </div>

          {store.improvementPlans.length > 0 && (
            <CrudBulkActionsBar
              totalCount={store.improvementPlans.length}
              selectedCount={selectedPlanIds.length}
              allSelected={
                visiblePlans.length > 0 &&
                visiblePlans.every((p) => selectedPlanIds.includes(p.id))
              }
              onToggleSelectAll={() => {
                const allSel =
                  visiblePlans.length > 0 &&
                  visiblePlans.every((p) => selectedPlanIds.includes(p.id));
                setSelectedPlanIds(allSel ? [] : visiblePlans.map((p) => p.id));
              }}
              onClearSelection={() => setSelectedPlanIds([])}
              onEditSelected={
                selectedPlanIds.length === 1
                  ? () => {
                      const target = store.improvementPlans.find((p) => p.id === selectedPlanIds[0]);
                      if (target) openEditPlan(target);
                    }
                  : undefined
              }
              onDeleteSelected={handleDeleteSelectedPlans}
              onDeleteAll={handleDeleteAllPlans}
              helpIdPrefix="evaluaciones:crud_plan"
              itemLabelPlural="planes"
            />
          )}

          {visiblePlans.length === 0 ? (
            <div className={`${cardCls} p-10 text-center space-y-3`}>
              <p className={`text-xs ${mutedTextCls}`}>
                No hay planes de mejora registrados para esta vista.
              </p>
              <button
                type="button"
                disabled={!activeAthlete}
                onClick={handleGeneratePlan}
                className="px-4 py-2 rounded-xl bg-rose-600 disabled:opacity-45 text-white text-xs font-bold cursor-pointer"
              >
                Crear Primer Plan
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {visiblePlans.map((plan) => (
                <div
                  key={plan.id}
                  className={`${cardCls} p-5 flex flex-col gap-3.5 ${
                    selectedPlanIds.includes(plan.id) ? 'ring-2 ring-rose-500/50' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={selectedPlanIds.includes(plan.id)}
                        onChange={() =>
                          setSelectedPlanIds((prev) =>
                            prev.includes(plan.id)
                              ? prev.filter((x) => x !== plan.id)
                              : [...prev, plan.id]
                          )
                        }
                        aria-label={`Seleccionar ${plan.title}`}
                        className="mt-1 rounded accent-rose-600 cursor-pointer shrink-0"
                      />
                      <div className="min-w-0">
                        <p className={`text-[11px] font-medium ${mutedTextCls}`}>
                          {plan.athleteName} · {plan.targetCapacity}
                        </p>
                        <h3 className="font-display text-base font-bold">{plan.title}</h3>
                        <p className={`text-xs ${mutedTextCls} mt-0.5`}>{plan.goalSummary}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCyclePlanStatus(plan.id)}
                      title="Cambiar estado"
                      className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border cursor-pointer whitespace-nowrap shrink-0 ${
                        plan.status === 'Completado'
                          ? 'border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'
                          : plan.status === 'En revisión'
                          ? 'border-amber-500/30 text-amber-600 dark:text-amber-400 bg-amber-500/10'
                          : 'border-sky-500/30 text-sky-600 dark:text-sky-400 bg-sky-500/10'
                      }`}
                    >
                      {plan.status}
                    </button>
                  </div>

                  <div className="space-y-2">
                    {plan.sessions.map((s) => (
                      <div key={s.sessionNumber} className={`${subSurfaceCls} p-3 space-y-1 text-xs`}>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold">
                            Sesión {s.sessionNumber}: {s.title}
                          </span>
                          <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 whitespace-nowrap">
                            {s.frequency}
                          </span>
                        </div>
                        <p className={`text-[11px] ${mutedTextCls}`}>
                          {s.durationOrVolume} · {s.intensity} · Pausa: {s.recovery}
                        </p>
                        {s.exercises.length > 0 && (
                          <p className="text-[11px] text-slate-600 dark:text-slate-300">
                            {s.exercises.join(' · ')}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-white/[0.06] mt-auto flex items-center justify-between gap-2">
                    <span className={`text-[11px] ${mutedTextCls} tabular-nums`}>
                      Creado: {formatDisplayDate(plan.createdAtISO)}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditPlan(plan)}
                        title="Editar plan"
                        className="p-2 rounded-xl border border-slate-200 dark:border-white/10 text-sky-600 dark:text-sky-400 hover:bg-sky-500/10 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePlan(plan.id)}
                        title="Eliminar plan"
                        className="p-2 rounded-xl border border-slate-200 dark:border-white/10 text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSendPlanToPlanning(plan)}
                        className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Enviar a Planificación</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: INFORMES */}
      {activeTab === 'informes' && (
        <div className="space-y-4">
          <div className={`${cardCls} p-4 flex flex-col md:flex-row md:items-center justify-between gap-3`}>
            <div>
              <h2 className="font-display text-lg font-bold">Informes Profesionales</h2>
              <p className={`text-xs ${mutedTextCls}`}>
                Vista previa institucional lista para descargar en PDF, exportar a CSV o imprimir.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => exportEvaluacionesCSV(athleteEvaluations)}
                className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-white/12 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-white/5 flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-white/12 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-white/5 flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimir</span>
              </button>
              <button
                type="button"
                onClick={handleExportPdf}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Descargar PDF</span>
              </button>
            </div>
          </div>

          <div className={`${cardCls} p-6 sm:p-8 max-w-4xl mx-auto space-y-6`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-5">
              <div>
                <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                  Departamento de Ciencias del Deporte
                </p>
                <h3 className="font-display text-xl font-bold">{activeInstitution.name}</h3>
              </div>
              <div className="sm:text-right text-xs">
                <p className={mutedTextCls}>Emitido: {formatDisplayDate(toLocalDateISO(new Date()))}</p>
                <p className="font-semibold">Informe de Evaluación Física</p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className={`${subSurfaceCls} p-3`}>
                <p className={mutedTextCls}>Deportista</p>
                <p className="font-bold mt-0.5">{activeAthlete?.name}</p>
              </div>
              <div className={`${subSurfaceCls} p-3`}>
                <p className={mutedTextCls}>Disciplina</p>
                <p className="font-bold mt-0.5">{activeAthlete?.sport}</p>
              </div>
              <div className={`${subSurfaceCls} p-3`}>
                <p className={mutedTextCls}>Categoría</p>
                <p className="font-bold mt-0.5">{activeAthlete?.category}</p>
              </div>
              <div className={`${subSurfaceCls} p-3`}>
                <p className={mutedTextCls}>Plantel</p>
                <p className="font-bold mt-0.5">{activeAthlete?.team}</p>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="font-display text-sm font-bold">Resultados Registrados</h4>
              {athleteEvaluations.length === 0 ? (
                <p className={`text-xs ${mutedTextCls} py-6 text-center`}>Sin registros para incluir en el informe.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-white/[0.06] border border-slate-200 dark:border-white/[0.08] rounded-xl overflow-hidden">
                  {athleteEvaluations.map((ev) => (
                    <div key={ev.id} className="p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div>
                        <p className="font-bold">{ev.testName}</p>
                        <p className={`text-[11px] ${mutedTextCls}`}>
                          {formatDisplayDate(ev.dateISO)} · {ev.capacityCategory} · {ev.evaluator}
                        </p>
                      </div>
                      <div className="text-right tabular-nums">
                        <p className="font-bold text-sm">{formatNumericValue(ev.primaryValue, ev.unit)}</p>
                        <p className={`text-[11px] font-semibold ${statusTone(ev.statusLevel)}`}>
                          {ev.scorePct}% · {ev.statusLevel}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {evalToRender && (
              <div className={`${subSurfaceCls} p-4 text-xs space-y-1.5`}>
                <p className="font-bold">Conclusión Técnica</p>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{evalToRender.diagnosisText}</p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-8 pt-8 text-center text-[11px] text-slate-500">
              <div>
                <div className="border-t border-slate-300 dark:border-white/20 pt-2">Firma del Preparador Físico</div>
              </div>
              <div>
                <div className="border-t border-slate-300 dark:border-white/20 pt-2">Firma del Coordinador Deportivo</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: INSTRUCCIONES DEL TEST */}
      {instructionsModalTest && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className={`${cardCls} w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden`}>
            <div className="relative h-44 bg-slate-900 shrink-0">
              <SafeEvalImage src={instructionsModalTest.imageUrl} alt={instructionsModalTest.name} fallbackLabel={instructionsModalTest.name} />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
              <button
                type="button"
                onClick={() => setInstructionsModalTest(null)}
                className="absolute top-3 right-3 p-2 rounded-xl bg-black/50 text-white hover:bg-black/75 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="absolute bottom-3 left-5 right-5 text-white">
                <p className="text-[11px] text-slate-200">{instructionsModalTest.capacityCategory} · {instructionsModalTest.sportScope}</p>
                <h2 className="font-display text-xl font-bold">{instructionsModalTest.name}</h2>
              </div>
            </div>
            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="rounded-xl bg-sky-500/10 p-3"><p className="font-bold">¿Para qué sirve?</p><p>{instructionsModalTest.objective}</p></div>
              <p className="leading-relaxed text-slate-700 dark:text-slate-300">{instructionsModalTest.description}</p>
              <div className={`${subSurfaceCls} p-3.5 space-y-1`}>
                <p className="font-bold">Protocolo de Ejecución</p>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{instructionsModalTest.protocol}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className={`${subSurfaceCls} p-3.5 space-y-1.5`}>
                  <p className="font-bold">Materiales</p>
                  <ul className="space-y-1 text-slate-600 dark:text-slate-300 list-disc pl-4">
                    {instructionsModalTest.materials.map((m, i) => <li key={i}>{m}</li>)}
                  </ul>
                </div>
                <div className={`${subSurfaceCls} p-3.5 space-y-1.5`}>
                  <p className="font-bold">Errores Frecuentes</p>
                  <ul className="space-y-1 text-slate-600 dark:text-slate-300 list-disc pl-4">
                    {instructionsModalTest.commonErrors.map((err, i) => <li key={i}>{err}</li>)}
                  </ul>
                </div>
              </div>
              <div className={`${subSurfaceCls} p-3.5 space-y-1`}>
                <p className="font-bold">Seguridad y Recuperación</p>
                <p className={mutedTextCls}>Recuperación sugerida: {instructionsModalTest.recoveryTime}</p>
                {instructionsModalTest.safetyTips.map((tip, i) => (
                  <p key={i} className={mutedTextCls}>· {tip}</p>
                ))}
              </div>
            </div>
            <div className="p-4 border-t border-slate-200 dark:border-white/[0.08] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setInstructionsModalTest(null)}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: DETALLE DE ENTRENAMIENTO RECOMENDADO */}
      {workoutModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className={`${cardCls} w-full max-w-md overflow-hidden`}>
            <div className="relative h-40 bg-slate-900">
              <SafeEvalImage src={workoutModal.imageUrl} alt={workoutModal.title} fallbackLabel={workoutModal.title} />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
              <button
                type="button"
                onClick={() => setWorkoutModal(null)}
                className="absolute top-3 right-3 p-1.5 rounded-xl bg-black/50 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="absolute bottom-3 left-4 right-4 text-white">
                <p className="text-[11px] text-rose-300 font-semibold">{workoutModal.frequency}</p>
                <h3 className="font-display text-lg font-bold">{workoutModal.title}</h3>
              </div>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className={`${subSurfaceCls} p-2`}>
                  <p className={mutedTextCls}>Duración</p>
                  <p className="font-bold mt-0.5">{workoutModal.duration}</p>
                </div>
                <div className={`${subSurfaceCls} p-2`}>
                  <p className={mutedTextCls}>Intensidad</p>
                  <p className="font-bold mt-0.5">{workoutModal.intensity}</p>
                </div>
                <div className={`${subSurfaceCls} p-2`}>
                  <p className={mutedTextCls}>Pausa</p>
                  <p className="font-bold mt-0.5 truncate">{workoutModal.recovery}</p>
                </div>
              </div>
              <div className="space-y-1.5">
                <p className="font-bold">Bloques sugeridos</p>
                <ul className="space-y-1 list-disc pl-4 text-slate-600 dark:text-slate-300">
                  {workoutModal.exercises.map((ex, i) => <li key={i}>{ex}</li>)}
                </ul>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setWorkoutModal(null)}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-white/12 text-xs font-medium cursor-pointer"
                >
                  Cerrar
                </button>
                <button
                  type="button"
                  onClick={() => handleAddWorkoutToPlan(workoutModal)}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                >
                  Agregar al Plan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: PROGRAMAR PRÓXIMA EVALUACIÓN */}
      {showScheduleModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSaveSchedule} className={`${cardCls} w-full max-w-sm p-5 space-y-4`}>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold">Programar Próxima Evaluación</h3>
              <button type="button" onClick={() => setShowScheduleModal(false)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className={`block font-medium ${mutedTextCls}`}>Fecha programada</label>
                <input
                  type="date"
                  required
                  value={scheduleDateInput}
                  onChange={(e) => setScheduleDateInput(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="space-y-1">
                <label className={`block font-medium ${mutedTextCls}`}>Test o batería</label>
                <input
                  type="text"
                  required
                  value={scheduleTestInput}
                  onChange={(e) => setScheduleTestInput(e.target.value)}
                  placeholder="Ej. Yo-Yo IR1, Sprint 30m..."
                  className={inputCls}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowScheduleModal(false)}
                className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-white/12 text-xs font-medium cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
              >
                Guardar Fecha
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: NUEVO TEST PERSONALIZADO */}
      {showCustomTestModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleCreateCustomTest} className={`${cardCls} w-full max-w-lg p-5 space-y-4`}>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold">Nuevo Test Personalizado</h3>
              <button type="button" onClick={() => setShowCustomTestModal(false)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2 space-y-1">
                <label className={`block font-medium ${mutedTextCls}`}>Nombre del test</label>
                <input
                  type="text"
                  required
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Ej. Circuito Técnico con Balón"
                  className={inputCls}
                />
              </div>
              <div className="space-y-1">
                <label className={`block font-medium ${mutedTextCls}`}>Capacidad</label>
                <select
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value as PhysicalTestCategory)}
                  className={inputCls}
                >
                  {EVAL_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className={`block font-medium ${mutedTextCls}`}>Unidad</label>
                <input
                  type="text"
                  required
                  value={customUnit}
                  onChange={(e) => setCustomUnit(e.target.value)}
                  placeholder="s, m, cm, kg, pts..."
                  className={inputCls}
                />
              </div>
              <div className="space-y-1">
                <label className={`block font-medium ${mutedTextCls}`}>Referencia objetivo</label>
                <input
                  type="number"
                  step="any"
                  required
                  value={customBenchmark}
                  onChange={(e) => setCustomBenchmark(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="space-y-1">
                <label className={`block font-medium ${mutedTextCls}`}>Duración</label>
                <input
                  type="text"
                  value={customDuration}
                  onChange={(e) => setCustomDuration(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label className={`block font-medium ${mutedTextCls}`}>Objetivo / descripción</label>
                <textarea
                  rows={2}
                  value={customObjective}
                  onChange={(e) => setCustomObjective(e.target.value)}
                  placeholder="Qué evalúa este protocolo..."
                  className={inputCls}
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label className={`block font-medium ${mutedTextCls}`}>Materiales (separados por coma)</label>
                <input
                  type="text"
                  value={customMaterials}
                  onChange={(e) => setCustomMaterials(e.target.value)}
                  className={inputCls}
                />
              </div>
              <label className="sm:col-span-2 flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={customHigherIsBetter}
                  onChange={(e) => setCustomHigherIsBetter(e.target.checked)}
                />
                <span>Mayor valor indica mejor rendimiento (desmarcar si es tiempo)</span>
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCustomTestModal(false)}
                className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-white/12 text-xs font-medium cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
              >
                {editingCustomTestId ? 'Guardar Cambios' : 'Crear Test'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: AGREGAR DEPORTISTA */}
      {showAthleteModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleCreateAthlete} className={`${cardCls} w-full max-w-md p-5 space-y-4`}>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold inline-flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-rose-500" />
                <span>Agregar Deportista</span>
              </h3>
              <button type="button" onClick={() => setShowAthleteModal(false)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2 space-y-1">
                <label className={`block font-medium ${mutedTextCls}`}>Nombre completo</label>
                <input
                  type="text"
                  required
                  value={newAthName}
                  onChange={(e) => setNewAthName(e.target.value)}
                  placeholder="Ej. Apellido y Nombre"
                  className={inputCls}
                />
              </div>
              <div className="space-y-1">
                <label className={`block font-medium ${mutedTextCls}`}>Disciplina</label>
                <input
                  type="text"
                  value={newAthSport}
                  onChange={(e) => setNewAthSport(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="space-y-1">
                <label className={`block font-medium ${mutedTextCls}`}>Categoría</label>
                <input
                  type="text"
                  value={newAthCategory}
                  onChange={(e) => setNewAthCategory(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label className={`block font-medium ${mutedTextCls}`}>Plantel / Equipo</label>
                <input
                  type="text"
                  value={newAthTeam}
                  onChange={(e) => setNewAthTeam(e.target.value)}
                  placeholder={activeInstitution.name}
                  className={inputCls}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAthleteModal(false)}
                className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-white/12 text-xs font-medium cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
              >
                Guardar Deportista
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: EDITAR EVALUACIÓN */}
      {editingEval && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSaveEditEvaluation} className={`${cardCls} w-full max-w-md p-5 space-y-4`}>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold">Editar Evaluación</h3>
              <button type="button" onClick={() => setEditingEval(null)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label className={`block font-medium ${mutedTextCls}`}>Fecha</label>
                <input
                  type="date"
                  required
                  value={editEvalDate}
                  onChange={(e) => setEditEvalDate(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="space-y-1">
                <label className={`block font-medium ${mutedTextCls}`}>Resultado ({editingEval.unit})</label>
                <input
                  type="number"
                  step="any"
                  required
                  value={editEvalPrimary}
                  onChange={(e) => setEditEvalPrimary(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="space-y-1">
                <label className={`block font-medium ${mutedTextCls}`}>Secundario / FC</label>
                <input
                  type="number"
                  step="any"
                  value={editEvalSecondary}
                  onChange={(e) => setEditEvalSecondary(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="space-y-1">
                <label className={`block font-medium ${mutedTextCls}`}>Evaluador</label>
                <input
                  type="text"
                  value={editEvalEvaluator}
                  onChange={(e) => setEditEvalEvaluator(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label className={`block font-medium ${mutedTextCls}`}>Observaciones</label>
                <textarea
                  rows={2}
                  value={editEvalNotes}
                  onChange={(e) => setEditEvalNotes(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingEval(null)}
                className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-white/12 text-xs font-medium cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
              >
                Guardar Cambios
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: EDITAR PLAN DE MEJORA */}
      {editingPlan && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSaveEditPlan} className={`${cardCls} w-full max-w-md p-5 space-y-4`}>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold">Editar Plan de Mejora</h3>
              <button type="button" onClick={() => setEditingPlan(null)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className={`block font-medium ${mutedTextCls}`}>Título</label>
                <input
                  type="text"
                  required
                  value={editPlanTitle}
                  onChange={(e) => setEditPlanTitle(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="space-y-1">
                <label className={`block font-medium ${mutedTextCls}`}>Estado</label>
                <select
                  value={editPlanStatus}
                  onChange={(e) => setEditPlanStatus(e.target.value as ImprovementPlan['status'])}
                  className={inputCls}
                >
                  <option value="Activo">Activo</option>
                  <option value="En revisión">En revisión</option>
                  <option value="Completado">Completado</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className={`block font-medium ${mutedTextCls}`}>Objetivo</label>
                <textarea
                  rows={3}
                  value={editPlanGoal}
                  onChange={(e) => setEditPlanGoal(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingPlan(null)}
                className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-white/12 text-xs font-medium cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
              >
                Guardar Cambios
              </button>
            </div>
          </form>
        </div>
      )}

      <CrudConfirmModal
        open={showWipeAllModal}
        title="Eliminar todos los datos de Evaluación Física PRO"
        description="Se eliminarán todas las evaluaciones, planes de mejora, deportistas cargados manualmente, tests personalizados y fechas programadas en este módulo."
        confirmLabel="Eliminar todo"
        dangerPhrase="ELIMINAR"
        onCancel={() => setShowWipeAllModal(false)}
        onConfirm={handleWipeAllModuleData}
      />

      <CrudConfirmModal
        open={showClearCustomTestsModal}
        title="Eliminar todos los tests personalizados"
        description={`Se eliminarán los ${store.customTests.length} tests personalizados creados por la institución. La biblioteca estándar permanecerá disponible.`}
        confirmLabel="Eliminar personalizados"
        dangerPhrase="ELIMINAR"
        onCancel={() => setShowClearCustomTestsModal(false)}
        onConfirm={handleDeleteAllCustomTests}
      />
    </div>
  );
};
