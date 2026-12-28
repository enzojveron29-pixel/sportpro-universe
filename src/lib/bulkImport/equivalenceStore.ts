import { setCloudLocalItem } from '../cloudLocalWrite';
import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { auth, db, getAuthBearerToken } from '../firebase';
import { normalizeLookupToken, sanitizeSafeDocId } from './securitySanitizer';
import type {
  BulkImportHistoryRecord,
  BulkImportModuleId,
  EquivalenceRule,
} from './types';

function getEquivStorageKey(institutionId: string): string {
  return `sportpro_bulk_equiv_v1_${institutionId}`;
}

function getHistoryStorageKey(institutionId: string): string {
  return `sportpro_bulk_history_v1_${institutionId}`;
}

function canWriteFirestore(): boolean {
  return Boolean(auth.currentUser?.uid && auth.currentUser?.emailVerified);
}

export function loadLocalEquivalenceRules(institutionId: string): EquivalenceRule[] {
  try {
    const raw = localStorage.getItem(getEquivStorageKey(institutionId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as EquivalenceRule[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalEquivalenceRules(institutionId: string, rules: EquivalenceRule[]): void {
  try {
    setCloudLocalItem(getEquivStorageKey(institutionId), JSON.stringify(rules.slice(0, 400)));
  } catch {
    // non-blocking
  }
}

export async function fetchEquivalenceRules(institutionId: string): Promise<EquivalenceRule[]> {
  const local = loadLocalEquivalenceRules(institutionId);
  const map = new Map<string, EquivalenceRule>();
  local.forEach((r) => map.set(r.id, r));

  // Fetch from Firestore if verified
  if (canWriteFirestore()) {
    try {
      const snap = await getDocs(
        query(
          collection(db, 'institutions', institutionId, 'bulk_import_equivalences'),
          where('institutionId', '==', institutionId),
          limit(200)
        )
      );
      snap.docs.forEach((d) => {
        const data = d.data();
        const p = (data.payload || data) as Record<string, unknown>;
        const rule: EquivalenceRule = {
          id: d.id,
          institutionId,
          ownerUid: String(data.ownerUid || ''),
          moduleId: (p.moduleId as BulkImportModuleId | '*') || '*',
          targetField: String(p.targetField || ''),
          sourceValueNormalized: String(p.sourceValueNormalized || ''),
          sourceValueDisplay: String(p.sourceValueDisplay || data.title || ''),
          targetEntityId: String(p.targetEntityId || ''),
          targetEntityLabel: String(p.targetEntityLabel || ''),
          createdAt: String(p.createdAtISO || new Date().toISOString()),
          updatedAt: String(p.updatedAtISO || new Date().toISOString()),
        };
        if (rule.targetField && rule.targetEntityId) {
          map.set(rule.id, rule);
        }
      });
    } catch {
      // ignore fallback to server/local
    }
  }

  // Fetch from server API if bearer token available
  try {
    const token = await getAuthBearerToken();
    if (token) {
      const resp = await fetch(
        `/api/bulk-import/equivalences?institutionId=${encodeURIComponent(institutionId)}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (resp.ok) {
        const payload = (await resp.json().catch(() => ({}))) as {
          equivalences?: EquivalenceRule[];
        };
        if (Array.isArray(payload.equivalences)) {
          payload.equivalences.forEach((r) => map.set(r.id, r));
        }
      }
    }
  } catch {
    // non-blocking
  }

  const merged = Array.from(map.values());
  saveLocalEquivalenceRules(institutionId, merged);
  return merged;
}

export async function saveEquivalenceRule(params: {
  institutionId: string;
  ownerUid: string;
  moduleId: BulkImportModuleId | '*';
  targetField: string;
  sourceValueDisplay: string;
  targetEntityId: string;
  targetEntityLabel: string;
}): Promise<EquivalenceRule> {
  const normalized = normalizeLookupToken(params.sourceValueDisplay);
  const now = new Date().toISOString();
  const id = sanitizeSafeDocId(
    `eq_${params.targetField}_${normalized}`.slice(0, 96)
  );
  const firebaseUid = auth.currentUser?.uid || params.ownerUid || 'system';

  const rule: EquivalenceRule = {
    id,
    institutionId: params.institutionId,
    ownerUid: firebaseUid,
    moduleId: params.moduleId,
    targetField: params.targetField,
    sourceValueNormalized: normalized,
    sourceValueDisplay: params.sourceValueDisplay.trim().slice(0, 120),
    targetEntityId: params.targetEntityId.slice(0, 120),
    targetEntityLabel: params.targetEntityLabel.slice(0, 140),
    createdAt: now,
    updatedAt: now,
  };

  const existing = loadLocalEquivalenceRules(params.institutionId);
  const next = [rule, ...existing.filter((r) => r.id !== rule.id)];
  saveLocalEquivalenceRules(params.institutionId, next);

  if (canWriteFirestore() && auth.currentUser?.uid) {
    try {
      await setDoc(
        doc(db, 'institutions', params.institutionId, 'bulk_import_equivalences', rule.id),
        {
          id: rule.id,
          institutionId: params.institutionId,
          ownerUid: auth.currentUser.uid,
          recordType: 'bulk_equivalence',
          title: `${rule.sourceValueDisplay} -> ${rule.targetEntityLabel}`.slice(0, 150),
          status: 'active',
          payload: {
            moduleId: rule.moduleId,
            targetField: rule.targetField,
            sourceValueNormalized: rule.sourceValueNormalized,
            sourceValueDisplay: rule.sourceValueDisplay,
            targetEntityId: rule.targetEntityId,
            targetEntityLabel: rule.targetEntityLabel,
            createdAtISO: rule.createdAt,
            updatedAtISO: rule.updatedAt,
          },
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }
      );
    } catch {
      // non-blocking fallback to server API
    }
  }

  try {
    const token = await getAuthBearerToken();
    if (token) {
      await fetch('/api/bulk-import/equivalences', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(rule),
      });
    }
  } catch {
    // non-blocking
  }

  return rule;
}

export function loadLocalImportHistory(institutionId: string): BulkImportHistoryRecord[] {
  try {
    const raw = localStorage.getItem(getHistoryStorageKey(institutionId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BulkImportHistoryRecord[]) : [];
  } catch {
    return [];
  }
}

export async function fetchImportHistory(
  institutionId: string
): Promise<BulkImportHistoryRecord[]> {
  const local = loadLocalImportHistory(institutionId);
  const map = new Map<string, BulkImportHistoryRecord>();
  local.forEach((h) => map.set(h.id, h));

  if (canWriteFirestore()) {
    try {
      const snap = await getDocs(
        query(
          collection(db, 'institutions', institutionId, 'bulk_import_history'),
          where('institutionId', '==', institutionId),
          orderBy('createdAt', 'desc'),
          limit(50)
        )
      );
      snap.docs.forEach((d) => {
        const data = d.data();
        const p = (data.payload || data) as Record<string, unknown>;
        const rec: BulkImportHistoryRecord = {
          id: d.id,
          institutionId,
          actorUid: String(p.actorUid || data.ownerUid || ''),
          actorName: String(p.actorName || ''),
          moduleId: (p.moduleId as BulkImportModuleId) || 'padron_central',
          fileName: String(p.fileName || data.title || ''),
          totalRows: Number(p.totalRows || 0),
          createdCount: Number(p.createdCount || 0),
          updatedCount: Number(p.updatedCount || 0),
          skippedCount: Number(p.skippedCount || 0),
          rejectedCount: Number(p.rejectedCount || 0),
          relationsCreated: Number(p.relationsCreated || 0),
          status: (p.status as BulkImportHistoryRecord['status']) || 'completed',
          createdAt: String(p.createdAtISO || new Date().toISOString()),
        };
        map.set(d.id, rec);
      });
    } catch {
      // ignore
    }
  }

  try {
    const token = await getAuthBearerToken();
    if (token) {
      const resp = await fetch(
        `/api/bulk-import/history?institutionId=${encodeURIComponent(institutionId)}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (resp.ok) {
        const payload = (await resp.json().catch(() => ({}))) as {
          history?: BulkImportHistoryRecord[];
        };
        if (Array.isArray(payload.history)) {
          payload.history.forEach((h) => map.set(h.id, h));
        }
      }
    }
  } catch {
    // non-blocking
  }

  return Array.from(map.values()).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
}

export async function recordImportHistory(
  record: BulkImportHistoryRecord
): Promise<void> {
  const existing = loadLocalImportHistory(record.institutionId);
  const next = [record, ...existing.filter((h) => h.id !== record.id)].slice(0, 60);
  try {
    setCloudLocalItem(getHistoryStorageKey(record.institutionId), JSON.stringify(next));
  } catch {
    // non-blocking
  }

  if (canWriteFirestore() && auth.currentUser?.uid) {
    try {
      await setDoc(
        doc(db, 'institutions', record.institutionId, 'bulk_import_history', record.id),
        {
          id: record.id,
          institutionId: record.institutionId,
          ownerUid: auth.currentUser.uid,
          recordType: 'bulk_history',
          title: `${record.moduleId} · ${record.fileName}`.slice(0, 150),
          status: record.status,
          payload: {
            actorUid: record.actorUid,
            actorName: record.actorName,
            moduleId: record.moduleId,
            fileName: record.fileName,
            totalRows: record.totalRows,
            createdCount: record.createdCount,
            updatedCount: record.updatedCount,
            skippedCount: record.skippedCount,
            rejectedCount: record.rejectedCount,
            relationsCreated: record.relationsCreated,
            status: record.status,
            createdAtISO: record.createdAt,
          },
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }
      );
    } catch {
      // non-blocking
    }
  }

  try {
    const token = await getAuthBearerToken();
    if (token) {
      await fetch('/api/bulk-import/history', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(record),
      });
    }
  } catch {
    // non-blocking
  }
}
