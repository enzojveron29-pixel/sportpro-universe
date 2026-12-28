import { setCloudLocalItem } from './cloudLocalWrite';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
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
} from 'firebase/firestore';
import {
  ATHLONIX_STAGE3_CAPABILITIES,
  getStage3Capability,
} from '../data/athlonixStage3Catalog';
import type { SportProRole } from '../types/sportpro';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  type Stage3BatchRowInput,
  type Stage3HistoryEntry,
  type Stage3Record,
} from './athlonixStage3Pure';

export * from './athlonixStage3Pure';
// ============================================================================
export function stage3StorageKey(institutionId: string): string {
  return `athlonix_stage3_records_v1_${institutionId}`;
}

export function loadStage3LocalRecords(institutionId: string): Stage3Record[] {
  try {
    const raw = localStorage.getItem(stage3StorageKey(institutionId));
    if (raw) {
      const parsed = JSON.parse(raw) as Stage3Record[];
      if (Array.isArray(parsed)) {
        return parsed.filter((r) => r.institutionId === institutionId);
      }
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

export function saveStage3LocalRecords(institutionId: string, records: Stage3Record[]): void {
  try {
    const scoped = records.filter((r) => r.institutionId === institutionId);
    setCloudLocalItem(stage3StorageKey(institutionId), JSON.stringify(scoped));
    window.dispatchEvent(new CustomEvent('athlonix-stage3-updated', { detail: { institutionId } }));
  } catch {
    // ignore quota errors
  }
}

export function canSyncStage3ToFirestore(): boolean {
  return Boolean(auth.currentUser?.uid && auth.currentUser?.emailVerified);
}

function stripUndefinedDeep<T>(value: T): T {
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

export async function upsertStage3RecordToFirestore(record: Stage3Record): Promise<void> {
  if (!canSyncStage3ToFirestore() || !auth.currentUser) return;
  const cleanId = record.id.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `institutions/${record.institutionId}/technical_coaching_records/${cleanId}`;
  const docRef = doc(db, 'institutions', record.institutionId, 'technical_coaching_records', cleanId);

  try {
    const existingSnap = await getDoc(docRef);
    const exists = existingSnap.exists();
    const baseBody = stripUndefinedDeep({
      id: cleanId,
      institutionId: record.institutionId,
      ax03Code: record.ax03Code,
      categoryId: record.categoryId,
      title: record.title.slice(0, 200),
      status: record.status.slice(0, 64),
      privacyTier: record.privacyTier,
      clinicalRestrictionMode: record.clinicalRestrictionMode,
      ownerUid: exists ? String(existingSnap.data()?.ownerUid || auth.currentUser.uid) : auth.currentUser.uid,
      linkedUserId: record.linkedUserId || '',
      guardianUids: record.guardianUids.slice(0, 10),
      isMinorSubject: record.isMinorSubject,
      guardianConsentVerified: record.guardianConsentVerified,
      coordinatorApproved: record.coordinatorApproved,
      functionalRestrictionsSummary: (record.functionalRestrictionsSummary || '').slice(0, 600),
      payload: record.payload,
      history: record.history.slice(0, 20),
      updatedAt: serverTimestamp(),
      ...(exists ? {} : { createdAt: serverTimestamp() }),
    });

    await setDoc(docRef, baseBody, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteStage3RecordFromFirestore(
  institutionId: string,
  recordId: string
): Promise<void> {
  if (!canSyncStage3ToFirestore()) return;
  const cleanId = recordId.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `institutions/${institutionId}/technical_coaching_records/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'institutions', institutionId, 'technical_coaching_records', cleanId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribeStage3RecordsFromFirestore(
  institutionId: string,
  onRecords: (records: Stage3Record[]) => void
): () => void {
  if (!canSyncStage3ToFirestore() || !institutionId) return () => {};
  const colRef = collection(db, 'institutions', institutionId, 'technical_coaching_records');
  const q = query(colRef, orderBy('updatedAt', 'desc'), limit(200));
  const path = `institutions/${institutionId}/technical_coaching_records`;

  return onSnapshot(
    q,
    (snap) => {
      const list: Stage3Record[] = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          const code = String(data.ax03Code || 'AX-03-001');
          const cap = getStage3Capability(code);
          if (!cap) return null;
          return {
            id: String(data.id || d.id),
            institutionId: String(data.institutionId || institutionId),
            ax03Code: code,
            categoryId: cap.categoryId,
            title: String(data.title || cap.title),
            status: String(data.status || cap.workflowStates[0]),
            privacyTier: cap.privacyTier,
            clinicalRestrictionMode: cap.clinicalRestrictionMode,
            guardianUids: Array.isArray(data.guardianUids) ? data.guardianUids.map(String) : [],
            isMinorSubject: Boolean(data.isMinorSubject),
            guardianConsentVerified: Boolean(data.guardianConsentVerified),
            coordinatorApproved: Boolean(data.coordinatorApproved),
            linkedUserId: typeof data.linkedUserId === 'string' ? data.linkedUserId : undefined,
            functionalRestrictionsSummary:
              typeof data.functionalRestrictionsSummary === 'string'
                ? data.functionalRestrictionsSummary
                : undefined,
            responsibleUid: String(data.ownerUid || ''),
            responsibleName: 'Staff Institucional',
            responsibleRole: 'Director Técnico (DT)',
            ownerUid: String(data.ownerUid || ''),
            payload:
              data.payload && typeof data.payload === 'object'
                ? (data.payload as Record<string, string | number | boolean>)
                : {},
            history: Array.isArray(data.history)
              ? (data.history as Stage3HistoryEntry[])
              : [],
            createdAtISO: new Date().toISOString(),
            updatedAtISO: new Date().toISOString(),
          } as Stage3Record;
        })
        .filter((x): x is Stage3Record => Boolean(x));
      onRecords(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

// ============================================================================
// SERVER API HELPERS (MULTI-TENANT + SERVER RBAC + CLINICAL REDACTION)
// ============================================================================
export async function fetchStage3ServerRecords(params: {
  institutionId: string;
  actorUid: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  categoryId?: string;
  ax03Code?: string;
}): Promise<Stage3Record[] | null> {
  try {
    const qs = new URLSearchParams({
      institutionId: params.institutionId,
      actorUid: params.actorUid,
      actorRole: params.actorRole,
    });
    if (params.actorAx02RoleCode) qs.set('actorAx02RoleCode', params.actorAx02RoleCode);
    if (params.categoryId) qs.set('categoryId', params.categoryId);
    if (params.ax03Code) qs.set('ax03Code', params.ax03Code);

    const resp = await fetch(`/api/stage3/records?${qs.toString()}`);
    if (!resp.ok) return null;
    const data = (await resp.json()) as { records?: Stage3Record[] };
    return Array.isArray(data.records) ? data.records : null;
  } catch {
    return null;
  }
}

export async function saveStage3ServerRecord(params: {
  record: Stage3Record;
  actorUid: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage3Record; error?: string }> {
  try {
    const resp = await fetch('/api/stage3/records', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        record: params.record,
        actorUid: params.actorUid,
        actorRole: params.actorRole,
        actorAx02RoleCode: params.actorAx02RoleCode,
      }),
    });
    const data = (await resp.json()) as { record?: Stage3Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'Error validando registro en el servidor.' };
    }
    return { ok: true, record: data.record || params.record };
  } catch {
    return { ok: true, record: params.record }; // Offline-resilient fallback while preserving local+Firestore
  }
}

export async function executeStage3BulkServer(params: {
  institutionId: string;
  ax03Code: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  idempotencyKey: string;
  rows: Stage3BatchRowInput[];
}): Promise<{
  ok: boolean;
  createdCount: number;
  skippedDuplicate: boolean;
  errorCount: number;
  records: Stage3Record[];
  errors: Array<{ rowNumber: number; error: string }>;
}> {
  try {
    const resp = await fetch('/api/stage3/records/bulk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = await resp.json();
    if (!resp.ok) {
      return {
        ok: false,
        createdCount: 0,
        skippedDuplicate: false,
        errorCount: params.rows.length,
        records: [],
        errors: [{ rowNumber: 0, error: data.error || 'Error en lote masivo.' }],
      };
    }
    return data;
  } catch {
    return {
      ok: false,
      createdCount: 0,
      skippedDuplicate: false,
      errorCount: 1,
      records: [],
      errors: [{ rowNumber: 0, error: 'Sin conexión con el servidor Stage 3.' }],
    };
  }
}

// ============================================================================
// EXPORTERS (CSV & PDF)
// ============================================================================
export function exportStage3CSV(institutionName: string, records: Stage3Record[]): void {
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const headers = [
    'Código',
    'Área',
    'Título',
    'Estado',
    'Categoría/División',
    'Deportista',
    'Responsable',
    'Actualizado',
  ];
  const lines = [
    headers.map(esc).join(','),
    ...records.map((r) =>
      [
        r.ax03Code,
        r.categoryId,
        r.title,
        r.status,
        r.categoryName || 'General',
        r.personName || '-',
        `${r.responsibleName} (${r.responsibleRole})`,
        r.updatedAtISO.slice(0, 10),
      ]
        .map(esc)
        .join(',')
    ),
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ATHLONIX_Etapa3_${institutionName.replace(/\s+/g, '_')}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportStage3PDF(institutionName: string, records: Stage3Record[]): void {
  const docPdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  docPdf.setFontSize(14);
  docPdf.text(`ATHLONIX · Etapa 3 Dirección Técnica (${institutionName})`, 14, 14);
  docPdf.setFontSize(9);
  docPdf.text(
    `Registros exportados: ${records.length} · Catálogo completo: ${ATHLONIX_STAGE3_CAPABILITIES.length} capacidades · Generado: ${new Date().toLocaleDateString('es-AR')}`,
    14,
    20
  );

  autoTable(docPdf, {
    startY: 25,
    head: [['Código', 'Área', 'Título', 'Estado', 'Categoría', 'Deportista', 'Responsable', 'Fecha']],
    body: records.map((r) => [
      r.ax03Code,
      r.categoryId,
      r.title,
      r.status,
      r.categoryName || 'General',
      r.personName || '-',
      r.responsibleName,
      r.updatedAtISO.slice(0, 10),
    ]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [217, 20, 47] },
  });

  docPdf.save(`ATHLONIX_Etapa3_${institutionName.replace(/\s+/g, '_')}.pdf`);
}
