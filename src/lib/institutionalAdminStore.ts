import { setCloudLocalItem } from './cloudLocalWrite';
import { useCallback, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  EMPTY_ADMIN_BUNDLE,
  createDefaultIdentityFromInstitution,
} from './institutionalAdminPure';
import type {
  AdminAutomationRule,
  AdminDashboardPrefs,
  AdminRecordKind,
  AgreementPartnerRecord,
  AuthorityRecord,
  CustomAdminRoleRecord,
  DamageReportRecord,
  FinanceAccountRecord,
  GovernanceVoteRecord,
  InstitutionalAdminBundle,
  InstitutionalDocumentRecord,
  InstitutionalIdentityConfig,
  InstitutionalRiskRecord,
  InstitutionalSeasonRecord,
  InvoiceReceiptRecord,
  MemberServiceRecord,
  PaymentPlanRuleRecord,
  PermissionAuditEntry,
  QuoteComparisonRecord,
  RegulationAcceptanceRecord,
  RegulationDocRecord,
  ResponsibilityTaskRecord,
  RoleDelegationRecord,
  SecurityIncidentRecord,
  StaffEvaluationRecord,
  SupplierEvalRecord,
} from '../types/institutionalAdmin';
import type { Institution, SportProRole } from '../types/sportpro';
import { isLeadershipRole } from './personasFirestore';

export const ADMIN_STORE_UPDATED_EVENT = 'sportpro-institutional-admin-updated';

function sanitizeId(raw: string): string {
  const cleaned = (raw || '').replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  return cleaned || `adm_${Date.now()}`;
}

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) return value;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) out[k] = stripUndefined(v);
    }
    return out as T;
  }
  return value;
}

export function getAdminStorageKey(institutionId: string): string {
  return `sportpro_inst_admin_v1_${sanitizeId(institutionId)}`;
}

export function loadLocalAdminBundle(institutionId: string): InstitutionalAdminBundle {
  if (typeof window === 'undefined' || !institutionId) return EMPTY_ADMIN_BUNDLE;
  try {
    const raw = window.localStorage.getItem(getAdminStorageKey(institutionId));
    if (!raw) return EMPTY_ADMIN_BUNDLE;
    const p = JSON.parse(raw) as Partial<InstitutionalAdminBundle>;
    return {
      identity: p.identity ?? null,
      authorities: Array.isArray(p.authorities) ? p.authorities : [],
      votes: Array.isArray(p.votes) ? p.votes : [],
      regulations: Array.isArray(p.regulations) ? p.regulations : [],
      acceptances: Array.isArray(p.acceptances) ? p.acceptances : [],
      seasons: Array.isArray(p.seasons) ? p.seasons : [],
      customRoles: Array.isArray(p.customRoles) ? p.customRoles : [],
      delegations: Array.isArray(p.delegations) ? p.delegations : [],
      permissionAudits: Array.isArray(p.permissionAudits) ? p.permissionAudits : [],
      staffEvaluations: Array.isArray(p.staffEvaluations) ? p.staffEvaluations : [],
      financeAccounts: Array.isArray(p.financeAccounts) ? p.financeAccounts : [],
      paymentPlans: Array.isArray(p.paymentPlans) ? p.paymentPlans : [],
      invoices: Array.isArray(p.invoices) ? p.invoices : [],
      quoteComparisons: Array.isArray(p.quoteComparisons) ? p.quoteComparisons : [],
      supplierEvals: Array.isArray(p.supplierEvals) ? p.supplierEvals : [],
      documents: Array.isArray(p.documents) ? p.documents : [],
      damageReports: Array.isArray(p.damageReports) ? p.damageReports : [],
      agreements: Array.isArray(p.agreements) ? p.agreements : [],
      memberServices: Array.isArray(p.memberServices) ? p.memberServices : [],
      securityIncidents: Array.isArray(p.securityIncidents) ? p.securityIncidents : [],
      risks: Array.isArray(p.risks) ? p.risks : [],
      tasks: Array.isArray(p.tasks) ? p.tasks : [],
      automations: Array.isArray(p.automations) ? p.automations : [],
      prefs: p.prefs ?? null,
    };
  } catch {
    return EMPTY_ADMIN_BUNDLE;
  }
}

export function saveLocalAdminBundle(institutionId: string, bundle: InstitutionalAdminBundle): void {
  if (typeof window === 'undefined' || !institutionId) return;
  try {
    setCloudLocalItem(
      getAdminStorageKey(institutionId),
      JSON.stringify(stripUndefined(bundle))
    );
  } catch {
    // ignore storage quota
  }
}

export function canSyncAdminToFirestore(): boolean {
  return Boolean(auth.currentUser?.uid && auth.currentUser?.emailVerified);
}

export async function saveInstitutionalAdminRecord(params: {
  institutionId: string;
  id: string;
  recordKind: AdminRecordKind;
  title: string;
  status: string;
  payload: Record<string, unknown>;
}): Promise<void> {
  if (!canSyncAdminToFirestore() || !auth.currentUser || !params.institutionId) return;
  const cleanInst = sanitizeId(params.institutionId);
  const cleanId = sanitizeId(params.id);
  const path = `institutions/${cleanInst}/institutional_admin/${cleanId}`;
  const ref = doc(db, 'institutions', cleanInst, 'institutional_admin', cleanId);

  const rawPayload = stripUndefined(params.payload);
  const safePayload = Object.fromEntries(Object.entries(rawPayload).slice(0, 45));
  const safeTitle = (params.title || 'Registro institucional').slice(0, 240);
  const safeStatus = (params.status || 'Activo').slice(0, 64);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        title: safeTitle,
        status: safeStatus,
        payload: safePayload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: cleanId,
        institutionId: cleanInst,
        recordKind: params.recordKind,
        title: safeTitle,
        status: safeStatus,
        isLocked: false,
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

export async function deleteInstitutionalAdminRecord(
  institutionId: string,
  recordId: string
): Promise<void> {
  if (!canSyncAdminToFirestore() || !institutionId) return;
  const cleanInst = sanitizeId(institutionId);
  const cleanId = sanitizeId(recordId);
  const path = `institutions/${cleanInst}/institutional_admin/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'institutions', cleanInst, 'institutional_admin', cleanId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

function upsertArrayItem<T extends { id: string }>(list: T[], item: T): T[] {
  const idx = list.findIndex((x) => x.id === item.id);
  if (idx >= 0) {
    const copy = [...list];
    copy[idx] = item;
    return copy;
  }
  return [item, ...list];
}

export function useInstitutionalAdminStore(
  institution: Institution,
  effectiveRole: SportProRole
) {
  const instId = institution.id;
  const [bundle, setBundle] = useState<InstitutionalAdminBundle>(() =>
    loadLocalAdminBundle(instId)
  );
  const [syncReady, setSyncReady] = useState(false);

  useEffect(() => {
    setBundle(loadLocalAdminBundle(instId));
    setSyncReady(false);
  }, [instId]);

  useEffect(() => {
    const onFactoryReset = () => {
      setBundle(EMPTY_ADMIN_BUNDLE);
    };
    window.addEventListener('sportpro-factory-reset', onFactoryReset);
    return () => window.removeEventListener('sportpro-factory-reset', onFactoryReset);
  }, []);

  useEffect(() => {
    if (!instId || !canSyncAdminToFirestore() || !isLeadershipRole(effectiveRole)) {
      return;
    }
    const cleanInst = sanitizeId(instId);
    const q = query(
      collection(db, 'institutions', cleanInst, 'institutional_admin'),
      limit(250)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        if (snap.empty) {
          setSyncReady(true);
          return;
        }
        setBundle((prev) => {
          const next: InstitutionalAdminBundle = {
            ...prev,
            authorities: [...prev.authorities],
            votes: [...prev.votes],
            regulations: [...prev.regulations],
            acceptances: [...prev.acceptances],
            seasons: [...prev.seasons],
            customRoles: [...prev.customRoles],
            delegations: [...prev.delegations],
            permissionAudits: [...prev.permissionAudits],
            staffEvaluations: [...prev.staffEvaluations],
            financeAccounts: [...prev.financeAccounts],
            paymentPlans: [...prev.paymentPlans],
            invoices: [...prev.invoices],
            quoteComparisons: [...prev.quoteComparisons],
            supplierEvals: [...prev.supplierEvals],
            documents: [...prev.documents],
            damageReports: [...prev.damageReports],
            agreements: [...prev.agreements],
            memberServices: [...prev.memberServices],
            securityIncidents: [...prev.securityIncidents],
            risks: [...prev.risks],
            tasks: [...prev.tasks],
            automations: [...prev.automations],
          };

          snap.docs.forEach((d) => {
            const raw = d.data() as {
              id?: string;
              recordKind?: AdminRecordKind;
              payload?: Record<string, unknown>;
            };
            const p = raw.payload;
            const kind = raw.recordKind;
            if (!p || !kind) return;
            switch (kind) {
              case 'identity_profile':
                next.identity = p as unknown as InstitutionalIdentityConfig;
                break;
              case 'authority':
                next.authorities = upsertArrayItem(next.authorities, p as unknown as AuthorityRecord);
                break;
              case 'governance_vote':
                next.votes = upsertArrayItem(next.votes, p as unknown as GovernanceVoteRecord);
                break;
              case 'regulation':
                next.regulations = upsertArrayItem(next.regulations, p as unknown as RegulationDocRecord);
                break;
              case 'regulation_acceptance':
                next.acceptances = upsertArrayItem(next.acceptances, p as unknown as RegulationAcceptanceRecord);
                break;
              case 'season':
                next.seasons = upsertArrayItem(next.seasons, p as unknown as InstitutionalSeasonRecord);
                break;
              case 'custom_role':
                next.customRoles = upsertArrayItem(next.customRoles, p as unknown as CustomAdminRoleRecord);
                break;
              case 'role_delegation':
                next.delegations = upsertArrayItem(next.delegations, p as unknown as RoleDelegationRecord);
                break;
              case 'permission_audit':
                next.permissionAudits = upsertArrayItem(next.permissionAudits, p as unknown as PermissionAuditEntry);
                break;
              case 'staff_evaluation':
                next.staffEvaluations = upsertArrayItem(next.staffEvaluations, p as unknown as StaffEvaluationRecord);
                break;
              case 'finance_account':
                next.financeAccounts = upsertArrayItem(next.financeAccounts, p as unknown as FinanceAccountRecord);
                break;
              case 'payment_plan':
                next.paymentPlans = upsertArrayItem(next.paymentPlans, p as unknown as PaymentPlanRuleRecord);
                break;
              case 'invoice_receipt':
                next.invoices = upsertArrayItem(next.invoices, p as unknown as InvoiceReceiptRecord);
                break;
              case 'quote_comparison':
                next.quoteComparisons = upsertArrayItem(next.quoteComparisons, p as unknown as QuoteComparisonRecord);
                break;
              case 'supplier_eval':
                next.supplierEvals = upsertArrayItem(next.supplierEvals, p as unknown as SupplierEvalRecord);
                break;
              case 'institutional_doc':
                next.documents = upsertArrayItem(next.documents, p as unknown as InstitutionalDocumentRecord);
                break;
              case 'damage_report':
                next.damageReports = upsertArrayItem(next.damageReports, p as unknown as DamageReportRecord);
                break;
              case 'agreement':
                next.agreements = upsertArrayItem(next.agreements, p as unknown as AgreementPartnerRecord);
                break;
              case 'member_service':
                next.memberServices = upsertArrayItem(next.memberServices, p as unknown as MemberServiceRecord);
                break;
              case 'security_incident':
                next.securityIncidents = upsertArrayItem(next.securityIncidents, p as unknown as SecurityIncidentRecord);
                break;
              case 'risk_item':
                next.risks = upsertArrayItem(next.risks, p as unknown as InstitutionalRiskRecord);
                break;
              case 'responsibility_task':
                next.tasks = upsertArrayItem(next.tasks, p as unknown as ResponsibilityTaskRecord);
                break;
              case 'automation_rule':
                next.automations = upsertArrayItem(next.automations, p as unknown as AdminAutomationRule);
                break;
              case 'dashboard_prefs':
                next.prefs = p as unknown as AdminDashboardPrefs;
                break;
            }
          });
          saveLocalAdminBundle(instId, next);
          return next;
        });
        setSyncReady(true);
      },
      (err) => {
        console.warn('Admin Firestore snapshot warning:', err.message);
        setSyncReady(true);
      }
    );
    return () => unsub();
  }, [instId, effectiveRole]);

  const effectiveIdentity: InstitutionalIdentityConfig =
    bundle.identity ?? createDefaultIdentityFromInstitution(institution);

  const commitBundle = useCallback(
    (updater: (prev: InstitutionalAdminBundle) => InstitutionalAdminBundle) => {
      setBundle((prev) => {
        const next = updater(prev);
        saveLocalAdminBundle(instId, next);
        return next;
      });
    },
    [instId]
  );

  const saveRecord = useCallback(
    async <T extends { id: string }>(
      kind: AdminRecordKind,
      title: string,
      status: string,
      item: T,
      updater: (prev: InstitutionalAdminBundle) => InstitutionalAdminBundle
    ) => {
      commitBundle(updater);
      await saveInstitutionalAdminRecord({
        institutionId: instId,
        id: item.id,
        recordKind: kind,
        title,
        status,
        payload: item as unknown as Record<string, unknown>,
      });
    },
    [commitBundle, instId]
  );

  const removeRecord = useCallback(
    async (
      recordId: string,
      updater: (prev: InstitutionalAdminBundle) => InstitutionalAdminBundle
    ) => {
      commitBundle(updater);
      await deleteInstitutionalAdminRecord(instId, recordId);
    },
    [commitBundle, instId]
  );

  const replaceEntireBundle = useCallback(
    (nextBundle: InstitutionalAdminBundle) => {
      setBundle(nextBundle);
      saveLocalAdminBundle(instId, nextBundle);
    },
    [instId]
  );

  return {
    bundle,
    effectiveIdentity,
    syncReady,
    saveRecord,
    removeRecord,
    commitBundle,
    replaceEntireBundle,
  };
}
