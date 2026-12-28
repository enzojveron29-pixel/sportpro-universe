import React, { useMemo, useState } from 'react';
import { FolderKanban, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { GymCategory, GymHubState, uid } from '../../../lib/gymHubStore';
import {
  GymConfirmDeleteModal,
  GymEmptyState,
  GymModalShell,
  gymInputCls,
  gymLabelCls,
} from './GymHubShared';

const COLOR_OPTIONS = ['#C83246', '#E11D48', '#F59E0B', '#10B981', '#06B6D4', '#3B82F6', '#8B5CF6', '#EC4899'];

export const GymHubCategoriesView: React.FC<{
  state: GymHubState;
  canManage: boolean;
  onUpdate: (fn: (prev: GymHubState) => GymHubState) => void;
  onToast: (msg: string, tone?: 'ok' | 'error') => void;
}> = ({ state, canManage, onUpdate, onToast }) => {
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<GymCategory | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<GymCategory | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState(COLOR_OPTIONS[0]);
  const [subList, setSubList] = useState<string[]>([]);
  const [newSub, setNewSub] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return state.categories;
    return state.categories.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.subcategories.some((s) => s.toLowerCase().includes(q))
    );
  }, [state.categories, search]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setColor(COLOR_OPTIONS[0]);
    setSubList([]);
    setNewSub('');
    setModalOpen(true);
  };

  const openEdit = (cat: GymCategory) => {
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description);
    setColor(cat.color);
    setSubList([...cat.subcategories]);
    setNewSub('');
    setModalOpen(true);
  };

  const addSub = () => {
    const clean = newSub.trim();
    if (!clean) return;
    if (subList.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      onToast('Esa subcategoría ya existe.', 'error');
      return;
    }
    setSubList((prev) => [...prev, clean]);
    setNewSub('');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      onToast('El nombre de la categoría es obligatorio.', 'error');
      return;
    }
    const dup = state.categories.some(
      (c) => c.name.toLowerCase() === cleanName.toLowerCase() && c.id !== editing?.id
    );
    if (dup) {
      onToast('Ya existe una categoría con ese nombre.', 'error');
      return;
    }
    const record: GymCategory = {
      id: editing?.id ?? uid('cat'),
      name: cleanName,
      description: description.trim(),
      color,
      subcategories: subList,
    };
    onUpdate((prev) => ({
      ...prev,
      categories: editing
        ? prev.categories.map((c) => (c.id === editing.id ? record : c))
        : [...prev.categories, record],
    }));
    onToast(editing ? 'Categoría actualizada.' : 'Categoría creada.');
    setModalOpen(false);
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    onUpdate((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== deleteTarget.id),
    }));
    onToast(`Categoría "${deleteTarget.name}" eliminada.`);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-4">
      <div className="sp-card p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--sp-text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar categorías o subcategorías..."
            className={`${gymInputCls} pl-9`}
          />
        </div>
        {canManage && (
          <button
            type="button"
            onClick={openCreate}
            className="px-4 py-2 rounded-xl bg-[var(--sp-accent)] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nueva Categoría</span>
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <GymEmptyState
          icon={<FolderKanban className="w-6 h-6" />}
          title="No hay categorías coincidentes"
          description="Ajusta el filtro de búsqueda o crea una nueva categoría para organizar ejercicios, rutinas y planes."
          actionLabel={canManage ? 'Crear Categoría' : undefined}
          onAction={canManage ? openCreate : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((cat) => {
            const exCount = state.exercises.filter((e) => e.categoryId === cat.id).length;
            const rutCount = state.routines.filter((r) => r.categoryId === cat.id).length;
            const planCount = state.plans.filter((p) => p.categoryId === cat.id).length;
            return (
              <div key={cat.id} className="sp-card p-4 space-y-3 flex flex-col justify-between">
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      <h4 className="font-display text-sm font-bold truncate">{cat.name}</h4>
                    </div>
                    {canManage && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEdit(cat)}
                          className="p-1.5 rounded-lg hover:bg-slate-500/15 cursor-pointer"
                          title="Editar"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(cat)}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                          title="Eliminar"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-[var(--sp-text-muted)] leading-relaxed">
                    {cat.description || 'Sin descripción.'}
                  </p>
                  {cat.subcategories.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {cat.subcategories.map((sub) => (
                        <span
                          key={sub}
                          className="px-2 py-0.5 rounded-md border border-[var(--sp-border)] text-[10px] font-medium"
                        >
                          {sub}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-[var(--sp-border)] flex items-center justify-between text-[11px] font-mono text-[var(--sp-text-muted)]">
                  <span>{exCount} ejerc.</span>
                  <span>{rutCount} rutinas</span>
                  <span>{planCount} planes</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <GymModalShell
          title={editing ? 'Editar Categoría' : 'Nueva Categoría'}
          subtitle="Organiza entrenamientos por tipo y subcategorías."
          onClose={() => setModalOpen(false)}
        >
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={gymLabelCls}>Nombre *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej: Movilidad & Flexibilidad"
                  className={gymInputCls}
                />
              </div>
              <div>
                <label className={gymLabelCls}>Color identificador</label>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {COLOR_OPTIONS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setColor(hex)}
                      className={`w-7 h-7 rounded-lg cursor-pointer ${
                        color === hex ? 'ring-2 ring-white scale-110' : 'opacity-80'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className={gymLabelCls}>Descripción</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe el objetivo de esta categoría..."
                className={gymInputCls}
              />
            </div>

            <div className="space-y-2">
              <label className={gymLabelCls}>Subcategorías</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newSub}
                  onChange={(e) => setNewSub(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addSub();
                    }
                  }}
                  placeholder="Ej: Powerlifting, Full Body..."
                  className={gymInputCls}
                />
                <button
                  type="button"
                  onClick={addSub}
                  className="px-3 py-2 rounded-xl border border-[var(--sp-border)] text-xs font-semibold hover:border-[var(--sp-accent)] cursor-pointer whitespace-nowrap"
                >
                  Agregar
                </button>
              </div>
              {subList.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {subList.map((sub) => (
                    <span
                      key={sub}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--sp-border)] text-xs"
                    >
                      <span>{sub}</span>
                      <button
                        type="button"
                        onClick={() => setSubList((prev) => prev.filter((item) => item !== sub))}
                        className="text-rose-500 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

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
                {editing ? 'Guardar Cambios' : 'Crear Categoría'}
              </button>
            </div>
          </form>
        </GymModalShell>
      )}

      {deleteTarget && (
        <GymConfirmDeleteModal
          title="Eliminar categoría"
          description={`¿Seguro que deseas eliminar la categoría "${deleteTarget.name}"? Los ejercicios y rutinas vinculados conservarán sus datos.`}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
};
