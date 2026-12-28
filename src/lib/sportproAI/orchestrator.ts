import crypto from 'crypto';
import type {
  AIAdminConfig,
  AIAdminOverview,
  AICallerContext,
  AIProvider,
  AIProviderId,
  AIResponseStatus,
  AIStreamEvent,
  AIToolExecutionResult,
  AIToolInvocationSummary,
  AIUserQuotaSnapshot,
  InstitutionalContextSnapshot,
  SportProAIConversation,
  SportProAIMessage,
} from './types.ts';
import {
  inspectAndClassifyPrompt,
  isExternalGeminiAllowedForSportPro,
  isGeminiAllowedForCaller,
  sanitizePayloadDeep,
} from './privacyGuard.ts';
import { getPlatformKnowledge } from './platformKnowledgeBase.ts';
import {
  AI_TOOL_DESCRIPTORS,
  executeAITool,
  type ServerDataAccessAdapter,
} from './queryLayer.ts';
import { SportProAIStore } from './usageStore.ts';
import {
  LocalDeterministicProvider,
  planToolsForPrompt,
} from './providers/localDeterministicProvider.ts';
import { GeminiProviderAdapter } from './providers/geminiProviderAdapter.ts';
import { OllamaProviderAdapter } from './providers/ollamaProviderAdapter.ts';
import type { AIAdminMode } from './adminActionTypes.ts';
import { AIAdminActionStore } from './adminActionStore.ts';
import {
  AI_ADMIN_TOOL_DESCRIPTORS,
  canUseAIAdminMode,
  type AdminDataMutationAdapter,
} from './adminTools.ts';
import { routeAdminIntent } from './adminIntentRouter.ts';

/* ============================================================================
 * SPORTPRO AI CENTRAL — Orquestador Unificado
 * - Un solo cerebro para toda la plataforma SportPro.
 * - Verifica alcance multi-institución, cuotas, privacidad, herramientas reales
 *   y enrutamiento entre proveedores intercambiables.
 * ============================================================================ */

const BASE_SYSTEM_INSTRUCTION = `Sos SPORTPRO AI CENTRAL, el cerebro inteligente unificado de la plataforma multi-institución SportPro Universe.
Reglas obligatorias:
1. Respondé siempre en español natural, claro, preciso y profesional.
2. Usá EXCLUSIVAMENTE los resultados reales devueltos por las herramientas autorizadas de SportPro. Nunca inventes instituciones, usuarios, deportistas, evaluaciones ni cifras.
3. Distinguí claramente entre: 0 registros, dato no encontrado, falta de permisos, información incompleta y error de conexión.
4. Respetá estrictamente la separación entre instituciones y el modo Global Superadmin.
5. Protegé siempre la privacidad: nunca expongas contraseñas, tokens, claves API, DNI, domicilios, teléfonos, correos, datos bancarios ni historias clínicas o datos identificables de menores.
6. No emitas diagnósticos médicos ni realices modificaciones automáticas sin confirmación humana.`;

export interface OrchestratorQueryInput {
  prompt: string;
  conversationId?: string;
  caller: AICallerContext;
  snapshot?: InstitutionalContextSnapshot | null;
  regenerate?: boolean;
  continueFromMessageId?: string;
  aiMode?: AIAdminMode;
  selectedUserId?: string;
  onEvent?: (event: AIStreamEvent) => void;
  signal?: AbortSignal;
}

export interface OrchestratorQueryOutput {
  conversation: SportProAIConversation;
  userMessage: SportProAIMessage;
  assistantMessage: SportProAIMessage;
  status: AIResponseStatus;
  quota?: AIUserQuotaSnapshot;
}

export class SportProAICentralOrchestrator {
  public readonly store: SportProAIStore;
  public readonly adminStore: AIAdminActionStore;
  private readonly adapter: ServerDataAccessAdapter;
  public readonly mutationAdapter?: AdminDataMutationAdapter;
  private readonly providers: Record<AIProviderId, AIProvider>;

  constructor(options: {
    store: SportProAIStore;
    adapter: ServerDataAccessAdapter;
    adminStore?: AIAdminActionStore;
    mutationAdapter?: AdminDataMutationAdapter;
  }) {
    this.store = options.store;
    this.adapter = options.adapter;
    this.adminStore = options.adminStore || new AIAdminActionStore();
    this.mutationAdapter = options.mutationAdapter;
    this.providers = {
      local_deterministic: new LocalDeterministicProvider(),
      ollama_local: new OllamaProviderAdapter(),
      gemini_api: new GeminiProviderAdapter(),
    };
  }

  public getStatusPayload() {
    const cfg = this.store.getEffectiveAdminConfig();
    const geminiCheck = isExternalGeminiAllowedForSportPro(process.env);
    const staffGemini = isGeminiAllowedForCaller(
      { isSuperadmin: true, isStaff: true },
      process.env
    );
    const effectiveProvider =
      cfg.activeProvider === 'ollama_local'
        ? 'ollama_local'
        : staffGemini.allowed
        ? 'gemini_api'
        : 'local_deterministic';
    return {
      connected: true,
      service: 'SPORTPRO AI CENTRAL',
      activeProvider: effectiveProvider,
      activeModel:
        effectiveProvider === 'gemini_api'
          ? cfg.geminiConfiguredModel
          : effectiveProvider === 'ollama_local'
          ? cfg.ollamaModel
          : 'sportpro-central-deterministic-v2',
      readOnlyActionsMode: cfg.readOnlyActionsMode,
      geminiPolicyApproved: geminiCheck.allowed,
      geminiPolicyNote: staffGemini.allowed ? staffGemini.reason : geminiCheck.reason,
      ollamaConfigured: cfg.ollamaConfigured,
      toolsCount: AI_TOOL_DESCRIPTORS.length,
      adminToolsCount: this.mutationAdapter ? AI_ADMIN_TOOL_DESCRIPTORS.length : 0,
      adminModeSupported: Boolean(this.mutationAdapter),
      knowledgeSyncedAtISO: cfg.lastDocSyncISO,
    };
  }

  public getUserQuota(caller: AICallerContext): AIUserQuotaSnapshot {
    const cfg = this.store.getEffectiveAdminConfig();
    const { provider } = this.selectEffectiveProvider(true, caller);
    const activeModel =
      provider.id === 'gemini_api'
        ? cfg.geminiConfiguredModel
        : provider.id === 'ollama_local'
        ? cfg.ollamaModel
        : 'sportpro-central-deterministic-v2';
    return this.store.getUserQuotaSnapshot(
      caller.uid,
      caller.institutionId,
      provider.id,
      activeModel
    );
  }

  public getAdminOverview(): AIAdminOverview {
    const cfg = this.store.getEffectiveAdminConfig();
    const usage = this.store.getUsageSummary();
    const kb = getPlatformKnowledge();
    return {
      config: cfg,
      usage,
      providers: [
        this.providers.local_deterministic.getUsage(),
        this.providers.ollama_local.getUsage(),
        this.providers.gemini_api.getUsage(),
      ],
      tools: AI_TOOL_DESCRIPTORS.map((d) => ({
        ...d,
        callCount: usage.byTool[d.name] || 0,
        healthy: true,
      })),
      recentAudit: this.store.getRecentAudit(80),
      knowledgeStats: {
        totalAreas: kb.totalAreas,
        totalModules: kb.totalModules,
        totalFunctions: kb.totalFunctions,
        totalOrgProfiles: kb.totalOrgProfiles,
        totalRoleProfiles: kb.totalRoleProfiles,
        totalHelpArticles: kb.totalHelpArticles,
        lastSyncISO: cfg.lastDocSyncISO,
      },
    };
  }

  public updateAdminConfig(patch: Parameters<SportProAIStore['updateConfig']>[0]): {
    config: AIAdminConfig;
    warning?: string;
  } {
    return this.store.updateConfig(patch);
  }

  private resolveConversationForCaller(input: OrchestratorQueryInput): SportProAIConversation {
    const { caller, conversationId } = input;
    if (conversationId) {
      const existing = this.store.getConversation(caller.uid, conversationId);
      if (existing) {
        // Strict scope switch protection: clear entity memory whenever institution or mode changes
        if (existing.institutionId !== caller.institutionId || existing.mode !== caller.mode) {
          this.store.resetConversationScope(
            caller.uid,
            existing.id,
            caller.institutionId,
            caller.institutionName,
            caller.mode
          );
        }
        return this.store.getConversation(caller.uid, existing.id)!;
      }
    }
    return this.store.createConversation({
      ownerUid: caller.uid,
      institutionId: caller.institutionId,
      institutionName: caller.institutionName,
      mode: caller.mode,
      title: 'Nueva conversación',
    });
  }

  private selectEffectiveProvider(
    allowExternal: boolean,
    caller: AICallerContext
  ): {
    provider: AIProvider;
    policyFallbackNote?: string;
  } {
    const cfg = this.store.getEffectiveAdminConfig();
    if (!allowExternal) {
      return {
        provider: this.providers.local_deterministic,
        policyFallbackNote:
          'Por clasificación de privacidad/sensibilidad, esta consulta fue procesada localmente sin enviarse a proveedores externos.',
      };
    }
    if (cfg.activeProvider === 'ollama_local') {
      return { provider: this.providers.ollama_local };
    }
    if (cfg.activeProvider === 'gemini_api') {
      const check = isGeminiAllowedForCaller(caller, process.env);
      if (!check.allowed) {
        return {
          provider: this.providers.local_deterministic,
          policyFallbackNote: check.reason,
        };
      }
      return { provider: this.providers.gemini_api };
    }
    // Auto-route verified adult Superadmin/Staff non-PII messages to Gemini when GEMINI_API_KEY is available
    // and GEMINI_MINORS_POLICY_APPROVED is not explicitly set to 'false'.
    if (caller.isSuperadmin || caller.isStaff) {
      const check = isGeminiAllowedForCaller(caller, process.env);
      if (check.allowed) {
        return { provider: this.providers.gemini_api };
      }
    }
    return { provider: this.providers.local_deterministic };
  }

  public async runQuery(input: OrchestratorQueryInput, streamMode = false): Promise<OrchestratorQueryOutput> {
    const started = Date.now();
    const { caller, onEvent } = input;
    const rawPrompt = String(input.prompt || '').trim().slice(0, 2000);
    const privacy = inspectAndClassifyPrompt(rawPrompt);
    const conv = this.resolveConversationForCaller(input);

    if (!rawPrompt) {
      throw new Error('La consulta está vacía.');
    }

    // 1. Access enablement check
    const accessCheck = this.store.isUserAllowed(caller.uid, caller.institutionId, caller.isSuperadmin);
    if (!accessCheck.allowed) {
      const errMsg: SportProAIMessage = {
        id: `msg_${crypto.randomBytes(6).toString('hex')}`,
        role: 'error',
        content: accessCheck.reason || 'Acceso no habilitado.',
        createdAtISO: new Date().toISOString(),
        blocks: [
          {
            type: 'error_notice',
            code: 'permission_denied',
            title: 'SPORTPRO AI CENTRAL deshabilitado',
            detail: accessCheck.reason || 'Tu usuario o institución no tiene acceso habilitado.',
          },
        ],
      };
      this.store.recordAuditAndUsage({
        userId: caller.uid,
        userRole: String(caller.role),
        institutionId: caller.institutionId,
        mode: caller.mode,
        providerId: 'local_deterministic',
        toolsCalled: [],
        status: 'permission_denied',
        latencyMs: Date.now() - started,
        tokensTotal: 0,
        queryCategory: 'access_blocked',
        hadPrivacyScrub: privacy.redactionCount > 0,
      });
      return {
        conversation: conv,
        userMessage: {
          id: `msg_${crypto.randomBytes(6).toString('hex')}`,
          role: 'user',
          content: privacy.scrubbedPrompt,
          createdAtISO: new Date().toISOString(),
        },
        assistantMessage: errMsg,
        status: 'permission_denied',
      };
    }

    // 2. Rate limits & duplicate protection
    const fp = crypto
      .createHash('sha256')
      .update(rawPrompt.toLowerCase().replace(/\s+/g, ' '))
      .digest('hex')
      .slice(0, 16);
    const rateCheck = input.regenerate
      ? { allowed: true }
      : this.store.checkRateLimitAndDedupe(caller.uid, caller.institutionId, fp);

    if (!rateCheck.allowed) {
      const userMsg: SportProAIMessage = {
        id: `msg_${crypto.randomBytes(6).toString('hex')}`,
        role: 'user',
        content: privacy.scrubbedPrompt,
        createdAtISO: new Date().toISOString(),
        classification: privacy.classification,
      };
      const errMsg: SportProAIMessage = {
        id: `msg_${crypto.randomBytes(6).toString('hex')}`,
        role: 'error',
        content: rateCheck.reason || 'Límite de solicitudes alcanzado.',
        createdAtISO: new Date().toISOString(),
        blocks: [
          {
            type: 'error_notice',
            code: 'rate_limited',
            title: 'Límite de consultas alcanzado',
            detail: rateCheck.reason || 'Esperá unos instantes antes de volver a consultar.',
            nextStep: 'Reintentá en unos segundos.',
          },
        ],
      };
      this.store.recordAuditAndUsage({
        userId: caller.uid,
        userRole: String(caller.role),
        institutionId: caller.institutionId,
        mode: caller.mode,
        providerId: 'local_deterministic',
        toolsCalled: [],
        status: 'rate_limited',
        latencyMs: Date.now() - started,
        tokensTotal: 0,
        queryCategory: 'rate_limited',
        hadPrivacyScrub: privacy.redactionCount > 0,
      });
      const quota = this.getUserQuota(caller);
      if (onEvent) onEvent({ type: 'error', data: { ...errMsg, quota } });
      return { conversation: conv, userMessage: userMsg, assistantMessage: errMsg, status: 'rate_limited', quota };
    }

    // Persist user message (scrubbed!)
    const userMessage: SportProAIMessage = {
      id: `msg_${crypto.randomBytes(6).toString('hex')}`,
      role: 'user',
      content: privacy.scrubbedPrompt,
      createdAtISO: new Date().toISOString(),
      classification: privacy.classification,
    };
    const autoTitle =
      conv.messages.length === 0 ? privacy.scrubbedPrompt.replace(/\s+/g, ' ').slice(0, 56) : undefined;
    this.store.appendMessageAndContext(caller.uid, conv.id, userMessage, undefined, autoTitle);

    // 2.5 Additive Admin Mode routing (ONLY when aiMode === 'admin' AND backend mutationAdapter is wired)
    // Existing Assistant Mode (default) NEVER enters this branch — 100% preserved!
    if (input.aiMode === 'admin' && this.mutationAdapter) {
      if (!canUseAIAdminMode(caller)) {
        const deniedMsg: SportProAIMessage = {
          id: `msg_${crypto.randomBytes(6).toString('hex')}`,
          role: 'error',
          content:
            'No tenés permisos para usar **Modo Administrador**. Todas las consultas de solo lectura siguen disponibles en **Modo Asistente**.',
          createdAtISO: new Date().toISOString(),
          providerId: 'local_deterministic',
          blocks: [
            {
              type: 'error_notice',
              code: 'permission_denied',
              title: 'Permiso administrativo requerido',
              detail: `El rol "${String(caller.role)}" no está autorizado para ejecutar operaciones administrativas.`,
            },
          ],
          latencyMs: Date.now() - started,
        };
        this.adminStore.recordAudit({
          adminUid: caller.uid,
          adminName: caller.displayName,
          adminRole: String(caller.role),
          institutionId: caller.institutionId || 'global',
          institutionName: caller.institutionName || 'Global',
          operation: 'acceso_modo_admin_denegado',
          targetType: 'platform',
          targetId: 'admin_mode',
          targetLabel: 'Modo Administrador',
          toolName: 'admin_access_guard',
          riskLevel: 'query',
          result: 'denied',
          confirmationStatus: 'not_required',
          summary: `Usuario ${caller.displayName} (${String(caller.role)}) intentó usar Modo Administrador sin permisos.`,
        });
        const updatedConv = this.store.appendMessageAndContext(caller.uid, conv.id, deniedMsg) || conv;
        const quota = this.getUserQuota(caller);
        onEvent?.({ type: 'error', data: { ...deniedMsg, quota } });
        onEvent?.({ type: 'done', data: { ok: false } });
        return {
          conversation: updatedConv,
          userMessage,
          assistantMessage: deniedMsg,
          status: 'permission_denied',
          quota,
        };
      }

      onEvent?.({ type: 'status', data: { step: 'Analizando instrucción administrativa...' } });
      const adminRoute = routeAdminIntent({
        rawPrompt,
        conversation: conv,
        deps: {
          store: this.adminStore,
          readAdapter: this.adapter,
          mutationAdapter: this.mutationAdapter,
          caller,
        },
        selectedUserId: input.selectedUserId,
      });

      if (adminRoute.handled && adminRoute.outcome) {
        const outcome = adminRoute.outcome;
        onEvent?.({ type: 'tool_start', data: { toolName: outcome.toolName } });
        onEvent?.({
          type: 'tool_result',
          data: { toolName: outcome.toolName, status: outcome.ok ? 'ok' : 'error', recordCount: 1 },
        });
        onEvent?.({ type: 'delta', data: outcome.text });
        if (outcome.blocks.length > 0) {
          onEvent?.({ type: 'blocks', data: outcome.blocks });
        }
        const adminMsg: SportProAIMessage = {
          id: `msg_${crypto.randomBytes(6).toString('hex')}`,
          role: 'assistant',
          content: outcome.text,
          createdAtISO: new Date().toISOString(),
          providerId: 'local_deterministic',
          modelName: 'sportpro-ai-admin-tools-v1',
          blocks: outcome.blocks,
          toolsUsed: [
            {
              toolName: outcome.toolName,
              ok: outcome.ok,
              status: outcome.ok ? 'ok' : 'permission_denied',
              recordCount: 1,
              durationMs: Date.now() - started,
              source: 'SportPro Backend DB',
            },
          ],
          classification: 'institutional',
          latencyMs: Date.now() - started,
          followUpSuggestions: outcome.followUpSuggestions,
        };
        const updatedConv =
          this.store.appendMessageAndContext(
            caller.uid,
            conv.id,
            adminMsg,
            adminRoute.contextPatch
              ? {
                  ...adminRoute.contextPatch,
                  aiMode: 'admin',
                }
              : { aiMode: 'admin' }
          ) || conv;
        this.store.recordAuditAndUsage({
          userId: caller.uid,
          userRole: String(caller.role),
          institutionId: caller.institutionId,
          mode: caller.mode,
          providerId: 'local_deterministic',
          toolsCalled: [outcome.toolName],
          status: outcome.ok ? 'ok' : 'policy_blocked',
          latencyMs: Date.now() - started,
          tokensTotal: 0,
          queryCategory: `admin:${outcome.toolName}`,
          hadPrivacyScrub: privacy.redactionCount > 0,
        });
        const quota = this.getUserQuota(caller);
        onEvent?.({
          type: 'meta',
          data: { conversationId: updatedConv.id, title: updatedConv.title, message: adminMsg, quota },
        });
        onEvent?.({ type: 'done', data: { ok: true } });
        return {
          conversation: updatedConv,
          userMessage,
          assistantMessage: adminMsg,
          status: outcome.ok ? 'ok' : 'permission_denied',
          quota,
        };
      }
    }

    // 3. Plan & execute authorized read-only tools
    onEvent?.({ type: 'status', data: { step: 'Analizando consulta y permisos...' } });
    const plan = planToolsForPrompt(rawPrompt, conv, caller);
    const safeSnapshot = input.snapshot ? sanitizePayloadDeep(input.snapshot) : null;

    const toolResults: AIToolExecutionResult[] = [];
    for (const tc of plan.tools) {
      onEvent?.({ type: 'tool_start', data: { toolName: tc.name } });
      const res = await executeAITool({
        toolName: tc.name,
        args: tc.args,
        caller,
        adapter: this.adapter,
        snapshot: safeSnapshot,
      });
      toolResults.push(res);
      onEvent?.({
        type: 'tool_result',
        data: { toolName: tc.name, status: res.status, recordCount: res.recordCount },
      });
    }

    // 4. Select provider & enforce minor/privacy routing
    const { provider, policyFallbackNote } = this.selectEffectiveProvider(
      privacy.allowExternalProvider,
      caller
    );
    const localHelper = this.providers.local_deterministic as LocalDeterministicProvider;

    onEvent?.({
      type: 'status',
      data: { step: `Generando respuesta (${provider.displayName})...` },
    });

    const providerReq = {
      prompt: privacy.scrubbedPrompt,
      conversation: conv,
      caller,
      toolResults,
      systemInstruction: BASE_SYSTEM_INSTRUCTION,
      continueFromMessageId: input.continueFromMessageId,
    };

    let assistantMessage: SportProAIMessage;
    let finalStatus: AIResponseStatus = 'ok';

    try {
      const response =
        streamMode && onEvent
          ? await provider.streamMessage(providerReq, onEvent, input.signal)
          : await provider.generateResponse(providerReq);

      // For external LLM providers, attach verifiable structured blocks ONLY when SportPro tools actually ran
      let finalBlocks = response.blocks;
      let followUps = response.followUpSuggestions;
      let contextPatch = response.contextPatch;

      if (provider.id !== 'local_deterministic' && toolResults.length > 0) {
        const structured = await localHelper.generateResponse(providerReq);
        finalBlocks = structured.blocks;
        followUps = structured.followUpSuggestions;
        contextPatch = structured.contextPatch;
        if (streamMode && onEvent && finalBlocks.length > 0) {
          onEvent({ type: 'blocks', data: finalBlocks });
        }
      }

      const finalText = policyFallbackNote
        ? `${response.text}\n\n_${policyFallbackNote}_`
        : response.text;

      const toolsUsed: AIToolInvocationSummary[] = toolResults.map((r) => ({
        toolName: r.toolName,
        ok: r.ok,
        status: r.status,
        recordCount: r.recordCount,
        durationMs: r.durationMs,
        source: r.originSources[0] || 'SportPro',
        filters: r.filtersApplied,
      }));

      if (toolResults.some((r) => r.status === 'permission_denied')) finalStatus = 'permission_denied';
      else if (toolResults.some((r) => r.status === 'connection_error')) finalStatus = 'connection_error';
      else if (toolResults.length > 0 && toolResults.every((r) => r.status === 'zero_records')) finalStatus = 'zero_records';
      else if (toolResults.length > 0 && toolResults.every((r) => r.status === 'not_found')) finalStatus = 'not_found';

      assistantMessage = {
        id: `msg_${crypto.randomBytes(6).toString('hex')}`,
        role: 'assistant',
        content: finalText,
        createdAtISO: new Date().toISOString(),
        providerId: response.providerId,
        modelName: response.modelName,
        blocks: finalBlocks,
        toolsUsed,
        classification: privacy.classification,
        truncated: response.truncated,
        latencyMs: Date.now() - started,
        tokensUsed: response.tokensUsed,
        followUpSuggestions: followUps,
      };

      const updatedConv =
        this.store.appendMessageAndContext(caller.uid, conv.id, assistantMessage, contextPatch) || conv;

      this.store.recordAuditAndUsage({
        userId: caller.uid,
        userRole: String(caller.role),
        institutionId: caller.institutionId,
        mode: caller.mode,
        providerId: response.providerId,
        toolsCalled: toolResults.map((r) => r.toolName),
        status: finalStatus,
        latencyMs: Date.now() - started,
        tokensTotal: response.tokensUsed?.totalTokens || 0,
        queryCategory: privacy.hasSensitiveContent ? 'privacy_protected' : plan.intent,
        hadPrivacyScrub: privacy.redactionCount > 0,
      });

      const quota = this.getUserQuota(caller);
      onEvent?.({
        type: 'meta',
        data: { conversationId: updatedConv.id, title: updatedConv.title, message: assistantMessage, quota },
      });
      onEvent?.({ type: 'done', data: { ok: true } });

      return {
        conversation: updatedConv,
        userMessage,
        assistantMessage,
        status: finalStatus,
        quota,
      };
    } catch (err) {
      const handled = provider.handleError(err);
      finalStatus = handled.code;
      assistantMessage = {
        id: `msg_${crypto.randomBytes(6).toString('hex')}`,
        role: 'error',
        content: `${handled.message}\n\n${handled.nextStep}`,
        createdAtISO: new Date().toISOString(),
        providerId: provider.id,
        blocks: [
          {
            type: 'error_notice',
            code: handled.code,
            title: 'Error del proveedor de IA',
            detail: handled.message,
            nextStep: handled.nextStep,
          },
        ],
        latencyMs: Date.now() - started,
      };
      const updatedConv = this.store.appendMessageAndContext(caller.uid, conv.id, assistantMessage) || conv;
      this.store.recordAuditAndUsage({
        userId: caller.uid,
        userRole: String(caller.role),
        institutionId: caller.institutionId,
        mode: caller.mode,
        providerId: provider.id,
        toolsCalled: toolResults.map((r) => r.toolName),
        status: handled.code,
        latencyMs: Date.now() - started,
        tokensTotal: 0,
        queryCategory: 'provider_error',
        hadPrivacyScrub: privacy.redactionCount > 0,
      });
      const quota = this.getUserQuota(caller);
      onEvent?.({ type: 'error', data: { ...assistantMessage, quota } });
      onEvent?.({ type: 'done', data: { ok: false } });
      return { conversation: updatedConv, userMessage, assistantMessage, status: finalStatus, quota };
    }
  }

  public previewControlledAction(params: {
    actionType: 'create' | 'update' | 'delete' | 'report' | 'planning';
    targetModule: string;
    description: string;
    caller: AICallerContext;
  }) {
    const safeDesc = sanitizePayloadDeep(String(params.description || '').slice(0, 300));
    const isDelete = params.actionType === 'delete';
    return {
      actionId: `act_${crypto.randomBytes(5).toString('hex')}`,
      actionType: params.actionType,
      targetModule: String(params.targetModule || 'General').slice(0, 80),
      summary: `Vista previa controlada (solo lectura): ${safeDesc}`,
      changesPreview: [
        `Institución objetivo: ${params.caller.institutionName || params.caller.institutionId}`,
        `Rol solicitante: ${String(params.caller.role)}`,
        'Estado actual: modo solo lectura activo. Ningún registro fue modificado.',
        isDelete
          ? 'Requiere doble confirmación humana y registro de auditoría antes de ejecutar eliminaciones.'
          : 'Requiere confirmación humana explícita antes de persistir cambios.',
      ],
      requiresHumanConfirmation: true,
      requiresDoubleConfirmation: isDelete,
      readOnlyEnforced: this.store.getEffectiveAdminConfig().readOnlyActionsMode,
      status: 'read_only_mode' as const,
    };
  }
}
