import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Columns,
  Copy,
  Eye,
  EyeOff,
  GripVertical,
  LayoutGrid,
  Monitor,
  Plus,
  RotateCcw,
  Smartphone,
  Tablet,
  Trash2,
} from 'lucide-react';
import { ALL_ROLES, SYSTEM_MODULES } from '../../../data/catalog';
import { useSportPro } from '../../../context/SportProContext';
import { useUltraEditor } from '../../../context/UltraEditorContext';
import { UltraLayoutElement, UltraLayoutSection } from '../../../types/ultraEditor';
import { SportProRole } from '../../../types/sportpro';

type DevicePresetId = 'android' | 'iphone' | 'tablet' | 'pc' | 'web';

const DEVICE_PRESETS: Record<DevicePresetId, { label: string; w: number; h: number }> = {
  android: { label: 'Android', w: 390, h: 780 },
  iphone: { label: 'iPhone', w: 393, h: 790 },
  tablet: { label: 'Tablet', w: 768, h: 680 },
  pc: { label: 'Computadora', w: 1120, h: 660 },
  web: { label: 'Web Full', w: 1280, h: 680 },
};

export const UltraDragDropMenusSimulatorTab: React.FC = () => {
  const { activeInstitution, theme } = useSportPro();
  const { draftBundle, updateDraft, effectiveVisual, setEditorMode, sendQuickToast } = useUltraEditor();
  const isDark = theme === 'dark';

  const [newSectionTitle, setNewSectionTitle] = useState('');
  const [newItemLabel, setNewItemLabel] = useState('');
  const [newItemTargetSec, setNewItemTargetSec] = useState(draftBundle.layoutSections[0]?.id ?? 'sec_hero');
  const [dragPayload, setDragPayload] = useState<{ sectionId: string; itemId: string } | null>(null);

  // Menu Editor scope
  const [menuScope, setMenuScope] = useState<'global' | 'institution' | 'role'>('global');
  const [menuRole, setMenuRole] = useState<SportProRole>('Administrador');

  // Simulator state
  const [devicePreset, setDevicePreset] = useState<DevicePresetId>('android');
  const [landscape, setLandscape] = useState(false);
  const [simTheme, setSimTheme] = useState<'dark' | 'light'>('dark');
  const [customWidth, setCustomWidth] = useState<number>(390);

  const sections = draftBundle.layoutSections;
  const activeSections = sections.filter((s) => !s.deleted);
  const deletedSections = sections.filter((s) => s.deleted);

  const moveItem = (sectionId: string, itemId: string, dir: -1 | 1) => {
    updateDraft((prev) => ({
      ...prev,
      layoutSections: prev.layoutSections.map((sec) => {
        if (sec.id !== sectionId) return sec;
        const idx = sec.items.findIndex((i) => i.id === itemId);
        if (idx < 0 || idx + dir < 0 || idx + dir >= sec.items.length) return sec;
        const copy = [...sec.items];
        const [moved] = copy.splice(idx, 1);
        copy.splice(idx + dir, 0, moved);
        return { ...sec, items: copy };
      }),
    }));
  };

  const handleDropOnSection = (targetSectionId: string) => {
    if (!dragPayload) return;
    if (dragPayload.sectionId === targetSectionId) {
      setDragPayload(null);
      return;
    }
    updateDraft((prev) => {
      let dragged: UltraLayoutElement | null = null;
      const stripped = prev.layoutSections.map((sec) => {
        if (sec.id !== dragPayload.sectionId) return sec;
        dragged = sec.items.find((i) => i.id === dragPayload.itemId) ?? null;
        return { ...sec, items: sec.items.filter((i) => i.id !== dragPayload.itemId) };
      });
      if (!dragged) return prev;
      return {
        ...prev,
        layoutSections: stripped.map((sec) =>
          sec.id === targetSectionId ? { ...sec, items: [...sec.items, dragged!] } : sec
        ),
      };
    });
    setDragPayload(null);
    sendQuickToast('Elemento movido a nueva sección.');
  };

  const addSection = () => {
    if (!newSectionTitle.trim()) return;
    const sec: UltraLayoutSection = {
      id: `sec_${Date.now()}`,
      title: newSectionTitle.trim(),
      columns: 3,
      visible: true,
      deleted: false,
      items: [],
    };
    updateDraft((prev) => ({ ...prev, layoutSections: [...prev.layoutSections, sec] }));
    setNewSectionTitle('');
    setNewItemTargetSec(sec.id);
  };

  const addItemToSection = () => {
    if (!newItemLabel.trim()) return;
    const item: UltraLayoutElement = {
      id: `li_${Date.now()}`,
      kind: 'custom_card',
      refId: `custom_${Date.now()}`,
      label: newItemLabel.trim(),
      visible: true,
      deleted: false,
      colSpan: 1,
    };
    updateDraft((prev) => ({
      ...prev,
      layoutSections: prev.layoutSections.map((s) =>
        s.id === newItemTargetSec ? { ...s, items: [...s.items, item] } : s
      ),
    }));
    setNewItemLabel('');
  };

  const duplicateItem = (sectionId: string, item: UltraLayoutElement) => {
    const copy: UltraLayoutElement = { ...item, id: `li_${Date.now()}`, label: `${item.label} (Copia)` };
    updateDraft((prev) => ({
      ...prev,
      layoutSections: prev.layoutSections.map((s) =>
        s.id === sectionId ? { ...s, items: [...s.items, copy] } : s
      ),
    }));
  };

  const toggleItemFlag = (sectionId: string, itemId: string, field: 'visible' | 'deleted') => {
    updateDraft((prev) => ({
      ...prev,
      layoutSections: prev.layoutSections.map((s) =>
        s.id !== sectionId
          ? s
          : {
              ...s,
              items: s.items.map((it) => (it.id === itemId ? { ...it, [field]: !it[field] } : it)),
            }
      ),
    }));
  };

  // Menu helper
  const activeMenuObj =
    menuScope === 'global'
      ? draftBundle.globalMenus
      : menuScope === 'institution'
      ? draftBundle.institutionMenus[activeInstitution.id] ?? {}
      : draftBundle.roleMenus[menuRole] ?? {};

  const hiddenIds = activeMenuObj.hiddenModuleIds ?? [];
  const startMod = activeMenuObj.defaultLandingModuleId ?? draftBundle.globalMenus.defaultLandingModuleId;

  const toggleMenuHidden = (modId: string) => {
    const nextHidden = hiddenIds.includes(modId)
      ? hiddenIds.filter((x) => x !== modId)
      : [...hiddenIds, modId];
    updateDraft((prev) => {
      if (menuScope === 'global') {
        return { ...prev, globalMenus: { ...prev.globalMenus, hiddenModuleIds: nextHidden } };
      }
      if (menuScope === 'institution') {
        return {
          ...prev,
          institutionMenus: {
            ...prev.institutionMenus,
            [activeInstitution.id]: {
              ...(prev.institutionMenus[activeInstitution.id] ?? {}),
              hiddenModuleIds: nextHidden,
            },
          },
        };
      }
      return {
        ...prev,
        roleMenus: {
          ...prev.roleMenus,
          [menuRole]: { ...(prev.roleMenus[menuRole] ?? {}), hiddenModuleIds: nextHidden },
        },
      };
    });
  };

  const presetDims = DEVICE_PRESETS[devicePreset];
  const simW = landscape ? Math.max(customWidth, presetDims.h) : customWidth;
  const simH = landscape ? Math.min(presetDims.w, 520) : Math.min(presetDims.h, 640);

  const cardBg = isDark ? 'bg-[#0E131D] border-white/[0.08]' : 'bg-white border-slate-200/90 shadow-xs';
  const subBg = isDark ? 'bg-[#090C12] border-white/[0.08] text-white' : 'bg-slate-50 border-slate-200 text-slate-900';

  return (
    <div className="space-y-5 text-xs">
      {/* Drag & Drop Canvas Section Manager */}
      <div className={`rounded-2xl border p-4 space-y-4 ${cardBg}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-base flex items-center gap-2">
              <LayoutGrid className="w-4 h-4 text-rose-500" />
              <span>Editor Drag & Drop de Secciones, Columnas & Elementos</span>
            </h2>
            <p className="text-slate-400">
              Arrastra elementos entre secciones o usa las flechas accesibles. Duplica, oculta, elimina o restaura elementos antes de publicar.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setEditorMode('preview')}
            className="px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Vista Previa Live</span>
          </button>
        </div>

        {/* Create section & item controls */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <div className="flex gap-2">
            <input
              type="text"
              value={newSectionTitle}
              onChange={(e) => setNewSectionTitle(e.target.value)}
              placeholder="Nueva sección (ej. Accesos de Campo)..."
              className={`flex-1 px-3 py-2 rounded-xl border ${subBg}`}
            />
            <button
              type="button"
              onClick={addSection}
              className="px-3.5 py-2 rounded-xl bg-rose-600 text-white font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Crear Sección</span>
            </button>
          </div>

          <div className="flex gap-2">
            <select
              value={newItemTargetSec}
              onChange={(e) => setNewItemTargetSec(e.target.value)}
              className={`px-2.5 py-2 rounded-xl border max-w-[160px] ${subBg}`}
            >
              {activeSections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={newItemLabel}
              onChange={(e) => setNewItemLabel(e.target.value)}
              placeholder="Nuevo elemento / tarjeta..."
              className={`flex-1 px-3 py-2 rounded-xl border ${subBg}`}
            />
            <button
              type="button"
              onClick={addItemToSection}
              className="px-3.5 py-2 rounded-xl bg-sky-600 text-white font-semibold cursor-pointer shrink-0"
            >
              Agregar
            </button>
          </div>
        </div>

        {/* Sections Grid with Drop Targets */}
        <div className="space-y-3">
          {activeSections.map((sec) => {
            const visibleItems = sec.items.filter((i) => !i.deleted);
            const deletedItems = sec.items.filter((i) => i.deleted);
            return (
              <div
                key={sec.id}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropOnSection(sec.id)}
                className={`rounded-2xl border p-3.5 space-y-3 transition-colors ${
                  dragPayload ? 'border-rose-500/45 border-dashed' : ''
                } ${subBg}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-display font-bold text-sm">{sec.title}</span>
                    <span className="font-mono text-[10px] text-slate-400">
                      ({visibleItems.length} elem · {sec.columns} cols)
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 text-slate-400 mr-1">
                      <Columns className="w-3.5 h-3.5" />
                      {[1, 2, 3, 4].map((col) => (
                        <button
                          key={col}
                          type="button"
                          onClick={() =>
                            updateDraft((prev) => ({
                              ...prev,
                              layoutSections: prev.layoutSections.map((s) =>
                                s.id === sec.id ? { ...s, columns: col as 1 | 2 | 3 | 4 } : s
                              ),
                            }))
                          }
                          className={`w-6 h-6 rounded-md font-mono text-[11px] cursor-pointer ${
                            sec.columns === col ? 'bg-rose-600 text-white' : 'border border-white/10'
                          }`}
                        >
                          {col}
                        </button>
                      ))}
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        updateDraft((prev) => ({
                          ...prev,
                          layoutSections: prev.layoutSections.map((s) =>
                            s.id === sec.id ? { ...s, visible: !s.visible } : s
                          ),
                        }))
                      }
                      title={sec.visible ? 'Ocultar sección' : 'Mostrar sección'}
                      className="p-1.5 rounded-lg border border-white/10 cursor-pointer"
                    >
                      {sec.visible ? <Eye className="w-3.5 h-3.5 text-emerald-500" /> : <EyeOff className="w-3.5 h-3.5 text-amber-500" />}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft((prev) => ({
                          ...prev,
                          layoutSections: prev.layoutSections.map((s) =>
                            s.id === sec.id ? { ...s, deleted: true } : s
                          ),
                        }))
                      }
                      title="Enviar sección a papelera"
                      className="p-1.5 rounded-lg border border-white/10 text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div
                  className="grid gap-2"
                  style={{ gridTemplateColumns: `repeat(${sec.columns}, minmax(0, 1fr))` }}
                >
                  {visibleItems.map((it, idx) => (
                    <div
                      key={it.id}
                      draggable
                      onDragStart={() => setDragPayload({ sectionId: sec.id, itemId: it.id })}
                      className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing ${
                        !it.visible ? 'opacity-50' : ''
                      } ${cardBg}`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <GripVertical className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <div className="min-w-0">
                          <p className="font-semibold truncate">{it.label}</p>
                          <p className="text-[10px] text-slate-400 font-mono">{it.kind}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveItem(sec.id, it.id, -1)}
                          className="p-1 text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === visibleItems.length - 1}
                          onClick={() => moveItem(sec.id, it.id, 1)}
                          className="p-1 text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => duplicateItem(sec.id, it)}
                          title="Duplicar"
                          className="p-1 text-slate-400 hover:text-sky-400 cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleItemFlag(sec.id, it.id, 'visible')}
                          title={it.visible ? 'Ocultar' : 'Mostrar'}
                          className="p-1 text-slate-400 hover:text-amber-400 cursor-pointer"
                        >
                          {it.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleItemFlag(sec.id, it.id, 'deleted')}
                          title="Eliminar"
                          className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {deletedItems.length > 0 && (
                  <div className="pt-2 border-t border-white/[0.06] flex flex-wrap items-center gap-2">
                    <span className="text-[11px] text-slate-400">Eliminados en esta sección:</span>
                    {deletedItems.map((di) => (
                      <button
                        key={di.id}
                        type="button"
                        onClick={() => toggleItemFlag(sec.id, di.id, 'deleted')}
                        className="px-2 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Restaurar {di.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {deletedSections.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <span className="text-slate-400">Secciones eliminadas:</span>
            {deletedSections.map((ds) => (
              <button
                key={ds.id}
                type="button"
                onClick={() =>
                  updateDraft((prev) => ({
                    ...prev,
                    layoutSections: prev.layoutSections.map((s) =>
                      s.id === ds.id ? { ...s, deleted: false } : s
                    ),
                  }))
                }
                className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Restaurar sección &ldquo;{ds.title}&rdquo;</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Menus Editor + Multi-Device Simulator */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className={`xl:col-span-5 rounded-2xl border p-4 space-y-3 ${cardBg}`}>
          <h3 className="font-display font-bold text-sm">Gestor de Menús, Visibilidad & Pantalla Inicial</h3>

          <div className="flex flex-wrap items-center gap-1.5">
            {(['global', 'institution', 'role'] as const).map((sc) => (
              <button
                key={sc}
                type="button"
                onClick={() => setMenuScope(sc)}
                className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${
                  menuScope === sc ? 'bg-rose-600 text-white border-rose-500' : subBg
                }`}
              >
                {sc === 'global' ? 'Global' : sc === 'institution' ? activeInstitution.crestInitials : 'Por Rol'}
              </button>
            ))}

            {menuScope === 'role' && (
              <select
                value={menuRole}
                onChange={(e) => setMenuRole(e.target.value as SportProRole)}
                className={`px-2 py-1 rounded-lg border ${subBg}`}
              >
                {ALL_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className="text-[11px] text-slate-400 block mb-1">Pantalla Inicial al Ingresar</label>
            <select
              value={startMod}
              onChange={(e) => {
                const val = e.target.value;
                updateDraft((prev) => {
                  if (menuScope === 'global') {
                    return { ...prev, globalMenus: { ...prev.globalMenus, defaultLandingModuleId: val } };
                  }
                  if (menuScope === 'institution') {
                    return {
                      ...prev,
                      institutionMenus: {
                        ...prev.institutionMenus,
                        [activeInstitution.id]: {
                          ...(prev.institutionMenus[activeInstitution.id] ?? {}),
                          defaultLandingModuleId: val,
                        },
                      },
                    };
                  }
                  return {
                    ...prev,
                    roleMenus: {
                      ...prev.roleMenus,
                      [menuRole]: { ...(prev.roleMenus[menuRole] ?? {}), defaultLandingModuleId: val },
                    },
                  };
                });
              }}
              className={`w-full px-3 py-2 rounded-xl border ${subBg}`}
            >
              {SYSTEM_MODULES.filter((m) => m.areaId !== 'area_superadmin').map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
          </div>

          <p className="text-[11px] text-slate-400 pt-1">
            Ocultar o mostrar módulos en barra lateral / menú para este alcance:
          </p>
          <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
            {SYSTEM_MODULES.filter((m) => m.areaId !== 'area_superadmin').map((m) => {
              const hidden = hiddenIds.includes(m.id);
              return (
                <div key={m.id} className={`px-3 py-2 rounded-xl border flex items-center justify-between gap-2 ${subBg}`}>
                  <span className={hidden ? 'line-through text-slate-500 truncate' : 'truncate font-medium'}>
                    {m.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleMenuHidden(m.id)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-semibold cursor-pointer ${
                      hidden ? 'bg-amber-500/20 text-amber-400' : 'bg-emerald-500/15 text-emerald-400'
                    }`}
                  >
                    {hidden ? 'Oculto' : 'Visible'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Multi-Device Interactive Simulator */}
        <div className={`xl:col-span-7 rounded-2xl border p-4 space-y-3 ${cardBg}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display font-bold text-sm flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-sky-400" />
              <span>Simulador Interactivo Multi-Dispositivo</span>
            </h3>
            <div className="flex flex-wrap items-center gap-1.5">
              {(Object.keys(DEVICE_PRESETS) as DevicePresetId[]).map((dp) => (
                <button
                  key={dp}
                  type="button"
                  onClick={() => {
                    setDevicePreset(dp);
                    setCustomWidth(DEVICE_PRESETS[dp].w);
                  }}
                  className={`px-2.5 py-1 rounded-lg border cursor-pointer inline-flex items-center gap-1 ${
                    devicePreset === dp ? 'bg-sky-600 text-white border-sky-500' : subBg
                  }`}
                >
                  {dp === 'tablet' ? (
                    <Tablet className="w-3 h-3" />
                  ) : dp === 'pc' || dp === 'web' ? (
                    <Monitor className="w-3 h-3" />
                  ) : (
                    <Smartphone className="w-3 h-3" />
                  )}
                  <span>{DEVICE_PRESETS[dp].label}</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => setLandscape((v) => !v)}
                className={`px-2 py-1 rounded-lg border cursor-pointer ${subBg}`}
              >
                {landscape ? 'Horizontal' : 'Vertical'}
              </button>
              <button
                type="button"
                onClick={() => setSimTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                className={`px-2 py-1 rounded-lg border cursor-pointer ${subBg}`}
              >
                {simTheme === 'dark' ? 'Oscuro' : 'Claro'}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3 text-[11px] text-slate-400">
            <span>Ancho personalizado:</span>
            <input
              type="range"
              min={320}
              max={1280}
              step={10}
              value={customWidth}
              onChange={(e) => setCustomWidth(Number(e.target.value))}
              className="flex-1"
            />
            <span className="font-mono tabular-nums">{simW} × {simH}px</span>
          </div>

          {/* Scaled Live Preview Viewport */}
          <div className="overflow-x-auto py-3 flex justify-center bg-slate-950/35 rounded-2xl border border-white/[0.06]">
            <div
              style={{
                width: `${Math.min(simW, 820)}px`,
                minHeight: `${Math.min(simH, 440)}px`,
                backgroundColor: simTheme === 'dark' ? effectiveVisual.surfaceBg : '#f4f7fb',
                color: simTheme === 'dark' ? '#f8fafc' : '#0f172a',
                fontFamily: effectiveVisual.sansFont,
                borderRadius: `${effectiveVisual.cardBorderRadiusPx + 6}px`,
              }}
              className="border-4 border-slate-700 shadow-2xl overflow-hidden flex flex-col transition-all"
            >
              {/* Simulated Header */}
              <div
                style={{ borderTop: `3px solid ${effectiveVisual.primaryColor}` }}
                className={`px-4 py-2.5 flex items-center justify-between border-b ${
                  simTheme === 'dark' ? 'bg-[#0E131D] border-white/10' : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  {effectiveVisual.logoUrl && (
                    <img src={effectiveVisual.logoUrl} alt="" className="w-5 h-5 rounded object-cover" />
                  )}
                  <span className="font-bold text-xs">{effectiveVisual.headerTitle}</span>
                </div>
                <div className="flex gap-1.5">
                  {draftBundle.buttons
                    .filter((b) => b.visible && b.position === 'navbar')
                    .slice(0, 2)
                    .map((b) => (
                      <span
                        key={b.id}
                        style={{
                          backgroundColor: b.color || effectiveVisual.primaryColor,
                          borderRadius: `${effectiveVisual.buttonRadiusPx}px`,
                        }}
                        className="px-2 py-0.5 text-[10px] text-white font-semibold"
                      >
                        {b.label}
                      </span>
                    ))}
                </div>
              </div>

              {/* Simulated Sections */}
              <div className="p-3.5 space-y-3 flex-1 overflow-y-auto">
                {activeSections
                  .filter((s) => s.visible)
                  .map((sec) => (
                    <div key={sec.id} className="space-y-1.5">
                      <p className="text-[11px] font-bold opacity-80">{sec.title}</p>
                      <div
                        className="grid gap-2"
                        style={{
                          gridTemplateColumns: `repeat(${
                            simW < 520 ? Math.min(sec.columns, 2) : sec.columns
                          }, minmax(0, 1fr))`,
                        }}
                      >
                        {sec.items
                          .filter((i) => i.visible && !i.deleted)
                          .map((i) => (
                            <div
                              key={i.id}
                              style={{
                                borderRadius: `${effectiveVisual.cardBorderRadiusPx}px`,
                                backgroundColor:
                                  simTheme === 'dark' ? effectiveVisual.cardBg : '#ffffff',
                                borderColor: effectiveVisual.primaryColor,
                              }}
                              className="p-2.5 border text-[11px] font-medium"
                            >
                              {i.label}
                            </div>
                          ))}
                      </div>
                    </div>
                  ))}
              </div>

              {/* Simulated Footer */}
              <div
                className={`px-4 py-2 border-t text-[10px] opacity-75 ${
                  simTheme === 'dark' ? 'border-white/10' : 'border-slate-200'
                }`}
              >
                {effectiveVisual.footerText}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
