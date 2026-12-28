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
  ATHLONIX_STAGE7_CAPABILITIES,
  getStage7Capability,
} from '../data/athlonixStage7Catalog';
import type { SportProRole } from '../types/sportpro';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  buildMinimizedStage7ExportPure,
  type Stage7AccessLogEntry,
  type Stage7BatchRowInput,
  type Stage7ConsolidatedPurchaseLine,
  type Stage7CorrectionEntry,
  type Stage7HistoryEntry,
  type Stage7RecipeVersionEntry,
  type Stage7Record,
} from './athlonixStage7Pure';
import type { FinanzasStoreState, PurchaseOrderRecord } from './finanzasUtils';
import type { InstalacionesStoreState } from './instalacionesUtils';

export * from './athlonixStage7Pure';

// ============================================================================
// PUENTES REALES CON MÓDULOS EXISTENTES (COMPRAS, INVENTARIO, ALERGIAS)
// ============================================================================
export function pushConsolidatedShoppingToComprasModule(params: {
  institutionId: string;
  actorName: string;
  supplierName: string;
  costCenter?: string;
  lines: Stage7ConsolidatedPurchaseLine[];
}): PurchaseOrderRecord | null {
  const toOrder = params.lines.filter((l) => l.netToBuyGrams > 0);
  if (toOrder.length === 0) return null;

  const storageKey = `sportpro_finanzas_v2_${params.institutionId}`;
  let store: FinanzasStoreState;
  try {
    const raw = localStorage.getItem(storageKey);
    store = raw
      ? (JSON.parse(raw) as FinanzasStoreState)
      : ({ ledger: [], purchaseOrders: [], suppliers: [], budgets: [] } as unknown as FinanzasStoreState);
  } catch {
    store = { ledger: [], purchaseOrders: [], suppliers: [], budgets: [] } as unknown as FinanzasStoreState;
  }

  const totalAmount = toOrder.reduce((acc, row) => acc + row.estimatedOrderCostARS, 0);
  const topConcept = toOrder
    .slice(0, 4)
    .map((l) => `${l.foodName.split('(')[0].trim()} ${l.netToBuyKg}kg`)
    .join(' + ');
  const nowISO = new Date().toISOString();

  const po: PurchaseOrderRecord = {
    id: `po_ax07_${Date.now()}`,
    code: `OC-COC-${String((store.purchaseOrders?.length || 0) + 1).padStart(3, '0')}`,
    dateISO: nowISO.slice(0, 10),
    supplierName: params.supplierName || store.suppliers?.[0]?.name || 'Proveedor Alimentario Institucional',
    concept: `Compras Cocina (${toOrder.length} ítems): ${topConcept}`,
    costCenter: params.costCenter || 'Cocina & Comedor Deportivo',
    amount: totalAmount,
    status: 'Aprobada',
  };

  const nextStore: FinanzasStoreState = {
    ...store,
    purchaseOrders: [po, ...(store.purchaseOrders || [])],
  };
  try {
    setCloudLocalItem(storageKey, JSON.stringify(nextStore));
    window.dispatchEvent(new CustomEvent('sportpro-finanzas-updated', { detail: { institutionId: params.institutionId } }));
  } catch {
    // ignore quota
  }
  return po;
}

export function loadFoodStockForStage7Shopping(institutionId: string): Array<{
  sku: string;
  name: string;
  qty: number;
  minStock: number;
}> {
  const storageKey = `sportpro_instalaciones_v2_${institutionId}`;
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const store = JSON.parse(raw) as InstalacionesStoreState;
    return (store.inventoryItems || []).map((it) => ({
      sku: it.sku,
      name: it.name,
      qty: it.qty,
      minStock: it.minStock,
    }));
  } catch {
    return [];
  }
}

export interface Stage7OperationalAllergyTicket {
  recordId: string;
  operationalLabel: string;
  source: string;
  validatedBy: string;
  updatedAtISO: string;
}

export function extractSanitizedKitchenDietLabels(records: Stage7Record[]): Stage7OperationalAllergyTicket[] {
  return records
    .filter(
      (r) =>
        r.ax07Code === 'AX-07-064' ||
        r.ax07Code === 'AX-07-065' ||
        r.ax07Code === 'AX-07-037' ||
        r.ax07Code === 'AX-07-075'
    )
    .map((r) => ({
      recordId: r.id,
      operationalLabel: String(
        r.payload.operationalKitchenLabel ||
          r.payload.kitchenSafeSummary ||
          r.payload.detectedAllergens ||
          r.payload.operationalAllergyCounts ||
          'Adaptación alimentaria autorizada'
      ),
      source: r.foodDataSource || 'Validación nutricional declarada',
      validatedBy: r.validatedByName || 'Lic. en Nutrición',
      updatedAtISO: r.updatedAtISO,
    }));
}

// ============================================================================
// PERSISTENCIA: LOCALSTORAGE + EXPRESS API (/api/stage7/*) + FIRESTORE
// ============================================================================
export function stage7StorageKey(institutionId: string): string {
  return `athlonix_stage7_records_v1_${institutionId}`;
}

export function loadStage7LocalRecords(institutionId: string): Stage7Record[] {
  try {
    const raw = localStorage.getItem(stage7StorageKey(institutionId));
    if (raw) {
      const parsed = JSON.parse(raw) as Stage7Record[];
      if (Array.isArray(parsed)) {
        return parsed.filter((r) => r.institutionId === institutionId);
      }
    }
  } catch {
    // ignore storage read error
  }
  return [];
}

export function saveStage7LocalRecords(institutionId: string, records: Stage7Record[]): void {
  try {
    const scoped = records.filter((r) => r.institutionId === institutionId);
    setCloudLocalItem(stage7StorageKey(institutionId), JSON.stringify(scoped));
    window.dispatchEvent(new CustomEvent('athlonix-stage7-updated', { detail: { institutionId } }));
  } catch {
    // ignore quota error
  }
}

export function canSyncStage7ToFirestore(): boolean {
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

export async function upsertStage7RecordToFirestore(record: Stage7Record): Promise<void> {
  if (!canSyncStage7ToFirestore() || !auth.currentUser) return;
  const cleanId = record.id.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `institutions/${record.institutionId}/food_operations_records/${cleanId}`;
  const docRef = doc(db, 'institutions', record.institutionId, 'food_operations_records', cleanId);

  try {
    const existingSnap = await getDoc(docRef);
    const exists = existingSnap.exists();
    const existingData = existingSnap.data() as Record<string, unknown> | undefined;

    if (exists && existingData?.isLocked === true) {
      const correctionPatch = stripUndefinedDeep({
        corrections: (record.corrections || []).slice(0, 25),
        versionHistory: (record.versionHistory || []).slice(0, 20),
        accessLogs: (record.accessLogs || []).slice(0, 30),
        history: (record.history || []).slice(0, 30),
        updatedAt: serverTimestamp(),
      });
      await setDoc(docRef, correctionPatch, { merge: true });
      return;
    }

    const baseBody = stripUndefinedDeep({
      id: cleanId,
      institutionId: record.institutionId,
      ax07Code: record.ax07Code,
      categoryId: record.categoryId,
      sedeName: (record.sedeName || 'Sede Central').slice(0, 120),
      discipline: (record.discipline || 'General').slice(0, 120),
      teamOrDelegation: (record.teamOrDelegation || '').slice(0, 120),
      athleteId: (record.athleteId || '').slice(0, 128),
      athleteName: (record.athleteName || '').slice(0, 140),
      status: record.status.slice(0, 64),
      privacyTier: record.privacyTier,
      protectionLevel: record.protectionLevel,
      ownerUid: exists ? String(existingData?.ownerUid || auth.currentUser.uid) : auth.currentUser.uid,
      isMinor: Boolean(record.isMinor),
      guardianVerified: Boolean(record.guardianVerified),
      guardianConsentVerified: Boolean(record.guardianConsentVerified),
      nutritionApproved: Boolean(record.nutritionApproved),
      foodDataSource: (record.foodDataSource || '').slice(0, 200),
      validatedByName: (record.validatedByName || '').slice(0, 140),
      photoReferenceUrl: (record.photoReferenceUrl || '').slice(0, 300),
      isLocked: Boolean(record.isLocked),
      payload: record.payload || {},
      versionNumber: Number(record.versionNumber || 1),
      versionHistory: (record.versionHistory || []).slice(0, 20),
      corrections: (record.corrections || []).slice(0, 25),
      accessLogs: (record.accessLogs || []).slice(0, 30),
      history: (record.history || []).slice(0, 30),
      updatedAt: serverTimestamp(),
      ...(exists ? {} : { createdAt: serverTimestamp() }),
    });

    await setDoc(docRef, baseBody, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteStage7RecordFromFirestore(
  institutionId: string,
  recordId: string
): Promise<void> {
  if (!canSyncStage7ToFirestore()) return;
  const cleanId = recordId.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `institutions/${institutionId}/food_operations_records/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'institutions', institutionId, 'food_operations_records', cleanId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribeStage7RecordsFromFirestore(
  institutionId: string,
  onRecords: (records: Stage7Record[]) => void
): () => void {
  if (!canSyncStage7ToFirestore() || !institutionId) return () => {};
  const colRef = collection(db, 'institutions', institutionId, 'food_operations_records');
  const q = query(colRef, orderBy('updatedAt', 'desc'), limit(200));
  const path = `institutions/${institutionId}/food_operations_records`;

  return onSnapshot(
    q,
    (snap) => {
      const list: Stage7Record[] = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          const code = String(data.ax07Code || 'AX-07-001');
          const cap = getStage7Capability(code);
          if (!cap) return null;
          return {
            id: String(data.id || d.id),
            institutionId: String(data.institutionId || institutionId),
            ax07Code: code,
            categoryId: cap.categoryId,
            sedeName: typeof data.sedeName === 'string' ? data.sedeName : 'Sede Central',
            discipline: typeof data.discipline === 'string' ? data.discipline : 'General',
            teamOrDelegation:
              typeof data.teamOrDelegation === 'string' ? data.teamOrDelegation : undefined,
            athleteId: typeof data.athleteId === 'string' ? data.athleteId : undefined,
            athleteName: typeof data.athleteName === 'string' ? data.athleteName : undefined,
            status: String(data.status || cap.workflowStates[0]),
            privacyTier: cap.privacyTier,
            protectionLevel: cap.protectionLevel,
            isMinor: Boolean(data.isMinor),
            guardianVerified: Boolean(data.guardianVerified),
            guardianConsentVerified: Boolean(data.guardianConsentVerified),
            nutritionApproved: Boolean(data.nutritionApproved),
            foodDataSource: typeof data.foodDataSource === 'string' ? data.foodDataSource : undefined,
            validatedByName: typeof data.validatedByName === 'string' ? data.validatedByName : undefined,
            photoReferenceUrl:
              typeof data.photoReferenceUrl === 'string' ? data.photoReferenceUrl : undefined,
            isLocked: Boolean(data.isLocked),
            payload:
              data.payload && typeof data.payload === 'object'
                ? (data.payload as Record<string, unknown>)
                : {},
            versionNumber: Number(data.versionNumber || 1),
            versionHistory: Array.isArray(data.versionHistory)
              ? (data.versionHistory as Stage7RecipeVersionEntry[])
              : [],
            corrections: Array.isArray(data.corrections)
              ? (data.corrections as Stage7CorrectionEntry[])
              : [],
            accessLogs: Array.isArray(data.accessLogs)
              ? (data.accessLogs as Stage7AccessLogEntry[])
              : [],
            history: Array.isArray(data.history) ? (data.history as Stage7HistoryEntry[]) : [],
            createdByUid: String(data.ownerUid || ''),
            createdByName: String(data.validatedByName || 'Cocina Institucional'),
            createdByRole: 'Nutricionista',
            createdAtISO: new Date().toISOString(),
            updatedAtISO: new Date().toISOString(),
          } as Stage7Record;
        })
        .filter((x): x is Stage7Record => Boolean(x));
      onRecords(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

// ============================================================================
// SERVER API HELPERS (/api/stage7/*)
// ============================================================================
export async function fetchStage7ServerRecords(params: {
  institutionId: string;
  actorUid: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  categoryId?: string;
  ax07Code?: string;
}): Promise<Stage7Record[] | null> {
  try {
    const qs = new URLSearchParams({
      institutionId: params.institutionId,
      actorUid: params.actorUid,
      actorRole: params.actorRole,
    });
    if (params.actorAx02RoleCode) qs.set('actorAx02RoleCode', params.actorAx02RoleCode);
    if (params.categoryId) qs.set('categoryId', params.categoryId);
    if (params.ax07Code) qs.set('ax07Code', params.ax07Code);

    const resp = await fetch(`/api/stage7/records?${qs.toString()}`);
    if (!resp.ok) return null;
    const data = (await resp.json()) as { records?: Stage7Record[] };
    return Array.isArray(data.records) ? data.records : null;
  } catch {
    return null;
  }
}

export async function saveStage7ServerRecord(params: {
  record: Stage7Record;
  actorUid: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage7Record; error?: string }> {
  try {
    const resp = await fetch('/api/stage7/records', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = (await resp.json()) as { record?: Stage7Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'Error validando registro en el servidor.' };
    }
    return { ok: true, record: data.record || params.record };
  } catch {
    return { ok: true, record: params.record };
  }
}

export async function lockStage7RecordOnServer(params: {
  recordId: string;
  institutionId: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
}): Promise<{ ok: boolean; record?: Stage7Record; error?: string }> {
  try {
    const resp = await fetch(`/api/stage7/records/${encodeURIComponent(params.recordId)}/lock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = (await resp.json()) as { record?: Stage7Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo cerrar ni bloquear el registro.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true };
  }
}

export async function appendStage7CorrectionOnServer(params: {
  recordId: string;
  institutionId: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  reason: string;
  correctionText: string;
}): Promise<{ ok: boolean; record?: Stage7Record; error?: string }> {
  try {
    const resp = await fetch(
      `/api/stage7/records/${encodeURIComponent(params.recordId)}/corrections`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      }
    );
    const data = (await resp.json()) as { record?: Stage7Record; error?: string };
    if (!resp.ok) {
      return { ok: false, error: data.error || 'No se pudo registrar la enmienda.' };
    }
    return { ok: true, record: data.record };
  } catch {
    return { ok: true };
  }
}

export async function executeStage7BulkServer(params: {
  institutionId: string;
  ax07Code: string;
  actorUid: string;
  actorName: string;
  actorRole: SportProRole;
  actorAx02RoleCode?: string;
  idempotencyKey: string;
  rows: Stage7BatchRowInput[];
}): Promise<{
  ok: boolean;
  createdCount: number;
  skippedDuplicate: boolean;
  errorCount: number;
  records: Stage7Record[];
  errors: Array<{ rowNumber: number; error: string }>;
}> {
  try {
    const resp = await fetch('/api/stage7/records/bulk', {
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
      errors: [{ rowNumber: 0, error: 'Sin conexión con el servidor Stage 7.' }],
    };
  }
}

// ============================================================================
// EXPORTADORES MINIMIZADOS (CSV & PDF)
// ============================================================================
export function exportStage7MinimizedCSV(
  institutionName: string,
  records: Stage7Record[],
  viewer: { uid: string; institutionId: string; role: SportProRole | string; ax02Code?: string }
): void {
  const rows = buildMinimizedStage7ExportPure(records, viewer);
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const headers = [
    'Código',
    'Área',
    'Título / Preparación',
    'Sede',
    'Disciplina',
    'Estado',
    'Fuente Declarada',
    'Validado Por',
    'Síntesis Operativa',
    'Fecha',
  ];
  const lines = [
    headers.map(esc).join(','),
    ...rows.map((r) =>
      [
        r.ax07Code,
        r.categoria,
        r.titulo,
        r.sede,
        r.disciplina,
        r.estado,
        r.fuenteDatos,
        r.validadoPor,
        r.resumenCalculado,
        r.fechaActualizacion,
      ]
        .map(esc)
        .join(',')
    ),
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ATHLONIX_Etapa7_Cocina_Comedor_Calidad_${institutionName.replace(/\s+/g, '_')}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportStage7MinimizedPDF(
  institutionName: string,
  records: Stage7Record[],
  viewer: { uid: string; institutionId: string; role: SportProRole | string; ax02Code?: string }
): void {
  const rows = buildMinimizedStage7ExportPure(records, viewer);
  const docPdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  docPdf.setFontSize(14);
  docPdf.text(
    `ATHLONIX · Etapa 7 Cocina, Comedor, Viajes y Calidad Alimentaria (${institutionName})`,
    14,
    14
  );
  docPdf.setFontSize(8);
  docPdf.text(
    `Registros visibles (minimizados): ${rows.length} · Catálogo: ${ATHLONIX_STAGE7_CAPABILITIES.length} funciones · ${rows[0]?.avisoNoDiagnostico || ''}`,
    14,
    20,
    { maxWidth: 265 }
  );

  autoTable(docPdf, {
    startY: 28,
    head: [['Código', 'Área', 'Título', 'Sede', 'Estado', 'Fuente', 'Validado Por', 'Resumen']],
    body: rows.map((r) => [
      r.ax07Code,
      r.categoria,
      r.titulo,
      r.sede,
      r.estado,
      r.fuenteDatos,
      r.validadoPor,
      r.resumenCalculado,
    ]),
    styles: { fontSize: 7.5 },
    headStyles: { fillColor: [249, 115, 22] },
  });

  docPdf.save(`ATHLONIX_Etapa7_Cocina_Comedor_${institutionName.replace(/\s+/g, '_')}.pdf`);
}
