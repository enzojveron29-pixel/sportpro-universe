export type FanTier =
  | 'Socio Pleno'
  | 'Socio Adherente'
  | 'Fan Digital'
  | 'Peña / Filial';

export type BenefitCategory =
  | 'Tienda Oficial'
  | 'Experiencias VIP'
  | 'Entradas & Plateas'
  | 'Comercios Aliados';

export type FanPostCategory = 'Matchday' | 'Historia' | 'Filiales' | 'Jugada';

export interface FanPollOption {
  id: string;
  label: string;
  subtitle?: string;
  votes: number;
}

export interface FanPoll {
  id: string;
  code: string;
  title: string;
  category: 'Jugador MVP' | 'Camiseta / Identidad' | 'Experiencia Estadio' | 'Encuesta Socio';
  closesISO: string;
  rewardPoints: number;
  active: boolean;
  userVotedOptionId?: string;
  options: FanPollOption[];
}

export interface FanTriviaQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  points: number;
  explanation: string;
  answeredIndex?: number;
}

export interface FanPrediction {
  id: string;
  matchLabel: string;
  competition: string;
  kickoffLabel: string;
  homeTeam: string;
  awayTeam: string;
  userHomeGoals?: number;
  userAwayGoals?: number;
  submitted: boolean;
  rewardPoints: number;
}

export interface FanBenefit {
  id: string;
  code: string;
  title: string;
  partner: string;
  category: BenefitCategory;
  pointsCost: number;
  discountLabel: string;
  stockRemaining: number;
  validUntilISO: string;
  redeemedCount: number;
  description: string;
}

export interface FanPostComment {
  id: string;
  authorName: string;
  text: string;
  dateLabel: string;
}

export interface FanWallPost {
  id: string;
  authorName: string;
  authorTier: FanTier;
  category: FanPostCategory;
  title: string;
  body: string;
  createdAtLabel: string;
  likes: number;
  cheers: number;
  likedByMe?: boolean;
  comments: FanPostComment[];
}

export interface FanMemberRecord {
  id: string;
  code: string;
  fullName: string;
  cityOrChapter: string;
  tier: FanTier;
  points: number;
  attendanceStreak: number;
  joinedISO: string;
  verified: boolean;
}

export interface FanEngagementStoreState {
  myPoints: number;
  polls: FanPoll[];
  trivia: FanTriviaQuestion[];
  prediction: FanPrediction;
  benefits: FanBenefit[];
  wallPosts: FanWallPost[];
  members: FanMemberRecord[];
}

export const FAN_TIERS: FanTier[] = [
  'Socio Pleno',
  'Socio Adherente',
  'Fan Digital',
  'Peña / Filial',
];

export const BENEFIT_CATEGORIES: BenefitCategory[] = [
  'Tienda Oficial',
  'Experiencias VIP',
  'Entradas & Plateas',
  'Comercios Aliados',
];

export const FAN_POST_CATEGORIES: FanPostCategory[] = [
  'Matchday',
  'Historia',
  'Filiales',
  'Jugada',
];

export function buildSeedFanEngagementStore(_institutionId: string, _institutionName: string): FanEngagementStoreState {
  return {
    myPoints: 0,
    polls: [],
    trivia: [],
    prediction: {
      id: 'pred_empty',
      matchLabel: '',
      competition: '',
      kickoffLabel: '',
      homeTeam: '',
      awayTeam: '',
      submitted: false,
      rewardPoints: 0,
    },
    benefits: [],
    wallPosts: [],
    members: [],
  };
}

export function exportFanEngagementCSV(members: FanMemberRecord[]): void {
  const headers = [
    'Codigo',
    'Nombre / Peña',
    'Ciudad / Filial',
    'Categoria Socio',
    'Puntos Fan',
    'Racha Asistencia',
    'Ingreso',
    'Verificado',
  ];

  const rows = members.map((m) => [
    m.code,
    m.fullName,
    m.cityOrChapter,
    m.tier,
    String(m.points),
    String(m.attendanceStreak),
    m.joinedISO,
    m.verified ? 'Si' : 'No',
  ]);

  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');

  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sportpro_fan_engagement_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
