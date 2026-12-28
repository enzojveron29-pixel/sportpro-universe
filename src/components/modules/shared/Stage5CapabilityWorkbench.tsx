import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BookOpen,
  Calculator,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  HeartPulse,
  History,
  Layers,
  Lock,
  Plus,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import {
  ATHLONIX_STAGE5_CAPABILITIES,
  ATHLONIX_STAGE5_CATEGORIES,
  Ax05CapabilityProfile,
  Ax05CategoryId,
  STAGE5_BODY_MAP_ZONES,
  STAGE5_CONSENT_TEMPLATES,
  STAGE5_FUNCTIONAL_SCALES,
  STAGE5_REGION_ROUTES,
  STAGE5_VALIDATED_EXERCISES,
  getStage5Capability,
} from '../../../data/athlonixStage5Catalog';
import {
  Stage5BatchPreviewResult,
  Stage5BatchRowInput,
  Stage5Record,
  appendClinicalCorrectionPure,
  appendCorrectionOnServer,
  buildStage5BatchPreviewPure,
  canSyncStage5ToFirestore,
  closeAndLockStage5NotePure,
  computeStage5AnalyticsPure,
  computeStage5DerivedMetricsPure,
  deleteStage5RecordFromFirestore,
  evaluateStage5AccessPure,
  executeStage5BulkServer,
  exportStage5MinimizedCSV,
  exportStage5MinimizedPDF,
  fetchStage5ServerRecords,
  isDerivedClinicalViewerStage5Pure,
  isKineClinicalAuthorStage5Pure,
  loadStage5LocalRecords,
  lockStage5RecordOnServer,
  maskDniPure,
  pushStage5FunctionalGuidanceToTrainingLab,
  sanitizeStage5RecordForViewerPure,
  saveStage5LocalRecords,
  saveStage5ServerRecord,
  subscribeStage5RecordsFromFirestore,
  transitionStage5WorkflowPure,
  upsertStage5RecordToFirestore,
  validateStage5DraftPure,
} from '../../../lib/athlonixStage5Service';
import { CLINICAL_NON_DIAGNOSTIC_DISCLAIMER } from '../../../lib/athlonixValidation';
import { useUnifiedCategoryRegistry } from '../../../lib/unifiedCategorySync';
import {
  ModernEmptyState,
  ModernSegmentedTabs,
  ModernWorkspaceHeader,
} from './ModernFunctionKit';

export interface Stage5CapabilityWorkbenchProps {
  defaultCategoryIds?: Ax05CategoryId[];
  filterHostModuleId?: string;
  title?: string;
  subtitle?: string;
  showAuditMatrix?: boolean;
  lockedCapabilityCodes?: string[];
  compactMode?: boolean;
  selectedAthleteName?: string;
  selectedAthleteId?: string;
}

const SEVERITY_STYLE: Record<'ok' | 'warning' | 'alert', string> = {
  ok: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  warning: 'border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  alert: 'border-rose-500/40 bg-rose-500/12 text-rose-700 dark:text-rose-300',
};

export const Stage5CapabilityWorkbench: React.FC<Stage5CapabilityWorkbenchProps> = ({
  defaultCategoryIds,
  filterHostModuleId,
  title = 'Kinesiología, Rehabilitación y Retorno Deportivo',
  subtitle = 'Evaluación kinésica, medición funcional, planes domiciliarios, 10 rutas por región corporal, RTW, documentación clínica bloqueada e interdisciplina.',
  showAuditMatrix = true,
  lockedCapabilityCodes,
  compactMode = false,
  selectedAthleteName,
  selectedAthleteId,
}) => {
  const {
    user,
    effectiveRole,
    activeAx02Role,
    activeInstitution,
    addNotification,
    logAudit,
  } = useSportPro();

  const instId = activeInstitution.id;
  const viewerUid = user?.uid || 'anon';
  const viewerName = user?.displayName || 'Profesional Kinesiología';
  const viewerAx02Code = activeAx02Role?.code;
  const isHealthAuthor = isKineClinicalAuthorStage5Pure(effectiveRole, viewerAx02Code);
  const isDerivedViewer = isDerivedClinicalViewerStage5Pure(viewerAx02Code);
  const canViewClinicalDetails = isHealthAuthor || isDerivedViewer;
  const isStaffMember =
    effectiveRole !== 'Atleta/Deportista' &&
    effectiveRole !== 'Alumno' &&
    effectiveRole !== 'Usuario general';

  const { categories: unifiedCategories } = useUnifiedCategoryRegistry(instId);

  const scopedCategories = useMemo(() => {
    if (defaultCategoryIds && defaultCategoryIds.length > 0) {
      return ATHLONIX_STAGE5_CATEGORIES.filter((c) => defaultCategoryIds.includes(c.id));
    }
    return ATHLONIX_STAGE5_CATEGORIES;
  }, [defaultCategoryIds]);

  const scopedCapabilities = useMemo(() => {
    return ATHLONIX_STAGE5_CAPABILITIES.filter((cap) => {
      if (lockedCapabilityCodes && lockedCapabilityCodes.length > 0) {
        return lockedCapabilityCodes.includes(cap.code);
      }
      if (defaultCategoryIds && defaultCategoryIds.length > 0) {
        return defaultCategoryIds.includes(cap.categoryId);
      }
      if (filterHostModuleId) {
        return cap.hostModuleId === filterHostModuleId;
      }
      return true;
    });
  }, [defaultCategoryIds, filterHostModuleId, lockedCapabilityCodes]);

  const [viewMode, setViewMode] = useState<'operacion' | 'herramientas' | 'rutas' | 'auditoria'>('operacion');
  const [selectedCategoryId, setSelectedCategoryId] = useState<Ax05CategoryId | 'ALL'>(
    () => (defaultCategoryIds && defaultCategoryIds.length === 1 ? defaultCategoryIds[0] : 'ALL')
  );
  const [selectedCapCode, setSelectedCapCode] = useState<string>(
    () => scopedCapabilities[0]?.code || 'AX-05-001'
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [records, setRecords] = useState<Stage5Record[]>(() => loadStage5LocalRecords(instId));
  const [loadingServer, setLoadingServer] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: 'success' | 'error' | 'warning';
    text: string;
  } | null>(null);

  // Interactive Body Map & Symptom Simulators (Tab Herramientas)
  const [selectedBodyZoneId, setSelectedBodyZoneId] = useState<string>(STAGE5_BODY_MAP_ZONES[10].id);
  const [simPainRest, setSimPainRest] = useState(2);
  const [simPainLoad, setSimPainLoad] = useState(4);
  const [simAffHop, setSimAffHop] = useState(168);
  const [simHealthyHop, setSimHealthyHop] = useState(182);

  // Composer Modal State
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftPersonName, setDraftPersonName] = useState(selectedAthleteName || '');
  const [draftPersonId, setDraftPersonId] = useState(selectedAthleteId || '');
  const [draftPersonDni, setDraftPersonDni] = useState('');
  const [draftCategoryName, setDraftCategoryName] = useState('Primera División');
  const [draftSedeName, setDraftSedeName] = useState(
    activeInstitution.branches?.[0]?.name || 'Consultorio Central'
  );
  const [draftIsMinor, setDraftIsMinor] = useState(false);
  const [draftGuardianConsent, setDraftGuardianConsent] = useState(false);
  const [draftCoordinatorApproved, setDraftCoordinatorApproved] = useState(false);
  const [draftFunctionalSummary, setDraftFunctionalSummary] = useState('');
  const [draftClinicalPrivate, setDraftClinicalPrivate] = useState('');
  const [draftExternalUrl, setDraftExternalUrl] = useState('');
  const [draftPayload, setDraftPayload] = useState<Record<string, string | number | boolean>>({});

  // Additive Clinical Correction Modal (AX-05-080)
  const [correctionRecord, setCorrectionRecord] = useState<Stage5Record | null>(null);
  const [correctionReason, setCorrectionReason] = useState('');
  const [correctionAddendum, setCorrectionAddendum] = useState('');

  // History / Access Trail Modal (AX-05-072 / AX-05-074)
  const [trailRecord, setTrailRecord] = useState<Stage5Record | null>(null);

  // Batch Dry-Run Modal
  const [batchOpen, setBatchOpen] = useState(false);
  const [batchCode, setBatchCode] = useState('AX-05-011');
  const [batchRawText, setBatchRawText] = useState('');
  const [batchPreview, setBatchPreview] = useState<Stage5BatchPreviewResult | null>(null);
  const [batchLoading, setBatchLoading] = useState(false);

  const selectedCapability = useMemo(
    () => getStage5Capability(selectedCapCode) || scopedCapabilities[0] || ATHLONIX_STAGE5_CAPABILITIES[0],
    [selectedCapCode, scopedCapabilities]
  );

  // Reload per institution + Server sync + Firestore live sync
  useEffect(() => {
    setRecords(loadStage5LocalRecords(instId));
    setDraftSedeName(activeInstitution.branches?.[0]?.name || 'Consultorio Central');

    let cancelled = false;
    setLoadingServer(true);
    void fetchStage5ServerRecords({
      institutionId: instId,
      actorUid: viewerUid,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
    })
      .then((serverRecs) => {
        if (cancelled || !serverRecs || serverRecs.length === 0) return;
        setRecords((prev) => {
          const map = new Map<string, Stage5Record>();
          prev.forEach((r) => map.set(r.id, r));
          serverRecs.forEach((r) => map.set(r.id, r));
          const merged = Array.from(map.values()).sort((a, b) =>
            b.updatedAtISO.localeCompare(a.updatedAtISO)
          );
          saveStage5LocalRecords(instId, merged);
          return merged;
        });
      })
      .finally(() => {
        if (!cancelled) setLoadingServer(false);
      });

    const unsub = canSyncStage5ToFirestore()
      ? subscribeStage5RecordsFromFirestore(instId, (fsRecords) => {
          if (fsRecords.length === 0) return;
          setRecords((prev) => {
            const map = new Map<string, Stage5Record>();
            prev.forEach((r) => map.set(r.id, r));
            fsRecords.forEach((r) => map.set(r.id, r));
            const merged = Array.from(map.values()).sort((a, b) =>
              b.updatedAtISO.localeCompare(a.updatedAtISO)
            );
            saveStage5LocalRecords(instId, merged);
            return merged;
          });
        })
      : () => {};

    const onUpdated = (ev: Event) => {
      const custom = ev as CustomEvent<{ institutionId: string }>;
      if (custom.detail?.institutionId === instId) {
        setRecords(loadStage5LocalRecords(instId));
      }
    };
    window.addEventListener('athlonix-stage5-updated', onUpdated as EventListener);

    return () => {
      cancelled = true;
      unsub();
      window.removeEventListener('athlonix-stage5-updated', onUpdated as EventListener);
    };
  }, [instId, viewerUid, effectiveRole, viewerAx02Code, activeInstitution.branches]);

  useEffect(() => {
    if (scopedCapabilities.length > 0 && !scopedCapabilities.some((c) => c.code === selectedCapCode)) {
      setSelectedCapCode(scopedCapabilities[0].code);
    }
  }, [scopedCapabilities, selectedCapCode]);

  const visibleRecords = useMemo(() => {
    const scopedCodes = new Set(scopedCapabilities.map((c) => c.code));
    const q = searchTerm.trim().toLowerCase();

    return records
      .filter((r) => r.institutionId === instId)
      .filter((r) => scopedCodes.has(r.ax05Code))
      .filter((r) => selectedCategoryId === 'ALL' || r.categoryId === selectedCategoryId)
      .filter((r) => {
        if (!q) return true;
        return (
          r.ax05Code.toLowerCase().includes(q) ||
          r.title.toLowerCase().includes(q) ||
          (r.personName || '').toLowerCase().includes(q) ||
          r.status.toLowerCase().includes(q)
        );
      })
      .map((r) => {
        const cap = getStage5Capability(r.ax05Code);
        if (!cap) return null;
        const access = evaluateStage5AccessPure({
          capability: cap,
          viewerRole: effectiveRole,
          viewerAx02RoleCode: viewerAx02Code,
          viewerUid,
          viewerInstitutionId: instId,
          recordInstitutionId: r.institutionId,
          recordPrivacyTier: r.privacyTier,
          recordProtectionLevel: r.clinicalProtectionLevel,
          recordOwnerUid: r.ownerUid,
          recordLinkedUserId: r.linkedUserId,
          recordGuardianUids: r.guardianUids,
          treatingClinicianUid: r.treatingClinicianUid,
          authorizedClinicianUids: r.authorizedClinicianUids,
          isMinorSubject: r.isMinorSubject,
          guardianConsentVerified: r.guardianConsentVerified,
          coordinatorApproved: r.coordinatorApproved,
          isLocked: r.isLocked,
        });
        if (!access.allowed) return null;
        return {
          record: sanitizeStage5RecordForViewerPure(r, effectiveRole, viewerAx02Code),
          access,
          cap,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [
    records,
    instId,
    scopedCapabilities,
    selectedCategoryId,
    searchTerm,
    viewerUid,
    effectiveRole,
    viewerAx02Code,
  ]);

  const analytics = useMemo(
    () => computeStage5AnalyticsPure(visibleRecords.map((x) => x.record)),
    [visibleRecords]
  );

  const filteredAuditCapabilities = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return scopedCapabilities.filter((cap) => {
      if (selectedCategoryId !== 'ALL' && cap.categoryId !== selectedCategoryId) return false;
      if (!q) return true;
      return (
        cap.title.toLowerCase().includes(q) ||
        cap.description.toLowerCase().includes(q)
      );
    });
  }, [scopedCapabilities, selectedCategoryId, searchTerm]);

  const openComposer = (
    cap: Ax05CapabilityProfile,
    existing?: Stage5Record,
    prefillPayload?: Record<string, string | number | boolean>,
    prefillTitle?: string
  ) => {
    setSelectedCapCode(cap.code);
    if (existing) {
      setEditingRecordId(existing.id);
      setDraftTitle(existing.title);
      setDraftPersonName(existing.personName || '');
      setDraftPersonId(existing.personId || '');
      setDraftPersonDni('');
      setDraftCategoryName(existing.categoryName || 'Primera División');
      setDraftSedeName(existing.sedeName || 'Consultorio Central');
      setDraftIsMinor(existing.isMinorSubject);
      setDraftGuardianConsent(existing.guardianConsentVerified);
      setDraftCoordinatorApproved(existing.coordinatorApproved);
      setDraftFunctionalSummary(existing.functionalRestrictionsSummary || '');
      setDraftClinicalPrivate(existing.clinicalPrivateNotes || '');
      setDraftExternalUrl(existing.externalReportUrl || '');
      setDraftPayload({ ...existing.payload });
    } else {
      setEditingRecordId(null);
      const defaults: Record<string, string | number | boolean> = {};
      cap.fields.forEach((f) => {
        if (f.defaultValue !== undefined) defaults[f.key] = f.defaultValue;
        else if (f.type === 'number') defaults[f.key] = 0;
        else if (f.type === 'boolean') defaults[f.key] = false;
        else defaults[f.key] = '';
      });
      if (prefillPayload) {
        Object.assign(defaults, prefillPayload);
      }
      setDraftTitle(prefillTitle || `${cap.title}${selectedAthleteName ? ` — ${selectedAthleteName}` : ''}`);
      setDraftPersonName(selectedAthleteName || '');
      setDraftPersonId(selectedAthleteId || '');
      setDraftPersonDni('');
      setDraftCategoryName(unifiedCategories[0]?.name || 'Primera División');
      setDraftSedeName(activeInstitution.branches?.[0]?.name || 'Consultorio Central');
      setDraftIsMinor(false);
      setDraftGuardianConsent(false);
      setDraftCoordinatorApproved(true);
      setDraftFunctionalSummary('');
      setDraftClinicalPrivate('');
      setDraftExternalUrl('');
      setDraftPayload(defaults);
    }
    setFeedbackBanner(null);
    setComposerOpen(true);
  };

  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    const cap = selectedCapability;
    const existingRec = editingRecordId ? records.find((r) => r.id === editingRecordId) : undefined;
    const check = validateStage5DraftPure(cap, {
      title: draftTitle,
      institutionId: instId,
      isMinorSubject: draftIsMinor,
      guardianConsentVerified: draftGuardianConsent,
      responsibleRole: effectiveRole,
      responsibleAx02RoleCode: viewerAx02Code,
      clinicalPrivateNotes: draftClinicalPrivate,
      externalReportUrl: draftExternalUrl,
      isLockedExisting: Boolean(existingRec?.isLocked),
      payload: draftPayload,
    });

    if (!check.valid) {
      setFeedbackBanner({ type: 'error', text: check.errors[0] });
      return;
    }

    setSaving(true);
    const nowISO = new Date().toISOString();
    const derived = computeStage5DerivedMetricsPure(cap, draftPayload);
    const recordId = editingRecordId || `st5_${cap.code.toLowerCase().replace(/-/g, '_')}_${Date.now()}`;
    const shouldLockImmediately =
      cap.supportsLocking && (draftPayload.lockImmediately === true || existingRec?.isLocked === true);

    const nextVer = (existingRec?.versionHistory?.length || 0) + 1;
    const newVersionEntry = {
      versionNumber: nextVer,
      atISO: nowISO,
      authorUid: viewerUid,
      authorName: viewerName,
      authorRole: effectiveRole,
      changeSummary: existingRec ? 'Actualización clínica/operativa' : 'Creación inicial',
      snapshotText: JSON.stringify({ title: draftTitle.trim(), payload: draftPayload }).slice(0, 1200),
    };

    const newRecord: Stage5Record = {
      id: recordId,
      institutionId: instId,
      ax05Code: cap.code,
      categoryId: cap.categoryId,
      title: draftTitle.trim(),
      status: shouldLockImmediately
        ? 'Cerrada (Bloqueada)'
        : existingRec?.status || cap.workflowStates[0],
      privacyTier: cap.privacyTier,
      clinicalProtectionLevel: cap.clinicalProtectionLevel,
      sedeId: activeInstitution.branches?.[0]?.id || 'sede_central',
      sedeName: draftSedeName,
      discipline: activeInstitution.rubro || 'Deportes',
      categoryName: draftCategoryName,
      personId: draftPersonId || existingRec?.personId,
      personName: draftPersonName.trim() || existingRec?.personName,
      personDniMasked: draftPersonDni.trim()
        ? maskDniPure(draftPersonDni)
        : existingRec?.personDniMasked,
      linkedUserId:
        existingRec?.linkedUserId ||
        (!isStaffMember && viewerUid !== 'anon' ? viewerUid : undefined),
      guardianUids:
        existingRec?.guardianUids || (effectiveRole === 'Usuario general' ? [viewerUid] : []),
      isMinorSubject: draftIsMinor,
      guardianConsentVerified: draftGuardianConsent,
      coordinatorApproved: draftCoordinatorApproved,
      treatingClinicianUid: existingRec?.treatingClinicianUid || viewerUid,
      treatingClinicianName: existingRec?.treatingClinicianName || viewerName,
      authorizedClinicianUids: existingRec?.authorizedClinicianUids || [viewerUid],
      responsibleUid: viewerUid,
      responsibleName: viewerName,
      responsibleRole: effectiveRole,
      ownerUid: existingRec?.ownerUid || viewerUid,
      isLocked: shouldLockImmediately,
      lockedAtISO: shouldLockImmediately ? nowISO : undefined,
      lockedByUid: shouldLockImmediately ? viewerUid : undefined,
      lockedByName: shouldLockImmediately ? viewerName : undefined,
      payload: draftPayload,
      derivedSummary: derived?.raw,
      clinicalPrivateNotes: draftClinicalPrivate.trim() || undefined,
      functionalRestrictionsSummary: draftFunctionalSummary.trim() || undefined,
      externalReportUrl: draftExternalUrl.trim() || undefined,
      safetyNotice: CLINICAL_NON_DIAGNOSTIC_DISCLAIMER,
      versionHistory: [newVersionEntry, ...(existingRec?.versionHistory || [])].slice(0, 30),
      corrections: existingRec?.corrections || [],
      accessLogs: [
        {
          id: `acc5_${Date.now()}`,
          atISO: nowISO,
          recordId,
          ax05Code: cap.code,
          actorUid: viewerUid,
          actorName: viewerName,
          actorRole: effectiveRole,
          action: (shouldLockImmediately ? 'lock' : 'write') as 'lock' | 'write',
          purpose: existingRec ? 'Actualización de ficha' : 'Alta inicial',
        },
        ...(existingRec?.accessLogs || []),
      ].slice(0, 60),
      history: [
        {
          id: `hist5_${Date.now()}`,
          atISO: nowISO,
          actorUid: viewerUid,
          actorName: viewerName,
          actorRole: effectiveRole,
          action: existingRec ? 'Edición de ficha' : 'Alta de ficha',
          toStatus: shouldLockImmediately
            ? 'Cerrada (Bloqueada)'
            : existingRec?.status || cap.workflowStates[0],
        },
        ...(existingRec?.history || []),
      ].slice(0, 40),
      createdAtISO: existingRec?.createdAtISO || nowISO,
      updatedAtISO: nowISO,
    };

    const serverRes = await saveStage5ServerRecord({
      record: newRecord,
      actorUid: viewerUid,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
    });

    if (!serverRes.ok) {
      setSaving(false);
      setFeedbackBanner({ type: 'error', text: serverRes.error || 'Error en validación del servidor.' });
      return;
    }

    const savedRec = serverRes.record || newRecord;
    const updated = [savedRec, ...records.filter((r) => r.id !== savedRec.id)];
    setRecords(updated);
    saveStage5LocalRecords(instId, updated);
    if (canSyncStage5ToFirestore()) {
      void upsertStage5RecordToFirestore(savedRec);
    }

    logAudit(`Registro ${cap.title}`, 'kinesiologia_rtp', `${cap.title}: ${savedRec.title}`);
    if (derived?.severity === 'alert') {
      addNotification({
        title: `Alerta Kinésica · ${cap.title}`,
        body: `${savedRec.title} — ${derived.headline}`,
        level: 'warning',
        moduleId: 'kinesiologia_rtp',
      });
    }

    setSaving(false);
    setComposerOpen(false);
    setFeedbackBanner({
      type: check.warnings.length > 0 ? 'warning' : 'success',
      text:
        check.warnings[0] ||
        `"${savedRec.title}" guardado y auditado (${savedRec.status}).`,
    });
  };

  const handleTransition = async (record: Stage5Record, nextStatus: string) => {
    const res = transitionStage5WorkflowPure({
      record,
      nextStatus,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
    });
    if (!res.ok || !res.record) {
      setFeedbackBanner({ type: 'error', text: res.error || 'Transición bloqueada.' });
      return;
    }

    if (res.record.isLocked) {
      await lockStage5RecordOnServer({
        recordId: record.id,
        institutionId: instId,
        actorUid: viewerUid,
        actorName: viewerName,
        actorRole: effectiveRole,
        actorAx02RoleCode: viewerAx02Code,
      });
    } else {
      await saveStage5ServerRecord({
        record: res.record,
        actorUid: viewerUid,
        actorRole: effectiveRole,
        actorAx02RoleCode: viewerAx02Code,
      });
    }

    const updated = records.map((r) => (r.id === record.id ? res.record! : r));
    setRecords(updated);
    saveStage5LocalRecords(instId, updated);
    if (canSyncStage5ToFirestore()) {
      void upsertStage5RecordToFirestore(res.record);
    }
    logAudit(`Estado ${record.title}`, 'kinesiologia_rtp', `${record.title} -> ${nextStatus}`);
    setFeedbackBanner({ type: 'success', text: `"${record.title}" actualizado a "${nextStatus}".` });
  };

  const handleLockNote = async (record: Stage5Record) => {
    const res = closeAndLockStage5NotePure({
      record,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
    });
    if (!res.ok || !res.record) {
      setFeedbackBanner({ type: 'error', text: res.error || 'No se pudo cerrar/bloquear.' });
      return;
    }
    await lockStage5RecordOnServer({
      recordId: record.id,
      institutionId: instId,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
    });
    const updated = records.map((r) => (r.id === record.id ? res.record! : r));
    setRecords(updated);
    saveStage5LocalRecords(instId, updated);
    if (canSyncStage5ToFirestore()) {
      void upsertStage5RecordToFirestore(res.record);
    }
    logAudit(`Bloqueo Nota ${record.title}`, 'kinesiologia_rtp', `${record.title} cerrado y bloqueado.`);
    setFeedbackBanner({
      type: 'success',
      text: `"${record.title}" cerrado y bloqueado. Futuros ajustes serán aditivos.`,
    });
  };

  const handleSubmitCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!correctionRecord) return;
    const res = appendClinicalCorrectionPure({
      record: correctionRecord,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
      reason: correctionReason,
      addendumText: correctionAddendum,
    });
    if (!res.ok || !res.record) {
      setFeedbackBanner({ type: 'error', text: res.error || 'Error al registrar corrección.' });
      return;
    }
    await appendCorrectionOnServer({
      recordId: correctionRecord.id,
      institutionId: instId,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
      reason: correctionReason,
      addendumText: correctionAddendum,
    });
    const updated = records.map((r) => (r.id === correctionRecord.id ? res.record! : r));
    setRecords(updated);
    saveStage5LocalRecords(instId, updated);
    if (canSyncStage5ToFirestore()) {
      void upsertStage5RecordToFirestore(res.record);
    }
    logAudit(`Corrección Aditiva ${correctionRecord.title}`, 'kinesiologia_rtp', correctionReason);
    setCorrectionRecord(null);
    setCorrectionReason('');
    setCorrectionAddendum('');
    setFeedbackBanner({
      type: 'success',
      text: 'Enmienda clínica aditiva registrada preservando el historial original.',
    });
  };

  const handleDeleteRecord = async (record: Stage5Record) => {
    if (record.isLocked) {
      setFeedbackBanner({
        type: 'error',
        text: 'Los registros clínicos bloqueados no pueden eliminarse.',
      });
      return;
    }
    const updated = records.filter((r) => r.id !== record.id);
    setRecords(updated);
    saveStage5LocalRecords(instId, updated);
    if (canSyncStage5ToFirestore()) {
      void deleteStage5RecordFromFirestore(instId, record.id);
    }
    setFeedbackBanner({ type: 'success', text: `Registro "${record.title}" eliminado.` });
  };

  const handlePushToTrainingLab = (record: Stage5Record) => {
    const workout = pushStage5FunctionalGuidanceToTrainingLab({
      institutionId: instId,
      institutionName: activeInstitution.name,
      record,
      actorUid: viewerUid,
      actorName: viewerName,
    });
    logAudit('Puente No-Clínico Training Lab', 'kinesiologia_rtp', `${record.title} -> ${workout.title}`);
    setFeedbackBanner({
      type: 'success',
      text: `Pauta no-clínica enviada a Training Lab ("${workout.title}") sin exponer notas médicas privadas.`,
    });
  };

  const handleRunBatchPreview = () => {
    const lines = batchRawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const rows: Stage5BatchRowInput[] = lines.map((line): Stage5BatchRowInput => {
      const cols = line.split('|').map((c) => c.trim());
      if (batchCode === 'AX-05-011') {
        return {
          title: cols[0] || 'Goniometría ROM',
          personName: cols[1] || 'Paciente',
          payload: {
            jointMotion: cols[2] || 'Flexión',
            affectedDeg: Number(cols[3] || 0),
            contralateralDeg: Number(cols[4] || 1),
            motionMode: 'Activo indoloro',
          },
        };
      }
      return {
        title: cols[0] || 'Fuerza Manual MMT',
        personName: cols[1] || 'Paciente',
        payload: {
          muscleGroup: cols[2] || 'Cuádriceps',
          mrcGrade: '4/5 Resistencia moderada',
          affectedForce: Number(cols[3] || 0),
          healthyForce: Number(cols[4] || 1),
        },
      };
    });

    const preview = buildStage5BatchPreviewPure({
      ax05Code: batchCode,
      institutionId: instId,
      responsibleRole: effectiveRole,
      responsibleAx02RoleCode: viewerAx02Code,
      rows,
    });
    setBatchPreview(preview);
  };

  const handleCommitBatch = async () => {
    if (!batchPreview || batchPreview.validRows === 0) return;
    setBatchLoading(true);
    const lines = batchRawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const rows: Stage5BatchRowInput[] = lines.map((line): Stage5BatchRowInput => {
      const cols = line.split('|').map((c) => c.trim());
      if (batchCode === 'AX-05-011') {
        return {
          title: cols[0] || 'Goniometría ROM',
          personName: cols[1] || 'Paciente',
          payload: {
            jointMotion: cols[2] || 'Flexión',
            affectedDeg: Number(cols[3] || 0),
            contralateralDeg: Number(cols[4] || 1),
            motionMode: 'Activo indoloro',
          },
        };
      }
      return {
        title: cols[0] || 'Fuerza Manual MMT',
        personName: cols[1] || 'Paciente',
        payload: {
          muscleGroup: cols[2] || 'Cuádriceps',
          mrcGrade: '4/5 Resistencia moderada',
          affectedForce: Number(cols[3] || 0),
          healthyForce: Number(cols[4] || 1),
        },
      };
    });

    const result = await executeStage5BulkServer({
      institutionId: instId,
      ax05Code: batchCode,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
      idempotencyKey: batchPreview.idempotencyKey,
      rows,
    });

    setBatchLoading(false);
    if (!result.ok) {
      setFeedbackBanner({
        type: 'error',
        text: result.errors[0]?.error || 'No se pudo procesar el lote.',
      });
      return;
    }

    if (result.records.length > 0) {
      const merged = [...result.records, ...records];
      setRecords(merged);
      saveStage5LocalRecords(instId, merged);
      if (canSyncStage5ToFirestore()) {
        result.records.forEach((r) => void upsertStage5RecordToFirestore(r));
      }
    }

    setBatchOpen(false);
    setBatchPreview(null);
    setFeedbackBanner({
      type: result.skippedDuplicate ? 'warning' : 'success',
      text: result.skippedDuplicate
        ? 'Lote idempotente ya procesado anteriormente (sin duplicados).'
        : `Lote confirmado: ${result.createdCount} registro(s) creados, ${result.errorCount} errores.`,
    });
  };

  const selectedBodyZone = useMemo(
    () => STAGE5_BODY_MAP_ZONES.find((z) => z.id === selectedBodyZoneId) || STAGE5_BODY_MAP_ZONES[0],
    [selectedBodyZoneId]
  );

  const subSurface =
    'rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-3)]/55 text-[var(--sp-text)]';
  const inputCls = 'sp-input';

  const simHopLsi = simHealthyHop > 0 ? Number(((simAffHop / simHealthyHop) * 100).toFixed(1)) : 0;
  const simPainDelta = simPainLoad - simPainRest;

  return (
    <div style={{ '--sp-accent': '#2E8B6D' } as React.CSSProperties} className="space-y-4">
      <ModernWorkspaceHeader
        metaSegments={[
          'Kinesiología & Rehabilitación',
          isHealthAuthor
            ? 'Acceso Clínico Completo'
            : isDerivedViewer
            ? 'Lectura Clínica Derivante'
            : 'Vista Operativa No-Clínica',
          activeInstitution.name,
          loadingServer ? 'Sincronizando servidor…' : null,
        ]}
        title={title}
        subtitle={subtitle}
        notice={
          <div className="px-3.5 py-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-[11px] text-emerald-800 dark:text-emerald-300 flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>{CLINICAL_NON_DIAGNOSTIC_DISCLAIMER} · Operación 100% determinista sin APIs de IA pagas.</span>
            </span>
            <span className="font-mono text-[10px] opacity-80">{instId}</span>
          </div>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {!compactMode && isHealthAuthor && (
              <button
                type="button"
                onClick={() => {
                  setBatchOpen(true);
                  setBatchPreview(null);
                }}
                className="px-3 py-2 rounded-xl border border-cyan-500/35 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/20 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>Lote Mediciones</span>
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                exportStage5MinimizedCSV(
                  activeInstitution.name,
                  visibleRecords.map((x) => x.record),
                  !canViewClinicalDetails
                )
              }
              className="px-3 py-2 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-2)] text-[var(--sp-text)] hover:border-[var(--sp-border-strong)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              title="Exportación con datos minimizados"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" />
              <span>CSV Minimizado</span>
            </button>
            <button
              type="button"
              onClick={() =>
                exportStage5MinimizedPDF(
                  activeInstitution.name,
                  visibleRecords.map((x) => x.record),
                  !canViewClinicalDetails
                )
              }
              className="px-3 py-2 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-2)] text-[var(--sp-text)] hover:border-[var(--sp-border-strong)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              title="Reporte PDF minimizado"
            >
              <Download className="w-3.5 h-3.5 text-sky-500" />
              <span>PDF Minimizado</span>
            </button>
            <button
              type="button"
              onClick={() => openComposer(selectedCapability)}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nuevo Registro</span>
            </button>
          </div>
        }
        kpis={[
          { label: 'Registros Visibles', value: analytics.totalRecords },
          {
            label: 'LSI Simetría Prom.',
            value: analytics.avgLsiPct !== null ? `${analytics.avgLsiPct}%` : '—',
            accent: 'sky',
          },
          {
            label: 'EVA Carga Prom.',
            value: analytics.avgPainLoad !== null ? `${analytics.avgPainLoad}/10` : '—',
            accent: 'amber',
          },
          {
            label: 'Intervalo Inicial',
            value: analytics.avgIntervalDays !== null ? `${analytics.avgIntervalDays} d` : '—',
            accent: 'emerald',
          },
          {
            label: 'Continuidad',
            value: analytics.avgContinuityPct !== null ? `${analytics.avgContinuityPct}%` : '—',
            accent: 'emerald',
          },
          {
            label: 'Notas Bloqueadas',
            value: analytics.lockedNotesCount,
            hint:
              analytics.pendingDocsOrConsentCount > 0
                ? `${analytics.pendingDocsOrConsentCount} pendientes`
                : undefined,
            accent: 'rose',
          },
        ]}
      />

      {/* Feedback Banner */}
      {feedbackBanner && (
        <div
          className={`px-4 py-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${
            feedbackBanner.type === 'error'
              ? 'bg-rose-500/10 border-rose-500/35 text-rose-700 dark:text-rose-300'
              : feedbackBanner.type === 'warning'
              ? 'bg-amber-500/10 border-amber-500/35 text-amber-700 dark:text-amber-300'
              : 'bg-emerald-500/10 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
          }`}
        >
          <span>{feedbackBanner.text}</span>
          <button type="button" onClick={() => setFeedbackBanner(null)} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Navigation + Search + Categories */}
      <div className="sp-modern-shell p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <ModernSegmentedTabs
            value={viewMode}
            onChange={(next) => setViewMode(next)}
            items={[
              {
                id: 'operacion',
                label: 'Mesa Operativa & Fichas',
                icon: <ClipboardCheck className="w-3.5 h-3.5" />,
              },
              {
                id: 'herramientas',
                label: 'Mapa Corporal & Calculadoras',
                icon: <Activity className="w-3.5 h-3.5" />,
              },
              {
                id: 'rutas',
                label: '10 Rutas Corporales & Biblioteca',
                icon: <BookOpen className="w-3.5 h-3.5" />,
              },
              ...(showAuditMatrix
                ? [
                    {
                      id: 'auditoria' as const,
                      label: 'Catálogo de Funciones',
                      icon: <Layers className="w-3.5 h-3.5" />,
                    },
                  ]
                : []),
            ]}
          />

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--sp-text-soft)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar paciente, función o estado..."
                className={`${inputCls} pl-8 pr-3 py-1.5 text-xs w-52`}
              />
            </div>
            <select
              value={selectedCapCode}
              onChange={(e) => setSelectedCapCode(e.target.value)}
              className={`${inputCls} px-2.5 py-1.5 text-xs max-w-xs`}
            >
              {scopedCapabilities.map((cap) => (
                <option key={cap.code} value={cap.code}>
                  {cap.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        {scopedCategories.length > 1 && (
          <ModernSegmentedTabs
            value={selectedCategoryId}
            onChange={(next) => setSelectedCategoryId(next as Ax05CategoryId | 'ALL')}
            items={[
              { id: 'ALL', label: 'Todas', count: scopedCategories.length },
              ...scopedCategories.map((cat) => ({
                id: cat.id,
                label: cat.name,
              })),
            ]}
          />
        )}
      </div>

      {/* VIEW 1: OPERACION */}
      {viewMode === 'operacion' && (
        <div className="sp-modern-shell p-4 sm:p-5 space-y-3">
          {visibleRecords.length === 0 ? (
            <ModernEmptyState
              icon={<HeartPulse className="w-5 h-5" />}
              title="Sin fichas visibles"
              description={`No hay registros visibles para este filtro o nivel de acceso en ${activeInstitution.name}.`}
              actionLabel="Crear primer registro"
              onAction={() => openComposer(selectedCapability)}
            />
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
              {visibleRecords.map(({ record, access, cap }) => {
                const derived = computeStage5DerivedMetricsPure(cap, record.payload);
                return (
                  <div key={record.id} className={`${subSurface} p-4 space-y-3 text-xs`}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px]">
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                            {cap.title}
                          </span>
                          <span className="text-[var(--sp-text-muted)]">· {cap.categoryName}</span>
                          {record.isLocked && (
                            <span className="text-rose-600 dark:text-rose-300 font-semibold inline-flex items-center gap-1">
                              · <Lock className="w-2.5 h-2.5" /> Bloqueada
                            </span>
                          )}
                          {record.isMinorSubject && (
                            <span
                              className={`font-semibold ${
                                record.guardianConsentVerified
                                  ? 'text-emerald-600 dark:text-emerald-300'
                                  : 'text-amber-600 dark:text-amber-300'
                              }`}
                            >
                              · {record.guardianConsentVerified ? 'Menor c/ Consentimiento' : 'Menor s/ Consentimiento'}
                            </span>
                          )}
                        </div>
                        <h4 className="font-display font-bold text-sm text-[var(--sp-text)] truncate">
                          {record.title}
                        </h4>
                        <p className="text-[11px] text-[var(--sp-text-muted)]">
                          {record.personName ? `${record.personName} · ` : ''}
                          {record.sedeName || 'Sede Central'} · Estado:{' '}
                          <strong className="text-[var(--sp-text)]">{record.status}</strong>
                        </p>
                      </div>

                      {derived && (
                        <div className={`px-2.5 py-1.5 rounded-lg border text-[11px] ${SEVERITY_STYLE[derived.severity]}`}>
                          <p className="font-semibold">{derived.badge}</p>
                          <p className="font-mono text-[10px] opacity-90">{derived.headline}</p>
                        </div>
                      )}
                    </div>

                    {record.functionalRestrictionsSummary && (
                      <div className="p-2.5 rounded-lg border border-sky-500/30 bg-sky-500/10 text-[11px] text-sky-800 dark:text-sky-200">
                        <strong>Pauta Operativa / Restricción Funcional:</strong>{' '}
                        {record.functionalRestrictionsSummary}
                      </div>
                    )}

                    {access.redactedClinical ? (
                      <div className="px-2.5 py-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 text-[11px] text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          Campos clínicos reservados ocultos para tu rol ({effectiveRole}). Solo ves pautas operativas funcionales.
                        </span>
                      </div>
                    ) : (
                      record.clinicalPrivateNotes && (
                        <div className="px-2.5 py-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-[11px] text-rose-800 dark:text-rose-200">
                          <strong>Nota Clínica Privada (Salud):</strong> {record.clinicalPrivateNotes}
                        </div>
                      )
                    )}

                    {derived && derived.details.length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                        {derived.details.map((d) => (
                          <div
                            key={d.label}
                            className="p-2 rounded-lg bg-[var(--sp-surface-2)] border border-[var(--sp-border)]"
                          >
                            <p className="text-[10px] text-[var(--sp-text-soft)]">{d.label}</p>
                            <p className="font-mono font-semibold text-xs text-[var(--sp-text)] tabular-nums">
                              {d.value}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {!access.redactedClinical && record.corrections.length > 0 && (
                      <div className="text-[11px] text-amber-600 dark:text-amber-300 flex items-center gap-1.5">
                        <History className="w-3.5 h-3.5" />
                        <span>{record.corrections.length} corrección(es) aditiva(s) registradas</span>
                      </div>
                    )}

                    {/* Action Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[var(--sp-border)]">
                      <div className="flex flex-wrap gap-1.5">
                        {!record.isLocked &&
                          access.canEditRecord &&
                          cap.workflowStates.map((st) => (
                            <button
                              key={st}
                              type="button"
                              disabled={record.status === st}
                              onClick={() => void handleTransition(record, st)}
                              className={`px-2 py-1 rounded-md text-[10px] font-semibold cursor-pointer border ${
                                record.status === st
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40'
                                  : 'bg-[var(--sp-surface-2)] border-[var(--sp-border)] hover:border-[var(--sp-border-strong)] text-[var(--sp-text-muted)] hover:text-[var(--sp-text)]'
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {isHealthAuthor && !record.isLocked && (
                          <button
                            type="button"
                            onClick={() => void handleLockNote(record)}
                            className="px-2 py-1 rounded-md border border-rose-500/35 text-rose-600 dark:text-rose-300 hover:bg-rose-500/15 text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
                            title="Cerrar y bloquear nota clínica"
                          >
                            <Lock className="w-3 h-3" /> Bloquear
                          </button>
                        )}
                        {isHealthAuthor && record.isLocked && (
                          <button
                            type="button"
                            onClick={() => setCorrectionRecord(record)}
                            className="px-2 py-1 rounded-md border border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
                            title="Emitir enmienda aditiva"
                          >
                            <Plus className="w-3 h-3" /> Enmienda Aditiva
                          </button>
                        )}
                        {!record.isLocked && access.canEditRecord && (
                          <button
                            type="button"
                            onClick={() => openComposer(cap, record)}
                            className="px-2 py-1 rounded-md border border-[var(--sp-border)] bg-[var(--sp-surface-2)] hover:border-[var(--sp-border-strong)] text-[10px] font-semibold text-[var(--sp-text)] cursor-pointer"
                          >
                            Editar
                          </button>
                        )}
                        {isStaffMember && (
                          <button
                            type="button"
                            onClick={() => handlePushToTrainingLab(record)}
                            className="px-2 py-1 rounded-md border border-cyan-500/35 text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/15 text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
                            title="Enviar pauta operativa no-clínica al Training Lab"
                          >
                            <Send className="w-3 h-3" /> Training Lab
                          </button>
                        )}
                        {canViewClinicalDetails && (
                          <button
                            type="button"
                            onClick={() => setTrailRecord(record)}
                            className="px-2 py-1 rounded-md border border-[var(--sp-border)] bg-[var(--sp-surface-2)] hover:border-[var(--sp-border-strong)] text-[10px] font-semibold text-[var(--sp-text)] flex items-center gap-1 cursor-pointer"
                            title="Versiones y registro de accesos"
                          >
                            <History className="w-3 h-3" /> Trazabilidad
                          </button>
                        )}
                        {!record.isLocked && isHealthAuthor && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteRecord(record)}
                            className="p-1 rounded-md text-[var(--sp-text-muted)] hover:text-rose-500 cursor-pointer"
                            title="Eliminar registro"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* VIEW 2: MAPA CORPORAL INTERACTIVO (AX-05-003) & CALCULADORAS DETERMINISTAS */}
      {viewMode === 'herramientas' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
          {/* Interactive SVG Body Map */}
          <div className="lg:col-span-6 sp-modern-shell p-4 sm:p-5 space-y-3">
            <div>
              <h4 className="font-display font-bold text-sm text-[var(--sp-text)] flex items-center gap-1.5">
                <HeartPulse className="w-4 h-4 text-emerald-500" />
                <span>Mapa Corporal Sintomático Interactivo</span>
              </h4>
              <p className="text-[11px] text-[var(--sp-text-muted)]">
                Seleccioná una región anatómica para mapear síntomas o abrir su ruta de rehabilitación.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <div className="sm:col-span-5 flex justify-center p-3 rounded-xl bg-[var(--sp-surface-3)] border border-[var(--sp-border)]">
                <svg viewBox="0 0 200 300" className="w-44 h-64">
                  <circle cx="100" cy="24" r="14" fill="none" stroke="rgba(148,163,184,0.55)" strokeWidth="2" />
                  <path
                    d="M72,48 L128,48 L138,118 L124,142 L126,278 L110,278 L104,162 L96,162 L90,278 L74,278 L76,142 L62,118 Z"
                    fill="rgba(16,185,129,0.08)"
                    stroke="rgba(148,163,184,0.55)"
                    strokeWidth="2"
                  />
                  <line x1="66" y1="62" x2="46" y2="128" stroke="rgba(148,163,184,0.55)" strokeWidth="6" strokeLinecap="round" />
                  <line x1="134" y1="62" x2="154" y2="128" stroke="rgba(148,163,184,0.55)" strokeWidth="6" strokeLinecap="round" />

                  {STAGE5_BODY_MAP_ZONES.map((zone) => {
                    const active = zone.id === selectedBodyZone.id;
                    return (
                      <g
                        key={zone.id}
                        onClick={() => setSelectedBodyZoneId(zone.id)}
                        className="cursor-pointer"
                      >
                        <circle
                          cx={zone.cx}
                          cy={zone.cy}
                          r={active ? 8 : 5}
                          fill={active ? '#B63A4E' : '#2E8B6D'}
                          stroke="#0F172A"
                          strokeWidth="1.5"
                        />
                        {active && (
                          <circle
                            cx={zone.cx}
                            cy={zone.cy}
                            r="12"
                            fill="none"
                            stroke="#B63A4E"
                            strokeWidth="1.5"
                            strokeDasharray="3 2"
                          />
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="sm:col-span-7 space-y-2.5">
                <div className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 space-y-1">
                  <p className="font-mono text-[10px] text-emerald-700 dark:text-emerald-300 font-semibold">
                    ZONA SELECCIONADA
                  </p>
                  <p className="font-display font-bold text-sm text-[var(--sp-text)]">
                    {selectedBodyZone.label}
                  </p>
                  <p className="text-[11px] text-[var(--sp-text-muted)]">
                    Ruta vinculada:{' '}
                    <strong className="text-[var(--sp-text)]">
                      {getStage5Capability(selectedBodyZone.linkedRouteCode)?.title || selectedBodyZone.label}
                    </strong>
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                  {STAGE5_BODY_MAP_ZONES.map((zone) => (
                    <button
                      key={zone.id}
                      type="button"
                      onClick={() => setSelectedBodyZoneId(zone.id)}
                      className={`px-2 py-1 rounded-md border text-[10px] cursor-pointer ${
                        zone.id === selectedBodyZone.id
                          ? 'bg-rose-500/15 border-rose-500 text-rose-700 dark:text-rose-200 font-semibold'
                          : 'bg-[var(--sp-surface-3)] border-[var(--sp-border)] text-[var(--sp-text-muted)] hover:text-[var(--sp-text)]'
                      }`}
                    >
                      {zone.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      const cap = getStage5Capability('AX-05-003')!;
                      openComposer(
                        cap,
                        undefined,
                        {
                          primaryZoneId: selectedBodyZone.id,
                          laterality: selectedBodyZone.label.includes('Izq')
                            ? 'Izquierda'
                            : selectedBodyZone.label.includes('Der')
                            ? 'Derecha'
                            : 'Central / Axial',
                        },
                        `Mapa Corporal: ${selectedBodyZone.label}`
                      );
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                  >
                    Registrar en Mapa Corporal
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const cap = getStage5Capability(selectedBodyZone.linkedRouteCode)!;
                      openComposer(cap, undefined, undefined, `Ruta ${selectedBodyZone.label}`);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 font-semibold cursor-pointer"
                  >
                    Abrir Ruta Rehabilitación
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Deterministic Evaluators (EVA + LSI + Scales) */}
          <div className="lg:col-span-6 sp-modern-shell p-4 sm:p-5 space-y-4">
            <h4 className="font-display font-bold text-sm text-[var(--sp-text)] flex items-center gap-1.5">
              <Calculator className="w-4 h-4 text-sky-500" />
              <span>Calculadoras Kinésicas Deterministas (EVA & Simetría Hop LSI)</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className={`${subSurface} p-3 space-y-2`}>
                <p className="font-semibold text-amber-600 dark:text-amber-300">
                  Gradiente Dolor Reposo / Carga
                </p>
                <label className="block text-[11px] text-[var(--sp-text-muted)]">
                  EVA Reposo: <strong className="font-mono text-[var(--sp-text)]">{simPainRest}/10</strong>
                  <input
                    type="range"
                    min={0}
                    max={10}
                    value={simPainRest}
                    onChange={(e) => setSimPainRest(Number(e.target.value))}
                    className="w-full accent-emerald-500"
                  />
                </label>
                <label className="block text-[11px] text-[var(--sp-text-muted)]">
                  EVA en Carga: <strong className="font-mono text-[var(--sp-text)]">{simPainLoad}/10</strong>
                  <input
                    type="range"
                    min={0}
                    max={10}
                    value={simPainLoad}
                    onChange={(e) => setSimPainLoad(Number(e.target.value))}
                    className="w-full accent-amber-500"
                  />
                </label>
                <p className="font-mono text-[11px] text-[var(--sp-text)]">
                  Gradiente: +{simPainDelta} pts ·{' '}
                  {simPainLoad >= 7 ? 'Alerta carga excesiva' : simPainLoad <= 3 ? 'Umbral tolerable' : 'Vigilar 24h'}
                </p>
              </div>

              <div className={`${subSurface} p-3 space-y-2`}>
                <p className="font-semibold text-sky-600 dark:text-sky-300">Simetría Bilateral Hop LSI</p>
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-[11px] text-[var(--sp-text-muted)]">
                    Lado Afectado (cm)
                    <input
                      type="number"
                      value={simAffHop}
                      onChange={(e) => setSimAffHop(Number(e.target.value))}
                      className={`${inputCls} mt-1 w-full px-2 py-1 font-mono`}
                    />
                  </label>
                  <label className="text-[11px] text-[var(--sp-text-muted)]">
                    Contralateral (cm)
                    <input
                      type="number"
                      value={simHealthyHop}
                      onChange={(e) => setSimHealthyHop(Number(e.target.value))}
                      className={`${inputCls} mt-1 w-full px-2 py-1 font-mono`}
                    />
                  </label>
                </div>
                <p
                  className={`font-mono font-bold text-xs ${
                    simHopLsi >= 90
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : simHopLsi >= 85
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  LSI Calculado: {simHopLsi}% ({simHopLsi >= 90 ? 'Meta RTW >=90% cumplida' : 'Déficit en progreso'})
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className={`${subSurface} p-3 space-y-1.5`}>
                <p className="font-semibold text-emerald-600 dark:text-emerald-300">
                  Escalas Funcionales Validadas
                </p>
                {STAGE5_FUNCTIONAL_SCALES.map((sc) => (
                  <div
                    key={sc.id}
                    className="flex justify-between text-[11px] border-b border-[var(--sp-border)] pb-1"
                  >
                    <span>{sc.name}</span>
                    <span className="font-mono text-[var(--sp-text-muted)]">Max {sc.maxScore}</span>
                  </div>
                ))}
              </div>
              <div className={`${subSurface} p-3 space-y-1.5`}>
                <p className="font-semibold text-cyan-600 dark:text-cyan-300">
                  Plantillas Consentimiento
                </p>
                {STAGE5_CONSENT_TEMPLATES.map((tpl) => (
                  <div key={tpl.code} className="text-[11px] border-b border-[var(--sp-border)] pb-1">
                    <p className="font-semibold">{tpl.procedure}</p>
                    <p className="text-[10px] text-[var(--sp-text-muted)]">{tpl.keyPoints}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 3: 10 RUTAS ANATOMICAS (5.5) + BIBLIOTECA VALIDADA */}
      {viewMode === 'rutas' && (
        <div className="space-y-4 text-xs">
          <div className="sp-modern-shell p-4 sm:p-5 space-y-3">
            <h4 className="font-display font-bold text-sm text-[var(--sp-text)]">
              Rutas de Rehabilitación por Región Corporal
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {STAGE5_REGION_ROUTES.map((route) => {
                const cap = getStage5Capability(route.ax05Code)!;
                return (
                  <div key={route.ax05Code} className={`${subSurface} p-3.5 space-y-2`}>
                    <div className="flex items-center justify-between gap-2">
                      <h5 className="font-display font-bold text-sm text-[var(--sp-text)]">
                        {route.regionName}
                      </h5>
                      <button
                        type="button"
                        onClick={() =>
                          openComposer(
                            cap,
                            undefined,
                            {
                              currentPhase: 'Fase 1',
                              specificStructure: route.regionName,
                              phaseProtocolApplied: route.phase1Focus,
                              benchmarksVerified: route.dischargeBenchmarks,
                            },
                            `Ruta ${route.regionName}`
                          )
                        }
                        className="px-2.5 py-1 rounded-lg bg-violet-500/15 border border-violet-500/40 text-violet-700 dark:text-violet-200 font-semibold cursor-pointer"
                      >
                        Iniciar Ruta
                      </button>
                    </div>
                    <div className="space-y-1 text-[11px] text-[var(--sp-text-muted)]">
                      <p>
                        <strong className="text-[var(--sp-text)]">Fase aguda:</strong> {route.phase1Focus}
                      </p>
                      <p>
                        <strong className="text-[var(--sp-text)]">Carga inicial:</strong> {route.phase2Focus}
                      </p>
                      <p>
                        <strong className="text-[var(--sp-text)]">Progresión funcional:</strong> {route.phase3Focus}
                      </p>
                      <p>
                        <strong className="text-[var(--sp-text)]">Retorno deportivo:</strong> {route.phase4Focus}
                      </p>
                    </div>
                    <p className="text-[11px] text-emerald-600 dark:text-emerald-300">
                      <strong>Criterios de Alta:</strong> {route.dischargeBenchmarks}
                    </p>
                    <p className="text-[10px] text-rose-600 dark:text-rose-300">
                      <strong>Bandera Roja:</strong> {route.redFlagsAlert}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="sp-modern-shell p-4 sm:p-5 space-y-3">
            <h4 className="font-display font-bold text-sm text-[var(--sp-text)]">
              Biblioteca Interna de Ejercicios Terapéuticos Validados
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
              {STAGE5_VALIDATED_EXERCISES.map((ex) => (
                <div key={ex.id} className={`${subSurface} p-3 space-y-1.5`}>
                  <p className="font-mono text-[10px] text-cyan-600 dark:text-cyan-300">{ex.region}</p>
                  <p className="font-bold text-[var(--sp-text)]">{ex.title}</p>
                  <p className="text-[11px] text-[var(--sp-text-muted)]">{ex.goal}</p>
                  <p className="font-mono text-[11px] text-emerald-600 dark:text-emerald-300">
                    {ex.defaultDose}
                  </p>
                  <p className="text-[10px] text-[var(--sp-text-muted)]">
                    <strong className="text-[var(--sp-text)]">Equipo:</strong> {ex.equipment} ·{' '}
                    <strong className="text-[var(--sp-text)]">Alt.:</strong> {ex.equipmentAlternative}
                  </p>
                  <p className="text-[10px] text-amber-600 dark:text-amber-300">
                    ⚠ {ex.contraindicationHint}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const cap = getStage5Capability('AX-05-024')!;
                      openComposer(
                        cap,
                        undefined,
                        {
                          homeRoutineList: `${ex.title} — ${ex.defaultDose}`,
                          dailyFrequency: '1 vez por día',
                          stopSignalRule: ex.contraindicationHint,
                        },
                        `Domiciliario: ${ex.title}`
                      );
                    }}
                    className="w-full mt-1 py-1.5 rounded-lg border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/15 font-semibold cursor-pointer"
                  >
                    Prescribir Ejercicio Domiciliario
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 4: CATALOGO DE FUNCIONES */}
      {viewMode === 'auditoria' && showAuditMatrix && (
        <div className="sp-modern-shell p-4 sm:p-5 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-display font-bold text-sm text-[var(--sp-text)]">
              Catálogo de Capacidades de Kinesiología y Rehabilitación ({filteredAuditCapabilities.length})
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[540px] overflow-y-auto pr-1">
            {filteredAuditCapabilities.map((cap) => (
              <div key={cap.code} className={`${subSurface} p-3 space-y-1.5`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                    {cap.categoryName}
                  </span>
                  <button
                    type="button"
                    onClick={() => openComposer(cap)}
                    className="px-2.5 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/35 text-emerald-700 dark:text-emerald-300 font-semibold cursor-pointer"
                  >
                    Ejecutar
                  </button>
                </div>
                <p className="font-bold text-[var(--sp-text)]">{cap.title}</p>
                <p className="text-[11px] text-[var(--sp-text-muted)]">{cap.description}</p>
                <p className="text-[10px] font-mono text-[var(--sp-text-soft)]">
                  Módulo: {cap.hostModuleId} · Privacidad: {cap.privacyTier}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL: COMPOSER */}
      {composerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setComposerOpen(false)}
        >
          <form
            onSubmit={handleSaveRecord}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] text-[var(--sp-text)] p-6 space-y-4 text-xs shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[var(--sp-border)] pb-3">
              <div>
                <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                  {selectedCapability.categoryName}
                </span>
                <h3 className="text-base font-display font-bold">{selectedCapability.title}</h3>
                <p className="text-[11px] text-[var(--sp-text-muted)] mt-0.5">
                  {selectedCapability.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="p-1.5 rounded-lg border border-[var(--sp-border)] text-[var(--sp-text-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {feedbackBanner?.type === 'error' && (
              <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/35 text-rose-700 dark:text-rose-300">
                {feedbackBanner.text}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block mb-1 text-[var(--sp-text-muted)] font-medium">
                  Título del Registro *
                </label>
                <input
                  type="text"
                  required
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  className={`${inputCls} w-full px-3 py-2`}
                />
              </div>

              <div>
                <label className="block mb-1 text-[var(--sp-text-muted)]">Paciente / Deportista</label>
                <input
                  type="text"
                  value={draftPersonName}
                  onChange={(e) => setDraftPersonName(e.target.value)}
                  placeholder="Nombre del paciente"
                  className={`${inputCls} w-full px-3 py-2`}
                />
              </div>
              <div>
                <label className="block mb-1 text-[var(--sp-text-muted)]">DNI (se enmascara al guardar)</label>
                <input
                  type="text"
                  value={draftPersonDni}
                  onChange={(e) => setDraftPersonDni(e.target.value)}
                  placeholder="Solo últimos 3 dígitos visibles"
                  className={`${inputCls} w-full px-3 py-2 font-mono`}
                />
              </div>

              <div>
                <label className="block mb-1 text-[var(--sp-text-muted)]">Categoría / Plantel</label>
                <input
                  type="text"
                  value={draftCategoryName}
                  onChange={(e) => setDraftCategoryName(e.target.value)}
                  className={`${inputCls} w-full px-3 py-2`}
                />
              </div>
              <div>
                <label className="block mb-1 text-[var(--sp-text-muted)]">Sede / Consultorio</label>
                <input
                  type="text"
                  value={draftSedeName}
                  onChange={(e) => setDraftSedeName(e.target.value)}
                  className={`${inputCls} w-full px-3 py-2`}
                />
              </div>
            </div>

            {/* Capability Dynamic Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--sp-border)]">
              {selectedCapability.fields.map((field) => {
                if (field.clinicalProtected && !canViewClinicalDetails) {
                  return (
                    <div
                      key={field.key}
                      className="sm:col-span-2 p-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-[11px]"
                    >
                      🔒 Campo clínico reservado ({field.label}) — solo visible/editable por profesionales de salud.
                    </div>
                  );
                }

                const val = draftPayload[field.key];
                if (field.type === 'textarea') {
                  return (
                    <div key={field.key} className="sm:col-span-2">
                      <label className="block mb-1 text-[var(--sp-text-muted)]">
                        {field.label} {field.required && '*'}
                      </label>
                      <textarea
                        rows={2}
                        required={field.required}
                        value={String(val ?? '')}
                        placeholder={field.placeholder}
                        onChange={(e) =>
                          setDraftPayload((prev) => ({ ...prev, [field.key]: e.target.value }))
                        }
                        className={`${inputCls} w-full px-3 py-2`}
                      />
                    </div>
                  );
                }
                if (field.type === 'select') {
                  return (
                    <div key={field.key}>
                      <label className="block mb-1 text-[var(--sp-text-muted)]">{field.label}</label>
                      <select
                        value={String(val ?? field.options?.[0] ?? '')}
                        onChange={(e) =>
                          setDraftPayload((prev) => ({ ...prev, [field.key]: e.target.value }))
                        }
                        className={`${inputCls} w-full px-3 py-2`}
                      >
                        {(field.options || []).map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                }
                if (field.type === 'boolean') {
                  return (
                    <label
                      key={field.key}
                      className="flex items-center gap-2 p-2.5 rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface-3)] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={val === true}
                        onChange={(e) =>
                          setDraftPayload((prev) => ({ ...prev, [field.key]: e.target.checked }))
                        }
                        className="accent-emerald-500"
                      />
                      <span>{field.label}</span>
                    </label>
                  );
                }
                return (
                  <div key={field.key}>
                    <label className="block mb-1 text-[var(--sp-text-muted)]">
                      {field.label} {field.unit ? `(${field.unit})` : ''} {field.required && '*'}
                    </label>
                    <input
                      type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'}
                      step="any"
                      required={field.required}
                      value={String(val ?? '')}
                      placeholder={field.placeholder}
                      onChange={(e) =>
                        setDraftPayload((prev) => ({
                          ...prev,
                          [field.key]: field.type === 'number' ? Number(e.target.value) : e.target.value,
                        }))
                      }
                      className={`${inputCls} w-full px-3 py-2 ${field.type === 'number' ? 'font-mono' : ''}`}
                    />
                  </div>
                );
              })}
            </div>

            {(() => {
              const live = computeStage5DerivedMetricsPure(selectedCapability, draftPayload);
              if (!live) return null;
              return (
                <div className={`p-3 rounded-xl border space-y-1 ${SEVERITY_STYLE[live.severity]}`}>
                  <p className="font-mono text-[10px] font-bold uppercase">Cálculo Automático en Vivo</p>
                  <p className="font-bold">{live.headline} — {live.badge}</p>
                  {live.recommendation && <p className="text-[11px] opacity-90">{live.recommendation}</p>}
                </div>
              );
            })()}

            <div className="space-y-2.5 pt-2 border-t border-[var(--sp-border)]">
              <div>
                <label className="block mb-1 text-sky-700 dark:text-sky-300 font-medium">
                  Resumen Operativo No-Clínico (visible para PF/DT y Training Lab)
                </label>
                <input
                  type="text"
                  value={draftFunctionalSummary}
                  onChange={(e) => setDraftFunctionalSummary(e.target.value)}
                  placeholder="Ej. Apto práctica parcial 30 min; evitar sprints > 85%."
                  className={`${inputCls} w-full px-3 py-2`}
                />
              </div>

              {isHealthAuthor && (
                <div>
                  <label className="block mb-1 text-rose-700 dark:text-rose-300 font-medium">
                    Nota Clínica Reservada (oculta a entrenadores, atletas y familias)
                  </label>
                  <textarea
                    rows={2}
                    value={draftClinicalPrivate}
                    onChange={(e) => setDraftClinicalPrivate(e.target.value)}
                    placeholder="Observación clínica reservada para equipo de salud tratante..."
                    className={`${inputCls} w-full px-3 py-2`}
                  />
                </div>
              )}

              <div>
                <label className="block mb-1 text-[var(--sp-text-muted)]">
                  URL de Estudio Externo Seguro (https:// o /api/..., opcional)
                </label>
                <input
                  type="text"
                  value={draftExternalUrl}
                  onChange={(e) => setDraftExternalUrl(e.target.value)}
                  placeholder="https://storage.institucion.org/estudios/eco_01.pdf"
                  className={`${inputCls} w-full px-3 py-2 font-mono`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <label className="flex items-center gap-2 p-2 rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface-3)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftIsMinor}
                    onChange={(e) => setDraftIsMinor(e.target.checked)}
                    className="accent-amber-500"
                  />
                  <span>Paciente menor de edad</span>
                </label>
                <label className="flex items-center gap-2 p-2 rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface-3)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftGuardianConsent}
                    onChange={(e) => setDraftGuardianConsent(e.target.checked)}
                    className="accent-emerald-500"
                  />
                  <span>Consentimiento tutor OK</span>
                </label>
                <label className="flex items-center gap-2 p-2 rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface-3)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftCoordinatorApproved}
                    onChange={(e) => setDraftCoordinatorApproved(e.target.checked)}
                    className="accent-sky-500"
                  />
                  <span>Aprobado Coordinación</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--sp-border)]">
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="px-4 py-2 rounded-xl border border-[var(--sp-border)] text-[var(--sp-text-muted)] hover:text-[var(--sp-text)] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer disabled:opacity-60"
              >
                {saving ? 'Guardando…' : 'Guardar Registro'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: CORRECCION ADITIVA */}
      {correctionRecord && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setCorrectionRecord(null)}
        >
          <form
            onSubmit={handleSubmitCorrection}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] text-[var(--sp-text)] p-6 space-y-4 text-xs shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--sp-border)] pb-2.5">
              <div>
                <p className="font-mono text-[10px] text-amber-600 dark:text-amber-400">
                  TRAZABILIDAD ADITIVA
                </p>
                <h3 className="font-display text-base font-bold">Enmienda sobre Nota Bloqueada</h3>
              </div>
              <button type="button" onClick={() => setCorrectionRecord(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[11px] text-[var(--sp-text-muted)]">
              Registro original: <strong>{correctionRecord.title}</strong>. La versión cerrada permanece intacta; la enmienda se anexa con autoría y fecha.
            </p>
            <div>
              <label className="block mb-1 text-[var(--sp-text-muted)]">Motivo de la corrección *</label>
              <input
                type="text"
                required
                value={correctionReason}
                onChange={(e) => setCorrectionReason(e.target.value)}
                placeholder="Ej. Aclaración de lateralidad en registro"
                className={`${inputCls} w-full px-3 py-2`}
              />
            </div>
            <div>
              <label className="block mb-1 text-[var(--sp-text-muted)]">Texto aditivo *</label>
              <textarea
                rows={3}
                required
                value={correctionAddendum}
                onChange={(e) => setCorrectionAddendum(e.target.value)}
                placeholder="Detalle complementario auditado..."
                className={`${inputCls} w-full px-3 py-2`}
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCorrectionRecord(null)}
                className="px-4 py-2 rounded-xl border border-[var(--sp-border)] text-[var(--sp-text-muted)] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold cursor-pointer"
              >
                Registrar Enmienda Aditiva
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: TRAZABILIDAD */}
      {trailRecord && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setTrailRecord(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] text-[var(--sp-text)] p-6 space-y-4 text-xs shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--sp-border)] pb-2.5">
              <div>
                <p className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
                  TRAZABILIDAD CLÍNICA
                </p>
                <h3 className="font-display text-base font-bold">
                  Trazabilidad Clínica — {trailRecord.title}
                </h3>
              </div>
              <button type="button" onClick={() => setTrailRecord(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <h4 className="font-bold text-amber-600 dark:text-amber-300">
                Correcciones Aditivas ({trailRecord.corrections.length})
              </h4>
              {trailRecord.corrections.length === 0 ? (
                <p className="text-[var(--sp-text-muted)]">Sin enmiendas registradas.</p>
              ) : (
                trailRecord.corrections.map((c) => (
                  <div key={c.id} className="p-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10">
                    <p className="font-semibold">
                      {c.reason} ({c.authorName})
                    </p>
                    <p className="mt-0.5 text-[var(--sp-text-muted)]">{c.addendumText}</p>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-2">
              <h4 className="font-bold text-sky-600 dark:text-sky-300">
                Historial de Cambios ({trailRecord.versionHistory.length})
              </h4>
              {trailRecord.versionHistory.map((v) => (
                <div
                  key={v.versionNumber}
                  className="p-2.5 rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface-3)]"
                >
                  <p className="font-semibold">
                    {v.changeSummary} · {v.authorName} ({v.atISO.slice(0, 16)})
                  </p>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <h4 className="font-bold text-emerald-600 dark:text-emerald-300">
                Auditoría de Accesos ({trailRecord.accessLogs.length})
              </h4>
              {trailRecord.accessLogs.slice(0, 10).map((a) => (
                <div
                  key={a.id}
                  className="p-2 rounded-lg border border-[var(--sp-border)] flex justify-between"
                >
                  <span>
                    {a.actorName} ({a.actorRole}) · {a.action}
                  </span>
                  <span className="font-mono text-[var(--sp-text-muted)]">{a.atISO.slice(0, 16)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: BATCH DRY-RUN */}
      {batchOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setBatchOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-2xl border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] text-[var(--sp-text)] p-6 space-y-4 text-xs shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--sp-border)] pb-2.5">
              <div>
                <p className="font-mono text-[10px] text-cyan-600 dark:text-cyan-400">
                  OPERACIÓN MASIVA CON VISTA PREVIA & IDEMPOTENCIA
                </p>
                <h3 className="font-display text-base font-bold">
                  Carga por Lotes de Mediciones Funcionales
                </h3>
              </div>
              <button type="button" onClick={() => setBatchOpen(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-[var(--sp-text-muted)]">Capacidad:</label>
              <select
                value={batchCode}
                onChange={(e) => {
                  setBatchCode(e.target.value);
                  setBatchPreview(null);
                }}
                className={`${inputCls} px-3 py-1.5`}
              >
                <option value="AX-05-011">Rango Articular (ROM)</option>
                <option value="AX-05-012">Fuerza Manual (MMT)</option>
              </select>
            </div>

            <textarea
              rows={4}
              value={batchRawText}
              onChange={(e) => {
                setBatchRawText(e.target.value);
                setBatchPreview(null);
              }}
              placeholder="Título | Paciente | Segmento | Lado Afectado | Contralateral"
              className={`${inputCls} w-full px-3 py-2 font-mono`}
            />

            {batchPreview && (
              <div className="p-3 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-3)] space-y-2">
                <p className="font-semibold">
                  Vista previa: {batchPreview.validRows}/{batchPreview.totalRows} válidas · Idempotencia:{' '}
                  <span className="font-mono text-cyan-600 dark:text-cyan-300">
                    {batchPreview.idempotencyKey}
                  </span>
                </p>
                {batchPreview.rows.map((r) => (
                  <div key={r.rowNumber} className="flex justify-between text-[11px]">
                    <span>
                      #{r.rowNumber} {r.title} ({r.personName})
                    </span>
                    <span className={r.valid ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
                      {r.valid ? 'Válida' : r.errors[0]}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={handleRunBatchPreview}
                className="px-4 py-2 rounded-xl border border-cyan-500/40 text-cyan-700 dark:text-cyan-300 font-semibold cursor-pointer"
              >
                1. Vista Previa Dry-Run
              </button>
              <button
                type="button"
                disabled={!batchPreview || batchPreview.validRows === 0 || batchLoading}
                onClick={() => void handleCommitBatch()}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer disabled:opacity-50"
              >
                {batchLoading ? 'Procesando…' : '2. Confirmar Lote Idempotente'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
