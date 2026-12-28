
export type InfractionType =
  | 'Acumulación 5 Amarillas'
  | 'Doble Amarilla'
  | 'Roja Directa — Juego Brusco'
  | 'Roja Directa — Agresión / Insulto'
  | 'Conducta Antideportiva'
  | 'Incumplimiento Administrativo / Planilla'
  | 'Expulsión Cuerpo Técnico';

export type CaseStatus =
  | 'En Instrucción'
  | 'Resolución Dictada'
  | 'Cumpliendo Sanción'
  | 'En Apelación'
  | 'Cumplida / Habilitado'
  | 'Anulada';

export type SanctionedRole = 'Jugador / Deportista' | 'Director Técnico' | 'Auxiliar / PF' | 'Dirigente / Delegado';

export interface DisciplineCase {
  id: string;
  expedienteCode: string;
  personName: string;
  dni: string;
  role: SanctionedRole;
  category: string;
  discipline: string;
  infraction: InfractionType;
  articleRef: string;
  matchContext: string;
  incidentDateISO: string;
  resolutionDateISO: string;
  status: CaseStatus;
  totalMatches: number;
  servedMatches: number;
  fineAmount: number;
  finePaid: boolean;
  refereeReport: string;
  defenseStatement: string;
  tribunalResolution: string;
  hearingDateISO?: string;
  updatedAtISO: string;
}

export interface CardAccumulationRecord {
  id: string;
  playerName: string;
  category: string;
  discipline: string;
  yellowCards: number;
  redCards: number;
  thresholdLimit: number;
  lastMatchISO: string;
  autoSuspended: boolean;
}

export interface RegulationArticle {
  code: string;
  infraction: InfractionType;
  minMatches: number;
  maxMatches: number;
  suggestedFine: number;
  summary: string;
}

export interface DisciplinaStoreState {
  cases: DisciplineCase[];
  cardLedger: CardAccumulationRecord[];
}

export const INFRACTION_TYPES: InfractionType[] = [
  'Acumulación 5 Amarillas',
  'Doble Amarilla',
  'Roja Directa — Juego Brusco',
  'Roja Directa — Agresión / Insulto',
  'Conducta Antideportiva',
  'Incumplimiento Administrativo / Planilla',
  'Expulsión Cuerpo Técnico',
];

export const CASE_STATUSES: CaseStatus[] = [
  'En Instrucción',
  'Resolución Dictada',
  'Cumpliendo Sanción',
  'En Apelación',
  'Cumplida / Habilitado',
  'Anulada',
];

export const SANCTIONED_ROLES: SanctionedRole[] = [
  'Jugador / Deportista',
  'Director Técnico',
  'Auxiliar / PF',
  'Dirigente / Delegado',
];

export const REGULATION_ARTICLES: RegulationArticle[] = [
  {
    code: 'ART. 208',
    infraction: 'Acumulación 5 Amarillas',
    minMatches: 1,
    maxMatches: 1,
    suggestedFine: 0,
    summary: 'Suspensión automática de 1 fecha oficial al alcanzar la quinta amonestación en el mismo torneo.',
  },
  {
    code: 'ART. 207',
    infraction: 'Doble Amarilla',
    minMatches: 1,
    maxMatches: 2,
    suggestedFine: 8000,
    summary: 'Expulsión por segunda amonestación en el mismo encuentro; 1 fecha base (2 si hay reincidencia).',
  },
  {
    code: 'ART. 201',
    infraction: 'Roja Directa — Juego Brusco',
    minMatches: 2,
    maxMatches: 4,
    suggestedFine: 15000,
    summary: 'Infracción grave sin intención lesiva demostrada; 2 a 4 fechas según informe arbitral.',
  },
  {
    code: 'ART. 200',
    infraction: 'Roja Directa — Agresión / Insulto',
    minMatches: 4,
    maxMatches: 12,
    suggestedFine: 35000,
    summary: 'Agresión física, salivazo o agravio verbal hacia árbitros, rivales o público. Requiere descargo.',
  },
  {
    code: 'ART. 214',
    infraction: 'Conducta Antideportiva',
    minMatches: 1,
    maxMatches: 3,
    suggestedFine: 12000,
    summary: 'Protestas airadas, simulación grave o deterioro de instalaciones durante el evento.',
  },
  {
    code: 'ART. 260',
    infraction: 'Expulsión Cuerpo Técnico',
    minMatches: 1,
    maxMatches: 4,
    suggestedFine: 22000,
    summary: 'Inhabilitación de ingreso a campo y vestuario técnico durante la duración de la sanción.',
  },
];

export function getSuggestedArticle(infraction: InfractionType): RegulationArticle {
  return (
    REGULATION_ARTICLES.find((a) => a.infraction === infraction) || REGULATION_ARTICLES[0]
  );
}

export function getRemainingMatches(c: DisciplineCase): number {
  if (c.status === 'Cumplida / Habilitado' || c.status === 'Anulada') return 0;
  return Math.max(0, c.totalMatches - c.servedMatches);
}

export function buildSeedDisciplinaStore(_institutionId: string): DisciplinaStoreState {
  return { cases: [], cardLedger: [] };
}

export function exportDisciplinaCSV(cases: DisciplineCase[], currency = 'ARS$'): void {
  const esc = (v: string | number | boolean) => `"${String(v).replace(/"/g, '""')}"`;
  const header = [
    'Expediente',
    'Sancionado',
    'DNI',
    'Rol',
    'Categoria',
    'Disciplina',
    'Infraccion',
    'Articulo',
    'Partido / Contexto',
    'Fecha Incidente',
    'Estado',
    'Fechas Sancion',
    'Fechas Cumplidas',
    'Restantes',
    `Multa (${currency})`,
    'Multa Pagada',
  ];
  const rows = cases.map((c) => [
    c.expedienteCode,
    c.personName,
    c.dni,
    c.role,
    c.category,
    c.discipline,
    c.infraction,
    c.articleRef,
    c.matchContext,
    c.incidentDateISO,
    c.status,
    c.totalMatches,
    c.servedMatches,
    getRemainingMatches(c),
    c.fineAmount,
    c.finePaid ? 'Si' : 'Pendiente',
  ]);
  const csv = [header, ...rows].map((r) => r.map(esc).join(',')).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sportpro_tribunal_disciplina_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
