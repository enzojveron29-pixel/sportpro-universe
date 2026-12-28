import { setCloudLocalItem } from './cloudLocalWrite';
import {
  ExerciseBlockType,
  PlannedSession,
  PlanningStoreState,
} from './planningUtils';
import { ModuleItem } from '../types/sportpro';

export type AthleteSessionStatus = 'Presente' | 'Diferenciado' | 'Ausente';

export interface AthleteSessionLog {
  athleteId: string;
  athleteName: string;
  roleOrCat: string;
  status: AthleteSessionStatus;
  rpe: number;
  note: string;
}

export interface SessionExecutionState {
  completedSlotIds: string[];
  athleteLogs: AthleteSessionLog[];
  liveStarted: boolean;
  elapsedSeconds: number;
  postSessionSummary: string;
}

export type TrainingsExecStore = Record<string, SessionExecutionState>;

export function loadPlanningSnapshot(institutionId: string): PlanningStoreState {
  const key = `sportpro_planning_v2_${institutionId}`;
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlanningStoreState>;
      if (parsed && Array.isArray(parsed.sessions)) {
        return {
          macrocycles: Array.isArray(parsed.macrocycles) ? parsed.macrocycles : [],
          mesocycles: Array.isArray(parsed.mesocycles) ? parsed.mesocycles : [],
          microcycles: Array.isArray(parsed.microcycles) ? parsed.microcycles : [],
          sessions: parsed.sessions,
        };
      }
    }
  } catch {
    // fallback to empty
  }
  return { macrocycles: [], mesocycles: [], microcycles: [], sessions: [] };
}

export function savePlanningSnapshot(
  institutionId: string,
  state: PlanningStoreState
): void {
  const key = `sportpro_planning_v2_${institutionId}`;
  try {
    setCloudLocalItem(key, JSON.stringify(state));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('sportpro-planning-updated'));
    }
  } catch {
    // ignore
  }
}

export function buildDefaultAthleteLogs(
  moduleItems: ModuleItem[],
  institutionId: string,
  defaultRpe: number
): AthleteSessionLog[] {
  const roster = moduleItems.filter(
    (m) =>
      !m.deleted &&
      m.institutionId === institutionId &&
      m.moduleId === 'personas'
  );

  if (roster.length > 0) {
    return roster.slice(0, 18).map((p) => ({
      athleteId: p.id,
      athleteName: p.title,
      roleOrCat: p.category || p.subtitle || 'Plantel',
      status: 'Presente' as AthleteSessionStatus,
      rpe: defaultRpe,
      note: '',
    }));
  }

  return [];
}

export function computeBlockMinutesBreakdown(
  sessions: PlannedSession[]
): { block: string; minutos: number }[] {
  const counts: Record<ExerciseBlockType, number> = {
    'Activación / Movilidad': 0,
    'Fuerza & Potencia': 0,
    'Metabólico / Resistencia': 0,
    'Técnico-Táctico': 0,
    'ABP / Balón Parado': 0,
    Recuperación: 0,
  };

  sessions.forEach((s) => {
    s.exercises.forEach((ex) => {
      counts[ex.blockType] = (counts[ex.blockType] || 0) + ex.durationMin;
    });
  });

  return Object.entries(counts).map(([block, minutos]) => ({
    block: block.split(' ')[0],
    minutos,
  }));
}

export function exportTrainingsCSV(sessions: PlannedSession[]): void {
  const headers = [
    'Fecha',
    'Dia',
    'MD',
    'Categoria',
    'Titulo',
    'Horario',
    'Cancha / Sala',
    'Duracion (min)',
    'RPE Objetivo',
    'Carga (AU)',
    'Estado',
    'Ejercicios Vinculados',
  ];

  const rows = sessions.map((s) => [
    s.dateISO,
    s.dayLabel,
    s.mdTag,
    s.categoryName,
    s.title,
    s.timeRange,
    s.venue,
    String(s.durationMin),
    String(s.targetRpe),
    String(s.loadAu),
    s.status,
    s.exercises.map((e) => `${e.exerciseName} (${e.setsReps})`).join(' | '),
  ]);

  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');

  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sportpro_entrenamientos_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const TRAINING_MODALITIES = [
  'Cancha Principal (Campo)',
  'Espacio Reducido',
  'Gimnasio / Sala VBT',
  'Mixto (Gimnasio + Campo)',
  'Video / Pizarra Táctica',
] as const;

export interface TrainingQuickPreset {
  id: string;
  label: string;
  mdTag: 'MD-4' | 'MD-3' | 'MD-2' | 'MD-1' | 'MD+1' | 'MD-5';
  title: string;
  objective: string;
  modality: string;
  durationMin: number;
  targetRpe: number;
  preferredBlocks: ExerciseBlockType[];
  coachNotes: string;
}

export const TRAINING_QUICK_PRESETS: TrainingQuickPreset[] = [
  {
    id: 'preset_tension',
    label: 'Tensión (MD-4)',
    mdTag: 'MD-4',
    title: 'Tensión: Fuerza Estructural & Duelos Reducidos',
    objective: 'Desarrollo de fuerza máxima/VBT y duelos 1v1-4v4 en espacios reducidos.',
    modality: 'Mixto (Gimnasio + Campo)',
    durationMin: 85,
    targetRpe: 8,
    preferredBlocks: ['Activación / Movilidad', 'Fuerza & Potencia', 'Técnico-Táctico'],
    coachNotes: 'Priorizar intensidad neuromuscular en gimnasio antes de pasar a duelos reducidos en campo.',
  },
  {
    id: 'preset_duracion',
    label: 'Duración (MD-3)',
    mdTag: 'MD-3',
    title: 'Duración: Metabólico HSR & Modelo de Juego',
    objective: 'Resistencia específica de partido, volumen de alta velocidad y subprincipios colectivos.',
    modality: 'Cancha Principal (Campo)',
    durationMin: 90,
    targetRpe: 8,
    preferredBlocks: ['Activación / Movilidad', 'Metabólico / Resistencia', 'Técnico-Táctico'],
    coachNotes: 'Controlar pausas entre bloques y monitorear carga HSR en bandas externas.',
  },
  {
    id: 'preset_velocidad',
    label: 'Velocidad (MD-2)',
    mdTag: 'MD-2',
    title: 'Velocidad: Potencia Elástica & Transiciones',
    objective: 'Sprints cortos, saltos CMJ y automatismos de contraataque sin fatiga residual.',
    modality: 'Cancha Principal (Campo)',
    durationMin: 70,
    targetRpe: 6,
    preferredBlocks: ['Activación / Movilidad', 'Fuerza & Potencia', 'Técnico-Táctico'],
    coachNotes: 'Recuperación completa entre repeticiones; buscar máxima velocidad de ejecución.',
  },
  {
    id: 'preset_abp',
    label: 'Activación + ABP (MD-1)',
    mdTag: 'MD-1',
    title: 'Activación Pre-Partido & Balón Parado (ABP)',
    objective: 'Chispa neuromuscular, rondos dinámicos y estrategia fija ofensiva/defensiva.',
    modality: 'Cancha Principal (Campo)',
    durationMin: 50,
    targetRpe: 4,
    preferredBlocks: ['Activación / Movilidad', 'ABP / Balón Parado'],
    coachNotes: 'Sesión corta y precisa. Repasar variantes de córner y tiros libres frontales.',
  },
  {
    id: 'preset_regen',
    label: 'Regenerativo (MD+1)',
    mdTag: 'MD+1',
    title: 'Regenerativo Post-Competencia & Movilidad',
    objective: 'Descarga miofascial, movilidad articular y recuperación metabólica Zona 1.',
    modality: 'Gimnasio / Sala VBT',
    durationMin: 45,
    targetRpe: 3,
    preferredBlocks: ['Recuperación', 'Activación / Movilidad'],
    coachNotes: 'Titulares +45 min en Zona 1 y descarga; suplentes compensan con bloques metabólicos.',
  },
  {
    id: 'preset_gym_vbt',
    label: 'Fuerza VBT Sala',
    mdTag: 'MD-5',
    title: 'Sesión Sala: Fuerza & Potencia Basada en Velocidad',
    objective: 'Control de pérdida de velocidad (15-20% VL) en tren inferior y transferencia.',
    modality: 'Gimnasio / Sala VBT',
    durationMin: 60,
    targetRpe: 7,
    preferredBlocks: ['Activación / Movilidad', 'Fuerza & Potencia'],
    coachNotes: 'Registrar velocidad media propulsiva en cada serie principal con encoder.',
  },
];

export function deriveWeekDayFromISO(dateISO: string): 'Lun' | 'Mar' | 'Mié' | 'Jue' | 'Vie' | 'Sáb' | 'Dom' {
  const d = new Date(`${dateISO}T12:00:00`);
  if (Number.isNaN(d.getTime())) return 'Lun';
  const map: Array<'Dom' | 'Lun' | 'Mar' | 'Mié' | 'Jue' | 'Vie' | 'Sáb'> = [
    'Dom',
    'Lun',
    'Mar',
    'Mié',
    'Jue',
    'Vie',
    'Sáb',
  ];
  return map[d.getDay()] || 'Lun';
}

export function classifyTrainingLoad(loadAu: number): {
  label: string;
  toneClass: string;
} {
  if (loadAu >= 700) {
    return { label: 'Carga Crítica / Pico', toneClass: 'text-rose-500' };
  }
  if (loadAu >= 500) {
    return { label: 'Carga Alta (Impacto)', toneClass: 'text-amber-500' };
  }
  if (loadAu >= 280) {
    return { label: 'Carga Óptima', toneClass: 'text-emerald-500' };
  }
  return { label: 'Carga Baja / Regenerativa', toneClass: 'text-sky-400' };
}

