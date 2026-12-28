import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Lock,
  Palette,
  Play,
  RotateCcw,
  Save,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import { appInitializer } from '../../../lib/startup/AppInitializer';
import {
  DEFAULT_SPLASH_CONFIG,
  OFFICIAL_SPLASH_PALETTE,
  publishSplashConfig,
  sanitizeSplashConfig,
} from '../../../lib/startup/SplashConfigService';
import {
  InitSnapshot,
  SplashPaletteColors,
  SplashScreenConfig,
  SplashStartupMode,
} from '../../../types/startup';
import { SplashScreen } from '../../startup/SplashScreen';

const COLOR_FIELDS: Array<{ key: keyof SplashPaletteColors; label: string }> = [
  { key: 'bgDeep', label: 'Negro Profundo' },
  { key: 'bgCharcoal', label: 'Negro Carbón' },
  { key: 'bgSecondary', label: 'Negro Secundario' },
  { key: 'redDark', label: 'Rojo Oscuro' },
  { key: 'redIntense', label: 'Rojo Intenso' },
  { key: 'redLuminous', label: 'Rojo Luminoso' },
  { key: 'textWhite', label: 'Blanco' },
];

const SIMULATED_STEPS: Array<{ progress: number; message: string }> = [
  { progress: 12, message: 'Iniciando plataforma...' },
  { progress: 28, message: 'Conectando con el servidor...' },
  { progress: 44, message: 'Verificando sesión...' },
  { progress: 60, message: 'Cargando permisos...' },
  { progress: 74, message: 'Inicializando módulos...' },
  { progress: 86, message: 'Sincronizando información...' },
  { progress: 94, message: 'Preparando entorno...' },
  { progress: 100, message: 'Sistema listo.' },
];

export const SuperadminSplashCustomizer: React.FC = () => {
  const { effectiveRole, user, theme, logAudit } = useSportPro();
  const isDark = theme === 'dark';

  const [publishedConfig, setPublishedConfig] = useState<SplashScreenConfig>(
    () => appInitializer.getSnapshot().config
  );
  const [draft, setDraft] = useState<SplashScreenConfig>(
    () => appInitializer.getSnapshot().config
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [previewSeq, setPreviewSeq] = useState(1);
  const [previewStepIdx, setPreviewStepIdx] = useState(SIMULATED_STEPS.length - 1);

  useEffect(() => {
    const unsub = appInitializer.subscribe((snap) => {
      setPublishedConfig(snap.config);
    });
    return () => unsub();
  }, []);

  // Animate preview progress steps whenever previewSeq replays
  useEffect(() => {
    setPreviewStepIdx(0);
    const timers: number[] = [];
    const totalMs = Math.max(1200, draft.durationMs);
    SIMULATED_STEPS.forEach((_, idx) => {
      if (idx === 0) return;
      const delay = Math.round((idx / (SIMULATED_STEPS.length - 1)) * Math.min(totalMs, 2800));
      const t = window.setTimeout(() => setPreviewStepIdx(idx), delay);
      timers.push(t);
    });
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [previewSeq, draft.durationMs]);

  const previewSnapshot = useMemo<InitSnapshot>(() => {
    const base = appInitializer.getSnapshot();
    const step = SIMULATED_STEPS[previewStepIdx] ?? SIMULATED_STEPS[SIMULATED_STEPS.length - 1];
    const ready = previewStepIdx === SIMULATED_STEPS.length - 1;
    return {
      ...base,
      status: ready ? 'READY' : 'LOADING',
      progress: step.progress,
      currentMessage: step.message,
      errorSummary: null,
      config: sanitizeSplashConfig(draft),
    };
  }, [draft, previewStepIdx]);

  if (effectiveRole !== 'Superadmin') {
    return (
      <div
        className={`rounded-2xl border p-8 text-center space-y-3 ${
          isDark
            ? 'bg-[#0E131D] border-rose-500/30 text-slate-200'
            : 'bg-white border-rose-200 text-slate-900'
        }`}
      >
        <div className="w-12 h-12 rounded-2xl bg-rose-600/15 text-rose-500 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-extrabold">Sección Exclusiva del Superadministrador</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          Solo la cuenta Superadmin verificada puede configurar la pantalla de inicio global de la plataforma.
        </p>
      </div>
    );
  }

  const cardCls = isDark
    ? 'bg-[#0E131D] border-white/[0.08] text-slate-100'
    : 'bg-white border-slate-200/90 text-slate-900 shadow-xs';
  const inputCls = isDark
    ? 'bg-[#090C12] border-white/[0.1] text-slate-100 placeholder:text-slate-500'
    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400';

  const handleSavePublish = async () => {
    if (!user?.uid) {
      setFeedback({ type: 'err', text: 'Necesitás una sesión verificada de Superadmin para publicar.' });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const saved = await publishSplashConfig(
        draft,
        user.uid,
        user.displayName || user.email || 'Superadmin'
      );
      setDraft(saved);
      setPublishedConfig(saved);
      appInitializer.applyLiveConfig(saved);
      logAudit(
        'Personalización de Pantalla de Inicio',
        'superadmin_splash',
        `Publicada versión v${saved.version} (${saved.platformName}).`
      );
      setFeedback({
        type: 'ok',
        text: `Configuración publicada en vivo (v${saved.version}) y sincronizada para todos los dispositivos.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text:
          err instanceof Error && err.message
            ? err.message
            : 'No se pudo publicar la configuración. Verificá tu sesión de Superadmin.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleResetOfficial = () => {
    setDraft({
      ...DEFAULT_SPLASH_CONFIG,
      version: publishedConfig.version,
    });
    setPreviewSeq((n) => n + 1);
    setFeedback({
      type: 'ok',
      text: 'Valores oficiales restaurados en el borrador. Pulsá Guardar y Publicar para aplicarlos.',
    });
  };

  const updateDraftColor = (key: keyof SplashPaletteColors, value: string) => {
    setDraft((prev) => ({
      ...prev,
      colors: {
        ...prev.colors,
        [key]: value,
      },
    }));
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Sparkles className="w-4 h-4 text-rose-500 shrink-0" />
            <h2 className="font-display text-base sm:text-lg font-extrabold tracking-tight uppercase">
              Personalización de Pantalla de Inicio
            </h2>
            <span className="font-mono text-[11px] text-slate-400 tabular-nums">
              Publicado v{publishedConfig.version}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Configurá la presentación cinematográfica, identidad oficial, paleta y secuencia inteligente de arranque para todos los usuarios.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleResetOfficial}
            className={`px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              isDark
                ? 'bg-[#090C12] border-white/[0.1] text-slate-300 hover:border-rose-500/40'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Valores Oficiales</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSavePublish()}
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-colors shadow-sm shadow-rose-600/25"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Publicando...' : 'Guardar y Publicar'}</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs flex items-center gap-2.5 ${
            feedback.type === 'ok'
              ? isDark
                ? 'bg-emerald-950/30 border-emerald-500/35 text-emerald-300'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : isDark
              ? 'bg-rose-950/30 border-rose-500/40 text-rose-300'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Main Split: Controls + Live Interactive Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Controls Column */}
        <div className="xl:col-span-6 space-y-4">
          {/* 1. Activation & Startup Behavior */}
          <div className={`rounded-2xl border p-4 space-y-4 ${cardCls}`}>
            <div className="flex items-center gap-2 border-b border-slate-200 dark:border-white/[0.06] pb-2.5">
              <Sliders className="w-4 h-4 text-rose-500" />
              <h3 className="text-xs font-extrabold uppercase tracking-wider">
                Comportamiento y Secuencia de Inicio
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-white/[0.08] cursor-pointer">
                <div>
                  <p className="text-xs font-semibold">Pantalla de inicio activa</p>
                  <p className="text-[11px] text-slate-400">Mostrar al abrir o recargar</p>
                </div>
                <input
                  type="checkbox"
                  checked={draft.enabled}
                  onChange={(e) => setDraft((p) => ({ ...p, enabled: e.target.checked }))}
                  className="w-4 h-4 accent-rose-600"
                />
              </label>

              <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-white/[0.08] cursor-pointer">
                <div>
                  <p className="text-xs font-semibold">Animaciones cinematográficas</p>
                  <p className="text-[11px] text-slate-400">Revelación progresiva 60fps</p>
                </div>
                <input
                  type="checkbox"
                  checked={draft.animationsEnabled}
                  onChange={(e) => setDraft((p) => ({ ...p, animationsEnabled: e.target.checked }))}
                  className="w-4 h-4 accent-rose-600"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Modo de transición al finalizar carga
                </label>
                <select
                  value={draft.behavior.startupMode}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      behavior: {
                        ...p.behavior,
                        startupMode: e.target.value as SplashStartupMode,
                      },
                    }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                >
                  <option value="require_enter">Esperar clic en INGRESAR</option>
                  <option value="auto_if_authenticated">Auto-ingresar si hay sesión activa</option>
                  <option value="auto_continue">Continuar automáticamente al estar listo</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-semibold text-slate-400">
                    Duración de secuencia
                  </label>
                  <span className="font-mono text-[11px] text-rose-500 tabular-nums">
                    {(draft.durationMs / 1000).toFixed(1)}s
                  </span>
                </div>
                <input
                  type="range"
                  min={1400}
                  max={8000}
                  step={200}
                  value={draft.durationMs}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, durationMs: Number(e.target.value) }))
                  }
                  className="w-full accent-rose-600 cursor-pointer"
                />
              </div>
            </div>

            <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-white/[0.08] cursor-pointer">
              <div>
                <p className="text-xs font-semibold">Omitir tras primera apertura en la misma pestaña</p>
                <p className="text-[11px] text-slate-400">
                  La navegación interna entre módulos nunca repite el inicio; esta opción también lo omite al recargar dentro de la misma pestaña.
                </p>
              </div>
              <input
                type="checkbox"
                checked={draft.behavior.playOncePerSession}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    behavior: { ...p.behavior, playOncePerSession: e.target.checked },
                  }))
                }
                className="w-4 h-4 accent-rose-600 shrink-0"
              />
            </label>
          </div>

          {/* 2. Brand Identity, Logo & Copy */}
          <div className={`rounded-2xl border p-4 space-y-3.5 ${cardCls}`}>
            <div className="flex items-center gap-2 border-b border-slate-200 dark:border-white/[0.06] pb-2.5">
              <Sparkles className="w-4 h-4 text-rose-500" />
              <h3 className="text-xs font-extrabold uppercase tracking-wider">
                Logotipo, Nombre y Mensajes
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Logotipo en presentación
                </label>
                <select
                  value={draft.logoMode}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      logoMode: e.target.value as 'official' | 'custom_url',
                    }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                >
                  <option value="official">Escudo Oficial SPORTPRO UNIVERSE</option>
                  <option value="custom_url">URL de imagen segura personalizada</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Texto del botón principal
                </label>
                <input
                  type="text"
                  maxLength={32}
                  value={draft.ui.enterButtonLabel}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      ui: { ...p.ui, enterButtonLabel: e.target.value },
                    }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                />
              </div>
            </div>

            {draft.logoMode === 'custom_url' && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  URL del logotipo (https:// o /assets/)
                </label>
                <input
                  type="url"
                  maxLength={500}
                  placeholder="https://... o /assets/..."
                  value={draft.customLogoUrl}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, customLogoUrl: e.target.value }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                />
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Nombre de la plataforma
              </label>
              <input
                type="text"
                maxLength={100}
                value={draft.platformName}
                onChange={(e) => setDraft((p) => ({ ...p, platformName: e.target.value }))}
                className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Eslogan institucional
              </label>
              <input
                type="text"
                maxLength={160}
                value={draft.slogan}
                onChange={(e) => setDraft((p) => ({ ...p, slogan: e.target.value }))}
                className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Mensaje de bienvenida
              </label>
              <input
                type="text"
                maxLength={200}
                value={draft.welcomeMessage}
                onChange={(e) => setDraft((p) => ({ ...p, welcomeMessage: e.target.value }))}
                className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}
              />
            </div>
          </div>

          {/* 3. Palette & Atmospheric Effects */}
          <div className={`rounded-2xl border p-4 space-y-4 ${cardCls}`}>
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-white/[0.06] pb-2.5">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-rose-500" />
                <h3 className="text-xs font-extrabold uppercase tracking-wider">
                  Paleta Obsidian &amp; Crimson y Efectos
                </h3>
              </div>
              <button
                type="button"
                onClick={() =>
                  setDraft((p) => ({ ...p, colors: { ...OFFICIAL_SPLASH_PALETTE } }))
                }
                className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
              >
                Restaurar paleta oficial
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {COLOR_FIELDS.map(({ key, label }) => (
                <div
                  key={key}
                  className="p-2 rounded-xl border border-slate-200 dark:border-white/[0.08] space-y-1.5"
                >
                  <span className="block text-[10px] font-semibold text-slate-400 truncate">
                    {label}
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={draft.colors[key]}
                      onChange={(e) => updateDraftColor(key, e.target.value.toUpperCase())}
                      className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent p-0"
                    />
                    <input
                      type="text"
                      maxLength={7}
                      value={draft.colors[key]}
                      onChange={(e) => updateDraftColor(key, e.target.value.toUpperCase())}
                      className={`w-full px-2 py-1 rounded-lg border font-mono text-[11px] ${inputCls}`}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
              {[
                {
                  label: 'Partículas rojas',
                  checked: draft.effects.particles,
                  onChange: (v: boolean) =>
                    setDraft((p) => ({ ...p, effects: { ...p.effects, particles: v } })),
                },
                {
                  label: 'Rayos y ondas de luz',
                  checked: draft.effects.lightRays,
                  onChange: (v: boolean) =>
                    setDraft((p) => ({ ...p, effects: { ...p.effects, lightRays: v } })),
                },
                {
                  label: 'Humo y profundidad 3D',
                  checked: draft.effects.smokeDepth,
                  onChange: (v: boolean) =>
                    setDraft((p) => ({ ...p, effects: { ...p.effects, smokeDepth: v } })),
                },
                {
                  label: 'Destello rojo final',
                  checked: draft.effects.redFlash,
                  onChange: (v: boolean) =>
                    setDraft((p) => ({ ...p, effects: { ...p.effects, redFlash: v } })),
                },
                {
                  label: 'Barra de progreso',
                  checked: draft.ui.showProgressBar,
                  onChange: (v: boolean) =>
                    setDraft((p) => ({ ...p, ui: { ...p.ui, showProgressBar: v } })),
                },
                {
                  label: 'Porcentaje real (%)',
                  checked: draft.ui.showPercentage,
                  onChange: (v: boolean) =>
                    setDraft((p) => ({ ...p, ui: { ...p.ui, showPercentage: v } })),
                },
                {
                  label: 'Botón INGRESAR',
                  checked: draft.ui.showEnterButton,
                  onChange: (v: boolean) =>
                    setDraft((p) => ({ ...p, ui: { ...p.ui, showEnterButton: v } })),
                },
              ].map((toggle) => (
                <label
                  key={toggle.label}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/[0.08] text-xs cursor-pointer"
                >
                  <span className="truncate font-medium">{toggle.label}</span>
                  <input
                    type="checkbox"
                    checked={toggle.checked}
                    onChange={(e) => toggle.onChange(e.target.checked)}
                    className="w-4 h-4 accent-rose-600 shrink-0"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Live Interactive Preview Column */}
        <div className="xl:col-span-6 space-y-3 xl:sticky xl:top-20">
          <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-rose-500" />
                <h3 className="text-xs font-extrabold uppercase tracking-wider">
                  Vista Previa Cinematográfica en Vivo
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewSeq((n) => n + 1)}
                className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Reproducir Secuencia</span>
              </button>
            </div>

            <SplashScreen
              embedded
              sequenceKey={previewSeq}
              snapshot={previewSnapshot}
              onEnter={() => setPreviewSeq((n) => n + 1)}
              onRetry={() => setPreviewSeq((n) => n + 1)}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
