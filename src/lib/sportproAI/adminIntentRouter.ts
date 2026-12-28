import type { SportProAIConversation } from './types.ts';
import type { AIExerciseFormat } from './adminActionTypes.ts';
import {
  canUseAIAdminMode,
  executePendingAdminAction,
  parseDateToISO,
  toolAuditPlatformHealth,
  toolCreateCategory,
  toolCreateExercises,
  toolCreateUser,
  toolDetectDuplicateUsers,
  toolDuplicateExercise,
  toolGenerateAdminReport,
  toolPrepareDeleteExercise,
  toolPrepareDeleteUser,
  toolPrepareUpdateUser,
  toolReviewIncompleteExercises,
  toolSearchUsers,
  toolUpdateExerciseDirectOrConfirm,
  type AdminToolDeps,
  type AdminToolOutcome,
  type AdminUserMutationPatch,
} from './adminTools.ts';

/* ============================================================================
 * SPORTPRO AI CENTRAL — Enrutador Inteligente de Modo Administrador
 * - Interpreta instrucciones en lenguaje natural en español y maneja flujos
 *   multi-turno (ej.: buscar -> cambiar fecha -> ingresar valor -> confirmar).
 * - Solo se ejecuta cuando aiMode === 'admin'. Jamás altera Modo Asistente.
 * - Si la instrucción es una consulta analítica normal, devuelve `null` para
 *   que el orquestador original responda con sus 20 herramientas existentes.
 * ============================================================================ */

function normText(s: string): string {
  return (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function detectExerciseFormat(norm: string): AIExerciseFormat {
  if (/(opcion multiple|multiple choice|seleccion multiple|alternativas)/.test(norm)) return 'multiple_choice';
  if (/(verdadero o falso|verdadero\/falso|\bv\/f\b|v o f)/.test(norm)) return 'verdadero_falso';
  if (/(completar espacios|completar la frase|llenar espacios|completar)/.test(norm)) return 'completar';
  if (/(relacionar|unir con flechas|emparejar|asociar)/.test(norm)) return 'relacionar';
  if (/(desarrollo|pregunta abierta|respuesta abierta|redaccion)/.test(norm)) return 'desarrollo';
  return 'practico';
}

function extractEmail(raw: string): string | undefined {
  const m = raw.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/);
  return m ? m[0].trim().toLowerCase() : undefined;
}

function extractDni(raw: string): string | undefined {
  const labeled = raw.match(/(?:dni|doc|documento)\s*[:#]?\s*([0-9.\s]{6,12})/i);
  if (labeled) {
    const digits = labeled[1].replace(/\D/g, '');
    if (digits.length >= 6 && digits.length <= 10) return digits;
  }
  const bare = raw.match(/\b(\d{7,9})\b/);
  if (bare) return bare[1];
  return undefined;
}

function extractPhone(raw: string): string | undefined {
  const labeled = raw.match(/(?:tel[eé]fono|cel|celular|whatsapp)\s*[:#]?\s*([+\d\s\-()]{7,20})/i);
  if (labeled) return labeled[1].trim();
  return undefined;
}

function extractDate(raw: string): string | undefined {
  const dmy = raw.match(/\b(\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{4})\b/);
  if (dmy) return parseDateToISO(dmy[1]) || undefined;
  const iso = raw.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  if (iso) return parseDateToISO(iso[1]) || undefined;
  return undefined;
}

function detectRequestedUserField(norm: string): {
  field: keyof AdminUserMutationPatch;
  label: string;
} | null {
  if (/(fecha de nacimiento|nacimiento|cumplea[nñ]os|\bdob\b)/.test(norm)) {
    return { field: 'birthDateISO', label: 'fecha de nacimiento' };
  }
  if (/(\bdni\b|documento)/.test(norm)) {
    return { field: 'dni', label: 'DNI' };
  }
  if (/(correo|email|e-mail|mail)/.test(norm)) {
    return { field: 'email', label: 'correo electrónico' };
  }
  if (/(telefono|celular|whatsapp|\btel\b)/.test(norm)) {
    return { field: 'phone', label: 'teléfono' };
  }
  if (/(domicilio|direccion)/.test(norm)) {
    return { field: 'address', label: 'domicilio' };
  }
  if (/(categoria|division)/.test(norm)) {
    return { field: 'category', label: 'categoría' };
  }
  if (/(apellido)/.test(norm)) {
    return { field: 'lastName', label: 'apellido' };
  }
  if (/(nombre)/.test(norm)) {
    return { field: 'fullName', label: 'nombre completo' };
  }
  if (/(rol|tipo de usuario|perfil)/.test(norm)) {
    return { field: 'role', label: 'rol / tipo de usuario' };
  }
  return null;
}

export interface AdminRouteContextPatch {
  lastAdminTargetUserId?: string;
  pendingAdminFollowUp?: {
    kind: 'await_field_value' | 'await_user_selection' | 'await_create_user_field';
    userId?: string;
    field?: keyof AdminUserMutationPatch;
    fieldLabel?: string;
  } | null;
}

export interface AdminRouteResult {
  handled: boolean;
  outcome?: AdminToolOutcome;
  contextPatch?: AdminRouteContextPatch;
}

export function routeAdminIntent(params: {
  rawPrompt: string;
  conversation: SportProAIConversation;
  deps: AdminToolDeps;
  selectedUserId?: string;
}): AdminRouteResult {
  const { rawPrompt, conversation, deps, selectedUserId } = params;
  const raw = rawPrompt.trim();
  const norm = normText(raw);

  const mem = (conversation.contextMemory || {}) as unknown as AdminRouteContextPatch;
  const activeTargetUserId = selectedUserId || mem.lastAdminTargetUserId;

  // Hard RBAC check on entry to Admin Mode
  if (!canUseAIAdminMode(deps.caller)) {
    return {
      handled: true,
      outcome: {
        ok: false,
        toolName: 'admin_access_guard',
        text: 'Tu rol actual no tiene permisos para usar **Modo Administrador**. Todas las consultas de solo lectura continúan disponibles en **Modo Asistente**.',
        blocks: [
          {
            type: 'error_notice',
            code: 'permission_denied',
            title: 'Acceso administrativo restringido',
            detail: `El rol "${String(deps.caller.role)}" no puede ejecutar operaciones administrativas.`,
          },
        ],
      },
    };
  }

  // 1. Check verbal confirmation ("sí", "confirmar", "cancelar", "no") for an active pending action
  const latestPending = deps.store.getLatestPendingForOwner(
    deps.caller.uid,
    deps.caller.institutionId !== 'global' ? deps.caller.institutionId : undefined
  );
  if (latestPending && latestPending.kind === 'confirm') {
    if (/^(si|sii|sip|confirmo|confirmar|confirmado|dale|ok|aceptar|adelante|hazlo|hacelo|ejecutar|aprobado|aprobar)[.!]?$/.test(norm)) {
      return {
        handled: true,
        outcome: executePendingAdminAction(deps, latestPending.actionId, true),
        contextPatch: { pendingAdminFollowUp: null },
      };
    }
    if (/^(no|cancelar|cancelalo|cancela|anular|detener|abortar|descartar)[.!]?$/.test(norm)) {
      return {
        handled: true,
        outcome: executePendingAdminAction(deps, latestPending.actionId, false),
        contextPatch: { pendingAdminFollowUp: null },
      };
    }
  }

  // 2. Check multi-turn follow-up when waiting for a specific field value (e.g. "15/08/2001")
  if (mem.pendingAdminFollowUp?.kind === 'await_field_value' && mem.pendingAdminFollowUp.userId && mem.pendingAdminFollowUp.field) {
    // Allow cancelling the follow-up naturally
    if (/^(cancelar|olvida|deja|salir|no)$/.test(norm)) {
      return {
        handled: true,
        outcome: {
          ok: true,
          toolName: 'admin_followup_cancel',
          text: 'Operación cancelada. No se modificó ningún dato.',
          blocks: [],
        },
        contextPatch: { pendingAdminFollowUp: null },
      };
    }
    const { userId, field } = mem.pendingAdminFollowUp;
    const patch: AdminUserMutationPatch = {};
    if (field === 'birthDateISO') {
      const parsed = extractDate(raw) || raw;
      patch.birthDateISO = parsed;
    } else if (field === 'email') {
      patch.email = extractEmail(raw) || raw.trim();
    } else if (field === 'dni') {
      patch.dni = raw.replace(/\D/g, '');
    } else if (field === 'phone') {
      patch.phone = raw.trim();
    } else if (field === 'category') {
      patch.category = raw.trim();
    } else if (field === 'address') {
      patch.address = raw.trim();
    } else if (field === 'fullName') {
      patch.fullName = raw.trim();
    } else if (field === 'lastName') {
      patch.lastName = raw.trim();
    } else if (field === 'role') {
      patch.role = raw.trim();
    }
    const outcome = toolPrepareUpdateUser(deps, userId, patch);
    return {
      handled: true,
      outcome,
      contextPatch: {
        lastAdminTargetUserId: userId,
        pendingAdminFollowUp: outcome.ok ? null : mem.pendingAdminFollowUp,
      },
    };
  }

  // 3. Proactive platform health audit
  if (/(audita|auditoria|revisa la plataforma|salud de la plataforma|diagnostico|errores en la base|datos incompletos|detecta problemas|registros incompletos|calidad de datos)/.test(norm)) {
    return {
      handled: true,
      outcome: toolAuditPlatformHealth(deps),
    };
  }

  // 4. Duplicate users detection
  if (/(duplicad|repetid).*(usuario|persona|dni|correo|email|cuenta)|(busca|detecta|revisa|hay).*(duplicad)/.test(norm)) {
    return {
      handled: true,
      outcome: toolDetectDuplicateUsers(deps),
    };
  }

  // 5. Administrative report
  if (/(genera|dame|hace|crear|exporta).*(informe|reporte).*(administrativo|ejecutivo|general|ia|plataforma|gestion)/.test(norm)) {
    return {
      handled: true,
      outcome: toolGenerateAdminReport(deps),
    };
  }

  // 6. Incomplete exercises review
  if (/(revisa|busca|detecta|lista|mostra).*(ejercicio).*(incomplet|sin categoria|sin descripcion|sin pasos|faltan datos)/.test(norm)) {
    return {
      handled: true,
      outcome: toolReviewIncompleteExercises(deps),
    };
  }

  // 7. Create exercises (single or batch, practical or quiz/evaluativo)
  if (/(crea|creame|genera|generame|agrega|agregame|carga|cargame|arma|armame|elabora|elaborame).*(ejercicio|ejercicios|pregunta|preguntas|cuestionario|evaluacion)/.test(norm)) {
    const countMatch = norm.match(/\b(\d{1,2})\b\s*(?:ejercicio|ejercicios|pregunta|preguntas|items?|reactivos?)/);
    const count = countMatch ? Number(countMatch[1]) : 1;
    const format = detectExerciseFormat(norm);

    let discipline = 'Preparación Física';
    if (/f[uú]tbol/.test(norm)) discipline = 'Fútbol';
    else if (/b[aá]squet|basketball/.test(norm)) discipline = 'Básquet';
    else if (/v[oó]ley/.test(norm)) discipline = 'Vóley';
    else if (/rugby/.test(norm)) discipline = 'Rugby';
    else if (/hockey/.test(norm)) discipline = 'Hockey';
    else if (/tenis/.test(norm)) discipline = 'Tenis';
    else if (/nataci[oó]n/.test(norm)) discipline = 'Natación';
    else if (/nutrici[oó]n/.test(norm)) discipline = 'Nutrición Deportiva';
    else if (/fuerza|musculaci|tren inferior|tren superior|gimnasio/.test(norm)) discipline = 'Fuerza y Gimnasio';

    const catMatch = raw.match(/\b(sub[-\s]?\d{1,2}|primera|reserva|infantil|juvenil|femenino|masculino|libre|inicial|intermedio|avanzado)\b/i);
    const category = catMatch ? catMatch[1] : 'General';

    const topicMatch = raw.match(/(?:sobre|de|tema)\s+([A-Za-zÁÉÍÓÚáéíóúñÑ0-9\s\-]{3,45})/i);
    const topic = topicMatch
      ? topicMatch[1].replace(/\s+(para|en|categoria|con|de tipo).*$/i, '').trim()
      : discipline;

    return {
      handled: true,
      outcome: toolCreateExercises(deps, { count, discipline, category, topic, format }),
    };
  }

  // 8. Duplicate exercise
  if (/(duplica|clona|copia).*(ejercicio)/.test(norm)) {
    const quoted = raw.match(/["“](.+?)["”]/);
    const after = raw.match(/ejercicio\s+(.+)$/i);
    const target = (quoted?.[1] || after?.[1] || '').trim();
    if (!target) {
      return {
        handled: true,
        outcome: {
          ok: false,
          toolName: 'admin_duplicate_exercise',
          text: 'Indicá el nombre o código del ejercicio que querés duplicar. Ejemplo: `Duplicá el ejercicio "Sentadilla Copa"`.',
          blocks: [],
        },
      };
    }
    return { handled: true, outcome: toolDuplicateExercise(deps, target) };
  }

  // 9. Delete exercise
  if (/(elimina|borra|quita).*(ejercicio)/.test(norm)) {
    const quoted = raw.match(/["“](.+?)["”]/);
    const after = raw.match(/ejercicio\s+(.+)$/i);
    const target = (quoted?.[1] || after?.[1] || '').trim();
    if (!target) {
      return {
        handled: true,
        outcome: {
          ok: false,
          toolName: 'admin_delete_exercise',
          text: 'Indicá el nombre o código del ejercicio que querés eliminar.',
          blocks: [],
        },
      };
    }
    return { handled: true, outcome: toolPrepareDeleteExercise(deps, target) };
  }

  // 10. Publish / archive / update exercise
  if (/(publica|archiva|despublica|modifica|actualiza|cambia).*(ejercicio)/.test(norm)) {
    const quoted = raw.match(/["“](.+?)["”]/);
    const target = (quoted?.[1] || '').trim();
    if (target) {
      const status = /publica/.test(norm)
        ? 'publicado'
        : /archiva|despublica/.test(norm)
        ? 'archivado'
        : undefined;
      if (status) {
        return { handled: true, outcome: toolUpdateExerciseDirectOrConfirm(deps, target, { status }) };
      }
    }
  }

  // 11. Create category
  if (/(crea|creame|agrega|agregame|nueva).*(categoria|division)/.test(norm)) {
    const quoted = raw.match(/["“](.+?)["”]/);
    const named = raw.match(/(?:categor[ií]a|divisi[oó]n)\s+(?:llamada\s+)?([A-Za-zÁÉÍÓÚáéíóúñÑ0-9\- ]{2,40})/i);
    const rawName = (quoted?.[1] || named?.[1] || '').replace(/\s+(en|para|de)\s+.*$/i, '').trim();
    const discMatch = raw.match(/\ben\s+([A-Za-zÁÉÍÓÚáéíóúñÑ\s]{3,25})$/i);
    return {
      handled: true,
      outcome: toolCreateCategory(deps, {
        name: rawName,
        discipline: discMatch?.[1]?.trim() || 'General',
      }),
    };
  }

  // 12. Create user (opens missing-field form if incomplete — NEVER invents data)
  if (/(crea|creame|registra|registrame|alta de|agrega|agregame|carga|cargame).*(usuario|alumno|atleta|deportista|socio|jugador|entrenador|persona)/.test(norm)) {
    const dni = extractDni(raw);
    const email = extractEmail(raw);
    const phone = extractPhone(raw);
    const birthDateISO = extractDate(raw);
    const nameMatch = raw.match(/(?:llamad[oa]|nombre|usuario)\s+([A-Za-zÁÉÍÓÚáéíóúñÑ]+(?:\s+[A-Za-zÁÉÍÓÚáéíóúñÑ]+){0,3})/i);
    const fullName = nameMatch ? nameMatch[1].replace(/\s+(dni|con|correo|email|tel|nac).*$/i, '').trim() : '';
    const parts = fullName.split(/\s+/).filter(Boolean);
    const role =
      /entrenador|dt/.test(norm)
        ? 'Entrenador / DT'
        : /preparador|pf/.test(norm)
        ? 'Preparador Físico'
        : /profesor|profe/.test(norm)
        ? 'Profesor'
        : /admin/.test(norm)
        ? 'Administrador'
        : 'Deportista / Atleta';

    return {
      handled: true,
      outcome: toolCreateUser(deps, {
        dni,
        email,
        phone,
        birthDateISO,
        firstName: parts[0] || '',
        lastName: parts.slice(1).join(' ') || '',
        fullName,
        role,
      }),
    };
  }

  // 13. Delete user (always requires explicit confirmation)
  if (/(elimina|eliminalo|borra|borralo|da de baja definitiva).*(usuario|persona|alumno|deportista|este)?/.test(norm)) {
    const dni = extractDni(raw);
    const email = extractEmail(raw);
    if (dni || email) {
      const matches = deps.mutationAdapter.findUsers({
        dni,
        email,
        institutionId: deps.caller.isSuperadmin ? undefined : deps.caller.institutionId,
        isSuperadmin: deps.caller.isSuperadmin,
      });
      if (matches.length === 1) {
        return {
          handled: true,
          outcome: toolPrepareDeleteUser(deps, matches[0].id),
          contextPatch: { lastAdminTargetUserId: matches[0].id },
        };
      }
      return {
        handled: true,
        outcome: toolSearchUsers(deps, { dni, email }),
      };
    }
    if (activeTargetUserId) {
      return {
        handled: true,
        outcome: toolPrepareDeleteUser(deps, activeTargetUserId),
        contextPatch: { lastAdminTargetUserId: activeTargetUserId },
      };
    }
    return {
      handled: true,
      outcome: {
        ok: false,
        toolName: 'admin_delete_user',
        text: 'Primero buscá o indicá el DNI / correo electrónico del usuario que querés eliminar.',
        blocks: [],
      },
    };
  }

  // 14. Activate / deactivate user
  if (/(desactiva|desactivalo|suspende|suspendelo|inactiva|inhabilita|activa|activalo|habilita|aproba|aprobalo|rechaza)/.test(norm)) {
    const targetStatus: AdminUserMutationPatch['status'] =
      /(desactiva|suspende|inactiva|inhabilita)/.test(norm)
        ? 'Inactivo'
        : /rechaza/.test(norm)
        ? 'Rechazado'
        : 'Aprobado';
    const dni = extractDni(raw);
    const email = extractEmail(raw);
    let userId = activeTargetUserId;
    if (dni || email) {
      const matches = deps.mutationAdapter.findUsers({
        dni,
        email,
        institutionId: deps.caller.isSuperadmin ? undefined : deps.caller.institutionId,
        isSuperadmin: deps.caller.isSuperadmin,
      });
      if (matches.length !== 1) {
        return { handled: true, outcome: toolSearchUsers(deps, { dni, email }) };
      }
      userId = matches[0].id;
    }
    if (!userId) {
      return {
        handled: true,
        outcome: {
          ok: false,
          toolName: 'admin_toggle_user_status',
          text: 'Primero indicame qué usuario querés activar o desactivar (por DNI, correo o buscándolo).',
          blocks: [],
        },
      };
    }
    return {
      handled: true,
      outcome: toolPrepareUpdateUser(deps, userId, { status: targetStatus }, 'admin_toggle_user_status'),
      contextPatch: { lastAdminTargetUserId: userId },
    };
  }

  // 15. Modify user field (handles both single-shot and conversational multi-turn!)
  if (/(cambia|cambiale|modifica|modificale|actualiza|actualizale|edita|editale|corregi)/.test(norm)) {
    const reqField = detectRequestedUserField(norm);
    if (reqField) {
      const dniInline = extractDni(raw);
      let userId = activeTargetUserId;

      // If prompt targets someone new by name/DNI when modifying, try finding them
      if (!userId && dniInline && reqField.field !== 'dni') {
        const matches = deps.mutationAdapter.findUsers({
          dni: dniInline,
          institutionId: deps.caller.isSuperadmin ? undefined : deps.caller.institutionId,
          isSuperadmin: deps.caller.isSuperadmin,
        });
        if (matches.length === 1) userId = matches[0].id;
      }

      if (!userId) {
        return {
          handled: true,
          outcome: {
            ok: false,
            toolName: 'admin_update_user',
            text: `¿A qué usuario le querés cambiar **${reqField.label}**? Buscalo primero por DNI, nombre o correo electrónico.`,
            blocks: [],
          },
        };
      }

      // Check if the new value is already included in the same message
      let newVal: string | undefined;
      if (reqField.field === 'birthDateISO') newVal = extractDate(raw);
      else if (reqField.field === 'email') newVal = extractEmail(raw);
      else if (reqField.field === 'phone') newVal = extractPhone(raw);
      else if (reqField.field === 'dni') {
        const m = raw.match(/(?:a|por|nuevo)\s+(\d{6,10})/i);
        newVal = m ? m[1] : undefined;
      } else {
        const m = raw.match(/(?:a|por)\s+["“]?([^"”\n]{2,60})["”]?$/i);
        newVal = m ? m[1].trim() : undefined;
      }

      if (newVal) {
        const patch: AdminUserMutationPatch = { [reqField.field]: newVal };
        return {
          handled: true,
          outcome: toolPrepareUpdateUser(deps, userId, patch),
          contextPatch: { lastAdminTargetUserId: userId, pendingAdminFollowUp: null },
        };
      }

      return {
        handled: true,
        outcome: {
          ok: true,
          toolName: 'admin_update_user',
          targetUserId: userId,
          text: `¿Cuál es el nuevo valor para **${reqField.label}**?${reqField.field === 'birthDateISO' ? ' (Ejemplo: `15/08/2001`)' : ''}`,
          blocks: [],
        },
        contextPatch: {
          lastAdminTargetUserId: userId,
          pendingAdminFollowUp: {
            kind: 'await_field_value',
            userId,
            field: reqField.field,
            fieldLabel: reqField.label,
          },
        },
      };
    }
  }

  // 16. Search user by DNI, email, ID, or name
  if (/(busca|buscame|encontra|localiza|consulta|mostrame|ficha de|quien es|ver usuario|datos de)/.test(norm) &&
      /(usuario|persona|alumno|deportista|atleta|jugador|entrenador|dni|correo|email|por id|a )/.test(norm)) {
    const dni = extractDni(raw);
    const email = extractEmail(raw);
    if (dni || email) {
      const outcome = toolSearchUsers(deps, { dni, email });
      return {
        handled: true,
        outcome,
        contextPatch: outcome.targetUserId ? { lastAdminTargetUserId: outcome.targetUserId } : undefined,
      };
    }
    const nameMatch = raw.match(/(?:busca(?:me)?|encontr[aá]|localiz[aá]|ficha de|datos de|ver usuario|quien es)\s+(?:al?\s+|el\s+|la\s+)?(?:usuario\s+)?([A-Za-zÁÉÍÓÚáéíóúñÑ0-9\- ]{2,50})/i);
    const query = (nameMatch?.[1] || '')
      .replace(/\s+(por dni|por nombre|por correo|por email|por id).*$/i, '')
      .trim();
    if (query) {
      const outcome = toolSearchUsers(deps, { query });
      return {
        handled: true,
        outcome,
        contextPatch: outcome.targetUserId ? { lastAdminTargetUserId: outcome.targetUserId } : undefined,
      };
    }
  }

  // Bare DNI search in Admin mode (e.g. "30123456")
  if (/^\d{7,9}$/.test(norm)) {
    const outcome = toolSearchUsers(deps, { dni: norm });
    return {
      handled: true,
      outcome,
      contextPatch: outcome.targetUserId ? { lastAdminTargetUserId: outcome.targetUserId } : undefined,
    };
  }

  // Otherwise fall through to existing SPORTPRO AI CENTRAL orchestrator & 20 read tools!
  return { handled: false };
}
