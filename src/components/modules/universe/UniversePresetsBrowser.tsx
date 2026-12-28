import React, { useMemo, useState } from 'react';
import { Check, Moon, Search, Shuffle, Star, Sun, X } from 'lucide-react';
import {
  THEME_PRESET_CATEGORIES,
  type ThemePresetCategory,
} from '../../../data/universeThemePresets';
import {
  VISUAL_THEME_PRESETS,
  type UserVisualPreferences,
  type VisualThemePreset,
} from '../../../lib/userPersonalization';

type ModeFilter = 'all' | 'dark' | 'light' | 'favorites';

interface UniversePresetsBrowserProps {
  userVisualPrefs: UserVisualPreferences;
  activeAccent: string;
  buttonRadiusPx: number;
  favoriteIds: string[];
  recentIds: string[];
  onToggleFavorite: (presetId: string) => void;
  onApplyPreset: (presetId: string) => void;
}

const CATEGORY_LABEL_MAP = new Map<ThemePresetCategory, string>(
  THEME_PRESET_CATEGORIES.map((c) => [c.id, c.label])
);

export const UniversePresetsBrowser: React.FC<UniversePresetsBrowserProps> = ({
  userVisualPrefs,
  activeAccent,
  buttonRadiusPx,
  favoriteIds,
  recentIds,
  onToggleFavorite,
  onApplyPreset,
}) => {
  const [search, setSearch] = useState('');
  const [modeFilter, setModeFilter] = useState<ModeFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ThemePresetCategory>('all');
  const [cardStyleFilter, setCardStyleFilter] = useState<string>('all');

  const favSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  const recentPresets = useMemo(
    () =>
      recentIds
        .map((id) => VISUAL_THEME_PRESETS.find((p) => p.id === id))
        .filter((p): p is VisualThemePreset => Boolean(p))
        .slice(0, 6),
    [recentIds]
  );

  const countsByCategory = useMemo(() => {
    const map = new Map<ThemePresetCategory, number>();
    for (const p of VISUAL_THEME_PRESETS) {
      if (!p.category) continue;
      map.set(p.category, (map.get(p.category) ?? 0) + 1);
    }
    return map;
  }, []);

  const darkCount = useMemo(
    () => VISUAL_THEME_PRESETS.filter((p) => p.themeMode === 'dark').length,
    []
  );
  const lightCount = VISUAL_THEME_PRESETS.length - darkCount;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return VISUAL_THEME_PRESETS.filter((p) => {
      if (modeFilter === 'dark' && p.themeMode !== 'dark') return false;
      if (modeFilter === 'light' && p.themeMode !== 'light') return false;
      if (modeFilter === 'favorites' && !favSet.has(p.id)) return false;
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (cardStyleFilter !== 'all' && p.cardStyle !== cardStyleFilter) return false;
      if (q) {
        const catLabel = p.category ? CATEGORY_LABEL_MAP.get(p.category) ?? '' : '';
        const haystack = `${p.name} ${p.subtitle} ${catLabel} ${p.cardStyle} ${p.themeMode === 'dark' ? 'oscuro dark' : 'claro light'}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [search, modeFilter, categoryFilter, cardStyleFilter, favSet]);

  const handleRandomFromFiltered = () => {
    const pool = filtered.length > 0 ? filtered : VISUAL_THEME_PRESETS;
    const candidates = pool.filter((p) => p.id !== userVisualPrefs.presetId);
    const list = candidates.length > 0 ? candidates : pool;
    const pick = list[Math.floor(Math.random() * list.length)];
    if (pick) onApplyPreset(pick.id);
  };

  const renderPresetCard = (preset: VisualThemePreset) => {
    const isSelected = userVisualPrefs.enabled && userVisualPrefs.presetId === preset.id;
    const isFav = favSet.has(preset.id);
    const isDarkPreset = preset.themeMode === 'dark';
    const textInk = preset.textColor ?? (isDarkPreset ? '#F1F5F9' : '#0F172A');
    const subInk = isDarkPreset ? 'rgba(241,245,249,0.72)' : 'rgba(15,23,42,0.68)';

    return (
      <div
        key={preset.id}
        className={`group relative rounded-2xl border overflow-hidden transition flex flex-col ${
          isSelected
            ? 'ring-2 ring-[var(--sp-accent)] border-[var(--sp-accent)]'
            : 'border-[var(--sp-border)] hover:border-[var(--sp-border-strong)]'
        }`}
        style={{ backgroundColor: preset.cardBg, color: textInk }}
      >
        <button
          type="button"
          onClick={() => onApplyPreset(preset.id)}
          className="text-left flex-1 flex flex-col cursor-pointer focus-visible:outline-none"
        >
          {/* Mini App Preview Strip */}
          <div
            className="h-14 w-full px-3 py-2 flex flex-col justify-between relative overflow-hidden"
            style={{
              background: `linear-gradient(120deg, ${preset.bannerStartColor} 0%, ${preset.bannerEndColor} 100%)`,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full border border-white/30"
                  style={{ backgroundColor: preset.accentColor }}
                />
                <span className="h-1.5 w-10 rounded-full bg-white/55" />
              </div>
              <span
                className="h-3.5 px-1.5 rounded text-[9px] font-semibold text-white inline-flex items-center"
                style={{ backgroundColor: preset.accentColor }}
              >
                {isDarkPreset ? 'Oscuro' : 'Claro'}
              </span>
            </div>

            <div className="flex items-end gap-1.5">
              <span
                className="h-3 w-12 rounded-t-sm opacity-95 border border-white/15 border-b-0"
                style={{ backgroundColor: preset.cardBg }}
              />
              <span
                className="h-2.5 w-10 rounded-t-sm opacity-80"
                style={{ backgroundColor: preset.surfaceBg }}
              />
              <span
                className="h-2 w-6 rounded-t-sm opacity-90"
                style={{ backgroundColor: preset.secondaryColor }}
              />
            </div>
          </div>

          <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5 w-full">
            <div className="space-y-1 pr-6">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="font-display text-xs font-bold truncate">{preset.name}</span>
                {isSelected && (
                  <span
                    className="h-4 w-4 rounded-full flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: preset.accentColor }}
                    title="Paleta activa"
                  >
                    <Check className="w-2.5 h-2.5" />
                  </span>
                )}
              </div>
              <p className="text-[11px] leading-snug line-clamp-2" style={{ color: subInk }}>
                {preset.subtitle}
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-1">
                {[
                  preset.accentColor,
                  preset.primaryColor,
                  preset.secondaryColor,
                  preset.bannerEndColor,
                  preset.surfaceBg,
                ].map((hex, i) => (
                  <span
                    key={`${preset.id}-sw-${i}`}
                    className="w-3.5 h-3.5 rounded-full border border-black/15 dark:border-white/25"
                    style={{ backgroundColor: hex }}
                    title={hex}
                  />
                ))}
              </div>
              <span
                className="font-mono text-[10px] tabular-nums whitespace-nowrap"
                style={{ color: subInk }}
              >
                {preset.cardStyle} · {preset.cardBorderRadiusPx}px
              </span>
            </div>
          </div>
        </button>

        {/* Favorite Star Toggle */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(preset.id);
          }}
          aria-label={isFav ? `Quitar ${preset.name} de favoritos` : `Agregar ${preset.name} a favoritos`}
          title={isFav ? 'Quitar de favoritos' : 'Guardar en favoritos'}
          className={`absolute top-2 left-2 w-7 h-7 rounded-lg flex items-center justify-center transition cursor-pointer ${
            isFav
              ? 'bg-amber-400 text-slate-950 shadow-sm'
              : 'bg-black/45 text-white/85 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-black/65'
          }`}
        >
          <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-slate-950' : ''}`} />
        </button>
      </div>
    );
  };

  return (
    <div className="sp-card p-5 space-y-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h3 className="font-display text-sm font-bold">
            Paletas Listas en 1 Clic ({VISUAL_THEME_PRESETS.length})
          </h3>
          <p className="text-xs text-[var(--sp-text-muted)] mt-0.5">
            Combina modo claro u oscuro, colores de marca, degradados y estilo de tarjetas. Marca tus favoritas para acceder rápido.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span
            className="font-mono text-[11px] font-semibold tabular-nums whitespace-nowrap"
            style={{ color: activeAccent }}
          >
            {userVisualPrefs.enabled ? 'Estilo Personal Activo' : 'Estilo Sede Actual'}
          </span>
          <button
            type="button"
            onClick={handleRandomFromFiltered}
            style={{ borderRadius: `${buttonRadiusPx}px` }}
            className="px-3 py-1.5 border border-[var(--sp-border-strong)] bg-[var(--sp-surface)] hover:border-[var(--sp-accent)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Shuffle className="w-3.5 h-3.5" style={{ color: activeAccent }} />
            <span>Probar al azar</span>
          </button>
        </div>
      </div>

      {/* Search + Mode Filter Row */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--sp-text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar paleta por nombre, estilo o color..."
            className="w-full pl-9 pr-8 py-2 rounded-xl bg-[var(--sp-surface)] border border-[var(--sp-border-strong)] text-xs outline-none focus:border-[var(--sp-accent)]"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Limpiar búsqueda"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--sp-text-muted)] hover:text-[var(--sp-text)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <select
          value={cardStyleFilter}
          onChange={(e) => setCardStyleFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[var(--sp-surface)] border border-[var(--sp-border-strong)] text-xs font-medium outline-none focus:border-[var(--sp-accent)]"
          aria-label="Filtrar por estilo de tarjeta"
        >
          <option value="all">Todos los estilos</option>
          <option value="neon">Neon Arena</option>
          <option value="glass">Cristal Glass</option>
          <option value="solid">Sólido Mate</option>
          <option value="editorial">Editorial</option>
          <option value="gradient">Degradado</option>
          <option value="bordered">Contorno Pro</option>
        </select>

        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--sp-surface)] border border-[var(--sp-border)]">
          {(
            [
              { id: 'all', label: `Todas (${VISUAL_THEME_PRESETS.length})` },
              { id: 'dark', label: `Oscuro (${darkCount})`, icon: <Moon className="w-3 h-3" /> },
              { id: 'light', label: `Claro (${lightCount})`, icon: <Sun className="w-3 h-3" /> },
              { id: 'favorites', label: `Favoritas (${favoriteIds.length})`, icon: <Star className="w-3 h-3" /> },
            ] as Array<{ id: ModeFilter; label: string; icon?: React.ReactNode }>
          ).map((item) => {
            const active = modeFilter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setModeFilter(item.id)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition cursor-pointer whitespace-nowrap tabular-nums ${
                  active
                    ? 'bg-[var(--sp-surface-2)] text-[var(--sp-text)] shadow-xs border border-[var(--sp-border)]'
                    : 'text-[var(--sp-text-muted)] hover:text-[var(--sp-text)] border border-transparent'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 pb-1 border-b border-[var(--sp-border)]">
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer whitespace-nowrap tabular-nums ${
            categoryFilter === 'all'
              ? 'text-white'
              : 'text-[var(--sp-text-muted)] hover:text-[var(--sp-text)] hover:bg-[var(--sp-surface)]'
          }`}
          style={categoryFilter === 'all' ? { backgroundColor: activeAccent } : undefined}
        >
          Todas · {VISUAL_THEME_PRESETS.length}
        </button>
        {THEME_PRESET_CATEGORIES.map((cat) => {
          const active = categoryFilter === cat.id;
          const count = countsByCategory.get(cat.id) ?? 0;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer whitespace-nowrap tabular-nums ${
                active
                  ? 'text-white'
                  : 'text-[var(--sp-text-muted)] hover:text-[var(--sp-text)] hover:bg-[var(--sp-surface)]'
              }`}
              style={active ? { backgroundColor: activeAccent } : undefined}
            >
              {cat.label} · {count}
            </button>
          );
        })}
      </div>

      {/* Recently Used Strip */}
      {recentPresets.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="text-[var(--sp-text-muted)] font-semibold whitespace-nowrap">
            Recientes:
          </span>
          {recentPresets.map((preset) => (
            <button
              key={`rec-${preset.id}`}
              type="button"
              onClick={() => onApplyPreset(preset.id)}
              className="px-2.5 py-1 rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface)] hover:border-[var(--sp-accent)] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <span
                className="w-2.5 h-2.5 rounded-full border border-black/15"
                style={{ backgroundColor: preset.accentColor }}
              />
              <span className="font-medium">{preset.name}</span>
            </button>
          ))}
        </div>
      )}

      {/* Grid Results */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--sp-border-strong)] bg-[var(--sp-surface)] p-8 text-center space-y-2">
          <p className="text-xs font-semibold text-[var(--sp-text)]">
            {modeFilter === 'favorites'
              ? 'Aún no tienes paletas favoritas.'
              : 'No se encontraron paletas con esos filtros.'}
          </p>
          <p className="text-[11px] text-[var(--sp-text-muted)]">
            {modeFilter === 'favorites'
              ? 'Pasa el cursor sobre cualquier paleta y pulsa la estrella para guardarla aquí.'
              : 'Prueba otra palabra clave o limpia los filtros activos.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setModeFilter('all');
              setCategoryFilter('all');
              setCardStyleFilter('all');
            }}
            className="mt-1 px-3 py-1.5 rounded-lg border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] text-xs font-semibold cursor-pointer hover:border-[var(--sp-accent)]"
          >
            Mostrar todas las paletas
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] text-[var(--sp-text-muted)] tabular-nums">
            <span>
              Mostrando {filtered.length} de {VISUAL_THEME_PRESETS.length} paletas
            </span>
            <span>Clic en una paleta para aplicar al instante</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[680px] overflow-y-auto pr-1 sp-scroll-contain">
            {filtered.map(renderPresetCard)}
          </div>
        </div>
      )}
    </div>
  );
};
