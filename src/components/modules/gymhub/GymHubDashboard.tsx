import React from 'react';
import {
  ArrowRight,
  BarChart3,
  Calculator,
  CalendarDays,
  ClipboardList,
  Disc,
  Droplets,
  Dumbbell,
  Flame,
  FolderKanban,
  Gauge,
  HeartPulse,
  Layers,
  Repeat,
  Timer,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { GymHubModuleId, GymHubState } from '../../../lib/gymHubStore';
import type { SportToolTab } from '../exercises/SportToolsModal';
import { NeonKpiCard } from '../shared/NeonArenaCard';

interface ModuleCardDef {
  id: GymHubModuleId;
  title: string;
  description: string;
  icon: React.ReactNode;
  accent: string;
  metric: string;
}

export const GymHubDashboard: React.FC<{
  state: GymHubState;
  onOpenModule: (id: GymHubModuleId) => void;
  onOpenTool?: (tab: SportToolTab) => void;
}> = ({ state, onOpenModule, onOpenTool }) => {
  const activeStudents = state.students.filter((s) => s.status === 'Activo').length;
  const activePlans = state.plans.filter((p) => p.status === 'Activa').length;
  const templateRoutines = state.routines.filter((r) => r.isTemplate).length;
  const scheduledSessions = state.sessions.filter((s) => s.status === 'Programada').length;

  const cards: ModuleCardDef[] = [
    {
      id: 'gim_pro_planificaciones',
      title: 'Planificaciones',
      description:
        'Organiza programas por objetivos, nivel y días de la semana. Duplica, asigna a alumnos y consulta historial.',
      icon: <ClipboardList className="w-5 h-5" />,
      accent: '#C83246',
      metric: `${activePlans} activa${activePlans === 1 ? '' : 's'} · ${state.plans.length} total`,
    },
    {
      id: 'gim_pro_alumnos',
      title: 'Alumnos',
      description:
        'Registra datos personales y deportivos, asigna rutinas o planes, filtra por estado y accede a su progreso.',
      icon: <Users className="w-5 h-5" />,
      accent: '#3B82F6',
      metric: `${activeStudents} activo${activeStudents === 1 ? '' : 's'} · ${state.students.length} total`,
    },
    {
      id: 'gim_pro_ejercicios',
      title: 'Biblioteca de Ejercicios',
      description:
        'Catálogo completo por grupo muscular, tipo y equipamiento con soporte para importar imágenes, videos y GIF.',
      icon: <Dumbbell className="w-5 h-5" />,
      accent: '#F59E0B',
      metric: `${state.exercises.length} ejercicio${state.exercises.length === 1 ? '' : 's'}`,
    },
    {
      id: 'gim_pro_rutinas',
      title: 'Rutinas',
      description:
        'Arma rutinas personalizadas por día con series, repeticiones, peso y descanso. Guarda plantillas reutilizables.',
      icon: <Layers className="w-5 h-5" />,
      accent: '#8B5CF6',
      metric: `${state.routines.length} rutina${state.routines.length === 1 ? '' : 's'} · ${templateRoutines} plantillas`,
    },
    {
      id: 'gim_pro_categorias',
      title: 'Categorías',
      description:
        'Administra categorías y subcategorías: Musculación, Hipertrofia, Fuerza, Resistencia, Funcional, Cardio y más.',
      icon: <FolderKanban className="w-5 h-5" />,
      accent: '#10B981',
      metric: `${state.categories.length} categoría${state.categories.length === 1 ? '' : 's'}`,
    },
    {
      id: 'gim_pro_progreso',
      title: 'Seguimiento y Progreso',
      description:
        'Registra peso corporal, medidas, cargas, marcas personales y observaciones con gráficos de evolución por alumno.',
      icon: <TrendingUp className="w-5 h-5" />,
      accent: '#06B6D4',
      metric: `${state.progress.length} registro${state.progress.length === 1 ? '' : 's'}`,
    },
    {
      id: 'gim_pro_calendario',
      title: 'Calendario',
      description:
        'Programa sesiones y visualiza rutinas asignadas en vista diaria, semanal y mensual con estado en vivo.',
      icon: <CalendarDays className="w-5 h-5" />,
      accent: '#EC4899',
      metric: `${scheduledSessions} programada${scheduledSessions === 1 ? '' : 's'}`,
    },
    {
      id: 'gim_pro_informes',
      title: 'Informes',
      description:
        'Consulta estadísticas de alumnos activos, planes, rutinas y evolución. Exporta reportes en CSV o PDF.',
      icon: <BarChart3 className="w-5 h-5" />,
      accent: '#22C55E',
      metric: 'CSV · PDF',
    },
  ];

  const flowSteps: Array<{ label: string; moduleId: GymHubModuleId }> = [
    { label: '1. Ejercicios', moduleId: 'gim_pro_ejercicios' },
    { label: '2. Rutinas', moduleId: 'gim_pro_rutinas' },
    { label: '3. Planificaciones', moduleId: 'gim_pro_planificaciones' },
    { label: '4. Alumnos', moduleId: 'gim_pro_alumnos' },
    { label: '5. Progreso', moduleId: 'gim_pro_progreso' },
    { label: '6. Informes', moduleId: 'gim_pro_informes' },
  ];

  return (
    <div className="space-y-5">
      {/* Live KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <NeonKpiCard
          label="Alumnos Activos"
          value={String(activeStudents)}
          secondaryValue={`/ ${state.students.length}`}
          subtitle="Con seguimiento"
          accentColor="#3B82F6"
          onClick={() => onOpenModule('gim_pro_alumnos')}
        />
        <NeonKpiCard
          label="Planificaciones"
          value={String(state.plans.length)}
          secondaryValue={`${activePlans} act.`}
          subtitle="Programas activos"
          accentColor="#C83246"
          onClick={() => onOpenModule('gim_pro_planificaciones')}
        />
        <NeonKpiCard
          label="Rutinas & Plantillas"
          value={String(state.routines.length)}
          secondaryValue={`${templateRoutines} plant.`}
          subtitle="Listas para asignar"
          accentColor="#8B5CF6"
          onClick={() => onOpenModule('gim_pro_rutinas')}
        />
        <NeonKpiCard
          label="Ejercicios"
          value={String(state.exercises.length)}
          secondaryValue={`${state.categories.length} cat.`}
          subtitle="Con media y GIF"
          accentColor="#F59E0B"
          onClick={() => onOpenModule('gim_pro_ejercicios')}
        />
      </div>

      {/* Connected Workflow Bar */}
      <div className="sp-card p-3.5 flex flex-wrap items-center gap-2 text-xs">
        <span className="font-semibold text-[var(--sp-text-muted)] mr-1">Flujo conectado:</span>
        {flowSteps.map((step, i) => (
          <React.Fragment key={step.moduleId}>
            <button
              type="button"
              onClick={() => onOpenModule(step.moduleId)}
              className="px-2.5 py-1 rounded-lg border border-[var(--sp-border)] hover:border-[var(--sp-accent)] hover:text-[var(--sp-accent)] font-semibold cursor-pointer transition whitespace-nowrap"
            >
              {step.label}
            </button>
            {i < flowSteps.length - 1 && (
              <ArrowRight className="w-3.5 h-3.5 text-[var(--sp-text-muted)] shrink-0" />
            )}
          </React.Fragment>
        ))}
      </div>

      {/* 8 Visual Module Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map((card) => (
          <button
            key={card.id}
            type="button"
            onClick={() => onOpenModule(card.id)}
            className="sp-card group text-left p-5 flex flex-col justify-between gap-4 cursor-pointer transition-all hover:-translate-y-0.5 hover:border-[var(--sp-accent)]"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div
                  className="w-11 h-11 rounded-2xl flex items-center justify-center text-white shadow-sm shrink-0 group-hover:scale-105 transition-transform"
                  style={{ backgroundColor: card.accent }}
                >
                  {card.icon}
                </div>
                <span className="font-mono text-[10px] font-semibold text-[var(--sp-text-muted)] text-right">
                  {card.metric}
                </span>
              </div>
              <div>
                <h3 className="font-display text-sm font-bold group-hover:text-[var(--sp-accent)] transition-colors">
                  {card.title}
                </h3>
                <p className="text-xs text-[var(--sp-text-muted)] mt-1 leading-relaxed">
                  {card.description}
                </p>
              </div>
            </div>
            <div
              className="inline-flex items-center gap-1 text-xs font-semibold"
              style={{ color: card.accent }}
            >
              <span>Abrir módulo</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </button>
        ))}
      </div>

      {/* Quick Sport Tools */}
      {onOpenTool && (
        <div className="sp-card p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold">Herramientas Rápidas de Sala</h3>
            <span className="text-[11px] text-[var(--sp-text-muted)]">
              Calculadoras y cronómetro visual local
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: '1rm' as const, label: 'Calculadora 1RM', icon: Calculator, color: '#C83246' },
              { id: 'plates' as const, label: 'Discos de Barra', icon: Disc, color: '#3B82F6' },
              { id: 'pacer' as const, label: 'Tempo & HIIT', icon: Timer, color: '#10B981' },
              { id: 'zones' as const, label: 'Zonas FC / VAM', icon: HeartPulse, color: '#F59E0B' },
              { id: 'tests' as const, label: 'Tests Físicos', icon: Gauge, color: '#06B6D4' },
              { id: 'hydration' as const, label: 'Gasto & Agua', icon: Droplets, color: '#2563EB' },
              { id: 'ramp' as const, label: 'Calentamiento RAMP', icon: Flame, color: '#EA580C' },
              { id: 'converter' as const, label: 'Conversores', icon: Repeat, color: '#8B5CF6' },
            ].map((tool) => {
              const Icon = tool.icon;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => onOpenTool(tool.id)}
                  className="flex items-center gap-2 rounded-xl border border-[var(--sp-border)] hover:border-[var(--sp-accent)] p-2.5 text-left text-xs font-semibold cursor-pointer transition"
                >
                  <Icon className="w-4 h-4 shrink-0" style={{ color: tool.color }} />
                  <span className="truncate">{tool.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
