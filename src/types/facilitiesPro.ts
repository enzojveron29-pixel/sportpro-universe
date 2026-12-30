export type FacilitySpaceType =
  | 'futbol_11'
  | 'futbol_9'
  | 'futbol_7'
  | 'futbol_5'
  | 'futbol_3'
  | 'futsal'
  | 'basquet'
  | 'voley'
  | 'hockey'
  | 'softbol'
  | 'beisbol'
  | 'piscina_olimpica'
  | 'piscina_semi'
  | 'piscina_recreativa'
  | 'gimnasio'
  | 'musculacion'
  | 'vestuarios'
  | 'duchas'
  | 'banos'
  | 'recepcion'
  | 'oficinas'
  | 'sala_reuniones'
  | 'consultorio'
  | 'estacionamiento'
  | 'pista_atletismo'
  | 'recreativo'
  | 'tribunas'
  | 'deposito'
  | 'acceso_pasillo'
  | 'personalizado';

export type FacilityProStatus =
  | 'Disponible'
  | 'Ocupado'
  | 'Reservado'
  | 'Mantenimiento'
  | 'Fuera de servicio';

export type FacilityProDiscipline =
  | 'Fútbol'
  | 'Futsal'
  | 'Básquet'
  | 'Vóley'
  | 'Hockey'
  | 'Sóftbol / Béisbol'
  | 'Natación'
  | 'Gimnasio / Fuerza'
  | 'Atletismo'
  | 'Servicios & Edificios'
  | 'Recreación';

export interface FacilityDoorSpec {
  id: string;
  label: string;
  wall: 'north' | 'south' | 'east' | 'west';
  offsetRatio: number; // 0..1 along wall
  widthM: number;
  heightM: number;
  isOpen?: boolean;
}

export interface FacilityLocation2D {
  x: number; // meters from west edge of complex
  y: number; // meters from north edge of complex
  width: number; // meters along X
  height: number; // meters along Y (Z in 3D)
  rotation: number; // degrees
  sector: string;
  floor: string;
  color: string;
}

export interface FacilityLocation3D {
  x: number; // meters relative to world center
  y: number; // elevation meters
  z: number; // meters relative to world center
  rotY: number; // radians
  scale: number;
}

export interface FacilityModel3DSpec {
  preset: string;
  customGlbUrl?: string;
  walkableInterior: boolean;
  hasRoof: boolean;
  wallColor: string;
  accentColor: string;
  doors: FacilityDoorSpec[];
}

export interface FacilityBookingConfiguration {
  minAdvanceHours: number;
  maxAdvanceDays: number;
  slotDurationMin: number;
  feeAmount: number;
  cancellationHours: number;
  priorityRole: string;
  allowReservations: boolean;
  isOutdoor: boolean;
}

export interface FacilityRecord {
  id: string;
  institutionId: string;
  code: string;
  name: string;
  type: FacilitySpaceType;
  discipline: FacilityProDiscipline;
  description: string;
  dimensions: {
    lengthM: number;
    widthM: number;
    heightM: number;
  };
  surface: string;
  capacity: number;
  occupied: number;
  status: FacilityProStatus;
  lighting: string;
  openingHours: string;
  responsible: string;
  hourlyRate: number;
  equipment: string[];
  location2D: FacilityLocation2D;
  location3D: FacilityLocation3D;
  model3D: FacilityModel3DSpec;
  configuration: FacilityBookingConfiguration;
}

export type FacilityAssetType =
  | 'arco_futbol'
  | 'aro_basquet'
  | 'red_voley'
  | 'arco_hockey'
  | 'maquina_gym'
  | 'rack_potencia'
  | 'cinta_correr'
  | 'bici_estatica'
  | 'banco_suplentes'
  | 'arbol'
  | 'palmera'
  | 'torre_luz'
  | 'tribuna'
  | 'puerta'
  | 'ventana'
  | 'mobiliario'
  | 'locker'
  | 'ducha'
  | 'vehiculo'
  | 'cartel_sportpro'
  | 'custom_glb';

export interface FacilityAssetRecord {
  id: string;
  facilityId: string;
  institutionId: string;
  assetType: FacilityAssetType;
  label: string;
  modelUrl?: string;
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number };
  scale: { x: number; y: number; z: number };
  configuration?: Record<string, string | number | boolean>;
}

export type FacilityReservationStatus =
  | 'Confirmada'
  | 'En curso'
  | 'Pendiente'
  | 'Cancelada'
  | 'Finalizada';

export interface FacilityReservationRecord {
  id: string;
  facilityId: string;
  facilityName: string;
  institutionId: string;
  userId: string;
  userName: string;
  activityId: string;
  activityTitle: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  durationMin: number;
  status: FacilityReservationStatus;
  responsible: string;
  cost: number;
  observations: string;
  createdAt: string;
}

export type FacilityMaintenanceIssueType =
  | 'Daños'
  | 'Roturas'
  | 'Iluminación'
  | 'Agua / Hidráulico'
  | 'Eléctrico'
  | 'Equipamiento'
  | 'Limpieza';

export type FacilityMaintenanceProStatus =
  | 'En condiciones'
  | 'Requiere revisión'
  | 'En mantenimiento'
  | 'Fuera de servicio';

export interface FacilityMaintenanceRecord {
  id: string;
  facilityId: string;
  facilityName: string;
  institutionId: string;
  responsibleId: string;
  responsibleName: string;
  issueType: FacilityMaintenanceIssueType;
  description: string;
  status: FacilityMaintenanceProStatus;
  lastInspectionDate: string;
  scheduledDate: string;
  createdAt: string;
  observations: string;
  associatedEquipment: string;
}

export interface LayoutPathSpec {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  kind: 'road' | 'walkway' | 'plaza' | 'track_lane';
  color: string;
}

export interface LayoutZoneSpec {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  kind: 'grass' | 'garden' | 'recreation' | 'bleacher_zone';
}

export interface BlueprintOverlaySpec {
  url: string;
  storagePath?: string;
  name: string;
  opacity: number;
  scale: number;
  offsetX: number;
  offsetY: number;
  visible: boolean;
}

export type RenderQualityPreset = 'auto' | 'ultra' | 'alta' | 'media' | 'baja';
export type TimeOfDayPreset = 'day' | 'sunset' | 'night';

export interface FacilityLayoutConfig {
  id: string;
  institutionId: string;
  worldWidthM: number;
  worldDepthM: number;
  floors: string[];
  sectors: string[];
  paths: LayoutPathSpec[];
  greenZones: LayoutZoneSpec[];
  perimeterFence: boolean;
  blueprintOverlay?: BlueprintOverlaySpec;
  environment3D: {
    timeOfDay: TimeOfDayPreset;
    quality: RenderQualityPreset;
    spawnPoint: { x: number; y: number; z: number };
    customAvatarModelPath?: string;
  };
  version: number;
  updatedAt: string;
}

export interface FacilityProStoreState {
  facilities: FacilityRecord[];
  assets: FacilityAssetRecord[];
  reservations: FacilityReservationRecord[];
  maintenance: FacilityMaintenanceRecord[];
  layout: FacilityLayoutConfig;
}

export interface FacilityPresetTemplate {
  type: FacilitySpaceType;
  label: string;
  discipline: FacilityProDiscipline;
  defaultWidthM: number;
  defaultHeightM: number;
  wallHeightM: number;
  surface: string;
  capacity: number;
  lighting: string;
  color: string;
  walkableInterior: boolean;
  hasRoof: boolean;
  isOutdoor: boolean;
  equipment: string[];
  description: string;
}

export const FACILITY_SPORTS_LIBRARY: FacilityPresetTemplate[] = [
  {
    type: 'futbol_11',
    label: 'Cancha Fútbol 11',
    discipline: 'Fútbol',
    defaultWidthM: 105,
    defaultHeightM: 68,
    wallHeightM: 0.4,
    surface: 'Césped híbrido FIFA Quality',
    capacity: 26,
    lighting: '4 Torres LED 1200 lux',
    color: '#1f7a3e',
    walkableInterior: false,
    hasRoof: false,
    isOutdoor: true,
    equipment: ['2 Arcos reglamentarios 7.32x2.44m', 'Bancos de suplentes', 'Banderines', 'Sistema riego'],
    description: 'Campo oficial FIFA de 105x68m con demarcación completa y perímetro cercado.',
  },
  {
    type: 'futbol_9',
    label: 'Cancha Fútbol 9',
    discipline: 'Fútbol',
    defaultWidthM: 76,
    defaultHeightM: 50,
    wallHeightM: 0.4,
    surface: 'Césped sintético monofilamento',
    capacity: 20,
    lighting: '4 Torres LED 800 lux',
    color: '#228b49',
    walkableInterior: false,
    hasRoof: false,
    isOutdoor: true,
    equipment: ['2 Arcos Fútbol 9', 'Redes de contención', 'Bancos técnicos'],
    description: 'Campo formativo y juvenil de Fútbol 9 con iluminación LED.',
  },
  {
    type: 'futbol_7',
    label: 'Cancha Fútbol 7',
    discipline: 'Fútbol',
    defaultWidthM: 55,
    defaultHeightM: 35,
    wallHeightM: 0.4,
    surface: 'Césped sintético FIFA Pro',
    capacity: 16,
    lighting: 'LED perimetral 600 lux',
    color: '#23944e',
    walkableInterior: false,
    hasRoof: false,
    isOutdoor: true,
    equipment: ['2 Arcos 6x2m', 'Red perimetral alta', 'Cronómetro'],
    description: 'Cancha de Fútbol 7 de alta rotación con césped sintético amortiguado.',
  },
  {
    type: 'futbol_5',
    label: 'Cancha Fútbol 5',
    discipline: 'Fútbol',
    defaultWidthM: 40,
    defaultHeightM: 22,
    wallHeightM: 0.4,
    surface: 'Césped sintético caucho',
    capacity: 12,
    lighting: 'LED 500 lux',
    color: '#27a156',
    walkableInterior: false,
    hasRoof: false,
    isOutdoor: true,
    equipment: ['2 Arcos 3x2m', 'Red techo y lateral', 'Marcador'],
    description: 'Cancha rápida de Fútbol 5 para torneos y recreación.',
  },
  {
    type: 'futbol_3',
    label: 'Jaula / Fútbol 3',
    discipline: 'Fútbol',
    defaultWidthM: 22,
    defaultHeightM: 14,
    wallHeightM: 0.4,
    surface: 'Césped sintético corto',
    capacity: 8,
    lighting: 'LED 400 lux',
    color: '#2bb05e',
    walkableInterior: false,
    hasRoof: false,
    isOutdoor: true,
    equipment: ['2 Mini arcos', 'Cerramiento perimetral'],
    description: 'Espacio reducido 3v3 para técnica individual y activación.',
  },
  {
    type: 'futsal',
    label: 'Cancha Futsal Indoor',
    discipline: 'Futsal',
    defaultWidthM: 42,
    defaultHeightM: 24,
    wallHeightM: 7.5,
    surface: 'Parquet deportivo / Poliuretano azul',
    capacity: 14,
    lighting: 'LED cubierta 900 lux',
    color: '#1d4ed8',
    walkableInterior: true,
    hasRoof: true,
    isOutdoor: false,
    equipment: ['2 Arcos Futsal 3x2m', 'Tablero electrónico', 'Bancos de suplentes'],
    description: 'Pabellón cubierto con superficie profesional de Futsal FIFA.',
  },
  {
    type: 'basquet',
    label: 'Estadio / Cancha Básquet',
    discipline: 'Básquet',
    defaultWidthM: 34,
    defaultHeightM: 22,
    wallHeightM: 8.5,
    surface: 'Parquet arce flotante FIBA',
    capacity: 24,
    lighting: 'LED arena 1000 lux',
    color: '#b45309',
    walkableInterior: true,
    hasRoof: true,
    isOutdoor: false,
    equipment: ['2 Jirafas FIBA blindex', 'Relojes 24s', 'Tribuna retráctil'],
    description: 'Pabellón indoor FIBA con parquet flotante y jirafas profesionales.',
  },
  {
    type: 'voley',
    label: 'Cancha de Vóley',
    discipline: 'Vóley',
    defaultWidthM: 26,
    defaultHeightM: 16,
    wallHeightM: 8,
    surface: 'Taraflex olímpico bicolor',
    capacity: 18,
    lighting: 'LED anti-deslumbramiento 800 lux',
    color: '#0284c7',
    walkableInterior: true,
    hasRoof: true,
    isOutdoor: false,
    equipment: ['Postes telescópicos', 'Red reglamentaria + antenas', 'Silla de árbitro'],
    description: 'Cancha reglamentaria FIVB con piso sintético de alto rebote controlado.',
  },
  {
    type: 'hockey',
    label: 'Cancha Hockey Césped',
    discipline: 'Hockey',
    defaultWidthM: 92,
    defaultHeightM: 56,
    wallHeightM: 0.4,
    surface: 'Alfombra de agua azul FIH',
    capacity: 26,
    lighting: '6 Torres LED 1100 lux',
    color: '#0369a1',
    walkableInterior: false,
    hasRoof: false,
    isOutdoor: true,
    equipment: ['2 Arcos Hockey con tabla fondo', 'Cañones de riego', 'Bancos cubiertos'],
    description: 'Campo sintético azul FIH de base hídrica con áreas de 23m y semicírculos.',
  },
  {
    type: 'softbol',
    label: 'Campo de Sóftbol',
    discipline: 'Sóftbol / Béisbol',
    defaultWidthM: 64,
    defaultHeightM: 64,
    wallHeightM: 0.4,
    surface: 'Polvo de ladrillo + césped natural',
    capacity: 24,
    lighting: 'Torres LED outfield 750 lux',
    color: '#a16207',
    walkableInterior: false,
    hasRoof: false,
    isOutdoor: true,
    equipment: ['Home plate y bases', 'Backstop malla', 'Dogouts local y visita'],
    description: 'Diamante de sóftbol con arcilla compactada y jardines delimitados.',
  },
  {
    type: 'beisbol',
    label: 'Campo de Béisbol',
    discipline: 'Sóftbol / Béisbol',
    defaultWidthM: 92,
    defaultHeightM: 92,
    wallHeightM: 0.4,
    surface: 'Infield arcilla roja + césped Bermuda',
    capacity: 30,
    lighting: 'Torres LED estadio 1200 lux',
    color: '#92400e',
    walkableInterior: false,
    hasRoof: false,
    isOutdoor: true,
    equipment: ['Montículo lanzador', 'Backstop', 'Dugouts', 'Pizarra entradas'],
    description: 'Campo completo de béisbol con diamante reglamentario y jaula de bateo.',
  },
  {
    type: 'piscina_olimpica',
    label: 'Piscina Olímpica 50m',
    discipline: 'Natación',
    defaultWidthM: 54,
    defaultHeightM: 28,
    wallHeightM: 0.5,
    surface: 'Cerámico antideslizante + vaso 50x25m',
    capacity: 50,
    lighting: 'LED subacuática y perimetral',
    color: '#3B7DDD',
    walkableInterior: false,
    hasRoof: false,
    isOutdoor: true,
    equipment: ['8 Corcheras anti-oleaje', 'Partidores FINA', 'Escaleras acero', 'Torpedo rescate'],
    description: 'Natatorio olímpico de 50m x 25m climatizado con 8 andariveles.',
  },
  {
    type: 'piscina_semi',
    label: 'Piscina Semiolímpica 25m',
    discipline: 'Natación',
    defaultWidthM: 30,
    defaultHeightM: 18,
    wallHeightM: 6.5,
    surface: 'Borde térmico + vaso 25x12.5m',
    capacity: 32,
    lighting: 'LED nave climatizada',
    color: '#2B8499',
    walkableInterior: true,
    hasRoof: true,
    isOutdoor: false,
    equipment: ['6 Corcheras', 'Partidores', 'Caldera térmica 28°C', 'Banco guarda-vidas'],
    description: 'Piscina climatizada cubierta de 25m para entrenamiento y recuperación.',
  },
  {
    type: 'piscina_recreativa',
    label: 'Piscina Recreativa / Recuperación',
    discipline: 'Natación',
    defaultWidthM: 20,
    defaultHeightM: 14,
    wallHeightM: 0.4,
    surface: 'Deck madera/travertino + agua templada',
    capacity: 24,
    lighting: 'LED ambiental',
    color: '#5A9BE2',
    walkableInterior: false,
    hasRoof: false,
    isOutdoor: true,
    equipment: ['Reposeras', 'Sombrillas', 'Ducha exterior'],
    description: 'Espejo de agua recreativo y zona de hidro-recuperación.',
  },
  {
    type: 'gimnasio',
    label: 'Gimnasio / Smart Gym',
    discipline: 'Gimnasio / Fuerza',
    defaultWidthM: 34,
    defaultHeightM: 22,
    wallHeightM: 6.2,
    surface: 'Caucho reciclado 20mm + turf sprint',
    capacity: 45,
    lighting: 'LED lineal 600 lux',
    color: '#C83246',
    walkableInterior: true,
    hasRoof: true,
    isOutdoor: false,
    equipment: ['4 Racks olímpicos VBT', 'Cintas y bicicletas', 'Espejos pared', 'Recepción Smart QR'],
    description: 'Centro de fuerza y acondicionamiento físico totalmente transitable en 3D.',
  },
  {
    type: 'musculacion',
    label: 'Sala de Musculación',
    discipline: 'Gimnasio / Fuerza',
    defaultWidthM: 24,
    defaultHeightM: 18,
    wallHeightM: 5.5,
    surface: 'Caucho alta densidad',
    capacity: 30,
    lighting: 'LED focal 550 lux',
    color: '#b91c1c',
    walkableInterior: true,
    hasRoof: true,
    isOutdoor: false,
    equipment: ['Mancuernas 2-50kg', 'Bancos regulables', 'Poleas duales'],
    description: 'Sala dedicada a hipertrofia, fuerza y peso libre.',
  },
  {
    type: 'vestuarios',
    label: 'Vestuarios & Lockers',
    discipline: 'Servicios & Edificios',
    defaultWidthM: 22,
    defaultHeightM: 14,
    wallHeightM: 4.2,
    surface: 'Porcelanato antideslizante',
    capacity: 36,
    lighting: 'LED cálido 400 lux',
    color: '#475569',
    walkableInterior: true,
    hasRoof: true,
    isOutdoor: false,
    equipment: ['Lockers NFC', 'Bancos de madera', 'Espejos y secadores'],
    description: 'Edificio de vestuarios transitables con bancos, lockers y zona húmeda.',
  },
  {
    type: 'duchas',
    label: 'Sector de Duchas',
    discipline: 'Servicios & Edificios',
    defaultWidthM: 12,
    defaultHeightM: 8,
    wallHeightM: 3.8,
    surface: 'Cerámico antideslizante R11',
    capacity: 16,
    lighting: 'LED estanco IP65',
    color: '#64748b',
    walkableInterior: true,
    hasRoof: true,
    isOutdoor: false,
    equipment: ['Boxes ducha individuales', 'Termotanques alta recuperación'],
    description: 'Módulo de duchas con ventilación mecánica y desagüe lineal.',
  },
  {
    type: 'banos',
    label: 'Baños Públicos',
    discipline: 'Servicios & Edificios',
    defaultWidthM: 10,
    defaultHeightM: 8,
    wallHeightM: 3.6,
    surface: 'Porcelanato sanitario',
    capacity: 12,
    lighting: 'LED automático',
    color: '#52525b',
    walkableInterior: true,
    hasRoof: true,
    isOutdoor: false,
    equipment: ['Sanitarios PMR accesibles', 'Lavabos'],
    description: 'Sanitarios accesibles para deportistas y público.',
  },
  {
    type: 'recepcion',
    label: 'Recepción & Acceso Central',
    discipline: 'Servicios & Edificios',
    defaultWidthM: 20,
    defaultHeightM: 14,
    wallHeightM: 5.0,
    surface: 'Microcemento pulido + alfombra acceso',
    capacity: 25,
    lighting: 'LED arquitectónico + cartel SportPro',
    color: '#B63A4E',
    walkableInterior: true,
    hasRoof: true,
    isOutdoor: false,
    equipment: ['Mostrador atención', 'Molinetes QR', 'Pantallas informativas'],
    description: 'Hall principal con control de accesos QR, acreditación y atención al socio.',
  },
  {
    type: 'oficinas',
    label: 'Oficinas Administrativas',
    discipline: 'Servicios & Edificios',
    defaultWidthM: 18,
    defaultHeightM: 12,
    wallHeightM: 4.0,
    surface: 'Vinílico acústico',
    capacity: 14,
    lighting: 'Paneles LED oficina',
    color: '#334155',
    walkableInterior: true,
    hasRoof: true,
    isOutdoor: false,
    equipment: ['Escritorios gerencia', 'Estaciones PC', 'Archivo'],
    description: 'Área de administración institucional, secretaría y coordinación.',
  },
  {
    type: 'sala_reuniones',
    label: 'Sala de Reuniones & Videoanálisis',
    discipline: 'Servicios & Edificios',
    defaultWidthM: 14,
    defaultHeightM: 10,
    wallHeightM: 4.0,
    surface: 'Alfombra modular acústica',
    capacity: 18,
    lighting: 'LED regulable',
    color: '#1e293b',
    walkableInterior: true,
    hasRoof: true,
    isOutdoor: false,
    equipment: ['Mesa directorio', 'Pantalla 85"', 'Pizarra táctica'],
    description: 'Sala técnica para charlas tácticas, videoanálisis y directorio.',
  },
  {
    type: 'consultorio',
    label: 'Consultorio Médico / Kinesiología',
    discipline: 'Servicios & Edificios',
    defaultWidthM: 16,
    defaultHeightM: 12,
    wallHeightM: 4.0,
    surface: 'Vinílico sanitario grado clínico',
    capacity: 8,
    lighting: 'LED clínico 6500K',
    color: '#0f766e',
    walkableInterior: true,
    hasRoof: true,
    isOutdoor: false,
    equipment: ['Camillas', 'Botiquín DEA', 'Escritorio clínico'],
    description: 'Centro de salud deportiva para evaluación médica, nutrición y kinesiología.',
  },
  {
    type: 'estacionamiento',
    label: 'Estacionamiento',
    discipline: 'Servicios & Edificios',
    defaultWidthM: 48,
    defaultHeightM: 26,
    wallHeightM: 0.2,
    surface: 'Asfalto demarcado',
    capacity: 60,
    lighting: 'Columnas LED viales',
    color: '#374151',
    walkableInterior: false,
    hasRoof: false,
    isOutdoor: true,
    equipment: ['Plazas demarcadas', 'Barreras acceso', 'Lugares PMR'],
    description: 'Playa de estacionamiento iluminada con dársenas y acceso vehicular.',
  },
  {
    type: 'pista_atletismo',
    label: 'Pista de Atletismo',
    discipline: 'Atletismo',
    defaultWidthM: 120,
    defaultHeightM: 76,
    wallHeightM: 0.3,
    surface: 'Tartán sintético rojo 8 andariveles',
    capacity: 50,
    lighting: 'Torres LED olímpicas',
    color: '#c2410c',
    walkableInterior: false,
    hasRoof: false,
    isOutdoor: true,
    equipment: ['8 Andariveles demarcados', 'Vallas', 'Foto-finish'],
    description: 'Óvalo de atletismo sintético de alta competencia.',
  },
  {
    type: 'recreativo',
    label: 'Espacio Recreativo & Quincho',
    discipline: 'Recreación',
    defaultWidthM: 28,
    defaultHeightM: 20,
    wallHeightM: 0.3,
    surface: 'Césped parque + deck pérgola',
    capacity: 40,
    lighting: 'Guirnaldas y balizas LED',
    color: '#15803d',
    walkableInterior: false,
    hasRoof: false,
    isOutdoor: true,
    equipment: ['Mesas picnic', 'Pérgolas', 'Bebederos'],
    description: 'Zona verde de esparcimiento familiar, hidratación y tercer tiempo.',
  },
  {
    type: 'tribunas',
    label: 'Tribunas / Gradas',
    discipline: 'Servicios & Edificios',
    defaultWidthM: 42,
    defaultHeightM: 12,
    wallHeightM: 6.0,
    surface: 'Hormigón prefabricado + butacas',
    capacity: 450,
    lighting: 'LED pasillos de evacuación',
    color: '#7f1d1d',
    walkableInterior: false,
    hasRoof: true,
    isOutdoor: true,
    equipment: ['Butacas numeradas', 'Barandas seguridad', 'Acceso PMR'],
    description: 'Gradería escalonada con cubierta metálica y butacas institucionales.',
  },
  {
    type: 'deposito',
    label: 'Depósito de Materiales',
    discipline: 'Servicios & Edificios',
    defaultWidthM: 14,
    defaultHeightM: 10,
    wallHeightM: 4.0,
    surface: 'Hormigón llaneado epoxi',
    capacity: 6,
    lighting: 'LED industrial',
    color: '#78716c',
    walkableInterior: true,
    hasRoof: true,
    isOutdoor: false,
    equipment: ['Estanterías metálicas', 'Jaulas de balones', 'Carros'],
    description: 'Depósito logístico para utilería, redes y equipamiento deportivo.',
  },
  {
    type: 'acceso_pasillo',
    label: 'Acceso / Portón / Pasillo',
    discipline: 'Servicios & Edificios',
    defaultWidthM: 14,
    defaultHeightM: 8,
    wallHeightM: 3.5,
    surface: 'Adoquín / Hormigón peinado',
    capacity: 20,
    lighting: 'Balizas LED acceso',
    color: '#57534e',
    walkableInterior: true,
    hasRoof: false,
    isOutdoor: true,
    equipment: ['Pórtico SportPro', 'Molinete acceso'],
    description: 'Corredor peatonal o pórtico de ingreso al complejo.',
  },
  {
    type: 'personalizado',
    label: 'Espacio Personalizado',
    discipline: 'Servicios & Edificios',
    defaultWidthM: 24,
    defaultHeightM: 18,
    wallHeightM: 4.5,
    surface: 'Superficie configurable',
    capacity: 20,
    lighting: 'LED estándar',
    color: '#735EC2',
    walkableInterior: true,
    hasRoof: true,
    isOutdoor: false,
    equipment: ['Equipamiento configurable'],
    description: 'Espacio polivalente personalizable para necesidades específicas.',
  },
];

export function getPresetForType(type: FacilitySpaceType): FacilityPresetTemplate {
  return (
    FACILITY_SPORTS_LIBRARY.find((p) => p.type === type) ||
    FACILITY_SPORTS_LIBRARY[FACILITY_SPORTS_LIBRARY.length - 1]
  );
}
