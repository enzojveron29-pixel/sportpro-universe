import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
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
  ATHLONIX_STAGE3_CAPABILITIES,
  ATHLONIX_STAGE3_CATEGORIES,
  Ax03CapabilityProfile,
  Ax03CategoryId,
  getStage3Capability,
} from '../../../data/athlonixStage3Catalog';
import {
  Stage3BatchPreviewResult,
  Stage3BatchRowInput,
  Stage3Record,
  buildStage3BatchPreviewPure,
  canSyncStage3ToFirestore,
  computeStage3AnalyticsPure,
  deleteStage3RecordFromFirestore,
  evaluateStage3AccessPure,
  executeStage3BulkServer,
  exportStage3CSV,
  exportStage3PDF,
  fetchStage3ServerRecords,
  isHealthClinicalViewerPure,
  loadStage3LocalRecords,
  sanitizeInterdisciplinaryRecordForViewerPure,
  saveStage3LocalRecords,
  saveStage3ServerRecord,
  subscribeStage3RecordsFromFirestore,
  transitionStage3WorkflowPure,
  upsertStage3RecordToFirestore,
  validateStage3DraftPure,
} from '../../../lib/athlonixStage3Service';
import { CLINICAL_NON_DIAGNOSTIC_DISCLAIMER } from '../../../lib/athlonixValidation';
import { useUnifiedCategoryRegistry } from '../../../lib/unifiedCategorySync';
import {
  ModernSegmentedTabs,
  ModernWorkspaceHeader,
} from './ModernFunctionKit';

export interface Stage3CapabilityWorkbenchProps {
  defaultCategoryIds?: Ax03CategoryId[];
  filterHostModuleId?: string;
  title?: string;
  subtitle?: string;
  showAuditMatrix?: boolean;
  lockedCapabilityCodes?: string[];
  compactMode?: boolean;
}

export const Stage3CapabilityWorkbench: React.FC<Stage3CapabilityWorkbenchProps> = ({
  defaultCategoryIds,
  filterHostModuleId,
  title = 'Centro Técnico Operativo',
  subtitle = 'Gestión semanal del entrenador, seguimiento individual, táctica, observación, evaluación, partidos, equipo interdisciplinario y desarrollo docente.',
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
    theme,
  } = useSportPro();

  const isDark = theme === 'dark';
  const instId = activeInstitution.id;
  const viewerUid = user?.uid || 'anon';
  const viewerName = user?.displayName || 'Responsable Técnico';
  const viewerAx02Code = activeAx02Role?.code;
  const isClinicalViewer = isHealthClinicalViewerPure(effectiveRole, viewerAx02Code);

  const { categories: unifiedCategories } = useUnifiedCategoryRegistry(instId);

  const scopedCategories = useMemo(() => {
    if (defaultCategoryIds && defaultCategoryIds.length > 0) {
      return ATHLONIX_STAGE3_CATEGORIES.filter((c) => defaultCategoryIds.includes(c.id));
    }
    return ATHLONIX_STAGE3_CATEGORIES;
  }, [defaultCategoryIds]);

  const scopedCapabilities = useMemo(() => {
    return ATHLONIX_STAGE3_CAPABILITIES.filter((cap) => {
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

  const [viewMode, setViewMode] = useState<'operacion' | 'auditoria'>('operacion');
  const [selectedCategoryId, setSelectedCategoryId] = useState<Ax03CategoryId | 'ALL'>(
    () => scopedCategories[0]?.id || 'ALL'
  );
  const [selectedCapCode, setSelectedCapCode] = useState<string>(
    () => scopedCapabilities[0]?.code || 'AX-03-001'
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [records, setRecords] = useState<Stage3Record[]>(() => loadStage3LocalRecords(instId));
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

  // History Inspector Drawer
  const [historyRecord, setHistoryRecord] = useState<Stage3Record | null>(null);

  // Bulk Dry-Run Modal
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkRawText, setBulkRawText] = useState('');
  const [bulkPreview, setBulkPreview] = useState<Stage3BatchPreviewResult | null>(null);
  const [bulkLoading, setBulkLoading] = useState(false);

  const institutionPersonas = useMemo(
    () =>
      moduleItems.filter(
        (i) => !i.deleted && i.institutionId === instId && i.moduleId === 'personas'
      ),
    [moduleItems, instId]
  );

  // Keep local + Firestore + server synced on institution switch or custom events
  useEffect(() => {
    setRecords(loadStage3LocalRecords(instId));

    const handleSyncEvent = (ev: Event) => {
      const detail = (ev as CustomEvent<{ institutionId?: string }>).detail;
      if (!detail?.institutionId || detail.institutionId === instId) {
        setRecords(loadStage3LocalRecords(instId));
      }
    };
    window.addEventListener('athlonix-stage3-updated', handleSyncEvent);

    let unsubFirestore: (() => void) | undefined;
    if (canSyncStage3ToFirestore()) {
      unsubFirestore = subscribeStage3RecordsFromFirestore(instId, (fsRecords) => {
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
    fetchStage3ServerRecords({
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
          saveStage3LocalRecords(instId, list);
          return list;
        });
      })
      .finally(() => {
        if (!cancelled) setLoadingServer(false);
      });

    return () => {
      cancelled = true;
      window.removeEventListener('athlonix-stage3-updated', handleSyncEvent);
      unsubFirestore?.();
    };
  }, [instId, viewerUid, effectiveRole, viewerAx02Code]);

  const activeCapability: Ax03CapabilityProfile = useMemo(() => {
    return (
      getStage3Capability(selectedCapCode) ||
      scopedCapabilities[0] ||
      ATHLONIX_STAGE3_CAPABILITIES[0]
    );
  }, [selectedCapCode, scopedCapabilities]);

  // Ensure selectedCategoryId matches scoped categories on mount/prop update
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
        const cap = getStage3Capability(rec.ax03Code);
        if (!cap) return false;

        if (selectedCategoryId !== 'ALL' && rec.categoryId !== selectedCategoryId) return false;
        if (lockedCapabilityCodes && !lockedCapabilityCodes.includes(rec.ax03Code)) return false;

        const access = evaluateStage3AccessPure({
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
          rec.ax03Code.toLowerCase().includes(q) ||
          rec.title.toLowerCase().includes(q) ||
          (rec.personName || '').toLowerCase().includes(q) ||
          (rec.categoryName || '').toLowerCase().includes(q)
        );
      })
      .map((rec) => sanitizeInterdisciplinaryRecordForViewerPure(rec, effectiveRole, viewerAx02Code));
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

  const analytics = useMemo(() => computeStage3AnalyticsPure(visibleRecords), [visibleRecords]);

  const openComposerForCapability = (cap: Ax03CapabilityProfile, existing?: Stage3Record) => {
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
      setDraftClinicalPrivate(existing.clinicalPrivateEvaluation || '');
      setDraftAllergySource(existing.allergySource || '');
      setDraftDietaryValidated(Boolean(existing.dietaryValidatedByProfessional));
      setDraftPayload({ ...existing.payload });
    } else {
      setEditingRecordId(null);
      setDraftTitle(`${cap.title} · ${unifiedCategories[0]?.name || 'Plantel Superior'}`);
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
      setDraftPayload(initialPayload);
    }
    setFeedbackBanner(null);
    setComposerOpen(true);
  };

  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedbackBanner(null);

    const matchedPerson = institutionPersonas.find((p) => p.id === draftPersonId);
    const validation = validateStage3DraftPure(activeCapability, {
      title: draftTitle,
      institutionId: instId,
      isMinorSubject: draftIsMinor,
      guardianConsentVerified: draftGuardianConsent,
      coordinatorApproved: draftCoordinatorApproved,
      responsibleRole: effectiveRole,
      responsibleAx02RoleCode: viewerAx02Code,
      clinicalPrivateEvaluation: isClinicalViewer ? draftClinicalPrivate : undefined,
      functionalRestrictionsSummary: draftFunctionalSummary,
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
    const newId = prevRec?.id || `ax03_${activeCapability.code.toLowerCase()}_${Date.now()}`;

    const candidate: Stage3Record = {
      id: newId,
      institutionId: instId,
      ax03Code: activeCapability.code,
      categoryId: activeCapability.categoryId,
      title: draftTitle.trim(),
      status: prevRec?.status || activeCapability.workflowStates[0] || 'Activo',
      privacyTier: activeCapability.privacyTier,
      clinicalRestrictionMode: activeCapability.clinicalRestrictionMode,
      sedeId: activeInstitution.branches?.find((b) => b.name === draftSedeName)?.id,
      sedeName: draftSedeName,
      discipline: activeInstitution.rubro || 'Fútbol',
      categoryName: draftCategoryName,
      personId: matchedPerson?.id || draftPersonId || undefined,
      personName: matchedPerson?.title,
      linkedUserId: prevRec?.linkedUserId || (effectiveRole === 'Atleta/Deportista' ? viewerUid : undefined),
      guardianUids: prevRec?.guardianUids || [],
      isMinorSubject: draftIsMinor,
      guardianConsentVerified: draftGuardianConsent,
      coordinatorApproved: draftCoordinatorApproved,
      responsibleUid: viewerUid,
      responsibleName: viewerName,
      responsibleRole: effectiveRole,
      ownerUid: prevRec?.ownerUid || viewerUid,
      payload: draftPayload,
      functionalRestrictionsSummary: draftFunctionalSummary.trim() || undefined,
      clinicalPrivateEvaluation: isClinicalViewer ? draftClinicalPrivate.trim() || undefined : undefined,
      allergySource: draftAllergySource.trim() || undefined,
      dietaryValidatedByProfessional: draftDietaryValidated,
      safetyNotice: validation.safetyNotice,
      history: [
        {
          id: `hist_${Date.now()}`,
          atISO: nowISO,
          actorUid: viewerUid,
          actorName: viewerName,
          actorRole: effectiveRole,
          action: prevRec ? 'Actualización de registro' : 'Creación de registro',
          toStatus: prevRec?.status || activeCapability.workflowStates[0] || 'Activo',
        },
        ...(prevRec?.history || []),
      ].slice(0, 40),
      createdAtISO: prevRec?.createdAtISO || nowISO,
      updatedAtISO: nowISO,
    };

    const serverRes = await saveStage3ServerRecord({
      record: candidate,
      actorUid: viewerUid,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
    });

    if (!serverRes.ok) {
      setFeedbackBanner({
        type: 'error',
        text: serverRes.error || 'No se pudo validar en el servidor.',
      });
      setSaving(false);
      return;
    }

    const finalRec = serverRes.record || candidate;
    const nextList = prevRec
      ? records.map((r) => (r.id === finalRec.id ? finalRec : r))
      : [finalRec, ...records];
    setRecords(nextList);
    saveStage3LocalRecords(instId, nextList);
    await upsertStage3RecordToFirestore(finalRec);

    logAudit(
      `${activeCapability.title} ${prevRec ? 'actualizado' : 'creado'}`,
      activeCapability.hostModuleId || 'cuaderno_dt',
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
          : `Registro "${finalRec.title}" guardado y persistido en ${activeInstitution.name}.`,
    });
    setSaving(false);
    setComposerOpen(false);
  };

  const handleTransition = async (rec: Stage3Record, nextStatus: string) => {
    const res = transitionStage3WorkflowPure({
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
      await fetch(`/api/stage3/records/${encodeURIComponent(rec.id)}/transition`, {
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
      // local + Firestore persist below
    }

    const nextList = records.map((r) => (r.id === updated.id ? updated : r));
    setRecords(nextList);
    saveStage3LocalRecords(instId, nextList);
    await upsertStage3RecordToFirestore(updated);
    logAudit(
      `${updated.title} → ${nextStatus}`,
      'cuaderno_dt',
      `Cambio de estado realizado por ${viewerName}`
    );
    setFeedbackBanner({
      type: 'success',
      text: `"${updated.title}" actualizado a estado "${nextStatus}".`,
    });
  };

  const handleDeleteRecord = async (rec: Stage3Record) => {
    try {
      await fetch(
        `/api/stage3/records/${encodeURIComponent(rec.id)}?institutionId=${encodeURIComponent(instId)}&actorRole=${encodeURIComponent(effectiveRole)}`,
        { method: 'DELETE' }
      );
    } catch {
      // fallback
    }
    const nextList = records.filter((r) => r.id !== rec.id);
    setRecords(nextList);
    saveStage3LocalRecords(instId, nextList);
    await deleteStage3RecordFromFirestore(instId, rec.id);
    setFeedbackBanner({ type: 'success', text: `Registro "${rec.title}" eliminado.` });
  };

  const parseBulkRows = (text: string): Stage3BatchRowInput[] => {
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
    const preview = buildStage3BatchPreviewPure({
      ax03Code: activeCapability.code,
      institutionId: instId,
      rows,
    });
    setBulkPreview(preview);
  };

  const handleBulkExecute = async () => {
    if (!bulkPreview) return;
    setBulkLoading(true);
    const rows = parseBulkRows(bulkRawText);
    const res = await executeStage3BulkServer({
      institutionId: instId,
      ax03Code: activeCapability.code,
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
      saveStage3LocalRecords(instId, nextList);
      for (const rec of res.records) {
        await upsertStage3RecordToFirestore(rec);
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

  return (
    <div className={`space-y-4 ${compactMode ? '' : 'mt-2'}`}>
      {/* Modern Editorial Header + Integrated KPI Strip */}
      <ModernWorkspaceHeader
        metaSegments={[
          'Dirección Técnica',
          activeInstitution.name,
          effectiveRole,
        ]}
        title={title}
        subtitle={subtitle}
        actions={
          <>
            {showAuditMatrix && (
              <ModernSegmentedTabs
                value={viewMode}
                onChange={setViewMode}
                items={[
                  { id: 'operacion', label: 'Operación', count: visibleRecords.length },
                  { id: 'auditoria', label: 'Catálogo de Funciones' },
                ]}
              />
            )}
            <button
              type="button"
              onClick={() => exportStage3CSV(activeInstitution.name, visibleRecords)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] text-[var(--sp-text)] hover:bg-[var(--sp-surface-3)] cursor-pointer transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={() => exportStage3PDF(activeInstitution.name, visibleRecords)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] text-[var(--sp-text)] hover:bg-[var(--sp-surface-3)] cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-rose-500" />
              <span>PDF</span>
            </button>
            <button
              type="button"
              onClick={() => openComposerForCapability(activeCapability)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Nuevo Registro</span>
            </button>
          </>
        }
        kpis={[
          { label: 'Registros Activos', value: analytics.totalRecords },
          {
            label: '% Tiempo Útil Real',
            value:
              analytics.avgEffectivePracticeRatioPct !== null
                ? `${analytics.avgEffectivePracticeRatioPct}%`
                : '—',
            accent: 'emerald',
          },
          {
            label: 'Desvío Obj. vs Real',
            value:
              analytics.avgTargetVsActualVarianceMin !== null
                ? `${analytics.avgTargetVsActualVarianceMin > 0 ? '+' : ''}${analytics.avgTargetVsActualVarianceMin} min`
                : '—',
            accent: 'amber',
          },
          {
            label: 'Transferencia Partido',
            value:
              analytics.avgMatchTransferScore !== null
                ? `${analytics.avgMatchTransferScore}/10`
                : '—',
            accent: 'sky',
          },
          {
            label: 'Índice Pedagógico DT',
            value:
              analytics.avgCoachPedagogyIndex !== null
                ? `${analytics.avgCoachPedagogyIndex}/10`
                : '—',
            accent: 'violet',
          },
          {
            label: 'Aprob. / Interdisc.',
            value: `${analytics.pendingApprovalsCount} / ${analytics.openInterdisciplinaryCount}`,
            accent: 'rose',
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
              placeholder="Buscar por jugador, título o módulo..."
              className="sp-input w-full pl-9 pr-3 py-2 text-xs sm:text-sm"
            />
          </div>
          {activeCapability.supportsBatch && (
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
          onChange={(next) => setSelectedCategoryId(next as Ax03CategoryId | 'ALL')}
          items={[
            { id: 'ALL', label: 'Todas', count: scopedCapabilities.length },
            ...scopedCategories.map((cat) => ({
              id: cat.id,
              label: cat.name,
            })),
          ]}
        />
      </div>

      {/* CATALOG VIEW */}
      {viewMode === 'auditoria' ? (
        <div className="sp-modern-shell p-4 sm:p-5 space-y-3">
          <div>
            <h3 className="font-display text-sm font-bold text-[var(--sp-text)]">
              Catálogo de Capacidades de Dirección Técnica
            </h3>
            <p className="text-xs text-[var(--sp-text-muted)]">
              Selecciona cualquier función operativa para registrar y dar seguimiento en la institución.
            </p>
          </div>

          <div className="overflow-x-auto max-h-[540px] border border-[var(--sp-border)] rounded-xl">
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
                    <td className="p-3 text-[var(--sp-text-muted)] whitespace-nowrap">{cap.categoryName}</td>
                    <td className="p-3 font-medium text-[var(--sp-text)]">
                      <div>{cap.title}</div>
                      <div className="text-[11px] text-[var(--sp-text-muted)]">{cap.description}</div>
                    </td>
                    <td className="p-3 font-mono text-[11px] text-[var(--sp-text-muted)] whitespace-nowrap">
                      {cap.hostModuleId}
                    </td>
                    <td className="p-3 text-right whitespace-nowrap">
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
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* OPERATIONAL SPLIT WORKBENCH */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left: Capability Selector */}
          <div className="lg:col-span-4 sp-modern-shell overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--sp-border)] flex items-center justify-between">
              <span className="font-display text-xs font-bold text-[var(--sp-text)]">
                Capacidades ({visibleCapabilitiesInSidebar.length})
              </span>
              {loadingServer && (
                <span className="text-[11px] text-[var(--sp-text-muted)] flex items-center gap-1">
                  <Clock className="w-3 h-3 animate-spin" /> Sincronizando
                </span>
              )}
            </div>

            <div className="max-h-[540px] overflow-y-auto divide-y divide-[var(--sp-border)] sp-scroll-contain">
              {visibleCapabilitiesInSidebar.map((cap) => {
                const isSelected = cap.code === activeCapability.code;
                const countForCap = visibleRecords.filter((r) => r.ax03Code === cap.code).length;
                return (
                  <button
                    key={cap.code}
                    type="button"
                    onClick={() => setSelectedCapCode(cap.code)}
                    className={`w-full text-left px-3.5 py-3 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--sp-accent-soft)] text-[var(--sp-text)]'
                        : 'hover:bg-[var(--sp-surface-3)]/65 text-[var(--sp-text)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs line-clamp-1 ${isSelected ? 'font-bold' : 'font-semibold'}`}>
                        {cap.title}
                      </span>
                      {countForCap > 0 && (
                        <span className="font-mono text-[10px] font-bold text-[var(--sp-accent)] shrink-0 tabular-nums">
                          {countForCap}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[var(--sp-text-muted)] line-clamp-2 mt-0.5">
                      {cap.description}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Active Capability Details + Records List */}
          <div className="lg:col-span-8 space-y-4">
            <div className="sp-modern-shell p-4 sm:p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--sp-text-muted)]">
                    <span className="font-semibold text-[var(--sp-accent)]">{activeCapability.categoryName}</span>
                    {activeCapability.requiresMinorConsentCheck && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-300 font-medium">
                        · <ShieldCheck className="w-3 h-3" /> Control de Menores
                      </span>
                    )}
                    {activeCapability.clinicalRestrictionMode !== 'none' && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-sky-600 dark:text-sky-300 font-medium">
                        · <Lock className="w-3 h-3" /> Privacidad Clínica
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-base font-bold text-[var(--sp-text)]">
                    {activeCapability.title}
                  </h3>
                  <p className="text-xs text-[var(--sp-text-muted)]">{activeCapability.description}</p>
                </div>

                <button
                  type="button"
                  onClick={() => openComposerForCapability(activeCapability)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shrink-0 cursor-pointer transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Registrar</span>
                </button>
              </div>

              {activeCapability.categoryId === '3.9' && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-[11px] text-amber-800 dark:text-amber-200 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    Aviso Profesional y Límite Clínico
                  </div>
                  <p>{CLINICAL_NON_DIAGNOSTIC_DISCLAIMER}</p>
                  {activeCapability.code === 'AX-03-083' && (
                    <p>
                      {getDietaryAllergySafetyNotice().estimationDisclaimer} ·{' '}
                      {getDietaryAllergySafetyNotice().sourceLabel}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Records Feed */}
            <div className="sp-modern-shell p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[var(--sp-border)]">
                <h4 className="font-display text-sm font-bold flex items-center gap-2 text-[var(--sp-text)]">
                  <Layers className="w-4 h-4 text-rose-500" />
                  <span>Registros Operativos ({visibleRecords.length})</span>
                </h4>
                <span className="text-[11px] text-[var(--sp-text-muted)] font-mono">
                  Sede: {instId}
                </span>
              </div>

              {visibleRecords.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--sp-border-strong)] p-8 text-center text-xs text-[var(--sp-text-muted)]">
                  No hay registros visibles para este filtro o rol.{' '}
                  <button
                    type="button"
                    onClick={() => openComposerForCapability(activeCapability)}
                    className="text-rose-500 underline font-semibold cursor-pointer"
                  >
                    Crea un nuevo registro
                  </button>
                  .
                </div>
              ) : (
                <div className="divide-y divide-[var(--sp-border)] border border-[var(--sp-border)] rounded-xl max-h-[560px] overflow-y-auto sp-scroll-contain">
                  {visibleRecords.map((rec) => {
                    const cap = getStage3Capability(rec.ax03Code);
                    const workflowStates = cap?.workflowStates || ['Activo', 'Cerrado'];
                    return (
                      <div key={rec.id} className="p-4 bg-[var(--sp-surface-2)] space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[var(--sp-text-muted)]">
                              {cap && (
                                <span className="font-semibold text-[var(--sp-accent)]">
                                  {cap.title}
                                </span>
                              )}
                              <span>·</span>
                              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                {rec.status}
                              </span>
                              {rec.categoryName && <span>· {rec.categoryName}</span>}
                              {rec.personName && <span>· {rec.personName}</span>}
                              {rec.isDevSeed && (
                                <span className="font-mono text-violet-600 dark:text-violet-400">
                                  · DATO DEV
                                </span>
                              )}
                              {rec.isMinorSubject && (
                                <span
                                  className={`font-medium ${
                                    rec.guardianConsentVerified
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : 'text-amber-600 dark:text-amber-400'
                                  }`}
                                >
                                  ·{' '}
                                  {rec.guardianConsentVerified
                                    ? 'Menor c/ Consentimiento'
                                    : 'Menor Pendiente Consentimiento'}
                                </span>
                              )}
                            </div>
                            <h5 className="font-display text-sm font-bold text-[var(--sp-text)]">
                              {rec.title}
                            </h5>
                            <div className="text-[11px] text-[var(--sp-text-muted)]">
                              Responsable: {rec.responsibleName} ({rec.responsibleRole}) ·{' '}
                              {rec.sedeName || 'Sede Central'} ·{' '}
                              <span className="font-mono">
                                {rec.updatedAtISO.slice(0, 16).replace('T', ' ')}
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            {cap && (
                              <button
                                type="button"
                                onClick={() => openComposerForCapability(cap, rec)}
                                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-[var(--sp-border-strong)] bg-[var(--sp-surface-3)] hover:bg-[var(--sp-surface-2)] text-[var(--sp-text)] cursor-pointer"
                              >
                                Editar
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setHistoryRecord(rec)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-[var(--sp-border-strong)] bg-[var(--sp-surface-3)] hover:bg-[var(--sp-surface-2)] text-[var(--sp-text)] cursor-pointer"
                            >
                              <History className="w-3 h-3" />
                              <span>({rec.history.length})</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteRecord(rec)}
                              className="p-1.5 rounded-lg border border-rose-500/30 text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                              title="Eliminar registro"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs">
                          {Object.entries(rec.payload).map(([k, v]) => (
                            <div
                              key={k}
                              className="rounded-lg bg-[var(--sp-surface-3)]/70 border border-[var(--sp-border)] px-3 py-2"
                            >
                              <div className="text-[10px] font-medium text-[var(--sp-text-soft)]">
                                {k}
                              </div>
                              <div className="text-[var(--sp-text)] font-medium break-words mt-0.5">
                                {typeof v === 'boolean' ? (v ? 'Sí' : 'No') : String(v)}
                              </div>
                            </div>
                          ))}
                        </div>

                        {rec.functionalRestrictionsSummary && (
                          <div className="rounded-lg border border-sky-500/25 bg-sky-500/10 px-3 py-2 text-xs text-sky-800 dark:text-sky-200">
                            <span className="font-bold">Restricción operativa apta para DT: </span>
                            {rec.functionalRestrictionsSummary}
                          </div>
                        )}
                        {rec.clinicalPrivateEvaluation && (
                          <div className="rounded-lg border border-[var(--sp-border-strong)] bg-[var(--sp-surface-3)] px-3 py-2 text-xs text-[var(--sp-text)]">
                            <span className="font-bold text-amber-600 dark:text-amber-300">
                              Nota clínica/psicológica reservada:{' '}
                            </span>
                            {rec.clinicalPrivateEvaluation}
                          </div>
                        )}
                        {rec.safetyNotice && (
                          <div className="text-[11px] text-amber-600 dark:text-amber-300">
                            {rec.safetyNotice}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[var(--sp-border)]">
                          <span className="text-[11px] text-[var(--sp-text-soft)] mr-1">Flujo:</span>
                          {workflowStates.map((st) => (
                            <button
                              key={st}
                              type="button"
                              disabled={rec.status === st}
                              onClick={() => handleTransition(rec, st)}
                              className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold border transition cursor-pointer ${
                                rec.status === st
                                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300 cursor-default'
                                  : 'border-[var(--sp-border-strong)] bg-[var(--sp-surface-3)] text-[var(--sp-text-muted)] hover:border-rose-500 hover:text-[var(--sp-text)]'
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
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
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <form
            onSubmit={handleSaveRecord}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] text-[var(--sp-text)] p-5 sm:p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--sp-border)]">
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
                className="p-1.5 rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface-3)] text-[var(--sp-text-muted)] hover:text-[var(--sp-text)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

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
                  className="sp-input w-full px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--sp-text-muted)] mb-1">
                  Categoría / Equipo
                </label>
                <select
                  value={draftCategoryName}
                  onChange={(e) => setDraftCategoryName(e.target.value)}
                  className="sp-input w-full px-3 py-2 text-xs"
                >
                  {unifiedCategories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                      {c.division || c.ageRangeLabel ? ` (${c.division || c.ageRangeLabel})` : ''}
                    </option>
                  ))}
                  <option value="Plantel Superior">Plantel Superior</option>
                  <option value="Juveniles">Juveniles</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--sp-text-muted)] mb-1">
                  Sede
                </label>
                <select
                  value={draftSedeName}
                  onChange={(e) => setDraftSedeName(e.target.value)}
                  className="sp-input w-full px-3 py-2 text-xs"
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
                  Persona / Deportista vinculado (opcional según capacidad)
                </label>
                <select
                  value={draftPersonId}
                  onChange={(e) => setDraftPersonId(e.target.value)}
                  className="sp-input w-full px-3 py-2 text-xs"
                >
                  <option value="">-- Aplicación general a equipo/categoría --</option>
                  {institutionPersonas.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.category || 'Plantel'})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[var(--sp-border)]">
              {activeCapability.fields.map((field) => {
                const val = draftPayload[field.key];
                if (field.type === 'boolean') {
                  return (
                    <label
                      key={field.key}
                      className="flex items-center gap-2 p-2.5 rounded-xl bg-[var(--sp-surface-3)] border border-[var(--sp-border)] text-xs text-[var(--sp-text)] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(val)}
                        onChange={(e) =>
                          setDraftPayload((prev) => ({ ...prev, [field.key]: e.target.checked }))
                        }
                        className="rounded accent-rose-600"
                      />
                      <span>
                        {field.label}
                        {field.required ? ' *' : ''}
                      </span>
                    </label>
                  );
                }
                if (field.type === 'select' && field.options) {
                  return (
                    <div key={field.key}>
                      <label className="block text-xs font-semibold text-[var(--sp-text-muted)] mb-1">
                        {field.label}
                        {field.required ? ' *' : ''}
                      </label>
                      <select
                        value={String(val ?? field.options[0] ?? '')}
                        onChange={(e) =>
                          setDraftPayload((prev) => ({ ...prev, [field.key]: e.target.value }))
                        }
                        className="sp-input w-full px-3 py-2 text-xs"
                      >
                        {field.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                }
                if (field.type === 'textarea') {
                  return (
                    <div key={field.key} className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-[var(--sp-text-muted)] mb-1">
                        {field.label}
                        {field.required ? ' *' : ''}
                      </label>
                      <textarea
                        rows={2}
                        value={String(val ?? '')}
                        onChange={(e) =>
                          setDraftPayload((prev) => ({ ...prev, [field.key]: e.target.value }))
                        }
                        placeholder={field.placeholder}
                        className="sp-input w-full px-3 py-2 text-xs"
                      />
                    </div>
                  );
                }
                return (
                  <div key={field.key}>
                    <label className="block text-xs font-semibold text-[var(--sp-text-muted)] mb-1">
                      {field.label}
                      {field.required ? ' *' : ''}
                    </label>
                    <input
                      type={
                        field.type === 'number'
                          ? 'number'
                          : field.type === 'date'
                          ? 'date'
                          : 'text'
                      }
                      value={val === undefined ? '' : String(val)}
                      onChange={(e) =>
                        setDraftPayload((prev) => ({
                          ...prev,
                          [field.key]:
                            field.type === 'number'
                              ? e.target.value === ''
                                ? ''
                                : Number(e.target.value)
                              : e.target.value,
                        }))
                      }
                      placeholder={field.placeholder}
                      className="sp-input w-full px-3 py-2 text-xs"
                    />
                  </div>
                );
              })}
            </div>

            <div className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-3)]/60 p-3.5 space-y-2.5">
              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2 text-xs text-[var(--sp-text)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftIsMinor}
                    onChange={(e) => setDraftIsMinor(e.target.checked)}
                    className="accent-rose-600"
                  />
                  <span>Deportista menor de edad</span>
                </label>

                {draftIsMinor && (
                  <label className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draftGuardianConsent}
                      onChange={(e) => setDraftGuardianConsent(e.target.checked)}
                      className="accent-emerald-600"
                    />
                    <span>Consentimiento digital del responsable legal verificado *</span>
                  </label>
                )}

                {activeCapability.code === 'AX-03-052' && (
                  <label className="flex items-center gap-2 text-xs text-sky-600 dark:text-sky-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draftCoordinatorApproved}
                      onChange={(e) => setDraftCoordinatorApproved(e.target.checked)}
                      className="accent-sky-600"
                    />
                    <span>Autorizado por Coordinación para Portal de Familias</span>
                  </label>
                )}
              </div>

              {activeCapability.categoryId === '3.9' && (
                <div className="space-y-2.5 pt-2 border-t border-[var(--sp-border)]">
                  <div>
                    <label className="block text-xs font-semibold text-sky-600 dark:text-sky-300 mb-1">
                      Restricciones funcionales operativas (visible para DT sin diagnóstico clínico)
                    </label>
                    <input
                      type="text"
                      value={draftFunctionalSummary}
                      onChange={(e) => setDraftFunctionalSummary(e.target.value)}
                      placeholder="Ej.: Evitar cambios de dirección bruscos 48h · Hidratación asistida."
                      className="sp-input w-full px-3 py-2 text-xs"
                    />
                  </div>

                  {isClinicalViewer ? (
                    <div>
                      <label className="block text-xs font-semibold text-amber-600 dark:text-amber-300 mb-1">
                        Nota clínica/kinésica/nutricional reservada (solo profesionales de salud)
                      </label>
                      <textarea
                        rows={2}
                        value={draftClinicalPrivate}
                        onChange={(e) => setDraftClinicalPrivate(e.target.value)}
                        placeholder="Registro reservado al profesional habilitado..."
                        className="sp-input w-full px-3 py-2 text-xs border-amber-500/40"
                      />
                    </div>
                  ) : (
                    <div className="text-[11px] text-[var(--sp-text-muted)] flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-amber-500" />
                      El campo clínico reservado está restringido a profesionales de salud habilitados.
                    </div>
                  )}

                  {activeCapability.code === 'AX-03-083' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-xs font-semibold text-[var(--sp-text-muted)] mb-1">
                          Fuente declarada de alergia/intolerancia
                        </label>
                        <input
                          type="text"
                          value={draftAllergySource}
                          onChange={(e) => setDraftAllergySource(e.target.value)}
                          placeholder="Ej.: Ficha médica firmada / Responsable legal"
                          className="sp-input w-full px-3 py-2 text-xs"
                        />
                      </div>
                      <label className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-300 pt-5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={draftDietaryValidated}
                          onChange={(e) => setDraftDietaryValidated(e.target.checked)}
                          className="accent-emerald-600"
                        />
                        <span>Validado por Nutricionista matriculado</span>
                      </label>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--sp-border-strong)] text-[var(--sp-text-muted)] hover:bg-[var(--sp-surface-3)] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{saving ? 'Guardando...' : 'Guardar y Persistir'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* HISTORY AUDIT MODAL */}
      {historyRecord && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] text-[var(--sp-text)] p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--sp-border)]">
              <h3 className="font-display text-sm font-bold flex items-center gap-2">
                <History className="w-4 h-4 text-rose-500" />
                <span>Historial Inmutable · {historyRecord.title}</span>
              </h3>
              <button
                type="button"
                onClick={() => setHistoryRecord(null)}
                className="p-1.5 rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface-3)] text-[var(--sp-text-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {historyRecord.history.map((h) => (
                <div
                  key={h.id}
                  className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-3)]/60 p-3 text-xs space-y-1"
                >
                  <div className="flex justify-between text-[11px] text-[var(--sp-text-muted)]">
                    <span>
                      {h.actorName} ({h.actorRole})
                    </span>
                    <span className="font-mono">{h.atISO.slice(0, 16).replace('T', ' ')}</span>
                  </div>
                  <div className="font-semibold text-[var(--sp-text)]">{h.action}</div>
                  {h.toStatus && (
                    <div className="text-[11px] text-emerald-600 dark:text-emerald-400">
                      {h.fromStatus ? `${h.fromStatus} → ` : ''}
                      {h.toStatus}
                    </div>
                  )}
                  {h.note && <div className="text-[11px] text-[var(--sp-text-muted)]">{h.note}</div>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* BULK DRY-RUN PREVIEW & IDEMPOTENCY MODAL */}
      {bulkOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] text-[var(--sp-text)] p-5 sm:p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--sp-border)]">
              <div>
                <div className="text-xs font-mono font-bold text-sky-600 dark:text-sky-400">
                  Carga Masiva Idempotente
                </div>
                <h3 className="font-display text-base font-bold">{activeCapability.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setBulkOpen(false)}
                className="p-1.5 rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface-3)] text-[var(--sp-text-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[var(--sp-text-muted)]">
              Ingresa 1 registro por línea usando formato{' '}
              <code className="text-sky-600 dark:text-sky-300 font-mono">
                Título; Jugador; Categoría; Detalle
              </code>
              . Se genera vista previa obligatoria y clave de idempotencia antes de persistir.
            </p>

            <textarea
              rows={5}
              value={bulkRawText}
              onChange={(e) => {
                setBulkRawText(e.target.value);
                setBulkPreview(null);
              }}
              placeholder={`Evaluación cierre microciclo; Mateo Valenzuela; Primera División; Cumplido\nObjetivo táctico presión alta; Julián Paz; Primera División; En Progreso`}
              className="sp-input w-full p-3 text-xs font-mono"
            />

            {bulkPreview && (
              <div className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-3)]/60 p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[var(--sp-text)]">
                    Vista Previa: {bulkPreview.validRows} válidos · {bulkPreview.errorRows} con errores
                  </span>
                  <span className="font-mono text-[11px] text-sky-600 dark:text-sky-300">
                    Idempotencia: {bulkPreview.idempotencyKey}
                  </span>
                </div>
                <div className="max-h-40 overflow-y-auto space-y-1 text-xs">
                  {bulkPreview.rows.map((r) => (
                    <div
                      key={r.rowNumber}
                      className={`px-2.5 py-1.5 rounded-lg border flex justify-between gap-2 ${
                        r.valid
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-200'
                          : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-200'
                      }`}
                    >
                      <span>
                        #{r.rowNumber} {r.title}
                      </span>
                      <span>{r.valid ? 'OK' : r.errors.join(' ')}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={handleBulkDryRun}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-200 hover:bg-sky-500/20 cursor-pointer"
              >
                1. Previsualizar Lote
              </button>
              <button
                type="button"
                disabled={!bulkPreview || bulkPreview.validRows === 0 || bulkLoading}
                onClick={handleBulkExecute}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-40 cursor-pointer"
              >
                {bulkLoading ? 'Ejecutando...' : '2. Confirmar e Impactar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
