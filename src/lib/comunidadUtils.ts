
export type AudienceSegment =
  | 'Todos'
  | 'Familias'
  | 'Staff Técnico'
  | 'Plantel Superior'
  | 'Juveniles'
  | 'Socios';

export interface NewsBulletinRecord {
  id: string;
  title: string;
  summary: string;
  body: string;
  segment: AudienceSegment;
  channel: 'App + Web' | 'Cartelera Sede' | 'Urgente';
  author: string;
  dateISO: string;
  pinned: boolean;
  readCount: number;
  totalTarget: number;
  acknowledgedByMe: boolean;
}

export interface SocialCommentRecord {
  id: string;
  author: string;
  text: string;
  timeLabel: string;
}

export interface SocialPostRecord {
  id: string;
  author: string;
  authorRole: string;
  category: 'Partido' | 'Entrenamiento' | 'Institucional' | 'Logro' | 'Comunidad';
  content: string;
  dateISO: string;
  pinned: boolean;
  likes: number;
  likedByMe: boolean;
  celebrates: number;
  celebratedByMe: boolean;
  comments: SocialCommentRecord[];
  location?: string;
  mediaUrls?: string[];
  savedByMe?: boolean;
}

export interface SocialStoryRecord {
  id: string;
  author: string;
  authorRole: string;
  handle: string;
  caption: string;
  mediaUrl?: string;
  accentGradient: string;
  createdAtLabel: string;
  viewedByMe: boolean;
  likes: number;
  likedByMe: boolean;
}

export type BoardTaskStatus = 'Pendiente' | 'En Progreso' | 'Completada';
export type BoardTaskPriority = 'Alta' | 'Media' | 'Baja';

export interface BoardTaskRecord {
  id: string;
  title: string;
  description: string;
  summary?: string;
  author?: string;
  coverImage?: string;
  readConfirmedByMe?: boolean;
  readCount?: number;
  totalTarget?: number;
  assignee: string;
  areaTag: string;
  dueDateISO: string;
  priority: BoardTaskPriority;
  status: BoardTaskStatus;
  pinned: boolean;
  isAnnouncement: boolean;
}

export interface OfficialEmailRecord {
  id: string;
  subject: string;
  templateName: string;
  segment: AudienceSegment;
  recipientCount: number;
  body: string;
  sentAt: string;
  openRate: number;
  status: 'Enviado' | 'Programado' | 'Borrador';
}

export interface PressAccreditationRecord {
  id: string;
  journalist: string;
  outlet: string;
  role: 'Prensa Escrita' | 'Fotógrafo' | 'TV / Streaming' | 'Radio';
  zone: 'Cabina + Zona Mixta' | 'Campo de Juego' | 'Conferencia Post-Partido';
  eventLabel: string;
  badgeCode: string;
  status: 'Acreditado' | 'Pendiente' | 'Revocado';
}

export interface PressReleaseRecord {
  id: string;
  code: string;
  headline: string;
  subtitle: string;
  body: string;
  dateISO: string;
  author: string;
  status: 'Publicada' | 'Borrador';
}

export interface PollOptionRecord {
  id: string;
  label: string;
  votes: number;
}

export interface RadarPollRecord {
  id: string;
  question: string;
  segment: AudienceSegment;
  closesAtISO: string;
  status: 'Activa' | 'Cerrada';
  votedOptionId?: string;
  options: PollOptionRecord[];
}

export interface CourseLessonRecord {
  id: string;
  title: string;
  durationMin: number;
  type: 'Video' | 'Lectura' | 'Evaluación';
  completed: boolean;
}

export interface CourseRecord {
  id: string;
  title: string;
  instructor: string;
  category: 'Metodología' | 'Seguridad & RCP' | 'Reglamento' | 'Gestión';
  level: 'Inicial' | 'Intermedio' | 'Avanzado';
  enrolledCount: number;
  quizPassed: boolean;
  certificateCode: string;
  lessons: CourseLessonRecord[];
}

export interface ComunidadStoreState {
  bulletins: NewsBulletinRecord[];
  posts: SocialPostRecord[];
  stories: SocialStoryRecord[];
  tasks: BoardTaskRecord[];
  emails: OfficialEmailRecord[];
  accreditations: PressAccreditationRecord[];
  pressReleases: PressReleaseRecord[];
  polls: RadarPollRecord[];
  courses: CourseRecord[];
}

export const MURO_MEDIA_PRESETS = {
  trainingSunset: '/src/assets/images/muro_training_sunset_1796851686436.jpg',
  matchdayHuddle: '/src/assets/images/muro_matchday_celebration_1796851686906.jpg',
  trainingField: '/src/assets/images/sportpro_training_field_1796765379589.jpg',
  gymHero: '/src/assets/images/sportpro_gym_hero_1796765380599.jpg',
  tacticalPitch: '/src/assets/images/sportpro_tactical_pitch_1796738276125.jpg',
  pressBriefing: '/src/assets/images/tablon_press_briefing_1796851685888.jpg',
  academyCampus: '/src/assets/images/tablon_academy_campus_1796851687011.jpg',
};

export function buildSeedStories(_institutionId: string): SocialStoryRecord[] {
  return [];
}

export function buildSeedComunidadStore(_institutionId: string): ComunidadStoreState {
  return {
    bulletins: [],
    stories: [],
    posts: [],
    tasks: [],
    emails: [],
    accreditations: [],
    pressReleases: [],
    polls: [],
    courses: [],
  };
}

export function exportComunidadCSV(
  filename: string,
  headers: string[],
  rows: (string | number | boolean)[][]
) {
  const esc = (v: string | number | boolean) => `"${String(v).replace(/"/g, '""')}"`;
  const content = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
