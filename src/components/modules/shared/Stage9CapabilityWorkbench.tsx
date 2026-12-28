import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Calculator,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Dumbbell,
  FileSpreadsheet,
  HeartHandshake,
  History,
  Lock,
  Plus,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  UploadCloud,
  Users,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSportPro } from '../../../context/SportProContext';
import {
  ATHLONIX_STAGE9_CAPABILITIES,
  ATHLONIX_STAGE9_CATEGORIES,
  Ax09CapabilityProfile,
  Ax09CategoryId,
  STAGE9_EDU_PILLARS,
  STAGE9_GYM_EXERCISES_CATALOG,
  STAGE9_LOCAL_ANALYTICS_NOTICE,
  STAGE9_MOVEMENT_PATTERNS,
  STAGE9_NON_CLINICAL_BOUNDARY_NOTICE,
  STAGE9_PROGRAM_TEMPLATES,
  STAGE9_SPECIAL_POPULATIONS_GUIDES,
  getStage9Capability,
} from '../../../data/athlonixStage9Catalog';
import {
  adjustSessionByFatiguePure,
  appendStage9CorrectionOnServer,
  appendStage9CorrectionPure,
  buildStage9BatchPreviewPure,
  canSyncStage9ToFirestore,
  canWriteStage9RecordPure,
  closeAndLockStage9RecordPure,
  comparePlannedVsCompletedSessionPure,
  computeCoachCompetencySummaryPure,
  computePersonalBestAndProgressionPure,
  computeStage9AnalyticsPure,
  computeStage9DerivedMetricsPure,
  deleteStage9RecordFromFirestore,
  evaluatePtPackageBalancePure,
  evaluateStage9AccessPure,
  executeStage9BulkServer,
  exportStage9MinimizedCSV,
  exportStage9MinimizedPDF,
  fetchStage9ServerRecords,
  generatePersonalizedProgramPure,
  isDerivedViewerStage9Pure,
  isHealthProfessionalStage9Pure,
  isLeadershipStage9Pure,
  isTrainerOrStaffStage9Pure,
  loadStage9LocalRecords,
  loadTrainerOperationalBridge,
  lockStage9RecordOnServer,
  maskDniStage9Pure,
  pushRoutineToGymMember,
  sanitizeStage9RecordForViewerPure,
  saveStage9LocalRecords,
  saveStage9ServerRecord,
  subscribeStage9RecordsFromFirestore,
  suggestAlternativeExercisesPure,
  transitionStage9WorkflowPure,
  upsertStage9RecordToFirestore,
  validateStage9DraftPure,
  type Stage9BatchPreviewResult,
  type Stage9BatchRowInput,
  type Stage9OperationalBridgeSnapshot,
  type Stage9Record,
} from '../../../lib/athlonixStage9Service';

export interface Stage9CapabilityWorkbenchProps {
  defaultCategoryIds?: Ax09CategoryId[];
  lockedCapabilityCodes?: string[];
  showAuditMatrix?: boolean;
  compactMode?: boolean;
  title?: string;
  subtitle?: string;
}

const SEVERITY_STYLE: Record<'ok' | 'warning' | 'alert', string> = {
  ok: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-400',
  warning: 'border-amber-500/35 bg-amber-500/10 text-amber-400',
  alert: 'border-rose-500/40 bg-rose-500/10 text-rose-400',
};

export const Stage9CapabilityWorkbench: React.FC<Stage9CapabilityWorkbenchProps> = ({
  defaultCategoryIds,
  lockedCapabilityCodes,
  showAuditMatrix = true,
  compactMode = false,
  title = 'Entrenamiento Personal, Rutinas Individuales y Coaching Remoto',
  subtitle = 'Suite operativa determinística de sala y remoto (cero IA paga) integrada con socios del gimnasio, sala Smart QR, biblioteca de ejercicios, turnos, evaluación física y desarrollo de entrenadores.',
}) => {
  const {
    user,
    effectiveRole,
    activeInstitution,
    activeMembership,
    activeAx02Role,
    theme,
    addNotification,
    logAudit,
  } = useSportPro();

  const isDark = theme === 'dark';
  const instId = activeInstitution.id;
  const viewerUid = user?.uid || `dev_${effectiveRole.toLowerCase()}`;
  const viewerName = user?.displayName || effectiveRole;
  const viewerAx02Code = activeAx02Role?.code || activeMembership?.ax02RoleCode;

  const isDerivedViewer = isDerivedViewerStage9Pure(viewerAx02Code);
  const isLeader = isLeadershipStage9Pure(effectiveRole, viewerAx02Code);
  const isTrainerOrStaff = isTrainerOrStaffStage9Pure(effectiveRole, viewerAx02Code);
  const isHealth = isHealthProfessionalStage9Pure(effectiveRole, viewerAx02Code);

  const scopedCategories = useMemo(() => {
    if (defaultCategoryIds && defaultCategoryIds.length > 0) {
      return ATHLONIX_STAGE9_CATEGORIES.filter((c) => defaultCategoryIds.includes(c.id));
    }
    if (lockedCapabilityCodes && lockedCapabilityCodes.length > 0) {
      const catIds = new Set(
        ATHLONIX_STAGE9_CAPABILITIES.filter((cap) => lockedCapabilityCodes.includes(cap.code)).map(
          (cap) => cap.categoryId
        )
      );
      return ATHLONIX_STAGE9_CATEGORIES.filter((c) => catIds.has(c.id));
    }
    return ATHLONIX_STAGE9_CATEGORIES;
  }, [defaultCategoryIds, lockedCapabilityCodes]);

  const scopedCapabilities = useMemo(() => {
    if (lockedCapabilityCodes && lockedCapabilityCodes.length > 0) {
      return ATHLONIX_STAGE9_CAPABILITIES.filter((cap) => lockedCapabilityCodes.includes(cap.code));
    }
    if (defaultCategoryIds && defaultCategoryIds.length > 0) {
      return ATHLONIX_STAGE9_CAPABILITIES.filter((cap) => defaultCategoryIds.includes(cap.categoryId));
    }
    return ATHLONIX_STAGE9_CAPABILITIES;
  }, [defaultCategoryIds, lockedCapabilityCodes]);

  const [viewMode, setViewMode] = useState<
    'registro' | 'rutinas_biblioteca' | 'agenda_remoto' | 'progreso_desarrollo' | 'auditoria'
  >('registro');
  const [selectedCategoryId, setSelectedCategoryId] = useState<Ax09CategoryId | 'ALL'>(() =>
    defaultCategoryIds && defaultCategoryIds.length === 1 ? defaultCategoryIds[0] : 'ALL'
  );
  const [selectedCapCode, setSelectedCapCode] = useState<string>(
    () => scopedCapabilities[0]?.code || 'AX-09-001'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [auditSearch, setAuditSearch] = useState('');

  const [records, setRecords] = useState<Stage9Record[]>(() => loadStage9LocalRecords(instId));
  const [bridge, setBridge] = useState<Stage9OperationalBridgeSnapshot>(() =>
    loadTrainerOperationalBridge(instId)
  );
  const [loadingServer, setLoadingServer] = useState(false);
  const [bannerFeedback, setBannerFeedback] = useState<{
    type: 'ok' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    const refreshBridge = () => setBridge(loadTrainerOperationalBridge(instId));
    refreshBridge();
    window.addEventListener('sportpro-instalaciones-updated', refreshBridge);
    window.addEventListener('sportpro-bookings-updated', refreshBridge);
    return () => {
      window.removeEventListener('sportpro-instalaciones-updated', refreshBridge);
      window.removeEventListener('sportpro-bookings-updated', refreshBridge);
    };
  }, [instId]);

  useEffect(() => {
    setRecords(loadStage9LocalRecords(instId));
    let cancelled = false;
    setLoadingServer(true);
    void fetchStage9ServerRecords({
      institutionId: instId,
      actorUid: viewerUid,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
    })
      .then((serverRecs) => {
        if (cancelled || !serverRecs || serverRecs.length === 0) return;
        setRecords((prev) => {
          const byId = new Map<string, Stage9Record>();
          prev.forEach((r) => byId.set(r.id, r));
          serverRecs.forEach((r) => byId.set(r.id, r));
          const merged = Array.from(byId.values()).sort((a, b) =>
            b.updatedAtISO.localeCompare(a.updatedAtISO)
          );
          saveStage9LocalRecords(instId, merged);
          return merged;
        });
      })
      .finally(() => {
        if (!cancelled) setLoadingServer(false);
      });

    const unsub = canSyncStage9ToFirestore()
      ? subscribeStage9RecordsFromFirestore(instId, (fsRecs) => {
          if (cancelled || fsRecs.length === 0) return;
          setRecords((prev) => {
            const byId = new Map<string, Stage9Record>();
            prev.forEach((r) => byId.set(r.id, r));
            fsRecs.forEach((r) => byId.set(r.id, r));
            const merged = Array.from(byId.values()).sort((a, b) =>
              b.updatedAtISO.localeCompare(a.updatedAtISO)
            );
            saveStage9LocalRecords(instId, merged);
            return merged;
          });
        })
      : () => {};

    return () => {
      cancelled = true;
      unsub();
    };
  }, [instId, viewerUid, effectiveRole, viewerAx02Code]);

  const visibleRecords = useMemo(
    () =>
      records
        .map((r) =>
          sanitizeStage9RecordForViewerPure(r, {
            uid: viewerUid,
            institutionId: instId,
            role: effectiveRole,
            ax02Code: viewerAx02Code,
          })
        )
        .filter((r): r is Stage9Record => Boolean(r)),
    [records, viewerUid, instId, effectiveRole, viewerAx02Code]
  );

  const selectedCap: Ax09CapabilityProfile = useMemo(
    () =>
      getStage9Capability(selectedCapCode) ||
      scopedCapabilities[0] ||
      ATHLONIX_STAGE9_CAPABILITIES[0],
    [selectedCapCode, scopedCapabilities]
  );

  const filteredCapOptions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedCapabilities.filter((c) => {
      if (selectedCategoryId !== 'ALL' && c.categoryId !== selectedCategoryId) return false;
      if (!q) return true;
      return (
        c.code.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
      );
    });
  }, [scopedCapabilities, selectedCategoryId, searchQuery]);

  // Adaptive Form State (Tab 1)
  const [sedeName, setSedeName] = useState(`${activeInstitution.name} · Sala Principal`);
  const [disciplineOrService, setDisciplineOrService] = useState('Entrenamiento Personal 1-a-1');
  const [responsibleName, setResponsibleName] = useState(
    () => bridge.trainers[0]?.fullName || viewerName
  );
  const [selectedClientName, setSelectedClientName] = useState(
    () => bridge.gymMembers[0]?.name || 'Sofía Martínez'
  );
  const [clientDniInput, setClientDniInput] = useState('');
  const [isMinorSubject, setIsMinorSubject] = useState(false);
  const [guardianVerified, setGuardianVerified] = useState(false);
  const [guardianConsentVerified, setGuardianConsentVerified] = useState(false);
  const [photoReferenceUrl, setPhotoReferenceUrl] = useState('');
  const [healthReferralTarget, setHealthReferralTarget] = useState('Fisioterapia / Kinesiología');
  const [payloadDraft, setPayloadDraft] = useState<Record<string, unknown>>({});

  useEffect(() => {
    const defaults: Record<string, unknown> = {};
    for (const f of selectedCap.fields) {
      if (f.type === 'checkbox') defaults[f.key] = false;
      else if (f.type === 'select' && f.options?.length) defaults[f.key] = f.options[0];
      else if (f.type === 'date') defaults[f.key] = new Date().toISOString().slice(0, 10);
      else if (f.type === 'time') defaults[f.key] = '18:00';
      else defaults[f.key] = '';
    }
    setPayloadDraft(defaults);
  }, [selectedCap.code, selectedCap.fields]);

  const liveDerived = useMemo(
    () => computeStage9DerivedMetricsPure(selectedCap.code, payloadDraft),
    [selectedCap.code, payloadDraft]
  );

  const canWriteSelected = canWriteStage9RecordPure(
    { uid: viewerUid, institutionId: instId, role: effectiveRole, ax02Code: viewerAx02Code },
    selectedCap
  );

  // Modals: Amendment, History, Batch
  const [amendmentModalRec, setAmendmentModalRec] = useState<Stage9Record | null>(null);
  const [amendmentReason, setAmendmentReason] = useState('');
  const [amendmentText, setAmendmentText] = useState('');
  const [historyModalRec, setHistoryModalRec] = useState<Stage9Record | null>(null);

  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [batchJsonText, setBatchJsonText] = useState('');
  const [batchPreview, setBatchPreview] = useState<Stage9BatchPreviewResult | null>(null);
  const [batchIdempotencyKey, setBatchIdempotencyKey] = useState(() => `ax09_batch_${Date.now()}`);

  // Tab 2: Rutinas, Sesión 1-a-1 & Biblioteca de Sala
  const [progInput, setProgInput] = useState({
    goal: 'Fuerza Base',
    level: 'Principiante' as 'Principiante' | 'Intermedio' | 'Avanzado',
    environment: 'Gimnasio Sala' as 'Gimnasio Sala' | 'Casa / Poco Equipamiento' | 'Híbrido',
    daysPerWeek: 3,
    durationWeeks: 6,
    avoidLowImpact: false,
  });
  const [pushMemberTarget, setPushMemberTarget] = useState(
    () => bridge.gymMembers[0]?.name || 'Sofía Martínez'
  );
  const [sessionInput, setSessionInput] = useState({
    plannedSets: 16,
    completedSets: 15,
    plannedReps: 10,
    completedReps: 10,
    plannedLoadKg: 50,
    actualLoadKg: 52.5,
    sessionRpe: 7,
    durationMin: 50,
  });
  const [altSearch, setAltSearch] = useState({
    occupiedName: 'Prensa de Piernas 45° en Máquina',
    movementPattern: 'Dominante de Rodilla',
    availableEquipment: 'Todos',
    homeOnly: false,
    lowImpactOnly: true,
    catalogQuery: '',
  });

  // Tab 3: Agenda PT, Packs & Remoto / Fatiga
  const [packInput, setPackInput] = useState({
    totalSessions: 12,
    consumedSessions: 8,
    lateCancelsCount: 1,
    noticeHours: 18,
  });
  const [fatigueInput, setFatigueInput] = useState({
    sleepHours: 6,
    perceivedFatigue: 7,
    reportedDiscomfort: false,
    plannedVolumeSets: 14,
  });

  // Tab 4: Progreso 1RM & Competencias Entrenador
  const [rmInput, setRmInput] = useState({
    exerciseName: 'Sentadilla Goblet con Mancuerna',
    loadKg: 34,
    reps: 10,
    previousBest1RmKg: 41,
    prevCycleVolumeKg: 4200,
    currCycleVolumeKg: 4680,
    plannedSessionsWeek: 3,
    completedSessionsWeek: 3,
  });
  const [coachCompInput, setCoachCompInput] = useState({
    techniqueScore: 4.7,
    programmingScore: 4.5,
    communicationScore: 4.8,
    safetyScore: 4.9,
    avgCsat: 4.7,
  });

  // Deterministic Calculations
  const generatedProgram = useMemo(() => generatePersonalizedProgramPure(progInput), [progInput]);
  const sessionCompare = useMemo(() => comparePlannedVsCompletedSessionPure(sessionInput), [sessionInput]);
  const alternativeExercises = useMemo(() => suggestAlternativeExercisesPure(altSearch), [altSearch]);
  const catalogExercisesFiltered = useMemo(() => {
    const q = altSearch.catalogQuery.trim().toLowerCase();
    return STAGE9_GYM_EXERCISES_CATALOG.filter((ex) => {
      if (altSearch.homeOnly && !ex.homeFriendly) return false;
      if (altSearch.lowImpactOnly && !ex.lowImpactSafe) return false;
      if (altSearch.availableEquipment !== 'Todos' && ex.equipmentType !== altSearch.availableEquipment) {
        return false;
      }
      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        ex.movementPattern.toLowerCase().includes(q) ||
        ex.setupCue.toLowerCase().includes(q)
      );
    });
  }, [altSearch]);
  const packageEval = useMemo(() => evaluatePtPackageBalancePure(packInput), [packInput]);
  const fatigueAdjustment = useMemo(() => adjustSessionByFatiguePure(fatigueInput), [fatigueInput]);
  const prSummary = useMemo(() => computePersonalBestAndProgressionPure(rmInput), [rmInput]);
  const coachCompSummary = useMemo(
    () => computeCoachCompetencySummaryPure(coachCompInput),
    [coachCompInput]
  );

  const progressionChartData = useMemo(
    () => [
      { ciclo: 'Sem 1', e1rm: Math.max(20, Number((prSummary.estimated1RmKg * 0.86).toFixed(1))), adherencia: 75 },
      { ciclo: 'Sem 2', e1rm: Math.max(20, Number((prSummary.estimated1RmKg * 0.91).toFixed(1))), adherencia: 83 },
      { ciclo: 'Sem 3', e1rm: Math.max(20, Number((prSummary.estimated1RmKg * 0.96).toFixed(1))), adherencia: 92 },
      { ciclo: 'Actual', e1rm: prSummary.estimated1RmKg, adherencia: prSummary.weeklyAdherencePct },
    ],
    [prSummary]
  );

  const analytics = useMemo(() => computeStage9AnalyticsPure(visibleRecords), [visibleRecords]);

  const surfaceCls =
    'sp-modern-shell text-[var(--sp-text)]';
  const subCardCls =
    'rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-3)] text-[var(--sp-text)]';
  const inputCls =
    'sp-input text-[var(--sp-text)] placeholder:text-[var(--sp-text-soft)]';

  const notify = (type: 'ok' | 'error', message: string) => {
    setBannerFeedback({ type, message });
    window.setTimeout(() => {
      setBannerFeedback((curr) => (curr?.message === message ? null : curr));
    }, 4800);
  };

  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateStage9DraftPure({
      cap: selectedCap,
      payload: payloadDraft,
      actorRole: effectiveRole,
      actorAx02Code: viewerAx02Code,
      sedeName,
      disciplineOrService,
      responsibleName,
      isMinor: isMinorSubject,
      guardianVerified,
      guardianConsentVerified,
      photoReferenceUrl,
    });
    if (!check.ok) {
      notify('error', check.errors.join(' '));
      return;
    }

    const derived = computeStage9DerivedMetricsPure(selectedCap.code, payloadDraft);
    const referralFlag = Boolean(
      payloadDraft.reportedDiscomfort ||
        payloadDraft.hasRedFlag ||
        payloadDraft.reportedSign ||
        payloadDraft.trainingPausedUntilClearance ||
        derived.severity === 'alert'
    );
    const matchedMember = bridge.gymMembers.find(
      (m) => m.name.toLowerCase() === selectedClientName.trim().toLowerCase()
    );

    const nowISO = new Date().toISOString();
    const newRecord: Stage9Record = {
      id: `ax09_${selectedCap.code}_${Date.now()}`,
      institutionId: instId,
      ax09Code: selectedCap.code,
      categoryId: selectedCap.categoryId,
      sedeName: sedeName.trim() || 'Sala Principal',
      disciplineOrService: disciplineOrService.trim() || selectedCap.title,
      responsibleName: responsibleName.trim() || viewerName,
      clientId: matchedMember?.id,
      clientName: selectedClientName.trim() || undefined,
      clientDniMasked: clientDniInput.trim() ? maskDniStage9Pure(clientDniInput) : undefined,
      status: selectedCap.workflowStates[0],
      privacyTier: selectedCap.privacyTier,
      protectionLevel: selectedCap.protectionLevel,
      isMinor: isMinorSubject,
      guardianVerified,
      guardianConsentVerified,
      leadershipApproved: isLeader,
      healthReferralRequired: referralFlag,
      healthReferralTarget: referralFlag ? healthReferralTarget : undefined,
      approvedByName: isLeader ? viewerName : undefined,
      photoReferenceUrl: photoReferenceUrl.trim() || undefined,
      isLocked: false,
      payload: { ...payloadDraft },
      derivedMetrics: derived,
      versionNumber: 1,
      corrections: [],
      accessLogs: [],
      history: [
        {
          id: `h9_${Date.now()}`,
          atISO: nowISO,
          actorUid: viewerUid,
          actorName: viewerName,
          actorRole: effectiveRole,
          action: 'ALTA_REGISTRO',
          summary: `${selectedCap.title}${referralFlag ? ' (Derivación Salud)' : ''}`,
        },
      ],
      createdByUid: viewerUid,
      createdByName: viewerName,
      createdByRole: effectiveRole,
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
    };

    const serverRes = await saveStage9ServerRecord({
      record: newRecord,
      actorUid: viewerUid,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
    });
    if (!serverRes.ok) {
      notify('error', serverRes.error || 'Error validando el registro en el servidor.');
      return;
    }

    const finalRec = serverRes.record || newRecord;
    const nextList = [finalRec, ...records];
    setRecords(nextList);
    saveStage9LocalRecords(instId, nextList);
    void upsertStage9RecordToFirestore(instId, finalRec);

    logAudit('Registro PT', selectedCap.hostModuleId, `${selectedCap.title} · ${sedeName}`);
    addNotification({
      title: `${selectedCap.title} Guardado`,
      body: `${selectedCap.title} · ${finalRec.derivedMetrics?.summaryLabel || finalRec.status}`,
      level: referralFlag ? 'warning' : 'info',
      moduleId: selectedCap.hostModuleId,
    });
    notify('ok', `${selectedCap.title} guardado y sincronizado correctamente.`);
  };

  const handleTransitionStatus = async (rec: Stage9Record, nextStatus: string) => {
    const res = transitionStage9WorkflowPure({
      record: rec,
      nextStatus,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02Code: viewerAx02Code,
    });
    if (!res.ok || !res.record) {
      notify('error', res.error || 'No se pudo cambiar el estado.');
      return;
    }

    const nextList = records.map((r) => (r.id === rec.id ? res.record! : r));
    setRecords(nextList);
    saveStage9LocalRecords(instId, nextList);
    void upsertStage9RecordToFirestore(instId, res.record);
    try {
      await fetch(`/api/stage9/records/${encodeURIComponent(rec.id)}/transition`, {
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
      // local/firestore synced
    }
    notify('ok', `Registro actualizado a estado "${nextStatus}".`);
  };

  const handleLockRecord = async (rec: Stage9Record) => {
    const localRes = closeAndLockStage9RecordPure({
      record: rec,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02Code: viewerAx02Code,
    });
    if (!localRes.ok || !localRes.record) {
      notify('error', localRes.error || 'No autorizado para cerrar y bloquear.');
      return;
    }

    const srvRes = await lockStage9RecordOnServer({
      recordId: rec.id,
      institutionId: instId,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
    });
    if (!srvRes.ok) {
      notify('error', srvRes.error || 'Error bloqueando en servidor.');
      return;
    }

    const lockedRec = srvRes.record || localRes.record;
    const nextList = records.map((r) => (r.id === rec.id ? lockedRec : r));
    setRecords(nextList);
    saveStage9LocalRecords(instId, nextList);
    void upsertStage9RecordToFirestore(instId, lockedRec);
    logAudit('Cierre y Bloqueo PT', 'gimnasio', rec.id);
    notify('ok', 'Registro cerrado e inmovilizado (solo enmiendas aditivas).');
  };

  const handleSubmitAmendment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amendmentModalRec) return;
    const localRes = appendStage9CorrectionPure({
      record: amendmentModalRec,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02Code: viewerAx02Code,
      reason: amendmentReason,
      correctionText: amendmentText,
    });
    if (!localRes.ok || !localRes.record) {
      notify('error', localRes.error || 'No se pudo registrar la enmienda.');
      return;
    }

    const srvRes = await appendStage9CorrectionOnServer({
      recordId: amendmentModalRec.id,
      institutionId: instId,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
      reason: amendmentReason,
      correctionText: amendmentText,
    });
    if (!srvRes.ok) {
      notify('error', srvRes.error || 'Error guardando enmienda en servidor.');
      return;
    }

    const updatedRec = srvRes.record || localRes.record;
    const nextList = records.map((r) => (r.id === amendmentModalRec.id ? updatedRec : r));
    setRecords(nextList);
    saveStage9LocalRecords(instId, nextList);
    void upsertStage9RecordToFirestore(instId, updatedRec);
    setAmendmentModalRec(null);
    setAmendmentReason('');
    setAmendmentText('');
    notify('ok', 'Enmienda aditiva incorporada.');
  };

  const handleDeleteRecord = async (rec: Stage9Record) => {
    if (rec.isLocked) {
      notify('error', 'No se puede eliminar un registro cerrado y bloqueado.');
      return;
    }
    const decision = evaluateStage9AccessPure(rec, {
      uid: viewerUid,
      institutionId: instId,
      role: effectiveRole,
      ax02Code: viewerAx02Code,
    });
    if (decision.readOnly) {
      notify('error', 'Sin permisos de escritura para eliminar este registro.');
      return;
    }
    const nextList = records.filter((r) => r.id !== rec.id);
    setRecords(nextList);
    saveStage9LocalRecords(instId, nextList);
    void deleteStage9RecordFromFirestore(instId, rec.id);
    try {
      await fetch(`/api/stage9/records/${encodeURIComponent(rec.id)}?institutionId=${encodeURIComponent(instId)}`, {
        method: 'DELETE',
      });
    } catch {
      // ignore offline
    }
    notify('ok', 'Registro eliminado.');
  };

  const handlePreviewBatch = () => {
    try {
      const parsed = JSON.parse(batchJsonText) as Array<Record<string, unknown>>;
      if (!Array.isArray(parsed)) {
        notify('error', 'El lote debe ser un arreglo JSON válido.');
        return;
      }
      const rows: Stage9BatchRowInput[] = parsed.map((obj, idx) => ({
        title: String(Object.values(obj)[0] || `Fila ${idx + 1}`),
        sedeName,
        disciplineOrService,
        responsibleName,
        clientName: selectedClientName,
        payload: obj,
      }));
      const preview = buildStage9BatchPreviewPure({
        ax09Code: selectedCap.code,
        actorRole: effectiveRole,
        actorAx02Code: viewerAx02Code,
        rows,
      });
      setBatchPreview(preview);
    } catch {
      notify('error', 'JSON de lote inválido. Verifique comillas y llaves.');
    }
  };

  const handleConfirmBatch = async () => {
    if (!batchPreview || batchPreview.validRows.length === 0) return;
    const rows: Stage9BatchRowInput[] = batchPreview.validRows.map((v) => ({
      title: v.title,
      sedeName,
      disciplineOrService,
      responsibleName,
      clientName: selectedClientName,
      payload: v.payload,
    }));
    const res = await executeStage9BulkServer({
      institutionId: instId,
      ax09Code: selectedCap.code,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
      idempotencyKey: batchIdempotencyKey,
      rows,
    });
    if (!res.ok) {
      notify('error', res.errors.map((e) => `Fila ${e.rowNumber}: ${e.error}`).join(' | '));
      return;
    }
    if (res.skippedDuplicate) {
      notify('ok', 'Lote idempotente ya procesado previamente; se evitaron duplicados.');
      setBatchModalOpen(false);
      return;
    }
    const merged = [...res.records, ...records];
    setRecords(merged);
    saveStage9LocalRecords(instId, merged);
    res.records.forEach((r) => void upsertStage9RecordToFirestore(instId, r));
    setBatchModalOpen(false);
    setBatchPreview(null);
    setBatchIdempotencyKey(`ax09_batch_${Date.now()}`);
    notify('ok', `Lote ejecutado: ${res.createdCount} creado(s), ${res.errorCount} error(es).`);
  };

  const handlePushGeneratedRoutine = () => {
    if (!isTrainerOrStaff) {
      notify('error', 'Solo Entrenador o Dirección puede asignar rutinas al padrón de sala.');
      return;
    }
    const dayExercises = generatedProgram.blocks.flatMap((b) =>
      b.exercises.map((ex) => `${b.dayLabel.split('·')[0].trim()}: ${ex.name} (${ex.sets}x${ex.reps})`)
    );
    const updated = pushRoutineToGymMember({
      institutionId: instId,
      memberIdOrName: pushMemberTarget,
      routineTitle: generatedProgram.programTitle,
      routineExercises: dayExercises.slice(0, 8),
      goal: progInput.goal,
    });
    if (!updated) {
      notify('error', `No se encontró la ficha del socio "${pushMemberTarget}" en el padrón del gimnasio.`);
      return;
    }
    logAudit('Asignación Rutina PT', 'gimnasio', `${updated.name} -> ${generatedProgram.programTitle}`);
    notify('ok', `Rutina "${generatedProgram.programTitle}" asignada en el padrón a ${updated.name}.`);
  };

  const handleQuickReferralToHealth = async () => {
    if (!isTrainerOrStaff && !isHealth) {
      notify('error', 'Solo el equipo entrenador o de Salud puede registrar derivaciones.');
      return;
    }
    const cap80 = getStage9Capability('AX-09-080')!;
    const nowISO = new Date().toISOString();
    const rec: Stage9Record = {
      id: `ax09_ref_${Date.now()}`,
      institutionId: instId,
      ax09Code: 'AX-09-080',
      categoryId: '9.8',
      sedeName: sedeName || 'Sala Principal',
      disciplineOrService: 'Derivación Salud desde Entrenamiento Personal',
      responsibleName: responsibleName || viewerName,
      clientName: selectedClientName || 'Cliente en Sala',
      status: 'Derivación Enviada',
      privacyTier: cap80.privacyTier,
      protectionLevel: cap80.protectionLevel,
      healthReferralRequired: true,
      healthReferralTarget,
      isLocked: false,
      payload: {
        targetArea: healthReferralTarget,
        nonClinicalReason: `Molestia o fatiga crítica detectada (fatiga ${fatigueInput.perceivedFatigue}/10, descanso ${fatigueInput.sleepHours}h).`,
        trainingPausedUntilClearance: true,
      },
      derivedMetrics: computeStage9DerivedMetricsPure('AX-09-080', { hasRedFlag: true }),
      versionNumber: 1,
      corrections: [],
      accessLogs: [],
      history: [
        {
          id: `ref9_${Date.now()}`,
          atISO: nowISO,
          actorUid: viewerUid,
          actorName: viewerName,
          actorRole: effectiveRole,
          action: 'DERIVACION_SALUD',
          summary: `Derivado a ${healthReferralTarget} con pausa preventiva de cargas intensas.`,
        },
      ],
      createdByUid: viewerUid,
      createdByName: viewerName,
      createdByRole: effectiveRole,
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
    };
    const srv = await saveStage9ServerRecord({
      record: rec,
      actorUid: viewerUid,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
    });
    const finalRec = srv.record || rec;
    const nextList = [finalRec, ...records];
    setRecords(nextList);
    saveStage9LocalRecords(instId, nextList);
    void upsertStage9RecordToFirestore(instId, finalRec);
    logAudit('Derivación Salud PT', 'kinesiologia_rtp', `${rec.clientName} -> ${healthReferralTarget}`);
    notify('ok', `Derivación registrada hacia ${healthReferralTarget} sin prescripción clínica.`);
  };

  return (
    <div className={`space-y-4 ${compactMode ? '' : 'mt-2'}`}>
      {/* Encabezado Ejecutivo Stage 9 */}
      <div className={`p-5 ${surfaceCls}`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono uppercase tracking-wider text-teal-400">
              <Dumbbell className="w-4 h-4" />
              <span>Entrenamiento Personal & Sala</span>
              <span>·</span>
              <span>{activeInstitution.name}</span>
            </div>
            <h2 className="text-lg font-bold tracking-tight">{title}</h2>
            <p className="text-xs text-slate-400">{subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() =>
                exportStage9MinimizedCSV({
                  institutionName: activeInstitution.name,
                  records: visibleRecords,
                  viewerUid,
                  institutionId: instId,
                  viewerRole: effectiveRole,
                  viewerAx02Code: viewerAx02Code,
                })
              }
              className="px-3 py-2 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-3)] hover:border-[var(--sp-border-strong)] flex items-center gap-1.5 font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" />
              <span>CSV Minimizado</span>
            </button>
            <button
              type="button"
              onClick={() =>
                exportStage9MinimizedPDF({
                  institutionName: activeInstitution.name,
                  records: visibleRecords,
                  viewerUid,
                  institutionId: instId,
                  viewerRole: effectiveRole,
                  viewerAx02Code: viewerAx02Code,
                })
              }
              className="px-3 py-2 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface-3)] hover:border-[var(--sp-border-strong)] flex items-center gap-1.5 font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-teal-500" />
              <span>PDF Seguimiento</span>
            </button>
          </div>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
          <div className={`p-3 ${subCardCls}`}>
            <p className="text-[11px] text-[var(--sp-text-muted)]">Clientes & Cartera PT</p>
            <p className="text-lg font-bold font-mono tabular-nums mt-0.5">
              {bridge.gymMembers.length}{' '}
              <span className="text-xs font-normal text-[var(--sp-text-muted)]">fichas activas</span>
            </p>
          </div>
          <div className={`p-3 ${subCardCls}`}>
            <p className="text-[11px] text-[var(--sp-text-muted)]">Adherencia Media PT</p>
            <p className="text-lg font-bold font-mono tabular-nums mt-0.5 text-teal-600 dark:text-teal-400">
              {analytics.avgAdherencePct}%
            </p>
          </div>
          <div className={`p-3 ${subCardCls}`}>
            <p className="text-[11px] text-[var(--sp-text-muted)]">
              Registros ({loadingServer ? '...' : 'sync'})
            </p>
            <p className="text-lg font-bold font-mono tabular-nums mt-0.5 text-emerald-600 dark:text-emerald-400">
              {analytics.totalRecords}{' '}
              <span className="text-xs font-normal text-[var(--sp-text-muted)]">({analytics.lockedCount} cerrados)</span>
            </p>
          </div>
          <div className={`p-3 ${subCardCls}`}>
            <p className="text-[11px] text-[var(--sp-text-muted)]">Derivaciones Salud</p>
            <p className="text-lg font-bold font-mono tabular-nums mt-0.5 text-amber-600 dark:text-amber-400">
              {analytics.referralCount}
            </p>
          </div>
        </div>

        {/* Non-clinical Safety Banner */}
        <div className="mt-3 p-3 rounded-xl border border-teal-500/25 bg-teal-500/5 flex items-start gap-2 text-[11px] text-[var(--sp-text-muted)]">
          <ShieldCheck className="w-4 h-4 text-teal-500 shrink-0 mt-0.5" />
          <span>{STAGE9_NON_CLINICAL_BOUNDARY_NOTICE}</span>
        </div>

        {/* Navigation Tabs */}
        <div className="sp-segmented flex flex-wrap gap-1 mt-4">
          {[
            { id: 'registro', label: 'Ficha PT & Operación', icon: ClipboardCheck },
            { id: 'rutinas_biblioteca', label: 'Rutinas, Sesión 1-a-1 & Sala', icon: Dumbbell },
            { id: 'agenda_remoto', label: 'Agenda, Packs, Fatiga & Salud', icon: CalendarClock },
            { id: 'progreso_desarrollo', label: 'Progreso 1RM, Guías & Equipo', icon: TrendingUp },
            ...(showAuditMatrix
              ? [{ id: 'auditoria', label: 'Catálogo de Funciones', icon: ShieldAlert }]
              : []),
          ].map((tab) => {
            const Icon = tab.icon;
            const active = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id as typeof viewMode)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'text-[var(--sp-text-muted)] hover:text-[var(--sp-text)] hover:bg-[var(--sp-surface-2)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {bannerFeedback && (
        <div
          className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-between ${
            bannerFeedback.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-400'
          }`}
        >
          <span className="flex items-center gap-2">
            {bannerFeedback.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <ShieldAlert className="w-4 h-4" />
            )}
            {bannerFeedback.message}
          </span>
          <button type="button" onClick={() => setBannerFeedback(null)} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 1: FICHA PT & OPERACIÓN AX-09 (FORMULARIO + REGISTROS)            */}
      {/* ===================================================================== */}
      {viewMode === 'registro' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className={`lg:col-span-5 p-4 space-y-3 ${surfaceCls}`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold">Registrar Capacidad Operativa</h3>
              {selectedCap.supportsBatch && canWriteSelected && (
                <button
                  type="button"
                  onClick={() => {
                    setBatchModalOpen(true);
                    setBatchPreview(null);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-teal-500/15 text-teal-400 text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>Carga Masiva</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Área</label>
                <select
                  value={selectedCategoryId}
                  onChange={(e) => {
                    const nextCat = e.target.value as Ax09CategoryId | 'ALL';
                    setSelectedCategoryId(nextCat);
                    const firstMatch = scopedCapabilities.find(
                      (c) => nextCat === 'ALL' || c.categoryId === nextCat
                    );
                    if (firstMatch) setSelectedCapCode(firstMatch.code);
                  }}
                  className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
                >
                  {scopedCategories.length > 1 && <option value="ALL">Todas las áreas habilitadas</option>}
                  {scopedCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Buscar función</label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Ej. 1RM, casa, fatiga..."
                    className={`w-full pl-8 pr-2.5 py-2 rounded-lg border ${inputCls}`}
                  />
                </div>
              </div>
            </div>

            <div className="text-xs">
              <label className="block text-[11px] text-slate-400 mb-1">
                Función ({filteredCapOptions.length})
              </label>
              <select
                value={selectedCap.code}
                onChange={(e) => setSelectedCapCode(e.target.value)}
                className={`w-full px-3 py-2 rounded-lg border font-medium ${inputCls}`}
              >
                {filteredCapOptions.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>

            <div className={`p-3 text-xs space-y-1.5 ${subCardCls}`}>
              <p className="text-slate-300 text-[11px] leading-relaxed">{selectedCap.description}</p>
            </div>

            <form onSubmit={handleSaveRecord} className="space-y-2.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Sede / Modalidad</label>
                  <input
                    type="text"
                    value={sedeName}
                    onChange={(e) => setSedeName(e.target.value)}
                    className={`w-full px-2.5 py-1.5 rounded-lg border ${inputCls}`}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Entrenador / Responsable</label>
                  <input
                    type="text"
                    value={responsibleName}
                    onChange={(e) => setResponsibleName(e.target.value)}
                    className={`w-full px-2.5 py-1.5 rounded-lg border ${inputCls}`}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Cliente / Socio</label>
                  <input
                    type="text"
                    list="stage9-client-list"
                    value={selectedClientName}
                    onChange={(e) => setSelectedClientName(e.target.value)}
                    placeholder="Nombre del cliente"
                    className={`w-full px-2.5 py-1.5 rounded-lg border ${inputCls}`}
                  />
                  <datalist id="stage9-client-list">
                    {bridge.gymMembers.map((m) => (
                      <option key={m.id} value={m.name} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Servicio / Disciplina</label>
                  <input
                    type="text"
                    value={disciplineOrService}
                    onChange={(e) => setDisciplineOrService(e.target.value)}
                    className={`w-full px-2.5 py-1.5 rounded-lg border ${inputCls}`}
                    required
                  />
                </div>
              </div>

              {selectedCap.fields.map((field) => (
                <div key={field.key}>
                  {field.type === 'checkbox' ? (
                    <label className="flex items-center gap-2 py-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(payloadDraft[field.key])}
                        onChange={(e) =>
                          setPayloadDraft((p) => ({ ...p, [field.key]: e.target.checked }))
                        }
                      />
                      <span>
                        {field.label}
                        {field.required ? ' *' : ''}
                      </span>
                    </label>
                  ) : field.type === 'select' ? (
                    <>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        {field.label}
                        {field.required ? ' *' : ''}
                      </label>
                      <select
                        value={String(payloadDraft[field.key] || '')}
                        onChange={(e) =>
                          setPayloadDraft((p) => ({ ...p, [field.key]: e.target.value }))
                        }
                        className={`w-full px-2.5 py-1.5 rounded-lg border ${inputCls}`}
                      >
                        {(field.options || []).map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </>
                  ) : field.type === 'textarea' ? (
                    <>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        {field.label}
                        {field.required ? ' *' : ''}
                      </label>
                      <textarea
                        rows={2}
                        value={String(payloadDraft[field.key] || '')}
                        onChange={(e) =>
                          setPayloadDraft((p) => ({ ...p, [field.key]: e.target.value }))
                        }
                        placeholder={field.placeholder}
                        className={`w-full px-2.5 py-1.5 rounded-lg border ${inputCls}`}
                      />
                    </>
                  ) : (
                    <>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        {field.label}
                        {field.unit ? ` (${field.unit})` : ''}
                        {field.required ? ' *' : ''}
                      </label>
                      <input
                        type={field.type}
                        value={String(payloadDraft[field.key] ?? '')}
                        onChange={(e) =>
                          setPayloadDraft((p) => ({
                            ...p,
                            [field.key]:
                              field.type === 'number' && e.target.value !== ''
                                ? Number(e.target.value)
                                : e.target.value,
                          }))
                        }
                        placeholder={field.placeholder}
                        className={`w-full px-2.5 py-1.5 rounded-lg border ${inputCls}`}
                      />
                    </>
                  )}
                </div>
              ))}

              {/* Minor Consent Guardrail */}
              {(selectedCap.requiresMinorConsentCheck || selectedCap.categoryId === '9.1') && (
                <div className={`p-2.5 space-y-1.5 ${subCardCls}`}>
                  <label className="flex items-center gap-2 cursor-pointer font-medium">
                    <input
                      type="checkbox"
                      checked={isMinorSubject}
                      onChange={(e) => setIsMinorSubject(e.target.checked)}
                    />
                    <span>Cliente menor de edad (exige responsable legal y consentimiento)</span>
                  </label>
                  {isMinorSubject && (
                    <div className="pl-4 space-y-1">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={guardianVerified}
                          onChange={(e) => setGuardianVerified(e.target.checked)}
                        />
                        <span>Responsable legal verificado en padrón</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={guardianConsentVerified}
                          onChange={(e) => setGuardianConsentVerified(e.target.checked)}
                        />
                        <span>Consentimiento firmado por tutor verificado</span>
                      </label>
                    </div>
                  )}
                </div>
              )}

              {/* Optional DNI masked & HTTPS media reference */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">DNI Referencia (se enmascara)</label>
                  <input
                    type="text"
                    value={clientDniInput}
                    onChange={(e) => setClientDniInput(e.target.value)}
                    placeholder="Opcional (ej. 40123456)"
                    className={`w-full px-2.5 py-1.5 rounded-lg border ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Video/Foto Técnica (solo HTTPS)</label>
                  <input
                    type="url"
                    value={photoReferenceUrl}
                    onChange={(e) => setPhotoReferenceUrl(e.target.value)}
                    placeholder="https://..."
                    className={`w-full px-2.5 py-1.5 rounded-lg border ${inputCls}`}
                  />
                </div>
              </div>

              {/* Live Deterministic Evaluation */}
              <div className={`p-2.5 rounded-xl border text-[11px] ${SEVERITY_STYLE[liveDerived.severity]}`}>
                <p className="font-semibold">{liveDerived.summaryLabel}</p>
                <p className="opacity-80 mt-0.5">{liveDerived.disclaimer}</p>
              </div>

              {!canWriteSelected ? (
                <p className="text-[11px] text-amber-400 font-semibold">
                  Solo lectura para el rol actual ({effectiveRole}) en esta función.
                </p>
              ) : (
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 transition-colors text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Guardar y Sincronizar</span>
                </button>
              )}
            </form>
          </div>

          {/* Lista de Registros Stage 9 */}
          <div className={`lg:col-span-7 p-4 space-y-3 ${surfaceCls}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold">Historial y Fichas PT ({visibleRecords.length})</h3>
              <span className="text-[11px] font-mono text-slate-400">
                {isDerivedViewer ? 'Modo Derivado Solo Lectura' : `Rol activo: ${effectiveRole}`}
              </span>
            </div>

            <div className="space-y-2.5 max-h-[680px] overflow-y-auto pr-1">
              {visibleRecords.map((rec) => {
                const capMeta = getStage9Capability(rec.ax09Code);
                const decision = evaluateStage9AccessPure(rec, {
                  uid: viewerUid,
                  institutionId: instId,
                  role: effectiveRole,
                  ax02Code: viewerAx02Code,
                });
                return (
                  <div key={rec.id} className={`p-3.5 space-y-2 text-xs ${subCardCls}`}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold">{capMeta?.title || rec.disciplineOrService}</span>
                          {rec.isLocked && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-mono text-amber-400">
                              <Lock className="w-3 h-3" /> Cerrado
                            </span>
                          )}
                          {rec.healthReferralRequired && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-mono text-rose-400">
                              <HeartHandshake className="w-3 h-3" /> Derivación Salud
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400">
                          {rec.clientName ? `${rec.clientName} · ` : ''}
                          {rec.sedeName} · {rec.responsibleName} · {rec.updatedAtISO.slice(0, 10)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded bg-teal-500/15 text-teal-400 font-mono text-[10px] font-semibold">
                          {rec.status}
                        </span>
                        <button
                          type="button"
                          onClick={() => setHistoryModalRec(rec)}
                          className="p-1.5 rounded-lg border border-[var(--sp-border)] text-[var(--sp-text-muted)] hover:text-[var(--sp-text)] cursor-pointer"
                          title="Ver historial y trazabilidad"
                        >
                          <History className="w-3.5 h-3.5" />
                        </button>
                        {!rec.isLocked && capMeta?.lockable && !decision.readOnly && (
                          <button
                            type="button"
                            onClick={() => void handleLockRecord(rec)}
                            className="p-1.5 rounded-lg border border-amber-500/30 text-amber-400 hover:bg-amber-500/10 cursor-pointer"
                            title="Cerrar y bloquear registro"
                          >
                            <Lock className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {rec.isLocked && !isDerivedViewer && (isLeader || isTrainerOrStaff) && (
                          <button
                            type="button"
                            onClick={() => setAmendmentModalRec(rec)}
                            className="px-2 py-1 rounded-lg border border-amber-500/30 text-amber-400 text-[10px] font-semibold cursor-pointer"
                          >
                            + Enmienda
                          </button>
                        )}
                        {!rec.isLocked && !decision.readOnly && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteRecord(rec)}
                            className="p-1.5 rounded-lg border border-rose-500/25 text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                            title="Eliminar"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {rec.derivedMetrics && (
                      <div
                        className={`px-2.5 py-1.5 rounded-lg border text-[11px] ${
                          SEVERITY_STYLE[rec.derivedMetrics.severity]
                        }`}
                      >
                        {rec.derivedMetrics.summaryLabel}
                      </div>
                    )}

                    {!rec.isLocked && !decision.readOnly && capMeta && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {capMeta.workflowStates.map((st) => (
                          <button
                            key={st}
                            type="button"
                            disabled={st === rec.status}
                            onClick={() => void handleTransitionStatus(rec, st)}
                            className={`px-2 py-0.5 rounded text-[10px] font-medium cursor-pointer ${
                              st === rec.status
                                ? 'bg-teal-600 text-white cursor-default'
                                : 'border border-[var(--sp-border)] text-[var(--sp-text-muted)] hover:text-[var(--sp-text)]'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    )}

                    {rec.corrections.length > 0 && (
                      <div className="pt-1 border-t border-white/[0.06] text-[11px] text-amber-300 space-y-0.5">
                        {rec.corrections.map((c) => (
                          <p key={c.id}>
                            Enmienda ({c.actorName}): {c.reason} — {c.correctionText}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: RUTINAS PERSONALIZADAS, SESIÓN 1-A-1 & BIBLIOTECA DE SALA      */}
      {/* ===================================================================== */}
      {viewMode === 'rutinas_biblioteca' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Creador Determinístico de Rutina + Push a Socio de Gimnasio (AX-09-011..014) */}
          <div className={`p-4 space-y-3 ${surfaceCls}`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-teal-400" />
                <span>Generador Determinístico de Rutinas</span>
              </h3>
              <span className="font-mono text-[10px] text-slate-400">Sin APIs de IA</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Objetivo</label>
                <select
                  value={progInput.goal}
                  onChange={(e) => setProgInput((p) => ({ ...p, goal: e.target.value }))}
                  className={`w-full px-2 py-1.5 rounded-lg border ${inputCls}`}
                >
                  {['Fuerza Base', 'Hipertrofia', 'Salud y Movilidad', 'Reacondicionamiento'].map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Nivel</label>
                <select
                  value={progInput.level}
                  onChange={(e) =>
                    setProgInput((p) => ({
                      ...p,
                      level: e.target.value as 'Principiante' | 'Intermedio' | 'Avanzado',
                    }))
                  }
                  className={`w-full px-2 py-1.5 rounded-lg border ${inputCls}`}
                >
                  {['Principiante', 'Intermedio', 'Avanzado'].map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Entorno</label>
                <select
                  value={progInput.environment}
                  onChange={(e) =>
                    setProgInput((p) => ({
                      ...p,
                      environment: e.target.value as
                        | 'Gimnasio Sala'
                        | 'Casa / Poco Equipamiento'
                        | 'Híbrido',
                    }))
                  }
                  className={`w-full px-2 py-1.5 rounded-lg border ${inputCls}`}
                >
                  {['Gimnasio Sala', 'Casa / Poco Equipamiento', 'Híbrido'].map((env) => (
                    <option key={env} value={env}>
                      {env}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Días/Semana</label>
                <input
                  type="number"
                  min={2}
                  max={5}
                  value={progInput.daysPerWeek}
                  onChange={(e) => setProgInput((p) => ({ ...p, daysPerWeek: Number(e.target.value) }))}
                  className={`w-full px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Semanas</label>
                <input
                  type="number"
                  min={4}
                  max={12}
                  value={progInput.durationWeeks}
                  onChange={(e) => setProgInput((p) => ({ ...p, durationWeeks: Number(e.target.value) }))}
                  className={`w-full px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                />
              </div>
              <label className="flex items-center gap-1.5 pt-4 cursor-pointer text-[11px]">
                <input
                  type="checkbox"
                  checked={progInput.avoidLowImpact}
                  onChange={(e) => setProgInput((p) => ({ ...p, avoidLowImpact: e.target.checked }))}
                />
                <span>Bajo impacto</span>
              </label>
            </div>

            <div className={`p-3 space-y-2 text-xs ${subCardCls}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold text-teal-400">{generatedProgram.programTitle}</p>
                <span className="font-mono text-[10px] text-slate-400">
                  RPE {generatedProgram.targetRpeRange} · {generatedProgram.durationWeeks} sem
                </span>
              </div>
              <p className="text-[11px] text-slate-400">{generatedProgram.progressionRule}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto">
                {generatedProgram.blocks.map((blk) => (
                  <div key={blk.dayLabel} className="p-2 rounded-lg border border-white/[0.06] bg-white/[0.02]">
                    <p className="font-semibold text-[11px] text-sky-400">{blk.dayLabel}</p>
                    <ul className="mt-1 space-y-0.5 text-[10px] text-slate-300">
                      {blk.exercises.map((ex) => (
                        <li key={ex.name} className="truncate">
                          • {ex.name} ({ex.sets}x{ex.reps} · RPE {ex.targetRpe})
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/[0.06]">
                <select
                  value={pushMemberTarget}
                  onChange={(e) => setPushMemberTarget(e.target.value)}
                  className={`flex-1 min-w-[160px] px-2.5 py-1.5 rounded-lg border text-xs ${inputCls}`}
                >
                  {bridge.gymMembers.map((m) => (
                    <option key={m.id} value={m.name}>
                      {m.name} ({m.plan})
                    </option>
                  ))}
                </select>
                {isTrainerOrStaff && (
                  <button
                    type="button"
                    onClick={handlePushGeneratedRoutine}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Asignar a Socio</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Comparativa Plan vs Real (AX-09-022 / 030) + Alternativas Máquina Ocupada (AX-09-037) */}
          <div className={`p-4 space-y-3 ${surfaceCls}`}>
            <h3 className="text-sm font-bold flex items-center gap-1.5">
              <Calculator className="w-4 h-4 text-amber-400" />
              <span>Comparador Plan vs Real & Sustitución en Sala</span>
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Series Plan</label>
                <input
                  type="number"
                  value={sessionInput.plannedSets}
                  onChange={(e) => setSessionInput((p) => ({ ...p, plannedSets: Number(e.target.value) }))}
                  className={`w-full px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Series Reales</label>
                <input
                  type="number"
                  value={sessionInput.completedSets}
                  onChange={(e) => setSessionInput((p) => ({ ...p, completedSets: Number(e.target.value) }))}
                  className={`w-full px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Carga Plan (kg)</label>
                <input
                  type="number"
                  value={sessionInput.plannedLoadKg}
                  onChange={(e) => setSessionInput((p) => ({ ...p, plannedLoadKg: Number(e.target.value) }))}
                  className={`w-full px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Carga Real (kg)</label>
                <input
                  type="number"
                  value={sessionInput.actualLoadKg}
                  onChange={(e) => setSessionInput((p) => ({ ...p, actualLoadKg: Number(e.target.value) }))}
                  className={`w-full px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                />
              </div>
            </div>

            <div
              className={`p-2.5 rounded-xl border text-xs ${
                sessionCompare.seriesAdherencePct < 75 ? SEVERITY_STYLE.warning : SEVERITY_STYLE.ok
              }`}
            >
              <p className="font-semibold font-mono tabular-nums">{sessionCompare.summary}</p>
            </div>

            {/* Buscador de Alternativas ante Máquina Ocupada */}
            <div className="pt-2 border-t border-white/[0.06] space-y-2 text-xs">
              <p className="font-semibold text-teal-400">Alternativas ante Máquina Ocupada o Limitación</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select
                  value={altSearch.movementPattern}
                  onChange={(e) => setAltSearch((p) => ({ ...p, movementPattern: e.target.value }))}
                  className={`px-2 py-1.5 rounded-lg border ${inputCls}`}
                >
                  {STAGE9_MOVEMENT_PATTERNS.map((pat) => (
                    <option key={pat} value={pat}>
                      {pat}
                    </option>
                  ))}
                </select>
                <select
                  value={altSearch.availableEquipment}
                  onChange={(e) => setAltSearch((p) => ({ ...p, availableEquipment: e.target.value }))}
                  className={`px-2 py-1.5 rounded-lg border ${inputCls}`}
                >
                  {['Todos', 'Máquina', 'Peso Libre', 'Bandas', 'Peso Corporal'].map((eq) => (
                    <option key={eq} value={eq}>
                      {eq}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={altSearch.catalogQuery}
                  onChange={(e) => setAltSearch((p) => ({ ...p, catalogQuery: e.target.value }))}
                  placeholder="Filtrar biblioteca..."
                  className={`px-2 py-1.5 rounded-lg border ${inputCls}`}
                />
              </div>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {alternativeExercises.map((alt) => (
                  <div key={alt.name} className={`p-2 flex flex-wrap justify-between gap-2 ${subCardCls}`}>
                    <div>
                      <p className="font-semibold">
                        {alt.name} <span className="text-[10px] text-teal-400">({alt.equipmentType})</span>
                      </p>
                      <p className="text-[10px] text-slate-400">{alt.setupCue}</p>
                    </div>
                    <span className="text-[10px] font-mono text-amber-400">{alt.level}</span>
                  </div>
                ))}
              </div>
              <p className="text-[10px] text-slate-500">
                Biblioteca activa: {catalogExercisesFiltered.length} ejercicios de sala · {bridge.smartMachines.length} máquinas Smart QR vinculadas · {STAGE9_PROGRAM_TEMPLATES.length} plantillas base.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: AGENDA PT, PACKS, FATIGA & DERIVACIONES DE SALUD               */}
      {/* ===================================================================== */}
      {viewMode === 'agenda_remoto' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Control de Paquetes PT & Cancelación (AX-09-054 / 059) */}
          <div className={`p-4 space-y-3 ${surfaceCls}`}>
            <h3 className="text-sm font-bold flex items-center gap-1.5">
              <CalendarClock className="w-4 h-4 text-teal-400" />
              <span>Control de Paquetes PT, Cancelación & Cartera</span>
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Sesiones Pack</label>
                <input
                  type="number"
                  min={1}
                  value={packInput.totalSessions}
                  onChange={(e) => setPackInput((p) => ({ ...p, totalSessions: Number(e.target.value) }))}
                  className={`w-full px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Consumidas</label>
                <input
                  type="number"
                  min={0}
                  value={packInput.consumedSessions}
                  onChange={(e) => setPackInput((p) => ({ ...p, consumedSessions: Number(e.target.value) }))}
                  className={`w-full px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Cancel. Tardías</label>
                <input
                  type="number"
                  min={0}
                  value={packInput.lateCancelsCount}
                  onChange={(e) => setPackInput((p) => ({ ...p, lateCancelsCount: Number(e.target.value) }))}
                  className={`w-full px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Aviso (hs)</label>
                <input
                  type="number"
                  min={0}
                  value={packInput.noticeHours}
                  onChange={(e) => setPackInput((p) => ({ ...p, noticeHours: Number(e.target.value) }))}
                  className={`w-full px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                />
              </div>
            </div>

            <div className={`p-3 rounded-xl border text-xs ${packageEval.isLowBalance ? SEVERITY_STYLE.warning : SEVERITY_STYLE.ok}`}>
              <p className="font-bold font-mono tabular-nums">
                Saldo: {packageEval.remainingSessions} sesión(es) restantes · Consumo {packageEval.completionPct}%
              </p>
              <p className="text-[11px] mt-0.5">Política de reprogramación: {packageEval.cancelPolicyResult}</p>
            </div>

            <div className="space-y-1.5 max-h-48 overflow-y-auto text-xs">
              <p className="font-semibold text-slate-300">Turnos / Agenda Conectada ({bridge.bookingSlots.length})</p>
              {bridge.bookingSlots.slice(0, 5).map((slot) => {
                const booked = slot.attendees.filter(
                  (a) => a.status === 'Confirmado' || a.status === 'Check-in OK' || a.status === 'No Show'
                ).length;
                return (
                  <div key={slot.id} className={`p-2 flex items-center justify-between ${subCardCls}`}>
                    <div>
                      <p className="font-semibold">{slot.activityTitle} · {slot.facilityName}</p>
                      <p className="text-[10px] text-slate-400">
                        {slot.dateISO} {slot.startTime} · {slot.coachName || 'Staff Sala'}
                      </p>
                    </div>
                    <span className="font-mono text-[10px] text-teal-400 tabular-nums">
                      {booked}/{slot.capacity} cupos
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Ajuste por Fatiga + Poblaciones Específicas + Derivación a Salud (AX-09-077 / 080) */}
          <div className={`p-4 space-y-3 ${surfaceCls}`}>
            <h3 className="text-sm font-bold flex items-center gap-1.5">
              <HeartHandshake className="w-4 h-4 text-rose-400" />
              <span>Ajuste por Fatiga / Descanso & Derivación a Salud</span>
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Sueño (hs)</label>
                <input
                  type="number"
                  step={0.5}
                  value={fatigueInput.sleepHours}
                  onChange={(e) => setFatigueInput((p) => ({ ...p, sleepHours: Number(e.target.value) }))}
                  className={`w-full px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Fatiga (1-10)</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={fatigueInput.perceivedFatigue}
                  onChange={(e) =>
                    setFatigueInput((p) => ({ ...p, perceivedFatigue: Number(e.target.value) }))
                  }
                  className={`w-full px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Series Plan</label>
                <input
                  type="number"
                  min={4}
                  value={fatigueInput.plannedVolumeSets}
                  onChange={(e) =>
                    setFatigueInput((p) => ({ ...p, plannedVolumeSets: Number(e.target.value) }))
                  }
                  className={`w-full px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                />
              </div>
              <label className="flex items-center gap-1.5 pt-4 cursor-pointer text-[11px]">
                <input
                  type="checkbox"
                  checked={fatigueInput.reportedDiscomfort}
                  onChange={(e) =>
                    setFatigueInput((p) => ({ ...p, reportedDiscomfort: e.target.checked }))
                  }
                />
                <span>Molestia física</span>
              </label>
            </div>

            <div
              className={`p-3 rounded-xl border text-xs space-y-1 ${
                fatigueAdjustment.requiresHealthReferral
                  ? SEVERITY_STYLE.alert
                  : fatigueAdjustment.volumeMultiplier < 1
                  ? SEVERITY_STYLE.warning
                  : SEVERITY_STYLE.ok
              }`}
            >
              <p className="font-bold">
                {fatigueAdjustment.actionMode} · Máx {fatigueAdjustment.adjustedSets} series (RPE {'<='}{' '}
                {fatigueAdjustment.maxRecommendedRpe})
              </p>
              <p className="text-[11px]">{fatigueAdjustment.recommendation}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={healthReferralTarget}
                onChange={(e) => setHealthReferralTarget(e.target.value)}
                className={`flex-1 min-w-[180px] px-2.5 py-1.5 rounded-lg border ${inputCls}`}
              >
                {['Fisioterapia / Kinesiología', 'Nutrición Deportiva', 'Evaluación Médica'].map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              {(isTrainerOrStaff || isHealth) && (
                <button
                  type="button"
                  onClick={() => void handleQuickReferralToHealth()}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <HeartHandshake className="w-3.5 h-3.5" />
                  <span>Derivar a Salud</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] pt-1">
              {STAGE9_SPECIAL_POPULATIONS_GUIDES.map((sp) => (
                <div key={sp.id} className={`p-2 ${subCardCls}`}>
                  <p className="font-semibold text-amber-400">
                    {sp.population} (RPE {'<='} {sp.maxRecommendedRpe})
                  </p>
                  <p className="text-slate-400 mt-0.5">{sp.recommendedCue}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: PROGRESO 1RM, EDUCACIÓN CLIENTE & COMPETENCIAS PT (9.5/9.9/9.10)*/}
      {/* ===================================================================== */}
      {viewMode === 'progreso_desarrollo' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Progreso 1RM Epley & Adherencia (AX-09-041 / 043 / 044) */}
          <div className={`p-4 space-y-3 ${surfaceCls}`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                <span>Calculadora 1RM (Epley), PRs y Evolución</span>
              </h3>
              <span className="font-mono text-xs text-emerald-400 tabular-nums">
                {prSummary.estimated1RmKg} kg {prSummary.isNewPr ? '★ PR' : ''}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="col-span-2">
                <label className="block text-[10px] text-slate-400 mb-1">Ejercicio Base</label>
                <input
                  type="text"
                  value={rmInput.exerciseName}
                  onChange={(e) => setRmInput((p) => ({ ...p, exerciseName: e.target.value }))}
                  className={`w-full px-2 py-1.5 rounded-lg border ${inputCls}`}
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Carga (kg)</label>
                <input
                  type="number"
                  value={rmInput.loadKg}
                  onChange={(e) => setRmInput((p) => ({ ...p, loadKg: Number(e.target.value) }))}
                  className={`w-full px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Reps</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={rmInput.reps}
                  onChange={(e) => setRmInput((p) => ({ ...p, reps: Number(e.target.value) }))}
                  className={`w-full px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                />
              </div>
            </div>

            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={progressionChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1e293b' : '#e2e8f0'} />
                  <XAxis dataKey="ciclo" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <Tooltip />
                  <Bar dataKey="e1rm" name="1RM Est. (kg)" fill="#2B8499" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className={`p-2.5 text-xs flex flex-wrap justify-between gap-2 ${subCardCls}`}>
              <span>
                Delta Ciclo: <strong className="text-teal-400 font-mono">{prSummary.cycleDeltaPct >= 0 ? '+' : ''}{prSummary.cycleDeltaPct}%</strong>
              </span>
              <span>
                Adherencia Semanal: <strong className="text-emerald-400 font-mono">{prSummary.weeklyAdherencePct}%</strong>
              </span>
            </div>
            <p className="text-[10px] text-slate-500">{STAGE9_LOCAL_ANALYTICS_NOTICE}</p>
          </div>

          {/* Educación Cliente (9.9) & Competencias Entrenador (9.10) */}
          <div className={`p-4 space-y-3 ${surfaceCls}`}>
            <h3 className="text-sm font-bold flex items-center gap-1.5">
              <Award className="w-4 h-4 text-sky-400" />
              <span>Educación del Cliente & Competencias del Entrenador</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {STAGE9_EDU_PILLARS.slice(0, 4).map((pil) => (
                <div key={pil.id} className={`p-2.5 ${subCardCls}`}>
                  <p className="font-semibold text-teal-400 flex items-center gap-1">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>{pil.title}</span>
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">{pil.actionableTip}</p>
                </div>
              ))}
            </div>

            {!isDerivedViewer && (
              <div className="pt-2 border-t border-white/[0.06] space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <p className="font-semibold flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-sky-400" />
                    <span>Matriz de Competencias PT</span>
                  </p>
                  <span className="font-mono font-bold text-sky-400 tabular-nums">
                    {coachCompSummary.competencyAvg}/5 · {coachCompSummary.tierLabel}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {(
                    [
                      ['techniqueScore', 'Técnica'],
                      ['programmingScore', 'Program.'],
                      ['communicationScore', 'Comunic.'],
                      ['safetyScore', 'Seguridad'],
                      ['avgCsat', 'CSAT'],
                    ] as const
                  ).map(([k, lbl]) => (
                    <div key={k}>
                      <label className="block text-[10px] text-slate-400 mb-1">{lbl}</label>
                      <input
                        type="number"
                        step={0.1}
                        min={1}
                        max={5}
                        value={coachCompInput[k]}
                        onChange={(e) =>
                          setCoachCompInput((p) => ({ ...p, [k]: Number(e.target.value) }))
                        }
                        className={`w-full px-2 py-1 rounded border font-mono ${inputCls}`}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 5: CATÁLOGO DE FUNCIONES                                          */}
      {/* ===================================================================== */}
      {viewMode === 'auditoria' && showAuditMatrix && (
        <div className={`p-4 space-y-3 ${surfaceCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold">Catálogo de Funciones de Entrenamiento Personal</h3>
              <p className="text-xs text-slate-400">
                Funciones operativas disponibles ({scopedCapabilities.length}).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <input
                type="text"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Filtrar funciones..."
                className={`px-2.5 py-1 rounded-lg border text-xs ${inputCls}`}
              />
            </div>
          </div>

          <div className="max-h-[480px] overflow-y-auto space-y-1.5 pr-1 text-xs">
            {scopedCapabilities.filter((c) => {
              const q = auditSearch.trim().toLowerCase();
              if (!q) return true;
              return (
                c.title.toLowerCase().includes(q) ||
                c.description.toLowerCase().includes(q) ||
                c.hostModuleId.toLowerCase().includes(q)
              );
            }).map((capItem) => {
              const hasRecords = visibleRecords.some((r) => r.ax09Code === capItem.code);
              return (
                <div
                  key={capItem.code}
                  className={`p-2.5 flex flex-wrap items-center justify-between gap-2 ${subCardCls}`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{capItem.title}</span>
                      <span className="text-[10px] text-slate-500 font-mono">→ {capItem.hostModuleId}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 truncate">{capItem.description}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCapCode(capItem.code);
                        setViewMode('registro');
                      }}
                      className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 text-[10px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {hasRecords ? 'Con registros (Abrir)' : 'Abrir'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MODAL: ENMIENDA ADITIVA */}
      {amendmentModalRec && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setAmendmentModalRec(null)}
        >
          <form
            onSubmit={handleSubmitAmendment}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md p-5 space-y-3 text-xs ${surfaceCls}`}
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm">Enmienda Aditiva</h4>
              <button type="button" onClick={() => setAmendmentModalRec(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={amendmentReason}
              onChange={(e) => setAmendmentReason(e.target.value)}
              placeholder="Motivo formal de la enmienda"
              className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
              required
            />
            <textarea
              rows={3}
              value={amendmentText}
              onChange={(e) => setAmendmentText(e.target.value)}
              placeholder="Detalle aditivo (sin diagnósticos médicos; el registro original permanece inmutable)"
              className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
              required
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAmendmentModalRec(null)}
                className="px-3 py-1.5 rounded-lg border border-[var(--sp-border)] hover:bg-[var(--sp-surface-3)] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold cursor-pointer"
              >
                Registrar Enmienda
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: HISTORIAL */}
      {historyModalRec && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setHistoryModalRec(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-lg p-5 space-y-3 text-xs ${surfaceCls}`}
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm">Historial de Cambios</h4>
              <button type="button" onClick={() => setHistoryModalRec(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto space-y-2">
              {historyModalRec.history.map((h) => (
                <div key={h.id} className={`p-2.5 ${subCardCls}`}>
                  <div className="flex justify-between font-semibold">
                    <span>
                      {h.action} · {h.actorName} ({h.actorRole})
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">{h.atISO.slice(0, 16)}</span>
                  </div>
                  <p className="text-slate-400 mt-0.5">{h.summary}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CARGA MASIVA CON DRY-RUN PREVIEW E IDEMPOTENCIA */}
      {batchModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setBatchModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-2xl p-5 space-y-3 text-xs ${surfaceCls}`}
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm">
                Carga Masiva — {selectedCap.title} (Vista Previa + Idempotencia)
              </h4>
              <button type="button" onClick={() => setBatchModalOpen(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-slate-400">
              Clave idempotente: <span className="font-mono text-teal-400">{batchIdempotencyKey}</span>
            </p>
            <textarea
              rows={5}
              value={batchJsonText}
              onChange={(e) => setBatchJsonText(e.target.value)}
              placeholder={`[{"${selectedCap.fields[0]?.key || 'title'}": "Ejemplo"}]`}
              className={`w-full px-3 py-2 rounded-lg border font-mono ${inputCls}`}
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePreviewBatch}
                className="px-3.5 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-semibold cursor-pointer"
              >
                Vista Previa (Dry-Run)
              </button>
              {batchPreview && batchPreview.validCount > 0 && (
                <button
                  type="button"
                  onClick={() => void handleConfirmBatch()}
                  className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-semibold cursor-pointer"
                >
                  Confirmar Lote ({batchPreview.validCount} válidas)
                </button>
              )}
            </div>
            {batchPreview && (
              <div className={`p-3 space-y-1.5 max-h-44 overflow-y-auto ${subCardCls}`}>
                <p className="font-semibold">
                  Total: {batchPreview.totalRows} · Válidas:{' '}
                  <span className="text-emerald-400">{batchPreview.validCount}</span> · Inválidas:{' '}
                  <span className="text-rose-400">{batchPreview.invalidCount}</span>
                </p>
                {batchPreview.invalidRows.map((inv) => (
                  <p key={inv.rowNumber} className="text-rose-400 text-[11px]">
                    Fila {inv.rowNumber} ({inv.title}): {inv.errors.join(', ')}
                  </p>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Stage9CapabilityWorkbench;
