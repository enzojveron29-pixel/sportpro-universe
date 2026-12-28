import { ALL_ROLES, SYSTEM_AREAS, SYSTEM_MODULES } from './catalog.ts';
import type {
  HelpArticleEntity,
  HelpTargetKind,
} from '../types/helpCenter.ts';
import type { SportProRole } from '../types/sportpro.ts';

const LEADERSHIP: SportProRole[] = ['Superadmin', 'Presidente', 'Administrador', 'Dueño de Gimnasio'];
const COACHES: SportProRole[] = ['Profesor', 'Entrenador', 'Director Técnico (DT)', 'Preparador Físico'];
const HEALTH: SportProRole[] = ['Nutricionista', 'Fisioterapeuta'];
const STAFF: SportProRole[] = [...LEADERSHIP, ...COACHES, ...HEALTH];

export interface ArticleSeed {
  id: string;
  kind: HelpTargetKind;
  moduleId: string;
  areaId: string;
  screenName: string;
  functionName: string;
  subfunctionName?: string;
  category: string;
  systemLocation: string;
  whatIsIt: string;
  whatIsItFor: string;
  capabilities: string[];
  howItWorks: HelpArticleEntity['howItWorks'];
  practicalSteps: string[];
  practicalExample: Omit<HelpArticleEntity['practicalExample'], 'id' | 'helpId'>;
  prerequisites: string[];
  bestPractices: string[];
  warnings: string[];
  commonErrors: HelpArticleEntity['commonErrors'];
  relatedFunctions: HelpArticleEntity['relatedFunctions'];
  expectedResult: string;
  verificationSteps: string[];
  faqs: Array<{ question: string; answer: string; category?: string }>;
  additionalTips: string[];
  fieldsGuidance?: HelpArticleEntity['fieldsGuidance'];
  allowedRoles?: SportProRole[];
  isMandatoryWarning?: boolean;
  quickSummary?: string;
  advancedNotes?: string;
  keywords?: string[];
  sourceSignature?: string;
}

export function buildCuratedArticle(seed: ArticleSeed): HelpArticleEntity {
  const mod = SYSTEM_MODULES.find((m) => m.id === seed.moduleId);
  const area = SYSTEM_AREAS.find((a) => a.id === seed.areaId);
  const moduleName = mod?.title ?? (seed.moduleId === 'centro_ayuda' ? 'Centro de Información y Ayuda' : seed.moduleId);
  const areaName = area?.name ?? 'Plataforma SPORTPRO UNIVERSE';
  const roles = seed.allowedRoles ?? mod?.allowedRoles ?? ALL_ROLES;

  return {
    id: seed.id,
    kind: seed.kind,
    moduleId: seed.moduleId,
    moduleName,
    areaId: seed.areaId,
    areaName,
    screenName: seed.screenName,
    functionName: seed.functionName,
    subfunctionName: seed.subfunctionName,
    category: seed.category,
    systemLocation: seed.systemLocation,
    whatIsIt: seed.whatIsIt,
    whatIsItFor: seed.whatIsItFor,
    capabilities: seed.capabilities,
    howItWorks: seed.howItWorks,
    practicalSteps: seed.practicalSteps,
    practicalExample: {
      id: `ex_${seed.id}`,
      helpId: seed.id,
      ...seed.practicalExample,
    },
    prerequisites: seed.prerequisites,
    bestPractices: seed.bestPractices,
    warnings: seed.warnings,
    commonErrors: seed.commonErrors,
    relatedFunctions: seed.relatedFunctions,
    expectedResult: seed.expectedResult,
    verificationSteps: seed.verificationSteps,
    faqs: seed.faqs.map((f, idx) => ({
      id: `faq_${seed.id}_${idx + 1}`,
      helpId: seed.id,
      question: f.question,
      answer: f.answer,
      category: f.category ?? seed.category,
    })),
    additionalTips: seed.additionalTips,
    fieldsGuidance: seed.fieldsGuidance,
    allowedRoles: roles,
    isMandatoryWarning: seed.isMandatoryWarning,
    quickSummary: seed.quickSummary ?? `${seed.whatIsIt} ${seed.whatIsItFor}`,
    advancedNotes:
      seed.advancedNotes ??
      `Identificador técnico: ${seed.id} · Módulo anfitrión: ${seed.moduleId} · Roles con acceso base: ${roles.join(', ')}.`,
    keywords: Array.from(
      new Set([
        seed.id,
        seed.moduleId,
        seed.functionName.toLowerCase(),
        seed.category.toLowerCase(),
        ...(mod?.keywords ?? []),
        ...(seed.keywords ?? []),
      ])
    ),
    status: 'published',
    availableLevels: ['quick', 'complete', 'tutorial', 'example', 'troubleshooting', 'advanced'],
    version: 1,
    sourceSignature: seed.sourceSignature ?? `${mod?.title ?? seed.moduleId}|${mod?.description ?? seed.whatIsIt}`,
    updatedAtISO: '2026-12-15T00:00:00.000Z',
    updatedByName: 'Equipo de Documentación SportPro',
    isSystemGenerated: false,
  };
}

export const CURATED_ARTICLES_PART_1: HelpArticleEntity[] = [
  buildCuratedArticle({
    id: 'centro_ayuda',
    kind: 'module',
    moduleId: 'centro_ayuda',
    areaId: 'area_sistema',
    screenName: 'Centro de Información y Ayuda Inteligente',
    functionName: 'Documentación Contextual, Tutoriales y Preferencias',
    category: 'Asistencia y Orientación',
    systemLocation: 'Inicio → Centro de Información y Ayuda (o barra superior → botón de información)',
    whatIsIt:
      'Es el sistema central de documentación, orientación contextual, tutoriales guiados paso a paso y configuración de asistencia para todos los usuarios de SPORTPRO UNIVERSE.',
    whatIsItFor:
      'Resuelve dudas operativas sin obligar al usuario a abandonar la pantalla en la que está trabajando, reduce errores de carga de datos y adapta la visibilidad de ayudas según cada perfil.',
    capabilities: [
      'Consultar fichas completas A–O de cada área, módulo, función, subfunción, campo de formulario y botón.',
      'Cambiar entre 6 niveles de ayuda: rápida, completa, tutorial paso a paso, ejemplo práctico, solución de problemas e información avanzada.',
      'Buscar módulos, errores frecuentes o preguntas naturales y navegar directo a la función si el rol tiene permiso.',
      'Configurar preferencias personales de ayuda (ocultar/mostrar botones ⓘ, tutoriales, sugerencias automáticas) sin afectar al resto de los usuarios.',
      'Gestionar cobertura, artículos personalizados, reportes de mejora y analíticas desde el panel de Administración.',
    ],
    howItWorks: {
      inputs: 'Identificador de contexto (helpId), módulo activo, rol efectivo del usuario y consultas de búsqueda.',
      validations: 'Filtra funciones restringidas según la matriz RBAC del usuario activo y aplica sus preferencias individuales.',
      processes: 'Resuelve primero artículos editados por administración, luego fichas curadas de catálogo y finalmente genera fichas verificadas a partir de los metadatos reales del módulo.',
      outputs: 'Panel flotante no bloqueante, overlays de tutorial interactivo, listado de cobertura y centro general de 15 secciones.',
      modifications: 'Guarda preferencias de usuario en almacenamiento local y en Firestore (/users/{uid}/help_prefs) cuando la sesión está verificada.',
      conditions: 'Disponible para todos los roles; el panel de edición global solo se habilita para Administradores, Presidentes o Superadmin.',
      completion: 'Permite calificar la utilidad de la ficha, reportar explicaciones desactualizadas o lanzar la función relacionada.',
    },
    practicalSteps: [
      'En cualquier pantalla del sistema, haz clic en el botón de información azul con burbuja oscura ubicado junto al título o campo.',
      'Revisa la explicación en el panel flotante sin cerrar tu formulario ni perder lo que estabas escribiendo.',
      'Cambia de pestaña entre Ayuda rápida, Completa, Tutorial, Ejemplo, Problemas o Avanzado según tu necesidad.',
      'Si necesitas explorar todo el manual o ajustar tus preferencias, abre "Centro de Ayuda" desde el botón en la barra superior o Centro Rápido.',
      'Usa el buscador general para escribir preguntas como "¿Cómo registro asistencia?" o "¿Por qué no puedo guardar?".',
      'Si encuentras un error o información incompleta, utiliza el formulario "¿Te resultó útil?" al pie de cualquier ficha.',
      'Para re-activar botones ocultos en el futuro, ingresa a Herramientas → Preferencias de Ayuda o al módulo Centro de Información y Ayuda.',
      'Verifica en la pestaña Mis Preferencias que los cambios tengan efecto inmediato en toda tu sesión.',
    ],
    practicalExample: {
      title: 'Consultar cómo completar el DNI y el plan durante una inscripción sin salir del formulario',
      initialSituation: 'Un nuevo administrativo está cargando una inscripción y duda si el tutor es obligatorio para un joven de 16 años.',
      problemOrNeed: 'Necesita confirmar la regla exacta de minoridad y formato de DNI sin cerrar el asistente.',
      dataToEnter: ['Edad o fecha de nacimiento: 2010-04-12', 'Documento del inscripto'],
      procedure: [
        'Pulsa el botón de información junto al campo Fecha de Nacimiento o Tutor Responsable.',
        'Lee el apartado J (Advertencias) y G (Ejemplo práctico) en la ventana flotante.',
        'Cierra el panel flotante con Esc o la X y completa los datos del tutor.',
      ],
      expectedResult: 'El formulario conserva todo lo ya escrito y valida correctamente al menor.',
      interpretation: 'Las alertas críticas de menores y salud siguen visibles incluso si el usuario desactivó ayudas opcionales.',
    },
    prerequisites: [
      'Haber iniciado sesión en una institución activa de SPORTPRO UNIVERSE.',
    ],
    bestPractices: [
      'Comienza por "Ayuda rápida" cuando solo necesites recordar un paso y usa "Tutorial paso a paso" en tu primera operación.',
      'Califica las fichas útiles o reporta desvíos para ayudar a mantener la documentación sincronizada.',
    ],
    warnings: [
      'Desactivar la ayuda contextual desde tus preferencias solo oculta tus botones y sugerencias personales; nunca desactiva validaciones ni bloqueos de seguridad reales del sistema.',
      'Las advertencias críticas sobre acciones irreversibles, menores o datos clínicos permanecen visibles por seguridad.',
    ],
    commonErrors: [
      {
        problem: 'Oculté los botones de información y ahora quiero volver a activarlos.',
        cause: 'Se desactivó la opción "Mostrar botones de información contextual" en Preferencias de Ayuda.',
        solution: 'Abre el menú de usuario / Herramientas o entra a Inicio → Centro de Información y Ayuda → Mis Preferencias y activa nuevamente la opción o pulsa "Restaurar configuración predeterminada".',
      },
      {
        problem: 'Un resultado del buscador de ayuda me indica acceso restringido.',
        cause: 'Tu rol actual no tiene habilitado el módulo destino en la matriz RBAC.',
        solution: 'Solicita el permiso al Presidente o Administrador de tu sede o consulta con Superadmin.',
      },
    ],
    relatedFunctions: [
      {
        targetHelpId: 'config.preferencias_ayuda',
        targetModuleId: 'centro_ayuda',
        label: 'Preferencias personales de ayuda',
        relationship: 'Configuración individual de visibilidad y detalle.',
        whenToUseTogether: 'Cuando quieras adaptar qué ayudas ves o restaurar valores iniciales.',
      },
      {
        targetHelpId: 'mesa_ayuda',
        targetModuleId: 'mesa_ayuda',
        label: 'Mesa de Ayuda y Tickets',
        relationship: 'Escalamiento directo cuando el manual no resuelve una incidencia operativa.',
        whenToUseTogether: 'Si necesitas soporte humano de tu institución o del equipo técnico.',
      },
    ],
    expectedResult: 'Comprensión inmediata de cualquier pantalla y menor tasa de errores operativos.',
    verificationSteps: [
      'Comprueba que al pulsar cualquier icono de información se abre el panel lateral con el identificador exacto del elemento.',
      'Verifica que el cambio de nivel (Rápida / Completa / Avanzada) actualiza el contenido al instante.',
    ],
    faqs: [
      {
        question: '¿Si apago las ayudas de mi perfil, se apagan para los demás profesores o administradores?',
        answer: 'No. Cada usuario tiene sus propias preferencias aisladas en su cuenta y dispositivo.',
      },
      {
        question: '¿Puedo ejecutar un tutorial sin alterar datos reales del club?',
        answer: 'Sí. Los tutoriales interactivos indican los pasos y ofrecen modo demostración seguro antes de confirmar escrituras.',
      },
    ],
    additionalTips: [
      'Presiona F1 o haz clic en el botón de ayuda de la barra superior para abrir el Centro completo desde cualquier pantalla.',
    ],
  }),

  buildCuratedArticle({
    id: 'config.preferencias_ayuda',
    kind: 'config',
    moduleId: 'centro_ayuda',
    areaId: 'area_sistema',
    screenName: 'Preferencias de Ayuda del Usuario',
    functionName: 'Configuración Individual de Asistencia',
    subfunctionName: 'Control de botones, tutoriales y nivel de detalle',
    category: 'Preferencias de Usuario',
    systemLocation: 'Centro de Información y Ayuda → Mis Preferencias (o Herramientas → Preferencias de Ayuda)',
    whatIsIt:
      'Panel personal donde cada usuario decide qué elementos de orientación desea ver activos y con qué profundidad.',
    whatIsItFor:
      'Permite a usuarios avanzados trabajar con interfaz más limpia mientras usuarios nuevos conservan guías, sugerencias y tutoriales paso a paso.',
    capabilities: [
      'Activar o desactivar botones de información contextual en pantallas y campos.',
      'Habilitar o pausar tutoriales interactivos y recorridos guiados.',
      'Controlar sugerencias automáticas ante errores o primera visita.',
      'Elegir nivel de detalle predeterminado: Básica, Detallada o Avanzada.',
      'Permitir o evitar que se vuelvan a mostrar explicaciones ya vistas.',
      'Restaurar toda la configuración predeterminada en 1 clic.',
    ],
    howItWorks: {
      inputs: 'Interruptores booleanos, selector de nivel de detalle e historial local de ayudas vistas.',
      validations: 'Comprueba identidad del usuario activo para aislar la configuración exclusivamente a su perfil.',
      processes: 'Actualiza el contexto en vivo de toda la aplicación y persiste en localStorage y Firestore (/users/{uid}/help_prefs).',
      outputs: 'Visibilidad inmediata de botones de ayuda y nivel de apertura de fichas.',
      modifications: 'Solo escribe en la preferencia del usuario actual; no altera datos institucionales ni de otros miembros.',
      conditions: 'Siempre accesible desde Centro de Información y Ayuda o Herramientas de Usuario, aun si los botones ⓘ están ocultos.',
      completion: 'Los cambios se aplican sin recargar la página y sobreviven al cierre de sesión.',
    },
    practicalSteps: [
      'Abre Centro de Información y Ayuda → pestaña "Mis Preferencias" (o Herramientas → Preferencias de Ayuda).',
      'Activa o desactiva los interruptores de botones de información, tutoriales, sugerencias automáticas o mensajes de orientación.',
      'Selecciona el nivel de detalle predeterminado (Básica, Detallada o Avanzada).',
      'Si deseas volver a ver recorridos que ya habías cerrado, activa "Volver a mostrar explicaciones ya vistas" o pulsa "Restaurar configuración predeterminada".',
    ],
    practicalExample: {
      title: 'Modo limpio para usuario experimentado conservando alertas críticas',
      initialSituation: 'Un coordinador usa el módulo de Asistencia todos los días y prefiere menos avisos emergentes.',
      problemOrNeed: 'Quiere desactivar sugerencias automáticas y elegir nivel Avanzado cuando abra ayuda manualmente.',
      dataToEnter: ['Sugerencias automáticas: Desactivado', 'Nivel predeterminado: Avanzada'],
      procedure: [
        'Ingresa a Mis Preferencias de Ayuda.',
        'Desactiva "Sugerencias automáticas" y cambia el nivel a "Avanzada".',
        'Cierra el panel y continúa operando normalmente.',
      ],
      expectedResult: 'No aparecen avisos automáticos, pero el usuario sigue teniendo acceso completo al manual cuando lo necesite.',
      interpretation: 'Las advertencias de seguridad ante acciones destructivas siguen visibles para proteger la integridad de los datos.',
    },
    prerequisites: ['Sesión iniciada con usuario activo.'],
    bestPractices: [
      'Mantén activos los botones de información al menos en módulos financieros o médicos poco frecuentes.',
    ],
    warnings: [
      'Las advertencias críticas (eliminación, menores de edad, privacidad clínica) no pueden ocultarse por políticas de seguridad.',
    ],
    commonErrors: [
      {
        problem: 'Mis preferencias no se sincronizaron en otro navegador.',
        cause: 'La sesión se inició en modo local sin verificación de correo en Firebase.',
        solution: 'Inicia sesión con tu cuenta verificada para sincronizar preferencias en la nube entre dispositivos.',
      },
    ],
    relatedFunctions: [
      {
        targetHelpId: 'centro_ayuda',
        targetModuleId: 'centro_ayuda',
        label: 'Centro de Información y Ayuda',
        relationship: 'Contenedor principal de documentación y preferencias.',
        whenToUseTogether: 'Para consultar el manual completo o probar un tutorial.',
      },
    ],
    expectedResult: 'Experiencia de ayuda ajustada exactamente a las preferencias del usuario sin interferir con terceros.',
    verificationSteps: [
      'Recarga la página o vuelve a iniciar sesión y verifica que tus interruptores mantienen el último estado elegido.',
    ],
    faqs: [
      {
        question: '¿Si apago los tutoriales pierdo acceso a los artículos?',
        answer: 'No. Todos los artículos siguen disponibles en el Centro de Información y Ayuda.',
      },
    ],
    additionalTips: [
      'Usa el botón "Restaurar configuración predeterminada" si deseas volver rápidamente al estado inicial recomendado.',
    ],
    isMandatoryWarning: true,
  }),

  buildCuratedArticle({
    id: 'dashboard',
    kind: 'module',
    moduleId: 'dashboard',
    areaId: 'area_inicio',
    screenName: 'Panel Principal (Dashboard)',
    functionName: 'Tablero Ejecutivo y Operativo Diario',
    category: 'Inicio y Monitoreo',
    systemLocation: 'Inicio → Panel Principal (o clic en el nombre de la sede en la barra superior)',
    whatIsIt:
      'Es la pantalla de inicio personalizada donde se concentran los indicadores clave (KPIs), accesos rápidos, estado de salas, pulso institucional, agenda y alertas del día.',
    whatIsItFor:
      'Permite visualizar en segundos el estado general del club o gimnasio (asistencia, cuotas, plantel, próximos partidos y avisos) y saltar directo al módulo necesario.',
    capabilities: [
      'Visualizar tarjetas KPI interactivas con tendencia y acceso directo al módulo origen.',
      'Personalizar qué widgets se muestran mediante el botón "Personalizar Tablero".',
      'Consultar agenda operativa del día, pulso en vivo y estado de plantel/apto médico.',
      'Lanzar acciones rápidas: Asistencia, Inscripción, Escáner QR, Cronómetro y Música TV.',
    ],
    howItWorks: {
      inputs: 'Registros activos de la institución seleccionada, preferencias de widgets del tablero y rol del usuario.',
      validations: 'Filtra datos financieros, médicos o administrativos según los permisos del rol efectivo.',
      processes: 'Calcula totales diarios (presentismo, cobros en ARS$, alertas activas y ocupación) en tiempo real.',
      outputs: 'Tarjetas métricas, gráficos de actividad y listas accionables.',
      modifications: 'Al personalizar widgets se guarda la selección del tablero para el usuario.',
      conditions: 'Requiere tener una institución activa seleccionada.',
      completion: 'Cada tarjeta redirige al módulo correspondiente al hacer clic.',
    },
    practicalSteps: [
      'Al ingresar al sistema, revisa los KPIs superiores para detectar alertas de cuotas, aptos médicos o solicitudes pendientes.',
      'Haz clic en cualquiera de las tarjetas KPI para abrir su módulo de detalle.',
      'Usa el botón "Personalizar" si deseas mostrar u ocultar bloques del tablero.',
      'Cambia de institución desde el selector superior si administras más de una sede.',
    ],
    practicalExample: {
      title: 'Detectar socios con apto médico por vencer y abrir su gestión',
      initialSituation: 'Un coordinador abre el sistema al comenzar la jornada.',
      problemOrNeed: 'Necesita saber cuántos deportistas están disponibles hoy antes del entrenamiento.',
      dataToEnter: ['Ningún dato manual: lectura automática de KPIs de la sede activa.'],
      procedure: [
        'Observa la tarjeta "Monitor de Plantel & Apto Médico".',
        'Haz clic en la tarjeta para ir a Personas / Ficha Médica.',
      ],
      expectedResult: 'Acceso directo al padrón filtrado con las novedades de disponibilidad.',
      interpretation: 'Los valores con acento rojo/ámbar requieren atención prioritaria antes de la práctica.',
    },
    prerequisites: ['Haber iniciado sesión y tener al menos una sede asignada.'],
    bestPractices: [
      'Oculta los bloques que no utilizas en tu rol diario para mantener un tablero veloz y claro.',
    ],
    warnings: [
      'Verifica siempre en la barra superior que estás viendo la sede correcta antes de interpretar los números.',
    ],
    commonErrors: [
      {
        problem: 'No veo el resumen financiero en ARS$ en mi Panel Principal.',
        cause: 'El widget fue ocultado en "Personalizar Tablero" o tu rol no tiene permiso sobre Finanzas.',
        solution: 'Abre "Personalizar" para activarlo o verifica tus permisos en Herramientas → Permisos.',
      },
    ],
    relatedFunctions: [
      {
        targetHelpId: 'pulso_vivo',
        targetModuleId: 'pulso_vivo',
        label: 'Pulso Vivo',
        relationship: 'Profundiza la actividad operativa minuto a minuto.',
        whenToUseTogether: 'En horarios pico de ingreso y entrenamientos simultáneos.',
      },
      {
        targetHelpId: 'alertas',
        targetModuleId: 'alertas',
        label: 'Centro de Alertas',
        relationship: 'Centraliza notificaciones críticas y vencimientos.',
        whenToUseTogether: 'Para gestionar todas las alertas que resume el tablero.',
      },
    ],
    expectedResult: 'Visión general actualizada de la operación diaria de la sede.',
    verificationSteps: [
      'Comprueba que el nombre de la sede en la barra superior coincide con la institución que deseas monitorear.',
    ],
    faqs: [
      {
        question: '¿Puedo volver al Panel Principal desde cualquier módulo?',
        answer: 'Sí, haciendo clic en el nombre del club en la barra superior o en "Inicio" de la barra lateral izquierda.',
      },
    ],
    additionalTips: [
      'Usa el atajo Ctrl+K (o Cmd+K) desde el tablero para saltar a cualquier módulo sin navegar por menús.',
    ],
  }),

  buildCuratedArticle({
    id: 'personas',
    kind: 'module',
    moduleId: 'personas',
    areaId: 'area_personas',
    screenName: 'Personas / Plantel — Padrón Central 360°',
    functionName: 'Gestión Integral de Personas, Deportistas, Socios y Staff',
    category: 'Personas y Plantel',
    systemLocation: 'Barra Lateral / Áreas → Personas y Plantel → Personas / Plantel',
    whatIsIt:
      'Es el padrón maestro unificado y anti-duplicados que centraliza fichas de deportistas, socios de gimnasio, profesores/DT, staff de salud, directivos y tutores.',
    whatIsItFor:
      'Evita fichas repetidas por DNI o email, permite ver en un solo lugar estado deportivo, apto médico, cuotas, pasaporte QR y documentación privada.',
    capabilities: [
      'Crear nuevas personas con verificación anti-duplicados en tiempo real.',
      'Filtrar el padrón por perfil (Deportista, Socio Gym, Cuerpo Técnico, Salud, Directivo, Tutor), disciplina, categoría, estado y profesor asignado.',
      'Alternar entre pestañas: Padrón, Categorías, Solicitudes e Invitaciones, Pasaporte del Socio, Familias y Submódulos.',
      'Exportar padrón y abrir ficha privada protegida (según rol autorizado).',
      'Registrar profesores con alta rápida y vincular tutores a menores.',
    ],
    howItWorks: {
      inputs: 'Datos de identificación (Nombre, DNI, nacimiento, email, teléfono), perfil, disciplina, categoría y estado.',
      validations: 'Comprueba duplicados mediante hash de DNI/email normalizado y exige datos de tutor si el inscripto es menor de 18 años.',
      processes: 'Crea o actualiza el registro en la institución activa, genera legajo y código Smart QR, y sincroniza con Pasaporte y Asistencia.',
      outputs: 'Tarjeta/fila de persona en el padrón, dossier privado (restringido) y credencial QR.',
      modifications: 'Actualiza los listados disponibles en Asistencia, Inscripción, Convocatorias y Ficha Médica.',
      conditions: 'Acceso habilitado para roles de Staff (Dirección, Cuerpo Técnico y Salud). La edición de roles críticos y dosieres sensibles respeta RBAC.',
      completion: 'La persona aparece inmediatamente en los filtros del padrón y queda disponible para citaciones o cobros.',
    },
    practicalSteps: [
      'Ingresa a Personas y Plantel → Personas / Plantel.',
      'Usa los filtros superiores o el buscador por nombre, DNI o legajo para verificar que la persona no exista.',
      'Haz clic en "+ Nueva Persona" (o usa Inscripción Integral para alta completa con cuota y documentos).',
      'Completa Nombre completo, DNI, Fecha de nacimiento, Perfil y Disciplina/Categoría.',
      'Si es menor de 18 años, vincula obligatoriamente un Padre/Tutor responsable.',
      'Pulsa Guardar y verifica que aparezca en el padrón con su código de legajo y estado.',
    ],
    practicalExample: {
      title: 'Dar de alta a un jugador juvenil evitando duplicados',
      initialSituation: 'Llega un jugador de 15 años que ya estuvo preinscripto el año anterior.',
      problemOrNeed: 'Registrar su ficha actualizada sin generar dos legajos distintos.',
      dataToEnter: ['DNI: 47.821.904', 'Nombre: Mateo Gómez', 'Fecha nac.: 2011-03-10', 'Perfil: Deportista', 'Disciplina: Fútbol Formativo'],
      procedure: [
        'Escribe el DNI 47821904 en el buscador del padrón.',
        'Si aparece coincidencia, abre su ficha y actualiza categoría/estado.',
        'Si no existe, pulsa "+ Nueva Persona", carga los datos y asigna el tutor.',
      ],
      expectedResult: 'Un único legajo consolidado con Smart QR y vínculo familiar activo.',
      interpretation: 'El icono de escudo de menor confirma que el resguardo de datos infantiles está activo.',
    },
    prerequisites: [
      'Rol de Staff autorizado en la institución.',
      'Disciplinas y categorías creadas previamente (si se asignará a un grupo específico).',
    ],
    bestPractices: [
      'Busca siempre por DNI antes de crear una nueva persona.',
      'Mantén actualizado el estado operativo (Habilitado, Rehabilitación, Suspendido) para que Asistencia y Convocatorias reflejen la realidad.',
    ],
    warnings: [
      'Los datos médicos detallados y documentos de menores están protegidos: nunca compartas capturas fuera del staff autorizado.',
      'Cambiar el perfil o rol de una cuenta impacta los módulos visibles para esa persona.',
    ],
    commonErrors: [
      {
        problem: 'El sistema advierte posible persona duplicada al intentar guardar.',
        cause: 'Ya existe un registro en la sede con el mismo DNI o correo electrónico.',
        solution: 'Cancela el alta nueva, busca ese DNI en el padrón y edita la ficha existente.',
      },
      {
        problem: 'No puedo ver el botón para abrir el expediente privado de un deportista.',
        cause: 'Tu rol actual no tiene permiso para visualizar PII o dosieres clínicos.',
        solution: 'Consulta con Administración o Salud autorizada para gestionar esa documentación.',
      },
    ],
    relatedFunctions: [
      {
        targetHelpId: 'inscripcion_integral',
        targetModuleId: 'inscripcion_integral',
        label: 'Inscripción Integral',
        relationship: 'Asistente paso a paso para altas con plan de cuota, ficha médica y firma.',
        whenToUseTogether: 'Para ingresos nuevos que requieren documentación y cobro inicial.',
      },
      {
        targetHelpId: 'pasaporte_socio',
        targetModuleId: 'pasaporte_socio',
        label: 'Pasaporte del Socio',
        relationship: 'Credencial digital QR y resumen deportivo individual.',
        whenToUseTogether: 'Para emitir o verificar el carnet del socio recién dado de alta.',
      },
    ],
    expectedResult: 'Padrón limpio, sin duplicados, con estado médico, cuota y categoría sincronizados.',
    verificationSteps: [
      'Filtra por el apellido o DNI recién cargado y comprueba que muestra legajo, categoría y badge de estado.',
    ],
    faqs: [
      {
        question: '¿Qué diferencia hay entre Personas / Plantel e Inscripción Integral?',
        answer: 'Personas administra todo el padrón existente (staff, deportistas, socios, tutores); Inscripción Integral guía el alta nueva completa con plan arancelario, documentación y recibo.',
      },
    ],
    additionalTips: [
      'Usa el botón "Solo mis asignados" si eres profesor/DT para ver únicamente a tus propios grupos.',
    ],
  }),

  buildCuratedArticle({
    id: 'personas.crear_persona',
    kind: 'subfunction',
    moduleId: 'personas',
    areaId: 'area_personas',
    screenName: 'Personas / Plantel — Modal Nueva Persona',
    functionName: 'Alta de Persona en el Padrón',
    subfunctionName: 'Formulario de registro de miembro o staff',
    category: 'Subfunción de Personas',
    systemLocation: 'Personas / Plantel → Botón "+ Nueva Persona"',
    whatIsIt:
      'Subfunción que abre el formulario de alta directa en el padrón central de la institución.',
    whatIsItFor:
      'Registrar rápidamente un deportista, socio, profesor, profesional de salud o directivo sin salir de Personas.',
    capabilities: [
      'Ingresar datos básicos, tipo de perfil, disciplina, categoría y estado inicial.',
      'Validar automáticamente si el DNI o correo ya existe en el padrón.',
      'Detectar minoridad por fecha de nacimiento y solicitar vínculo de tutor.',
    ],
    howItWorks: {
      inputs: 'Nombre, DNI, fecha de nacimiento, correo, teléfono, perfil, disciplina, categoría y notas.',
      validations: 'Nombre y perfil obligatorios; alerta si hay coincidencia de DNI/email; aviso si edad < 18 años sin tutor.',
      processes: 'Asigna legajo único, calcula edad, genera código QR y guarda en el registro central.',
      outputs: 'Nueva persona activa en la lista del padrón.',
      modifications: 'Incrementa el conteo de plantel y habilita al miembro en Asistencia.',
      conditions: 'Solo disponible para roles de Staff.',
      completion: 'Cierra el modal y muestra notificación de confirmación.',
    },
    practicalSteps: [
      'Haz clic en "+ Nueva Persona" en la parte superior derecha del módulo Personas.',
      'Completa Nombre y Apellido y DNI sin puntos ni espacios extra.',
      'Selecciona el Perfil (Deportista, Socio Gym, Cuerpo Técnico, etc.).',
      'Asigna Disciplina y Categoría si corresponde.',
      'Haz clic en Guardar Persona.',
    ],
    practicalExample: {
      title: 'Alta rápida de un nuevo Preparador Físico',
      initialSituation: 'Se incorpora un PF para divisiones juveniles.',
      problemOrNeed: 'Necesita figurar en el padrón de staff y poder ser asignado a categorías.',
      dataToEnter: ['Nombre: Lucía Fernández', 'DNI: 35.412.880', 'Perfil: Cuerpo Técnico', 'Rol: Preparador Físico'],
      procedure: [
        'Pulsa "+ Nueva Persona".',
        'Ingresa los datos anteriores y selecciona "Cuerpo Técnico".',
        'Guarda y verifica el filtro "Cuerpo Técnico".',
      ],
      expectedResult: 'Lucía aparece en el directorio del club con estado Activo.',
      interpretation: 'Si además necesita iniciar sesión con usuario propio, invítala o apruébala desde Solicitudes / Usuarios.',
    },
    prerequisites: ['Permiso de Staff en Personas / Plantel.'],
    bestPractices: ['Carga siempre email y DNI válidos para que el motor anti-duplicados funcione con precisión.'],
    warnings: [
      'Crear una persona en el padrón NO crea automáticamente credenciales de administrador ni habilita roles restringidos sin aprobación.',
    ],
    commonErrors: [
      {
        problem: 'El botón Guardar permanece deshabilitado o marca error.',
        cause: 'Faltan campos obligatorios (Nombre o DNI) o el correo tiene formato inválido.',
        solution: 'Revisa los campos resaltados y asegúrate de usar un email con formato nombre@dominio.com.',
      },
    ],
    relatedFunctions: [
      {
        targetHelpId: 'personas.campo_nombre',
        targetModuleId: 'personas',
        label: 'Campo Nombre Completo',
        relationship: 'Campo principal de identificación.',
        whenToUseTogether: 'Durante la carga inicial del formulario.',
      },
      {
        targetHelpId: 'personas.campo_dni',
        targetModuleId: 'personas',
        label: 'Campo DNI / Documento',
        relationship: 'Clave de verificación anti-duplicados.',
        whenToUseTogether: 'Para evitar crear fichas repetidas.',
      },
    ],
    expectedResult: 'Nuevo registro agregado al padrón central sin duplicaciones.',
    verificationSteps: ['Busca el nombre ingresado en la barra de búsqueda del padrón.'],
    faqs: [
      {
        question: '¿Puedo editar estos datos después de guardar?',
        answer: 'Sí, abriendo la ficha de la persona desde el padrón.',
      },
    ],
    additionalTips: ['Usa "Inscripción Integral" si también necesitas generar plan de pago y ficha médica en el mismo paso.'],
    fieldsGuidance: [
      {
        helpId: 'personas.campo_nombre',
        fieldName: 'Nombre y Apellido',
        purpose: 'Identifica a la persona en planillas, convocatorias, carnets QR y reportes.',
        expectedFormat: 'Texto completo (ej. Valentín Torres).',
        required: true,
        allowedValues: 'Letras y espacios, entre 3 y 120 caracteres.',
        wrongDataConsequence: 'Dificulta la búsqueda al tomar asistencia o emitir recibos.',
        correctExample: 'Valentín Torres',
      },
      {
        helpId: 'personas.campo_correo',
        fieldName: 'Correo electrónico',
        purpose: 'Se usa para vinculación de cuenta, notificaciones y detección de duplicados.',
        expectedFormat: 'usuario@dominio.ext',
        required: false,
        allowedValues: 'Dirección de email válida.',
        wrongDataConsequence: 'El usuario no podrá vincular invitaciones ni recuperar acceso.',
        correctExample: 'valentin.torres@club.org',
      },
      {
        helpId: 'personas.campo_dni',
        fieldName: 'DNI / Documento',
        purpose: 'Identificador único nacional para validar identidad, seguros y evitar duplicados.',
        expectedFormat: 'Números sin espacios (7 a 12 dígitos) o pasaporte.',
        required: true,
        allowedValues: 'Alfanumérico válido de documento.',
        wrongDataConsequence: 'Impide cruzar duplicados y puede rechazar coberturas o pases.',
        correctExample: '45890123',
      },
    ],
  }),

  buildCuratedArticle({
    id: 'personas.buscador',
    kind: 'field',
    moduleId: 'personas',
    areaId: 'area_personas',
    screenName: 'Personas / Plantel',
    functionName: 'Buscador Instantáneo del Padrón',
    subfunctionName: 'Búsqueda por nombre, DNI, legajo o disciplina',
    category: 'Campo y Filtro',
    systemLocation: 'Personas / Plantel → Barra de búsqueda superior',
    whatIsIt: 'Campo de texto que filtra en tiempo real las tarjetas o filas visibles del padrón.',
    whatIsItFor: 'Localizar rápidamente a una persona específica entre cientos de socios sin recorrer páginas manualmente.',
    capabilities: [
      'Buscar por nombre o apellido parcial.',
      'Buscar por número de DNI, código de legajo (LEG-...) o código QR.',
      'Combinarse con los filtros de perfil, disciplina, categoría y estado.',
    ],
    howItWorks: {
      inputs: 'Cadena de texto escrita por el usuario.',
      validations: 'Ignora mayúsculas/minúsculas y espacios laterales.',
      processes: 'Filtra en memoria el listado de personas activas de la institución.',
      outputs: 'Subconjunto inmediato de tarjetas/filas coincidentes.',
      modifications: 'No modifica ningún registro; solo cambia la vista actual.',
      conditions: 'Funciona sobre los registros cargados de la sede activa.',
      completion: 'Borrar el texto vuelve a mostrar el padrón completo según los filtros activos.',
    },
    practicalSteps: [
      'Haz clic en el campo "Buscar por nombre, DNI o legajo...".',
      'Escribe al menos 2 letras o los dígitos del documento.',
      'Revisa los resultados filtrados o limpia el campo para ver todo el listado.',
    ],
    practicalExample: {
      title: 'Encontrar un socio por los últimos dígitos de su DNI',
      initialSituation: 'Un socio no recuerda su código de legajo al llegar al club.',
      problemOrNeed: 'Verificar su estado de cuota y apto médico rápidamente.',
      dataToEnter: ['90123 (texto en el buscador)'],
      procedure: ['Escribe 90123 en el buscador', 'Abre la ficha coincidente'],
      expectedResult: 'Se muestran únicamente las personas cuyo DNI, nombre o legajo contiene "90123".',
      interpretation: 'Si no aparece nadie, verifica que los filtros de Disciplina o Estado estén en "Todos".',
    },
    prerequisites: ['Estar en la pestaña Padrón de Personas / Plantel.'],
    bestPractices: ['Deja los selectores en "Todos/Todas" si buscas a alguien y no recuerdas su categoría.'],
    warnings: ['Si está activo el filtro "Solo mis asignados", no verás deportistas de otros entrenadores.'],
    commonErrors: [
      {
        problem: 'Busco a una persona que sé que está cargada pero dice 0 resultados.',
        cause: 'Quedó seleccionado un filtro de categoría, estado o perfil distinto.',
        solution: 'Restablece los filtros superiores a "Todos" y vuelve a buscar.',
      },
    ],
    relatedFunctions: [
      {
        targetHelpId: 'personas.filtros',
        targetModuleId: 'personas',
        label: 'Filtros combinados del padrón',
        relationship: 'Complementa la búsqueda de texto con segmentación exacta.',
        whenToUseTogether: 'Cuando necesites listar un plantel completo de una división.',
      },
    ],
    expectedResult: 'Localización en menos de 2 segundos de cualquier miembro del padrón.',
    verificationSteps: ['Observa el contador de resultados mostrado junto al listado.'],
    faqs: [
      {
        question: '¿El buscador distingue acentos o mayúsculas?',
        answer: 'No distingue mayúsculas de minúsculas; escribir en minúsculas encuentra resultados normalmente.',
      },
    ],
    additionalTips: ['También puedes escanear el QR del carnet para ir directo al socio sin teclear.'],
  }),

  buildCuratedArticle({
    id: 'personas.filtros',
    kind: 'subfunction',
    moduleId: 'personas',
    areaId: 'area_personas',
    screenName: 'Personas / Plantel',
    functionName: 'Filtros por Perfil, Disciplina, Categoría y Estado',
    category: 'Segmentación y Vistas',
    systemLocation: 'Personas / Plantel → Barra de pestañas y selectores de filtro',
    whatIsIt: 'Conjunto de pestañas de perfil y listas desplegables para segmentar el padrón.',
    whatIsItFor: 'Aislar rápidamente planteles específicos (ej. Sub-18 de Fútbol o Socios Gimnasio en estado Rehabilitación).',
    capabilities: [
      'Filtrar por Perfil: Todos, Deportista, Socio Gym, Cuerpo Técnico, Staff Salud, Directivo / Admin, Padre/Tutor.',
      'Filtrar por Disciplina, Categoría, Estado (Habilitado, Lesionado, etc.) y Profesor asignado.',
      'Cambiar entre vista de Tarjetas y vista de Tabla.',
    ],
    howItWorks: {
      inputs: 'Selección de chips de perfil y dropdowns de disciplina/categoría/estado.',
      validations: 'Aplica intersección (AND) entre todos los filtros seleccionados.',
      processes: 'Recalcula en vivo los registros visibles y actualiza el conteo mostrado.',
      outputs: 'Lista segmentada lista para consultar o exportar.',
      modifications: 'Solo altera la visualización en pantalla.',
      conditions: 'Ninguna.',
      completion: 'Permite inspeccionar o exportar el subgrupo filtrado.',
    },
    practicalSteps: [
      'Elige primero el tipo de perfil en la fila superior de botones (ej. Deportista).',
      'Selecciona la Disciplina y luego la Categoría.',
      'Opcionalmente filtra por Estado (ej. "Lesionado") o por Profesor.',
    ],
    practicalExample: {
      title: 'Listar todos los deportistas habilitados de Sub-16',
      initialSituation: 'El DT necesita revisar quiénes están aptos antes de armar una citación.',
      problemOrNeed: 'Separar los habilitados del resto del padrón.',
      dataToEnter: ['Perfil: Deportista', 'Categoría: Sub-16', 'Estado: Habilitado'],
      procedure: ['Marca "Deportista"', 'Selecciona Categoría "Sub-16"', 'Selecciona Estado "Habilitado"'],
      expectedResult: 'Listado limpio solo con los atletas Sub-16 habilitados para competir.',
      interpretation: 'Los deportistas en estado "Rehabilitación" o "Diferenciado" quedan excluidos de este filtro.',
    },
    prerequisites: ['Registros cargados en el padrón.'],
    bestPractices: ['Usa la vista Tabla cuando necesites comparar muchas filas rápidamente.'],
    warnings: ['Recuerda limpiar filtros antes de buscar a alguien de otra disciplina.'],
    commonErrors: [
      {
        problem: 'La tabla aparece vacía tras cambiar de disciplina.',
        cause: 'La categoría seleccionada pertenece a una disciplina diferente.',
        solution: 'Cambia el selector de Categoría a "Todas".',
      },
    ],
    relatedFunctions: [
      {
        targetHelpId: 'personas.buscador',
        targetModuleId: 'personas',
        label: 'Buscador del padrón',
        relationship: 'Se combina con los filtros para refinar resultados.',
        whenToUseTogether: 'En clubes con gran volumen de socios.',
      },
    ],
    expectedResult: 'Segmentación precisa del plantel institucional.',
    verificationSteps: ['Comprueba que las tarjetas resultantes coincidan con los criterios elegidos.'],
    faqs: [{ question: '¿Se pierden mis datos si cambio un filtro?', answer: 'No, los filtros son de solo lectura visual.' }],
    additionalTips: ['Haz clic en "Todos" para volver rápidamente al padrón completo.'],
  }),

  buildCuratedArticle({
    id: 'personas.campo_nombre',
    kind: 'field',
    moduleId: 'personas',
    areaId: 'area_personas',
    screenName: 'Formulario de Persona / Usuario',
    functionName: 'Campo: Nombre Completo',
    category: 'Campo de Formulario',
    systemLocation: 'Personas / Inscripción / Usuarios → Campo "Nombre y Apellido"',
    whatIsIt: 'Campo de texto obligatorio destinado al nombre y apellido legal o deportivo de la persona.',
    whatIsItFor: 'Identificar inequívocamente a cada socio, deportista o integrante del staff en planillas, recibos, credenciales QR y reportes.',
    capabilities: ['Admite caracteres alfabéticos con tildes, guiones y espacios.'],
    howItWorks: {
      inputs: 'Cadena de texto escrita por el usuario.',
      validations: 'Debe contener al menos 3 caracteres no vacíos.',
      processes: 'Se normaliza para búsquedas y generación de iniciales en avatares y carnets.',
      outputs: 'Título principal de la ficha del miembro.',
      modifications: 'Se refleja en Asistencia, Convocatorias, Facturación y Pasaporte.',
      conditions: 'Campo obligatorio antes de guardar.',
      completion: 'Permite avanzar o confirmar el alta.',
    },
    practicalSteps: [
      'Ingresa primero el nombre y luego el apellido completo tal como figura en el documento.',
      'Evita abreviaturas, apodos o números en este campo.',
    ],
    practicalExample: {
      title: 'Ingreso correcto de nombre compuesto',
      initialSituation: 'Inscripción de una jugadora con dos nombres y dos apellidos.',
      problemOrNeed: 'Mantener consistencia con el seguro deportivo.',
      dataToEnter: ['María Sofía Benítez Rojas'],
      procedure: ['Escribe el nombre completo respetando mayúsculas iniciales.'],
      expectedResult: 'El carnet QR y las actas reflejarán el nombre legal exacto.',
      interpretation: 'Si se usa un apodo, colócalo en observaciones, no en el nombre principal.',
    },
    prerequisites: ['Tener abierto un formulario de alta o edición.'],
    bestPractices: ['Respeta la grafía exacta del DNI para evitar rechazos en ligas o seguros.'],
    warnings: ['No ingreses apodos solos ni iniciales incompletas porque dificulta el control en torneos.'],
    commonErrors: [
      {
        problem: 'Error de validación: "Ingresa el nombre completo".',
        cause: 'El campo quedó vacío o solo contiene espacios.',
        solution: 'Escribe nombre y apellido antes de pulsar Guardar.',
      },
    ],
    relatedFunctions: [
      {
        targetHelpId: 'personas.campo_dni',
        targetModuleId: 'personas',
        label: 'Campo DNI / Documento',
        relationship: 'Complementa el nombre para identificación unívoca.',
        whenToUseTogether: 'En todo formulario de alta o actualización de datos.',
      },
    ],
    expectedResult: 'Identificación clara y uniforme en toda la plataforma.',
    verificationSteps: ['Verifica que no haya errores de tipeo antes de confirmar.'],
    faqs: [{ question: '¿Se puede corregir si hubo un error de ortografía?', answer: 'Sí, editando la ficha de la persona.' }],
    additionalTips: ['Evita escribir todo en MAYÚSCULAS sostenidas para mantener legibilidad en carnets impresos.'],
  }),

  buildCuratedArticle({
    id: 'personas.campo_correo',
    kind: 'field',
    moduleId: 'personas',
    areaId: 'area_personas',
    screenName: 'Formulario de Persona / Usuario',
    functionName: 'Campo: Correo Electrónico',
    category: 'Campo de Formulario',
    systemLocation: 'Personas / Inscripción / Usuarios → Campo "Email"',
    whatIsIt: 'Campo para registrar la dirección de correo electrónico de contacto y acceso del usuario o familia.',
    whatIsItFor: 'Enviar invitaciones de acceso, avisos administrativos, comprobantes y vincular cuentas Firebase sin duplicidades.',
    capabilities: ['Valida formato de email estándar (usuario@dominio.ext) y verifica coincidencias en el padrón.'],
    howItWorks: {
      inputs: 'Dirección de email sin espacios.',
      validations: 'Debe contener "@" y dominio válido cuando no se deja vacío.',
      processes: 'Normaliza a minúsculas para comparaciones anti-duplicados.',
      outputs: 'Canal digital de contacto y llave de vinculación con cuenta de usuario.',
      modifications: 'Actualiza el correo mostrado en el dossier privado y en el portal familiar.',
      conditions: 'Obligatorio para crear usuarios con acceso al sistema o enviar invitaciones.',
      completion: 'Permite enviar enlace de invitación o guardar ficha.',
    },
    practicalSteps: [
      'Escribe la dirección de correo completa en minúsculas (ej. socio@gmail.com).',
      'Verifica que no tenga espacios ni al principio ni al final.',
      'En menores de edad, registra el correo del padre/madre/tutor si el niño no tiene casilla.',
    ],
    practicalExample: {
      title: 'Registrar correo familiar para notificaciones de un menor',
      initialSituation: 'Alumno de 10 años que se inscribe en escuela formativa.',
      problemOrNeed: 'Enviar avisos de horarios y cuotas a su madre.',
      dataToEnter: ['laura.perez.tutor@correo.com'],
      procedure: ['Ingresa el correo de la madre en la ficha y sección Tutor.', 'Guarda el registro.'],
      expectedResult: 'Las notificaciones y recibos llegan al correo responsable.',
      interpretation: 'Un mismo correo de tutor puede asociarse a múltiples hijos vinculados.',
    },
    prerequisites: ['Tener abierta la ficha de alta o edición.'],
    bestPractices: ['Confirma la escritura del dominio (gmail.com, hotmail.com, etc.) con el socio antes de guardar.'],
    warnings: ['Un correo mal escrito impedirá que el usuario reciba su invitación o recupere su contraseña.'],
    commonErrors: [
      {
        problem: 'El correo figura inválido o duplicado.',
        cause: 'Falta el dominio (.com/.ar), hay un espacio oculto o ya pertenece a otro registro.',
        solution: 'Revisa que tenga "@" y dominio sin espacios; si ya existe, edita la ficha original.',
      },
    ],
    relatedFunctions: [
      {
        targetHelpId: 'aprobacion_usuarios',
        targetModuleId: 'aprobacion_usuarios',
        label: 'Aprobación de Usuarios e Invitaciones',
        relationship: 'Usa el correo para validar cuentas ingresantes.',
        whenToUseTogether: 'Cuando el socio o profesor también ingresará a la plataforma.',
      },
    ],
    expectedResult: 'Correo válido guardado y listo para comunicaciones o acceso.',
    verificationSteps: ['Comprueba en la vista previa del perfil que el correo luce correcto.'],
    faqs: [{ question: '¿Es obligatorio para todos los deportistas?', answer: 'Solo es obligatorio si el usuario iniciará sesión; en altas administrativas puede ir el del tutor.' }],
    additionalTips: ['Usa siempre minúsculas para evitar confusiones visuales.'],
  }),

  buildCuratedArticle({
    id: 'personas.campo_dni',
    kind: 'field',
    moduleId: 'personas',
    areaId: 'area_personas',
    screenName: 'Formulario de Persona / Inscripción',
    functionName: 'Campo: DNI / Documento de Identidad',
    category: 'Campo Crítico de Identificación',
    systemLocation: 'Personas / Inscripción / Aprobaciones → Campo "DNI / Documento"',
    whatIsIt: 'Campo numérico/alfanumérico que almacena el documento oficial de identidad de la persona.',
    whatIsItFor: 'Garantizar unicidad en el padrón (anti-duplicados), validar ingresos por molinete/QR y emitir certificados o seguros.',
    capabilities: ['Normaliza puntos y guiones para detectar duplicados existentes antes de guardar.'],
    howItWorks: {
      inputs: 'Número de documento o pasaporte.',
      validations: 'Verifica longitud mínima y compara contra el índice de la institución.',
      processes: 'Genera el hash de deduplicación de la persona; en vistas públicas se enmascara para proteger privacidad.',
      outputs: 'Dato maestro de identidad en el legajo.',
      modifications: 'Se utiliza en check-in rápido, listados de buena fe y pólizas.',
      conditions: 'Puede ser exigido de forma obligatoria según Parámetros Globales de la sede.',
      completion: 'Permite continuar con el alta si no existe duplicado.',
    },
    practicalSteps: [
      'Ingresa los dígitos del DNI sin puntos ni espacios (ej. 42150988).',
      'Si el sistema alerta coincidencia, haz clic en la persona sugerida en lugar de crear una nueva.',
    ],
    practicalExample: {
      title: 'Validar documento en Inscripción Integral',
      initialSituation: 'Alta de un nuevo socio adulto de gimnasio.',
      problemOrNeed: 'Confirmar identidad para habilitar su pase QR en recepción.',
      dataToEnter: ['38912450'],
      procedure: ['Escribe 38912450 en el campo DNI', 'Verifica que no aparezca alerta de duplicado.'],
      expectedResult: 'DNI registrado y habilitado para check-in en recepción.',
      interpretation: 'En tablas generales el documento se muestra parcialmente enmascarado por seguridad.',
    },
    prerequisites: ['Documento a la vista o declarado por el socio/tutor.'],
    bestPractices: ['Ingresa siempre números puros sin puntos para facilitar búsquedas en molinetes o escáneres.'],
    warnings: [
      'Un DNI incorrecto puede impedir la cobertura del seguro deportivo o duplicar legajos de cuotas.',
    ],
    commonErrors: [
      {
        problem: 'No me deja guardar sin DNI.',
        cause: 'La política "Exigir DNI / Documento en Registro" está activa en Administración.',
        solution: 'Solicita el número de documento al socio o revisa los parámetros globales si eres Superadmin.',
      },
    ],
    relatedFunctions: [
      {
        targetHelpId: 'check_in_facial_rfid',
        targetModuleId: 'check_in_facial_rfid',
        label: 'Control de Molinetes y Recepción',
        relationship: 'Valida el ingreso diario buscando por DNI o QR.',
        whenToUseTogether: 'Al habilitar el acceso físico del socio recién inscripto.',
      },
    ],
    expectedResult: 'Documento único asociado al legajo sin colisiones.',
    verificationSteps: ['Prueba buscar el DNI en el padrón para confirmar que devuelve un solo registro.'],
    faqs: [{ question: '¿Pueden ver todos los usuarios el DNI completo?', answer: 'No. Solo roles autorizados ven el dato completo; el resto ve formato enmascarado.' }],
    additionalTips: ['Si es extranjero sin DNI local, antepón "PAS-" al número de pasaporte.'],
    isMandatoryWarning: true,
  }),

  buildCuratedArticle({
    id: 'personas.campo_rol',
    kind: 'field',
    moduleId: 'personas',
    areaId: 'area_personas',
    screenName: 'Gestión de Usuarios y Roles',
    functionName: 'Selector de Perfil / Rol Institucional',
    category: 'Seguridad y Roles',
    systemLocation: 'Personas / Usuarios / Aprobaciones → Selector de Rol',
    whatIsIt: 'Selector que define el nivel operativo y grupo funcional de una cuenta dentro de la sede (entre los 14 roles de SPORTPRO UNIVERSE).',
    whatIsItFor: 'Determinar automáticamente qué áreas, módulos y acciones podrá ver y ejecutar la persona.',
    capabilities: [
      'Asignar roles de Dirección (Presidente, Administrador, Dueño de Gimnasio).',
      'Asignar Cuerpo Técnico (Profesor, Entrenador, DT, Preparador Físico).',
      'Asignar Salud (Nutricionista, Fisioterapeuta) o Miembros (Atleta/Deportista, Cliente, Alumno, Usuario general).',
    ],
    howItWorks: {
      inputs: 'Rol elegido de la lista oficial de SPORTPRO UNIVERSE.',
      validations: 'Roles administrativos y Superadmin están protegidos y no pueden auto-asignarse por usuarios comunes.',
      processes: 'Aplica la matriz RBAC correspondiente sobre menús, pestañas y reglas de Firestore.',
      outputs: 'Conjunto efectivo de permisos de la membresía.',
      modifications: 'Al cambiar el rol, el usuario ve inmediatamente los módulos habilitados para ese perfil.',
      conditions: 'Solo perfiles de liderazgo o Superadmin pueden modificar roles institucionales.',
      completion: 'Queda registrado en auditoría quién otorgó el rol.',
    },
    practicalSteps: [
      'Selecciona el rol mínimo necesario para las tareas de la persona (principio de menor privilegio).',
      'Para profesores de campo usa "Profesor" o "Entrenador"; para administrativos de caja usa "Administrador".',
      'Confirma el cambio y verifica con el usuario su acceso.',
    ],
    practicalExample: {
      title: 'Asignar rol Fisioterapeuta a un nuevo kinesiólogo',
      initialSituation: 'Se suma una kinesióloga al área de salud del club.',
      problemOrNeed: 'Necesita acceder a Kinesiología RTP y Ficha Médica sin ver Caja ni Tesorería.',
      dataToEnter: ['Rol seleccionado: Fisioterapeuta'],
      procedure: ['Abre Usuarios / Aprobaciones', 'Selecciona "Fisioterapeuta"', 'Guarda la asignación'],
      expectedResult: 'Accede a módulos clínicos y de rehabilitación, con Finanzas restringido.',
      interpretation: 'Cada cambio de rol queda auditado por seguridad.',
    },
    prerequisites: ['Permiso de Presidente, Administrador, Dueño de Gimnasio o Superadmin.'],
    bestPractices: ['Nunca otorgues rol de Administrador o Presidente si la persona solo tomará asistencia o cargará entrenamientos.'],
    warnings: [
      'Asignar un rol directivo o de salud expone información sensible (finanzas o fichas médicas) a esa cuenta.',
    ],
    commonErrors: [
      {
        problem: 'El usuario dice que no ve el módulo de Finanzas o Kinesiología.',
        cause: 'Tiene asignado un rol de Deportista, Alumno o Entrenador sin acceso a esa área.',
        solution: 'Revisa su rol asignado o habilita el módulo específico en la matriz RBAC si corresponde.',
      },
    ],
    relatedFunctions: [
      {
        targetHelpId: 'superadmin_rbac',
        targetModuleId: 'superadmin_rbac',
        label: 'Roles, Permisos & RBAC',
        relationship: 'Define exactamente qué módulos ve cada uno de los 14 roles.',
        whenToUseTogether: 'Cuando necesites ajustar permisos por rol o por usuario puntual.',
      },
    ],
    expectedResult: 'Usuario con acceso exacto acorde a su función real en la institución.',
    verificationSteps: ['Superadmin puede usar "Simular rol" para comprobar exactamente qué pantallas verá ese perfil.'],
    faqs: [{ question: '¿Una misma persona puede tener un rol en un club y otro en otra sede?', answer: 'Sí, las membresías son independientes por institución.' }],
    additionalTips: ['Usa perfiles complementarios cuando quieras distinguir especialidades técnicas dentro del staff.'],
    isMandatoryWarning: true,
  }),

  buildCuratedArticle({
    id: 'inscripcion_integral',
    kind: 'module',
    moduleId: 'inscripcion_integral',
    areaId: 'area_personas',
    screenName: 'Inscripción Integral — Asistente 5 Pasos',
    functionName: 'Alta Guiada con Legajo, Ficha Médica, Cuota y Documentos',
    category: 'Personas y Admisión',
    systemLocation: 'Personas y Plantel → Inscripción Integral (o Centro Rápido → Inscripción Integral)',
    whatIsIt:
      'Módulo completo de admisión que guía en 5 pasos el alta de un deportista o socio, vinculando tutor, apto médico, plan de cuotas, documentación y emisión de carnet QR.',
    whatIsItFor:
      'Estandariza el ingreso de nuevos miembros evitando inscripciones incompletas, legajos sin apto médico o cuotas sin registrar.',
    capabilities: [
      'Asistente paso a paso: 1) Datos Personales y Duplicados, 2) Tutor y Emergencia, 3) Salud y Alergias, 4) Plan Arancelario y Pago, 5) Documentación, Firma y Credencial QR.',
      'Bandeja de preinscripciones pendientes para convertir interesados en legajos oficiales.',
      'Gestión de checklist documental y plantillas personalizables (deslindes, consentimientos).',
      'Sincronización directa con el Padrón Central y Finanzas.',
    ],
    howItWorks: {
      inputs: 'Datos filiatorios, fecha de nacimiento, contacto de tutor (si es menor), grupo sanguíneo/alergias, plan elegido y comprobante/estado de pago.',
      validations: 'Verifica duplicados por DNI/email, obliga datos de tutor en menores de 18 años y valida aceptación de declaración médica.',
      processes: 'Calcula edad automática, totales de matrícula + cuota según ciclo (Mensual/Trimestral/Anual) y genera código de legajo LEG-...',
      outputs: 'Legajo completo, ficha imprimible, carnet QR y movimiento de cobro si corresponde.',
      modifications: 'Agrega el registro en Personas, actualiza Preinscripciones y registra actividad en Auditoría.',
      conditions: 'Requiere rol de Staff habilitado.',
      completion: 'Muestra tarjeta de legajo creado con botones para imprimir ficha, carnet QR o enviar comprobante.',
    },
    practicalSteps: [
      'Abre "Inscripción Integral" y permanece en la pestaña "Asistente".',
      'Paso 1: Completa tipo de inscripción, nombre, DNI, fecha de nacimiento y disciplina.',
      'Paso 2: Si el sistema indica Menor de edad, completa obligatoriamente Tutor, DNI y teléfono de emergencia.',
      'Paso 3: Registra cobertura médica, grupo sanguíneo, alergias y estado del Apto Médico.',
      'Paso 4: Selecciona el plan, ciclo de facturación y medio/estado del primer pago.',
      'Paso 5: Marca documentos entregados, captura firma digital si aplica y pulsa Confirmar Inscripción.',
    ],
    practicalExample: {
      title: 'Inscribir a un alumno juvenil con beca parcial y apto pendiente',
      initialSituation: 'Un joven de 14 años se suma a Básquet Formativo y entregará el certificado médico la próxima semana.',
      problemOrNeed: 'Habilitar su legajo administrativo dejando trazado el pendiente médico y tutor responsable.',
      dataToEnter: ['DNI: 49112345', 'Nac.: 2012-06-20', 'Tutor: Carlos Díaz', 'Apto Médico: Pendiente', 'Plan: Formativo Mensual'],
      procedure: [
        'Completa los 5 pasos del asistente.',
        'En Salud declara alergias o "Ninguna" y marca Apto "Pendiente".',
        'Confirma en el Paso 5 para generar legajo y notificación de seguimiento.',
      ],
      expectedResult: 'Legajo creado con alerta visual de Apto Médico Pendiente hasta que se cargue el certificado.',
      interpretation: 'El staff técnico sabrá que el jugador aún no tiene alta médica definitiva para competencia.',
    },
    prerequisites: ['Rol de Staff autorizado y planes arancelarios configurados.'],
    bestPractices: ['Utiliza las plantillas de deslinde y autorización para menores antes de cerrar el Paso 5.'],
    warnings: [
      'Nunca marques Apto Médico como "Vigente" sin tener respaldo documental del profesional médico.',
      'En menores de 18 años, el consentimiento del tutor es obligatorio.',
    ],
    commonErrors: [
      {
        problem: 'No puedo avanzar al paso siguiente del asistente.',
        cause: 'Falta un campo obligatorio del paso actual (ej. DNI, nombre o teléfono del tutor para menor).',
        solution: 'Revisa los mensajes de alerta dentro del paso activo y completa el campo faltante.',
      },
    ],
    relatedFunctions: [
      {
        targetHelpId: 'personas',
        targetModuleId: 'personas',
        label: 'Padrón Central de Personas',
        relationship: 'Recibe el legajo creado y lo centraliza con el resto del plantel.',
        whenToUseTogether: 'Para consultar o actualizar el legajo después de la inscripción.',
      },
      {
        targetHelpId: 'cuotas_planes_cobros',
        targetModuleId: 'cuotas_planes_cobros',
        label: 'Planes de Cuota y Recibos',
        relationship: 'Administra los vencimientos mensuales derivados del plan elegido.',
        whenToUseTogether: 'Para cobrar renovaciones o emitir recibos posteriores.',
      },
    ],
    expectedResult: 'Inscripción formalizada, trazable y sincronizada en padrón, salud y tesorería.',
    verificationSteps: [
      'Al finalizar el Paso 5, verifica el código LEG-... generado y revisa que aparezca en la pestaña "Legajos".',
    ],
    faqs: [
      {
        question: '¿Puedo usar una versión más corta para inscripciones en mostrador?',
        answer: 'Sí, desde Centro Rápido → Inscripción Integral se abre el modal rápido con los campos esenciales.',
      },
    ],
    additionalTips: [
      'Usa la pestaña "Preinscripciones" para aprobar solicitudes web sin volver a tipear los datos.',
    ],
    isMandatoryWarning: true,
  }),

  buildCuratedArticle({
    id: 'asistencia',
    kind: 'module',
    moduleId: 'asistencia',
    areaId: 'area_operacion',
    screenName: 'Asistencia — Planilla Mensual y Escáner en Vivo',
    functionName: 'Control de Presentismo por Categoría y QR',
    category: 'Operación Diaria',
    systemLocation: 'Operación Diaria → Asistencia',
    whatIsIt:
      'Sistema integral de control de asistencia mensual, marcado rápido en vivo, escaneo QR de ingresos/egresos y estadísticas de presentismo.',
    whatIsItFor:
      'Controlar quién asistió, quién faltó, llegó tarde o justificó su ausencia en cada sesión o entrenamiento, detectando bajas tempranas.',
    capabilities: [
      'Planilla mensual interactiva con marcas P (Presente), A (Ausente), T (Tarde) y J (Justificado).',
      'Modo "En Vivo" con registro de hora de entrada y salida más duración en cancha/sala.',
      'Escáner Smart QR para check-in inmediato y sincronización automática.',
      'Agregar fechas manuales o configurar días recurrentes del mes.',
      'Exportar planillas en CSV, Excel (.xlsx), Word (.docx), PDF o Vista de Impresión.',
    ],
    howItWorks: {
      inputs: 'Selección de mes/año, disciplina/categoría, pincel de marca (P/A/T/J) o lectura de QR.',
      validations: 'Evita duplicar marcas de sesión del mismo miembro en una misma fecha y registra cambios en auditoría local.',
      processes: 'Calcula porcentajes de presentismo individual y grupal, acumula minutos por sesión y sincroniza novedades con el servidor.',
      outputs: 'Planilla visual coloreada, gráficos de evolución, historial de auditoría y archivos exportables.',
      modifications: 'Actualiza el indicador de asistencia en Personas y en el Tablero Principal.',
      conditions: 'Solo roles de Staff pueden registrar o modificar asistencia grupal.',
      completion: 'Cada clic en celda guarda automáticamente sin necesitar un botón extra de guardado.',
    },
    practicalSteps: [
      'Ingresa a Operación Diaria → Asistencia.',
      'Selecciona la pestaña "Planilla" para vista mensual o "En Vivo" para la jornada de hoy.',
      'Elige el pincel (P, A, T, J o alternar con clic) y pulsa sobre cada deportista en la columna de la fecha.',
      'Para ingresos en puerta, usa el botón "Escáner QR" y apunta al carnet del socio.',
      'Consulta la pestaña "Estadísticas" para ver porcentajes o pulsa Exportar para descargar la planilla.',
    ],
    practicalExample: {
      title: 'Tomar asistencia del entrenamiento del martes en 30 segundos',
      initialSituation: 'El entrenador inicia la práctica de Juveniles con 18 jugadores en campo.',
      problemOrNeed: 'Registrar presentes, una tardanza y una ausencia justificada por lesión.',
      dataToEnter: ['Fecha: sesión de hoy', 'Marcas: P para 16 jugadores, T para 1, J para 1'],
      procedure: [
        'Abre Asistencia → pestaña Planilla o En Vivo.',
        'Selecciona el pincel "P" y marca rápido a los presentes (o usa "Marcar todos P").',
        'Cambia el pincel a "T" y marca al jugador que llegó tarde; luego "J" al lesionado.',
      ],
      expectedResult: 'Porcentaje de asistencia actualizado al instante y trazado en la pestaña Historial.',
      interpretation: 'Un jugador con más de 3 "A" seguidas puede señalarse para seguimiento en Radar de Retención.',
    },
    prerequisites: ['Deportistas o socios cargados en el padrón de la categoría correspondiente.'],
    bestPractices: [
      'Usa "Marcar todos Presentes" y luego corrige solo las excepciones (A, T, J) para ahorrar tiempo.',
      'En sedes con recepción, utiliza el QR en TV o mostrador para automatizar el ingreso.',
    ],
    warnings: [
      'Limpiar una celda con el pincel "Limpiar" elimina el registro horario de entrada/salida de ese día.',
    ],
    commonErrors: [
      {
        problem: 'No aparecen columnas de fechas para el mes actual.',
        cause: 'No se configuraron los días semanales de entrenamiento ni fechas manuales para ese grupo.',
        solution: 'Pulsa "+ Agregar fecha manual" o configura los días recurrentes en la pestaña Configuración de Asistencia.',
      },
    ],
    relatedFunctions: [
      {
        targetHelpId: 'asistencia.escaner_qr',
        targetModuleId: 'asistencia',
        label: 'Escáner QR de Asistencia',
        relationship: 'Registra presentes automáticamente leyendo el pasaporte del socio.',
        whenToUseTogether: 'En ingresos masivos de gimnasio o predios.',
      },
      {
        targetHelpId: 'radar_retencion',
        targetModuleId: 'radar_retencion',
        label: 'Radar de Retención',
        relationship: 'Analiza ausencias consecutivas para prevenir deserción.',
        whenToUseTogether: 'Al cierre semanal o mensual de planillas.',
      },
    ],
    expectedResult: 'Planilla diaria y mensual completa con indicadores confiables de presentismo.',
    verificationSteps: [
      'Verifica en la columna de % del deportista que el porcentaje se recalculó inmediatamente después de marcar.',
    ],
    faqs: [
      {
        question: '¿Qué significan las siglas P, A, T y J?',
        answer: 'P = Presente, A = Ausente, T = Llegó tarde, J = Ausencia justificada (lesión, viaje o estudio).',
      },
    ],
    additionalTips: ['Puedes silenciar o activar el sonido de confirmación del escáner desde la barra superior de Asistencia.'],
  }),

  buildCuratedArticle({
    id: 'asistencia.escaner_qr',
    kind: 'button',
    moduleId: 'asistencia',
    areaId: 'area_operacion',
    screenName: 'Asistencia / Barra de Herramientas',
    functionName: 'Botón: Escáner QR de Ingreso',
    category: 'Acción Operativa',
    systemLocation: 'Asistencia → Botón "Escáner QR" (o Barra móvil central)',
    whatIsIt: 'Herramienta de lectura rápida para validar carnets QR de socios y registrar su asistencia en el acto.',
    whatIsItFor: 'Agilizar la entrada a entrenamientos, salas o gimnasios sin buscar nombres manualmente en listas largas.',
    capabilities: [
      'Leer códigos QR mediante cámara o ingreso manual de código de socio/legajo.',
      'Verificar estado de cuota y apto médico al instante.',
      'Registrar hora exacta de ingreso en la sesión activa.',
    ],
    howItWorks: {
      inputs: 'Código QR capturado por cámara o código textual del pasaporte.',
      validations: 'Comprueba que el código corresponda a la institución activa y alerta si hay deuda o apto vencido.',
      processes: 'Marca "P" en la sesión del día con horario actual y emite sonido de confirmación.',
      outputs: 'Confirmación visual en pantalla y registro en vivo.',
      modifications: 'Actualiza la planilla mensual y el contador de presentes.',
      conditions: 'Permiso de cámara del navegador si se escanea en vivo; funciona también por código manual.',
      completion: 'Queda listo inmediatamente para escanear al siguiente socio.',
    },
    practicalSteps: [
      'Pulsa el botón "Escáner QR".',
      'Autoriza el acceso a la cámara si el navegador lo solicita (o usa el campo manual).',
      'Acerca el QR del Pasaporte del Socio.',
      'Verifica la luz verde de confirmación antes de pasar al siguiente.',
    ],
    practicalExample: {
      title: 'Check-in de socios al turno de las 18:00 hs',
      initialSituation: 'Llegan 15 alumnos juntos al gimnasio.',
      problemOrNeed: 'Registrar su ingreso rápido y saber si alguno tiene cuota vencida.',
      dataToEnter: ['Lectura QR del carnet digital del socio'],
      procedure: ['Abre Escáner QR', 'Escanea cada carnet en sucesión'],
      expectedResult: 'Cada socio queda marcado Presente con hora exacta.',
      interpretation: 'Si aparece aviso amarillo/rojo, revisa cuota o apto médico antes de permitir práctica exigente.',
    },
    prerequisites: ['Socio registrado con código QR asignado en su Pasaporte.'],
    bestPractices: ['Mantén buena iluminación sobre la pantalla del celular al escanear.'],
    warnings: ['Si el navegador bloquea la cámara por permisos, usa el ingreso por código o DNI manual dentro del mismo modal.'],
    commonErrors: [
      {
        problem: 'La cámara no abre al pulsar Escáner QR.',
        cause: 'El navegador denegó permiso de cámara o estás en un equipo sin webcam.',
        solution: 'Habilita el permiso de cámara en el candado del navegador o escribe el código/DNI en la entrada manual.',
      },
    ],
    relatedFunctions: [
      {
        targetHelpId: 'pasaporte_socio',
        targetModuleId: 'pasaporte_socio',
        label: 'Pasaporte del Socio',
        relationship: 'Muestra el código QR personal que se escanea en recepción.',
        whenToUseTogether: 'Cuando el socio necesite abrir su carnet en el celular.',
      },
    ],
    expectedResult: 'Asistencia tomada con precisión horaria sin errores de tipeo.',
    verificationSteps: ['Revisa la pestaña "En Vivo" para ver la hora de entrada registrada.'],
    faqs: [{ question: '¿Funciona si se corta brevemente internet?', answer: 'Sí, registra localmente y sincroniza al reconectar.' }],
    additionalTips: ['También puedes proyectar el QR institucional en Modo TV para que cada socio se auto-registre.'],
  }),

  buildCuratedArticle({
    id: 'emergencias',
    kind: 'module',
    moduleId: 'emergencias',
    areaId: 'area_operacion',
    screenName: 'Emergencias, Seguridad & Incidentes (SOS)',
    functionName: 'Protocolo SOS, Alerta Institucional y Metrónomo RCP',
    category: 'Seguridad Crítica',
    systemLocation: 'Operación Diaria → Emergencias (o Botón rojo SOS en barra superior)',
    whatIsIt:
      'Módulo de respuesta inmediata ante emergencias médicas, incidentes en instalaciones, tormentas o situaciones de seguridad con protocolos guiados y alertas en vivo.',
    whatIsItFor:
      'Coordinar en segundos la respuesta del club/gimnasio, guiar compresiones RCP a 110 LPM, avisar a todo el personal presente y documentar el incidente.',
    capabilities: [
      'Activar alerta SOS institucional con ubicación exacta y tipo de incidente.',
      'Consultar protocolos paso a paso (RCP, Hemorragia, Incendio, Tormenta eléctrica, Fuga de gas, Ahogamiento, Golpe de calor, Intrusión).',
      'Ejecutar metrónomo sonoro a 110 LPM para RCP y alarma sonora de evacuación.',
      'Registrar respuesta en camino (ETA), estado resuelto e informe posterior (PIR).',
    ],
    howItWorks: {
      inputs: 'Tipo de emergencia, sector/cancha afectada y notas rápidas del emisor.',
      validations: 'Prioriza entrega inmediata sin pasos burocráticos intermedios.',
      processes: 'Difunde el aviso SOS en tiempo real a los dispositivos conectados de la sede y activa el protocolo correspondiente.',
      outputs: 'Modal de emergencia global visible para staff, bitácora del incidente y registro en auditoría.',
      modifications: 'Cambia el estado de la alerta activa hasta que es marcada como resuelta.',
      conditions: 'Disponible para todos los roles para emitir alertas de auxilio.',
      completion: 'Se cierra con resumen del responsable y hora de resolución.',
    },
    practicalSteps: [
      'Ante una urgencia real, pulsa el botón rojo "SOS" en la barra superior.',
      'Selecciona el tipo de incidente (ej. Paro cardíaco / RCP o Traumatismo) y especifica el sector exacto.',
      'Confirma la emisión del SOS y sigue los pasos numerados en pantalla mientras otro integrante llama al 112 / 107.',
      'Si corresponde RCP, activa el metrónomo integrado de 110 LPM.',
      'Cuando la situación esté controlada y el servicio médico presente, marca la alerta como "Resuelta" y completa la nota PIR.',
    ],
    practicalExample: {
      title: 'Activar protocolo de tormenta eléctrica en canchas abiertas',
      initialSituation: 'Se detecta actividad eléctrica cercana durante un torneo infantil.',
      problemOrNeed: 'Evacuar rápidamente todas las canchas y dejar registro del horario de suspensión.',
      dataToEnter: ['Tipo: Tormenta eléctrica', 'Ubicación: Canchas Auxiliares 1 a 4'],
      procedure: [
        'Abre SOS Emergencia y elige "Tormenta eléctrica".',
        'Indica "Canchas Auxiliares" y emite alerta.',
        'Sigue el protocolo de resguardo y espera 30 minutos tras el último trueno.',
      ],
      expectedResult: 'Todo el cuerpo técnico y familias reciben el aviso y se cumple la evacuación ordenada.',
      interpretation: 'El registro queda guardado para reprogramaciones climáticas y cumplimiento de seguridad.',
    },
    prerequisites: ['Tener sesión abierta en la sede correspondiente.'],
    bestPractices: ['Realiza un simulacro controlado (anunciado al staff) para que todos conozcan la ubicación de los botones.'],
    warnings: [
      'NUNCA actives una alerta SOS real en modo prueba sin avisar previamente al equipo presente: emite notificaciones y sonido de alarma.',
      'Esta herramienta complementa pero NO reemplaza llamar de inmediato al servicio de emergencias médicas local (112 / 107 / 911).',
    ],
    commonErrors: [
      {
        problem: 'El metrónomo o alarma no suena.',
        cause: 'El dispositivo está en silencio o el navegador bloqueó audio antes de interactuar.',
        solution: 'Sube el volumen del dispositivo y vuelve a pulsar el botón de Metrónomo RCP.',
      },
    ],
    relatedFunctions: [
      {
        targetHelpId: 'control_vestuarios_botiquin',
        targetModuleId: 'control_vestuarios_botiquin',
        label: 'Control de Vestuarios y Botiquín DEA',
        relationship: 'Verifica disponibilidad y ubicación del Desfibrilador e insumos.',
        whenToUseTogether: 'En controles preventivos diarios antes de abrir la sede.',
      },
    ],
    expectedResult: 'Respuesta coordinada, protocolo visible en pantalla y trazabilidad completa del incidente.',
    verificationSteps: ['Comprueba en el listado de alertas que el estado pase de Activa a Resuelta al cierre.'],
    faqs: [{ question: '¿Quién puede activar el SOS?', answer: 'Cualquier usuario autenticado de la sede puede reportar una emergencia para pedir auxilio rápido.' }],
    additionalTips: ['Mantén visible la ubicación del DEA más cercano en los checklists diarios.'],
    isMandatoryWarning: true,
  }),

  buildCuratedArticle({
    id: 'mesa_ayuda',
    kind: 'module',
    moduleId: 'mesa_ayuda',
    areaId: 'area_operacion',
    screenName: 'Mesa de Ayuda y Tickets Internos',
    functionName: 'Gestión de Consultas, Reclamos y Solicitudes de Soporte',
    category: 'Soporte y Comunicación',
    systemLocation: 'Operación Diaria → Mesa de Ayuda y Tickets (o Centro de Ayuda → Contacto / Asistencia)',
    whatIsIt:
      'Canal formal para crear, clasificar, asignar y seguir tickets de consultas administrativas, fallas técnicas o solicitudes internas de la sede.',
    whatIsItFor:
      'Evitar que los reclamos o pedidos de usuarios se pierdan en chats informales, garantizando seguimiento con estado claro.',
    capabilities: [
      'Crear nuevo ticket indicando asunto, prioridad, categoría y descripción.',
      'Consultar el estado de tickets abiertos, en progreso o resueltos.',
      'Responder, adjuntar capturas/documentos y cerrar incidencias.',
    ],
    howItWorks: {
      inputs: 'Título de la solicitud, descripción del problema, categoría y archivo adjunto opcional.',
      validations: 'Requiere título y detalle mínimo para abrir el ticket.',
      processes: 'Crea un registro trazable en la sede y notifica al área responsable.',
      outputs: 'Número/registro de ticket visible en la bandeja.',
      modifications: 'Cada actualización cambia el estado del ticket y registra historial.',
      conditions: 'Todos los usuarios pueden abrir tickets; el staff resuelve y cierra.',
      completion: 'El usuario recibe confirmación cuando su solicitud pasa a estado Resuelto.',
    },
    practicalSteps: [
      'Ingresa a Operación Diaria → Mesa de Ayuda y Tickets (o desde Centro de Información y Ayuda → Solicitud de Asistencia).',
      'Completa el asunto claro, la categoría (ej. Sistema, Cuotas, Instalaciones) y describe qué ocurrió.',
      'Adjunta una captura si ayuda a mostrar el error y envía el ticket.',
      'Revisa luego esta misma pantalla para leer la respuesta del equipo.',
    ],
    practicalExample: {
      title: 'Solicitar corrección de un comprobante de cuota',
      initialSituation: 'Un socio pagó mediante transferencia pero su cuota aún figura pendiente.',
      problemOrNeed: 'Necesita que administración concilie el pago y emita el recibo.',
      dataToEnter: ['Asunto: Conciliación pago transferencia mayo', 'Detalle: N° operación y fecha', 'Adjunto: imagen del comprobante'],
      procedure: ['Crea el ticket en Mesa de Ayuda', 'Adjunta el comprobante', 'Envía y conserva el seguimiento'],
      expectedResult: 'Administración recibe el caso organizado y actualiza el estado al resolver.',
      interpretation: 'Cuando figure "Resuelto", el socio ya podrá descargar su recibo actualizado.',
    },
    prerequisites: ['Haber buscado primero en el Centro de Información y Ayuda si era una duda de uso común.'],
    bestPractices: ['Indica siempre módulo exacto, fecha/hora y qué mensaje viste si reportas un error técnico.'],
    warnings: ['No envíes contraseñas ni datos bancarios confidenciales en el texto del ticket.'],
    commonErrors: [
      {
        problem: 'No encuentro mi ticket anterior.',
        cause: 'El filtro de estado está mostrando solo "Abiertos" y el ticket ya fue "Resuelto".',
        solution: 'Cambia el filtro superior a "Todos" o "Resueltos".',
      },
    ],
    relatedFunctions: [
      {
        targetHelpId: 'centro_ayuda',
        targetModuleId: 'centro_ayuda',
        label: 'Centro de Información y Ayuda',
        relationship: 'Resuelve dudas funcionales de inmediato antes de abrir ticket.',
        whenToUseTogether: 'Siempre como primer paso ante cualquier consulta.',
      },
    ],
    expectedResult: 'Solicitud formal registrada con trazabilidad hasta su cierre.',
    verificationSteps: ['Confirma que el ticket aparece en el listado con fecha y estado inicial.'],
    faqs: [{ question: '¿Puedo reabrir o responder un ticket?', answer: 'Sí, selecciona el ticket de la lista para ver su hilo y responder.' }],
    additionalTips: ['Usa prioridades altas únicamente para bloqueos reales de operación.'],
  }),
];
