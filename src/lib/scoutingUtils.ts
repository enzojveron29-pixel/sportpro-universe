export type ScoutingStage =
  | 'Identificado'
  | 'En Seguimiento'
  | 'Citado a Prueba'
  | 'Aprobado / Fichar'
  | 'Descartado';

export type ScoutingPriority = 'Prioritario A+' | 'Alto Potencial' | 'Seguimiento' | 'Reserva';

export type ScoutingRecommendation =
  | 'Fichar Inmediato'
  | 'Citar a 2da Prueba'
  | 'Seguir Monitoreando'
  | 'No Avanza';

export interface ScoutingAttributes {
  tecnica: number;
  tactica: number;
  fisico: number;
  velocidad: number;
  mentalidad: number;
  potencial: number;
}

export interface ScoutingReportEntry {
  id: string;
  dateISO: string;
  contextMatch: string;
  minutesObserved: number;
  rating: number;
  strengths: string;
  areasToImprove: string;
  recommendation: ScoutingRecommendation;
  scoutName: string;
}

export interface ProspectRecord {
  id: string;
  code: string;
  fullName: string;
  dni: string;
  birthYear: number;
  cityOrOrigin: string;
  currentClub: string;
  discipline: string;
  primaryPosition: string;
  secondaryPosition: string;
  dominantProfile: 'Derecho' | 'Izquierdo' | 'Ambidiestro';
  heightCm: number;
  weightKg: number;
  targetCategory: string;
  scoutAssigned: string;
  stage: ScoutingStage;
  priority: ScoutingPriority;
  medicalClearance: 'Apto Presentado' | 'Pendiente';
  tutorContact: string;
  attributes: ScoutingAttributes;
  reports: ScoutingReportEntry[];
  promotedToRoster?: boolean;
  createdAtISO: string;
  updatedAtISO: string;
}

export interface TryoutEventRecord {
  id: string;
  title: string;
  dateISO: string;
  timeRange: string;
  venue: string;
  targetYears: string;
  leadScout: string;
  status: 'Abierta' | 'En Curso' | 'Finalizada';
  prospectIds: string[];
  notes: string;
  createdAtISO: string;
}

export interface ScoutingStoreState {
  prospects: ProspectRecord[];
  tryouts: TryoutEventRecord[];
}

export const SCOUTING_STAGES: ScoutingStage[] = [
  'Identificado',
  'En Seguimiento',
  'Citado a Prueba',
  'Aprobado / Fichar',
  'Descartado',
];

export const SCOUTING_PRIORITIES: ScoutingPriority[] = [
  'Prioritario A+',
  'Alto Potencial',
  'Seguimiento',
  'Reserva',
];

export const SCOUTING_RECOMMENDATIONS: ScoutingRecommendation[] = [
  'Fichar Inmediato',
  'Citar a 2da Prueba',
  'Seguir Monitoreando',
  'No Avanza',
];

export function computeOverallRating(attrs: ScoutingAttributes): number {
  const vals = [
    attrs.tecnica,
    attrs.tactica,
    attrs.fisico,
    attrs.velocidad,
    attrs.mentalidad,
    attrs.potencial,
  ];
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
  return Number(avg.toFixed(1));
}

export function buildSeedScoutingStore(_institutionId: string): ScoutingStoreState {
  return {
    prospects: [],
    tryouts: [],
  };
}

export function exportScoutingCSV(
  prospects: ProspectRecord[],
  institutionName: string
): void {
  const header = [
    'Código',
    'Nombre Completo',
    'Año Nac.',
    'Posición Principal',
    'Perfil',
    'Club Origen',
    'Categoría Objetivo',
    'Etapa',
    'Prioridad',
    'Promedio Global',
    'Potencial',
    'Scout Asignado',
    'Informes',
  ];
  const sanitize = (v: string | number | undefined) =>
    `"${String(v ?? '').replace(/"/g, '""')}"`;

  const lines = [
    header.map(sanitize).join(','),
    ...prospects.map((p) =>
      [
        p.code,
        p.fullName,
        p.birthYear,
        p.primaryPosition,
        p.dominantProfile,
        p.currentClub,
        p.targetCategory,
        p.stage,
        p.priority,
        computeOverallRating(p.attributes),
        p.attributes.potencial,
        p.scoutAssigned,
        p.reports.length,
      ]
        .map(sanitize)
        .join(',')
    ),
  ];

  const blob = new Blob(['\uFEFF' + lines.join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `scouting_captacion_${institutionName
    .toLowerCase()
    .replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
