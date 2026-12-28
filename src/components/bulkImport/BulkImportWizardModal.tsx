import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardPaste,
  Download,
  FileSpreadsheet,
  FileText,
  History,
  Layers,
  Link2,
  Loader2,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { executeBulkImportBatch } from '../../lib/bulkImport/bulkImportExecutor';
import { analyzeAndClassifyWorkbook } from '../../lib/bulkImport/dedupeAndClassify';
import {
  fetchEquivalenceRules,
  fetchImportHistory,
  saveEquivalenceRule,
} from '../../lib/bulkImport/equivalenceStore';
import {
  buildAutoColumnMappings,
  normalizeValueByFieldDef,
  parseCsvBufferToWorkbook,
  parseExcelBufferToWorkbook,
  parsePastedTextToWorkbook,
} from '../../lib/bulkImport/intelligentParser';
import { BULK_IMPORT_SCHEMAS } from '../../lib/bulkImport/moduleSchemas';
import {
  BULK_IMPORT_MAX_FILE_BYTES,
  normalizeLookupToken,
} from '../../lib/bulkImport/securitySanitizer';
import {
  generateImportResultReportBuffer,
  generateModuleTemplateBuffer,
  triggerArrayBufferDownload,
} from '../../lib/bulkImport/templateAndReportExcel';
import type {
  BulkImportCatalogSnapshot,
  BulkImportExecutionResult,
  BulkImportHistoryRecord,
  BulkImportModuleId,
  BulkInputMode,
  ClassifiedBulkRow,
  ColumnMappingItem,
  DuplicateAction,
  EquivalenceRule,
  ParsedWorkbook,
  PreparedBulkImportAnalysis,
} from '../../lib/bulkImport/types';
import { useBulkImportCatalogs } from './useBulkImportCatalogs';

interface BulkImportWizardModalProps {
  open: boolean;
  initialModuleId: BulkImportModuleId;
  operationalSubmoduleId?: string;
  alternateModuleIds?: BulkImportModuleId[];
  onClose: () => void;
  onCompleted?: (result: BulkImportExecutionResult) => void;
}

type WizardStep = 1 | 2 | 3 | 4 | 5 | 6 | 7;

const STEP_LABELS: Array<{ step: WizardStep; title: string }> = [
  { step: 1, title: 'Origen' },
  { step: 2, title: 'Lectura y Mapeo' },
  { step: 3, title: 'Clasificación' },
  { step: 4, title: 'Validación y Vínculos' },
  { step: 5, title: 'Vista Previa Editable' },
  { step: 6, title: 'Ejecución' },
  { step: 7, title: 'Resultados' },
];

export const BulkImportWizardModal: React.FC<BulkImportWizardModalProps> = ({
  open,
  initialModuleId,
  operationalSubmoduleId,
  alternateModuleIds,
  onClose,
  onCompleted,
}) => {
  const { user, activeInstitution, theme, buildSnapshot, callbacks } =
    useBulkImportCatalogs(operationalSubmoduleId);
  const isDark = theme === 'dark';

  const [activeModuleId, setActiveModuleId] = useState<BulkImportModuleId>(initialModuleId);
  const [step, setStep] = useState<WizardStep>(1);
  const [inputMode, setInputMode] = useState<BulkInputMode>('excel');
  const [showHistoryDrawer, setShowHistoryDrawer] = useState(false);

  const [pasteText, setPasteText] = useState('');
  const [pasteHtml, setPasteHtml] = useState('');
  const [parseLoading, setParseLoading] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [templateLoading, setTemplateLoading] = useState(false);

  const [workbook, setWorkbook] = useState<ParsedWorkbook | null>(null);
  const [mappings, setMappings] = useState<Record<string, ColumnMappingItem[]>>({});
  const [catalogSnapshot, setCatalogSnapshot] = useState<BulkImportCatalogSnapshot | null>(null);
  const [equivalences, setEquivalences] = useState<EquivalenceRule[]>([]);
  const [historyRecords, setHistoryRecords] = useState<BulkImportHistoryRecord[]>([]);
  const [manualOverrides, setManualOverrides] = useState<
    Record<string, { targetId: string; targetLabel: string }>
  >({});
  const [analysis, setAnalysis] = useState<PreparedBulkImportAnalysis | null>(null);

  // Preview table filters (Step 5)
  const [previewFilter, setPreviewFilter] = useState<
    'all' | 'ready' | 'needs_review' | 'duplicate' | 'error'
  >('all');
  const [previewSheet, setPreviewSheet] = useState<string>('ALL');
  const [previewSearch, setPreviewSearch] = useState('');

  // Execution state (Step 6 & 7)
  const [execProgress, setExecProgress] = useState({ processed: 0, total: 0, label: '' });
  const [execResult, setExecResult] = useState<BulkImportExecutionResult | null>(null);
  const [reportLoading, setReportLoading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const justPastedRef = useRef(false);

  const schema = BULK_IMPORT_SCHEMAS[activeModuleId];

  const moduleSwitcherIds = useMemo(() => {
    if (alternateModuleIds && alternateModuleIds.length > 0) {
      return Array.from(new Set([initialModuleId, ...alternateModuleIds]));
    }
    return [initialModuleId];
  }, [initialModuleId, alternateModuleIds]);

  // Reset state cleanly when modal opens
  useEffect(() => {
    if (!open) return;
    setActiveModuleId(initialModuleId);
    setStep(1);
    setInputMode('excel');
    setShowHistoryDrawer(false);
    setPasteText('');
    setPasteHtml('');
    setParseError(null);
    setWorkbook(null);
    setMappings({});
    setManualOverrides({});
    setAnalysis(null);
    setExecResult(null);
    setPreviewFilter('all');
    setPreviewSheet('ALL');
    setPreviewSearch('');

    const snap = buildSnapshot();
    setCatalogSnapshot(snap);
    void fetchEquivalenceRules(activeInstitution.id).then(setEquivalences);
    void fetchImportHistory(activeInstitution.id).then(setHistoryRecords);
  }, [open, initialModuleId, activeInstitution.id, buildSnapshot]);

  // Re-run classification & validation helper
  const runAnalysis = useCallback(
    (
      wb: ParsedWorkbook,
      nextMappings: Record<string, ColumnMappingItem[]>,
      nextEquivs: EquivalenceRule[],
      nextOverrides: Record<string, { targetId: string; targetLabel: string }>,
      preserveRows?: ClassifiedBulkRow[],
      targetModId: BulkImportModuleId = activeModuleId
    ) => {
      const snap = catalogSnapshot || buildSnapshot();
      const res = analyzeAndClassifyWorkbook({
        moduleId: targetModId,
        workbook: wb,
        mappings: nextMappings,
        catalogs: snap,
        equivalences: nextEquivs,
        manualEquivalenceOverrides: nextOverrides,
        existingRowsOverride: preserveRows,
      });
      setAnalysis(res);
      return res;
    },
    [activeModuleId, catalogSnapshot, buildSnapshot]
  );

  // Switch sub-module on Step 1 cleanly
  const handleSwitchModule = (modId: BulkImportModuleId) => {
    setActiveModuleId(modId);
    setParseError(null);
    if (workbook) {
      const nextMap = buildAutoColumnMappings(workbook, modId);
      setMappings(nextMap);
      setManualOverrides({});
      runAnalysis(workbook, nextMap, equivalences, {}, undefined, modId);
    }
  };

  // Download dynamic .xlsx template
  const handleDownloadTemplate = async () => {
    setTemplateLoading(true);
    try {
      const snap = catalogSnapshot || buildSnapshot();
      const buffer = await generateModuleTemplateBuffer(activeModuleId, snap);
      const safeName = schema.shortLabel.replace(/[^a-zA-Z0-9_-]+/g, '_');
      triggerArrayBufferDownload(buffer, `Plantilla_${safeName}_${activeInstitution.code || 'Club'}.xlsx`);
    } catch (err) {
      setParseError(
        err instanceof Error ? err.message : 'No se pudo generar la plantilla Excel.'
      );
    } finally {
      setTemplateLoading(false);
    }
  };

  // Handle uploaded Excel or CSV file
  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setParseError(null);

    if (file.size > BULK_IMPORT_MAX_FILE_BYTES) {
      setParseError('El archivo supera el límite máximo permitido de 10 MB.');
      return;
    }

    const lower = file.name.toLowerCase();
    const isCsv = lower.endsWith('.csv') || lower.endsWith('.txt');
    const isExcel = lower.endsWith('.xlsx') || lower.endsWith('.xls');

    if (!isCsv && !isExcel) {
      setParseError('Formato no compatible. Subí un archivo .xlsx, .xls o .csv.');
      return;
    }

    setParseLoading(true);
    try {
      const buffer = await file.arrayBuffer();
      const parsed = isCsv
        ? parseCsvBufferToWorkbook(buffer, file.name, activeModuleId)
        : await parseExcelBufferToWorkbook(buffer, file.name, activeModuleId);
      const autoMap = buildAutoColumnMappings(parsed, activeModuleId);
      const snap = buildSnapshot();
      setCatalogSnapshot(snap);
      setWorkbook(parsed);
      setMappings(autoMap);
      setManualOverrides({});
      runAnalysis(parsed, autoMap, equivalences, {});
      setStep(2);
    } catch (err) {
      setParseError(
        err instanceof Error ? err.message : 'No se pudo leer el archivo seleccionado.'
      );
    } finally {
      setParseLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Handle Copy & Paste analysis
  const handleAnalyzePaste = () => {
    setParseError(null);
    setParseLoading(true);
    try {
      const parsed = parsePastedTextToWorkbook(pasteText, activeModuleId, pasteHtml);
      const autoMap = buildAutoColumnMappings(parsed, activeModuleId);
      const snap = buildSnapshot();
      setCatalogSnapshot(snap);
      setWorkbook(parsed);
      setMappings(autoMap);
      setManualOverrides({});
      runAnalysis(parsed, autoMap, equivalences, {});
      setStep(2);
    } catch (err) {
      setParseError(
        err instanceof Error ? err.message : 'No se pudieron interpretar los datos pegados.'
      );
    } finally {
      setParseLoading(false);
    }
  };

  // Update a single column mapping & recompute
  const handleRemapColumn = (sheetName: string, sourceColumn: string, targetFieldKey: string) => {
    if (!workbook) return;
    const nextMappings: Record<string, ColumnMappingItem[]> = {
      ...mappings,
      [sheetName]: (mappings[sheetName] || []).map((col) => {
        if (col.sourceColumn === sourceColumn) {
          return {
            ...col,
            targetFieldKey,
            confidence: targetFieldKey ? 1 : 0,
          };
        }
        // Clear duplicate assignment to same target inside same sheet
        if (targetFieldKey && col.targetFieldKey === targetFieldKey) {
          return { ...col, targetFieldKey: '', confidence: 0 };
        }
        return col;
      }),
    };
    setMappings(nextMappings);
    runAnalysis(workbook, nextMappings, equivalences, manualOverrides);
  };

  // Resolve an ambiguity/unmatched catalog value
  const handleResolveAmbiguity = async (params: {
    key: string;
    catalogType: string;
    fieldKey: string;
    sourceValue: string;
    targetId: string;
    targetLabel: string;
    persistRule: boolean;
  }) => {
    if (!workbook || !params.targetId) return;
    const nextOverrides = {
      ...manualOverrides,
      [params.key]: { targetId: params.targetId, targetLabel: params.targetLabel },
    };
    setManualOverrides(nextOverrides);

    let nextEquivs = equivalences;
    if (params.persistRule) {
      const saved = await saveEquivalenceRule({
        institutionId: activeInstitution.id,
        ownerUid: user?.uid || 'system',
        moduleId: activeModuleId,
        targetField: params.fieldKey,
        sourceValueDisplay: params.sourceValue,
        targetEntityId: params.targetId,
        targetEntityLabel: params.targetLabel,
      });
      nextEquivs = [saved, ...equivalences.filter((e) => e.id !== saved.id)];
      setEquivalences(nextEquivs);
    }

    runAnalysis(workbook, mappings, nextEquivs, nextOverrides);
  };

  // Change duplicate resolution action
  const handleSetDuplicateAction = (rowUid: string, action: DuplicateAction) => {
    if (!analysis) return;
    const nextRows = analysis.rows.map((r) => {
      if (r.rowUid !== rowUid || !r.duplicate) return r;
      return {
        ...r,
        selected: action !== 'skip' && r.issues.every((i) => i.severity !== 'error'),
        duplicate: { ...r.duplicate, selectedAction: action },
      };
    });
    setAnalysis({ ...analysis, rows: nextRows });
  };

  const handleBulkDuplicateAction = (action: DuplicateAction, dbOnly = false) => {
    if (!analysis) return;
    const nextRows = analysis.rows.map((r) => {
      if (!r.duplicate) return r;
      if (dbOnly && r.duplicate.scope !== 'database') return r;
      return {
        ...r,
        selected: action !== 'skip' && r.issues.every((i) => i.severity !== 'error'),
        duplicate: { ...r.duplicate, selectedAction: action },
      };
    });
    setAnalysis({ ...analysis, rows: nextRows });
  };

  // Toggle row selection or edit cell value inline in Step 5
  const handleToggleRowSelected = (rowUid: string, selected: boolean) => {
    if (!analysis) return;
    setAnalysis({
      ...analysis,
      rows: analysis.rows.map((r) => (r.rowUid === rowUid ? { ...r, selected } : r)),
    });
  };

  const handleToggleSelectAllValid = (checked: boolean) => {
    if (!analysis) return;
    setAnalysis({
      ...analysis,
      rows: analysis.rows.map((r) => ({
        ...r,
        selected: checked
          ? r.status !== 'error' && r.duplicate?.selectedAction !== 'skip'
          : false,
      })),
    });
  };

  const handleInlineEditCell = (rowUid: string, fieldKey: string, newValue: string) => {
    if (!analysis || !workbook) return;
    const fieldDef = schema.fields.find((f) => f.key === fieldKey);
    const normRes = fieldDef ? normalizeValueByFieldDef(newValue, fieldDef) : { value: newValue };
    const updatedOverrideRows = analysis.rows.map((r) => {
      if (r.rowUid !== rowUid) return r;
      return {
        ...r,
        normalizedData: {
          ...r.normalizedData,
          [fieldKey]: normRes.value,
        },
      };
    });
    runAnalysis(workbook, mappings, equivalences, manualOverrides, updatedOverrideRows);
  };

  // Build catalog options for ambiguity resolution dropdowns
  const getOptionsForCatalogType = useCallback(
    (catalogType: string): Array<{ id: string; label: string; extra?: string }> => {
      const snap = catalogSnapshot || buildSnapshot();
      switch (catalogType) {
        case 'discipline':
          return snap.disciplines.map((d) => ({ id: d.id, label: d.name, extra: d.code }));
        case 'category':
          return snap.categories.map((c) => {
            const d = snap.disciplines.find((x) => x.id === c.disciplineId);
            return { id: c.id, label: c.name, extra: d?.name || c.code };
          });
        case 'group':
          return snap.groups.map((g) => ({
            id: g.id,
            label: g.name,
            extra: `${g.disciplineName} · ${g.categoryName}`,
          }));
        case 'sede':
          return snap.branches.map((b) => ({ id: b.id, label: b.name, extra: b.address }));
        case 'role':
          return snap.roleOptions.map((r) => ({
            id: r.code,
            label: r.label,
            extra: r.baseRole,
          }));
        case 'plan':
          return snap.plans.map((p) => ({
            id: p.id,
            label: p.name,
            extra: `ARS$ ${p.monthlyFee}`,
          }));
        case 'person':
          return snap.persons.map((p) => ({
            id: p.id,
            label: p.fullName,
            extra: snap.dossiers[p.id]?.dni
              ? `DNI ${snap.dossiers[p.id].dni}`
              : p.categoryName,
          }));
        default:
          return [];
      }
    },
    [catalogSnapshot, buildSnapshot]
  );

  // Filtered rows for Step 5 editable preview
  const filteredPreviewRows = useMemo(() => {
    if (!analysis) return [];
    const q = normalizeLookupToken(previewSearch);
    return analysis.rows.filter((r) => {
      if (previewFilter !== 'all' && r.status !== previewFilter) return false;
      if (previewSheet !== 'ALL' && r.sheetName !== previewSheet) return false;
      if (q) {
        const hay = normalizeLookupToken(
          `${r.sheetName} ${Object.values(r.normalizedData).join(' ')} ${r.plannedRelations.join(' ')}`
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [analysis, previewFilter, previewSheet, previewSearch]);

  const previewEditableFields = useMemo(() => schema.fields.slice(0, 6), [schema.fields]);

  const selectedCount = useMemo(
    () => (analysis ? analysis.rows.filter((r) => r.selected).length : 0),
    [analysis]
  );

  // Execute batch import (Step 6 -> Step 7)
  const handleExecuteImport = async () => {
    if (!analysis || !workbook) return;
    const snap = catalogSnapshot || buildSnapshot();
    setStep(6);
    setExecProgress({ processed: 0, total: analysis.rows.length, label: 'Iniciando lote...' });

    try {
      const result = await executeBulkImportBatch({
        moduleId: activeModuleId,
        fileName: workbook.fileName,
        rows: analysis.rows,
        catalogs: snap,
        callbacks,
        onProgress: (processed, total, lastLabel) => {
          setExecProgress({ processed, total, label: lastLabel });
        },
      });
      setExecResult(result);
      setStep(7);
      void fetchImportHistory(activeInstitution.id).then(setHistoryRecords);
      onCompleted?.(result);
    } catch (err) {
      setParseError(
        err instanceof Error ? err.message : 'Error durante la ejecución de la importación.'
      );
      setStep(5);
    }
  };

  const handleDownloadReport = async () => {
    if (!execResult) return;
    setReportLoading(true);
    try {
      const buffer = await generateImportResultReportBuffer(execResult);
      const safeName = schema.shortLabel.replace(/[^a-zA-Z0-9_-]+/g, '_');
      triggerArrayBufferDownload(
        buffer,
        `Reporte_Importacion_${safeName}_${new Date().toISOString().slice(0, 10)}.xlsx`
      );
    } finally {
      setReportLoading(false);
    }
  };

  if (!open) return null;

  const panelBg = isDark
    ? 'bg-slate-950 text-slate-100 border-slate-800'
    : 'bg-white text-slate-900 border-slate-200';
  const subPanelBg = isDark
    ? 'bg-slate-900/75 border-slate-800'
    : 'bg-slate-50 border-slate-200';
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-600';

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Importación Masiva Inteligente - ${schema.title}`}
    >
      <div
        className={`w-full max-w-6xl max-h-[94vh] flex flex-col rounded-2xl border shadow-2xl overflow-hidden ${panelBg}`}
      >
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-[#5B0F20] via-[#7A1228] to-[#1E0A14] px-5 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-white shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-rose-200">
                  Importación Masiva Inteligente
                </span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-white/10 text-white border border-white/15">
                  {schema.domainGroup}
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-bold text-white truncate">
                {schema.title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {moduleSwitcherIds.length > 1 && step <= 2 && (
              <select
                value={activeModuleId}
                onChange={(e) => handleSwitchModule(e.target.value as BulkImportModuleId)}
                className="text-xs font-semibold rounded-lg px-2.5 py-1.5 bg-slate-900/80 text-white border border-white/20 focus:outline-none"
                title="Cambiar destino de importación dentro del módulo"
              >
                {moduleSwitcherIds.map((id) => (
                  <option key={id} value={id}>
                    {BULK_IMPORT_SCHEMAS[id].shortLabel}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => setShowHistoryDrawer((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/15 transition-colors cursor-pointer"
            >
              <History className="w-3.5 h-3.5" />
              Historial ({historyRecords.length})
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
              aria-label="Cerrar asistente de importación"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Stepper Bar */}
        <div
          className={`px-5 py-2.5 border-b overflow-x-auto ${
            isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex items-center gap-2 min-w-max">
            {STEP_LABELS.map((item, idx) => {
              const isCurrent = step === item.step;
              const isCompleted = step > item.step;
              return (
                <React.Fragment key={item.step}>
                  <button
                    type="button"
                    disabled={step === 6 || (item.step > 1 && !workbook) || (item.step === 7 && !execResult)}
                    onClick={() => {
                      if (item.step <= 5 && workbook && step < 6) {
                        setStep(item.step);
                      } else if (item.step === 1 && step < 6) {
                        setStep(1);
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                      isCurrent
                        ? 'bg-rose-700 text-white shadow-sm'
                        : isCompleted
                        ? isDark
                          ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-800/60'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : isDark
                        ? 'text-slate-400'
                        : 'text-slate-500'
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full text-[10px] font-bold flex items-center justify-center bg-black/20">
                      {isCompleted ? '✓' : item.step}
                    </span>
                    {item.title}
                  </button>
                  {idx < STEP_LABELS.length - 1 && (
                    <span className={isDark ? 'text-slate-700' : 'text-slate-300'}>/</span>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* History & Equivalences Drawer */}
        {showHistoryDrawer && (
          <div
            className={`px-5 py-3 border-b max-h-60 overflow-y-auto ${
              isDark ? 'bg-slate-900 border-slate-800' : 'bg-amber-50/50 border-amber-200'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-bold uppercase tracking-wider">
                Historial de Importaciones y Equivalencias Guardadas ({activeInstitution.name})
              </h4>
              <button
                type="button"
                onClick={() => setShowHistoryDrawer(false)}
                className="text-xs font-semibold underline cursor-pointer"
              >
                Ocultar
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className={`p-3 rounded-xl border ${subPanelBg}`}>
                <p className="font-bold mb-1.5">Últimas Ejecuciones ({historyRecords.length})</p>
                {historyRecords.length === 0 ? (
                  <p className={mutedText}>Todavía no hay importaciones masivas registradas.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {historyRecords.slice(0, 6).map((h) => (
                      <li key={h.id} className="flex items-center justify-between gap-2">
                        <span className="truncate font-medium">
                          {BULK_IMPORT_SCHEMAS[h.moduleId]?.shortLabel || h.moduleId} · {h.fileName}
                        </span>
                        <span className="shrink-0 font-semibold text-emerald-500">
                          +{h.createdCount} / ~{h.updatedCount} / {h.rejectedCount} err
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className={`p-3 rounded-xl border ${subPanelBg}`}>
                <p className="font-bold mb-1.5">
                  Equivalencias Institucionales ({equivalences.length})
                </p>
                {equivalences.length === 0 ? (
                  <p className={mutedText}>
                    Las equivalencias confirmadas se guardan aquí para futuras planillas.
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {equivalences.slice(0, 6).map((eq) => (
                      <li key={eq.id} className="flex items-center justify-between gap-2">
                        <span className="truncate">
                          "{eq.sourceValueDisplay}" → <strong>{eq.targetEntityLabel}</strong>
                        </span>
                        <span className={`shrink-0 ${mutedText}`}>{eq.targetField}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Main Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {parseError && (
            <div className="p-3.5 rounded-xl border border-rose-500/40 bg-rose-950/30 text-rose-200 text-xs flex items-start gap-2.5">
              <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-bold">No se pudo procesar la solicitud</p>
                <p className="mt-0.5">{parseError}</p>
              </div>
              <button
                type="button"
                onClick={() => setParseError(null)}
                className="text-rose-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* STEP 1: SOURCE SELECTION */}
          {step === 1 && (
            <div className="space-y-5">
              <div className={`p-4 rounded-xl border ${subPanelBg} flex flex-wrap items-center justify-between gap-4`}>
                <div className="space-y-1 max-w-2xl">
                  <p className="text-sm font-bold flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-rose-500" />
                    Importador adaptado a {schema.shortLabel}
                  </p>
                  <p className={`text-xs ${mutedText}`}>{schema.description}</p>
                  <p className={`text-[11px] ${mutedText}`}>
                    <strong>Vínculos automáticos:</strong> {schema.relationTargets.join(' · ')}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={templateLoading}
                  onClick={handleDownloadTemplate}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-rose-700 hover:bg-rose-600 text-white shadow-sm transition-colors cursor-pointer disabled:opacity-60"
                >
                  {templateLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  Descargar Plantilla Excel (.xlsx)
                </button>
              </div>

              {/* 3 Input Mode Tabs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => setInputMode('excel')}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    inputMode === 'excel'
                      ? 'border-rose-500 bg-rose-950/20 ring-1 ring-rose-500/40'
                      : `${subPanelBg} hover:border-slate-500`
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <FileSpreadsheet className="w-5 h-5 text-emerald-500" />
                    <span className="font-bold text-sm">Importar Excel</span>
                  </div>
                  <p className={`text-xs mt-1.5 ${mutedText}`}>
                    Archivos .xlsx y .xls compatibles. Lee múltiples hojas y detecta encabezados.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setInputMode('csv')}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    inputMode === 'csv'
                      ? 'border-rose-500 bg-rose-950/20 ring-1 ring-rose-500/40'
                      : `${subPanelBg} hover:border-slate-500`
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <FileText className="w-5 h-5 text-sky-500" />
                    <span className="font-bold text-sm">Importar CSV</span>
                  </div>
                  <p className={`text-xs mt-1.5 ${mutedText}`}>
                    Detecta automáticamente delimitador (, ; tab) y codificación UTF-8 / Excel.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setInputMode('paste')}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    inputMode === 'paste'
                      ? 'border-rose-500 bg-rose-950/20 ring-1 ring-rose-500/40'
                      : `${subPanelBg} hover:border-slate-500`
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <ClipboardPaste className="w-5 h-5 text-amber-500" />
                    <span className="font-bold text-sm">Copiar y Pegar</span>
                  </div>
                  <p className={`text-xs mt-1.5 ${mutedText}`}>
                    Pegá directo desde Excel, Google Sheets o planillas con múltiples columnas.
                  </p>
                </button>
              </div>

              {inputMode !== 'paste' ? (
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const f = e.dataTransfer.files?.[0];
                    void handleFileSelected(f);
                  }}
                  className={`p-8 rounded-2xl border-2 border-dashed text-center space-y-3 ${
                    isDark ? 'border-slate-700 bg-slate-900/40' : 'border-slate-300 bg-slate-50/70'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={inputMode === 'csv' ? '.csv,.txt' : '.xlsx,.xls'}
                    className="hidden"
                    onChange={(e) => void handleFileSelected(e.target.files?.[0])}
                  />
                  <div className="mx-auto w-12 h-12 rounded-2xl bg-rose-700/15 text-rose-500 flex items-center justify-center">
                    {parseLoading ? (
                      <Loader2 className="w-6 h-6 animate-spin" />
                    ) : (
                      <Upload className="w-6 h-6" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-bold">
                      {parseLoading
                        ? 'Leyendo e interpretando archivo...'
                        : inputMode === 'csv'
                        ? 'Arrastrá tu archivo .CSV aquí o seleccionalo desde tu equipo'
                        : 'Arrastrá tu archivo Excel (.xlsx / .xls) aquí o seleccionalo'}
                    </p>
                    <p className={`text-xs mt-1 ${mutedText}`}>
                      Máximo 10 MB · Hasta 5.000 filas por importación · Protección anti-fórmulas activa
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={parseLoading}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 border border-slate-700 cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    Seleccionar Archivo
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <label className="block text-xs font-bold">
                    Pegá aquí las filas copiadas desde Excel, Google Sheets o CSV:
                  </label>
                  <textarea
                    rows={8}
                    value={pasteText}
                    onPaste={(e) => {
                      justPastedRef.current = true;
                      const html = e.clipboardData?.getData('text/html') || '';
                      setPasteHtml(html);
                      setParseError(null);
                    }}
                    onChange={(e) => {
                      setPasteText(e.target.value);
                      if (justPastedRef.current) {
                        justPastedRef.current = false;
                      } else if (pasteHtml) {
                        setPasteHtml('');
                      }
                    }}
                    placeholder={`Pegá desde Excel, Google Sheets, CSV o una lista de texto (con o sin encabezados).\nEjemplo:\nNombre y Apellido\tDNI\tDisciplina\tCategoría\tTeléfono\nMateo Fernández\t46123456\tFútbol\tSub-17\t1155551200`}
                    className={`w-full rounded-xl border p-3 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-rose-500 ${
                      isDark
                        ? 'bg-slate-900 border-slate-700 text-slate-100'
                        : 'bg-white border-slate-300 text-slate-900'
                    }`}
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={parseLoading || !pasteText.trim()}
                      onClick={handleAnalyzePaste}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-rose-700 hover:bg-rose-600 text-white disabled:opacity-50 cursor-pointer"
                    >
                      {parseLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Sparkles className="w-4 h-4" />
                      )}
                      Leer e Interpretar Datos Pegados
                    </button>
                  </div>
                </div>
              )}

              {/* Expected Fields Summary */}
              <div className={`p-4 rounded-xl border ${subPanelBg}`}>
                <p className="text-xs font-bold mb-2">
                  Estructura reconocida automáticamente para {schema.shortLabel}:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {schema.fields.map((f) => (
                    <span
                      key={f.key}
                      className={`px-2 py-0.5 rounded text-[11px] border ${
                        f.required
                          ? isDark
                            ? 'border-rose-500/50 bg-rose-950/40 text-rose-200 font-semibold'
                            : 'border-rose-300 bg-rose-50 text-rose-800 font-semibold'
                          : isDark
                          ? 'border-slate-700 bg-slate-800 text-slate-300'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      {f.label}
                      {f.required ? ' *' : ''}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: INTELLIGENT READING & COLUMN MAPPING */}
          {step === 2 && workbook && (
            <div className="space-y-4">
              <div className={`p-3.5 rounded-xl border ${subPanelBg} flex flex-wrap items-center justify-between gap-3`}>
                <div>
                  <p className="text-sm font-bold">
                    Archivo leído: {workbook.fileName} · {workbook.sheets.length} hoja(s) ·{' '}
                    {workbook.totalDataRows} fila(s)
                  </p>
                  <p className={`text-xs ${mutedText}`}>
                    Verificá o ajustá el mapeo inteligente entre las columnas detectadas y los campos del sistema.
                  </p>
                </div>
              </div>

              {workbook.warnings.length > 0 && (
                <div className="p-3 rounded-xl border border-amber-500/40 bg-amber-950/25 text-amber-200 text-xs space-y-1">
                  {workbook.warnings.map((w, i) => (
                    <p key={i} className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
                      {w}
                    </p>
                  ))}
                </div>
              )}

              {workbook.sheets.map((sheet) => {
                const cols = mappings[sheet.sheetName] || [];
                return (
                  <div key={sheet.sheetName} className={`rounded-xl border overflow-hidden ${subPanelBg}`}>
                    <div
                      className={`px-4 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 ${
                        isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-100 border-slate-200'
                      }`}
                    >
                      <span className="text-xs font-bold">
                        Hoja: "{sheet.sheetName}" · Encabezado en fila {sheet.headerRowIndex} ·{' '}
                        {sheet.rows.length} fila(s)
                      </span>
                      <span className={`text-[11px] ${mutedText}`}>
                        {cols.filter((c) => Boolean(c.targetFieldKey)).length} de {cols.length}{' '}
                        columnas mapeadas
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className={isDark ? 'border-b border-slate-800' : 'border-b border-slate-200'}>
                            <th className="text-left p-2.5 font-semibold">Columna Origen</th>
                            <th className="text-left p-2.5 font-semibold">Muestra de Datos</th>
                            <th className="text-left p-2.5 font-semibold">Confianza</th>
                            <th className="text-left p-2.5 font-semibold">Campo Destino ({schema.shortLabel})</th>
                          </tr>
                        </thead>
                        <tbody>
                          {cols.map((col) => (
                            <tr
                              key={col.sourceColumn}
                              className={isDark ? 'border-b border-slate-800/60' : 'border-b border-slate-200/70'}
                            >
                              <td className="p-2.5 font-semibold">{col.sourceColumn}</td>
                              <td className={`p-2.5 ${mutedText} max-w-xs truncate`}>
                                {col.sampleValues.join(' · ') || '—'}
                              </td>
                              <td className="p-2.5">
                                {col.targetFieldKey ? (
                                  <span
                                    className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                                      col.confidence >= 0.85
                                        ? 'bg-emerald-500/15 text-emerald-400'
                                        : 'bg-amber-500/15 text-amber-400'
                                    }`}
                                  >
                                    {Math.round(col.confidence * 100)}%
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded text-[11px] bg-slate-500/20 text-slate-400">
                                    Ignorada
                                  </span>
                                )}
                              </td>
                              <td className="p-2.5">
                                <select
                                  value={col.targetFieldKey}
                                  onChange={(e) =>
                                    handleRemapColumn(sheet.sheetName, col.sourceColumn, e.target.value)
                                  }
                                  className={`w-full max-w-xs rounded-lg border px-2.5 py-1.5 text-xs ${
                                    isDark
                                      ? 'bg-slate-950 border-slate-700 text-slate-100'
                                      : 'bg-white border-slate-300 text-slate-900'
                                  }`}
                                >
                                  <option value="">(Ignorar columna)</option>
                                  {schema.fields.map((f) => (
                                    <option key={f.key} value={f.key}>
                                      {f.label}
                                      {f.required ? ' *' : ''}
                                    </option>
                                  ))}
                                </select>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* STEP 3: AUTOMATIC CLASSIFICATION */}
          {step === 3 && analysis && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {[
                  { label: 'Total Filas', val: analysis.summary.totalRows, tone: 'text-white' },
                  { label: 'Listas', val: analysis.summary.readyCount, tone: 'text-emerald-400' },
                  { label: 'Por Revisar', val: analysis.summary.warningCount, tone: 'text-amber-400' },
                  { label: 'Duplicadas', val: analysis.summary.duplicateCount, tone: 'text-sky-400' },
                  { label: 'Con Error', val: analysis.summary.errorCount, tone: 'text-rose-400' },
                  { label: 'Vínculos Planif.', val: analysis.summary.plannedRelationCount, tone: 'text-indigo-400' },
                ].map((kpi) => (
                  <div key={kpi.label} className={`p-3 rounded-xl border ${subPanelBg}`}>
                    <p className={`text-[11px] font-semibold ${mutedText}`}>{kpi.label}</p>
                    <p className={`text-xl font-bold mt-0.5 ${isDark ? kpi.tone : 'text-slate-900'}`}>
                      {kpi.val}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className={`p-4 rounded-xl border ${subPanelBg}`}>
                  <h4 className="text-xs font-bold uppercase tracking-wider mb-2.5 flex items-center gap-2">
                    <Layers className="w-4 h-4 text-rose-500" />
                    Clasificación por Disciplina / Área
                  </h4>
                  <div className="space-y-1.5 text-xs">
                    {analysis.summary.byDiscipline.map((item) => (
                      <div key={item.label} className="flex items-center justify-between">
                        <span>{item.label}</span>
                        <span className="font-bold">{item.count} reg.</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className={`p-4 rounded-xl border ${subPanelBg}`}>
                  <h4 className="text-xs font-bold uppercase tracking-wider mb-2.5 flex items-center gap-2">
                    <Link2 className="w-4 h-4 text-emerald-500" />
                    Clasificación por Categoría y Perfil
                  </h4>
                  <div className="space-y-1.5 text-xs">
                    {analysis.summary.byCategory.slice(0, 8).map((item) => (
                      <div key={item.label} className="flex items-center justify-between">
                        <span>Categoría: {item.label}</span>
                        <span className="font-bold">{item.count} reg.</span>
                      </div>
                    ))}
                    {analysis.summary.byProfileOrType.slice(0, 5).map((item) => (
                      <div key={`p_${item.label}`} className={`flex items-center justify-between ${mutedText}`}>
                        <span>Perfil: {item.label}</span>
                        <span className="font-semibold">{item.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: VALIDATION, DUPLICATES & CATALOG EQUIVALENCES */}
          {step === 4 && analysis && (
            <div className="space-y-5">
              {/* Ambiguities / Unmatched Catalog Items */}
              <div className={`p-4 rounded-xl border ${subPanelBg} space-y-3`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-amber-500" />
                      Equivalencias de Catálogos ({analysis.ambiguities.length} pendiente(s))
                    </h4>
                    <p className={`text-xs ${mutedText}`}>
                      El sistema nunca crea catálogos fantasma automáticamente. Elegí el catálogo institucional correcto y se aplicará a todas las filas coincidentes.
                    </p>
                  </div>
                </div>

                {analysis.ambiguities.length === 0 ? (
                  <p className="text-xs text-emerald-500 font-semibold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Todos los catálogos (disciplinas, categorías, sedes, roles o personas) coincidieron exactamente o por equivalencia guardada.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {analysis.ambiguities.map((amb) => {
                      const opts = getOptionsForCatalogType(amb.catalogType);
                      return (
                        <AmbiguityResolverRow
                          key={amb.key}
                          ambiguity={amb}
                          options={opts}
                          isDark={isDark}
                          onResolve={(targetId, targetLabel, persistRule) =>
                            void handleResolveAmbiguity({
                              key: amb.key,
                              catalogType: amb.catalogType,
                              fieldKey: amb.fieldKey,
                              sourceValue: amb.sourceValue,
                              targetId,
                              targetLabel,
                              persistRule,
                            })
                          }
                        />
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Duplicates Management */}
              {(() => {
                const dupRows = analysis.rows.filter((r) => Boolean(r.duplicate));
                return (
                  <div className={`p-4 rounded-xl border ${subPanelBg} space-y-3`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-bold">
                          Duplicados Detectados ({dupRows.length})
                        </h4>
                        <p className={`text-xs ${mutedText}`}>
                          Detectados dentro de la hoja, entre hojas y en la base institucional. Nunca se sobrescribe en silencio.
                        </p>
                      </div>
                      {dupRows.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleBulkDuplicateAction('skip', false)}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-600 hover:bg-slate-800 cursor-pointer"
                          >
                            Omitir todos
                          </button>
                          <button
                            type="button"
                            onClick={() => handleBulkDuplicateAction('update', true)}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-700 hover:bg-sky-600 text-white cursor-pointer"
                          >
                            Actualizar existentes en BD
                          </button>
                        </div>
                      )}
                    </div>

                    {dupRows.length === 0 ? (
                      <p className="text-xs text-emerald-500 font-semibold flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        No se detectaron registros duplicados.
                      </p>
                    ) : (
                      <div className="max-h-72 overflow-y-auto space-y-2">
                        {dupRows.map((row) => (
                          <div
                            key={row.rowUid}
                            className={`p-3 rounded-lg border flex flex-wrap items-center justify-between gap-3 text-xs ${
                              isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="font-bold truncate">
                                [{row.sheetName} · Fila {row.rowIndex}]{' '}
                                {row.normalizedData.fullName ||
                                  row.normalizedData.personName ||
                                  row.normalizedData.name ||
                                  row.normalizedData.title}
                              </p>
                              <p className={mutedText}>{row.duplicate?.reason}</p>
                            </div>
                            <select
                              value={row.duplicate?.selectedAction || 'skip'}
                              onChange={(e) =>
                                handleSetDuplicateAction(
                                  row.rowUid,
                                  e.target.value as DuplicateAction
                                )
                              }
                              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                                isDark
                                  ? 'bg-slate-900 border-slate-700 text-slate-100'
                                  : 'bg-white border-slate-300 text-slate-900'
                              }`}
                            >
                              <option value="skip">Omitir registro</option>
                              <option value="update">Actualizar existente</option>
                              <option value="add_relation">Agregar relación</option>
                              <option value="review">Crear igualmente / Revisar</option>
                            </select>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {/* STEP 5: FILTERABLE EDITABLE PREVIEW */}
          {step === 5 && analysis && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      value={previewSearch}
                      onChange={(e) => setPreviewSearch(e.target.value)}
                      placeholder="Buscar en vista previa..."
                      className={`pl-8 pr-3 py-1.5 rounded-lg border text-xs ${
                        isDark
                          ? 'bg-slate-900 border-slate-700 text-slate-100'
                          : 'bg-white border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>
                  <select
                    value={previewFilter}
                    onChange={(e) =>
                      setPreviewFilter(e.target.value as typeof previewFilter)
                    }
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                      isDark
                        ? 'bg-slate-900 border-slate-700 text-slate-100'
                        : 'bg-white border-slate-300 text-slate-900'
                    }`}
                  >
                    <option value="all">Todos ({analysis.rows.length})</option>
                    <option value="ready">Listos ({analysis.summary.readyCount})</option>
                    <option value="needs_review">Advertencias ({analysis.summary.warningCount})</option>
                    <option value="duplicate">Duplicados ({analysis.summary.duplicateCount})</option>
                    <option value="error">Errores ({analysis.summary.errorCount})</option>
                  </select>
                  {workbook && workbook.sheets.length > 1 && (
                    <select
                      value={previewSheet}
                      onChange={(e) => setPreviewSheet(e.target.value)}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                        isDark
                          ? 'bg-slate-900 border-slate-700 text-slate-100'
                          : 'bg-white border-slate-300 text-slate-900'
                      }`}
                    >
                      <option value="ALL">Todas las hojas</option>
                      {workbook.sheets.map((s) => (
                        <option key={s.sheetName} value={s.sheetName}>
                          {s.sheetName}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => handleToggleSelectAllValid(true)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-600 hover:bg-slate-800 cursor-pointer"
                  >
                    Marcar válidos ({selectedCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleSelectAllValid(false)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-600 hover:bg-slate-800 cursor-pointer"
                  >
                    Desmarcar todos
                  </button>
                </div>
              </div>

              <div className={`rounded-xl border overflow-x-auto max-h-[48vh] ${subPanelBg}`}>
                <table className="w-full text-xs">
                  <thead className={isDark ? 'bg-slate-900 sticky top-0' : 'bg-slate-100 sticky top-0'}>
                    <tr>
                      <th className="p-2 text-left">Inc.</th>
                      <th className="p-2 text-left">Origen</th>
                      <th className="p-2 text-left">Estado</th>
                      {previewEditableFields.map((f) => (
                        <th key={f.key} className="p-2 text-left whitespace-nowrap">
                          {f.label}
                        </th>
                      ))}
                      <th className="p-2 text-left">Relaciones / Observaciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPreviewRows.slice(0, 250).map((row) => (
                      <tr
                        key={row.rowUid}
                        className={isDark ? 'border-t border-slate-800' : 'border-t border-slate-200'}
                      >
                        <td className="p-2">
                          <input
                            type="checkbox"
                            checked={row.selected}
                            onChange={(e) =>
                              handleToggleRowSelected(row.rowUid, e.target.checked)
                            }
                          />
                        </td>
                        <td className={`p-2 whitespace-nowrap ${mutedText}`}>
                          {row.sheetName} #{row.rowIndex}
                        </td>
                        <td className="p-2 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                              row.status === 'ready'
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : row.status === 'error'
                                ? 'bg-rose-500/15 text-rose-400'
                                : row.status === 'duplicate'
                                ? 'bg-sky-500/15 text-sky-400'
                                : 'bg-amber-500/15 text-amber-400'
                            }`}
                          >
                            {row.status === 'ready'
                              ? 'Listo'
                              : row.status === 'error'
                              ? 'Error'
                              : row.status === 'duplicate'
                              ? `Dup (${row.duplicate?.selectedAction})`
                              : 'Revisar'}
                          </span>
                        </td>
                        {previewEditableFields.map((f) => (
                          <td key={f.key} className="p-1.5 min-w-[130px]">
                            <input
                              type="text"
                              value={row.normalizedData[f.key] || ''}
                              onChange={(e) =>
                                handleInlineEditCell(row.rowUid, f.key, e.target.value)
                              }
                              className={`w-full rounded border px-2 py-1 text-xs ${
                                isDark
                                  ? 'bg-slate-950 border-slate-700 text-slate-100'
                                  : 'bg-white border-slate-300 text-slate-900'
                              }`}
                            />
                          </td>
                        ))}
                        <td className="p-2 min-w-[200px]">
                          {row.issues.length > 0 && (
                            <p className="text-rose-400 font-medium">
                              {row.issues.map((i) => i.message).join(' ')}
                            </p>
                          )}
                          {row.plannedRelations.length > 0 && (
                            <p className={`text-[11px] ${mutedText}`}>
                              {row.plannedRelations.join(' · ')}
                            </p>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredPreviewRows.length > 250 && (
                  <p className={`p-3 text-xs text-center ${mutedText}`}>
                    Mostrando las primeras 250 filas filtradas de {filteredPreviewRows.length}. Todas las filas marcadas se procesarán al ejecutar.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* STEP 6: BATCH EXECUTION PROGRESS */}
          {step === 6 && (
            <div className="py-10 text-center space-y-4 max-w-md mx-auto">
              <Loader2 className="w-10 h-10 animate-spin text-rose-500 mx-auto" />
              <h3 className="text-base font-bold">Ejecutando Importación Masiva Inteligente...</h3>
              <p className={`text-xs ${mutedText}`}>
                Procesando {execProgress.processed} de {execProgress.total} registro(s):{' '}
                <strong>{execProgress.label}</strong>
              </p>
              <div className="w-full h-3 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-rose-600 transition-all duration-200"
                  style={{
                    width: `${
                      execProgress.total > 0
                        ? Math.round((execProgress.processed / execProgress.total) * 100)
                        : 15
                    }%`,
                  }}
                />
              </div>
            </div>
          )}

          {/* STEP 7: RESULTS & XLSX AUDIT REPORT */}
          {step === 7 && execResult && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {[
                  { label: 'Creados', val: execResult.createdCount, color: 'text-emerald-400' },
                  { label: 'Actualizados', val: execResult.updatedCount, color: 'text-sky-400' },
                  { label: 'Vínculos Creados', val: execResult.relationsAddedCount, color: 'text-indigo-400' },
                  { label: 'Omitidos', val: execResult.skippedCount, color: 'text-slate-400' },
                  { label: 'Rechazados', val: execResult.rejectedCount, color: 'text-rose-400' },
                ].map((c) => (
                  <div key={c.label} className={`p-3.5 rounded-xl border ${subPanelBg}`}>
                    <p className={`text-[11px] font-semibold ${mutedText}`}>{c.label}</p>
                    <p className={`text-2xl font-bold mt-0.5 ${isDark ? c.color : 'text-slate-900'}`}>
                      {c.val}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold">
                  Lote {execResult.jobId} finalizado ({execResult.outcomes.length} fila(s) auditadas)
                </p>
                <button
                  type="button"
                  disabled={reportLoading}
                  onClick={handleDownloadReport}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-700 hover:bg-emerald-600 text-white cursor-pointer"
                >
                  {reportLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  Descargar Reporte Detallado (.xlsx)
                </button>
              </div>

              <div className={`rounded-xl border overflow-x-auto max-h-72 ${subPanelBg}`}>
                <table className="w-full text-xs">
                  <thead className={isDark ? 'bg-slate-900 sticky top-0' : 'bg-slate-100 sticky top-0'}>
                    <tr>
                      <th className="p-2.5 text-left">Hoja / Fila</th>
                      <th className="p-2.5 text-left">Registro</th>
                      <th className="p-2.5 text-left">Resultado</th>
                      <th className="p-2.5 text-left">Relaciones</th>
                      <th className="p-2.5 text-left">Detalle</th>
                    </tr>
                  </thead>
                  <tbody>
                    {execResult.outcomes.slice(0, 200).map((o) => (
                      <tr
                        key={o.rowUid}
                        className={isDark ? 'border-t border-slate-800' : 'border-t border-slate-200'}
                      >
                        <td className={`p-2 whitespace-nowrap ${mutedText}`}>
                          {o.sheetName} #{o.rowIndex}
                        </td>
                        <td className="p-2 font-semibold">{o.displayLabel}</td>
                        <td className="p-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                              o.outcome === 'created'
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : o.outcome === 'updated' || o.outcome === 'relation_added'
                                ? 'bg-sky-500/15 text-sky-400'
                                : o.outcome === 'rejected'
                                ? 'bg-rose-500/15 text-rose-400'
                                : 'bg-slate-500/20 text-slate-400'
                            }`}
                          >
                            {o.outcome}
                          </span>
                        </td>
                        <td className={`p-2 ${mutedText}`}>
                          {o.relationsCreated.join(' · ') || '—'}
                        </td>
                        <td className="p-2">{o.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <div
          className={`px-5 py-3.5 border-t flex flex-wrap items-center justify-between gap-3 ${
            isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className={`text-xs ${mutedText}`}>
            {step === 1 && 'Ningún registro se guardará hasta confirmar la vista previa.'}
            {step >= 2 && step <= 5 && analysis && (
              <span>
                Seleccionados para importar: <strong>{selectedCount}</strong> de{' '}
                {analysis.rows.length} registros
              </span>
            )}
            {step === 7 && 'Operación auditada en el historial institucional.'}
          </div>

          <div className="flex items-center gap-2">
            {step > 1 && step < 6 && (
              <button
                type="button"
                onClick={() => setStep((s) => (s > 1 ? ((s - 1) as WizardStep) : 1))}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border border-slate-600 hover:bg-slate-800 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Anterior
              </button>
            )}

            {step >= 2 && step <= 4 && (
              <button
                type="button"
                onClick={() => setStep((s) => ((s + 1) as WizardStep))}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-rose-700 hover:bg-rose-600 text-white cursor-pointer"
              >
                Siguiente
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}

            {step === 5 && (
              <button
                type="button"
                disabled={selectedCount === 0}
                onClick={() => void handleExecuteImport()}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-emerald-700 hover:bg-emerald-600 text-white disabled:opacity-50 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                Ejecutar Importación ({selectedCount})
              </button>
            )}

            {step === 7 && (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-rose-700 hover:bg-rose-600 text-white cursor-pointer"
              >
                Finalizar y Volver al Módulo
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface AmbiguityResolverRowProps {
  ambiguity: PreparedBulkImportAnalysis['ambiguities'][number];
  options: Array<{ id: string; label: string; extra?: string }>;
  isDark: boolean;
  onResolve: (targetId: string, targetLabel: string, persistRule: boolean) => void;
}

const AmbiguityResolverRow: React.FC<AmbiguityResolverRowProps> = ({
  ambiguity,
  options,
  isDark,
  onResolve,
}) => {
  const [selectedId, setSelectedId] = useState(ambiguity.candidates[0]?.id || '');
  const [persistRule, setPersistRule] = useState(true);

  const list = ambiguity.candidates.length > 0 ? ambiguity.candidates : options;

  return (
    <div
      className={`p-3 rounded-lg border flex flex-wrap items-center justify-between gap-3 text-xs ${
        isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'
      }`}
    >
      <div className="min-w-0">
        <p className="font-bold">
          "{ambiguity.sourceValue}"{' '}
          <span className="font-normal text-amber-400">
            ({ambiguity.rowCount} fila{ambiguity.rowCount === 1 ? '' : 's'} · campo{' '}
            {ambiguity.catalogType})
          </span>
        </p>
        <label className="inline-flex items-center gap-1.5 mt-1 text-[11px] opacity-80 cursor-pointer">
          <input
            type="checkbox"
            checked={persistRule}
            onChange={(e) => setPersistRule(e.target.checked)}
          />
          Guardar equivalencia para futuras importaciones (aplica a todas las filas iguales)
        </label>
      </div>

      <div className="flex items-center gap-2">
        <select
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          className={`rounded-lg border px-2.5 py-1.5 text-xs ${
            isDark
              ? 'bg-slate-900 border-slate-700 text-slate-100'
              : 'bg-white border-slate-300 text-slate-900'
          }`}
        >
          <option value="">Seleccionar catálogo real...</option>
          {list.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
              {opt.extra ? ` (${opt.extra})` : ''}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={!selectedId}
          onClick={() => {
            const chosen = list.find((o) => o.id === selectedId);
            if (chosen) onResolve(chosen.id, chosen.label, persistRule);
          }}
          className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-700 hover:bg-emerald-600 text-white disabled:opacity-50 cursor-pointer"
        >
          Aplicar
        </button>
      </div>
    </div>
  );
};
