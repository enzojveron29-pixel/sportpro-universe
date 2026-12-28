import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Play,
  ShieldCheck,
  Upload,
  XCircle,
} from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import { inferOrgProfileFromInstitution } from '../../../data/athlonixOrgCatalog';
import {
  BulkExecutionResult,
  BulkOnboardingPreview,
  executeBulkOnboardingBatch,
  parseBulkOnboardingInput,
} from '../../../lib/athlonixOnboarding';
import {
  CLINICAL_NON_DIAGNOSTIC_DISCLAIMER,
  getDietaryAllergySafetyNotice,
} from '../../../lib/athlonixValidation';
import { useCentralPersonasRegistry } from '../../../lib/personasFirestore';

interface BulkOnboardingPanelProps {
  isDark: boolean;
  initialInstitutionId?: string;
}

export const BulkOnboardingPanel: React.FC<BulkOnboardingPanelProps> = ({
  isDark,
  initialInstitutionId,
}) => {
  const {
    user,
    effectiveRole,
    institutions,
    activeInstitution,
    platformOrgProfiles,
    moduleItems,
    logAudit,
  } = useSportPro();

  const [targetInstId, setTargetInstId] = useState(
    () => initialInstitutionId || activeInstitution.id
  );

  const targetInstitution = useMemo(
    () => institutions.find((i) => i.id === targetInstId) || activeInstitution,
    [institutions, targetInstId, activeInstitution]
  );

  const targetProfile = useMemo(() => {
    const inferred = inferOrgProfileFromInstitution(targetInstitution);
    return platformOrgProfiles.find((p) => p.id === inferred.id) || inferred;
  }, [targetInstitution, platformOrgProfiles]);

  const registry = useCentralPersonasRegistry(
    targetInstitution.id,
    user,
    effectiveRole,
    moduleItems
  );

  const [rawText, setRawText] = useState('');
  const [preview, setPreview] = useState<BulkOnboardingPreview | null>(null);
  const [confirmExecute, setConfirmExecute] = useState(false);
  const [runningPreview, setRunningPreview] = useState(false);
  const [runningCommit, setRunningCommit] = useState(false);
  const [result, setResult] = useState<BulkExecutionResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const inputSurface = isDark
    ? 'bg-[#090C12] border-white/[0.1] text-slate-100 placeholder:text-slate-500'
    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400';

  const buildCsvTemplate = () => {
    const defaultRoleObj = targetProfile.adaptedRoles.at(-1);
    const defaultRole = defaultRoleObj?.baseRole || 'Usuario general';
    const defaultAx02 = defaultRoleObj?.ax02Code || '';
    const defaultDisc = targetProfile.defaultDisciplinesOrServices[0] || 'General';
    const defaultCat = targetProfile.defaultCategories[0] || 'General';
    const branchName = targetInstitution.branches?.[0]?.name || `${targetProfile.branchTerm} Central`;
    const header =
      'nombre,dni,email,telefono,fechaNacimiento,rol,rolAx02,disciplina,categoria,esMenor,responsable,dniTutor,telefonoTutor,consentimiento,sede,alergias,fuenteAlergias,fechaExpiracion';
    const sampleAdult = `DEV_TEST_Adulto Ejemplo,34111222,dev.adulto@athlonix.test,+54 9 11 4000-1111,1994-03-20,${defaultRole},${defaultAx02},${defaultDisc},${defaultCat},no,,,,,${branchName},Sin alergias declaradas,Titular,`;
    const sampleMinor = `DEV_TEST_Menor Ejemplo,49222333,dev.menor@athlonix.test,+54 9 11 4000-2222,2012-08-15,${defaultRole},${defaultAx02},${defaultDisc},${defaultCat},si,DEV_TEST_Tutor Legal,27111999,+54 9 11 5555-9999,si,${branchName},Celiaquía declarada,Responsable legal,`;
    return [header, sampleAdult, sampleMinor].join('\n');
  };

  const handleDownloadTemplate = () => {
    const csv = buildCsvTemplate();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `plantilla_alta_${targetProfile.code}_${targetInstitution.code}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleLoadDevSample = () => {
    setErrorMsg(null);
    setResult(null);
    setConfirmExecute(false);
    setRawText(buildCsvTemplate());
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setResult(null);
    setConfirmExecute(false);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawText(reader.result);
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleRunDryRun = async () => {
    setErrorMsg(null);
    setResult(null);
    setConfirmExecute(false);
    if (!rawText.trim()) {
      setErrorMsg('Pegá filas CSV/JSON o cargá la plantilla de desarrollo antes de previsualizar.');
      return;
    }
    setRunningPreview(true);
    try {
      const localPreview = parseBulkOnboardingInput({
        rawText,
        institutionId: targetInstitution.id,
        orgProfileId: targetProfile.id,
        existingPersons: registry.persons,
        existingDossiers: registry.dossiers,
      });

      // Deterministic server-side verification call (zero AI calls)
      try {
        const res = await fetch('/api/onboarding/bulk-preview', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            rawText,
            institutionId: targetInstitution.id,
            orgProfileId: targetProfile.id,
          }),
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          if (data?.error) {
            setErrorMsg(data.error);
          }
        }
      } catch {
        // Fallback smoothly to deterministic local preview if API offline
      }

      setPreview(localPreview);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No se pudo analizar el archivo/texto ingresado. Verificá formato CSV o JSON.'
      );
    } finally {
      setRunningPreview(false);
    }
  };

  const handleExecuteCommit = async () => {
    if (!preview) return;
    setErrorMsg(null);
    setRunningCommit(true);
    try {
      const execRes = await executeBulkOnboardingBatch({
        preview,
        actorUid: user?.uid || 'usr_super',
        actorName: user?.displayName || 'Superadmin',
      });
      setResult(execRes);
      setConfirmExecute(false);
      logAudit(
        'Alta Masiva Ejecutada',
        'superadmin_users',
        `Institución ${targetInstitution.name} (${targetProfile.code}) · Batch ${execRes.batchId} · Creados: ${execRes.createdCount}, Actualizados: ${execRes.updatedCount}, Errores: ${execRes.errorCount}${execRes.skippedAlreadyProcessed ? ' (Idempotente omitido)' : ''}`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Error al ejecutar el lote en Firestore.'
      );
    } finally {
      setRunningCommit(false);
    }
  };

  const handleDownloadResultCsv = () => {
    if (!result) return;
    const rows = [
      ['fila', 'nombre', 'dni', 'resultado', 'detalle'],
      ...result.rowResults.map((r) => [
        String(r.rowIndex),
        `"${r.fullName.replace(/"/g, '""')}"`,
        r.dni,
        r.outcome,
        `"${r.message.replace(/"/g, '""')}"`,
      ]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reporte_${result.batchId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className={`rounded-2xl border p-5 space-y-4 ${
        isDark ? 'bg-[#090C12] border-white/[0.08]' : 'bg-slate-50 border-slate-200'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-200/70 dark:border-white/[0.07]">
        <div>
          <h4 className="font-display text-sm font-bold flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-rose-500" />
            <span>Alta Masiva Idempotente (CSV / JSON) por Tipo de Institución</span>
          </h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Previsualización dry-run, validación de menores/licencias, lotes Firestore (≤420 ops), idempotencia y reporte por fila sin APIs pagas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleLoadDevSample}
            className="px-3 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-600 dark:text-sky-400 text-xs font-semibold cursor-pointer"
          >
            Cargar Muestra DEV_TEST
          </button>
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-white/[0.12] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Plantilla CSV</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div>
          <label className="block text-[11px] text-slate-400 mb-1">Institución Destino</label>
          <select
            value={targetInstId}
            onChange={(e) => {
              setTargetInstId(e.target.value);
              setPreview(null);
              setResult(null);
            }}
            className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
          >
            {institutions.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name} ({i.code})
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2 p-2.5 rounded-lg border border-white/[0.06] bg-white/[0.02] flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="font-semibold text-xs">
              {targetProfile.title}
            </p>
            <p className="text-[11px] text-slate-400 truncate">
              {targetProfile.sectorName} · Clínico: {targetProfile.clinicalScope} · Menores: {targetProfile.minorProtectionDefault}
            </p>
          </div>
          <label className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0">
            <Upload className="w-3.5 h-3.5" />
            <span>Subir CSV / JSON</span>
            <input
              type="file"
              accept=".csv,.json,.txt"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>
      </div>

      <textarea
        rows={5}
        value={rawText}
        onChange={(e) => {
          setRawText(e.target.value);
          setConfirmExecute(false);
        }}
        placeholder="Pegá aquí filas CSV o un arreglo JSON ([{ fullName, dni, email, role, ... }])..."
        className={`w-full px-3 py-2.5 rounded-xl border font-mono text-[11px] ${inputSurface}`}
      />

      <p className="text-[10px] text-slate-400">
        {CLINICAL_NON_DIAGNOSTIC_DISCLAIMER} · {getDietaryAllergySafetyNotice().sourceLabel}
      </p>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-400 flex items-center gap-2">
          <XCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => void handleRunDryRun()}
          disabled={runningPreview}
          className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <Play className="w-3.5 h-3.5" />
          <span>{runningPreview ? 'Analizando lote...' : 'Previsualizar Dry-Run'}</span>
        </button>

        {preview && (
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="font-mono text-[11px] text-slate-400">
              Clave idempotencia: <strong className="text-sky-400">{preview.idempotencyKey}</strong>
            </span>
            {!confirmExecute ? (
              <button
                type="button"
                onClick={() => setConfirmExecute(true)}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Confirmar Alta Masiva ({preview.validCreateCount + preview.validUpdateCount} válidas)</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleExecuteCommit()}
                disabled={runningCommit}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{runningCommit ? 'Guardando lotes...' : 'EJECUTAR AHORA EN FIRESTORE'}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {preview && (
        <div className="space-y-2.5 pt-2">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="p-2.5 rounded-xl border border-white/[0.08] bg-white/[0.02]">
              <p className="text-slate-400 text-[10px]">Total Filas</p>
              <p className="font-mono font-bold text-sm tabular-nums">{preview.totalRows}</p>
            </div>
            <div className="p-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10">
              <p className="text-emerald-400 text-[10px]">Altas Nuevas</p>
              <p className="font-mono font-bold text-sm tabular-nums text-emerald-400">
                {preview.validCreateCount}
              </p>
            </div>
            <div className="p-2.5 rounded-xl border border-sky-500/30 bg-sky-500/10">
              <p className="text-sky-400 text-[10px]">Unificar Existentes</p>
              <p className="font-mono font-bold text-sm tabular-nums text-sky-400">
                {preview.validUpdateCount}
              </p>
            </div>
            <div className="p-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10">
              <p className="text-rose-400 text-[10px]">Errores Bloqueados</p>
              <p className="font-mono font-bold text-sm tabular-nums text-rose-400">
                {preview.errorCount}
              </p>
            </div>
          </div>

          <div className="max-h-52 overflow-y-auto rounded-xl border border-slate-200/70 dark:border-white/[0.08]">
            <table className="w-full text-[11px] text-left">
              <thead className="bg-slate-100 dark:bg-white/[0.04] text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="p-2">#</th>
                  <th className="p-2">Persona</th>
                  <th className="p-2">DNI</th>
                  <th className="p-2">Rol / Disciplina</th>
                  <th className="p-2">Estado</th>
                  <th className="p-2">Detalle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/50 dark:divide-white/[0.05]">
                {preview.rows.map((r) => (
                  <tr key={r.rowIndex}>
                    <td className="p-2 font-mono">{r.rowIndex}</td>
                    <td className="p-2 font-semibold">{r.input.fullName || '—'}</td>
                    <td className="p-2 font-mono">{r.input.dni || '—'}</td>
                    <td className="p-2">
                      {r.input.role} · {r.input.discipline}
                    </td>
                    <td className="p-2 font-mono font-semibold">
                      {r.status === 'create' ? (
                        <span className="text-emerald-400">CREAR</span>
                      ) : r.status === 'update_existing' ? (
                        <span className="text-sky-400">UNIFICAR</span>
                      ) : (
                        <span className="text-rose-400">ERROR</span>
                      )}
                    </td>
                    <td className="p-2 text-[10px]">
                      {r.errors.length > 0 ? (
                        <span className="text-rose-400">{r.errors.join(' ')}</span>
                      ) : r.warnings.length > 0 ? (
                        <span className="text-amber-400 inline-flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3 shrink-0" />
                          <span>{r.warnings.join(' ')}</span>
                        </span>
                      ) : (
                        <span className="text-emerald-400">Validación OK</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {result && (
        <div className="p-3.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 space-y-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {result.skippedAlreadyProcessed
                  ? `Lote ${result.batchId} omitido por idempotencia (ya procesado previamente).`
                  : `Lote ${result.batchId} procesado: ${result.createdCount} creados, ${result.updatedCount} unificados, ${result.errorCount} errores (${result.batchCommits} commits).`}
              </span>
            </div>
            <button
              type="button"
              onClick={handleDownloadResultCsv}
              className="px-3 py-1 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-[11px] inline-flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3 h-3" />
              <span>Exportar Reporte CSV</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
