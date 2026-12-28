import React, { useState } from 'react';
import {
  FolderHeart,
  History,
  Plus,
  ShieldCheck,
  Star,
  Trash2,
} from 'lucide-react';
import { ExerciseCatalogItem } from '../../../lib/planningUtils';
import {
  ExerciseCollectionRecord,
  ExerciseHistoryEntry,
  ExercisePermissionPolicy,
  ExerciseRoleCapabilities,
} from '../../../lib/exerciseLibraryUtils';
import { CrimsonSectionBanner, NeonArenaCard, resolveSportCardVisual } from '../shared/NeonArenaCard';

interface ExerciseCollectionsPermissionsTabProps {
  isDark: boolean;
  institutionId: string;
  actorName: string;
  userRole: string;
  exercises: ExerciseCatalogItem[];
  collections: ExerciseCollectionRecord[];
  history: ExerciseHistoryEntry[];
  rbacMatrix: ExercisePermissionPolicy[];
  capabilities: ExerciseRoleCapabilities;
  onSaveCollections: (next: ExerciseCollectionRecord[]) => void;
  onOpenCollectionInCatalog: (collectionId: string) => void;
  onOpenCollectionFullWindow?: (collectionId: string) => void;
  onOpenFavoritesFullWindow?: () => void;
  onInspectExercise: (ex: ExerciseCatalogItem) => void;
  onToggleFavorite: (exerciseId: string) => void;
}

export const ExerciseCollectionsPermissionsTab: React.FC<
  ExerciseCollectionsPermissionsTabProps
> = ({
  isDark,
  institutionId,
  actorName,
  userRole,
  exercises,
  collections,
  history,
  rbacMatrix,
  capabilities,
  onSaveCollections,
  onOpenCollectionInCatalog,
  onOpenCollectionFullWindow,
  onOpenFavoritesFullWindow,
  onInspectExercise,
  onToggleFavorite,
}) => {
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newScope, setNewScope] = useState<'personal' | 'institutional'>(
    capabilities.canManageInstitutional ? 'institutional' : 'personal'
  );

  const favoriteExercises = exercises.filter((e) => e.isFavorite);

  const handleCreateCollection = (e: React.FormEvent) => {
    e.preventDefault();
    if (capabilities.isAthleteViewOnly) return;
    if (!newName.trim()) return;
    const now = new Date().toISOString();
    const col: ExerciseCollectionRecord = {
      id: `${institutionId}_col_${Date.now()}`,
      institutionId,
      name: newName.trim(),
      description: newDesc.trim() || 'Colección personalizada de ejercicios.',
      scope: newScope,
      color: newScope === 'institutional' ? '#C83246' : '#3B7DDD',
      exerciseIds: [],
      ownerUid: actorName,
      ownerName: actorName,
      createdAtISO: now,
      updatedAtISO: now,
    };
    onSaveCollections([col, ...collections]);
    setNewName('');
    setNewDesc('');
  };

  const handleRemoveFromCollection = (colId: string, exId: string) => {
    if (capabilities.isAthleteViewOnly) return;
    onSaveCollections(
      collections.map((c) =>
        c.id === colId
          ? { ...c, exerciseIds: c.exerciseIds.filter((id) => id !== exId), updatedAtISO: new Date().toISOString() }
          : c
      )
    );
  };

  const handleDeleteCollection = (colId: string) => {
    if (capabilities.isAthleteViewOnly) return;
    onSaveCollections(collections.filter((c) => c.id !== colId));
  };

  const cardCls = isDark
    ? 'bg-[#121722] border-white/[0.08] text-slate-100 shadow-[var(--sp-card-shadow)]'
    : 'bg-white border-slate-200/80 text-slate-900 shadow-[var(--sp-card-shadow)]';
  const boxCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-100'
    : 'bg-slate-50 border-slate-200/80 text-slate-900';
  const inputCls = isDark
    ? 'w-full rounded-xl border border-white/[0.10] bg-[#0B0E14] px-3 py-1.5 text-xs text-slate-100 focus:border-rose-500 focus:outline-none'
    : 'w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-rose-500 focus:outline-none';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-600';

  return (
    <div className="space-y-5 text-xs">
      {/* Collections + Favorites */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Collections */}
        <div className={`space-y-4 rounded-2xl border p-5 lg:col-span-7 ${cardCls}`}>
          <CrimsonSectionBanner
            title="Colecciones Personales & Institucionales"
            subtitle="Agrupa ejercicios por microciclo, lesión, sala de fuerza o categoría"
            icon={<FolderHeart className="h-4 w-4 text-white" />}
            helpId="ejercicios.colecciones"
            rightSlot={
              <span className="px-2.5 py-1 rounded-lg bg-black/30 border border-white/20 font-mono text-[11px] font-bold text-white tabular-nums">
                {collections.length} colecciones
              </span>
            }
          />

          {!capabilities.isAthleteViewOnly && (
            <form onSubmit={handleCreateCollection} className="grid grid-cols-1 gap-2 sm:grid-cols-4">
              <input
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Nombre colección *"
                className={inputCls}
              />
              <input
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Descripción breve"
                className={inputCls}
              />
              <select
                value={newScope}
                onChange={(e) => setNewScope(e.target.value as 'personal' | 'institutional')}
                className={inputCls}
              >
                {capabilities.canManageInstitutional && (
                  <option value="institutional">Institucional</option>
                )}
                <option value="personal">Personal</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-rose-600 px-3 py-1.5 font-bold text-white hover:bg-rose-500 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Crear Colección
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {collections.map((col, idx) => {
              const visual = resolveSportCardVisual(col.name, col.color, idx);
              return (
                <NeonArenaCard
                  key={col.id}
                  compact
                  title={col.name}
                  eyebrow={col.scope === 'institutional' ? 'Institucional' : 'Personal'}
                  subtitle={col.description}
                  imageUrl={visual.imageUrl}
                  accentColor={visual.accentHex}
                  onClick={() =>
                    onOpenCollectionFullWindow
                      ? onOpenCollectionFullWindow(col.id)
                      : onOpenCollectionInCatalog(col.id)
                  }
                  topLeftSlot={
                    <span className="px-2 py-0.5 rounded-md bg-black/65 border border-white/15 font-mono text-[10px] font-bold text-white tabular-nums">
                      {col.exerciseIds.length} ejercicios
                    </span>
                  }
                  topRightSlot={
                    !capabilities.isAthleteViewOnly ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteCollection(col.id);
                        }}
                        className="rounded-lg bg-black/55 border border-white/15 p-1.5 text-rose-300 hover:bg-rose-600 hover:text-white cursor-pointer"
                        title="Eliminar colección"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    ) : undefined
                  }
                  footerSlot={
                    <div
                      className="border-t border-[var(--sp-border)] bg-[var(--sp-surface-2)] dark:bg-[#0B0F18] p-2.5 space-y-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        {onOpenCollectionFullWindow && (
                          <button
                            type="button"
                            onClick={() => onOpenCollectionFullWindow(col.id)}
                            className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-500 cursor-pointer"
                          >
                            Abrir Completos
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenCollectionInCatalog(col.id)}
                          className="rounded-lg bg-rose-500/15 px-2.5 py-1 text-[11px] font-bold text-rose-500 hover:bg-rose-500 hover:text-white cursor-pointer transition-colors"
                        >
                          Filtrar Catálogo
                        </button>
                      </div>
                      {col.exerciseIds.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {col.exerciseIds.slice(0, 4).map((exId) => {
                            const ex = exercises.find((e) => e.id === exId);
                            if (!ex) return null;
                            return (
                              <span
                                key={ex.id}
                                className="inline-flex items-center gap-1 rounded-md border border-[var(--sp-border)] px-1.5 py-0.5 text-[10px]"
                              >
                                <button
                                  type="button"
                                  onClick={() => onInspectExercise(ex)}
                                  className="font-semibold hover:text-rose-500 cursor-pointer"
                                >
                                  {ex.code}
                                </button>
                                {!capabilities.isAthleteViewOnly && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveFromCollection(col.id, ex.id)}
                                    className="text-slate-400 hover:text-rose-500 cursor-pointer"
                                  >
                                    ×
                                  </button>
                                )}
                              </span>
                            );
                          })}
                          {col.exerciseIds.length > 4 && (
                            <span className={`text-[10px] font-mono ${mutedCls}`}>
                              +{col.exerciseIds.length - 4}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  }
                />
              );
            })}
          </div>
        </div>

        {/* Favorites Quick Drawer */}
        <div className={`space-y-3 rounded-2xl border p-5 lg:col-span-5 ${cardCls}`}>
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-bold">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              Mis Favoritos ({favoriteExercises.length})
            </h3>
            {onOpenFavoritesFullWindow && favoriteExercises.length > 0 && (
              <button
                type="button"
                onClick={onOpenFavoritesFullWindow}
                className="rounded-lg bg-rose-500/15 px-2.5 py-1 text-[11px] font-bold text-rose-500 hover:bg-rose-500 hover:text-white cursor-pointer"
              >
                Abrir Completos
              </button>
            )}
          </div>
          {favoriteExercises.length === 0 ? (
            <p className={`py-8 text-center ${mutedCls}`}>
              Marca estrellas en cualquier ejercicio para tener acceso instantáneo aquí y en Planificaciones.
            </p>
          ) : (
            <div className="space-y-2">
              {favoriteExercises.map((ex) => (
                <div
                  key={ex.id}
                  className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 ${boxCls}`}
                >
                  <button
                    type="button"
                    onClick={() => onInspectExercise(ex)}
                    className="min-w-0 text-left"
                  >
                    <p className="truncate font-bold hover:text-rose-500">
                      {ex.code} · {ex.name}
                    </p>
                    <p className={`truncate text-[10px] ${mutedCls}`}>
                      {ex.discipline} · {ex.muscleGroup}
                    </p>
                  </button>
                  {!capabilities.isAthleteViewOnly && (
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(ex.id)}
                      className="p-1 text-amber-400"
                      title="Quitar de favoritos"
                    >
                      <Star className="h-4 w-4 fill-amber-400" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* RBAC Permissions Governance Matrix */}
      <div className={`space-y-3 rounded-2xl border p-5 ${cardCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              Matriz de Permisos (RBAC — Global / Institucional / Personal / Deportista)
            </h3>
            <p className={mutedCls}>
              Tu rol actual activo: <strong className="text-rose-500">{userRole}</strong>
            </p>
          </div>
        </div>
        <div className="overflow-x-auto rounded-xl border border-slate-800/70">
          <table className="w-full text-left text-xs">
            <thead className={isDark ? 'bg-[#0B0E14] text-slate-400' : 'bg-slate-100 text-slate-600'}>
              <tr>
                <th className="px-3 py-2">Rol / Perfil</th>
                <th className="px-3 py-2 text-center">Ver Global</th>
                <th className="px-3 py-2 text-center">Gestionar Global</th>
                <th className="px-3 py-2 text-center">Gestionar Institucional</th>
                <th className="px-3 py-2 text-center">Biblioteca Personal</th>
                <th className="px-3 py-2 text-center">Importar Excel</th>
                <th className="px-3 py-2 text-center">Asistente IA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {rbacMatrix.map((row) => (
                <tr key={row.role}>
                  <td className="px-3 py-2 font-semibold">{row.role}</td>
                  {[
                    row.canViewGlobal,
                    row.canManageGlobal,
                    row.canManageInstitutional,
                    row.canManagePersonal,
                    row.canImportBulk,
                    row.canUseAI,
                  ].map((val, idx) => (
                    <td key={idx} className="px-3 py-2 text-center font-mono">
                      {val ? (
                        <span className="text-emerald-400">Permitido</span>
                      ) : (
                        <span className={mutedCls}>Solo lectura / No</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Immutable Audit History */}
      <div className={`space-y-3 rounded-2xl border p-5 ${cardCls}`}>
        <h3 className="flex items-center gap-2 text-sm font-bold">
          <History className="h-4 w-4 text-sky-400" />
          Historial de Cambios e Importaciones ({history.length})
        </h3>
        <div className="max-h-60 space-y-2 overflow-y-auto">
          {history.slice(0, 30).map((h) => (
            <div
              key={h.id}
              className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 ${boxCls}`}
            >
              <div>
                <span className="rounded bg-sky-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-sky-400">
                  {h.action}
                </span>{' '}
                <strong className="ml-1">{h.exerciseName}</strong>
                <p className={`mt-0.5 text-[11px] ${mutedCls}`}>{h.summary}</p>
              </div>
              <div className={`text-right font-mono text-[10px] ${mutedCls}`}>
                <p>{h.actorName}</p>
                <p>{new Date(h.createdAtISO).toLocaleString()}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
