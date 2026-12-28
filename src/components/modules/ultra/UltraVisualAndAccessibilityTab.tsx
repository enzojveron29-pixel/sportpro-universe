import React, { useState } from 'react';
import { Eye, Globe, Palette, Plus, RotateCcw, Sparkles, Type } from 'lucide-react';
import { ALL_ROLES, SYSTEM_MODULES } from '../../../data/catalog';
import { useSportPro } from '../../../context/SportProContext';
import { useUltraEditor } from '../../../context/UltraEditorContext';
import { DEFAULT_VISUAL_CONFIG, resolveEffectiveVisualConfig } from '../../../lib/ultraEditorEngine';
import { UltraLangCode, UltraVisualConfig } from '../../../types/ultraEditor';
import { SportProRole } from '../../../types/sportpro';

type ScopeMode = 'global' | 'institution' | 'module' | 'role';

export const UltraVisualAndAccessibilityTab: React.FC = () => {
  const { institutions, activeInstitution, theme } = useSportPro();
  const { draftBundle, updateDraft, mediaLibrary, sendQuickToast } = useUltraEditor();
  const isDark = theme === 'dark';

  const [scope, setScope] = useState<ScopeMode>('global');
  const [targetInstId, setTargetInstId] = useState<string>(activeInstitution.id);
  const [targetModuleId, setTargetModuleId] = useState<string>('dashboard');
  const [targetRole, setTargetRole] = useState<SportProRole>('Administrador');

  const [newTextKey, setNewTextKey] = useState('');
  const [newTextVal, setNewTextVal] = useState('');
  const [dictLang, setDictLang] = useState<UltraLangCode>('es');
  const [dictKey, setDictKey] = useState('');
  const [dictVal, setDictVal] = useState('');

  const currentScopeVisual: UltraVisualConfig = resolveEffectiveVisualConfig(
    draftBundle,
    scope === 'institution' ? targetInstId : activeInstitution.id,
    scope === 'module' ? targetModuleId : undefined,
    scope === 'role' ? targetRole : undefined
  );

  const patchVisualScope = (patch: Partial<UltraVisualConfig>) => {
    updateDraft((prev) => {
      if (scope === 'global') {
        return { ...prev, globalVisual: { ...prev.globalVisual, ...patch } };
      }
      if (scope === 'institution') {
        return {
          ...prev,
          institutionVisualOverrides: {
            ...prev.institutionVisualOverrides,
            [targetInstId]: {
              ...(prev.institutionVisualOverrides[targetInstId] ?? {}),
              ...patch,
            },
          },
        };
      }
      if (scope === 'module') {
        return {
          ...prev,
          moduleVisualOverrides: {
            ...prev.moduleVisualOverrides,
            [targetModuleId]: {
              ...(prev.moduleVisualOverrides[targetModuleId] ?? {}),
              ...patch,
            },
          },
        };
      }
      return {
        ...prev,
        roleVisualOverrides: {
          ...prev.roleVisualOverrides,
          [targetRole]: {
            ...(prev.roleVisualOverrides[targetRole] ?? {}),
            ...patch,
          },
        },
      };
    });
  };

  const resetScopeOverrides = () => {
    updateDraft((prev) => {
      if (scope === 'global') {
        return { ...prev, globalVisual: { ...DEFAULT_VISUAL_CONFIG } };
      }
      if (scope === 'institution') {
        const copy = { ...prev.institutionVisualOverrides };
        delete copy[targetInstId];
        return { ...prev, institutionVisualOverrides: copy };
      }
      if (scope === 'module') {
        const copy = { ...prev.moduleVisualOverrides };
        delete copy[targetModuleId];
        return { ...prev, moduleVisualOverrides: copy };
      }
      const copy = { ...prev.roleVisualOverrides };
      delete copy[targetRole];
      return { ...prev, roleVisualOverrides: copy };
    });
    sendQuickToast('Personalización del alcance restablecida.');
  };

  const acc = draftBundle.accessibility;
  const loc = draftBundle.localization;

  const missingKeys = Object.keys(loc.dictionaries.es).filter(
    (k) => !loc.dictionaries[dictLang]?.[k]
  );

  const cardBg = isDark ? 'bg-[#0E131D] border-white/[0.08]' : 'bg-white border-slate-200/90 shadow-xs';
  const inputCls = isDark
    ? 'bg-[#090C12] border-white/[0.1] text-white'
    : 'bg-slate-50 border-slate-200 text-slate-900';

  return (
    <div className="space-y-5 text-xs">
      {/* Scope Cascade Bar */}
      <div className={`rounded-2xl border p-4 space-y-3 ${cardBg}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-base flex items-center gap-2">
              <Palette className="w-4 h-4 text-rose-500" />
              <span>Editor Visual Total (Jerarquía Multi-Nivel)</span>
            </h2>
            <p className="text-slate-400">
              Global → Institución → Módulo → Rol. Los cambios se aplican al borrador y pueden previsualizarse al instante.
            </p>
          </div>
          <button
            type="button"
            onClick={resetScopeOverrides}
            className="px-3 py-1.5 rounded-xl border border-rose-500/40 text-rose-500 hover:bg-rose-500/10 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Resetear Alcance</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'global', label: 'Global Plataforma' },
              { id: 'institution', label: 'Por Institución' },
              { id: 'module', label: 'Por Módulo' },
              { id: 'role', label: 'Por Rol' },
            ] as const
          ).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setScope(s.id)}
              className={`px-3 py-1.5 rounded-xl border font-semibold cursor-pointer ${
                scope === s.id
                  ? 'bg-rose-600 border-rose-500 text-white'
                  : `${inputCls} hover:border-rose-500/40`
              }`}
            >
              {s.label}
            </button>
          ))}

          {scope === 'institution' && (
            <select
              value={targetInstId}
              onChange={(e) => setTargetInstId(e.target.value)}
              className={`px-3 py-1.5 rounded-xl border ${inputCls}`}
            >
              {institutions.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name} ({i.code})
                </option>
              ))}
            </select>
          )}

          {scope === 'module' && (
            <select
              value={targetModuleId}
              onChange={(e) => setTargetModuleId(e.target.value)}
              className={`px-3 py-1.5 rounded-xl border ${inputCls}`}
            >
              {[...SYSTEM_MODULES, ...draftBundle.customModules.map((m) => ({ id: m.id, title: m.name }))].map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
          )}

          {scope === 'role' && (
            <select
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value as SportProRole)}
              className={`px-3 py-1.5 rounded-xl border ${inputCls}`}
            >
              {ALL_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Colors, Fonts, Radius, Spacing, Logo, Banner, Texts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className={`rounded-2xl border p-4 space-y-3 ${cardBg}`}>
          <h3 className="font-display font-bold text-sm flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>Colores, Temas & Logotipos</span>
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              { label: 'Color Primario', key: 'primaryColor' as const },
              { label: 'Color Secundario', key: 'secondaryColor' as const },
              { label: 'Color Acento', key: 'accentColor' as const },
              { label: 'Fondo General', key: 'surfaceBg' as const },
              { label: 'Fondo Tarjetas', key: 'cardBg' as const },
            ].map((fld) => (
              <label key={fld.key} className="space-y-1 block">
                <span className="text-[11px] text-slate-400 block">{fld.label}</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={currentScopeVisual[fld.key] || '#0f172a'}
                    onChange={(e) => patchVisualScope({ [fld.key]: e.target.value })}
                    className="w-9 h-8 rounded-lg border border-white/15 cursor-pointer bg-transparent"
                  />
                  <input
                    type="text"
                    value={currentScopeVisual[fld.key]}
                    onChange={(e) => patchVisualScope({ [fld.key]: e.target.value })}
                    className={`w-full px-2 py-1.5 rounded-lg border font-mono text-[11px] ${inputCls}`}
                  />
                </div>
              </label>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Tema por Defecto</label>
              <select
                value={currentScopeVisual.themeDefault}
                onChange={(e) =>
                  patchVisualScope({ themeDefault: e.target.value as UltraVisualConfig['themeDefault'] })
                }
                className={`w-full px-2.5 py-2 rounded-xl border ${inputCls}`}
              >
                <option value="system">Automático / Usuario</option>
                <option value="dark">Oscuro (Arena Dark)</option>
                <option value="light">Claro (Light Pro)</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Sombras de Tarjetas</label>
              <select
                value={currentScopeVisual.cardShadow}
                onChange={(e) =>
                  patchVisualScope({ cardShadow: e.target.value as UltraVisualConfig['cardShadow'] })
                }
                className={`w-full px-2.5 py-2 rounded-xl border ${inputCls}`}
              >
                <option value="neon">Arena Neon Glow</option>
                <option value="soft">Suave Elevada</option>
                <option value="none">Plana Minimal</option>
              </select>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">URL Logotipo Institucional</label>
              <input
                type="url"
                value={currentScopeVisual.logoUrl}
                onChange={(e) => patchVisualScope({ logoUrl: e.target.value })}
                placeholder="https://... o selecciona de Biblioteca Multimedia"
                className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Imagen de Fondo / Banner Principal</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={currentScopeVisual.bannerImageUrl}
                  onChange={(e) => patchVisualScope({ bannerImageUrl: e.target.value })}
                  placeholder="/assets/aistudio/image_fde1484d.png"
                  className={`flex-1 px-3 py-2 rounded-xl border ${inputCls}`}
                />
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value) patchVisualScope({ bannerImageUrl: e.target.value });
                  }}
                  className={`px-2 py-2 rounded-xl border max-w-[140px] ${inputCls}`}
                >
                  <option value="">Usar Media...</option>
                  {mediaLibrary.map((m) => (
                    <option key={m.id} value={m.url}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Typography, Geometry & Copy */}
        <div className={`rounded-2xl border p-4 space-y-3 ${cardBg}`}>
          <h3 className="font-display font-bold text-sm flex items-center gap-2">
            <Type className="w-4 h-4 text-sky-500" />
            <span>Tipografías, Tamaños, Bordes & Textos</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Fuente Títulos</label>
              <select
                value={currentScopeVisual.displayFont}
                onChange={(e) => patchVisualScope({ displayFont: e.target.value })}
                className={`w-full px-2.5 py-2 rounded-xl border ${inputCls}`}
              >
                {['Manrope', 'Inter', 'Outfit', 'Plus Jakarta Sans', 'Space Grotesk'].map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Fuente Cuerpo</label>
              <select
                value={currentScopeVisual.sansFont}
                onChange={(e) => patchVisualScope({ sansFont: e.target.value })}
                className={`w-full px-2.5 py-2 rounded-xl border ${inputCls}`}
              >
                {['DM Sans', 'Inter', 'Roboto', 'System UI'].map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Alineación</label>
              <select
                value={currentScopeVisual.headerAlign}
                onChange={(e) => patchVisualScope({ headerAlign: e.target.value as UltraVisualConfig['headerAlign'] })}
                className={`w-full px-2.5 py-2 rounded-xl border ${inputCls}`}
              >
                <option value="left">Izquierda</option>
                <option value="center">Centrada</option>
                <option value="right">Derecha</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div>
              <label className="text-[11px] text-slate-400 flex justify-between mb-1">
                <span>Escala Letra</span>
                <span className="font-mono">{Math.round(currentScopeVisual.fontSizeScale * 100)}%</span>
              </label>
              <input
                type="range"
                min={0.85}
                max={1.25}
                step={0.05}
                value={currentScopeVisual.fontSizeScale}
                onChange={(e) => patchVisualScope({ fontSizeScale: Number(e.target.value) })}
                className="w-full"
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400 flex justify-between mb-1">
                <span>Bordes Tarjetas</span>
                <span className="font-mono">{currentScopeVisual.cardBorderRadiusPx}px</span>
              </label>
              <input
                type="range"
                min={0}
                max={28}
                step={2}
                value={currentScopeVisual.cardBorderRadiusPx}
                onChange={(e) => patchVisualScope({ cardBorderRadiusPx: Number(e.target.value) })}
                className="w-full"
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400 flex justify-between mb-1">
                <span>Bordes Botones</span>
                <span className="font-mono">{currentScopeVisual.buttonRadiusPx}px</span>
              </label>
              <input
                type="range"
                min={0}
                max={24}
                step={2}
                value={currentScopeVisual.buttonRadiusPx}
                onChange={(e) => patchVisualScope({ buttonRadiusPx: Number(e.target.value) })}
                className="w-full"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Título Encabezado</label>
              <input
                type="text"
                value={currentScopeVisual.headerTitle}
                onChange={(e) => patchVisualScope({ headerTitle: e.target.value })}
                className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Subtítulo Encabezado</label>
              <input
                type="text"
                value={currentScopeVisual.headerSubtitle}
                onChange={(e) => patchVisualScope({ headerSubtitle: e.target.value })}
                className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] text-slate-400 block mb-1">Pie de Página (Footer)</label>
            <input
              type="text"
              value={currentScopeVisual.footerText}
              onChange={(e) => patchVisualScope({ footerText: e.target.value })}
              className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
            />
          </div>

          {/* Custom text tokens */}
          <div className="pt-2 border-t border-slate-200/70 dark:border-white/[0.06] space-y-2">
            <p className="font-semibold text-[11px] text-slate-400">Textos Personalizados por Clave</p>
            <div className="flex gap-2">
              <input
                type="text"
                value={newTextKey}
                onChange={(e) => setNewTextKey(e.target.value)}
                placeholder="clave (ej. hero_cta)"
                className={`w-1/3 px-2.5 py-1.5 rounded-lg border font-mono ${inputCls}`}
              />
              <input
                type="text"
                value={newTextVal}
                onChange={(e) => setNewTextVal(e.target.value)}
                placeholder="Texto visible..."
                className={`flex-1 px-2.5 py-1.5 rounded-lg border ${inputCls}`}
              />
              <button
                type="button"
                onClick={() => {
                  if (!newTextKey.trim() || !newTextVal.trim()) return;
                  patchVisualScope({
                    customTexts: { ...currentScopeVisual.customTexts, [newTextKey.trim()]: newTextVal.trim() },
                  });
                  setNewTextKey('');
                  setNewTextVal('');
                }}
                className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold cursor-pointer inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Guardar</span>
              </button>
            </div>
            {Object.entries(currentScopeVisual.customTexts).length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(currentScopeVisual.customTexts).map(([k, v]) => (
                  <span
                    key={k}
                    className={`px-2 py-1 rounded-lg border text-[11px] inline-flex items-center gap-1.5 ${inputCls}`}
                  >
                    <strong className="font-mono text-rose-500">{k}:</strong>
                    <span>{v}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Accessibility + Multi-Language Localization */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className={`rounded-2xl border p-4 space-y-3 ${cardBg}`}>
          <h3 className="font-display font-bold text-sm flex items-center gap-2">
            <Eye className="w-4 h-4 text-emerald-500" />
            <span>Accesibilidad & Ergonomía Global</span>
          </h3>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-slate-400 flex justify-between mb-1">
                <span>Multiplicador Texto</span>
                <span className="font-mono">{acc.fontSizeMultiplier.toFixed(2)}x</span>
              </label>
              <input
                type="range"
                min={0.9}
                max={1.4}
                step={0.05}
                value={acc.fontSizeMultiplier}
                onChange={(e) =>
                  updateDraft((prev) => ({
                    ...prev,
                    accessibility: { ...prev.accessibility, fontSizeMultiplier: Number(e.target.value) },
                  }))
                }
                className="w-full"
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400 flex justify-between mb-1">
                <span>Espaciado Interfaces</span>
                <span className="font-mono">{acc.spacingMultiplier.toFixed(2)}x</span>
              </label>
              <input
                type="range"
                min={0.85}
                max={1.3}
                step={0.05}
                value={acc.spacingMultiplier}
                onChange={(e) =>
                  updateDraft((prev) => ({
                    ...prev,
                    accessibility: { ...prev.accessibility, spacingMultiplier: Number(e.target.value) },
                  }))
                }
                className="w-full"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            {[
              { key: 'highContrast' as const, label: 'Modo Alto Contraste' },
              { key: 'reducedMotion' as const, label: 'Reducir Animaciones' },
              { key: 'minTouchTarget44' as const, label: 'Botones Táctiles >= 44px' },
              { key: 'focusRingStrong' as const, label: 'Foco Teclado Reforzado' },
              { key: 'keyboardNavHints' as const, label: 'Etiquetas Lector / Teclado' },
            ].map((chk) => (
              <label
                key={chk.key}
                className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 cursor-pointer ${inputCls}`}
              >
                <span>{chk.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(acc[chk.key])}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      accessibility: { ...prev.accessibility, [chk.key]: e.target.checked },
                    }))
                  }
                />
              </label>
            ))}
          </div>
        </div>

        <div className={`rounded-2xl border p-4 space-y-3 ${cardBg}`}>
          <h3 className="font-display font-bold text-sm flex items-center gap-2">
            <Globe className="w-4 h-4 text-sky-400" />
            <span>Idiomas, Formatos & Diccionario Multi-Idioma</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Idioma Global</label>
              <select
                value={loc.globalDefaultLang}
                onChange={(e) =>
                  updateDraft((prev) => ({
                    ...prev,
                    localization: { ...prev.localization, globalDefaultLang: e.target.value as UltraLangCode },
                  }))
                }
                className={`w-full px-2.5 py-2 rounded-xl border ${inputCls}`}
              >
                <option value="es">Español (ES)</option>
                <option value="en">English (EN)</option>
                <option value="pt">Português (PT)</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Idioma para {activeInstitution.crestInitials}</label>
              <select
                value={loc.byInstitutionLang[activeInstitution.id] ?? loc.globalDefaultLang}
                onChange={(e) =>
                  updateDraft((prev) => ({
                    ...prev,
                    localization: {
                      ...prev.localization,
                      byInstitutionLang: {
                        ...prev.localization.byInstitutionLang,
                        [activeInstitution.id]: e.target.value as UltraLangCode,
                      },
                    },
                  }))
                }
                className={`w-full px-2.5 py-2 rounded-xl border ${inputCls}`}
              >
                <option value="es">Español</option>
                <option value="en">English</option>
                <option value="pt">Português</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Moneda / Fecha</label>
              <div className="flex gap-1.5">
                <select
                  value={loc.currencyFormat}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      localization: {
                        ...prev.localization,
                        currencyFormat: e.target.value as typeof prev.localization.currencyFormat,
                      },
                    }))
                  }
                  className={`w-1/2 px-2 py-2 rounded-xl border font-mono ${inputCls}`}
                >
                  <option value="ARS$">ARS$</option>
                  <option value="USD$">USD$</option>
                  <option value="EUR€">EUR€</option>
                  <option value="BRL$">BRL$</option>
                </select>
                <select
                  value={loc.dateFormat}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      localization: {
                        ...prev.localization,
                        dateFormat: e.target.value as typeof prev.localization.dateFormat,
                      },
                    }))
                  }
                  className={`w-1/2 px-2 py-2 rounded-xl border font-mono ${inputCls}`}
                >
                  <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                  <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                  <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                </select>
              </div>
            </div>
          </div>

          <div className="pt-1 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {(['es', 'en', 'pt'] as UltraLangCode[]).map((lng) => (
                  <button
                    key={lng}
                    type="button"
                    onClick={() => setDictLang(lng)}
                    className={`px-2.5 py-1 rounded-lg border font-mono uppercase cursor-pointer ${
                      dictLang === lng ? 'bg-sky-600 text-white border-sky-500' : inputCls
                    }`}
                  >
                    {lng}
                  </button>
                ))}
              </div>
              {missingKeys.length > 0 && (
                <span className="text-[11px] text-amber-500">
                  {missingKeys.length} clave(s) faltantes en {dictLang.toUpperCase()}
                </span>
              )}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={dictKey}
                onChange={(e) => setDictKey(e.target.value)}
                placeholder="Clave traducción..."
                className={`w-1/3 px-2.5 py-1.5 rounded-lg border font-mono ${inputCls}`}
              />
              <input
                type="text"
                value={dictVal}
                onChange={(e) => setDictVal(e.target.value)}
                placeholder={`Valor en ${dictLang.toUpperCase()}...`}
                className={`flex-1 px-2.5 py-1.5 rounded-lg border ${inputCls}`}
              />
              <button
                type="button"
                onClick={() => {
                  if (!dictKey.trim() || !dictVal.trim()) return;
                  updateDraft((prev) => ({
                    ...prev,
                    localization: {
                      ...prev.localization,
                      dictionaries: {
                        ...prev.localization.dictionaries,
                        [dictLang]: {
                          ...prev.localization.dictionaries[dictLang],
                          [dictKey.trim()]: dictVal.trim(),
                        },
                      },
                    },
                  }));
                  setDictKey('');
                  setDictVal('');
                }}
                className="px-3 py-1.5 rounded-lg bg-sky-600 text-white font-semibold cursor-pointer"
              >
                Agregar
              </button>
            </div>

            <div className="max-h-28 overflow-y-auto space-y-1">
              {Object.entries(loc.dictionaries[dictLang] ?? {}).map(([k, v]) => (
                <div key={k} className={`px-2.5 py-1.5 rounded-lg border flex justify-between gap-2 ${inputCls}`}>
                  <span className="font-mono text-sky-400">{k}</span>
                  <span className="truncate">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
