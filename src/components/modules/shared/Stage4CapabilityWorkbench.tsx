import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  Calculator,
  CheckCircle2,
  Clock,
  Download,
  Dumbbell,
  FileSpreadsheet,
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
import { getDietaryAllergySafetyNotice } from '../../../data/athlonixOrgCatalog';
import {
  ATHLONIX_STAGE4_CAPABILITIES,
  ATHLONIX_STAGE4_CATEGORIES,
  Ax04CapabilityProfile,
  Ax04CategoryId,
  STAGE4_BARBELL_COMPLEXES,
  STAGE4_EQUIPMENT_SWAPS,
  STAGE4_JOINT_MOBILITY_MAP,
  STAGE4_OLDER_ADULT_SAFE_GUIDES,
  STAGE4_PAIN_SAFE_SWAPS,
  STAGE4_SPORT_CONDITIONING_PRESETS,
  STAGE4_START_POSITIONS,
  STAGE4_STRENGTH_EXPERIENCE_TEMPLATES,
  getStage4Capability,
} from '../../../data/athlonixStage4Catalog';
import {
  Stage4BatchPreviewResult,
  Stage4BatchRowInput,
  Stage4Record,
  buildStage4BatchPreviewPure,
  canSyncStage4ToFirestore,
  computeStage4AnalyticsPure,
  computeStage4DerivedMetricsPure,
  deleteStage4RecordFromFirestore,
  evaluateStage4AccessPure,
  executeStage4BulkServer,
  exportStage4CSV,
  exportStage4PDF,
  fetchStage4ServerRecords,
  isHealthClinicalViewerStage4Pure,
  loadStage4LocalRecords,
  pushStage4BlockToTrainingLab,
  sanitizeStage4RecordForViewerPure,
  saveStage4LocalRecords,
  saveStage4ServerRecord,
  subscribeStage4RecordsFromFirestore,
  transitionStage4WorkflowPure,
  upsertStage4RecordToFirestore,
  validateStage4DraftPure,
} from '../../../lib/athlonixStage4Service';
import { CLINICAL_NON_DIAGNOSTIC_DISCLAIMER } from '../../../lib/athlonixValidation';
import { useUnifiedCategoryRegistry } from '../../../lib/unifiedCategorySync';
import {
  ModernEmptyState,
  ModernSegmentedTabs,
  ModernWorkspaceHeader,
} from './ModernFunctionKit';

export interface Stage4CapabilityWorkbenchProps {
  defaultCategoryIds?: Ax04CategoryId[];
  filterHostModuleId?: string;
  title?: string;
  subtitle?: string;
  showAuditMatrix?: boolean;
  lockedCapabilityCodes?: string[];
  compactMode?: boolean;
}

const SEVERITY_STYLE: Record<'ok' | 'warning' | 'alert', string> = {
  ok: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200',
  warning: 'border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-200',
  alert: 'border-rose-500/40 bg-rose-500/12 text-rose-700 dark:text-rose-200',
};

export const Stage4CapabilityWorkbench: React.FC<Stage4CapabilityWorkbenchProps> = ({
  defaultCategoryIds,
  filterHostModuleId,
  title = 'Preparación Física y Acondicionamiento',
  subtitle = 'Fuerza, metabólico, velocidad, pliometría, movilidad, individualización de cargas, 10 deportes, sala/gimnasio, monitoreo y coordinación profesional.',
  showAuditMatrix = true,
  lockedCapabilityCodes,
  compactMode = false,
}) => {
  const {
    user,
    effectiveRole,
    activeAx02Role,
    activeInstitution,
    moduleItems,
    addNotification,
    logAudit,
  } = useSportPro();

  const instId = activeInstitution.id;
  const viewerUid = user?.uid || 'anon';
  const viewerName = user?.displayName || 'Preparador Físico';
  const viewerAx02Code = activeAx02Role?.code;
  const isClinicalViewer = isHealthClinicalViewerStage4Pure(effectiveRole, viewerAx02Code);
  const canCreateOrEdit =
    effectiveRole !== 'Atleta/Deportista' &&
    effectiveRole !== 'Alumno' &&
    effectiveRole !== 'Usuario general';

  const { categories: unifiedCategories } = useUnifiedCategoryRegistry(instId);

  const scopedCategories = useMemo(() => {
    if (defaultCategoryIds && defaultCategoryIds.length > 0) {
      return ATHLONIX_STAGE4_CATEGORIES.filter((c) => defaultCategoryIds.includes(c.id));
    }
    return ATHLONIX_STAGE4_CATEGORIES;
  }, [defaultCategoryIds]);

  const scopedCapabilities = useMemo(() => {
    return ATHLONIX_STAGE4_CAPABILITIES.filter((cap) => {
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

  const [viewMode, setViewMode] = useState<'operacion' | 'auditoria' | 'referencias'>('operacion');
  const [selectedCategoryId, setSelectedCategoryId] = useState<Ax04CategoryId | 'ALL'>(
    () => scopedCategories[0]?.id || 'ALL'
  );
  const [selectedCapCode, setSelectedCapCode] = useState<string>(
    () => scopedCapabilities[0]?.code || 'AX-04-001'
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [records, setRecords] = useState<Stage4Record[]>(() => loadStage4LocalRecords(instId));
  const [loadingServer, setLoadingServer] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: 'success' | 'error' | 'warning';
    text: string;
  } | null>(null);

  // Composer Drawer / Modal State
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftCategoryName, setDraftCategoryName] = useState('Primera División');
  const [draftSedeName, setDraftSedeName] = useState(
    activeInstitution.branches?.[0]?.name || 'Sede Central'
  );
  const [draftPersonId, setDraftPersonId] = useState('');
  const [draftIsMinor, setDraftIsMinor] = useState(false);
  const [draftGuardianConsent, setDraftGuardianConsent] = useState(false);
  const [draftCoordinatorApproved, setDraftCoordinatorApproved] = useState(false);
  const [draftFunctionalSummary, setDraftFunctionalSummary] = useState('');
  const [draftClinicalPrivate, setDraftClinicalPrivate] = useState('');
  const [draftAllergySource, setDraftAllergySource] = useState('');
  const [draftDietaryValidated, setDraftDietaryValidated] = useState(false);
  const [draftPayload, setDraftPayload] = useState<Record<string, string | number | boolean>>({});

  // History Inspector Modal
  const [historyRecord, setHistoryRecord] = useState<Stage4Record | null>(null);

  // Bulk Dry-Run Modal
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkRawText, setBulkRawText] = useState('');
  const [bulkPreview, setBulkPreview] = useState<Stage4BatchPreviewResult | null>(null);
  const [bulkLoading, setBulkLoading] = useState(false);

  const institutionPersonas = useMemo(
    () =>
      moduleItems.filter(
        (i) => !i.deleted && i.institutionId === instId && i.moduleId === 'personas'
      ),
    [moduleItems, instId]
  );

  // Sync local + Firestore + server API on institution or user change
  useEffect(() => {
    setRecords(loadStage4LocalRecords(instId));

    const handleSyncEvent = (ev: Event) => {
      const detail = (ev as CustomEvent<{ institutionId?: string }>).detail;
      if (!detail?.institutionId || detail.institutionId === instId) {
        setRecords(loadStage4LocalRecords(instId));
      }
    };
    window.addEventListener('athlonix-stage4-updated', handleSyncEvent);

    let unsubFirestore: (() => void) | undefined;
    if (canSyncStage4ToFirestore()) {
      unsubFirestore = subscribeStage4RecordsFromFirestore(instId, (fsRecords) => {
        if (fsRecords.length > 0) {
          setRecords((prev) => {
            const byId = new Map(prev.map((r) => [r.id, r]));
            fsRecords.forEach((fr) => {
              byId.set(fr.id, { ...(byId.get(fr.id) || {}), ...fr });
            });
            return Array.from(byId.values());
          });
        }
      });
    }

    let cancelled = false;
    setLoadingServer(true);
    fetchStage4ServerRecords({
      institutionId: instId,
      actorUid: viewerUid,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
    })
      .then((srv) => {
        if (cancelled || !srv) return;
        setRecords((prev) => {
          const merged = new Map(prev.map((r) => [r.id, r]));
          srv.forEach((sr) => merged.set(sr.id, sr));
          const list = Array.from(merged.values());
          saveStage4LocalRecords(instId, list);
          return list;
        });
      })
      .finally(() => {
        if (!cancelled) setLoadingServer(false);
      });

    return () => {
      cancelled = true;
      window.removeEventListener('athlonix-stage4-updated', handleSyncEvent);
      unsubFirestore?.();
    };
  }, [instId, viewerUid, effectiveRole, viewerAx02Code]);

  const activeCapability: Ax04CapabilityProfile = useMemo(() => {
    return (
      getStage4Capability(selectedCapCode) ||
      scopedCapabilities[0] ||
      ATHLONIX_STAGE4_CAPABILITIES[0]
    );
  }, [selectedCapCode, scopedCapabilities]);

  useEffect(() => {
    if (
      selectedCategoryId !== 'ALL' &&
      !scopedCategories.some((c) => c.id === selectedCategoryId)
    ) {
      setSelectedCategoryId(scopedCategories[0]?.id || 'ALL');
    }
    if (!scopedCapabilities.some((c) => c.code === selectedCapCode) && scopedCapabilities[0]) {
      setSelectedCapCode(scopedCapabilities[0].code);
    }
  }, [scopedCategories, scopedCapabilities, selectedCategoryId, selectedCapCode]);

  const visibleCapabilitiesInSidebar = useMemo(() => {
    return scopedCapabilities.filter((cap) => {
      if (selectedCategoryId !== 'ALL' && cap.categoryId !== selectedCategoryId) return false;
      if (!searchTerm.trim()) return true;
      const q = searchTerm.trim().toLowerCase();
      return (
        cap.title.toLowerCase().includes(q) ||
        cap.description.toLowerCase().includes(q)
      );
    });
  }, [scopedCapabilities, selectedCategoryId, searchTerm]);

  const visibleRecords = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return records
      .filter((rec) => {
        if (rec.institutionId !== instId) return false;
        const cap = getStage4Capability(rec.ax04Code);
        if (!cap) return false;

        if (selectedCategoryId !== 'ALL' && rec.categoryId !== selectedCategoryId) return false;
        if (lockedCapabilityCodes && !lockedCapabilityCodes.includes(rec.ax04Code)) return false;

        const access = evaluateStage4AccessPure({
          capability: cap,
          viewerRole: effectiveRole,
          viewerAx02RoleCode: viewerAx02Code,
          viewerUid,
          viewerInstitutionId: instId,
          recordInstitutionId: rec.institutionId,
          recordPrivacyTier: rec.privacyTier,
          recordOwnerUid: rec.ownerUid,
          recordLinkedUserId: rec.linkedUserId,
          recordGuardianUids: rec.guardianUids,
          isMinorSubject: rec.isMinorSubject,
          guardianConsentVerified: rec.guardianConsentVerified,
          coordinatorApproved: rec.coordinatorApproved,
        });
        if (!access.allowed) return false;

        if (!q) return true;
        return (
          rec.ax04Code.toLowerCase().includes(q) ||
          rec.title.toLowerCase().includes(q) ||
          (rec.personName || '').toLowerCase().includes(q) ||
          (rec.categoryName || '').toLowerCase().includes(q)
        );
      })
      .map((rec) => sanitizeStage4RecordForViewerPure(rec, effectiveRole, viewerAx02Code));
  }, [
    records,
    instId,
    selectedCategoryId,
    lockedCapabilityCodes,
    effectiveRole,
    viewerAx02Code,
    viewerUid,
    searchTerm,
  ]);

  const analytics = useMemo(() => computeStage4AnalyticsPure(visibleRecords), [visibleRecords]);

  const liveComposerDerived = useMemo(() => {
    if (!composerOpen) return null;
    return computeStage4DerivedMetricsPure(activeCapability, draftPayload);
  }, [composerOpen, activeCapability, draftPayload]);

  const openComposerForCapability = (
    cap: Ax04CapabilityProfile,
    existing?: Stage4Record,
    prefillPayload?: Record<string, string | number | boolean>,
    prefillTitle?: string
  ) => {
    setSelectedCapCode(cap.code);
    if (existing) {
      setEditingRecordId(existing.id);
      setDraftTitle(existing.title);
      setDraftCategoryName(existing.categoryName || unifiedCategories[0]?.name || 'Primera División');
      setDraftSedeName(existing.sedeName || activeInstitution.branches?.[0]?.name || 'Sede Central');
      setDraftPersonId(existing.personId || '');
      setDraftIsMinor(existing.isMinorSubject);
      setDraftGuardianConsent(existing.guardianConsentVerified);
      setDraftCoordinatorApproved(existing.coordinatorApproved);
      setDraftFunctionalSummary(existing.functionalRestrictionsSummary || '');
      setDraftClinicalPrivate(existing.clinicalPrivateNotes || '');
      setDraftAllergySource(existing.allergySource || '');
      setDraftDietaryValidated(Boolean(existing.dietaryValidatedByProfessional));
      setDraftPayload({ ...existing.payload });
    } else {
      setEditingRecordId(null);
      setDraftTitle(
        prefillTitle || `${cap.title} · ${unifiedCategories[0]?.name || 'Plantel Superior'}`
      );
      setDraftCategoryName(unifiedCategories[0]?.name || 'Primera División');
      setDraftSedeName(activeInstitution.branches?.[0]?.name || 'Sede Central');
      setDraftPersonId(institutionPersonas[0]?.id || '');
      setDraftIsMinor(false);
      setDraftGuardianConsent(false);
      setDraftCoordinatorApproved(false);
      setDraftFunctionalSummary('');
      setDraftClinicalPrivate('');
      setDraftAllergySource('');
      setDraftDietaryValidated(false);
      const initialPayload: Record<string, string | number | boolean> = {};
      cap.fields.forEach((f) => {
        if (f.defaultValue !== undefined) initialPayload[f.key] = f.defaultValue;
        else if (f.type === 'select' && f.options?.[0]) initialPayload[f.key] = f.options[0];
        else if (f.type === 'boolean') initialPayload[f.key] = false;
      });
      setDraftPayload({ ...initialPayload, ...(prefillPayload || {}) });
    }
    setFeedbackBanner(null);
    setComposerOpen(true);
  };

  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedbackBanner(null);

    const matchedPerson = institutionPersonas.find((p) => p.id === draftPersonId);
    const validation = validateStage4DraftPure(activeCapability, {
      title: draftTitle,
      institutionId: instId,
      isMinorSubject: draftIsMinor,
      guardianConsentVerified: draftGuardianConsent,
      coordinatorApproved: draftCoordinatorApproved,
      responsibleRole: effectiveRole,
      responsibleAx02RoleCode: viewerAx02Code,
      clinicalPrivateNotes: isClinicalViewer ? draftClinicalPrivate : undefined,
      allergySource: draftAllergySource,
      dietaryValidatedByProfessional: draftDietaryValidated,
      payload: draftPayload,
    });

    if (!validation.valid) {
      setFeedbackBanner({ type: 'error', text: validation.errors.join(' ') });
      setSaving(false);
      return;
    }

    const nowISO = new Date().toISOString();
    const prevRec = editingRecordId ? records.find((r) => r.id === editingRecordId) : undefined;
    const newId = prevRec?.id || `ax04_${activeCapability.code.toLowerCase()}_${Date.now()}`;
    const derived = computeStage4DerivedMetricsPure(activeCapability, draftPayload);

    const candidate: Stage4Record = {
      id: newId,
      institutionId: instId,
      ax04Code: activeCapability.code,
      categoryId: activeCapability.categoryId,
      title: draftTitle.trim(),
      status: prevRec?.status || activeCapability.workflowStates[0] || 'Activo',
      privacyTier: activeCapability.privacyTier,
      clinicalRestrictionMode: activeCapability.clinicalRestrictionMode,
      sedeId: activeInstitution.branches?.find((b) => b.name === draftSedeName)?.id,
      sedeName: draftSedeName,
      discipline: activeInstitution.rubro || 'Multi-deporte',
      categoryName: draftCategoryName,
      personId: matchedPerson?.id || draftPersonId || undefined,
      personName: matchedPerson?.title,
      linkedUserId:
        prevRec?.linkedUserId ||
        (effectiveRole === 'Atleta/Deportista' || effectiveRole === 'Alumno' ? viewerUid : undefined),
      guardianUids: prevRec?.guardianUids || [],
      isMinorSubject: draftIsMinor,
      guardianConsentVerified: draftGuardianConsent,
      coordinatorApproved: draftCoordinatorApproved,
      responsibleUid: viewerUid,
      responsibleName: viewerName,
      responsibleRole: effectiveRole,
      ownerUid: prevRec?.ownerUid || viewerUid,
      payload: draftPayload,
      derivedSummary: derived?.raw,
      functionalRestrictionsSummary: draftFunctionalSummary.trim() || undefined,
      clinicalPrivateNotes: isClinicalViewer ? draftClinicalPrivate.trim() || undefined : undefined,
      allergySource: draftAllergySource.trim() || undefined,
      dietaryValidatedByProfessional: draftDietaryValidated,
      safetyNotice: validation.safetyNotice,
      history: [
        {
          id: `hist4_${Date.now()}`,
          atISO: nowISO,
          actorUid: viewerUid,
          actorName: viewerName,
          actorRole: effectiveRole,
          action: prevRec ? 'Actualización de prescripción' : 'Creación de registro',
          previousValue: prevRec?.title,
          newValue: draftTitle.trim(),
          toStatus: prevRec?.status || activeCapability.workflowStates[0] || 'Activo',
        },
        ...(prevRec?.history || []),
      ].slice(0, 40),
      createdAtISO: prevRec?.createdAtISO || nowISO,
      updatedAtISO: nowISO,
    };

    const serverRes = await saveStage4ServerRecord({
      record: candidate,
      actorUid: viewerUid,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
    });

    if (!serverRes.ok) {
      setFeedbackBanner({
        type: 'error',
        text: serverRes.error || 'No se pudo validar el registro en el servidor.',
      });
      setSaving(false);
      return;
    }

    const finalRec = serverRes.record || candidate;
    const nextList = prevRec
      ? records.map((r) => (r.id === finalRec.id ? finalRec : r))
      : [finalRec, ...records];
    setRecords(nextList);
    saveStage4LocalRecords(instId, nextList);
    await upsertStage4RecordToFirestore(finalRec);

    logAudit(
      `${activeCapability.title} ${prevRec ? 'actualizado' : 'creado'}`,
      activeCapability.hostModuleId || 'entrenamientos',
      `${finalRec.title} · Estado: ${finalRec.status}`
    );
    addNotification({
      title: `${activeCapability.title} guardado`,
      body: `${finalRec.title}${validation.warnings.length ? ` · ${validation.warnings[0]}` : ''}`,
      level: validation.warnings.length ? 'warning' : 'info',
    });

    setFeedbackBanner({
      type: validation.warnings.length ? 'warning' : 'success',
      text:
        validation.warnings.length > 0
          ? `Guardado correctamente. Aviso: ${validation.warnings.join(' ')}`
          : `Registro "${finalRec.title}" guardado en ${activeInstitution.name}.`,
    });
    setSaving(false);
    setComposerOpen(false);
  };

  const handleTransition = async (rec: Stage4Record, nextStatus: string) => {
    const res = transitionStage4WorkflowPure({
      record: rec,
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

    const updated = res.record;
    try {
      await fetch(`/api/stage4/records/${encodeURIComponent(rec.id)}/transition`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          institutionId: instId,
          nextStatus,
          actorUid: viewerUid,
          actorName: viewerName,
          actorRole: effectiveRole,
          actorAx02RoleCode: viewerAx02Code,
        }),
      });
    } catch {
      // fallback persists locally + Firestore below
    }

    const nextList = records.map((r) => (r.id === updated.id ? updated : r));
    setRecords(nextList);
    saveStage4LocalRecords(instId, nextList);
    await upsertStage4RecordToFirestore(updated);
    logAudit(
      `${updated.title} -> ${nextStatus}`,
      'entrenamientos',
      `Cambio de estado realizado por ${viewerName}`
    );
    setFeedbackBanner({
      type: 'success',
      text: `"${updated.title}" actualizado a estado "${nextStatus}".`,
    });
  };

  const handlePushToLab = (rec: Stage4Record) => {
    const workout = pushStage4BlockToTrainingLab({
      institutionId: instId,
      institutionName: activeInstitution.name,
      record: rec,
      actorUid: viewerUid,
      actorName: viewerName,
    });
    logAudit(
      `${rec.title} enviado a Training Lab`,
      'entrenamientos',
      `Bloque "${workout.title}" creado en Training Lab`
    );
    addNotification({
      title: 'Bloque PF enviado a Training Lab',
      body: `${rec.title} disponible en Agenda & Sesiones Lab.`,
      level: 'info',
    });
    setFeedbackBanner({
      type: 'success',
      text: `Bloque "${workout.title}" integrado en Entrenamientos -> Agenda & Sesiones Lab.`,
    });
  };

  const handleDeleteRecord = async (rec: Stage4Record) => {
    try {
      await fetch(
        `/api/stage4/records/${encodeURIComponent(rec.id)}?institutionId=${encodeURIComponent(instId)}&actorRole=${encodeURIComponent(effectiveRole)}`,
        { method: 'DELETE' }
      );
    } catch {
      // fallback
    }
    const nextList = records.filter((r) => r.id !== rec.id);
    setRecords(nextList);
    saveStage4LocalRecords(instId, nextList);
    await deleteStage4RecordFromFirestore(instId, rec.id);
    setFeedbackBanner({ type: 'success', text: `Registro "${rec.title}" eliminado.` });
  };

  const parseBulkRows = (text: string): Stage4BatchRowInput[] => {
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    return lines.map((line, i) => {
      const cols = line.split(/[;,]/).map((c) => c.trim());
      return {
        title: cols[0] || `${activeCapability.title} #${i + 1}`,
        personName: cols[1] || undefined,
        categoryName: cols[2] || draftCategoryName,
        payload: {
          ...Object.fromEntries(
            activeCapability.fields.map((f, fIdx) => [
              f.key,
              cols[fIdx + 1] ?? f.defaultValue ?? (f.type === 'number' ? 1 : 'OK'),
            ])
          ),
        },
      };
    });
  };

  const handleBulkDryRun = () => {
    const rows = parseBulkRows(bulkRawText);
    if (rows.length === 0) {
      setFeedbackBanner({ type: 'error', text: 'Pegá al menos una línea para previsualizar el lote.' });
      return;
    }
    const preview = buildStage4BatchPreviewPure({
      ax04Code: activeCapability.code,
      institutionId: instId,
      rows,
    });
    setBulkPreview(preview);
  };

  const handleBulkExecute = async () => {
    if (!bulkPreview) return;
    setBulkLoading(true);
    const rows = parseBulkRows(bulkRawText);
    const res = await executeStage4BulkServer({
      institutionId: instId,
      ax04Code: activeCapability.code,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
      idempotencyKey: bulkPreview.idempotencyKey,
      rows,
    });
    setBulkLoading(false);

    if (res.skippedDuplicate) {
      setFeedbackBanner({
        type: 'warning',
        text: `Lote idempotente ya procesado (${bulkPreview.idempotencyKey}). No se duplicaron registros.`,
      });
      setBulkOpen(false);
      return;
    }

    if (res.records.length > 0) {
      const nextList = [...res.records, ...records];
      setRecords(nextList);
      saveStage4LocalRecords(instId, nextList);
      for (const rec of res.records) {
        await upsertStage4RecordToFirestore(rec);
      }
    }

    setFeedbackBanner({
      type: res.errorCount > 0 ? 'warning' : 'success',
      text: `Lote ejecutado: ${res.createdCount} creados · ${res.errorCount} errores.`,
    });
    setBulkOpen(false);
    setBulkPreview(null);
    setBulkRawText('');
  };

  const subSurface =
    'rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-3)]/55 text-[var(--sp-text)]';
  const inputSurface = 'sp-input';

  return (
    <div className={`space-y-4 ${compactMode ? '' : 'mt-2'}`}>
      <ModernWorkspaceHeader
        metaSegments={[
          'ATHLONIX · Preparación Física',
          activeInstitution.name,
          effectiveRole,
          loadingServer ? 'Sincronizando…' : null,
        ]}
        title={title}
        subtitle={subtitle}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <ModernSegmentedTabs
              value={viewMode}
              onChange={(next) => setViewMode(next)}
              items={[
                { id: 'operacion', label: 'Operación', count: visibleRecords.length },
                {
                  id: 'referencias',
                  label: 'Bibliotecas & 10 Deportes',
                  icon: <BookOpen className="w-3.5 h-3.5" />,
                },
                ...(showAuditMatrix
                  ? [{ id: 'auditoria' as const, label: 'Catálogo' }]
                  : []),
              ]}
            />

            <button
              type="button"
              onClick={() => exportStage4CSV(activeInstitution.name, visibleRecords)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--sp-border)] bg-[var(--sp-surface-2)] text-[var(--sp-text)] hover:border-[var(--sp-border-strong)] cursor-pointer transition-colors whitespace-nowrap"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={() => exportStage4PDF(activeInstitution.name, visibleRecords)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--sp-border)] bg-[var(--sp-surface-2)] text-[var(--sp-text)] hover:border-[var(--sp-border-strong)] cursor-pointer transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-rose-500" />
              <span>PDF</span>
            </button>
            {canCreateOrEdit && (
              <button
                type="button"
                onClick={() => openComposerForCapability(activeCapability)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[var(--sp-accent)] hover:bg-[var(--sp-accent-hover)] text-white cursor-pointer transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Nuevo Registro</span>
              </button>
            )}
          </div>
        }
        kpis={[
          { label: 'Registros PF Visibles', value: analytics.totalRecords },
          {
            label: 'Cumplimiento Medio',
            value: analytics.avgCompliancePct !== null ? `${analytics.avgCompliancePct}%` : '—',
            accent: 'emerald',
          },
          {
            label: 'Simetría Bilateral (LSI)',
            value: analytics.avgSymmetryLsiPct !== null ? `${analytics.avgSymmetryLsiPct}%` : '—',
            accent: 'sky',
          },
          {
            label: 'Alertas Estímulo / Riesgo',
            value: analytics.highAlertCount,
            accent: 'rose',
          },
          {
            label: 'Pendientes / Consent.',
            value: analytics.pendingHealthOrConsentCount,
            accent: 'amber',
          },
        ]}
      />

      {/* Status / Validation Feedback Banner */}
      {feedbackBanner && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs sm:text-sm flex items-center justify-between gap-3 ${
            feedbackBanner.type === 'error'
              ? 'bg-rose-500/10 border-rose-500/35 text-rose-700 dark:text-rose-200'
              : feedbackBanner.type === 'warning'
              ? 'bg-amber-500/10 border-amber-500/35 text-amber-700 dark:text-amber-200'
              : 'bg-emerald-500/10 border-emerald-500/35 text-emerald-700 dark:text-emerald-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedbackBanner.type === 'error' ? (
              <ShieldAlert className="w-4 h-4 shrink-0" />
            ) : feedbackBanner.type === 'warning' ? (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{feedbackBanner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackBanner(null)}
            className="text-current opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search & Category Tabs */}
      <div className="sp-modern-shell p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--sp-text-soft)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por deportista, deporte, ejercicio o título..."
              className={`${inputSurface} w-full pl-9 pr-3 py-2 text-xs sm:text-sm`}
            />
          </div>
          {activeCapability.supportsBatch && canCreateOrEdit && (
            <button
              type="button"
              onClick={() => {
                setBulkPreview(null);
                setBulkOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300 hover:bg-sky-500/20 cursor-pointer whitespace-nowrap"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>Lote Masivo</span>
            </button>
          )}
        </div>

        <ModernSegmentedTabs
          value={selectedCategoryId}
          onChange={(next) => setSelectedCategoryId(next as Ax04CategoryId | 'ALL')}
          items={[
            { id: 'ALL', label: 'Todas', count: scopedCapabilities.length },
            ...scopedCategories.map((cat) => ({
              id: cat.id,
              label: cat.name,
            })),
          ]}
        />
      </div>

      {/* VIEW 1: CATALOG MATRIX */}
      {viewMode === 'auditoria' ? (
        <div className="sp-modern-shell p-4 sm:p-5 space-y-3">
          <div>
            <h3 className="font-display text-sm font-bold text-[var(--sp-text)]">
              Catálogo de Capacidades de Preparación Física
            </h3>
            <p className="text-xs text-[var(--sp-text-muted)]">
              Seleccioná una capacidad operativa para prescribir y registrar sesiones.
            </p>
          </div>

          <div className="overflow-x-auto max-h-[560px] border border-[var(--sp-border)] rounded-xl">
            <table className="sp-modern-table w-full text-left text-xs">
              <thead className="bg-[var(--sp-surface-3)] sticky top-0 z-10">
                <tr>
                  <th className="p-3">Área</th>
                  <th className="p-3">Capacidad</th>
                  <th className="p-3">Módulo Anfitrión</th>
                  <th className="p-3 text-right">Acción</th>
                </tr>
              </thead>
              <tbody>
                {visibleCapabilitiesInSidebar.map((cap) => (
                  <tr key={cap.code}>
                    <td className="p-3 text-[var(--sp-text-muted)] whitespace-nowrap">
                      {cap.categoryName}
                    </td>
                    <td className="p-3 font-medium text-[var(--sp-text)]">
                      <div>{cap.title}</div>
                      <div className="text-[11px] text-[var(--sp-text-muted)]">{cap.description}</div>
                    </td>
                    <td className="p-3 font-mono text-[11px] text-[var(--sp-text-muted)] whitespace-nowrap">
                      {cap.hostModuleId}
                    </td>
                    <td className="p-3 text-right whitespace-nowrap">
                      {canCreateOrEdit ? (
                        <button
                          type="button"
                          onClick={() => {
                            setViewMode('operacion');
                            openComposerForCapability(cap);
                          }}
                          className="px-3 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-600 text-rose-600 dark:text-rose-300 hover:text-white border border-rose-500/30 font-semibold cursor-pointer transition-colors"
                        >
                          Operar
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setViewMode('operacion');
                            setSelectedCapCode(cap.code);
                          }}
                          className="px-3 py-1 rounded-lg border border-[var(--sp-border)] text-[var(--sp-text-muted)] hover:text-[var(--sp-text)] text-[11px] cursor-pointer"
                        >
                          Ver
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : viewMode === 'referencias' ? (
        /* VIEW 2: REFERENCE LIBRARIES */
        <div className="space-y-4">
          <div className="sp-modern-shell p-4 sm:p-5 space-y-3">
            <div>
              <h3 className="font-display text-sm font-bold text-[var(--sp-text)]">
                Preparación Física por Deporte (10 Disciplinas Operativas)
              </h3>
              <p className="text-xs text-[var(--sp-text-muted)]">
                Demandas energéticas, vectores de fuerza, prevención prioritaria y bloque tipo listos para prescribir.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {STAGE4_SPORT_CONDITIONING_PRESETS.map((preset) => {
                const cap = getStage4Capability(preset.ax04Code);
                return (
                  <div key={preset.ax04Code} className={`${subSurface} p-3.5 space-y-2`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[var(--sp-accent)]">
                        {preset.sport}
                      </span>
                      {cap && canCreateOrEdit && (
                        <button
                          type="button"
                          onClick={() => {
                            setViewMode('operacion');
                            openComposerForCapability(
                              cap,
                              undefined,
                              {
                                primaryFocus: preset.energyDemands,
                                blockPrescription: preset.sampleBlock,
                                preventionPriority: preset.injuryPreventionFocus,
                              },
                              `Bloque PF ${preset.sport}`
                            );
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[var(--sp-accent)] hover:bg-[var(--sp-accent-hover)] text-white text-[11px] font-semibold cursor-pointer"
                        >
                          Usar en Sesión
                        </button>
                      )}
                    </div>
                    <div className="text-[11px] space-y-1 text-[var(--sp-text-muted)]">
                      <p>
                        <strong className="text-[var(--sp-text)]">Demanda:</strong> {preset.energyDemands}
                      </p>
                      <p>
                        <strong className="text-[var(--sp-text)]">Vectores:</strong> {preset.primaryVectors}
                      </p>
                      <p>
                        <strong className="text-amber-600 dark:text-amber-300">Prevención:</strong>{' '}
                        {preset.injuryPreventionFocus}
                      </p>
                      <p>
                        <strong className="text-emerald-600 dark:text-emerald-300">Microciclo:</strong>{' '}
                        {preset.weeklyMicrocycleAnchor}
                      </p>
                      <p className="font-mono text-[10px] text-sky-700 dark:text-sky-300 bg-[var(--sp-surface-2)] p-2 rounded-lg border border-[var(--sp-border)]">
                        {preset.sampleBlock}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="sp-modern-shell p-4 space-y-2.5">
              <h4 className="font-display text-xs font-bold text-[var(--sp-accent)]">
                Plantillas de Fuerza por Experiencia
              </h4>
              <div className="space-y-2 text-xs">
                {STAGE4_STRENGTH_EXPERIENCE_TEMPLATES.map((tpl) => (
                  <div key={tpl.level} className={`${subSurface} p-2.5`}>
                    <div className="font-bold text-[var(--sp-text)]">{tpl.level}</div>
                    <div className="text-[11px] text-[var(--sp-text-muted)] mt-0.5 tabular-nums">
                      {tpl.sets} · {tpl.repsRange} · {tpl.intensityPct} · {tpl.rir} · Pausa {tpl.restSec}
                    </div>
                    <div className="text-[11px] text-emerald-600 dark:text-emerald-300 mt-0.5">
                      {tpl.focus}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="sp-modern-shell p-4 space-y-2.5">
              <h4 className="font-display text-xs font-bold text-sky-600 dark:text-sky-400">
                Complejos con Barra y Salidas de Velocidad
              </h4>
              <div className="space-y-2 text-xs">
                {STAGE4_BARBELL_COMPLEXES.map((c) => (
                  <div key={c.name} className={`${subSurface} p-2.5`}>
                    <div className="flex justify-between font-bold text-[var(--sp-text)]">
                      <span>{c.name}</span>
                      <span className="font-mono text-sky-600 dark:text-sky-300">{c.ratio}</span>
                    </div>
                    <div className="text-[11px] text-[var(--sp-text)] mt-0.5">{c.sequence}</div>
                    <div className="text-[10px] text-[var(--sp-text-muted)]">{c.purpose}</div>
                  </div>
                ))}
                {STAGE4_START_POSITIONS.slice(0, 3).map((s) => (
                  <div key={s.position} className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-2)] p-2.5">
                    <div className="font-semibold text-[11px] text-[var(--sp-text)]">{s.position}</div>
                    <div className="text-[10px] text-[var(--sp-text-muted)]">
                      {s.cue} · Objetivo: {s.target}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="sp-modern-shell p-4 space-y-2.5">
              <h4 className="font-display text-xs font-bold text-emerald-600 dark:text-emerald-400">
                Mapa Articular & Sustitución por Material
              </h4>
              <div className="space-y-2 text-xs">
                {STAGE4_JOINT_MOBILITY_MAP.map((jm) => (
                  <div key={jm.joint} className={`${subSurface} p-2.5`}>
                    <div className="flex justify-between font-bold text-[11px] text-[var(--sp-text)]">
                      <span>{jm.joint}</span>
                      <span className="text-emerald-600 dark:text-emerald-400">{jm.normalBenchmark}</span>
                    </div>
                    <div className="text-[11px] text-[var(--sp-text-muted)]">{jm.drill}</div>
                  </div>
                ))}
                {STAGE4_EQUIPMENT_SWAPS.map((sw) => (
                  <div key={sw.missing} className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-2)] p-2.5">
                    <div className="text-[11px] font-semibold text-[var(--sp-text)]">
                      Sin {sw.missing} → Con {sw.available}
                    </div>
                    <div className="text-[10px] text-[var(--sp-text-muted)]">{sw.patternPreserved}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="sp-modern-shell p-4 space-y-2.5">
              <h4 className="font-display text-xs font-bold text-amber-600 dark:text-amber-400">
                Sustituciones No-Diagnósticas y Adulto Mayor
              </h4>
              <div className="space-y-2 text-xs">
                {Object.values(STAGE4_PAIN_SAFE_SWAPS).map((ps) => (
                  <div key={ps.zone} className={`${subSurface} p-2.5`}>
                    <div className="flex justify-between font-bold text-[11px] text-[var(--sp-text)]">
                      <span>{ps.zone}</span>
                      <span className="text-amber-600 dark:text-amber-300">
                        Derivar Kine si EVA ≥ {ps.escalateIfVasGe}
                      </span>
                    </div>
                    <div className="text-[10px] text-rose-600 dark:text-rose-300 mt-0.5">
                      Evitar: {ps.avoidPatterns}
                    </div>
                    <div className="text-[10px] text-emerald-600 dark:text-emerald-300">
                      Alternativa: {ps.safeAlternatives}
                    </div>
                  </div>
                ))}
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-800 dark:text-amber-200">
                  <div className="font-bold">Guía Segura Adulto Mayor</div>
                  <p>{STAGE4_OLDER_ADULT_SAFE_GUIDES.intensityRule}</p>
                  <p className="mt-1 opacity-90">{STAGE4_OLDER_ADULT_SAFE_GUIDES.redFlagsNote}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* VIEW 3: OPERATIONAL SPLIT WORKBENCH */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Capability Selector */}
          <div className="lg:col-span-4 sp-modern-shell p-3.5 space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <span className="font-display text-xs font-bold text-[var(--sp-text)]">
                Capacidades ({visibleCapabilitiesInSidebar.length})
              </span>
              {loadingServer && (
                <span className="text-[11px] text-[var(--sp-text-muted)] flex items-center gap-1">
                  <Clock className="w-3 h-3 animate-spin" /> Sincronizando
                </span>
              )}
            </div>

            <div className="max-h-[560px] overflow-y-auto space-y-1.5 pr-1">
              {visibleCapabilitiesInSidebar.map((cap) => {
                const isSelected = cap.code === activeCapability.code;
                const countForCap = visibleRecords.filter((r) => r.ax04Code === cap.code).length;
                return (
                  <button
                    key={cap.code}
                    type="button"
                    onClick={() => setSelectedCapCode(cap.code)}
                    className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--sp-accent-soft)] border-[var(--sp-accent)] text-[var(--sp-text)]'
                        : 'bg-[var(--sp-surface-3)]/55 border-[var(--sp-border)] text-[var(--sp-text-muted)] hover:text-[var(--sp-text)] hover:border-[var(--sp-border-strong)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold line-clamp-1 text-[var(--sp-text)]">
                        {cap.title}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {cap.calculatorKind !== 'none' && (
                          <Calculator className="w-3 h-3 text-sky-500" />
                        )}
                        {countForCap > 0 && (
                          <span className="px-1.5 py-0.5 rounded bg-[var(--sp-surface-2)] border border-[var(--sp-border)] text-[10px] font-mono font-bold text-[var(--sp-text)] tabular-nums">
                            {countForCap}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-[11px] line-clamp-2 mt-1 text-[var(--sp-text-muted)]">
                      {cap.description}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Active Capability Details + Records Feed */}
          <div className="lg:col-span-8 space-y-4">
            {/* Active Capability Card */}
            <div className="sp-modern-shell p-4 sm:p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--sp-text-muted)]">
                    <span className="font-semibold text-[var(--sp-accent)]">
                      {activeCapability.categoryName}
                    </span>
                    {activeCapability.calculatorKind !== 'none' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-300 font-medium">
                          <Calculator className="w-3 h-3" /> Cálculo Automático
                        </span>
                      </>
                    )}
                    {activeCapability.requiresMinorConsentCheck && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-300 font-medium">
                          <ShieldCheck className="w-3 h-3" /> Control Menores
                        </span>
                      </>
                    )}
                    {activeCapability.clinicalRestrictionMode !== 'none' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-300 font-medium">
                          <Lock className="w-3 h-3" /> Privacidad Salud
                        </span>
                      </>
                    )}
                  </div>
                  <h3 className="font-display text-base font-bold text-[var(--sp-text)] flex items-center gap-2">
                    <Dumbbell className="w-4 h-4 text-[var(--sp-accent)] shrink-0" />
                    <span>{activeCapability.title}</span>
                  </h3>
                  <p className="text-xs text-[var(--sp-text-muted)]">{activeCapability.description}</p>
                </div>

                {canCreateOrEdit && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openComposerForCapability(activeCapability)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[var(--sp-accent)] hover:bg-[var(--sp-accent-hover)] text-white cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Registrar</span>
                    </button>
                  </div>
                )}
              </div>

              {(activeCapability.clinicalRestrictionMode !== 'none' ||
                activeCapability.code === 'AX-04-055' ||
                activeCapability.code === 'AX-04-079') && (
                <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-[11px] text-amber-800 dark:text-amber-200 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                    <span>Aviso Profesional y Límite No-Diagnóstico</span>
                  </div>
                  <p>{CLINICAL_NON_DIAGNOSTIC_DISCLAIMER}</p>
                  {activeCapability.code === 'AX-04-097' && (
                    <p className="opacity-90">
                      {getDietaryAllergySafetyNotice().estimationDisclaimer} ·{' '}
                      {getDietaryAllergySafetyNotice().sourceLabel}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Records List */}
            <div className="sp-modern-shell p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-display text-sm font-bold text-[var(--sp-text)] flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[var(--sp-accent)]" />
                  <span>Registros de Preparación Física ({visibleRecords.length})</span>
                </h4>
                <span className="font-mono text-[11px] text-[var(--sp-text-muted)]">{instId}</span>
              </div>

              {visibleRecords.length === 0 ? (
                <ModernEmptyState
                  icon={<Dumbbell className="w-5 h-5" />}
                  title="Sin registros visibles"
                  description="No hay registros de preparación física para este filtro o nivel de acceso."
                  actionLabel={canCreateOrEdit ? 'Crear registro' : undefined}
                  onAction={canCreateOrEdit ? () => openComposerForCapability(activeCapability) : undefined}
                />
              ) : (
                <div className="space-y-3 max-h-[580px] overflow-y-auto pr-1">
                  {visibleRecords.map((rec) => {
                    const cap = getStage4Capability(rec.ax04Code);
                    const workflowStates = cap?.workflowStates || ['Activo', 'Archivado'];
                    const derived = cap ? computeStage4DerivedMetricsPure(cap, rec.payload) : null;

                    return (
                      <div key={rec.id} className={`${subSurface} p-4 space-y-3`}>
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px]">
                              {cap && (
                                <span className="font-semibold text-[var(--sp-accent)]">
                                  {cap.title}
                                </span>
                              )}
                              <span className="font-semibold text-emerald-600 dark:text-emerald-300">
                                · {rec.status}
                              </span>
                              {rec.categoryName && (
                                <span className="text-[var(--sp-text-muted)]">· {rec.categoryName}</span>
                              )}
                              {rec.personName && (
                                <span className="text-sky-600 dark:text-sky-300">· {rec.personName}</span>
                              )}
                              {rec.isMinorSubject && (
                                <span
                                  className={`font-semibold ${
                                    rec.guardianConsentVerified
                                      ? 'text-emerald-600 dark:text-emerald-300'
                                      : 'text-amber-600 dark:text-amber-300'
                                  }`}
                                >
                                  · {rec.guardianConsentVerified ? 'Menor c/ Consentimiento' : 'Menor Pendiente Consent.'}
                                </span>
                              )}
                            </div>
                            <h5 className="font-display text-sm font-bold text-[var(--sp-text)]">
                              {rec.title}
                            </h5>
                            <div className="text-[11px] text-[var(--sp-text-muted)]">
                              Responsable: {rec.responsibleName} ({rec.responsibleRole}) ·{' '}
                              {rec.sedeName || 'Sede Central'} ·{' '}
                              {rec.updatedAtISO.slice(0, 16).replace('T', ' ')}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            {canCreateOrEdit && (
                              <button
                                type="button"
                                onClick={() => handlePushToLab(rec)}
                                title="Convertir en sesión/bloque en Training Lab"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 cursor-pointer"
                              >
                                <Send className="w-3 h-3" />
                                <span>Training Lab</span>
                              </button>
                            )}
                            {cap && canCreateOrEdit && (
                              <button
                                type="button"
                                onClick={() => openComposerForCapability(cap, rec)}
                                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-[var(--sp-border)] bg-[var(--sp-surface-2)] hover:border-[var(--sp-border-strong)] text-[var(--sp-text)] cursor-pointer"
                              >
                                Editar
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setHistoryRecord(rec)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-[var(--sp-border)] bg-[var(--sp-surface-2)] hover:border-[var(--sp-border-strong)] text-[var(--sp-text)] cursor-pointer"
                            >
                              <History className="w-3 h-3" />
                              <span>({rec.history.length})</span>
                            </button>
                            {canCreateOrEdit && (
                              <button
                                type="button"
                                onClick={() => handleDeleteRecord(rec)}
                                className="p-1.5 rounded-lg border border-rose-500/30 text-rose-500 hover:bg-rose-500/15 cursor-pointer"
                                title="Eliminar registro"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Deterministic Calculator Card Output */}
                        {derived && (
                          <div className={`rounded-xl border p-3 space-y-1.5 ${SEVERITY_STYLE[derived.severity]}`}>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="text-xs font-bold flex items-center gap-1.5 tabular-nums">
                                <Activity className="w-3.5 h-3.5" />
                                {derived.headline}
                              </div>
                              <span className="font-mono text-[10px] font-semibold tabular-nums">
                                {derived.badge}
                              </span>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px] tabular-nums">
                              {derived.details.map((d) => (
                                <div key={d.label} className="bg-[var(--sp-surface-2)]/70 rounded-lg px-2 py-1 border border-[var(--sp-border)]">
                                  <div className="text-[9px] uppercase opacity-75">{d.label}</div>
                                  <div className="font-semibold">{d.value}</div>
                                </div>
                              ))}
                            </div>
                            {derived.recommendation && (
                              <div className="text-[11px] opacity-90">{derived.recommendation}</div>
                            )}
                          </div>
                        )}

                        {/* Payload key-values */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs">
                          {Object.entries(rec.payload).map(([k, v]) => (
                            <div
                              key={k}
                              className="rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface-2)] px-2.5 py-1.5"
                            >
                              <div className="text-[10px] uppercase tracking-wide text-[var(--sp-text-soft)]">
                                {k}
                              </div>
                              <div className="font-medium text-[var(--sp-text)] break-words">
                                {typeof v === 'boolean' ? (v ? 'Sí' : 'No') : String(v)}
                              </div>
                            </div>
                          ))}
                        </div>

                        {rec.functionalRestrictionsSummary && (
                          <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs text-sky-800 dark:text-sky-200">
                            <span className="font-bold">Pauta operativa para Staff/PF: </span>
                            {rec.functionalRestrictionsSummary}
                          </div>
                        )}
                        {rec.clinicalPrivateNotes && (
                          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
                            <span className="font-bold">Nota clínica/nutricional reservada: </span>
                            {rec.clinicalPrivateNotes}
                          </div>
                        )}
                        {rec.allergySource && (
                          <div className="text-[11px] text-emerald-600 dark:text-emerald-300">
                            Fuente de datos alimentarios: <strong>{rec.allergySource}</strong> ·{' '}
                            {rec.dietaryValidatedByProfessional
                              ? 'Validado por Nutricionista'
                              : 'Estimación pendiente de validación profesional'}
                          </div>
                        )}
                        {rec.safetyNotice && (
                          <div className="text-[11px] text-amber-600 dark:text-amber-300">
                            {rec.safetyNotice}
                          </div>
                        )}

                        {canCreateOrEdit && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[var(--sp-border)]">
                            <span className="text-[11px] text-[var(--sp-text-soft)] mr-1">Flujo:</span>
                            {workflowStates.map((st) => (
                              <button
                                key={st}
                                type="button"
                                disabled={rec.status === st}
                                onClick={() => handleTransition(rec, st)}
                                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border transition cursor-pointer ${
                                  rec.status === st
                                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300 cursor-default'
                                    : 'bg-[var(--sp-surface-2)] border-[var(--sp-border)] text-[var(--sp-text-muted)] hover:border-[var(--sp-accent)] hover:text-[var(--sp-text)]'
                                }`}
                              >
                                {st}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* COMPOSER MODAL */}
      {composerOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <form
            onSubmit={handleSaveRecord}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] text-[var(--sp-text)] p-5 sm:p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[var(--sp-border)] pb-3">
              <div>
                <div className="font-mono text-xs font-bold text-[var(--sp-accent)]">
                  {activeCapability.categoryName}
                </div>
                <h3 className="font-display text-lg font-bold">{activeCapability.title}</h3>
                <p className="text-xs text-[var(--sp-text-muted)] mt-0.5">
                  {activeCapability.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="p-1.5 rounded-lg border border-[var(--sp-border)] hover:bg-[var(--sp-surface-3)] text-[var(--sp-text-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {liveComposerDerived && (
              <div className={`rounded-xl border p-3 space-y-1.5 ${SEVERITY_STYLE[liveComposerDerived.severity]}`}>
                <div className="flex items-center justify-between gap-2 text-xs font-bold tabular-nums">
                  <span className="flex items-center gap-1.5">
                    <Calculator className="w-4 h-4" />
                    Cálculo en Tiempo Real: {liveComposerDerived.headline}
                  </span>
                  <span className="font-mono text-[10px]">{liveComposerDerived.badge}</span>
                </div>
                {liveComposerDerived.recommendation && (
                  <p className="text-[11px] opacity-90">{liveComposerDerived.recommendation}</p>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[var(--sp-text-muted)] mb-1">
                  Título operativo *
                </label>
                <input
                  type="text"
                  required
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  className={`${inputSurface} w-full px-3 py-2 text-sm`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--sp-text-muted)] mb-1">
                  Categoría / Equipo / Grupo
                </label>
                <select
                  value={draftCategoryName}
                  onChange={(e) => setDraftCategoryName(e.target.value)}
                  className={`${inputSurface} w-full px-3 py-2 text-xs`}
                >
                  {unifiedCategories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}{c.division || c.ageRangeLabel ? ` (${c.division || c.ageRangeLabel})` : ''}
                    </option>
                  ))}
                  <option value="Plantel Superior">Plantel Superior</option>
                  <option value="Juveniles">Juveniles</option>
                  <option value="Socios Sala">Socios Sala</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--sp-text-muted)] mb-1">Sede</label>
                <select
                  value={draftSedeName}
                  onChange={(e) => setDraftSedeName(e.target.value)}
                  className={`${inputSurface} w-full px-3 py-2 text-xs`}
                >
                  {(activeInstitution.branches || []).map((b) => (
                    <option key={b.id} value={b.name}>
                      {b.name}
                    </option>
                  ))}
                  <option value="Sede Central">Sede Central</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[var(--sp-text-muted)] mb-1">
                  Deportista / Socio vinculado (opcional según bloque)
                </label>
                <select
                  value={draftPersonId}
                  onChange={(e) => setDraftPersonId(e.target.value)}
                  className={`${inputSurface} w-full px-3 py-2 text-xs`}
                >
                  <option value="">-- A nivel equipo / bloque / sala general --</option>
                  {institutionPersonas.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.subtitle || p.status})
                    </option>
                  ))}
                </select>
              </div>

              {activeCapability.fields.map((field) => {
                const val = draftPayload[field.key];
                return (
                  <div
                    key={field.key}
                    className={field.type === 'textarea' ? 'sm:col-span-2' : ''}
                  >
                    <label className="block text-xs font-semibold text-[var(--sp-text-muted)] mb-1">
                      {field.label} {field.required ? '*' : ''}{' '}
                      {field.unit ? <span className="text-[var(--sp-text-soft)]">({field.unit})</span> : ''}
                    </label>
                    {field.type === 'textarea' ? (
                      <textarea
                        rows={2}
                        required={field.required}
                        placeholder={field.placeholder}
                        value={String(val ?? '')}
                        onChange={(e) =>
                          setDraftPayload((prev) => ({ ...prev, [field.key]: e.target.value }))
                        }
                        className={`${inputSurface} w-full px-3 py-2 text-xs`}
                      />
                    ) : field.type === 'select' ? (
                      <select
                        required={field.required}
                        value={String(val ?? field.options?.[0] ?? '')}
                        onChange={(e) =>
                          setDraftPayload((prev) => ({ ...prev, [field.key]: e.target.value }))
                        }
                        className={`${inputSurface} w-full px-3 py-2 text-xs`}
                      >
                        {(field.options || []).map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : field.type === 'boolean' ? (
                      <label className="inline-flex items-center gap-2 text-xs bg-[var(--sp-surface-3)] border border-[var(--sp-border)] rounded-xl px-3 py-2 w-full cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(val)}
                          onChange={(e) =>
                            setDraftPayload((prev) => ({ ...prev, [field.key]: e.target.checked }))
                          }
                        />
                        <span>{Boolean(val) ? 'Confirmado / Sí' : 'Pendiente / No'}</span>
                      </label>
                    ) : (
                      <input
                        type={
                          field.type === 'number'
                            ? 'number'
                            : field.type === 'date'
                            ? 'date'
                            : 'text'
                        }
                        step={field.type === 'number' ? 'any' : undefined}
                        required={field.required}
                        placeholder={field.placeholder}
                        value={String(val ?? '')}
                        onChange={(e) =>
                          setDraftPayload((prev) => ({
                            ...prev,
                            [field.key]:
                              field.type === 'number' ? Number(e.target.value) : e.target.value,
                          }))
                        }
                        className={`${inputSurface} w-full px-3 py-2 text-xs tabular-nums`}
                      />
                    )}
                  </div>
                );
              })}

              {(activeCapability.requiresMinorConsentCheck ||
                activeCapability.privacyTier === 'family_authorized') && (
                <div className="sm:col-span-2 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 space-y-2 text-xs text-amber-800 dark:text-amber-200">
                  <div className="font-bold flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    Control Legal de Menores y Aprobación de Familias
                  </div>
                  <div className="flex flex-wrap gap-4">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draftIsMinor}
                        onChange={(e) => setDraftIsMinor(e.target.checked)}
                      />
                      <span>Deportista menor de edad</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draftGuardianConsent}
                        onChange={(e) => setDraftGuardianConsent(e.target.checked)}
                      />
                      <span>Consentimiento parental verificado</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draftCoordinatorApproved}
                        onChange={(e) => setDraftCoordinatorApproved(e.target.checked)}
                      />
                      <span>Aprobado por Coordinación / Dirección</span>
                    </label>
                  </div>
                </div>
              )}

              {activeCapability.clinicalRestrictionMode !== 'none' && (
                <div className="sm:col-span-2 rounded-xl border border-sky-500/30 bg-sky-500/10 p-3 space-y-2.5 text-xs">
                  <div className="font-bold text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
                    <Lock className="w-4 h-4" />
                    Aislamiento Clínico-Operativo ({CLINICAL_NON_DIAGNOSTIC_DISCLAIMER})
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[var(--sp-text-muted)] mb-1">
                      Restricciones operativas visibles para Preparador Físico y DT (sin diagnóstico)
                    </label>
                    <input
                      type="text"
                      value={draftFunctionalSummary}
                      onChange={(e) => setDraftFunctionalSummary(e.target.value)}
                      placeholder="Ej.: Evitar saltos de caída y COD >90° por 7 días."
                      className={`${inputSurface} w-full px-3 py-2 text-xs`}
                    />
                  </div>
                  {isClinicalViewer ? (
                    <div>
                      <label className="block text-[11px] font-semibold text-amber-700 dark:text-amber-300 mb-1">
                        Nota Clínica / Nutricional Reservada (Solo roles de Salud autorizados)
                      </label>
                      <textarea
                        rows={2}
                        value={draftClinicalPrivate}
                        onChange={(e) => setDraftClinicalPrivate(e.target.value)}
                        className={`${inputSurface} w-full px-3 py-2 text-xs border-amber-500/40`}
                      />
                    </div>
                  ) : (
                    <div className="text-[11px] text-[var(--sp-text-muted)]">
                      El campo clínico reservado permanece oculto y bloqueado para tu rol operativo ({effectiveRole}).
                    </div>
                  )}

                  {activeCapability.code === 'AX-04-097' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      <input
                        type="text"
                        value={draftAllergySource}
                        onChange={(e) => setDraftAllergySource(e.target.value)}
                        placeholder="Fuente de alergias/hábitos (ej. Ficha médica firmada)"
                        className={`${inputSurface} px-3 py-2 text-xs`}
                      />
                      <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[var(--sp-surface-3)] border border-[var(--sp-border)] text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={draftDietaryValidated}
                          onChange={(e) => setDraftDietaryValidated(e.target.checked)}
                        />
                        <span>Validado por Nutricionista matriculado</span>
                      </label>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--sp-border)]">
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--sp-border)] text-[var(--sp-text-muted)] hover:text-[var(--sp-text)] hover:bg-[var(--sp-surface-3)] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[var(--sp-accent)] hover:bg-[var(--sp-accent-hover)] text-white disabled:opacity-50 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                {saving ? 'Guardando...' : editingRecordId ? 'Guardar Cambios' : 'Guardar Registro'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* HISTORY AUDIT INSPECTOR MODAL */}
      {historyRecord && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] text-[var(--sp-text)] p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--sp-border)] pb-2.5">
              <div>
                <div className="text-xs font-semibold text-[var(--sp-accent)]">
                  {historyRecord.title}
                </div>
                <h3 className="font-display text-sm font-bold">
                  Auditoría de Prescripciones e Historial ({historyRecord.history.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setHistoryRecord(null)}
                className="p-1.5 rounded-lg border border-[var(--sp-border)] text-[var(--sp-text-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto space-y-2 text-xs">
              {historyRecord.history.map((h) => (
                <div
                  key={h.id}
                  className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-3)] p-2.5"
                >
                  <div className="flex justify-between text-[11px] text-[var(--sp-text-muted)]">
                    <span>
                      <strong className="text-[var(--sp-text)]">{h.actorName}</strong> ({h.actorRole})
                    </span>
                    <span className="font-mono">{h.atISO.slice(0, 16).replace('T', ' ')}</span>
                  </div>
                  <div className="font-semibold text-[var(--sp-text)] mt-0.5">{h.action}</div>
                  {h.fromStatus && h.toStatus && (
                    <div className="text-[11px] text-emerald-600 dark:text-emerald-300">
                      {h.fromStatus} {'->'} {h.toStatus}
                    </div>
                  )}
                  {h.previousValue && h.newValue && !h.fromStatus && (
                    <div className="text-[11px] text-sky-600 dark:text-sky-300">
                      Anterior: {h.previousValue} {'->'} Nuevo: {h.newValue}
                    </div>
                  )}
                  {h.note && <div className="text-[11px] text-[var(--sp-text-muted)] mt-0.5">{h.note}</div>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* BULK DRY-RUN + IDEMPOTENT EXECUTION MODAL */}
      {bulkOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] text-[var(--sp-text)] p-5 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-[var(--sp-border)] pb-2.5">
              <div>
                <div className="font-mono text-xs font-bold text-sky-600 dark:text-sky-400">
                  Carga Masiva Idempotente
                </div>
                <h3 className="font-display text-base font-bold">{activeCapability.title}</h3>
                <p className="text-xs text-[var(--sp-text-muted)]">
                  Pegá 1 fila por línea separada por punto y coma (;). Se ejecuta vista previa (Dry-Run) y validación por rol antes de confirmar.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBulkOpen(false)}
                className="p-1.5 rounded-lg border border-[var(--sp-border)] text-[var(--sp-text-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <textarea
              rows={4}
              value={bulkRawText}
              onChange={(e) => {
                setBulkRawText(e.target.value);
                setBulkPreview(null);
              }}
              placeholder={`Ej.:\nBloque Fuerza A; Mateo Valenzuela; Primera División\nBloque Fuerza B; Lucas Pereyra; Primera División`}
              className={`${inputSurface} w-full px-3 py-2 text-xs font-mono`}
            />

            {bulkPreview && (
              <div className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-3)] p-3 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Vista previa: <strong className="text-emerald-600 dark:text-emerald-300">{bulkPreview.validRows} válidos</strong> ·{' '}
                    <strong className="text-rose-600 dark:text-rose-300">{bulkPreview.errorRows} errores</strong>
                  </span>
                  <span className="font-mono text-[11px] text-[var(--sp-text-muted)]">
                    Clave idempotencia: {bulkPreview.idempotencyKey}
                  </span>
                </div>
                <div className="max-h-40 overflow-y-auto space-y-1">
                  {bulkPreview.rows.map((r) => (
                    <div
                      key={r.rowNumber}
                      className={`px-2.5 py-1.5 rounded border text-[11px] ${
                        r.valid
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200'
                          : 'border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-200'
                      }`}
                    >
                      #{r.rowNumber} {r.title} {r.valid ? 'OK' : `Error: ${r.errors.join(', ')}`}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleBulkDryRun}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300 hover:bg-sky-500/20 cursor-pointer"
              >
                Previsualizar Lote (Dry-Run)
              </button>
              <button
                type="button"
                disabled={!bulkPreview || bulkPreview.validRows === 0 || bulkLoading}
                onClick={handleBulkExecute}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-40 cursor-pointer"
              >
                {bulkLoading ? 'Confirmando...' : 'Confirmar Carga'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
