import {
  ALL_ROLES,
  ROLE_GROUPS,
  SYSTEM_AREAS,
  SYSTEM_MODULES,
  UNIVERSAL_GESTIONES,
} from '../data/catalog.ts';
import {
  ATHLONIX_ORG_PROFILES,
  ATHLONIX_SECTORS,
  type AthlonixOrgProfile,
  type AthlonixSectorId,
  type AthlonixSectorMeta,
} from '../data/athlonixOrgCatalog.ts';
import {
  ATHLONIX_ROLE_CATEGORIES,
  ATHLONIX_ROLE_PROFILES,
  type Ax02RoleProfile,
} from '../data/athlonixRoleCatalog.ts';
import { ATHLONIX_STAGE3_CAPABILITIES } from '../data/athlonixStage3Catalog.ts';
import { ATHLONIX_STAGE4_CAPABILITIES } from '../data/athlonixStage4Catalog.ts';
import { ATHLONIX_STAGE5_CAPABILITIES } from '../data/athlonixStage5Catalog.ts';
import { ATHLONIX_STAGE6_CAPABILITIES } from '../data/athlonixStage6Catalog.ts';
import { ATHLONIX_STAGE7_CAPABILITIES } from '../data/athlonixStage7Catalog.ts';
import { ATHLONIX_STAGE8_CAPABILITIES } from '../data/athlonixStage8Catalog.ts';
import { ATHLONIX_STAGE9_CAPABILITIES } from '../data/athlonixStage9Catalog.ts';
import { ATHLONIX_STAGE10_CAPABILITIES } from '../data/athlonixStage10Catalog.ts';
import { ATHLONIX_STAGE11_CAPABILITIES } from '../data/athlonixStage11Catalog.ts';
import { ATHLONIX_STAGE12_CAPABILITIES } from '../data/athlonixStage12Catalog.ts';
import { ATHLONIX_STAGE13_CAPABILITIES } from '../data/athlonixStage13Catalog.ts';
import { ATHLONIX_STAGE14_CAPABILITIES } from '../data/athlonixStage14Catalog.ts';
import { ATHLONIX_STAGE15_CAPABILITIES } from '../data/athlonixStage15Catalog.ts';
import { ATHLONIX_STAGE17_CAPABILITIES } from '../data/athlonixStage17Catalog.ts';
import { ATHLONIX_STAGE20_CAPABILITIES } from '../data/athlonixStage20Catalog.ts';
import { buildExtendedAreasAndCoverageFunctions } from '../data/sportProExtendedAreasFunctions.ts';
import {
  isFunctionAllowedForActivity,
  isModuleAllowedForActivity,
  type ActivityPermissionContext,
} from './roleCapabilityMatrix.ts';
import type { SportProRole, SystemArea, SystemModule } from '../types/sportpro.ts';

export interface StageMetadataDef {
  stageNum: number;
  stageCode: string;
  stageLabel: string;
  primarySectors: AthlonixSectorId[];
}

export const STAGE_METADATA: Record<number, StageMetadataDef> = {
  3: {
    stageNum: 3,
    stageCode: 'AX-03',
    stageLabel: 'Padrón Único, Personas & Vínculos',
    primarySectors: ['1.1', '1.2', '1.3', '1.4', '1.5', '1.6', '1.7', '1.8', '1.9', '1.10'],
  },
  4: {
    stageNum: 4,
    stageCode: 'AX-04',
    stageLabel: 'Fuerza, Evaluaciones & Preparación Física',
    primarySectors: ['1.1', '1.2', '1.6', '1.8'],
  },
  5: {
    stageNum: 5,
    stageCode: 'AX-05',
    stageLabel: 'Kinesiología, Rehabilitación & Return to Play',
    primarySectors: ['1.3', '1.1', '1.6'],
  },
  6: {
    stageNum: 6,
    stageCode: 'AX-06',
    stageLabel: 'Nutrición Deportiva & Hidratación',
    primarySectors: ['1.3', '1.1', '1.6', '1.10'],
  },
  7: {
    stageNum: 7,
    stageCode: 'AX-07',
    stageLabel: 'Comedores, Cocina, Recetas & Alergias',
    primarySectors: ['1.4', '1.3', '1.7', '1.10'],
  },
  8: {
    stageNum: 8,
    stageCode: 'AX-08',
    stageLabel: 'Gimnasios, Sucursales & Operación Comercial',
    primarySectors: ['1.2', '1.7'],
  },
  9: {
    stageNum: 9,
    stageCode: 'AX-09',
    stageLabel: 'Fitness Grupal, Programas & Poblaciones Especiales',
    primarySectors: ['1.2', '1.6', '1.7'],
  },
  10: {
    stageNum: 10,
    stageCode: 'AX-10',
    stageLabel: 'Estudios Boutique, Pilates, Yoga & Ciclismo',
    primarySectors: ['1.2', '1.8', '1.6'],
  },
  11: {
    stageNum: 11,
    stageCode: 'AX-11',
    stageLabel: 'Educación Formal, Niveles Escolares & DUA',
    primarySectors: ['1.4', '1.10'],
  },
  12: {
    stageNum: 12,
    stageCode: 'AX-12',
    stageLabel: 'Capacitación Continua, Cursos & Certificaciones',
    primarySectors: ['1.4', '1.5', '1.7', '1.1'],
  },
  13: {
    stageNum: 13,
    stageCode: 'AX-13',
    stageLabel: 'Disciplinas Artísticas, Danza & Jurados',
    primarySectors: ['1.8', '1.4', '1.9'],
  },
  14: {
    stageNum: 14,
    stageCode: 'AX-14',
    stageLabel: 'Disciplinas Acuáticas, Natación & Seguridad Hídrica',
    primarySectors: ['1.8', '1.1', '1.10'],
  },
  15: {
    stageNum: 15,
    stageCode: 'AX-15',
    stageLabel: 'Artes Marciales, Combate, Tatami & Graduaciones',
    primarySectors: ['1.8', '1.1', '1.9'],
  },
  17: {
    stageNum: 17,
    stageCode: 'AX-17',
    stageLabel: 'Bienestar, Recuperación & Cabinas',
    primarySectors: ['1.3', '1.2', '1.9', '1.7'],
  },
  20: {
    stageNum: 20,
    stageCode: 'AX-20',
    stageLabel: 'Colonias, Campamentos & Salidas Educativas',
    primarySectors: ['1.10', '1.4', '1.1'],
  },
};

const MODULE_ID_ALIAS_MAP: Record<string, string> = {
  mantenimiento: 'mantenimiento_preventivo',
  asistencias: 'asistencia',
  gps_cargas: 'telemetria_gps',
  arbitraje: 'arbitraje_oficiales',
  reservas: 'turnos',
  mensajeria: 'chat',
  entrenamiento: 'entrenamientos',
  asistencia_avanzada: 'asistencia',
  tesoreria: 'finanzas',
  familia: 'portal_familias',
  planes: 'gimnasio',
  membresias_gym: 'gimnasio',
  membresias: 'gimnasio',
  psicologia: 'psicologia_deportiva',
  noticias: 'noticias_internas',
  comunicacion_noticias: 'noticias_internas',
  planificacion: 'planificaciones',
  ergonomia: 'biomecanica',
  torneos: 'torneos_fixture',
  facturacion: 'cuotas_planes_cobros',
  cuotas: 'cuotas_planes_cobros',
  caja_pos: 'arqueo_caja',
  inscripciones: 'inscripcion_integral',
  documentacion: 'documentos',
  cursos_academicos: 'cursos',
  salud_medica: 'ficha_medica',
  sos: 'emergencias',
  beneficios: 'mem_cupones_comercios_adheridos',
  tienda: 'tienda_oficial',
  crm_socios: 'marketing_campanas_captacion',
  sedes: 'instalaciones',
  mi_perfil: 'portal_deportista',
  viajes_giras: 'giras_logistica',
  logistica: 'logistica_flota_traslados',
  streaming: 'streaming_vivo',
  biblioteca_ejercicios: 'ejercicios',
  video_analisis: 'videolab',
  fuerza: 'generador_rutinas',
  musica_bpm: 'musica',
  contratos: 'contratos_fichajes',
  rrhh: 'recursos_humanos',
  analitica: 'analitica_avanzada',
  agenda: 'calendario',
};

const VALID_MODULE_IDS = new Set(SYSTEM_MODULES.map((m) => m.id));

export function resolveCanonicalModuleId(rawId: string): string {
  if (VALID_MODULE_IDS.has(rawId)) return rawId;
  const mapped = MODULE_ID_ALIAS_MAP[rawId];
  if (mapped && VALID_MODULE_IDS.has(mapped)) return mapped;
  return 'gestion_universal';
}

export function resolveSectorRecommendedModules(rawIds: string[]): Set<string> {
  return new Set(rawIds.map((id) => resolveCanonicalModuleId(id)));
}

export interface NormalizedModuleFunction {
  id: string;
  code: string;
  kind: 'stage_capability' | 'universal_gestion';
  stageCode: string;
  stageLabel: string;
  categoryTitle: string;
  title: string;
  description: string;
  hostModuleId: string;
  rawHostModuleId: string;
  hostSubSection?: string;
  allowedRoles: SportProRole[];
  privacyTier: string;
  requiresMinorConsent: boolean;
  requiresClinicalRestriction: boolean;
  requiresLeadershipApproval: boolean;
  primarySectors: AthlonixSectorId[];
}

interface RawStageCapShape {
  number: number;
  code: string;
  categoryTitle?: string;
  categoryName?: string;
  title: string;
  description: string;
  hostModuleId: string;
  hostTab?: string;
  allowedRoles: SportProRole[];
  privacyTier?: string;
  clinicalRestrictionMode?: string;
  clinicalProtectionLevel?: string;
  protectionLevel?: string;
  requiresMinorConsent?: boolean;
  requiresMinorConsentCheck?: boolean;
  requiresHealthAuthor?: boolean;
  requiresNutritionClinicalAuthor?: boolean;
  requiresClinicalDietAccess?: boolean;
  requiresLeadershipApproval?: boolean;
  requiresDirectionApproval?: boolean;
}

function normalizeStageCapabilities(
  stageNum: number,
  items: RawStageCapShape[]
): NormalizedModuleFunction[] {
  const meta = STAGE_METADATA[stageNum];
  return items.map((item) => {
    const hostModuleId = resolveCanonicalModuleId(item.hostModuleId);
    const privacy = String(
      item.privacyTier ||
        item.clinicalRestrictionMode ||
        item.clinicalProtectionLevel ||
        item.protectionLevel ||
        'operativo'
    );
    const privacyLower = privacy.toLowerCase();
    const isClinical = Boolean(
      item.requiresHealthAuthor ||
        item.requiresNutritionClinicalAuthor ||
        item.requiresClinicalDietAccess ||
        (privacyLower.includes('clinical') && !privacyLower.includes('non_clinical')) ||
        privacyLower.includes('salud') ||
        privacyLower.includes('restricted_health')
    );
    const isLeadership = Boolean(
      item.requiresLeadershipApproval ||
        item.requiresDirectionApproval ||
        privacy.toLowerCase().includes('leadership')
    );
    const isMinor = Boolean(item.requiresMinorConsent || item.requiresMinorConsentCheck);

    return {
      id: `${meta.stageCode}-${item.code}`,
      code: item.code,
      kind: 'stage_capability',
      stageCode: meta.stageCode,
      stageLabel: meta.stageLabel,
      categoryTitle: item.categoryTitle || item.categoryName || meta.stageLabel,
      title: item.title,
      description: item.description,
      hostModuleId,
      rawHostModuleId: item.hostModuleId,
      hostSubSection: item.hostTab || undefined,
      allowedRoles: item.allowedRoles || ALL_ROLES,
      privacyTier: privacy,
      requiresMinorConsent: isMinor,
      requiresClinicalRestriction: isClinical,
      requiresLeadershipApproval: isLeadership,
      primarySectors: meta.primarySectors,
    };
  });
}

function buildAllModuleFunctions(): NormalizedModuleFunction[] {
  const stagePairs: Array<[number, RawStageCapShape[]]> = [
    [3, ATHLONIX_STAGE3_CAPABILITIES as unknown as RawStageCapShape[]],
    [4, ATHLONIX_STAGE4_CAPABILITIES as unknown as RawStageCapShape[]],
    [5, ATHLONIX_STAGE5_CAPABILITIES as unknown as RawStageCapShape[]],
    [6, ATHLONIX_STAGE6_CAPABILITIES as unknown as RawStageCapShape[]],
    [7, ATHLONIX_STAGE7_CAPABILITIES as unknown as RawStageCapShape[]],
    [8, ATHLONIX_STAGE8_CAPABILITIES as unknown as RawStageCapShape[]],
    [9, ATHLONIX_STAGE9_CAPABILITIES as unknown as RawStageCapShape[]],
    [10, ATHLONIX_STAGE10_CAPABILITIES as unknown as RawStageCapShape[]],
    [11, ATHLONIX_STAGE11_CAPABILITIES as unknown as RawStageCapShape[]],
    [12, ATHLONIX_STAGE12_CAPABILITIES as unknown as RawStageCapShape[]],
    [13, ATHLONIX_STAGE13_CAPABILITIES as unknown as RawStageCapShape[]],
    [14, ATHLONIX_STAGE14_CAPABILITIES as unknown as RawStageCapShape[]],
    [15, ATHLONIX_STAGE15_CAPABILITIES as unknown as RawStageCapShape[]],
    [17, ATHLONIX_STAGE17_CAPABILITIES as unknown as RawStageCapShape[]],
    [20, ATHLONIX_STAGE20_CAPABILITIES as unknown as RawStageCapShape[]],
  ];

  const moduleMap = new Map<string, SystemModule>(SYSTEM_MODULES.map((m) => [m.id, m]));
  const normalizedStages = stagePairs.flatMap(([stageNum, caps]) =>
    normalizeStageCapabilities(stageNum, caps)
  );

  const normalizedGestiones: NormalizedModuleFunction[] = UNIVERSAL_GESTIONES.map((g) => {
    const hostModuleId = resolveCanonicalModuleId(g.targetModuleId);
    const hostMod = moduleMap.get(hostModuleId);
    return {
      id: `UG-${g.code}`,
      code: g.code,
      kind: 'universal_gestion',
      stageCode: 'GESTIÓN 360',
      stageLabel: 'Gestiones Universales',
      categoryTitle: g.category,
      title: g.title,
      description: `Flujo operativo transversal (${g.sector}) · SLA objetivo: ${g.sla}. Se ejecuta directamente en ${hostMod?.title ?? hostModuleId}.`,
      hostModuleId,
      rawHostModuleId: g.targetModuleId,
      hostSubSection: g.sector,
      allowedRoles: hostMod?.allowedRoles ?? ALL_ROLES,
      privacyTier:
        hostMod && hostMod.allowedRoles.length <= 5 ? 'restricted_role' : 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction:
        hostMod?.areaId === 'area_salud' &&
        !['progreso_360', 'evaluaciones', 'laboratorio_progresion', 'objetivos_habitos', 'banco_pruebas_fisicas', 'recuperacion_wellness'].includes(
          hostModuleId
        ),
      requiresLeadershipApproval:
        hostMod?.areaId === 'area_finanzas' || hostMod?.areaId === 'area_sistema',
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    };
  });

  const rolesOf = (moduleId: string): SportProRole[] =>
    moduleMap.get(moduleId)?.allowedRoles ?? ALL_ROLES;

  const extendedFunctions: NormalizedModuleFunction[] = [
    {
      id: 'EXT-PERS-01',
      code: 'PERS-01',
      kind: 'universal_gestion',
      stageCode: 'DISEÑO 360',
      stageLabel: 'Personalización de Usuario',
      categoryTitle: 'Colores & Tarjetas',
      title: 'Estudio de Colores Personalizados por Usuario',
      description: 'Permite a cada jugador, socio, cliente, entrenador o administrador elegir su paleta, acento y fondos.',
      hostModuleId: 'personalizacion',
      rawHostModuleId: 'personalizacion',
      allowedRoles: rolesOf('personalizacion'),
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-PERS-02',
      code: 'PERS-02',
      kind: 'universal_gestion',
      stageCode: 'DISEÑO 360',
      stageLabel: 'Personalización de Usuario',
      categoryTitle: 'Colores & Tarjetas',
      title: 'Selector de Diseño y Curvatura de Tarjetas',
      description: 'Cambia entre estilos Neon, Glass, Sólido, Editorial, Degradado y Contorno Pro con bordes y sombras.',
      hostModuleId: 'personalizacion',
      rawHostModuleId: 'personalizacion',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-RUT-01',
      code: 'RUT-01',
      kind: 'universal_gestion',
      stageCode: 'AX-04',
      stageLabel: 'Entrenamiento & Fuerza',
      categoryTitle: 'Constructor WOD',
      title: 'Calculador Automático de Cargas % 1RM y Bloques',
      description: 'Genera sesiones por bloque con cálculo de kg por porcentaje de 1RM, timer en vivo y exportación CSV.',
      hostModuleId: 'generador_rutinas',
      rawHostModuleId: 'generador_rutinas',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-TR-01',
      code: 'TRS-01',
      kind: 'universal_gestion',
      stageCode: 'GESTIÓN 360',
      stageLabel: 'Logística & Traslados',
      categoryTitle: 'Combis & Carpool',
      title: 'Reserva de Plazas en Combis y Carpooling de Familias',
      description: 'Gestión de rutas, asientos libres y lista de pasajeros confirmados.',
      hostModuleId: 'reservas_transporte',
      rawHostModuleId: 'reservas_transporte',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-MOL-01',
      code: 'MOL-01',
      kind: 'universal_gestion',
      stageCode: 'AX-08',
      stageLabel: 'Control de Accesos',
      categoryTitle: 'Molinetes & Visitas',
      title: 'Validación QR/DNI/RFID y Emisión de Pases Visita',
      description: 'Control de ingreso según vigencia de cuota y pases temporales para invitados.',
      hostModuleId: 'check_in_facial_rfid',
      rawHostModuleId: 'check_in_facial_rfid',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-WAL-01',
      code: 'WAL-01',
      kind: 'universal_gestion',
      stageCode: 'GESTIÓN 360',
      stageLabel: 'Pagos & Créditos',
      categoryTitle: 'Billetera Virtual',
      title: 'Saldo ARS$, Packs de Clases y Consumos en Sede',
      description: 'Carga de saldo, canje de packs de turnos y pagos rápidos en cantina o tienda.',
      hostModuleId: 'billetera_virtual',
      rawHostModuleId: 'billetera_virtual',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-STR-01',
      code: 'STR-01',
      kind: 'universal_gestion',
      stageCode: 'GESTIÓN 360',
      stageLabel: 'Transmisión & TV',
      categoryTitle: 'Marcador en Vivo',
      title: 'Tablero Electrónico en Vivo y Ticker de Incidencias',
      description: 'Reloj de partido, tanteador local/visita y cronología de jugadas en directo.',
      hostModuleId: 'streaming_vivo',
      rawHostModuleId: 'streaming_vivo',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-HAB-01',
      code: 'HAB-01',
      kind: 'universal_gestion',
      stageCode: 'AX-17',
      stageLabel: 'Hábitos & Metas',
      categoryTitle: 'Seguimiento Personal',
      title: 'Checklist Diario de Hábitos, Rachas y Objetivos',
      description: 'Seguimiento de hidratación, sueño, movilidad y metas deportivas cuantificables.',
      hostModuleId: 'objetivos_habitos',
      rawHostModuleId: 'objetivos_habitos',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-CHK-01',
      code: 'CHK-01',
      kind: 'universal_gestion',
      stageCode: 'GESTIÓN 360',
      stageLabel: 'Operación Diaria',
      categoryTitle: 'Apertura & Cierre',
      title: 'Checklist Operativo de Apertura, Seguridad y Cierre por Turno',
      description: 'Inspección diaria de luces, vestuarios, canchas, botiquín DEA y cierre de sede con exportación CSV.',
      hostModuleId: 'checklists_operativos',
      rawHostModuleId: 'checklists_operativos',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-VOL-01',
      code: 'VOL-01',
      kind: 'universal_gestion',
      stageCode: 'AX-03',
      stageLabel: 'Personas & Plantel',
      categoryTitle: 'Colaboradores',
      title: 'Asignación de Voluntarios, Mesas de Control y Turnos de Jornada',
      description: 'Registro de voluntarios y colaboradores con puesto, franja horaria y acreditación en vivo.',
      hostModuleId: 'voluntarios_staff',
      rawHostModuleId: 'voluntarios_staff',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-PR-01',
      code: 'PR-01',
      kind: 'universal_gestion',
      stageCode: 'AX-04',
      stageLabel: 'Fuerza & Rendimiento',
      categoryTitle: 'Marcas Personales',
      title: 'Registro Histórico de Récords Personales (PRs) y Progresión',
      description: 'Seguimiento de mejores marcas en fuerza, velocidad, salto y resistencia con cálculo de mejora.',
      hostModuleId: 'marcas_personales',
      rawHostModuleId: 'marcas_personales',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-CONV-01',
      code: 'CONV-01',
      kind: 'universal_gestion',
      stageCode: 'GESTIÓN 360',
      stageLabel: 'Competición & Partidos',
      categoryTitle: 'Citaciones',
      title: 'Armado de Convocatorias, Dorsales y Confirmación de Familias',
      description: 'Selección de plantel desde padrón, asignación de camisetas, estado de asistencia y copia rápida.',
      hostModuleId: 'convocatorias_citaciones',
      rawHostModuleId: 'convocatorias_citaciones',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-MNT-01',
      code: 'MNT-01',
      kind: 'universal_gestion',
      stageCode: 'AX-08',
      stageLabel: 'Instalaciones & Gimnasio',
      categoryTitle: 'Mantenimiento',
      title: 'Órdenes de Trabajo Técnico, Canchas y Equipos Smart Gym',
      description: 'Gestión de mantenimiento preventivo/correctivo por prioridad, estado y presupuesto en ARS$.',
      hostModuleId: 'mantenimiento_preventivo',
      rawHostModuleId: 'mantenimiento_preventivo',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-VIA-01',
      code: 'VIA-01',
      kind: 'universal_gestion',
      stageCode: 'GESTIÓN 360',
      stageLabel: 'Finanzas & Delegaciones',
      categoryTitle: 'Viáticos ARS$',
      title: 'Fondo Común de Giras, Rendición de Comprobantes y Reembolsos',
      description: 'Control de presupuesto por delegación, carga de tickets y aprobación de rendiciones en ARS$.',
      hostModuleId: 'viaticos_rendiciones',
      rawHostModuleId: 'viaticos_rendiciones',
      allowedRoles: ALL_ROLES,
      privacyTier: 'restricted_role',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: true,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-EQP-01',
      code: 'EQP-01',
      kind: 'universal_gestion',
      stageCode: 'GESTIÓN 360',
      stageLabel: 'Comunidad & Familias',
      categoryTitle: 'Bolsa Interna',
      title: 'Publicación e Intercambio de Indumentaria, Botines y Elementos',
      description: 'Mercado interno verificado entre socios y familias para venta, préstamo o donación de equipo.',
      hostModuleId: 'bolsa_equipamiento',
      rawHostModuleId: 'bolsa_equipamiento',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-RET-01',
      code: 'RET-01',
      kind: 'universal_gestion',
      stageCode: 'GESTIÓN 360',
      stageLabel: 'Analítica e Informes',
      categoryTitle: 'Retención',
      title: 'Radar de Riesgo de Deserción y Seguimiento Preventivo',
      description: 'Identificación temprana de socios con baja asistencia o cuota pendiente y registro de contacto.',
      hostModuleId: 'radar_retencion',
      rawHostModuleId: 'radar_retencion',
      allowedRoles: ALL_ROLES,
      privacyTier: 'restricted_role',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-CRD-01',
      code: 'CRD-01',
      kind: 'universal_gestion',
      stageCode: 'GESTIÓN 360',
      stageLabel: 'Herramientas & QR',
      categoryTitle: 'Credenciales',
      title: 'Diseñador de Carnets QR, Pases de Torneo y Diplomas Oficiales',
      description: 'Generación instantánea e impresión de credenciales personalizadas con logo y colores de la sede.',
      hostModuleId: 'generador_credenciales',
      rawHostModuleId: 'generador_credenciales',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-AUT-01',
      code: 'AUT-01',
      kind: 'universal_gestion',
      stageCode: 'GESTIÓN 360',
      stageLabel: 'Personas & Familias',
      categoryTitle: 'Autorizaciones',
      title: 'Autorizaciones Digitales de Menores, Viajes y Salidas',
      description: 'Permisos firmados por tutores con DNI, contacto de emergencia y envío rápido por WhatsApp.',
      hostModuleId: 'autorizaciones_viajes',
      rawHostModuleId: 'autorizaciones_viajes',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: true,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-RPE-01',
      code: 'RPE-01',
      kind: 'universal_gestion',
      stageCode: 'AX-05',
      stageLabel: 'Entrenamiento & Carga',
      categoryTitle: 'Carga sRPE',
      title: 'Control de Carga Interna Foster (sRPE), Monotonía y ACWR',
      description: 'Registro de esfuerzo percibido, duración, fatiga semanal y alertas tempranas de sobrecarga.',
      hostModuleId: 'pizarra_cargas_rpe',
      rawHostModuleId: 'pizarra_cargas_rpe',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-PLV-01',
      code: 'PLV-01',
      kind: 'universal_gestion',
      stageCode: 'GESTIÓN 360',
      stageLabel: 'Competición & Partidos',
      categoryTitle: 'Planillero Vivo',
      title: 'Cronómetro de Partido, Goles, Tarjetas y Parte por WhatsApp',
      description: 'Registro minuto a minuto de incidencias en campo y exportación instantánea del acta.',
      hostModuleId: 'planillero_vivo_actas',
      rawHostModuleId: 'planillero_vivo_actas',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-BAR-01',
      code: 'BAR-01',
      kind: 'universal_gestion',
      stageCode: 'AX-07',
      stageLabel: 'Salud & Rendimiento',
      categoryTitle: 'Tests & Baremo',
      title: 'Batería de Tests Físicos (Yo-Yo, CMJ, Sprint) con Baremo Automático',
      description: 'Evaluación estandarizada por categoría con clasificación automática de nivel y rankings.',
      hostModuleId: 'banco_pruebas_fisicas',
      rawHostModuleId: 'banco_pruebas_fisicas',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-VST-01',
      code: 'VST-01',
      kind: 'universal_gestion',
      stageCode: 'AX-08',
      stageLabel: 'Instalaciones & Seguridad',
      categoryTitle: 'Vestuarios & DEA',
      title: 'Asignación de Vestuarios, Llaves y Stock/Vencimiento de Botiquín DEA',
      description: 'Control operativo de vestuarios por turno e insumos médicos críticos.',
      hostModuleId: 'control_vestuarios_botiquin',
      rawHostModuleId: 'control_vestuarios_botiquin',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-CUO-01',
      code: 'CUO-01',
      kind: 'universal_gestion',
      stageCode: 'GESTIÓN 360',
      stageLabel: 'Finanzas & Cobranzas',
      categoryTitle: 'Cuotas & Recibos',
      title: 'Planes Arancelarios ARS$, Control de Morosidad y Emisión de Recibos',
      description: 'Gestión de cuotas mensuales, pagos parciales/totales y recordatorios por WhatsApp.',
      hostModuleId: 'cuotas_planes_cobros',
      rawHostModuleId: 'cuotas_planes_cobros',
      allowedRoles: ALL_ROLES,
      privacyTier: 'restricted_role',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: true,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-CLI-01',
      code: 'CLI-01',
      kind: 'universal_gestion',
      stageCode: 'AX-03',
      stageLabel: 'Operación & Canchas',
      categoryTitle: 'Canchas & Clima',
      title: 'Estado de Canchas, Contingencia por Lluvia y Reprogramación',
      description: 'Semáforo por campo, horarios reprogramados y difusión rápida por WhatsApp a categorías.',
      hostModuleId: 'protocolo_lluvia_canchas',
      rawHostModuleId: 'protocolo_lluvia_canchas',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-CLP-01',
      code: 'CLP-01',
      kind: 'universal_gestion',
      stageCode: 'AX-05',
      stageLabel: 'Entrenamiento & Video',
      categoryTitle: 'Clips & Feedback',
      title: 'Banco de Clips Tácticos y Seguimiento de Correcciones',
      description: 'Registro de jugadas con marca de tiempo, asignación al jugador y confirmación de lectura.',
      hostModuleId: 'banco_videos_analisis',
      rawHostModuleId: 'banco_videos_analisis',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-TBL-01',
      code: 'TBL-01',
      kind: 'universal_gestion',
      stageCode: 'AX-06',
      stageLabel: 'Competición & Torneos',
      categoryTitle: 'Posiciones & Gol',
      title: 'Tabla de Posiciones Automática, Goleadores y Valla Invicta',
      description: 'Ranking por puntos/DG/GF y tabla individual de goles, asistencias y tarjetas.',
      hostModuleId: 'torneo_goleadores_tablas',
      rawHostModuleId: 'torneo_goleadores_tablas',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-SUD-01',
      code: 'SUD-01',
      kind: 'universal_gestion',
      stageCode: 'AX-07',
      stageLabel: 'Salud & Hidratación',
      categoryTitle: 'Sudoración',
      title: 'Pesaje Pre/Post Sesión, Tasa de Sudoración (L/h) y Reposición',
      description: 'Calculadora clínica de pérdida hídrica y alerta preventiva de deshidratación.',
      hostModuleId: 'control_hidratacion_peso',
      rawHostModuleId: 'control_hidratacion_peso',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-CJC-01',
      code: 'CJC-01',
      kind: 'universal_gestion',
      stageCode: 'GESTIÓN 360',
      stageLabel: 'Finanzas & Turnos',
      categoryTitle: 'Caja Chica ARS$',
      title: 'Control de Caja Chica, Movimientos por Turno y Arqueo Neto',
      description: 'Registro de ingresos, egresos con comprobante y conciliación de saldo físico en ARS$.',
      hostModuleId: 'caja_chica_buffet_turnos',
      rawHostModuleId: 'caja_chica_buffet_turnos',
      allowedRoles: ALL_ROLES,
      privacyTier: 'restricted_role',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: true,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-PRS-01',
      code: 'PRS-01',
      kind: 'universal_gestion',
      stageCode: 'GESTIÓN 360',
      stageLabel: 'Comunidad & Prensa',
      categoryTitle: 'Prensa & Redes',
      title: 'Generador de Previas, Placas de Resultado y Gacetillas',
      description: 'Textos estructurados listos para copiar y publicar en WhatsApp y redes del club.',
      hostModuleId: 'sala_prensa_partidos',
      rawHostModuleId: 'sala_prensa_partidos',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    // 14) Academia, Escuelas y Formación
    {
      id: 'EXT-ACA-01',
      code: 'ACA-01',
      kind: 'universal_gestion',
      stageCode: 'AX-11',
      stageLabel: 'Academia & Escuelas',
      categoryTitle: 'Escuelas Formativas',
      title: 'Gestión de Grupos Formativos por Edad, Nivel y Cupo Máximo',
      description: 'Administración de comisiones infanto-juveniles, docentes asignados, días y horarios de cursada.',
      hostModuleId: 'academia_escuelas_formativas',
      rawHostModuleId: 'academia_escuelas_formativas',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: true,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-ACA-02',
      code: 'ACA-02',
      kind: 'universal_gestion',
      stageCode: 'AX-11',
      stageLabel: 'Academia & Escuelas',
      categoryTitle: 'Escuelas Formativas',
      title: 'Control de Vacantes, Lista de Espera y Pase de Nivel',
      description: 'Cálculo automático de disponibilidad por comisión y promoción de alumnos entre niveles técnicos.',
      hostModuleId: 'academia_escuelas_formativas',
      rawHostModuleId: 'academia_escuelas_formativas',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-ACA-03',
      code: 'ACA-03',
      kind: 'universal_gestion',
      stageCode: 'AX-11',
      stageLabel: 'Academia & Escuelas',
      categoryTitle: 'Escuelas Formativas',
      title: 'Sincronización de Categorías Institucionales con Escuelas',
      description: 'Vínculo directo entre las categorías creadas en Disciplinas y las comisiones formativas activas.',
      hostModuleId: 'academia_escuelas_formativas',
      rawHostModuleId: 'academia_escuelas_formativas',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-BOL-01',
      code: 'BOL-01',
      kind: 'universal_gestion',
      stageCode: 'AX-11',
      stageLabel: 'Academia & Boletines',
      categoryTitle: 'Boletines Escolares',
      title: 'Evaluación Periódica de Técnica, Valores y Compañerismo',
      description: 'Calificación por dimensiones formativas (técnica, disciplina, asistencia escolar y progreso).',
      hostModuleId: 'academia_boletines_progreso',
      rawHostModuleId: 'academia_boletines_progreso',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: true,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-BOL-02',
      code: 'BOL-02',
      kind: 'universal_gestion',
      stageCode: 'AX-11',
      stageLabel: 'Academia & Boletines',
      categoryTitle: 'Boletines Escolares',
      title: 'Seguimiento de Rendimiento Académico Escolar Compatible',
      description: 'Registro de situación escolar del menor y alertas preventivas para acompañar horarios de estudio.',
      hostModuleId: 'academia_boletines_progreso',
      rawHostModuleId: 'academia_boletines_progreso',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: true,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-BOL-03',
      code: 'BOL-03',
      kind: 'universal_gestion',
      stageCode: 'AX-11',
      stageLabel: 'Academia & Boletines',
      categoryTitle: 'Boletines Escolares',
      title: 'Envío de Boletín Formativo a Familias por WhatsApp y CSV',
      description: 'Resumen estructurado por alumno listo para compartir con padres/tutores o descargar en planilla.',
      hostModuleId: 'academia_boletines_progreso',
      rawHostModuleId: 'academia_boletines_progreso',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    // 15) Logística, Flota y Delegaciones
    {
      id: 'EXT-FLT-01',
      code: 'FLT-01',
      kind: 'universal_gestion',
      stageCode: 'AX-08',
      stageLabel: 'Logística & Flota',
      categoryTitle: 'Flota Vehicular',
      title: 'Registro de Micros, Combis, VTV y Vigencia de Seguros',
      description: 'Control de unidades propias o contratadas, capacidad de asientos, patente y vencimientos obligatorios.',
      hostModuleId: 'logistica_flota_traslados',
      rawHostModuleId: 'logistica_flota_traslados',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-FLT-02',
      code: 'FLT-02',
      kind: 'universal_gestion',
      stageCode: 'AX-08',
      stageLabel: 'Logística & Flota',
      categoryTitle: 'Flota Vehicular',
      title: 'Hoja de Ruta con Horarios de Salida, Regreso y Chofer',
      description: 'Asignación de conductor habilitado, reloj de partida/llegada y destino para delegaciones.',
      hostModuleId: 'logistica_flota_traslados',
      rawHostModuleId: 'logistica_flota_traslados',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-FLT-03',
      code: 'FLT-03',
      kind: 'universal_gestion',
      stageCode: 'AX-08',
      stageLabel: 'Logística & Flota',
      categoryTitle: 'Flota Vehicular',
      title: 'Cálculo de Costos de Traslado y Peajes en ARS$',
      description: 'Presupuesto total de traslados por categoría y exportación de hoja de ruta en CSV.',
      hostModuleId: 'logistica_flota_traslados',
      rawHostModuleId: 'logistica_flota_traslados',
      allowedRoles: ALL_ROLES,
      privacyTier: 'restricted_role',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: true,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-HSP-01',
      code: 'HSP-01',
      kind: 'universal_gestion',
      stageCode: 'AX-20',
      stageLabel: 'Logística & Hospedajes',
      categoryTitle: 'Hospedajes & Utilería',
      title: 'Distribución de Habitaciones, Camas y Responsables de Piso',
      description: 'Asignación de cuartos por delegación, cantidad de plazas y coordinador adulto a cargo.',
      hostModuleId: 'logistica_hospedajes_utileria',
      rawHostModuleId: 'logistica_hospedajes_utileria',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: true,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-HSP-02',
      code: 'HSP-02',
      kind: 'universal_gestion',
      stageCode: 'AX-20',
      stageLabel: 'Logística & Hospedajes',
      categoryTitle: 'Hospedajes & Utilería',
      title: 'Control de Baúles de Utilería, Indumentaria y Pelotas en Gira',
      description: 'Checklist de despacho y retorno de equipamiento completo para evitar faltantes fuera de sede.',
      hostModuleId: 'logistica_hospedajes_utileria',
      rawHostModuleId: 'logistica_hospedajes_utileria',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-HSP-03',
      code: 'HSP-03',
      kind: 'universal_gestion',
      stageCode: 'AX-20',
      stageLabel: 'Logística & Hospedajes',
      categoryTitle: 'Hospedajes & Utilería',
      title: 'Régimen de Comidas y Horarios de Check-In / Check-Out',
      description: 'Coordinación de media pensión o pensión completa y horarios exactos de ingreso/egreso del hotel.',
      hostModuleId: 'logistica_hospedajes_utileria',
      rawHostModuleId: 'logistica_hospedajes_utileria',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    // 16) eSports, Simulación e Innovación
    {
      id: 'EXT-ESP-01',
      code: 'ESP-01',
      kind: 'universal_gestion',
      stageCode: 'GESTIÓN 360',
      stageLabel: 'eSports & Gaming',
      categoryTitle: 'Rosters eSports',
      title: 'Armado de Rosters Competitivos, Gamertags y Roles In-Game',
      description: 'Registro de jugadores por título (EA FC, Valorant, LoL, SimRacing), división y ranking ELO.',
      hostModuleId: 'esports_rosters_scrims',
      rawHostModuleId: 'esports_rosters_scrims',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-ESP-02',
      code: 'ESP-02',
      kind: 'universal_gestion',
      stageCode: 'GESTIÓN 360',
      stageLabel: 'eSports & Gaming',
      categoryTitle: 'Rosters eSports',
      title: 'Agenda de Scrims, Ligas Virtuales y Marcadores Oficiales',
      description: 'Programación de entrenamientos competitivos con horario exacto, rival y resultado de serie.',
      hostModuleId: 'esports_rosters_scrims',
      rawHostModuleId: 'esports_rosters_scrims',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-ESP-03',
      code: 'ESP-03',
      kind: 'universal_gestion',
      stageCode: 'GESTIÓN 360',
      stageLabel: 'eSports & Gaming',
      categoryTitle: 'Rosters eSports',
      title: 'Difusión de Convocatoria eSports y Resultados por WhatsApp',
      description: 'Envío en 1 clic de citación de scrim o resultado oficial a la comunidad gamer del club.',
      hostModuleId: 'esports_rosters_scrims',
      rawHostModuleId: 'esports_rosters_scrims',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-IOT-01',
      code: 'IOT-01',
      kind: 'universal_gestion',
      stageCode: 'AX-04',
      stageLabel: 'Innovación & Wearables',
      categoryTitle: 'Sensores IoT',
      title: 'Inventario de Chalecos GPS, Bandas FC y Cámaras Tácticas',
      description: 'Seguimiento por número de serie, tipo de sensor y asignación nominal al deportista.',
      hostModuleId: 'innovacion_sensores_iot',
      rawHostModuleId: 'innovacion_sensores_iot',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-IOT-02',
      code: 'IOT-02',
      kind: 'universal_gestion',
      stageCode: 'AX-04',
      stageLabel: 'Innovación & Wearables',
      categoryTitle: 'Sensores IoT',
      title: 'Monitoreo de Batería, Firmware y Estado de Calibración',
      description: 'Alertas preventivas de dispositivos con baja carga (<30%) o pendientes de calibración.',
      hostModuleId: 'innovacion_sensores_iot',
      rawHostModuleId: 'innovacion_sensores_iot',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-IOT-03',
      code: 'IOT-03',
      kind: 'universal_gestion',
      stageCode: 'AX-04',
      stageLabel: 'Innovación & Wearables',
      categoryTitle: 'Sensores IoT',
      title: 'Historial de Préstamo y Devolución de Wearables por Sesión',
      description: 'Trazabilidad de entrega en campo/laboratorio y exportación rápida en CSV.',
      hostModuleId: 'innovacion_sensores_iot',
      rawHostModuleId: 'innovacion_sensores_iot',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    // 17) Legales, Gobernanza y Club Sostenible
    {
      id: 'EXT-LEG-01',
      code: 'LEG-01',
      kind: 'universal_gestion',
      stageCode: 'AX-03',
      stageLabel: 'Legales & Salvaguarda',
      categoryTitle: 'Salvaguarda & Ética',
      title: 'Control de Antecedentes del Staff y Protección al Menor',
      description: 'Seguimiento de certificados de buena conducta, vigencia anual y capacitación en salvaguarda.',
      hostModuleId: 'legales_cumplimiento_etica',
      rawHostModuleId: 'legales_cumplimiento_etica',
      allowedRoles: ALL_ROLES,
      privacyTier: 'restricted_role',
      requiresMinorConsent: true,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: true,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-LEG-02',
      code: 'LEG-02',
      kind: 'universal_gestion',
      stageCode: 'AX-03',
      stageLabel: 'Legales & Salvaguarda',
      categoryTitle: 'Salvaguarda & Ética',
      title: 'Registro de Adhesión al Código de Ética y Reglamento Interno',
      description: 'Control nominal de firmas vigentes de entrenadores, dirigentes y colaboradores.',
      hostModuleId: 'legales_cumplimiento_etica',
      rawHostModuleId: 'legales_cumplimiento_etica',
      allowedRoles: ALL_ROLES,
      privacyTier: 'restricted_role',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: true,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-LEG-03',
      code: 'LEG-03',
      kind: 'universal_gestion',
      stageCode: 'AX-03',
      stageLabel: 'Legales & Salvaguarda',
      categoryTitle: 'Salvaguarda & Ética',
      title: 'Alertas de Vencimiento Normativo y Auditoría Documental',
      description: 'Semáforo de documentos vigentes, por vencer o pendientes con descarga de padrón legal CSV.',
      hostModuleId: 'legales_cumplimiento_etica',
      rawHostModuleId: 'legales_cumplimiento_etica',
      allowedRoles: ALL_ROLES,
      privacyTier: 'restricted_role',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: true,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-VRD-01',
      code: 'VRD-01',
      kind: 'universal_gestion',
      stageCode: 'GESTIÓN 360',
      stageLabel: 'Sostenibilidad & Comunidad',
      categoryTitle: 'Club Verde',
      title: 'Registro de Puntos Limpios, Reciclaje y Reducción de Plásticos',
      description: 'Medición de kilogramos reciclados y botellas reutilizables en entrenamientos y partidos.',
      hostModuleId: 'sostenibilidad_club_verde',
      rawHostModuleId: 'sostenibilidad_club_verde',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-VRD-02',
      code: 'VRD-02',
      kind: 'universal_gestion',
      stageCode: 'GESTIÓN 360',
      stageLabel: 'Sostenibilidad & Comunidad',
      categoryTitle: 'Club Verde',
      title: 'Jornadas Solidarias, Donación de Indumentaria y Voluntariado',
      description: 'Seguimiento de campañas comunitarias, participación por categoría y reporte de impacto.',
      hostModuleId: 'sostenibilidad_club_verde',
      rawHostModuleId: 'sostenibilidad_club_verde',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-VRD-03',
      code: 'VRD-03',
      kind: 'universal_gestion',
      stageCode: 'GESTIÓN 360',
      stageLabel: 'Sostenibilidad & Comunidad',
      categoryTitle: 'Club Verde',
      title: 'Eficiencia Energética, Iluminación LED y Cuidado Hídrico',
      description: 'Control de iniciativas verdes de infraestructura y difusión de metas ambientales del club.',
      hostModuleId: 'sostenibilidad_club_verde',
      rawHostModuleId: 'sostenibilidad_club_verde',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    // 18) SPORTPRO AI CENTRAL
    {
      id: 'EXT-AIC-01',
      code: 'AIC-01',
      kind: 'universal_gestion',
      stageCode: 'IA CENTRAL',
      stageLabel: 'SPORTPRO AI CENTRAL',
      categoryTitle: 'Consultas Verificables',
      title: 'Consultas Inteligentes, Tablas y Gráficos Multi-Institución',
      description: 'Motor unificado de preguntas en lenguaje natural con aislamiento por sede, protección de menores y fuentes verificables.',
      hostModuleId: 'sportpro_ai_central',
      rawHostModuleId: 'sportpro_ai_central',
      allowedRoles: ALL_ROLES,
      privacyTier: 'operativo',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: false,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-AIC-02',
      code: 'AIC-02',
      kind: 'universal_gestion',
      stageCode: 'IA CENTRAL',
      stageLabel: 'SPORTPRO AI CENTRAL',
      categoryTitle: 'Gobernanza IA',
      title: 'Historial Aislado, Límites de Uso y Panel Administrativo IA',
      description: 'Control de cuotas por usuario, sincronización documental real y configuración segura de proveedores sin exponer claves.',
      hostModuleId: 'sportpro_ai_central',
      rawHostModuleId: 'sportpro_ai_central',
      allowedRoles: ALL_ROLES,
      privacyTier: 'restricted_role',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: true,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    // 19) Administración Institucional 360°
    {
      id: 'EXT-ADM-01',
      code: 'ADM-01',
      kind: 'universal_gestion',
      stageCode: 'GOBIERNO 360',
      stageLabel: 'Administración Institucional 360°',
      categoryTitle: 'Gobierno & Dirección',
      title: 'Tablero de Gobierno, Comisión Directiva, Reglamentos y Temporadas',
      description: 'Gestión unificada de actas, organigrama, resoluciones y calendario institucional multi-sede.',
      hostModuleId: 'administracion_institucional',
      rawHostModuleId: 'administracion_institucional',
      allowedRoles: ALL_ROLES,
      privacyTier: 'restricted_role',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: true,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
    {
      id: 'EXT-ADM-02',
      code: 'ADM-02',
      kind: 'universal_gestion',
      stageCode: 'GOBIERNO 360',
      stageLabel: 'Administración Institucional 360°',
      categoryTitle: 'Control & Riesgos',
      title: 'Semáforo Ejecutivo, Expediente 360°, Riesgos y Gemelo Digital',
      description: 'Supervisión transversal de personas, economía, operaciones, alertas críticas y auditoría institucional.',
      hostModuleId: 'administracion_institucional',
      rawHostModuleId: 'administracion_institucional',
      allowedRoles: ALL_ROLES,
      privacyTier: 'restricted_role',
      requiresMinorConsent: false,
      requiresClinicalRestriction: false,
      requiresLeadershipApproval: true,
      primarySectors: ATHLONIX_SECTORS.map((s) => s.id),
    },
  ];

  // Dedicated screens have real operations even when they are not part of an
  // AX stage. Register them so search, navigation and the catalog agree.
  const toolOperations: Array<[string,string,string,string,string]> = [
    ['CAL-01','calidad_registros','Inspeccionar registros','Detectar campos incompletos, fechas inválidas y posibles duplicados en los módulos habilitados.','Calidad de datos'],
    ['CAL-02','calidad_registros','Exportar hallazgos','Descargar el listado filtrado de problemas de calidad en CSV.','Calidad de datos'],
    ['CON-01','planes_contingencia','Crear y editar planes','Definir responsables operativos, fecha y pasos para una contingencia.','Contingencias'],
    ['CON-02','planes_contingencia','Seguimiento de pasos','Marcar los pasos realizados y consultar el avance del plan.','Contingencias'],
    ['AFO-01','simulador_aforo','Calcular escenarios','Comparar capacidad, asistentes, ingresos y costos de un evento.','Aforo y presupuesto'],
    ['AFO-02','simulador_aforo','Gestionar escenarios','Guardar, abrir y archivar escenarios de aforo.','Aforo y presupuesto'],
    ['SIN-01','monitor_sincronizacion','Consultar conexión y sesión','Ver el estado de la red y la verificación de la sesión.','Sincronización'],
    ['SIN-02','monitor_sincronizacion','Reintentar envíos pendientes','Consultar la cola propia de la institución y reintentar los envíos disponibles.','Sincronización'],
  ];
  const normalizedTools: NormalizedModuleFunction[] = toolOperations.map(([code,module,title,description,categoryTitle]) => ({
    id:'EXT-'+code, code, kind:'universal_gestion', stageCode:'HERRAMIENTAS',
    stageLabel:'Herramientas operativas', categoryTitle, title, description,
    hostModuleId:module, rawHostModuleId:module, allowedRoles:rolesOf(module),
    privacyTier:'operativo', requiresMinorConsent:false, requiresClinicalRestriction:false,
    requiresLeadershipApproval:false, primarySectors:ATHLONIX_SECTORS.map(s=>s.id),
  }));
  const scopedExtendedFunctions = extendedFunctions.map((fn) => ({
    ...fn,
    allowedRoles: moduleMap.get(fn.hostModuleId)?.allowedRoles ?? fn.allowedRoles,
  }));

  return [...normalizedStages, ...normalizedGestiones, ...scopedExtendedFunctions, ...normalizedTools, ...buildExtendedAreasAndCoverageFunctions()];
}

export const ALL_PLATFORM_FUNCTIONS: NormalizedModuleFunction[] = buildAllModuleFunctions();

export const FUNCTIONS_BY_MODULE_ID: Record<string, NormalizedModuleFunction[]> =
  ALL_PLATFORM_FUNCTIONS.reduce<Record<string, NormalizedModuleFunction[]>>((acc, fn) => {
    if (!acc[fn.hostModuleId]) acc[fn.hostModuleId] = [];
    acc[fn.hostModuleId].push(fn);
    return acc;
  }, {});

export const FUNCTIONS_COUNT_BY_AREA_ID: Record<string, number> = SYSTEM_AREAS.reduce<
  Record<string, number>
>((acc, area) => {
  const mods = SYSTEM_MODULES.filter((m) => m.areaId === area.id);
  acc[area.id] = mods.reduce(
    (sum, mod) => sum + (FUNCTIONS_BY_MODULE_ID[mod.id]?.length ?? 0),
    0
  );
  return acc;
}, {});

export type ModuleVisibilityStatus =
  | 'enabled'
  | 'role_restricted'
  | 'superadmin_only'
  | 'disabled_global'
  | 'institution_contextual';

export interface ModulePermissionEvaluation {
  visibleInLiveSidebar: boolean;
  recommendedForInstitution: boolean;
  visibilityStatus: ModuleVisibilityStatus;
  shortStatusLabel: string;
  reasonLabel: string;
}

export interface LiveRbacOverrides {
  disabledModuleIds?: string[];
  isAllowedOverride?: (moduleId: string) => boolean;
}

export function evaluateModuleForSelection(
  mod: SystemModule,
  area: SystemArea | undefined,
  roleFilter: SportProRole | 'ALL_AUDIT',
  sectorFilter: AthlonixSectorId | 'ALL_SECTORS',
  orgProfile: AthlonixOrgProfile | null,
  liveOverrides?: LiveRbacOverrides,
  activityContext?: Omit<ActivityPermissionContext, 'baseRole'> | null
): ModulePermissionEvaluation {
  const recSet = orgProfile
    ? resolveSectorRecommendedModules(orgProfile.recommendedModules)
    : sectorFilter !== 'ALL_SECTORS'
    ? resolveSectorRecommendedModules(
        ATHLONIX_SECTORS.find((s) => s.id === sectorFilter)?.recommendedModules ?? []
      )
    : null;

  const recommendedForInstitution = recSet ? recSet.has(mod.id) : false;

  if (roleFilter === 'ALL_AUDIT') {
    if (area?.superadminOnly) {
      return {
        visibleInLiveSidebar: true,
        recommendedForInstitution,
        visibilityStatus: 'superadmin_only',
        shortStatusLabel: 'Solo Superadmin',
        reasonLabel: 'Oculto salvo rol Superadmin',
      };
    }
    if (mod.allowedRoles.length < ALL_ROLES.length) {
      return {
        visibleInLiveSidebar: true,
        recommendedForInstitution,
        visibilityStatus: 'role_restricted',
        shortStatusLabel: `${mod.allowedRoles.length}/${ALL_ROLES.length} roles`,
        reasonLabel: `Habilitado para ${mod.allowedRoles.length} de ${ALL_ROLES.length} roles`,
      };
    }
    return {
      visibleInLiveSidebar: true,
      recommendedForInstitution,
      visibilityStatus: 'enabled',
      shortStatusLabel: 'Todos los roles',
      reasonLabel: 'Disponible para los 14 roles',
    };
  }

  const isDisabledGlobally = Boolean(
    liveOverrides?.disabledModuleIds?.includes(mod.id) &&
      roleFilter !== 'Superadmin' &&
      !mod.id.startsWith('superadmin')
  );
  if (isDisabledGlobally) {
    return {
      visibleInLiveSidebar: false,
      recommendedForInstitution,
      visibilityStatus: 'disabled_global',
      shortStatusLabel: 'Desactivado',
      reasonLabel: 'Desactivado globalmente en Consola Superadmin',
    };
  }

  const isSuperadminAreaBlocked = Boolean(area?.superadminOnly && roleFilter !== 'Superadmin');
  const hasActivityCtx = Boolean(activityContext?.ax02RoleCode || activityContext?.roleLabel);
  const isAllowedByRole =
    roleFilter === 'Superadmin' ||
    (liveOverrides?.isAllowedOverride
      ? liveOverrides.isAllowedOverride(mod.id)
      : hasActivityCtx
      ? isModuleAllowedForActivity(mod, {
          baseRole: roleFilter,
          ax02RoleCode: activityContext?.ax02RoleCode,
          roleLabel: activityContext?.roleLabel,
        })
      : mod.allowedRoles.includes(roleFilter));
  const visibleInLiveSidebar = !isSuperadminAreaBlocked && isAllowedByRole;

  if (!visibleInLiveSidebar) {
    return {
      visibleInLiveSidebar: false,
      recommendedForInstitution,
      visibilityStatus: area?.superadminOnly ? 'superadmin_only' : 'role_restricted',
      shortStatusLabel: area?.superadminOnly ? 'Solo Superadmin' : 'Oculto por rol',
      reasonLabel: area?.superadminOnly
        ? `Oculto para ${roleFilter} (área exclusiva Superadmin)`
        : hasActivityCtx
        ? `Oculto para ${activityContext?.roleLabel || activityContext?.ax02RoleCode || roleFilter}`
        : `Oculto para ${roleFilter} (solo: ${mod.allowedRoles.slice(0, 3).join(', ')})`,
    };
  }

  const activeSector =
    orgProfile?.sectorId ?? (sectorFilter !== 'ALL_SECTORS' ? sectorFilter : null);
  const moduleFns = FUNCTIONS_BY_MODULE_ID[mod.id] ?? [];
  const hasSectorFunctions =
    !activeSector ||
    moduleFns.length === 0 ||
    moduleFns.some((f) => f.primarySectors.includes(activeSector));

  if (!hasSectorFunctions && activeSector) {
    const sectorMeta = ATHLONIX_SECTORS.find((s) => s.id === activeSector);
    return {
      visibleInLiveSidebar: true,
      recommendedForInstitution,
      visibilityStatus: 'institution_contextual',
      shortStatusLabel: 'Otro rubro',
      reasonLabel: `Habilitado por rol · Prioritario fuera de ${sectorMeta?.name ?? activeSector}`,
    };
  }

  return {
    visibleInLiveSidebar: true,
    recommendedForInstitution,
    visibilityStatus: 'enabled',
    shortStatusLabel: recommendedForInstitution ? 'Prioritario sede' : 'Habilitado',
    reasonLabel: recommendedForInstitution
      ? `Habilitado · Prioritario para ${orgProfile?.sectorName ?? 'esta sede'}`
      : `Habilitado para ${roleFilter}`,
  };
}

export interface FunctionPermissionEvaluation {
  visibleForRole: boolean;
  matchesInstitutionSector: boolean;
  isHiddenByPermissions: boolean;
  shortStatusLabel: string;
  reasonLabel: string;
}

export function evaluateFunctionForSelection(
  fn: NormalizedModuleFunction,
  roleFilter: SportProRole | 'ALL_AUDIT',
  sectorFilter: AthlonixSectorId | 'ALL_SECTORS',
  orgProfile: AthlonixOrgProfile | null,
  activityContext?: Omit<ActivityPermissionContext, 'baseRole'> | null
): FunctionPermissionEvaluation {
  const activeSector =
    orgProfile?.sectorId ?? (sectorFilter !== 'ALL_SECTORS' ? sectorFilter : null);

  const hasActivityCtx = Boolean(activityContext?.ax02RoleCode || activityContext?.roleLabel);
  const visibleForRole =
    roleFilter === 'ALL_AUDIT' ||
    roleFilter === 'Superadmin' ||
    (hasActivityCtx
      ? isFunctionAllowedForActivity(fn, {
          baseRole: roleFilter,
          ax02RoleCode: activityContext?.ax02RoleCode,
          roleLabel: activityContext?.roleLabel,
        })
      : fn.allowedRoles.includes(roleFilter));

  const matchesInstitutionSector =
    !activeSector || fn.primarySectors.includes(activeSector);

  const clinicalBlockedByOrg =
    Boolean(fn.requiresClinicalRestriction && orgProfile && orgProfile.clinicalScope === 'none');

  if (!visibleForRole) {
    return {
      visibleForRole: false,
      matchesInstitutionSector,
      isHiddenByPermissions: true,
      shortStatusLabel: 'Oculta por rol',
      reasonLabel: hasActivityCtx
        ? `Restringida para ${activityContext?.roleLabel || activityContext?.ax02RoleCode || roleFilter}`
        : `No aparece para ${roleFilter} (solo: ${fn.allowedRoles.slice(0, 3).join(', ')}${
            fn.allowedRoles.length > 3 ? ` +${fn.allowedRoles.length - 3}` : ''
          })`,
    };
  }

  if (clinicalBlockedByOrg && orgProfile) {
    return {
      visibleForRole: true,
      matchesInstitutionSector,
      isHiddenByPermissions: true,
      shortStatusLabel: 'Restricción clínica',
      reasonLabel: `Requiere alcance clínico (desactivado en ${orgProfile.title})`,
    };
  }

  if (!matchesInstitutionSector && activeSector) {
    const sectorNames = fn.primarySectors
      .slice(0, 2)
      .map((sid) => ATHLONIX_SECTORS.find((s) => s.id === sid)?.name ?? sid)
      .join(' / ');
    return {
      visibleForRole: true,
      matchesInstitutionSector: false,
      isHiddenByPermissions: true,
      shortStatusLabel: 'Otro rubro',
      reasonLabel: `Específica para ${sectorNames}`,
    };
  }

  return {
    visibleForRole: true,
    matchesInstitutionSector: true,
    isHiddenByPermissions: false,
    shortStatusLabel: fn.requiresClinicalRestriction
      ? 'Clínica'
      : fn.requiresMinorConsent
      ? 'Menores'
      : fn.requiresLeadershipApproval
      ? 'Dirección'
      : 'Activa',
    reasonLabel: fn.requiresClinicalRestriction
      ? 'Visible con resguardo de privacidad clínica'
      : fn.requiresMinorConsent
      ? 'Visible con control de adulto responsable / menor'
      : fn.requiresLeadershipApproval
      ? 'Visible con aprobación de dirección'
      : 'Operativa para la sede y rol actual',
  };
}

export {
  ALL_ROLES,
  ATHLONIX_ORG_PROFILES,
  ATHLONIX_ROLE_CATEGORIES,
  ATHLONIX_ROLE_PROFILES,
  ATHLONIX_SECTORS,
  ROLE_GROUPS,
  SYSTEM_AREAS,
  SYSTEM_MODULES,
  UNIVERSAL_GESTIONES,
  type AthlonixOrgProfile,
  type Ax02RoleProfile,
  type AthlonixSectorId,
  type AthlonixSectorMeta,
};
