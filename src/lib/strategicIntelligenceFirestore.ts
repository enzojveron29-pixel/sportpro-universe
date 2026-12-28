import { setCloudLocalItem } from './cloudLocalWrite';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import type { SportProRole } from '../types/sportpro';
import type {
  StrategicAIReport,
  StrategicAuditEntry,
  StrategicImpactEval,
  StrategicKPI,
  StrategicObjective,
  StrategicPermissionEntry,
  StrategicProject,
  StrategicScenario,
  StrategicScopeType,
  StrategicTask,
  StrategicToolItem,
  StrategicWorkspace,
} from '../types/strategicIntelligence';

export type StrategicDocKind =
  | 'workspace'
  | 'tool_item'
  | 'objective'
  | 'project'
  | 'task'
  | 'kpi'
  | 'impact'
  | 'ai_brief'
  | 'scenario'
  | 'permission';

export interface StrategicLocalBundle {
  workspaces: StrategicWorkspace[];
  toolItems: StrategicToolItem[];
  objectives: StrategicObjective[];
  projects: StrategicProject[];
  tasks: StrategicTask[];
  kpis: StrategicKPI[];
  impacts: StrategicImpactEval[];
  scenarios: StrategicScenario[];
  aiReports: StrategicAIReport[];
  permissions: StrategicPermissionEntry[];
  audits: StrategicAuditEntry[];
}

export const EMPTY_STRATEGIC_BUNDLE: StrategicLocalBundle = {
  workspaces: [],
  toolItems: [],
  objectives: [],
  projects: [],
  tasks: [],
  kpis: [],
  impacts: [],
  scenarios: [],
  aiReports: [],
  permissions: [],
  audits: [],
};

export function canSyncStrategicToFirestore(): boolean {
  return Boolean(auth.currentUser?.uid && auth.currentUser?.emailVerified);
}

export function sanitizeFirestoreId(raw: string): string {
  const cleaned = (raw || '').replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  return cleaned || `st_${Date.now()}`;
}

export function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) {
      return value;
    }
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

export function getStrategicStorageKey(institutionId: string): string {
  return `sportpro_strategic_hub_v1_${sanitizeFirestoreId(institutionId)}`;
}

export function loadLocalStrategicBundle(institutionId: string): StrategicLocalBundle {
  if (typeof window === 'undefined' || !institutionId) return EMPTY_STRATEGIC_BUNDLE;
  try {
    const raw = window.localStorage.getItem(getStrategicStorageKey(institutionId));
    if (!raw) return EMPTY_STRATEGIC_BUNDLE;
    const parsed = JSON.parse(raw) as Partial<StrategicLocalBundle>;
    return {
      workspaces: Array.isArray(parsed.workspaces) ? parsed.workspaces : [],
      toolItems: Array.isArray(parsed.toolItems) ? parsed.toolItems : [],
      objectives: Array.isArray(parsed.objectives) ? parsed.objectives : [],
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      kpis: Array.isArray(parsed.kpis) ? parsed.kpis : [],
      impacts: Array.isArray(parsed.impacts) ? parsed.impacts : [],
      scenarios: Array.isArray(parsed.scenarios) ? parsed.scenarios : [],
      aiReports: Array.isArray(parsed.aiReports) ? parsed.aiReports : [],
      permissions: Array.isArray(parsed.permissions) ? parsed.permissions : [],
      audits: Array.isArray(parsed.audits) ? parsed.audits : [],
    };
  } catch {
    return EMPTY_STRATEGIC_BUNDLE;
  }
}

export function saveLocalStrategicBundle(
  institutionId: string,
  bundle: StrategicLocalBundle
): void {
  if (typeof window === 'undefined' || !institutionId) return;
  try {
    setCloudLocalItem(
      getStrategicStorageKey(institutionId),
      JSON.stringify(stripUndefinedDeep(bundle))
    );
  } catch {
    // Ignore storage quota errors cleanly
  }
}

function clampPayloadKeys(rawPayload: Record<string, unknown>): Record<string, unknown> {
  const cleaned = stripUndefinedDeep(rawPayload);
  const entries = Object.entries(cleaned).slice(0, 45);
  return Object.fromEntries(entries);
}

export async function saveStrategicRecord(params: {
  institutionId: string;
  id: string;
  workspaceId: string;
  docKind: StrategicDocKind;
  toolId?: string;
  title: string;
  status: string;
  isLocked: boolean;
  payload: Record<string, unknown>;
}): Promise<void> {
  if (!canSyncStrategicToFirestore() || !auth.currentUser) return;

  const cleanInst = sanitizeFirestoreId(params.institutionId);
  const cleanId = sanitizeFirestoreId(params.id);
  const path = `institutions/${cleanInst}/strategic_hub/${cleanId}`;
  const ref = doc(db, 'institutions', cleanInst, 'strategic_hub', cleanId);

  const safeWorkspaceId = sanitizeFirestoreId(params.workspaceId || 'global');
  const safeToolId = (params.toolId || 'none').slice(0, 64);
  const safeTitle = (params.title || 'Registro estratégico').slice(0, 240);
  const safeStatus = (params.status || 'Activo').slice(0, 64);
  const safePayload = clampPayloadKeys(params.payload);

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        toolId: safeToolId,
        title: safeTitle,
        status: safeStatus,
        isLocked: Boolean(params.isLocked),
        payload: safePayload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: cleanId,
        institutionId: cleanInst,
        workspaceId: safeWorkspaceId,
        docKind: params.docKind,
        toolId: safeToolId,
        title: safeTitle,
        status: safeStatus,
        isLocked: Boolean(params.isLocked),
        payload: safePayload,
        ownerUid: auth.currentUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteStrategicRecord(
  institutionId: string,
  recordId: string
): Promise<void> {
  if (!canSyncStrategicToFirestore()) return;
  const cleanInst = sanitizeFirestoreId(institutionId);
  const cleanId = sanitizeFirestoreId(recordId);
  const path = `institutions/${cleanInst}/strategic_hub/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'institutions', cleanInst, 'strategic_hub', cleanId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveStrategicPermission(
  institutionId: string,
  entry: StrategicPermissionEntry
): Promise<void> {
  const permId = `perm_${sanitizeFirestoreId(entry.targetUid)}`;
  await saveStrategicRecord({
    institutionId,
    id: permId,
    workspaceId: 'global',
    docKind: 'permission',
    toolId: 'permission',
    title: entry.targetName || entry.targetUid,
    status: 'Activo',
    isLocked: false,
    payload: {
      id: permId,
      institutionId,
      targetUid: entry.targetUid,
      targetName: entry.targetName,
      targetRole: entry.targetRole,
      scopeType: entry.scopeType,
      scopeId: entry.scopeId,
      canView: Boolean(entry.canView),
      canEdit: Boolean(entry.canEdit),
      canApprove: Boolean(entry.canApprove),
      canDelete: Boolean(entry.canDelete),
      grantedByName: entry.grantedByName,
      updatedAtISO: entry.updatedAtISO,
    },
  });
}

export async function appendStrategicAudit(params: {
  institutionId: string;
  workspaceId: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  authorizedBy: string;
}): Promise<StrategicAuditEntry> {
  const now = new Date().toISOString();
  const auditId = sanitizeFirestoreId(
    `aud_st_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
  );
  const entry: StrategicAuditEntry = {
    id: auditId,
    institutionId: params.institutionId,
    workspaceId: params.workspaceId,
    actorUid: params.actorUid,
    actorName: params.actorName,
    actorRole: params.actorRole,
    action: params.action,
    targetType: params.targetType,
    targetId: params.targetId,
    details: params.details,
    authorizedBy: params.authorizedBy,
    createdAtISO: now,
  };

  if (canSyncStrategicToFirestore() && auth.currentUser) {
    const cleanInst = sanitizeFirestoreId(params.institutionId);
    const path = `institutions/${cleanInst}/audit_logs/${auditId}`;
    const packedDetails = `[${params.targetType}:${params.targetId}] ${params.details} (Aut: ${params.authorizedBy})`.slice(
      0,
      500
    );
    try {
      await setDoc(doc(db, 'institutions', cleanInst, 'audit_logs', auditId), {
        id: auditId,
        institutionId: cleanInst,
        actorUid: auth.currentUser.uid,
        actorName: (params.actorName || 'Usuario').slice(0, 120),
        action: (params.action || 'Operación Estratégica').slice(0, 80),
        moduleId: 'inteligencia_estrategica',
        details: packedDetails,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      // Surface warning without breaking offline-first UI flow
      console.warn('Firestore strategic audit write warning:', path, err);
    }
  }

  return entry;
}

export function subscribeStrategicHub(
  institutionId: string,
  onData: (bundle: Omit<StrategicLocalBundle, 'audits'>) => void,
  onError?: (err: Error) => void
): () => void {
  if (!canSyncStrategicToFirestore() || !institutionId) {
    return () => {};
  }
  const cleanInst = sanitizeFirestoreId(institutionId);
  const colRef = collection(db, 'institutions', cleanInst, 'strategic_hub');
  const q = query(colRef, orderBy('updatedAt', 'desc'), limit(400));

  return onSnapshot(
    q,
    (snap) => {
      const workspaces: StrategicWorkspace[] = [];
      const toolItems: StrategicToolItem[] = [];
      const objectives: StrategicObjective[] = [];
      const projects: StrategicProject[] = [];
      const tasks: StrategicTask[] = [];
      const kpis: StrategicKPI[] = [];
      const impacts: StrategicImpactEval[] = [];
      const scenarios: StrategicScenario[] = [];
      const aiReports: StrategicAIReport[] = [];
      const permissions: StrategicPermissionEntry[] = [];

      for (const d of snap.docs) {
        const raw = d.data() as Record<string, unknown>;
        const kind = raw.docKind as StrategicDocKind | undefined;
        const payload =
          raw.payload && typeof raw.payload === 'object'
            ? (raw.payload as Record<string, unknown>)
            : {};

        switch (kind) {
          case 'workspace':
            workspaces.push({
              ...(payload as unknown as StrategicWorkspace),
              id: String(raw.id || d.id),
              institutionId: String(raw.institutionId || cleanInst),
              title: String(raw.title || payload.title || 'Plan Estratégico'),
              status: (raw.status as StrategicWorkspace['status']) || 'Borrador',
              isLocked: Boolean(raw.isLocked),
            });
            break;
          case 'tool_item':
            toolItems.push({
              ...(payload as unknown as StrategicToolItem),
              id: String(raw.id || d.id),
              institutionId: String(raw.institutionId || cleanInst),
              workspaceId: String(raw.workspaceId || payload.workspaceId || ''),
              title: String(raw.title || payload.title || ''),
              status: String(raw.status || payload.status || 'Activo'),
            });
            break;
          case 'objective':
            objectives.push({
              ...(payload as unknown as StrategicObjective),
              id: String(raw.id || d.id),
              institutionId: String(raw.institutionId || cleanInst),
              workspaceId: String(raw.workspaceId || payload.workspaceId || ''),
              title: String(raw.title || payload.title || ''),
              status: (raw.status as StrategicObjective['status']) || 'Planificado',
              isLocked: Boolean(raw.isLocked),
            });
            break;
          case 'project':
            projects.push({
              ...(payload as unknown as StrategicProject),
              id: String(raw.id || d.id),
              institutionId: String(raw.institutionId || cleanInst),
              workspaceId: String(raw.workspaceId || payload.workspaceId || ''),
              title: String(raw.title || payload.title || ''),
              status: (raw.status as StrategicProject['status']) || 'Planificado',
              isLocked: Boolean(raw.isLocked),
            });
            break;
          case 'task':
            tasks.push({
              ...(payload as unknown as StrategicTask),
              id: String(raw.id || d.id),
              institutionId: String(raw.institutionId || cleanInst),
              workspaceId: String(raw.workspaceId || payload.workspaceId || ''),
              title: String(raw.title || payload.title || ''),
              status: (raw.status as StrategicTask['status']) || 'Pendiente',
            });
            break;
          case 'kpi':
            kpis.push({
              ...(payload as unknown as StrategicKPI),
              id: String(raw.id || d.id),
              institutionId: String(raw.institutionId || cleanInst),
              workspaceId: String(raw.workspaceId || payload.workspaceId || ''),
              name: String(raw.title || payload.name || ''),
            });
            break;
          case 'impact':
            impacts.push({
              ...(payload as unknown as StrategicImpactEval),
              id: String(raw.id || d.id),
              institutionId: String(raw.institutionId || cleanInst),
              workspaceId: String(raw.workspaceId || payload.workspaceId || ''),
              targetTitle: String(raw.title || payload.targetTitle || ''),
            });
            break;
          case 'scenario':
            scenarios.push({
              ...(payload as unknown as StrategicScenario),
              id: String(raw.id || d.id),
              institutionId: String(raw.institutionId || cleanInst),
              workspaceId: String(raw.workspaceId || payload.workspaceId || ''),
              name: String(raw.title || payload.name || ''),
            });
            break;
          case 'ai_brief':
            aiReports.push({
              ...(payload as unknown as StrategicAIReport),
              id: String(raw.id || d.id),
              title: String(raw.title || payload.title || ''),
            });
            break;
          case 'permission':
            permissions.push({
              ...(payload as unknown as StrategicPermissionEntry),
              id: String(raw.id || d.id),
              institutionId: String(raw.institutionId || cleanInst),
            });
            break;
          default:
            break;
        }
      }

      onData({
        workspaces,
        toolItems,
        objectives,
        projects,
        tasks,
        kpis,
        impacts,
        scenarios,
        aiReports,
        permissions,
      });
    },
    (error) => {
      if (onError) {
        onError(error);
      } else {
        console.warn('Strategic Hub Firestore listener:', error.message);
      }
    }
  );
}

export function subscribeStrategicAuditLogs(
  institutionId: string,
  onLogs: (entries: StrategicAuditEntry[]) => void
): () => void {
  if (!canSyncStrategicToFirestore() || !institutionId) {
    return () => {};
  }
  const cleanInst = sanitizeFirestoreId(institutionId);
  const colRef = collection(db, 'institutions', cleanInst, 'audit_logs');
  const q = query(colRef, orderBy('createdAt', 'desc'), limit(120));

  return onSnapshot(
    q,
    (snap) => {
      const entries: StrategicAuditEntry[] = [];
      for (const d of snap.docs) {
        const data = d.data() as Record<string, unknown>;
        if (data.moduleId !== 'inteligencia_estrategica') continue;
        const ts = data.createdAt as { toDate?: () => Date } | undefined;
        entries.push({
          id: String(data.id || d.id),
          institutionId: String(data.institutionId || cleanInst),
          workspaceId: 'inst',
          actorUid: String(data.actorUid || ''),
          actorName: String(data.actorName || 'Usuario'),
          actorRole: 'Staff',
          action: String(data.action || 'Operación'),
          targetType: 'Estrategia',
          targetId: String(data.id || d.id),
          details: String(data.details || ''),
          authorizedBy: String(data.actorName || 'Autorizado'),
          createdAtISO: ts && typeof ts.toDate === 'function' ? ts.toDate().toISOString() : new Date().toISOString(),
        });
      }
      onLogs(entries);
    },
    (error) => {
      console.warn('Strategic Audit Firestore listener:', error.message);
    }
  );
}

const LEADERSHIP_ROLES: SportProRole[] = [
  'Superadmin',
  'Presidente',
  'Administrador',
  'Dueño de Gimnasio',
];
const STAFF_ROLES: SportProRole[] = [
  ...LEADERSHIP_ROLES,
  'Profesor',
  'Entrenador',
  'Director Técnico (DT)',
  'Preparador Físico',
  'Nutricionista',
  'Fisioterapeuta',
];

export interface EffectiveStrategicPermissions {
  canView: boolean;
  canEdit: boolean;
  canApprove: boolean;
  canDelete: boolean;
  canManagePermissions: boolean;
}

export function resolveUserStrategicPermissions(params: {
  role: SportProRole;
  uid: string;
  permissions: StrategicPermissionEntry[];
  scopeType: StrategicScopeType;
  scopeId: string;
}): EffectiveStrategicPermissions {
  const { role, uid, permissions, scopeType, scopeId } = params;
  if (LEADERSHIP_ROLES.includes(role)) {
    return {
      canView: true,
      canEdit: true,
      canApprove: true,
      canDelete: true,
      canManagePermissions: true,
    };
  }

  const explicit =
    permissions.find(
      (p) => p.targetUid === uid && p.scopeType === scopeType && p.scopeId === scopeId
    ) ||
    permissions.find((p) => p.targetUid === uid && p.scopeType === 'institucion') ||
    permissions.find((p) => p.targetUid === uid);

  const isStaff = STAFF_ROLES.includes(role);
  if (explicit) {
    return {
      canView: explicit.canView,
      canEdit: explicit.canEdit,
      canApprove: explicit.canApprove,
      canDelete: explicit.canDelete,
      canManagePermissions: false,
    };
  }

  return {
    canView: isStaff,
    canEdit: isStaff,
    canApprove: false,
    canDelete: false,
    canManagePermissions: false,
  };
}
