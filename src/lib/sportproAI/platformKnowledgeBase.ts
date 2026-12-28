import { SYSTEM_AREAS, SYSTEM_MODULES } from '../../data/catalog.ts';
import { ATHLONIX_ORG_PROFILES } from '../../data/athlonixOrgCatalog.ts';
import { ATHLONIX_ROLE_PROFILES } from '../../data/athlonixRoleCatalog.ts';
import { CURATED_HELP_ARTICLES } from '../../data/helpCatalog.ts';
import { ALL_PLATFORM_FUNCTIONS } from '../platformCatalogExplorer.ts';

/* ============================================================================
 * SPORTPRO AI CENTRAL — Inventario Dinámico Real de la Plataforma
 * Construido automáticamente desde el catálogo real de SportPro (sin módulos
 * ficticios ni capacidades inventadas).
 * ============================================================================ */

export interface PlatformModuleDoc {
  id: string;
  areaId: string;
  areaName: string;
  areaShortName: string;
  title: string;
  shortTitle: string;
  description: string;
  keywords: string[];
  allowedRoles: string[];
  highlighted: boolean;
  implemented: boolean;
  functionsCount: number;
  howToSteps: string[];
  keyIndicators: Array<{ name: string; meaning: string }>;
  helpSummary?: string;
}

export interface PlatformKnowledgeSnapshot {
  syncedAtISO: string;
  totalAreas: number;
  totalModules: number;
  totalFunctions: number;
  totalOrgProfiles: number;
  totalRoleProfiles: number;
  totalHelpArticles: number;
  modulesById: Map<string, PlatformModuleDoc>;
  modules: PlatformModuleDoc[];
  areas: Array<{
    id: string;
    number: number;
    name: string;
    shortName: string;
    description: string;
    moduleCount: number;
    superadminOnly: boolean;
  }>;
}

function normalize(text: string): string {
  return (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

const FUNCTIONAL_GUIDES: Record<
  string,
  {
    steps: string[];
    indicators: Array<{ name: string; meaning: string }>;
  }
> = {
  planificaciones: {
    steps: [
      'Ingresá a "Entrenamiento y Táctica" → "Planificaciones y Periodización".',
      'Elegí la disciplina y categoría correspondiente en el selector superior.',
      'Creá un Macrociclo o seleccioná un plan activo y agregá Mesociclos y Microciclos (MD-4 a MD+1).',
      'En cada sesión cargá los bloques, ejercicios desde la Biblioteca y el RPE/duración objetivo.',
      'Usá la pestaña "Seguimiento" o "Resumen Ejecutivo" para comparar lo planificado vs. lo ejecutado.',
    ],
    indicators: [
      { name: 'sRPE (UA)', meaning: 'Carga interna estimada = RPE (1–10) × duración en minutos.' },
      { name: 'ACWR', meaning: 'Relación entre carga aguda (7 días) y crónica (28 días). Rango seguro: 0.80 a 1.30.' },
    ],
  },
  asistencia: {
    steps: [
      'Ingresá a "Operación Diaria" → "Asistencia".',
      'Seleccioná la fecha, sede, disciplina/categoría o turno correspondiente.',
      'Marcá presentes (P), tardanzas (T) o ausentes (A) en la planilla, o activá el Portal QR para escaneo rápido.',
      'Los registros QR se sincronizan automáticamente con el backend de SportPro y alimentan los indicadores de presentismo.',
      'Exportá la planilla oficial desde el botón de exportación cuando necesites resguardo administrativo.',
    ],
    indicators: [
      { name: '% Presentismo', meaning: 'Proporción de presentes + tardanzas sobre el total convocado en el período.' },
      { name: 'Check-in QR', meaning: 'Registro trazable vía QR Móvil, Pantalla TV o Kiosko.' },
    ],
  },
  videolab: {
    steps: [
      'Abrí "Entrenamiento y Táctica" → "VideoAnálisis PRO / VideoLab".',
      'Subí o seleccioná un video de partido o entrenamiento desde la Biblioteca del módulo.',
      'Utilizá el etiquetador de eventos (pases, tiros, transiciones, presión) para crear clips sobre la línea de tiempo.',
      'Activá las herramientas de Telestrator para dibujar líneas, zonas y flechas sobre cuadros específicos.',
      'En el panel "Seguimiento de Jugadores" revisá el mapa de cancha, el análisis colectivo y armá playlists o informes.',
    ],
    indicators: [
      { name: 'Clips etiquetados', meaning: 'Fragmentos de video vinculados a evento, minuto y jugador/equipo.' },
      { name: 'Playlists tácticas', meaning: 'Recopilaciones ordenadas para charla de vestuario o revisión individual.' },
    ],
  },
  tactica: {
    steps: [
      'Ingresá a "Entrenamiento y Táctica" → "Pizarra Táctica PRO".',
      'Elegí el deporte, sistema de juego o formación base en el lienzo 2D o el escenario 3D.',
      'Ubicá jugadores, rivales y balón, y definí movimientos o flechas tácticas por fotograma.',
      'Armá secuencias animadas en el panel de Secuencias y reproducí la jugada paso a paso.',
      'Vinculá la tarea táctica directamente a una sesión o a la Biblioteca de Ejercicios.',
    ],
    indicators: [
      { name: 'Fotogramas / Secuencia', meaning: 'Pasos encadenados que componen la animación táctica de la jugada.' },
    ],
  },
  evaluaciones: {
    steps: [
      'Ingresá a "Rendimiento y Salud" → "Evaluaciones Físicas PRO".',
      'Seleccioná la batería de test (Cooper, sprint/velocidad, agilidad, fuerza/potencia, salto CMJ, etc.).',
      'Elegí la categoría o deportista y cargá la fecha y marcas obtenidas.',
      'Consultá la evolución histórica, comparativas internas y percentiles dentro de la misma categoría.',
    ],
    indicators: [
      { name: 'CMJ / Simetría LSI%', meaning: 'Altura de salto contramovimiento e índice bilateral de fuerza.' },
      { name: 'VAM', meaning: 'Velocidad aeróbica máxima estimada en km/h según test de distancia/tiempo.' },
    ],
  },
  personas: {
    steps: [
      'Abrí "Personas y Plantel" → "Personas / Plantel".',
      'Usá los filtros por tipo de perfil (Deportista, Socio Gym, Cuerpo Técnico, Staff Salud, Familias), disciplina o categoría.',
      'El padrón central aplica deduplicación y separa los datos de directorio de los expedientes privados protegidos.',
      'Para aprobar nuevas solicitudes de ingreso, abrí la pestaña "Solicitudes" o el módulo "Aprobación de Usuarios".',
    ],
    indicators: [
      { name: 'Habilitación', meaning: 'Estado operativo del legajo (Habilitado, Activo, Rehabilitación, Suspendido).' },
      { name: 'Protección Menores', meaning: 'Los legajos de menores restringen datos personales y exigen tutor verificado.' },
    ],
  },
  categorias: {
    steps: [
      'Ingresá a "Personas y Plantel" → "Disciplinas y Categorías".',
      'Creá o editá disciplinas (Fútbol, Básquet, Tenis, Natación, Gimnasio, etc.).',
      'Dentro de cada disciplina creá categorías, divisiones o grupos con su rango de edad y cupo.',
      'Las categorías se sincronizan con Personas, Planificaciones, Entrenamientos y Biblioteca de Ejercicios.',
    ],
    indicators: [
      { name: 'Categorías activas', meaning: 'Divisiones habilitadas y no archivadas vinculadas a cada disciplina.' },
    ],
  },
  entrenamientos: {
    steps: [
      'Abrí "Entrenamiento y Táctica" → "Entrenamientos / Training Lab".',
      'Creá una sesión diaria indicando deporte, categoría, duración, intensidad y objetivo principal.',
      'Armá bloques (Activación, Neuromuscular, Núcleo, Vuelta a la calma) con ejercicios de la Biblioteca.',
      'Usá los cronómetros integrados, pizarra rápida o vista previa antes de marcar la sesión como Finalizada.',
    ],
    indicators: [
      { name: 'Carga planificada', meaning: 'Volumen total en minutos × RPE objetivo de la sesión.' },
    ],
  },
  finanzas: {
    steps: [
      'Ingresá a "Administración y Finanzas" para acceder a Tesorería, Cuotas, Arqueo de Caja, POS y Reportes.',
      'Configurá planes, vencimientos y estados de cuotas en ARS$.',
      'Controlá ingresos/egresos por disciplina y sede y exportá planillas Excel desde el módulo.',
    ],
    indicators: [
      { name: 'Morosidad', meaning: 'Porcentaje de cuotas pendientes o vencidas sobre el padrón activo.' },
      { name: 'Margen operativo', meaning: 'Ingresos percibidos menos honorarios y costos fijos asignados.' },
    ],
  },
  turnos: {
    steps: [
      'Abrí "Operación Diaria" → "Turnos y Reservas".',
      'Elegí el espacio, cancha, sala o clase grupal y verificá disponibilidad en tiempo real.',
      'Confirmá la reserva dentro del cupo permitido o sumate a la lista de espera si está completa.',
    ],
    indicators: [
      { name: 'Ocupación %', meaning: 'Cupos reservados sobre capacidad máxima del espacio/horario.' },
    ],
  },
  superadmin_ultra: {
    steps: [
      'Exclusivo de Superadministrador: abrí "Administración de Plataforma" → "Centro de Control Ultra 3.0".',
      'Gestioná diseño visual, menús por rol, módulos no-code, botones rápidos, automatizaciones y seguridad.',
      'Publicá cambios de borrador en vivo o revertí versiones desde el historial.',
    ],
    indicators: [
      { name: 'Versión Live', meaning: 'Identificador de publicación vigente aplicado a las sedes.' },
    ],
  },
};

let cachedKnowledge: PlatformKnowledgeSnapshot | null = null;

export function buildPlatformKnowledgeSnapshot(): PlatformKnowledgeSnapshot {
  const areaById = new Map(SYSTEM_AREAS.map((a) => [a.id, a]));
  const fnCountsByModule = new Map<string, number>();
  for (const fn of ALL_PLATFORM_FUNCTIONS) {
    fnCountsByModule.set(fn.hostModuleId, (fnCountsByModule.get(fn.hostModuleId) || 0) + 1);
  }

  const helpByModuleId = new Map<string, string>();
  for (const art of CURATED_HELP_ARTICLES) {
    if (art.moduleId && !helpByModuleId.has(art.moduleId)) {
      helpByModuleId.set(art.moduleId, art.whatIsIt);
    }
  }

  const modulesById = new Map<string, PlatformModuleDoc>();
  const modules: PlatformModuleDoc[] = SYSTEM_MODULES.map((m) => {
    const area = areaById.get(m.areaId);
    const guide = FUNCTIONAL_GUIDES[m.id];
    const helpSummary = helpByModuleId.get(m.id);
    const doc: PlatformModuleDoc = {
      id: m.id,
      areaId: m.areaId,
      areaName: area?.name || 'General',
      areaShortName: area?.shortName || 'General',
      title: m.title,
      shortTitle: m.shortTitle,
      description: m.description,
      keywords: m.keywords || [],
      allowedRoles: m.allowedRoles || [],
      highlighted: Boolean(m.highlighted),
      implemented: true,
      functionsCount: fnCountsByModule.get(m.id) || 0,
      howToSteps: guide?.steps || [
        `Ingresá al área "${area?.name || 'SportPro'}" y abrí el módulo "${m.title}".`,
        `Revisá el propósito del módulo: ${m.description}`,
        'Si necesitás una guía paso a paso detallada, consultá también el Centro de Información y Ayuda (ⓘ).',
      ],
      keyIndicators: guide?.indicators || [],
      helpSummary,
    };
    modulesById.set(m.id, doc);
    return doc;
  });

  const moduleCountsByArea = new Map<string, number>();
  for (const m of SYSTEM_MODULES) {
    moduleCountsByArea.set(m.areaId, (moduleCountsByArea.get(m.areaId) || 0) + 1);
  }

  const areas = SYSTEM_AREAS.map((a) => ({
    id: a.id,
    number: a.number,
    name: a.name,
    shortName: a.shortName,
    description: a.description,
    moduleCount: moduleCountsByArea.get(a.id) || 0,
    superadminOnly: Boolean(a.superadminOnly),
  }));

  cachedKnowledge = {
    syncedAtISO: new Date().toISOString(),
    totalAreas: SYSTEM_AREAS.length,
    totalModules: SYSTEM_MODULES.length,
    totalFunctions: ALL_PLATFORM_FUNCTIONS.length,
    totalOrgProfiles: ATHLONIX_ORG_PROFILES.length,
    totalRoleProfiles: ATHLONIX_ROLE_PROFILES.length,
    totalHelpArticles: CURATED_HELP_ARTICLES.length,
    modulesById,
    modules,
    areas,
  };

  return cachedKnowledge;
}

export function getPlatformKnowledge(): PlatformKnowledgeSnapshot {
  return cachedKnowledge || buildPlatformKnowledgeSnapshot();
}

export function searchPlatformModules(queryText: string, limit = 5): PlatformModuleDoc[] {
  const kb = getPlatformKnowledge();
  const q = normalize(queryText);
  if (!q) return [];

  const tokens = q.split(/\s+/).filter((t) => t.length >= 2);
  const scored = kb.modules.map((m) => {
    let score = 0;
    const nTitle = normalize(m.title);
    const nShort = normalize(m.shortTitle);
    const nId = normalize(m.id);
    const nDesc = normalize(m.description);
    const nArea = normalize(m.areaName);
    const nKw = m.keywords.map(normalize).join(' ');

    if (nTitle.includes(q) || nShort.includes(q) || nId === q) score += 18;
    if (/(videoanalisis|video analisis|videolab|tracking)/.test(q) && m.id === 'videolab') score += 30;
    if (/(pizarra|tactica|formacion|jugada)/.test(q) && m.id === 'tactica') score += 28;
    if (/(planificacion|periodizacion|macrociclo|microciclo|mesociclo)/.test(q) && m.id === 'planificaciones') score += 28;
    if (/(asistencia|presentismo|qr)/.test(q) && m.id === 'asistencia') score += 26;
    if (/(evaluacion|test fisico|cooper|cmj|sprint)/.test(q) && (m.id === 'evaluaciones' || m.id === 'banco_pruebas_fisicas')) score += 26;
    if (/(entrenamiento|sesion|rutina|training lab)/.test(q) && m.id === 'entrenamientos') score += 22;
    if (/(categoria|disciplina|division)/.test(q) && m.id === 'categorias') score += 24;
    if (/(persona|padron|deportista|plantel)/.test(q) && m.id === 'personas') score += 22;
    if (/(reserva|turno|cancha)/.test(q) && m.id === 'turnos') score += 22;
    if (/(cuota|finanza|pago|caja|tesoreria)/.test(q) && m.areaId === 'area_finanzas') score += 16;
    if (/(ayuda|manual|tutorial)/.test(q) && m.id === 'centro_ayuda') score += 22;
    if (/(ultra|editor vivo|no-code)/.test(q) && m.id === 'superadmin_ultra') score += 26;
    if (/(emergencia|sos|rcp|112)/.test(q) && m.id === 'emergencias') score += 24;

    for (const tok of tokens) {
      if (nTitle.includes(tok)) score += 6;
      if (nShort.includes(tok)) score += 5;
      if (nKw.includes(tok)) score += 4;
      if (nArea.includes(tok)) score += 2;
      if (nDesc.includes(tok)) score += 1.5;
    }

    if (m.highlighted && score > 0) score += 2;
    return { mod: m, score };
  });

  return scored
    .filter((x) => x.score >= 4)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.mod);
}

export function describeSportProOverview(): string {
  const kb = getPlatformKnowledge();
  return `SPORTPRO UNIVERSE es un sistema operativo integral multi-institución para clubes deportivos, gimnasios, academias, escuelas deportivas, federaciones y centros de alto rendimiento. Actualmente implementa ${kb.totalAreas} áreas funcionales, ${kb.totalModules} módulos reales, ${kb.totalFunctions.toLocaleString('es-AR')} funciones internas catalogadas, ${kb.totalOrgProfiles} perfiles institucionales y ${kb.totalRoleProfiles} perfiles de rol (con separación estricta multi-institución, protección de menores y privacidad clínica).`;
}
