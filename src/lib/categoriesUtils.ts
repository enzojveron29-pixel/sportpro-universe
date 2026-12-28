import { ModuleItem } from '../types/sportpro';

export type DisciplineModality =
  | 'Competitivo'
  | 'Formativo'
  | 'Alto Rendimiento'
  | 'Recreativo / Salud';

export type DisciplineFieldSchemaMode =
  | 'age_years'   // Deportes por año/edad (Fútbol, Básquet, Hockey, Rugby)
  | 'divisions'   // Divisiones o categorías técnicas/peso (Boxeo, Artes Marciales, Halterofilia)
  | 'levels'      // Niveles o grupos (Natación, Tenis, Gimnasio, Funcional)
  | 'open';       // Libre / Combinado

export type CategoryLevel =
  | 'Inicial / Escuelita'
  | 'Formativo'
  | 'Competitivo'
  | 'Alto Rendimiento'
  | 'Libre / Fitness';

export type CategoryStatus = 'Abierta' | 'Cupo Completo' | 'En Pretemporada' | 'Cerrada';
export type CategoryArchiveStatus = 'active' | 'archived';

export type WeekDayShort = 'Lun' | 'Mar' | 'Mié' | 'Jue' | 'Vie' | 'Sáb' | 'Dom';

export const WEEK_DAYS_SHORT: WeekDayShort[] = [
  'Lun',
  'Mar',
  'Mié',
  'Jue',
  'Vie',
  'Sáb',
  'Dom',
];

export const DISCIPLINE_MODALITIES: DisciplineModality[] = [
  'Competitivo',
  'Formativo',
  'Alto Rendimiento',
  'Recreativo / Salud',
];

export const DISCIPLINE_FIELD_MODES: Array<{ value: DisciplineFieldSchemaMode; label: string; hint: string }> = [
  { value: 'age_years', label: 'Años / Edades (2018, Sub-17, Primera)', hint: 'Ideal para fútbol, básquet, hockey, rugby y juveniles.' },
  { value: 'levels', label: 'Niveles / Grupos (Inicial, Avanzado, Turma)', hint: 'Ideal para natación, tenis, gimnasio o funcional.' },
  { value: 'divisions', label: 'Divisiones / Modalidades (Peso, Cinturón, Rama)', hint: 'Ideal para combate, pesas, atletismo o patín.' },
  { value: 'open', label: 'Abierto / Personalizado', hint: 'Muestra todos los campos adaptables sin restricciones.' },
];

export const CATEGORY_LEVELS: CategoryLevel[] = [
  'Inicial / Escuelita',
  'Formativo',
  'Competitivo',
  'Alto Rendimiento',
  'Libre / Fitness',
];

export const CATEGORY_STATUSES: CategoryStatus[] = [
  'Abierta',
  'Cupo Completo',
  'En Pretemporada',
  'Cerrada',
];

export const CATEGORY_COLOR_SWATCHES: string[] = [
  '#C83246',
  '#3B7DDD',
  '#2E8B6D',
  '#C68A32',
  '#735EC2',
  '#B54B74',
  '#2B8499',
  '#C96846',
  '#6E5DC6',
  '#4E8E5D',
];

export interface DisciplineRecord {
  id: string;
  institutionId?: string;
  name: string;
  code: string;
  coordinator: string;
  modality: DisciplineModality;
  fieldSchemaMode?: DisciplineFieldSchemaMode;
  mainVenue: string;
  defaultMonthlyFeeARS: number;
  active: boolean;
  color?: string;
  imageUrl?: string;
  isFavorite?: boolean;
  description: string;
  createdAtISO: string;
  updatedAtISO?: string;
}

export interface WaitlistApplicant {
  id: string;
  fullName: string;
  phone: string;
  age: number;
  requestedAtISO: string;
}

export interface CategoryGroup {
  id: string;
  name: string;
  level?: string;
  schedule?: string;
  coach?: string;
  maxAthletes?: number;
  notes?: string;
  color?: string;
}

export interface CategoryHistoryEntry {
  id: string;
  action: 'creada' | 'editada' | 'duplicada' | 'archivada' | 'reactivada' | 'reasignada' | 'areas_actualizadas' | 'grupo_actualizado';
  actor: string;
  summary: string;
  createdAtISO: string;
}

export type CategoryStaffRole =
  | 'Profesor'
  | 'Director Técnico'
  | 'Ayudante Técnico'
  | 'Preparador Físico'
  | 'Auxiliar'
  | 'Kinesiólogo'
  | 'Médico'
  | 'Nutricionista'
  | 'Psicólogo Deportivo'
  | 'Entrenador de Arqueros'
  | 'Analista de Video'
  | 'Coordinador'
  | 'Utilero'
  | (string & {});

export const CATEGORY_STAFF_ROLES: string[] = [
  'Profesor',
  'Director Técnico',
  'Ayudante Técnico',
  'Preparador Físico',
  'Auxiliar',
  'Kinesiólogo',
  'Médico',
  'Nutricionista',
  'Psicólogo Deportivo',
  'Entrenador de Arqueros',
  'Analista de Video',
  'Coordinador',
  'Utilero',
];

export interface CategoryStaffAssignment {
  id: string;
  personId?: string;
  fullName: string;
  role: string;
  isPrimary?: boolean;
  phone?: string;
  notes?: string;
}

export interface CategoryDivisionRecord {
  id: string;
  institutionId?: string;
  disciplineId: string;
  name: string;
  code: string;
  birthYear?: string;
  division?: string;
  ageRangeLabel?: string;
  teamGroup?: string;
  level: CategoryLevel;
  gender: 'Masculino' | 'Femenino' | 'Mixto';
  minAge: number;
  maxAge: number;
  headCoach: string;
  fitnessCoach: string;
  assistantCoach?: string;
  staffAssignmentMode?: 'single' | 'team';
  technicalStaff?: CategoryStaffAssignment[];
  venue: string;
  days: WeekDayShort[];
  timeRange: string;
  capacity: number;
  enrolledOffset: number;
  monthlyFeeARS: number;
  status: CategoryStatus;
  archiveStatus?: CategoryArchiveStatus;
  archivedAtISO?: string;
  color?: string;
  imageUrl?: string;
  description?: string;
  objectives: string;
  groups?: CategoryGroup[];
  enabledAreaIds?: string[];
  isFavorite?: boolean;
  history?: CategoryHistoryEntry[];
  waitlist: WaitlistApplicant[];
  createdAtISO?: string;
  updatedAtISO: string;
}

export interface TrainingSubareaRecord {
  id: string;
  areaId: string;
  name: string;
  code?: string;
  description?: string;
  color?: string;
  isCustom?: boolean;
  order: number;
}

export interface TrainingAreaRecord {
  id: string;
  institutionId: string;
  sportId?: string | null;       // null = disponible para todas las disciplinas de la institución
  categoryId?: string | null;    // null = disponible para todas las categorías de la disciplina
  name: string;
  code: string;
  iconKey?: string;
  color: string;
  description: string;
  isDefault: boolean;
  order: number;
  subareas: TrainingSubareaRecord[];
  active: boolean;
  createdAtISO?: string;
  updatedAtISO?: string;
}

export interface CategoryAreaBinding {
  sportId: string;
  categoryId: string;
  areaId?: string;
  subareaId?: string;
}

export interface PromotionHistoryEntry {
  id: string;
  fromCategory: string;
  toCategory: string;
  count: number;
  names: string[];
  actor: string;
  createdAtISO: string;
}

export interface CategoriesStoreState {
  disciplines: DisciplineRecord[];
  categories: CategoryDivisionRecord[];
  promotions: PromotionHistoryEntry[];
  areas?: TrainingAreaRecord[];
}

export interface CategoryComputedMetrics {
  categoryId: string;
  athletesCount: number;
  exercisesCount: number;
  workoutsCount: number;
  plansCount: number;
  plannedSessionsCount: number;
  executedWorkoutsCount: number;
  areasCount: number;
  recentUpdatedAtISO?: string;
}

export interface ReconciliationItem {
  entityType: 'exercise' | 'workout' | 'plan';
  entityId: string;
  entityTitle: string;
  legacySportLabel?: string;
  legacyCategoryLabel?: string;
  suggestedSportId?: string;
  suggestedCategoryId?: string;
}

export function inferFieldSchemaMode(disciplineName: string): DisciplineFieldSchemaMode {
  const lower = (disciplineName || '').toLowerCase();
  if (
    lower.includes('fútbol') ||
    lower.includes('futbol') ||
    lower.includes('básquet') ||
    lower.includes('basquet') ||
    lower.includes('hockey') ||
    lower.includes('rugby') ||
    lower.includes('handball') ||
    lower.includes('vóley') ||
    lower.includes('voley')
  ) {
    return 'age_years';
  }
  if (
    lower.includes('natación') ||
    lower.includes('natacion') ||
    lower.includes('tenis') ||
    lower.includes('pádel') ||
    lower.includes('padel') ||
    lower.includes('gym') ||
    lower.includes('fuerza') ||
    lower.includes('funcional') ||
    lower.includes('hiit')
  ) {
    return 'levels';
  }
  if (
    lower.includes('box') ||
    lower.includes('artes') ||
    lower.includes('judo') ||
    lower.includes('atlet') ||
    lower.includes('pesas') ||
    lower.includes('gimnasia')
  ) {
    return 'divisions';
  }
  return 'open';
}

export function getEffectiveArchiveStatus(cat: Partial<CategoryDivisionRecord>): CategoryArchiveStatus {
  if (cat.archiveStatus === 'archived') return 'archived';
  return 'active';
}

const PLACEHOLDER_STAFF_VALUES = new Set(['a designar', 'pf institucional', 'cuerpo técnico', 'cuerpo tecnico', 'sin asignar', '']);

function isRealStaffName(value?: string): boolean {
  const clean = (value || '').trim().toLowerCase();
  return clean.length > 0 && !PLACEHOLDER_STAFF_VALUES.has(clean);
}

export function getCategoryTechnicalStaff(
  cat?: Partial<CategoryDivisionRecord> | null
): CategoryStaffAssignment[] {
  if (!cat) return [];
  if (Array.isArray(cat.technicalStaff) && cat.technicalStaff.length > 0) {
    const cleaned = cat.technicalStaff
      .filter((m) => m && (m.fullName || '').trim().length > 0)
      .map((m, idx) => ({
        ...m,
        id: m.id || `staff_${idx}`,
        fullName: m.fullName.trim(),
        role: (m.role || 'Profesor').trim(),
      }));
    if (cleaned.length > 0) return cleaned;
  }

  const out: CategoryStaffAssignment[] = [];
  if (isRealStaffName(cat.headCoach)) {
    out.push({
      id: 'legacy_head',
      fullName: cat.headCoach!.trim(),
      role: cat.staffAssignmentMode === 'single' ? 'Profesor' : 'Director Técnico',
      isPrimary: true,
    });
  }
  if (isRealStaffName(cat.fitnessCoach)) {
    out.push({
      id: 'legacy_pf',
      fullName: cat.fitnessCoach!.trim(),
      role: 'Preparador Físico',
    });
  }
  if (isRealStaffName(cat.assistantCoach)) {
    out.push({
      id: 'legacy_at',
      fullName: cat.assistantCoach!.trim(),
      role: 'Ayudante Técnico',
    });
  }
  return out;
}

export function deriveLegacyCoachFields(
  staff: CategoryStaffAssignment[],
  fallbackHead?: string,
  fallbackPf?: string
): {
  headCoach: string;
  fitnessCoach: string;
  assistantCoach?: string;
} {
  const valid = staff.filter((s) => (s.fullName || '').trim().length > 0);
  const primary =
    valid.find((s) => s.isPrimary) ||
    valid.find((s) => /profesor|director\s*t[eé]cnico|entrenador|coordinador/i.test(s.role)) ||
    valid[0];
  const pf = valid.find(
    (s) => s !== primary && /preparador\s*f[ií]sico|f[ií]sico|\bpf\b/i.test(s.role)
  );
  const assistant = valid.find(
    (s) => s !== primary && s !== pf && /ayudante|asistente|auxiliar/i.test(s.role)
  );

  return {
    headCoach: primary?.fullName.trim() || fallbackHead?.trim() || 'A designar',
    fitnessCoach: pf?.fullName.trim() || fallbackPf?.trim() || 'A designar',
    assistantCoach: assistant?.fullName.trim() || undefined,
  };
}

export function formatCategoryStaffSummary(
  cat?: Partial<CategoryDivisionRecord> | null
): string {
  const staff = getCategoryTechnicalStaff(cat);
  if (staff.length === 0) {
    return (cat?.headCoach || '').trim() || 'A designar';
  }
  if (staff.length === 1) {
    return `${staff[0].fullName} (${staff[0].role})`;
  }
  const primary = staff.find((s) => s.isPrimary) || staff[0];
  const rest = staff.filter((s) => s !== primary);
  if (rest.length === 1) {
    return `${primary.fullName} (${primary.role}) · ${rest[0].fullName} (${rest[0].role})`;
  }
  return `${primary.fullName} (${primary.role}) · +${rest.length} cuerpo técnico`;
}

export function formatCategoryStaffFullText(
  cat?: Partial<CategoryDivisionRecord> | null
): string {
  const staff = getCategoryTechnicalStaff(cat);
  if (staff.length === 0) {
    return [cat?.headCoach, cat?.fitnessCoach, cat?.assistantCoach].filter(Boolean).join(' · ');
  }
  return staff.map((s) => `${s.fullName} (${s.role})`).join(' · ');
}

export function parseTechnicalStaffText(raw: string): CategoryStaffAssignment[] {
  if (!raw || !raw.trim()) return [];
  return raw
    .split(/[;\n|]+/)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk, idx) => {
      const parenMatch = chunk.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
      const colonMatch = !parenMatch ? chunk.match(/^([^:]+):\s*(.+)$/) : null;
      if (parenMatch) {
        return {
          id: `imp_staff_${idx}_${Date.now()}`,
          fullName: parenMatch[1].trim(),
          role: parenMatch[2].trim(),
          isPrimary: idx === 0,
        };
      }
      if (colonMatch) {
        return {
          id: `imp_staff_${idx}_${Date.now()}`,
          role: colonMatch[1].trim(),
          fullName: colonMatch[2].trim(),
          isPrimary: idx === 0,
        };
      }
      return {
        id: `imp_staff_${idx}_${Date.now()}`,
        fullName: chunk,
        role: idx === 0 ? 'Profesor' : 'Ayudante Técnico',
        isPrimary: idx === 0,
      };
    });
}

export function resolveCanonicalCategoryName(
  categoryId: string | undefined,
  fallbackName: string | undefined,
  categories: CategoryDivisionRecord[]
): { name: string; isArchived: boolean; color?: string; category?: CategoryDivisionRecord } {
  if (categoryId) {
    const found = categories.find((c) => c.id === categoryId);
    if (found) {
      return {
        name: found.name,
        isArchived: getEffectiveArchiveStatus(found) === 'archived',
        color: found.color,
        category: found,
      };
    }
  }
  return {
    name: fallbackName || 'Sin categoría asignada',
    isArchived: false,
  };
}

export function buildDefaultTrainingAreasForInstitution(
  institutionId: string,
  disciplines: DisciplineRecord[]
): TrainingAreaRecord[] {
  const nowISO = '2026-12-01T10:00:00.000Z';
  const baseGlobalAreas: TrainingAreaRecord[] = [
    {
      id: `${institutionId}_area_pf`,
      institutionId,
      sportId: null,
      categoryId: null,
      name: 'Preparación Física',
      code: 'PF',
      iconKey: 'dumbbell',
      color: '#C83246',
      description: 'Fuerza, potencia, velocidad, resistencia y acondicionamiento físico específico.',
      isDefault: true,
      order: 1,
      active: true,
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
      subareas: [
        { id: 'sub_pf_fuerza', areaId: `${institutionId}_area_pf`, name: 'Fuerza & Potencia', code: 'FZA', color: '#C94040', order: 1 },
        { id: 'sub_pf_velocidad', areaId: `${institutionId}_area_pf`, name: 'Velocidad & Aceleración', code: 'VEL', color: '#C96846', order: 2 },
        { id: 'sub_pf_resistencia', areaId: `${institutionId}_area_pf`, name: 'Resistencia & Metabólico', code: 'RES', color: '#3B7DDD', order: 3 },
        { id: 'sub_pf_core', areaId: `${institutionId}_area_pf`, name: 'Core & Estabilidad', code: 'CORE', color: '#735EC2', order: 4 },
      ],
    },
    {
      id: `${institutionId}_area_tec`,
      institutionId,
      sportId: null,
      categoryId: null,
      name: 'Técnica',
      code: 'TEC',
      iconKey: 'target',
      color: '#3B7DDD',
      description: 'Desarrollo técnico individual, gestos motores específicos y precisión bajo fatiga.',
      isDefault: true,
      order: 2,
      active: true,
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
      subareas: [
        { id: 'sub_tec_ind', areaId: `${institutionId}_area_tec`, name: 'Técnica Individual', code: 'TEC-I', color: '#3B7DDD', order: 1 },
        { id: 'sub_tec_coord', areaId: `${institutionId}_area_tec`, name: 'Coordinación Motora', code: 'COORD', color: '#2B8499', order: 2 },
      ],
    },
    {
      id: `${institutionId}_area_tac`,
      institutionId,
      sportId: null,
      categoryId: null,
      name: 'Táctica',
      code: 'TAC',
      iconKey: 'compass',
      color: '#735EC2',
      description: 'Principios de juego, estructura colectiva, transiciones y situaciones competitivas.',
      isDefault: true,
      order: 3,
      active: true,
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
      subareas: [
        { id: 'sub_tac_col', areaId: `${institutionId}_area_tac`, name: 'Táctica Colectiva', code: 'TAC-C', color: '#735EC2', order: 1 },
        { id: 'sub_tac_trans', areaId: `${institutionId}_area_tac`, name: 'Transiciones & Presión', code: 'TRN', color: '#735EC2', order: 2 },
        { id: 'sub_tac_abp', areaId: `${institutionId}_area_tac`, name: 'Pelota Parada / Estrategia Fija', code: 'ABP', color: '#6E5DC6', order: 3 },
      ],
    },
    {
      id: `${institutionId}_area_mov`,
      institutionId,
      sportId: null,
      categoryId: null,
      name: 'Movilidad / Flexibilidad',
      code: 'MOV',
      iconKey: 'activity',
      color: '#2B8499',
      description: 'Rangos articulares, activación neuromuscular y control de movilidad funcional.',
      isDefault: true,
      order: 4,
      active: true,
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
      subareas: [
        { id: 'sub_mov_act', areaId: `${institutionId}_area_mov`, name: 'Activación Articular', code: 'ACT', color: '#2B8499', order: 1 },
        { id: 'sub_mov_flex', areaId: `${institutionId}_area_mov`, name: 'Flexibilidad Asistida', code: 'FLX', color: '#2B8499', order: 2 },
      ],
    },
    {
      id: `${institutionId}_area_prev`,
      institutionId,
      sportId: null,
      categoryId: null,
      name: 'Prevención de Lesiones',
      code: 'PREV',
      iconKey: 'shield',
      color: '#2E8B6D',
      description: 'Protocolos excéntricos, control de asimetrías, estabilidad articular y retorno seguro.',
      isDefault: true,
      order: 5,
      active: true,
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
      subareas: [
        { id: 'sub_prev_lca', areaId: `${institutionId}_area_prev`, name: 'Rodilla / LCA & Tobillo', code: 'LCA', color: '#2E8B6D', order: 1 },
        { id: 'sub_prev_isq', areaId: `${institutionId}_area_prev`, name: 'Cadena Posterior & Aductores', code: 'POST', color: '#2E8B6D', order: 2 },
      ],
    },
    {
      id: `${institutionId}_area_rec`,
      institutionId,
      sportId: null,
      categoryId: null,
      name: 'Recuperación',
      code: 'REC',
      iconKey: 'heart',
      color: '#2B8499',
      description: 'Descarga miofascial, sesiones regenerativas Zona 1 y protocolos post-partido.',
      isDefault: true,
      order: 6,
      active: true,
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
      subareas: [
        { id: 'sub_rec_regen', areaId: `${institutionId}_area_rec`, name: 'Regenerativo Post-Competencia', code: 'REG', color: '#2B8499', order: 1 },
        { id: 'sub_rec_mio', areaId: `${institutionId}_area_rec`, name: 'Descarga & Respiración', code: 'MIO', color: '#2dd4bf', order: 2 },
      ],
    },
    {
      id: `${institutionId}_area_eval`,
      institutionId,
      sportId: null,
      categoryId: null,
      name: 'Evaluación / Tests',
      code: 'EVAL',
      iconKey: 'clipboard',
      color: '#C68A32',
      description: 'Tests físicos, saltos CMJ, velocidad lineal, antropometría y mediciones VBT.',
      isDefault: true,
      order: 7,
      active: true,
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
      subareas: [
        { id: 'sub_eval_fis', areaId: `${institutionId}_area_eval`, name: 'Batería Física & Fuerza', code: 'TEST', color: '#C68A32', order: 1 },
        { id: 'sub_eval_fms', areaId: `${institutionId}_area_eval`, name: 'Screening & Asimetrías', code: 'FMS', color: '#C68A32', order: 2 },
      ],
    },
    {
      id: `${institutionId}_area_vid`,
      institutionId,
      sportId: null,
      categoryId: null,
      name: 'Video / Análisis',
      code: 'VID',
      iconKey: 'video',
      color: '#B54B74',
      description: 'Análisis táctico en video, feedback individual del gesto y revisión de partidos.',
      isDefault: true,
      order: 8,
      active: true,
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
      subareas: [
        { id: 'sub_vid_tac', areaId: `${institutionId}_area_vid`, name: 'Video Táctico de Equipo', code: 'V-TAC', color: '#B54B74', order: 1 },
        { id: 'sub_vid_bio', areaId: `${institutionId}_area_vid`, name: 'Análisis Biomecánico', code: 'V-BIO', color: '#f472b6', order: 2 },
      ],
    },
  ];

  const sportSpecific: TrainingAreaRecord[] = [];
  disciplines.forEach((disc) => {
    const lower = disc.name.toLowerCase();
    if (lower.includes('fútbol') || lower.includes('futbol')) {
      sportSpecific.push({
        id: `${institutionId}_area_${disc.id}_ssg`,
        institutionId,
        sportId: disc.id,
        categoryId: null,
        name: 'Juegos Reducidos & Posesión',
        code: 'SSG',
        iconKey: 'zap',
        color: '#2E8B6D',
        description: 'Rondos, conservación y partidos condicionados en espacios reducidos.',
        isDefault: true,
        order: 9,
        active: true,
        createdAtISO: nowISO,
        updatedAtISO: nowISO,
        subareas: [
          { id: `sub_${disc.id}_rondos`, areaId: `${institutionId}_area_${disc.id}_ssg`, name: 'Rondos & Presión', code: 'RND', color: '#2E8B6D', order: 1 },
          { id: `sub_${disc.id}_posesion`, areaId: `${institutionId}_area_${disc.id}_ssg`, name: 'Posesión & Finalización', code: 'POS', color: '#16a34a', order: 2 },
        ],
      });
    } else if (lower.includes('básquet') || lower.includes('basquet')) {
      sportSpecific.push({
        id: `${institutionId}_area_${disc.id}_tiro`,
        institutionId,
        sportId: disc.id,
        categoryId: null,
        name: 'Lanzamiento & Spacing',
        code: 'TIRO',
        iconKey: 'target',
        color: '#C96846',
        description: 'Mecánica de tiro exterior, lecturas pick & roll y balance defensivo.',
        isDefault: true,
        order: 9,
        active: true,
        createdAtISO: nowISO,
        updatedAtISO: nowISO,
        subareas: [
          { id: `sub_${disc.id}_tiro`, areaId: `${institutionId}_area_${disc.id}_tiro`, name: 'Tiro en Movimiento', code: 'SHT', color: '#C96846', order: 1 },
          { id: `sub_${disc.id}_pnr`, areaId: `${institutionId}_area_${disc.id}_tiro`, name: 'Lectura Pick & Roll', code: 'PNR', color: '#ea580c', order: 2 },
        ],
      });
    } else if (lower.includes('natación') || lower.includes('natacion')) {
      sportSpecific.push({
        id: `${institutionId}_area_${disc.id}_agua`,
        institutionId,
        sportId: disc.id,
        categoryId: null,
        name: 'Estilo, Virajes & Salidas',
        code: 'AGUA',
        iconKey: 'activity',
        color: '#0284C7',
        description: 'Eficiencia hidrodinámica, subacuáticos, virajes y partidas competitivas.',
        isDefault: true,
        order: 9,
        active: true,
        createdAtISO: nowISO,
        updatedAtISO: nowISO,
        subareas: [
          { id: `sub_${disc.id}_estilo`, areaId: `${institutionId}_area_${disc.id}_agua`, name: 'Técnica de Estilos', code: 'EST', color: '#0284c7', order: 1 },
          { id: `sub_${disc.id}_viraje`, areaId: `${institutionId}_area_${disc.id}_agua`, name: 'Salidas & Virajes', code: 'VIR', color: '#0369a1', order: 2 },
        ],
      });
    }
  });

  return [...baseGlobalAreas, ...sportSpecific];
}

export function getAreasForCategory(
  allAreas: TrainingAreaRecord[],
  category?: CategoryDivisionRecord | null,
  discipline?: DisciplineRecord | null
): TrainingAreaRecord[] {
  const sportId = category?.disciplineId || discipline?.id || null;
  const catId = category?.id || null;
  const filtered = allAreas.filter((area) => {
    if (!area.active) return false;
    const matchesSport = !area.sportId || (sportId && area.sportId === sportId);
    const matchesCat = !area.categoryId || (catId && area.categoryId === catId);
    if (!matchesSport || !matchesCat) return false;
    if (category?.enabledAreaIds && category.enabledAreaIds.length > 0) {
      return category.enabledAreaIds.includes(area.id) || area.categoryId === catId;
    }
    return true;
  });
  return filtered.sort((a, b) => a.order - b.order);
}

export function normalizeBindings(item: {
  sportId?: string;
  discipline?: string;
  sport?: string;
  categoryId?: string;
  categoryIds?: string[];
  areaId?: string;
  subareaId?: string;
  categoryBindings?: CategoryAreaBinding[];
}): CategoryAreaBinding[] {
  if (Array.isArray(item.categoryBindings) && item.categoryBindings.length > 0) {
    return item.categoryBindings.filter((b) => b && (b.categoryId || b.sportId));
  }
  const out: CategoryAreaBinding[] = [];
  if (Array.isArray(item.categoryIds) && item.categoryIds.length > 0) {
    item.categoryIds.forEach((cid) => {
      if (cid) {
        out.push({
          sportId: item.sportId || '',
          categoryId: cid,
          areaId: item.areaId,
          subareaId: item.subareaId,
        });
      }
    });
    return out;
  }
  if (item.categoryId || item.sportId || item.areaId) {
    out.push({
      sportId: item.sportId || '',
      categoryId: item.categoryId || '',
      areaId: item.areaId,
      subareaId: item.subareaId,
    });
  }
  return out;
}

export function doesItemMatchTaxonomyFilter(
  item: {
    sportId?: string;
    discipline?: string;
    sport?: string;
    categoryId?: string;
    categoryIds?: string[];
    categoryName?: string;
    areaId?: string;
    subareaId?: string;
    categoryBindings?: CategoryAreaBinding[];
  },
  filter: {
    sportId?: string | null;
    disciplineName?: string | null;
    categoryId?: string | null;
    areaId?: string | null;
    subareaId?: string | null;
  }
): boolean {
  const { sportId, disciplineName, categoryId, areaId, subareaId } = filter;
  if (!sportId && !categoryId && !areaId && !subareaId) return true;

  const bindings = normalizeBindings(item);
  const directMatchBinding = bindings.some((b) => {
    if (sportId && b.sportId && b.sportId !== sportId) return false;
    if (categoryId && b.categoryId !== categoryId) return false;
    if (areaId && b.areaId && b.areaId !== areaId) return false;
    if (subareaId && b.subareaId && b.subareaId !== subareaId) return false;
    return Boolean(
      (!categoryId || b.categoryId === categoryId) &&
        (!areaId || b.areaId === areaId) &&
        (!subareaId || b.subareaId === subareaId) &&
        (!sportId || !b.sportId || b.sportId === sportId)
    );
  });

  if (directMatchBinding) return true;

  // Fallback by direct top-level fields if no full binding exists
  if (categoryId) {
    if (item.categoryId === categoryId) {
      if (areaId && item.areaId && item.areaId !== areaId) return false;
      if (subareaId && item.subareaId && item.subareaId !== subareaId) return false;
      return true;
    }
    if (Array.isArray(item.categoryIds) && item.categoryIds.includes(categoryId)) {
      if (areaId && item.areaId && item.areaId !== areaId) return false;
      return true;
    }
    return false;
  }

  if (areaId) {
    if (item.areaId === areaId) {
      if (subareaId && item.subareaId && item.subareaId !== subareaId) return false;
      return true;
    }
    return false;
  }

  if (sportId) {
    if (item.sportId && item.sportId === sportId) return true;
    if (disciplineName) {
      const label = (item.discipline || item.sport || '').toLowerCase();
      if (label && (label === disciplineName.toLowerCase() || disciplineName.toLowerCase().includes(label) || label.includes(disciplineName.toLowerCase().split(' ')[0]))) {
        return true;
      }
    }
    return false;
  }

  return true;
}

export function buildSeedCategoriesStore(_institutionId: string): CategoriesStoreState {
  return {
    disciplines: [],
    categories: [],
    promotions: [],
    areas: [],
  };
}

export function getRosterCountForCategory(
  categoryName: string,
  enrolledOffset: number,
  moduleItems: ModuleItem[],
  institutionId: string
): number {
  const realLinked = moduleItems.filter(
    (i) =>
      i.institutionId === institutionId &&
      !i.deleted &&
      (i.moduleId === 'personas' || i.areaId === 'area_personas') &&
      (i.category || '').toLowerCase() === categoryName.toLowerCase()
  ).length;
  return enrolledOffset + realLinked;
}

export function exportCategoriesCSV(
  categories: CategoryDivisionRecord[],
  disciplines: DisciplineRecord[],
  moduleItems: ModuleItem[],
  institutionId: string,
  institutionName: string
): void {
  const header = [
    'Código',
    'Categoría / División',
    'Disciplina',
    'Nivel',
    'Género',
    'Edades',
    'DT / Entrenador',
    'Preparador Físico',
    'Cuerpo Técnico Completo',
    'Espacio / Cancha',
    'Días',
    'Horario',
    'Inscritos',
    'Cupo Máximo',
    'Lista Espera',
    'Arancel Mensual ARS$',
    'Estado',
  ];

  const sanitize = (v: string | number | undefined) =>
    `"${String(v ?? '').replace(/"/g, '""')}"`;

  const lines = [
    header.map(sanitize).join(','),
    ...categories.map((cat) => {
      const disc = disciplines.find((d) => d.id === cat.disciplineId);
      const total = getRosterCountForCategory(
        cat.name,
        cat.enrolledOffset,
        moduleItems,
        institutionId
      );
      return [
        cat.code,
        cat.name,
        disc?.name || 'General',
        cat.level,
        cat.gender,
        `${cat.minAge}-${cat.maxAge}`,
        cat.headCoach,
        cat.fitnessCoach,
        formatCategoryStaffFullText(cat),
        cat.venue,
        cat.days.join(' / '),
        cat.timeRange,
        total,
        cat.capacity,
        cat.waitlist.length,
        cat.monthlyFeeARS,
        cat.status,
      ]
        .map(sanitize)
        .join(',');
    }),
  ];

  const blob = new Blob(['\uFEFF' + lines.join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `disciplinas_categorias_${institutionName
    .toLowerCase()
    .replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export interface TaxonomyBindableLite {
  id: string;
  sportId?: string;
  discipline?: string;
  sport?: string;
  categoryId?: string;
  categoryIds?: string[];
  categoryName?: string;
  category?: string;
  areaId?: string;
  subareaId?: string;
  categoryBindings?: CategoryAreaBinding[];
  updatedAtISO?: string;
  status?: string;
  title?: string;
  name?: string;
}

export function computeCategoryMetrics(params: {
  category: CategoryDivisionRecord;
  discipline?: DisciplineRecord | null;
  areas: TrainingAreaRecord[];
  moduleItems: ModuleItem[];
  institutionId: string;
  exercises: TaxonomyBindableLite[];
  workouts: TaxonomyBindableLite[];
  plans: TaxonomyBindableLite[];
  plannedSessions: TaxonomyBindableLite[];
}): CategoryComputedMetrics {
  const {
    category,
    discipline,
    areas,
    moduleItems,
    institutionId,
    exercises,
    workouts,
    plans,
    plannedSessions,
  } = params;

  const athletesCount = getRosterCountForCategory(
    category.name,
    category.enrolledOffset,
    moduleItems,
    institutionId
  );

  const filter = {
    sportId: category.disciplineId,
    disciplineName: discipline?.name || null,
    categoryId: category.id,
  };

  const matchedExercises = exercises.filter((ex) => doesItemMatchTaxonomyFilter(ex, filter));
  const matchedWorkouts = workouts.filter((w) => doesItemMatchTaxonomyFilter(w, filter));
  const matchedPlans = plans.filter((p) => doesItemMatchTaxonomyFilter(p, filter));
  const matchedSessions = plannedSessions.filter((s) => doesItemMatchTaxonomyFilter(s, filter));
  const executedWorkouts = matchedWorkouts.filter((w) => w.status === 'Finalizado');
  const categoryAreas = getAreasForCategory(areas, category, discipline);

  const timestamps = [
    category.updatedAtISO,
    ...matchedExercises.map((e) => e.updatedAtISO),
    ...matchedWorkouts.map((w) => w.updatedAtISO),
    ...matchedPlans.map((p) => p.updatedAtISO),
  ]
    .filter((t): t is string => Boolean(t))
    .sort();

  return {
    categoryId: category.id,
    athletesCount,
    exercisesCount: matchedExercises.length,
    workoutsCount: matchedWorkouts.length,
    plansCount: matchedPlans.length,
    plannedSessionsCount: matchedSessions.length,
    executedWorkoutsCount: executedWorkouts.length,
    areasCount: categoryAreas.length,
    recentUpdatedAtISO: timestamps[timestamps.length - 1],
  };
}

export function computeAreaMetrics(params: {
  area: TrainingAreaRecord;
  categoryId?: string | null;
  sportId?: string | null;
  exercises: TaxonomyBindableLite[];
  workouts: TaxonomyBindableLite[];
  plans: TaxonomyBindableLite[];
}): {
  exercisesCount: number;
  workoutsCount: number;
  plansCount: number;
  subareasCount: number;
} {
  const { area, categoryId, sportId, exercises, workouts, plans } = params;
  const filter = {
    sportId: sportId || area.sportId || null,
    categoryId: categoryId || area.categoryId || null,
    areaId: area.id,
  };
  return {
    exercisesCount: exercises.filter((e) => doesItemMatchTaxonomyFilter(e, filter)).length,
    workoutsCount: workouts.filter((w) => doesItemMatchTaxonomyFilter(w, filter)).length,
    plansCount: plans.filter((p) => doesItemMatchTaxonomyFilter(p, filter)).length,
    subareasCount: area.subareas.length,
  };
}

export function detectLegacyReconciliationItems(params: {
  categories: CategoryDivisionRecord[];
  disciplines: DisciplineRecord[];
  exercises: TaxonomyBindableLite[];
  workouts: TaxonomyBindableLite[];
  plans: TaxonomyBindableLite[];
}): ReconciliationItem[] {
  const { categories, disciplines, exercises, workouts, plans } = params;
  const catIdSet = new Set(categories.map((c) => c.id));
  const out: ReconciliationItem[] = [];

  const suggestFor = (label?: string, sportLabel?: string) => {
    const cleanLabel = (label || '').trim().toLowerCase();
    const cleanSport = (sportLabel || '').trim().toLowerCase();
    const matchedCat =
      categories.find((c) => c.name.toLowerCase() === cleanLabel) ||
      categories.find((c) => cleanLabel && c.name.toLowerCase().includes(cleanLabel));
    const matchedDisc =
      (matchedCat ? disciplines.find((d) => d.id === matchedCat.disciplineId) : undefined) ||
      disciplines.find((d) => cleanSport && d.name.toLowerCase().includes(cleanSport.split(' ')[0]));
    return {
      suggestedSportId: matchedDisc?.id,
      suggestedCategoryId: matchedCat?.id,
    };
  };

  exercises.forEach((ex) => {
    const bindings = normalizeBindings(ex);
    const hasValid = bindings.some((b) => b.categoryId && catIdSet.has(b.categoryId));
    if (!hasValid && (!ex.categoryId || !catIdSet.has(ex.categoryId))) {
      const sug = suggestFor(ex.categoryName || ex.discipline, ex.discipline);
      out.push({
        entityType: 'exercise',
        entityId: ex.id,
        entityTitle: ex.name || ex.title || 'Ejercicio sin título',
        legacySportLabel: ex.discipline,
        legacyCategoryLabel: ex.categoryName,
        ...sug,
      });
    }
  });

  workouts.forEach((w) => {
    const bindings = normalizeBindings(w);
    const hasValid = bindings.some((b) => b.categoryId && catIdSet.has(b.categoryId));
    if (!hasValid && (!w.categoryId || !catIdSet.has(w.categoryId))) {
      const sug = suggestFor(w.categoryName, w.sport);
      out.push({
        entityType: 'workout',
        entityId: w.id,
        entityTitle: w.title || w.name || 'Entrenamiento sin título',
        legacySportLabel: w.sport,
        legacyCategoryLabel: w.categoryName,
        ...sug,
      });
    }
  });

  plans.forEach((p) => {
    const bindings = normalizeBindings(p);
    const hasValid = bindings.some((b) => b.categoryId && catIdSet.has(b.categoryId));
    if (!hasValid && (!p.categoryId || !catIdSet.has(p.categoryId))) {
      const sug = suggestFor(p.categoryName, p.sport);
      out.push({
        entityType: 'plan',
        entityId: p.id,
        entityTitle: p.name || p.title || 'Planificación sin título',
        legacySportLabel: p.sport,
        legacyCategoryLabel: p.categoryName,
        ...sug,
      });
    }
  });

  return out;
}

export interface TaxonomyValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export function validateDisciplineDraft(params: {
  editingId?: string | null;
  name: string;
  code: string;
  defaultMonthlyFeeARS: number;
  existingDisciplines: DisciplineRecord[];
}): TaxonomyValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const cleanName = params.name.trim().toLowerCase();
  const cleanCode = params.code.trim().toUpperCase();

  if (!cleanName) {
    errors.push('El nombre de la disciplina es obligatorio.');
  }
  if (params.defaultMonthlyFeeARS < 0 || Number.isNaN(params.defaultMonthlyFeeARS)) {
    errors.push('La cuota mensual sugerida no puede ser negativa.');
  }

  const dupName = params.existingDisciplines.find(
    (d) => d.id !== params.editingId && d.name.trim().toLowerCase() === cleanName
  );
  if (dupName) {
    errors.push(`Ya existe una disciplina llamada "${dupName.name}".`);
  }

  if (cleanCode) {
    const dupCode = params.existingDisciplines.find(
      (d) => d.id !== params.editingId && d.code.trim().toUpperCase() === cleanCode
    );
    if (dupCode) {
      errors.push(`El código "${cleanCode}" ya está en uso por "${dupCode.name}".`);
    }
  }

  return { valid: errors.length === 0, errors, warnings };
}

export function validateCategoryDraft(params: {
  editingId?: string | null;
  disciplineId: string;
  name: string;
  code: string;
  minAge: number;
  maxAge: number;
  capacity: number;
  monthlyFeeARS: number;
  existingCategories: CategoryDivisionRecord[];
}): TaxonomyValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const cleanName = params.name.trim().toLowerCase();
  const cleanCode = params.code.trim().toUpperCase();

  if (!params.disciplineId) {
    errors.push('Debes seleccionar una disciplina deportiva.');
  }
  if (!cleanName) {
    errors.push('El nombre de la categoría es obligatorio.');
  }
  if (params.minAge < 2 || params.maxAge < 2) {
    errors.push('Las edades deben ser mayores o iguales a 2 años.');
  }
  if (params.minAge > params.maxAge) {
    errors.push(`La edad mínima (${params.minAge}) no puede superar a la máxima (${params.maxAge}).`);
  }
  if (params.capacity < 1 || Number.isNaN(params.capacity)) {
    errors.push('El cupo máximo debe ser al menos 1 deportista.');
  }
  if (params.monthlyFeeARS < 0 || Number.isNaN(params.monthlyFeeARS)) {
    errors.push('El arancel mensual no puede ser negativo.');
  }

  const dupNameSameDisc = params.existingCategories.find(
    (c) =>
      c.id !== params.editingId &&
      c.disciplineId === params.disciplineId &&
      c.name.trim().toLowerCase() === cleanName
  );
  if (dupNameSameDisc) {
    errors.push(`Ya existe la categoría "${dupNameSameDisc.name}" en esta disciplina.`);
  }

  if (cleanCode) {
    const dupCode = params.existingCategories.find(
      (c) => c.id !== params.editingId && c.code.trim().toUpperCase() === cleanCode
    );
    if (dupCode) {
      warnings.push(`El código "${cleanCode}" ya pertenece a "${dupCode.name}". Conviene usar un código único.`);
    }
  }

  return { valid: errors.length === 0, errors, warnings };
}

export type TaxonomyAuditSeverity = 'critical' | 'warning';
export type TaxonomyAuditKind =
  | 'orphan_category_ref'
  | 'stale_category_name'
  | 'stale_sport_metadata'
  | 'missing_bindings'
  | 'archived_category_active_item'
  | 'broken_workout_session_link'
  | 'duplicate_category'
  | 'category_no_areas'
  | 'invalid_category_bounds'
  | 'invalid_plan_dates';

export interface TaxonomyIntegrityIssue {
  id: string;
  severity: TaxonomyAuditSeverity;
  kind: TaxonomyAuditKind;
  moduleLabel: 'Categorías' | 'Biblioteca' | 'Training Lab' | 'Planificación';
  entityId: string;
  entityTitle: string;
  description: string;
  autoFixable: boolean;
}

export interface TaxonomyAuditReport {
  checkedAtISO: string;
  totalEntitiesScanned: number;
  criticalCount: number;
  warningCount: number;
  autoFixableCount: number;
  issues: TaxonomyIntegrityIssue[];
}

export interface PlanningSessionAuditLite extends TaxonomyBindableLite {
  dateISO?: string;
  linkedWorkoutId?: string;
  isRestDay?: boolean;
}

export interface WorkoutAuditLite extends TaxonomyBindableLite {
  linkedPlanSessionId?: string;
}

export interface PlanDatesAuditLite extends TaxonomyBindableLite {
  startDateISO?: string;
  endDateISO?: string;
}

export function runTaxonomyIntegrityAudit(params: {
  disciplines: DisciplineRecord[];
  categories: CategoryDivisionRecord[];
  areas: TrainingAreaRecord[];
  exercises: TaxonomyBindableLite[];
  workouts: WorkoutAuditLite[];
  plans: PlanDatesAuditLite[];
  plannedSessions: PlanningSessionAuditLite[];
  macrocycles: PlanDatesAuditLite[];
}): TaxonomyAuditReport {
  const {
    disciplines,
    categories,
    areas,
    exercises,
    workouts,
    plans,
    plannedSessions,
    macrocycles,
  } = params;

  const issues: TaxonomyIntegrityIssue[] = [];
  const catById = new Map(categories.map((c) => [c.id, c]));
  const discById = new Map(disciplines.map((d) => [d.id, d]));
  const workoutIds = new Set(workouts.map((w) => w.id));
  const sessionIds = new Set(plannedSessions.map((s) => s.id));

  // 1. Check duplicate category names/codes inside active categories of same discipline
  const seenCatKeys = new Map<string, CategoryDivisionRecord>();
  categories.forEach((cat) => {
    if (getEffectiveArchiveStatus(cat) !== 'active') return;
    const key = `${cat.disciplineId}::${cat.name.trim().toLowerCase()}`;
    const existing = seenCatKeys.get(key);
    if (existing) {
      issues.push({
        id: `dup_cat_${cat.id}`,
        severity: 'critical',
        kind: 'duplicate_category',
        moduleLabel: 'Categorías',
        entityId: cat.id,
        entityTitle: cat.name,
        description: `Categoría duplicada con "${existing.name}" (${existing.code}) dentro de la misma disciplina.`,
        autoFixable: false,
      });
    } else {
      seenCatKeys.set(key, cat);
    }

    if (cat.minAge > cat.maxAge || cat.capacity < 1 || !discById.has(cat.disciplineId)) {
      issues.push({
        id: `bounds_${cat.id}`,
        severity: !discById.has(cat.disciplineId) ? 'critical' : 'warning',
        kind: 'invalid_category_bounds',
        moduleLabel: 'Categorías',
        entityId: cat.id,
        entityTitle: cat.name,
        description: !discById.has(cat.disciplineId)
          ? 'La disciplina asignada ya no existe en el registro.'
          : `Rango de edades (${cat.minAge}-${cat.maxAge}) o cupo (${cat.capacity}) inconsistente.`,
        autoFixable: true,
      });
    }

    const catAreas = getAreasForCategory(areas, cat, discById.get(cat.disciplineId) || null);
    if (catAreas.length === 0) {
      issues.push({
        id: `no_areas_${cat.id}`,
        severity: 'warning',
        kind: 'category_no_areas',
        moduleLabel: 'Categorías',
        entityId: cat.id,
        entityTitle: cat.name,
        description: 'La categoría no tiene áreas de entrenamiento habilitadas.',
        autoFixable: true,
      });
    }
  });

  // Helper to audit any taxonomy-bound item across Biblioteca, Training Lab, Planificación
  const auditItem = (
    moduleLabel: TaxonomyIntegrityIssue['moduleLabel'],
    item: TaxonomyBindableLite,
    fallbackTitle: string
  ) => {
    const title = item.title || item.name || fallbackTitle;
    const bindings = normalizeBindings(item);
    const catId = item.categoryId || bindings[0]?.categoryId;

    if (!catId || !catById.has(catId)) {
      issues.push({
        id: `orphan_${moduleLabel}_${item.id}`,
        severity: 'critical',
        kind: 'orphan_category_ref',
        moduleLabel,
        entityId: item.id,
        entityTitle: title,
        description: catId
          ? `Referencia a categoría inexistente (${catId}).`
          : 'Sin vínculo con una categoría maestra real.',
        autoFixable: true,
      });
      return;
    }

    const cat = catById.get(catId)!;
    const disc = discById.get(cat.disciplineId);

    const recordedCatName = item.categoryName || item.category;
    if (recordedCatName && recordedCatName.trim() !== cat.name.trim()) {
      issues.push({
        id: `stale_name_${moduleLabel}_${item.id}`,
        severity: 'warning',
        kind: 'stale_category_name',
        moduleLabel,
        entityId: item.id,
        entityTitle: title,
        description: `Nombre desfasado "${recordedCatName}" (maestro actual: "${cat.name}").`,
        autoFixable: true,
      });
    }

    if (
      disc &&
      (item.sportId !== disc.id ||
        (moduleLabel === 'Biblioteca' && item.discipline && item.discipline !== disc.name) ||
        (moduleLabel !== 'Biblioteca' && item.sport && item.sport !== disc.name))
    ) {
      issues.push({
        id: `stale_sport_${moduleLabel}_${item.id}`,
        severity: 'warning',
        kind: 'stale_sport_metadata',
        moduleLabel,
        entityId: item.id,
        entityTitle: title,
        description: `Disciplina desactualizada respecto a "${disc.name}".`,
        autoFixable: true,
      });
    }

    if (bindings.length === 0) {
      issues.push({
        id: `missing_bind_${moduleLabel}_${item.id}`,
        severity: 'warning',
        kind: 'missing_bindings',
        moduleLabel,
        entityId: item.id,
        entityTitle: title,
        description: 'Falta estructura categoryBindings para filtrado jerárquico directo.',
        autoFixable: true,
      });
    }

    if (
      getEffectiveArchiveStatus(cat) === 'archived' &&
      item.status !== 'Finalizado' &&
      item.status !== 'archivado' &&
      item.status !== 'Archivada'
    ) {
      issues.push({
        id: `arch_ref_${moduleLabel}_${item.id}`,
        severity: 'warning',
        kind: 'archived_category_active_item',
        moduleLabel,
        entityId: item.id,
        entityTitle: title,
        description: `Vinculado a la categoría archivada "${cat.name}" con estado operativo "${item.status || 'Activo'}".`,
        autoFixable: false,
      });
    }
  };

  exercises.forEach((ex) => auditItem('Biblioteca', ex, 'Ejercicio'));
  workouts.forEach((w) => {
    auditItem('Training Lab', w, 'Entrenamiento');
    if (w.linkedPlanSessionId && !sessionIds.has(w.linkedPlanSessionId)) {
      issues.push({
        id: `broken_lab_ses_${w.id}`,
        severity: 'warning',
        kind: 'broken_workout_session_link',
        moduleLabel: 'Training Lab',
        entityId: w.id,
        entityTitle: w.title || w.name || 'Entrenamiento',
        description: `Apunta a la sesión planificada inexistente (${w.linkedPlanSessionId}).`,
        autoFixable: true,
      });
    }
  });

  plans.forEach((p) => {
    auditItem('Planificación', p, 'Planificación');
    if (p.startDateISO && p.endDateISO && p.endDateISO < p.startDateISO) {
      issues.push({
        id: `dates_plan_${p.id}`,
        severity: 'critical',
        kind: 'invalid_plan_dates',
        moduleLabel: 'Planificación',
        entityId: p.id,
        entityTitle: p.name || p.title || 'Planificación',
        description: `Fecha de fin (${p.endDateISO}) anterior al inicio (${p.startDateISO}).`,
        autoFixable: true,
      });
    }
  });

  plannedSessions.forEach((s) => {
    if (!s.isRestDay) {
      auditItem('Planificación', s, 'Sesión');
    }
    if (s.linkedWorkoutId && !workoutIds.has(s.linkedWorkoutId)) {
      issues.push({
        id: `broken_ses_lab_${s.id}`,
        severity: 'warning',
        kind: 'broken_workout_session_link',
        moduleLabel: 'Planificación',
        entityId: s.id,
        entityTitle: s.title || s.name || 'Sesión',
        description: `Vínculo roto con entrenamiento de Training Lab (${s.linkedWorkoutId}).`,
        autoFixable: true,
      });
    }
  });

  macrocycles.forEach((m) => {
    auditItem('Planificación', m, 'Macrociclo');
    if (m.startDateISO && m.endDateISO && m.endDateISO < m.startDateISO) {
      issues.push({
        id: `dates_macro_${m.id}`,
        severity: 'critical',
        kind: 'invalid_plan_dates',
        moduleLabel: 'Planificación',
        entityId: m.id,
        entityTitle: m.title || m.name || 'Macrociclo',
        description: `Fecha de fin (${m.endDateISO}) anterior al inicio (${m.startDateISO}).`,
        autoFixable: true,
      });
    }
  });

  return {
    checkedAtISO: new Date().toISOString(),
    totalEntitiesScanned:
      disciplines.length +
      categories.length +
      exercises.length +
      workouts.length +
      plans.length +
      plannedSessions.length +
      macrocycles.length,
    criticalCount: issues.filter((i) => i.severity === 'critical').length,
    warningCount: issues.filter((i) => i.severity === 'warning').length,
    autoFixableCount: issues.filter((i) => i.autoFixable).length,
    issues,
  };
}

export function parseAndValidateTaxonomyBackup(
  rawJson: string,
  targetInstitutionId: string
): {
  ok: boolean;
  error?: string;
  store?: CategoriesStoreState;
  summary?: { disciplines: number; categories: number; areas: number };
} {
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    const payload = (
      parsed && typeof parsed === 'object' && 'store' in parsed && parsed.store
        ? parsed.store
        : parsed
    ) as Partial<CategoriesStoreState>;

    if (!payload || !Array.isArray(payload.disciplines) || !Array.isArray(payload.categories)) {
      return {
        ok: false,
        error: 'El archivo no contiene arreglos válidos de "disciplines" y "categories".',
      };
    }

    const seenDiscIds = new Set<string>();
    const disciplines: DisciplineRecord[] = payload.disciplines
      .filter((d): d is DisciplineRecord => Boolean(d && typeof d.id === 'string' && typeof d.name === 'string'))
      .filter((d) => {
        if (seenDiscIds.has(d.id)) return false;
        seenDiscIds.add(d.id);
        return true;
      })
      .map((d) => ({
        ...d,
        institutionId: targetInstitutionId,
        fieldSchemaMode: d.fieldSchemaMode || inferFieldSchemaMode(d.name),
      }));

    if (disciplines.length === 0) {
      return { ok: false, error: 'El respaldo debe incluir al menos 1 disciplina válida.' };
    }

    const validDiscIds = new Set(disciplines.map((d) => d.id));
    const seenCatIds = new Set<string>();
    const categories: CategoryDivisionRecord[] = payload.categories
      .filter((c): c is CategoryDivisionRecord => Boolean(c && typeof c.id === 'string' && typeof c.name === 'string'))
      .filter((c) => {
        if (seenCatIds.has(c.id)) return false;
        seenCatIds.add(c.id);
        return true;
      })
      .map((c) => ({
        ...c,
        institutionId: targetInstitutionId,
        disciplineId: validDiscIds.has(c.disciplineId) ? c.disciplineId : disciplines[0].id,
        archiveStatus: getEffectiveArchiveStatus(c),
        minAge: Math.min(Number(c.minAge) || 6, Number(c.maxAge) || 40),
        maxAge: Math.max(Number(c.minAge) || 6, Number(c.maxAge) || 40),
        capacity: Math.max(1, Number(c.capacity) || 20),
        waitlist: Array.isArray(c.waitlist) ? c.waitlist : [],
      }));

    const areas: TrainingAreaRecord[] =
      Array.isArray(payload.areas) && payload.areas.length > 0
        ? payload.areas.map((a) => ({
            ...a,
            institutionId: targetInstitutionId,
            subareas: Array.isArray(a.subareas) ? a.subareas : [],
          }))
        : buildDefaultTrainingAreasForInstitution(targetInstitutionId, disciplines);

    const store: CategoriesStoreState = {
      disciplines,
      categories,
      areas,
      promotions: Array.isArray(payload.promotions) ? payload.promotions : [],
    };

    return {
      ok: true,
      store,
      summary: {
        disciplines: disciplines.length,
        categories: categories.length,
        areas: areas.length,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? `JSON inválido: ${err.message}` : 'Archivo JSON inválido.',
    };
  }
}


