import React, { useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  Layers,
  Moon,
  Paintbrush,
  Palette,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import {
  VISUAL_THEME_PRESETS,
  buildHexShadeScale,
  mixHexColors,
  type UserVisualPreferences,
} from '../../../lib/userPersonalization';
import type {
  UltraButtonSize,
  UltraCardHoverEffect,
  UltraCardStyle,
  UltraShadowLevel,
  UltraSpacingDensity,
} from '../../../types/ultraEditor';

export interface AutoScheduleConfig {
  enabled: boolean;
  dayStart: string; // HH:MM
  nightStart: string; // HH:MM
  dayPresetId: string;
  nightPresetId: string;
}

const DEFAULT_SCHEDULE: AutoScheduleConfig = {
  enabled: false,
  dayStart: '07:00',
  nightStart: '19:30',
  dayPresetId: 'light_editorial',
  nightPresetId: 'crimson_arena',
};

export function loadAutoScheduleConfig(storageKey: string): AutoScheduleConfig {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return DEFAULT_SCHEDULE;
    const parsed = JSON.parse(raw) as Partial<AutoScheduleConfig>;
    return {
      enabled: Boolean(parsed.enabled),
      dayStart: typeof parsed.dayStart === 'string' ? parsed.dayStart : DEFAULT_SCHEDULE.dayStart,
      nightStart: typeof parsed.nightStart === 'string' ? parsed.nightStart : DEFAULT_SCHEDULE.nightStart,
      dayPresetId:
        typeof parsed.dayPresetId === 'string' ? parsed.dayPresetId : DEFAULT_SCHEDULE.dayPresetId,
      nightPresetId:
        typeof parsed.nightPresetId === 'string'
          ? parsed.nightPresetId
          : DEFAULT_SCHEDULE.nightPresetId,
    };
  } catch {
    return DEFAULT_SCHEDULE;
  }
}

export function saveAutoScheduleConfig(storageKey: string, cfg: AutoScheduleConfig): void {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(cfg));
  } catch {
    // ignore storage errors
  }
}

const BANNER_GRADIENTS: Array<{ name: string; start: string; end: string }> = [
  { name: 'Estadio Carmesí', start: '#0F172A', end: '#991B1B' },
  { name: 'Nocturno Zafiro', start: '#090D1F', end: '#1D4ED8' },
  { name: 'Bosque Olímpico', start: '#081C15', end: '#15803D' },
  { name: 'Atardecer Arena', start: '#1F130B', end: '#C2410C' },
  { name: 'Oro Campeón', start: '#18140C', end: '#B45309' },
  { name: 'Violeta Técnico', start: '#110B22', end: '#6D28D9' },
  { name: 'Pacífico Cian', start: '#061B26', end: '#0891B2' },
  { name: 'Borgoña Ejecutivo', start: '#1A0A0F', end: '#881337' },
  { name: 'Titanio Puro', start: '#0F172A', end: '#475569' },
  { name: 'Pulso Magenta', start: '#1E081C', end: '#BE185D' },
  { name: 'Ciber Lima', start: '#0E1907', end: '#4D7C0F' },
  { name: 'Blaugrana Noche', start: '#0D2159', end: '#8B1538' },
];

const UI_MOODS: Array<{
  id: string;
  name: string;
  description: string;
  patch: {
    cardStyle: UltraCardStyle;
    cardBorderRadiusPx: number;
    cardBorderWidthPx: number;
    cardShadow: UltraShadowLevel;
    cardHoverEffect: UltraCardHoverEffect;
    buttonRadiusPx: number;
    buttonSize: UltraButtonSize;
    spacingDensity: UltraSpacingDensity;
  };
}> = [
  {
    id: 'compact_analytic',
    name: 'Compacto Analítico',
    description: 'Bordes finos, radios cortos y mayor densidad para tablas y datos.',
    patch: {
      cardStyle: 'editorial',
      cardBorderRadiusPx: 8,
      cardBorderWidthPx: 1,
      cardShadow: 'none',
      cardHoverEffect: 'none',
      buttonRadiusPx: 6,
      buttonSize: 'xs',
      spacingDensity: 'compact',
    },
  },
  {
    id: 'modern_glass',
    name: 'Cristal Moderno',
    description: 'Superficies translúcidas con curvas suaves y elevación sutil.',
    patch: {
      cardStyle: 'glass',
      cardBorderRadiusPx: 20,
      cardBorderWidthPx: 1,
      cardShadow: 'md',
      cardHoverEffect: 'lift',
      buttonRadiusPx: 14,
      buttonSize: 'sm',
      spacingDensity: 'normal',
    },
  },
  {
    id: 'editorial_clean',
    name: 'Editorial Limpio',
    description: 'Jerarquía sobria, espaciado amplio y lectura descansada.',
    patch: {
      cardStyle: 'editorial',
      cardBorderRadiusPx: 12,
      cardBorderWidthPx: 1,
      cardShadow: 'sm',
      cardHoverEffect: 'lift',
      buttonRadiusPx: 10,
      buttonSize: 'md',
      spacingDensity: 'relaxed',
    },
  },
  {
    id: 'stadium_bold',
    name: 'Estadio Audaz',
    description: 'Efecto neón, sombras intensas y respuesta táctil con zoom.',
    patch: {
      cardStyle: 'neon',
      cardBorderRadiusPx: 16,
      cardBorderWidthPx: 2,
      cardShadow: 'glow',
      cardHoverEffect: 'scale',
      buttonRadiusPx: 12,
      buttonSize: 'md',
      spacingDensity: 'normal',
    },
  },
  {
    id: 'soft_minimal',
    name: 'Suave Minimal',
    description: 'Bloques sólidos mate, curvas redondeadas y cero ruido visual.',
    patch: {
      cardStyle: 'solid',
      cardBorderRadiusPx: 24,
      cardBorderWidthPx: 1,
      cardShadow: 'sm',
      cardHoverEffect: 'lift',
      buttonRadiusPx: 20,
      buttonSize: 'sm',
      spacingDensity: 'relaxed',
    },
  },
  {
    id: 'pro_outlined',
    name: 'Contorno Pro',
    description: 'Marcos marcados de 2px ideales para pantallas táctiles y tablets.',
    patch: {
      cardStyle: 'bordered',
      cardBorderRadiusPx: 12,
      cardBorderWidthPx: 2,
      cardShadow: 'none',
      cardHoverEffect: 'glow',
      buttonRadiusPx: 10,
      buttonSize: 'lg',
      spacingDensity: 'normal',
    },
  },
];

const SHADE_KEYS = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'] as const;

interface UniverseDesignLabTabProps {
  activeAccent: string;
  activePrimary: string;
  activeSecondary: string;
  activeBannerStart: string;
  activeBannerEnd: string;
  buttonRadiusPx: number;
  schedule: AutoScheduleConfig;
  onChangeSchedule: (next: AutoScheduleConfig) => void;
  onApplyPreset: (presetId: string) => void;
  onPatchVisual: (patch: UserVisualPreferences, opts?: { syncTheme?: boolean }) => void;
  onToast: (msg: string) => void;
}

export const UniverseDesignLabTab: React.FC<UniverseDesignLabTabProps> = ({
  activeAccent,
  activePrimary,
  activeSecondary,
  activeBannerStart,
  activeBannerEnd,
  buttonRadiusPx,
  schedule,
  onChangeSchedule,
  onApplyPreset,
  onPatchVisual,
  onToast,
}) => {
  const [scaleBaseHex, setScaleBaseHex] = useState(activeAccent);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [mixA, setMixA] = useState(activeAccent);
  const [mixB, setMixB] = useState(activeSecondary);
  const [mixRatio, setMixRatio] = useState(50);

  const shadeScale = useMemo(() => buildHexShadeScale(scaleBaseHex), [scaleBaseHex]);
  const mixedHex = useMemo(() => mixHexColors(mixA, mixB, 1 - mixRatio / 100), [mixA, mixB, mixRatio]);

  const lightPresets = useMemo(
    () => VISUAL_THEME_PRESETS.filter((p) => p.themeMode === 'light'),
    []
  );
  const darkPresets = useMemo(
    () => VISUAL_THEME_PRESETS.filter((p) => p.themeMode === 'dark'),
    []
  );

  const handleCopyHex = async (hex: string, key: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1200);
      onToast(`Color ${hex} copiado.`);
    } catch {
      onToast('No se pudo copiar.');
    }
  };

  const applyScheduleNow = () => {
    const now = new Date();
    const curMin = now.getHours() * 60 + now.getMinutes();
    const [dh, dm] = schedule.dayStart.split(':').map(Number);
    const [nh, nm] = schedule.nightStart.split(':').map(Number);
    const dayMin = (dh || 7) * 60 + (dm || 0);
    const nightMin = (nh || 19) * 60 + (nm || 30);
    const isDay =
      dayMin < nightMin
        ? curMin >= dayMin && curMin < nightMin
        : curMin >= dayMin || curMin < nightMin;
    const targetPresetId = isDay ? schedule.dayPresetId : schedule.nightPresetId;
    onApplyPreset(targetPresetId);
    onToast(
      `Horario actual: modo ${isDay ? 'Día' : 'Noche'} aplicado.`
    );
  };

  return (
    <div className="space-y-4 text-xs">
      {/* 1. Perfiles Rápidos de Interfaz (UI Moods) */}
      <div className="sp-card p-5 space-y-3.5">
        <div>
          <h3 className="font-display text-sm font-bold flex items-center gap-2">
            <Layers className="w-4 h-4" style={{ color: activeAccent }} />
            Estilos Rápidos de Interfaz (sin cambiar tus colores)
          </h3>
          <p className="text-[var(--sp-text-muted)] mt-0.5">
            Ajusta curvatura, sombras, grosor de borde, tamaño de botones y densidad en un solo clic manteniendo tu paleta actual.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {UI_MOODS.map((mood) => (
            <button
              key={mood.id}
              type="button"
              onClick={() => {
                onPatchVisual({ enabled: true, ...mood.patch });
                onToast(`Estilo de interfaz "${mood.name}" aplicado.`);
              }}
              className="text-left p-3.5 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface)] hover:border-[var(--sp-accent)] transition cursor-pointer flex flex-col justify-between gap-2"
            >
              <div>
                <p className="font-display font-bold text-xs">{mood.name}</p>
                <p className="text-[11px] text-[var(--sp-text-muted)] mt-0.5 leading-snug">
                  {mood.description}
                </p>
              </div>
              <p className="font-mono text-[10px] text-[var(--sp-text-muted)] tabular-nums">
                {mood.patch.cardStyle} · {mood.patch.cardBorderRadiusPx}px · {mood.patch.spacingDensity}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* 2. Galería de Degradados para Encabezados */}
      <div className="sp-card p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-bold flex items-center gap-2">
              <Paintbrush className="w-4 h-4" style={{ color: activeAccent }} />
              Degradados Listos para Encabezados
            </h3>
            <p className="text-[var(--sp-text-muted)] mt-0.5">
              Cambia el banner principal de toda la aplicación con 12 combinaciones deportivas de alto contraste.
            </p>
          </div>
          <span className="font-mono text-[10px] text-[var(--sp-text-muted)] tabular-nums">
            {activeBannerStart} → {activeBannerEnd}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {BANNER_GRADIENTS.map((g) => {
            const isActive =
              activeBannerStart.toLowerCase() === g.start.toLowerCase() &&
              activeBannerEnd.toLowerCase() === g.end.toLowerCase();
            return (
              <button
                key={g.name}
                type="button"
                onClick={() => {
                  onPatchVisual({ enabled: true, bannerStartColor: g.start, bannerEndColor: g.end });
                  onToast(`Degradado "${g.name}" aplicado.`);
                }}
                className={`group rounded-xl overflow-hidden border text-left cursor-pointer transition ${
                  isActive
                    ? 'ring-2 ring-[var(--sp-accent)] border-[var(--sp-accent)]'
                    : 'border-[var(--sp-border)] hover:border-[var(--sp-border-strong)]'
                }`}
              >
                <div
                  className="h-12 w-full flex items-end justify-between px-2.5 py-1.5"
                  style={{ background: `linear-gradient(115deg, ${g.start} 0%, ${g.end} 100%)` }}
                >
                  <span className="text-[10px] font-semibold text-white truncate drop-shadow-xs">
                    {g.name}
                  </span>
                  {isActive && <Check className="w-3.5 h-3.5 text-white shrink-0" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Escala de Tonos 50–950 */}
      <div className="sp-card p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-bold flex items-center gap-2">
              <Palette className="w-4 h-4" style={{ color: activeAccent }} />
              Generador de Escala de Tonos (50–950)
            </h3>
            <p className="text-[var(--sp-text-muted)] mt-0.5">
              Clic en cualquier tono para copiar su código hexadecimal.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={scaleBaseHex}
              onChange={(e) => setScaleBaseHex(e.target.value.toUpperCase())}
              className="w-8 h-8 rounded-lg border border-[var(--sp-border)] bg-transparent cursor-pointer"
              title="Elegir color base"
            />
            <button
              type="button"
              onClick={() => setScaleBaseHex(activeAccent)}
              className="px-2.5 py-1.5 rounded-lg border border-[var(--sp-border-strong)] text-[10px] font-semibold cursor-pointer hover:border-[var(--sp-accent)]"
            >
              Usar Acento Actual
            </button>
          </div>
        </div>

        <div className="grid grid-cols-6 sm:grid-cols-11 gap-1.5">
          {SHADE_KEYS.map((key) => {
            const hex = shadeScale[key];
            const darkText = Number(key) <= 400;
            return (
              <button
                key={key}
                type="button"
                onClick={() => void handleCopyHex(hex, key)}
                className="group rounded-xl overflow-hidden border border-[var(--sp-border)] cursor-pointer transition hover:-translate-y-0.5"
                title={`Copiar ${hex}`}
              >
                <div
                  className="h-12 flex items-center justify-center"
                  style={{ backgroundColor: hex, color: darkText ? '#0F172A' : '#FFFFFF' }}
                >
                  {copiedKey === key ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3 h-3 opacity-0 group-hover:opacity-90 transition-opacity" />
                  )}
                </div>
                <div className="px-1 py-1 text-center bg-[var(--sp-surface)]">
                  <p className="font-mono text-[9px] font-bold tabular-nums">{key}</p>
                  <p className="font-mono text-[8px] text-[var(--sp-text-muted)] truncate">
                    {hex.replace('#', '')}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Mezclador de 2 Colores */}
      <div className="sp-card p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-bold flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4" style={{ color: activeAccent }} />
              Mezclador de 2 Colores
            </h3>
            <p className="text-[var(--sp-text-muted)] mt-0.5">
              Combina dos tonos en cualquier proporción y aplícalo directo a tu tema.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setMixA(activePrimary);
              setMixB(activeSecondary);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-[var(--sp-border-strong)] text-[10px] font-semibold cursor-pointer hover:border-[var(--sp-accent)]"
          >
            Primario + Secundario
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={mixA}
              onChange={(e) => setMixA(e.target.value.toUpperCase())}
              className="w-10 h-9 rounded-lg border border-[var(--sp-border)] bg-transparent cursor-pointer"
            />
            <span className="font-mono text-[11px]">{mixA}</span>
          </div>

          <div className="flex-1 min-w-[140px] space-y-1">
            <input
              type="range"
              min={0}
              max={100}
              value={mixRatio}
              onChange={(e) => setMixRatio(Number(e.target.value))}
              className="w-full accent-rose-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-[var(--sp-text-muted)] font-mono tabular-nums">
              <span>{100 - mixRatio}% Color A</span>
              <span>{mixRatio}% Color B</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px]">{mixB}</span>
            <input
              type="color"
              value={mixB}
              onChange={(e) => setMixB(e.target.value.toUpperCase())}
              className="w-10 h-9 rounded-lg border border-[var(--sp-border)] bg-transparent cursor-pointer"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface)]">
          <div className="flex items-center gap-2.5">
            <span
              className="w-10 h-10 rounded-xl border border-black/15 shadow-xs"
              style={{ backgroundColor: mixedHex }}
            />
            <div>
              <p className="font-mono font-bold text-xs">{mixedHex}</p>
              <p className="text-[10px] text-[var(--sp-text-muted)]">Resultado de la mezcla</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleCopyHex(mixedHex, 'mix')}
              className="px-2.5 py-1.5 rounded-lg border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] text-[11px] font-semibold cursor-pointer hover:border-[var(--sp-accent)]"
            >
              Copiar Hex
            </button>
            <button
              type="button"
              onClick={() => {
                onPatchVisual({ enabled: true, accentColor: mixedHex });
                onToast(`Color ${mixedHex} aplicado como Acento.`);
              }}
              style={{ backgroundColor: mixedHex, borderRadius: `${buttonRadiusPx}px` }}
              className="px-3 py-1.5 text-white text-[11px] font-semibold cursor-pointer"
            >
              Usar como Acento
            </button>
            <button
              type="button"
              onClick={() => {
                onPatchVisual({ enabled: true, primaryColor: mixedHex });
                onToast(`Color ${mixedHex} aplicado como Primario.`);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] text-[11px] font-semibold cursor-pointer hover:border-[var(--sp-accent)]"
            >
              Usar Primario
            </button>
            <button
              type="button"
              onClick={() => {
                onPatchVisual({ enabled: true, secondaryColor: mixedHex });
                onToast(`Color ${mixedHex} aplicado como Secundario.`);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] text-[11px] font-semibold cursor-pointer hover:border-[var(--sp-accent)]"
            >
              Usar Secundario
            </button>
          </div>
        </div>
      </div>

      {/* 5. Programador Automático Día / Noche */}
      <div className="sp-card p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-bold flex items-center gap-2">
              <Clock className="w-4 h-4" style={{ color: activeAccent }} />
              Programador Automático Día / Noche
            </h3>
            <p className="text-[var(--sp-text-muted)] mt-0.5">
              Define una paleta clara para el día y otra oscura para la noche; cambia según el horario mientras usas el diseñador o con el botón de prueba.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 font-semibold cursor-pointer select-none">
            <input
              type="checkbox"
              checked={schedule.enabled}
              onChange={(e) => onChangeSchedule({ ...schedule, enabled: e.target.checked })}
              className="w-4 h-4 accent-rose-600 cursor-pointer"
            />
            <span>{schedule.enabled ? 'Activo' : 'Inactivo'}</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface)] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold inline-flex items-center gap-1.5">
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                Modo Día
              </span>
              <input
                type="time"
                value={schedule.dayStart}
                onChange={(e) => onChangeSchedule({ ...schedule, dayStart: e.target.value })}
                className="px-2 py-1 rounded-lg border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] font-mono text-[11px] tabular-nums"
              />
            </div>
            <select
              value={schedule.dayPresetId}
              onChange={(e) => onChangeSchedule({ ...schedule, dayPresetId: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] text-xs"
            >
              {lightPresets.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-surface)] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold inline-flex items-center gap-1.5">
                <Moon className="w-3.5 h-3.5 text-sky-400" />
                Modo Noche
              </span>
              <input
                type="time"
                value={schedule.nightStart}
                onChange={(e) => onChangeSchedule({ ...schedule, nightStart: e.target.value })}
                className="px-2 py-1 rounded-lg border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] font-mono text-[11px] tabular-nums"
              />
            </div>
            <select
              value={schedule.nightPresetId}
              onChange={(e) => onChangeSchedule({ ...schedule, nightPresetId: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] text-xs"
            >
              {darkPresets.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={applyScheduleNow}
            style={{ backgroundColor: activeAccent, borderRadius: `${buttonRadiusPx}px` }}
            className="px-3.5 py-2 text-white font-semibold cursor-pointer whitespace-nowrap"
          >
            Probar Horario Actual Ahora
          </button>
        </div>
      </div>
    </div>
  );
};
