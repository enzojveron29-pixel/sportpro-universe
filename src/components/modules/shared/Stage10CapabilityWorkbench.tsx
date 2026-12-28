import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  Bike,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Dumbbell,
  FileSpreadsheet,
  Flame,
  History,
  LayoutGrid,
  Lock,
  Music,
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
  ATHLONIX_STAGE10_CAPABILITIES,
  ATHLONIX_STAGE10_CATEGORIES,
  Ax10CapabilityProfile,
  Ax10CategoryId,
  STAGE10_CYCLING_PROFILES,
  STAGE10_DANCE_FORMATS,
  STAGE10_LOCAL_ANALYTICS_NOTICE,
  STAGE10_NON_CLINICAL_BOUNDARY_NOTICE,
  STAGE10_STUDIO_LAYOUT_STANDARDS,
  getStage10Capability,
} from '../../../data/athlonixStage10Catalog';
import {
  appendStage10CorrectionOnServer,
  appendStage10CorrectionPure,
  buildDanceChoreoSegmentsPure,
  buildIndoorCyclingProfilePure,
  buildPilatesAndYogaSequencePure,
  buildStage10BatchPreviewPure,
  canSyncStage10ToFirestore,
  canWriteStage10RecordPure,
  closeAndLockStage10RecordPure,
  computeStage10AnalyticsPure,
  computeStage10DerivedMetricsPure,
  deleteStage10RecordFromFirestore,
  deleteStage10RecordOnServer,
  designFunctionalCircuitAndRotationPure,
  evaluateStage10AccessPure,
  evaluateStudioClassProfitabilityAndRetentionPure,
  evaluateStudioRoomCapacityAndLayoutPure,
  executeStage10BulkServer,
  exportStage10MinimizedCSV,
  exportStage10MinimizedPDF,
  exportWorkshopCertificatePDF,
  fetchStage10ServerRecords,
  findSubstituteAndWaitlistAlternativesPure,
  isDerivedViewerStage10Pure,
  isInstructorOrStaffStage10Pure,
  isLeadershipStage10Pure,
  loadStage10LocalRecords,
  loadStudioOperationalBridge,
  lockStage10RecordOnServer,
  maskDniStage10Pure,
  publishStudioClassToBookings,
  sanitizeStage10RecordForViewerPure,
  saveStage10LocalRecords,
  saveStage10ServerRecord,
  subscribeStage10RecordsFromFirestore,
  transitionStage10RecordOnServer,
  transitionStage10WorkflowPure,
  upsertStage10RecordToFirestore,
  validateStage10DraftPure,
  type Stage10BatchPreviewResult,
  type Stage10BatchRowInput,
  type Stage10OperationalBridgeSnapshot,
  type Stage10Record,
} from '../../../lib/athlonixStage10Service';

export interface Stage10CapabilityWorkbenchProps {
  defaultCategoryIds?: Ax10CategoryId[];
  lockedCapabilityCodes?: string[];
  showAuditMatrix?: boolean;
  compactMode?: boolean;
  title?: string;
  subtitle?: string;
}

type WorkbenchTabId =
  | 'registro'
  | 'pilates_yoga_ciclismo'
  | 'funcional_ritmos_salas'
  | 'instructores_estudio'
  | 'auditoria';

const SEVERITY_STYLE: Record<'ok' | 'warning' | 'alert', string> = {
  ok: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-400',
  warning: 'border-amber-500/35 bg-amber-500/10 text-amber-400',
  alert: 'border-rose-500/40 bg-rose-500/10 text-rose-400',
};

export const Stage10CapabilityWorkbench: React.FC<Stage10CapabilityWorkbenchProps> = ({
  defaultCategoryIds,
  lockedCapabilityCodes,
  showAuditMatrix = true,
  compactMode = false,
  title = 'Pilates, Yoga, Ciclismo Indoor, Funcional, Ritmos y Gestión de Estudios',
  subtitle = 'Suite operativa determinística de estudio y clases grupales (cero IA paga) integrada con salas, Smart Gym, inventario, turnos, música, eventos, RRHH, cursos y analítica ejecutiva ARS$.',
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

  const isDerivedViewer = isDerivedViewerStage10Pure(viewerAx02Code);
  const isLeader = isLeadershipStage10Pure(effectiveRole, viewerAx02Code);
  const isInstructorStaff = isInstructorOrStaffStage10Pure(effectiveRole, viewerAx02Code);

  const scopedCategories = useMemo(() => {
    if (defaultCategoryIds && defaultCategoryIds.length > 0) {
      return ATHLONIX_STAGE10_CATEGORIES.filter((c) => defaultCategoryIds.includes(c.id));
    }
    return ATHLONIX_STAGE10_CATEGORIES;
  }, [defaultCategoryIds]);

  const scopedCapabilities = useMemo(() => {
    let list = ATHLONIX_STAGE10_CAPABILITIES;
    if (defaultCategoryIds && defaultCategoryIds.length > 0) {
      list = list.filter((c) => defaultCategoryIds.includes(c.categoryId));
    }
    if (lockedCapabilityCodes && lockedCapabilityCodes.length > 0) {
      list = list.filter((c) => lockedCapabilityCodes.includes(c.code));
    }
    return list;
  }, [defaultCategoryIds, lockedCapabilityCodes]);

  const [activeTab, setActiveTab] = useState<WorkbenchTabId>('registro');
  const [selectedCategory, setSelectedCategory] = useState<Ax10CategoryId>(
    scopedCategories[0]?.id || '10.1'
  );

  const categoryCaps = useMemo(() => {
    const filtered = scopedCapabilities.filter((c) => c.categoryId === selectedCategory);
    return filtered.length > 0 ? filtered : scopedCapabilities;
  }, [scopedCapabilities, selectedCategory]);

  const [selectedCode, setSelectedCode] = useState<string>(
    categoryCaps[0]?.code || 'AX-10-001'
  );
  const activeCap: Ax10CapabilityProfile = useMemo(
    () =>
      getStage10Capability(selectedCode) ||
      categoryCaps[0] ||
      ATHLONIX_STAGE10_CAPABILITIES[0],
    [selectedCode, categoryCaps]
  );

  useEffect(() => {
    if (!categoryCaps.some((c) => c.code === selectedCode) && categoryCaps[0]) {
      setSelectedCode(categoryCaps[0].code);
    }
  }, [categoryCaps, selectedCode]);

  const [records, setRecords] = useState<Stage10Record[]>(() =>
    loadStage10LocalRecords(instId)
  );
  const [bridge, setBridge] = useState<Stage10OperationalBridgeSnapshot>(() =>
    loadStudioOperationalBridge(instId)
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; msg: string } | null>(
    null
  );

  // Adaptive Form State
  const [sedeName, setSedeName] = useState('Estudio Central');
  const [disciplineOrService, setDisciplineOrService] = useState(
    activeCap.categoryTitle
  );
  const [responsibleName, setResponsibleName] = useState(viewerName);
  const [participantId, setParticipantId] = useState('');
  const [participantName, setParticipantName] = useState('');
  const [participantDni, setParticipantDni] = useState('');
  const [isMinor, setIsMinor] = useState(false);
  const [guardianVerified, setGuardianVerified] = useState(false);
  const [guardianConsentVerified, setGuardianConsentVerified] = useState(false);
  const [mediaUrl, setMediaUrl] = useState('');
  const [payload, setPayload] = useState<Record<string, unknown>>({});

  // Inspector & Amendment State
  const [inspectedRecordId, setInspectedRecordId] = useState<string | null>(null);
  const [amendReason, setAmendReason] = useState('');
  const [amendText, setAmendText] = useState('');

  // Batch Import Modal State
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [batchRaw, setBatchRaw] = useState(
    'Reformer Postural 19:00hs | Estudio Central | Pilates Reformer | Prof. Sofía Pellegrini | Luz Giménez\nRuta Montaña 20:00hs | Sala Cycling | Ciclismo Indoor | Inst. Tomás Rivarola | Marco Ferreyra'
  );
  const [batchPreview, setBatchPreview] = useState<Stage10BatchPreviewResult | null>(null);
  const [batchLoading, setBatchLoading] = useState(false);

  // Calculator 1: Pilates & Yoga Builder
  const [pyModality, setPyModality] = useState<
    'Pilates Mat' | 'Pilates Reformer' | 'Pilates Cadillac' | 'Yoga' | 'Yoga en Silla'
  >('Pilates Reformer');
  const [pyLevel, setPyLevel] = useState<'Inicial' | 'Intermedio' | 'Avanzado'>('Inicial');
  const [pyDuration, setPyDuration] = useState(50);
  const [pyPropsCsv, setPyPropsCsv] = useState('Aro mágico, Pelota 25cm, Bloque corcho');
  const [pyDiscomfort, setPyDiscomfort] = useState(false);

  // Calculator 2: Indoor Cycling Profile Builder
  const [cycProfileId, setCycProfileId] = useState(STAGE10_CYCLING_PROFILES[0].id);
  const [cycDuration, setCycDuration] = useState(45);
  const [cycFtp, setCycFtp] = useState(195);
  const [cycLevel, setCycLevel] = useState<'Inicial' | 'Intermedio' | 'Avanzado'>('Intermedio');
  const [cycBikeCount, setCycBikeCount] = useState(20);

  // Calculator 3: Functional Circuit & Substitution Designer
  const [fnStations, setFnStations] = useState(5);
  const [fnRounds, setFnRounds] = useState(4);
  const [fnWorkSec, setFnWorkSec] = useState(40);
  const [fnRestSec, setFnRestSec] = useState(20);
  const [fnParticipants, setFnParticipants] = useState(14);
  const [fnZoneArea, setFnZoneArea] = useState(65);
  const [fnMissingEquip, setFnMissingEquip] = useState('');

  // Calculator 4: Dance Choreo 32-Count Builder
  const [danceTitle, setDanceTitle] = useState('Mix Latino & Urbano');
  const [danceFormat, setDanceFormat] = useState<string>(STAGE10_DANCE_FORMATS[0]);
  const [danceBpm, setDanceBpm] = useState(132);
  const [danceDuration, setDanceDuration] = useState(50);
  const [danceDiff, setDanceDiff] = useState<'Básica' | 'Intermedia' | 'Avanzada'>('Intermedia');

  // Calculator 5: Room Capacity & Layout Map
  const [roomTypeId, setRoomTypeId] = useState<string>(STAGE10_STUDIO_LAYOUT_STANDARDS[1].id);
  const [roomWidth, setRoomWidth] = useState(9);
  const [roomLength, setRoomLength] = useState(11);
  const [roomRequestedSpots, setRoomRequestedSpots] = useState(12);

  // Calculator 6: Substitute & Waitlist Finder
  const [subDiscipline, setSubDiscipline] = useState('Pilates Reformer');
  const [subWindow, setSubWindow] = useState('19:00 hs');
  const [subAssignedHours, setSubAssignedHours] = useState(14);
  const [subMaxCapHours, setSubMaxCapHours] = useState(16);

  // Calculator 7: Workshop Certificate PDF (AX-10-089)
  const [certParticipant, setCertParticipant] = useState('Luciana Benítez');
  const [certWorkshop, setCertWorkshop] = useState('Taller Postura, Respiración & Control Core');
  const [certHours, setCertHours] = useState(4);

  // Calculator 8: Studio Profitability & Retention Matrix
  const [profFormat, setProfFormat] = useState('Pilates Reformer');
  const [profAvgAtt, setProfAvgAtt] = useState(8);
  const [profCap, setProfCap] = useState(8);
  const [profFeeArs, setProfFeeArs] = useState(9500);
  const [profInstrArs, setProfInstrArs] = useState(16500);
  const [profWearArs, setProfWearArs] = useState(2800);

  const [auditSearch, setAuditSearch] = useState('');

  // Load local + Firestore + server sync
  useEffect(() => {
    setRecords(loadStage10LocalRecords(instId));
    setBridge(loadStudioOperationalBridge(instId));
  }, [instId]);

  useEffect(() => {
    let active = true;
    const unsub = canSyncStage10ToFirestore()
      ? subscribeStage10RecordsFromFirestore(instId, (remote) => {
          if (!active || remote.length === 0) return;
          setRecords((prev) => {
            const byId = new Map(prev.map((r) => [r.id, r]));
            for (const item of remote) {
              byId.set(item.id, item);
            }
            const merged = Array.from(byId.values()).sort((a, b) =>
              b.updatedAtISO.localeCompare(a.updatedAtISO)
            );
            saveStage10LocalRecords(instId, merged);
            return merged;
          });
        })
      : () => {};

    fetchStage10ServerRecords({
      institutionId: instId,
      actorUid: viewerUid,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
    }).then((serverList) => {
      if (!active || !serverList || serverList.length === 0) return;
      setRecords((prev) => {
        const byId = new Map(prev.map((r) => [r.id, r]));
        for (const item of serverList) {
          byId.set(item.id, item);
        }
        const merged = Array.from(byId.values()).sort((a, b) =>
          b.updatedAtISO.localeCompare(a.updatedAtISO)
        );
        saveStage10LocalRecords(instId, merged);
        return merged;
      });
    });

    return () => {
      active = false;
      unsub();
    };
  }, [instId, viewerUid, effectiveRole, viewerAx02Code]);

  useEffect(() => {
    setDisciplineOrService(activeCap.categoryTitle);
  }, [activeCap.categoryTitle]);

  const viewerCtx = useMemo(
    () => ({
      uid: viewerUid,
      institutionId: instId,
      role: effectiveRole,
      ax02Code: viewerAx02Code,
      sedeName,
    }),
    [viewerUid, instId, effectiveRole, viewerAx02Code, sedeName]
  );

  const canCreateOrEditActive = useMemo(
    () => canWriteStage10RecordPure(viewerCtx, activeCap),
    [viewerCtx, activeCap]
  );

  const visibleRecords = useMemo(() => {
    const allowedCats = new Set(scopedCategories.map((c) => c.id));
    const allowedCodes = lockedCapabilityCodes ? new Set(lockedCapabilityCodes) : null;

    return records
      .filter((r) => allowedCats.has(r.categoryId))
      .filter((r) => (!allowedCodes ? true : allowedCodes.has(r.ax10Code)))
      .map((r) => sanitizeStage10RecordForViewerPure(r, viewerCtx))
      .filter((r): r is Stage10Record => Boolean(r))
      .filter((r) => {
        if (filterStatus !== 'ALL' && r.status !== filterStatus) return false;
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          r.ax10Code.toLowerCase().includes(q) ||
          String(r.payload.title || '').toLowerCase().includes(q) ||
          (r.participantName || '').toLowerCase().includes(q) ||
          r.responsibleName.toLowerCase().includes(q) ||
          r.sedeName.toLowerCase().includes(q)
        );
      });
  }, [records, scopedCategories, lockedCapabilityCodes, viewerCtx, filterStatus, searchQuery]);

  const analytics = useMemo(() => computeStage10AnalyticsPure(visibleRecords), [visibleRecords]);

  const inspectedRecord = useMemo(
    () => visibleRecords.find((r) => r.id === inspectedRecordId) || null,
    [visibleRecords, inspectedRecordId]
  );

  // Derived calculator memos
  const pyResult = useMemo(
    () =>
      buildPilatesAndYogaSequencePure({
        modality: pyModality,
        level: pyLevel,
        durationMin: pyDuration,
        propsAvailable: pyPropsCsv
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        discomfortDeclared: pyDiscomfort,
      }),
    [pyModality, pyLevel, pyDuration, pyPropsCsv, pyDiscomfort]
  );

  const cycResult = useMemo(
    () =>
      buildIndoorCyclingProfilePure({
        profileId: cycProfileId,
        durationMin: cycDuration,
        baseFtpWatts: cycFtp,
        participantLevel: cycLevel,
        bikeCount: cycBikeCount,
      }),
    [cycProfileId, cycDuration, cycFtp, cycLevel, cycBikeCount]
  );

  const fnResult = useMemo(
    () =>
      designFunctionalCircuitAndRotationPure({
        stationCount: fnStations,
        rounds: fnRounds,
        workSec: fnWorkSec,
        restSec: fnRestSec,
        participantsCount: fnParticipants,
        zoneAreaM2: fnZoneArea,
        missingEquipmentKeyword: fnMissingEquip,
      }),
    [fnStations, fnRounds, fnWorkSec, fnRestSec, fnParticipants, fnZoneArea, fnMissingEquip]
  );

  const danceResult = useMemo(
    () =>
      buildDanceChoreoSegmentsPure({
        title: danceTitle,
        rhythmStyle: danceFormat,
        bpm: danceBpm,
        durationMin: danceDuration,
        difficulty: danceDiff,
      }),
    [danceTitle, danceFormat, danceBpm, danceDuration, danceDiff]
  );

  const roomResult = useMemo(
    () =>
      evaluateStudioRoomCapacityAndLayoutPure({
        roomTypeId,
        widthM: roomWidth,
        lengthM: roomLength,
        requestedSpots: roomRequestedSpots,
      }),
    [roomTypeId, roomWidth, roomLength, roomRequestedSpots]
  );

  const subResult = useMemo(() => {
    const candidates = bridge.instructors.map((inst) => ({
      name: inst.fullName,
      disciplines: [inst.roleTitle, inst.department],
      weeklyHours: inst.weeklyTargetHours || 12,
      maxCap: 24,
    }));
    const altSlots = bridge.bookingSlots.map((s) => ({
      id: s.id,
      title: s.activityTitle,
      discipline: s.zone || s.activityTitle,
      window: s.startTime,
      freeSpots: Math.max(0, (s.capacity || 15) - (s.attendees?.length || 0)),
    }));
    return findSubstituteAndWaitlistAlternativesPure({
      discipline: subDiscipline,
      preferredWindow: subWindow,
      instructorAssignedWeeklyHours: subAssignedHours,
      instructorMaxCapHours: subMaxCapHours,
      candidateInstructors:
        candidates.length > 0
          ? candidates
          : [
              { name: 'Prof. Sofía Pellegrini', disciplines: ['Pilates Reformer', 'Yoga'], weeklyHours: 11, maxCap: 18 },
              { name: 'Inst. Tomás Rivarola', disciplines: ['Ciclismo Indoor', 'Funcional'], weeklyHours: 12, maxCap: 20 },
              { name: 'Inst. Valeria Méndez', disciplines: ['Danza Fitness', 'Ritmos'], weeklyHours: 10, maxCap: 18 },
            ],
      availableAlternativeSlots: altSlots,
    });
  }, [bridge.instructors, bridge.bookingSlots, subDiscipline, subWindow, subAssignedHours, subMaxCapHours]);

  const profResult = useMemo(
    () =>
      evaluateStudioClassProfitabilityAndRetentionPure({
        classFormat: profFormat,
        avgAttendees: profAvgAtt,
        capacity: profCap,
        feePerAttendeeArs: profFeeArs,
        instructorCostArs: profInstrArs,
        propWearCostArs: profWearArs,
      }),
    [profFormat, profAvgAtt, profCap, profFeeArs, profInstrArs, profWearArs]
  );

  const persistRecord = async (record: Stage10Record, successMsg: string) => {
    setSaving(true);
    setFeedback(null);
    try {
      const serverRes = await saveStage10ServerRecord({
        record,
        actorUid: viewerUid,
        actorRole: effectiveRole,
        actorAx02RoleCode: viewerAx02Code,
      });
      if (!serverRes.ok) {
        setFeedback({ type: 'error', msg: serverRes.error || 'Error validando el registro.' });
        return;
      }

      const finalRec = serverRes.record || record;
      setRecords((prev) => {
        const next = [finalRec, ...prev.filter((r) => r.id !== finalRec.id)];
        saveStage10LocalRecords(instId, next);
        return next;
      });
      await upsertStage10RecordToFirestore(instId, finalRec);

      logAudit(
        'Registro de Estudio',
        activeCap.hostModuleId,
        `${String(finalRec.payload.title || finalRec.disciplineOrService)} · ${sedeName}`
      );
      addNotification({
        title: 'Registro guardado',
        body: successMsg,
        level: finalRec.healthReferralRequired ? 'warning' : 'info',
        moduleId: activeCap.hostModuleId,
      });
      setFeedback({ type: 'ok', msg: successMsg });
    } catch (err) {
      setFeedback({
        type: 'error',
        msg: err instanceof Error ? err.message : 'No se pudo guardar el registro.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreateOrEditActive) {
      setFeedback({
        type: 'error',
        msg: 'Tu rol actual no tiene permisos de creación/edición para esta función.',
      });
      return;
    }

    const validation = validateStage10DraftPure({
      cap: activeCap,
      payload,
      actorRole: effectiveRole,
      actorAx02Code: viewerAx02Code,
      sedeName,
      disciplineOrService,
      responsibleName,
      isMinor,
      guardianVerified,
      guardianConsentVerified,
      mediaUrl,
    });

    if (!validation.ok) {
      setFeedback({ type: 'error', msg: validation.errors.join(' ') });
      return;
    }

    const nowISO = new Date().toISOString();
    const record: Stage10Record = {
      id: `${instId}_ax10_${activeCap.number}_${Date.now()}`,
      institutionId: instId,
      ax10Code: activeCap.code,
      categoryId: activeCap.categoryId,
      sedeName: sedeName.trim(),
      disciplineOrService: disciplineOrService.trim(),
      responsibleName: responsibleName.trim(),
      participantId: participantId || undefined,
      participantName: participantName.trim() || undefined,
      participantDniMasked: maskDniStage10Pure(participantDni),
      status: activeCap.workflowStates[0] || 'Borrador',
      privacyTier: activeCap.privacyTier,
      protectionLevel: activeCap.protectionLevel,
      isMinor,
      guardianVerified,
      guardianConsentVerified,
      leadershipApproved: false,
      healthReferralRequired: validation.healthReferralTriggered,
      healthReferralTarget: validation.healthReferralTriggered
        ? 'Profesional de Salud / Kinesiología'
        : undefined,
      mediaUrl: mediaUrl.trim() || undefined,
      isLocked: false,
      payload: { ...payload },
      derivedMetrics: computeStage10DerivedMetricsPure(activeCap.code, payload),
      versionNumber: 1,
      corrections: [],
      accessLogs: [],
      history: [
        {
          id: `h10_${Date.now()}`,
          atISO: nowISO,
          actorUid: viewerUid,
          actorName: viewerName,
          actorRole: effectiveRole,
          action: 'ALTA_REGISTRO',
          summary: `${String(payload.title || activeCap.title)}`,
        },
      ],
      createdByUid: viewerUid,
      createdByName: viewerName,
      createdByRole: effectiveRole,
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
    };

    await persistRecord(
      record,
      `${activeCap.title} registrado en ${sedeName} (${record.derivedMetrics?.summaryLabel || 'OK'}).`
    );
    setPayload({});
    setMediaUrl('');
  };

  const handleSaveCalculatorAsRecord = async (
    ax10Code: string,
    calcTitle: string,
    discipline: string,
    calcPayload: Record<string, unknown>
  ) => {
    const cap = getStage10Capability(ax10Code);
    if (!cap) return;
    if (!canWriteStage10RecordPure(viewerCtx, cap)) {
      setFeedback({ type: 'error', msg: `Tu rol no puede registrar ${cap.title}.` });
      return;
    }

    const nowISO = new Date().toISOString();
    const record: Stage10Record = {
      id: `${instId}_ax10_calc_${cap.number}_${Date.now()}`,
      institutionId: instId,
      ax10Code: cap.code,
      categoryId: cap.categoryId,
      sedeName,
      disciplineOrService: discipline,
      responsibleName,
      status: cap.workflowStates.includes('Publicado') ? 'Publicado' : cap.workflowStates[0],
      privacyTier: cap.privacyTier,
      protectionLevel: cap.protectionLevel,
      isMinor: false,
      guardianVerified: false,
      guardianConsentVerified: false,
      leadershipApproved: isLeader,
      healthReferralRequired: Boolean(calcPayload.discomfortFlag),
      isLocked: false,
      payload: { title: calcTitle, ...calcPayload },
      derivedMetrics: computeStage10DerivedMetricsPure(cap.code, calcPayload),
      versionNumber: 1,
      corrections: [],
      accessLogs: [],
      history: [
        {
          id: `h10c_${Date.now()}`,
          atISO: nowISO,
          actorUid: viewerUid,
          actorName: viewerName,
          actorRole: effectiveRole,
          action: 'CALCULADORA_ESTUDIO',
          summary: `${calcTitle}`,
        },
      ],
      createdByUid: viewerUid,
      createdByName: viewerName,
      createdByRole: effectiveRole,
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
    };

    await persistRecord(record, `Plan ${calcTitle} guardado en Estudio.`);
  };

  const handlePublishBooking = (
    activityTitle: string,
    facilityName: string,
    capacity: number,
    notes: string
  ) => {
    const slot = publishStudioClassToBookings({
      institutionId: instId,
      activityTitle,
      facilityName,
      coachName: responsibleName || viewerName,
      dateISO: new Date().toISOString().slice(0, 10),
      startTime: '19:00',
      endTime: '19:50',
      capacity,
      price: profFeeArs || 8500,
      notes,
    });
    setBridge(loadStudioOperationalBridge(instId));
    addNotification({
      title: 'Clase publicada en Turnos',
      body: `${slot.activityTitle} (${slot.capacity} cupos) lista para inscripción.`,
      level: 'info',
      moduleId: 'turnos',
    });
    setFeedback({
      type: 'ok',
      msg: `Turno publicado en Agenda/Reservas: ${slot.activityTitle} (${slot.capacity} lugares).`,
    });
  };

  const handleTransitionStatus = async (rec: Stage10Record, nextStatus: string) => {
    const res = transitionStage10WorkflowPure({
      record: rec,
      nextStatus,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02Code: viewerAx02Code,
    });
    if (!res.ok || !res.record) {
      setFeedback({ type: 'error', msg: res.error || 'Transición denegada.' });
      return;
    }
    await transitionStage10RecordOnServer({
      recordId: rec.id,
      institutionId: instId,
      nextStatus,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
    });
    await persistRecord(res.record, `Registro actualizado a estado "${nextStatus}".`);
  };

  const handleLockRecord = async (rec: Stage10Record) => {
    const res = closeAndLockStage10RecordPure({
      record: rec,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02Code: viewerAx02Code,
    });
    if (!res.ok || !res.record) {
      setFeedback({ type: 'error', msg: res.error || 'No se pudo bloquear.' });
      return;
    }
    await lockStage10RecordOnServer({
      recordId: rec.id,
      institutionId: instId,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
    });
    setRecords((prev) => {
      const next = prev.map((r) => (r.id === rec.id ? res.record! : r));
      saveStage10LocalRecords(instId, next);
      return next;
    });
    await upsertStage10RecordToFirestore(instId, res.record);
    setFeedback({ type: 'ok', msg: 'Registro cerrado e inmutable.' });
  };

  const handleAppendCorrection = async (rec: Stage10Record) => {
    const res = appendStage10CorrectionPure({
      record: rec,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02Code: viewerAx02Code,
      reason: amendReason,
      correctionText: amendText,
    });
    if (!res.ok || !res.record) {
      setFeedback({ type: 'error', msg: res.error || 'Enmienda denegada.' });
      return;
    }
    await appendStage10CorrectionOnServer({
      recordId: rec.id,
      institutionId: instId,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
      reason: amendReason,
      correctionText: amendText,
    });
    setRecords((prev) => {
      const next = prev.map((r) => (r.id === rec.id ? res.record! : r));
      saveStage10LocalRecords(instId, next);
      return next;
    });
    await upsertStage10RecordToFirestore(instId, res.record);
    setAmendReason('');
    setAmendText('');
    setFeedback({ type: 'ok', msg: 'Enmienda aditiva registrada en el historial.' });
  };

  const handleDeleteRecord = async (rec: Stage10Record) => {
    if (rec.isLocked || isDerivedViewer) {
      setFeedback({ type: 'error', msg: 'No podés eliminar un registro bloqueado o en modo lectura.' });
      return;
    }
    setRecords((prev) => {
      const next = prev.filter((r) => r.id !== rec.id);
      saveStage10LocalRecords(instId, next);
      return next;
    });
    await deleteStage10RecordOnServer({ recordId: rec.id, institutionId: instId });
    await deleteStage10RecordFromFirestore(instId, rec.id);
    setFeedback({ type: 'ok', msg: 'Registro eliminado.' });
  };

  const parseBatchRows = (): Stage10BatchRowInput[] =>
    batchRaw
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [t, s, d, resp, part, ...extraTokens] = line.split('|').map((x) => (x || '').trim());
        const rowPayload: Record<string, unknown> = {
          title: t || activeCap.title,
        };
        extraTokens.forEach((tok) => {
          const eqIdx = tok.indexOf('=');
          if (eqIdx > 0) {
            const k = tok.slice(0, eqIdx).trim();
            const v = tok.slice(eqIdx + 1).trim();
            if (k) rowPayload[k] = v;
          }
        });
        activeCap.fields.forEach((f) => {
          if (!f.required) return;
          const existing = rowPayload[f.key];
          if (existing !== undefined && existing !== '') return;
          if (payload[f.key] !== undefined && payload[f.key] !== '') {
            rowPayload[f.key] = payload[f.key];
          } else if (f.type === 'select' && f.options && f.options.length > 0) {
            rowPayload[f.key] = f.options[0];
          } else if (f.type === 'number') {
            rowPayload[f.key] = 45;
          } else if (f.type === 'date') {
            rowPayload[f.key] = new Date().toISOString().slice(0, 10);
          } else if (f.type === 'time') {
            rowPayload[f.key] = '19:00';
          } else if (f.type === 'checkbox') {
            rowPayload[f.key] = true;
          } else {
            rowPayload[f.key] = t || d || s || activeCap.title;
          }
        });
        return {
          title: t || activeCap.title,
          sedeName: s || sedeName,
          disciplineOrService: d || disciplineOrService,
          responsibleName: resp || responsibleName,
          participantName: part || undefined,
          payload: rowPayload,
        };
      });

  const handleBatchDryRun = () => {
    const rows = parseBatchRows();
    const preview = buildStage10BatchPreviewPure({
      ax10Code: activeCap.code,
      actorRole: effectiveRole,
      actorAx02Code: viewerAx02Code,
      rows,
    });
    setBatchPreview(preview);
  };

  const handleBatchCommit = async () => {
    const rows = parseBatchRows();
    setBatchLoading(true);
    try {
      const idemKey = `ax10_${instId}_${activeCap.code}_${rows.length}_${rows[0]?.title || ''}`;
      const res = await executeStage10BulkServer({
        institutionId: instId,
        ax10Code: activeCap.code,
        actorUid: viewerUid,
        actorName: viewerName,
        actorRole: effectiveRole,
        actorAx02RoleCode: viewerAx02Code,
        idempotencyKey: idemKey,
        rows,
      });

      const createdRecords: Stage10Record[] =
        res.records && res.records.length > 0
          ? res.records
          : (batchPreview?.validRows || []).map((vr, idx) => ({
              id: `${instId}_ax10_batch_${Date.now()}_${idx}`,
              institutionId: instId,
              ax10Code: activeCap.code,
              categoryId: activeCap.categoryId,
              sedeName,
              disciplineOrService,
              responsibleName,
              status: activeCap.workflowStates[0],
              privacyTier: activeCap.privacyTier,
              protectionLevel: activeCap.protectionLevel,
              isLocked: false,
              payload: vr.payload,
              derivedMetrics: computeStage10DerivedMetricsPure(activeCap.code, vr.payload),
              versionNumber: 1,
              corrections: [],
              accessLogs: [],
              history: [
                {
                  id: `hb_${Date.now()}_${idx}`,
                  atISO: new Date().toISOString(),
                  actorUid: viewerUid,
                  actorName: viewerName,
                  actorRole: effectiveRole,
                  action: 'LOTE_MASIVO',
                  summary: vr.title,
                },
              ],
              createdByUid: viewerUid,
              createdByName: viewerName,
              createdByRole: effectiveRole,
              createdAtISO: new Date().toISOString(),
              updatedAtISO: new Date().toISOString(),
            }));

      if (createdRecords.length > 0) {
        setRecords((prev) => {
          const next = [...createdRecords, ...prev];
          saveStage10LocalRecords(instId, next);
          return next;
        });
        for (const cr of createdRecords) {
          await upsertStage10RecordToFirestore(instId, cr);
        }
      }

      setFeedback({
        type: 'ok',
        msg: `Lote procesado: ${createdRecords.length} registro(s) confirmados (${res.skippedDuplicate ? 'idempotencia aplicada' : 'nuevos'}).`,
      });
      setShowBatchModal(false);
      setBatchPreview(null);
    } finally {
      setBatchLoading(false);
    }
  };

  const filteredAuditList = useMemo(() => {
    return scopedCapabilities.filter((c) => {
      if (!auditSearch.trim()) return true;
      const q = auditSearch.toLowerCase();
      return (
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.hostModuleId.toLowerCase().includes(q)
      );
    });
  }, [scopedCapabilities, auditSearch]);

  const cardSurface = 'sp-modern-shell text-[var(--sp-text)]';
  const subSurface = 'bg-[var(--sp-surface-3)] border-[var(--sp-border)]';
  const inputSurface = 'sp-input text-[var(--sp-text)] placeholder:text-[var(--sp-text-soft)]';
  const mutedText = 'text-[var(--sp-text-muted)]';

  return (
    <section
      className={`p-4 sm:p-5 space-y-5 transition-colors ${cardSurface}`}
    >
      {/* Header + Notice Banner */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#C83246]/15 border border-[#C83246]/30 px-2.5 py-1 text-[11px] font-bold tracking-wide text-[#C83246] uppercase">
              <Flame className="w-3.5 h-3.5" />
              Estudio & Clases Grupales
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-[11px] font-semibold text-emerald-400">
              <ShieldCheck className="w-3.5 h-3.5" />
              Cero IA paga · Motor determinístico
            </span>
            {isDerivedViewer && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-[11px] font-semibold text-amber-400">
                Solo Lectura
              </span>
            )}
          </div>
          <h3 className="text-lg sm:text-xl font-black tracking-tight">{title}</h3>
          <p className={`text-xs sm:text-sm max-w-4xl ${mutedText}`}>{subtitle}</p>
        </div>

        {/* KPI Pills & Minimized Export Actions */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              exportStage10MinimizedCSV({
                institutionName: activeInstitution.name,
                records: visibleRecords,
                viewerUid,
                institutionId: instId,
                viewerRole: effectiveRole,
                viewerAx02Code: viewerAx02Code,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700/60 px-3 py-2 text-xs font-bold hover:border-[#C83246] transition whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            Exportar CSV
          </button>
          <button
            type="button"
            onClick={() =>
              exportStage10MinimizedPDF({
                institutionName: activeInstitution.name,
                records: visibleRecords,
                viewerUid,
                institutionId: instId,
                viewerRole: effectiveRole,
                viewerAx02Code: viewerAx02Code,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700/60 px-3 py-2 text-xs font-bold hover:border-[#C83246] transition whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5 text-[#C83246]" />
            Exportar PDF
          </button>
        </div>
      </div>

      {/* Non-Clinical & Local Cost Boundary Banner */}
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs flex items-start gap-2.5">
        <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-bold text-amber-300">Límite Profesional No Clínico y Control de Costos</p>
          <p className={isDark ? 'text-amber-100/80' : 'text-amber-900'}>
            {STAGE10_NON_CLINICAL_BOUNDARY_NOTICE}
          </p>
        </div>
      </div>

      {/* Live Metrics Strip */}
      {!compactMode && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className={`rounded-xl border p-3 ${subSurface}`}>
            <p className={`text-[11px] font-semibold uppercase ${mutedText}`}>Registros Visibles</p>
            <p className="text-xl font-black tabular-nums mt-0.5">{analytics.totalRecords}</p>
          </div>
          <div className={`rounded-xl border p-3 ${subSurface}`}>
            <p className={`text-[11px] font-semibold uppercase ${mutedText}`}>Salas / Turnos Activos</p>
            <p className="text-xl font-black tabular-nums mt-0.5">
              {bridge.spaces.length} · {bridge.bookingSlots.length}
            </p>
          </div>
          <div className={`rounded-xl border p-3 ${subSurface}`}>
            <p className={`text-[11px] font-semibold uppercase ${mutedText}`}>Alertas Derivación Salud</p>
            <p className="text-xl font-black tabular-nums mt-0.5 text-amber-400">
              {analytics.healthReferralAlerts}
            </p>
          </div>
          <div className={`rounded-xl border p-3 ${subSurface}`}>
            <p className={`text-[11px] font-semibold uppercase ${mutedText}`}>Funciones Disponibles</p>
            <p className="text-xl font-black tabular-nums mt-0.5 text-emerald-400">
              {scopedCapabilities.length}
            </p>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="sp-segmented flex items-center gap-1 overflow-x-auto">
        {(
          [
            { id: 'registro', label: 'Operación del Estudio', icon: ClipboardCheck },
            { id: 'pilates_yoga_ciclismo', label: 'Pilates / Yoga / Ciclo', icon: Bike },
            { id: 'funcional_ritmos_salas', label: 'Funcional / Ritmos / Salas', icon: Music },
            { id: 'instructores_estudio', label: 'Suplencias / Taller PDF / ARS$', icon: TrendingUp },
            ...(showAuditMatrix
              ? [{ id: 'auditoria', label: 'Catálogo de Funciones', icon: BookOpen }]
              : []),
          ] as Array<{ id: WorkbenchTabId; label: string; icon: React.ComponentType<{ className?: string }> }>
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#C83246] text-white shadow-xs'
                  : 'text-[var(--sp-text-muted)] hover:text-[var(--sp-text)] hover:bg-[var(--sp-surface-2)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Feedback Toast */}
      {feedback && (
        <div
          className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold flex items-center justify-between gap-2 ${
            feedback.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
          }`}
        >
          <span>{feedback.msg}</span>
          <button type="button" onClick={() => setFeedback(null)} className="opacity-70 hover:opacity-100">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* TAB 1: ADAPTIVE AX-10 OPERATION + LEDGER */}
      {activeTab === 'registro' && (
        <div className="space-y-5">
          {/* Category Pills */}
          <div className="flex flex-wrap gap-1.5">
            {scopedCategories.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold border transition whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'bg-[#C83246] text-white border-[#C83246]'
                      : `${subSurface} hover:border-[#C83246]/50`
                  }`}
                >
                  {cat.shortTitle}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            {/* Left Form */}
            <form
              onSubmit={handleSaveRecord}
              className={`xl:col-span-5 rounded-xl border p-4 space-y-3.5 ${subSurface}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="text-sm font-extrabold">{activeCap.title}</h4>
                  <p className={`text-[11px] mt-0.5 ${mutedText}`}>{activeCap.description}</p>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase">Capacidad Operativa</label>
                <select
                  value={activeCap.code}
                  onChange={(e) => {
                    setSelectedCode(e.target.value);
                    setPayload({});
                  }}
                  className={`w-full rounded-xl border px-3 py-2 text-xs font-semibold ${inputSurface}`}
                >
                  {categoryCaps.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-bold uppercase">Sede / Sala</label>
                  <input
                    type="text"
                    value={sedeName}
                    onChange={(e) => setSedeName(e.target.value)}
                    className={`w-full rounded-xl border px-3 py-2 text-xs ${inputSurface}`}
                    required
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase">Instructor / Responsable</label>
                  <input
                    type="text"
                    value={responsibleName}
                    onChange={(e) => setResponsibleName(e.target.value)}
                    className={`w-full rounded-xl border px-3 py-2 text-xs ${inputSurface}`}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="text-[11px] font-bold uppercase">Socio / Alumno</label>
                  <select
                    value={participantId}
                    onChange={(e) => {
                      const val = e.target.value;
                      setParticipantId(val);
                      const found = bridge.gymMembers.find((m) => m.id === val);
                      if (found) {
                        setParticipantName(found.name);
                        setParticipantDni(found.dni || '');
                      }
                    }}
                    className={`w-full rounded-xl border px-3 py-2 text-xs ${inputSurface}`}
                  >
                    <option value="">Grupo / General</option>
                    {bridge.gymMembers.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase">Nombre Participante</label>
                  <input
                    type="text"
                    value={participantName}
                    onChange={(e) => setParticipantName(e.target.value)}
                    placeholder="Opcional o grupo"
                    className={`w-full rounded-xl border px-3 py-2 text-xs ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase">DNI (Se enmascara)</label>
                  <input
                    type="text"
                    value={participantDni}
                    onChange={(e) => setParticipantDni(e.target.value)}
                    placeholder="Ej. 38901456"
                    className={`w-full rounded-xl border px-3 py-2 text-xs ${inputSurface}`}
                  />
                </div>
              </div>

              {/* Dynamic Fields */}
              <div className="space-y-2.5">
                {activeCap.fields.map((field) => {
                  const val = payload[field.key];
                  return (
                    <div key={field.key} className="space-y-1">
                      <label className="text-[11px] font-bold">
                        {field.label} {field.required && <span className="text-[#C83246]">*</span>}
                      </label>
                      {field.type === 'textarea' ? (
                        <textarea
                          rows={2}
                          value={String(val ?? '')}
                          onChange={(e) => setPayload((p) => ({ ...p, [field.key]: e.target.value }))}
                          placeholder={field.placeholder}
                          className={`w-full rounded-xl border px-3 py-2 text-xs ${inputSurface}`}
                        />
                      ) : field.type === 'select' ? (
                        <select
                          value={String(val ?? '')}
                          onChange={(e) => setPayload((p) => ({ ...p, [field.key]: e.target.value }))}
                          className={`w-full rounded-xl border px-3 py-2 text-xs ${inputSurface}`}
                        >
                          <option value="">Seleccionar...</option>
                          {(field.options || []).map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : field.type === 'checkbox' ? (
                        <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(val)}
                            onChange={(e) => setPayload((p) => ({ ...p, [field.key]: e.target.checked }))}
                            className="rounded border-zinc-600"
                          />
                          <span>Activar / Confirmar</span>
                        </label>
                      ) : (
                        <input
                          type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : field.type === 'time' ? 'time' : 'text'}
                          value={String(val ?? '')}
                          onChange={(e) =>
                            setPayload((p) => ({
                              ...p,
                              [field.key]: field.type === 'number' ? Number(e.target.value) : e.target.value,
                            }))
                          }
                          placeholder={field.placeholder}
                          className={`w-full rounded-xl border px-3 py-2 text-xs ${inputSurface}`}
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Minor & HTTPS Media Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <div>
                  <label className="text-[11px] font-bold uppercase">URL Multimedia (Solo HTTPS)</label>
                  <input
                    type="url"
                    value={mediaUrl}
                    onChange={(e) => setMediaUrl(e.target.value)}
                    placeholder="https://..."
                    className={`w-full rounded-xl border px-3 py-2 text-xs ${inputSurface}`}
                  />
                </div>
                <div className="flex flex-col justify-center gap-1 text-xs">
                  <label className="flex items-center gap-2 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isMinor}
                      onChange={(e) => setIsMinor(e.target.checked)}
                    />
                    Participante menor de edad
                  </label>
                  {isMinor && (
                    <div className="flex flex-col gap-1 pl-4 text-[11px] text-amber-400">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={guardianVerified}
                          onChange={(e) => setGuardianVerified(e.target.checked)}
                        />
                        Tutor legal verificado
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={guardianConsentVerified}
                          onChange={(e) => setGuardianConsentVerified(e.target.checked)}
                        />
                        Consentimiento firmado
                      </label>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2">
                <button
                  type="submit"
                  disabled={saving || !canCreateOrEditActive}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#C83246] px-4 py-2 text-xs font-bold text-white hover:bg-[#A8273A] disabled:opacity-45 transition whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {saving ? 'Guardando...' : 'Guardar Registro'}
                </button>
                {activeCap.supportsBatch && canCreateOrEditActive && (
                  <button
                    type="button"
                    onClick={() => setShowBatchModal(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 px-3 py-2 text-xs font-bold hover:border-[#C83246] transition whitespace-nowrap shrink-0"
                  >
                    <UploadCloud className="w-3.5 h-3.5" />
                    Carga Masiva (Preview)
                  </button>
                )}
              </div>
            </form>

            {/* Right Ledger + Inspector */}
            <div className="xl:col-span-7 space-y-3">
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-zinc-500" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar por título, instructor o sede..."
                    className={`w-full rounded-xl border pl-8 pr-3 py-2 text-xs ${inputSurface}`}
                  />
                </div>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold ${inputSurface}`}
                >
                  <option value="ALL">Todos los estados</option>
                  <option value="Borrador">Borrador</option>
                  <option value="Publicado">Publicado</option>
                  <option value="En Curso">En Curso</option>
                  <option value="Aprobado">Aprobado</option>
                  <option value="Cerrado">Cerrado</option>
                </select>
              </div>

              <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
                {visibleRecords.length === 0 ? (
                  <div className={`rounded-xl border p-6 text-center text-xs ${mutedText} ${subSurface}`}>
                    No hay registros visibles para el filtro o rol actual.
                  </div>
                ) : (
                  visibleRecords.map((rec) => {
                    const cap = getStage10Capability(rec.ax10Code);
                    const access = evaluateStage10AccessPure(rec, viewerCtx);
                    const sev = rec.derivedMetrics?.severity || 'ok';

                    return (
                      <div
                        key={rec.id}
                        className={`rounded-xl border p-3.5 space-y-2 transition ${subSurface}`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="space-y-0.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-bold truncate">
                                {String(rec.payload.title || cap?.title || rec.disciplineOrService)}
                              </span>
                              {rec.isLocked && (
                                <span className="inline-flex items-center gap-1 rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-bold text-zinc-200">
                                  <Lock className="w-2.5 h-2.5" /> Bloqueado
                                </span>
                              )}
                              {rec.healthReferralRequired && (
                                <span className="inline-flex items-center gap-1 rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-300">
                                  Sugerencia Salud
                                </span>
                              )}
                            </div>
                            <p className={`text-[11px] ${mutedText}`}>
                              {rec.sedeName} · {rec.disciplineOrService} · Resp: {rec.responsibleName}
                              {rec.participantName ? ` · Socio: ${rec.participantName}` : ''}
                              {rec.participantDniMasked ? ` (${rec.participantDniMasked})` : ''}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className={`rounded-lg border px-2 py-0.5 text-[10px] font-bold ${SEVERITY_STYLE[sev]}`}>
                              {rec.derivedMetrics?.summaryLabel || rec.status}
                            </span>
                            <span className="rounded-lg border border-zinc-700 px-2 py-0.5 text-[10px] font-bold">
                              {rec.status}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {!rec.isLocked && !access.readOnly && cap && (
                              <select
                                value={rec.status}
                                onChange={(e) => handleTransitionStatus(rec, e.target.value)}
                                className={`rounded-lg border px-2 py-1 text-[11px] font-semibold ${inputSurface}`}
                              >
                                {cap.workflowStates.map((st) => (
                                  <option key={st} value={st}>
                                    Estado: {st}
                                  </option>
                                ))}
                              </select>
                            )}
                            {!rec.isLocked && (isLeader || isInstructorStaff) && (
                              <button
                                type="button"
                                onClick={() => handleLockRecord(rec)}
                                className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 px-2 py-1 text-[11px] font-semibold hover:border-amber-500 whitespace-nowrap shrink-0"
                              >
                                <Lock className="w-3 h-3" /> Cerrar/Bloquear
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                setInspectedRecordId(inspectedRecordId === rec.id ? null : rec.id)
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 px-2 py-1 text-[11px] font-semibold hover:border-[#C83246] whitespace-nowrap shrink-0"
                            >
                              <History className="w-3 h-3" /> Historial ({rec.history.length})
                            </button>
                          </div>

                          {!rec.isLocked && !access.readOnly && (
                            <button
                              type="button"
                              onClick={() => handleDeleteRecord(rec)}
                              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-rose-400 hover:bg-rose-500/10"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>

                        {inspectedRecord?.id === rec.id && (
                          <div className={`mt-2 rounded-lg border p-3 space-y-2.5 text-[11px] ${cardSurface}`}>
                            <p className="font-bold">Historial & Enmiendas</p>
                            <div className="space-y-1 max-h-32 overflow-y-auto">
                              {rec.history.map((h) => (
                                <div key={h.id} className="flex justify-between gap-2 border-b border-zinc-800/40 pb-1">
                                  <span>
                                    <strong>{h.action}</strong> · {h.summary} ({h.actorName})
                                  </span>
                                  <span className={mutedText}>{h.atISO.slice(0, 16)}</span>
                                </div>
                              ))}
                            </div>

                            {rec.corrections.length > 0 && (
                              <div className="space-y-1 pt-1">
                                <p className="font-bold text-amber-400">Enmiendas aditivas:</p>
                                {rec.corrections.map((c) => (
                                  <p key={c.id} className={mutedText}>
                                    • [{c.atISO.slice(0, 10)}] {c.reason}: {c.correctionText} ({c.actorName})
                                  </p>
                                ))}
                              </div>
                            )}

                            {rec.isLocked && isLeader && (
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                                <input
                                  type="text"
                                  value={amendReason}
                                  onChange={(e) => setAmendReason(e.target.value)}
                                  placeholder="Motivo de enmienda"
                                  className={`rounded-lg border px-2 py-1.5 text-xs ${inputSurface}`}
                                />
                                <input
                                  type="text"
                                  value={amendText}
                                  onChange={(e) => setAmendText(e.target.value)}
                                  placeholder="Detalle aditivo oficial"
                                  className={`rounded-lg border px-2 py-1.5 text-xs ${inputSurface}`}
                                />
                                <button
                                  type="button"
                                  onClick={() => handleAppendCorrection(rec)}
                                  className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-zinc-950 hover:bg-amber-400"
                                >
                                  Agregar Enmienda
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PILATES & YOGA BUILDER + INDOOR CYCLING SIMULATOR */}
      {activeTab === 'pilates_yoga_ciclismo' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Pilates & Yoga Sequence / Springs / Breath Builder */}
          <div className={`rounded-xl border p-4 space-y-3.5 ${subSurface}`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#C83246]" />
                <h4 className="text-sm font-extrabold">
                  Constructor Pilates (Resortes/Props) & Yoga (Respiración/Silla)
                </h4>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="text-[11px] font-bold uppercase">Modalidad</label>
                <select
                  value={pyModality}
                  onChange={(e) => setPyModality(e.target.value as typeof pyModality)}
                  className={`w-full rounded-xl border px-2.5 py-2 text-xs ${inputSurface}`}
                >
                  <option value="Pilates Mat">Pilates Mat</option>
                  <option value="Pilates Reformer">Pilates Reformer</option>
                  <option value="Pilates Cadillac">Pilates Cadillac</option>
                  <option value="Yoga">Yoga Hatha / Vinyasa</option>
                  <option value="Yoga en Silla">Yoga en Silla</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase">Nivel</label>
                <select
                  value={pyLevel}
                  onChange={(e) => setPyLevel(e.target.value as typeof pyLevel)}
                  className={`w-full rounded-xl border px-2.5 py-2 text-xs ${inputSurface}`}
                >
                  <option value="Inicial">Inicial</option>
                  <option value="Intermedio">Intermedio</option>
                  <option value="Avanzado">Avanzado</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase">Duración (min)</label>
                <input
                  type="number"
                  min={25}
                  max={90}
                  value={pyDuration}
                  onChange={(e) => setPyDuration(Number(e.target.value))}
                  className={`w-full rounded-xl border px-2.5 py-2 text-xs tabular-nums ${inputSurface}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-center">
              <div>
                <label className="text-[11px] font-bold uppercase">Props disponibles</label>
                <input
                  type="text"
                  value={pyPropsCsv}
                  onChange={(e) => setPyPropsCsv(e.target.value)}
                  className={`w-full rounded-xl border px-2.5 py-2 text-xs ${inputSurface}`}
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold pt-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pyDiscomfort}
                  onChange={(e) => setPyDiscomfort(e.target.checked)}
                />
                Molestia declarada (Adaptar + sugerir Salud)
              </label>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span>
                  Entrada: {pyResult.warmupMin}m · Bloque central: {pyResult.mainMin}m · Calma:{' '}
                  {pyResult.cooldownMin}m
                </span>
              </div>
              {pyResult.blocks.map((b, idx) => (
                <div key={`${b.name}_${idx}`} className={`rounded-lg border p-2.5 text-xs ${cardSurface}`}>
                  <div className="flex justify-between font-bold">
                    <span>{b.name}</span>
                    <span className="tabular-nums text-[#C83246]">{b.minutes} min</span>
                  </div>
                  <p className={`text-[11px] ${mutedText}`}>
                    Resortes/Respiración: {b.springsOrBreath} · Prop: {b.propAdaptation}
                  </p>
                </div>
              ))}
              <p className={`text-[11px] font-medium ${pyResult.healthReferralRecommended ? 'text-amber-400' : mutedText}`}>
                {pyResult.safetyBoundaryNote}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  handleSaveCalculatorAsRecord(
                    pyModality.startsWith('Pilates') ? 'AX-10-003' : 'AX-10-011',
                    `${pyModality} ${pyLevel} (${pyDuration}m)`,
                    pyModality,
                    {
                      modality: pyModality,
                      level: pyLevel,
                      durationMin: pyDuration,
                      discomfortFlag: pyDiscomfort,
                      blocksCount: pyResult.blocks.length,
                    }
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#C83246] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#A8273A] whitespace-nowrap shrink-0"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Guardar en Estudio
              </button>
              <button
                type="button"
                onClick={() =>
                  handlePublishBooking(
                    `${pyModality} · ${pyLevel}`,
                    pyModality.includes('Reformer') ? 'Estudio Reformer' : 'Sala Calma',
                    pyModality.includes('Reformer') ? 8 : 18,
                    pyResult.safetyBoundaryNote
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 px-3.5 py-2 text-xs font-bold hover:border-[#C83246] whitespace-nowrap shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                Publicar en Turnos
              </button>
            </div>
          </div>

          {/* Indoor Cycling FTP / RPM / Bike Capacity Simulator */}
          <div className={`rounded-xl border p-4 space-y-3.5 ${subSurface}`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bike className="w-4 h-4 text-orange-400" />
                <h4 className="text-sm font-extrabold">
                  Simulador de Ciclismo Indoor (%FTP, RPM, Vatios & Kcal)
                </h4>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div className="col-span-2 sm:col-span-1">
                <label className="text-[11px] font-bold uppercase">Ruta / Perfil</label>
                <select
                  value={cycProfileId}
                  onChange={(e) => setCycProfileId(e.target.value)}
                  className={`w-full rounded-xl border px-2.5 py-2 text-xs ${inputSurface}`}
                >
                  {STAGE10_CYCLING_PROFILES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase">FTP Ref. (W)</label>
                <input
                  type="number"
                  min={90}
                  max={450}
                  value={cycFtp}
                  onChange={(e) => setCycFtp(Number(e.target.value))}
                  className={`w-full rounded-xl border px-2.5 py-2 text-xs tabular-nums ${inputSurface}`}
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase">Duración (min)</label>
                <input
                  type="number"
                  min={25}
                  max={90}
                  value={cycDuration}
                  onChange={(e) => setCycDuration(Number(e.target.value))}
                  className={`w-full rounded-xl border px-2.5 py-2 text-xs tabular-nums ${inputSurface}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-bold uppercase">Nivel Grupo</label>
                <select
                  value={cycLevel}
                  onChange={(e) => setCycLevel(e.target.value as typeof cycLevel)}
                  className={`w-full rounded-xl border px-2.5 py-2 text-xs ${inputSurface}`}
                >
                  <option value="Inicial">Inicial</option>
                  <option value="Intermedio">Intermedio</option>
                  <option value="Avanzado">Avanzado</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase">Bicis Activas</label>
                <input
                  type="number"
                  min={4}
                  max={50}
                  value={cycBikeCount}
                  onChange={(e) => setCycBikeCount(Number(e.target.value))}
                  className={`w-full rounded-xl border px-2.5 py-2 text-xs tabular-nums ${inputSurface}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className={`rounded-lg border p-2 ${cardSurface}`}>
                <p className={`text-[10px] ${mutedText}`}>Estimado Kcal</p>
                <p className="text-sm font-black tabular-nums">{cycResult.estimatedKcal}</p>
              </div>
              <div className={`rounded-lg border p-2 ${cardSurface}`}>
                <p className={`text-[10px] ${mutedText}`}>Música sugerida</p>
                <p className="text-sm font-black tabular-nums">{cycResult.recommendedBpmBand}</p>
              </div>
              <div className={`rounded-lg border p-2 ${cardSurface}`}>
                <p className={`text-[10px] ${mutedText}`}>Bloques</p>
                <p className="text-sm font-black tabular-nums">{cycResult.blocks.length}</p>
              </div>
            </div>

            <div className="space-y-1.5">
              {cycResult.blocks.map((blk, i) => (
                <div key={`${blk.label}_${i}`} className={`rounded-lg border p-2 text-xs ${cardSurface}`}>
                  <div className="flex justify-between font-bold">
                    <span>
                      {blk.label} ({blk.durationMin}m)
                    </span>
                    <span className="tabular-nums text-orange-400">
                      {blk.targetWatts}W · {blk.targetRpm} · RPE {blk.rpeTarget}
                    </span>
                  </div>
                  <p className={`text-[11px] ${mutedText}`}>
                    {blk.ftpZone} · Resistencia: {blk.resistanceHint}
                  </p>
                </div>
              ))}
              <p className={`text-[11px] ${mutedText}`}>{cycResult.levelCadenceAdjustment}</p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  handleSaveCalculatorAsRecord('AX-10-021', cycResult.profileName, 'Ciclismo Indoor', {
                    profileName: cycResult.profileName,
                    totalMinutes: cycResult.durationMin,
                    avgFtpPct: 84,
                    estimatedKcal: cycResult.estimatedKcal,
                    sessionRpe: 8,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#C83246] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#A8273A] whitespace-nowrap shrink-0"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Guardar Perfil de Ciclismo
              </button>
              <button
                type="button"
                onClick={() =>
                  handlePublishBooking(
                    cycResult.profileName,
                    'Sala Cycling LED',
                    cycBikeCount,
                    `${cycResult.recommendedBpmBand} · ${cycResult.levelCadenceAdjustment}`
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 px-3.5 py-2 text-xs font-bold hover:border-[#C83246] whitespace-nowrap shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                Publicar en Turnos
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: FUNCTIONAL CIRCUIT + DANCE CHOREO 32-COUNT + ROOM LAYOUT */}
      {activeTab === 'funcional_ritmos_salas' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Functional Circuit & Rotation Designer */}
          <div className={`rounded-xl border p-4 space-y-3 ${subSurface}`}>
            <div className="flex items-center gap-2">
              <Dumbbell className="w-4 h-4 text-[#C83246]" />
              <h4 className="text-sm font-extrabold">Circuito Funcional & Rotación</h4>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-bold uppercase">Estaciones</label>
                <input
                  type="number"
                  min={3}
                  max={10}
                  value={fnStations}
                  onChange={(e) => setFnStations(Number(e.target.value))}
                  className={`w-full rounded-lg border px-2.5 py-1.5 text-xs tabular-nums ${inputSurface}`}
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase">Vueltas</label>
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={fnRounds}
                  onChange={(e) => setFnRounds(Number(e.target.value))}
                  className={`w-full rounded-lg border px-2.5 py-1.5 text-xs tabular-nums ${inputSurface}`}
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase">Trabajo / Pausa (s)</label>
                <div className="flex gap-1">
                  <input
                    type="number"
                    value={fnWorkSec}
                    onChange={(e) => setFnWorkSec(Number(e.target.value))}
                    className={`w-1/2 rounded-lg border px-2 py-1.5 text-xs tabular-nums ${inputSurface}`}
                  />
                  <input
                    type="number"
                    value={fnRestSec}
                    onChange={(e) => setFnRestSec(Number(e.target.value))}
                    className={`w-1/2 rounded-lg border px-2 py-1.5 text-xs tabular-nums ${inputSurface}`}
                  />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase">Alumnos / m² Zona</label>
                <div className="flex gap-1">
                  <input
                    type="number"
                    value={fnParticipants}
                    onChange={(e) => setFnParticipants(Number(e.target.value))}
                    className={`w-1/2 rounded-lg border px-2 py-1.5 text-xs tabular-nums ${inputSurface}`}
                  />
                  <input
                    type="number"
                    value={fnZoneArea}
                    onChange={(e) => setFnZoneArea(Number(e.target.value))}
                    className={`w-1/2 rounded-lg border px-2 py-1.5 text-xs tabular-nums ${inputSurface}`}
                  />
                </div>
              </div>
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase">Sustitución si falta material</label>
              <input
                type="text"
                value={fnMissingEquip}
                onChange={(e) => setFnMissingEquip(e.target.value)}
                placeholder="Ej. Kettlebell o Soga"
                className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
              />
            </div>

            <div className={`rounded-lg border p-2.5 text-xs space-y-1 ${cardSurface}`}>
              <p className="font-bold">
                Total: {fnResult.totalDurationMin}m · Ratio {fnResult.workRestRatio} ·{' '}
                {fnResult.spacePerPersonM2} m²/persona
              </p>
              <p className={`text-[11px] ${fnResult.spaceSafetyOk ? 'text-emerald-400' : 'text-rose-400'}`}>
                {fnResult.highDensityProtocol} ({fnResult.spaceSafetyOk ? 'Espacio seguro' : 'Reducir cupo'})
              </p>
              <div className="space-y-1 max-h-40 overflow-y-auto pt-1">
                {fnResult.stationsPlan.map((st) => (
                  <div key={st.slot} className="text-[11px] border-t border-zinc-800/40 pt-1">
                    <strong>
                      E{st.slot}: {st.name}
                    </strong>{' '}
                    ({st.equipment})
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                handleSaveCalculatorAsRecord(
                  'AX-10-031',
                  `Circuito ${fnStations} Estaciones ${fnWorkSec}/${fnRestSec}s x ${fnRounds}`,
                  'Entrenamiento Funcional Grupo',
                  {
                    stationCount: fnStations,
                    rounds: fnRounds,
                    workSec: fnWorkSec,
                    restSec: fnRestSec,
                  }
                )
              }
              className="w-full rounded-xl bg-[#C83246] py-2 text-xs font-bold text-white hover:bg-[#A8273A]"
            >
              Guardar Circuito
            </button>
          </div>

          {/* Dance 32-Count Choreo & Impact Builder */}
          <div className={`rounded-xl border p-4 space-y-3 ${subSurface}`}>
            <div className="flex items-center gap-2">
              <Music className="w-4 h-4 text-pink-400" />
              <h4 className="text-sm font-extrabold">Ritmos 8/32 Tiempos & Bajo Impacto</h4>
            </div>
            <div className="space-y-2">
              <input
                type="text"
                value={danceTitle}
                onChange={(e) => setDanceTitle(e.target.value)}
                className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
              />
              <select
                value={danceFormat}
                onChange={(e) => setDanceFormat(e.target.value)}
                className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
              >
                {STAGE10_DANCE_FORMATS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  value={danceBpm}
                  onChange={(e) => setDanceBpm(Number(e.target.value))}
                  className={`rounded-lg border px-2 py-1.5 text-xs tabular-nums ${inputSurface}`}
                />
                <input
                  type="number"
                  value={danceDuration}
                  onChange={(e) => setDanceDuration(Number(e.target.value))}
                  className={`rounded-lg border px-2 py-1.5 text-xs tabular-nums ${inputSurface}`}
                />
                <select
                  value={danceDiff}
                  onChange={(e) => setDanceDiff(e.target.value as typeof danceDiff)}
                  className={`rounded-lg border px-2 py-1.5 text-xs ${inputSurface}`}
                >
                  <option value="Básica">Básica</option>
                  <option value="Intermedia">Intermedia</option>
                  <option value="Avanzada">Avanzada</option>
                </select>
              </div>
            </div>

            <div className={`rounded-lg border p-2.5 text-xs space-y-1.5 ${cardSurface}`}>
              <p className="font-bold text-pink-400">
                {danceResult.totalBlocks32Count} bloques de 32 tiempos · ~{danceResult.estimatedTracksNeeded} pistas
              </p>
              {danceResult.segments.map((seg) => (
                <div key={seg.phase} className="text-[11px] border-t border-zinc-800/40 pt-1">
                  <strong>
                    {seg.phase} ({seg.minutes}m · {seg.bpmBand})
                  </strong>
                  <p className={mutedText}>Bajo impacto: {seg.lowImpactVariant}</p>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                handleSaveCalculatorAsRecord(
                  'AX-10-042',
                  `${danceTitle} (${danceBpm} BPM)`,
                  'Danza Fitness & Ritmos',
                  {
                    bpm: danceBpm,
                    countsPerBlock: '4 frases de 8 (32 tiempos)',
                    segmentsCount: danceResult.segments.length,
                  }
                )
              }
              className="w-full rounded-xl bg-pink-600 py-2 text-xs font-bold text-white hover:bg-pink-500"
            >
              Guardar Coreografía
            </button>
          </div>

          {/* Studio Room Capacity & Mats/Bikes Layout Map */}
          <div className={`rounded-xl border p-4 space-y-3 ${subSurface}`}>
            <div className="flex items-center gap-2">
              <LayoutGrid className="w-4 h-4 text-sky-400" />
              <h4 className="text-sm font-extrabold">Mapa de Sala, Mats & Capacidad Segura</h4>
            </div>
            <div className="space-y-2">
              <select
                value={roomTypeId}
                onChange={(e) => setRoomTypeId(e.target.value)}
                className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
              >
                {STAGE10_STUDIO_LAYOUT_STANDARDS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label} ({s.m2PerPerson} m²/pers)
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[10px] font-bold">Ancho (m)</label>
                  <input
                    type="number"
                    value={roomWidth}
                    onChange={(e) => setRoomWidth(Number(e.target.value))}
                    className={`w-full rounded-lg border px-2 py-1.5 text-xs tabular-nums ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold">Largo (m)</label>
                  <input
                    type="number"
                    value={roomLength}
                    onChange={(e) => setRoomLength(Number(e.target.value))}
                    className={`w-full rounded-lg border px-2 py-1.5 text-xs tabular-nums ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold">Cupo pedido</label>
                  <input
                    type="number"
                    value={roomRequestedSpots}
                    onChange={(e) => setRoomRequestedSpots(Number(e.target.value))}
                    className={`w-full rounded-lg border px-2 py-1.5 text-xs tabular-nums ${inputSurface}`}
                  />
                </div>
              </div>
            </div>

            <div className={`rounded-lg border p-2.5 text-xs space-y-1.5 ${cardSurface}`}>
              <p className="font-bold">
                Superficie: {roomResult.areaM2} m² · Máximo seguro: {roomResult.recommendedMaxCapacity} lugares
              </p>
              <p className={roomResult.withinSafeCapacity ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                {roomResult.withinSafeCapacity
                  ? `Grilla sugerida: ${roomResult.rows} filas x ${roomResult.spotsPerRow} lugares`
                  : `Excede capacidad segura (máx ${roomResult.recommendedMaxCapacity})`}
              </p>
              <p className={`text-[11px] ${mutedText}`}>
                Ventana de higiene entre turnos: {roomResult.sanitizingMinutesBetweenClasses} min
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                handleSaveCalculatorAsRecord(
                  'AX-10-071',
                  `Mapa ${roomResult.roomLabel} (${roomResult.recommendedMaxCapacity} lugares)`,
                  'Salas & Materiales',
                  {
                    roomName: roomResult.roomLabel,
                    spotsCount: roomResult.recommendedMaxCapacity,
                    areaM2: roomResult.areaM2,
                  }
                )
              }
              className="w-full rounded-xl bg-sky-600 py-2 text-xs font-bold text-white hover:bg-sky-500"
            >
              Guardar Mapa de Sala
            </button>
          </div>
        </div>
      )}

      {/* TAB 4: INSTRUCTORS / WORKSHOP CERTIFICATE PDF / STUDIO PROFITABILITY ARS$ */}
      {activeTab === 'instructores_estudio' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Substitute & Waitlist Finder */}
            <div className={`rounded-xl border p-4 space-y-3 ${subSurface}`}>
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-indigo-400" />
                <h4 className="text-sm font-extrabold">Suplencias, Tope Horario & Lista de Espera</h4>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={subDiscipline}
                  onChange={(e) => setSubDiscipline(e.target.value)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                />
                <input
                  type="text"
                  value={subWindow}
                  onChange={(e) => setSubWindow(e.target.value)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                />
                <div>
                  <label className="text-[10px] font-bold">Horas asignadas</label>
                  <input
                    type="number"
                    value={subAssignedHours}
                    onChange={(e) => setSubAssignedHours(Number(e.target.value))}
                    className={`w-full rounded-lg border px-2 py-1.5 text-xs tabular-nums ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold">Tope semanal</label>
                  <input
                    type="number"
                    value={subMaxCapHours}
                    onChange={(e) => setSubMaxCapHours(Number(e.target.value))}
                    className={`w-full rounded-lg border px-2 py-1.5 text-xs tabular-nums ${inputSurface}`}
                  />
                </div>
              </div>
              <div className={`rounded-lg border p-2.5 text-xs space-y-1.5 ${cardSurface}`}>
                <p className="font-bold">
                  Estado docente:{' '}
                  <span className={subResult.capStatus === 'Dentro de tope' ? 'text-emerald-400' : 'text-rose-400'}>
                    {subResult.capStatus}
                  </span>
                </p>
                <p className={`text-[11px] ${mutedText}`}>Backup sugerido: {subResult.backupClassTitle}</p>
                <p className="text-[11px] font-semibold">
                  Suplentes disponibles ({subResult.eligibleSubstitutes.length}):{' '}
                  {subResult.eligibleSubstitutes.map((s) => `${s.name} (${s.remainingHours}h)`).join(', ') || 'Sin disponibles'}
                </p>
              </div>
            </div>

            {/* Workshop Certificate PDF (AX-10-089) */}
            <div className={`rounded-xl border p-4 space-y-3 ${subSurface}`}>
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-400" />
                <h4 className="text-sm font-extrabold">Certificado de Taller</h4>
              </div>
              <div className="space-y-2">
                <input
                  type="text"
                  value={certParticipant}
                  onChange={(e) => setCertParticipant(e.target.value)}
                  placeholder="Participante"
                  className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                />
                <input
                  type="text"
                  value={certWorkshop}
                  onChange={(e) => setCertWorkshop(e.target.value)}
                  placeholder="Nombre del taller"
                  className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                />
                <input
                  type="number"
                  value={certHours}
                  onChange={(e) => setCertHours(Number(e.target.value))}
                  className={`w-full rounded-lg border px-2.5 py-1.5 text-xs tabular-nums ${inputSurface}`}
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  exportWorkshopCertificatePDF({
                    institutionName: activeInstitution.name,
                    participantName: certParticipant,
                    workshopTitle: certWorkshop,
                    hoursCompleted: certHours,
                    instructorName: responsibleName,
                    dateISO: new Date().toISOString().slice(0, 10),
                  })
                }
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-400"
              >
                <Download className="w-3.5 h-3.5" />
                Emitir Certificado PDF
              </button>
            </div>

            {/* Studio Profitability ARS$ Calculator */}
            <div className={`rounded-xl border p-4 space-y-3 ${subSurface}`}>
              <div className="flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-emerald-400" />
                <h4 className="text-sm font-extrabold">Rentabilidad por Formato (ARS$)</h4>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={profFormat}
                  onChange={(e) => setProfFormat(e.target.value)}
                  className={`col-span-2 rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                />
                <div>
                  <label className="text-[10px] font-bold">Asist. prom / Cupo</label>
                  <div className="flex gap-1">
                    <input
                      type="number"
                      value={profAvgAtt}
                      onChange={(e) => setProfAvgAtt(Number(e.target.value))}
                      className={`w-1/2 rounded-lg border px-2 py-1.5 text-xs tabular-nums ${inputSurface}`}
                    />
                    <input
                      type="number"
                      value={profCap}
                      onChange={(e) => setProfCap(Number(e.target.value))}
                      className={`w-1/2 rounded-lg border px-2 py-1.5 text-xs tabular-nums ${inputSurface}`}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-bold">Ticket ARS$</label>
                  <input
                    type="number"
                    value={profFeeArs}
                    onChange={(e) => setProfFeeArs(Number(e.target.value))}
                    className={`w-full rounded-lg border px-2 py-1.5 text-xs tabular-nums ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold">Honorario ARS$</label>
                  <input
                    type="number"
                    value={profInstrArs}
                    onChange={(e) => setProfInstrArs(Number(e.target.value))}
                    className={`w-full rounded-lg border px-2 py-1.5 text-xs tabular-nums ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold">Desgaste Props</label>
                  <input
                    type="number"
                    value={profWearArs}
                    onChange={(e) => setProfWearArs(Number(e.target.value))}
                    className={`w-full rounded-lg border px-2 py-1.5 text-xs tabular-nums ${inputSurface}`}
                  />
                </div>
              </div>

              {isLeader ? (
                <div className={`rounded-lg border p-2.5 text-xs space-y-1 ${cardSurface}`}>
                  <p className="font-bold text-emerald-400 tabular-nums">
                    Margen Neto: ARS$ {profResult.netMarginArs.toLocaleString('es-AR')} ({profResult.marginPct}%)
                  </p>
                  <p className={`text-[11px] tabular-nums ${mutedText}`}>
                    Ocupación: {profResult.occupancyPct}% · Punto de equilibrio: {profResult.breakEvenAttendees} alumnos ·{' '}
                    {profResult.healthSignal}
                  </p>
                </div>
              ) : (
                <p className={`text-[11px] ${mutedText}`}>
                  Los valores financieros netos ARS$ están restringidos a Dirección / Dueño del Estudio.
                </p>
              )}
            </div>
          </div>

          {/* Studio Occupancy & Margin Chart */}
          <div className={`rounded-xl border p-4 space-y-3 ${subSurface}`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#C83246]" />
                <h4 className="text-sm font-extrabold">Ocupación (%) por Disciplina de Estudio</h4>
              </div>
              <span className={`text-[11px] ${mutedText}`}>{STAGE10_LOCAL_ANALYTICS_NOTICE}</span>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.occupancyByDiscipline}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#27272a' : '#e4e4e7'} />
                  <XAxis dataKey="discipline" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="occupancyPct" name="Ocupación %" fill="#C83246" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: CATÁLOGO DE FUNCIONES */}
      {activeTab === 'auditoria' && showAuditMatrix && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className={`text-xs font-semibold ${mutedText}`}>
              Funciones disponibles en el estudio ({filteredAuditList.length})
            </p>
            <input
              type="text"
              value={auditSearch}
              onChange={(e) => setAuditSearch(e.target.value)}
              placeholder="Filtrar funciones..."
              className={`rounded-xl border px-3 py-1.5 text-xs ${inputSurface}`}
            />
          </div>

          <div className="overflow-x-auto rounded-xl border border-[var(--sp-border)]">
            <table className="sp-modern-table w-full text-left text-xs">
              <thead>
                <tr>
                  <th className="px-3 py-2">Capacidad</th>
                  <th className="px-3 py-2">Módulo Ancla</th>
                  <th className="px-3 py-2">Descripción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--sp-border)]">
                {filteredAuditList.map((c) => (
                  <tr key={c.code} className="hover:bg-[var(--sp-surface-3)]">
                    <td className="px-3 py-2 font-semibold">{c.title}</td>
                    <td className="px-3 py-2 whitespace-nowrap font-mono text-[11px]">{c.hostModuleId}</td>
                    <td className={`px-3 py-2 text-[11px] ${mutedText}`}>{c.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Batch Import Preview Modal */}
      {showBatchModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className={`w-full max-w-2xl rounded-2xl border p-5 space-y-4 ${cardSurface}`}>
            <div className="flex items-center justify-between">
              <h4 className="text-base font-black">
                Carga Masiva — {activeCap.title} (Vista Previa + Idempotencia)
              </h4>
              <button type="button" onClick={() => setShowBatchModal(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className={`text-xs ${mutedText}`}>
              Formato por línea: <code>Título | Sede | Disciplina | Instructor | Participante</code>
            </p>
            <textarea
              rows={5}
              value={batchRaw}
              onChange={(e) => setBatchRaw(e.target.value)}
              className={`w-full rounded-xl border p-3 text-xs font-mono ${inputSurface}`}
            />
            {batchPreview && (
              <div className={`rounded-xl border p-3 text-xs space-y-1 ${subSurface}`}>
                <p className="font-bold text-emerald-400">Válidas: {batchPreview.validRows.length}</p>
                <p className="font-bold text-rose-400">Con errores: {batchPreview.invalidRows.length}</p>
                {batchPreview.invalidRows.map((e) => (
                  <p key={e.rowNumber} className="text-[11px] text-rose-300">
                    Fila {e.rowNumber}: {e.errors.join(', ')}
                  </p>
                ))}
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={handleBatchDryRun}
                className="rounded-xl border border-zinc-700 px-3.5 py-2 text-xs font-bold hover:border-[#C83246]"
              >
                Simular Dry-Run
              </button>
              <button
                type="button"
                disabled={batchLoading || !batchPreview || batchPreview.validRows.length === 0}
                onClick={handleBatchCommit}
                className="rounded-xl bg-[#C83246] px-4 py-2 text-xs font-bold text-white disabled:opacity-40"
              >
                {batchLoading ? 'Procesando...' : 'Confirmar Lote'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
