import { SYSTEM_MODULES } from '../data/catalog.ts';
import type {
  UltraAIProposal,
  UltraButtonConfig,
  UltraConfigTemplate,
  UltraContactItem,
  UltraCustomModule,
  UltraDiagnosticReport,
  UltraMenuConfig,
  UltraPublishedBundle,
  UltraRuntimeError,
  UltraSidebarConfig,
  UltraVisualConfig,
} from '../types/ultraEditor.ts';
import type { SportProRole } from '../types/sportpro.ts';

export const DEFAULT_SIDEBAR_CONFIG: UltraSidebarConfig = {
  leftWidthPx: 126,
  leftCollapsedWidthPx: 76,
  rightWidthPx: 288,
  leftBgColor: '',
  rightBgColor: '',
  borderColor: '',
  activeBgColor: '',
  activeTextColor: '',
  hubLabelIdle: 'EXPLORAR HUB',
  hubLabelActive: 'HUB ACTIVO',
  areasButtonLabel: 'Áreas',
  showCrest: true,
  showQuickNodes: true,
  showAreasButton: true,
  showBottomUtilities: true,
  showRightSidebar: true,
};

export const DEFAULT_VISUAL_CONFIG: UltraVisualConfig = {
  sansFont: 'DM Sans',
  displayFont: 'Manrope',
  monoFont: 'JetBrains Mono',
  fontSizeScale: 1,
  primaryColor: '#0F172A',
  secondaryColor: '#334155',
  accentColor: '#991B1B',
  surfaceBg: '',
  cardBg: '',
  cardBorderRadiusPx: 12,
  cardShadow: 'sm',
  cardStyle: 'editorial',
  cardBorderWidthPx: 1,
  cardShowImages: false,
  cardHoverEffect: 'lift',
  bannerStartColor: '#0B1220',
  bannerEndColor: '#3B121C',
  bgImageOpacity: 0.14,
  buttonSize: 'md',
  buttonRadiusPx: 10,
  spacingDensity: 'normal',
  headerAlign: 'left',
  headerTitle: 'SPORTPRO UNIVERSE',
  headerSubtitle: 'Plataforma Deportiva e Institucional Multi-Sede',
  footerText: 'SPORTPRO UNIVERSE · Operación Multi-Institución Segura',
  logoUrl: '',
  bannerImageUrl: '',
  themeDefault: 'light',
  customTexts: {},
  iconOverrides: {},
};

export function buildDefaultUltraBundle(): UltraPublishedBundle {
  const nowISO = new Date().toISOString();
  return {
    version: 1,
    publishedAtISO: nowISO,
    publishedBy: 'Sistema Base',
    globalVisual: { ...DEFAULT_VISUAL_CONFIG },
    institutionVisualOverrides: {},
    moduleVisualOverrides: {},
    roleVisualOverrides: {},
    accessibility: {
      fontSizeMultiplier: 1,
      highContrast: false,
      spacingMultiplier: 1,
      focusRingStrong: true,
      reducedMotion: false,
      minTouchTarget44: false,
      keyboardNavHints: true,
    },
    layoutSections: [
      {
        id: 'sec_core_ops',
        title: 'Operación Principal',
        columns: 3,
        visible: true,
        deleted: false,
        items: [
          { id: 'el_kpis', kind: 'widget', refId: 'kpis', label: 'KPIs Ejecutivos del Día', visible: true, deleted: false, colSpan: 3 },
          { id: 'el_pulso', kind: 'widget', refId: 'pulso_hoy', label: 'Pulso Vivo Institucional', visible: true, deleted: false, colSpan: 1 },
          { id: 'el_finanzas', kind: 'widget', refId: 'finanzas_resumen', label: 'Resumen Financiero ARS$', visible: true, deleted: false, colSpan: 1 },
          { id: 'el_agenda', kind: 'widget', refId: 'agenda_turnos', label: 'Agenda y Turnos', visible: true, deleted: false, colSpan: 1 },
        ],
      },
      {
        id: 'sec_perf_comms',
        title: 'Rendimiento, Salas & Comunidad',
        columns: 2,
        visible: true,
        deleted: false,
        items: [
          { id: 'el_rend', kind: 'widget', refId: 'rendimiento_chart', label: 'Curva de Carga & Asistencia', visible: true, deleted: false, colSpan: 1 },
          { id: 'el_salas', kind: 'widget', refId: 'salas_estado', label: 'Ocupación de Salas en Vivo', visible: true, deleted: false, colSpan: 1 },
          { id: 'el_chat', kind: 'widget', refId: 'comunicacion_rapida', label: 'Chat en Vivo & Llamadas', visible: true, deleted: false, colSpan: 1 },
          { id: 'el_partidos', kind: 'widget', refId: 'partidos_radar', label: 'Radar de Competición', visible: true, deleted: false, colSpan: 1 },
        ],
      },
    ],
    institutionLayoutOverrides: {},
    customModules: [],
    buttons: [
      {
        id: 'btn_nav_sos',
        name: 'Botón SOS Barra Superior',
        label: 'SOS',
        iconName: 'ShieldAlert',
        color: '#C83246',
        size: 'sm',
        position: 'navbar',
        visible: true,
        actionType: 'open_module',
        targetValue: 'emergencias',
        allowedRoles: ['Superadmin', 'Presidente', 'Administrador', 'Dueño de Gimnasio', 'Profesor', 'Entrenador', 'Director Técnico (DT)', 'Preparador Físico', 'Nutricionista', 'Fisioterapeuta', 'Atleta/Deportista', 'Cliente', 'Alumno', 'Usuario general'],
        institutionIds: ['*'],
        order: 1,
      },
      {
        id: 'btn_nav_chat',
        name: 'Botón Chat Institucional',
        label: 'Chat',
        iconName: 'MessageSquare',
        color: '#3B7DDD',
        size: 'sm',
        position: 'navbar',
        visible: true,
        actionType: 'open_module',
        targetValue: 'chat',
        allowedRoles: ['Superadmin', 'Presidente', 'Administrador', 'Dueño de Gimnasio', 'Profesor', 'Entrenador', 'Director Técnico (DT)', 'Preparador Físico', 'Nutricionista', 'Fisioterapeuta', 'Atleta/Deportista', 'Cliente', 'Alumno', 'Usuario general'],
        institutionIds: ['*'],
        order: 2,
      },
    ],
    contacts: [
      {
        id: 'cnt_911',
        category: 'Policía',
        label: 'Policía / Emergencias Unificadas',
        roleOrDept: 'Seguridad Pública 24h',
        phone: '911',
        description: 'Seguridad, intrusión y urgencia general.',
        iconName: 'ShieldAlert',
        institutionIds: ['*'],
        visible: true,
        priorityOrder: 1,
        updatedAtISO: nowISO,
      },
      {
        id: 'cnt_107',
        category: 'Ambulancias',
        label: 'SAME / Ambulancia Médica',
        roleOrDept: 'Emergencia Médica',
        phone: '107',
        description: 'Paro cardíaco, trauma grave y traslado urgente.',
        iconName: 'HeartPulse',
        institutionIds: ['*'],
        visible: true,
        priorityOrder: 2,
        updatedAtISO: nowISO,
      },
      {
        id: 'cnt_100',
        category: 'Bomberos',
        label: 'Bomberos / Rescate',
        roleOrDept: 'Incendios & Rescate',
        phone: '100',
        description: 'Incendio, humo, fuga de gas y atrapamientos.',
        iconName: 'Flame',
        institutionIds: ['*'],
        visible: true,
        priorityOrder: 3,
        updatedAtISO: nowISO,
      },
    ],
    globalMenus: {
      defaultLandingModuleId: 'dashboard',
      hiddenModuleIds: [],
      sidebarOrderIds: SYSTEM_MODULES.map((m) => m.id),
      mobileBottomTabIds: ['dashboard', 'personas', 'calendario', 'chat'],
      quickShortcutIds: ['emergencias', 'asistencia', 'calendario', 'chat'],
      customGroups: [],
    },
    institutionMenus: {},
    roleMenus: {},
    customRoles: [],
    temporaryPermissions: [],
    userSecurityStates: {},
    automations: [
      {
        id: 'auto_fee_reminder',
        name: 'Aviso Automático Cuota Próxima a Vencer',
        description: 'Emite notificación institucional cuando se detecta una cuota próxima a vencer.',
        enabled: true,
        institutionIds: ['*'],
        triggerEvent: 'fee_expiring',
        conditionField: 'daysLeft',
        conditionOperator: 'lt',
        conditionValue: '5',
        actionType: 'in_app_notification',
        actionTarget: 'finanzas',
        actionMessage: 'Recordatorio automático: cuota próxima a vencer. Revisar estado en Tesorería.',
        frequency: 'daily',
        runCount: 0,
      },
      {
        id: 'auto_member_welcome',
        name: 'Bienvenida de Nuevo Socio / Deportista',
        description: 'Registra auditoría y alerta de bienvenida al inscribir un nuevo integrante.',
        enabled: true,
        institutionIds: ['*'],
        triggerEvent: 'member_registered',
        conditionField: 'status',
        conditionOperator: 'always',
        conditionValue: '',
        actionType: 'in_app_notification',
        actionTarget: 'personas',
        actionMessage: 'Nuevo registro incorporado al padrón institucional.',
        frequency: 'realtime',
        runCount: 0,
      },
    ],
    featureFlags: [
      {
        id: 'ff_realtime_sync',
        key: 'ultra_live_ws_sync',
        name: 'Sincronización WebSocket Multi-Dispositivo',
        description: 'Propaga publicaciones del Centro Ultra sin recargar pestañas activas.',
        enabled: true,
        scope: 'global',
        targetInstitutionIds: [],
        betaUserIds: [],
        rolloutPct: 100,
        killSwitchTriggered: false,
        errorCount: 0,
      },
      {
        id: 'ff_smart_ai_copilot',
        key: 'ultra_free_ai_assistant',
        name: 'Asistente IA Local Gratuito en Editor',
        description: 'Interpreta comandos naturales y genera propuestas seguras con vista previa.',
        enabled: true,
        scope: 'global',
        targetInstitutionIds: [],
        betaUserIds: [],
        rolloutPct: 100,
        killSwitchTriggered: false,
        errorCount: 0,
      },
      {
        id: 'ff_device_simulator',
        key: 'ultra_multi_device_preview',
        name: 'Simulador Multi-Dispositivo en Vivo',
        description: 'Previsualización interactiva Android, iPhone, Tablet y Desktop.',
        enabled: true,
        scope: 'global',
        targetInstitutionIds: [],
        betaUserIds: [],
        rolloutPct: 100,
        killSwitchTriggered: false,
        errorCount: 0,
      },
    ],
    maintenance: {
      globalEnabled: false,
      globalMessage: 'Plataforma en mantenimiento programado para mejoras operativas. Volveremos en breve.',
      allowSuperadminBypass: true,
      byInstitution: {},
    },
    localization: {
      globalDefaultLang: 'es',
      byInstitutionLang: {},
      dateFormat: 'DD/MM/YYYY',
      timeFormat: '24h',
      currencyFormat: 'ARS$',
      dictionaries: {
        es: {
          'nav.sos': 'SOS',
          'nav.chat': 'Chat',
          'nav.search': 'Buscar',
          'dashboard.welcome': 'Panel Principal',
          'emergency.title': 'Emergencias, Seguridad & Incidentes',
        },
        en: {
          'nav.sos': 'SOS',
          'nav.chat': 'Chat',
          'nav.search': 'Search',
          'dashboard.welcome': 'Main Dashboard',
          'emergency.title': 'Emergencies, Safety & Incidents',
        },
        pt: {
          'nav.sos': 'SOS',
          'nav.chat': 'Chat',
          'nav.search': 'Buscar',
          'dashboard.welcome': 'Painel Principal',
          'emergency.title': 'Emergências, Segurança e Incidentes',
        },
      },
    },
    integrations: [
      { id: 'int_wa', key: 'whatsapp', name: 'WhatsApp Directo (wa.me)', enabled: true, endpointOrValue: 'https://wa.me/', institutionIds: ['*'], lastStatus: 'ok', lastMessage: 'Canal wa.me operativo sin costo.' },
      { id: 'int_maps', key: 'google_maps', name: 'Google Maps Deep Links', enabled: true, endpointOrValue: 'https://maps.google.com/', institutionIds: ['*'], lastStatus: 'ok', lastMessage: 'Apertura de coordenadas/dirección activa.' },
      { id: 'int_gcal', key: 'google_calendar', name: 'Google Calendar Link Export', enabled: true, endpointOrValue: 'https://calendar.google.com/calendar/render', institutionIds: ['*'], lastStatus: 'ok', lastMessage: 'Generación de eventos compatible.' },
      { id: 'int_mail', key: 'email_gateway', name: 'Correo Institucional (mailto)', enabled: false, endpointOrValue: '', institutionIds: ['*'], lastStatus: 'untested', lastMessage: 'Configura la dirección oficial de correo de la sede.' },
      { id: 'int_pay', key: 'payment_links', name: 'Links de Cobro Externos', enabled: true, endpointOrValue: '', institutionIds: ['*'], lastStatus: 'warning', lastMessage: 'Configura la URL HTTPS oficial de cobro por sede.' },
      { id: 'int_drive', key: 'google_drive', name: 'Google Drive OAuth (Workspace)', enabled: true, endpointOrValue: 'https://www.googleapis.com/drive/v3', institutionIds: ['*'], lastStatus: 'ok', lastMessage: 'OAuth client-side integrado.' },
      { id: 'int_push', key: 'web_push', name: 'Notificaciones Web Push API', enabled: true, endpointOrValue: 'browser://NotificationAPI', institutionIds: ['*'], lastStatus: 'ok', lastMessage: 'Soporte nativo del navegador.' },
      { id: 'int_hook', key: 'webhooks_rest', name: 'Webhooks & APIs Externas', enabled: false, endpointOrValue: '', institutionIds: ['*'], lastStatus: 'untested', lastMessage: 'Sin endpoint configurado.' },
      { id: 'int_auth', key: 'firebase_auth', name: 'Firebase Auth & Firestore', enabled: true, endpointOrValue: 'firebase://sportpro-universe', institutionIds: ['*'], lastStatus: 'ok', lastMessage: 'Reglas activas y aislamiento multi-sede.' },
    ],
    documents: [
      {
        id: 'doc_reglamento_general',
        title: 'Reglamento General de Convivencia e Instalaciones',
        category: 'Reglamento',
        summary: 'Normativa vigente de uso de predios, vestuarios, carnets QR y seguridad.',
        content: 'Todos los deportistas y socios deben presentar su credencial digital QR al ingresar y respetar los protocolos de emergencia y horarios de sala.',
        institutionIds: ['*'],
        allowedRoles: ['Superadmin', 'Presidente', 'Administrador', 'Dueño de Gimnasio', 'Profesor', 'Entrenador', 'Director Técnico (DT)', 'Atleta/Deportista', 'Cliente', 'Alumno'],
        visible: true,
        publishDateISO: nowISO.slice(0, 10),
        updatedAtISO: nowISO,
        updatedBy: 'Superadmin',
      },
    ],
    sidebarConfig: { ...DEFAULT_SIDEBAR_CONFIG },
    institutionSidebarOverrides: {},
    moduleTitleOverrides: {},
    elementOverrides: {},
  };
}

export const SECTOR_ULTRA_TEMPLATES: UltraConfigTemplate[] = [
  {
    id: 'tpl_ultra_club',
    name: 'Club Polideportivo Integral',
    sector: 'Club Polideportivo',
    description: 'Identidad verde/esmeralda, fixture de torneos, emergencias 107/911 y barra optimizada para planteles.',
    visualPreset: {
      primaryColor: '#2E8B6D',
      secondaryColor: '#3B7DDD',
      accentColor: '#C83246',
      cardBorderRadiusPx: 16,
      spacingDensity: 'normal',
      headerTitle: 'Club Polideportivo',
    },
    recommendedModuleIds: ['dashboard', 'personas', 'entrenamientos', 'partidos', 'torneos_fixture', 'finanzas', 'emergencias'],
    starterButtons: [],
    starterCustomModules: [],
  },
  {
    id: 'tpl_ultra_gym',
    name: 'Smart Gym & Box Funcional',
    sector: 'Gimnasio',
    description: 'Estética azul/índigo de alto contraste, foco en socios gym, máquinas QR, modo TV y turnos.',
    visualPreset: {
      primaryColor: '#3B7DDD',
      secondaryColor: '#6E5DC6',
      accentColor: '#C83246',
      cardBorderRadiusPx: 14,
      spacingDensity: 'compact',
      headerTitle: 'Smart Gym Studio',
    },
    recommendedModuleIds: ['dashboard', 'gimnasio', 'smart_gym', 'musica', 'turnos', 'finanzas', 'emergencias'],
    starterButtons: [],
    starterCustomModules: [],
  },
  {
    id: 'tpl_ultra_academy',
    name: 'Academia Formativa & Escolar',
    sector: 'Escuela / Academia',
    description: 'Colores cálidos ocre/salvia con énfasis en portal familias, categorías y evaluaciones.',
    visualPreset: {
      primaryColor: '#C68A32',
      secondaryColor: '#2E8B6D',
      accentColor: '#2D64B5',
      cardBorderRadiusPx: 18,
      spacingDensity: 'relaxed',
      headerTitle: 'Academia Formativa',
    },
    recommendedModuleIds: ['dashboard', 'personas', 'portal_familias', 'categorias', 'calendario', 'evaluaciones', 'emergencias'],
    starterButtons: [],
    starterCustomModules: [],
  },
  {
    id: 'tpl_ultra_health',
    name: 'Centro de Kinesiología & Salud',
    sector: 'Centro de Salud',
    description: 'Paleta clínica limpia, accesibilidad reforzada y accesos directos a ficha médica, kinesiología y nutrición.',
    visualPreset: {
      primaryColor: '#2B8499',
      secondaryColor: '#649BE6',
      accentColor: '#20697A',
      cardBorderRadiusPx: 16,
      spacingDensity: 'relaxed',
      headerTitle: 'Centro Salud & Rendimiento',
    },
    recommendedModuleIds: ['dashboard', 'personas', 'ficha_medica', 'kinesiologia_rtp', 'nutricion', 'recuperacion_wellness', 'emergencias'],
    starterButtons: [],
    starterCustomModules: [],
  },
  {
    id: 'tpl_ultra_league',
    name: 'Asociación o Liga Deportiva',
    sector: 'Asociación / Liga',
    description: 'Gobernanza de competencias, arbitraje, tribunal de disciplina, habilitaciones y fixture multi-club.',
    visualPreset: {
      primaryColor: '#6E5DC6',
      secondaryColor: '#C68A32',
      accentColor: '#C83246',
      cardBorderRadiusPx: 12,
      spacingDensity: 'normal',
      headerTitle: 'Liga & Asociación Oficial',
    },
    recommendedModuleIds: ['dashboard', 'competencias', 'torneos_fixture', 'arbitraje_oficiales', 'tribunal_disciplina', 'habilitaciones_pases'],
    starterButtons: [],
    starterCustomModules: [],
  },
];

// Resolves Effective Visual Config with strict tenant isolation: Global -> Institution -> Module -> Role
export function resolveEffectiveVisualConfig(
  bundle: UltraPublishedBundle,
  institutionId: string,
  moduleId?: string,
  role?: SportProRole
): UltraVisualConfig {
  const instOv = bundle.institutionVisualOverrides[institutionId] ?? {};
  const modOv = moduleId ? bundle.moduleVisualOverrides[moduleId] ?? {} : {};
  const roleOv = role ? bundle.roleVisualOverrides[role] ?? {} : {};
  return {
    ...bundle.globalVisual,
    ...instOv,
    ...modOv,
    ...roleOv,
    customTexts: {
      ...bundle.globalVisual.customTexts,
      ...(instOv.customTexts ?? {}),
      ...(modOv.customTexts ?? {}),
      ...(roleOv.customTexts ?? {}),
    },
    iconOverrides: {
      ...bundle.globalVisual.iconOverrides,
      ...(instOv.iconOverrides ?? {}),
      ...(modOv.iconOverrides ?? {}),
      ...(roleOv.iconOverrides ?? {}),
    },
  };
}

export function resolveEffectiveMenuConfig(
  bundle: UltraPublishedBundle,
  institutionId: string,
  role: SportProRole
): UltraMenuConfig {
  const instOv = bundle.institutionMenus[institutionId] ?? {};
  const roleOv = bundle.roleMenus[role] ?? {};
  return {
    defaultLandingModuleId: roleOv.defaultLandingModuleId || instOv.defaultLandingModuleId || bundle.globalMenus.defaultLandingModuleId || 'dashboard',
    hiddenModuleIds: Array.from(new Set([...(bundle.globalMenus.hiddenModuleIds ?? []), ...(instOv.hiddenModuleIds ?? []), ...(roleOv.hiddenModuleIds ?? [])])),
    sidebarOrderIds: roleOv.sidebarOrderIds?.length ? roleOv.sidebarOrderIds : instOv.sidebarOrderIds?.length ? instOv.sidebarOrderIds : bundle.globalMenus.sidebarOrderIds,
    mobileBottomTabIds: roleOv.mobileBottomTabIds?.length === 4 ? roleOv.mobileBottomTabIds : instOv.mobileBottomTabIds?.length === 4 ? instOv.mobileBottomTabIds : bundle.globalMenus.mobileBottomTabIds,
    quickShortcutIds: roleOv.quickShortcutIds?.length ? roleOv.quickShortcutIds : instOv.quickShortcutIds?.length ? instOv.quickShortcutIds : bundle.globalMenus.quickShortcutIds,
    customGroups: [...(bundle.globalMenus.customGroups ?? []), ...(instOv.customGroups ?? []), ...(roleOv.customGroups ?? [])],
  };
}

export function resolveEffectiveSidebarConfig(
  bundle: UltraPublishedBundle,
  institutionId: string
): UltraSidebarConfig {
  const base = bundle.sidebarConfig ?? DEFAULT_SIDEBAR_CONFIG;
  const instOv = bundle.institutionSidebarOverrides?.[institutionId] ?? {};
  return {
    ...DEFAULT_SIDEBAR_CONFIG,
    ...base,
    ...instOv,
  };
}

export function isValidPhoneNumber(phone: string): boolean {
  const trimmed = phone.trim();
  if (!trimmed) return false;
  return /^[+]?[0-9\s()-]{3,24}$/.test(trimmed);
}

export function isValidExternalOrActionUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (/^(javascript:|data:text\/html|vbscript:)/i.test(trimmed)) return false;
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('tel:') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('/')
  );
}

export function validateContactBeforeSave(c: Partial<UltraContactItem>): string[] {
  const errors: string[] = [];
  if (!c.label?.trim() || c.label.trim().length < 2) errors.push('El nombre del contacto debe tener al menos 2 caracteres.');
  if (!c.phone?.trim() || !isValidPhoneNumber(c.phone)) errors.push('El teléfono principal tiene formato inválido (usa solo números, +, espacios o guiones).');
  if (c.whatsapp?.trim() && !isValidPhoneNumber(c.whatsapp)) errors.push('El número de WhatsApp tiene formato inválido.');
  if (c.email?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email.trim())) errors.push('El correo electrónico no es válido.');
  if (c.mapsUrl?.trim() && !isValidExternalOrActionUrl(c.mapsUrl)) errors.push('El enlace de Google Maps debe comenzar con https://.');
  return errors;
}

export function validateButtonBeforeSave(b: Partial<UltraButtonConfig>): string[] {
  const errors: string[] = [];
  if (!b.label?.trim()) errors.push('El texto visible del botón es obligatorio.');
  if (!b.actionType) errors.push('Debes seleccionar una acción para el botón.');
  if (b.actionType === 'external_url' || b.actionType === 'open_document' || b.actionType === 'download_file') {
    if (!b.targetValue?.trim() || !isValidExternalOrActionUrl(b.targetValue)) {
      errors.push('El enlace de destino debe comenzar con https:// o ser una ruta interna válida (/).');
    }
  }
  if (b.actionType === 'phone_call' || b.actionType === 'whatsapp') {
    if (!b.targetValue?.trim() || !isValidPhoneNumber(b.targetValue)) {
      errors.push('Debes ingresar un teléfono válido para llamada o WhatsApp.');
    }
  }
  if ((b.actionType === 'open_module' || b.actionType === 'navigate') && !b.targetValue?.trim()) {
    errors.push('Debes indicar el módulo o pantalla de destino.');
  }
  return errors;
}

export function detectDuplicateContacts(contacts: UltraContactItem[]): Array<{ key: string; items: UltraContactItem[] }> {
  const byNormPhone = new Map<string, UltraContactItem[]>();
  contacts.forEach((c) => {
    const norm = c.phone.replace(/[^0-9]/g, '');
    if (!norm) return;
    const arr = byNormPhone.get(norm) ?? [];
    arr.push(c);
    byNormPhone.set(norm, arr);
  });
  return Array.from(byNormPhone.entries())
    .filter(([, items]) => items.length > 1)
    .map(([key, items]) => ({ key, items }));
}

export function runComprehensiveDiagnostics(params: {
  bundle: UltraPublishedBundle;
  institutionId: string;
  wsConnected: boolean;
  firebaseReady: boolean;
  runtimeErrors: UltraRuntimeError[];
}): UltraDiagnosticReport {
  const { bundle, wsConnected, firebaseReady, runtimeErrors } = params;
  const knownModuleIds = new Set([
    ...SYSTEM_MODULES.map((m) => m.id),
    ...bundle.customModules.map((m) => m.id),
  ]);

  const orphanButtons = bundle.buttons.filter((b) => {
    if (!b.targetValue?.trim()) return true;
    if (b.actionType === 'open_module' || b.actionType === 'navigate') {
      return !knownModuleIds.has(b.targetValue);
    }
    if (b.actionType === 'external_url' || b.actionType === 'open_document' || b.actionType === 'download_file') {
      return !isValidExternalOrActionUrl(b.targetValue);
    }
    return false;
  });

  const brokenContactLinks = bundle.contacts.filter(
    (c) => (c.mapsUrl && !isValidExternalOrActionUrl(c.mapsUrl)) || !isValidPhoneNumber(c.phone)
  );
  const duplicates = detectDuplicateContacts(bundle.contacts);
  const recentErrors = runtimeErrors.filter((e) => !e.resolved);

  const checks: UltraDiagnosticReport['checks'] = [
    {
      id: 'chk_db',
      area: 'Base de Datos Firestore',
      status: firebaseReady ? 'ok' : 'warning',
      summary: firebaseReady ? 'Conexión y reglas Firestore inicializadas.' : 'Operando en modo caché local hasta verificar sesión Firebase.',
      recommendation: firebaseReady ? undefined : 'Inicia sesión verificada para sincronización multi-dispositivo en la nube.',
    },
    {
      id: 'chk_ws',
      area: 'Sincronización en Vivo (WebSocket)',
      status: wsConnected ? 'ok' : 'warning',
      summary: wsConnected ? 'Canal WebSocket en tiempo real conectado.' : 'WebSocket desconectado o reconectando.',
      recommendation: wsConnected ? undefined : 'Verificar puerto 3000 o estado de red.',
    },
    {
      id: 'chk_buttons',
      area: 'Botones, Acciones y Enlaces',
      status: orphanButtons.length === 0 ? 'ok' : 'warning',
      summary:
        orphanButtons.length === 0
          ? `${bundle.buttons.length} botones configurables validados sin enlaces rotos.`
          : `${orphanButtons.length} botón(es) tienen destino inválido o vacío.`,
      recommendation: orphanButtons.length > 0 ? `Revisar: ${orphanButtons.map((b) => b.name).join(', ')}` : undefined,
    },
    {
      id: 'chk_contacts',
      area: 'Directorio de Emergencias y Contactos',
      status: brokenContactLinks.length > 0 ? 'error' : duplicates.length > 0 ? 'warning' : 'ok',
      summary:
        brokenContactLinks.length > 0
          ? `${brokenContactLinks.length} contacto(s) con teléfono o URL inválida.`
          : duplicates.length > 0
          ? `${duplicates.length} teléfono(s) duplicados detectados en el directorio.`
          : `${bundle.contacts.length} contactos verificados y sin duplicados.`,
      recommendation:
        duplicates.length > 0 ? 'Revisar contactos duplicados en el Editor de Contactos.' : undefined,
    },
    {
      id: 'chk_modules',
      area: 'Módulos Dinámicos No-Code',
      status: 'ok',
      summary: `${bundle.customModules.filter((m) => m.published && !m.deleted).length} módulos publicados y ${bundle.customModules.filter((m) => !m.published && !m.deleted).length} en borrador.`,
    },
    {
      id: 'chk_errors',
      area: 'Monitor de Errores de Runtime',
      status: recentErrors.length === 0 ? 'ok' : recentErrors.length > 3 ? 'error' : 'warning',
      summary: recentErrors.length === 0 ? 'Cero errores activos registrados en esta sesión.' : `${recentErrors.length} incidencia(s) capturada(s) pendiente(s) de revisión.`,
    },
  ];

  const hasError = checks.some((c) => c.status === 'error');
  const hasWarn = checks.some((c) => c.status === 'warning');

  return {
    id: `diag_${Date.now()}`,
    ranAtISO: new Date().toISOString(),
    ranBy: 'Superadmin Diagnóstico Automático',
    overallStatus: hasError ? 'critical' : hasWarn ? 'attention' : 'healthy',
    checks,
    metrics: {
      wsConnected,
      firebaseReady,
      errorCount24h: recentErrors.length,
      brokenLinksCount: orphanButtons.length + brokenContactLinks.length,
      duplicateContactsCount: duplicates.length,
      orphanButtonsCount: orphanButtons.length,
    },
  };
}

// 100% Free deterministic natural-language editor assistant (never applies without Superadmin approval)
export function parseUltraAICommand(
  rawPrompt: string,
  bundle: UltraPublishedBundle,
  institutionId: string
): UltraAIProposal {
  const prompt = rawPrompt.trim();
  const lower = prompt.toLowerCase();
  const nowISO = new Date().toISOString();
  const operations: UltraAIProposal['operations'] = [];
  const warnings: string[] = [];
  const beforeParts: string[] = [];
  const afterParts: string[] = [];
  let riskLevel: UltraAIProposal['riskLevel'] = 'low';

  // Color changes
  const colorMap: Record<string, string> = {
    azul: '#2D64B5',
    celeste: '#3B7DDD',
    rojo: '#C83246',
    verde: '#2E8B6D',
    esmeralda: '#2E8B6D',
    naranja: '#C96846',
    amarillo: '#C68A32',
    violeta: '#735EC2',
    morado: '#735EC2',
    negro: '#0F172A',
  };
  const hexMatch = prompt.match(/#[0-9a-fA-F]{6}/);
  const matchedColorName = Object.keys(colorMap).find((c) => lower.includes(c));
  const targetHex = hexMatch ? hexMatch[0] : matchedColorName ? colorMap[matchedColorName] : null;

  if (
    targetHex &&
    (lower.includes('color') || lower.includes('botón') || lower.includes('boton') || lower.includes('botones') || lower.includes('tema') || lower.includes('primario'))
  ) {
    beforeParts.push(`Color primario actual: ${bundle.globalVisual.primaryColor}`);
    afterParts.push(`Nuevo color primario propuesto: ${targetHex}`);
    operations.push({
      target: 'visual',
      description: `Actualizar color primario (${lower.includes('esta sede') || lower.includes('instituci') ? 'Institución activa' : 'Global'}) a ${targetHex}`,
      patch: {
        scope: lower.includes('esta sede') || lower.includes('instituci') ? 'institution' : 'global',
        institutionId,
        primaryColor: targetHex,
        accentColor: targetHex,
      },
    });
  }

  // Emergency number change
  const phoneMatch = prompt.match(/(\+?[0-9][0-9\s-]{2,18}[0-9])/);
  if ((lower.includes('emergencia') || lower.includes('teléfono') || lower.includes('telefono') || lower.includes('ambulancia') || lower.includes('policia') || lower.includes('policía')) && phoneMatch) {
    const newPhone = phoneMatch[1].trim();
    riskLevel = 'high';
    beforeParts.push(`Contacto de guardia/emergencia actual: ${bundle.contacts[bundle.contacts.length - 1]?.phone ?? '107'}`);
    afterParts.push(`Actualizar número de contacto de emergencia institucional a ${newPhone}`);
    warnings.push('Cambio en directorio de emergencias requiere verificación manual antes de publicar.');
    operations.push({
      target: 'contacts',
      description: `Actualizar contacto institucional de emergencias al número ${newPhone}`,
      patch: {
        contactId: 'cnt_inst_guardia',
        phone: newPhone,
      },
    });
  }

  // Hide or show module
  if (lower.includes('ocultar') || lower.includes('mostrar') || lower.includes('desactivar') || lower.includes('activar')) {
    const matchedMod = SYSTEM_MODULES.find(
      (m) => lower.includes(m.shortTitle.toLowerCase()) || lower.includes(m.title.toLowerCase()) || lower.includes(m.id.toLowerCase())
    );
    if (matchedMod) {
      const hide = lower.includes('ocultar') || lower.includes('desactivar');
      riskLevel = 'medium';
      beforeParts.push(`Visibilidad actual de "${matchedMod.title}": ${bundle.globalMenus.hiddenModuleIds.includes(matchedMod.id) ? 'Oculto' : 'Visible'}`);
      afterParts.push(`${hide ? 'Ocultar' : 'Mostrar'} módulo "${matchedMod.title}" en menús.`);
      operations.push({
        target: 'menus',
        description: `${hide ? 'Ocultar' : 'Habilitar'} módulo ${matchedMod.title} (${matchedMod.id})`,
        patch: {
          moduleId: matchedMod.id,
          hide,
        },
      });
    }
  }

  // Maintenance mode
  if (lower.includes('mantenimiento')) {
    const enable = !lower.includes('desactivar') && !lower.includes('quitar') && !lower.includes('salir');
    riskLevel = 'high';
    beforeParts.push(`Modo mantenimiento actual: ${bundle.maintenance.globalEnabled ? 'Activo' : 'Inactivo'}`);
    afterParts.push(`Cambiar modo mantenimiento a: ${enable ? 'Activo (con bypass Superadmin)' : 'Inactivo'}`);
    operations.push({
      target: 'maintenance',
      description: `${enable ? 'Activar' : 'Desactivar'} modo mantenimiento`,
      patch: { enabled: enable },
    });
  }

  // Broken links / duplicates diagnostic
  if (lower.includes('enlace') || lower.includes('roto') || lower.includes('duplicado') || lower.includes('diagnóstico') || lower.includes('diagnostico') || lower.includes('revisar')) {
    const duplicates = detectDuplicateContacts(bundle.contacts);
    const broken = bundle.buttons.filter((b) => (b.actionType === 'external_url' && !isValidExternalOrActionUrl(b.targetValue)) || !b.targetValue);
    beforeParts.push(`Escaneo de integridad solicitado sobre ${bundle.buttons.length} botones y ${bundle.contacts.length} contactos.`);
    afterParts.push(`Resultado: ${broken.length} enlace(s) con error y ${duplicates.length} teléfono(s) duplicado(s).`);
    operations.push({
      target: 'diagnostics',
      description: 'Ejecutar auditoría completa de enlaces rotos y duplicados',
      patch: { runScan: true },
    });
  }

  // Create no-code module
  if (lower.includes('crear módulo') || lower.includes('crear modulo') || lower.includes('nuevo módulo') || lower.includes('nuevo modulo')) {
    const nameGuess = prompt.replace(/crear|nuevo|módulo|modulo|de|para/gi, '').trim().slice(0, 48) || 'Módulo Dinámico IA';
    beforeParts.push(`Módulos no-code actuales: ${bundle.customModules.length}`);
    afterParts.push(`Crear borrador de módulo dinámico "${nameGuess}" con tabla y formulario.`);
    operations.push({
      target: 'custom_modules',
      description: `Generar borrador de módulo dinámico "${nameGuess}"`,
      patch: {
        name: nameGuess,
      },
    });
  }

  // Footer or header title
  if ((lower.includes('título') || lower.includes('titulo') || lower.includes('encabezado')) && prompt.includes('"')) {
    const quoted = prompt.match(/"([^"]+)"/)?.[1];
    if (quoted) {
      beforeParts.push(`Título actual: ${bundle.globalVisual.headerTitle}`);
      afterParts.push(`Nuevo título de cabecera: ${quoted}`);
      operations.push({
        target: 'visual',
        description: `Cambiar título de cabecera a "${quoted}"`,
        patch: { scope: 'global', headerTitle: quoted },
      });
    }
  }

  if (operations.length === 0) {
    warnings.push('No se detectó una acción estructurada directa. Probá con comandos como: "Cambiar color primario a azul", "Ocultar módulo Tienda Oficial", "Revisar enlaces rotos y duplicados", "Cambiar teléfono de emergencias a 911" o "Crear módulo de Torneos Juveniles".');
  }

  return {
    id: `aiprop_${Date.now()}`,
    prompt,
    summary:
      operations.length > 0
        ? `Propuesta generada con ${operations.length} cambio(s) listos para revisión del Superadministrador.`
        : 'Análisis completado sin cambios pendientes.',
    riskLevel,
    beforeSummary: beforeParts.join(' · ') || 'Sin alteraciones previas.',
    afterSummary: afterParts.join(' · ') || 'Sin modificaciones propuestas.',
    operations,
    warnings,
    createdAtISO: nowISO,
  };
}
