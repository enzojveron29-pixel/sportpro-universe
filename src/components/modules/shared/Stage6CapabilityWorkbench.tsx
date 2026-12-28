import React, { useEffect, useMemo, useState } from 'react';
import {
  Apple,
  BookOpen,
  Calculator,
  ClipboardCheck,
  Download,
  Droplets,
  FileSpreadsheet,
  History,
  Lock,
  Plus,
  Scale,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UploadCloud,
  Utensils,
  X,
} from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import {
  ATHLONIX_STAGE6_CAPABILITIES,
  ATHLONIX_STAGE6_CATEGORIES,
  Ax06CapabilityProfile,
  Ax06CategoryId,
  STAGE6_EDUCATION_LIBRARY,
  STAGE6_FOOD_SUBSTITUTIONS,
  STAGE6_HYDRATION_GUIDELINES,
  STAGE6_MEAL_TEMPLATES,
  STAGE6_STANDARD_FOOD_SOURCES,
  getStage6Capability,
} from '../../../data/athlonixStage6Catalog';
import {
  STAGE6_NON_DIAGNOSTIC_NOTICE,
  STAGE6_SOURCE_ESTIMATION_NOTICE,
  Stage6BatchPreviewResult,
  Stage6BatchRowInput,
  Stage6Record,
  appendNutritionCorrectionPure,
  appendStage6CorrectionOnServer,
  buildStage6BatchPreviewPure,
  canSyncStage6ToFirestore,
  closeAndLockStage6NotePure,
  computeStage6AnalyticsPure,
  computeStage6DerivedMetricsPure,
  deleteStage6RecordFromFirestore,
  evaluateStage6AccessPure,
  executeStage6BulkServer,
  exportStage6MinimizedCSV,
  exportStage6MinimizedPDF,
  extractSafeAllergyOpsBriefs,
  fetchStage6ServerRecords,
  isDerivedClinicalViewerStage6Pure,
  isNutritionClinicalAuthorStage6Pure,
  loadStage6LocalRecords,
  lockStage6RecordOnServer,
  maskDniNutritionPure,
  pushStage6NutritionGuidanceToTrainingLab,
  sanitizeStage6RecordForViewerPure,
  saveStage6LocalRecords,
  saveStage6ServerRecord,
  subscribeStage6RecordsFromFirestore,
  transitionStage6WorkflowPure,
  upsertStage6RecordToFirestore,
  validateStage6DraftPure,
} from '../../../lib/athlonixStage6Service';
import { useUnifiedCategoryRegistry } from '../../../lib/unifiedCategorySync';

export interface Stage6CapabilityWorkbenchProps {
  defaultCategoryIds?: Ax06CategoryId[];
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
  ok: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
  warning: 'border-amber-500/35 bg-amber-500/10 text-amber-300',
  alert: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
};

export const Stage6CapabilityWorkbench: React.FC<Stage6CapabilityWorkbenchProps> = ({
  defaultCategoryIds,
  filterHostModuleId,
  title = 'Nutrición Deportiva, Antropometría e Hidratación',
  subtitle = 'Anamnesis nutricional, ISAK, planificación por jornada/competencia, hidratación WBGT, adherencia, educación con fuente y consultorio nutricional.',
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
    theme,
  } = useSportPro();

  const isDark = theme === 'dark';
  const instId = activeInstitution.id;
  const viewerUid = user?.uid || 'anon';
  const viewerName = user?.displayName || 'Profesional Nutrición';
  const viewerAx02Code = activeAx02Role?.code;
  const isNutriAuthor = isNutritionClinicalAuthorStage6Pure(effectiveRole, viewerAx02Code);
  const isDerivedViewer = isDerivedClinicalViewerStage6Pure(viewerAx02Code);
  const canViewClinicalDetails = isNutriAuthor || isDerivedViewer;
  const isStaffMember =
    effectiveRole !== 'Atleta/Deportista' &&
    effectiveRole !== 'Alumno' &&
    effectiveRole !== 'Usuario general' &&
    effectiveRole !== 'Cliente';

  const { categories: unifiedCategories } = useUnifiedCategoryRegistry(instId);

  const scopedCategories = useMemo(() => {
    if (defaultCategoryIds && defaultCategoryIds.length > 0) {
      return ATHLONIX_STAGE6_CATEGORIES.filter((c) => defaultCategoryIds.includes(c.id));
    }
    return ATHLONIX_STAGE6_CATEGORIES;
  }, [defaultCategoryIds]);

  const scopedCapabilities = useMemo(() => {
    return ATHLONIX_STAGE6_CAPABILITIES.filter((cap) => {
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

  const [viewMode, setViewMode] = useState<'operacion' | 'herramientas' | 'comedor' | 'auditoria'>('operacion');
  const [selectedCategoryId, setSelectedCategoryId] = useState<Ax06CategoryId | 'ALL'>(
    () => (defaultCategoryIds && defaultCategoryIds.length === 1 ? defaultCategoryIds[0] : 'ALL')
  );
  const [selectedCapCode, setSelectedCapCode] = useState<string>(
    () => scopedCapabilities[0]?.code || 'AX-06-001'
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [records, setRecords] = useState<Stage6Record[]>(() => loadStage6LocalRecords(instId));
  const [loadingServer, setLoadingServer] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: 'success' | 'error' | 'warning';
    text: string;
  } | null>(null);

  // Interactive Tools state (Zero paid AI — 100% deterministic formulas)
  const [selectedTemplateId, setSelectedTemplateId] = useState(STAGE6_MEAL_TEMPLATES[0].id);
  const [selectedSubstitutionIdx, setSelectedSubstitutionIdx] = useState(0);
  const [toolBaseWeight, setToolBaseWeight] = useState(72.0);
  const [toolCurWeight, setToolCurWeight] = useState(71.4);
  const [toolBaseSum6, setToolBaseSum6] = useState(52.0);
  const [toolCurSum6, setToolCurSum6] = useState(47.2);
  const [sweatPreKg, setSweatPreKg] = useState(73.2);
  const [sweatPostKg, setSweatPostKg] = useState(72.0);
  const [sweatIntakeL, setSweatIntakeL] = useState(0.8);
  const [sweatDurMin, setSweatDurMin] = useState(90);

  // Form Draft state
  const activeCapability: Ax06CapabilityProfile = useMemo(
    () => getStage6Capability(selectedCapCode) || scopedCapabilities[0] || ATHLONIX_STAGE6_CAPABILITIES[0],
    [selectedCapCode, scopedCapabilities]
  );

  const [sedeName, setSedeName] = useState('Sede Central');
  const [disciplineName, setDisciplineName] = useState(
    unifiedCategories[0]?.disciplineId || unifiedCategories[0]?.name || activeInstitution.rubro || 'Fútbol'
  );
  const [athleteName, setAthleteName] = useState(selectedAthleteName || '');
  const [athleteDni, setAthleteDni] = useState('');
  const [isMinor, setIsMinor] = useState(false);
  const [guardianConsentVerified, setGuardianConsentVerified] = useState(false);
  const [coordinatorApproved, setCoordinatorApproved] = useState(false);
  const [clinicalPrivateNotes, setClinicalPrivateNotes] = useState('');
  const [payloadDraft, setPayloadDraft] = useState<Record<string, unknown>>({});

  // Traceability, Lock & Amendments modal state
  const [inspectRecordId, setInspectRecordId] = useState<string | null>(null);
  const [correctionReason, setCorrectionReason] = useState('');
  const [correctionText, setCorrectionText] = useState('');

  // Batch dry-run modal
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [batchRawJson, setBatchRawJson] = useState<string>('[]');
  const [batchPreview, setBatchPreview] = useState<Stage6BatchPreviewResult | null>(null);

  useEffect(() => {
    if (selectedAthleteName) setAthleteName(selectedAthleteName);
  }, [selectedAthleteName]);

  // Reset payload defaults when active capability changes
  useEffect(() => {
    const defaults: Record<string, unknown> = {};
    for (const f of activeCapability.fields) {
      if (f.defaultValue !== undefined) {
        defaults[f.key] = f.defaultValue;
      } else if (f.type === 'date') {
        defaults[f.key] = new Date().toISOString().slice(0, 10);
      } else if (f.type === 'boolean') {
        defaults[f.key] = false;
      } else if (f.type === 'number') {
        defaults[f.key] = 0;
      } else {
        defaults[f.key] = '';
      }
    }
    setPayloadDraft(defaults);
  }, [activeCapability.code]);

  // Keep local + Server + Firestore in sync per institution
  useEffect(() => {
    const local = loadStage6LocalRecords(instId);
    setRecords(local);

    let cancelled = false;
    setLoadingServer(true);
    fetchStage6ServerRecords({
      institutionId: instId,
      actorUid: viewerUid,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
    })
      .then((serverRows) => {
        if (cancelled || !serverRows) return;
        const mergedMap = new Map<string, Stage6Record>();
        for (const r of local) mergedMap.set(r.id, r);
        for (const r of serverRows) mergedMap.set(r.id, r);
        const merged = Array.from(mergedMap.values()).sort((a, b) =>
          b.updatedAtISO.localeCompare(a.updatedAtISO)
        );
        setRecords(merged);
        saveStage6LocalRecords(instId, merged);
      })
      .finally(() => {
        if (!cancelled) setLoadingServer(false);
      });

    const unsubFs = subscribeStage6RecordsFromFirestore(instId, (fsRows) => {
      if (!fsRows.length) return;
      setRecords((prev) => {
        const map = new Map<string, Stage6Record>();
        for (const r of prev) map.set(r.id, r);
        for (const r of fsRows) map.set(r.id, r);
        const merged = Array.from(map.values()).sort((a, b) =>
          b.updatedAtISO.localeCompare(a.updatedAtISO)
        );
        saveStage6LocalRecords(instId, merged);
        return merged;
      });
    });

    const onLocalSync = () => {
      setRecords(loadStage6LocalRecords(instId));
    };
    window.addEventListener('athlonix-stage6-updated', onLocalSync);

    return () => {
      cancelled = true;
      unsubFs();
      window.removeEventListener('athlonix-stage6-updated', onLocalSync);
    };
  }, [instId, viewerUid, effectiveRole, viewerAx02Code]);

  const capabilitiesForCategory = useMemo(() => {
    if (selectedCategoryId === 'ALL') return scopedCapabilities;
    return scopedCapabilities.filter((c) => c.categoryId === selectedCategoryId);
  }, [scopedCapabilities, selectedCategoryId]);

  useEffect(() => {
    if (
      capabilitiesForCategory.length > 0 &&
      !capabilitiesForCategory.some((c) => c.code === selectedCapCode)
    ) {
      setSelectedCapCode(capabilitiesForCategory[0].code);
    }
  }, [capabilitiesForCategory, selectedCapCode]);

  const visibleRecords = useMemo(() => {
    const allowedCodes = new Set(scopedCapabilities.map((c) => c.code));
    return records
      .filter((r) => allowedCodes.has(r.ax06Code))
      .filter((r) => selectedCategoryId === 'ALL' || r.categoryId === selectedCategoryId)
      .map((r) =>
        sanitizeStage6RecordForViewerPure(r, {
          uid: viewerUid,
          institutionId: instId,
          role: effectiveRole,
          ax02Code: viewerAx02Code,
          linkedAthleteIds: selectedAthleteId ? [selectedAthleteId] : undefined,
        })
      )
      .filter((r): r is Stage6Record => Boolean(r))
      .filter((r) => {
        if (!searchTerm.trim()) return true;
        const q = searchTerm.toLowerCase();
        const capTitle = getStage6Capability(r.ax06Code)?.title || '';
        return (
          r.ax06Code.toLowerCase().includes(q) ||
          capTitle.toLowerCase().includes(q) ||
          (r.athleteName || '').toLowerCase().includes(q) ||
          r.status.toLowerCase().includes(q)
        );
      });
  }, [
    records,
    scopedCapabilities,
    selectedCategoryId,
    viewerUid,
    instId,
    effectiveRole,
    viewerAx02Code,
    selectedAthleteId,
    searchTerm,
  ]);

  const analytics = useMemo(() => computeStage6AnalyticsPure(visibleRecords), [visibleRecords]);
  const allergyOpsBriefs = useMemo(() => extractSafeAllergyOpsBriefs(records), [records]);

  const liveDraftPreview = useMemo(() => {
    return validateStage6DraftPure(
      {
        ax06Code: activeCapability.code,
        institutionId: instId,
        sedeName,
        discipline: disciplineName,
        athleteId: selectedAthleteId,
        athleteName,
        isMinor,
        guardianConsentVerified,
        coordinatorApproved,
        foodDataSource: String(payloadDraft.foodDataSource || ''),
        validatedByName: String(payloadDraft.validatedByName || ''),
        clinicalPrivateNotes: canViewClinicalDetails ? clinicalPrivateNotes : undefined,
        payload: payloadDraft,
      },
      activeCapability
    );
  }, [
    activeCapability,
    instId,
    sedeName,
    disciplineName,
    selectedAthleteId,
    athleteName,
    isMinor,
    guardianConsentVerified,
    coordinatorApproved,
    payloadDraft,
    canViewClinicalDetails,
    clinicalPrivateNotes,
  ]);

  const inspectedRecord = useMemo(
    () => visibleRecords.find((r) => r.id === inspectRecordId) || null,
    [visibleRecords, inspectRecordId]
  );

  // ============================================================================
  // HANDLERS
  // ============================================================================
  const handleCreateRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDerivedViewer) {
      setFeedbackBanner({
        type: 'error',
        text: 'El rol derivado es estrictamente de solo lectura y no puede crear ni editar registros.',
      });
      return;
    }
    if (activeCapability.requiresNutritionClinicalAuthor && !isNutriAuthor) {
      setFeedbackBanner({
        type: 'error',
        text: `La capacidad "${activeCapability.title}" exige autoría de Nutricionista / Salud autorizado.`,
      });
      return;
    }
    if (!liveDraftPreview.valid) {
      setFeedbackBanner({
        type: 'error',
        text: liveDraftPreview.errors.join(' '),
      });
      return;
    }

    setSaving(true);
    const nowISO = new Date().toISOString();
    const recordId = `ax06_${activeCapability.code}_${Date.now()}`;
    const newRecord: Stage6Record = {
      id: recordId,
      ax06Code: activeCapability.code,
      categoryId: activeCapability.categoryId,
      institutionId: instId,
      sedeName,
      discipline: disciplineName,
      athleteId: selectedAthleteId || undefined,
      athleteName: athleteName.trim() || undefined,
      athleteDni: athleteDni.trim() || undefined,
      isMinor,
      guardianVerified: isMinor ? guardianConsentVerified : true,
      guardianConsentVerified,
      coordinatorApproved,
      status: activeCapability.workflowStates[0],
      privacyTier: activeCapability.privacyTier,
      protectionLevel: activeCapability.protectionLevel,
      treatingClinicianUid: viewerUid,
      authorizedClinicianUids: [viewerUid],
      treatingClinicianName: viewerName,
      foodDataSource:
        typeof liveDraftPreview.sanitizedPayload.foodDataSource === 'string'
          ? liveDraftPreview.sanitizedPayload.foodDataSource
          : undefined,
      validatedByName:
        typeof liveDraftPreview.sanitizedPayload.validatedByName === 'string' &&
        liveDraftPreview.sanitizedPayload.validatedByName.trim()
          ? liveDraftPreview.sanitizedPayload.validatedByName
          : isNutriAuthor
            ? viewerName
            : undefined,
      payload: liveDraftPreview.sanitizedPayload,
      clinicalPrivateNotes: canViewClinicalDetails ? clinicalPrivateNotes.trim() || undefined : undefined,
      derivedMetrics: liveDraftPreview.derivedMetrics,
      isLocked: false,
      versionNumber: 1,
      versionHistory: [
        {
          version: 1,
          atISO: nowISO,
          authorUid: viewerUid,
          authorName: viewerName,
          summary: `Alta inicial · ${activeCapability.title}`,
          foodDataSource: String(liveDraftPreview.sanitizedPayload.foodDataSource || ''),
        },
      ],
      corrections: [],
      accessLogs: [],
      history: [
        {
          atISO: nowISO,
          actorUid: viewerUid,
          actorName: viewerName,
          actorRole: effectiveRole,
          action: 'created',
          toState: activeCapability.workflowStates[0],
          note: `Registro creado en ${activeCapability.hostTab}`,
        },
      ],
      createdByUid: viewerUid,
      createdByName: viewerName,
      createdByRole: effectiveRole,
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
    };

    const serverRes = await saveStage6ServerRecord({
      record: newRecord,
      actorUid: viewerUid,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
    });

    if (!serverRes.ok) {
      setSaving(false);
      setFeedbackBanner({ type: 'error', text: serverRes.error || 'Validación rechazada por servidor.' });
      return;
    }

    const saved = serverRes.record || newRecord;
    const next = [saved, ...records];
    setRecords(next);
    saveStage6LocalRecords(instId, next);
    if (canSyncStage6ToFirestore()) {
      await upsertStage6RecordToFirestore(saved).catch(() => undefined);
    }

    logAudit?.('Registro nutricional creado', 'Nutrición', `${saved.athleteName || 'Plantel'}`);
    addNotification?.({
      title: 'Registro nutricional guardado',
      body: `Estado: ${saved.status} · ${saved.athleteName || 'Plantel'}`,
      level: 'info',
      moduleId: 'nutricion',
    });
    setFeedbackBanner({
      type: 'success',
      text: `Registro guardado correctamente.${liveDraftPreview.warnings.length ? ` Aviso: ${liveDraftPreview.warnings[0]}` : ''}`,
    });
    setClinicalPrivateNotes('');
    setSaving(false);
  };

  const handleTransitionRecord = async (record: Stage6Record, toState: string) => {
    const res = transitionStage6WorkflowPure(
      record,
      toState,
      { uid: viewerUid, name: viewerName, role: effectiveRole, ax02Code: viewerAx02Code },
      `Transición operativa (${toState})`
    );
    if (!res.ok || !res.updated) {
      setFeedbackBanner({ type: 'error', text: res.error || 'No se pudo cambiar el estado.' });
      return;
    }
    const next = records.map((r) => (r.id === record.id ? res.updated! : r));
    setRecords(next);
    saveStage6LocalRecords(instId, next);
    await saveStage6ServerRecord({
      record: res.updated,
      actorUid: viewerUid,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
    });
    if (canSyncStage6ToFirestore()) {
      await upsertStage6RecordToFirestore(res.updated).catch(() => undefined);
    }
    setFeedbackBanner({ type: 'success', text: `Registro actualizado a "${toState}".` });
  };

  const handleLockRecord = async (record: Stage6Record) => {
    const res = closeAndLockStage6NotePure(record, {
      uid: viewerUid,
      name: viewerName,
      role: effectiveRole,
      ax02Code: viewerAx02Code,
    });
    if (!res.ok || !res.updated) {
      setFeedbackBanner({ type: 'error', text: res.error || 'No se pudo bloquear el registro.' });
      return;
    }
    const next = records.map((r) => (r.id === record.id ? res.updated! : r));
    setRecords(next);
    saveStage6LocalRecords(instId, next);
    await lockStage6RecordOnServer({
      recordId: record.id,
      institutionId: instId,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
    });
    if (canSyncStage6ToFirestore()) {
      await upsertStage6RecordToFirestore(res.updated).catch(() => undefined);
    }
    setFeedbackBanner({
      type: 'warning',
      text: 'Registro cerrado y bloqueado (inmutable). Futuros cambios requieren enmienda aditiva.',
    });
  };

  const handleAppendCorrection = async () => {
    if (!inspectedRecord) return;
    const res = appendNutritionCorrectionPure(
      inspectedRecord,
      { uid: viewerUid, name: viewerName, role: effectiveRole, ax02Code: viewerAx02Code },
      correctionReason,
      correctionText
    );
    if (!res.ok || !res.updated) {
      setFeedbackBanner({ type: 'error', text: res.error || 'No se pudo registrar enmienda.' });
      return;
    }
    const next = records.map((r) => (r.id === inspectedRecord.id ? res.updated! : r));
    setRecords(next);
    saveStage6LocalRecords(instId, next);
    await appendStage6CorrectionOnServer({
      recordId: inspectedRecord.id,
      institutionId: instId,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
      reason: correctionReason,
      correctionText,
    });
    if (canSyncStage6ToFirestore()) {
      await upsertStage6RecordToFirestore(res.updated).catch(() => undefined);
    }
    setCorrectionReason('');
    setCorrectionText('');
    setFeedbackBanner({ type: 'success', text: 'Enmienda aditiva registrada en historial nutricional.' });
  };

  const handleDeleteRecord = async (record: Stage6Record) => {
    if (record.isLocked) {
      setFeedbackBanner({
        type: 'error',
        text: 'No se puede eliminar una historia nutricional cerrada/bloqueada.',
      });
      return;
    }
    if (!isNutriAuthor && record.createdByUid !== viewerUid) {
      setFeedbackBanner({ type: 'error', text: 'Sin permisos para eliminar este registro.' });
      return;
    }
    const next = records.filter((r) => r.id !== record.id);
    setRecords(next);
    saveStage6LocalRecords(instId, next);
    if (canSyncStage6ToFirestore()) {
      await deleteStage6RecordFromFirestore(instId, record.id).catch(() => undefined);
    }
    setFeedbackBanner({ type: 'success', text: 'Registro eliminado.' });
  };

  const handlePushTrainingLab = (record: Stage6Record) => {
    pushStage6NutritionGuidanceToTrainingLab({
      institutionId: instId,
      institutionName: activeInstitution.name,
      record,
      actorUid: viewerUid,
      actorName: viewerName,
    });
    addNotification?.({
      title: 'Pauta nutricional enviada a Training Lab',
      body: 'Rutina operativa sincronizada con el laboratorio de entrenamiento.',
      level: 'info',
      moduleId: 'rutinas',
    });
    setFeedbackBanner({
      type: 'success',
      text: 'Integrado al Training Lab sin datos clínicos privados.',
    });
  };

  const handlePreviewBatch = () => {
    try {
      const parsed = JSON.parse(batchRawJson) as Stage6BatchRowInput[];
      if (!Array.isArray(parsed)) throw new Error('Debe ser un arreglo JSON');
      const preview = buildStage6BatchPreviewPure(parsed, instId, records);
      setBatchPreview(preview);
    } catch (err) {
      setFeedbackBanner({
        type: 'error',
        text: `JSON inválido en lote masivo: ${err instanceof Error ? err.message : String(err)}`,
      });
    }
  };

  const handleExecuteBatch = async () => {
    if (!batchPreview) return;
    try {
      const parsed = JSON.parse(batchRawJson) as Stage6BatchRowInput[];
      const batchKey = `batch_ax06_${instId}_${Date.now()}`;
      const res = await executeStage6BulkServer({
        institutionId: instId,
        ax06Code: parsed[0]?.ax06Code || 'AX-06-004',
        actorUid: viewerUid,
        actorName: viewerName,
        actorRole: effectiveRole,
        actorAx02RoleCode: viewerAx02Code,
        idempotencyKey: batchKey,
        rows: parsed,
      });

      if (res.ok && res.records.length > 0) {
        const next = [...res.records, ...records];
        setRecords(next);
        saveStage6LocalRecords(instId, next);
      } else {
        // Offline / local fallback applying deterministic batch validation
        const readyIds = new Set(batchPreview.rows.filter((r) => r.status === 'ready').map((r) => r.index));
        const nowISO = new Date().toISOString();
        const createdLocal: Stage6Record[] = [];
        parsed.forEach((row, idx) => {
          if (!readyIds.has(idx)) return;
          const cap = getStage6Capability(row.ax06Code);
          if (!cap) return;
          const val = validateStage6DraftPure(
            { ...row, institutionId: instId },
            cap
          );
          if (!val.valid) return;
          createdLocal.push({
            id: `batch_${row.ax06Code}_${Date.now()}_${idx}`,
            ax06Code: row.ax06Code,
            categoryId: cap.categoryId,
            institutionId: instId,
            sedeName: row.sedeName || 'Sede Central',
            discipline: row.discipline || 'General',
            athleteId: row.athleteId,
            athleteName: row.athleteName,
            isMinor: row.isMinor,
            guardianConsentVerified: row.guardianConsentVerified,
            guardianVerified: row.guardianConsentVerified,
            coordinatorApproved: true,
            status: cap.workflowStates[0],
            privacyTier: cap.privacyTier,
            protectionLevel: cap.protectionLevel,
            foodDataSource: row.foodDataSource,
            validatedByName: row.validatedByName,
            payload: val.sanitizedPayload,
            derivedMetrics: val.derivedMetrics,
            versionNumber: 1,
            versionHistory: [{ version: 1, atISO: nowISO, authorUid: viewerUid, authorName: viewerName, summary: 'Carga masiva idempotente' }],
            corrections: [],
            accessLogs: [],
            history: [{ atISO: nowISO, actorUid: viewerUid, actorName: viewerName, actorRole: effectiveRole, action: 'batch_imported', note: 'Importación por lote' }],
            idempotencyKey: batchPreview.rows[idx]?.idempotencyKey,
            createdByUid: viewerUid,
            createdByName: viewerName,
            createdByRole: effectiveRole,
            createdAtISO: nowISO,
            updatedAtISO: nowISO,
          });
        });
        const next = [...createdLocal, ...records];
        setRecords(next);
        saveStage6LocalRecords(instId, next);
      }

      setShowBatchModal(false);
      setBatchPreview(null);
      setFeedbackBanner({
        type: 'success',
        text: `Lote procesado: ${batchPreview.validRows} válidas, ${batchPreview.duplicateRows} duplicadas omitidas, ${batchPreview.errorRows} con error.`,
      });
    } catch {
      setFeedbackBanner({ type: 'error', text: 'Error ejecutando el lote masivo.' });
    }
  };

  // Interactive simulator calculations
  const simAnthroDelta = useMemo(
    () =>
      computeStage6DerivedMetricsPure('AX-06-018', {
        baselineWeightKg: toolBaseWeight,
        currentWeightKg: toolCurWeight,
        baselineSum6Mm: toolBaseSum6,
        currentSum6Mm: toolCurSum6,
      }),
    [toolBaseWeight, toolCurWeight, toolBaseSum6, toolCurSum6]
  );

  const simSweatRate = useMemo(
    () =>
      computeStage6DerivedMetricsPure('AX-06-041', {
        preWeightKg: sweatPreKg,
        postWeightKg: sweatPostKg,
        fluidIntakeL: sweatIntakeL,
        durationMin: sweatDurMin,
      }),
    [sweatPreKg, sweatPostKg, sweatIntakeL, sweatDurMin]
  );

  const surfaceCls =
    'sp-modern-shell text-[var(--sp-text)]';
  const subSurfaceCls =
    'bg-[var(--sp-surface-3)] border-[var(--sp-border)] text-[var(--sp-text)]';
  const inputCls =
    'sp-input text-[var(--sp-text)]';
  const mutedCls = 'text-[var(--sp-text-muted)]';

  const auditFilteredCaps = useMemo(() => {
    return scopedCapabilities.filter((cap) => {
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        return (
          cap.title.toLowerCase().includes(q) ||
          cap.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [scopedCapabilities, searchTerm]);

  return (
    <div className={`p-4 md:p-5 space-y-4 ${surfaceCls}`}>
      {/* Header & Non-Diagnostic Guard Banner */}
      <div className="sp-modern-header flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pb-3">
        <div>
          <div className="flex items-center gap-2 text-xs text-sky-600 dark:text-sky-400 font-medium">
            <Apple className="w-4 h-4 shrink-0" />
            <span>{activeInstitution.name}</span>
            <span aria-hidden="true">·</span>
            <span>{scopedCapabilities.length} capacidades activas</span>
            <span aria-hidden="true">·</span>
            <span>{canViewClinicalDetails ? 'Acceso clínico autorizado' : 'Vista operativa / protegida'}</span>
          </div>
          <h3 className="text-lg md:text-xl font-bold mt-1">{title}</h3>
          <p className={`text-xs mt-0.5 ${mutedCls}`}>{subtitle}</p>
        </div>

        {/* Navigation Tabs */}
        <div className="sp-segmented flex flex-wrap items-center gap-1">
          {(
            [
              { id: 'operacion', label: 'Operación' },
              { id: 'herramientas', label: 'Calculadoras & Menús' },
              { id: 'comedor', label: 'Alergias & Educación' },
              ...(showAuditMatrix ? [{ id: 'auditoria', label: 'Catálogo de Funciones' }] : []),
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setViewMode(t.id as 'operacion' | 'herramientas' | 'comedor' | 'auditoria')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                viewMode === t.id
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'text-[var(--sp-text-muted)] hover:text-[var(--sp-text)] hover:bg-[var(--sp-surface-2)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Clinical Safety & Estimation Disclaimer */}
      <div className={`rounded-xl border p-3 flex items-start gap-2.5 text-xs ${isDark ? 'bg-amber-950/20 border-amber-500/30 text-amber-200' : 'bg-amber-50 border-amber-200 text-amber-900'}`}>
        <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
        <div className="space-y-0.5">
          <p className="font-semibold">Límite profesional y transparencia alimentaria</p>
          <p>{STAGE6_NON_DIAGNOSTIC_NOTICE}</p>
          <p className="opacity-90">{STAGE6_SOURCE_ESTIMATION_NOTICE}</p>
        </div>
      </div>

      {feedbackBanner && (
        <div
          className={`rounded-xl border px-3 py-2 text-xs flex items-center justify-between gap-2 ${
            feedbackBanner.type === 'error'
              ? 'border-rose-500/40 bg-rose-500/10 text-rose-300'
              : feedbackBanner.type === 'warning'
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
          }`}
        >
          <span>{feedbackBanner.text}</span>
          <button type="button" onClick={() => setFeedbackBanner(null)} aria-label="Cerrar aviso">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* KPI Strip */}
      {!compactMode && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2.5">
          <div className={`rounded-xl border p-3 ${subSurfaceCls}`}>
            <p className={`text-[11px] ${mutedCls}`}>Registros visibles</p>
            <p className="text-lg font-bold font-mono tabular-nums mt-0.5">{analytics.totalRecords}</p>
          </div>
          <div className={`rounded-xl border p-3 ${subSurfaceCls}`}>
            <p className={`text-[11px] ${mutedCls}`}>Validados Nutrición</p>
            <p className="text-lg font-bold font-mono tabular-nums text-emerald-400 mt-0.5">{analytics.validatedCount}</p>
          </div>
          <div className={`rounded-xl border p-3 ${subSurfaceCls}`}>
            <p className={`text-[11px] ${mutedCls}`}>Alertas alergia/ops</p>
            <p className="text-lg font-bold font-mono tabular-nums text-sky-400 mt-0.5">{analytics.allergyRecordsCount}</p>
          </div>
          <div className={`rounded-xl border p-3 ${subSurfaceCls}`}>
            <p className={`text-[11px] ${mutedCls}`}>Menores s/tutor</p>
            <p className="text-lg font-bold font-mono tabular-nums text-amber-400 mt-0.5">{analytics.minorConsentMissingCount}</p>
          </div>
          <div className={`rounded-xl border p-3 ${subSurfaceCls}`}>
            <p className={`text-[11px] ${mutedCls}`}>Cerradas / Bloqueadas</p>
            <p className="text-lg font-bold font-mono tabular-nums text-violet-400 mt-0.5">{analytics.lockedCount}</p>
          </div>
        </div>
      )}

      {/* VIEW 1: OPERACIÓN */}
      {viewMode === 'operacion' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          {/* Left: Form & Category/Capacity Selector */}
          <div className="xl:col-span-5 space-y-3">
            <div className={`rounded-xl border p-3.5 space-y-3 ${subSurfaceCls}`}>
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-semibold">Nueva carga nutricional</h4>
                <div className="flex items-center gap-1.5">
                  {isStaffMember && (
                    <button
                      type="button"
                      onClick={() => setShowBatchModal(true)}
                      className={`px-2.5 py-1 rounded-lg text-xs border flex items-center gap-1 ${
                        isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      <UploadCloud className="w-3.5 h-3.5" /> Lote
                    </button>
                  )}
                </div>
              </div>

              {/* Area selector */}
              {scopedCategories.length > 1 && (
                <div>
                  <label className={`block text-[11px] mb-1 ${mutedCls}`}>Área nutricional</label>
                  <select
                    value={selectedCategoryId}
                    onChange={(e) => setSelectedCategoryId(e.target.value as Ax06CategoryId | 'ALL')}
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputCls}`}
                  >
                    <option value="ALL">Todas las áreas ({scopedCapabilities.length})</option>
                    {scopedCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Capability selector */}
              <div>
                <label className={`block text-[11px] mb-1 ${mutedCls}`}>Capacidad específica</label>
                <select
                  value={activeCapability.code}
                  onChange={(e) => setSelectedCapCode(e.target.value)}
                  className={`w-full rounded-lg border px-2.5 py-1.5 text-xs font-medium ${inputCls}`}
                >
                  {capabilitiesForCategory.map((cap) => (
                    <option key={cap.code} value={cap.code}>
                      {cap.title}
                    </option>
                  ))}
                </select>
                <p className={`text-[11px] mt-1 ${mutedCls}`}>{activeCapability.description}</p>
              </div>

              <form onSubmit={handleCreateRecord} className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={`block text-[11px] mb-1 ${mutedCls}`}>Deportista / Caso</label>
                    <input
                      type="text"
                      value={athleteName}
                      onChange={(e) => setAthleteName(e.target.value)}
                      className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputCls}`}
                    />
                  </div>
                  <div>
                    <label className={`block text-[11px] mb-1 ${mutedCls}`}>Sede</label>
                    <input
                      type="text"
                      value={sedeName}
                      onChange={(e) => setSedeName(e.target.value)}
                      className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputCls}`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={`block text-[11px] mb-1 ${mutedCls}`}>Disciplina / Categoría</label>
                    <input
                      list="stage6-disciplines"
                      value={disciplineName}
                      onChange={(e) => setDisciplineName(e.target.value)}
                      className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputCls}`}
                    />
                    <datalist id="stage6-disciplines">
                      {unifiedCategories.map((c) => (
                        <option key={c.id} value={c.name} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label className={`block text-[11px] mb-1 ${mutedCls}`}>DNI (enmascarado al exportar)</label>
                    <input
                      type="text"
                      value={athleteDni}
                      onChange={(e) => setAthleteDni(e.target.value)}
                      className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputCls}`}
                    />
                  </div>
                </div>

                {/* Minor & Guardian gate */}
                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isMinor}
                      onChange={(e) => setIsMinor(e.target.checked)}
                    />
                    <span>Menor de edad</span>
                  </label>
                  {isMinor && (
                    <label className="flex items-center gap-1.5 cursor-pointer text-amber-400">
                      <input
                        type="checkbox"
                        checked={guardianConsentVerified}
                        onChange={(e) => setGuardianConsentVerified(e.target.checked)}
                      />
                      <span>Tutor legal y consentimiento verificado</span>
                    </label>
                  )}
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={coordinatorApproved}
                      onChange={(e) => setCoordinatorApproved(e.target.checked)}
                    />
                    <span>Habilitar visualización compartida</span>
                  </label>
                </div>

                {/* Dynamic capability fields */}
                <div className="space-y-2 pt-1">
                  {activeCapability.fields.map((field) => (
                    <div key={field.key}>
                      <label className={`block text-[11px] mb-1 ${mutedCls}`}>
                        {field.label} {field.unit ? `(${field.unit})` : ''} {field.required ? '*' : ''}
                      </label>
                      {field.type === 'textarea' ? (
                        <textarea
                          rows={2}
                          value={String(payloadDraft[field.key] ?? '')}
                          onChange={(e) =>
                            setPayloadDraft((p) => ({ ...p, [field.key]: e.target.value }))
                          }
                          placeholder={field.placeholder}
                          className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputCls}`}
                        />
                      ) : field.type === 'select' ? (
                        <select
                          value={String(payloadDraft[field.key] ?? '')}
                          onChange={(e) =>
                            setPayloadDraft((p) => ({ ...p, [field.key]: e.target.value }))
                          }
                          className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputCls}`}
                        >
                          {(field.options || []).map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : field.type === 'boolean' ? (
                        <label className="flex items-center gap-2 text-xs cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(payloadDraft[field.key])}
                            onChange={(e) =>
                              setPayloadDraft((p) => ({ ...p, [field.key]: e.target.checked }))
                            }
                          />
                          <span>Sí / Confirmado</span>
                        </label>
                      ) : (
                        <input
                          type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'}
                          step={field.type === 'number' ? 'any' : undefined}
                          value={String(payloadDraft[field.key] ?? '')}
                          onChange={(e) =>
                            setPayloadDraft((p) => ({
                              ...p,
                              [field.key]:
                                field.type === 'number'
                                  ? e.target.value === ''
                                    ? ''
                                    : Number(e.target.value)
                                  : e.target.value,
                            }))
                          }
                          placeholder={field.placeholder}
                          className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputCls}`}
                        />
                      )}
                    </div>
                  ))}
                </div>

                {canViewClinicalDetails && (
                  <div>
                    <label className={`block text-[11px] mb-1 ${mutedCls}`}>
                      Nota privada clínica (solo Nutrición/Salud — se oculta a Comedor y Cuerpo Técnico)
                    </label>
                    <textarea
                      rows={2}
                      value={clinicalPrivateNotes}
                      onChange={(e) => setClinicalPrivateNotes(e.target.value)}
                      placeholder="Observaciones reservadas de consulta nutricional..."
                      className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputCls}`}
                    />
                  </div>
                )}

                {/* Instant deterministic calculation & safety preview */}
                <div className={`rounded-lg border p-2.5 text-xs ${SEVERITY_STYLE[liveDraftPreview.derivedMetrics.severity]}`}>
                  <div className="flex items-center gap-1.5 font-semibold">
                    <Calculator className="w-3.5 h-3.5 shrink-0" />
                    <span>Cálculo / Síntesis local (sin API paga)</span>
                  </div>
                  <p className="mt-1 font-mono text-[11px]">{liveDraftPreview.derivedMetrics.summaryLabel}</p>
                  {liveDraftPreview.errors.length > 0 && (
                    <p className="mt-1 text-rose-300 font-medium">{liveDraftPreview.errors[0]}</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={saving || isDerivedViewer}
                  className="w-full py-2 px-4 rounded-xl bg-sky-500 hover:bg-sky-600 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  {saving ? 'Guardando...' : 'Guardar registro'}
                </button>
              </form>
            </div>
          </div>

          {/* Right: Records & Actions */}
          <div className="xl:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 opacity-60" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar función, deportista o estado..."
                  className={`w-full rounded-lg border pl-8 pr-3 py-1.5 text-xs ${inputCls}`}
                />
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    exportStage6MinimizedCSV(activeInstitution.name, visibleRecords, {
                      uid: viewerUid,
                      institutionId: instId,
                      role: effectiveRole,
                      ax02Code: viewerAx02Code,
                    })
                  }
                  className={`px-2.5 py-1.5 rounded-lg border text-xs flex items-center gap-1 ${
                    isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" /> CSV Minimizado
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportStage6MinimizedPDF(activeInstitution.name, visibleRecords, {
                      uid: viewerUid,
                      institutionId: instId,
                      role: effectiveRole,
                      ax02Code: viewerAx02Code,
                    })
                  }
                  className={`px-2.5 py-1.5 rounded-lg border text-xs flex items-center gap-1 ${
                    isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  <Download className="w-3.5 h-3.5" /> PDF Minimizado
                </button>
              </div>
            </div>

            {loadingServer && (
              <p className={`text-xs ${mutedCls}`}>Sincronizando registros nutricionales...</p>
            )}

            {visibleRecords.length === 0 ? (
              <div className={`rounded-xl border p-6 text-center text-xs ${subSurfaceCls}`}>
                No hay registros visibles para el filtro y permisos actuales.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[680px] overflow-y-auto pr-1">
                {visibleRecords.map((rec) => {
                  const cap = getStage6Capability(rec.ax06Code);
                  const access = evaluateStage6AccessPure(
                    rec,
                    {
                      uid: viewerUid,
                      institutionId: instId,
                      role: effectiveRole,
                      ax02Code: viewerAx02Code,
                    },
                    cap
                  );
                  return (
                    <div key={rec.id} className={`rounded-xl border p-3.5 space-y-2 ${subSurfaceCls}`}>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 text-[11px] text-sky-400 font-medium">
                            <span>{rec.status}</span>
                            {rec.isLocked && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-violet-400 inline-flex items-center gap-1">
                                  <Lock className="w-3 h-3" /> Cerrada / Inmutable
                                </span>
                              </>
                            )}
                            {rec.isMinor && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className={rec.guardianConsentVerified ? 'text-emerald-400' : 'text-amber-400'}>
                                  {rec.guardianConsentVerified ? 'Menor c/ Tutor Verificado' : 'Menor s/ Tutor'}
                                </span>
                              </>
                            )}
                          </div>
                          <h5 className="text-sm font-semibold mt-0.5">
                            {cap?.title || 'Registro nutricional'}
                            {rec.athleteName ? ` — ${rec.athleteName}` : ''}
                          </h5>
                          <p className={`text-[11px] ${mutedCls}`}>
                            {rec.sedeName || 'Sede Central'} · {rec.discipline || 'General'} · DNI {maskDniNutritionPure(rec.athleteDni)}
                            {rec.foodDataSource ? ` · Fuente: ${rec.foodDataSource}` : ''}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1">
                          {cap &&
                            !rec.isLocked &&
                            !access.readOnly &&
                            cap.workflowStates
                              .filter((s) => s !== rec.status)
                              .slice(0, 2)
                              .map((st) => (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => handleTransitionRecord(rec, st)}
                                  className="px-2 py-1 rounded-md text-[11px] border border-sky-500/30 text-sky-400 hover:bg-sky-500/10"
                                >
                                  {st}
                                </button>
                              ))}
                          {cap?.supportsLocking && !rec.isLocked && isNutriAuthor && (
                            <button
                              type="button"
                              onClick={() => handleLockRecord(rec)}
                              className="px-2 py-1 rounded-md text-[11px] border border-violet-500/30 text-violet-400 hover:bg-violet-500/10 inline-flex items-center gap-1"
                            >
                              <Lock className="w-3 h-3" /> Cerrar
                            </button>
                          )}
                          {(rec.categoryId === '6.3' || rec.categoryId === '6.4' || rec.categoryId === '6.5') &&
                            isStaffMember && (
                              <button
                                type="button"
                                onClick={() => handlePushTrainingLab(rec)}
                                className="px-2 py-1 rounded-md text-[11px] border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10 inline-flex items-center gap-1"
                              >
                                <Send className="w-3 h-3" /> Training Lab
                              </button>
                            )}
                          <button
                            type="button"
                            onClick={() => setInspectRecordId(rec.id)}
                            className={`px-2 py-1 rounded-md text-[11px] border inline-flex items-center gap-1 ${
                              isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-200'
                            }`}
                          >
                            <History className="w-3 h-3" /> Historial
                          </button>
                          {!rec.isLocked && isNutriAuthor && (
                            <button
                              type="button"
                              onClick={() => handleDeleteRecord(rec)}
                              className="p-1 rounded-md text-rose-400 hover:bg-rose-500/10"
                              aria-label="Eliminar registro"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {rec.derivedMetrics && (
                        <div className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-mono ${SEVERITY_STYLE[rec.derivedMetrics.severity]}`}>
                          {rec.derivedMetrics.summaryLabel}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIEW 2: CALCULADORAS & MENÚS */}
      {viewMode === 'herramientas' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Meal Templates + Approved Substitutions */}
          <div className={`rounded-xl border p-4 space-y-3 ${subSurfaceCls}`}>
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Utensils className="w-4 h-4 text-emerald-400" />
              <span>Plantillas y Sustituciones</span>
            </div>
            <div>
              <label className={`block text-[11px] mb-1 ${mutedCls}`}>Plantilla diaria orientativa</label>
              <select
                value={selectedTemplateId}
                onChange={(e) => setSelectedTemplateId(e.target.value)}
                className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputCls}`}
              >
                {STAGE6_MEAL_TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title} ({t.scenario})
                  </option>
                ))}
              </select>
            </div>
            {(() => {
              const tpl = STAGE6_MEAL_TEMPLATES.find((t) => t.id === selectedTemplateId) || STAGE6_MEAL_TEMPLATES[0];
              return (
                <div className="space-y-1.5 text-xs">
                  {tpl.meals.map((meal) => (
                    <div key={`${meal.time}_${meal.slot}`} className="flex justify-between gap-2 py-1 border-b border-slate-700/20">
                      <span className="font-mono text-sky-400">{meal.time} · {meal.slot}</span>
                      <span className="text-right">{meal.exampleFoods}</span>
                    </div>
                  ))}
                  <p className={`text-[11px] pt-1 ${mutedCls}`}>
                    Fuente: {tpl.source} · {tpl.validationNote}
                  </p>
                </div>
              );
            })()}

            <div className="pt-2 border-t border-slate-700/20">
              <label className={`block text-[11px] mb-1 ${mutedCls}`}>Matriz de sustituciones aprobadas</label>
              <select
                value={selectedSubstitutionIdx}
                onChange={(e) => setSelectedSubstitutionIdx(Number(e.target.value))}
                className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputCls}`}
              >
                {STAGE6_FOOD_SUBSTITUTIONS.map((s, idx) => (
                  <option key={s.id} value={idx}>
                    {s.originalFood} → {s.substituteFood} ({s.group})
                  </option>
                ))}
              </select>
              <p className={`text-[11px] mt-1 ${mutedCls}`}>
                Equivalencia: {STAGE6_FOOD_SUBSTITUTIONS[selectedSubstitutionIdx]?.nutrientParityNote} · Alérgeno:{' '}
                {STAGE6_FOOD_SUBSTITUTIONS[selectedSubstitutionIdx]?.allergenTag} · Fuente:{' '}
                {STAGE6_FOOD_SUBSTITUTIONS[selectedSubstitutionIdx]?.source}
              </p>
            </div>
          </div>

          {/* Longitudinal Anthropometry T0 vs T1 */}
          <div className={`rounded-xl border p-4 space-y-3 ${subSurfaceCls}`}>
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Scale className="w-4 h-4 text-sky-400" />
              <span>Comparador Antropométrico T0 vs T1</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className={`block text-[11px] mb-1 ${mutedCls}`}>Peso Basal T0 (kg)</label>
                <input type="number" step="0.1" value={toolBaseWeight} onChange={(e) => setToolBaseWeight(Number(e.target.value))} className={`w-full rounded-lg border px-2 py-1 ${inputCls}`} />
              </div>
              <div>
                <label className={`block text-[11px] mb-1 ${mutedCls}`}>Peso Actual T1 (kg)</label>
                <input type="number" step="0.1" value={toolCurWeight} onChange={(e) => setToolCurWeight(Number(e.target.value))} className={`w-full rounded-lg border px-2 py-1 ${inputCls}`} />
              </div>
              <div>
                <label className={`block text-[11px] mb-1 ${mutedCls}`}>Σ6 Pliegues T0 (mm)</label>
                <input type="number" step="0.1" value={toolBaseSum6} onChange={(e) => setToolBaseSum6(Number(e.target.value))} className={`w-full rounded-lg border px-2 py-1 ${inputCls}`} />
              </div>
              <div>
                <label className={`block text-[11px] mb-1 ${mutedCls}`}>Σ6 Pliegues T1 (mm)</label>
                <input type="number" step="0.1" value={toolCurSum6} onChange={(e) => setToolCurSum6(Number(e.target.value))} className={`w-full rounded-lg border px-2 py-1 ${inputCls}`} />
              </div>
            </div>
            <div className={`rounded-lg border p-3 text-xs font-mono ${SEVERITY_STYLE[simAnthroDelta.severity]}`}>
              {simAnthroDelta.summaryLabel}
            </div>
            <p className={`text-[11px] ${mutedCls}`}>
              Evaluación longitudinal orientativa sin diagnóstico automático.
            </p>
          </div>

          {/* Sweat Rate & 150% Hydration */}
          <div className={`rounded-xl border p-4 space-y-3 ${subSurfaceCls}`}>
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Droplets className="w-4 h-4 text-cyan-400" />
              <span>Tasa de Sudoración e Hidratación</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className={`block text-[11px] mb-1 ${mutedCls}`}>Peso Pre (kg)</label>
                <input type="number" step="0.1" value={sweatPreKg} onChange={(e) => setSweatPreKg(Number(e.target.value))} className={`w-full rounded-lg border px-2 py-1 ${inputCls}`} />
              </div>
              <div>
                <label className={`block text-[11px] mb-1 ${mutedCls}`}>Peso Post (kg)</label>
                <input type="number" step="0.1" value={sweatPostKg} onChange={(e) => setSweatPostKg(Number(e.target.value))} className={`w-full rounded-lg border px-2 py-1 ${inputCls}`} />
              </div>
              <div>
                <label className={`block text-[11px] mb-1 ${mutedCls}`}>Ingesta Líquido (L)</label>
                <input type="number" step="0.1" value={sweatIntakeL} onChange={(e) => setSweatIntakeL(Number(e.target.value))} className={`w-full rounded-lg border px-2 py-1 ${inputCls}`} />
              </div>
              <div>
                <label className={`block text-[11px] mb-1 ${mutedCls}`}>Duración (min)</label>
                <input type="number" value={sweatDurMin} onChange={(e) => setSweatDurMin(Number(e.target.value))} className={`w-full rounded-lg border px-2 py-1 ${inputCls}`} />
              </div>
            </div>
            <div className={`rounded-lg border p-3 text-xs font-mono ${SEVERITY_STYLE[simSweatRate.severity]}`}>
              {simSweatRate.summaryLabel}
            </div>
            <div className="space-y-1 text-[11px]">
              {STAGE6_HYDRATION_GUIDELINES.slice(0, 3).map((g) => (
                <div key={g.id} className="flex justify-between gap-2">
                  <span className="font-semibold text-cyan-400">{g.wbgtBand}</span>
                  <span className="text-right">{g.intakeRangeMlHr} · Na {g.sodiumRangeMgL}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 3: ALERGIAS OPERATIVAS COMEDOR & EDUCACIÓN */}
      {viewMode === 'comedor' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className={`rounded-xl border p-4 space-y-2.5 ${subSurfaceCls}`}>
            <div className="flex items-center gap-2 text-sm font-semibold">
              <ShieldAlert className="w-4 h-4 text-amber-400" />
              <span>Puente Operativo de Alergias para Comedor y Giras (Sin Historia Clínica)</span>
            </div>
            {allergyOpsBriefs.length === 0 ? (
              <p className={`text-xs ${mutedCls}`}>No hay alertas de alergias declaradas en el período.</p>
            ) : (
              allergyOpsBriefs.map((item) => (
                <div key={item.recordId} className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between font-semibold">
                    <span>{item.athleteName}</span>
                    <span className="text-amber-400">{item.allergySeverity}</span>
                  </div>
                  <p>{item.allergiesDeclared}</p>
                  <p className={`text-[11px] ${mutedCls}`}>
                    Fuente: {item.foodDataSource} · Validado: {item.validatedByName}
                  </p>
                </div>
              ))
            )}
          </div>

          <div className={`rounded-xl border p-4 space-y-2.5 ${subSurfaceCls}`}>
            <div className="flex items-center gap-2 text-sm font-semibold">
              <BookOpen className="w-4 h-4 text-teal-400" />
              <span>Biblioteca Educativa Validada por Fuente</span>
            </div>
            {STAGE6_EDUCATION_LIBRARY.map((edu) => (
              <div key={edu.id} className="rounded-lg border border-slate-700/30 p-3 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{edu.title}</span>
                  <span className="text-[11px] text-teal-400">{edu.audience}</span>
                </div>
                <p className={mutedCls}>{edu.summary}</p>
                <p className="text-[11px] text-sky-400">Fuente: {edu.source}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VIEW 4: CATÁLOGO DE FUNCIONES */}
      {viewMode === 'auditoria' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="font-semibold">Catálogo de Funciones Nutricionales</span>
              <span>·</span>
              <span className="font-mono">{auditFilteredCaps.length} funciones</span>
            </div>
            <div className="relative min-w-[220px]">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 opacity-60" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Filtrar funciones..."
                className={`w-full rounded-lg border pl-8 pr-3 py-1 text-xs ${inputCls}`}
              />
            </div>
          </div>

          <div className="overflow-x-auto max-h-[520px] border rounded-xl border-[var(--sp-border)]">
            <table className="sp-modern-table w-full text-left text-xs">
              <thead>
                <tr>
                  <th className="p-2.5">Área</th>
                  <th className="p-2.5">Capacidad</th>
                  <th className="p-2.5 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--sp-border)]">
                {auditFilteredCaps.map((cap) => (
                  <tr key={cap.code} className="hover:bg-slate-500/5">
                    <td className={`p-2.5 whitespace-nowrap text-[11px] ${mutedCls}`}>{cap.categoryName}</td>
                    <td className="p-2.5">
                      <p className="font-medium">{cap.title}</p>
                      <p className={`text-[11px] ${mutedCls}`}>{cap.description}</p>
                    </td>
                    <td className="p-2.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCategoryId(cap.categoryId);
                          setSelectedCapCode(cap.code);
                          setViewMode('operacion');
                        }}
                        className="px-2 py-1 rounded bg-sky-500/15 text-sky-400 hover:bg-sky-500/25 text-[11px]"
                      >
                        Abrir
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: TRACEABILITY, VERSIONS & ADDITIVE CORRECTIONS */}
      {inspectedRecord && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className={`w-full max-w-2xl rounded-2xl border p-5 space-y-4 max-h-[90vh] overflow-y-auto ${surfaceCls}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-sky-400" />
                <h4 className="font-bold text-sm">
                  Trazabilidad e Historial — {getStage6Capability(inspectedRecord.ax06Code)?.title || 'Registro nutricional'}
                </h4>
              </div>
              <button type="button" onClick={() => setInspectRecordId(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            {canViewClinicalDetails && inspectedRecord.clinicalPrivateNotes && (
              <div className="rounded-lg border border-violet-500/30 bg-violet-500/10 p-3 text-xs">
                <p className="font-semibold text-violet-300">Nota privada nutricional:</p>
                <p className="mt-1">{inspectedRecord.clinicalPrivateNotes}</p>
              </div>
            )}

            <div className="space-y-1.5 text-xs">
              <p className="font-semibold">Historial de cambios y versiones</p>
              {(inspectedRecord.history || []).map((h, i) => (
                <div key={`${h.atISO}_${i}`} className={`rounded-lg border p-2 ${subSurfaceCls}`}>
                  <span className="font-mono text-[11px]">{h.atISO.slice(0, 16)}</span> ·{' '}
                  <strong>{h.actorName}</strong> ({h.actorRole}) · {h.action} — {h.note}
                </div>
              ))}
            </div>

            {(inspectedRecord.corrections || []).length > 0 && (
              <div className="space-y-1.5 text-xs">
                <p className="font-semibold text-violet-400">Enmiendas aditivas registradas</p>
                {inspectedRecord.corrections.map((c) => (
                  <div key={c.id} className="rounded-lg border border-violet-500/30 p-2">
                    <p className="font-semibold">{c.reason} · {c.authorName}</p>
                    <p>{c.correctionText}</p>
                  </div>
                ))}
              </div>
            )}

            {isNutriAuthor && (
              <div className={`rounded-xl border p-3 space-y-2 ${subSurfaceCls}`}>
                <p className="text-xs font-semibold">Agregar enmienda / aclaración aditiva (no sobrescribe el original)</p>
                <input
                  type="text"
                  value={correctionReason}
                  onChange={(e) => setCorrectionReason(e.target.value)}
                  placeholder="Motivo de la enmienda..."
                  className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputCls}`}
                />
                <textarea
                  rows={2}
                  value={correctionText}
                  onChange={(e) => setCorrectionText(e.target.value)}
                  placeholder="Detalle aditivo validado por Nutrición..."
                  className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputCls}`}
                />
                <button
                  type="button"
                  onClick={handleAppendCorrection}
                  className="px-3 py-1.5 rounded-lg bg-violet-500 hover:bg-violet-600 text-white text-xs font-semibold"
                >
                  Registrar enmienda
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL: BATCH DRY-RUN + IDEMPOTENT IMPORT */}
      {showBatchModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className={`w-full max-w-2xl rounded-2xl border p-5 space-y-3 max-h-[90vh] overflow-y-auto ${surfaceCls}`}>
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm">Importación Masiva (Vista Previa e Idempotencia)</h4>
              <button type="button" onClick={() => setShowBatchModal(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              rows={9}
              value={batchRawJson}
              onChange={(e) => setBatchRawJson(e.target.value)}
              className={`w-full rounded-lg border p-2.5 font-mono text-[11px] ${inputCls}`}
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePreviewBatch}
                className="px-3 py-1.5 rounded-lg bg-sky-500 text-white text-xs font-semibold"
              >
                Vista previa (Dry-Run)
              </button>
              {batchPreview && batchPreview.validRows > 0 && (
                <button
                  type="button"
                  onClick={handleExecuteBatch}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500 text-white text-xs font-semibold"
                >
                  Confirmar e importar ({batchPreview.validRows})
                </button>
              )}
            </div>
            {batchPreview && (
              <div className={`rounded-xl border p-3 text-xs space-y-1.5 ${subSurfaceCls}`}>
                <p className="font-semibold">
                  Total: {batchPreview.totalRows} · Listas: {batchPreview.validRows} · Duplicadas: {batchPreview.duplicateRows} · Con error: {batchPreview.errorRows}
                </p>
                {batchPreview.rows.map((r) => (
                  <div key={r.index} className="flex justify-between gap-2 text-[11px]">
                    <span>#{r.index + 1} · {getStage6Capability(r.ax06Code)?.title || 'Registro'} · {r.athleteName || 'Plantel'}</span>
                    <span className={r.status === 'ready' ? 'text-emerald-400' : r.status === 'duplicate' ? 'text-amber-400' : 'text-rose-400'}>
                      {r.status.toUpperCase()} {r.errors[0] ? `(${r.errors[0]})` : ''}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
