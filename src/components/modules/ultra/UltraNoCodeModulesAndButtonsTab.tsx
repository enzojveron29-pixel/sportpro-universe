import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Layers,
  MousePointerClick,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { ALL_ROLES, SYSTEM_AREAS, SYSTEM_MODULES } from '../../../data/catalog';
import { useSportPro } from '../../../context/SportProContext';
import { useUltraEditor } from '../../../context/UltraEditorContext';
import { SECTOR_ULTRA_TEMPLATES, validateButtonBeforeSave } from '../../../lib/ultraEditorEngine';
import {
  UltraButtonActionType,
  UltraButtonConfig,
  UltraCustomModuleField,
  UltraFieldType,
  UltraCustomModule,
} from '../../../types/ultraEditor';
import { SportProRole } from '../../../types/sportpro';

const ACTION_TYPES: Array<{ id: UltraButtonActionType; label: string }> = [
  { id: 'navigate', label: 'Navegar a Pantalla' },
  { id: 'open_module', label: 'Abrir un Módulo' },
  { id: 'external_url', label: 'Abrir Página Externa (HTTPS)' },
  { id: 'whatsapp', label: 'Abrir WhatsApp' },
  { id: 'phone_call', label: 'Realizar Llamada Telefónica' },
  { id: 'google_maps', label: 'Abrir Google Maps' },
  { id: 'open_document', label: 'Abrir Documento' },
  { id: 'download_file', label: 'Descargar Archivo' },
  { id: 'show_form', label: 'Mostrar Formulario Dinámico' },
  { id: 'internal_action', label: 'Ejecutar Acción Interna Autorizada' },
];

export const UltraNoCodeModulesAndButtonsTab: React.FC = () => {
  const { institutions, activeInstitution, navigateTo, theme } = useSportPro();
  const { draftBundle, updateDraft, executeUltraButton, sendQuickToast } = useUltraEditor();
  const isDark = theme === 'dark';

  const [selectedModId, setSelectedModId] = useState<string>(draftBundle.customModules[0]?.id ?? '');
  const [newModName, setNewModName] = useState('');
  const [newModArea, setNewModArea] = useState('area_competicion');

  // New Field builder inside selected custom module
  const [fieldLabel, setFieldLabel] = useState('');
  const [fieldType, setFieldType] = useState<UltraFieldType>('text');
  const [fieldOptions, setFieldOptions] = useState('');

  // Button Editor state
  const [selectedBtnId, setSelectedBtnId] = useState<string>(draftBundle.buttons[0]?.id ?? '');
  const [newBtnLabel, setNewBtnLabel] = useState('');
  const [btnError, setBtnError] = useState<string | null>(null);

  const selectedMod = draftBundle.customModules.find((m) => m.id === selectedModId) ?? draftBundle.customModules[0];
  const selectedBtn = draftBundle.buttons.find((b) => b.id === selectedBtnId) ?? draftBundle.buttons[0];

  const createCustomModule = (preset?: 'tournament') => {
    const id = `dynamic_custom_${Date.now()}`;
    const mod: UltraCustomModule =
      preset === 'tournament'
        ? {
            id,
            slug: 'torneos-deportivos-ultra',
            name: 'Torneos Deportivos (Ultra)',
            shortName: 'Torneos Ultra',
            description: 'Gestión de equipos, fechas, resultados, posiciones y estadísticas de torneo.',
            iconName: 'Trophy',
            primaryColor: '#C83246',
            areaId: 'area_competicion',
            categories: ['Apertura 2026', 'Clausura 2026', 'Copa Liga'],
            subcategories: ['Primera', 'Reserva', 'Juveniles'],
            filters: ['En Juego', 'Programado', 'Finalizado'],
            fields: [
              { id: 'tf_1', key: 'equipo_local', label: 'Equipo Local', type: 'text', required: true, showInTable: true },
              { id: 'tf_2', key: 'equipo_visitante', label: 'Equipo Visitante', type: 'text', required: true, showInTable: true },
              { id: 'tf_3', key: 'fecha', label: 'Fecha Partido', type: 'date', required: true, showInTable: true },
              { id: 'tf_4', key: 'resultado', label: 'Resultado / Marcador', type: 'text', required: false, showInTable: true },
              { id: 'tf_5', key: 'puntos_tabla', label: 'Puntos / Posición', type: 'number', required: false, showInTable: true },
              { id: 'tf_6', key: 'estado', label: 'Estado', type: 'select', required: true, options: ['Programado', 'En Juego', 'Finalizado'], showInTable: true },
            ],
            actionButtons: [],
            allowedRoles: ALL_ROLES,
            institutionIds: ['*'],
            published: true,
            createdAtISO: new Date().toISOString(),
            updatedAtISO: new Date().toISOString(),
          }
        : {
            id,
            slug: (newModName || 'modulo').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
            name: newModName.trim() || 'Nuevo Módulo Dinámico',
            shortName: (newModName.trim() || 'Módulo').slice(0, 16),
            description: 'Módulo personalizado creado sin programar desde Centro de Control Ultra.',
            iconName: 'Layers',
            primaryColor: '#3B7DDD',
            areaId: newModArea,
            categories: ['General', 'Prioritario'],
            subcategories: ['Operativo'],
            filters: ['Activo', 'Cerrado'],
            fields: [
              { id: `f_${Date.now()}_1`, key: 'titulo', label: 'Título / Nombre', type: 'text', required: true, showInTable: true },
              { id: `f_${Date.now()}_2`, key: 'fecha', label: 'Fecha', type: 'date', required: true, showInTable: true },
              { id: `f_${Date.now()}_3`, key: 'estado', label: 'Estado', type: 'select', required: true, options: ['Activo', 'Cerrado'], showInTable: true },
            ],
            actionButtons: [],
            allowedRoles: ['Superadmin', 'Presidente', 'Administrador', 'Dueño de Gimnasio', 'Profesor', 'Entrenador'],
            institutionIds: ['*'],
            published: true,
            createdAtISO: new Date().toISOString(),
            updatedAtISO: new Date().toISOString(),
          };

    updateDraft((prev) => ({ ...prev, customModules: [mod, ...prev.customModules] }));
    setSelectedModId(mod.id);
    setNewModName('');
    sendQuickToast(`Módulo "${mod.name}" creado en borrador.`);
  };

  const patchMod = (patch: Partial<UltraCustomModule>) => {
    if (!selectedMod) return;
    updateDraft((prev) => ({
      ...prev,
      customModules: prev.customModules.map((m) =>
        m.id === selectedMod.id ? { ...m, ...patch, updatedAtISO: new Date().toISOString() } : m
      ),
    }));
  };

  const addFieldToMod = () => {
    if (!selectedMod || !fieldLabel.trim()) return;
    const key = fieldLabel
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_');
    const fld: UltraCustomModuleField = {
      id: `cf_${Date.now()}`,
      key,
      label: fieldLabel.trim(),
      type: fieldType,
      required: false,
      showInTable: true,
      ...(fieldType === 'select'
        ? {
            options: fieldOptions
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
          }
        : {}),
    };
    patchMod({ fields: [...selectedMod.fields, fld] });
    setFieldLabel('');
    setFieldOptions('');
  };

  const patchButton = (patch: Partial<UltraButtonConfig>) => {
    if (!selectedBtn) return;
    const candidate: UltraButtonConfig = { ...selectedBtn, ...patch };
    const errs = validateButtonBeforeSave(candidate);
    setBtnError(errs.length > 0 ? errs.join(' · ') : null);
    updateDraft((prev) => ({
      ...prev,
      buttons: prev.buttons.map((b) => (b.id === selectedBtn.id ? candidate : b)),
    }));
  };

  const createNewButton = () => {
    const id = `ubtn_${Date.now()}`;
    const btn: UltraButtonConfig = {
      id,
      name: `btn_${Date.now().toString().slice(-4)}`,
      label: newBtnLabel.trim() || 'Acción Rápida',
      iconName: 'ExternalLink',
      color: '#2E8B6D',
      size: 'md',
      position: 'quick_bar',
      order: draftBundle.buttons.length + 1,
      visible: true,
      actionType: 'navigate',
      targetValue: 'dashboard',
      allowedRoles: ALL_ROLES,
      institutionIds: ['*'],
    };
    updateDraft((prev) => ({ ...prev, buttons: [...prev.buttons, btn] }));
    setSelectedBtnId(id);
    setNewBtnLabel('');
    sendQuickToast('Botón creado en borrador.');
  };

  const applySectorTemplate = (tplId: string) => {
    const tpl = SECTOR_ULTRA_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    updateDraft((prev) => ({
      ...prev,
      institutionVisualOverrides: {
        ...prev.institutionVisualOverrides,
        [activeInstitution.id]: {
          ...(prev.institutionVisualOverrides[activeInstitution.id] ?? {}),
          ...tpl.visualPreset,
        },
      },
      globalVisual: { ...prev.globalVisual, ...tpl.visualPreset },
    }));
    sendQuickToast(`Plantilla "${tpl.name}" aplicada al borrador.`);
  };

  const cardBg = isDark ? 'bg-[#0E131D] border-white/[0.08]' : 'bg-white border-slate-200/90 shadow-xs';
  const inputCls = isDark
    ? 'bg-[#090C12] border-white/[0.1] text-white'
    : 'bg-slate-50 border-slate-200 text-slate-900';

  return (
    <div className="space-y-5 text-xs">
      {/* NO-CODE MODULE CONSTRUCTOR */}
      <div className={`rounded-2xl border p-4 space-y-4 ${cardBg}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-base flex items-center gap-2">
              <Layers className="w-4 h-4 text-rose-500" />
              <span>Constructor de Módulos No-Code desde Cero</span>
            </h2>
            <p className="text-slate-400">
              Crea módulos con formularios, tablas, filtros, categorías, roles e instituciones sin programar. Sus datos se guardan en Firestore y memoria local segura.
            </p>
          </div>
          <button
            type="button"
            onClick={() => createCustomModule('tournament')}
            className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Crear Módulo Torneos Deportivos</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={newModName}
            onChange={(e) => setNewModName(e.target.value)}
            placeholder="Nombre del nuevo módulo..."
            className={`flex-1 min-w-[200px] px-3 py-2 rounded-xl border ${inputCls}`}
          />
          <select
            value={newModArea}
            onChange={(e) => setNewModArea(e.target.value)}
            className={`px-3 py-2 rounded-xl border ${inputCls}`}
          >
            {SYSTEM_AREAS.filter((a) => !a.superadminOnly).map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => createCustomModule()}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Crear Módulo</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Module list */}
          <div className="lg:col-span-4 space-y-2 max-h-96 overflow-y-auto">
            {draftBundle.customModules.map((cm) => (
              <button
                key={cm.id}
                type="button"
                onClick={() => setSelectedModId(cm.id)}
                className={`w-full p-3 rounded-xl border text-left transition cursor-pointer ${
                  selectedMod?.id === cm.id
                    ? 'border-rose-500 bg-rose-500/12'
                    : `${inputCls} hover:border-rose-500/40`
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold truncate">{cm.name}</span>
                  <span
                    className={`font-mono text-[10px] ${
                      cm.published ? 'text-emerald-500' : 'text-amber-500'
                    }`}
                  >
                    {cm.published ? 'Publicado' : 'Borrador'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 truncate mt-0.5">
                  {cm.fields.length} campos · {cm.categories.length} categorías
                </p>
              </button>
            ))}
          </div>

          {/* Selected Module Editor */}
          {selectedMod && (
            <div className={`lg:col-span-8 p-4 rounded-2xl border space-y-3 ${inputCls}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-rose-500">{selectedMod.id}</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => navigateTo(selectedMod.id)}
                    className="px-2.5 py-1 rounded-lg bg-sky-600 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>Abrir Módulo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const dup: UltraCustomModule = {
                        ...selectedMod,
                        id: `dynamic_custom_${Date.now()}`,
                        name: `${selectedMod.name} (Copia)`,
                        published: false,
                      };
                      updateDraft((prev) => ({ ...prev, customModules: [dup, ...prev.customModules] }));
                      setSelectedModId(dup.id);
                    }}
                    className={`px-2.5 py-1 rounded-lg border inline-flex items-center gap-1 cursor-pointer ${cardBg}`}
                  >
                    <Copy className="w-3 h-3" />
                    <span>Duplicar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => patchMod({ published: !selectedMod.published })}
                    className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                      selectedMod.published ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-slate-950'
                    }`}
                  >
                    {selectedMod.published ? 'Publicado' : 'Desactivado'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((prev) => ({
                        ...prev,
                        customModules: prev.customModules.filter((m) => m.id !== selectedMod.id),
                      }))
                    }
                    className="p-1.5 text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={selectedMod.name}
                  onChange={(e) => patchMod({ name: e.target.value })}
                  placeholder="Nombre del módulo"
                  className={`px-3 py-2 rounded-xl border ${cardBg}`}
                />
                <input
                  type="text"
                  value={selectedMod.description}
                  onChange={(e) => patchMod({ description: e.target.value })}
                  placeholder="Descripción"
                  className={`px-3 py-2 rounded-xl border ${cardBg}`}
                />
                <input
                  type="text"
                  value={selectedMod.categories.join(', ')}
                  onChange={(e) =>
                    patchMod({
                      categories: e.target.value.split(',').map((x) => x.trim()).filter(Boolean),
                    })
                  }
                  placeholder="Categorías separadas por coma"
                  className={`px-3 py-2 rounded-xl border ${cardBg}`}
                />
                <input
                  type="text"
                  value={selectedMod.filters.join(', ')}
                  onChange={(e) =>
                    patchMod({
                      filters: e.target.value.split(',').map((x) => x.trim()).filter(Boolean),
                    })
                  }
                  placeholder="Filtros separados por coma"
                  className={`px-3 py-2 rounded-xl border ${cardBg}`}
                />
              </div>

              {/* Fields Builder */}
              <div className="pt-2 border-t border-white/[0.08] space-y-2">
                <p className="font-semibold text-[11px] text-slate-400">
                  Campos del Formulario y Columnas de Tabla ({selectedMod.fields.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={fieldLabel}
                    onChange={(e) => setFieldLabel(e.target.value)}
                    placeholder="Nombre del campo..."
                    className={`flex-1 min-w-[140px] px-2.5 py-1.5 rounded-lg border ${cardBg}`}
                  />
                  <select
                    value={fieldType}
                    onChange={(e) => setFieldType(e.target.value as UltraFieldType)}
                    className={`px-2.5 py-1.5 rounded-lg border ${cardBg}`}
                  >
                    <option value="text">Texto</option>
                    <option value="number">Número</option>
                    <option value="date">Fecha</option>
                    <option value="select">Lista Opciones</option>
                    <option value="boolean">Casilla</option>
                    <option value="textarea">Párrafo</option>
                    <option value="phone">Teléfono</option>
                    <option value="email">Email</option>
                    <option value="url">Enlace URL</option>
                  </select>
                  {fieldType === 'select' && (
                    <input
                      type="text"
                      value={fieldOptions}
                      onChange={(e) => setFieldOptions(e.target.value)}
                      placeholder="Opción A, Opción B"
                      className={`px-2.5 py-1.5 rounded-lg border ${cardBg}`}
                    />
                  )}
                  <button
                    type="button"
                    onClick={addFieldToMod}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
                  >
                    + Campo
                  </button>
                </div>

                <div className="space-y-1 max-h-40 overflow-y-auto">
                  {selectedMod.fields.map((fld) => (
                    <div
                      key={fld.id}
                      className={`px-3 py-1.5 rounded-lg border flex items-center justify-between gap-2 ${cardBg}`}
                    >
                      <span className="font-medium">
                        {fld.label}{' '}
                        <span className="font-mono text-[10px] text-slate-400">({fld.type})</span>
                      </span>
                      <div className="flex items-center gap-2">
                        <label className="text-[10px] flex items-center gap-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={fld.showInTable}
                            onChange={(e) =>
                              patchMod({
                                fields: selectedMod.fields.map((x) =>
                                  x.id === fld.id ? { ...x, showInTable: e.target.checked } : x
                                ),
                              })
                            }
                          />
                          <span>En tabla</span>
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            patchMod({ fields: selectedMod.fields.filter((x) => x.id !== fld.id) })
                          }
                          className="text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* BUTTONS & ACTIONS EDITOR */}
      <div className={`rounded-2xl border p-4 space-y-4 ${cardBg}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-base flex items-center gap-2">
              <MousePointerClick className="w-4 h-4 text-emerald-500" />
              <span>Editor Individual de Funciones y Botones</span>
            </h2>
            <p className="text-slate-400">
              Personaliza nombre, texto, color, tamaño, destino, enlace, visibilidad y comportamiento (10 tipos de acción).
            </p>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={newBtnLabel}
              onChange={(e) => setNewBtnLabel(e.target.value)}
              placeholder="Texto nuevo botón..."
              className={`px-3 py-1.5 rounded-xl border ${inputCls}`}
            />
            <button
              type="button"
              onClick={createNewButton}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white font-semibold cursor-pointer inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nuevo Botón</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 space-y-1.5 max-h-80 overflow-y-auto">
            {draftBundle.buttons.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  setSelectedBtnId(b.id);
                  setBtnError(null);
                }}
                className={`w-full p-2.5 rounded-xl border text-left cursor-pointer flex items-center justify-between gap-2 ${
                  selectedBtn?.id === b.id ? 'border-emerald-500 bg-emerald-500/12' : inputCls
                }`}
              >
                <div className="min-w-0">
                  <p className="font-semibold truncate">{b.label}</p>
                  <p className="text-[10px] text-slate-400 font-mono truncate">
                    {b.actionType} · {b.position}
                  </p>
                </div>
                <span
                  className="w-4 h-4 rounded-full shrink-0 border border-white/20"
                  style={{ backgroundColor: b.color }}
                />
              </button>
            ))}
          </div>

          {selectedBtn && (
            <div className={`lg:col-span-8 p-4 rounded-2xl border space-y-3 ${inputCls}`}>
              {btnError && (
                <div className="p-2 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-400">
                  {btnError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Texto Visible</label>
                  <input
                    type="text"
                    value={selectedBtn.label}
                    onChange={(e) => patchButton({ label: e.target.value })}
                    className={`w-full px-2.5 py-1.5 rounded-lg border ${cardBg}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Ubicación</label>
                  <select
                    value={selectedBtn.position}
                    onChange={(e) => patchButton({ position: e.target.value as UltraButtonConfig['position'] })}
                    className={`w-full px-2.5 py-1.5 rounded-lg border ${cardBg}`}
                  >
                    <option value="quick_bar">Barra Rápida Panel Principal</option>
                    <option value="navbar">Barra Superior (Navbar)</option>
                    <option value="toolbar">Barra de Herramientas</option>
                    <option value="card">Tarjetas</option>
                    <option value="floating">Flotante</option>
                    <option value="custom_module">Módulos Dinámicos</option>
                  </select>
                </div>
                <div className="flex items-end gap-2">
                  <label className="flex-1">
                    <span className="text-[11px] text-slate-400 block mb-1">Color</span>
                    <input
                      type="color"
                      value={selectedBtn.color}
                      onChange={(e) => patchButton({ color: e.target.value })}
                      className="w-full h-8 rounded-lg bg-transparent cursor-pointer"
                    />
                  </label>
                  <label className="inline-flex items-center gap-1.5 pb-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedBtn.visible}
                      onChange={(e) => patchButton({ visible: e.target.checked })}
                    />
                    <span>Visible</span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Acción a Ejecutar</label>
                  <select
                    value={selectedBtn.actionType}
                    onChange={(e) =>
                      patchButton({ actionType: e.target.value as UltraButtonActionType })
                    }
                    className={`w-full px-2.5 py-2 rounded-lg border ${cardBg}`}
                  >
                    {ACTION_TYPES.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">
                    Destino / URL / Teléfono / Módulo
                  </label>
                  <input
                    type="text"
                    value={selectedBtn.targetValue}
                    onChange={(e) => patchButton({ targetValue: e.target.value })}
                    placeholder={
                      selectedBtn.actionType === 'whatsapp'
                        ? '5491155551234'
                        : selectedBtn.actionType === 'external_url'
                        ? 'https://...'
                        : 'ID módulo o dirección'
                    }
                    className={`w-full px-2.5 py-2 rounded-lg border font-mono ${cardBg}`}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.08]">
                <select
                  value={selectedBtn.institutionIds.includes('*') ? '*' : selectedBtn.institutionIds[0]}
                  onChange={(e) =>
                    patchButton({ institutionIds: e.target.value === '*' ? ['*'] : [e.target.value] })
                  }
                  className={`px-2.5 py-1.5 rounded-lg border ${cardBg}`}
                >
                  <option value="*">Todas las Instituciones</option>
                  {institutions.map((i) => (
                    <option key={i.id} value={i.id}>
                      Solo {i.name}
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const res = executeUltraButton(selectedBtn);
                      sendQuickToast(res.message);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-sky-600 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Probar Botón</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((prev) => ({
                        ...prev,
                        buttons: prev.buttons.filter((b) => b.id !== selectedBtn.id),
                      }))
                    }
                    className="px-2.5 py-1.5 rounded-lg border border-rose-500/40 text-rose-400 cursor-pointer"
                  >
                    Eliminar
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* SECTOR TEMPLATES PRESETS */}
      <div className={`rounded-2xl border p-4 space-y-3 ${cardBg}`}>
        <h3 className="font-display font-bold text-sm">Biblioteca de Plantillas por Rubro Institucional</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-2.5">
          {SECTOR_ULTRA_TEMPLATES.map((tpl) => (
            <div key={tpl.id} className={`p-3 rounded-xl border flex flex-col justify-between gap-2 ${inputCls}`}>
              <div>
                <p className="font-bold">{tpl.name}</p>
                <p className="text-[11px] text-slate-400 mt-0.5">{tpl.description}</p>
              </div>
              <button
                type="button"
                onClick={() => applySectorTemplate(tpl.id)}
                className="w-full py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
              >
                Aplicar Plantilla
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
