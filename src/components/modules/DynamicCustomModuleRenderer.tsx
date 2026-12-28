import React, { useEffect, useMemo, useState } from 'react';
import { BulkImportButton } from '../bulkImport/BulkImportButton';
import {
  CalendarClock,
  CheckCircle2,
  Columns3,
  Download,
  Edit3,
  ExternalLink,
  Filter,
  Layers,
  LayoutGrid,
  Lock,
  Plus,
  Search,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import { useSportPro } from '../../context/SportProContext';
import { useUltraEditor } from '../../context/UltraEditorContext';
import { SYSTEM_AREAS } from '../../data/catalog';
import { UltraCustomModuleField, UltraCustomModule } from '../../types/ultraEditor';

interface Props {
  moduleId: string;
}

type DynamicViewMode = 'table' | 'cards' | 'kanban' | 'timeline';

function pickDefaultView(mod: UltraCustomModule): DynamicViewMode {
  const modes: DynamicViewMode[] = ['table', 'cards', 'kanban', 'timeline'];
  const hasSelect = mod.fields.some((f) => f.type === 'select');
  const hasDate = mod.fields.some((f) => f.type === 'date');
  if (hasDate) return 'timeline';
  if (hasSelect && mod.categories.length >= 2) return 'kanban';
  let hash = 0;
  for (let i = 0; i < mod.id.length; i++) {
    hash = (hash * 31 + mod.id.charCodeAt(i)) >>> 0;
  }
  return modes[hash % modes.length];
}

export const DynamicCustomModuleRenderer: React.FC<Props> = ({ moduleId }) => {
  const { activeInstitution, effectiveRole, canEditContent, theme, navigateTo, logAudit } = useSportPro();
  const {
    liveBundle,
    customRecords,
    createCustomRecord,
    updateCustomRecord,
    deleteCustomRecord,
    executeUltraButton,
    triggerAutomationEvent,
    sendQuickToast,
  } = useUltraEditor();

  const isDark = theme === 'dark';

  const mod: UltraCustomModule | undefined = useMemo(
    () => liveBundle.customModules.find((m) => m.id === moduleId),
    [liveBundle.customModules, moduleId]
  );

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<string>('Todas');
  const [statusFilter, setStatusFilter] = useState<string>('Todos');
  const [viewMode, setViewMode] = useState<DynamicViewMode>(() => (mod ? pickDefaultView(mod) : 'table'));
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formCategory, setFormCategory] = useState<string>('General');
  const [formSubcategory, setFormSubcategory] = useState<string>('');
  const [formValues, setFormValues] = useState<Record<string, string | number | boolean>>({});

  useEffect(() => {
    if (mod) {
      setViewMode(pickDefaultView(mod));
      setSelectedRecordId(null);
    }
  }, [mod]);

  if (!mod) {
    return (
      <div className={`rounded-2xl border p-8 text-center space-y-3 max-w-xl mx-auto mt-10 ${isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
        <Layers className="w-8 h-8 text-rose-500 mx-auto" />
        <h2 className="font-display text-lg font-bold">Módulo Dinámico No Encontrado</h2>
        <p className="text-xs text-slate-400">
          El módulo solicitado ({moduleId}) aún no existe o fue retirado desde Centro de Control Ultra.
        </p>
        <button
          type="button"
          onClick={() => navigateTo('dashboard')}
          className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
        >
          Volver al Panel Principal
        </button>
      </div>
    );
  }

  const instAllowed = mod.institutionIds.includes('*') || mod.institutionIds.includes(activeInstitution.id);
  const roleAllowed = effectiveRole === 'Superadmin' || mod.allowedRoles.includes(effectiveRole);
  const isAccessible = (mod.published || effectiveRole === 'Superadmin') && instAllowed && roleAllowed;

  if (!isAccessible) {
    return (
      <div className={`rounded-2xl border p-8 text-center space-y-3 max-w-xl mx-auto mt-10 ${isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
        <Lock className="w-8 h-8 text-amber-500 mx-auto" />
        <h2 className="font-display text-lg font-bold">Acceso Restringido — {mod.name}</h2>
        <p className="text-xs text-slate-400">
          Este módulo dinámico está inactivo o reservado para otros roles / instituciones según la gobernanza vigente.
        </p>
        <button
          type="button"
          onClick={() => navigateTo('dashboard')}
          className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
        >
          Regresar a Inicio
        </button>
      </div>
    );
  }

  const area = SYSTEM_AREAS.find((a) => a.id === mod.areaId);
  const tableFields = mod.fields.filter((f) => f.showInTable);
  const effectiveTableFields: UltraCustomModuleField[] =
    tableFields.length > 0 ? tableFields : mod.fields.slice(0, 5);
  const accent = mod.primaryColor || '#e11d48';

  const moduleRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customRecords.filter((r) => {
      if (r.moduleId !== mod.id || r.institutionId !== activeInstitution.id) return false;
      if (catFilter !== 'Todas' && r.category !== catFilter) return false;
      if (statusFilter !== 'Todos') {
        const recState = String(r.data.estado ?? r.data.status ?? '').toLowerCase();
        if (recState && recState !== statusFilter.toLowerCase()) return false;
      }
      if (!q) return true;
      return (
        r.category.toLowerCase().includes(q) ||
        (r.subcategory ?? '').toLowerCase().includes(q) ||
        Object.values(r.data).some((v) => String(v).toLowerCase().includes(q))
      );
    });
  }, [customRecords, mod.id, activeInstitution.id, catFilter, statusFilter, search]);

  const inspectedRecord = moduleRecords.find((r) => r.id === selectedRecordId) || null;

  const openNewModal = () => {
    if (!canEditContent) return;
    setEditingId(null);
    setFormCategory(mod.categories[0] || 'General');
    setFormSubcategory(mod.subcategories[0] || '');
    const initData: Record<string, string | number | boolean> = {};
    mod.fields.forEach((f) => {
      if (f.type === 'boolean') initData[f.key] = false;
      else if (f.type === 'number') initData[f.key] = 0;
      else if (f.type === 'select') initData[f.key] = f.options?.[0] ?? '';
      else initData[f.key] = '';
    });
    setFormValues(initData);
    setModalOpen(true);
  };

  const openEditModal = (recId: string) => {
    if (!canEditContent) return;
    const target = customRecords.find((r) => r.id === recId);
    if (!target) return;
    setEditingId(recId);
    setFormCategory(target.category);
    setFormSubcategory(target.subcategory ?? '');
    setFormValues({ ...target.data });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditContent) return;
    if (editingId) {
      await updateCustomRecord(editingId, formValues);
      logAudit('Registro Módulo Dinámico Actualizado', mod.id, `${mod.name} (${editingId})`);
      sendQuickToast('Registro actualizado correctamente.');
    } else {
      await createCustomRecord({
        moduleId: mod.id,
        category: formCategory,
        subcategory: formSubcategory || undefined,
        data: formValues,
      });
      logAudit('Registro Módulo Dinámico Creado', mod.id, `${mod.name} (${formCategory})`);
      triggerAutomationEvent('member_registered', {
        label: `${mod.name} · ${formCategory}`,
        institutionId: activeInstitution.id,
      });
      sendQuickToast(`Nuevo registro guardado en ${mod.name}.`);
    }
    setModalOpen(false);
  };

  const handleExportCsv = () => {
    const headers = ['ID', 'Categoría', 'Subcategoría', ...mod.fields.map((f) => f.label), 'Creado'];
    const rows = moduleRecords.map((r) => [
      r.id,
      r.category,
      r.subcategory ?? '',
      ...mod.fields.map((f) => String(r.data[f.key] ?? '').replace(/,/g, ' ')),
      r.createdAtISO.slice(0, 10),
    ]);
    const csv = [headers, ...rows].map((row) => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${mod.slug || mod.id}_${activeInstitution.code}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const moduleButtons = [
    ...mod.actionButtons,
    ...liveBundle.buttons.filter(
      (b) =>
        b.visible &&
        (b.position === 'custom_module' || b.position === 'card') &&
        (b.institutionIds.includes('*') || b.institutionIds.includes(activeInstitution.id)) &&
        (effectiveRole === 'Superadmin' || b.allowedRoles.includes(effectiveRole))
    ),
  ];

  const cardCls = isDark ? 'bg-slate-900/90 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900 shadow-sm';
  const subCls = isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputCls = isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900';

  const kanbanColumns = useMemo(() => {
    const cats = new Set<string>(mod.categories.length > 0 ? mod.categories : ['General']);
    moduleRecords.forEach((r) => cats.add(r.category || 'General'));
    return Array.from(cats);
  }, [mod.categories, moduleRecords]);

  return (
    <div className="space-y-4">
      {/* Bespoke Accent Workspace Header (Distinct per custom module color & layout) */}
      <div
        className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}
        style={{ borderTopWidth: '4px', borderTopColor: accent }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
              style={{ backgroundColor: accent }}
            >
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-lg font-bold">{mod.name}</h2>
                {!mod.published && (
                  <span className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 font-mono text-[10px] font-bold">
                    BORRADOR
                  </span>
                )}
              </div>
              <p className={`text-xs ${mutedCls}`}>
                {activeInstitution.name} · {area?.name ?? 'Módulo Dinámico'} · {mod.description}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Multi-layout Switcher */}
            <div className={`inline-flex rounded-xl border p-0.5 ${subCls}`}>
              {([
                { id: 'table', icon: Table2, label: 'Tabla' },
                { id: 'cards', icon: LayoutGrid, label: 'Tarjetas' },
                { id: 'kanban', icon: Columns3, label: 'Kanban' },
                { id: 'timeline', icon: CalendarClock, label: 'Cronología' },
              ] as const).map((vm) => {
                const Icon = vm.icon;
                const active = viewMode === vm.id;
                return (
                  <button
                    key={vm.id}
                    type="button"
                    onClick={() => setViewMode(vm.id)}
                    title={vm.label}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                      active ? 'text-white' : mutedCls
                    }`}
                    style={active ? { backgroundColor: accent } : undefined}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{vm.label}</span>
                  </button>
                );
              })}
            </div>

            {effectiveRole === 'Superadmin' && (
              <button
                type="button"
                onClick={() => navigateTo('superadmin_ultra')}
                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-50'
                }`}
              >
                Ultra 3.0
              </button>
            )}
            <button
              type="button"
              onClick={handleExportCsv}
              className={`px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-50'
              }`}
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
            <BulkImportButton
              moduleId="registros_operacionales"
              operationalSubmoduleId={moduleId}
              variant="light"
            />
            {canEditContent && (
              <button
                type="button"
                onClick={openNewModal}
                style={{ backgroundColor: accent }}
                className="px-3.5 py-1.5 rounded-xl text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 hover:brightness-110"
              >
                <Plus className="w-4 h-4" /> Nuevo Registro
              </button>
            )}
          </div>
        </div>

        {/* Search + Dynamic Filters */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1 text-xs">
          <div className="relative flex-1 min-w-[200px]">
            <Search className={`w-3.5 h-3.5 absolute left-3 top-2.5 ${mutedCls}`} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Buscar en ${mod.name}...`}
              className={`w-full pl-9 pr-3 py-1.5 rounded-xl border focus:outline-none ${inputCls}`}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Filter className={`w-3.5 h-3.5 ${mutedCls}`} />
            <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className={`px-2.5 py-1.5 rounded-xl border ${inputCls}`}>
              <option value="Todas">Todas las categorías</option>
              {mod.categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            {mod.filters.length > 0 && (
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={`px-2.5 py-1.5 rounded-xl border ${inputCls}`}>
                <option value="Todos">Todos los filtros</option>
                {mod.filters.map((flt) => (
                  <option key={flt} value={flt}>{flt}</option>
                ))}
              </select>
            )}
            <span className={`font-mono text-[11px] tabular-nums ${mutedCls}`}>{moduleRecords.length} reg.</span>
          </div>
        </div>
      </div>

      {mod.coverImageUrl && (
        <div className="rounded-2xl overflow-hidden border border-slate-200/80 dark:border-white/[0.08] h-32 relative">
          <img src={mod.coverImageUrl} alt={mod.name} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent flex items-end p-4">
            <p className="text-xs font-medium text-white">{mod.description}</p>
          </div>
        </div>
      )}

      {moduleButtons.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {moduleButtons.map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => {
                const res = executeUltraButton(btn);
                if (!res.ok) sendQuickToast(res.message);
              }}
              style={{ backgroundColor: btn.color || accent }}
              className="px-3.5 py-2 rounded-xl text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-xs whitespace-nowrap shrink-0 hover:brightness-110 transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{btn.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Main Content Area + Optional Side Inspector */}
      <div className={`grid grid-cols-1 ${inspectedRecord ? 'lg:grid-cols-12' : ''} gap-4`}>
        <div className={inspectedRecord ? 'lg:col-span-8' : 'w-full'}>
          {moduleRecords.length === 0 ? (
            <div className={`rounded-2xl border py-14 px-6 text-center space-y-2.5 ${cardCls}`}>
              <CheckCircle2 className="w-8 h-8 mx-auto opacity-75" style={{ color: accent }} />
              <p className="text-sm font-semibold">Sin registros cargados en {mod.name}</p>
              <p className={`text-xs max-w-md mx-auto ${mutedCls}`}>
                Usa &ldquo;Nuevo Registro&rdquo; para comenzar a cargar datos con la estructura personalizada de este módulo.
              </p>
            </div>
          ) : viewMode === 'table' ? (
            <div className={`rounded-2xl border overflow-hidden ${cardCls}`}>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className={`border-b ${isDark ? 'border-slate-800 bg-slate-950/50' : 'border-slate-200 bg-slate-50'} ${mutedCls}`}>
                      <th className="py-3 px-4 font-semibold">Categoría</th>
                      {effectiveTableFields.map((fld) => (
                        <th key={fld.id} className="py-3 px-4 font-semibold whitespace-nowrap">{fld.label}</th>
                      ))}
                      <th className="py-3 px-4 font-semibold text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-200'}`}>
                    {moduleRecords.map((rec) => (
                      <tr
                        key={rec.id}
                        onClick={() => setSelectedRecordId(rec.id)}
                        className={`cursor-pointer transition-colors ${
                          selectedRecordId === rec.id
                            ? isDark
                              ? 'bg-slate-800/70'
                              : 'bg-slate-100'
                            : isDark
                            ? 'hover:bg-slate-800/40'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-3 px-4">
                          <span className="font-semibold">{rec.category}</span>
                          {rec.subcategory && <span className={`block text-[10px] ${mutedCls}`}>{rec.subcategory}</span>}
                        </td>
                        {effectiveTableFields.map((fld) => {
                          const val = rec.data[fld.key];
                          return (
                            <td key={fld.id} className="py-3 px-4 max-w-[200px] truncate">
                              {typeof val === 'boolean' ? (val ? 'Sí' : 'No') : String(val ?? '—')}
                            </td>
                          );
                        })}
                        <td className="py-3 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          {canEditContent ? (
                            <>
                              <button type="button" onClick={() => openEditModal(rec.id)} className="p-1.5 text-sky-500 hover:bg-sky-500/10 rounded cursor-pointer" title="Editar">
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  void deleteCustomRecord(rec.id);
                                  sendQuickToast('Registro eliminado.');
                                }}
                                className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded cursor-pointer"
                                title="Eliminar"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : (
                            <span className={mutedCls}>Solo lectura</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : viewMode === 'cards' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
              {moduleRecords.map((rec) => {
                const firstFld = effectiveTableFields[0];
                const titleVal = firstFld ? String(rec.data[firstFld.key] ?? rec.category) : rec.category;
                return (
                  <div
                    key={rec.id}
                    onClick={() => setSelectedRecordId(rec.id)}
                    className={`rounded-2xl border p-4 space-y-2.5 text-xs cursor-pointer transition ${cardCls} ${
                      selectedRecordId === rec.id ? 'ring-2' : ''
                    }`}
                    style={selectedRecordId === rec.id ? ({ '--tw-ring-color': accent } as React.CSSProperties) : undefined}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-bold uppercase" style={{ color: accent }}>
                        {rec.category}
                      </span>
                      <span className={`font-mono text-[10px] ${mutedCls}`}>{rec.createdAtISO.slice(0, 10)}</span>
                    </div>
                    <h4 className="font-display text-sm font-bold truncate">{titleVal}</h4>
                    <div className="space-y-1">
                      {effectiveTableFields.slice(1, 4).map((fld) => (
                        <div key={fld.id} className="flex justify-between gap-2">
                          <span className={mutedCls}>{fld.label}:</span>
                          <span className="font-semibold truncate">{String(rec.data[fld.key] ?? '—')}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : viewMode === 'kanban' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {kanbanColumns.map((col) => {
                const colItems = moduleRecords.filter((r) => (r.category || 'General') === col);
                return (
                  <div key={col} className={`rounded-2xl border p-3.5 space-y-2.5 ${cardCls}`}>
                    <div className="flex items-center justify-between">
                      <h4 className="font-display text-xs font-bold uppercase tracking-wider">{col}</h4>
                      <span className="font-mono text-[11px] font-bold" style={{ color: accent }}>{colItems.length}</span>
                    </div>
                    <div className="space-y-2">
                      {colItems.map((rec) => {
                        const firstFld = effectiveTableFields[0];
                        return (
                          <button
                            key={rec.id}
                            type="button"
                            onClick={() => setSelectedRecordId(rec.id)}
                            className={`w-full text-left rounded-xl border p-3 text-xs space-y-1 cursor-pointer ${subCls}`}
                          >
                            <p className="font-bold truncate">{firstFld ? String(rec.data[firstFld.key] ?? rec.id) : rec.id}</p>
                            {effectiveTableFields.slice(1, 3).map((fld) => (
                              <p key={fld.id} className={`text-[11px] truncate ${mutedCls}`}>
                                {fld.label}: {String(rec.data[fld.key] ?? '—')}
                              </p>
                            ))}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className={`rounded-2xl border p-4 space-y-2.5 ${cardCls}`}>
              {moduleRecords.map((rec) => {
                const firstFld = effectiveTableFields[0];
                return (
                  <div
                    key={rec.id}
                    onClick={() => setSelectedRecordId(rec.id)}
                    className={`rounded-xl border border-l-4 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs cursor-pointer ${subCls}`}
                    style={{ borderLeftColor: accent }}
                  >
                    <div className="min-w-0">
                      <p className={`font-mono text-[10px] ${mutedCls}`}>{rec.createdAtISO.slice(0, 10)} · {rec.category}</p>
                      <p className="font-bold text-sm truncate">{firstFld ? String(rec.data[firstFld.key] ?? rec.category) : rec.category}</p>
                    </div>
                    {canEditContent && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button type="button" onClick={(e) => { e.stopPropagation(); openEditModal(rec.id); }} className="p-1.5 text-sky-500 cursor-pointer">
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={(e) => { e.stopPropagation(); void deleteCustomRecord(rec.id); }} className="p-1.5 text-rose-500 cursor-pointer">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Master-Detail Side Inspector */}
        {inspectedRecord && (
          <div className={`lg:col-span-4 rounded-2xl border p-5 space-y-4 text-xs self-start ${cardCls}`}>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-bold uppercase" style={{ color: accent }}>
                Inspector de Registro
              </span>
              <button type="button" onClick={() => setSelectedRecordId(null)} className={`p-1 rounded cursor-pointer ${mutedCls}`}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <p className={`text-[11px] ${mutedCls}`}>Categoría</p>
              <p className="font-display text-base font-bold">{inspectedRecord.category}</p>
              {inspectedRecord.subcategory && <p className={mutedCls}>{inspectedRecord.subcategory}</p>}
            </div>
            <div className={`rounded-xl border p-3 space-y-2 ${subCls}`}>
              {mod.fields.map((fld) => (
                <div key={fld.id} className="flex justify-between gap-2">
                  <span className={mutedCls}>{fld.label}</span>
                  <span className="font-semibold text-right">
                    {typeof inspectedRecord.data[fld.key] === 'boolean'
                      ? inspectedRecord.data[fld.key]
                        ? 'Sí'
                        : 'No'
                      : String(inspectedRecord.data[fld.key] ?? '—')}
                  </span>
                </div>
              ))}
            </div>
            {canEditContent && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => openEditModal(inspectedRecord.id)}
                  className="flex-1 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold cursor-pointer"
                >
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void deleteCustomRecord(inspectedRecord.id);
                    setSelectedRecordId(null);
                    sendQuickToast('Registro eliminado.');
                  }}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
                >
                  Eliminar
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Create / Edit Record Modal */}
      {canEditContent && modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`w-full max-w-lg rounded-2xl border p-5 space-y-4 shadow-2xl max-h-[88vh] overflow-y-auto ${
              isDark ? 'bg-[#121722] border-white/[0.1] text-white' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base">
                {editingId ? `Editar Registro — ${mod.name}` : `Nuevo Registro — ${mod.name}`}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 cursor-pointer text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Categoría</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                  >
                    {(mod.categories.length > 0 ? mod.categories : ['General']).map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                {mod.subcategories.length > 0 && (
                  <div>
                    <label className="block font-medium mb-1">Subcategoría</label>
                    <select
                      value={formSubcategory}
                      onChange={(e) => setFormSubcategory(e.target.value)}
                      className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                    >
                      {mod.subcategories.map((sc) => (
                        <option key={sc} value={sc}>{sc}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {mod.fields.map((f) => (
                <div key={f.id}>
                  <label className="block font-medium mb-1">
                    {f.label} {f.required && <span className="text-rose-500">*</span>}
                  </label>
                  {f.type === 'textarea' ? (
                    <textarea
                      required={f.required}
                      rows={3}
                      value={String(formValues[f.key] ?? '')}
                      onChange={(e) => setFormValues((p) => ({ ...p, [f.key]: e.target.value }))}
                      placeholder={f.placeholder}
                      className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                    />
                  ) : f.type === 'select' ? (
                    <select
                      required={f.required}
                      value={String(formValues[f.key] ?? '')}
                      onChange={(e) => setFormValues((p) => ({ ...p, [f.key]: e.target.value }))}
                      className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                    >
                      {(f.options ?? ['Activo', 'Pendiente']).map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  ) : f.type === 'boolean' ? (
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(formValues[f.key])}
                        onChange={(e) => setFormValues((p) => ({ ...p, [f.key]: e.target.checked }))}
                      />
                      <span>Activado / Confirmado</span>
                    </label>
                  ) : (
                    <input
                      type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : f.type === 'url' ? 'url' : f.type === 'phone' ? 'tel' : f.type === 'email' ? 'email' : 'text'}
                      required={f.required}
                      value={String(formValues[f.key] ?? '')}
                      onChange={(e) =>
                        setFormValues((p) => ({
                          ...p,
                          [f.key]: f.type === 'number' ? Number(e.target.value) : e.target.value,
                        }))
                      }
                      placeholder={f.placeholder}
                      className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
                    />
                  )}
                </div>
              ))}

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className={`px-4 py-2 rounded-xl border cursor-pointer ${isDark ? 'border-slate-700' : 'border-slate-300'}`}>
                  Cancelar
                </button>
                <button type="submit" style={{ backgroundColor: accent }} className="px-4 py-2 rounded-xl text-white font-semibold cursor-pointer">
                  {editingId ? 'Guardar Cambios' : 'Crear Registro'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
