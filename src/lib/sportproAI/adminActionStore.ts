import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type {
  AIActionAuditRecord,
  AIAdminAuditFilters,
  AIAdminCategoryRecord,
  AIAdminExerciseRecord,
  AIAdminPendingAction,
} from './adminActionTypes.ts';

/* ============================================================================
 * SPORTPRO AI CENTRAL — Almacén Persistente de Acciones Administrativas
 * - Escritura atómica (.tmp -> rename) con verificación posterior real.
 * - Nunca almacena contraseñas, hashes, tokens, API keys ni datos clínicos.
 * - Historial auditable persistente ("HISTORIAL DE ACCIONES DE IA").
 * - Acciones pendientes con TTL de 30 min y consumo de un solo uso.
 * ============================================================================ */

const SENSITIVE_AUDIT_KEYS = new Set([
  'password',
  'passwordhash',
  'pass',
  'hash',
  'salt',
  'secret',
  'apikey',
  'api_key',
  'token',
  'accesstoken',
  'refreshtoken',
  'idtoken',
  'authorization',
  'bearer',
  'credential',
  'credentials',
  'receipturl',
  'bankaccount',
  'cbu',
  'cvu',
  'cardnumber',
  'cvv',
  'allergies',
  'alergias',
  'clinicalnotes',
  'medicalnotes',
  'diagnosis',
  'diagnostico',
  'medication',
  'medicamentos',
  'bloodtype',
]);

const SECRET_VALUE_RE = /\b(?:AIza[0-9A-Za-z\-_]{20,}|sk-[0-9A-Za-z\-_]{16,}|ghp_[0-9A-Za-z]{20,}|eyJ[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+)\b/g;

export function scrubAuditValue<T>(value: T, depth = 0): T {
  if (depth > 6 || value === null || value === undefined) return value;
  if (typeof value === 'string') {
    return value.replace(SECRET_VALUE_RE, '[REDACTADO]') as unknown as T;
  }
  if (typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    return value.slice(0, 60).map((item) => scrubAuditValue(item, depth + 1)) as unknown as T;
  }
  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    if (SENSITIVE_AUDIT_KEYS.has(key.toLowerCase())) continue;
    out[key] = scrubAuditValue(val, depth + 1);
  }
  return out as T;
}

function writeJsonAtomic(filePath: string, data: unknown): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  const serialized = JSON.stringify(data, null, 2);
  fs.writeFileSync(tmpPath, serialized, 'utf-8');
  fs.renameSync(tmpPath, filePath);
}

function readJsonSafe<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export class AIAdminActionStore {
  private readonly dir: string;
  private readonly historyFile: string;
  private readonly pendingFile: string;
  private readonly exercisesFile: string;
  private readonly categoriesFile: string;

  private history: AIActionAuditRecord[] = [];
  private pending: AIAdminPendingAction[] = [];
  private exercises: AIAdminExerciseRecord[] = [];
  private categories: AIAdminCategoryRecord[] = [];

  constructor(storageDir?: string) {
    this.dir = storageDir || path.join(process.cwd(), '.registration_data');
    fs.mkdirSync(this.dir, { recursive: true });
    this.historyFile = path.join(this.dir, 'ai_action_history.json');
    this.pendingFile = path.join(this.dir, 'ai_pending_actions.json');
    this.exercisesFile = path.join(this.dir, 'ai_exercises.json');
    this.categoriesFile = path.join(this.dir, 'ai_categories.json');
    this.loadAll();
  }

  private loadAll(): void {
    const h = readJsonSafe<AIActionAuditRecord[]>(this.historyFile, []);
    this.history = Array.isArray(h) ? h.slice(0, 2000) : [];
    const p = readJsonSafe<AIAdminPendingAction[]>(this.pendingFile, []);
    this.pending = Array.isArray(p) ? p.slice(0, 500) : [];
    const ex = readJsonSafe<AIAdminExerciseRecord[]>(this.exercisesFile, []);
    this.exercises = Array.isArray(ex) ? ex : [];
    const cat = readJsonSafe<AIAdminCategoryRecord[]>(this.categoriesFile, []);
    this.categories = Array.isArray(cat) ? cat : [];
  }

  /* ---- Audit History ("HISTORIAL DE ACCIONES DE IA") ---- */

  public recordAudit(
    entry: Omit<AIActionAuditRecord, 'id' | 'timestampISO'>
  ): AIActionAuditRecord {
    const record: AIActionAuditRecord = {
      id: `aiact_${crypto.randomBytes(6).toString('hex')}`,
      timestampISO: new Date().toISOString(),
      ...entry,
      beforeSnapshot: entry.beforeSnapshot ? scrubAuditValue(entry.beforeSnapshot) : null,
      afterSnapshot: entry.afterSnapshot ? scrubAuditValue(entry.afterSnapshot) : null,
      summary: scrubAuditValue(entry.summary || ''),
      errorMessage: entry.errorMessage ? scrubAuditValue(entry.errorMessage) : undefined,
    };
    this.history.unshift(record);
    if (this.history.length > 2000) {
      this.history = this.history.slice(0, 2000);
    }
    writeJsonAtomic(this.historyFile, this.history);
    return record;
  }

  public queryAudit(
    filters: AIAdminAuditFilters = {},
    scope?: { isSuperadmin: boolean; authorizedInstitutionIds: string[] }
  ): AIActionAuditRecord[] {
    const limit = Math.max(1, Math.min(300, Number(filters.limit) || 100));
    const q = (filters.search || '').trim().toLowerCase();

    return this.history
      .filter((r) => {
        if (scope && !scope.isSuperadmin) {
          if (!scope.authorizedInstitutionIds.includes(r.institutionId)) return false;
        }
        if (filters.institutionId && filters.institutionId !== 'global' && r.institutionId !== filters.institutionId) {
          return false;
        }
        if (filters.operation && r.operation !== filters.operation) return false;
        if (filters.toolName && r.toolName !== filters.toolName) return false;
        if (filters.adminUid && r.adminUid !== filters.adminUid) return false;
        if (filters.result && r.result !== filters.result) return false;
        if (filters.confirmationStatus && r.confirmationStatus !== filters.confirmationStatus) return false;
        if (q) {
          const hay = [
            r.adminName,
            r.adminRole,
            r.operation,
            r.targetLabel,
            r.targetId,
            r.toolName,
            r.summary,
            r.institutionName,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .slice(0, limit);
  }

  /* ---- Pending Confirmations / Missing-Field Forms ---- */

  public createPendingAction(
    input: Omit<AIAdminPendingAction, 'actionId' | 'status' | 'createdAtISO' | 'expiresAtISO'>
  ): AIAdminPendingAction {
    const now = Date.now();
    // Prune expired entries opportunistically
    this.pending = this.pending.filter(
      (p) => p.status === 'pending' && new Date(p.expiresAtISO).getTime() > now
    );
    const action: AIAdminPendingAction = {
      ...input,
      payload: scrubAuditValue(input.payload),
      actionId: `pnd_${crypto.randomBytes(8).toString('hex')}`,
      status: 'pending',
      createdAtISO: new Date(now).toISOString(),
      expiresAtISO: new Date(now + 30 * 60_000).toISOString(),
    };
    this.pending.unshift(action);
    if (this.pending.length > 300) {
      this.pending = this.pending.slice(0, 300);
    }
    writeJsonAtomic(this.pendingFile, this.pending);
    return action;
  }

  public getPendingAction(actionId: string): AIAdminPendingAction | null {
    const found = this.pending.find((p) => p.actionId === actionId);
    if (!found) return null;
    if (found.status === 'pending' && new Date(found.expiresAtISO).getTime() < Date.now()) {
      found.status = 'expired';
      found.resolvedAtISO = new Date().toISOString();
      writeJsonAtomic(this.pendingFile, this.pending);
    }
    return found;
  }

  public getLatestPendingForOwner(ownerUid: string, institutionId?: string): AIAdminPendingAction | null {
    const now = Date.now();
    return (
      this.pending.find(
        (p) =>
          p.ownerUid === ownerUid &&
          p.status === 'pending' &&
          new Date(p.expiresAtISO).getTime() > now &&
          (!institutionId || p.institutionId === institutionId)
      ) || null
    );
  }

  public resolvePendingAction(
    actionId: string,
    status: 'executed' | 'cancelled' | 'failed'
  ): AIAdminPendingAction | null {
    const found = this.pending.find((p) => p.actionId === actionId);
    if (!found) return null;
    found.status = status;
    found.resolvedAtISO = new Date().toISOString();
    writeJsonAtomic(this.pendingFile, this.pending);
    return found;
  }

  /* ---- Persistent Exercises Store ---- */

  public listExercises(filter?: {
    institutionId?: string;
    isSuperadmin?: boolean;
    category?: string;
    discipline?: string;
    status?: string;
    search?: string;
  }): AIAdminExerciseRecord[] {
    const q = (filter?.search || '').trim().toLowerCase();
    return this.exercises.filter((ex) => {
      if (filter && !filter.isSuperadmin && filter.institutionId) {
        if (ex.institutionId !== filter.institutionId && ex.scope !== 'global') return false;
      } else if (filter?.institutionId && filter.institutionId !== 'global') {
        if (ex.institutionId !== filter.institutionId && ex.scope !== 'global') return false;
      }
      if (filter?.category && (ex.category || '').toLowerCase() !== filter.category.toLowerCase()) {
        return false;
      }
      if (filter?.discipline && (ex.discipline || '').toLowerCase() !== filter.discipline.toLowerCase()) {
        return false;
      }
      if (filter?.status && ex.status !== filter.status) return false;
      if (q) {
        const hay = `${ex.name} ${ex.code} ${ex.discipline} ${ex.category || ''} ${ex.description || ''} ${(ex.tags || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  public getExerciseById(id: string): AIAdminExerciseRecord | null {
    return this.exercises.find((e) => e.id === id) || null;
  }

  public saveExercises(newItems: AIAdminExerciseRecord[]): AIAdminExerciseRecord[] {
    const byId = new Map(this.exercises.map((e) => [e.id, e]));
    for (const item of newItems) {
      byId.set(item.id, item);
    }
    this.exercises = Array.from(byId.values());
    writeJsonAtomic(this.exercisesFile, this.exercises);

    // Verify persistence from disk before returning
    const reread = readJsonSafe<AIAdminExerciseRecord[]>(this.exercisesFile, []);
    const verifiedIds = new Set(reread.map((e) => e.id));
    for (const item of newItems) {
      if (!verifiedIds.has(item.id)) {
        throw new Error(`No se pudo verificar la persistencia del ejercicio "${item.name}".`);
      }
    }
    return newItems.map((i) => reread.find((r) => r.id === i.id) || i);
  }

  public updateExercise(id: string, patch: Partial<AIAdminExerciseRecord>): AIAdminExerciseRecord | null {
    const idx = this.exercises.findIndex((e) => e.id === id);
    if (idx < 0) return null;
    const updated: AIAdminExerciseRecord = {
      ...this.exercises[idx],
      ...patch,
      id: this.exercises[idx].id,
      updatedAtISO: new Date().toISOString(),
    };
    this.exercises[idx] = updated;
    writeJsonAtomic(this.exercisesFile, this.exercises);

    const reread = readJsonSafe<AIAdminExerciseRecord[]>(this.exercisesFile, []);
    const persisted = reread.find((e) => e.id === id);
    if (!persisted) {
      throw new Error('No se pudo verificar la actualización del ejercicio en disco.');
    }
    return persisted;
  }

  public deleteExercise(id: string): AIAdminExerciseRecord | null {
    const idx = this.exercises.findIndex((e) => e.id === id);
    if (idx < 0) return null;
    const [removed] = this.exercises.splice(idx, 1);
    writeJsonAtomic(this.exercisesFile, this.exercises);

    const reread = readJsonSafe<AIAdminExerciseRecord[]>(this.exercisesFile, []);
    if (reread.some((e) => e.id === id)) {
      throw new Error('No se pudo confirmar la eliminación del ejercicio en disco.');
    }
    return removed;
  }

  /* ---- Persistent Categories Store ---- */

  public listCategories(filter?: { institutionId?: string; isSuperadmin?: boolean }): AIAdminCategoryRecord[] {
    return this.categories.filter((c) => {
      if (filter?.institutionId && filter.institutionId !== 'global') {
        return c.institutionId === filter.institutionId;
      }
      if (filter && !filter.isSuperadmin && filter.institutionId) {
        return c.institutionId === filter.institutionId;
      }
      return true;
    });
  }

  public getCategoryById(id: string): AIAdminCategoryRecord | null {
    return this.categories.find((c) => c.id === id) || null;
  }

  public saveCategory(record: AIAdminCategoryRecord): AIAdminCategoryRecord {
    const idx = this.categories.findIndex((c) => c.id === record.id);
    if (idx >= 0) {
      this.categories[idx] = record;
    } else {
      this.categories.unshift(record);
    }
    writeJsonAtomic(this.categoriesFile, this.categories);

    const reread = readJsonSafe<AIAdminCategoryRecord[]>(this.categoriesFile, []);
    const persisted = reread.find((c) => c.id === record.id);
    if (!persisted) {
      throw new Error(`No se pudo verificar la persistencia de la categoría "${record.name}".`);
    }
    return persisted;
  }
}
