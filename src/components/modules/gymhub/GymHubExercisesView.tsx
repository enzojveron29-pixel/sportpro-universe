import React, { useMemo, useState } from 'react';
import { Dumbbell, GitCompareArrows, Pencil, Plus, Search, Timer, Trash2, Users, X } from 'lucide-react';
import {
  GYM_EXERCISE_TYPES,
  GYM_MUSCLE_GROUPS,
  GymExercise,
  GymExerciseType,
  GymHubState,
  GymLevel,
  uid,
} from '../../../lib/gymHubStore';
import type { MediaAttachment } from '../../../lib/mediaUtils';
import { MediaAttachmentGallery, MediaAttachmentUploader } from '../../MediaAttachmentUploader';
import {
  GymConfirmDeleteModal,
  GymEmptyState,
  GymLevelBadge,
  GymModalShell,
  gymInputCls,
  gymLabelCls,
} from './GymHubShared';
import {
  ExerciseLinkedUsersPicker,
  LinkedPersonRef,
} from '../exercises/ExerciseLinkedUsersPicker';
import {
  ComparableExercise,
  ExerciseCompareModal,
} from '../exercises/ExerciseCompareModal';

export const GymHubExercisesView: React.FC<{
  institutionId: string;
  state: GymHubState;
  canManage: boolean;
  isDark: boolean;
  onUpdate: (fn: (prev: GymHubState) => GymHubState) => void;
  onToast: (msg: string, tone?: 'ok' | 'error') => void;
  onOpenTool?: (tab: '1rm' | 'pacer', exerciseName: string) => void;
}> = ({ institutionId, state, canManage, isDark, onUpdate, onToast, onOpenTool }) => {
  const [search, setSearch] = useState('');
  const [filterMuscle, setFilterMuscle] = useState('Todos');
  const [filterType, setFilterType] = useState('Todos');
  const [filterEquipment, setFilterEquipment] = useState('');
  const [filterLinkedUser, setFilterLinkedUser] = useState('all');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<GymExercise | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<GymExercise | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [technique, setTechnique] = useState('');
  const [tips, setTips] = useState('');
  const [commonMistakes, setCommonMistakes] = useState('');
  const [categoryId, setCategoryId] = useState(state.categories[0]?.id ?? '');
  const [muscleGroup, setMuscleGroup] = useState<string>(GYM_MUSCLE_GROUPS[0]);
  const [primaryMuscles, setPrimaryMuscles] = useState('');
  const [secondaryMuscles, setSecondaryMuscles] = useState('');
  const [exerciseType, setExerciseType] = useState<GymExerciseType>('Fuerza');
  const [equipment, setEquipment] = useState('');
  const [difficulty, setDifficulty] = useState<GymLevel>('Intermedio');
  const [media, setMedia] = useState<MediaAttachment[]>([]);
  const [linkedUsers, setLinkedUsers] = useState<LinkedPersonRef[]>([]);

  const linkedPeople = useMemo(() => {
    const map = new Map<string, string>();
    state.exercises.forEach((ex) => {
      (ex.linkedUsers || []).forEach((u) => {
        if (!map.has(u.id)) map.set(u.id, `${u.name} (${u.kind})`);
      });
    });
    return Array.from(map.entries()).map(([id, label]) => ({ id, label }));
  }, [state.exercises]);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length >= 3
        ? [...prev.slice(1), id]
        : [...prev, id]
    );
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const eq = filterEquipment.trim().toLowerCase();
    return state.exercises.filter((ex) => {
      if (filterMuscle !== 'Todos' && ex.muscleGroup !== filterMuscle) return false;
      if (filterType !== 'Todos' && ex.exerciseType !== filterType) return false;
      if (eq && !ex.equipment.toLowerCase().includes(eq)) return false;
      if (filterLinkedUser !== 'all') {
        const linked = ex.linkedUsers || [];
        if (filterLinkedUser === '__unlinked__' && linked.length > 0) return false;
        if (filterLinkedUser === '__linked__' && linked.length === 0) return false;
        if (
          filterLinkedUser !== '__unlinked__' &&
          filterLinkedUser !== '__linked__' &&
          !linked.some((u) => u.id === filterLinkedUser)
        ) {
          return false;
        }
      }
      const linkedNames = (ex.linkedUsers || []).map((u) => `${u.name} ${u.kind}`).join(' ');
      if (
        q &&
        !`${ex.name} ${ex.description} ${ex.primaryMuscles} ${ex.secondaryMuscles} ${ex.equipment} ${linkedNames}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [state.exercises, search, filterMuscle, filterType, filterEquipment, filterLinkedUser]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setTechnique('');
    setTips('');
    setCommonMistakes('');
    setCategoryId(state.categories[0]?.id ?? '');
    setMuscleGroup(GYM_MUSCLE_GROUPS[0]);
    setPrimaryMuscles('');
    setSecondaryMuscles('');
    setExerciseType('Fuerza');
    setEquipment('');
    setDifficulty('Intermedio');
    setMedia([]);
    setLinkedUsers([]);
    setModalOpen(true);
  };

  const openEdit = (ex: GymExercise) => {
    setEditing(ex);
    setName(ex.name);
    setDescription(ex.description);
    setTechnique(ex.technique ?? '');
    setTips(ex.tips ?? '');
    setCommonMistakes(ex.commonMistakes ?? '');
    setCategoryId(ex.categoryId);
    setMuscleGroup(ex.muscleGroup);
    setPrimaryMuscles(ex.primaryMuscles);
    setSecondaryMuscles(ex.secondaryMuscles);
    setExerciseType(ex.exerciseType);
    setEquipment(ex.equipment);
    setDifficulty(ex.difficulty);
    setMedia(ex.media ?? []);
    setLinkedUsers(ex.linkedUsers ?? []);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      onToast('El nombre del ejercicio es obligatorio.', 'error');
      return;
    }
    const dup = state.exercises.some(
      (ex) => ex.name.toLowerCase() === cleanName.toLowerCase() && ex.id !== editing?.id
    );
    if (dup) {
      onToast('Ya existe un ejercicio con ese nombre en la biblioteca.', 'error');
      return;
    }
    const record: GymExercise = {
      id: editing?.id ?? uid('ex'),
      name: cleanName,
      description: description.trim(),
      technique: technique.trim() || undefined,
      tips: tips.trim() || undefined,
      commonMistakes: commonMistakes.trim() || undefined,
      categoryId,
      muscleGroup,
      primaryMuscles: primaryMuscles.trim() || muscleGroup,
      secondaryMuscles: secondaryMuscles.trim(),
      exerciseType,
      equipment: equipment.trim() || 'Peso corporal',
      difficulty,
      media,
      linkedUserIds: linkedUsers.length > 0 ? linkedUsers.map((u) => u.id) : undefined,
      linkedUsers: linkedUsers.length > 0 ? linkedUsers : undefined,
      createdAtISO: editing?.createdAtISO ?? new Date().toISOString().slice(0, 10),
    };
    onUpdate((prev) => ({
      ...prev,
      exercises: editing
        ? prev.exercises.map((ex) => (ex.id === editing.id ? record : ex))
        : [record, ...prev.exercises],
    }));
    onToast(editing ? 'Ejercicio actualizado.' : 'Ejercicio agregado a la biblioteca.');
    setModalOpen(false);
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    onUpdate((prev) => ({
      ...prev,
      exercises: prev.exercises.filter((ex) => ex.id !== deleteTarget.id),
    }));
    onToast(`Ejercicio "${deleteTarget.name}" eliminado.`);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-4">
      <div className="sp-card p-3.5 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--sp-text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar ejercicio, músculo o técnica..."
            className={`${gymInputCls} pl-9`}
          />
        </div>
        <select
          value={filterMuscle}
          onChange={(e) => setFilterMuscle(e.target.value)}
          className={`${gymInputCls} w-auto`}
        >
          <option value="Todos">Todos los músculos</option>
          {GYM_MUSCLE_GROUPS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className={`${gymInputCls} w-auto`}
        >
          <option value="Todos">Todos los tipos</option>
          {GYM_EXERCISE_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select
          value={filterLinkedUser}
          onChange={(e) => setFilterLinkedUser(e.target.value)}
          className={`${gymInputCls} w-auto`}
          title="Filtrar por persona vinculada"
        >
          <option value="all">Todas las personas</option>
          <option value="__linked__">Con vínculo</option>
          <option value="__unlinked__">Sin vincular</option>
          {linkedPeople.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
        <input
          type="text"
          value={filterEquipment}
          onChange={(e) => setFilterEquipment(e.target.value)}
          placeholder="Filtrar equipo..."
          className={`${gymInputCls} w-36`}
        />
        {compareIds.length >= 2 && (
          <button
            type="button"
            onClick={() => setCompareOpen(true)}
            className="px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <GitCompareArrows className="w-3.5 h-3.5" />
            <span>Comparar ({compareIds.length})</span>
          </button>
        )}
        {canManage && (
          <button
            type="button"
            onClick={openCreate}
            className="px-4 py-2 rounded-xl bg-[var(--sp-accent)] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nuevo Ejercicio</span>
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <GymEmptyState
          icon={<Dumbbell className="w-6 h-6" />}
          title="No se encontraron ejercicios"
          description="Modifica los filtros o crea un ejercicio con imágenes, videos o GIF demostrativos."
          actionLabel={canManage ? 'Crear Ejercicio' : undefined}
          onAction={canManage ? openCreate : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((ex) => {
            const cat = state.categories.find((c) => c.id === ex.categoryId);
            return (
              <div key={ex.id} className="sp-card p-4 space-y-3 flex flex-col justify-between">
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="font-display text-sm font-bold truncate">{ex.name}</h4>
                      <p className="text-[11px] text-[var(--sp-text-muted)]">
                        {ex.muscleGroup} · {ex.exerciseType}
                        {cat ? ` · ${cat.name}` : ''}
                      </p>
                    </div>
                    <GymLevelBadge level={ex.difficulty} />
                  </div>
                  <p className="text-xs text-[var(--sp-text-muted)] leading-relaxed">
                    {ex.description || 'Sin descripción técnica.'}
                  </p>
                  {ex.media && ex.media.length > 0 && (
                    <MediaAttachmentGallery attachments={ex.media} compact />
                  )}
                  <div className="space-y-1 text-[11px] pt-1">
                    <p>
                      <span className="font-semibold">Principales:</span>{' '}
                      <span className="text-[var(--sp-text-muted)]">{ex.primaryMuscles}</span>
                    </p>
                    {ex.secondaryMuscles && (
                      <p>
                        <span className="font-semibold">Secundarios:</span>{' '}
                        <span className="text-[var(--sp-text-muted)]">{ex.secondaryMuscles}</span>
                      </p>
                    )}
                    <p>
                      <span className="font-semibold">Equipamiento:</span>{' '}
                      <span className="text-[var(--sp-text-muted)]">{ex.equipment}</span>
                    </p>
                    {Array.isArray(ex.linkedUsers) && ex.linkedUsers.length > 0 && (
                      <p className="inline-flex flex-wrap items-center gap-1 pt-0.5">
                        <Users className="w-3 h-3 text-[var(--sp-accent)] shrink-0" />
                        <span className="font-semibold">Vinculado a:</span>{' '}
                        <span className="text-[var(--sp-text-muted)]">
                          {ex.linkedUsers.map((u) => u.name).join(', ')}
                        </span>
                      </p>
                    )}
                  </div>
                </div>
                <div className="pt-2 border-t border-[var(--sp-border)] flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5">
                    {onOpenTool && (
                      <button
                        type="button"
                        onClick={() => onOpenTool('pacer', ex.name)}
                        className="px-2 py-1 rounded-lg border border-[var(--sp-border)] hover:border-emerald-500 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        title="Abrir Pacer de Tempo y Descanso"
                      >
                        <Timer className="w-3 h-3 text-emerald-500" />
                        <span>Tempo</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleCompare(ex.id)}
                      className={`px-2 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                        compareIds.includes(ex.id)
                          ? 'border-sky-500 bg-sky-500/15 text-sky-500'
                          : 'border-[var(--sp-border)] hover:border-sky-500'
                      }`}
                    >
                      <GitCompareArrows className="w-3 h-3" />
                      <span>{compareIds.includes(ex.id) ? 'En comp.' : 'Comparar'}</span>
                    </button>
                  </div>

                  {canManage && (
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(ex)}
                        className="px-2.5 py-1 rounded-lg border border-[var(--sp-border)] hover:border-[var(--sp-accent)] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Editar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(ex)}
                        className="px-2.5 py-1 rounded-lg border border-rose-500/30 text-rose-500 hover:bg-rose-500/10 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Eliminar</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <GymModalShell
          title={editing ? 'Editar Ejercicio' : 'Nuevo Ejercicio'}
          subtitle="Puedes importar imágenes, videos cortos y GIF demostrativos."
          onClose={() => setModalOpen(false)}
          wide
        >
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={gymLabelCls}>Nombre del ejercicio *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej: Press Militar con Mancuernas"
                  className={gymInputCls}
                />
              </div>
              <div>
                <label className={gymLabelCls}>Categoría</label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className={gymInputCls}
                >
                  {state.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={gymLabelCls}>Grupo muscular</label>
                <select
                  value={muscleGroup}
                  onChange={(e) => setMuscleGroup(e.target.value)}
                  className={gymInputCls}
                >
                  {GYM_MUSCLE_GROUPS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={gymLabelCls}>Tipo de ejercicio</label>
                <select
                  value={exerciseType}
                  onChange={(e) => setExerciseType(e.target.value as GymExerciseType)}
                  className={gymInputCls}
                >
                  {GYM_EXERCISE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={gymLabelCls}>Músculos principales</label>
                <input
                  type="text"
                  value={primaryMuscles}
                  onChange={(e) => setPrimaryMuscles(e.target.value)}
                  placeholder="Ej: Deltoides anterior y medio"
                  className={gymInputCls}
                />
              </div>
              <div>
                <label className={gymLabelCls}>Músculos secundarios</label>
                <input
                  type="text"
                  value={secondaryMuscles}
                  onChange={(e) => setSecondaryMuscles(e.target.value)}
                  placeholder="Ej: Tríceps, Trapecio superior"
                  className={gymInputCls}
                />
              </div>
              <div>
                <label className={gymLabelCls}>Equipamiento necesario</label>
                <input
                  type="text"
                  value={equipment}
                  onChange={(e) => setEquipment(e.target.value)}
                  placeholder="Ej: Mancuernas, Banco con respaldo"
                  className={gymInputCls}
                />
              </div>
              <div>
                <label className={gymLabelCls}>Dificultad</label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as GymLevel)}
                  className={gymInputCls}
                >
                  <option value="Principiante">Principiante</option>
                  <option value="Intermedio">Intermedio</option>
                  <option value="Avanzado">Avanzado</option>
                </select>
              </div>
            </div>

            <div>
              <label className={gymLabelCls}>Descripción general</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Resumen del ejercicio y propósito principal..."
                className={gymInputCls}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={gymLabelCls}>Técnica correcta</label>
                <textarea
                  rows={2}
                  value={technique}
                  onChange={(e) => setTechnique(e.target.value)}
                  placeholder="Paso a paso de la ejecución correcta..."
                  className={gymInputCls}
                />
              </div>
              <div>
                <label className={gymLabelCls}>Consejos y recomendaciones</label>
                <textarea
                  rows={2}
                  value={tips}
                  onChange={(e) => setTips(e.target.value)}
                  placeholder="Claves de respiración, postura, control..."
                  className={gymInputCls}
                />
              </div>
              <div>
                <label className={gymLabelCls}>Errores frecuentes</label>
                <textarea
                  rows={2}
                  value={commonMistakes}
                  onChange={(e) => setCommonMistakes(e.target.value)}
                  placeholder="Qué evitar durante el movimiento..."
                  className={gymInputCls}
                />
              </div>
            </div>

            <ExerciseLinkedUsersPicker
              institutionId={institutionId}
              value={linkedUsers}
              onChange={setLinkedUsers}
              isDark={isDark}
              compact
            />

            <MediaAttachmentUploader
              attachments={media}
              onChange={setMedia}
              label="Importar imágenes, videos o GIF demostrativos"
              isDark={isDark}
            />

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-[var(--sp-border)] text-xs font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[var(--sp-accent)] text-white text-xs font-semibold cursor-pointer"
              >
                {editing ? 'Guardar Cambios' : 'Crear Ejercicio'}
              </button>
            </div>
          </form>
        </GymModalShell>
      )}

      {deleteTarget && (
        <GymConfirmDeleteModal
          title="Eliminar ejercicio"
          description={`¿Deseas eliminar "${deleteTarget.name}" de la biblioteca?`}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
        />
      )}

      {compareIds.length > 0 && !compareOpen && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 rounded-2xl border border-sky-500/50 bg-[var(--sp-surface)] px-4 py-2.5 shadow-2xl">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-500">
            <GitCompareArrows className="w-4 h-4" />
            {compareIds.length}/3 seleccionados
          </span>
          <button
            type="button"
            disabled={compareIds.length < 2}
            onClick={() => setCompareOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
          >
            Comparar ahora
          </button>
          <button
            type="button"
            onClick={() => setCompareIds([])}
            className="p-1 rounded-lg hover:bg-slate-500/15 cursor-pointer"
            title="Limpiar selección"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <ExerciseCompareModal
        isOpen={compareOpen}
        isDark={isDark}
        items={compareIds
          .map((id) => state.exercises.find((e) => e.id === id))
          .filter(Boolean)
          .map((ex): ComparableExercise => {
            const e = ex!;
            const cat = state.categories.find((c) => c.id === e.categoryId);
            return {
              id: e.id,
              name: e.name,
              subtitle: e.exerciseType,
              category: cat?.name,
              muscleGroup: e.muscleGroup,
              primaryMuscles: e.primaryMuscles,
              secondaryMuscles: e.secondaryMuscles,
              equipment: e.equipment,
              difficulty: e.difficulty,
              linkedUserNames: (e.linkedUsers || []).map((u) => u.name),
              description: e.description || e.technique,
            };
          })}
        onClose={() => setCompareOpen(false)}
        onRemoveItem={(id) =>
          setCompareIds((prev) => {
            const next = prev.filter((x) => x !== id);
            if (next.length === 0) setCompareOpen(false);
            return next;
          })
        }
        onOpenPacer={onOpenTool ? (it) => onOpenTool('pacer', it.name) : undefined}
      />
    </div>
  );
};
