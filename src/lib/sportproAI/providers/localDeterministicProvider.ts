import type {
  AIActionPreviewBlock,
  AICallerContext,
  AIChartBlock,
  AIGuidanceBlock,
  AIKpiItem,
  AIProvider,
  AIProviderRequest,
  AIProviderResponse,
  AIProviderUsageSnapshot,
  AIResponseStatus,
  AIStreamEvent,
  AIStructuredBlock,
  AITableBlock,
  AIToolExecutionResult,
  ConversationContextMemory,
  SportProAIConversation,
  VerifiableSourceMeta,
} from '../types.ts';
import { inspectAndClassifyPrompt } from '../privacyGuard.ts';
import { describeSportProOverview } from '../platformKnowledgeBase.ts';

/* ============================================================================
 * SPORTPRO AI CENTRAL — Proveedor Local Determinístico (Default / Menor-Safe)
 * - 100% local, costo $0, cero envío de datos a terceros.
 * - Planificador NLP en español tolerante a errores tipográficos y abreviaturas.
 * - Memoria conversacional multi-turno aislada por institución.
 * - Respuestas estructuradas verificables con KPIs, tablas, gráficos Recharts,
 *   guías funcionales reales y vistas previas de acciones en modo solo lectura.
 * ============================================================================ */

export interface PlannedToolCall {
  name: string;
  args: Record<string, unknown>;
}

export interface IntentPlan {
  intent: string;
  tools: PlannedToolCall[];
  wantsChart: boolean;
  wantsTable: boolean;
  wantsCompare: boolean;
  wantsActionPreview: boolean;
  actionType?: 'create' | 'update' | 'delete' | 'report' | 'planning';
  extractedCategory?: string;
  extractedCategories?: string[];
  extractedDiscipline?: string;
  extractedPeriod?: string;
  entityFocus?: ConversationContextMemory['lastEntityFocus'];
  moduleQuery?: string;
}

const CHART_PALETTE = ['#C83246', '#38BDF8', '#10B981', '#F59E0B', '#A78BFA', '#FB7185', '#14B8A6'];

export function normalizeEs(text: string): string {
  return (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[¿?¡!.,;:()"]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function expandAbbreviations(norm: string): string {
  return norm
    .replace(/\bjug\b|\bjugadores\b|\bjugadora\b|\bjugadoras\b/g, 'deportistas')
    .replace(/\bdeport\b|\bdep\b|\batl\b/g, 'deportistas')
    .replace(/\bentren\b|\bent\b|\bprofe\b|\bprofes\b|\bdt\b/g, 'entrenadores')
    .replace(/\bcat\b|\bcats\b|\bcateg\b/g, 'categorias')
    .replace(/\binst\b|\binstit\b|\bclubes\b/g, 'instituciones')
    .replace(/\bgim\b|\bgym\b|\bgimn\b/g, 'gimnasios')
    .replace(/\beval\b|\bevaluac\b|\btests\b/g, 'evaluaciones')
    .replace(/\basist\b|\bpres\b/g, 'asistencias')
    .replace(/\bvid\b|\bvideoanalisis\b|\bvideo\s*analisis\b/g, 'videolab')
    .replace(/\bstats\b|\bestad\b|\bkpi\b|\bkpis\b/g, 'estadisticas')
    .replace(/\bmod\b|\bmods\b/g, 'modulos')
    .replace(/\bfin\b|\bplata\b|\bcaud\b|\bcuot\b/g, 'finanzas')
    .replace(/\bres\b|\bturn\b/g, 'reservas')
    .replace(/\beq\b|\bequip\b/g, 'equipos')
    .replace(/\bdisc\b/g, 'disciplinas')
    .replace(/\bplanif\b|\bperiodiz\b/g, 'planificaciones')
    .replace(/\bpracticas\b|\bsesiones\b/g, 'entrenamientos');
}

function extractCategoriesFromPrompt(raw: string): string[] {
  const found: string[] = [];
  const norm = normalizeEs(raw);
  // Match sub-17, sub 15, sub19, reserva, primera, juvenil, infantiles, femenino, masculino
  const subMatches = norm.match(/\bsub\s*-?\s*(\d{1,2})\b/g);
  if (subMatches) {
    for (const m of subMatches) {
      const digits = m.replace(/\D/g, '');
      const label = `Sub-${digits}`;
      if (!found.includes(label)) found.push(label);
    }
  }
  const named: Array<[RegExp, string]> = [
    [/\breserva\b/, 'Reserva'],
    [/\bprimera\b/, 'Primera'],
    [/\bformativas?\b/, 'Formativas'],
    [/\binfantil(?:es)?\b/, 'Infantiles'],
    [/\bjuvenil(?:es)?\b/, 'Juveniles'],
    [/\bfemenin[oa]\b/, 'Femenino'],
    [/\bmasculin[oa]\b/, 'Masculino'],
    [/\bsenior\b/, 'Senior'],
    [/\bmayores\b/, 'Mayores'],
  ];
  for (const [re, label] of named) {
    if (re.test(norm) && !found.includes(label)) found.push(label);
  }
  return found;
}

function extractDisciplineFromPrompt(norm: string): string | undefined {
  const map: Array<[RegExp, string]> = [
    [/\bfutbol\b|\bfutsal\b/, 'Fútbol'],
    [/\bbasquet\b|\bbaloncesto\b/, 'Básquet'],
    [/\bhockey\b/, 'Hockey'],
    [/\brugby\b/, 'Rugby'],
    [/\bvoley\b|\bvoleibol\b/, 'Vóley'],
    [/\btenis\b|\bpadel\b/, 'Tenis'],
    [/\bnatacion\b|\bpileta\b/, 'Natación'],
    [/\bhandball\b|\bbalonmano\b/, 'Handball'],
    [/\bgimnasios?\b|\bfitness\b|\bcrossfit\b/, 'Gimnasio'],
    [/\batletismo\b|\brunning\b/, 'Atletismo'],
  ];
  for (const [re, label] of map) {
    if (re.test(norm)) return label;
  }
  return undefined;
}

function isFollowUpShortQuery(norm: string): boolean {
  const words = norm.split(/\s+/).filter(Boolean);
  return (
    words.length <= 7 &&
    /^(y\b|ahora\b|tambien\b|comparalas?\b|comparalos?\b|compararlas?\b|cual\b|cuantos\b|cuantas\b|mostrame\b|dame\b|en\b|para\b)/.test(norm)
  );
}

/** Planifica qué herramientas reales de solo lectura ejecutar para cualquier consulta. */
export function planToolsForPrompt(
  prompt: string,
  conversation: SportProAIConversation,
  caller: AICallerContext
): IntentPlan {
  const rawNorm = normalizeEs(prompt);
  const exp = expandAbbreviations(rawNorm);
  const mem = conversation.contextMemory || {};
  const scopeMatches = !mem.lastInstitutionScopeId || mem.lastInstitutionScopeId === caller.institutionId;
  const categories = extractCategoriesFromPrompt(prompt);
  const discipline = extractDisciplineFromPrompt(exp);
  const wantsChart = /(grafico|grafic|chart|visual|barra|torta|pastel|linea|tendencia|curva|dibuj|comparativa visual|mostrame en un)/.test(exp);
  const wantsTable = /(tabla|listado|lista|ranking|detalle|desglose|resumen|comparar|comparativa|cruzar|cruce)/.test(exp);
  const wantsCompare = /(compar|versus|\bvs\b|diferencia|cual tiene mas|cual tiene menos|mas que|menos que)/.test(exp);
  const extractedPeriod = /(este mes|ultimo mes|mes actual|mensual|hoy|esta semana)/.test(exp) ? 'este mes' : undefined;

  const isCreate = /(crea|crear|agrega|agregar|registra|registrar|alta de|nuevo entrenamiento|nueva planificacion)/.test(exp);
  const isDelete = /(elimina|eliminar|borra|borrar|quitar|dar de baja)/.test(exp);
  const isUpdate = /(modifica|modificar|edita|editar|actualiza|actualizar|cambiar|cambia)/.test(exp);
  const isActionAsk = (isCreate || isDelete || isUpdate) && !/(como|donde|puedo|explica|funciona|pasos|guia)/.test(exp);

  const tools: PlannedToolCall[] = [];
  const addTool = (name: string, args: Record<string, unknown> = {}) => {
    if (!tools.some((t) => t.name === name)) tools.push({ name, args });
  };

  // Strict privacy / read-only check for dangerous requests
  if (/(contrase|password|clave api|api key|secret|token|jwt|cbu|cvu|tarjeta|dni de|telefono de|historia clinic|diagnostico medic)/.test(exp)) {
    return {
      intent: 'privacy_protected',
      tools: [],
      wantsChart: false,
      wantsTable: false,
      wantsCompare: false,
      wantsActionPreview: false,
    };
  }

  // Natural conversational intents (do NOT dump random stats on "hola" or "te hago una pregunta"!)
  const wordCount = rawNorm.split(/\s+/).filter(Boolean).length;
  if (
    wordCount <= 5 &&
    /^(hola+|buenas?|buen dia|buenos dias|buenas tardes|buenas noches|hey+|ola|que tal|como estas|como andas|todo bien)(\s+\w+){0,2}$/.test(rawNorm)
  ) {
    return {
      intent: 'greeting',
      tools: [],
      wantsChart: false,
      wantsTable: false,
      wantsCompare: false,
      wantsActionPreview: false,
    };
  }
  if (
    wordCount <= 8 &&
    /(te hago una pregunta|te puedo hacer una pregunta|puedo hacerte una pregunta|te quiero preguntar|quiero hacerte una consulta|tengo una pregunta|tengo una duda|una consulta|escuchame|necesito preguntarte|haceme una|decime algo)/.test(rawNorm)
  ) {
    return {
      intent: 'conversation_lead_in',
      tools: [],
      wantsChart: false,
      wantsTable: false,
      wantsCompare: false,
      wantsActionPreview: false,
    };
  }
  if (
    wordCount <= 5 &&
    /^(gracias|muchas gracias|mil gracias|genial|perfecto|buenisimo|excelente|barbaro|dale|ok|okay|listo|joya|chau|adios|hasta luego|nos vemos)(\s+\w+){0,2}$/.test(rawNorm)
  ) {
    return {
      intent: 'thanks_or_ack',
      tools: [],
      wantsChart: false,
      wantsTable: false,
      wantsCompare: false,
      wantsActionPreview: false,
    };
  }
  if (
    /(quien sos|que sos|que podes hacer|en que me ayudas|para que serv[is]s|que sabes hacer|como te uso|ayuda general)/.test(rawNorm) &&
    !/(modulo|planificacion|videolab|asistencia|evaluacion|persona|categoria)/.test(exp)
  ) {
    return {
      intent: 'capabilities',
      tools: [],
      wantsChart: false,
      wantsTable: false,
      wantsCompare: false,
      wantsActionPreview: false,
    };
  }

  // Action preview (strictly read-only enforced initially)
  if (isActionAsk && !/(cuant|que |hay |mostrar|mostrame|ver )/.test(exp)) {
    return {
      intent: 'action_preview_readonly',
      tools: [{ name: 'consultarResumenInstitucional', args: {} }],
      wantsChart: false,
      wantsTable: false,
      wantsCompare: false,
      wantsActionPreview: true,
      actionType: isDelete ? 'delete' : isUpdate ? 'update' : /(planific|entrenamiento)/.test(exp) ? 'planning' : 'create',
    };
  }

  // Cross-institution / unauthorized institution check
  const askingOtherInst = /(otra institucion|otro club|otro gimnasio|de todos los clubes|todas las instituciones|a nivel global|de toda la plataforma|que instituciones)/.test(exp);

  // Follow-up resolution (ONLY if institution scope has NOT changed!)
  if (scopeMatches && isFollowUpShortQuery(exp)) {
    if (/comparalas|comparalos|compararlas/.test(exp)) {
      const pair =
        categories.length >= 2
          ? categories
          : mem.comparedCategories && mem.comparedCategories.length >= 2
          ? mem.comparedCategories
          : mem.lastCategoryFilter
          ? [mem.lastCategoryFilter]
          : [];
      addTool('consultarDeportistas', {});
      addTool('consultarCategorias', {});
      addTool('consultarEntrenamientos', {});
      addTool('cruzarInformacion', { cruce: 'categorias_comparadas' });
      return {
        intent: 'compare_categories',
        tools,
        wantsChart: true,
        wantsTable: true,
        wantsCompare: true,
        wantsActionPreview: false,
        extractedCategories: pair,
        entityFocus: mem.lastEntityFocus || 'athletes',
      };
    }

    if (/cual tiene mas/.test(exp)) {
      if (/(entrenamiento|practica|sesion)/.test(exp)) {
        addTool('consultarEntrenamientos', {});
        addTool('cruzarInformacion', { cruce: 'entrenamientos_por_categoria' });
        return {
          intent: 'compare_trainings_winner',
          tools,
          wantsChart: wantsChart || true,
          wantsTable: true,
          wantsCompare: true,
          wantsActionPreview: false,
          extractedCategories: mem.comparedCategories || (mem.lastCategoryFilter ? [mem.lastCategoryFilter] : []),
          entityFocus: 'trainings',
        };
      }
      addTool('consultarDeportistas', {});
      addTool('cruzarInformacion', { cruce: 'comparativa_general' });
      return {
        intent: 'compare_winner',
        tools,
        wantsChart: true,
        wantsTable: true,
        wantsCompare: true,
        wantsActionPreview: false,
        extractedCategories: mem.comparedCategories || [],
        entityFocus: mem.lastEntityFocus || 'athletes',
      };
    }

    if (categories.length > 0 && !/(entrenadores|usuarios|asistencias|evaluaciones|equipos)/.test(exp)) {
      const prevFocus = mem.lastEntityFocus || 'athletes';
      if (prevFocus === 'trainings') {
        addTool('consultarEntrenamientos', { categoria: categories[0] });
      } else if (prevFocus === 'evaluations') {
        addTool('consultarEvaluaciones', {});
      } else {
        addTool('consultarDeportistas', { categoria: categories[0] });
        addTool('consultarCategorias', { categoria: categories[0] });
      }
      return {
        intent: `followup_category_${prevFocus}`,
        tools,
        wantsChart,
        wantsTable: true,
        wantsCompare: false,
        wantsActionPreview: false,
        extractedCategory: categories[0],
        extractedCategories:
          mem.lastCategoryFilter && mem.lastCategoryFilter !== categories[0]
            ? [mem.lastCategoryFilter, categories[0]]
            : categories,
        entityFocus: prevFocus,
      };
    }

    if (/(entrenadores|profesores|tecnicos|cuerpo tecnico)/.test(exp)) {
      addTool('consultarEntrenadores', {});
      return {
        intent: 'coaches_followup',
        tools,
        wantsChart,
        wantsTable: true,
        wantsCompare: false,
        wantsActionPreview: false,
        entityFocus: 'coaches',
      };
    }
  }

  // Help / functional guidance / platform overview
  if (/(como funciona|donde esta|para que sirve|como se usa|como creo|como cargo|que hace el modulo|explicame|manual|guia|paso a paso|que es sportpro|que modulos tiene sportpro)/.test(exp)) {
    addTool('consultarDocumentacionModulo', { query: prompt });
    if (/(modulo|area|tiene sportpro|implementado|habilitado)/.test(exp)) {
      addTool('consultarModulosHabilitados', {});
    }
    return {
      intent: 'module_guidance',
      tools,
      wantsChart: false,
      wantsTable: false,
      wantsCompare: false,
      wantsActionPreview: false,
      entityFocus: 'guidance',
      moduleQuery: prompt,
    };
  }

  // Explicit chart/statistics requests
  if (/(grafico|estadisticas|resumen global|panel general|reporte|informe|actividad|ranking)/.test(exp)) {
    if (/(deportistas|atletas|categorias)/.test(exp)) {
      addTool('consultarDeportistas', { categoria: categories[0] });
      addTool('consultarCategorias', { categoria: categories[0] });
    }
    if (/(evaluacion|test)/.test(exp)) addTool('consultarEvaluaciones', { period: extractedPeriod });
    if (/(entrenamiento|planif)/.test(exp)) addTool('consultarEntrenamientos', { categoria: categories[0] });
    if (/(asistencia|presentismo)/.test(exp)) addTool('consultarAsistencias', { period: extractedPeriod });
    if (/(usuario|rol)/.test(exp)) {
      addTool('consultarUsuarios', { period: extractedPeriod });
      addTool('contarUsuariosPorRol', {});
    }
    if (/(institucion|club|gimnasio|actividad|ranking)/.test(exp)) {
      addTool('consultarInstituciones', {});
      addTool('consultarActividadInstitucional', {});
    }
    if (tools.length === 0) {
      addTool('consultarEstadisticas', {});
      addTool('consultarInstituciones', {});
      addTool('contarUsuariosPorRol', {});
      addTool('consultarActividadInstitucional', {});
    }
    return {
      intent: 'analytics_report',
      tools,
      wantsChart: true,
      wantsTable: true,
      wantsCompare,
      wantsActionPreview: false,
      extractedPeriod,
      extractedCategory: categories[0],
      extractedCategories: categories,
      entityFocus: 'institutions',
    };
  }

  // Specific multi-module cross queries
  if (/(cruza|cruce|relacion|que equipos.*entrenamiento|entrenamiento.*equipo|por institucion|tienen acceso|modulos habilitados|que instituciones.*videolab)/.test(exp)) {
    addTool('cruzarInformacion', { cruce: prompt.slice(0, 80) });
    if (/(videolab|modulo|acceso|habilitado)/.test(exp)) {
      addTool('consultarModulosHabilitados', { modulo: /(videolab)/.test(exp) ? 'videolab' : '' });
    }
    if (/(institucion|club|gimnasio)/.test(exp)) {
      addTool('consultarInstituciones', {});
    }
    return {
      intent: 'cross_query',
      tools,
      wantsChart: wantsChart || true,
      wantsTable: true,
      wantsCompare: true,
      wantsActionPreview: false,
      entityFocus: 'teams',
    };
  }

  // Entity-driven planning (supports multi-intent!)
  let entityFocus: ConversationContextMemory['lastEntityFocus'];

  if (/(institucion|club\b|gimnasios|academia|escuela|federacion)/.test(exp) || askingOtherInst) {
    const tipo = /gimnasios/.test(exp)
      ? 'gimnasio'
      : /club/.test(exp)
      ? 'club'
      : /academia|escuela/.test(exp)
      ? 'academia'
      : /federacion/.test(exp)
      ? 'federacion'
      : '';
    addTool('consultarInstituciones', tipo ? { tipo } : {});
    if (/(actividad|activa|mas usuarios|menos usuarios|ranking)/.test(exp)) {
      addTool('consultarActividadInstitucional', {});
    }
    if (/(usuario|miembro|cuenta)/.test(exp)) addTool('consultarUsuarios', { period: extractedPeriod });
    entityFocus = 'institutions';
  }

  if (/(usuario|cuentas|registrad|pendient|aprob|rol|roles|miembro)/.test(exp)) {
    addTool('consultarUsuarios', { period: extractedPeriod });
    if (/(rol|roles|tipo|distribucion|desglose|cada)/.test(exp)) {
      addTool('contarUsuariosPorRol', {});
    }
    entityFocus = entityFocus || 'users';
  }

  if (/(deportistas|atleta|socio|padron)/.test(exp)) {
    addTool('consultarDeportistas', { categoria: categories[0] });
    if (/(categoria|division|compar|por )/.test(exp) || categories.length > 0) {
      addTool('consultarCategorias', { categoria: categories[0] });
    }
    entityFocus = 'athletes';
  }

  if (/(entrenadores|profesor|cuerpo tecnico|preparador)/.test(exp)) {
    addTool('consultarEntrenadores', {});
    entityFocus = 'coaches';
  }

  if (/(categoria|division)/.test(exp)) {
    addTool('consultarCategorias', { categoria: categories[0] });
    entityFocus = entityFocus || 'categories';
  }

  if (/(disciplina|deporte)/.test(exp)) {
    addTool('consultarDisciplinas', {});
    entityFocus = entityFocus || 'categories';
  }

  if (/(equipo|plantel)/.test(exp)) {
    addTool('consultarEquipos', { disciplina: discipline });
    if (/(entrenamiento|practica)/.test(exp)) {
      addTool('consultarEntrenamientos', { categoria: categories[0] });
      addTool('cruzarInformacion', { cruce: 'equipos_entrenamientos' });
    }
    entityFocus = 'teams';
  }

  if (/(entrenamiento|planificaciones|rutina|ejercicio|pizarra)/.test(exp)) {
    addTool('consultarEntrenamientos', { categoria: categories[0] });
    entityFocus = 'trainings';
  }

  if (/(evaluacion|test fisico|fisic|cooper|cmj|sprint|valoracion)/.test(exp)) {
    addTool('consultarEvaluaciones', { period: extractedPeriod });
    entityFocus = 'evaluations';
  }

  if (/(asistencias|presentismo|\bqr\b|ausent|tardanza)/.test(exp)) {
    addTool('consultarAsistencias', { period: extractedPeriod });
    entityFocus = 'attendance';
  }

  if (/(instalacion|cancha|espacio|sede|sala)/.test(exp)) {
    addTool('consultarInstalaciones', {});
    entityFocus = 'facilities';
  }

  if (/(reservas|turno|agenda|ocupacion)/.test(exp)) {
    addTool('consultarReservas', {});
    entityFocus = 'bookings';
  }

  if (/(finanzas|cuota|pago|ingreso|egreso|caja|tesoreria|morosidad|plan|suscripcion)/.test(exp)) {
    addTool('consultarResumenFinanciero', {});
    entityFocus = 'finance';
  }

  if (/(modulos|videolab|habilitad|implementad)/.test(exp)) {
    addTool('consultarModulosHabilitados', { modulo: /videolab/.test(exp) ? 'videolab' : '' });
    entityFocus = entityFocus || 'modules';
  }

  // Open-ended / conversational fallback: do NOT dump unsolicited counts
  if (tools.length === 0) {
    return {
      intent: 'open_conversation',
      tools: [],
      wantsChart: false,
      wantsTable: false,
      wantsCompare: false,
      wantsActionPreview: false,
    };
  }

  return {
    intent: entityFocus ? `query_${entityFocus}` : 'overview_summary',
    tools,
    wantsChart: wantsChart || wantsCompare,
    wantsTable: wantsTable || tools.length > 0,
    wantsCompare,
    wantsActionPreview: false,
    extractedCategory: categories[0],
    extractedCategories: categories,
    extractedDiscipline: discipline,
    extractedPeriod,
    entityFocus,
  };
}

function recordToChartData(map: Record<string, number>, maxItems = 10): Array<{ name: string; valor: number }> {
  return Object.entries(map)
    .filter(([k]) => Boolean(k))
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxItems)
    .map(([name, valor]) => ({ name, valor }));
}

function buildSourceMeta(results: AIToolExecutionResult[], caller: AICallerContext): VerifiableSourceMeta {
  const modules = Array.from(new Set(results.flatMap((r) => r.originModules)));
  const sources = Array.from(new Set(results.flatMap((r) => r.originSources)));
  const filters = Array.from(new Set(results.flatMap((r) => r.filtersApplied)));
  const gaps = Array.from(new Set(results.flatMap((r) => r.dataGaps || [])));
  const privacy = results.find((r) => r.privacyNotice)?.privacyNotice;
  const totalCount = results.reduce((acc, r) => acc + r.recordCount, 0);

  let status: AIResponseStatus = 'ok';
  if (results.some((r) => r.status === 'permission_denied')) status = 'permission_denied';
  else if (results.some((r) => r.status === 'connection_error')) status = 'connection_error';
  else if (results.every((r) => r.status === 'not_found')) status = 'not_found';
  else if (results.every((r) => r.status === 'zero_records')) status = 'zero_records';
  else if (gaps.length > 0) status = 'incomplete_data';

  return {
    status,
    recordCount: totalCount,
    institutionScope:
      caller.mode === 'global_superadmin' && caller.isSuperadmin
        ? 'Global (Todas las instituciones)'
        : `${caller.institutionName || caller.institutionId}`,
    originModules: modules.length ? modules : ['SPORTPRO AI CENTRAL'],
    originSources: sources.length ? sources : ['Servidor SportPro'],
    periodLabel: results.find((r) => r.periodLabel)?.periodLabel || 'Actual',
    queriedAtISO: new Date().toISOString(),
    filtersApplied: filters,
    dataGaps: gaps.length ? gaps : undefined,
    privacyNotice: privacy,
  };
}

export class LocalDeterministicProvider implements AIProvider {
  public readonly id = 'local_deterministic' as const;
  public readonly displayName = 'SPORTPRO Motor Central Local';
  private totalCalls = 0;

  public getUsage(): AIProviderUsageSnapshot {
    return {
      providerId: this.id,
      available: true,
      policyApproved: true,
      policyNote:
        'Motor local propio de SportPro: cero envío de datos a terceros, 100% compatible con menores y protección clínica.',
      configuredModel: 'sportpro-central-deterministic-v2',
      totalCalls: this.totalCalls,
      totalErrors: 0,
      totalTokensReported: 0,
    };
  }

  public handleError(error: unknown): { code: AIResponseStatus; message: string; nextStep: string } {
    const msg = error instanceof Error ? error.message : String(error);
    return {
      code: 'connection_error',
      message: `No se pudo procesar la consulta localmente: ${msg.slice(0, 140)}`,
      nextStep: 'Reintentá la consulta o recargá el panel de SPORTPRO AI CENTRAL.',
    };
  }

  public async callTools(
    toolNames: string[],
    executor: (name: string, args: Record<string, unknown>) => Promise<AIToolExecutionResult>
  ): Promise<AIToolExecutionResult[]> {
    return Promise.all(toolNames.map((n) => executor(n, {})));
  }

  public async generateResponse(req: AIProviderRequest): Promise<AIProviderResponse> {
    this.totalCalls += 1;
    const { prompt, conversation, caller, toolResults } = req;
    const privacy = inspectAndClassifyPrompt(prompt);
    const plan = planToolsForPrompt(prompt, conversation, caller);
    const blocks: AIStructuredBlock[] = [];
    const textParts: string[] = [];
    const followUps = new Set<string>();
    const contextPatch: Partial<ConversationContextMemory> = {
      lastIntent: plan.intent,
      lastInstitutionScopeId: caller.institutionId,
      lastEntityFocus: plan.entityFocus || conversation.contextMemory.lastEntityFocus,
      lastCategoryFilter: plan.extractedCategory ?? conversation.contextMemory.lastCategoryFilter,
      lastDisciplineFilter: plan.extractedDiscipline ?? conversation.contextMemory.lastDisciplineFilter,
      lastPeriodFilter: plan.extractedPeriod,
      comparedCategories:
        plan.extractedCategories && plan.extractedCategories.length > 0
          ? plan.extractedCategories
          : conversation.contextMemory.comparedCategories,
    };

    // 0. Natural conversational responses (no unsolicited stats dump!)
    if (plan.intent === 'greeting') {
      const name = caller.displayName && caller.displayName !== 'Usuario SportPro' ? ` ${caller.displayName}` : '';
      const scopeHint =
        caller.mode === 'global_superadmin' && caller.isSuperadmin
          ? 'estás en **Modo Global Superadmin**'
          : `estás operando en **${caller.institutionName || 'tu institución'}**`;
      return {
        text: `¡Hola${name}! ¿Cómo estás? Soy **SPORTPRO AI CENTRAL** y ${scopeHint}. Contame qué necesitás consultar, analizar o armar y te respondo directo.`,
        blocks: [],
        providerId: this.id,
        modelName: 'sportpro-central-deterministic-v2',
        classification: 'public',
        followUpSuggestions:
          caller.mode === 'global_superadmin' && caller.isSuperadmin
            ? ['¿Cuántas instituciones hay registradas?', 'Mostrame los usuarios por rol', '¿Qué podés hacer?']
            : ['Dame un resumen de mi institución', '¿Cuántos deportistas hay por categoría?', '¿Qué podés hacer?'],
        contextPatch,
      };
    }

    if (plan.intent === 'conversation_lead_in') {
      return {
        text: '¡Sí, claro! Preguntame lo que necesites — puede ser sobre datos reales de SportPro, cómo usar algún módulo, comparativas, gráficos o gestión deportiva.',
        blocks: [],
        providerId: this.id,
        modelName: 'sportpro-central-deterministic-v2',
        classification: 'public',
        followUpSuggestions: [
          '¿Cuántos usuarios hay por rol?',
          '¿Cómo funciona el módulo de Planificaciones?',
          'Mostrame un resumen de mi institución',
        ],
        contextPatch,
      };
    }

    if (plan.intent === 'thanks_or_ack') {
      return {
        text: '¡De nada! Cuando necesites otra consulta, gráfico o guía de SportPro, avisame y lo vemos al toque.',
        blocks: [],
        providerId: this.id,
        modelName: 'sportpro-central-deterministic-v2',
        classification: 'public',
        followUpSuggestions: [],
        contextPatch,
      };
    }

    if (plan.intent === 'capabilities') {
      return {
        text:
          'Soy **SPORTPRO AI CENTRAL**, el asistente unificado de toda la plataforma. Puedo ayudarte con:\n\n' +
          '• **Datos reales verificables:** instituciones, usuarios, roles, deportistas, entrenadores, equipos, categorías, entrenamientos, evaluaciones físicas y asistencias QR.\n' +
          '• **Tablas y gráficos automáticos:** comparativas, rankings de actividad y reportes descargables en CSV.\n' +
          '• **Guías paso a paso:** cómo funciona cualquiera de los módulos reales de SportPro con acceso directo.\n' +
          '• **Privacidad protegida:** modo solo lectura, sin exponer contraseñas, DNI ni datos clínicos/personales.',
        blocks: [],
        providerId: this.id,
        modelName: 'sportpro-central-deterministic-v2',
        classification: 'public',
        followUpSuggestions: [
          '¿Cuántas instituciones hay registradas?',
          'Mostrame los usuarios por rol',
          '¿Cómo funciona VideoAnálisis PRO?',
        ],
        contextPatch,
      };
    }

    if (plan.intent === 'open_conversation') {
      return {
        text: `Entendí tu mensaje (**"${privacy.scrubbedPrompt.slice(0, 100)}"**), pero en este momento el motor local solo responde consultas estructuradas de SportPro y no genera respuestas libres abiertas.\n\nProbá preguntarme de forma más puntual (por ejemplo: usuarios por rol, deportistas por categoría, entrenamientos, evaluaciones, gráficos o cómo funciona un módulo) o, si sos Superadmin/Staff, verificá que **Gemini IA** esté activo para conversar libremente.`,
        blocks: [],
        providerId: this.id,
        modelName: 'sportpro-central-deterministic-v2',
        classification: privacy.classification,
        followUpSuggestions: [
          '¿Cuántos usuarios hay por rol?',
          'Resumen de mi institución',
          '¿Qué podés hacer?',
        ],
        contextPatch,
      };
    }

    // 1. Privacy / sensitive block
    if (plan.intent === 'privacy_protected' || privacy.hasSecretPattern || privacy.hasClinicalIntent) {
      const notice = privacy.warnings.join(' ') || 'Por seguridad y privacidad, esta información sensible no se consulta ni expone desde la IA.';
      textParts.push(`🔒 **Protección de privacidad activa.**\n\n${notice}`);
      if (privacy.hasClinicalIntent) {
        textParts.push(
          'Si necesitás seguimiento médico autorizado, ingresá directamente al módulo de **Salud y Ficha Médica** con tu rol habilitado. La IA solo procesa métricas agregadas y no clínicas (por ejemplo: cantidad de evaluaciones físicas por mes o categoría).'
        );
        followUps.add('¿Cuántas evaluaciones físicas se registraron este mes?');
      }
      if (privacy.hasMinorRisk) {
        textParts.push(
          'Para categorías formativas y menores de 18 años, SportPro entrega únicamente **conteos agregados y anonimizados** sin DNI, domicilios, teléfonos ni nombres.'
        );
      }
      blocks.push({
        type: 'error_notice',
        code: 'policy_blocked',
        title: 'Consulta protegida por política de privacidad',
        detail: notice,
        nextStep: 'Podés reformular pidiendo estadísticas agregadas o información operativa autorizada.',
      });
      return {
        text: textParts.join('\n\n'),
        blocks,
        providerId: this.id,
        modelName: 'sportpro-central-deterministic-v2',
        classification: privacy.classification,
        followUpSuggestions: Array.from(followUps).slice(0, 4),
        contextPatch,
      };
    }

    // 2. Read-only action preview (no automatic DB mutation)
    if (plan.wantsActionPreview) {
      const actionType = plan.actionType || 'create';
      const isDelete = actionType === 'delete';
      const previewBlock: AIActionPreviewBlock = {
        type: 'action_preview',
        actionId: `preview_${Date.now()}`,
        actionType,
        targetModule:
          actionType === 'planning'
            ? 'Entrenamientos / Planificaciones'
            : actionType === 'delete'
            ? 'Registro seleccionado'
            : 'Módulo institucional correspondiente',
        summary: `Vista previa en modo solo lectura para: "${privacy.scrubbedPrompt.slice(0, 140)}"`,
        changesPreview: [
          'SPORTPRO AI CENTRAL opera inicialmente en modo **solo lectura** para proteger la integridad de los datos.',
          'No se ejecutó ninguna creación, modificación ni eliminación en la base de datos.',
          isDelete
            ? 'Las eliminaciones críticas requerirán doble confirmación humana y auditoría antes de habilitarse.'
            : 'Para ejecutar este cambio ahora, realizalo directamente desde el módulo correspondiente en SportPro.',
        ],
        requiresHumanConfirmation: true,
        requiresDoubleConfirmation: isDelete,
        readOnlyEnforced: true,
        status: 'read_only_mode',
      };
      textParts.push(
        `🛡️ **Acción preparada en modo solo lectura.**\n\nPara resguardar los datos de **${caller.institutionName || 'SportPro'}**, no realicé modificaciones automáticas. Revisá el detalle de la vista previa o ejecutá el cambio desde el módulo correspondiente.`
      );
      blocks.push(previewBlock);
      followUps.add('¿Cómo funciona el módulo de Planificaciones?');
      followUps.add('Mostrame el resumen actual de la institución');
      return {
        text: textParts.join('\n\n'),
        blocks,
        providerId: this.id,
        modelName: 'sportpro-central-deterministic-v2',
        classification: privacy.classification,
        followUpSuggestions: Array.from(followUps),
        contextPatch,
      };
    }

    // 3. Permission denied check from any tool
    const denied = toolResults.filter((r) => r.status === 'permission_denied');
    if (denied.length > 0) {
      textParts.push(`⛔ **Acceso restringido.**\n\n${denied[0].summaryText}`);
      blocks.push({
        type: 'error_notice',
        code: 'permission_denied',
        title: 'Sin permisos para el alcance solicitado',
        detail: denied[0].summaryText,
        nextStep: 'Consultá datos dentro de tu institución autorizada o contactá al Superadministrador.',
      });
      blocks.push({ type: 'verifiable_source', meta: buildSourceMeta(toolResults, caller) });
      return {
        text: textParts.join('\n\n'),
        blocks,
        providerId: this.id,
        modelName: 'sportpro-central-deterministic-v2',
        classification: privacy.classification,
        followUpSuggestions: ['¿Cuántos usuarios tiene mi institución?', 'Resumen de mi institución'],
        contextPatch,
      };
    }

    // 4. Process tool results into coherent narrative + structured blocks
    const kpis: AIKpiItem[] = [];
    const tables: AITableBlock[] = [];
    const charts: AIChartBlock[] = [];
    const guidances: AIGuidanceBlock[] = [];

    for (const res of toolResults) {
      const d = res.data;

      if (res.toolName === 'consultarDocumentacionModulo') {
        const matches = Array.isArray(d.matches) ? (d.matches as Array<Record<string, unknown>>) : [];
        if (matches.length === 0) {
          textParts.push(describeSportProOverview());
          followUps.add('¿Cómo funciona el módulo de Planificaciones?');
          followUps.add('¿Cómo funciona VideoAnálisis PRO?');
        } else {
          const top = matches[0];
          textParts.push(
            `**${String(top.title)}** (${String(top.areaName)})\n\n${String(top.description)}\n\nSeguí los pasos indicados en la guía interactiva de abajo.`
          );
          for (const m of matches.slice(0, 2)) {
            guidances.push({
              type: 'guidance',
              moduleId: String(m.id),
              moduleTitle: String(m.title),
              areaName: String(m.areaName),
              steps: Array.isArray(m.howToSteps) ? (m.howToSteps as string[]) : [],
              indicators: Array.isArray(m.keyIndicators)
                ? (m.keyIndicators as Array<{ name: string; meaning: string }>)
                : undefined,
              implemented: Boolean(m.implemented),
              canNavigate: Boolean(m.canNavigate),
            });
          }
          followUps.add(`¿Qué datos reales tiene ${String(top.shortTitle || top.title)}?`);
          followUps.add('¿Qué módulos tiene SportPro?');
        }
        continue;
      }

      if (res.toolName === 'consultarInstituciones') {
        const rows = (d.instituciones as Array<Record<string, string | number>>) || [];
        const byType = (d.byType as Record<string, number>) || {};
        kpis.push({
          label: 'Instituciones reales',
          value: rows.length,
          sublabel: `${Number(d.registradasEsteMes || 0)} registrada(s) este mes`,
          tone: 'sky',
        });
        textParts.push(
          rows.length > 0
            ? `Hay **${rows.length} institución(es)** reales en tu alcance autorizado${caller.mode === 'global_superadmin' ? ' (Modo Global Superadmin)' : ''}. ${Number(d.registradasEsteMes || 0) > 0 ? `${Number(d.registradasEsteMes)} fue(ron) registrada(s) este mes.` : 'No hay nuevas altas registradas en el mes actual.'}`
            : `No se encontraron instituciones que coincidan con el filtro consultado (**0 registros**).`
        );
        if (rows.length > 0) {
          tables.push({
            type: 'table',
            title: 'Instituciones registradas (datos reales)',
            columns: [
              { key: 'nombre', label: 'Institución' },
              { key: 'codigo', label: 'Código' },
              { key: 'tipo', label: 'Tipo' },
              { key: 'plan', label: 'Plan' },
              { key: 'estado', label: 'Estado' },
              { key: 'usuarios', label: 'Usuarios', align: 'right' },
              { key: 'sedes', label: 'Sedes', align: 'right' },
            ],
            rows,
            footnote: 'Fuente verificada: registro real del servidor (.registration_data/institutions.json).',
          });
        }
        const typeChart = recordToChartData(byType);
        if (typeChart.length > 0 && (plan.wantsChart || typeChart.length > 1)) {
          charts.push({
            type: 'chart',
            title: 'Distribución de instituciones por tipo',
            chartType: typeChart.length > 1 ? 'pie' : 'bar',
            data: typeChart,
            series: [{ key: 'valor', label: 'Instituciones', color: CHART_PALETTE[0] }],
            unit: 'instituciones',
          });
        }
        followUps.add('¿Cuántos usuarios tiene cada institución?');
        followUps.add('¿Qué institución tiene más actividad?');
        continue;
      }

      if (res.toolName === 'consultarResumenInstitucional') {
        const inst = d.institucion as Record<string, unknown> | undefined;
        if (!inst) {
          textParts.push('No se encontró la institución solicitada dentro de tu alcance autorizado.');
        } else {
          const snap = d.snapshotResumen as Record<string, number> | null;
          const services = Array.isArray(inst.serviciosHabilitados) ? (inst.serviciosHabilitados as string[]) : [];
          kpis.push(
            { label: 'Usuarios servidor', value: Number(d.usuariosRegistrados || 0), sublabel: `${Number(d.usuariosAprobados || 0)} aprobados`, tone: 'emerald' },
            { label: 'Pendientes', value: Number(d.usuariosPendientes || 0), tone: Number(d.usuariosPendientes || 0) > 0 ? 'amber' : 'default' },
            { label: 'Asistencias QR', value: Number(d.asistenciasQr || 0), tone: 'sky' },
            { label: 'Sedes', value: Number(inst.sedes || 1), sublabel: String(inst.plan || ''), tone: 'violet' }
          );
          if (snap) {
            kpis.push(
              { label: 'Categorías', value: snap.categorias || 0, sublabel: `${snap.disciplinas || 0} disciplinas` },
              { label: 'Deportistas padrón', value: snap.deportistasPadron || 0 },
              { label: 'Entrenamientos', value: snap.entrenamientos || 0 },
              { label: 'Evaluaciones', value: snap.evaluaciones || 0 }
            );
          }
          textParts.push(
            `**${String(inst.nombre)}** (\`${String(inst.codigo)}\`) — ${String(inst.tipo)} · Plan **${String(inst.plan)}** · Estado: **${String(inst.estado)}**.\n` +
              `Servicios habilitados (${services.length}): ${services.length ? services.join(', ') : 'Sin servicios especificados'}. ` +
              `Protección de menores: **${inst.proteccionMenores ? 'Activa' : 'Estándar'}**.`
          );
          followUps.add('¿Cuántos deportistas hay por categoría?');
          followUps.add('¿Cuántos entrenamientos se registraron?');
          followUps.add('¿Cuántos usuarios hay por rol?');
        }
        continue;
      }

      if (res.toolName === 'consultarUsuarios') {
        const total = Number(d.totalCuentasServidor || 0);
        const aprob = Number(d.activosAprobados || 0);
        const pend = Number(d.pendientes || 0);
        const mes = Number(d.registradosEsteMes || 0);
        const padron = Number(d.totalPadronPersonasSnapshot || 0);
        kpis.push(
          { label: 'Cuentas servidor', value: total, sublabel: `${mes} este mes`, tone: 'sky' },
          { label: 'Aprobadas', value: aprob, tone: 'emerald' },
          { label: 'Pendientes', value: pend, tone: pend > 0 ? 'amber' : 'default' }
        );
        if (padron > 0) kpis.push({ label: 'Legajos padrón', value: padron, tone: 'violet' });

        textParts.push(
          total > 0 || padron > 0
            ? `Se registran **${total} cuenta(s)** en el servidor (**${aprob}** aprobadas, **${pend}** pendientes, **${mes}** alta(s) este mes)${padron > 0 ? ` y **${padron} legajo(s)** en el padrón institucional` : ''}.`
            : 'No se encontraron cuentas de usuario en el alcance consultado (**0 registros**).'
        );

        const byInst = (d.porInstitucion as Record<string, number>) || {};
        if (Object.keys(byInst).length > 1) {
          tables.push({
            type: 'table',
            title: 'Usuarios por institución',
            columns: [
              { key: 'institucion', label: 'Institución' },
              { key: 'cantidad', label: 'Cuentas', align: 'right' },
            ],
            rows: Object.entries(byInst).map(([institucion, cantidad]) => ({ institucion, cantidad })),
          });
        }
        followUps.add('Mostrame los usuarios separados por rol');
        followUps.add('¿Cuántos entrenadores hay registrados?');
        continue;
      }

      if (res.toolName === 'contarUsuariosPorRol') {
        const cuentasPorRol = (d.cuentasPorRol as Record<string, number>) || {};
        const padronPorPerfil = (d.padronPorPerfil as Record<string, number>) || {};
        const mergedEntries = Object.entries(cuentasPorRol);
        if (mergedEntries.length > 0) {
          textParts.push(
            `Distribución real de cuentas por rol: ${mergedEntries.map(([r, c]) => `**${r}**: ${c}`).join(' · ')}.`
          );
          tables.push({
            type: 'table',
            title: 'Usuarios por rol (servidor)',
            columns: [
              { key: 'rol', label: 'Rol' },
              { key: 'cantidad', label: 'Cantidad', align: 'right' },
            ],
            rows: mergedEntries.sort((a, b) => b[1] - a[1]).map(([rol, cantidad]) => ({ rol, cantidad })),
          });
          if (plan.wantsChart || mergedEntries.length >= 2) {
            charts.push({
              type: 'chart',
              title: 'Usuarios por rol',
              chartType: mergedEntries.length > 4 ? 'bar' : 'pie',
              data: recordToChartData(cuentasPorRol),
              series: [{ key: 'valor', label: 'Usuarios', color: CHART_PALETTE[1] }],
              unit: 'usuarios',
            });
          }
        }
        if (Object.keys(padronPorPerfil).length > 0) {
          tables.push({
            type: 'table',
            title: 'Padrón institucional por tipo de perfil (no-PII)',
            columns: [
              { key: 'perfil', label: 'Tipo de perfil' },
              { key: 'cantidad', label: 'Legajos', align: 'right' },
            ],
            rows: Object.entries(padronPorPerfil).map(([perfil, cantidad]) => ({ perfil, cantidad })),
          });
        }
        if (mergedEntries.length === 0 && Object.keys(padronPorPerfil).length === 0) {
          textParts.push('No hay usuarios ni legajos cargados para agrupar por rol (**0 registros**).');
        }
        continue;
      }

      if (res.toolName === 'consultarDeportistas') {
        const total = Number(d.totalDeportistas || 0);
        const byCat = (d.porCategoria as Record<string, number>) || {};
        const byDisc = (d.porDisciplina as Record<string, number>) || {};
        kpis.push({
          label: plan.extractedCategory ? `Deportistas (${plan.extractedCategory})` : 'Deportistas',
          value: total,
          sublabel: Number(d.menoresRegistradosAgregado || 0) > 0 ? `${Number(d.menoresRegistradosAgregado)} menores (agregado)` : undefined,
          tone: 'emerald',
        });
        textParts.push(res.summaryText);
        const catEntries = Object.entries(byCat);
        if (catEntries.length > 0) {
          tables.push({
            type: 'table',
            title: 'Deportistas por categoría (anonimizado)',
            columns: [
              { key: 'categoria', label: 'Categoría' },
              { key: 'deportistas', label: 'Deportistas', align: 'right' },
            ],
            rows: catEntries.sort((a, b) => b[1] - a[1]).map(([categoria, deportistas]) => ({ categoria, deportistas })),
          });
          charts.push({
            type: 'chart',
            title: 'Deportistas por categoría',
            chartType: 'bar',
            data: recordToChartData(byCat),
            series: [{ key: 'valor', label: 'Deportistas', color: CHART_PALETTE[2] }],
            unit: 'deportistas',
          });
        } else if (Object.keys(byDisc).length > 0) {
          charts.push({
            type: 'chart',
            title: 'Deportistas por disciplina',
            chartType: 'bar',
            data: recordToChartData(byDisc),
            series: [{ key: 'valor', label: 'Deportistas', color: CHART_PALETTE[2] }],
            unit: 'deportistas',
          });
        }
        followUps.add('¿Y entrenadores?');
        followUps.add('¿Y en Reserva?');
        followUps.add('Generame un gráfico de deportistas por categoría');
        continue;
      }

      if (res.toolName === 'consultarEntrenadores') {
        const total = Number(d.totalEntrenadoresYStaffTecnico || 0);
        kpis.push({
          label: 'Entrenadores / Profesores',
          value: total,
          sublabel: `${Number(d.profesoresEnServidor || 0)} profesor(es) en servidor`,
          tone: 'violet',
        });
        textParts.push(res.summaryText);
        const byRole = (d.porRol as Record<string, number>) || {};
        if (Object.keys(byRole).length > 0) {
          tables.push({
            type: 'table',
            title: 'Cuerpo técnico por rol',
            columns: [
              { key: 'rol', label: 'Rol técnico' },
              { key: 'cantidad', label: 'Cantidad', align: 'right' },
            ],
            rows: Object.entries(byRole).map(([rol, cantidad]) => ({ rol, cantidad })),
          });
        }
        followUps.add('¿Cuántos deportistas hay en la institución?');
        continue;
      }

      if (res.toolName === 'consultarDisciplinas') {
        const rows = (d.disciplinas as Array<Record<string, string | number>>) || [];
        kpis.push({ label: 'Disciplinas / servicios', value: rows.length, tone: 'sky' });
        textParts.push(res.summaryText);
        if (rows.length > 0) {
          tables.push({
            type: 'table',
            title: 'Disciplinas y servicios activos',
            columns: [
              { key: 'institucion', label: 'Institución' },
              { key: 'disciplina', label: 'Disciplina / Servicio' },
              { key: 'categorias', label: 'Categorías', align: 'right' },
              { key: 'estado', label: 'Estado' },
            ],
            rows,
          });
        }
        continue;
      }

      if (res.toolName === 'consultarCategorias') {
        const rows = (d.categorias as Array<Record<string, string | number>>) || [];
        kpis.push({ label: 'Categorías reales', value: rows.length, tone: 'sky' });
        if (rows.length > 0) {
          tables.push({
            type: 'table',
            title: 'Categorías registradas',
            columns: [
              { key: 'categoria', label: 'Categoría' },
              { key: 'disciplina', label: 'Disciplina' },
              { key: 'deportistas', label: 'Deportistas', align: 'right' },
              { key: 'grupos', label: 'Grupos', align: 'right' },
              { key: 'estado', label: 'Estado' },
            ],
            rows,
          });
        } else if (!textParts.length) {
          textParts.push(res.summaryText);
        }
        continue;
      }

      if (res.toolName === 'consultarEquipos') {
        const equipos = (d.equipos as Array<Record<string, string | number>>) || [];
        const byDisc = (d.porDisciplina as Record<string, number>) || {};
        kpis.push({ label: 'Equipos / grupos', value: equipos.length, tone: 'emerald' });
        textParts.push(res.summaryText);
        if (equipos.length > 0) {
          tables.push({
            type: 'table',
            title: 'Equipos y planteles por disciplina',
            columns: [
              { key: 'name', label: 'Equipo' },
              { key: 'disciplina', label: 'Disciplina' },
              { key: 'categoryName', label: 'Categoría' },
              { key: 'membersCount', label: 'Miembros', align: 'right' },
            ],
            rows: equipos.map((t) => ({
              name: t.name,
              disciplina: t.disciplineName,
              categoryName: t.categoryName,
              membersCount: t.membersCount,
            })),
          });
          if (Object.keys(byDisc).length > 0) {
            charts.push({
              type: 'chart',
              title: 'Equipos por disciplina',
              chartType: 'bar',
              data: recordToChartData(byDisc),
              series: [{ key: 'valor', label: 'Equipos', color: CHART_PALETTE[3] }],
            });
          }
        }
        continue;
      }

      if (res.toolName === 'consultarEntrenamientos') {
        kpis.push(
          { label: 'Sesiones', value: Number(d.sesionesEntrenamiento || 0), sublabel: `${Number(d.entrenamientosEsteMes || 0)} este mes`, tone: 'emerald' },
          { label: 'Planificaciones', value: Number(d.planificaciones || 0), tone: 'sky' },
          { label: 'Ejercicios', value: Number(d.ejerciciosBiblioteca || 0), tone: 'violet' },
          { label: 'Pizarras tácticas', value: Number(d.pizarrasTacticas || 0) }
        );
        textParts.push(res.summaryText);
        const byCat = (d.porCategoria as Record<string, number>) || {};
        if (Object.keys(byCat).length > 0) {
          charts.push({
            type: 'chart',
            title: 'Entrenamientos por categoría',
            chartType: 'bar',
            data: recordToChartData(byCat),
            series: [{ key: 'valor', label: 'Entrenamientos', color: CHART_PALETTE[0] }],
          });
        }
        followUps.add('¿Cuál categoría tiene más entrenamientos?');
        followUps.add('¿Cuántas evaluaciones físicas se registraron?');
        continue;
      }

      if (res.toolName === 'consultarEvaluaciones') {
        const total = Number(d.totalEvaluaciones || 0);
        kpis.push(
          { label: 'Evaluaciones físicas', value: total, tone: 'sky' },
          { label: 'Este mes', value: Number(d.evaluacionesEsteMes || 0), tone: 'emerald' },
          { label: 'Deportistas evaluados', value: Number(d.deportistasEvaluadosUnicos || 0) }
        );
        textParts.push(res.summaryText);
        const byMonth = (d.porMes as Record<string, number>) || {};
        const byType = (d.porTipo as Record<string, number>) || {};
        if (Object.keys(byMonth).length > 1) {
          charts.push({
            type: 'chart',
            title: 'Evolución mensual de evaluaciones',
            chartType: 'line',
            data: Object.entries(byMonth)
              .sort((a, b) => a[0].localeCompare(b[0]))
              .map(([name, valor]) => ({ name, valor })),
            series: [{ key: 'valor', label: 'Evaluaciones', color: CHART_PALETTE[1] }],
          });
        } else if (Object.keys(byType).length > 0) {
          charts.push({
            type: 'chart',
            title: 'Evaluaciones físicas por tipo',
            chartType: 'bar',
            data: recordToChartData(byType),
            series: [{ key: 'valor', label: 'Evaluaciones', color: CHART_PALETTE[1] }],
          });
        }
        continue;
      }

      if (res.toolName === 'consultarAsistencias') {
        kpis.push(
          { label: 'Asistencias QR', value: Number(d.totalRegistros || 0), tone: 'sky' },
          { label: 'Presentes', value: Number(d.presentes || 0), tone: 'emerald' },
          { label: 'Tardanzas', value: Number(d.tardanzas || 0), tone: 'amber' }
        );
        textParts.push(res.summaryText);
        const byDisc = (d.porDisciplina as Record<string, number>) || {};
        if (Object.keys(byDisc).length > 0) {
          charts.push({
            type: 'chart',
            title: 'Asistencias por disciplina',
            chartType: 'bar',
            data: recordToChartData(byDisc),
            series: [{ key: 'valor', label: 'Registros', color: CHART_PALETTE[2] }],
          });
        }
        continue;
      }

      if (res.toolName === 'consultarInstalaciones') {
        kpis.push({ label: 'Instalaciones / espacios', value: Number(d.totalEspacios || 0), tone: 'sky' });
        textParts.push(res.summaryText);
        continue;
      }

      if (res.toolName === 'consultarReservas') {
        kpis.push(
          { label: 'Reservas totales', value: Number(d.totalReservas || 0), tone: 'sky' },
          { label: 'Activas', value: Number(d.activas || 0), tone: 'emerald' }
        );
        textParts.push(res.summaryText);
        continue;
      }

      if (res.toolName === 'consultarResumenFinanciero') {
        kpis.push(
          { label: 'Movimientos', value: Number(d.movimientos || 0), tone: 'sky' },
          { label: 'Ingresos', value: `${String(d.moneda || 'ARS$')} ${Number(d.ingresosArs || 0).toLocaleString('es-AR')}`, tone: 'emerald' },
          { label: 'Egresos', value: `${String(d.moneda || 'ARS$')} ${Number(d.egresosArs || 0).toLocaleString('es-AR')}`, tone: 'rose' },
          { label: 'Cuotas pendientes', value: Number(d.cuotasPendientes || 0), tone: Number(d.cuotasPendientes || 0) > 0 ? 'amber' : 'default' }
        );
        textParts.push(res.summaryText);
        continue;
      }

      if (res.toolName === 'consultarEstadisticas') {
        kpis.push(
          { label: 'Instituciones', value: Number(d.instituciones || 0), tone: 'sky' },
          { label: 'Cuentas servidor', value: Number(d.usuariosServidor || 0), tone: 'emerald' },
          { label: 'Asistencias QR', value: Number(d.asistenciasQr || 0), tone: 'amber' },
          { label: 'Módulos reales', value: Number(d.modulosPlataforma || 0), sublabel: `${Number(d.funcionesCatalogadas || 0)} funciones`, tone: 'violet' }
        );
        textParts.push(res.summaryText);
        continue;
      }

      if (res.toolName === 'consultarActividadInstitucional') {
        const ranking = (d.ranking as Array<Record<string, string | number>>) || [];
        textParts.push(res.summaryText);
        if (ranking.length > 0) {
          tables.push({
            type: 'table',
            title: 'Ranking de actividad institucional',
            columns: [
              { key: 'institucion', label: 'Institución' },
              { key: 'usuarios', label: 'Usuarios', align: 'right' },
              { key: 'asistencias', label: 'Asistencias', align: 'right' },
              { key: 'mensajesChat', label: 'Chat', align: 'right' },
              { key: 'publicaciones', label: 'Feed', align: 'right' },
              { key: 'puntajeActividad', label: 'Índice', align: 'right' },
            ],
            rows: ranking,
          });
          charts.push({
            type: 'chart',
            title: 'Índice de actividad por institución',
            chartType: 'bar',
            data: ranking.slice(0, 8).map((r) => ({
              name: String(r.institucion),
              valor: Number(r.puntajeActividad || 0),
            })),
            series: [{ key: 'valor', label: 'Índice', color: CHART_PALETTE[0] }],
          });
        }
        continue;
      }

      if (res.toolName === 'consultarModulosHabilitados') {
        const mods = (d.modulosCoincidentes as Array<Record<string, string | number | boolean>>) || [];
        textParts.push(res.summaryText);
        if (mods.length > 0) {
          tables.push({
            type: 'table',
            title: 'Módulos reales de SportPro',
            columns: [
              { key: 'titulo', label: 'Módulo' },
              { key: 'area', label: 'Área' },
              { key: 'funciones', label: 'Funciones', align: 'right' },
              { key: 'rolesPermitidos', label: 'Roles', align: 'right' },
            ],
            rows: mods.map((m) => ({
              titulo: String(m.titulo),
              area: String(m.area),
              funciones: Number(m.funciones || 0),
              rolesPermitidos: Number(m.rolesPermitidos || 0),
            })),
            footnote: String(d.notaTransparencia || ''),
          });
        }
        continue;
      }

      if (res.toolName === 'cruzarInformacion') {
        const catCross = (d.categoriasDeportistasEntrenamientos as Array<Record<string, string | number>>) || [];
        const instCross = (d.institucionesUsuarios as Array<Record<string, string | number>>) || [];
        const teamCross = (d.equiposDisciplinaEntrenamientos as Array<Record<string, string | number>>) || [];
        textParts.push(res.summaryText);
        if (catCross.length > 0) {
          tables.push({
            type: 'table',
            title: 'Cruce: Categorías × Deportistas × Entrenamientos × Evaluaciones',
            columns: [
              { key: 'categoria', label: 'Categoría' },
              { key: 'deportistas', label: 'Deportistas', align: 'right' },
              { key: 'entrenamientos', label: 'Entrenamientos', align: 'right' },
              { key: 'evaluaciones', label: 'Evaluaciones', align: 'right' },
            ],
            rows: catCross,
          });
          charts.push({
            type: 'chart',
            title: 'Comparativa por categoría',
            chartType: 'comparison',
            data: catCross.slice(0, 8).map((r) => ({
              name: String(r.categoria),
              deportistas: Number(r.deportistas || 0),
              entrenamientos: Number(r.entrenamientos || 0),
              evaluaciones: Number(r.evaluaciones || 0),
            })),
            series: [
              { key: 'deportistas', label: 'Deportistas', color: CHART_PALETTE[2] },
              { key: 'entrenamientos', label: 'Entrenamientos', color: CHART_PALETTE[0] },
              { key: 'evaluaciones', label: 'Evaluaciones', color: CHART_PALETTE[1] },
            ],
          });
        } else if (teamCross.length > 0) {
          tables.push({
            type: 'table',
            title: 'Cruce: Equipos × Disciplina × Entrenamientos',
            columns: [
              { key: 'equipo', label: 'Equipo' },
              { key: 'disciplina', label: 'Disciplina' },
              { key: 'miembros', label: 'Miembros', align: 'right' },
              { key: 'entrenamientos', label: 'Entrenamientos', align: 'right' },
            ],
            rows: teamCross,
          });
        } else if (instCross.length > 0) {
          tables.push({
            type: 'table',
            title: 'Cruce: Instituciones × Usuarios × Asistencias × Disciplinas',
            columns: [
              { key: 'institucion', label: 'Institución' },
              { key: 'tipo', label: 'Tipo' },
              { key: 'usuarios', label: 'Usuarios', align: 'right' },
              { key: 'aprobados', label: 'Aprobados', align: 'right' },
              { key: 'asistencias', label: 'Asistencias', align: 'right' },
              { key: 'disciplinas', label: 'Disciplinas', align: 'right' },
            ],
            rows: instCross,
          });
        }
        continue;
      }
    }

    // Deduplicate KPIs by label
    const seenKpi = new Set<string>();
    const uniqueKpis = kpis.filter((k) => {
      if (seenKpi.has(k.label)) return false;
      seenKpi.add(k.label);
      return true;
    });

    if (uniqueKpis.length > 0) {
      blocks.push({ type: 'kpi_grid', items: uniqueKpis.slice(0, 8) });
    }
    blocks.push(...charts);
    blocks.push(...tables);
    blocks.push(...guidances);

    if (toolResults.length > 0) {
      blocks.push({ type: 'verifiable_source', meta: buildSourceMeta(toolResults, caller) });
    }

    if (textParts.length === 0) {
      textParts.push(
        'No se registraron datos para esa consulta en este momento. Verificá que el módulo correspondiente tenga registros cargados en tu institución.'
      );
    }

    if (followUps.size === 0) {
      followUps.add('Resumen de mi institución');
      followUps.add('¿Cuántos usuarios hay por rol?');
      followUps.add('¿Cómo funciona el módulo de Planificaciones?');
    }

    return {
      text: Array.from(new Set(textParts)).join('\n\n'),
      blocks,
      providerId: this.id,
      modelName: 'sportpro-central-deterministic-v2',
      classification: privacy.classification,
      followUpSuggestions: Array.from(followUps).slice(0, 4),
      contextPatch,
    };
  }

  public async sendMessage(req: AIProviderRequest): Promise<AIProviderResponse> {
    return this.generateResponse(req);
  }

  public async streamMessage(
    req: AIProviderRequest,
    onEvent: (event: AIStreamEvent) => void,
    signal?: AbortSignal
  ): Promise<AIProviderResponse> {
    const res = await this.generateResponse(req);
    const words = res.text.split(/(\s+)/);
    let emitted = '';
    const chunkSize = 4;
    for (let i = 0; i < words.length; i += chunkSize) {
      if (signal?.aborted) {
        return { ...res, text: emitted.trim() || res.text, truncated: true };
      }
      const chunk = words.slice(i, i + chunkSize).join('');
      emitted += chunk;
      onEvent({ type: 'delta', data: chunk });
      await new Promise((r) => setTimeout(r, 12));
    }
    if (res.blocks.length > 0) {
      onEvent({ type: 'blocks', data: res.blocks });
    }
    return res;
  }
}
