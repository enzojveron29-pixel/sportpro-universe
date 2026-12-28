import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Calculator,
  CalendarDays,
  ClipboardList,
  Dumbbell,
  FolderKanban,
  Layers,
  LayoutGrid,
  Play,
  ShieldCheck,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import {
  GymHubModuleId,
  GymHubState,
  GymLiveWorkoutDraft,
  GymPlan,
  GymRoutine,
  GymWorkoutLog,
  clearGymLiveDraft,
  loadGymHubState,
  loadGymLiveDraft,
  saveGymHubState,
  todayISO,
  uid,
} from '../../../lib/gymHubStore';
import {
  GymHubLiveWorkoutModal,
  type GymLiveWorkoutLaunchRequest,
} from './GymHubLiveWorkoutModal';
import { CrimsonSectionBanner } from '../shared/NeonArenaCard';
import { GymHubDashboard } from './GymHubDashboard';
import { GymHubPlansView } from './GymHubPlansView';
import { GymHubStudentsView } from './GymHubStudentsView';
import { GymHubExercisesView } from './GymHubExercisesView';
import { GymHubRoutinesView } from './GymHubRoutinesView';
import { GymHubCategoriesView } from './GymHubCategoriesView';
import { GymHubProgressView } from './GymHubProgressView';
import { GymHubCalendarView } from './GymHubCalendarView';
import { GymHubReportsView } from './GymHubReportsView';
import {
  SportToolsInitialPreset,
  SportToolsModal,
  SportToolTab,
} from '../exercises/SportToolsModal';
import { GymToastNotice, canManageGymRole } from './GymHubShared';

const TABS: Array<{ id: GymHubModuleId; label: string; icon: React.ReactNode }> = [
  { id: 'gim_pro_panel', label: 'Panel', icon: <LayoutGrid className="w-3.5 h-3.5" /> },
  { id: 'gim_pro_planificaciones', label: 'Planificaciones', icon: <ClipboardList className="w-3.5 h-3.5" /> },
  { id: 'gim_pro_alumnos', label: 'Alumnos', icon: <Users className="w-3.5 h-3.5" /> },
  { id: 'gim_pro_ejercicios', label: 'Ejercicios', icon: <Dumbbell className="w-3.5 h-3.5" /> },
  { id: 'gim_pro_rutinas', label: 'Rutinas', icon: <Layers className="w-3.5 h-3.5" /> },
  { id: 'gim_pro_categorias', label: 'Categorías', icon: <FolderKanban className="w-3.5 h-3.5" /> },
  { id: 'gim_pro_progreso', label: 'Progreso', icon: <TrendingUp className="w-3.5 h-3.5" /> },
  { id: 'gim_pro_calendario', label: 'Calendario', icon: <CalendarDays className="w-3.5 h-3.5" /> },
  { id: 'gim_pro_informes', label: 'Informes', icon: <BarChart3 className="w-3.5 h-3.5" /> },
];

const TITLES: Record<GymHubModuleId, { title: string; subtitle: string }> = {
  gim_pro_panel: {
    title: 'Área de Gimnasio',
    subtitle: 'Centro integral de planificación, alumnos, ejercicios, rutinas, progreso, calendario e informes.',
  },
  gim_pro_planificaciones: {
    title: 'Gimnasio · Planificaciones',
    subtitle: 'Programas por objetivos, nivel, días de la semana, duplicación y asignación a alumnos.',
  },
  gim_pro_alumnos: {
    title: 'Gimnasio · Alumnos',
    subtitle: 'Ficha personal y deportiva, estado, asignaciones vinculadas y acceso al progreso.',
  },
  gim_pro_ejercicios: {
    title: 'Gimnasio · Biblioteca de Ejercicios',
    subtitle: 'Clasificación muscular, equipamiento e importación de imágenes, videos y GIF demostrativos.',
  },
  gim_pro_rutinas: {
    title: 'Gimnasio · Rutinas',
    subtitle: 'Rutinas por día con series, repeticiones, peso, descanso y plantillas reutilizables.',
  },
  gim_pro_categorias: {
    title: 'Gimnasio · Categorías',
    subtitle: 'Organiza categorías y subcategorías de entrenamiento en todo el área.',
  },
  gim_pro_progreso: {
    title: 'Gimnasio · Seguimiento y Progreso',
    subtitle: 'Peso corporal, medidas, evolución de cargas, marcas personales y gráficos por alumno.',
  },
  gim_pro_calendario: {
    title: 'Gimnasio · Calendario',
    subtitle: 'Agenda de entrenamientos y sesiones programadas por día, semana y mes.',
  },
  gim_pro_informes: {
    title: 'Gimnasio · Informes',
    subtitle: 'Estadísticas consolidadas, evolución de alumnos y exportación en CSV y PDF.',
  },
};

export const GymHubModule: React.FC<{ moduleId: GymHubModuleId }> = ({ moduleId }) => {
  const { activeInstitution, effectiveRole, canEditContent, theme, navigateTo } = useSportPro();
  const institutionId = activeInstitution?.id ?? 'default';
  const institutionName = activeInstitution?.name ?? 'Institución Deportiva';
  const isDark = theme === 'dark';
  const canManage = canEditContent && canManageGymRole(effectiveRole);

  const [state, setState] = useState<GymHubState>(() => loadGymHubState(institutionId));
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [toast, setToast] = useState<{ message: string; tone: 'ok' | 'error' } | null>(null);
  const [liveRequest, setLiveRequest] = useState<GymLiveWorkoutLaunchRequest | null>(null);
  const [pendingDraft, setPendingDraft] = useState<GymLiveWorkoutDraft | null>(() =>
    loadGymLiveDraft(institutionId)
  );
  const [toolsOpen, setToolsOpen] = useState(false);
  const [toolsTab, setToolsTab] = useState<SportToolTab>('1rm');
  const [toolsPreset, setToolsPreset] = useState<SportToolsInitialPreset | null>(null);

  const openSportTool = useCallback((tab: SportToolTab, preset?: SportToolsInitialPreset) => {
    setToolsTab(tab);
    setToolsPreset(preset ?? null);
    setToolsOpen(true);
  }, []);

  // Reload scoped state if user switches institution
  useEffect(() => {
    setState(loadGymHubState(institutionId));
    setPendingDraft(loadGymLiveDraft(institutionId));
  }, [institutionId]);

  // Persist every update to localStorage
  const handleUpdate = useCallback(
    (updater: (prev: GymHubState) => GymHubState) => {
      setState((prev) => {
        const next = updater(prev);
        saveGymHubState(institutionId, next);
        return next;
      });
    },
    [institutionId]
  );

  const showToast = useCallback((message: string, tone: 'ok' | 'error' = 'ok') => {
    setToast({ message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const openModule = useCallback(
    (target: GymHubModuleId) => {
      navigateTo(target);
    },
    [navigateTo]
  );

  const handleOpenStudentProgress = useCallback(
    (studentId: string) => {
      setSelectedStudentId(studentId);
      navigateTo('gim_pro_progreso');
    },
    [navigateTo]
  );

  const handleStartPlanWorkout = useCallback((plan: GymPlan, dayName?: string) => {
    setLiveRequest({ sourceType: 'plan', plan, initialDay: dayName });
  }, []);

  const handleStartRoutineWorkout = useCallback((routine: GymRoutine, dayName?: string) => {
    setLiveRequest({ sourceType: 'routine', routine, initialDay: dayName });
  }, []);

  const handleResumeDraft = useCallback(() => {
    if (!pendingDraft) return;
    const plan = pendingDraft.planId
      ? state.plans.find((p) => p.id === pendingDraft.planId)
      : undefined;
    const routine = pendingDraft.routineId
      ? state.routines.find((r) => r.id === pendingDraft.routineId)
      : undefined;
    setLiveRequest({
      sourceType: pendingDraft.sourceType,
      plan,
      routine,
      initialDay: pendingDraft.selectedDay,
      draft: pendingDraft,
    });
    setPendingDraft(null);
  }, [pendingDraft, state.plans, state.routines]);

  const handleDiscardDraft = useCallback(() => {
    clearGymLiveDraft(institutionId);
    setPendingDraft(null);
    showToast('Borrador de entrenamiento descartado.');
  }, [institutionId, showToast]);

  const handleSaveWorkoutLog = useCallback(
    (log: GymWorkoutLog) => {
      handleUpdate((prev) => {
        const exists = prev.workoutLogs.some((w) => w.id === log.id);
        const nextWorkoutLogs = exists
          ? prev.workoutLogs.map((w) => (w.id === log.id ? log : w))
          : [log, ...prev.workoutLogs];

        let nextSessions = prev.sessions;
        if (!exists && log.studentId) {
          nextSessions = [
            {
              id: uid('ses'),
              title: `${log.routineName || log.planName || 'Entrenamiento'} · ${log.studentName || 'Alumno'}`,
              studentId: log.studentId,
              routineId: log.routineId,
              planId: log.planId,
              date: todayISO(),
              time: new Date().toTimeString().slice(0, 5),
              durationMin: Math.max(1, Math.round(log.durationSec / 60)),
              status: 'Completada',
              notes: `Completado en vivo: ${log.setsCompleted}/${log.setsTotal} series · ${log.totalRepsPerformed} reps.`,
            },
            ...prev.sessions,
          ];
        }

        return {
          ...prev,
          workoutLogs: nextWorkoutLogs,
          sessions: nextSessions,
        };
      });
    },
    [handleUpdate]
  );

  const meta = TITLES[moduleId] ?? TITLES.gim_pro_panel;

  return (
    <div className="space-y-4 pb-8">
      <CrimsonSectionBanner
        title={meta.title}
        subtitle={meta.subtitle}
        icon={<Dumbbell className="w-5 h-5" />}
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openSportTool('1rm')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-[11px] font-semibold text-white cursor-pointer whitespace-nowrap"
            >
              <Calculator className="w-3.5 h-3.5" />
              <span>Herramientas Pro</span>
            </button>
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-[11px] font-semibold text-white">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{canManage ? 'Gestión habilitada' : 'Solo lectura'}</span>
            </div>
          </div>
        }
      />

      {/* Unified Horizontal Sub-navigation */}
      <div className="sp-card p-1.5 overflow-x-auto">
        <div className="flex items-center gap-1 min-w-max">
          {TABS.map((tab) => {
            const active = tab.id === moduleId;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => openModule(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[var(--sp-accent)] text-white shadow-sm'
                    : 'text-[var(--sp-text-muted)] hover:text-[var(--sp-text)] hover:bg-slate-500/10'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Interrupted Workout Recovery Banner */}
      {canManage && pendingDraft && !liveRequest && (
        <div className="sp-card border-amber-500/40 bg-amber-500/10 p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs min-w-0">
            <Play className="w-4 h-4 text-amber-500 shrink-0" />
            <div className="min-w-0">
              <p className="font-bold truncate">
                Tienes un entrenamiento en curso: {pendingDraft.planName || pendingDraft.routineName}
              </p>
              <p className="text-[11px] text-[var(--sp-text-muted)]">
                Progreso guardado automáticamente. Puedes retomarlo donde lo dejaste.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResumeDraft}
              className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
            >
              Retomar entrenamiento
            </button>
            <button
              type="button"
              onClick={handleDiscardDraft}
              className="p-1.5 rounded-xl border border-[var(--sp-border)] hover:bg-slate-500/15 cursor-pointer"
              title="Descartar borrador"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Active Module Content */}
      {moduleId === 'gim_pro_panel' && (
        <GymHubDashboard
          state={state}
          onOpenModule={openModule}
          onOpenTool={(tab) => openSportTool(tab)}
        />
      )}
      {moduleId === 'gim_pro_planificaciones' && (
        <GymHubPlansView
          state={state}
          canManage={canManage}
          isDark={isDark}
          onUpdate={handleUpdate}
          onToast={showToast}
          onStartWorkout={handleStartPlanWorkout}
          onStartRoutineWorkout={handleStartRoutineWorkout}
        />
      )}
      {moduleId === 'gim_pro_alumnos' && (
        <GymHubStudentsView
          state={state}
          canManage={canManage}
          onUpdate={handleUpdate}
          onToast={showToast}
          onOpenStudentProgress={handleOpenStudentProgress}
        />
      )}
      {moduleId === 'gim_pro_ejercicios' && (
        <GymHubExercisesView
          institutionId={institutionId}
          state={state}
          canManage={canManage}
          isDark={isDark}
          onUpdate={handleUpdate}
          onToast={showToast}
          onOpenTool={(tab, name) => openSportTool(tab, { exerciseName: name })}
        />
      )}
      {moduleId === 'gim_pro_rutinas' && (
        <GymHubRoutinesView
          state={state}
          canManage={canManage}
          isDark={isDark}
          onUpdate={handleUpdate}
          onToast={showToast}
          onStartWorkout={handleStartRoutineWorkout}
        />
      )}
      {moduleId === 'gim_pro_categorias' && (
        <GymHubCategoriesView
          state={state}
          canManage={canManage}
          onUpdate={handleUpdate}
          onToast={showToast}
        />
      )}
      {moduleId === 'gim_pro_progreso' && (
        <GymHubProgressView
          state={state}
          canManage={canManage}
          isDark={isDark}
          selectedStudentId={selectedStudentId}
          onSelectStudentId={setSelectedStudentId}
          onUpdate={handleUpdate}
          onToast={showToast}
        />
      )}
      {moduleId === 'gim_pro_calendario' && (
        <GymHubCalendarView
          state={state}
          canManage={canManage}
          onUpdate={handleUpdate}
          onToast={showToast}
        />
      )}
      {moduleId === 'gim_pro_informes' && (
        <GymHubReportsView
          state={state}
          institutionName={institutionName}
          isDark={isDark}
          onToast={showToast}
        />
      )}

      {liveRequest && (
        <GymHubLiveWorkoutModal
          institutionId={institutionId}
          request={liveRequest}
          state={state}
          onSaveLog={handleSaveWorkoutLog}
          onClose={() => {
            setLiveRequest(null);
            setPendingDraft(loadGymLiveDraft(institutionId));
          }}
          onToast={showToast}
        />
      )}

      {toast && (
        <GymToastNotice
          message={toast.message}
          tone={toast.tone}
          onDismiss={() => setToast(null)}
        />
      )}

      <SportToolsModal
        isOpen={toolsOpen}
        isDark={isDark}
        initialTab={toolsTab}
        preset={toolsPreset}
        onClose={() => setToolsOpen(false)}
      />
    </div>
  );
};
