// ATHLONIX / SPORTPRO UNIVERSE — Motor Local 100% Gratuito de Asistencia Metodológica, Biomecánica y Operativa
// Cero APIs pagas, cero tokens externos, cero claves obligatorias.
// Soporta opcionalmente un modelo abierto local (Ollama) en backend si está configurado,
// con respaldo determinístico inmediato para que ninguna función se detenga jamás.

export interface FreeCopilotInput {
  prompt: string;
  moduleTitle?: string;
  institutionName?: string;
  userRole?: string;
}

export interface FreePlanningProposedBlock {
  name: string;
  durationMin: number;
  notes?: string;
  exercises?: Array<{
    name: string;
    sets?: number;
    reps?: string;
    restSec?: number;
    intensityLabel?: string;
    technicalCues?: string;
  }>;
}

export interface FreePlanningProposal {
  headline: string;
  analysis: string;
  recommendations: string[];
  missingFields?: string[];
  suggestedSession?: {
    title?: string;
    objective?: string;
    durationMin?: number;
    targetRpe?: number;
    coachNotes?: string;
    blocks?: FreePlanningProposedBlock[];
  };
  suggestedObjectives?: string[];
  suggestedCues?: string[];
}

export interface FreePlanningInput {
  action?: string;
  sport?: string;
  level?: string;
  institutionName?: string;
  prompt?: string;
  planContext?: string;
}

export interface FreeExerciseSheet {
  name?: string;
  nameEn?: string;
  discipline?: string;
  category?: string;
  exerciseType?: string;
  primaryObjective?: string;
  secondaryObjectives?: string[];
  difficulty?: string;
  muscleGroup?: string;
  primaryMuscles?: string[];
  secondaryMuscles?: string[];
  equipment?: string;
  movementPattern?: string;
  laterality?: string;
  isBodyweight?: boolean;
  description?: string;
  initialPosition?: string;
  stepByStep?: string[];
  breathing?: string;
  commonErrors?: string[];
  technicalRecommendations?: string;
  precautions?: string;
  recommendedSets?: number;
  recommendedReps?: string;
  recommendedLoad?: string;
  recommendedRest?: string;
  recommendedRpe?: number;
  recommendedRir?: number;
  recommendedTempo?: string;
}

export interface FreeExerciseProposalPayload {
  headline: string;
  analysis: string;
  suggestedSheet?: FreeExerciseSheet;
  suggestedCategories?: string[];
  suggestedTags?: string[];
  potentialDuplicates?: Array<{
    pairLabel: string;
    reason: string;
    recommendation: string;
  }>;
  proposedVariants?: Array<{
    name: string;
    nameEn?: string;
    relationLabel: string;
    equipment?: string;
    description?: string;
  }>;
  proposedProgressions?: Array<{
    level: string;
    exerciseName: string;
    requirement: string;
    objective: string;
  }>;
  recommendations: string[];
}

export interface FreeExerciseInput {
  action?: string;
  sport?: string;
  institutionName?: string;
  prompt?: string;
  libraryContext?: string;
}

export interface FreeTrainingLabProposal {
  headline: string;
  analysis: string;
  proposedTitle?: string;
  proposedSport?: string;
  proposedDurationMin?: number;
  proposedIntensity?: string;
  proposedMainObjective?: string;
  proposedSecondaryObjectives?: string[];
  proposedObservations?: string;
  proposedBlocks?: Array<{
    name: string;
    blockCategory?: string;
    durationMin?: number;
    objective?: string;
    colorHex?: string;
    exercises?: Array<{
      libraryId?: string;
      code?: string;
      name: string;
      exerciseType?: string;
      sets?: number;
      reps?: string;
      loadKg?: string;
      durationSec?: number;
      distanceMeters?: string;
      restSec?: number;
      rpeTarget?: number;
      intensityLabel?: string;
      technicalCues?: string;
      notes?: string;
    }>;
  }>;
  proposedCircuit?: {
    title: string;
    rounds?: number;
    workSec?: number;
    restSec?: number;
    roundRestSec?: number;
    stations?: Array<{
      stationNumber: number;
      exerciseName: string;
      equipment?: string;
      cues?: string;
    }>;
  };
  proposedMaterials?: Array<{
    name: string;
    quantity?: number;
    unit?: string;
    notes?: string;
  }>;
  detectedGaps?: string[];
  coachCues?: string[];
  recommendations: string[];
}

export interface FreeTrainingLabInput {
  action?: string;
  sport?: string;
  institutionName?: string;
  prompt?: string;
  sessionContext?: string;
  libraryCatalog?: string;
}

export const FREE_ENGINE_BOUNDARY_NOTE =
  'Motor determinístico local ATHLONIX (100% gratuito, sin consumo de APIs pagas). No emite diagnósticos médicos, prescripciones clínicas ni dietas terapéuticas automáticas.';

function normalizeText(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function safeJsonParse<T>(raw?: string): T | null {
  if (!raw || !raw.trim()) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function extractDurationMinutes(text: string, fallback = 75): number {
  const match = text.match(/(\d{2,3})\s*(?:min|minutos|m\b)/i);
  if (!match) return fallback;
  const val = Number(match[1]);
  return Number.isFinite(val) && val >= 20 && val <= 180 ? val : fallback;
}

function extractMdTag(text: string): string {
  const match = text.match(/\bMD\s*([+-]?\d)\b/i);
  if (!match) return '';
  return `MD${match[1].startsWith('+') || match[1].startsWith('-') ? match[1] : `-${match[1]}`}`.toUpperCase();
}

function hasClinicalIntent(normalizedPrompt: string): boolean {
  return /(diagnost|lesion|desgarro|fractura|rehabilit|tratamient|medicament|farmac|dieta clinic|patolog|sintoma|dolor agudo|prescribir)/.test(
    normalizedPrompt
  );
}

/* ========================= 1. COPILOTO CONTEXTUAL GRATUITO ========================= */

export function buildFreeCopilotReply(input: FreeCopilotInput): string {
  const prompt = (input.prompt || '').trim();
  const normPrompt = normalizeText(prompt);
  const normMod = normalizeText(input.moduleTitle || 'Panel Principal');
  const inst = input.institutionName || 'SPORTPRO UNIVERSE';
  const role = input.userRole || 'Staff';

  const sections: string[] = [
    `Copiloto Local ATHLONIX · ${inst} (${role}) · Módulo: ${input.moduleTitle || 'Panel Principal'}`,
  ];

  if (hasClinicalIntent(normPrompt)) {
    sections.push(
      'Límite profesional y privacidad: Este asistente operativo no genera diagnósticos médicos, tratamientos kinésicos ni dietas clínicas automáticas. Cualquier síntoma, lesión o restricción debe derivarse al profesional de Salud habilitado (Fisioterapeuta / Nutricionista / Médico del club).'
    );
  }

  if (/(pilates|reformer|yoga|vinyasa|ciclismo|indoor|spinning|ftp|rpm|funcional|hiit|ritmos|baile|coreo|estudio)/.test(normPrompt + ' ' + normMod)) {
    sections.push(
      [
        '• Estándar operativo de Estudio y Clases Grupales:',
        '  1. Pilates/Yoga: definí aparato (Mat/Reformer/Cadillac), tensión de resortes (p. ej. 2R+1A en Footwork), bloques de respiración/centrado y pausá ante molestia derivando a Salud.',
        '  2. Ciclismo Indoor: planificá por bloques %FTP y RPM (Z2 65% · 85 RPM, Z4 umbral 95% · 90 RPM, sprints Z6 125% · 105+ RPM) con reserva técnica de 2 bicicletas.',
        '  3. Funcional/Ritmos: limitá estaciones por m² (≥3.5 m²/persona en funcional, ≥4.0 m² en ritmos), rotación cronometrada y publicación directa en Turnos.',
      ].join('\n')
    );
  } else if (/(carga|acwr|gps|fatiga|wellness|rpe|fisiologia|vo2|lactato|fuerza|plan|microciclo|entrenamiento)/.test(normPrompt + ' ' + normMod)) {
    sections.push(
      [
        '• Control de Carga, ACWR y Periodización:',
        '  1. Zona segura ACWR (Carga Aguda 7d / Crónica 28d): mantener entre 0.80 y 1.30; por encima de 1.50 activar descarga preventiva (-20% volumen / foco movilidad).',
        '  2. Carga Interna (sRPE): RPE (1–10) × duración en minutos; evitar incrementos semanales >15% entre microciclos consecutivos.',
        '  3. Estructura recomendada por MD: MD-4 fuerza/tensión, MD-3 resistencia específica/espacios amplios, MD-2 velocidad/reacción, MD-1 activación neuro + ABP.',
      ].join('\n')
    );
  } else if (/(cuota|ars|finanza|caja|arqueo|beca|presupuesto|compra|sponsor|rentabilidad|margen|bufet)/.test(normPrompt + ' ' + normMod)) {
    sections.push(
      [
        '• Gestión Financiera y Rentabilidad Institucional (ARS$):',
        '  1. Margen por clase/actividad: Ingresos (asistentes × arancel) − (honorario instructor + costo fijo sala/servicios); meta saludable ≥ 32%.',
        '  2. Morosidad y retención: activar automatización de aviso 3 días antes del vencimiento y prorrateo proporcional por fecha de alta o congelamiento.',
        '  3. Control diario: ejecutar Arqueo de Caja al cierre de cada turno separando efectivo, transferencia y POS.',
      ].join('\n')
    );
  } else if (/(nutri|cocina|menu|alergia|haccp|stock|receta|hidratacion|sudor)/.test(normPrompt + ' ' + normMod)) {
    sections.push(
      [
        '• Protocolo de Hidratación, Cocina y Alergias (No Clínico):',
        '  1. Hidratación post-esfuerzo: (Peso pre − Peso post en kg) × 1500 ml de reposición gradual con electrolitos.',
        '  2. Cocina / HACCP: verificar trazabilidad de alérgenos por zona separada, temperatura de conservación (<4 °C frío / >65 °C caliente) y ficha con fuente declarada.',
        '  3. Menú e ingredientes: toda adaptación individual ante alergias o patologías requiere validación explícita de Nutricionista habilitado.',
      ].join('\n')
    );
  } else if (/(emergencia|sos|rcp|112|incendio|seguridad|incidente)/.test(normPrompt + ' ' + normMod)) {
    sections.push(
      [
        '• Protocolo Inmediato de Emergencia (PAS):',
        '  1. PROTEGER la escena y evacuar o despejar a menores/socios hacia punto seguro.',
        '  2. AVISAR al 112 / 107 con sede exacta, acceso de ambulancia y estado.',
        '  3. SOCORRER activando el metrónomo RCP a 110 LPM, solicitando DEA más cercano y registrando el incidente en Bitácora PIR.',
      ].join('\n')
    );
  } else {
    sections.push(
      [
        `• Plan de acción operativo en "${input.moduleTitle || 'Panel Principal'}":`,
        `  1. Verificá que el registro quede vinculado a la institución activa (${inst}) y con responsable asignado.`,
        '  2. Validá permisos del rol, consentimiento de tutor si involucra menores y adjuntá evidencia o respaldo trazable.',
        '  3. Usá las calculadoras locales determinísticas y exportación CSV/PDF minimizada para auditoría interna.',
      ].join('\n')
    );
  }

  sections.push(
    `Siguiente paso sugerido sobre tu consulta ("${prompt.slice(0, 120)}${prompt.length > 120 ? '...' : ''}"): revisá la pestaña de Calculadoras / Planificador en el módulo actual para aplicarlo directamente como borrador editable.`
  );

  return sections.join('\n\n');
}

/* ========================= 2. ASISTENTE DE PLANIFICACIÓN GRATUITO ========================= */

function getSportExerciseTemplates(sport: string): {
  warmup: Array<{ name: string; sets: number; reps: string; restSec: number; intensityLabel: string; technicalCues: string }>;
  main: Array<{ name: string; sets: number; reps: string; restSec: number; intensityLabel: string; technicalCues: string }>;
  complementary: Array<{ name: string; sets: number; reps: string; restSec: number; intensityLabel: string; technicalCues: string }>;
} {
  const s = normalizeText(sport);
  if (/(pilates|yoga)/.test(s)) {
    return {
      warmup: [
        { name: 'Respiración Costal + Movilidad Escapular', sets: 2, reps: '8 ciclos', restSec: 30, intensityLabel: 'RPE 3', technicalCues: 'Exhalar largo activando transverso sin elevar hombros' },
        { name: 'Cat-Cow & Articulación Segmentaria', sets: 2, reps: '10 reps', restSec: 30, intensityLabel: 'RPE 4', technicalCues: 'Iniciar movimiento desde pelvis vértebra por vértebra' },
      ],
      main: [
        { name: 'Footwork Series en Reformer / Empuje Controlado', sets: 3, reps: '12 reps', restSec: 45, intensityLabel: '2R+1A · RPE 6', technicalCues: 'Alinear segundo dedo con rótula y pelvis neutra' },
        { name: 'The Hundred (Cien) con Progresión de Palanca', sets: 2, reps: '100 bombeos', restSec: 60, intensityLabel: 'RPE 7', technicalCues: 'Estabilizar zona lumbar en neutro o imprint controlado' },
        { name: 'Long Stretch / Plancha Dinámica Escapular', sets: 3, reps: '8-10 reps', restSec: 60, intensityLabel: 'RPE 7', technicalCues: 'Empujar carro desde serrato sin hiperextender lumbar' },
      ],
      complementary: [
        { name: 'Leg Circles & Apertura de Cadera', sets: 2, reps: '8/lado', restSec: 30, intensityLabel: 'RPE 4', technicalCues: 'Mantener ambas crestas ilíacas estables' },
      ],
    };
  }
  if (/(basquet|baloncesto|handball|voley|voleibol)/.test(s)) {
    return {
      warmup: [
        { name: 'Movilidad Tobillo-Cadera + Activación Glúteo Medio', sets: 2, reps: '10/lado', restSec: 30, intensityLabel: 'RPE 4', technicalCues: 'Rodilla alineada con punta del pie en desplazamientos' },
        { name: 'Skip + Aterrizajes Bilaterales y Unipodales', sets: 3, reps: '6 apoyos', restSec: 45, intensityLabel: 'RPE 5', technicalCues: 'Amortiguar con flexión activa de cadera en silencio' },
      ],
      main: [
        { name: 'Saltos CMJ Submáximos + Salida Explosiva 10m', sets: 4, reps: '4+4', restSec: 90, intensityLabel: 'Potencia · RPE 8', technicalCues: 'Triple extensión rápida y freno controlado' },
        { name: 'Situaciones Reducidas 3v3 con Transición Rápida', sets: 4, reps: '3 min', restSec: 90, intensityLabel: 'RPE 8', technicalCues: 'Comunicación defensiva y balance en retroceso' },
        { name: 'Sentadilla Búlgara + Press Pallof Anti-Rotación', sets: 3, reps: '8/lado', restSec: 60, intensityLabel: 'RPE 7', technicalCues: 'Tronco firme evitando valgo de rodilla' },
      ],
      complementary: [
        { name: 'Descompresión Cervical + Estiramiento Cadena Posterior', sets: 2, reps: '45s', restSec: 20, intensityLabel: 'RPE 2', technicalCues: 'Respiración nasal lenta 4-6 segundos' },
      ],
    };
  }
  if (/(tenis|padel)/.test(s)) {
    return {
      warmup: [
        { name: 'Activación Manguito Rotador con Banda Elástica', sets: 2, reps: '12/lado', restSec: 30, intensityLabel: 'RPE 4', technicalCues: 'Codo pegado al tronco y escápula descendida' },
        { name: 'Split Step + Desplazamientos Laterales Reactivos', sets: 3, reps: '20s', restSec: 40, intensityLabel: 'RPE 6', technicalCues: 'Centro de gravedad bajo y primer paso explosivo' },
      ],
      main: [
        { name: 'Aceleración Multidireccional + Cambio de Dirección 180°', sets: 4, reps: '4 pasadas', restSec: 90, intensityLabel: 'RPE 8', technicalCues: 'Frenado excéntrico antes del giro' },
        { name: 'Lanzamiento Rotacional Balón Medicinal 4 kg', sets: 3, reps: '8/lado', restSec: 60, intensityLabel: 'Potencia · RPE 7', technicalCues: 'Transferir impulso desde cadera trasera al tronco' },
        { name: 'Secuencia Técnica de Desplazamiento + Golpeo Continuo', sets: 4, reps: '90s', restSec: 60, intensityLabel: 'RPE 8', technicalCues: 'Recuperar posición base tras cada impacto' },
      ],
      complementary: [
        { name: 'Estabilidad Muñeca/Antebrazo Excéntrica + Descarga Cadera', sets: 2, reps: '12 reps', restSec: 30, intensityLabel: 'RPE 3', technicalCues: 'Control lento en fase excéntrica (3s)' },
      ],
    };
  }
  // Fútbol / Rugby / Hockey / Multi-deporte default
  return {
    warmup: [
      { name: 'Movilidad Dinámica Cadera-Tobillo + Activación Core', sets: 2, reps: '8/lado', restSec: 30, intensityLabel: 'RPE 4', technicalCues: 'Rango controlado sin compensación lumbar' },
      { name: 'Rondo de Activación Técnica + Aceleraciones Progresivas 15m', sets: 3, reps: '90s', restSec: 45, intensityLabel: 'RPE 6', technicalCues: 'Perfilación previa al recibir y apoyos cortos' },
    ],
    main: [
      { name: 'Circuito Neuromuscular: Peso Muerto Unilateral + Saltos Horizontales', sets: 4, reps: '6/lado', restSec: 75, intensityLabel: 'Fuerza-Potencia · RPE 7', technicalCues: 'Bisagra de cadera limpia y aterrizaje estable' },
      { name: 'Juego Reducido Específico (5v5 + Comodines) con Transiciones', sets: 4, reps: '4 min', restSec: 90, intensityLabel: 'RPE 8-9', technicalCues: 'Presión tras pérdida 5s y amplitud en posesión' },
      { name: 'Sprints Repetidos (RSA) 20m + 20m con Cambio de Dirección', sets: 2, reps: '6 pasadas', restSec: 120, intensityLabel: '95% Vmáx · RPE 9', technicalCues: 'Pecho bajo en los primeros 3 apoyos de salida' },
    ],
    complementary: [
      { name: 'Nordic Hamstring Asistido / Puente Isquios + Respiración Diafragmática', sets: 2, reps: '6 reps + 60s', restSec: 45, intensityLabel: 'Preventivo · RPE 4', technicalCues: 'Descenso excéntrico controlado sin quebrar cadera' },
    ],
  };
}

export function buildFreePlanningProposal(input: FreePlanningInput): FreePlanningProposal {
  const action = input.action || 'draft_session';
  const sport = input.sport || 'Fútbol';
  const level = input.level || 'Intermedio';
  const inst = input.institutionName || 'SPORTPRO UNIVERSE';
  const prompt = (input.prompt || '').trim();
  const parsedCtx = safeJsonParse<{
    plan?: {
      name?: string;
      sport?: string;
      level?: string;
      category?: string;
      weeksCount?: number;
      generalObjective?: string;
      objectiveTags?: string[];
    } | null;
    session?: {
      title?: string;
      mdTag?: string;
      durationMin?: number;
      targetRpe?: number;
      objective?: string;
      exercises?: Array<{ name?: string; setsReps?: string; rpe?: number }>;
    } | null;
  }>(input.planContext);

  const plan = parsedCtx?.plan || null;
  const session = parsedCtx?.session || null;
  const totalMin = extractDurationMinutes(prompt, session?.durationMin || 75);
  const mdTag = extractMdTag(prompt) || session?.mdTag || 'MD-3';
  const templates = getSportExerciseTemplates(sport);

  const warmupMin = Math.max(10, Math.round(totalMin * 0.18));
  const activationMin = Math.max(10, Math.round(totalMin * 0.15));
  const mainMin = Math.max(20, Math.round(totalMin * 0.48));
  const cooldownMin = Math.max(8, totalMin - warmupMin - activationMin - mainMin);

  const missingFields: string[] = [];
  if (!plan?.generalObjective?.trim()) missingFields.push('Objetivo general del macrociclo/planificación');
  if (!plan?.objectiveTags || plan.objectiveTags.length === 0) missingFields.push('Etiquetas de objetivos específicos medibles');
  if (!session?.title?.trim()) missingFields.push('Título de la sesión activa');
  if (!session?.objective?.trim()) missingFields.push('Objetivo principal de la sesión');
  if (!session?.exercises || session.exercises.length === 0) missingFields.push('Lista de ejercicios prescriptos con series/reps/RPE');
  if (!session?.durationMin) missingFields.push('Duración estimada en minutos');

  const baseObjectives = [
    `Optimizar la capacidad específica de ${sport} (nivel ${level}) en ventana ${mdTag} con control de carga sRPE.`,
    `Sostener la eficiencia técnica bajo fatiga controlada (${totalMin} min totales, RPE objetivo 7-8).`,
    `Garantizar simetría neuromuscular y prevención de sobrecarga con relación ACWR 0.80–1.30.`,
  ];

  const baseCues = [
    'Enfatizar calidad de apoyo y alineación rodilla-tobillo antes de aumentar velocidad.',
    'Respetar pausas completas entre esfuerzos de potencia o velocidad máxima (≥ 90s).',
    'Monitorear RPE subjetivo al finalizar el bloque principal para ajustar volumen del último bloque.',
  ];

  const suggestedSession: FreePlanningProposal['suggestedSession'] = {
    title: `${mdTag} · ${sport} (${level}) — Propuesta Metodológica`,
    objective: `Sesión integral de ${sport} orientada a ${prompt ? prompt.slice(0, 90) : 'potencia, técnica específica y control metabólico'}.`,
    durationMin: totalMin,
    targetRpe: mdTag === 'MD-1' ? 5 : mdTag === 'MD-2' ? 6 : 8,
    coachNotes: `Propuesta local gratuita generada para ${inst}. Revisar disponibilidad de cancha/sala y aptos antes de confirmar.`,
    blocks: [
      {
        name: '1. Activación & Movilidad Articular',
        durationMin: warmupMin,
        notes: 'Rango progresivo y preparación del core.',
        exercises: [templates.warmup[0]],
      },
      {
        name: '2. Activación Neuromuscular & Técnica Base',
        durationMin: activationMin,
        notes: 'Velocidad de reacción y gestos específicos sin fatiga residual.',
        exercises: [templates.warmup[1] || templates.main[0]],
      },
      {
        name: '3. Bloque Principal Específico',
        durationMin: mainMin,
        notes: 'Foco central de la sesión con control estricto de pausas.',
        exercises: templates.main,
      },
      {
        name: '4. Preventivo & Vuelta a la Calma',
        durationMin: cooldownMin,
        notes: 'Trabajo excéntrico controlado y respiración parasimpática.',
        exercises: templates.complementary,
      },
    ],
  };

  if (action === 'weekly_distribution') {
    return {
      headline: `Distribución Semanal 7 Días — ${sport} (${level})`,
      analysis: `Microciclo estructurado para ${plan?.name || inst} evitando picos consecutivos de carga y manteniendo variabilidad diaria (monotonía < 2.0).`,
      recommendations: [
        'Lunes (MD+2 / Recuperación Activa): Movilidad, flujo sanguíneo Z1-Z2 y descarga (RPE 4 · 45 min).',
        'Martes (MD-4 / Fuerza y Tensión): Fuerza máxima/potencia + espacios reducidos intensos (RPE 8 · 80 min).',
        'Miércoles (MD-3 / Resistencia Específica): Volumen táctico en espacios amplios y RSA (RPE 8 · 85 min).',
        'Jueves (MD-2 / Velocidad y Reacción): Sprints cortos, agilidad reactiva y técnica fina (RPE 6 · 60 min).',
        'Viernes (MD-1 / Activación + ABP): Táctica breve, balón parado y activación neuro (RPE 5 · 45 min).',
        'Sábado (MD / Competencia): Partido o evento evaluativo oficial.',
        'Domingo (MD+1): Descanso total o regenerativo guiado según minutos jugados.',
      ],
      suggestedObjectives: baseObjectives,
      suggestedCues: baseCues,
    };
  }

  if (action === 'detect_incomplete') {
    return {
      headline: `Auditoría Metodológica Local — ${plan?.name || 'Planificación Activa'}`,
      analysis:
        missingFields.length > 0
          ? `Se detectaron ${missingFields.length} aspectos por completar antes de publicar o ejecutar la planificación.`
          : 'La planificación y sesión activa cumplen con los campos estructurales principales.',
      missingFields:
        missingFields.length > 0
          ? missingFields
          : ['Sin faltantes críticos detectados; podés enriquecer consignas por bloque.'],
      recommendations: [
        'Completar objetivo medible y RPE objetivo para habilitar el cálculo automático de carga sRPE.',
        'Verificar que cada bloque sume exactamente la duración total planificada.',
        'Añadir al menos un bloque de activación previa y uno de vuelta a la calma.',
      ],
      suggestedObjectives: baseObjectives,
    };
  }

  if (action === 'compare_execution') {
    const plannedRpe = session?.targetRpe || 7;
    const plannedLoad = totalMin * plannedRpe;
    return {
      headline: `Comparativa Planificado vs Ejecutado (${sport})`,
      analysis: `Carga interna planificada estimada: ${plannedLoad} UA (${totalMin} min × RPE ${plannedRpe}). Si la ejecución real supera en >15% este umbral o el wellness matutino cae debajo de 14/25, se recomienda modular el siguiente microciclo.`,
      recommendations: [
        `Objetivo de cumplimiento de volumen: mantener ejecución dentro de ${Math.round(totalMin * 0.9)}–${Math.round(totalMin * 1.1)} min.`,
        'Si el RPE real supera en +2 puntos lo planificado, reducir 20% las series del bloque complementario siguiente.',
        'Registrar asistencia y observaciones post-sesión para alimentar la curva histórica.',
      ],
      suggestedCues: baseCues,
    };
  }

  if (action === 'set_objectives') {
    return {
      headline: `Objetivos Medibles Sugeridos — ${sport} (${level})`,
      analysis: `Objetivos redactados para "${plan?.name || sport}" bajo criterios verificables de volumen, intensidad y ejecución técnica.`,
      recommendations: [
        'Vincular cada objetivo a una métrica de campo (RPE, distancia, tiempos o porcentaje de eficacia).',
        'Revisar el cumplimiento al cierre semanal antes de confirmar el siguiente microciclo.',
      ],
      suggestedObjectives: baseObjectives,
      suggestedCues: baseCues,
    };
  }

  if (action === 'technical_cues' || action === 'exercise_variants') {
    return {
      headline: `Consignas Técnicas & Variantes — ${sport}`,
      analysis: `Guía práctica de corrección inmediata y progresiones/regresiones adaptables al nivel ${level} sin requerir servicios externos.`,
      recommendations: [
        'Regresión por fatiga o menor dominio técnico: reducir palanca, bajar velocidad o pasar a apoyo bilateral.',
        'Progresión avanzada: incorporar estímulo reactivo visual/auditivo o trabajo unilateral con control excéntrico de 3s.',
      ],
      suggestedCues: baseCues,
      suggestedSession,
    };
  }

  if (action === 'summarize_plan') {
    return {
      headline: `Resumen Ejecutivo — ${plan?.name || sport}`,
      analysis: `Planificación de ${sport} (${level}) en ${inst} con duración base de ${totalMin} min por sesión (${mdTag}), enfocada en progresión neuromuscular segura y control de carga interna.`,
      recommendations: [
        'Compartir objetivos clave con el cuerpo técnico 24h antes de la sesión.',
        'Confirmar materiales e instalaciones antes de abrir la convocatoria.',
      ],
      suggestedObjectives: baseObjectives,
      suggestedCues: baseCues,
    };
  }

  // draft_session / suggest_structure / organize_exercises
  return {
    headline: `Sesión Estructurada Local (${sport} · ${totalMin} min)`,
    analysis: `Borrador determinístico generado para ${inst} (${sport}, nivel ${level}, ventana ${mdTag}). Nunca altera tu plan automáticamente hasta que presiones Confirmar.`,
    recommendations: [
      `Distribución equilibrada: ${warmupMin}m activación, ${activationMin}m neuromuscular, ${mainMin}m bloque principal, ${cooldownMin}m vuelta a la calma.`,
      'Revisar cada bloque y ajustar series/repeticiones según número real de presentes.',
    ],
    missingFields: missingFields.length > 0 ? missingFields : undefined,
    suggestedSession,
    suggestedObjectives: baseObjectives,
    suggestedCues: baseCues,
  };
}

/* ========================= 3. ASISTENTE BIBLIOTECA DE EJERCICIOS GRATUITO ========================= */

interface BiomechanicsProfile {
  exName: string;
  exNameEn: string;
  pattern: string;
  muscleGroup: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  equipment: string;
  laterality: string;
  isBodyweight: boolean;
  exerciseType: string;
  difficulty: string;
  primaryObjective: string;
  secondaryObjectives: string[];
  description: string;
  initialPosition: string;
  stepByStep: string[];
  breathing: string;
  commonErrors: string[];
  technicalRecommendations: string;
  recommendedSets: number;
  recommendedReps: string;
  recommendedLoad: string;
  recommendedRest: string;
  recommendedRpe: number;
  recommendedRir: number;
  recommendedTempo: string;
}

function formatExerciseTitle(raw: string): string {
  const cleaned = raw
    .replace(/\.[a-z0-9]{2,4}$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/^ejercicio:\s*/i, '')
    .replace(/^analiza y genera propuesta profesional para\s*/i, '')
    .replace(/^video:\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned || cleaned.length < 3) return 'Peso Muerto Rumano Unilateral';
  const lowercaseWords = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'con', 'en', 'a', 'y', 'o', 'sin', 'por', 'para']);
  return cleaned
    .slice(0, 76)
    .split(' ')
    .map((w, i) => {
      const lw = w.toLowerCase();
      if (i > 0 && lowercaseWords.has(lw)) return lw;
      return lw.charAt(0).toUpperCase() + lw.slice(1);
    })
    .join(' ');
}

function detectExerciseBiomechanics(promptText: string, sport = 'Multi-deporte'): BiomechanicsProfile {
  const exName = formatExerciseTitle(promptText);
  const n = normalizeText(exName);

  if (/(sentadilla|squat|bulgara|estocada|zancada|lunge)/.test(n)) {
    const unilateral = /(unilateral|bulgara|estocada|zancada|lunge|una pierna)/.test(n);
    return {
      exName,
      exNameEn: unilateral ? 'Split / Single-Leg Squat' : 'Controlled Squat Variation',
      pattern: 'Dominante de Rodilla',
      muscleGroup: 'Tren Inferior',
      primaryMuscles: ['Cuádriceps', 'Glúteo Mayor'],
      secondaryMuscles: ['Isquiosurales', 'Glúteo Medio', 'Core / Estabilizadores Pélvicos'],
      equipment: /(mancuerna|kettlebell|barra)/.test(n) ? 'Barra / Mancuernas' : 'Mancuernas o Peso Corporal',
      laterality: unilateral ? 'Unilateral' : 'Bilateral',
      isBodyweight: !/(barra|mancuerna|kettlebell|maquina|polea|disco)/.test(n),
      exerciseType: 'Fuerza y Control Neuromuscular',
      difficulty: unilateral ? 'Intermedio' : 'Básico',
      primaryObjective: unilateral
        ? `Fortalecer el tren inferior de forma unilateral y corregir asimetrías de fuerza y estabilidad para ${sport}.`
        : `Desarrollar fuerza y potencia de empuje de piernas manteniendo alineación lumbopélvica para ${sport}.`,
      secondaryObjectives: [
        'Optimizar control de rodilla y tobillo en flexión profunda',
        'Aumentar fuerza excéntrica de cuádriceps y glúteo',
        'Mejorar estabilidad del tronco bajo carga axial o asimétrica',
      ],
      description: `${exName} es un ejercicio dominante de rodilla orientado a ${sport}. Se realiza descendiendo de forma controlada mediante flexión simultánea de cadera y rodilla, manteniendo el pecho firme, el peso repartido sobre todo el pie y la rodilla alineada con el segundo dedo del pie, para luego empujar el suelo de manera potente hasta la extensión completa.`,
      initialPosition: unilateral
        ? 'De pie con base en tándem (pierna de trabajo adelantada y pie trasero apoyado sobre metatarso o banco), torso levemente inclinado hacia adelante y core activo.'
        : 'De pie con los pies al ancho de hombros (puntas 10°–15° hacia afuera), escápulas firmes, mirada neutra al frente y abdomen activado.',
      stepByStep: [
        'Estabilizar la postura inicial, fijar la mirada y realizar una inhalación diafragmática profunda para bloquear el tronco.',
        'Iniciar el descenso flexionando cadera y rodilla de manera sincronizada durante 2–3 segundos sin despegar el talón delantero.',
        'Alcanzar el rango profundo controlado (muslo paralelo o según movilidad articular) manteniendo la columna neutra.',
        'Realizar una pausa breve de control (0.5–1 s) asegurando la alineación de rodilla sin valgo interno.',
        'Empujar activamente el suelo con la planta completa y exhalar durante el ascenso hasta volver a la extensión sin hiperextender la zona lumbar.',
      ],
      breathing: 'Inhalar antes de iniciar el descenso (bracing abdominal), sostener suavemente en el punto bajo y exhalar al superar el tramo más exigente de la subida.',
      commonErrors: [
        'Valgo dinámico de rodilla (la rodilla colapsa hacia adentro al bajar o subir).',
        'Despegar el talón del pie de apoyo trasladando toda la carga a la punta.',
        'Redondeo lumbar o caída excesiva del pecho por falta de activación del core.',
      ],
      technicalRecommendations: 'Controlar el ritmo excéntrico y registrar la carga o profundidad alcanzada en ambos lados antes de progresar peso.',
      recommendedSets: 4,
      recommendedReps: unilateral ? '8-10 por pierna' : '8-10',
      recommendedLoad: /(barra|mancuerna|kettlebell)/.test(n) ? 'RPE 7-8 / RIR 2' : 'Peso corporal o RPE 7',
      recommendedRest: '75-90 seg',
      recommendedRpe: 7,
      recommendedRir: 2,
      recommendedTempo: '3-1-1-0',
    };
  }

  if (/(peso muerto|deadlift|hip thrust|puente|bisagra|nordic|isquio)/.test(n)) {
    const unilateral = /(unilateral|una pierna|single)/.test(n);
    return {
      exName,
      exNameEn: unilateral ? 'Single-Leg Romanian Deadlift' : 'Hip Hinge / Posterior Chain Lift',
      pattern: 'Bisagra de Cadera',
      muscleGroup: 'Cadena Posterior',
      primaryMuscles: ['Isquiosurales', 'Glúteo Mayor'],
      secondaryMuscles: ['Erectores Espinales', 'Glúteo Medio', 'Core'],
      equipment: /(mancuerna|kettlebell)/.test(n) ? 'Mancuerna / Kettlebell' : /(barra)/.test(n) ? 'Barra y Discos' : 'Peso Corporal o Mancuerna',
      laterality: unilateral ? 'Unilateral' : 'Bilateral',
      isBodyweight: /(puente|nordic|peso corporal)/.test(n),
      exerciseType: 'Fuerza Preventiva y Cadena Posterior',
      difficulty: unilateral ? 'Intermedio' : 'Básico',
      primaryObjective: `Desarrollar fuerza excéntrica de isquiosurales y glúteo mayor mediante un patrón de bisagra de cadera eficiente para ${sport}.`,
      secondaryObjectives: [
        'Reducir riesgo de sobrecargas isquiosurales durante aceleraciones',
        'Mejorar estabilidad de la pelvis y columna lumbar bajo carga',
        'Incrementar la potencia de extensión de cadera',
      ],
      description: `${exName} trabaja de forma específica la cadena posterior en ${sport}. Consiste en desplazar la cadera hacia atrás manteniendo la columna neutra y las rodillas ligeramente flexionadas, sintiendo la elongación progresiva en isquiosurales y glúteos para luego extender la cadera con firmeza y control.`,
      initialPosition: unilateral
        ? 'Apoyo unipodal firme con rodilla de base ligeramente flexionada, cadera nivelada y carga cerca del muslo (o manos al frente si es sin peso).'
        : 'Pies al ancho de caderas, rodillas desbloqueadas, escápulas retraídas hacia abajo y carga pegada al cuerpo.',
      stepByStep: [
        'Activar el core y proyectar las escápulas hacia los bolsillos traseros manteniendo la columna completamente recta.',
        'Empujar la cadera hacia atrás en línea horizontal mientras el torso se inclina hacia adelante en 3 segundos.',
        'Mantener la carga o las manos muy cerca de las piernas para proteger la zona lumbar.',
        'Detener el descenso al alcanzar la máxima tensión isquiosural sin redondear la espalda baja (aprox. mitad de tibia).',
        'Contraer glúteos para traer la cadera hacia adelante y volver a la posición erguida con alineación neutra.',
      ],
      breathing: 'Inhalar antes de comenzar la bisagra manteniendo presión intraabdominal y exhalar al completar la extensión de cadera.',
      commonErrors: [
        'Flexionar la columna lumbar en lugar de rotar sobre la articulación de la cadera.',
        'Alejar la carga del cuerpo incrementando la palanca sobre la espalda baja.',
        'Rotar o inclinar la pelvis en variantes unilaterales.',
      ],
      technicalRecommendations: 'Priorizar rango limpio y simetría entre ambas piernas; no buscar tocar el piso si la espalda pierde neutralidad.',
      recommendedSets: 3,
      recommendedReps: unilateral ? '8 por pierna' : '8-10',
      recommendedLoad: 'RPE 7 / RIR 2-3',
      recommendedRest: '75 seg',
      recommendedRpe: 7,
      recommendedRir: 3,
      recommendedTempo: '3-1-1-0',
    };
  }

  if (/(salto|plyo|pliometr|drop|box|sprint|aceler|agilidad|cambio de direccion|cod|cono|escalera|velocidad)/.test(n)) {
    const isSpeed = /(sprint|aceler|agilidad|cambio|cod|cono|escalera|velocidad)/.test(n);
    return {
      exName,
      exNameEn: isSpeed ? 'Speed & Change of Direction Drill' : 'Plyometric Power Drill',
      pattern: isSpeed ? 'Aceleración / Desaceleración' : 'Potencia Reactiva / Salto',
      muscleGroup: 'Tren Inferior (Potencia)',
      primaryMuscles: ['Glúteo Mayor', 'Cuádriceps', 'Gemelos / Sóleo'],
      secondaryMuscles: ['Isquiosurales', 'Core', 'Flexores de Cadera'],
      equipment: isSpeed ? 'Conos / Cronómetro / Vallas' : 'Cajón Pliométrico / Vallas / Conos',
      laterality: 'Alternado',
      isBodyweight: true,
      exerciseType: isSpeed ? 'Velocidad y Agilidad' : 'Potencia Pliométrica',
      difficulty: 'Intermedio',
      primaryObjective: isSpeed
        ? `Mejorar la mecánica de aceleración, frenado controlado y reactividad de apoyos específicos de ${sport}.`
        : `Incrementar la fuerza explosiva, rigidez tendinosa reactiva y calidad de aterrizaje para ${sport}.`,
      secondaryObjectives: [
        'Optimizar triple extensión de cadera, rodilla y tobillo',
        'Garantizar aterrizajes silenciosos y estables absorbiendo impacto',
        'Reducir tiempos de contacto con el suelo bajo alta velocidad',
      ],
      description: `${exName} es una tarea de alta calidad neuromuscular enfocada en ${sport}. Requiere ejecutar cada repetición a máxima intención de velocidad o altura con pausas completas entre series para preservar el reclutamiento rápido de fibras y la seguridad articular en cada apoyo o aterrizaje.`,
      initialPosition: 'Posición atlética lista: pies activos sobre antepiés, caderas y rodillas semiflexionadas, torso inclinado levemente hacia adelante y brazos listos para impulsar.',
      stepByStep: [
        'Adoptar postura atlética equilibrada y visualizar el objetivo o dirección de salida.',
        'Generar un impulso explosivo coordinando brazos y triple extensión de piernas.',
        'Mantener la rigidez del core y la alineación frontal de rodillas durante el vuelo o sprint.',
        'Ejecutar un aterrizaje o desaceleración controlada, silenciosa y estable sobre metatarso-planta.',
        'Recuperar completamente la respiración y la frecuencia cardíaca antes de iniciar la siguiente repetición.',
      ],
      breathing: 'Respiración corta y controlada en la preparación, exhalación rápida en el esfuerzo explosivo y recuperación diafragmática en la pausa.',
      commonErrors: [
        'Realizar repeticiones en fatiga perdiendo explosividad y calidad técnica.',
        'Aterrizar con rodillas rígidas o en valgo interno.',
        'Acortar demasiado las pausas entre series de potencia.',
      ],
      technicalRecommendations: 'Detener la serie si cae la calidad de aterrizaje o la velocidad de salida; priorizar calidad sobre volumen.',
      recommendedSets: 4,
      recommendedReps: isSpeed ? '4-6 reps x 15-20 m' : '5-6 saltos',
      recommendedLoad: 'Peso corporal · Máxima intención',
      recommendedRest: '90-120 seg',
      recommendedRpe: 8,
      recommendedRir: 2,
      recommendedTempo: 'Explosivo',
    };
  }

  if (/(press|empuje|flexion|push|pecho|hombro|militar|banca)/.test(n)) {
    return {
      exName,
      exNameEn: 'Controlled Upper-Body Push',
      pattern: 'Empuje Horizontal / Vertical',
      muscleGroup: 'Tren Superior (Empuje)',
      primaryMuscles: ['Pectoral Mayor', 'Deltoides Anterior'],
      secondaryMuscles: ['Tríceps Braquial', 'Serrato Anterior', 'Core'],
      equipment: /(mancuerna|barra|banda|polea)/.test(n) ? 'Mancuernas / Barra / Banco' : 'Peso Corporal o Banco',
      laterality: /(unilateral|alternado)/.test(n) ? 'Unilateral' : 'Bilateral',
      isBodyweight: /(flexion|push up|lagartija)/.test(n),
      exerciseType: 'Fuerza de Tren Superior',
      difficulty: 'Básico',
      primaryObjective: `Construir fuerza y estabilidad escapulohumeral en patrón de empuje para ${sport}.`,
      secondaryObjectives: [
        'Mejorar estabilidad de cintura escapular y manguito rotador',
        'Mantener alineación rígida de tronco durante el empuje',
        'Equilibrar fuerza entre empuje y tracción superior',
      ],
      description: `${exName} desarrolla fuerza de empuje superior con control escapular. Se ejecuta descendiendo la carga o el cuerpo de forma controlada manteniendo los codos en ángulo seguro (30°–45° respecto al torso) y empujando firmemente hasta extender los brazos sin perder la postura neutra de la columna.`,
      initialPosition: 'Escápulas activas y estables, hombros lejos de las orejas, core firme y muñecas neutras alineadas sobre los codos.',
      stepByStep: [
        'Fijar la base de apoyo (pies firmes o tronco alineado en línea recta) y tensar suavemente el abdomen.',
        'Descender de forma controlada durante 2–3 segundos llevando los codos en diagonal hacia atrás (no a 90°).',
        'Mantener una pausa de 1 segundo en el punto inferior sin rebotar ni perder tensión escapular.',
        'Empujar con fuerza y fluidez manteniendo el recorrido simétrico hasta casi extender los codos.',
        'Controlar la última fase sin encoger los hombros hacia el cuello.',
      ],
      breathing: 'Inhalar durante el descenso y exhalar de forma controlada al empujar hacia arriba.',
      commonErrors: [
        'Abrir excesivamente los codos a 90° cargando el hombro anterior.',
        'Arquear en exceso la zona lumbar o dejar caer la cadera en flexiones.',
        'Perder retracción escapular o rebotar en el punto inferior.',
      ],
      technicalRecommendations: 'Ajustar ángulo o inclinación si aparece molestia anterior de hombro; mantener control del tempo.',
      recommendedSets: 4,
      recommendedReps: '8-12',
      recommendedLoad: /(flexion|push up|lagartija)/.test(n) ? 'Peso corporal' : 'RPE 7-8 / RIR 2',
      recommendedRest: '75 seg',
      recommendedRpe: 7,
      recommendedRir: 2,
      recommendedTempo: '3-1-1-0',
    };
  }

  if (/(remo|row|dominada|pull|traccion|jalon|face pull)/.test(n)) {
    return {
      exName,
      exNameEn: 'Controlled Upper-Body Pull',
      pattern: 'Tracción Horizontal / Vertical',
      muscleGroup: 'Tren Superior (Tracción)',
      primaryMuscles: ['Dorsal Ancho', 'Romboides'],
      secondaryMuscles: ['Trapecio Medio/Inferior', 'Bíceps Braquial', 'Deltoides Posterior'],
      equipment: /(barra|mancuerna|polea|trx|banda)/.test(n) ? 'Mancuerna / Polea / TRX' : 'Barra o Banda Elástica',
      laterality: /(unilateral|un brazo)/.test(n) ? 'Unilateral' : 'Bilateral',
      isBodyweight: /(dominada|trx)/.test(n),
      exerciseType: 'Fuerza Postural y Tracción',
      difficulty: 'Intermedio',
      primaryObjective: `Fortalecer la musculatura dorsal y estabilizadores escapulares para postura y salud articular en ${sport}.`,
      secondaryObjectives: [
        'Optimizar retracción y depresión escapular activa',
        'Compensar dominancia de empuje en tren superior',
        'Desarrollar fuerza de agarre y control del core',
      ],
      description: `${exName} enfoca el trabajo en la espalda media y alta. Comienza con una activación suave de escápulas antes de traccionar con los codos cerca del cuerpo, logrando un breve pico de contracción arriba y un descenso lento sin dejar caer los hombros hacia adelante.`,
      initialPosition: 'Tronco estable con columna neutra, cuello largo (mirada relajada), hombros bajos y agarre firme sin tensión innecesaria en trapecio superior.',
      stepByStep: [
        'Iniciar el movimiento llevando las escápulas hacia atrás y abajo (sin encoger hombros).',
        'Traccionar guiando el movimiento con los codos hacia la cadera o costillas inferiores.',
        'Sostener 1 segundo de contracción firme en el punto máximo evitando balancear el tronco.',
        'Regresar en fase excéntrica lenta (2–3 s) hasta extender los brazos manteniendo control escapular.',
        'Repetir respetando postura y simetría entre ambos brazos.',
      ],
      breathing: 'Exhalar al traccionar la carga hacia el cuerpo e inhalar mientras se retorna de manera controlada.',
      commonErrors: [
        'Utilizar impulso lumbar o balanceo del torso para completar la repetición.',
        'Elevar los hombros hacia las orejas sobrecargando trapecio superior.',
        'No completar la extensión controlada en el descenso.',
      ],
      technicalRecommendations: 'Sentir primero el trabajo en espalda y escápulas antes que en bíceps.',
      recommendedSets: 4,
      recommendedReps: '10-12',
      recommendedLoad: 'RPE 7 / RIR 2-3',
      recommendedRest: '60-75 seg',
      recommendedRpe: 7,
      recommendedRir: 2,
      recommendedTempo: '2-1-2-0',
    };
  }

  if (/(plancha|pallof|core|abdom|crunch|dead bug|bird dog|hundred|pilates|reformer|yoga)/.test(n)) {
    return {
      exName,
      exNameEn: 'Core Stability & Postural Control',
      pattern: 'Anti-Extensión / Anti-Rotación',
      muscleGroup: 'Core y Estabilidad',
      primaryMuscles: ['Transverso Abdominal', 'Oblicuos'],
      secondaryMuscles: ['Glúteo Medio', 'Multífidos', 'Estabilizadores Escapulares'],
      equipment: /(reformer|banda|polea|pelota)/.test(n) ? 'Reformer / Banda Elástica' : 'Colchoneta / Mat',
      laterality: 'Bilateral / Asimétrico',
      isBodyweight: !/(reformer|polea)/.test(n),
      exerciseType: 'Estabilidad Central y Control Motor',
      difficulty: 'Básico',
      primaryObjective: `Potenciar la estabilidad lumbopélvica y la transferencia de fuerza a las extremidades en ${sport}.`,
      secondaryObjectives: [
        'Controlar la pelvis en posición neutra frente a demandas asimétricas',
        'Integrar respiración diafragmática con activación del transverso',
        'Prevenir sobrecargas lumbares en gestos repetitivos',
      ],
      description: `${exName} entrena el core desde su función estabilizadora real. En lugar de mover la columna repetidamente, busca mantener alineación entre cabeza, costillas, pelvis y glúteos mientras se sostiene la tensión o se mueven las extremidades con total fluidez.`,
      initialPosition: 'Columna neutra, pelvis alineada (sin arquear espalda baja ni hundir costillas), glúteos suavemente activos y respiración tranquila.',
      stepByStep: [
        'Establecer el apoyo base y alinear oreja, hombro, cadera y tobillo (o rodilla).',
        'Activar el abdomen suavemente como si se cerrara una faja, sin contener la respiración.',
        'Ejecutar el sostén o movimiento de extremidades a velocidad lenta sin compensaciones pélvicas.',
        'Mantener la calidad postural durante toda la serie; detener si se arquea la zona lumbar.',
      ],
      breathing: 'Respiración costal-diafragmática continua: inhalar por nariz y exhalar largo por boca reforzando la activación abdominal.',
      commonErrors: [
        'Contener la respiración (apnea innecesaria) aumentando la presión cervical.',
        'Dejar caer la cadera o elevar excesivamente la pelvis perdiendo alineación.',
        'Priorizar tiempo largo por encima de una buena activación muscular.',
      ],
      technicalRecommendations: 'Series cortas de máxima calidad (25–40 s) con descanso completo suelen ser más efectivas que sostener en mala postura.',
      recommendedSets: 3,
      recommendedReps: '30-40 seg o 10 reps lentas',
      recommendedLoad: 'Peso corporal / Banda ligera',
      recommendedRest: '45-60 seg',
      recommendedRpe: 6,
      recommendedRir: 3,
      recommendedTempo: 'Controlado',
    };
  }

  if (/(movilidad|elongac|estiramiento|foam|liberac|cadera|tobillo|toracic|warm|activac)/.test(n)) {
    return {
      exName,
      exNameEn: 'Mobility & Joint Preparation Drill',
      pattern: 'Movilidad / Preparación Articular',
      muscleGroup: 'Movilidad Integral',
      primaryMuscles: ['Complejo de Cadera', 'Columna Torácica', 'Tobillo'],
      secondaryMuscles: ['Hombro', 'Musculatura Estabilizadora Profunda'],
      equipment: 'Colchoneta / Banda / Foam Roller',
      laterality: 'Unilateral',
      isBodyweight: true,
      exerciseType: 'Movilidad y Recuperación',
      difficulty: 'Básico',
      primaryObjective: `Ampliar el rango articular activo y preparar tejidos para la exigencia específica de ${sport}.`,
      secondaryObjectives: [
        'Liberar rigidez acumulada post-sesión o pre-entrenamiento',
        'Mejorar calidad de movimiento en patrones de fuerza y velocidad',
        'Promover respiración profunda y regulación neuromuscular',
      ],
      description: `${exName} mejora la movilidad controlada y el bienestar articular. Se ejecuta sin rebotes, explorando el rango cómodo y respirando de forma pausada para que el sistema nervioso gane amplitud de movimiento real y utilizable.`,
      initialPosition: 'Posición estable sobre colchoneta o de pie junto a un punto de apoyo cómodo, hombros relajados.',
      stepByStep: [
        'Ingresar suavemente a la posición hasta percibir una tensión moderada (no dolor agudo).',
        'Realizar respiraciones profundas y lentas buscando relajar el grupo muscular trabajado en cada exhalación.',
        'Avanzar ligeramente el rango activo con control muscular propio.',
        'Volver suavemente a la posición neutra y repetir de forma simétrica en el lado contrario.',
      ],
      breathing: 'Inhalar 3–4 s por nariz y exhalar 5–6 s por boca facilitando la relajación tisular.',
      commonErrors: [
        'Forzar el rango con rebotes bruscos o sensación de dolor punzante.',
        'No mantener alineación de pelvis o columna durante el estiramiento.',
      ],
      technicalRecommendations: 'Ideal como bloque de activación inicial o vuelta a la calma progresiva.',
      recommendedSets: 2,
      recommendedReps: '8-10 reps lentas o 40 seg/lado',
      recommendedLoad: 'Peso corporal',
      recommendedRest: '20-30 seg',
      recommendedRpe: 4,
      recommendedRir: 5,
      recommendedTempo: 'Lento y fluido',
    };
  }

  return {
    exName,
    exNameEn: 'Athletic Strength & Control Drill',
    pattern: 'Integrado Multi-Articular',
    muscleGroup: 'Cuerpo Completo',
    primaryMuscles: ['Glúteo Mayor', 'Cuádriceps', 'Core'],
    secondaryMuscles: ['Estabilizadores Escapulares', 'Gemelos / Sóleo'],
    equipment: 'Mancuernas / Banda / Conos',
    laterality: 'Alternado',
    isBodyweight: false,
    exerciseType: 'Fuerza y Control Neuromuscular',
    difficulty: 'Intermedio',
    primaryObjective: `Desarrollar fuerza funcional integrada, coordinación intermuscular y estabilidad postural específica para ${sport}.`,
    secondaryObjectives: [
      'Mejorar la transferencia de energía entre tren inferior, core y tren superior',
      'Consolidar control excéntrico y prevención de asimetrías',
      'Sostener precisión técnica bajo fatiga progresiva',
    ],
    description: `${exName} es un ejercicio funcional orientado a ${sport}. Se realiza coordinando el movimiento de varios segmentos corporales de forma fluida y controlada, conservando alineación neutra de columna y pelvis, ritmo constante y control respiratorio en cada repetición.`,
    initialPosition: 'Pies firmes al ancho de caderas, escápulas activas, mirada neutra al frente y activación suave del core.',
    stepByStep: [
      'Adoptar posición inicial estable y regular la respiración antes de iniciar la serie.',
      'Ejecutar la fase de descenso o preparación en 2–3 segundos conservando alineación articular.',
      'Mantener pausa breve de control (1 s) en el punto de máxima exigencia sin perder postura.',
      'Realizar la fase principal con firmeza, fluidez y simetría hasta retornar al punto neutro.',
      'Controlar el ritmo de la serie evitando compensaciones por fatiga.',
    ],
    breathing: 'Inhalar en preparación / fase excéntrica y exhalar de forma controlada en la fase de mayor esfuerzo.',
    commonErrors: [
      'Pérdida de neutralidad lumbar o cervical bajo fatiga.',
      'Desplazamiento asimétrico de cadera o rodillas.',
      'Acelerar el retorno excéntrico sin control muscular.',
    ],
    technicalRecommendations: 'Priorizar rango completo y control técnico antes de incrementar carga externa o velocidad.',
    recommendedSets: 3,
    recommendedReps: '8-10',
    recommendedLoad: 'RPE 7 / RIR 2-3',
    recommendedRest: '60-75 seg',
    recommendedRpe: 7,
    recommendedRir: 3,
    recommendedTempo: '3-1-1-0',
  };
}

function tokenJaccardSimilarity(a: string, b: string): number {
  const tokA = new Set(normalizeText(a).split(/\s+/).filter((w) => w.length > 2));
  const tokB = new Set(normalizeText(b).split(/\s+/).filter((w) => w.length > 2));
  if (tokA.size === 0 || tokB.size === 0) return 0;
  let inter = 0;
  tokA.forEach((t) => {
    if (tokB.has(t)) inter += 1;
  });
  return inter / (tokA.size + tokB.size - inter);
}

export function buildFreeExerciseProposal(input: FreeExerciseInput): FreeExerciseProposalPayload {
  const action = input.action || 'complete_sheet';
  const sport = input.sport || 'Multi-deporte';
  const prompt = (input.prompt || '').trim();
  const bio = detectExerciseBiomechanics(prompt, sport);

  const catalog =
    safeJsonParse<Array<{ code?: string; name?: string; sport?: string; muscleGroup?: string; equipment?: string }>>(
      input.libraryContext
    ) || [];

  const potentialDuplicates: Array<{ pairLabel: string; reason: string; recommendation: string }> = [];
  for (let i = 0; i < catalog.length; i++) {
    for (let j = i + 1; j < catalog.length; j++) {
      const a = catalog[i];
      const b = catalog[j];
      if (!a.name || !b.name) continue;
      const sim = tokenJaccardSimilarity(a.name, b.name);
      if (sim >= 0.55) {
        potentialDuplicates.push({
          pairLabel: `${a.name} [${a.code || i}] ↔ ${b.name} [${b.code || j}]`,
          reason: `Similitud léxica del ${Math.round(sim * 100)}% y coincidencia funcional (${a.muscleGroup || '-'}).`,
          recommendation: 'Consolidar en un registro principal y vincular el segundo como variante técnica.',
        });
      }
    }
  }
  if (potentialDuplicates.length === 0 && catalog.length > 1) {
    const matches = catalog
      .map((item) => ({ item, sim: tokenJaccardSimilarity(bio.exName, item.name || '') }))
      .filter((x) => x.sim >= 0.45);
    for (const m of matches.slice(0, 3)) {
      potentialDuplicates.push({
        pairLabel: `${bio.exName} ↔ ${m.item.name} [${m.item.code || 'CAT'}]`,
        reason: `Coincidencia nominal parcial (${Math.round(m.sim * 100)}%) en la biblioteca institucional.`,
        recommendation: 'Verificar si corresponde reutilizar el código existente o crear variante.',
      });
    }
  }

  const suggestedSheet: FreeExerciseSheet = {
    name: bio.exName,
    nameEn: bio.exNameEn,
    discipline: sport,
    category: `${bio.muscleGroup} · ${bio.pattern}`,
    exerciseType: bio.exerciseType,
    primaryObjective: bio.primaryObjective,
    secondaryObjectives: bio.secondaryObjectives,
    difficulty: bio.difficulty,
    muscleGroup: bio.muscleGroup,
    primaryMuscles: bio.primaryMuscles,
    secondaryMuscles: bio.secondaryMuscles,
    equipment: bio.equipment,
    movementPattern: bio.pattern,
    laterality: bio.laterality,
    isBodyweight: bio.isBodyweight,
    description: bio.description,
    initialPosition: bio.initialPosition,
    stepByStep: bio.stepByStep,
    breathing: bio.breathing,
    commonErrors: bio.commonErrors,
    technicalRecommendations: bio.technicalRecommendations,
    precautions: 'Suspender y consultar con profesional de Salud habilitado ante cualquier molestia articular aguda.',
    recommendedSets: bio.recommendedSets,
    recommendedReps: bio.recommendedReps,
    recommendedLoad: bio.recommendedLoad,
    recommendedRest: bio.recommendedRest,
    recommendedRpe: bio.recommendedRpe,
    recommendedRir: bio.recommendedRir,
    recommendedTempo: bio.recommendedTempo,
  };

  const suggestedCategories = [
    bio.muscleGroup,
    `Patrón ${bio.pattern}`,
    `${sport} Específico`,
    'Prevención y Estabilidad',
  ];

  const suggestedTags = [
    sport.toLowerCase().replace(/\s+/g, '_'),
    bio.pattern.toLowerCase().replace(/\s+/g, '_'),
    bio.laterality.toLowerCase().replace(/\s+/g, '_'),
    'control_motor',
  ];

  const proposedVariants = [
    {
      name: `${bio.exName} (Regresión Asistida)`,
      nameEn: `${bio.exNameEn} - Assisted Regression`,
      relationLabel: 'Regresión',
      equipment: 'Banda Elástica / Soporte',
      description: 'Reduce la demanda de estabilidad para consolidar la técnica base en nivel inicial.',
    },
    {
      name: `${bio.exName} (Tempo Excéntrico 4s)`,
      nameEn: `${bio.exNameEn} - Eccentric Tempo`,
      relationLabel: 'Progresión Control',
      equipment: bio.equipment,
      description: 'Aumenta tiempo bajo tensión en fase de descenso para fuerza tendinomuscular.',
    },
    {
      name: `${bio.exName} (Transferencia Reactiva)`,
      nameEn: `${bio.exNameEn} - Reactive Progression`,
      relationLabel: 'Progresión Específica',
      equipment: bio.equipment,
      description: 'Integra componente de velocidad concéntrica específico para la disciplina.',
    },
  ];

  const proposedProgressions = [
    { level: 'Inicial', exerciseName: `${bio.exName} sin carga / asistido`, requirement: 'Alineación neutra 2x10', objective: 'Aprender el patrón motor' },
    { level: 'Básico', exerciseName: `${bio.exName} bilateral controlado`, requirement: '3x10 RPE 6 sin compensación', objective: 'Consolidar simetría y respiración' },
    { level: 'Intermedio', exerciseName: `${bio.exName} con carga moderada`, requirement: '3-4x8 RIR 2-3', objective: 'Desarrollar fuerza funcional' },
    { level: 'Avanzado', exerciseName: `${bio.exName} unilateral / excéntrico`, requirement: 'Asimetría < 10% entre lados', objective: 'Estabilidad bajo alta demanda' },
    { level: 'Experto', exerciseName: `${bio.exName} integrado a velocidad específica`, requirement: 'Control postural en fatiga', objective: 'Transferencia directa a competencia' },
  ];

  return {
    headline:
      action === 'detect_duplicates'
        ? `Auditoría de Duplicados en Biblioteca (${catalog.length} fichas)`
        : action === 'identify_muscles'
        ? `Mapa Biomecánico y Muscular — ${bio.exName}`
        : `Propuesta Técnica Local — ${bio.exName}`,
    analysis:
      action === 'detect_duplicates'
        ? potentialDuplicates.length > 0
          ? `Se identificaron ${potentialDuplicates.length} posibles pares con similitud nominal o funcional para revisar.`
          : `No se hallaron duplicados críticos entre los ${catalog.length} ejercicios evaluados.`
        : `Análisis biomecánico determinístico para "${bio.exName}" (${sport}): patrón ${bio.pattern}, lateralidad ${bio.laterality}, foco principal en ${bio.primaryMuscles.join(' + ')}.`,
    suggestedSheet: ['complete_sheet', 'draft_description', 'identify_muscles'].includes(action) ? suggestedSheet : suggestedSheet,
    suggestedCategories,
    suggestedTags,
    potentialDuplicates: action === 'detect_duplicates' || action === 'organize_library' ? potentialDuplicates : undefined,
    proposedVariants: ['propose_variants', 'complete_sheet'].includes(action) ? proposedVariants : undefined,
    proposedProgressions: ['suggest_progressions', 'complete_sheet'].includes(action) ? proposedProgressions : undefined,
    recommendations: [
      'Revisar la ficha técnica propuesta antes de confirmar su guardado en la biblioteca.',
      'Etiquetar músculo principal, equipamiento y lateralidad para búsquedas rápidas en Training Lab.',
      'Mantener la nota de precaución no clínica ante molestias agudas.',
    ],
  };
}

/* ========================= 4. ASISTENTE TRAINING LAB GRATUITO ========================= */

interface CatalogMatchItem {
  libraryId?: string;
  code?: string;
  name: string;
  sport?: string;
  type?: string;
  muscle?: string;
  equipment?: string;
}

export function buildFreeTrainingLabProposal(input: FreeTrainingLabInput): FreeTrainingLabProposal {
  const action = input.action || 'draft_workout';
  const sport = input.sport || 'Fútbol';
  const inst = input.institutionName || 'SPORTPRO UNIVERSE';
  const prompt = (input.prompt || '').trim();

  const sessionCtx = safeJsonParse<{
    title?: string;
    sport?: string;
    category?: string;
    durationMin?: number;
    intensity?: string;
    objective?: string;
    blocks?: Array<{ name?: string; durationMin?: number; exercises?: string[] }>;
  }>(input.sessionContext);

  const catalog = safeJsonParse<CatalogMatchItem[]>(input.libraryCatalog) || [];
  const totalDuration = extractDurationMinutes(prompt, sessionCtx?.durationMin || 80);

  // Match real library catalog exercises prioritizing sport match
  const normSport = normalizeText(sport);
  const scoredCatalog = catalog
    .map((item) => {
      let score = 1;
      if (item.sport && normalizeText(item.sport).includes(normSport)) score += 3;
      if (prompt && normalizeText(item.name).split(' ').some((w) => w.length > 3 && normalizeText(prompt).includes(w))) score += 4;
      return { item, score };
    })
    .sort((a, b) => b.score - a.score)
    .map((x) => x.item);

  const templates = getSportExerciseTemplates(sport);
  const pickExercise = (idx: number, fallback: { name: string; sets: number; reps: string; restSec: number; intensityLabel: string; technicalCues: string }) => {
    const cat = scoredCatalog[idx];
    if (cat) {
      return {
        libraryId: cat.libraryId,
        code: cat.code,
        name: cat.name,
        exerciseType: cat.type || 'Específico',
        sets: fallback.sets,
        reps: fallback.reps,
        restSec: fallback.restSec,
        rpeTarget: 7,
        intensityLabel: fallback.intensityLabel,
        technicalCues: fallback.technicalCues,
        notes: cat.equipment ? `Equipamiento: ${cat.equipment}` : undefined,
      };
    }
    return {
      name: fallback.name,
      exerciseType: 'Específico',
      sets: fallback.sets,
      reps: fallback.reps,
      restSec: fallback.restSec,
      rpeTarget: 7,
      intensityLabel: fallback.intensityLabel,
      technicalCues: fallback.technicalCues,
    };
  };

  const b1 = Math.max(10, Math.round(totalDuration * 0.16));
  const b2 = Math.max(12, Math.round(totalDuration * 0.22));
  const b3 = Math.max(20, Math.round(totalDuration * 0.46));
  const b4 = Math.max(8, totalDuration - b1 - b2 - b3);

  const proposedBlocks: NonNullable<FreeTrainingLabProposal['proposedBlocks']> = [
    {
      name: 'Bloque 1 · Movilidad & Activación',
      blockCategory: 'Calentamiento',
      durationMin: b1,
      objective: 'Preparación articular y elevación gradual de temperatura',
      colorHex: '#2E8B6D',
      exercises: [pickExercise(0, templates.warmup[0])],
    },
    {
      name: 'Bloque 2 · Neuromuscular & Técnica',
      blockCategory: 'Activación',
      durationMin: b2,
      objective: 'Calidad mecánica, coordinación y velocidad inicial',
      colorHex: '#3B7DDD',
      exercises: [pickExercise(1, templates.warmup[1] || templates.main[0])],
    },
    {
      name: 'Bloque 3 · Núcleo Principal',
      blockCategory: 'Principal',
      durationMin: b3,
      objective: `Desarrollo específico de ${sport} según intensidad objetivo`,
      colorHex: '#C83246',
      exercises: [
        pickExercise(2, templates.main[0]),
        pickExercise(3, templates.main[1] || templates.main[0]),
      ],
    },
    {
      name: 'Bloque 4 · Preventivo & Vuelta a la Calma',
      blockCategory: 'Vuelta a la Calma',
      durationMin: b4,
      objective: 'Estabilidad compensatoria y regulación respiratoria',
      colorHex: '#735EC2',
      exercises: [pickExercise(4, templates.complementary[0])],
    },
  ];

  // Gap detection on current session
  const detectedGaps: string[] = [];
  const currentBlocks = sessionCtx?.blocks || [];
  if (currentBlocks.length === 0) {
    detectedGaps.push('La sesión actual aún no tiene bloques cronológicos definidos.');
  } else {
    const sumMin = currentBlocks.reduce((acc, b) => acc + (Number(b.durationMin) || 0), 0);
    if (Math.abs(sumMin - (sessionCtx?.durationMin || totalDuration)) > 5) {
      detectedGaps.push(
        `Desajuste temporal: los bloques suman ${sumMin} min frente a ${sessionCtx?.durationMin || totalDuration} min estimados.`
      );
    }
    const emptyBlocks = currentBlocks.filter((b) => !b.exercises || b.exercises.length === 0);
    if (emptyBlocks.length > 0) {
      detectedGaps.push(`Hay ${emptyBlocks.length} bloque(s) sin ejercicios asignados.`);
    }
    if (!currentBlocks.some((b) => /(calent|activ|movil|entrada)/.test(normalizeText(b.name || '')))) {
      detectedGaps.push('No se identifica un bloque explícito de Entrada en Calor / Activación.');
    }
    if (!currentBlocks.some((b) => /(calma|elong|estir|regener|cierre)/.test(normalizeText(b.name || '')))) {
      detectedGaps.push('No se identifica un bloque explícito de Vuelta a la Calma.');
    }
  }
  if (!sessionCtx?.objective?.trim()) {
    detectedGaps.push('Falta definir el objetivo principal de la sesión.');
  }

  const proposedMaterials = [
    { name: 'Conos y platos de demarcación', quantity: 24, unit: 'unidades', notes: 'Delimitación de estaciones y espacios' },
    { name: 'Pecheras diferenciadoras', quantity: 16, unit: 'unidades', notes: '2 colores para tareas de transición' },
    { name: 'Balones / implementos específicos', quantity: 12, unit: 'unidades', notes: `Adaptado a ${sport}` },
    { name: 'Bandas elásticas / colchonetas', quantity: 10, unit: 'sets', notes: 'Bloque de activación y vuelta a la calma' },
    { name: 'Cronómetro / silbato de campo', quantity: 1, unit: 'kit', notes: 'Control de intervalos y pausas' },
  ];

  const proposedCircuit: NonNullable<FreeTrainingLabProposal['proposedCircuit']> = {
    title: `Circuito Funcional ${sport} — 4 Estaciones`,
    rounds: 3,
    workSec: 40,
    restSec: 20,
    roundRestSec: 90,
    stations: [
      { stationNumber: 1, exerciseName: proposedBlocks[1].exercises?.[0]?.name || templates.main[0].name, equipment: 'Conos / Vallas', cues: 'Despegue explosivo y aterrizaje estable' },
      { stationNumber: 2, exerciseName: proposedBlocks[2].exercises?.[0]?.name || templates.main[1].name, equipment: 'Mancuernas / Kettlebell', cues: 'Espalda neutra y respiración controlada' },
      { stationNumber: 3, exerciseName: 'Aceleración & Frenado Excéntrico 10m', equipment: 'Escaleras / Conos', cues: 'Centro de gravedad bajo en el freno' },
      { stationNumber: 4, exerciseName: proposedBlocks[3].exercises?.[0]?.name || templates.complementary[0].name, equipment: 'Colchoneta / Banda', cues: 'Estabilidad lumbopélvica sin compensar' },
    ],
  };

  return {
    headline:
      action === 'detect_gaps'
        ? `Auditoría Metodológica Training Lab — ${sessionCtx?.title || sport}`
        : action === 'organize_circuit'
        ? `Circuito Estacionado (${proposedCircuit.rounds} vueltas · ${proposedCircuit.workSec}s/${proposedCircuit.restSec}s)`
        : action === 'propose_materials'
        ? `Inventario de Materiales Calculado (${sport})`
        : `Propuesta Training Lab Local — ${sport} (${totalDuration} min)`,
    analysis:
      action === 'detect_gaps'
        ? detectedGaps.length > 0
          ? `Se detectaron ${detectedGaps.length} oportunidad(es) de mejora metodológica en la sesión actual.`
          : 'La estructura temporal y de bloques de la sesión se encuentra equilibrada.'
        : `Borrador determinístico gratuito generado para ${inst} (${sport}, ${totalDuration} min), priorizando ${scoredCatalog.length > 0 ? 'ejercicios reales de tu Biblioteca Oficial' : 'ejercicios metodológicos base'}.`,
    proposedTitle: sessionCtx?.title || `${sport} · Sesión Estructurada ${totalDuration} min`,
    proposedSport: sport,
    proposedDurationMin: totalDuration,
    proposedIntensity: sessionCtx?.intensity || 'Alta (RPE 7-8)',
    proposedMainObjective:
      sessionCtx?.objective ||
      `Desarrollar prestaciones específicas de ${sport} con equilibrio neuromuscular en ${totalDuration} minutos.`,
    proposedSecondaryObjectives: [
      'Mantener calidad técnica en fatiga controlada',
      'Preservar relación carga/recuperación con pausas completas',
    ],
    proposedObservations: FREE_ENGINE_BOUNDARY_NOTE,
    proposedBlocks,
    proposedCircuit: action === 'organize_circuit' || action === 'draft_workout' ? proposedCircuit : undefined,
    proposedMaterials,
    detectedGaps: detectedGaps.length > 0 ? detectedGaps : ['Sin inconsistencias críticas detectadas.'],
    coachCues: [
      'Validar entrada en calor progresiva antes de esfuerzos >85%.',
      'Sostener pausas completas en bloques de potencia y velocidad.',
      'Registrar RPE post-sesión y asistencia para el cálculo ACWR.',
    ],
    recommendations: [
      'Confirmar esta propuesta solo después de revisar cargas, materiales y cupo real del plantel.',
      scoredCatalog.length > 0
        ? `Se vincularon hasta ${Math.min(5, scoredCatalog.length)} ejercicios de tu Biblioteca Oficial con código trazable.`
        : 'Podés agregar fichas personalizadas en Biblioteca de Ejercicios para enriquecer próximas sesiones.',
    ],
  };
}
