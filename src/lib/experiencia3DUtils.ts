import { setCloudLocalItem } from './cloudLocalWrite';
export type ComplexZoneId =
  | 'general'
  | 'estadio'
  | 'natacion'
  | 'tenis_padel'
  | 'auxiliar'
  | 'gimnasio'
  | 'medico_video'
  | 'plaza_escudo';

export type ExplorationMode = 'orbita' | 'primera_persona' | 'tercera_persona' | 'capas' | 'desafio';

export type LightingPresetId = 'dia' | 'atardecer' | 'noche' | 'plano';

export type WeatherPresetId = 'despejado' | 'lluvia' | 'niebla';

export type PitchDrillId = 'rondo' | '4-3-3' | '4-4-2' | '3-5-2';

export interface ComplexZoneInfo {
  id: ComplexZoneId;
  name: string;
  subtitle: string;
  areaLabel: string;
  capacityLabel: string;
  dimensionsLabel: string;
  description: string;
  equipment: string[];
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  beaconPos: [number, number, number];
  accentColor: string;
  linkedModuleId: string;
  linkedActionLabel: string;
  secondaryModuleId: string;
  secondaryActionLabel: string;
}

export interface ExperienciaCameraBookmark {
  id: string;
  name: string;
  position: [number, number, number];
  target: [number, number, number];
  lighting: LightingPresetId;
}

export interface ChallengeRecord {
  bestScore: number;
  bestStreak: number;
  totalHits: number;
  lastUpdated: string;
}

export interface LightingPresetConfig {
  id: LightingPresetId;
  label: string;
  skyTopHex: number;
  skyHorizonHex: number;
  sunDiscHex: number;
  starsOpacity: number;
  fogHex: number;
  fogDensity: number;
  sunColor: number;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  rimColor: number;
  rimIntensity: number;
  exposure: number;
  floodlightsOn: boolean;
}

export const LIGHTING_PRESETS: Record<LightingPresetId, LightingPresetConfig> = {
  dia: {
    id: 'dia',
    label: 'Día Soleado',
    skyTopHex: 0x0f3b6e,
    skyHorizonHex: 0x5ba4cf,
    sunDiscHex: 0xfff8dc,
    starsOpacity: 0,
    fogHex: 0x4b87ad,
    fogDensity: 0.00145,
    sunColor: 0xfff3dc,
    sunIntensity: 2.45,
    sunPos: [82, 92, 64],
    hemiSky: 0xbae6fd,
    hemiGround: 0x1e3a24,
    hemiIntensity: 0.92,
    rimColor: 0xe0f2fe,
    rimIntensity: 0.65,
    exposure: 1.08,
    floodlightsOn: false,
  },
  atardecer: {
    id: 'atardecer',
    label: 'Atardecer Dorado',
    skyTopHex: 0x1e1338,
    skyHorizonHex: 0xd96b38,
    sunDiscHex: 0xffb347,
    starsOpacity: 0.25,
    fogHex: 0x592b3a,
    fogDensity: 0.0021,
    sunColor: 0xffa652,
    sunIntensity: 2.45,
    sunPos: [-112, 22, -54],
    hemiSky: 0xfdba74,
    hemiGround: 0x1c1917,
    hemiIntensity: 0.76,
    rimColor: 0x60a5fa,
    rimIntensity: 0.9,
    exposure: 1.12,
    floodlightsOn: true,
  },
  noche: {
    id: 'noche',
    label: 'Noche de Partido',
    skyTopHex: 0x03060f,
    skyHorizonHex: 0x0e1a36,
    sunDiscHex: 0xcbd5e1,
    starsOpacity: 0.95,
    fogHex: 0x080e1e,
    fogDensity: 0.0022,
    sunColor: 0xdbeafe,
    sunIntensity: 0.96,
    sunPos: [30, 88, -28],
    hemiSky: 0x3b82f6,
    hemiGround: 0x09131c,
    hemiIntensity: 0.58,
    rimColor: 0x38bdf8,
    rimIntensity: 0.98,
    exposure: 1.24,
    floodlightsOn: true,
  },
  plano: {
    id: 'plano',
    label: 'Plano Táctico',
    skyTopHex: 0x060911,
    skyHorizonHex: 0x111827,
    sunDiscHex: 0x38bdf8,
    starsOpacity: 0.15,
    fogHex: 0x090e18,
    fogDensity: 0.0014,
    sunColor: 0xf8fafc,
    sunIntensity: 1.85,
    sunPos: [0, 108, 24],
    hemiSky: 0x64748b,
    hemiGround: 0x0f172a,
    hemiIntensity: 0.94,
    rimColor: 0x10b981,
    rimIntensity: 0.75,
    exposure: 1.06,
    floodlightsOn: false,
  },
};

export const WEATHER_PRESETS: Record<
  WeatherPresetId,
  { id: WeatherPresetId; label: string; fogMultiplier: number; pitchRoughness: number }
> = {
  despejado: { id: 'despejado', label: 'Despejado', fogMultiplier: 1.0, pitchRoughness: 0.86 },
  lluvia: { id: 'lluvia', label: 'Lluvia Táctica', fogMultiplier: 1.55, pitchRoughness: 0.26 },
  niebla: { id: 'niebla', label: 'Bruma Matinal', fogMultiplier: 2.25, pitchRoughness: 0.62 },
};

export const PITCH_DRILLS: Array<{ id: PitchDrillId; label: string; subtitle: string }> = [
  { id: 'rondo', label: 'Rondo 6v3', subtitle: 'Circulación y presión tras pérdida en vivo' },
  { id: '4-3-3', label: 'Sistema 4-3-3', subtitle: 'Amplitud ofensiva y triángulos por banda' },
  { id: '4-4-2', label: 'Sistema 4-4-2', subtitle: 'Doble bloque compacto y transición rápida' },
  { id: '3-5-2', label: 'Sistema 3-5-2', subtitle: 'Carrileros altos y superioridad interior' },
];

// Normalized pitch coordinates (-50..50 X, -32..32 Z relative to stadium center)
export const FORMATION_SHAPES_3D: Record<
  Exclude<PitchDrillId, 'rondo'>,
  Array<{ x: number; z: number; role: string; num: number }>
> = {
  '4-3-3': [
    { x: -46, z: 0, role: 'ARQ', num: 1 },
    { x: -24, z: -20, role: 'LD', num: 4 },
    { x: -27, z: -7, role: 'DFC', num: 2 },
    { x: -27, z: 7, role: 'DFC', num: 6 },
    { x: -24, z: 20, role: 'LI', num: 3 },
    { x: -7, z: 0, role: 'MCD', num: 5 },
    { x: 4, z: -12, role: 'MC', num: 8 },
    { x: 6, z: 12, role: 'ENG', num: 10 },
    { x: 26, z: -18, role: 'ED', num: 7 },
    { x: 31, z: 0, role: 'DC', num: 9 },
    { x: 26, z: 18, role: 'EI', num: 11 },
  ],
  '4-4-2': [
    { x: -46, z: 0, role: 'ARQ', num: 1 },
    { x: -25, z: -21, role: 'LD', num: 4 },
    { x: -28, z: -8, role: 'DFC', num: 2 },
    { x: -28, z: 8, role: 'DFC', num: 6 },
    { x: -25, z: 21, role: 'LI', num: 3 },
    { x: 0, z: -20, role: 'MD', num: 7 },
    { x: -4, z: -7, role: 'MC', num: 5 },
    { x: -4, z: 7, role: 'MC', num: 8 },
    { x: 0, z: 20, role: 'MI', num: 11 },
    { x: 27, z: -7, role: 'DC', num: 9 },
    { x: 27, z: 7, role: 'SD', num: 10 },
  ],
  '3-5-2': [
    { x: -46, z: 0, role: 'ARQ', num: 1 },
    { x: -27, z: -15, role: 'STP', num: 2 },
    { x: -30, z: 0, role: 'LIB', num: 6 },
    { x: -27, z: 15, role: 'STP', num: 3 },
    { x: 2, z: -24, role: 'CRD', num: 7 },
    { x: -6, z: -8, role: 'MC', num: 5 },
    { x: 8, z: 0, role: 'ENG', num: 10 },
    { x: -6, z: 8, role: 'MC', num: 8 },
    { x: 2, z: 24, role: 'CRI', num: 11 },
    { x: 28, z: -8, role: 'DC', num: 9 },
    { x: 28, z: 8, role: 'DC', num: 19 },
  ],
};

export const COMPLEX_ZONES: ComplexZoneInfo[] = [
  {
    id: 'general',
    name: 'Ciudad Deportiva 360°',
    subtitle: 'Panorámica maestra del complejo y metrópolis circundante',
    areaLabel: 'Ciudad & Campus Completo',
    capacityLabel: '8 Áreas Multideporte + Ciudad',
    dimensionsLabel: '540m × 520m',
    description:
      'Metrópolis deportiva completa con estadio FIFA central, piletas olímpicas a cielo abierto, complejo de tenis y pádel, canchas de básquet, vóley, rugby, hockey, handball, pista de atletismo, gimnasio VBT, skatepark, helipuerto y avenida urbana con tráfico vivo.',
    equipment: [
      'Estadio FIFA + 8 disciplinas deportivas sin solapamientos',
      'Complejo Acuático a cielo abierto + nadadores animados',
      'Avenidas perimetrales con buses, autos y farolas LED',
      'Rascacielos urbanos, torre de TV, parque y lago norte',
    ],
    cameraPos: [-98, 76, 134],
    cameraTarget: [0, 2, 10],
    beaconPos: [-8, 10.5, -26],
    accentColor: '#2E8B6D',
    linkedModuleId: 'turnos',
    linkedActionLabel: 'Reservar Espacios',
    secondaryModuleId: 'comando_vivo',
    secondaryActionLabel: 'Radar Vivo',
  },
  {
    id: 'estadio',
    name: 'Estadio Central FIFA',
    subtitle: 'Cancha profesional con sistemas en vivo y tribunas despejadas',
    areaLabel: 'Fútbol & Competición',
    capacityLabel: '22 Jugadores + Público',
    dimensionsLabel: '105m × 68m',
    description:
      'Campo principal de césped natural rayado con simulación táctica en vivo (Rondo / 4-3-3 / 4-4-2 / 3-5-2), arcos reglamentarios, banderines, bancos de suplentes y torres lumínicas sin obstrucción a sectores vecinos.',
    equipment: [
      'Arcos reglamentarios 7.32m × 2.44m',
      '4 Torres LED estadio con haces nocturnos',
      'Tribunas Norte & Sur con público animado',
      'Tercios, grillas y líneas de pase en vivo',
    ],
    cameraPos: [-34, 26, 36],
    cameraTarget: [-8, 1.5, -26],
    beaconPos: [-8, 8.2, -26],
    accentColor: '#2E8B6D',
    linkedModuleId: 'tactica',
    linkedActionLabel: 'Abrir Pizarra 3D',
    secondaryModuleId: 'videolab',
    secondaryActionLabel: 'Analizar en VideoLab',
  },
  {
    id: 'natacion',
    name: 'Complejo Acuático & Piletas',
    subtitle: 'Pileta olímpica abierta + piscina de hidroterapia y clavados',
    areaLabel: 'Natación & Recovery',
    capacityLabel: '8 Carriles Olímpicos',
    dimensionsLabel: '36m × 48m',
    description:
      'Sector acuático completamente a cielo abierto sin techos ni muros que lo tapen, equipado con pileta semiolímpica de 8 carriles, andariveles flotantes, partidores, trampolines, pileta de descarga y nadadores en acción.',
    equipment: [
      'Pileta Olímpica 8 carriles con nadadores animados',
      'Piscina auxiliar de hidroterapia & recuperación',
      'Partidores numerados, trampolines y silla guardavidas',
      'Solárium perimetral con reposeras y sombrillas',
    ],
    cameraPos: [108, 22, -4],
    cameraTarget: [78, 1.2, -28],
    beaconPos: [78, 7.6, -28],
    accentColor: '#2B8499',
    linkedModuleId: 'entrenamientos',
    linkedActionLabel: 'Plan Acuático',
    secondaryModuleId: 'ficha_medica',
    secondaryActionLabel: 'Hidroterapia',
  },
  {
    id: 'tenis_padel',
    name: 'Tenis & Pádel Club',
    subtitle: '2 Canchas de Tenis (Hard & Polvo) + 2 Canchas de Pádel',
    areaLabel: 'Deportes de Raqueta',
    capacityLabel: '4 Canchas Activas',
    dimensionsLabel: '28m × 64m',
    description:
      'Polo oeste de raquetas con cancha rápida azul, cancha de polvo de ladrillo batido con silla de juez y dos pistas de pádel acristaladas listas para partidos y entrenamientos.',
    equipment: [
      'Cancha Tenis Hardcourt Azul + silla umpire',
      'Cancha Tenis Polvo de Ladrillo reglamentaria',
      '2 Pistas de Pádel con cerramiento vidriado',
      'Pelota y tenistas en peloteo dinámico',
    ],
    cameraPos: [-112, 22, -4],
    cameraTarget: [-84, 1.2, -26],
    beaconPos: [-84, 7.5, -26],
    accentColor: '#C68A32',
    linkedModuleId: 'turnos',
    linkedActionLabel: 'Turnos Raqueta',
    secondaryModuleId: 'personas',
    secondaryActionLabel: 'Plantel Tenis',
  },
  {
    id: 'auxiliar',
    name: 'Polideportivo & Atletismo',
    subtitle: 'Básquet, Vóley, Rugby, Hockey, Handball y Pista 6 Carriles',
    areaLabel: 'Multideporte Exterior',
    capacityLabel: '6 Disciplinas Activas',
    dimensionsLabel: '168m × 52m',
    description:
      'Franja sur multideporte completamente despejada: canchas exteriores de básquet y vóley, campo de rugby/hockey con postes H, cancha de handball/futsal, circuito de agilidad y recta de atletismo con cajón de salto.',
    equipment: [
      'Cancha de Básquet + Cancha de Vóley con red',
      'Campo de Rugby/Hockey (arcos H) + Handball',
      'Recta Tartán 6 carriles + salto en largo',
      'Circuito de escalera, vallas y slalom',
    ],
    cameraPos: [-48, 28, 108],
    cameraTarget: [-34, 1.5, 66],
    beaconPos: [-24, 7.8, 62],
    accentColor: '#5A9BE2',
    linkedModuleId: 'abp_balon_parado',
    linkedActionLabel: 'Estrategia ABP',
    secondaryModuleId: 'categorias',
    secondaryActionLabel: 'Ver Categorías',
  },
  {
    id: 'gimnasio',
    name: 'Gimnasio VBT, Skate & Helipuerto',
    subtitle: 'Pabellón de fuerza + pista skatepark + streetball 3x3 + helipuerto',
    areaLabel: 'Fuerza & Arena Urbana',
    capacityLabel: '24 Atletas + Helipuerto',
    dimensionsLabel: '86m × 38m',
    description:
      'Pabellón acristalado de fuerza con racks olímpicos y barra VBT animada junto al sector urbano con skatepark de rampas, cancha 3x3 y helipuerto de traslados médicos.',
    equipment: [
      '3 Racks Olímpicos con barra VBT sincronizada',
      'Pista indoor sprint + cintas + tablero telemetría',
      'Skatepark con rampas, bowl y streetball 3x3',
      'Helipuerto H con helicóptero sanitario',
    ],
    cameraPos: [44, 20, 102],
    cameraTarget: [46, 2.2, 62],
    beaconPos: [26, 10.2, 62],
    accentColor: '#C68A32',
    linkedModuleId: 'ejercicios',
    linkedActionLabel: 'Biblioteca Ejercicios',
    secondaryModuleId: 'entrenamientos',
    secondaryActionLabel: 'Sesiones Fuerza',
  },
  {
    id: 'medico_video',
    name: 'Ala Médica & VideoLab',
    subtitle: 'Kinesiología, crioterapia, holograma táctico y punto DEA',
    areaLabel: 'Salud & Ciencias',
    capacityLabel: '8 Boxes / Sala Táctica',
    dimensionsLabel: '22m × 28m',
    description:
      'Módulo técnico-sanitario al sur del complejo acuático con proyección holográfica táctica 3D, camilla kinesiológica, cápsula de crioterapia y estación DEA conectada.',
    equipment: [
      'Mesa táctica con holograma 3D rotatorio',
      'Camilla kinesiológica & box de evaluación',
      'Cápsula de crioterapia / recovery',
      'Puesto DEA y acceso directo al helipuerto',
    ],
    cameraPos: [104, 15, 38],
    cameraTarget: [78, 2.2, 18],
    beaconPos: [78, 8.2, 18],
    accentColor: '#C83246',
    linkedModuleId: 'ficha_medica',
    linkedActionLabel: 'Salud & Kinesiología',
    secondaryModuleId: 'emergencias',
    secondaryActionLabel: 'Protocolo SOS / DEA',
  },
  {
    id: 'plaza_escudo',
    name: 'Plaza Central & Ciudad',
    subtitle: 'Monolito del club, fuente iluminada y distrito urbano 360°',
    areaLabel: 'Acceso & Metrópolis',
    capacityLabel: 'Avenida + Tráfico Vivo',
    dimensionsLabel: 'Avenida 4 Carriles',
    description:
      'Explanada peatonal central conectando la tribuna sur con todas las canchas multideporte, rodeada por una ciudad completa con edificios iluminados, buses, autos, lago y parques.',
    equipment: [
      'Monolito institucional con escudo 3D biselado',
      'Fuente circular con chorros animados',
      'Avenida urbana perimetral con vehículos en ruta',
      'Skyline nocturno, torre de TV y lago parque',
    ],
    cameraPos: [-22, 12, 54],
    cameraTarget: [-8, 2.5, 31],
    beaconPos: [-8, 7.2, 31],
    accentColor: '#735EC2',
    linkedModuleId: 'turnos',
    linkedActionLabel: 'Agenda de Turnos',
    secondaryModuleId: 'eventos',
    secondaryActionLabel: 'Eventos del Club',
  },
];

const BOOKMARKS_KEY = 'sportpro_exp3d_bookmarks_v1';
const CHALLENGE_KEY = 'sportpro_exp3d_challenge_v1';

export function loadSavedBookmarks(institutionId: string): ExperienciaCameraBookmark[] {
  try {
    const raw = localStorage.getItem(`${BOOKMARKS_KEY}_${institutionId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveBookmarks(institutionId: string, list: ExperienciaCameraBookmark[]): void {
  try {
    setCloudLocalItem(`${BOOKMARKS_KEY}_${institutionId}`, JSON.stringify(list));
  } catch {
    // ignore storage quota
  }
}

export function loadChallengeRecord(institutionId: string): ChallengeRecord {
  try {
    const raw = localStorage.getItem(`${CHALLENGE_KEY}_${institutionId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.bestScore === 'number') return parsed;
    }
  } catch {
    // ignore
  }
  return { bestScore: 0, bestStreak: 0, totalHits: 0, lastUpdated: '' };
}

export function saveChallengeRecord(institutionId: string, record: ChallengeRecord): void {
  try {
    setCloudLocalItem(`${CHALLENGE_KEY}_${institutionId}`, JSON.stringify(record));
  } catch {
    // ignore
  }
}

// 100% Procedural Web Audio API SFX (zero external file dependencies)
let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume();
  }
  return sharedAudioCtx;
}

export function play3DSoundEffect(
  kind: 'click' | 'kick' | 'hit' | 'whistle' | 'measure' | 'save' | 'whoosh',
  enabled: boolean
): void {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (kind === 'click' || kind === 'measure') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(kind === 'measure' ? 760 : 540, now);
      osc.frequency.exponentialRampToValueAtTime(kind === 'measure' ? 1120 : 680, now + 0.08);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    } else if (kind === 'whoosh') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.16);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
    } else if (kind === 'kick') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(175, now);
      osc.frequency.exponentialRampToValueAtTime(45, now + 0.14);
      gain.gain.setValueAtTime(0.26, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (kind === 'save') {
      // Goalkeeper parry thud
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.18);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
    } else if (kind === 'hit') {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const t = now + idx * 0.055;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.11, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.22);
      });
    } else if (kind === 'whistle') {
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2850, now);
      lfo.frequency.setValueAtTime(38, now);
      lfoGain.gain.setValueAtTime(110, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      lfo.start(now);
      osc.stop(now + 0.28);
      lfo.stop(now + 0.28);
    }
  } catch {
    // ignore audio block
  }
}
