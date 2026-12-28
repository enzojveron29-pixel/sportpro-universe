import React, { useMemo, useState } from 'react';
import {
  Archive,
  Database,
  Download,
  GitCompare,
  History,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import { useUltraEditor } from '../../../context/UltraEditorContext';
import { detectDuplicateContacts } from '../../../lib/ultraEditorEngine';
import { FactoryResetControl } from '../shared/FactoryResetControl';

export const UltraDatabaseBackupsVersionsTab: React.FC = () => {
  const { activeInstitution, theme } = useSportPro();
  const {
    draftBundle,
    publishedBundle,
    customRecords,
    updateCustomRecord,
    deleteCustomRecord,
    backups,
    createBackup,
    restoreBackup,
    deleteBackup,
    versions,
    rollbackToVersion,
    sendQuickToast,
  } = useUltraEditor();
  const isDark = theme === 'dark';

  const [subTab, setSubTab] = useState<'database' | 'backups' | 'versions'>('database');
  const [dbFilter, setDbFilter] = useState('');
  const [backupName, setBackupName] = useState('');
  const [selectedVersionId, setSelectedVersionId] = useState<string>(versions[0]?.id ?? '');
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [editingJson, setEditingJson] = useState('');

  const cardSurface = isDark
    ? 'bg-[#0E131D] border-white/[0.08] text-slate-100'
    : 'bg-white border-slate-200/90 text-slate-900 shadow-xs';
  const inputCls = isDark
    ? 'bg-[#090C12] border-white/[0.1] text-slate-100 placeholder:text-slate-500'
    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400';

  const duplicatePhones = useMemo(
    () => detectDuplicateContacts(draftBundle.contacts),
    [draftBundle.contacts]
  );

  const bundleSizeKb = useMemo(
    () => Math.round((JSON.stringify(draftBundle).length + JSON.stringify(customRecords).length) / 1024),
    [draftBundle, customRecords]
  );

  const filteredRecords = useMemo(() => {
    const q = dbFilter.trim().toLowerCase();
    return customRecords.filter((r) => {
      if (!q) return true;
      return (
        r.moduleId.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        JSON.stringify(r.data).toLowerCase().includes(q)
      );
    });
  }, [customRecords, dbFilter]);

  const exportBundleJson = (label: string, payload: unknown) => {
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${label}_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportRecordsCsv = () => {
    const rows = [
      ['ID', 'Modulo', 'Institucion', 'Categoria', 'Creado', 'Datos'],
      ...filteredRecords.map((r) => [
        r.id,
        r.moduleId,
        r.institutionId,
        r.category,
        r.createdAtISO,
        JSON.stringify(r.data).replace(/"/g, "'"),
      ]),
    ];
    const csv = rows.map((row) => row.map((v) => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sportpro_registros_dinamicos_${activeInstitution.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const saveSafeRecordJson = async (recordId: string) => {
    try {
      const parsed = JSON.parse(editingJson) as Record<string, string | number | boolean>;
      // Integrity guard: disallow prototype pollution or system internal keys
      const sanitized: Record<string, string | number | boolean> = {};
      Object.entries(parsed).forEach(([k, v]) => {
        if (k === '__proto__' || k === 'constructor' || k === 'institutionId' || k === 'ownerUid') {
          return;
        }
        if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
          sanitized[k] = v;
        }
      });
      await updateCustomRecord(recordId, sanitized);
      setEditingRecordId(null);
      sendQuickToast('Registro actualizado con validación de integridad.');
    } catch {
      sendQuickToast('JSON inválido; revisa la sintaxis antes de guardar.');
    }
  };

  const selectedVersion = versions.find((v) => v.id === selectedVersionId) ?? versions[0] ?? null;

  return (
    <div className="space-y-4">
      <div className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${cardSurface}`}>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('database')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
              subTab === 'database'
                ? 'bg-emerald-600 text-white'
                : isDark
                ? 'bg-white/[0.04] text-slate-300'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            <Database className="w-4 h-4" />
            <span>Explorador Seguro de Datos</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('backups')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
              subTab === 'backups'
                ? 'bg-emerald-600 text-white'
                : isDark
                ? 'bg-white/[0.04] text-slate-300'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            <Archive className="w-4 h-4" />
            <span>Backups & Restauración ({backups.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('versions')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
              subTab === 'versions'
                ? 'bg-emerald-600 text-white'
                : isDark
                ? 'bg-white/[0.04] text-slate-300'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Versiones & Rollback ({versions.length})</span>
          </button>
        </div>

        <span className="text-xs font-mono text-slate-400 tabular-nums">
          Huella Config + Datos Sede: {bundleSizeKb} KB
        </span>
      </div>

      {/* DATABASE EXPLORER */}
      {subTab === 'database' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className={`rounded-2xl border p-4 ${cardSurface}`}>
              <p className="text-xs text-slate-400">Registros Dinámicos ({activeInstitution.code})</p>
              <p className="text-2xl font-extrabold tabular-nums mt-1">{customRecords.length}</p>
            </div>
            <div className={`rounded-2xl border p-4 ${cardSurface}`}>
              <p className="text-xs text-slate-400">Módulos No-Code Activos</p>
              <p className="text-2xl font-extrabold tabular-nums mt-1">
                {draftBundle.customModules.filter((m) => !m.deleted).length}
              </p>
            </div>
            <div className={`rounded-2xl border p-4 ${cardSurface}`}>
              <p className="text-xs text-slate-400">Botones Configurables</p>
              <p className="text-2xl font-extrabold tabular-nums mt-1">{draftBundle.buttons.length}</p>
            </div>
            <div className={`rounded-2xl border p-4 ${cardSurface}`}>
              <p className="text-xs text-slate-400">Duplicados Detectados</p>
              <p className="text-2xl font-extrabold tabular-nums mt-1 text-amber-400">
                {duplicatePhones.length}
              </p>
            </div>
          </div>

          <div className={`rounded-2xl border p-4 space-y-3 ${cardSurface}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={dbFilter}
                  onChange={(e) => setDbFilter(e.target.value)}
                  placeholder="Filtrar registros dinámicos por módulo, categoría o contenido..."
                  className={`w-full pl-8 pr-3 py-2 rounded-xl border text-xs ${inputCls}`}
                />
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={exportRecordsCsv}
                  className={`px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                    isDark ? 'border-white/[0.1] hover:bg-white/[0.04]' : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Exportar CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => exportBundleJson('ultra_config_completo', draftBundle)}
                  className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Exportar JSON Config</span>
                </button>
              </div>
            </div>

            {filteredRecords.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                No hay registros en módulos dinámicos para los criterios actuales en esta sede.
              </p>
            ) : (
              <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                {filteredRecords.map((rec) => {
                  const isEditing = editingRecordId === rec.id;
                  return (
                    <div
                      key={rec.id}
                      className={`p-3 rounded-xl border text-xs space-y-2 ${
                        isDark ? 'border-white/[0.06] bg-white/[0.02]' : 'border-slate-200 bg-slate-50'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-mono font-semibold text-emerald-500">{rec.moduleId}</span>
                          <span className="text-slate-400">
                            {' '}
                            · {rec.category} · {rec.createdByName} · {new Date(rec.createdAtISO).toLocaleDateString('es-AR')}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              if (isEditing) {
                                setEditingRecordId(null);
                              } else {
                                setEditingRecordId(rec.id);
                                setEditingJson(JSON.stringify(rec.data, null, 2));
                              }
                            }}
                            className="px-2.5 py-1 rounded-lg border border-sky-500/40 text-sky-400 text-[11px] font-semibold cursor-pointer"
                          >
                            {isEditing ? 'Cancelar' : 'Editar Datos'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteCustomRecord(rec.id)}
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                            aria-label="Eliminar registro"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {isEditing ? (
                        <div className="space-y-2">
                          <textarea
                            rows={4}
                            value={editingJson}
                            onChange={(e) => setEditingJson(e.target.value)}
                            className={`w-full px-3 py-2 rounded-xl border font-mono text-[11px] ${inputCls}`}
                          />
                          <button
                            type="button"
                            onClick={() => void saveSafeRecordJson(rec.id)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                          >
                            Guardar Cambios Validados
                          </button>
                        </div>
                      ) : (
                        <pre className="text-[11px] font-mono text-slate-400 overflow-x-auto">
                          {JSON.stringify(rec.data)}
                        </pre>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* BACKUPS */}
      {subTab === 'backups' && (
        <div className={`rounded-2xl border p-4 space-y-4 ${cardSurface}`}>
          <div className="flex flex-wrap items-end gap-2.5">
            <div className="flex-1 min-w-[220px]">
              <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                Nombre del Nuevo Respaldo Manual
              </label>
              <input
                type="text"
                value={backupName}
                onChange={(e) => setBackupName(e.target.value)}
                placeholder="Ej. Respaldo antes de cambio de temporada"
                className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
              />
            </div>
            <button
              type="button"
              onClick={() => {
                createBackup(backupName || `Respaldo Manual (${activeInstitution.code})`, 'manual', 'global');
                setBackupName('');
                sendQuickToast('Copia de seguridad completa creada.');
              }}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Archive className="w-3.5 h-3.5" />
              <span>Crear Backup Global</span>
            </button>
            <button
              type="button"
              onClick={() => {
                createBackup(
                  backupName || `Backup Sede ${activeInstitution.name}`,
                  'manual',
                  'institution',
                  activeInstitution.id
                );
                setBackupName('');
                sendQuickToast('Backup de institución guardado.');
              }}
              className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Backup Sede Activa</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {backups.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                Los backups automáticos previos a cada publicación aparecerán aquí junto a tus respaldos manuales.
              </p>
            ) : (
              backups.map((b) => (
                <div
                  key={b.id}
                  className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
                    isDark ? 'border-white/[0.06] bg-white/[0.02]' : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{b.name}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                      Tipo: {b.kind} · Alcance: {b.scope} · {Math.round(b.sizeBytes / 1024)} KB ·{' '}
                      {new Date(b.createdAtISO).toLocaleString('es-AR')} · por {b.createdBy}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => exportBundleJson(b.name.replace(/\s+/g, '_'), b.payload)}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                        isDark ? 'border-white/[0.1]' : 'border-slate-200'
                      }`}
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>JSON</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => restoreBackup(b.id, 'institution', activeInstitution.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-sky-600/20 text-sky-400 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Restaurar Sede
                    </button>
                    <button
                      type="button"
                      onClick={() => restoreBackup(b.id, 'global')}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Restaurar Global</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteBackup(b.id)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      aria-label="Eliminar backup"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* VERSIONS & DIFF */}
      {subTab === 'versions' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className={`xl:col-span-5 rounded-2xl border p-4 space-y-2.5 ${cardSurface}`}>
            <h3 className="text-sm font-bold">Historial de Publicaciones & Versiones</h3>
            {versions.length === 0 ? (
              <p className="text-xs text-slate-500">
                Publica una versión desde la barra superior del Centro Ultra para iniciar el historial auditable.
              </p>
            ) : (
              <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                {versions.map((v) => {
                  const active = selectedVersion?.id === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVersionId(v.id)}
                      className={`w-full text-left p-3 rounded-xl border cursor-pointer ${
                        active
                          ? 'border-emerald-500 bg-emerald-500/10'
                          : isDark
                          ? 'border-white/[0.06] bg-white/[0.02]'
                          : 'border-slate-200 bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold">
                          v{v.versionNumber} · {v.label}
                        </span>
                        <span className="font-mono text-[10px] uppercase text-emerald-500">
                          {v.publishStatus}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">
                        {v.actorName} · {new Date(v.timestampISO).toLocaleString('es-AR')}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className={`xl:col-span-7 rounded-2xl border p-4 space-y-4 ${cardSurface}`}>
            {selectedVersion ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-white/[0.08] pb-3">
                  <div>
                    <h3 className="text-sm font-bold inline-flex items-center gap-2">
                      <GitCompare className="w-4 h-4 text-emerald-500" />
                      <span>
                        Comparativa v{selectedVersion.versionNumber} vs Estado Publicado Actual (v{publishedBundle.version})
                      </span>
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Alcance: {selectedVersion.scope} · Autor: {selectedVersion.actorName}
                    </p>
                  </div>
                  {selectedVersion.snapshotPayload && (
                    <button
                      type="button"
                      onClick={() => rollbackToVersion(selectedVersion.id)}
                      className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Cargar en Borrador (Rollback)</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div
                    className={`p-3 rounded-xl border ${
                      isDark ? 'border-white/[0.06] bg-white/[0.02]' : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <p className="text-[11px] font-semibold uppercase text-slate-400 mb-1">
                      Snapshot Seleccionado (v{selectedVersion.versionNumber})
                    </p>
                    <p className="text-slate-300">Antes: {selectedVersion.beforeSummary}</p>
                    <p className="text-emerald-400 mt-1">Después: {selectedVersion.afterSummary}</p>
                    {selectedVersion.snapshotPayload && (
                      <ul className="mt-2 space-y-1 text-[11px] text-slate-400 tabular-nums">
                        <li>• Módulos No-Code: {selectedVersion.snapshotPayload.customModules.length}</li>
                        <li>• Botones: {selectedVersion.snapshotPayload.buttons.length}</li>
                        <li>• Contactos: {selectedVersion.snapshotPayload.contacts.length}</li>
                        <li>
                          • Color primario: {selectedVersion.snapshotPayload.globalVisual.primaryColor}
                        </li>
                      </ul>
                    )}
                  </div>

                  <div
                    className={`p-3 rounded-xl border ${
                      isDark ? 'border-white/[0.06] bg-white/[0.02]' : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <p className="text-[11px] font-semibold uppercase text-slate-400 mb-1">
                      Borrador Actual (En Edición)
                    </p>
                    <ul className="space-y-1 text-[11px] text-slate-400 tabular-nums">
                      <li>• Módulos No-Code: {draftBundle.customModules.length}</li>
                      <li>• Botones: {draftBundle.buttons.length}</li>
                      <li>• Contactos: {draftBundle.contacts.length}</li>
                      <li>• Reglas automáticas: {draftBundle.automations.length}</li>
                      <li>• Color primario global: {draftBundle.globalVisual.primaryColor}</li>
                      <li>• Título cabecera: {draftBundle.globalVisual.headerTitle}</li>
                    </ul>
                  </div>
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-500">
                Selecciona una versión de la lista para comparar cambios y ejecutar rollback.
              </p>
            )}
          </div>
        </div>
      )}

      <FactoryResetControl compact />
    </div>
  );
};
