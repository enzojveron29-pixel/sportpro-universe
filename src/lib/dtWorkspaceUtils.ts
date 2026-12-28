import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ModuleItem } from '../types/sportpro';
import { CategoryDivisionRecord } from './categoriesUtils';

export type DTCategory =
  | 'Táctica'
  | 'Plantel'
  | 'Observación Individual'
  | 'Post-Partido'
  | 'Rival'
  | 'Microciclo / Sesión'
  | 'ABP / Balón Parado'
  | 'Dirección de Partido';

export type DTPriority = 'Alta' | 'Normal' | 'Seguimiento';
export type DTVisibility = 'Privada DT' | 'Cuerpo Técnico' | 'Institucional';
export type DTMatchDayTag = 'MD-5' | 'MD-4' | 'MD-3' | 'MD-2' | 'MD-1' | 'MD' | 'MD+1' | 'General';

export const DT_NOTE_CATEGORIES: DTCategory[] = [
  'Táctica',
  'Plantel',
  'Observación Individual',
  'Post-Partido',
  'Rival',
  'Microciclo / Sesión',
  'ABP / Balón Parado',
  'Dirección de Partido',
];

export const DT_DEFAULT_TAGS: string[] = [
  '#PresiónAlta',
  '#SalidaLimpia',
  '#Transición',
  '#ABP',
  '#BloqueMedio',
  '#TercerHombre',
  '#Vigilancias',
  '#Sub20',
  '#Físico',
  '#Mentalidad',
];

export const DT_TACTICAL_SYSTEMS: string[] = [
  '4-3-3',
  '4-2-3-1',
  '3-5-2',
  '4-4-2 Rombo',
  '3-4-2-1',
  '4-1-4-1',
  '5-3-2',
  'Mixto / Situacional',
];

export const DT_MD_TAGS: DTMatchDayTag[] = [
  'General',
  'MD-5',
  'MD-4',
  'MD-3',
  'MD-2',
  'MD-1',
  'MD',
  'MD+1',
];

export interface DTPitchMarker {
  id: string;
  x: number; // 0..100
  y: number; // 0..100
  kind: 'home' | 'away' | 'ball' | 'zone';
  label: string;
}

export interface DTChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface DTNoteEntry {
  id: string;
  title: string;
  category: DTCategory;
  body: string;
  conclusion: string;
  priority: DTPriority;
  visibility: DTVisibility;
  mdTag: DTMatchDayTag;
  tacticalSystem: string;
  sportId?: string;
  categoryId?: string;
  categoryName?: string;
  playerId?: string;
  playerName?: string;
  rivalName?: string;
  tags: string[];
  checklist: DTChecklistItem[];
  pitchMarkers: DTPitchMarker[];
  pinned: boolean;
  favorite: boolean;
  archived: boolean;
  syncedModuleItemId?: string;
  authorName: string;
  dateISO: string;
  updatedAtISO: string;
}

export type PlayerObsStatus = 'Óptimo' | 'Atención' | 'Plan Individual' | 'Aprobado';

export interface DTPlayerObservation {
  id: string;
  playerName: string;
  position: string;
  categoryId?: string;
  categoryName: string;
  status: PlayerObsStatus;
  readinessScore: number; // 1..10
  tacticalScore: number; // 1..10
  attitudeScore: number; // 1..10
  strengths: string;
  improvementFocus: string;
  nextTalkTopic: string;
  targetDateISO: string;
  updatedAtISO: string;
}

export interface DTMatchReview {
  id: string;
  title: string;
  rival: string;
  dateISO: string;
  scoreline: string;
  systemUsed: string;
  mdContext: string;
  categoryName: string;
  workedWell: string;
  toCorrect: string;
  nextMicrocycleAdjustment: string;
  phaseRatings: {
    offensive: number;
    defTransition: number;
    defensive: number;
    setPieces: number;
  };
  keyTakeaway: string;
  updatedAtISO: string;
}

export type DTTaskStatus = 'Pendiente' | 'En Curso' | 'Resuelto';

export interface DTTaskItem {
  id: string;
  title: string;
  assigneeRole: string;
  dueDateISO: string;
  mdTag: DTMatchDayTag;
  priority: DTPriority;
  status: DTTaskStatus;
  linkedNoteId?: string;
  linkedNoteTitle?: string;
  notes?: string;
  createdAtISO: string;
}

export interface DTNotebookStoreState {
  entries: DTNoteEntry[];
  playerObservations: DTPlayerObservation[];
  matchReviews: DTMatchReview[];
  tasks: DTTaskItem[];
  migratedLegacyItemIds: string[];
}

// ============================================================================
// CENTRO METODOLÓGICO DT TYPES
// ============================================================================

export interface DTGameModelPhase {
  id: string;
  phase: string;
  code: string;
  objective: string;
  principles: string;
  subPrinciples: string;
  zones: {
    startZone: string;
    creationZone: string;
    finishingZone: string;
  };
  coachingCues: string[];
  kpi: string;
  baseStructure: string;
  linkedExerciseKeywords: string;
}

export interface DTMethodDNA {
  clubManifesto: string;
  preferredSystems: string[];
  blockHeight: number; // 0-100
  possessionTempo: number; // 0-100
  counterPressing: number; // 0-100
  widthVsInterior: number; // 0-100
  setPieceFocus: number; // 0-100
}

export interface DTCurriculumStage {
  id: string;
  categoryId?: string;
  stageName: string;
  ageRange: string;
  weeklyHours: number;
  monthlyFocus: string;
  alignmentPct: number;
  technicalPillar: string;
  tacticalPillar: string;
  physicalPillar: string;
  psychoSocialPillar: string;
  evaluationCriteria: string;
}

export interface DTMicrocycleDayPattern {
  id: string;
  mdTag: Exclude<DTMatchDayTag, 'General'>;
  dayLabel: string;
  dominantObjective: string;
  tacticalFocus: string;
  physicalLoadZone: string;
  durationMin: number;
  targetRpe: number;
  keyTaskFormats: string;
  coachingRule: string;
}

export type DTMethodDocStatus = 'Oficial Vigente' | 'En Revisión' | 'Borrador';

export interface DTMethodDocument {
  id: string;
  title: string;
  area: string;
  targetCategories: string;
  status: DTMethodDocStatus;
  owner: string;
  summary: string;
  rules: string[];
  updatedAtISO: string;
}

export interface DTMethodVersion {
  id: string;
  version: string;
  publishedBy: string;
  publishedAtISO: string;
  summary: string;
  phasesCount: number;
  stagesCount: number;
}

export interface DTMethodologyStoreState {
  currentVersion: string;
  dna: DTMethodDNA;
  phases: DTGameModelPhase[];
  curriculum: DTCurriculumStage[];
  microcycleTemplate: DTMicrocycleDayPattern[];
  documents: DTMethodDocument[];
  versionHistory: DTMethodVersion[];
}

// ============================================================================
// FORMATION PRESETS FOR MINI PITCH SKETCHPAD
// ============================================================================

export function buildPitchPreset(system: string): DTPitchMarker[] {
  if (system === '4-2-3-1') {
    return [
      { id: 'mk_gk', x: 8, y: 50, kind: 'home', label: '1' },
      { id: 'mk_lb', x: 24, y: 16, kind: 'home', label: '3' },
      { id: 'mk_lcb', x: 22, y: 38, kind: 'home', label: '6' },
      { id: 'mk_rcb', x: 22, y: 62, kind: 'home', label: '2' },
      { id: 'mk_rb', x: 24, y: 84, kind: 'home', label: '4' },
      { id: 'mk_cdm1', x: 42, y: 38, kind: 'home', label: '5' },
      { id: 'mk_cdm2', x: 42, y: 62, kind: 'home', label: '8' },
      { id: 'mk_lw', x: 64, y: 18, kind: 'home', label: '11' },
      { id: 'mk_cam', x: 62, y: 50, kind: 'home', label: '10' },
      { id: 'mk_rw', x: 64, y: 82, kind: 'home', label: '7' },
      { id: 'mk_st', x: 80, y: 50, kind: 'home', label: '9' },
      { id: 'mk_ball', x: 46, y: 49, kind: 'ball', label: 'Balón' },
    ];
  }
  if (system === '3-5-2') {
    return [
      { id: 'mk_gk', x: 8, y: 50, kind: 'home', label: '1' },
      { id: 'mk_cb1', x: 22, y: 26, kind: 'home', label: '6' },
      { id: 'mk_cb2', x: 20, y: 50, kind: 'home', label: '2' },
      { id: 'mk_cb3', x: 22, y: 74, kind: 'home', label: '4' },
      { id: 'mk_lwb', x: 48, y: 12, kind: 'home', label: '3' },
      { id: 'mk_cm1', x: 45, y: 36, kind: 'home', label: '8' },
      { id: 'mk_cdm', x: 38, y: 50, kind: 'home', label: '5' },
      { id: 'mk_cm2', x: 45, y: 64, kind: 'home', label: '10' },
      { id: 'mk_rwb', x: 48, y: 88, kind: 'home', label: '7' },
      { id: 'mk_st1', x: 76, y: 38, kind: 'home', label: '9' },
      { id: 'mk_st2', x: 76, y: 62, kind: 'home', label: '11' },
    ];
  }
  // Default 4-3-3
  return [
    { id: 'mk_gk', x: 8, y: 50, kind: 'home', label: '1' },
    { id: 'mk_lb', x: 24, y: 16, kind: 'home', label: '3' },
    { id: 'mk_lcb', x: 22, y: 38, kind: 'home', label: '6' },
    { id: 'mk_rcb', x: 22, y: 62, kind: 'home', label: '2' },
    { id: 'mk_rb', x: 24, y: 84, kind: 'home', label: '4' },
    { id: 'mk_cdm', x: 40, y: 50, kind: 'home', label: '5' },
    { id: 'mk_lcm', x: 52, y: 32, kind: 'home', label: '8' },
    { id: 'mk_rcm', x: 52, y: 68, kind: 'home', label: '10' },
    { id: 'mk_lw', x: 72, y: 18, kind: 'home', label: '11' },
    { id: 'mk_st', x: 79, y: 50, kind: 'home', label: '9' },
    { id: 'mk_rw', x: 72, y: 82, kind: 'home', label: '7' },
    { id: 'mk_ball', x: 52, y: 34, kind: 'ball', label: 'Balón' },
  ];
}

// ============================================================================
// SEEDS & LEGACY MIGRATION
// ============================================================================

function todayISO(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export function buildSeedCuadernoDTStore(
  _institutionId: string,
  legacyModuleItems: ModuleItem[] = []
): DTNotebookStoreState {
  const nowISO = new Date().toISOString();
  const migratedIds: string[] = [];
  const legacyEntries: DTNoteEntry[] = legacyModuleItems
    .filter((m) => m.moduleId === 'cuaderno_dt' && !m.deleted)
    .map((m) => {
      migratedIds.push(m.id);
      const rawCat = (m.category || 'Táctica') as DTCategory;
      const validCat = DT_NOTE_CATEGORIES.includes(rawCat) ? rawCat : 'Táctica';
      const cleanedTitle = m.title.replace(/^\[[^\]]+\]\s*/, '').trim() || m.title;
      return {
        id: `dt_legacy_${m.id}`,
        title: cleanedTitle,
        category: validCat,
        body: m.subtitle || '',
        conclusion: '',
        priority: 'Normal',
        visibility: 'Cuerpo Técnico',
        mdTag: 'General',
        tacticalSystem: '4-3-3',
        tags: m.metricValue && m.metricValue.startsWith('#') ? [m.metricValue] : ['#DT'],
        checklist: [],
        pitchMarkers: [],
        pinned: false,
        favorite: false,
        archived: false,
        syncedModuleItemId: m.id,
        authorName: m.createdBy || 'Cuerpo Técnico',
        dateISO: (m.dateStr || m.createdAt || nowISO).slice(0, 10),
        updatedAtISO: m.updatedAt || nowISO,
      };
    });

  return {
    entries: legacyEntries,
    playerObservations: [],
    matchReviews: [],
    tasks: [],
    migratedLegacyItemIds: migratedIds,
  };
}

export function buildSeedCentroMetodologicoStore(
  _institutionId: string,
  _institutionName: string,
  _categories: CategoryDivisionRecord[] = []
): DTMethodologyStoreState {
  return {
    currentVersion: 'v1.0',
    dna: {
      clubManifesto: '',
      preferredSystems: [],
      blockHeight: 0,
      possessionTempo: 0,
      counterPressing: 0,
      widthVsInterior: 0,
      setPieceFocus: 0,
    },
    phases: [],
    curriculum: [],
    microcycleTemplate: [],
    documents: [],
    versionHistory: [],
  };
}

// ============================================================================
// EXPORTERS (CSV + PDF)
// ============================================================================

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function exportCuadernoCSV(institutionName: string, store: DTNotebookStoreState): void {
  const header = [
    'Fecha',
    'Categoría',
    'Título',
    'Prioridad',
    'Contexto MD',
    'Sistema',
    'División',
    'Jugador/Rival',
    'Tags',
    'Contenido',
    'Conclusión',
  ];
  const esc = (v: string) => `"${(v || '').replace(/"/g, '""').replace(/\r?\n/g, ' ')}"`;
  const rows = store.entries.map((e) => [
    e.dateISO,
    e.category,
    e.title,
    e.priority,
    e.mdTag,
    e.tacticalSystem,
    e.categoryName || '',
    e.playerName || e.rivalName || '',
    e.tags.join(' '),
    e.body,
    e.conclusion,
  ]);
  const csv = '\uFEFF' + [header, ...rows].map((r) => r.map(esc).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const slug = institutionName.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  triggerDownload(blob, `cuaderno_dt_${slug}_${todayISO()}.csv`);
}

export function exportCuadernoPDF(institutionName: string, store: DTNotebookStoreState): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  doc.setFillColor(12, 16, 24);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.text(`Cuaderno Técnico del DT · ${institutionName}`, 14, 13);
  doc.setFontSize(9);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `Generado el ${todayISO()} · ${store.entries.length} notas · ${store.playerObservations.length} seguimientos · ${store.tasks.length} tareas`,
    14,
    21
  );

  autoTable(doc, {
    startY: 34,
    head: [['Fecha', 'Categoría', 'Título & Conclusión', 'MD / Sistema', 'Prioridad']],
    body: store.entries
      .filter((e) => !e.archived)
      .slice(0, 35)
      .map((e) => [
        e.dateISO,
        e.category,
        `${e.title}\n${e.conclusion || e.body.slice(0, 140)}`,
        `${e.mdTag} · ${e.tacticalSystem}`,
        e.priority,
      ]),
    styles: { fontSize: 8, cellPadding: 2.5 },
    headStyles: { fillColor: [255, 41, 75] },
  });

  if (store.playerObservations.length > 0) {
    const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 140;
    autoTable(doc, {
      startY: finalY + 8,
      head: [['Jugador / Puesto', 'Categoría', 'Estado', 'Foco de Mejora / Próxima Charla']],
      body: store.playerObservations.map((p) => [
        `${p.playerName} (${p.position})`,
        p.categoryName,
        `${p.status} (${p.readinessScore}/${p.tacticalScore}/${p.attitudeScore})`,
        `${p.improvementFocus} · Charla: ${p.nextTalkTopic}`,
      ]),
      styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [15, 23, 42] },
    });
  }

  const slug = institutionName.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  doc.save(`cuaderno_dt_${slug}_${todayISO()}.pdf`);
}

export function exportMetodologiaPDF(
  institutionName: string,
  store: DTMethodologyStoreState
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  doc.setFillColor(12, 16, 24);
  doc.rect(0, 0, 210, 30, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.text(`Manual Metodológico Oficial (${store.currentVersion}) · ${institutionName}`, 14, 13);
  doc.setFontSize(9);
  doc.setTextColor(203, 213, 225);
  doc.text(`Sistemas preferentes: ${store.dna.preferredSystems.join(' / ')} · Actualizado ${todayISO()}`, 14, 21);

  doc.setTextColor(30, 41, 59);
  doc.setFontSize(9.5);
  const splitManifesto = doc.splitTextToSize(`Manifiesto: ${store.dna.clubManifesto}`, 182);
  doc.text(splitManifesto, 14, 38);

  autoTable(doc, {
    startY: 38 + splitManifesto.length * 4.5 + 4,
    head: [['Fase del Juego', 'Objetivo Rector', 'Principios y Zonas', 'KPI Objetivo']],
    body: store.phases.map((ph) => [
      `${ph.phase}\n(${ph.baseStructure})`,
      ph.objective,
      `${ph.principles}\nConsignas: ${ph.coachingCues.slice(0, 3).join(' · ')}`,
      ph.kpi,
    ]),
    styles: { fontSize: 8, cellPadding: 2.5 },
    headStyles: { fillColor: [255, 41, 75] },
  });

  const yAfterPhases = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 140;
  autoTable(doc, {
    startY: yAfterPhases + 8,
    head: [['Etapa / Categoría', 'Foco Mensual', 'Pilar Técnico & Táctico', 'Pilar Físico & Actitudinal']],
    body: store.curriculum.map((st) => [
      `${st.stageName}\n${st.ageRange} (${st.weeklyHours}h/sem)`,
      st.monthlyFocus,
      `Téc: ${st.technicalPillar}\nTác: ${st.tacticalPillar}`,
      `Fís: ${st.physicalPillar}\nPsic: ${st.psychoSocialPillar}`,
    ]),
    styles: { fontSize: 7.5, cellPadding: 2.2 },
    headStyles: { fillColor: [15, 23, 42] },
  });

  const yAfterCurr = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 220;
  autoTable(doc, {
    startY: yAfterCurr + 8,
    head: [['Día MD', 'Objetivo Dominante', 'Zona Carga & Duración', 'Formato Tareas']],
    body: store.microcycleTemplate.map((md) => [
      `${md.mdTag}\n${md.dayLabel}`,
      `${md.dominantObjective}\n(${md.tacticalFocus})`,
      `${md.physicalLoadZone}\n${md.durationMin} min · RPE ${md.targetRpe}`,
      md.keyTaskFormats,
    ]),
    styles: { fontSize: 7.5, cellPadding: 2.2 },
    headStyles: { fillColor: [16, 185, 129] },
  });

  const slug = institutionName.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  doc.save(`manual_metodologico_${slug}_${store.currentVersion}.pdf`);
}
