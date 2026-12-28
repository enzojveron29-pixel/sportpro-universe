import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type {
  AIAdminConfig,
  AIAuditEntry,
  AIProviderId,
  AIRateLimitConfig,
  AIUsageSummary,
  SportProAIConversation,
  SportProAIMessage,
} from './types.ts';
import { getPlatformKnowledge } from './platformKnowledgeBase.ts';
import { isExternalGeminiAllowedForSportPro, sanitizePayloadDeep } from './privacyGuard.ts';

/* ============================================================================
 * SPORTPRO AI CENTRAL — Persistencia Segura de Historial, Cuotas y Auditoría
 * - Historial aislado estrictamente por ownerUid (un usuario jamás ve chats ajenos).
 * - Configuración administrativa sin almacenar jamás claves API en archivo ni JSON.
 * - Registro técnico y control de uso/límites por usuario, institución y global.
 * ============================================================================ */

interface StoreShape {
  config: {
    activeProvider: AIProviderId;
    readOnlyActionsMode: boolean;
    rateLimits: AIRateLimitConfig;
    enabledInstitutionIds: string[];
    disabledUserIds: string[];
    lastDocSyncISO: string;
    updatedAtISO: string;
  };
  conversations: SportProAIConversation[];
  usage: AIUsageSummary;
  auditLog: AIAuditEntry[];
  userDailyHits?: Record<string, { day: string; count: number }>;
}

const DEFAULT_RATE_LIMITS: AIRateLimitConfig = {
  perUserPerMinute: 25,
  perUserPerDay: 200,
  perInstitutionPerHour: 240,
  globalPerHour: 1200,
  dedupeWindowMs: 1800,
};

function todayUTCKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function nextUtcMidnightISO(): string {
  const now = new Date();
  const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0));
  return next.toISOString();
}

function createEmptyStore(): StoreShape {
  const now = new Date().toISOString();
  return {
    config: {
      activeProvider: 'local_deterministic',
      readOnlyActionsMode: true,
      rateLimits: { ...DEFAULT_RATE_LIMITS },
      enabledInstitutionIds: ['*'],
      disabledUserIds: [],
      lastDocSyncISO: now,
      updatedAtISO: now,
    },
    conversations: [],
    usage: {
      totalRequests: 0,
      totalErrors: 0,
      totalRateLimited: 0,
      totalTokensReported: 0,
      byUser: {},
      byInstitution: {},
      byProvider: {},
      byTool: {},
      activeUsersCount: 0,
      activeInstitutionsCount: 0,
    },
    auditLog: [],
    userDailyHits: {},
  };
}

export class SportProAIStore {
  private readonly filePath: string | null;
  private state: StoreShape;
  private readonly userWindowHits = new Map<string, number[]>();
  private readonly instWindowHits = new Map<string, number[]>();
  private globalWindowHits: number[] = [];
  private readonly recentPromptFingerprints = new Map<string, number>();

  constructor(storageDir?: string) {
    if (storageDir) {
      fs.mkdirSync(storageDir, { recursive: true });
      this.filePath = path.join(storageDir, 'ai_central_store.json');
    } else {
      this.filePath = null;
    }
    this.state = this.loadFromDisk();
  }

  private loadFromDisk(): StoreShape {
    if (!this.filePath || !fs.existsSync(this.filePath)) return createEmptyStore();
    try {
      const raw = fs.readFileSync(this.filePath, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<StoreShape>;
      const base = createEmptyStore();
      return {
        config: { ...base.config, ...(parsed.config || {}), rateLimits: { ...DEFAULT_RATE_LIMITS, ...(parsed.config?.rateLimits || {}) } },
        conversations: Array.isArray(parsed.conversations) ? parsed.conversations.slice(0, 500) : [],
        usage: { ...base.usage, ...(parsed.usage || {}) },
        auditLog: Array.isArray(parsed.auditLog) ? parsed.auditLog.slice(0, 500) : [],
        userDailyHits: parsed.userDailyHits && typeof parsed.userDailyHits === 'object' ? parsed.userDailyHits : {},
      };
    } catch {
      return createEmptyStore();
    }
  }

  private persist(): void {
    if (!this.filePath) return;
    try {
      fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
      fs.writeFileSync(this.filePath, JSON.stringify(this.state, null, 2), 'utf-8');
    } catch {
      // Non-fatal in read-only environments
    }
  }

  public getEffectiveAdminConfig(): AIAdminConfig {
    const geminiCheck = isExternalGeminiAllowedForSportPro(process.env);
    const configuredModel = process.env.GEMINI_MODEL?.trim() || 'gemini-helium';
    const ollamaConfigured = Boolean(process.env.OLLAMA_BASE_URL?.trim());
    const ollamaModel = process.env.OLLAMA_MODEL?.trim() || 'llama3.2';

    // Never auto-enable Gemini if minors policy isn't approved or key is missing
    let activeProvider = this.state.config.activeProvider;
    if (activeProvider === 'gemini_api' && !geminiCheck.allowed) {
      activeProvider = 'local_deterministic';
    }
    if (activeProvider === 'ollama_local' && !ollamaConfigured) {
      activeProvider = 'local_deterministic';
    }

    return {
      activeProvider,
      geminiModelEnvName: 'GEMINI_MODEL',
      geminiConfiguredModel: configuredModel,
      geminiApiKeyPresent: Boolean(process.env.GEMINI_API_KEY?.trim()),
      geminiMinorsPolicyApproved:
        String(process.env.GEMINI_MINORS_POLICY_APPROVED || '').toLowerCase() === 'true',
      ollamaConfigured,
      ollamaModel,
      readOnlyActionsMode: this.state.config.readOnlyActionsMode,
      rateLimits: { ...this.state.config.rateLimits },
      enabledInstitutionIds: [...this.state.config.enabledInstitutionIds],
      disabledUserIds: [...this.state.config.disabledUserIds],
      lastDocSyncISO: this.state.config.lastDocSyncISO,
      updatedAtISO: this.state.config.updatedAtISO,
    };
  }

  public updateConfig(patch: {
    activeProvider?: AIProviderId;
    readOnlyActionsMode?: boolean;
    rateLimits?: Partial<AIRateLimitConfig>;
    enabledInstitutionIds?: string[];
    disabledUserIds?: string[];
  }): { config: AIAdminConfig; warning?: string } {
    let warning: string | undefined;
    if (patch.activeProvider) {
      if (patch.activeProvider === 'gemini_api') {
        const check = isExternalGeminiAllowedForSportPro(process.env);
        if (!check.allowed) {
          warning = check.reason;
          this.state.config.activeProvider = 'local_deterministic';
        } else {
          this.state.config.activeProvider = 'gemini_api';
        }
      } else if (patch.activeProvider === 'ollama_local') {
        if (!process.env.OLLAMA_BASE_URL?.trim()) {
          warning = 'OLLAMA_BASE_URL no está configurado en el servidor. Se mantiene el proveedor local determinístico.';
          this.state.config.activeProvider = 'local_deterministic';
        } else {
          this.state.config.activeProvider = 'ollama_local';
        }
      } else {
        this.state.config.activeProvider = 'local_deterministic';
      }
    }
    if (typeof patch.readOnlyActionsMode === 'boolean') {
      this.state.config.readOnlyActionsMode = patch.readOnlyActionsMode;
    }
    if (patch.rateLimits) {
      const rl = this.state.config.rateLimits;
      if (typeof patch.rateLimits.perUserPerMinute === 'number') {
        rl.perUserPerMinute = Math.max(1, Math.min(200, Math.floor(patch.rateLimits.perUserPerMinute)));
      }
      if (typeof patch.rateLimits.perUserPerDay === 'number') {
        rl.perUserPerDay = Math.max(5, Math.min(5000, Math.floor(patch.rateLimits.perUserPerDay)));
      }
      if (typeof patch.rateLimits.perInstitutionPerHour === 'number') {
        rl.perInstitutionPerHour = Math.max(10, Math.min(5000, Math.floor(patch.rateLimits.perInstitutionPerHour)));
      }
      if (typeof patch.rateLimits.globalPerHour === 'number') {
        rl.globalPerHour = Math.max(20, Math.min(20000, Math.floor(patch.rateLimits.globalPerHour)));
      }
    }
    if (Array.isArray(patch.enabledInstitutionIds)) {
      this.state.config.enabledInstitutionIds = patch.enabledInstitutionIds
        .map((s) => String(s).trim().slice(0, 128))
        .filter(Boolean)
        .slice(0, 200);
      if (this.state.config.enabledInstitutionIds.length === 0) {
        this.state.config.enabledInstitutionIds = ['*'];
      }
    }
    if (Array.isArray(patch.disabledUserIds)) {
      this.state.config.disabledUserIds = patch.disabledUserIds
        .map((s) => String(s).trim().slice(0, 128))
        .filter(Boolean)
        .slice(0, 500);
    }
    this.state.config.updatedAtISO = new Date().toISOString();
    this.persist();
    return { config: this.getEffectiveAdminConfig(), warning };
  }

  public markDocSynced(): string {
    const now = getPlatformKnowledge().syncedAtISO;
    this.state.config.lastDocSyncISO = now;
    this.state.config.updatedAtISO = now;
    this.persist();
    return now;
  }

  public isUserAllowed(uid: string, institutionId: string, isSuperadmin: boolean): { allowed: boolean; reason?: string } {
    if (isSuperadmin) return { allowed: true };
    if (this.state.config.disabledUserIds.includes(uid)) {
      return { allowed: false, reason: 'El acceso a SPORTPRO AI CENTRAL está temporalmente deshabilitado para tu usuario.' };
    }
    const enabledInsts = this.state.config.enabledInstitutionIds;
    if (!enabledInsts.includes('*') && institutionId && !enabledInsts.includes(institutionId)) {
      return {
        allowed: false,
        reason: 'SPORTPRO AI CENTRAL no está habilitado actualmente para esta institución.',
      };
    }
    return { allowed: true };
  }

  public checkRateLimitAndDedupe(
    uid: string,
    institutionId: string,
    promptFingerprint: string
  ): { allowed: boolean; reason?: string; code?: 'rate_limited' } {
    const now = Date.now();
    const rl = this.state.config.rateLimits;

    // Deduplication check
    const dedupeKey = `${uid}:${institutionId}:${promptFingerprint}`;
    const lastHit = this.recentPromptFingerprints.get(dedupeKey);
    if (lastHit && now - lastHit < rl.dedupeWindowMs) {
      this.state.usage.totalRateLimited += 1;
      return {
        allowed: false,
        code: 'rate_limited',
        reason: 'Se detectó una solicitud duplicada enviada en menos de 2 segundos. Esperá un instante antes de reintentar.',
      };
    }

    // Per user (1 min)
    const userHits = (this.userWindowHits.get(uid) || []).filter((t) => now - t < 60_000);
    if (userHits.length >= rl.perUserPerMinute) {
      this.state.usage.totalRateLimited += 1;
      return {
        allowed: false,
        code: 'rate_limited',
        reason: `Alcanzaste el límite de ${rl.perUserPerMinute} consultas por minuto. Intentá nuevamente en unos segundos.`,
      };
    }

    // Per institution (1 hour)
    const instKey = institutionId || 'global';
    const instHits = (this.instWindowHits.get(instKey) || []).filter((t) => now - t < 3_600_000);
    if (instHits.length >= rl.perInstitutionPerHour) {
      this.state.usage.totalRateLimited += 1;
      return {
        allowed: false,
        code: 'rate_limited',
        reason: `La institución alcanzó el límite horario configurado (${rl.perInstitutionPerHour} consultas/hora).`,
      };
    }

    // Global (1 hour)
    this.globalWindowHits = this.globalWindowHits.filter((t) => now - t < 3_600_000);
    if (this.globalWindowHits.length >= rl.globalPerHour) {
      this.state.usage.totalRateLimited += 1;
      return {
        allowed: false,
        code: 'rate_limited',
        reason: 'La plataforma alcanzó temporalmente su límite horario de seguridad de consultas.',
      };
    }

    // Per user (daily)
    const dayKey = todayUTCKey();
    if (!this.state.userDailyHits) this.state.userDailyHits = {};
    const prevDaily = this.state.userDailyHits[uid];
    const usedToday = prevDaily && prevDaily.day === dayKey ? prevDaily.count : 0;
    const dailyLimit = rl.perUserPerDay || DEFAULT_RATE_LIMITS.perUserPerDay;
    if (usedToday >= dailyLimit) {
      this.state.usage.totalRateLimited += 1;
      return {
        allowed: false,
        code: 'rate_limited',
        reason: `Alcanzaste tu límite diario de ${dailyLimit} mensajes. Se renueva automáticamente mañana.`,
      };
    }

    userHits.push(now);
    instHits.push(now);
    this.globalWindowHits.push(now);
    this.userWindowHits.set(uid, userHits);
    this.instWindowHits.set(instKey, instHits);
    this.recentPromptFingerprints.set(dedupeKey, now);
    this.state.userDailyHits[uid] = { day: dayKey, count: usedToday + 1 };

    // Clean old dedupe entries opportunistically
    if (this.recentPromptFingerprints.size > 500) {
      for (const [k, t] of this.recentPromptFingerprints.entries()) {
        if (now - t > 10_000) this.recentPromptFingerprints.delete(k);
      }
    }

    return { allowed: true };
  }

  public getUserQuotaSnapshot(
    uid: string,
    institutionId: string,
    activeProvider: AIProviderId,
    activeModel: string
  ) {
    const now = Date.now();
    const rl = this.state.config.rateLimits;
    const dayKey = todayUTCKey();
    const prevDaily = this.state.userDailyHits?.[uid];
    const userUsedToday = prevDaily && prevDaily.day === dayKey ? prevDaily.count : 0;
    const userLimitPerDay = rl.perUserPerDay || DEFAULT_RATE_LIMITS.perUserPerDay;
    const userUsedLastMinute = (this.userWindowHits.get(uid) || []).filter((t) => now - t < 60_000).length;
    const instKey = institutionId || 'global';
    const institutionUsedLastHour = (this.instWindowHits.get(instKey) || []).filter((t) => now - t < 3_600_000).length;
    const globalUsedLastHour = this.globalWindowHits.filter((t) => now - t < 3_600_000).length;

    return {
      userUsedToday,
      userLimitPerDay,
      userRemainingToday: Math.max(0, userLimitPerDay - userUsedToday),
      userUsedLastMinute,
      userLimitPerMinute: rl.perUserPerMinute,
      institutionUsedLastHour,
      institutionLimitPerHour: rl.perInstitutionPerHour,
      globalUsedLastHour,
      globalLimitPerHour: rl.globalPerHour,
      activeProvider,
      activeModel,
      resetsAtISO: nextUtcMidnightISO(),
    };
  }

  public recordAuditAndUsage(entry: Omit<AIAuditEntry, 'id' | 'timestampISO'>): void {
    const record: AIAuditEntry = {
      id: `aia_${crypto.randomBytes(6).toString('hex')}`,
      timestampISO: new Date().toISOString(),
      ...entry,
    };
    this.state.usage.totalRequests += 1;
    if (entry.status === 'connection_error' || entry.status === 'policy_blocked') {
      this.state.usage.totalErrors += 1;
    }
    this.state.usage.totalTokensReported += entry.tokensTotal || 0;
    this.state.usage.byUser[entry.userId] = (this.state.usage.byUser[entry.userId] || 0) + 1;
    const instKey = entry.institutionId || 'global';
    this.state.usage.byInstitution[instKey] = (this.state.usage.byInstitution[instKey] || 0) + 1;
    this.state.usage.byProvider[entry.providerId] = (this.state.usage.byProvider[entry.providerId] || 0) + 1;
    for (const tool of entry.toolsCalled) {
      this.state.usage.byTool[tool] = (this.state.usage.byTool[tool] || 0) + 1;
    }
    this.state.usage.activeUsersCount = Object.keys(this.state.usage.byUser).length;
    this.state.usage.activeInstitutionsCount = Object.keys(this.state.usage.byInstitution).length;

    this.state.auditLog.unshift(record);
    if (this.state.auditLog.length > 400) {
      this.state.auditLog = this.state.auditLog.slice(0, 400);
    }
    this.persist();
  }

  public getUsageSummary(): AIUsageSummary {
    return {
      ...this.state.usage,
      byUser: { ...this.state.usage.byUser },
      byInstitution: { ...this.state.usage.byInstitution },
      byProvider: { ...this.state.usage.byProvider },
      byTool: { ...this.state.usage.byTool },
    };
  }

  public getRecentAudit(limit = 60): AIAuditEntry[] {
    return this.state.auditLog.slice(0, limit);
  }

  /* ---- Conversation CRUD (strictly isolated by ownerUid) ---- */

  public listConversations(ownerUid: string, search?: string): SportProAIConversation[] {
    const q = (search || '').toLowerCase().trim();
    return this.state.conversations
      .filter((c) => c.ownerUid === ownerUid)
      .filter((c) => {
        if (!q) return true;
        return (
          c.title.toLowerCase().includes(q) ||
          c.institutionName.toLowerCase().includes(q) ||
          c.messages.some((m) => m.content.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => b.updatedAtISO.localeCompare(a.updatedAtISO));
  }

  public getConversation(ownerUid: string, id: string): SportProAIConversation | null {
    return this.state.conversations.find((c) => c.ownerUid === ownerUid && c.id === id) || null;
  }

  public createConversation(params: {
    ownerUid: string;
    institutionId: string;
    institutionName: string;
    mode: 'global_superadmin' | 'institution';
    title?: string;
  }): SportProAIConversation {
    const now = new Date().toISOString();
    const conv: SportProAIConversation = {
      id: `conv_${crypto.randomBytes(6).toString('hex')}`,
      ownerUid: params.ownerUid,
      institutionId: params.institutionId,
      institutionName: params.institutionName,
      mode: params.mode,
      title: (params.title || 'Nueva conversación').slice(0, 120),
      messages: [],
      contextMemory: {
        lastInstitutionScopeId: params.institutionId,
        updatedAtISO: now,
      },
      createdAtISO: now,
      updatedAtISO: now,
    };
    this.state.conversations.unshift(conv);
    if (this.state.conversations.length > 500) {
      this.state.conversations = this.state.conversations.slice(0, 500);
    }
    this.persist();
    return conv;
  }

  public renameConversation(ownerUid: string, id: string, title: string): SportProAIConversation | null {
    const conv = this.getConversation(ownerUid, id);
    if (!conv) return null;
    conv.title = title.trim().slice(0, 120) || conv.title;
    conv.updatedAtISO = new Date().toISOString();
    this.persist();
    return conv;
  }

  public deleteConversation(ownerUid: string, id: string): boolean {
    const before = this.state.conversations.length;
    this.state.conversations = this.state.conversations.filter(
      (c) => !(c.ownerUid === ownerUid && c.id === id)
    );
    const removed = this.state.conversations.length < before;
    if (removed) this.persist();
    return removed;
  }

  public appendMessageAndContext(
    ownerUid: string,
    convId: string,
    message: SportProAIMessage,
    contextPatch?: Partial<SportProAIConversation['contextMemory']>,
    autoTitle?: string
  ): SportProAIConversation | null {
    const conv = this.getConversation(ownerUid, convId);
    if (!conv) return null;

    // Never persist raw sensitive PII in conversation memory
    const safeMsg: SportProAIMessage = {
      ...message,
      content: sanitizePayloadDeep(message.content),
    };
    conv.messages.push(safeMsg);
    if (conv.messages.length > 100) {
      conv.messages = conv.messages.slice(-100);
    }
    if (autoTitle && conv.title === 'Nueva conversación') {
      conv.title = autoTitle.slice(0, 72);
    }
    if (contextPatch) {
      conv.contextMemory = {
        ...conv.contextMemory,
        ...contextPatch,
        updatedAtISO: new Date().toISOString(),
      };
    }
    conv.updatedAtISO = new Date().toISOString();
    this.persist();
    return conv;
  }

  public resetConversationScope(
    ownerUid: string,
    convId: string,
    newInstitutionId: string,
    newInstitutionName: string,
    newMode: 'global_superadmin' | 'institution'
  ): void {
    const conv = this.getConversation(ownerUid, convId);
    if (!conv) return;
    conv.institutionId = newInstitutionId;
    conv.institutionName = newInstitutionName;
    conv.mode = newMode;
    // Clear cached entity/result memory from the previous institution to prevent cross-tenant leakage
    conv.contextMemory = {
      lastInstitutionScopeId: newInstitutionId,
      updatedAtISO: new Date().toISOString(),
    };
    this.persist();
  }
}
