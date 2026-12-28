import React, { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  ChefHat,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  History,
  Lock,
  Plane,
  Plus,
  Scale,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
  Thermometer,
  Trash2,
  UploadCloud,
  Utensils,
  X,
} from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import { useUnifiedCategoryRegistry } from '../../../lib/unifiedCategorySync';
import {
  ATHLONIX_STAGE7_CAPABILITIES,
  ATHLONIX_STAGE7_CATEGORIES,
  Ax07CapabilityProfile,
  Ax07CategoryId,
  STAGE7_ALLERGEN_LIST,
  STAGE7_CULINARY_UNITS,
  STAGE7_LOCAL_FOOD_DB,
  STAGE7_NON_DIAGNOSTIC_NOTICE,
  STAGE7_SAMPLE_RECIPES,
  STAGE7_SOURCE_ESTIMATION_NOTICE,
  getStage7Capability,
} from '../../../data/athlonixStage7Catalog';
import {
  appendStage7CorrectionOnServer,
  appendStage7CorrectionPure,
  buildStage7BatchPreviewPure,
  calculateRecipeCompositionPure,
  calculateTravelKitPlanPure,
  calculateYieldAndMermaPure,
  canApproveInstitutionalMenuPure,
  canManageStage7SpecialDietPure,
  canSyncStage7ToFirestore,
  canWriteStage7RecordPure,
  closeAndLockStage7RecordPure,
  compareMenuIngredientVarietyPure,
  compareRecipeVariantsPure,
  computeStage7AnalyticsPure,
  computeStage7DerivedMetricsPure,
  consolidateShoppingListPure,
  convertCulinaryUnitPure,
  deleteStage7RecordFromFirestore,
  evaluateHaccpTemperaturePure,
  evaluateStage7AccessPure,
  executeStage7BulkServer,
  exportStage7MinimizedCSV,
  exportStage7MinimizedPDF,
  extractSanitizedKitchenDietLabels,
  fetchStage7ServerRecords,
  isDerivedClinicalViewerStage7Pure,
  isNutritionProfessionalStage7Pure,
  loadFoodStockForStage7Shopping,
  loadStage7LocalRecords,
  lockStage7RecordOnServer,
  maskDniFoodPure,
  pushConsolidatedShoppingToComprasModule,
  sanitizeStage7RecordForViewerPure,
  saveStage7LocalRecords,
  saveStage7ServerRecord,
  subscribeStage7RecordsFromFirestore,
  transitionStage7WorkflowPure,
  upsertStage7RecordToFirestore,
  validateStage7DraftPure,
  type Stage7BatchPreviewResult,
  type Stage7BatchRowInput,
  type Stage7Record,
} from '../../../lib/athlonixStage7Service';

interface Stage7CapabilityWorkbenchProps {
  defaultCategoryIds?: Ax07CategoryId[];
  lockedCapabilityCodes?: string[];
  showAuditMatrix?: boolean;
  compactMode?: boolean;
  selectedAthleteId?: string;
  selectedAthleteName?: string;
  title?: string;
  subtitle?: string;
}

const SEVERITY_STYLE: Record<'ok' | 'warning' | 'alert', string> = {
  ok: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300',
  warning: 'border-amber-500/35 bg-amber-500/10 text-amber-300',
  alert: 'border-rose-500/40 bg-rose-500/10 text-rose-300',
};

export const Stage7CapabilityWorkbench: React.FC<Stage7CapabilityWorkbenchProps> = ({
  defaultCategoryIds,
  lockedCapabilityCodes,
  showAuditMatrix = true,
  compactMode = false,
  selectedAthleteId,
  selectedAthleteName,
  title = 'Cocina, Recetas, Menús, Compras, Producción, Comedor, Viajes, Educación y Calidad',
  subtitle = 'Sistema integral gastronómico-deportivo con tablas locales (ARGENFOODS/CENEXA/USDA), trazabilidad de alérgenos, control HACCP y aislamiento clínico de dietas.',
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
  const currency = activeInstitution.currency || 'ARS$';
  const viewerUid = user?.uid || `dev_${effectiveRole.toLowerCase()}`;
  const viewerName = user?.displayName || effectiveRole;
  const viewerAx02Code = activeAx02Role?.code || activeMembership?.ax02RoleCode;
  const { categories: unifiedCategories } = useUnifiedCategoryRegistry(instId);

  const isDerivedViewer = isDerivedClinicalViewerStage7Pure(viewerAx02Code);
  const isNutriPro = isNutritionProfessionalStage7Pure(effectiveRole, viewerAx02Code);
  const canManageSpecialDiets = canManageStage7SpecialDietPure(effectiveRole, viewerAx02Code);

  const scopedCategories = useMemo(() => {
    if (defaultCategoryIds && defaultCategoryIds.length > 0) {
      return ATHLONIX_STAGE7_CATEGORIES.filter((c) => defaultCategoryIds.includes(c.id));
    }
    if (lockedCapabilityCodes && lockedCapabilityCodes.length > 0) {
      const catIds = new Set(
        ATHLONIX_STAGE7_CAPABILITIES.filter((cap) => lockedCapabilityCodes.includes(cap.code)).map(
          (cap) => cap.categoryId
        )
      );
      return ATHLONIX_STAGE7_CATEGORIES.filter((c) => catIds.has(c.id));
    }
    return ATHLONIX_STAGE7_CATEGORIES;
  }, [defaultCategoryIds, lockedCapabilityCodes]);

  const scopedCapabilities = useMemo(() => {
    if (lockedCapabilityCodes && lockedCapabilityCodes.length > 0) {
      return ATHLONIX_STAGE7_CAPABILITIES.filter((cap) =>
        lockedCapabilityCodes.includes(cap.code)
      );
    }
    if (defaultCategoryIds && defaultCategoryIds.length > 0) {
      return ATHLONIX_STAGE7_CAPABILITIES.filter((cap) =>
        defaultCategoryIds.includes(cap.categoryId)
      );
    }
    return ATHLONIX_STAGE7_CAPABILITIES;
  }, [defaultCategoryIds, lockedCapabilityCodes]);

  const [viewMode, setViewMode] = useState<
    'operacion' | 'recetario' | 'menus_compras' | 'cocina_calidad' | 'auditoria'
  >('operacion');
  const [selectedCategoryId, setSelectedCategoryId] = useState<Ax07CategoryId | 'ALL'>(() =>
    defaultCategoryIds && defaultCategoryIds.length === 1 ? defaultCategoryIds[0] : 'ALL'
  );
  const [selectedCapCode, setSelectedCapCode] = useState<string>(
    () => scopedCapabilities[0]?.code || 'AX-07-001'
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [records, setRecords] = useState<Stage7Record[]>(() => loadStage7LocalRecords(instId));
  const [loadingServer, setLoadingServer] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: 'success' | 'error' | 'warning';
    text: string;
  } | null>(null);

  // Active capability & Draft Form state
  const activeCapability: Ax07CapabilityProfile = useMemo(
    () =>
      getStage7Capability(selectedCapCode) ||
      scopedCapabilities[0] ||
      ATHLONIX_STAGE7_CAPABILITIES[0],
    [selectedCapCode, scopedCapabilities]
  );

  const [sedeName, setSedeName] = useState('Sede Central');
  const [disciplineName, setDisciplineName] = useState(
    unifiedCategories[0]?.disciplineId ||
      unifiedCategories[0]?.name ||
      activeInstitution.rubro ||
      'Fútbol'
  );
  const [teamOrDelegation, setTeamOrDelegation] = useState('Plantel Juvenil');
  const [athleteName, setAthleteName] = useState(selectedAthleteName || '');
  const [athleteDni, setAthleteDni] = useState('');
  const [isMinor, setIsMinor] = useState(false);
  const [guardianVerified, setGuardianVerified] = useState(false);
  const [guardianConsentVerified, setGuardianConsentVerified] = useState(false);
  const [foodDataSource, setFoodDataSource] = useState('ARGENFOODS UNLu · Tabla Oficial Argentina');
  const [validatedByName, setValidatedByName] = useState('');
  const [photoReferenceUrl, setPhotoReferenceUrl] = useState('');
  const [payloadDraft, setPayloadDraft] = useState<Record<string, unknown>>({});

  // Traceability, Lock & Additive Amendments Modal
  const [inspectRecordId, setInspectRecordId] = useState<string | null>(null);
  const [correctionReason, setCorrectionReason] = useState('');
  const [correctionText, setCorrectionText] = useState('');

  // Batch Modal (Dry-run Preview + Validation Report + Idempotency Key)
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [batchCapCode, setBatchCapCode] = useState('AX-07-047');
  const [batchRawJson, setBatchRawJson] = useState<string>(() =>
    JSON.stringify(
      [
        {
          rowNumber: 1,
          title: 'Pollo Fresco Pechuga',
          sedeName: 'Sede Central',
          discipline: 'Todas',
          foodDataSource: 'Remito Proveedor Avícola + Control SENASA',
          payload: {
            supplierName: 'Avícola Central S.A.',
            ingredientName: 'Pechuga de Pollo Fresca',
            lotCode: 'P-2026-12A',
            receivedQty: '40 kg',
            deliveryNoteNumber: 'REM-00412',
            foodDataSource: 'Remito Proveedor Avícola + Control SENASA',
          },
        },
        {
          rowNumber: 2,
          title: 'Yogur Descremado Sin TACC',
          sedeName: 'Sede Central',
          discipline: 'Todas',
          foodDataSource: 'Listado Oficial ANMAT Sin TACC + Remito',
          payload: {
            supplierName: 'Lácteos del Sur',
            ingredientName: 'Yogur Descremado Sin TACC',
            lotCode: 'L-891',
            receivedQty: '24 L',
            deliveryNoteNumber: 'REM-00413',
            foodDataSource: 'Listado Oficial ANMAT Sin TACC + Remito',
          },
        },
      ],
      null,
      2
    )
  );
  const [batchPreview, setBatchPreview] = useState<Stage7BatchPreviewResult | null>(null);

  // Interactive Tools: Tab 2 (Recetario & Calculadoras Determinísticas Locales)
  const [selectedSampleRecipeId, setSelectedSampleRecipeId] = useState(STAGE7_SAMPLE_RECIPES[0].id);
  const [recipeFilterTag, setRecipeFilterTag] = useState<
    | 'ALL'
    | 'glutenFreeVerified'
    | 'dairyFree'
    | 'vegetarian'
    | 'vegan'
    | 'lowCost'
    | 'batchCookingReady'
    | 'noImmediateFridge'
    | 'quickPreTraining'
  >('ALL');
  const [excludedAllergen, setExcludedAllergen] = useState<string>('');
  const [targetServings, setTargetServings] = useState(25);
  const [packagingPerServing, setPackagingPerServing] = useState(280);
  const [variantBRecipeId, setVariantBRecipeId] = useState(STAGE7_SAMPLE_RECIPES[1].id);
  const [unitQty, setUnitQty] = useState(2);
  const [unitFrom, setUnitFrom] = useState('taza');
  const [unitTo, setUnitTo] = useState('g');
  const [unitFoodId, setUnitFoodId] = useState(STAGE7_LOCAL_FOOD_DB[0].id);
  const [mermaGrossG, setMermaGrossG] = useState(2000);
  const [mermaNetRawG, setMermaNetRawG] = useState(1650);
  const [mermaCookedG, setMermaCookedG] = useState(1320);
  const [mermaCostPerKg, setMermaCostPerKg] = useState(7400);

  // Tab 3 (Menús & Compras Consolidadas)
  const [menuWeekPortions, setMenuWeekPortions] = useState(40);
  const [selectedSupplierName, setSelectedSupplierName] = useState(
    'Distribuidora Alimentos Saludables S.R.L.'
  );
  const [createdOrderBanner, setCreatedOrderBanner] = useState<string | null>(null);

  // Tab 4 (HACCP Cocina & Planificador de Viajes)
  const [haccpStage, setHaccpStage] = useState<
    'coccion' | 'mantenimiento_caliente' | 'heladera' | 'freezer' | 'enfriamiento' | 'vianda_transporte'
  >('coccion');
  const [haccpTempC, setHaccpTempC] = useState(76.5);
  const [haccpCoolingMin, setHaccpCoolingMin] = useState(180);
  const [travelPax, setTravelPax] = useState(24);
  const [travelHours, setTravelHours] = useState(8);
  const [travelLegs, setTravelLegs] = useState(2);
  const [travelSpecialDiets, setTravelSpecialDiets] = useState(2);

  useEffect(() => {
    if (selectedAthleteName) setAthleteName(selectedAthleteName);
  }, [selectedAthleteName]);

  // Reset payload defaults when active capability changes
  useEffect(() => {
    const defaults: Record<string, unknown> = {};
    for (const f of activeCapability.fields) {
      if (f.type === 'select' && f.options && f.options.length > 0) {
        defaults[f.key] = f.options[0];
      } else if (f.type === 'date') {
        defaults[f.key] = new Date().toISOString().slice(0, 10);
      } else if (f.type === 'time') {
        defaults[f.key] = '12:30';
      } else if (f.type === 'checkbox') {
        defaults[f.key] = false;
      } else if (f.type === 'number') {
        defaults[f.key] = 0;
      } else {
        defaults[f.key] = '';
      }
    }
    setPayloadDraft(defaults);
  }, [activeCapability.code]);

  // Keep localStorage + Server (/api/stage7) + Firestore synced per institution
  useEffect(() => {
    const local = loadStage7LocalRecords(instId);
    setRecords(local);

    let cancelled = false;
    setLoadingServer(true);
    fetchStage7ServerRecords({
      institutionId: instId,
      actorUid: viewerUid,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
    })
      .then((serverRows) => {
        if (cancelled || !serverRows) return;
        const map = new Map<string, Stage7Record>();
        for (const r of local) map.set(r.id, r);
        for (const r of serverRows) map.set(r.id, r);
        const merged = Array.from(map.values()).sort((a, b) =>
          b.updatedAtISO.localeCompare(a.updatedAtISO)
        );
        setRecords(merged);
        saveStage7LocalRecords(instId, merged);
      })
      .finally(() => {
        if (!cancelled) setLoadingServer(false);
      });

    const unsubFs = subscribeStage7RecordsFromFirestore(instId, (fsRows) => {
      if (!fsRows.length) return;
      setRecords((prev) => {
        const map = new Map<string, Stage7Record>();
        for (const r of prev) map.set(r.id, r);
        for (const r of fsRows) map.set(r.id, r);
        const merged = Array.from(map.values()).sort((a, b) =>
          b.updatedAtISO.localeCompare(a.updatedAtISO)
        );
        saveStage7LocalRecords(instId, merged);
        return merged;
      });
    });

    const onLocalSync = () => {
      setRecords(loadStage7LocalRecords(instId));
    };
    window.addEventListener('athlonix-stage7-updated', onLocalSync);

    return () => {
      cancelled = true;
      unsubFs();
      window.removeEventListener('athlonix-stage7-updated', onLocalSync);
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
      .filter((r) => allowedCodes.has(r.ax07Code))
      .filter((r) => selectedCategoryId === 'ALL' || r.categoryId === selectedCategoryId)
      .map((r) =>
        sanitizeStage7RecordForViewerPure(r, {
          uid: viewerUid,
          institutionId: instId,
          role: effectiveRole,
          ax02Code: viewerAx02Code,
          dependentAthleteIds: selectedAthleteId ? [selectedAthleteId] : undefined,
          guardianVerified: true,
          minorConsentVerified: true,
        })
      )
      .filter((r): r is Stage7Record => Boolean(r))
      .filter((r) => {
        if (!searchTerm.trim()) return true;
        const q = searchTerm.toLowerCase();
        const capTitle = getStage7Capability(r.ax07Code)?.title || '';
        const itemTitle = String(r.payload.recipeOrItemTitle || r.payload.recipeName || '');
        return (
          r.ax07Code.toLowerCase().includes(q) ||
          capTitle.toLowerCase().includes(q) ||
          itemTitle.toLowerCase().includes(q) ||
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

  const analytics = useMemo(() => computeStage7AnalyticsPure(visibleRecords), [visibleRecords]);
  const kitchenDietTickets = useMemo(() => extractSanitizedKitchenDietLabels(records), [records]);

  const canWriteActiveCap = useMemo(
    () =>
      canWriteStage7RecordPure(
        {
          uid: viewerUid,
          institutionId: instId,
          role: effectiveRole,
          ax02Code: viewerAx02Code,
        },
        activeCapability
      ),
    [viewerUid, instId, effectiveRole, viewerAx02Code, activeCapability]
  );

  const liveDraftValidation = useMemo(
    () =>
      validateStage7DraftPure({
        cap: activeCapability,
        payload: {
          ...payloadDraft,
          foodDataSource,
          validatedByName,
          photoReferenceUrl,
        },
        actorRole: effectiveRole,
        actorAx02Code: viewerAx02Code,
        isMinor,
        guardianVerified,
        guardianConsentVerified,
        foodDataSource,
        validatedByName,
        photoReferenceUrl,
      }),
    [
      activeCapability,
      payloadDraft,
      foodDataSource,
      validatedByName,
      photoReferenceUrl,
      effectiveRole,
      viewerAx02Code,
      isMinor,
      guardianVerified,
      guardianConsentVerified,
    ]
  );

  const liveDerivedMetrics = useMemo(
    () => computeStage7DerivedMetricsPure(activeCapability.code, payloadDraft),
    [activeCapability.code, payloadDraft]
  );

  const inspectedRecord = useMemo(
    () => visibleRecords.find((r) => r.id === inspectRecordId) || null,
    [visibleRecords, inspectRecordId]
  );

  // Interactive tool derived state
  const filteredRecipes = useMemo(() => {
    return STAGE7_SAMPLE_RECIPES.filter((rec) => {
      if (recipeFilterTag !== 'ALL' && !rec[recipeFilterTag]) return false;
      if (excludedAllergen) {
        const hasAllergen = rec.ingredients.some((ing) => {
          const food = STAGE7_LOCAL_FOOD_DB.find((f) => f.id === ing.foodId);
          return food?.allergens.includes(excludedAllergen);
        });
        if (hasAllergen) return false;
      }
      return true;
    });
  }, [recipeFilterTag, excludedAllergen]);

  const activeSampleRecipe = useMemo(
    () =>
      STAGE7_SAMPLE_RECIPES.find((r) => r.id === selectedSampleRecipeId) || STAGE7_SAMPLE_RECIPES[0],
    [selectedSampleRecipeId]
  );

  const variantBRecipe = useMemo(
    () => STAGE7_SAMPLE_RECIPES.find((r) => r.id === variantBRecipeId) || STAGE7_SAMPLE_RECIPES[1],
    [variantBRecipeId]
  );

  const recipeCalcResult = useMemo(
    () =>
      calculateRecipeCompositionPure({
        ingredients: activeSampleRecipe.ingredients,
        baseServings: activeSampleRecipe.baseServings,
        targetServings,
        packagingCostPerServingARS: packagingPerServing,
      }),
    [activeSampleRecipe, targetServings, packagingPerServing]
  );

  const variantBCalcResult = useMemo(
    () =>
      calculateRecipeCompositionPure({
        ingredients: variantBRecipe.ingredients,
        baseServings: variantBRecipe.baseServings,
        targetServings,
        packagingCostPerServingARS: packagingPerServing,
      }),
    [variantBRecipe, targetServings, packagingPerServing]
  );

  const variantComparison = useMemo(
    () => compareRecipeVariantsPure(recipeCalcResult, variantBCalcResult),
    [recipeCalcResult, variantBCalcResult]
  );

  const unitConversionResult = useMemo(
    () => convertCulinaryUnitPure(unitQty, unitFrom, unitTo, unitFoodId),
    [unitQty, unitFrom, unitTo, unitFoodId]
  );

  const mermaResult = useMemo(
    () =>
      calculateYieldAndMermaPure({
        grossGrams: mermaGrossG,
        netRawGrams: mermaNetRawG,
        cookedFinalGrams: mermaCookedG,
        grossUnitCostPerKgARS: mermaCostPerKg,
      }),
    [mermaGrossG, mermaNetRawG, mermaCookedG, mermaCostPerKg]
  );

  const menuVarietyResult = useMemo(() => {
    const foodsA = STAGE7_SAMPLE_RECIPES[0].ingredients.map((i) => i.foodId);
    const foodsB = STAGE7_SAMPLE_RECIPES[1].ingredients.map((i) => i.foodId);
    return compareMenuIngredientVarietyPure(foodsA, foodsB);
  }, []);

  const consolidatedShopping = useMemo(() => {
    const rawStock = loadFoodStockForStage7Shopping(instId);
    const stockMapped = rawStock.map((s) => ({
      foodId: s.sku.toLowerCase().includes('arroz') ? 'food_arroz_blanco' : s.sku,
      availableGrams: Math.max(0, s.qty * 1000),
      minStockGrams: Math.max(0, s.minStock * 1000),
    }));
    const runs = STAGE7_SAMPLE_RECIPES.slice(0, 3).map((rec) => ({
      recipeIngredients: rec.ingredients,
      baseServings: rec.baseServings,
      targetServings: menuWeekPortions,
    }));
    return consolidateShoppingListPure(runs, stockMapped);
  }, [instId, menuWeekPortions]);

  const haccpEvalResult = useMemo(
    () =>
      evaluateHaccpTemperaturePure({
        stage: haccpStage,
        tempC: haccpTempC,
        coolingDurationMin: haccpCoolingMin,
      }),
    [haccpStage, haccpTempC, haccpCoolingMin]
  );

  const travelKitResult = useMemo(
    () =>
      calculateTravelKitPlanPure({
        paxCount: travelPax,
        tripHours: travelHours,
        legsCount: travelLegs,
        specialDietCount: travelSpecialDiets,
      }),
    [travelPax, travelHours, travelLegs, travelSpecialDiets]
  );

  // ============================================================================
  // HANDLERS
  // ============================================================================
  const handleCreateRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWriteActiveCap) {
      setFeedbackBanner({
        type: 'error',
        text: isDerivedViewer
          ? 'El perfil derivante es de solo lectura.'
          : `Tu rol (${effectiveRole}) no está habilitado para crear o aprobar "${activeCapability.title}".`,
      });
      return;
    }
    if (!liveDraftValidation.ok) {
      setFeedbackBanner({
        type: 'error',
        text: liveDraftValidation.errors.join(' '),
      });
      return;
    }

    setSaving(true);
    const nowISO = new Date().toISOString();
    const recordId = `ax07_${activeCapability.code}_${Date.now()}`;
    const newRecord: Stage7Record = {
      id: recordId,
      institutionId: instId,
      ax07Code: activeCapability.code,
      categoryId: activeCapability.categoryId,
      sedeName: sedeName.trim() || 'Sede Central',
      discipline: disciplineName.trim() || 'General',
      teamOrDelegation: teamOrDelegation.trim() || undefined,
      athleteId: selectedAthleteId || undefined,
      athleteName: athleteName.trim() || undefined,
      athleteDniMasked: athleteDni.trim() ? maskDniFoodPure(athleteDni.trim()) : undefined,
      status: activeCapability.workflowStates[0] || 'Activo',
      privacyTier: activeCapability.privacyTier,
      protectionLevel: activeCapability.protectionLevel,
      isMinor,
      guardianVerified: isMinor ? guardianVerified : true,
      guardianConsentVerified: isMinor ? guardianConsentVerified : true,
      nutritionApproved:
        isNutriPro &&
        (activeCapability.requiresNutritionProfessionalValidation ||
          activeCapability.code === 'AX-07-030'),
      validatedByName:
        validatedByName.trim() || (isNutriPro ? viewerName : undefined),
      foodDataSource: foodDataSource.trim() || undefined,
      photoReferenceUrl: photoReferenceUrl.trim() || undefined,
      isLocked: false,
      payload: {
        ...payloadDraft,
        foodDataSource: foodDataSource.trim() || undefined,
        validatedByName: validatedByName.trim() || (isNutriPro ? viewerName : undefined),
      },
      derivedMetrics: liveDerivedMetrics,
      versionNumber: 1,
      versionHistory: [
        {
          version: 1,
          updatedAtISO: nowISO,
          actorName: viewerName,
          reason: `Alta inicial · ${activeCapability.title}`,
          summary: liveDerivedMetrics.summaryLabel,
        },
      ],
      corrections: [],
      accessLogs: [],
      history: [
        {
          id: `h7_create_${Date.now()}`,
          atISO: nowISO,
          actorUid: viewerUid,
          actorName: viewerName,
          actorRole: effectiveRole,
          action: 'created',
          summary: `Registro creado en ${activeCapability.hostTab} (${sedeName})`,
        },
      ],
      createdByUid: viewerUid,
      createdByName: viewerName,
      createdByRole: effectiveRole,
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
    };

    const serverRes = await saveStage7ServerRecord({
      record: newRecord,
      actorUid: viewerUid,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
    });

    if (!serverRes.ok) {
      setSaving(false);
      setFeedbackBanner({
        type: 'error',
        text: serverRes.error || 'El servidor rechazó la validación del registro.',
      });
      return;
    }

    const saved = serverRes.record || newRecord;
    const next = [saved, ...records];
    setRecords(next);
    saveStage7LocalRecords(instId, next);
    if (canSyncStage7ToFirestore()) {
      await upsertStage7RecordToFirestore(saved).catch(() => undefined);
    }

    logAudit?.(
      'Registro Cocina & Calidad creado',
      'Cocina y Calidad',
      `${saved.sedeName} · ${String(saved.payload.recipeOrItemTitle || saved.athleteName || 'Operación')}`
    );
    addNotification?.({
      title: 'Registro de cocina guardado',
      body: `${saved.status} · ${saved.sedeName}`,
      level: 'info',
      moduleId: activeCapability.hostModuleId,
    });
    setFeedbackBanner({
      type: 'success',
      text: 'Registro guardado y sincronizado correctamente.',
    });
    setSaving(false);
  };

  const handleTransitionRecord = async (record: Stage7Record, nextStatus: string) => {
    const res = transitionStage7WorkflowPure({
      record,
      nextStatus,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02Code: viewerAx02Code,
    });
    if (!res.ok || !res.record) {
      setFeedbackBanner({ type: 'error', text: res.error || 'No se pudo cambiar el estado.' });
      return;
    }
    const next = records.map((r) => (r.id === record.id ? res.record! : r));
    setRecords(next);
    saveStage7LocalRecords(instId, next);
    await saveStage7ServerRecord({
      record: res.record,
      actorUid: viewerUid,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
    });
    if (canSyncStage7ToFirestore()) {
      await upsertStage7RecordToFirestore(res.record).catch(() => undefined);
    }
    setFeedbackBanner({ type: 'success', text: `Registro actualizado a "${nextStatus}".` });
  };

  const handleLockRecord = async (record: Stage7Record) => {
    const res = closeAndLockStage7RecordPure({
      record,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02Code: viewerAx02Code,
    });
    if (!res.ok || !res.record) {
      setFeedbackBanner({ type: 'error', text: res.error || 'No se pudo bloquear el registro.' });
      return;
    }
    const next = records.map((r) => (r.id === record.id ? res.record! : r));
    setRecords(next);
    saveStage7LocalRecords(instId, next);
    await lockStage7RecordOnServer({
      recordId: record.id,
      institutionId: instId,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
    });
    if (canSyncStage7ToFirestore()) {
      await upsertStage7RecordToFirestore(res.record).catch(() => undefined);
    }
    setFeedbackBanner({
      type: 'warning',
      text: 'Registro cerrado e inmutable. Futuros cambios solo por enmienda aditiva.',
    });
  };

  const handleAppendCorrection = async () => {
    if (!inspectedRecord) return;
    const res = appendStage7CorrectionPure({
      record: inspectedRecord,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02Code: viewerAx02Code,
      reason: correctionReason,
      correctionText,
    });
    if (!res.ok || !res.record) {
      setFeedbackBanner({ type: 'error', text: res.error || 'No se pudo registrar la enmienda.' });
      return;
    }
    const next = records.map((r) => (r.id === inspectedRecord.id ? res.record! : r));
    setRecords(next);
    saveStage7LocalRecords(instId, next);
    await appendStage7CorrectionOnServer({
      recordId: inspectedRecord.id,
      institutionId: instId,
      actorUid: viewerUid,
      actorName: viewerName,
      actorRole: effectiveRole,
      actorAx02RoleCode: viewerAx02Code,
      reason: correctionReason,
      correctionText,
    });
    if (canSyncStage7ToFirestore()) {
      await upsertStage7RecordToFirestore(res.record).catch(() => undefined);
    }
    setCorrectionReason('');
    setCorrectionText('');
    setFeedbackBanner({ type: 'success', text: 'Enmienda aditiva registrada en versión e historial.' });
  };

  const handleDeleteRecord = async (record: Stage7Record) => {
    if (record.isLocked) {
      setFeedbackBanner({
        type: 'error',
        text: 'No se puede eliminar un registro cerrado y bloqueado.',
      });
      return;
    }
    if (!isNutriPro && record.createdByUid !== viewerUid) {
      setFeedbackBanner({ type: 'error', text: 'Sin permisos para eliminar este registro.' });
      return;
    }
    const next = records.filter((r) => r.id !== record.id);
    setRecords(next);
    saveStage7LocalRecords(instId, next);
    if (canSyncStage7ToFirestore()) {
      await deleteStage7RecordFromFirestore(instId, record.id).catch(() => undefined);
    }
    setFeedbackBanner({ type: 'success', text: 'Registro eliminado.' });
  };

  const handlePushToCompras = () => {
    const order = pushConsolidatedShoppingToComprasModule({
      institutionId: instId,
      actorName: viewerName,
      supplierName: selectedSupplierName,
      costCenter: `Cocina & Comedor · ${sedeName}`,
      lines: consolidatedShopping.lines,
    });
    if (!order) {
      setCreatedOrderBanner('No hay faltantes netos por encima del stock actual para generar orden.');
      return;
    }
    setCreatedOrderBanner(
      `Orden enviada a Compras & Proveedores por ${currency} ${order.amount.toLocaleString('es-AR')} (${order.supplierName}).`
    );
    logAudit?.('Orden de compra generada desde Menú', 'compras_proveedores', order.code);
    addNotification?.({
      title: 'Orden de compra creada desde Cocina',
      body: order.concept,
      level: 'info',
      moduleId: 'compras_proveedores',
    });
  };

  const handlePreviewBatch = () => {
    try {
      const parsed = JSON.parse(batchRawJson) as Stage7BatchRowInput[];
      if (!Array.isArray(parsed)) throw new Error('Debe ser un arreglo JSON');
      const preview = buildStage7BatchPreviewPure({
        ax07Code: batchCapCode,
        rows: parsed,
        actorRole: effectiveRole,
        actorAx02Code: viewerAx02Code,
      });
      setBatchPreview(preview);
    } catch (err) {
      setFeedbackBanner({
        type: 'error',
        text: `JSON inválido en lote masivo: ${err instanceof Error ? err.message : String(err)}`,
      });
    }
  };

  const handleExecuteBatch = async () => {
    if (!batchPreview || batchPreview.validRows.length === 0) return;
    try {
      const parsed = JSON.parse(batchRawJson) as Stage7BatchRowInput[];
      const key = `batch_ax07_${instId}_${batchCapCode}_${Date.now()}`;
      const res = await executeStage7BulkServer({
        institutionId: instId,
        ax07Code: batchCapCode,
        actorUid: viewerUid,
        actorName: viewerName,
        actorRole: effectiveRole,
        actorAx02RoleCode: viewerAx02Code,
        idempotencyKey: key,
        rows: parsed,
      });

      if (res.ok && res.records.length > 0) {
        const next = [...res.records, ...records];
        setRecords(next);
        saveStage7LocalRecords(instId, next);
      } else {
        const cap = getStage7Capability(batchCapCode);
        if (!cap) return;
        const nowISO = new Date().toISOString();
        const createdLocal: Stage7Record[] = batchPreview.validRows.map((vr) => ({
          id: `batch_ax07_${Date.now()}_${vr.rowNumber}`,
          institutionId: instId,
          ax07Code: cap.code,
          categoryId: cap.categoryId,
          sedeName: vr.normalized.sedeName || 'Sede Central',
          discipline: vr.normalized.discipline || 'General',
          athleteId: vr.normalized.athleteId,
          athleteName: vr.normalized.athleteName,
          status: cap.workflowStates[0] || 'Activo',
          privacyTier: cap.privacyTier,
          protectionLevel: cap.protectionLevel,
          isMinor: vr.normalized.isMinor,
          guardianVerified: vr.normalized.guardianVerified,
          guardianConsentVerified: vr.normalized.guardianConsentVerified,
          foodDataSource: vr.normalized.foodDataSource,
          validatedByName: vr.normalized.validatedByName,
          isLocked: false,
          payload: vr.normalized.payload || {},
          derivedMetrics: computeStage7DerivedMetricsPure(
            cap.code,
            vr.normalized.payload || {}
          ),
          versionNumber: 1,
          versionHistory: [
            {
              version: 1,
              updatedAtISO: nowISO,
              actorName: viewerName,
              reason: 'Carga masiva idempotente',
              summary: vr.normalized.title,
            },
          ],
          corrections: [],
          accessLogs: [],
          history: [
            {
              id: `h7_batch_${Date.now()}_${vr.rowNumber}`,
              atISO: nowISO,
              actorUid: viewerUid,
              actorName: viewerName,
              actorRole: effectiveRole,
              action: 'batch_imported',
              summary: `Importación lote (${key})`,
            },
          ],
          createdByUid: viewerUid,
          createdByName: viewerName,
          createdByRole: effectiveRole,
          createdAtISO: nowISO,
          updatedAtISO: nowISO,
        }));
        const next = [...createdLocal, ...records];
        setRecords(next);
        saveStage7LocalRecords(instId, next);
      }

      setShowBatchModal(false);
      setBatchPreview(null);
      setFeedbackBanner({
        type: 'success',
        text: `Lote procesado: ${batchPreview.validRows.length} importadas, ${batchPreview.invalidRows.length} rechazadas.`,
      });
    } catch {
      setFeedbackBanner({ type: 'error', text: 'Error ejecutando la carga masiva.' });
    }
  };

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

  const surfaceCls = 'sp-modern-shell text-[var(--sp-text)]';
  const subSurfaceCls =
    'bg-[var(--sp-surface-3)] border-[var(--sp-border)] text-[var(--sp-text)]';
  const inputCls = 'sp-input text-[var(--sp-text)]';
  const mutedCls = 'text-[var(--sp-text-muted)]';

  return (
    <div className={`p-4 md:p-5 space-y-4 ${surfaceCls}`}>
      {/* Header & View Switcher */}
      <div className="sp-modern-header flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pb-3">
        <div>
          <div className="flex items-center gap-2 text-xs text-orange-600 dark:text-orange-400 font-medium flex-wrap">
            <ChefHat className="w-4 h-4 shrink-0" />
            <span>{activeInstitution.name}</span>
            <span aria-hidden="true">·</span>
            <span>{scopedCapabilities.length} capacidades activas</span>
            <span aria-hidden="true">·</span>
            <span>
              {canManageSpecialDiets
                ? 'Acceso clínico-nutricional habilitado'
                : 'Vista operativa de cocina / protegida'}
            </span>
          </div>
          <h3 className="text-lg md:text-xl font-bold mt-1">{title}</h3>
          <p className={`text-xs mt-0.5 ${mutedCls}`}>{subtitle}</p>
        </div>

        <div className="sp-segmented flex flex-wrap items-center gap-1">
          {(
            [
              { id: 'operacion', label: 'Operación' },
              { id: 'recetario', label: 'Recetario & Calculadoras' },
              { id: 'menus_compras', label: 'Menús & Compras' },
              { id: 'cocina_calidad', label: 'HACCP, Viajes & Calidad' },
              ...(showAuditMatrix ? [{ id: 'auditoria', label: 'Catálogo de Funciones' }] : []),
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() =>
                setViewMode(
                  t.id as
                    | 'operacion'
                    | 'recetario'
                    | 'menus_compras'
                    | 'cocina_calidad'
                    | 'auditoria'
                )
              }
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                viewMode === t.id
                  ? 'bg-orange-500 text-white shadow-xs'
                  : 'text-[var(--sp-text-muted)] hover:text-[var(--sp-text)] hover:bg-[var(--sp-surface-2)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Professional Scope, Zero Paid AI & Source Estimation Banner */}
      <div
        className={`rounded-xl border p-3 flex items-start gap-2.5 text-xs ${
          isDark
            ? 'bg-amber-950/20 border-amber-500/30 text-amber-200'
            : 'bg-amber-50 border-amber-200 text-amber-900'
        }`}
      >
        <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
        <div className="space-y-0.5">
          <p className="font-semibold">Resguardo profesional, fuentes declaradas y privacidad de dietas</p>
          <p>{STAGE7_NON_DIAGNOSTIC_NOTICE}</p>
          <p className="opacity-90">{STAGE7_SOURCE_ESTIMATION_NOTICE}</p>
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
          <button
            type="button"
            onClick={() => setFeedbackBanner(null)}
            aria-label="Cerrar aviso"
            className="cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* KPI Strip */}
      {!compactMode && (
        <div className="grid grid-cols-2 md:grid-cols-6 gap-2.5">
          <div className={`rounded-xl border p-3 ${subSurfaceCls}`}>
            <p className={`text-[11px] ${mutedCls}`}>Registros visibles</p>
            <p className="text-lg font-bold font-mono tabular-nums mt-0.5">{analytics.totalRecords}</p>
          </div>
          <div className={`rounded-xl border p-3 ${subSurfaceCls}`}>
            <p className={`text-[11px] ${mutedCls}`}>Menús aprobados</p>
            <p className="text-lg font-bold font-mono tabular-nums text-emerald-400 mt-0.5">
              {analytics.approvedMenus}
            </p>
          </div>
          <div className={`rounded-xl border p-3 ${subSurfaceCls}`}>
            <p className={`text-[11px] ${mutedCls}`}>Cumplimiento HACCP</p>
            <p className="text-lg font-bold font-mono tabular-nums text-sky-400 mt-0.5">
              {analytics.haccpCompliancePct}%
            </p>
          </div>
          <div className={`rounded-xl border p-3 ${subSurfaceCls}`}>
            <p className={`text-[11px] ${mutedCls}`}>Desperdicio medio</p>
            <p className="text-lg font-bold font-mono tabular-nums text-amber-400 mt-0.5">
              {analytics.wastePct}%
            </p>
          </div>
          <div className={`rounded-xl border p-3 ${subSurfaceCls}`}>
            <p className={`text-[11px] ${mutedCls}`}>Aceptación comedor</p>
            <p className="text-lg font-bold font-mono tabular-nums text-orange-400 mt-0.5">
              {analytics.satisfactionAvgPct}%
            </p>
          </div>
          <div className={`rounded-xl border p-3 ${subSurfaceCls}`}>
            <p className={`text-[11px] ${mutedCls}`}>Bloqueados / Cerrados</p>
            <p className="text-lg font-bold font-mono tabular-nums text-violet-400 mt-0.5">
              {analytics.lockedRecords}
            </p>
          </div>
        </div>
      )}

      {/* TAB 1: OPERACIÓN AX-07 */}
      {viewMode === 'operacion' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          {/* Left: Form */}
          <div className="xl:col-span-5 space-y-3">
            <div className={`rounded-xl border p-3.5 space-y-3 ${subSurfaceCls}`}>
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-semibold">Nueva carga operativa</h4>
                {!isDerivedViewer && (
                  <button
                    type="button"
                    onClick={() => setShowBatchModal(true)}
                    className={`px-2.5 py-1 rounded-lg text-xs border flex items-center gap-1 cursor-pointer ${
                      isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    <UploadCloud className="w-3.5 h-3.5" /> Lote masivo
                  </button>
                )}
              </div>

              {scopedCategories.length > 1 && (
                <div>
                  <label className={`block text-[11px] mb-1 ${mutedCls}`}>Área operativa</label>
                  <select
                    value={selectedCategoryId}
                    onChange={(e) => setSelectedCategoryId(e.target.value as Ax07CategoryId | 'ALL')}
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputCls}`}
                  >
                    <option value="ALL">Todas las áreas ({scopedCapabilities.length})</option>
                    {scopedCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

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
                    <label className={`block text-[11px] mb-1 ${mutedCls}`}>Sede / Comedor</label>
                    <input
                      type="text"
                      value={sedeName}
                      onChange={(e) => setSedeName(e.target.value)}
                      className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputCls}`}
                    />
                  </div>
                  <div>
                    <label className={`block text-[11px] mb-1 ${mutedCls}`}>Disciplina / Servicio</label>
                    <input
                      list="stage7-disciplines"
                      value={disciplineName}
                      onChange={(e) => setDisciplineName(e.target.value)}
                      className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputCls}`}
                    />
                    <datalist id="stage7-disciplines">
                      {unifiedCategories.map((c) => (
                        <option key={c.id} value={c.name} />
                      ))}
                    </datalist>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={`block text-[11px] mb-1 ${mutedCls}`}>Equipo / Delegación</label>
                    <input
                      type="text"
                      value={teamOrDelegation}
                      onChange={(e) => setTeamOrDelegation(e.target.value)}
                      className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputCls}`}
                    />
                  </div>
                  <div>
                    <label className={`block text-[11px] mb-1 ${mutedCls}`}>Deportista (si aplica)</label>
                    <input
                      type="text"
                      value={athleteName}
                      onChange={(e) => setAthleteName(e.target.value)}
                      placeholder="Opcional si es receta/lote"
                      className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputCls}`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={`block text-[11px] mb-1 ${mutedCls}`}>Fuente de datos / tabla *</label>
                    <input
                      type="text"
                      value={foodDataSource}
                      onChange={(e) => setFoodDataSource(e.target.value)}
                      className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputCls}`}
                    />
                  </div>
                  <div>
                    <label className={`block text-[11px] mb-1 ${mutedCls}`}>Profesional revisor / responsable</label>
                    <input
                      type="text"
                      value={validatedByName}
                      onChange={(e) => setValidatedByName(e.target.value)}
                      placeholder={activeCapability.requiresNutritionProfessionalValidation ? 'Obligatorio Lic. Nutrición' : 'Opcional'}
                      className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputCls}`}
                    />
                  </div>
                </div>

                {(activeCapability.code === 'AX-07-007' || activeCapability.code === 'AX-07-085') && (
                  <div>
                    <label className={`block text-[11px] mb-1 ${mutedCls}`}>URL segura de foto/video propio (https://)</label>
                    <input
                      type="url"
                      value={photoReferenceUrl}
                      onChange={(e) => setPhotoReferenceUrl(e.target.value)}
                      placeholder="https://..."
                      className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputCls}`}
                    />
                  </div>
                )}

                {athleteName.trim() !== '' && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className={`block text-[11px] mb-1 ${mutedCls}`}>DNI (enmascarado al guardar)</label>
                      <input
                        type="text"
                        value={athleteDni}
                        onChange={(e) => setAthleteDni(e.target.value)}
                        className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputCls}`}
                      />
                    </div>
                  </div>
                )}

                {/* Minor & Legal Guardian Verification Gate */}
                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isMinor}
                      onChange={(e) => setIsMinor(e.target.checked)}
                    />
                    <span>Involucra menor de edad</span>
                  </label>
                  {isMinor && (
                    <>
                      <label className="flex items-center gap-1.5 cursor-pointer text-amber-400">
                        <input
                          type="checkbox"
                          checked={guardianVerified}
                          onChange={(e) => setGuardianVerified(e.target.checked)}
                        />
                        <span>Responsable legal verificado</span>
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer text-amber-400">
                        <input
                          type="checkbox"
                          checked={guardianConsentVerified}
                          onChange={(e) => setGuardianConsentVerified(e.target.checked)}
                        />
                        <span>Consentimiento explícito</span>
                      </label>
                    </>
                  )}
                </div>

                {/* Dynamic Fields */}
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
                      ) : field.type === 'checkbox' ? (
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
                          type={
                            field.type === 'number'
                              ? 'number'
                              : field.type === 'date'
                                ? 'date'
                                : field.type === 'time'
                                  ? 'time'
                                  : 'text'
                          }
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

                {/* Live Derived Preview + Errors */}
                <div className={`rounded-lg border p-2.5 text-xs ${SEVERITY_STYLE[liveDerivedMetrics.severity]}`}>
                  <div className="flex items-center gap-1.5 font-semibold">
                    <Calculator className="w-3.5 h-3.5 shrink-0" />
                    <span>Evaluación y cálculo local (sin API paga)</span>
                  </div>
                  <p className="mt-1 font-mono text-[11px]">{liveDerivedMetrics.summaryLabel}</p>
                  {!liveDraftValidation.ok && (
                    <p className="mt-1 text-rose-300 font-medium">{liveDraftValidation.errors[0]}</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={saving || !canWriteActiveCap}
                  className="w-full py-2 px-4 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  {saving ? 'Guardando...' : 'Guardar registro'}
                </button>
              </form>
            </div>
          </div>

          {/* Right: Records List */}
          <div className="xl:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 opacity-60" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar función, receta, menú o estado..."
                  className={`w-full rounded-lg border pl-8 pr-3 py-1.5 text-xs ${inputCls}`}
                />
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    exportStage7MinimizedCSV(activeInstitution.name, visibleRecords, {
                      uid: viewerUid,
                      institutionId: instId,
                      role: effectiveRole,
                      ax02Code: viewerAx02Code,
                    })
                  }
                  className={`px-2.5 py-1.5 rounded-lg border text-xs flex items-center gap-1 cursor-pointer ${
                    isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" /> CSV Minimizado
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportStage7MinimizedPDF(activeInstitution.name, visibleRecords, {
                      uid: viewerUid,
                      institutionId: instId,
                      role: effectiveRole,
                      ax02Code: viewerAx02Code,
                    })
                  }
                  className={`px-2.5 py-1.5 rounded-lg border text-xs flex items-center gap-1 cursor-pointer ${
                    isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  <Download className="w-3.5 h-3.5" /> PDF Minimizado
                </button>
              </div>
            </div>

            {loadingServer && (
              <p className={`text-xs ${mutedCls}`}>Sincronizando operaciones alimentarias...</p>
            )}

            {visibleRecords.length === 0 ? (
              <div className={`rounded-xl border p-6 text-center text-xs ${subSurfaceCls}`}>
                No hay registros visibles para el filtro y permisos actuales.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[700px] overflow-y-auto pr-1">
                {visibleRecords.map((rec) => {
                  const cap = getStage7Capability(rec.ax07Code);
                  const access = evaluateStage7AccessPure(rec, {
                    uid: viewerUid,
                    institutionId: instId,
                    role: effectiveRole,
                    ax02Code: viewerAx02Code,
                  });
                  const itemLabel = String(
                    rec.payload.recipeOrItemTitle ||
                      rec.payload.recipeName ||
                      rec.payload.menuTitle ||
                      rec.payload.operationalKitchenLabel ||
                      rec.athleteName ||
                      cap?.title ||
                      'Registro operativo'
                  );
                  return (
                    <div key={rec.id} className={`rounded-xl border p-3.5 space-y-2 ${subSurfaceCls}`}>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 text-[11px] text-orange-400 font-medium flex-wrap">
                            <span>{rec.status}</span>
                            {rec.nutritionApproved && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-emerald-400">Aval Nutrición</span>
                              </>
                            )}
                            {rec.isLocked && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-violet-400 inline-flex items-center gap-1">
                                  <Lock className="w-3 h-3" /> Inmutable
                                </span>
                              </>
                            )}
                            {rec.isMinor && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className={rec.guardianConsentVerified ? 'text-emerald-400' : 'text-amber-400'}>
                                  {rec.guardianConsentVerified ? 'Menor c/ Consentimiento' : 'Menor s/ Consentimiento'}
                                </span>
                              </>
                            )}
                          </div>
                          <h5 className="text-sm font-semibold mt-0.5">{itemLabel}</h5>
                          <p className={`text-[11px] ${mutedCls}`}>
                            {rec.sedeName} · {rec.discipline}
                            {rec.teamOrDelegation ? ` · ${rec.teamOrDelegation}` : ''}
                            {rec.foodDataSource ? ` · Fuente: ${rec.foodDataSource}` : ''}
                            {rec.validatedByName ? ` · Validado: ${rec.validatedByName}` : ''}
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
                                  className="px-2 py-1 rounded-md text-[11px] border border-orange-500/30 text-orange-400 hover:bg-orange-500/10 cursor-pointer"
                                >
                                  {st}
                                </button>
                              ))}
                          {cap?.lockable &&
                            !rec.isLocked &&
                            !access.readOnly &&
                            (rec.protectionLevel !== 'strict_nutrition_clinical' || canManageSpecialDiets) &&
                            (cap.code !== 'AX-07-030' || canApproveInstitutionalMenuPure(effectiveRole, viewerAx02Code)) && (
                              <button
                                type="button"
                                onClick={() => handleLockRecord(rec)}
                                className="px-2 py-1 rounded-md text-[11px] border border-violet-500/30 text-violet-400 hover:bg-violet-500/10 inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Lock className="w-3 h-3" /> Cerrar
                              </button>
                            )}
                          <button
                            type="button"
                            onClick={() => setInspectRecordId(rec.id)}
                            className={`px-2 py-1 rounded-md text-[11px] border inline-flex items-center gap-1 cursor-pointer ${
                              isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-200'
                            }`}
                          >
                            <History className="w-3 h-3" /> Versiones
                          </button>
                          {!rec.isLocked && (isNutriPro || rec.createdByUid === viewerUid) && (
                            <button
                              type="button"
                              onClick={() => handleDeleteRecord(rec)}
                              className="p-1 rounded-md text-rose-400 hover:bg-rose-500/10 cursor-pointer"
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

      {/* TAB 2: RECETARIO FILTRABLE & CALCULADORAS DETERMINÍSTICAS LOCALES */}
      {viewMode === 'recetario' && (
        <div className="space-y-4">
          {/* Filters Bar (7.2) */}
          <div className={`rounded-xl border p-3.5 space-y-2.5 ${subSurfaceCls}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Utensils className="w-4 h-4 text-orange-400" />
                <span>Biblioteca Filtrable y Necesidades Alimentarias</span>
              </div>
              <select
                value={excludedAllergen}
                onChange={(e) => setExcludedAllergen(e.target.value)}
                className={`rounded-lg border px-2.5 py-1 text-xs ${inputCls}`}
              >
                <option value="">Incluir todos los alérgenos declarados</option>
                {STAGE7_ALLERGEN_LIST.map((alg) => (
                  <option key={alg.code} value={alg.code}>
                    Excluir alérgeno: {alg.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'ALL', label: 'Todas' },
                  { id: 'glutenFreeVerified', label: 'Sin Gluten / TACC verificado' },
                  { id: 'dairyFree', label: 'Sin Lácteos' },
                  { id: 'vegetarian', label: 'Vegetariano' },
                  { id: 'vegan', label: 'Vegano c/ revisión profesional' },
                  { id: 'lowCost', label: 'Bajo costo por ración' },
                  { id: 'batchCookingReady', label: 'Cocina en lote' },
                  { id: 'noImmediateFridge', label: 'Sin refrigeración inmediata' },
                  { id: 'quickPreTraining', label: 'Pre-entreno rápido' },
                ] as const
              ).map((tag) => (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => setRecipeFilterTag(tag.id)}
                  className={`px-2.5 py-1 rounded-md text-xs border cursor-pointer ${
                    recipeFilterTag === tag.id
                      ? 'bg-emerald-500 text-white border-emerald-500'
                      : isDark
                        ? 'border-slate-700 text-slate-300'
                        : 'border-slate-300 text-slate-700'
                  }`}
                >
                  {tag.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
              {filteredRecipes.map((rec) => (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => setSelectedSampleRecipeId(rec.id)}
                  className={`text-left rounded-lg border p-2.5 text-xs transition-colors cursor-pointer ${
                    selectedSampleRecipeId === rec.id
                      ? 'border-orange-500 bg-orange-500/10'
                      : isDark
                        ? 'border-slate-800 hover:border-slate-700'
                        : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <p className="font-semibold line-clamp-2">{rec.name}</p>
                  <p className={`text-[11px] mt-1 ${mutedCls}`}>
                    {rec.moment} · Prep {rec.prepTimeMin}m + Coc {rec.cookTimeMin}m · {rec.baseServings} porc.
                  </p>
                  <p className="text-[11px] text-emerald-400 mt-0.5 truncate">
                    Textura: {rec.adaptedTextureOption}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Recipe Scaler & Local ARGENFOODS Nutrition + Cost */}
            <div className={`rounded-xl border p-4 space-y-3 ${subSurfaceCls}`}>
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Calculator className="w-4 h-4 text-violet-400" />
                <span>Escalado, Nutrición Local y Costos</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className={`block text-[11px] mb-1 ${mutedCls}`}>Comensales objetivo</label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={targetServings}
                    onChange={(e) => setTargetServings(Math.max(1, Number(e.target.value)))}
                    className={`w-full rounded-lg border px-2 py-1 ${inputCls}`}
                  />
                </div>
                <div>
                  <label className={`block text-[11px] mb-1 ${mutedCls}`}>Envase / porción ({currency})</label>
                  <input
                    type="number"
                    min={0}
                    value={packagingPerServing}
                    onChange={(e) => setPackagingPerServing(Math.max(0, Number(e.target.value)))}
                    className={`w-full rounded-lg border px-2 py-1 ${inputCls}`}
                  />
                </div>
              </div>
              <div className="rounded-lg border border-violet-500/30 bg-violet-500/10 p-3 text-xs space-y-1 font-mono tabular-nums">
                <p className="font-semibold text-violet-300">
                  Por porción ({recipeCalcResult.perServing.grams} g netos):
                </p>
                <p>
                  {recipeCalcResult.perServing.kcal} kcal · P {recipeCalcResult.perServing.proteinG}g · HC{' '}
                  {recipeCalcResult.perServing.carbsG}g · G {recipeCalcResult.perServing.fatG}g
                </p>
                <p>
                  Fibra {recipeCalcResult.perServing.fiberG}g · Na {recipeCalcResult.perServing.sodiumMg}mg · Fe{' '}
                  {recipeCalcResult.perServing.ironMg}mg
                </p>
                <p className="text-emerald-300">
                  Costo porción: {currency} {recipeCalcResult.perServing.costARS.toLocaleString('es-AR')} · Lote:{' '}
                  {currency} {recipeCalcResult.totalsBatch.totalBatchCostARS.toLocaleString('es-AR')}
                </p>
              </div>
              <div className="space-y-1 max-h-40 overflow-y-auto text-[11px]">
                {recipeCalcResult.ingredients.map((ing) => (
                  <div key={ing.foodId} className="flex justify-between gap-2 py-0.5 border-b border-slate-700/20">
                    <span>{ing.foodName}</span>
                    <span className="font-mono tabular-nums">
                      Neto {ing.netGramsTotal}g (Bruto compra {ing.grossPurchaseGrams}g)
                    </span>
                  </div>
                ))}
              </div>
              <p className={`text-[11px] ${mutedCls}`}>
                Fuentes: {recipeCalcResult.sources.join(' | ')} · Alérgenos:{' '}
                {recipeCalcResult.dietFlags.allergens.length
                  ? recipeCalcResult.dietFlags.allergens.join(', ')
                  : 'Ninguno declarado'}
              </p>
            </div>

            {/* Unit Converter + Variant Comparator */}
            <div className={`rounded-xl border p-4 space-y-3 ${subSurfaceCls}`}>
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Scale className="w-4 h-4 text-sky-400" />
                <span>Conversión de Unidades y Variantes</span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <input
                  type="number"
                  step="any"
                  value={unitQty}
                  onChange={(e) => setUnitQty(Number(e.target.value))}
                  className={`rounded-lg border px-2 py-1 ${inputCls}`}
                />
                <select
                  value={unitFrom}
                  onChange={(e) => setUnitFrom(e.target.value)}
                  className={`rounded-lg border px-2 py-1 ${inputCls}`}
                >
                  {STAGE7_CULINARY_UNITS.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.label}
                    </option>
                  ))}
                </select>
                <select
                  value={unitTo}
                  onChange={(e) => setUnitTo(e.target.value)}
                  className={`rounded-lg border px-2 py-1 ${inputCls}`}
                >
                  {STAGE7_CULINARY_UNITS.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.label}
                    </option>
                  ))}
                </select>
              </div>
              <select
                value={unitFoodId}
                onChange={(e) => setUnitFoodId(e.target.value)}
                className={`w-full rounded-lg border px-2 py-1 text-xs ${inputCls}`}
              >
                {STAGE7_LOCAL_FOOD_DB.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
              <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 p-2.5 text-xs font-mono">
                {unitConversionResult.note}
              </div>

              <div className="pt-2 border-t border-slate-700/20 space-y-2">
                <label className={`block text-[11px] ${mutedCls}`}>
                  Comparar contra Variante B:
                </label>
                <select
                  value={variantBRecipeId}
                  onChange={(e) => setVariantBRecipeId(e.target.value)}
                  className={`w-full rounded-lg border px-2 py-1 text-xs ${inputCls}`}
                >
                  {STAGE7_SAMPLE_RECIPES.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
                <div className="rounded-lg border border-slate-700/30 p-2.5 text-[11px] font-mono space-y-0.5">
                  <p>
                    Δ Energía: {variantComparison.deltaKcalPerServing > 0 ? '+' : ''}
                    {variantComparison.deltaKcalPerServing} kcal/porc · Δ Proteína:{' '}
                    {variantComparison.deltaProteinGPerServing > 0 ? '+' : ''}
                    {variantComparison.deltaProteinGPerServing} g
                  </p>
                  <p>
                    Δ Costo: {variantComparison.deltaCostARSPerServing > 0 ? '+' : ''}
                    {currency} {variantComparison.deltaCostARSPerServing}/porc
                  </p>
                </div>
              </div>
            </div>

            {/* Real Cooking Yield & Merma */}
            <div className={`rounded-xl border p-4 space-y-3 ${subSurfaceCls}`}>
              <div className="flex items-center gap-2 text-sm font-semibold">
                <ChefHat className="w-4 h-4 text-emerald-400" />
                <span>Merma y Rendimiento Real Post-Cocción</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className={`block text-[11px] mb-1 ${mutedCls}`}>Peso Bruto compra (g)</label>
                  <input
                    type="number"
                    value={mermaGrossG}
                    onChange={(e) => setMermaGrossG(Number(e.target.value))}
                    className={`w-full rounded-lg border px-2 py-1 ${inputCls}`}
                  />
                </div>
                <div>
                  <label className={`block text-[11px] mb-1 ${mutedCls}`}>Neto crudo limpio (g)</label>
                  <input
                    type="number"
                    value={mermaNetRawG}
                    onChange={(e) => setMermaNetRawG(Number(e.target.value))}
                    className={`w-full rounded-lg border px-2 py-1 ${inputCls}`}
                  />
                </div>
                <div>
                  <label className={`block text-[11px] mb-1 ${mutedCls}`}>Peso final cocido (g)</label>
                  <input
                    type="number"
                    value={mermaCookedG}
                    onChange={(e) => setMermaCookedG(Number(e.target.value))}
                    className={`w-full rounded-lg border px-2 py-1 ${inputCls}`}
                  />
                </div>
                <div>
                  <label className={`block text-[11px] mb-1 ${mutedCls}`}>Precio bruto / kg ({currency})</label>
                  <input
                    type="number"
                    value={mermaCostPerKg}
                    onChange={(e) => setMermaCostPerKg(Number(e.target.value))}
                    className={`w-full rounded-lg border px-2 py-1 ${inputCls}`}
                  />
                </div>
              </div>
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs font-mono space-y-1">
                <p>Merma limpieza: {mermaResult.mermaGrams} g ({mermaResult.mermaPct}%)</p>
                <p>Rendimiento comestible: {mermaResult.edibleYieldPct}% · Factor cocción: {mermaResult.cookingFactorPct}%</p>
                <p>Rendimiento total final: {mermaResult.totalYieldPct}%</p>
                <p className="text-emerald-300 font-semibold">
                  Costo real neto por kg comestible: {currency} {mermaResult.effectiveNetCostPerKgARS.toLocaleString('es-AR')}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: MENÚS & COMPRAS CONSOLIDADAS (PUENTE REAL A COMPRAS_PROVEEDORES) */}
      {viewMode === 'menus_compras' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className={`lg:col-span-4 rounded-xl border p-4 space-y-3 ${subSurfaceCls}`}>
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Utensils className="w-4 h-4 text-sky-400" />
              <span>Comparador de Variedad de Menús</span>
            </div>
            <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 p-3 text-xs space-y-1">
              <p className="font-semibold">{menuVarietyResult.winnerLabel}</p>
              <p className="font-mono">
                Menú A: {menuVarietyResult.uniqueCountA} ingr. ({menuVarietyResult.foodGroupsCountA} grupos) · Menú B:{' '}
                {menuVarietyResult.uniqueCountB} ingr. ({menuVarietyResult.foodGroupsCountB} grupos)
              </p>
              <p className={mutedCls}>
                Solapamiento entre ciclos: {menuVarietyResult.overlapPct}% ({menuVarietyResult.sharedIngredientsCount} compartidos)
              </p>
            </div>
            <p className={`text-[11px] ${mutedCls}`}>
              La aprobación institucional oficial solo puede firmarse con perfil Lic. en Nutrición o autoridad habilitada.
            </p>
          </div>

          <div className={`lg:col-span-8 rounded-xl border p-4 space-y-3 ${subSurfaceCls}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <ShoppingCart className="w-4 h-4 text-amber-400" />
                <span>Lista de Compras Consolidada vs Stock Real</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  value={menuWeekPortions}
                  onChange={(e) => setMenuWeekPortions(Math.max(1, Number(e.target.value)))}
                  className={`w-20 rounded-lg border px-2 py-1 text-xs ${inputCls}`}
                  title="Raciones objetivo"
                />
                <button
                  type="button"
                  onClick={handlePushToCompras}
                  className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" /> Enviar a Compras & Proveedores
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
              <div>
                <label className={`block text-[11px] mb-1 ${mutedCls}`}>Proveedor adjudicado</label>
                <input
                  type="text"
                  value={selectedSupplierName}
                  onChange={(e) => setSelectedSupplierName(e.target.value)}
                  className={`w-full rounded-lg border px-2.5 py-1 ${inputCls}`}
                />
              </div>
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2 flex items-center justify-between font-mono">
                <span>Faltantes críticos: {consolidatedShopping.criticalShortagesCount}</span>
                <span className="font-bold">
                  Est.: {currency} {consolidatedShopping.totalEstimatedCostARS.toLocaleString('es-AR')}
                </span>
              </div>
            </div>

            {createdOrderBanner && (
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-2.5 text-xs text-emerald-300">
                {createdOrderBanner}
              </div>
            )}

            <div className="overflow-x-auto max-h-64 border rounded-lg border-[var(--sp-border)]">
              <table className="sp-modern-table w-full text-left text-xs">
                <thead>
                  <tr>
                    <th className="p-2">Alimento</th>
                    <th className="p-2">Requerido</th>
                    <th className="p-2">Stock</th>
                    <th className="p-2">A comprar</th>
                    <th className="p-2">Estado</th>
                    <th className="p-2 text-right">Est. ({currency})</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--sp-border)] font-mono tabular-nums">
                  {consolidatedShopping.lines.map((line) => (
                    <tr key={line.foodId}>
                      <td className="p-2 font-sans">{line.foodName}</td>
                      <td className="p-2">{line.requiredPurchaseKg} kg</td>
                      <td className="p-2">{Math.round(line.availableGrams / 10) / 100} kg</td>
                      <td className="p-2 font-semibold">{line.netToBuyKg} kg</td>
                      <td className="p-2">
                        <span
                          className={
                            line.stockAlert === 'FALTANTE_CRITICO'
                              ? 'text-rose-400'
                              : line.stockAlert === 'BAJO_MINIMO'
                                ? 'text-amber-400'
                                : 'text-emerald-400'
                          }
                        >
                          {line.stockAlert === 'FALTANTE_CRITICO'
                            ? 'Stock Crítico'
                            : line.stockAlert === 'BAJO_MINIMO'
                              ? 'Bajo Mínimo'
                              : 'Óptimo'}
                        </span>
                      </td>
                      <td className="p-2 text-right">{line.estimatedOrderCostARS.toLocaleString('es-AR')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: COCINA HACCP, VIAJES & PUENTE OPERATIVO DE ALERGIAS */}
      {viewMode === 'cocina_calidad' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Sanitized Kitchen Allergy/Special Diet Labels */}
          <div className={`rounded-xl border p-4 space-y-2.5 ${subSurfaceCls}`}>
            <div className="flex items-center gap-2 text-sm font-semibold">
              <ShieldAlert className="w-4 h-4 text-amber-400" />
              <span>Etiquetas Operativas de Cocina (Sin Datos Clínicos Privados)</span>
            </div>
            {kitchenDietTickets.length === 0 ? (
              <p className={`text-xs ${mutedCls}`}>Sin adaptaciones activas registradas.</p>
            ) : (
              kitchenDietTickets.map((t) => (
                <div key={t.recordId} className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-2.5 text-xs space-y-1">
                  <p className="font-semibold text-amber-300">{t.operationalLabel}</p>
                  <p className={`text-[11px] ${mutedCls}`}>
                    Fuente: {t.source} · Autorizado: {t.validatedBy}
                  </p>
                </div>
              ))
            )}
          </div>

          {/* HACCP Thermal & Cooling Guard */}
          <div className={`rounded-xl border p-4 space-y-3 ${subSurfaceCls}`}>
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Thermometer className="w-4 h-4 text-rose-400" />
              <span>Verificador Térmico HACCP</span>
            </div>
            <select
              value={haccpStage}
              onChange={(e) =>
                setHaccpStage(
                  e.target.value as
                    | 'coccion'
                    | 'mantenimiento_caliente'
                    | 'heladera'
                    | 'freezer'
                    | 'enfriamiento'
                    | 'vianda_transporte'
                )
              }
              className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputCls}`}
            >
              <option value="coccion">Cocción núcleo (&ge; 75°C)</option>
              <option value="mantenimiento_caliente">Mantenimiento caliente (&ge; 65°C)</option>
              <option value="heladera">Heladera / Recepción fría (&le; 4°C)</option>
              <option value="freezer">Freezer (&le; -18°C)</option>
              <option value="enfriamiento">Abatimiento rápido (&le; 4°C / 6h)</option>
              <option value="vianda_transporte">Conservadora viandas transporte (&le; 5°C)</option>
            </select>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className={`block text-[11px] mb-1 ${mutedCls}`}>Temperatura (°C)</label>
                <input
                  type="number"
                  step="0.1"
                  value={haccpTempC}
                  onChange={(e) => setHaccpTempC(Number(e.target.value))}
                  className={`w-full rounded-lg border px-2 py-1 ${inputCls}`}
                />
              </div>
              {haccpStage === 'enfriamiento' && (
                <div>
                  <label className={`block text-[11px] mb-1 ${mutedCls}`}>Tiempo (min)</label>
                  <input
                    type="number"
                    value={haccpCoolingMin}
                    onChange={(e) => setHaccpCoolingMin(Number(e.target.value))}
                    className={`w-full rounded-lg border px-2 py-1 ${inputCls}`}
                  />
                </div>
              )}
            </div>
            <div className={`rounded-lg border p-3 text-xs font-mono ${SEVERITY_STYLE[haccpEvalResult.severity]}`}>
              <p className="font-semibold">{haccpEvalResult.status}</p>
              <p className="mt-0.5">{haccpEvalResult.message}</p>
            </div>
          </div>

          {/* Travel Kit Planner (7.8) */}
          <div className={`rounded-xl border p-4 space-y-3 ${subSurfaceCls}`}>
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Plane className="w-4 h-4 text-sky-400" />
              <span>Dimensionador de Kits y Viandas de Viaje</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className={`block text-[11px] mb-1 ${mutedCls}`}>Personas delegación</label>
                <input
                  type="number"
                  value={travelPax}
                  onChange={(e) => setTravelPax(Number(e.target.value))}
                  className={`w-full rounded-lg border px-2 py-1 ${inputCls}`}
                />
              </div>
              <div>
                <label className={`block text-[11px] mb-1 ${mutedCls}`}>Duración viaje (h)</label>
                <input
                  type="number"
                  value={travelHours}
                  onChange={(e) => setTravelHours(Number(e.target.value))}
                  className={`w-full rounded-lg border px-2 py-1 ${inputCls}`}
                />
              </div>
              <div>
                <label className={`block text-[11px] mb-1 ${mutedCls}`}>Tramos / paradas</label>
                <input
                  type="number"
                  value={travelLegs}
                  onChange={(e) => setTravelLegs(Number(e.target.value))}
                  className={`w-full rounded-lg border px-2 py-1 ${inputCls}`}
                />
              </div>
              <div>
                <label className={`block text-[11px] mb-1 ${mutedCls}`}>Dietas especiales identif.</label>
                <input
                  type="number"
                  value={travelSpecialDiets}
                  onChange={(e) => setTravelSpecialDiets(Number(e.target.value))}
                  className={`w-full rounded-lg border px-2 py-1 ${inputCls}`}
                />
              </div>
            </div>
            <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 p-3 text-xs font-mono space-y-0.5">
              <p>Kits totales: {travelKitResult.snackKitsTotal} ({travelKitResult.snackKitsSpecialIdentified} rotulados)</p>
              <p>Viandas principales: {travelKitResult.mainMealViandas} · Conservadoras: {travelKitResult.coolerUnitsSuggested}</p>
              <p>Agua sugerida: {travelKitResult.waterLitersRecommended} L · Contingencia demoras: {travelKitResult.delayContingencyRations} raciones</p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: CATÁLOGO DE FUNCIONES */}
      {viewMode === 'auditoria' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="font-semibold">Catálogo de Funciones Operativas</span>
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

          <div className="overflow-x-auto max-h-[540px] border rounded-xl border-[var(--sp-border)]">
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
                    <td className={`p-2.5 whitespace-nowrap text-[11px] ${mutedCls}`}>
                      {ATHLONIX_STAGE7_CATEGORIES.find((cat) => cat.id === cap.categoryId)?.shortTitle || cap.categoryTitle.replace(/^\d+\.\d+\s*/, '')}
                    </td>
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
                        className="px-2 py-1 rounded bg-orange-500/15 text-orange-400 hover:bg-orange-500/25 text-[11px] cursor-pointer"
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

      {/* MODAL: TRACEABILITY, VERSIONING & ADDITIVE AMENDMENTS */}
      {inspectedRecord && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className={`w-full max-w-2xl rounded-2xl border p-5 space-y-4 max-h-[90vh] overflow-y-auto ${surfaceCls}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-orange-400" />
                <h4 className="font-bold text-sm">
                  Trazabilidad e Historial — {getStage7Capability(inspectedRecord.ax07Code)?.title || 'Registro operativo'}
                </h4>
              </div>
              <button type="button" onClick={() => setInspectRecordId(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5 text-xs">
              <p className="font-semibold">Historial de cambios y versiones</p>
              {(inspectedRecord.history || []).map((h, i) => (
                <div key={`${h.id}_${i}`} className={`rounded-lg border p-2 ${subSurfaceCls}`}>
                  <span className="font-mono text-[11px]">{h.atISO.slice(0, 16)}</span> ·{' '}
                  <strong>{h.actorName}</strong> ({h.actorRole}) · {h.action} — {h.summary}
                </div>
              ))}
            </div>

            {(inspectedRecord.corrections || []).length > 0 && (
              <div className="space-y-1.5 text-xs">
                <p className="font-semibold text-violet-400">Enmiendas aditivas registradas</p>
                {inspectedRecord.corrections.map((c) => (
                  <div key={c.id} className="rounded-lg border border-violet-500/30 p-2">
                    <p className="font-semibold">
                      {c.reason} · {c.actorName}
                    </p>
                    <p>{c.correctionText}</p>
                  </div>
                ))}
              </div>
            )}

            {!isDerivedViewer && (
              <div className={`rounded-xl border p-3 space-y-2 ${subSurfaceCls}`}>
                <p className="text-xs font-semibold">
                  Agregar enmienda / corrección aditiva (sin sobrescribir el historial original)
                </p>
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
                  placeholder="Detalle aditivo verificado..."
                  className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputCls}`}
                />
                <button
                  type="button"
                  onClick={handleAppendCorrection}
                  className="px-3 py-1.5 rounded-lg bg-violet-500 hover:bg-violet-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Registrar enmienda
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL: BATCH DRY-RUN PREVIEW + IDEMPOTENT IMPORT */}
      {showBatchModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className={`w-full max-w-2xl rounded-2xl border p-5 space-y-3 max-h-[90vh] overflow-y-auto ${surfaceCls}`}>
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm">
                Carga Masiva (Vista Previa, Validación e Idempotencia)
              </h4>
              <button type="button" onClick={() => setShowBatchModal(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className={`block text-[11px] mb-1 ${mutedCls}`}>Capacidad destino del lote</label>
              <select
                value={batchCapCode}
                onChange={(e) => setBatchCapCode(e.target.value)}
                className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputCls}`}
              >
                {scopedCapabilities.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.title}
                  </option>
                ))}
              </select>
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
                className="px-3 py-1.5 rounded-lg bg-orange-500 text-white text-xs font-semibold cursor-pointer"
              >
                Vista previa (Dry-Run)
              </button>
              {batchPreview && batchPreview.validRows.length > 0 && (
                <button
                  type="button"
                  onClick={handleExecuteBatch}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Confirmar lote ({batchPreview.validRows.length})
                </button>
              )}
            </div>
            {batchPreview && (
              <div className={`rounded-xl border p-3 text-xs space-y-1.5 ${subSurfaceCls}`}>
                <p className="font-semibold">
                  Total: {batchPreview.totalRows} · Válidas: {batchPreview.validRows.length} · Con error:{' '}
                  {batchPreview.invalidRows.length}
                </p>
                {batchPreview.validRows.map((vr) => (
                  <div key={`v_${vr.rowNumber}`} className="flex justify-between text-[11px] text-emerald-400">
                    <span>#{vr.rowNumber} · {vr.normalized.title}</span>
                    <span>LISTA</span>
                  </div>
                ))}
                {batchPreview.invalidRows.map((ir) => (
                  <div key={`e_${ir.rowNumber}`} className="flex justify-between text-[11px] text-rose-400">
                    <span>#{ir.rowNumber} · {ir.title}</span>
                    <span>ERROR ({ir.errors[0]})</span>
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
