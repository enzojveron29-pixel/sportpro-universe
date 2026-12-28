import type { Express, Request, Response } from 'express';
import path from 'path';
import type {
  AICallerContext,
  AIProviderId,
  InstitutionalContextSnapshot,
} from './types.ts';
import {
  buildPlatformKnowledgeSnapshot,
  describeSportProOverview,
  getPlatformKnowledge,
  searchPlatformModules,
} from './platformKnowledgeBase.ts';
import type { ServerDataAccessAdapter } from './queryLayer.ts';
import { SportProAIStore } from './usageStore.ts';
import { SportProAICentralOrchestrator } from './orchestrator.ts';
import { AIAdminActionStore } from './adminActionStore.ts';
import {
  AI_ADMIN_TOOL_DESCRIPTORS,
  canUseAIAdminMode,
  executePendingAdminAction,
  submitPendingAdminForm,
  type AdminDataMutationAdapter,
} from './adminTools.ts';
import type { AIAdminAuditFilters, AIConfirmationStatus } from './adminActionTypes.ts';

/* ============================================================================
 * SPORTPRO AI CENTRAL — Rutas REST y Streaming SSE (Backend Autoritativo)
 * - Verifica identidad estrictamente con resolveRegistrationActor(req).
 * - Nunca confía en institutionId enviado por el cliente para usuarios comunes.
 * - Jamás expone contraseñas, hashes, DNI, teléfonos ni claves API.
 * ============================================================================ */

export interface ResolvedActorLike {
  uid: string;
  isSuperadmin: boolean;
  isStaff?: boolean;
  role?: string;
  institutionId?: string;
  displayName?: string;
  officialId?: string;
}

export interface RegisterSportProAIRoutesDeps {
  app: Express;
  resolveActor: (req: Request) => Promise<ResolvedActorLike | null>;
  adapter: ServerDataAccessAdapter;
  mutationAdapter?: AdminDataMutationAdapter;
  storageDir?: string;
}

const VALID_ID_RE = /^[A-Za-z0-9_\-:.]{1,120}$/;

function buildVerifiedCallerContext(
  actor: ResolvedActorLike,
  adapter: ServerDataAccessAdapter,
  body: Record<string, unknown>
): AICallerContext {
  const allInsts = adapter.getInstitutions();
  const instById = new Map(allInsts.map((i) => [i.id, i]));
  const allRegs = adapter.getRegistrations();

  if (actor.isSuperadmin) {
    const requestedMode = body.mode === 'institution' ? 'institution' : 'global_superadmin';
    const requestedScopeId =
      typeof body.scopeInstitutionId === 'string' && VALID_ID_RE.test(body.scopeInstitutionId)
        ? body.scopeInstitutionId
        : '';

    if (requestedMode === 'institution' && requestedScopeId && instById.has(requestedScopeId)) {
      const target = instById.get(requestedScopeId)!;
      return {
        uid: actor.uid,
        officialId: actor.officialId,
        displayName: actor.displayName || 'Superadmin',
        role: 'Superadministrador',
        isSuperadmin: true,
        isStaff: true,
        institutionId: target.id,
        institutionName: target.name,
        authorizedInstitutionIds: allInsts.map((i) => i.id),
        mode: 'institution',
        minorProtectionActive: Boolean(target.minorGuardianRequired),
      };
    }

    return {
      uid: actor.uid,
      officialId: actor.officialId,
      displayName: actor.displayName || 'Superadmin',
      role: 'Superadministrador',
      isSuperadmin: true,
      isStaff: true,
      institutionId: 'global',
      institutionName: 'Todas las instituciones (Global)',
      authorizedInstitutionIds: allInsts.map((i) => i.id),
      mode: requestedMode === 'institution' && requestedScopeId ? 'institution' : 'global_superadmin',
      minorProtectionActive: true,
    };
  }

  // Non-superadmin: derive institution strictly from verified server actor / registration
  const regMatches = allRegs.filter(
    (r) =>
      r.id === actor.uid ||
      (actor.officialId && r.officialId === actor.officialId) ||
      (actor.institutionId && r.institutionId === actor.institutionId && r.role === actor.role)
  );
  const authorizedIds = Array.from(
    new Set(
      [
        actor.institutionId || '',
        ...regMatches.map((r) => r.institutionId),
      ].filter(Boolean)
    )
  );

  // If client sends an institutionId, only allow if it's in authorizedIds!
  const requestedInst =
    typeof body.scopeInstitutionId === 'string' && VALID_ID_RE.test(body.scopeInstitutionId)
      ? body.scopeInstitutionId
      : '';
  const activeInstId =
    requestedInst && authorizedIds.includes(requestedInst)
      ? requestedInst
      : actor.institutionId || authorizedIds[0] || '';
  const inst = instById.get(activeInstId);
  const roleStr = actor.role || regMatches[0]?.role || 'Usuario';
  const isStaff =
    Boolean(actor.isStaff) ||
    /(presidente|director|coordinador|admin|profesor|entrenador|preparador|dt|medico|kinesio|staff|manager|secretario|tesorero)/i.test(
      roleStr
    );

  return {
    uid: actor.uid,
    officialId: actor.officialId || regMatches[0]?.officialId,
    displayName: actor.displayName || 'Usuario SportPro',
    role: roleStr,
    isSuperadmin: false,
    isStaff,
    institutionId: activeInstId,
    institutionName: inst?.name || 'Institución activa',
    authorizedInstitutionIds: authorizedIds,
    mode: 'institution', // NEVER grant global_superadmin to non-superadmin
    minorProtectionActive: true,
  };
}

function validateSnapshot(raw: unknown): InstitutionalContextSnapshot | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.institutionId !== 'string' || !VALID_ID_RE.test(obj.institutionId)) return null;
  return obj as unknown as InstitutionalContextSnapshot;
}

export function registerSportProAICentralRoutes(deps: RegisterSportProAIRoutesDeps): {
  orchestrator: SportProAICentralOrchestrator;
} {
  const { app, resolveActor, adapter, mutationAdapter } = deps;
  const resolvedDir = deps.storageDir || path.join(process.cwd(), '.registration_data');
  const store = new SportProAIStore(resolvedDir);
  const adminStore = new AIAdminActionStore(resolvedDir);
  const orchestrator = new SportProAICentralOrchestrator({
    store,
    adapter,
    adminStore,
    mutationAdapter,
  });

  // Public connection/status summary (ZERO secrets, ZERO PII, ZERO private counts)
  app.get('/api/ai-central/status', (_req: Request, res: Response) => {
    res.json(orchestrator.getStatusPayload());
  });

  // Live per-user usage and limits snapshot for the chat header bar
  app.get('/api/ai-central/limits', async (req: Request, res: Response) => {
    const actor = await resolveActor(req).catch(() => null);
    if (!actor) {
      res.status(401).json({ error: 'Necesitás iniciar sesión para consultar tus límites.' });
      return;
    }
    const scopeMode = req.query.mode === 'institution' ? 'institution' : 'global_superadmin';
    const scopeInstitutionId =
      typeof req.query.scopeInstitutionId === 'string' ? req.query.scopeInstitutionId : undefined;
    const caller = buildVerifiedCallerContext(actor, adapter, {
      mode: scopeMode,
      scopeInstitutionId,
    });
    res.json({ quota: orchestrator.getUserQuota(caller) });
  });

  // Real platform module knowledge inventory & search
  app.get('/api/ai-central/knowledge', async (req: Request, res: Response) => {
    const actor = await resolveActor(req).catch(() => null);
    if (!actor) {
      res.status(401).json({ error: 'Sesión no autenticada.' });
      return;
    }
    const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 120) : '';
    const kb = getPlatformKnowledge();
    res.json({
      overview: describeSportProOverview(),
      stats: {
        totalAreas: kb.totalAreas,
        totalModules: kb.totalModules,
        totalFunctions: kb.totalFunctions,
        syncedAtISO: kb.syncedAtISO,
      },
      matches: q ? searchPlatformModules(q, 8) : kb.modules.slice(0, 20),
    });
  });

  // Main synchronous chat endpoint
  app.post('/api/ai-central/chat', async (req: Request, res: Response) => {
    const actor = await resolveActor(req).catch(() => null);
    if (!actor) {
      res.status(401).json({ error: 'Necesitás iniciar sesión para usar SPORTPRO AI CENTRAL.' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 2000) : '';
    if (!prompt) {
      res.status(400).json({ error: 'Escribí una consulta válida.' });
      return;
    }
    const caller = buildVerifiedCallerContext(actor, adapter, body);
    const snapshot = validateSnapshot(body.snapshot);
    const conversationId =
      typeof body.conversationId === 'string' && VALID_ID_RE.test(body.conversationId)
        ? body.conversationId
        : undefined;

    try {
      const result = await orchestrator.runQuery(
        {
          prompt,
          conversationId,
          caller,
          snapshot,
          regenerate: Boolean(body.regenerate),
          continueFromMessageId:
            typeof body.continueFromMessageId === 'string' ? body.continueFromMessageId : undefined,
          aiMode: body.aiMode === 'admin' ? 'admin' : 'assistant',
          selectedUserId:
            typeof body.selectedUserId === 'string' && VALID_ID_RE.test(body.selectedUserId)
              ? body.selectedUserId
              : undefined,
        },
        false
      );
      res.json({
        ok: result.status !== 'rate_limited' && result.status !== 'connection_error',
        status: result.status,
        scope: {
          mode: caller.mode,
          institutionId: caller.institutionId,
          institutionName: caller.institutionName,
        },
        conversation: result.conversation,
        userMessage: result.userMessage,
        assistantMessage: result.assistantMessage,
        quota: result.quota,
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Error interno en SPORTPRO AI CENTRAL.',
      });
    }
  });

  // Progressive Server-Sent Events (SSE) streaming endpoint
  app.post('/api/ai-central/stream', async (req: Request, res: Response) => {
    const actor = await resolveActor(req).catch(() => null);
    if (!actor) {
      res.status(401).json({ error: 'Necesitás iniciar sesión para usar SPORTPRO AI CENTRAL.' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 2000) : '';
    if (!prompt) {
      res.status(400).json({ error: 'Escribí una consulta válida.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const abortController = new AbortController();
    req.on('close', () => {
      abortController.abort();
    });

    const emit = (event: string, data: unknown) => {
      if (res.writableEnded || res.destroyed) return;
      try {
        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      } catch {
        // Ignore write error on closed client socket
      }
    };

    const caller = buildVerifiedCallerContext(actor, adapter, body);
    const snapshot = validateSnapshot(body.snapshot);
    const conversationId =
      typeof body.conversationId === 'string' && VALID_ID_RE.test(body.conversationId)
        ? body.conversationId
        : undefined;

    emit('scope', {
      mode: caller.mode,
      institutionId: caller.institutionId,
      institutionName: caller.institutionName,
    });

    try {
      await orchestrator.runQuery(
        {
          prompt,
          conversationId,
          caller,
          snapshot,
          regenerate: Boolean(body.regenerate),
          continueFromMessageId:
            typeof body.continueFromMessageId === 'string' ? body.continueFromMessageId : undefined,
          aiMode: body.aiMode === 'admin' ? 'admin' : 'assistant',
          selectedUserId:
            typeof body.selectedUserId === 'string' && VALID_ID_RE.test(body.selectedUserId)
              ? body.selectedUserId
              : undefined,
          signal: abortController.signal,
          onEvent: (ev) => emit(ev.type, ev.data),
        },
        true
      );
    } catch (err) {
      emit('error', {
        role: 'error',
        content: err instanceof Error ? err.message : 'Error de conexión en streaming.',
      });
      emit('done', { ok: false });
    } finally {
      if (!res.writableEnded) res.end();
    }
  });

  // Conversation history CRUD (strictly isolated per ownerUid)
  app.get('/api/ai-central/conversations', async (req: Request, res: Response) => {
    const actor = await resolveActor(req).catch(() => null);
    if (!actor) {
      res.status(401).json({ error: 'No autenticado.' });
      return;
    }
    const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 120) : '';
    const list = store.listConversations(actor.uid, q).map((c) => ({
      id: c.id,
      title: c.title,
      institutionId: c.institutionId,
      institutionName: c.institutionName,
      mode: c.mode,
      messageCount: c.messages.length,
      lastMessagePreview:
        c.messages.length > 0 ? c.messages[c.messages.length - 1].content.slice(0, 90) : '',
      createdAtISO: c.createdAtISO,
      updatedAtISO: c.updatedAtISO,
    }));
    res.json({ conversations: list });
  });

  app.post('/api/ai-central/conversations', async (req: Request, res: Response) => {
    const actor = await resolveActor(req).catch(() => null);
    if (!actor) {
      res.status(401).json({ error: 'No autenticado.' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const caller = buildVerifiedCallerContext(actor, adapter, body);
    const title = typeof body.title === 'string' ? body.title.slice(0, 120) : 'Nueva conversación';
    const conv = store.createConversation({
      ownerUid: caller.uid,
      institutionId: caller.institutionId,
      institutionName: caller.institutionName,
      mode: caller.mode,
      title,
    });
    res.status(201).json({ conversation: conv });
  });

  app.get('/api/ai-central/conversations/:id', async (req: Request, res: Response) => {
    const actor = await resolveActor(req).catch(() => null);
    if (!actor) {
      res.status(401).json({ error: 'No autenticado.' });
      return;
    }
    const id = String(req.params.id || '');
    if (!VALID_ID_RE.test(id)) {
      res.status(400).json({ error: 'ID inválido.' });
      return;
    }
    const conv = store.getConversation(actor.uid, id);
    if (!conv) {
      res.status(404).json({ error: 'Conversación no encontrada o sin permisos.' });
      return;
    }
    res.json({ conversation: conv });
  });

  app.patch('/api/ai-central/conversations/:id', async (req: Request, res: Response) => {
    const actor = await resolveActor(req).catch(() => null);
    if (!actor) {
      res.status(401).json({ error: 'No autenticado.' });
      return;
    }
    const id = String(req.params.id || '');
    const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 120) : '';
    if (!VALID_ID_RE.test(id) || !title) {
      res.status(400).json({ error: 'ID o título inválido.' });
      return;
    }
    const updated = store.renameConversation(actor.uid, id, title);
    if (!updated) {
      res.status(404).json({ error: 'Conversación no encontrada o sin permisos.' });
      return;
    }
    res.json({ conversation: updated });
  });

  app.delete('/api/ai-central/conversations/:id', async (req: Request, res: Response) => {
    const actor = await resolveActor(req).catch(() => null);
    if (!actor) {
      res.status(401).json({ error: 'No autenticado.' });
      return;
    }
    const id = String(req.params.id || '');
    if (!VALID_ID_RE.test(id)) {
      res.status(400).json({ error: 'ID inválido.' });
      return;
    }
    const deleted = store.deleteConversation(actor.uid, id);
    if (!deleted) {
      res.status(404).json({ error: 'Conversación no encontrada o sin permisos.' });
      return;
    }
    res.json({ ok: true, deletedId: id });
  });

  // Read-only controlled action preview endpoint
  app.post('/api/ai-central/action/preview', async (req: Request, res: Response) => {
    const actor = await resolveActor(req).catch(() => null);
    if (!actor) {
      res.status(401).json({ error: 'No autenticado.' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const caller = buildVerifiedCallerContext(actor, adapter, body);
    const allowedTypes = new Set(['create', 'update', 'delete', 'report', 'planning']);
    const actionType = allowedTypes.has(String(body.actionType))
      ? (String(body.actionType) as 'create' | 'update' | 'delete' | 'report' | 'planning')
      : 'create';
    const preview = orchestrator.previewControlledAction({
      actionType,
      targetModule: String(body.targetModule || 'General'),
      description: String(body.description || ''),
      caller,
    });
    res.json({ preview });
  });

  // Superadmin-only Administration Panel endpoints (NO API KEY input or exposure!)
  app.get('/api/ai-central/admin', async (req: Request, res: Response) => {
    const actor = await resolveActor(req).catch(() => null);
    if (!actor?.isSuperadmin) {
      res.status(403).json({ error: 'Solo el Superadministrador puede acceder al panel de IA Central.' });
      return;
    }
    res.json(orchestrator.getAdminOverview());
  });

  app.patch('/api/ai-central/admin/config', async (req: Request, res: Response) => {
    const actor = await resolveActor(req).catch(() => null);
    if (!actor?.isSuperadmin) {
      res.status(403).json({ error: 'Solo el Superadministrador puede modificar la configuración de IA Central.' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const allowedProviders = new Set<AIProviderId>(['local_deterministic', 'ollama_local', 'gemini_api']);
    const activeProvider =
      typeof body.activeProvider === 'string' && allowedProviders.has(body.activeProvider as AIProviderId)
        ? (body.activeProvider as AIProviderId)
        : undefined;

    const result = orchestrator.updateAdminConfig({
      activeProvider,
      readOnlyActionsMode:
        typeof body.readOnlyActionsMode === 'boolean' ? body.readOnlyActionsMode : undefined,
      rateLimits:
        body.rateLimits && typeof body.rateLimits === 'object'
          ? (body.rateLimits as Record<string, number>)
          : undefined,
      enabledInstitutionIds: Array.isArray(body.enabledInstitutionIds)
        ? (body.enabledInstitutionIds as string[])
        : undefined,
      disabledUserIds: Array.isArray(body.disabledUserIds)
        ? (body.disabledUserIds as string[])
        : undefined,
    });

    res.json({ ...result, overview: orchestrator.getAdminOverview() });
  });

  app.post('/api/ai-central/admin/sync-docs', async (req: Request, res: Response) => {
    const actor = await resolveActor(req).catch(() => null);
    if (!actor?.isSuperadmin) {
      res.status(403).json({ error: 'Solo el Superadministrador puede sincronizar la base documental.' });
      return;
    }
    buildPlatformKnowledgeSnapshot();
    const syncedAtISO = store.markDocSynced();
    res.json({ ok: true, syncedAtISO, overview: orchestrator.getAdminOverview() });
  });

  /* ---- Additive Administrative Action Endpoints (Strict RBAC + Audit) ---- */

  app.get('/api/ai-central/admin-actions/capabilities', async (req: Request, res: Response) => {
    const actor = await resolveActor(req).catch(() => null);
    if (!actor) {
      res.status(401).json({ error: 'No autenticado.' });
      return;
    }
    const caller = buildVerifiedCallerContext(actor, adapter, {});
    res.json({
      canUseAdminMode: Boolean(mutationAdapter) && canUseAIAdminMode(caller),
      role: caller.role,
      isSuperadmin: caller.isSuperadmin,
      tools: AI_ADMIN_TOOL_DESCRIPTORS,
    });
  });

  app.post('/api/ai-central/admin-actions/confirm', async (req: Request, res: Response) => {
    const actor = await resolveActor(req).catch(() => null);
    if (!actor) {
      res.status(401).json({ error: 'No autenticado.' });
      return;
    }
    if (!mutationAdapter) {
      res.status(503).json({ error: 'El motor de acciones administrativas no está habilitado.' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const actionId = typeof body.actionId === 'string' && VALID_ID_RE.test(body.actionId) ? body.actionId : '';
    if (!actionId || typeof body.confirmed !== 'boolean') {
      res.status(400).json({ error: 'Parámetros actionId y confirmed son obligatorios.' });
      return;
    }
    const caller = buildVerifiedCallerContext(actor, adapter, body);
    const outcome = executePendingAdminAction(
      { store: adminStore, readAdapter: adapter, mutationAdapter, caller },
      actionId,
      body.confirmed
    );
    res.status(outcome.ok ? 200 : 403).json(outcome);
  });

  app.post('/api/ai-central/admin-actions/submit-form', async (req: Request, res: Response) => {
    const actor = await resolveActor(req).catch(() => null);
    if (!actor) {
      res.status(401).json({ error: 'No autenticado.' });
      return;
    }
    if (!mutationAdapter) {
      res.status(503).json({ error: 'El motor de acciones administrativas no está habilitado.' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const actionId = typeof body.actionId === 'string' && VALID_ID_RE.test(body.actionId) ? body.actionId : '';
    const values = body.values && typeof body.values === 'object' && !Array.isArray(body.values)
      ? (body.values as Record<string, string>)
      : null;
    if (!actionId || !values) {
      res.status(400).json({ error: 'Parámetros actionId y values son obligatorios.' });
      return;
    }
    const cleanValues: Record<string, string> = {};
    for (const [k, v] of Object.entries(values)) {
      if (typeof k === 'string' && k.length < 40) {
        cleanValues[k] = String(v ?? '').trim().slice(0, 200);
      }
    }
    const caller = buildVerifiedCallerContext(actor, adapter, body);
    const outcome = submitPendingAdminForm(
      { store: adminStore, readAdapter: adapter, mutationAdapter, caller },
      actionId,
      cleanValues
    );
    res.status(outcome.ok ? 200 : 400).json(outcome);
  });

  app.get('/api/ai-central/admin-actions/history', async (req: Request, res: Response) => {
    const actor = await resolveActor(req).catch(() => null);
    if (!actor) {
      res.status(401).json({ error: 'No autenticado.' });
      return;
    }
    const caller = buildVerifiedCallerContext(actor, adapter, {});
    if (!canUseAIAdminMode(caller)) {
      res.status(403).json({ error: 'Solo administradores autorizados pueden consultar el historial de acciones de IA.' });
      return;
    }
    const filters: AIAdminAuditFilters = {
      search: typeof req.query.search === 'string' ? req.query.search.slice(0, 120) : undefined,
      operation: typeof req.query.operation === 'string' && req.query.operation !== 'all' ? req.query.operation.slice(0, 60) : undefined,
      toolName: typeof req.query.toolName === 'string' && req.query.toolName !== 'all' ? req.query.toolName.slice(0, 60) : undefined,
      result:
        typeof req.query.result === 'string' && ['ok', 'error', 'cancelled', 'denied'].includes(req.query.result)
          ? (req.query.result as 'ok' | 'error' | 'cancelled' | 'denied')
          : undefined,
      confirmationStatus:
        typeof req.query.confirmationStatus === 'string' &&
        ['not_required', 'pending', 'confirmed', 'cancelled', 'executed', 'failed'].includes(req.query.confirmationStatus)
          ? (req.query.confirmationStatus as AIConfirmationStatus)
          : undefined,
      limit: Number(req.query.limit) || 120,
    };
    const records = adminStore.queryAudit(filters, {
      isSuperadmin: caller.isSuperadmin,
      authorizedInstitutionIds: caller.authorizedInstitutionIds,
    });
    res.json({ records, count: records.length });
  });

  app.get('/api/ai-central/admin-actions/exercises', async (req: Request, res: Response) => {
    const actor = await resolveActor(req).catch(() => null);
    if (!actor) {
      res.status(401).json({ error: 'No autenticado.' });
      return;
    }
    const scopeInstitutionId =
      typeof req.query.institutionId === 'string' && VALID_ID_RE.test(req.query.institutionId)
        ? req.query.institutionId
        : undefined;
    const caller = buildVerifiedCallerContext(actor, adapter, {
      mode: scopeInstitutionId ? 'institution' : 'global_superadmin',
      scopeInstitutionId,
    });
    const exercises = adminStore.listExercises({
      institutionId: caller.isSuperadmin ? scopeInstitutionId : caller.institutionId,
      isSuperadmin: caller.isSuperadmin,
      search: typeof req.query.q === 'string' ? req.query.q.slice(0, 100) : undefined,
    });
    res.json({ exercises, count: exercises.length });
  });

  app.get('/api/ai-central/admin-actions/categories', async (req: Request, res: Response) => {
    const actor = await resolveActor(req).catch(() => null);
    if (!actor) {
      res.status(401).json({ error: 'No autenticado.' });
      return;
    }
    const caller = buildVerifiedCallerContext(actor, adapter, {});
    const categories = adminStore.listCategories({
      institutionId: caller.isSuperadmin ? undefined : caller.institutionId,
      isSuperadmin: caller.isSuperadmin,
    });
    res.json({ categories, count: categories.length });
  });

  return { orchestrator };
}
