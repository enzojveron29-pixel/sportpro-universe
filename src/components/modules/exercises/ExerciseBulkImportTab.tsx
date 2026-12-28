import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
} from 'lucide-react';
import { ExerciseCatalogItem, ExerciseScope } from '../../../lib/planningUtils';
import {
  autoGuessExerciseColumnMapping,
  buildExerciseFromImportRow,
  downloadExerciseImportTemplate,
  EXERCISE_IMPORT_FIELD_LABELS,
  ExerciseImportColumnMapping,
  ExerciseRoleCapabilities,
  parseExerciseImportFile,
  ParsedImportSpreadsheet,
} from '../../../lib/exerciseLibraryUtils';

interface ExerciseBulkImportTabProps {
  isDark: boolean;
  institutionId: string;
  actorName: string;
  existingExercises: ExerciseCatalogItem[];
  capabilities: ExerciseRoleCapabilities;
  onCommitBatchImport: (imported: ExerciseCatalogItem[]) => void;
}

export const ExerciseBulkImportTab: React.FC<ExerciseBulkImportTabProps> = ({
  isDark,
  institutionId,
  actorName,
  existingExercises,
  capabilities,
  onCommitBatchImport,
}) => {
  const [parsed, setParsed] = useState<ParsedImportSpreadsheet | null>(null);
  const [fileName, setFileName] = useState('');
  const [mapping, setMapping] = useState<ExerciseImportColumnMapping>({});
  const [targetScope, setTargetScope] = useState<ExerciseScope>(
    capabilities.canManageInstitutional ? 'institutional' : 'personal'
  );
  const [skipRows, setSkipRows] = useState<Set<number>>(new Set());
  const [inlineOverrides, setInlineOverrides] = useState<Record<number, { name?: string; code?: string }>>({});
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const result = await parseExerciseImportFile(file);
      setParsed(result);
      setFileName(file.name);
      setMapping(autoGuessExerciseColumnMapping(result.headers));
      setSkipRows(new Set());
      setInlineOverrides({});
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al procesar archivo.');
    }
  };

  const existingNames = useMemo(
    () => new Set(existingExercises.map((e) => e.name.trim().toLowerCase())),
    [existingExercises]
  );
  const existingCodes = useMemo(
    () => new Set(existingExercises.map((e) => e.code.trim().toLowerCase())),
    [existingExercises]
  );

  const evaluatedRows = useMemo(() => {
    if (!parsed) return [];
    const seenBatchNames = new Set<string>();
    return parsed.rows.map((row, idx) => {
      const ov = inlineOverrides[idx] || {};
      const mappedName =
        (ov.name !== undefined ? ov.name : mapping.name ? row[mapping.name] : '')?.trim() || '';
      const mappedCode =
        (ov.code !== undefined ? ov.code : mapping.code ? row[mapping.code] : '')?.trim() || '';

      const issues: string[] = [];
      if (!mappedName) issues.push('Falta nombre en español');
      if (mappedName && existingNames.has(mappedName.toLowerCase())) {
        issues.push('Duplicado en biblioteca (nombre)');
      }
      if (mappedName && seenBatchNames.has(mappedName.toLowerCase())) {
        issues.push('Duplicado dentro del archivo');
      }
      if (mappedCode && existingCodes.has(mappedCode.toLowerCase())) {
        issues.push('Código ya existente');
      }
      if (mappedName) seenBatchNames.add(mappedName.toLowerCase());

      return {
        idx,
        row,
        mappedName,
        mappedCode,
        issues,
        skipped: skipRows.has(idx),
        valid: issues.length === 0,
      };
    });
  }, [parsed, mapping, inlineOverrides, existingNames, existingCodes, skipRows]);

  const readyToImport = evaluatedRows.filter((r) => !r.skipped && r.mappedName.length > 0 && r.valid);

  const handleCommit = () => {
    if (!parsed || readyToImport.length === 0) return;
    const built = readyToImport.map((entry, idx) => {
      const patchedRow = {
        ...entry.row,
        ...(mapping.name ? { [mapping.name]: entry.mappedName } : {}),
        ...(mapping.code && entry.mappedCode ? { [mapping.code]: entry.mappedCode } : {}),
      };
      return buildExerciseFromImportRow({
        row: patchedRow,
        mapping,
        institutionId,
        index: idx,
        existingCount: existingExercises.length,
        scope: targetScope,
        ownerName: actorName,
      });
    });
    onCommitBatchImport(built);
    setSuccessMsg(`Se importaron ${built.length} ejercicios correctamente en el ámbito "${targetScope}".`);
    setParsed(null);
    setFileName('');
  };

  const cardCls = isDark
    ? 'bg-[#121722] border-white/[0.08] text-slate-100 shadow-[var(--sp-card-shadow)]'
    : 'bg-white border-slate-200/80 text-slate-900 shadow-[var(--sp-card-shadow)]';
  const inputCls = isDark
    ? 'w-full rounded-xl border border-white/[0.10] bg-[#0B0E14] px-2.5 py-1.5 text-xs text-slate-100 focus:border-rose-500 focus:outline-none'
    : 'w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-rose-500 focus:outline-none';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-600';

  if (!capabilities.canImportBulk) {
    return (
      <div className={`rounded-2xl border p-8 text-center text-xs ${cardCls}`}>
        <p className="font-bold">Acceso Restringido</p>
        <p className={`mt-1 ${mutedCls}`}>
          La importación masiva desde Excel/CSV está habilitada únicamente para Staff técnico, Administradores y Superadmin.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className={`space-y-4 rounded-2xl border p-5 ${cardCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-400">
              IMPORTADOR MASIVO EXCEL (.XLSX) & CSV
            </p>
            <p className={`text-xs ${mutedCls}`}>
              Carga planillas deportivas, mapea columnas automáticamente, detecta duplicados y corrige errores antes de importar.
            </p>
          </div>
          <button
            type="button"
            onClick={() => downloadExerciseImportTemplate()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-bold text-emerald-400 hover:bg-emerald-500/20"
          >
            <Download className="h-3.5 w-3.5" />
            Descargar Plantilla Excel (.xlsx)
          </button>
        </div>

        {/* Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
          className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition ${
            dragOver
              ? 'border-rose-500 bg-rose-500/10'
              : isDark
              ? 'border-slate-700 bg-[#0B0E14]'
              : 'border-slate-300 bg-slate-50'
          }`}
        >
          <FileSpreadsheet className="mb-2 h-8 w-8 text-emerald-400" />
          <p className="text-xs font-bold">
            {fileName ? `Archivo cargado: ${fileName}` : 'Arrastra aquí tu archivo .xlsx o .csv'}
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.csv,.txt"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-rose-500 px-4 py-2 text-xs font-bold text-white"
          >
            <Upload className="h-3.5 w-3.5" />
            Seleccionar Archivo Excel / CSV
          </button>
          {errorMsg && <p className="mt-2 text-xs font-semibold text-rose-400">{errorMsg}</p>}
          {successMsg && <p className="mt-2 text-xs font-semibold text-emerald-400">{successMsg}</p>}
        </div>
      </div>

      {/* Column Mapping + Validation Table */}
      {parsed && (
        <div className={`space-y-4 rounded-2xl border p-5 text-xs ${cardCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-bold">Mapeo de Columnas ({parsed.headers.length} columnas detectadas)</h4>
              <p className={mutedCls}>Ajusta la correspondencia entre tu planilla y los campos SportPro.</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-semibold">Ámbito destino:</span>
              <select
                value={targetScope}
                onChange={(e) => setTargetScope(e.target.value as ExerciseScope)}
                className={`${inputCls} w-auto`}
              >
                {capabilities.canManageGlobal && <option value="global">Global SportPro</option>}
                {capabilities.canManageInstitutional && <option value="institutional">Institucional</option>}
                <option value="personal">Personal</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
            {EXERCISE_IMPORT_FIELD_LABELS.slice(0, 15).map((item) => (
              <div key={item.field}>
                <label className="mb-1 block font-semibold">{item.label}</label>
                <select
                  value={mapping[item.field] || ''}
                  onChange={(e) =>
                    setMapping((prev) => ({
                      ...prev,
                      [item.field]: e.target.value || undefined,
                    }))
                  }
                  className={inputCls}
                >
                  <option value="">(Omitir)</option>
                  {parsed.headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          {/* Live Preview + Inline Error Correction */}
          <div className="overflow-x-auto rounded-xl border border-slate-800/70">
            <table className="w-full text-left text-xs">
              <thead className={isDark ? 'bg-[#0B0E14] text-slate-400' : 'bg-slate-100 text-slate-600'}>
                <tr>
                  <th className="px-3 py-2">#</th>
                  <th className="px-3 py-2">Nombre (Editable)</th>
                  <th className="px-3 py-2">Código (Editable)</th>
                  <th className="px-3 py-2">Deporte / Grupo</th>
                  <th className="px-3 py-2">Estado / Duplicados</th>
                  <th className="px-3 py-2 text-right">Incluir</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {evaluatedRows.map((entry) => (
                  <tr key={entry.idx} className={entry.skipped ? 'opacity-45' : ''}>
                    <td className="px-3 py-2 font-mono">{entry.idx + 1}</td>
                    <td className="px-3 py-2">
                      <input
                        value={entry.mappedName}
                        onChange={(e) =>
                          setInlineOverrides((prev) => ({
                            ...prev,
                            [entry.idx]: { ...prev[entry.idx], name: e.target.value },
                          }))
                        }
                        className={inputCls}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        value={entry.mappedCode}
                        placeholder={`EJ-${String(existingExercises.length + entry.idx + 1).padStart(3, '0')}`}
                        onChange={(e) =>
                          setInlineOverrides((prev) => ({
                            ...prev,
                            [entry.idx]: { ...prev[entry.idx], code: e.target.value },
                          }))
                        }
                        className={`${inputCls} font-mono`}
                      />
                    </td>
                    <td className="px-3 py-2">
                      {(mapping.discipline ? entry.row[mapping.discipline] : '') || 'Multi-deporte'} ·{' '}
                      {(mapping.muscleGroup ? entry.row[mapping.muscleGroup] : '') || 'Global'}
                    </td>
                    <td className="px-3 py-2">
                      {entry.valid ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Listo
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-400">
                          <AlertTriangle className="h-3.5 w-3.5" /> {entry.issues.join(' · ')}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <input
                        type="checkbox"
                        checked={!entry.skipped}
                        onChange={(e) => {
                          setSkipRows((prev) => {
                            const next = new Set(prev);
                            if (e.target.checked) next.delete(entry.idx);
                            else next.add(entry.idx);
                            return next;
                          });
                        }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <p className={mutedCls}>
              Válidos listos para importar:{' '}
              <strong className="font-mono text-emerald-400">{readyToImport.length}</strong> de{' '}
              <strong className="font-mono">{evaluatedRows.length}</strong> filas.
            </p>
            <button
              type="button"
              disabled={readyToImport.length === 0}
              onClick={handleCommit}
              className="rounded-xl bg-rose-500 px-5 py-2.5 text-xs font-bold text-white hover:bg-rose-600 disabled:opacity-45"
            >
              Confirmar Importación en Lote ({readyToImport.length})
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
