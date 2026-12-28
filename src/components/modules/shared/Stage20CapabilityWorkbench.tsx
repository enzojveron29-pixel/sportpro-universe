import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  ClipboardCheck,
  Compass,
  Download,
  FileSpreadsheet,
  History,
  Lock,
  Plus,
  Search,
  Send,
  Shield,
  ShieldAlert,
  Sparkles,
  Tent,
  Trash2,
  Trees,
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
  ATHLONIX_STAGE20_CAPABILITIES,
  ATHLONIX_STAGE20_CATEGORIES,
  STAGE20_AGE_AUTONOMY_TIERS,
  STAGE20_CAMP_ZONES,
  STAGE20_GEODATA_PROTECTION_NOTICE,
  STAGE20_LOCAL_ANALYTICS_NOTICE,
  STAGE20_NON_CLINICAL_BOUNDARY_NOTICE,
  STAGE20_WEATHER_CONDITIONS,
  type Ax20CapabilityProfile,
  type Ax20CategoryId,
  getStage20Capability,
} from '../../../data/athlonixStage20Catalog';
import {
  appendStage20AccessLogPure,
  appendStage20CorrectionOnServer,
  appendStage20CorrectionPure,
  buildStage20BatchPreviewPure,
  canSyncStage20ToFirestore,
  canWriteStage20RecordPure,
  closeAndLockStage20RecordPure,
  computeStage20AnalyticsPure,
  computeStage20DerivedMetricsPure,
  deleteStage20RecordFromFirestore,
  deleteStage20RecordOnServer,
  evaluateFamilyCommsAndSeasonEvalPure,
  evaluateGearFirstAidAndConsumablesPure,
  evaluateGroupRatioAndPickupSafetyPure,
  evaluateLodgingDiningAndEcoWastePure,
  evaluateRouteWeatherAndContingencyPure,
  executeStage20BulkServer,
  exportStage20ExcursionSheetPDF,
  exportStage20MinimizedCSV,
  exportStage20MinimizedPDF,
  fetchStage20ServerRecords,
  isDerivedViewerStage20Pure,
  isLeadershipStage20Pure,
  loadCampColonyOperationalBridge,
  loadStage20LocalRecords,
  lockStage20RecordOnServer,
  maskDniStage20Pure,
  sanitizeStage20RecordForViewerPure,
  saveStage20LocalRecords,
  saveStage20ServerRecord,
  subscribeStage20RecordsFromFirestore,
  transitionStage20RecordOnServer,
  transitionStage20WorkflowPure,
  upsertStage20RecordToFirestore,
  validateStage20DraftPure,
  type Stage20BatchPreviewResult,
  type Stage20BatchRowInput,
  type Stage20OperationalBridgeSnapshot,
  type Stage20Record,
} from '../../../lib/athlonixStage20Service';

export interface Stage20CapabilityWorkbenchProps {
  defaultCategoryIds?: Ax20CategoryId[];
  lockedCapabilityCodes?: string[];
  showAuditMatrix?: boolean;
  compactMode?: boolean;
  title?: string;
  subtitle?: string;
}

type WorkbenchTabId = 'registro' | 'calculadoras' | 'lotes_puente' | 'auditoria';
type CalcSubTab =
  | 'group_ratio'
  | 'route_weather'
  | 'gear_firstaid'
  | 'lodging_eco'
  | 'season_eval';

const SEVERITY_STYLE: Record<'ok' | 'warning' | 'alert', string> = {
  ok: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-500',
  warning: 'border-amber-500/35 bg-amber-500/10 text-amber-500',
  alert: 'border-rose-500/40 bg-rose-500/10 text-rose-500',
};

const PRIVACY_LABEL: Record<string, string> = {
  camp_participant_shared: 'Participante & Colonia Compartido',
  camp_group_ops: 'Operación Grupos & Custodia',
  camp_route_safety: 'Rutas, Salidas & Contingencia',
  camp_equipment_ops: 'Equipamiento & Botiquín',
  camp_lodging_ops: 'Alojamiento, Comedor & Convivencia',
  camp_allergy_health_guarded: 'Alergias / Alimentación (Validación Prof.)',
  family_minor_safeguarding: 'Salvaguarda Menores & Familias',
  camp_direction_private: 'Reservado Dirección Campamento',
};

const DISCIPLINES_STAGE20 = [
  'Colonia y Vida en la Naturaleza',
  'Campamento Educativo y Recreativo',
  'Trekking y Senderismo Formativo',
  'Actividades Acuáticas Supervisadas',
  'Educación Ambiental y Sin Rastro',
  'Juegos Cooperativos y Aventura Segura',
];

export const Stage20CapabilityWorkbench: React.FC<Stage20CapabilityWorkbenchProps> = ({
  defaultCategoryIds,
  lockedCapabilityCodes,
  showAuditMatrix = true,
  compactMode = false,
  title = 'Colonias, Campamentos, Educación Ambiental, Salidas al Aire Libre y Recreación',
  subtitle = 'Suite operativa determinística sin IA paga para inscripciones con autorización de menores, programación, ratios y retiros seguros, rutas con checkpoints, contingencias climáticas, equipamiento y botiquín, alojamiento, educación ambiental sin geodatos sensibles y evaluación de temporada.',
}) => {
  const {
    user,
    effectiveRole,
    activeAx02Role,
    activeMembership,
    activeInstitution,
    addNotification,
    logAudit,
  } = useSportPro();

  const institutionId = activeInstitution?.id || 'inst_colonia_norte';
  const institutionName = activeInstitution?.name || 'Colonia & Campamento ATHLONIX';
  const viewerUid = user?.uid || 'local_coord_20';
  const viewerName = user?.displayName || 'Coordinación Colonia & Campamento';
  const effectiveAx02RoleCode = activeAx02Role?.code || activeMembership?.ax02RoleCode;
  const isViewerBlocked = isDerivedViewerStage20Pure(effectiveAx02RoleCode);

  const visibleCapabilities = useMemo(() => {
    let list = ATHLONIX_STAGE20_CAPABILITIES;
    if (lockedCapabilityCodes && lockedCapabilityCodes.length > 0) {
      const set = new Set(lockedCapabilityCodes);
      list = list.filter((c) => set.has(c.code));
    } else if (defaultCategoryIds && defaultCategoryIds.length > 0) {
      const catSet = new Set(defaultCategoryIds);
      list = list.filter((c) => catSet.has(c.categoryId));
    }
    return list;
  }, [defaultCategoryIds, lockedCapabilityCodes]);

  const visibleCategories = useMemo(() => {
    const ids = new Set(visibleCapabilities.map((c) => c.categoryId));
    return ATHLONIX_STAGE20_CATEGORIES.filter((c) => ids.has(c.id));
  }, [visibleCapabilities]);

  const [activeTab, setActiveTab] = useState<WorkbenchTabId>('registro');
  const [selectedCategory, setSelectedCategory] = useState<Ax20CategoryId | 'ALL'>(
    visibleCategories.length === 1 ? visibleCategories[0].id : 'ALL'
  );
  const [selectedCapCode, setSelectedCapCode] = useState<string>(
    visibleCapabilities[0]?.code ?? 'AX-20-001'
  );
  const [records, setRecords] = useState<Stage20Record[]>(() => loadStage20LocalRecords(institutionId));
  const [bridge, setBridge] = useState<Stage20OperationalBridgeSnapshot>(() =>
    loadCampColonyOperationalBridge(institutionId, institutionName)
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [auditSearch, setAuditSearch] = useState('');
  const [catalogCategory, setCatalogCategory] = useState<Ax20CategoryId | 'ALL'>('ALL');
  const [isSaving, setIsSaving] = useState(false);

  // Estado del formulario operativo
  const [sedeName, setSedeName] = useState('Predio Central Cumbre');
  const [campZone, setCampZone] = useState(STAGE20_CAMP_ZONES[0]);
  const [disciplineOrService, setDisciplineOrService] = useState(DISCIPLINES_STAGE20[0]);
  const [responsibleName, setResponsibleName] = useState(viewerName);
  const [turnOrProgram, setTurnOrProgram] = useState('Colonia Verano Turno 1');
  const [groupName, setGroupName] = useState('Grupo Zorros (9-11 años)');
  const [participantName, setParticipantName] = useState('');
  const [participantDni, setParticipantDni] = useState('');
  const [isMinor, setIsMinor] = useState(true);
  const [guardianVerified, setGuardianVerified] = useState(true);
  const [guardianConsentVerified, setGuardianConsentVerified] = useState(true);
  const [outdoorActivityConsentVerified, setOutdoorActivityConsentVerified] = useState(true);
  const [pickupAuthorizedVerified, setPickupAuthorizedVerified] = useState(true);
  const [imageConsentVerified, setImageConsentVerified] = useState(false);
  const [travelCommConsentVerified, setTravelCommConsentVerified] = useState(true);
  const [declaredSource, setDeclaredSource] = useState('');
  const [professionalValidated, setProfessionalValidated] = useState(false);
  const [validatedByName, setValidatedByName] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [payloadValues, setPayloadValues] = useState<Record<string, unknown>>({
    ageTier: STAGE20_AGE_AUTONOMY_TIERS[2],
    participantsCount: 14,
    leadersCount: 2,
    maxRatioLimit: 10,
    weatherCondition: STAGE20_WEATHER_CONDITIONS[0],
    tempC: 23,
    windKmh: 12,
    itemsExpected: 20,
    itemsReturnedOrOk: 20,
    capacityBeds: 12,
    occupiedBeds: 10,
  });

  // Modales
  const [correctionTarget, setCorrectionTarget] = useState<Stage20Record | null>(null);
  const [correctionReason, setCorrectionReason] = useState('');
  const [correctionText, setCorrectionText] = useState('');
  const [historyTarget, setHistoryTarget] = useState<Stage20Record | null>(null);

  // Lotes idempotentes
  const [batchRawText, setBatchRawText] = useState(
    'Predio Central — Parque & Bosque Norte|Grupo Zorros (9-11 años)|Tomás Valdez|Turno 1 Enero\nÁrea de Carpas y Cabañas Sur|Grupo Águilas (12-14 años)||Control de ingreso'
  );
  const [batchPreview, setBatchPreview] = useState<Stage20BatchPreviewResult | null>(null);
  const [batchIdempotencyKey, setBatchIdempotencyKey] = useState(() => `batch20_${Date.now()}`);

  // 5 Calculadoras locales
  const [calcTab, setCalcTab] = useState<CalcSubTab>('group_ratio');
  const [calcAgeTier, setCalcAgeTier] = useState(STAGE20_AGE_AUTONOMY_TIERS[2]);
  const [calcParticipants, setCalcParticipants] = useState(16);
  const [calcLeaders, setCalcLeaders] = useState(2);
  const [calcMaxRatio, setCalcMaxRatio] = useState(10);
  const [calcMinorOk, setCalcMinorOk] = useState(true);
  const [calcPickupOk, setCalcPickupOk] = useState(true);

  const [calcDistKm, setCalcDistKm] = useState(5.2);
  const [calcElevM, setCalcElevM] = useState(140);
  const [calcDiff, setCalcDiff] = useState('Media');
  const [calcWeather, setCalcWeather] = useState(STAGE20_WEATHER_CONDITIONS[0]);
  const [calcTempC, setCalcTempC] = useState(23);
  const [calcWindKmh, setCalcWindKmh] = useState(14);
  const [calcHasPermit, setCalcHasPermit] = useState(true);

  const [calcItemsExp, setCalcItemsExp] = useState(24);
  const [calcItemsOk, setCalcItemsOk] = useState(24);
  const [calcAidExpiry, setCalcAidExpiry] = useState('2027-09-30');
  const [calcRadios, setCalcRadios] = useState(6);
  const [calcGroupsCnt, setCalcGroupsCnt] = useState(5);

  const [calcBedsCap, setCalcBedsCap] = useState(40);
  const [calcBedsOcc, setCalcBedsOcc] = useState(34);
  const [calcWasteKg, setCalcWasteKg] = useState(18);
  const [calcRecycledKg, setCalcRecycledKg] = useState(12);
  const [calcNightDuty, setCalcNightDuty] = useState(2);
  const [calcAllergySource, setCalcAllergySource] = useState('Tutor Legal + Enfermería');

  const [calcCostArs, setCalcCostArs] = useState(1850000);
  const [calcCampDays, setCalcCampDays] = useState(10);
  const [calcEvalParts, setCalcEvalParts] = useState(56);
  const [calcPrevParts, setCalcPrevParts] = useState(48);
  const [calcContParts, setCalcContParts] = useState(44);
  const [calcSatScore, setCalcSatScore] = useState(4.7);

  useEffect(() => {
    setRecords(loadStage20LocalRecords(institutionId));
    setBridge(loadCampColonyOperationalBridge(institutionId, institutionName));
  }, [institutionId, institutionName]);

  useEffect(() => {
    let active = true;
    const unsubFirestore = canSyncStage20ToFirestore()
      ? subscribeStage20RecordsFromFirestore(institutionId, (fsRows) => {
          if (!active || fsRows.length === 0) return;
          setRecords(fsRows);
          saveStage20LocalRecords(institutionId, fsRows);
        })
      : () => {};

    fetchStage20ServerRecords({
      institutionId,
      viewerUid,
      viewerRole: effectiveRole,
      viewerAx02RoleCode: effectiveAx02RoleCode,
    }).then((serverRows) => {
      if (!active || !serverRows || serverRows.length === 0) return;
      setRecords(serverRows);
      saveStage20LocalRecords(institutionId, serverRows);
    });

    return () => {
      active = false;
      unsubFirestore();
    };
  }, [institutionId, viewerUid, effectiveRole, effectiveAx02RoleCode]);

  const selectedCapability: Ax20CapabilityProfile = useMemo(
    () => getStage20Capability(selectedCapCode) ?? visibleCapabilities[0] ?? ATHLONIX_STAGE20_CAPABILITIES[0],
    [selectedCapCode, visibleCapabilities]
  );

  const visibleCapabilitiesForCategory = useMemo(() => {
    if (selectedCategory === 'ALL') return visibleCapabilities;
    return visibleCapabilities.filter((c) => c.categoryId === selectedCategory);
  }, [selectedCategory, visibleCapabilities]);

  useEffect(() => {
    if (
      visibleCapabilitiesForCategory.length > 0 &&
      !visibleCapabilitiesForCategory.some((c) => c.code === selectedCapCode)
    ) {
      setSelectedCapCode(visibleCapabilitiesForCategory[0].code);
    }
  }, [visibleCapabilitiesForCategory, selectedCapCode]);

  const authorizedRecords = useMemo(() => {
    const scopeCodes = new Set(visibleCapabilities.map((c) => c.code));
    return records
      .filter((r) => scopeCodes.has(r.ax20Code))
      .map((r) =>
        sanitizeStage20RecordForViewerPure(r, {
          uid: viewerUid,
          institutionId,
          role: effectiveRole,
          ax02Code: effectiveAx02RoleCode,
        })
      )
      .filter((r): r is Stage20Record => Boolean(r))
      .filter((r) => {
        if (selectedCategory !== 'ALL' && r.categoryId !== selectedCategory) return false;
        if (!searchTerm.trim()) return true;
        const q = searchTerm.toLowerCase();
        return (
          r.ax20Code.toLowerCase().includes(q) ||
          r.disciplineOrService.toLowerCase().includes(q) ||
          r.campZone.toLowerCase().includes(q) ||
          (r.groupName || '').toLowerCase().includes(q) ||
          (r.participantName || '').toLowerCase().includes(q) ||
          r.responsibleName.toLowerCase().includes(q)
        );
      });
  }, [
    records,
    visibleCapabilities,
    viewerUid,
    institutionId,
    effectiveRole,
    effectiveAx02RoleCode,
    selectedCategory,
    searchTerm,
  ]);

  const canWriteSelectedCap = canWriteStage20RecordPure(selectedCapability, {
    role: effectiveRole,
    ax02Code: effectiveAx02RoleCode,
  });
  const isLeader = isLeadershipStage20Pure(effectiveRole, effectiveAx02RoleCode);
  const analytics = useMemo(() => computeStage20AnalyticsPure(authorizedRecords), [authorizedRecords]);
  const chartCategoryData = useMemo(
    () =>
      analytics.byCategory.map((item) => ({
        ...item,
        categoryLabel:
          ATHLONIX_STAGE20_CATEGORIES.find((c) => c.id === item.categoryId)?.shortTitle || 'Área',
      })),
    [analytics.byCategory]
  );

  // Resultados calculadoras locales en vivo
  const groupCalcRes = useMemo(
    () =>
      evaluateGroupRatioAndPickupSafetyPure({
        ageTier: calcAgeTier,
        participantsCount: calcParticipants,
        leadersCount: calcLeaders,
        maxRatioLimit: calcMaxRatio,
        isMinor: true,
        guardianVerified: calcMinorOk,
        guardianConsentVerified: calcMinorOk,
        outdoorActivityConsentVerified: calcMinorOk,
        pickupAuthorizedVerified: calcPickupOk,
      }),
    [calcAgeTier, calcParticipants, calcLeaders, calcMaxRatio, calcMinorOk, calcPickupOk]
  );

  const routeCalcRes = useMemo(
    () =>
      evaluateRouteWeatherAndContingencyPure({
        routeDistanceKm: calcDistKm,
        routeElevationM: calcElevM,
        routeDifficulty: calcDiff,
        weatherCondition: calcWeather,
        tempC: calcTempC,
        windKmh: calcWindKmh,
        hasLeadGuide: true,
        hasBackupGuide: true,
        hasExternalPermit: calcHasPermit,
      }),
    [calcDistKm, calcElevM, calcDiff, calcWeather, calcTempC, calcWindKmh, calcHasPermit]
  );

  const gearCalcRes = useMemo(
    () =>
      evaluateGearFirstAidAndConsumablesPure({
        itemsExpected: calcItemsExp,
        itemsReturnedOrOk: calcItemsOk,
        firstAidExpiryISO: calcAidExpiry,
        radiosAssigned: calcRadios,
        groupsCount: calcGroupsCnt,
      }),
    [calcItemsExp, calcItemsOk, calcAidExpiry, calcRadios, calcGroupsCnt]
  );

  const lodgingCalcRes = useMemo(
    () =>
      evaluateLodgingDiningAndEcoWastePure({
        capacityBeds: calcBedsCap,
        occupiedBeds: calcBedsOcc,
        wasteTotalKg: calcWasteKg,
        recycledKg: calcRecycledKg,
        participantsCount: Math.max(1, calcBedsOcc),
        nightLeadersOnDuty: calcNightDuty,
        requiredNightWatch: 1,
        declaredSource: calcAllergySource,
        hasAllergyNotes: true,
      }),
    [calcBedsCap, calcBedsOcc, calcWasteKg, calcRecycledKg, calcNightDuty, calcAllergySource]
  );

  const seasonCalcRes = useMemo(
    () =>
      evaluateFamilyCommsAndSeasonEvalPure({
        costTotalARS: calcCostArs,
        campDaysCount: calcCampDays,
        participantsCount: calcEvalParts,
        previousSeasonParticipants: calcPrevParts,
        continuingParticipantsCount: calcContParts,
        satisfactionScore: calcSatScore,
      }),
    [calcCostArs, calcCampDays, calcEvalParts, calcPrevParts, calcContParts, calcSatScore]
  );

  const persistRecordsState = (next: Stage20Record[]) => {
    setRecords(next);
    saveStage20LocalRecords(institutionId, next);
  };

  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWriteSelectedCap || isViewerBlocked) {
      addNotification({
        title: 'Solo lectura',
        body: 'Tu rol actual no tiene permisos de escritura para esta función.',
        level: 'warning',
        moduleId: selectedCapability.hostModuleId,
      });
      return;
    }

    const nowISO = new Date().toISOString();
    const cleanSource = declaredSource.trim() || String(payloadValues.declaredSource || '').trim() || undefined;
    const draft: Stage20Record = {
      id: `ax20_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      institutionId,
      ax20Code: selectedCapability.code,
      categoryId: selectedCapability.categoryId,
      sedeName: sedeName.trim(),
      campZone,
      disciplineOrService,
      responsibleName: responsibleName.trim(),
      turnOrProgram: turnOrProgram.trim() || undefined,
      groupName: groupName.trim() || undefined,
      participantName: participantName.trim() || undefined,
      participantUid: participantName.trim() ? viewerUid : undefined,
      participantDniMasked: participantDni.trim() ? maskDniStage20Pure(participantDni) : undefined,
      guardianUid: isMinor ? viewerUid : undefined,
      status: selectedCapability.workflowStates[0] || 'Activo',
      privacyTier: selectedCapability.privacyTier,
      protectionLevel: selectedCapability.protectionLevel,
      isMinor,
      guardianVerified,
      guardianConsentVerified,
      outdoorActivityConsentVerified,
      pickupAuthorizedVerified,
      imageConsentVerified,
      travelCommConsentVerified,
      declaredSource: cleanSource,
      professionalValidated,
      validatedByName: validatedByName.trim() || undefined,
      sensitiveGeodataBlocked: Boolean(selectedCapability.forbidsSensitiveGeodata),
      mediaUrl: mediaUrl.trim() || undefined,
      isLocked: false,
      payload: { ...payloadValues },
      versionNumber: 1,
      corrections: [],
      accessLogs: [],
      history: [
        {
          id: `hist20_${Date.now()}`,
          atISO: nowISO,
          actorUid: viewerUid,
          actorName: viewerName,
          actorRole: effectiveRole,
          action: 'CREATED',
          summary: `Registro creado (${campZone}).`,
        },
      ],
      createdByUid: viewerUid,
      createdByName: viewerName,
      createdByRole: effectiveRole,
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
    };

    const validation = validateStage20DraftPure(draft, selectedCapability);
    if (!validation.valid) {
      addNotification({
        title: `Validación · ${selectedCapability.title}`,
        body: validation.errors[0],
        level: 'critical',
        moduleId: selectedCapability.hostModuleId,
      });
      return;
    }

    draft.derivedMetrics = computeStage20DerivedMetricsPure(draft, selectedCapability);
    const withLog = appendStage20AccessLogPure(
      draft,
      { uid: viewerUid, institutionId, role: effectiveRole, ax02Code: effectiveAx02RoleCode },
      'CREATE_RECORD'
    );

    setIsSaving(true);
    try {
      const serverResp = await saveStage20ServerRecord({
        record: withLog,
        actorUid: viewerUid,
        actorName: viewerName,
        actorRole: effectiveRole,
        actorAx02RoleCode: effectiveAx02RoleCode,
      });
      if (!serverResp.ok) {
        addNotification({
          title: 'Registro rechazado en servidor',
          body: serverResp.error || 'Error validando registro en servidor.',
          level: 'critical',
          moduleId: selectedCapability.hostModuleId,
        });
        return;
      }
      const saved = serverResp.record ?? withLog;
      persistRecordsState([saved, ...records]);
      if (canSyncStage20ToFirestore()) {
        await upsertStage20RecordToFirestore(saved);
      }
      logAudit?.(
        `Registro Guardado: ${selectedCapability.title}`,
        `Institución ${institutionId} · ${campZone} · ${groupName || turnOrProgram}`,
        'info'
      );
      addNotification({
        title: 'Registro guardado',
        body:
          saved.derivedMetrics?.summaryLabel ||
          `${selectedCapability.title} guardado y validado.`,
        level:
          saved.derivedMetrics?.severity === 'alert' || saved.derivedMetrics?.severity === 'warning'
            ? 'warning'
            : 'info',
        moduleId: selectedCapability.hostModuleId,
      });
      setParticipantName('');
      setParticipantDni('');
      setMediaUrl('');
    } finally {
      setIsSaving(false);
    }
  };

  const handleTransition = async (record: Stage20Record, nextStatus: string) => {
    const res = transitionStage20WorkflowPure(record, nextStatus, {
      uid: viewerUid,
      name: viewerName,
      role: effectiveRole,
    });
    if (!res.ok || !res.record) {
      addNotification({
        title: 'Transición bloqueada',
        body: res.error || 'No se pudo actualizar estado.',
        level: 'warning',
        moduleId: selectedCapability.hostModuleId,
      });
      return;
    }
    const serverRes = await transitionStage20RecordOnServer({
      institutionId,
      recordId: record.id,
      nextStatus,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: effectiveAx02RoleCode,
    });
    if (!serverRes.ok) {
      addNotification({
        title: 'Transición denegada por servidor',
        body: serverRes.error || 'Transición denegada.',
        level: 'critical',
        moduleId: selectedCapability.hostModuleId,
      });
      return;
    }
    const updated = serverRes.record ?? res.record;
    persistRecordsState(records.map((r) => (r.id === record.id ? updated : r)));
    if (canSyncStage20ToFirestore()) {
      await upsertStage20RecordToFirestore(updated);
    }
    addNotification({
      title: 'Estado actualizado',
      body: `Estado actualizado a ${nextStatus}.`,
      level: 'info',
      moduleId: selectedCapability.hostModuleId,
    });
  };

  const handleCloseAndLock = async (record: Stage20Record) => {
    const res = closeAndLockStage20RecordPure(record, {
      uid: viewerUid,
      name: viewerName,
      role: effectiveRole,
      ax02Code: effectiveAx02RoleCode,
    });
    if (!res.ok || !res.record) {
      addNotification({
        title: 'Cierre bloqueado',
        body: res.error || 'No se pudo cerrar el registro.',
        level: 'warning',
        moduleId: selectedCapability.hostModuleId,
      });
      return;
    }
    const serverRes = await lockStage20RecordOnServer({
      institutionId,
      recordId: record.id,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: effectiveAx02RoleCode,
    });
    if (!serverRes.ok) {
      addNotification({
        title: 'Cierre rechazado por servidor',
        body: serverRes.error || 'Cierre rechazado.',
        level: 'critical',
        moduleId: selectedCapability.hostModuleId,
      });
      return;
    }
    const updated = serverRes.record ?? res.record;
    persistRecordsState(records.map((r) => (r.id === record.id ? updated : r)));
    if (canSyncStage20ToFirestore()) {
      await upsertStage20RecordToFirestore(updated);
    }
    addNotification({
      title: 'Cierre inmutable',
      body: 'Registro cerrado e inmovilizado.',
      level: 'info',
      moduleId: selectedCapability.hostModuleId,
    });
  };

  const handleSubmitCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!correctionTarget) return;
    const res = appendStage20CorrectionPure(
      correctionTarget,
      { reason: correctionReason, correctionText },
      { uid: viewerUid, name: viewerName, role: effectiveRole, ax02Code: effectiveAx02RoleCode }
    );
    if (!res.ok || !res.record) {
      addNotification({
        title: 'Enmienda inválida',
        body: res.error || 'No se pudo registrar la enmienda.',
        level: 'critical',
        moduleId: selectedCapability.hostModuleId,
      });
      return;
    }
    const serverRes = await appendStage20CorrectionOnServer({
      institutionId,
      recordId: correctionTarget.id,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: effectiveAx02RoleCode,
      reason: correctionReason,
      correctionText,
    });
    if (!serverRes.ok) {
      addNotification({
        title: 'Enmienda rechazada',
        body: serverRes.error || 'Error en servidor.',
        level: 'critical',
        moduleId: selectedCapability.hostModuleId,
      });
      return;
    }
    const updated = serverRes.record ?? res.record;
    persistRecordsState(records.map((r) => (r.id === correctionTarget.id ? updated : r)));
    if (canSyncStage20ToFirestore()) {
      await upsertStage20RecordToFirestore(updated);
    }
    addNotification({
      title: 'Enmienda aditiva guardada',
      body: 'Historial original preservado con nueva enmienda.',
      level: 'info',
      moduleId: selectedCapability.hostModuleId,
    });
    setCorrectionTarget(null);
    setCorrectionReason('');
    setCorrectionText('');
  };

  const handleDeleteRecord = async (record: Stage20Record) => {
    if (record.isLocked) {
      addNotification({
        title: 'Registro inmutable',
        body: 'El registro está cerrado e inmovilizado; utilice Enmienda Aditiva.',
        level: 'warning',
        moduleId: selectedCapability.hostModuleId,
      });
      return;
    }
    const serverRes = await deleteStage20RecordOnServer({
      institutionId,
      recordId: record.id,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: effectiveAx02RoleCode,
    });
    if (!serverRes.ok) {
      addNotification({
        title: 'Eliminación denegada',
        body: serverRes.error || 'Sin permiso para eliminar.',
        level: 'critical',
        moduleId: selectedCapability.hostModuleId,
      });
      return;
    }
    persistRecordsState(records.filter((r) => r.id !== record.id));
    if (canSyncStage20ToFirestore()) {
      await deleteStage20RecordFromFirestore(institutionId, record.id);
    }
    addNotification({
      title: 'Registro eliminado',
      body: 'El registro fue eliminado correctamente.',
      level: 'info',
      moduleId: selectedCapability.hostModuleId,
    });
  };

  const parseBatchRows = (): Stage20BatchRowInput[] => {
    return batchRawText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const parts = line.split('|').map((s) => s?.trim() || '');
        const hasCodePrefix = parts.length >= 5 && /^AX-20-/i.test(parts[0]);
        const code = hasCodePrefix ? parts[0] : selectedCapability.code;
        const [zone, group, participant, notes] = hasCodePrefix ? parts.slice(1) : parts;
        return {
          ax20Code: code || selectedCapability.code,
          sedeName,
          campZone: zone || STAGE20_CAMP_ZONES[0],
          disciplineOrService,
          responsibleName: responsibleName || viewerName,
          turnOrProgram,
          groupName: group || groupName,
          participantName: participant || undefined,
          isMinor: Boolean(participant),
          guardianVerified: Boolean(participant),
          guardianConsentVerified: Boolean(participant),
          outdoorActivityConsentVerified: true,
          pickupAuthorizedVerified: true,
          imageConsentVerified: true,
          travelCommConsentVerified: true,
          declaredSource: 'Carga institucional validada por coordinación',
          payload: { notes: notes || 'Carga masiva idempotente' },
        };
      });
  };

  const handlePreviewBatch = () => {
    const rows = parseBatchRows();
    setBatchPreview(buildStage20BatchPreviewPure(institutionId, rows, records));
  };

  const handleExecuteBatch = async () => {
    const rows = parseBatchRows();
    const preview = buildStage20BatchPreviewPure(institutionId, rows, records);
    setBatchPreview(preview);
    const validRows = rows.filter((_, idx) => preview.items[idx]?.valid);
    if (validRows.length === 0) {
      addNotification({
        title: 'Lote sin filas válidas',
        body: 'Corregí las filas inválidas o duplicadas en la vista previa.',
        level: 'warning',
        moduleId: selectedCapability.hostModuleId,
      });
      return;
    }

    const serverBulk = await executeStage20BulkServer({
      institutionId,
      ax20Code: selectedCapability.code,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: effectiveAx02RoleCode,
      idempotencyKey: batchIdempotencyKey,
      rows: validRows,
    });

    if (serverBulk.skippedDuplicate) {
      addNotification({
        title: 'Idempotencia de lote',
        body: 'Este lote ya fue procesado anteriormente.',
        level: 'info',
        moduleId: selectedCapability.hostModuleId,
      });
      return;
    }

    const nowISO = new Date().toISOString();
    const createdLocal: Stage20Record[] =
      serverBulk.records.length > 0
        ? serverBulk.records
        : validRows.map((row, idx) => {
            const cap = getStage20Capability(row.ax20Code) ?? selectedCapability;
            const rec: Stage20Record = {
              id: `ax20_batch_${Date.now()}_${idx}`,
              institutionId,
              ax20Code: cap.code,
              categoryId: cap.categoryId,
              sedeName: row.sedeName,
              campZone: row.campZone,
              disciplineOrService: row.disciplineOrService,
              responsibleName: row.responsibleName,
              turnOrProgram: row.turnOrProgram,
              groupName: row.groupName,
              participantName: row.participantName,
              isMinor: row.isMinor,
              guardianVerified: row.guardianVerified,
              guardianConsentVerified: row.guardianConsentVerified,
              outdoorActivityConsentVerified: row.outdoorActivityConsentVerified,
              pickupAuthorizedVerified: row.pickupAuthorizedVerified,
              imageConsentVerified: row.imageConsentVerified,
              travelCommConsentVerified: row.travelCommConsentVerified,
              declaredSource: row.declaredSource,
              status: cap.workflowStates[0] || 'Activo',
              privacyTier: cap.privacyTier,
              protectionLevel: cap.protectionLevel,
              payload: row.payload ?? {},
              versionNumber: 1,
              corrections: [],
              accessLogs: [],
              history: [
                {
                  id: `hist20_b_${Date.now()}_${idx}`,
                  atISO: nowISO,
                  actorUid: viewerUid,
                  actorName: viewerName,
                  actorRole: effectiveRole,
                  action: 'BATCH_CREATED',
                  summary: `Alta masiva idempotente (${batchIdempotencyKey}).`,
                },
              ],
              createdByUid: viewerUid,
              createdByName: viewerName,
              createdByRole: effectiveRole,
              createdAtISO: nowISO,
              updatedAtISO: nowISO,
            };
            rec.derivedMetrics = computeStage20DerivedMetricsPure(rec, cap);
            return rec;
          });

    persistRecordsState([...createdLocal, ...records]);
    if (canSyncStage20ToFirestore()) {
      for (const rec of createdLocal) {
        await upsertStage20RecordToFirestore(rec);
      }
    }
    setBatchIdempotencyKey(`batch20_${Date.now()}`);
    addNotification({
      title: 'Lote incorporado',
      body: `${createdLocal.length} registros incorporados en ${institutionName}.`,
      level: 'info',
      moduleId: selectedCapability.hostModuleId,
    });
  };

  const filteredAuditCapabilities = useMemo(() => {
    return ATHLONIX_STAGE20_CAPABILITIES.filter((cap) => {
      if (catalogCategory !== 'ALL' && cap.categoryId !== catalogCategory) return false;
      if (!auditSearch.trim()) return true;
      const q = auditSearch.toLowerCase();
      return (
        cap.title.toLowerCase().includes(q) ||
        cap.categoryTitle.toLowerCase().includes(q) ||
        cap.description.toLowerCase().includes(q)
      );
    });
  }, [catalogCategory, auditSearch]);

  const cardSurface = 'sp-modern-shell text-[var(--sp-text)]';
  const mutedText = 'text-[var(--sp-text-muted)]';
  const inputSurface = 'sp-input text-[var(--sp-text)] placeholder:text-[var(--sp-text-soft)]';

  return (
    <div className={`p-4 md:p-6 space-y-5 ${cardSurface}`}>
      {/* Cabecera e identidad */}
      <div className="sp-modern-header flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 text-xs font-semibold">
              <Tent className="w-3.5 h-3.5" />
              Colonias & Campamentos
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-500 text-xs font-medium">
              <Sparkles className="w-3.5 h-3.5" />
              Motor Local · Cero IA paga
            </span>
            {effectiveAx02RoleCode && (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 text-xs font-medium">
                {activeAx02Role?.title || effectiveAx02RoleCode}
              </span>
            )}
          </div>
          <h3 className="text-lg md:text-xl font-bold tracking-tight">{title}</h3>
          {!compactMode && <p className={`text-xs md:text-sm max-w-4xl ${mutedText}`}>{subtitle}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportStage20MinimizedCSV({
                institutionName,
                records: authorizedRecords,
                viewerUid,
                institutionId,
                viewerRole: effectiveRole,
                viewerAx02Code: effectiveAx02RoleCode,
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-500/30 text-xs font-medium hover:bg-emerald-500/10"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" />
            CSV Minimizado
          </button>
          <button
            type="button"
            onClick={() =>
              exportStage20MinimizedPDF({
                institutionName,
                records: authorizedRecords,
                viewerUid,
                institutionId,
                viewerRole: effectiveRole,
                viewerAx02Code: effectiveAx02RoleCode,
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" />
            PDF Operativo
          </button>
        </div>
      </div>

      {/* Banners obligatorios no clínico + geodatos */}
      <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs space-y-1">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-semibold text-amber-500">{STAGE20_NON_CLINICAL_BOUNDARY_NOTICE}</p>
            <p className={mutedText}>{STAGE20_LOCAL_ANALYTICS_NOTICE}</p>
          </div>
        </div>
      </div>

      {isViewerBlocked ? (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-400">
          El perfil derivado tiene acceso operativo restringido en fichas de colonia, menores y logística de campamento.
        </div>
      ) : (
        <>
          {/* Navegación */}
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'registro', label: 'Operación y Registros', icon: ClipboardCheck },
                { id: 'calculadoras', label: 'Calculadoras de Campamento', icon: Compass },
                { id: 'lotes_puente', label: 'Lotes y Puente Operativo', icon: UploadCloud },
                ...(showAuditMatrix
                  ? [{ id: 'auditoria', label: 'Catálogo de Funciones & KPIs', icon: BarChart3 }]
                  : []),
              ] as Array<{ id: WorkbenchTabId; label: string; icon: React.ComponentType<{ className?: string }> }>
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition border ${
                    isActive
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                      : 'border-slate-500/25 hover:bg-slate-500/10'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* TAB 1: OPERACIÓN Y REGISTROS */}
          {activeTab === 'registro' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
              <form
                onSubmit={handleSaveRecord}
                className="xl:col-span-5 rounded-2xl border border-slate-500/20 p-4 space-y-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold flex items-center gap-1.5">
                    <Plus className="w-4 h-4 text-emerald-500" />
                    Nuevo Registro Operativo
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="text-xs space-y-1">
                    <span className={mutedText}>Área Operativa</span>
                    <select
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value as Ax20CategoryId | 'ALL')}
                      className={`w-full rounded-xl border px-2.5 py-2 text-xs ${inputSurface}`}
                    >
                      {visibleCategories.length > 1 && <option value="ALL">Todas las categorías visibles</option>}
                      {visibleCategories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.title}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-xs space-y-1">
                    <span className={mutedText}>Capacidad exacta</span>
                    <select
                      value={selectedCapability.code}
                      onChange={(e) => setSelectedCapCode(e.target.value)}
                      className={`w-full rounded-xl border px-2.5 py-2 text-xs ${inputSurface}`}
                    >
                      {visibleCapabilitiesForCategory.map((cap) => (
                        <option key={cap.code} value={cap.code}>
                          {cap.title}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-2.5 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-emerald-500">{selectedCapability.title}</span>
                    <span className="text-[11px] opacity-80">{PRIVACY_LABEL[selectedCapability.privacyTier]}</span>
                  </div>
                  <p className={mutedText}>{selectedCapability.description}</p>
                </div>

                {selectedCapability.forbidsSensitiveGeodata && (
                  <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-2.5 text-xs flex items-start gap-2">
                    <Trees className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{STAGE20_GEODATA_PROTECTION_NOTICE.replace(/\s*\(AX-\d{2}-\d{3}\)/g, '')}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="text-xs space-y-1">
                    <span className={mutedText}>Sede / Predio</span>
                    <input
                      value={sedeName}
                      onChange={(e) => setSedeName(e.target.value)}
                      className={`w-full rounded-xl border px-2.5 py-2 text-xs ${inputSurface}`}
                      required
                    />
                  </label>

                  <label className="text-xs space-y-1">
                    <span className={mutedText}>Sector del Predio / Campamento</span>
                    <select
                      value={campZone}
                      onChange={(e) => setCampZone(e.target.value)}
                      className={`w-full rounded-xl border px-2.5 py-2 text-xs ${inputSurface}`}
                    >
                      {STAGE20_CAMP_ZONES.map((z) => (
                        <option key={z} value={z}>
                          {z}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-xs space-y-1">
                    <span className={mutedText}>Modalidad / Disciplina</span>
                    <select
                      value={disciplineOrService}
                      onChange={(e) => setDisciplineOrService(e.target.value)}
                      className={`w-full rounded-xl border px-2.5 py-2 text-xs ${inputSurface}`}
                    >
                      {DISCIPLINES_STAGE20.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-xs space-y-1">
                    <span className={mutedText}>Coordinador / Guía Responsable</span>
                    <input
                      value={responsibleName}
                      onChange={(e) => setResponsibleName(e.target.value)}
                      className={`w-full rounded-xl border px-2.5 py-2 text-xs ${inputSurface}`}
                      required
                    />
                  </label>

                  <label className="text-xs space-y-1">
                    <span className={mutedText}>Turno o Edición</span>
                    <input
                      value={turnOrProgram}
                      onChange={(e) => setTurnOrProgram(e.target.value)}
                      className={`w-full rounded-xl border px-2.5 py-2 text-xs ${inputSurface}`}
                    />
                  </label>

                  <label className="text-xs space-y-1">
                    <span className={mutedText}>Grupo / Delegación</span>
                    <input
                      value={groupName}
                      onChange={(e) => setGroupName(e.target.value)}
                      className={`w-full rounded-xl border px-2.5 py-2 text-xs ${inputSurface}`}
                    />
                  </label>

                  <label className="text-xs space-y-1">
                    <span className={mutedText}>Participante (opcional)</span>
                    <input
                      value={participantName}
                      onChange={(e) => setParticipantName(e.target.value)}
                      placeholder="Nombre completo"
                      className={`w-full rounded-xl border px-2.5 py-2 text-xs ${inputSurface}`}
                    />
                  </label>

                  <label className="text-xs space-y-1">
                    <span className={mutedText}>DNI (se enmascara automático)</span>
                    <input
                      value={participantDni}
                      onChange={(e) => setParticipantDni(e.target.value)}
                      placeholder="Control interno"
                      className={`w-full rounded-xl border px-2.5 py-2 text-xs ${inputSurface}`}
                    />
                  </label>
                </div>

                {/* Campos dinámicos de la capacidad */}
                <div className="space-y-2 pt-1">
                  {selectedCapability.fields.map((field) => {
                    const currentVal = payloadValues[field.key];
                    if (field.type === 'boolean') {
                      return (
                        <label key={field.key} className="flex items-center gap-2 text-xs cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(currentVal)}
                            onChange={(e) =>
                              setPayloadValues((p) => ({ ...p, [field.key]: e.target.checked }))
                            }
                            className="rounded border-slate-500"
                          />
                          <span>{field.label}</span>
                        </label>
                      );
                    }
                    if (field.type === 'select') {
                      return (
                        <label key={field.key} className="block text-xs space-y-1">
                          <span className={mutedText}>{field.label}</span>
                          <select
                            value={String(currentVal ?? field.options?.[0] ?? '')}
                            onChange={(e) =>
                              setPayloadValues((p) => ({ ...p, [field.key]: e.target.value }))
                            }
                            className={`w-full rounded-xl border px-2.5 py-2 text-xs ${inputSurface}`}
                          >
                            {(field.options || []).map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </label>
                      );
                    }
                    if (field.type === 'textarea') {
                      return (
                        <label key={field.key} className="block text-xs space-y-1">
                          <span className={mutedText}>{field.label}</span>
                          <textarea
                            rows={2}
                            value={String(currentVal ?? '')}
                            onChange={(e) =>
                              setPayloadValues((p) => ({ ...p, [field.key]: e.target.value }))
                            }
                            placeholder={field.placeholder}
                            className={`w-full rounded-xl border px-2.5 py-2 text-xs ${inputSurface}`}
                          />
                        </label>
                      );
                    }
                    return (
                      <label key={field.key} className="block text-xs space-y-1">
                        <span className={mutedText}>{field.label}</span>
                        <input
                          type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'}
                          min={field.min}
                          max={field.max}
                          value={String(currentVal ?? '')}
                          onChange={(e) =>
                            setPayloadValues((p) => ({
                              ...p,
                              [field.key]:
                                field.type === 'number' && e.target.value !== ''
                                  ? Number(e.target.value)
                                  : e.target.value,
                            }))
                          }
                          placeholder={field.placeholder}
                          className={`w-full rounded-xl border px-2.5 py-2 text-xs ${inputSurface}`}
                        />
                      </label>
                    );
                  })}
                </div>

                {/* Salvaguarda de menores, fuente declarada y permisos */}
                <div className="rounded-xl border border-slate-500/20 p-3 space-y-2 text-xs">
                  <div className="font-semibold flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-cyan-500" />
                    Salvaguarda de Menores, Consentimientos y Fuente Declarada
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isMinor}
                        onChange={(e) => setIsMinor(e.target.checked)}
                      />
                      <span>Participante menor de edad</span>
                    </label>
                    {isMinor && (
                      <>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={guardianVerified}
                            onChange={(e) => setGuardianVerified(e.target.checked)}
                          />
                          <span>Responsable legal verificado</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={guardianConsentVerified}
                            onChange={(e) => setGuardianConsentVerified(e.target.checked)}
                          />
                          <span>Consentimiento general firmado</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={outdoorActivityConsentVerified}
                            onChange={(e) => setOutdoorActivityConsentVerified(e.target.checked)}
                          />
                          <span>Autorización salida exterior</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={pickupAuthorizedVerified}
                            onChange={(e) => setPickupAuthorizedVerified(e.target.checked)}
                          />
                          <span>Retiro por persona autorizada</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={imageConsentVerified}
                            onChange={(e) => setImageConsentVerified(e.target.checked)}
                          />
                          <span>Consentimiento de imagen</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={travelCommConsentVerified}
                            onChange={(e) => setTravelCommConsentVerified(e.target.checked)}
                          />
                          <span>Autorización viaje & avisos</span>
                        </label>
                      </>
                    )}
                  </div>

                  {selectedCapability.requiresAllergySourceGuard && (
                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2 space-y-1.5">
                      <input
                        value={declaredSource}
                        onChange={(e) => setDeclaredSource(e.target.value)}
                        placeholder="Fuente declarada obligatoria (ej. Tutor legal / Lic. Nutrición)"
                        className={`w-full rounded-xl border px-2.5 py-1.5 text-xs ${inputSurface}`}
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={professionalValidated}
                            onChange={(e) => setProfessionalValidated(e.target.checked)}
                          />
                          <span>Validado por profesional habilitado</span>
                        </label>
                        <input
                          value={validatedByName}
                          onChange={(e) => setValidatedByName(e.target.value)}
                          placeholder="Nombre y matrícula profesional"
                          className={`flex-1 rounded-xl border px-2.5 py-1 text-xs ${inputSurface}`}
                        />
                      </div>
                    </div>
                  )}

                  <input
                    value={mediaUrl}
                    onChange={(e) => setMediaUrl(e.target.value)}
                    placeholder="URL autorización/croquis https://... (opcional)"
                    className={`w-full rounded-xl border px-2.5 py-1.5 text-xs ${inputSurface}`}
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSaving || !canWriteSelectedCap}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold transition"
                >
                  <Send className="w-3.5 h-3.5" />
                  {isSaving ? 'Guardando...' : 'Guardar registro'}
                </button>
              </form>

              {/* Listado operativo */}
              <div className="xl:col-span-7 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Buscar por sector, grupo, participante..."
                      className={`w-full pl-8 pr-3 py-2 rounded-xl border text-xs ${inputSurface}`}
                    />
                  </div>
                  <span className={`text-xs font-medium ${mutedText}`}>
                    {authorizedRecords.length} registros visibles en {institutionName}
                  </span>
                </div>

                <div className="space-y-2.5 max-h-[700px] overflow-y-auto pr-1">
                  {authorizedRecords.map((rec) => {
                    const sev = rec.derivedMetrics?.severity ?? 'ok';
                    const cap = getStage20Capability(rec.ax20Code);
                    const nextWorkflow = cap?.workflowStates.find((st) => st !== rec.status) || 'Validado';
                    return (
                      <div
                        key={rec.id}
                        className="rounded-xl border border-slate-500/20 p-3.5 space-y-2 hover:border-emerald-500/40 transition"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-semibold">{cap?.title || rec.disciplineOrService}</span>
                              {rec.isLocked && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-500/20 text-[10px] font-semibold">
                                  <Lock className="w-2.5 h-2.5" /> Cerrado
                                </span>
                              )}
                              {rec.isMinor && (
                                <span className="px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-400 text-[10px] font-semibold">
                                  Menor {rec.guardianConsentVerified ? 'Consent. OK' : 'Pendiente'}
                                </span>
                              )}
                              {rec.sensitiveGeodataBlocked && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-500 text-[10px] font-semibold">
                                  Sin Geodatos GPS
                                </span>
                              )}
                            </div>
                            <p className={`text-[11px] mt-0.5 ${mutedText}`}>
                              {rec.sedeName} · {rec.campZone} · {rec.responsibleName}
                              {rec.groupName ? ` · ${rec.groupName}` : ''}
                              {rec.participantName ? ` · ${rec.participantName}` : ''}
                              {rec.participantDniMasked ? ` (${rec.participantDniMasked})` : ''}
                            </p>
                          </div>

                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-lg border ${SEVERITY_STYLE[sev]}`}
                          >
                            {rec.status}
                          </span>
                        </div>

                        {rec.derivedMetrics && (
                          <div className={`text-xs px-2.5 py-1.5 rounded-lg border ${SEVERITY_STYLE[sev]}`}>
                            {rec.derivedMetrics.summaryLabel}
                          </div>
                        )}

                        {rec.declaredSource && (
                          <p className="text-[11px] text-amber-500">
                            Fuente declarada: {rec.declaredSource}
                            {rec.validatedByName ? ` · Validado por: ${rec.validatedByName}` : ''}
                          </p>
                        )}

                        {typeof rec.payload?.notes === 'string' && rec.payload.notes && (
                          <p className={`text-xs ${mutedText}`}>{rec.payload.notes}</p>
                        )}

                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {!rec.isLocked && isLeader && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleTransition(rec, nextWorkflow)}
                                className="px-2.5 py-1 rounded-lg border border-emerald-500/30 text-[11px] font-medium text-emerald-500 hover:bg-emerald-500/10"
                              >
                                Avanzar a {nextWorkflow}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCloseAndLock(rec)}
                                className="px-2.5 py-1 rounded-lg border border-cyan-500/30 text-[11px] font-medium text-cyan-500 hover:bg-cyan-500/10"
                              >
                                Cerrar e Inmovilizar
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => setCorrectionTarget(rec)}
                            className="px-2.5 py-1 rounded-lg border border-amber-500/30 text-[11px] font-medium text-amber-500 hover:bg-amber-500/10"
                          >
                            Enmienda Aditiva
                          </button>
                          <button
                            type="button"
                            onClick={() => exportStage20ExcursionSheetPDF({ institutionName, record: rec })}
                            className="px-2.5 py-1 rounded-lg border border-slate-500/30 text-[11px] font-medium hover:bg-slate-500/10"
                          >
                            Ficha PDF
                          </button>
                          <button
                            type="button"
                            onClick={() => setHistoryTarget(rec)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-500/30 text-[11px] hover:bg-slate-500/10"
                          >
                            <History className="w-3 h-3" /> Historial ({rec.history.length})
                          </button>
                          {!rec.isLocked && isLeader && (
                            <button
                              type="button"
                              onClick={() => handleDeleteRecord(rec)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-rose-500/30 text-[11px] text-rose-500 hover:bg-rose-500/10 ml-auto"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: 5 CALCULADORAS LOCALES DE COLONIA Y CAMPAMENTO */}
          {activeTab === 'calculadoras' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'group_ratio', label: 'Ratio & Retiro Seguro' },
                    { id: 'route_weather', label: 'Ruta, Clima & Plan B' },
                    { id: 'gear_firstaid', label: 'Equipo, Botiquín & Radios' },
                    { id: 'lodging_eco', label: 'Alojamiento, Guardias & Eco' },
                    { id: 'season_eval', label: 'Costo/Jornada ARS$ & Cierre' },
                  ] as Array<{ id: CalcSubTab; label: string }>
                ).map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setCalcTab(sub.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                      calcTab === sub.id
                        ? 'bg-cyan-600 text-white border-cyan-500'
                        : 'border-slate-500/25 hover:bg-slate-500/10'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>

              {calcTab === 'group_ratio' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-2xl border border-slate-500/20 p-4 text-xs">
                  <div className="space-y-2.5">
                    <label className="block space-y-1">
                      <span className={mutedText}>Rango etario / autonomía</span>
                      <select
                        value={calcAgeTier}
                        onChange={(e) => setCalcAgeTier(e.target.value)}
                        className={`w-full rounded-xl border px-3 py-2 ${inputSurface}`}
                      >
                        {STAGE20_AGE_AUTONOMY_TIERS.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <label className="space-y-1">
                        <span className={mutedText}>Participantes</span>
                        <input type="number" min={1} value={calcParticipants} onChange={(e) => setCalcParticipants(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                      </label>
                      <label className="space-y-1">
                        <span className={mutedText}>Líderes</span>
                        <input type="number" min={1} value={calcLeaders} onChange={(e) => setCalcLeaders(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                      </label>
                      <label className="space-y-1">
                        <span className={mutedText}>Tope Ratio</span>
                        <input type="number" min={2} value={calcMaxRatio} onChange={(e) => setCalcMaxRatio(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                      </label>
                    </div>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={calcMinorOk} onChange={(e) => setCalcMinorOk(e.target.checked)} />
                      Tutor y autorización salida exterior verificados
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={calcPickupOk} onChange={(e) => setCalcPickupOk(e.target.checked)} />
                      Persona de retiro verificada en lista autorizada
                    </label>
                  </div>
                  <div className={`rounded-xl border p-4 space-y-2 ${SEVERITY_STYLE[groupCalcRes.severity]}`}>
                    <div className="text-sm font-bold">
                      Ratio {groupCalcRes.ratioActual}:1 (Tope {groupCalcRes.maxAllowedRatio}:1) · Resguardo {groupCalcRes.readinessPct}%
                    </div>
                    <div className="font-medium">{groupCalcRes.recommendation}</div>
                    {groupCalcRes.alertReasons.map((r, i) => (
                      <div key={i} className="flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> {r}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {calcTab === 'route_weather' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-2xl border border-slate-500/20 p-4 text-xs">
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-3 gap-2">
                      <label className="space-y-1">
                        <span className={mutedText}>Distancia (km)</span>
                        <input type="number" step="0.5" value={calcDistKm} onChange={(e) => setCalcDistKm(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                      </label>
                      <label className="space-y-1">
                        <span className={mutedText}>Desnivel (m)</span>
                        <input type="number" value={calcElevM} onChange={(e) => setCalcElevM(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                      </label>
                      <label className="space-y-1">
                        <span className={mutedText}>Dificultad</span>
                        <select value={calcDiff} onChange={(e) => setCalcDiff(e.target.value)} className={`w-full rounded-xl border px-2 py-1.5 ${inputSurface}`}>
                          <option value="Baja">Baja</option>
                          <option value="Media">Media</option>
                          <option value="Alta">Alta</option>
                        </select>
                      </label>
                    </div>
                    <label className="block space-y-1">
                      <span className={mutedText}>Condición climática</span>
                      <select value={calcWeather} onChange={(e) => setCalcWeather(e.target.value)} className={`w-full rounded-xl border px-3 py-1.5 ${inputSurface}`}>
                        {STAGE20_WEATHER_CONDITIONS.map((w) => (
                          <option key={w} value={w}>{w}</option>
                        ))}
                      </select>
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-1">
                        <span className={mutedText}>Temp (°C)</span>
                        <input type="number" value={calcTempC} onChange={(e) => setCalcTempC(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                      </label>
                      <label className="space-y-1">
                        <span className={mutedText}>Viento (km/h)</span>
                        <input type="number" value={calcWindKmh} onChange={(e) => setCalcWindKmh(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                      </label>
                    </div>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={calcHasPermit} onChange={(e) => setCalcHasPermit(e.target.checked)} />
                      Permiso predio/reserva externa vigente
                    </label>
                  </div>
                  <div className={`rounded-xl border p-4 space-y-2 ${SEVERITY_STYLE[routeCalcRes.severity]}`}>
                    <div className="text-sm font-bold">
                      Tiempo estimado: {routeCalcRes.estimatedDurationMin} min · {routeCalcRes.weatherAction}
                    </div>
                    <div>Checklist listo: {routeCalcRes.safetyChecklistReady ? 'SÍ' : 'NO'}</div>
                    {routeCalcRes.warnings.map((w, i) => (
                      <div key={i} className="flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> {w}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {calcTab === 'gear_firstaid' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-2xl border border-slate-500/20 p-4 text-xs">
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="space-y-1">
                      <span className={mutedText}>Ítems esperados</span>
                      <input type="number" min={1} value={calcItemsExp} onChange={(e) => setCalcItemsExp(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                    <label className="space-y-1">
                      <span className={mutedText}>Ítems verificados / devueltos</span>
                      <input type="number" min={0} value={calcItemsOk} onChange={(e) => setCalcItemsOk(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                    <label className="space-y-1">
                      <span className={mutedText}>Radios / handies activos</span>
                      <input type="number" min={0} value={calcRadios} onChange={(e) => setCalcRadios(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                    <label className="space-y-1">
                      <span className={mutedText}>Grupos en salida</span>
                      <input type="number" min={1} value={calcGroupsCnt} onChange={(e) => setCalcGroupsCnt(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                    <label className="space-y-1 col-span-2">
                      <span className={mutedText}>Vencimiento próximo insumo botiquín</span>
                      <input type="date" value={calcAidExpiry} onChange={(e) => setCalcAidExpiry(e.target.value)} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                  </div>
                  <div className={`rounded-xl border p-4 space-y-2 ${SEVERITY_STYLE[gearCalcRes.severity]}`}>
                    <div className="text-sm font-bold">{gearCalcRes.summaryText}</div>
                    <div>Faltantes / a depósito: {gearCalcRes.missingOrDamaged} · Riesgo vencimiento: {gearCalcRes.expiryRisk ? 'SÍ' : 'NO'}</div>
                  </div>
                </div>
              )}

              {calcTab === 'lodging_eco' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-2xl border border-slate-500/20 p-4 text-xs">
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="space-y-1">
                      <span className={mutedText}>Plazas totales</span>
                      <input type="number" min={1} value={calcBedsCap} onChange={(e) => setCalcBedsCap(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                    <label className="space-y-1">
                      <span className={mutedText}>Plazas ocupadas</span>
                      <input type="number" min={0} value={calcBedsOcc} onChange={(e) => setCalcBedsOcc(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                    <label className="space-y-1">
                      <span className={mutedText}>Residuos totales (kg)</span>
                      <input type="number" min={0} step="0.5" value={calcWasteKg} onChange={(e) => setCalcWasteKg(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                    <label className="space-y-1">
                      <span className={mutedText}>Reciclado / compost (kg)</span>
                      <input type="number" min={0} step="0.5" value={calcRecycledKg} onChange={(e) => setCalcRecycledKg(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                    <label className="space-y-1">
                      <span className={mutedText}>Líderes guardia nocturna</span>
                      <input type="number" min={0} value={calcNightDuty} onChange={(e) => setCalcNightDuty(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                    <label className="space-y-1">
                      <span className={mutedText}>Fuente alergias/menú</span>
                      <input value={calcAllergySource} onChange={(e) => setCalcAllergySource(e.target.value)} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                  </div>
                  <div className={`rounded-xl border p-4 space-y-2 ${SEVERITY_STYLE[lodgingCalcRes.severity]}`}>
                    <div className="text-sm font-bold">{lodgingCalcRes.notesSummary}</div>
                    <div>Estado fuente alergias/comedor: {lodgingCalcRes.allergyGuardStatus}</div>
                  </div>
                </div>
              )}

              {calcTab === 'season_eval' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-2xl border border-slate-500/20 p-4 text-xs">
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="space-y-1">
                      <span className={mutedText}>Costo total ARS$</span>
                      <input type="number" value={calcCostArs} onChange={(e) => setCalcCostArs(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                    <label className="space-y-1">
                      <span className={mutedText}>Días de turno/campamento</span>
                      <input type="number" min={1} value={calcCampDays} onChange={(e) => setCalcCampDays(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                    <label className="space-y-1">
                      <span className={mutedText}>Participantes actuales</span>
                      <input type="number" min={1} value={calcEvalParts} onChange={(e) => setCalcEvalParts(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                    <label className="space-y-1">
                      <span className={mutedText}>Temporada anterior</span>
                      <input type="number" min={1} value={calcPrevParts} onChange={(e) => setCalcPrevParts(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                    <label className="space-y-1">
                      <span className={mutedText}>Continúan próxima edición</span>
                      <input type="number" min={0} value={calcContParts} onChange={(e) => setCalcContParts(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                    <label className="space-y-1">
                      <span className={mutedText}>Satisfacción promedio (1-5)</span>
                      <input type="number" min={1} max={5} step="0.1" value={calcSatScore} onChange={(e) => setCalcSatScore(Number(e.target.value))} className={`w-full rounded-xl border px-2.5 py-1.5 ${inputSurface}`} />
                    </label>
                  </div>
                  <div className={`rounded-xl border p-4 space-y-2 ${SEVERITY_STYLE[seasonCalcRes.severity]}`}>
                    <div className="text-sm font-bold">Costo diario: ARS$ {seasonCalcRes.costPerDayARS.toLocaleString('es-AR')}</div>
                    <div>{seasonCalcRes.summaryText}</div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: LOTES Y PUENTE OPERATIVO */}
          {activeTab === 'lotes_puente' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="rounded-2xl border border-slate-500/20 p-4 space-y-3">
                <h4 className="text-sm font-bold flex items-center gap-1.5">
                  <UploadCloud className="w-4 h-4 text-cyan-500" />
                  Carga Masiva Idempotente (Vista Previa + Confirmación)
                </h4>
                <p className={`text-xs ${mutedText}`}>
                  Formato por línea: <code>Sector|Grupo|Participante|Notas</code>
                </p>
                <textarea
                  rows={5}
                  value={batchRawText}
                  onChange={(e) => setBatchRawText(e.target.value)}
                  className={`w-full rounded-xl border p-2.5 font-mono text-xs ${inputSurface}`}
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handlePreviewBatch}
                    className="px-3 py-2 rounded-xl border border-cyan-500/35 text-xs font-semibold text-cyan-500 hover:bg-cyan-500/10"
                  >
                    Vista Previa y Duplicados
                  </button>
                  <button
                    type="button"
                    onClick={handleExecuteBatch}
                    className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                  >
                    Confirmar Lote ({batchIdempotencyKey.slice(-6)})
                  </button>
                </div>

                {batchPreview && (
                  <div className="rounded-xl border border-slate-500/20 p-3 space-y-2 text-xs">
                    <div className="font-semibold">
                      Filas: {batchPreview.totalRows} · Válidas: {batchPreview.validRows} · Inválidas:{' '}
                      {batchPreview.invalidRows} · Duplicadas: {batchPreview.duplicateRows}
                    </div>
                    {batchPreview.items.map((item) => (
                      <div key={item.rowNumber} className="flex items-center justify-between gap-2 border-t border-slate-500/15 pt-1.5">
                        <span>
                          #{item.rowNumber} — {item.label}
                        </span>
                        <span className={item.valid ? 'text-emerald-500 font-semibold' : 'text-rose-500 font-semibold'}>
                          {item.valid ? 'Lista' : item.errors[0]}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-slate-500/20 p-4 space-y-3">
                <h4 className="text-sm font-bold flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-emerald-500" />
                  Puente Operativo Vivo ({institutionName})
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="rounded-xl border border-slate-500/20 p-3">
                    <div className={mutedText}>Campus / Colonias</div>
                    <div className="text-lg font-bold">{bridge.campusEditionsCount}</div>
                    <div className="text-[11px]">{bridge.campusEnrolledCount} inscriptos</div>
                  </div>
                  <div className="rounded-xl border border-slate-500/20 p-3">
                    <div className={mutedText}>Salidas / Giras</div>
                    <div className="text-lg font-bold">{bridge.tripsCount}</div>
                    <div className="text-[11px]">{bridge.tripPassengersCount} integrantes</div>
                  </div>
                  <div className="rounded-xl border border-slate-500/20 p-3">
                    <div className={mutedText}>Familias / Menores</div>
                    <div className="text-lg font-bold">{bridge.activeFamiliesCount} / {bridge.minorDependentsCount}</div>
                    <div className="text-[11px]">{bridge.authorizedPickupsCount} retiros autoriz.</div>
                  </div>
                  <div className="rounded-xl border border-slate-500/20 p-3">
                    <div className={mutedText}>Puntos Seguridad</div>
                    <div className="text-lg font-bold">{bridge.safetyPointsCount}</div>
                    <div className="text-[11px]">{bridge.safetyEquipmentCount} botiquines/DEA</div>
                  </div>
                  <div className="rounded-xl border border-slate-500/20 p-3">
                    <div className={mutedText}>Espacios Predio</div>
                    <div className="text-lg font-bold">{bridge.campSpacesCount}</div>
                    <div className="text-[11px]">{bridge.outdoorEventsCount} jornadas/eventos</div>
                  </div>
                  <div className="rounded-xl border border-slate-500/20 p-3">
                    <div className={mutedText}>Objetos Perdidos</div>
                    <div className="text-lg font-bold">{bridge.lostItemsCount}</div>
                    <div className="text-[11px]">{bridge.emergencyIncidentsCount} novedades</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: CATÁLOGO DE FUNCIONES & KPIs */}
          {activeTab === 'auditoria' && showAuditMatrix && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="rounded-xl border border-slate-500/20 p-3">
                  <div className={mutedText}>Funciones Activas</div>
                  <div className="text-xl font-bold text-emerald-500">{ATHLONIX_STAGE20_CAPABILITIES.length}</div>
                </div>
                <div className="rounded-xl border border-slate-500/20 p-3">
                  <div className={mutedText}>Registros Visibles</div>
                  <div className="text-xl font-bold">{authorizedRecords.length}</div>
                </div>
                <div className="rounded-xl border border-slate-500/20 p-3">
                  <div className={mutedText}>Menores c/ Consent.</div>
                  <div className="text-xl font-bold text-indigo-400">
                    {analytics.consentedMinorRatePct}% ({analytics.minorRecords})
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-500/20 p-4 space-y-2">
                <div className="text-xs font-bold">Distribución Operativa por Área</div>
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartCategoryData}>
                      <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                      <XAxis dataKey="categoryLabel" tick={{ fontSize: 10 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="count" name="Registros" fill="#2E8B6D" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                  placeholder="Filtrar funciones de campamento..."
                  className={`flex-1 min-w-[220px] rounded-xl border px-3 py-2 text-xs ${inputSurface}`}
                />
                <button
                  type="button"
                  onClick={() => setCatalogCategory('ALL')}
                  className={`px-3 py-2 rounded-xl border text-xs font-semibold ${
                    catalogCategory === 'ALL' ? 'bg-emerald-600 text-white border-emerald-500' : 'border-slate-500/25'
                  }`}
                >
                  Todas ({ATHLONIX_STAGE20_CAPABILITIES.length})
                </button>
                {ATHLONIX_STAGE20_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCatalogCategory(cat.id)}
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold ${
                      catalogCategory === cat.id ? 'bg-emerald-600 text-white border-emerald-500' : 'border-slate-500/25'
                    }`}
                  >
                    {cat.shortTitle}
                  </button>
                ))}
              </div>

              <div className="max-h-[420px] overflow-y-auto rounded-xl border border-slate-500/20 divide-y divide-slate-500/15">
                {filteredAuditCapabilities.map((cap) => (
                  <div key={cap.code} className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-emerald-500">{cap.title}</span>
                        <span className="text-[11px] opacity-70">{cap.categoryTitle}</span>
                      </div>
                      <p className={`text-[11px] ${mutedText}`}>{cap.description}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="px-2 py-0.5 rounded-md border border-emerald-500/25 bg-emerald-500/10 text-emerald-500 text-[11px] font-medium">
                        {PRIVACY_LABEL[cap.privacyTier]}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Modal Enmienda Aditiva */}
      {correctionTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleSubmitCorrection} className={`w-full max-w-md rounded-2xl border p-5 space-y-3 ${cardSurface}`}>
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm">Enmienda Aditiva</h4>
              <button type="button" onClick={() => setCorrectionTarget(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              value={correctionReason}
              onChange={(e) => setCorrectionReason(e.target.value)}
              placeholder="Motivo de la enmienda (ej. ajuste de horario / observación)"
              className={`w-full rounded-xl border px-3 py-2 text-xs ${inputSurface}`}
              required
            />
            <textarea
              rows={3}
              value={correctionText}
              onChange={(e) => setCorrectionText(e.target.value)}
              placeholder="Detalle de la corrección sin diagnósticos médicos ni GPS exacto..."
              className={`w-full rounded-xl border px-3 py-2 text-xs ${inputSurface}`}
              required
            />
            <button type="submit" className="w-full py-2 rounded-xl bg-amber-600 text-white text-xs font-bold">
              Guardar Enmienda Aditiva
            </button>
          </form>
        </div>
      )}

      {/* Modal Historial & Auditoría de Accesos */}
      {historyTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className={`w-full max-w-lg rounded-2xl border p-5 space-y-3 max-h-[80vh] overflow-y-auto ${cardSurface}`}>
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm">Trazabilidad e Historial</h4>
              <button type="button" onClick={() => setHistoryTarget(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              {historyTarget.history.map((h) => (
                <div key={h.id} className="rounded-xl border border-slate-500/20 p-2.5">
                  <div className="font-semibold">{h.action} · {h.actorName} ({h.actorRole})</div>
                  <div className={mutedText}>{h.summary}</div>
                  <div className="text-[10px] opacity-60">{h.atISO}</div>
                </div>
              ))}
              {historyTarget.corrections.length > 0 && (
                <div className="pt-2 space-y-1.5">
                  <div className="font-bold text-amber-500">Enmiendas aditivas ({historyTarget.corrections.length})</div>
                  {historyTarget.corrections.map((c) => (
                    <div key={c.id} className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5">
                      <div className="font-semibold">{c.reason} · {c.actorName}</div>
                      <div>{c.correctionText}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
