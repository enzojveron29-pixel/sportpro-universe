import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Bookmark,
  Check,
  Copy,
  Dice5,
  Download,
  Eye,
  FlaskConical,
  Image as ImageIcon,
  ImageDown,
  Layers,
  Monitor,
  Moon,
  Palette,
  Redo2,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  Type,
  Undo2,
  Upload,
  Wand2,
} from 'lucide-react';
import { useSportPro } from '../../context/SportProContext';
import { useUltraEditor } from '../../context/UltraEditorContext';
import {
  CARD_STYLE_OPTIONS,
  UserVisualPreferences,
  WALLPAPER_OPTIONS,
  isLightHexColor,
  isValidHexColor,
} from '../../lib/userPersonalization';
import {
  ColorHarmonyMode,
  SavedCustomTheme,
  autoFixContrastColor,
  buildCssVarsSnippet,
  buildTailwindThemeSnippet,
  decodeShareableThemeCode,
  encodeShareableThemeCode,
  generateHarmonyPalette,
  generateRandomThemePatch,
  getContrastRatio,
  getWcagBadge,
  loadFavoritePresetIds,
  loadSavedCustomThemes,
  sanitizeImportedThemeJson,
  saveCustomThemes,
  saveFavoritePresetIds,
} from '../../lib/universeColorTools';
import {
  UltraButtonSize,
  UltraCardHoverEffect,
  UltraCardStyle,
  UltraShadowLevel,
  UltraSpacingDensity,
} from '../../types/ultraEditor';
import { CrimsonSectionBanner, NeonArenaCard, NeonKpiCard } from './shared/NeonArenaCard';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { UniversePresetsBrowser } from './universe/UniversePresetsBrowser';
import { UniverseColorLabExtras } from './universe/UniverseColorLabExtras';
import {
  UniverseDesignLabTab,
  loadAutoScheduleConfig,
  saveAutoScheduleConfig,
  type AutoScheduleConfig,
} from './universe/UniverseDesignLabTab';
import { downloadBrandSheetPng } from '../../lib/universeBrandSheet';
import { uploadSharedMediaFile } from '../../lib/cloudFiles';

type DesignerTab = 'presets' | 'colors' | 'cards' | 'typography' | 'lab' | 'library' | 'institution';

const HARMONY_OPTIONS: Array<{ id: ColorHarmonyMode; label: string }> = [
  { id: 'analogous', label: 'Análoga' },
  { id: 'complementary', label: 'Complement.' },
  { id: 'triadic', label: 'Triádica' },
  { id: 'split', label: 'Split' },
  { id: 'monochromatic', label: 'Monocrom.' },
];

const QUICK_SWATCHES = [
  '#C83246',
  '#2E8B6D',
  '#3B7DDD',
  '#735EC2',
  '#C68A32',
  '#2B8499',
  '#C96846',
  '#B54B74',
  '#0F172A',
  '#1E293B',
  '#FFFFFF',
  '#F6F8FB',
];

const DISPLAY_FONTS = [
  'Manrope',
  'Space Grotesk',
  'Outfit',
  'Plus Jakarta Sans',
  'Sora',
  'Bebas Neue',
];

const SANS_FONTS = [
  'DM Sans',
  'Plus Jakarta Sans',
  'Work Sans',
  'Nunito',
  'Roboto',
];

type VisionSimMode = 'normal' | 'protanopia' | 'deuteranopia' | 'tritanopia' | 'grayscale';

const VISION_SIM_OPTIONS: Array<{ id: VisionSimMode; label: string }> = [
  { id: 'normal', label: 'Normal' },
  { id: 'protanopia', label: 'Protanopia' },
  { id: 'deuteranopia', label: 'Deuteranopia' },
  { id: 'tritanopia', label: 'Tritanopia' },
  { id: 'grayscale', label: 'Grises' },
];

const FONT_PAIRINGS: Array<{
  id: string;
  name: string;
  subtitle: string;
  displayFont: string;
  sansFont: string;
}> = [
  {
    id: 'atletico_moderno',
    name: 'Atlético Moderno',
    subtitle: 'Equilibrio limpio para paneles y métricas.',
    displayFont: 'Manrope',
    sansFont: 'DM Sans',
  },
  {
    id: 'editorial_club',
    name: 'Editorial Club',
    subtitle: 'Títulos con presencia y lectura fluida.',
    displayFont: 'Plus Jakarta Sans',
    sansFont: 'Plus Jakarta Sans',
  },
  {
    id: 'impacto_estadio',
    name: 'Impacto Estadio',
    subtitle: 'Condensado deportivo para cartelería.',
    displayFont: 'Bebas Neue',
    sansFont: 'DM Sans',
  },
  {
    id: 'futuro_arena',
    name: 'Futuro Arena',
    subtitle: 'Geométrico nítido y dinámico.',
    displayFont: 'Sora',
    sansFont: 'Work Sans',
  },
  {
    id: 'lectura_amigable',
    name: 'Lectura Amigable',
    subtitle: 'Formas redondeadas para uso diario.',
    displayFont: 'Outfit',
    sansFont: 'Nunito',
  },
];

const HexColorInput: React.FC<{
  value: string;
  onValidChange: (hex: string) => void;
}> = ({ value, onValidChange }) => {
  const [draft, setDraft] = useState(() => value.toUpperCase());

  useEffect(() => {
    setDraft(value.toUpperCase());
  }, [value]);

  const commitIfValid = (raw: string) => {
    const trimmed = raw.trim();
    const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
    if (isValidHexColor(withHash)) {
      onValidChange(withHash.toUpperCase());
      return true;
    }
    return false;
  };

  return (
    <input
      type="text"
      value={draft}
      maxLength={7}
      onChange={(e) => {
        const next = e.target.value.toUpperCase();
        setDraft(next);
        commitIfValid(next);
      }}
      onBlur={() => {
        if (!commitIfValid(draft)) {
          setDraft(value.toUpperCase());
        }
      }}
      className="flex-1 px-2.5 py-2 rounded-lg bg-[var(--sp-surface)] border border-[var(--sp-border)] font-mono text-xs uppercase"
    />
  );
};

export const UniverseDesignerModule: React.FC = () => {
  const {
    user,
    effectiveRole,
    activeInstitution,
    updateActiveInstitution,
    theme,
    toggleTheme,
    logAudit,
    navigateTo,
    setLightEditorOpen,
    setUserPermissionsModalOpen,
    setBackupOfflineModalOpen,
  } = useSportPro();

  const {
    effectiveVisual,
    userVisualPrefs,
    updateUserVisualPrefs,
    applyVisualPresetToUser,
    resetUserVisualPrefs,
    sendQuickToast,
  } = useUltraEditor();

  const isLeadership = ['Superadmin', 'Presidente', 'Administrador', 'Dueño de Gimnasio'].includes(
    effectiveRole
  );

  const [tab, setTab] = useState<DesignerTab>('presets');
  const [applyAllInstitutions, setApplyAllInstitutions] = useState<boolean>(true);
  const [harmonyMode, setHarmonyMode] = useState<ColorHarmonyMode>('analogous');
  const [compareBaseline, setCompareBaseline] = useState<boolean>(false);
  const [historyPast, setHistoryPast] = useState<UserVisualPreferences[]>([]);
  const [historyFuture, setHistoryFuture] = useState<UserVisualPreferences[]>([]);
  const themeStorageKey = `sp_custom_themes_${user?.uid || 'guest'}`;
  const [savedThemes, setSavedThemes] = useState<SavedCustomTheme[]>(() =>
    loadSavedCustomThemes(`sp_custom_themes_${user?.uid || 'guest'}`)
  );
  const [newThemeName, setNewThemeName] = useState('');
  const [shareCodeDraft, setShareCodeDraft] = useState('');
  const [visionMode, setVisionMode] = useState<VisionSimMode>('normal');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const favStorageKey = `sp_fav_presets_${user?.uid || 'guest'}`;
  const recentStorageKey = `sp_recent_presets_${user?.uid || 'guest'}`;
  const scheduleStorageKey = `sp_theme_schedule_${user?.uid || 'guest'}`;
  const [favoritePresetIds, setFavoritePresetIds] = useState<string[]>(() =>
    loadFavoritePresetIds(`sp_fav_presets_${user?.uid || 'guest'}`)
  );
  const [recentPresetIds, setRecentPresetIds] = useState<string[]>(() =>
    loadFavoritePresetIds(`sp_recent_presets_${user?.uid || 'guest'}`)
  );
  const [autoSchedule, setAutoSchedule] = useState<AutoScheduleConfig>(() =>
    loadAutoScheduleConfig(`sp_theme_schedule_${user?.uid || 'guest'}`)
  );
  const wallpaperInputRef = useRef<HTMLInputElement | null>(null);
  const importJsonInputRef = useRef<HTMLInputElement | null>(null);

  const [customWallpaperUrl, setCustomWallpaperUrl] = useState<string>(
    effectiveVisual.bannerImageUrl && effectiveVisual.bannerImageUrl !== '__SOLID__'
      ? effectiveVisual.bannerImageUrl
      : ''
  );

  // Institutional fields (Leadership only)
  const [instPrimary, setInstPrimary] = useState(activeInstitution.primaryColor);
  const [instSecondary, setInstSecondary] = useState(activeInstitution.secondaryColor);
  const [instInitials, setInstInitials] = useState(activeInstitution.crestInitials);
  const [instLogoUrl, setInstLogoUrl] = useState(activeInstitution.logoUrl ?? '');
  const [instFeedback, setInstFeedback] = useState<string | null>(null);

  useEffect(() => {
    setSavedThemes(loadSavedCustomThemes(themeStorageKey));
  }, [themeStorageKey]);

  useEffect(() => {
    setFavoritePresetIds(loadFavoritePresetIds(favStorageKey));
    setRecentPresetIds(loadFavoritePresetIds(recentStorageKey));
    setAutoSchedule(loadAutoScheduleConfig(scheduleStorageKey));
  }, [favStorageKey, recentStorageKey, scheduleStorageKey]);

  const handleToggleFavoritePreset = (presetId: string) => {
    setFavoritePresetIds((prev) => {
      const next = prev.includes(presetId)
        ? prev.filter((id) => id !== presetId)
        : [presetId, ...prev];
      saveFavoritePresetIds(favStorageKey, next);
      return next;
    });
  };

  const handleApplyPresetWithRecent = (presetId: string) => {
    applyVisualPresetToUser(presetId, { applyAllInstitutions });
    setRecentPresetIds((prev) => {
      const next = [presetId, ...prev.filter((id) => id !== presetId)].slice(0, 6);
      saveFavoritePresetIds(recentStorageKey, next);
      return next;
    });
  };

  const lastScheduleSlotRef = useRef<'day' | 'night' | null>(null);

  const handleUpdateSchedule = (next: AutoScheduleConfig) => {
    setAutoSchedule(next);
    saveAutoScheduleConfig(scheduleStorageKey, next);
    if (!next.enabled) {
      lastScheduleSlotRef.current = null;
    }
  };

  useEffect(() => {
    if (!autoSchedule.enabled) return;

    const evaluate = () => {
      const now = new Date();
      const curMin = now.getHours() * 60 + now.getMinutes();
      const [dh, dm] = autoSchedule.dayStart.split(':').map(Number);
      const [nh, nm] = autoSchedule.nightStart.split(':').map(Number);
      const dayMin = (Number.isFinite(dh) ? dh : 7) * 60 + (Number.isFinite(dm) ? dm : 0);
      const nightMin = (Number.isFinite(nh) ? nh : 19) * 60 + (Number.isFinite(nm) ? nm : 30);
      const isDay =
        dayMin < nightMin
          ? curMin >= dayMin && curMin < nightMin
          : curMin >= dayMin || curMin < nightMin;
      const slot: 'day' | 'night' = isDay ? 'day' : 'night';
      if (lastScheduleSlotRef.current === slot) return;
      lastScheduleSlotRef.current = slot;
      const targetPresetId = isDay ? autoSchedule.dayPresetId : autoSchedule.nightPresetId;
      applyVisualPresetToUser(targetPresetId, { applyAllInstitutions });
    };

    evaluate();
    const timerId = window.setInterval(evaluate, 60000);
    return () => window.clearInterval(timerId);
  }, [
    autoSchedule.enabled,
    autoSchedule.dayStart,
    autoSchedule.nightStart,
    autoSchedule.dayPresetId,
    autoSchedule.nightPresetId,
    applyVisualPresetToUser,
    applyAllInstitutions,
  ]);

  useEffect(() => {
    setInstPrimary(activeInstitution.primaryColor);
    setInstSecondary(activeInstitution.secondaryColor);
    setInstInitials(activeInstitution.crestInitials);
    setInstLogoUrl(activeInstitution.logoUrl ?? '');
  }, [activeInstitution]);

  useEffect(() => {
    setCustomWallpaperUrl(
      effectiveVisual.bannerImageUrl && effectiveVisual.bannerImageUrl !== '__SOLID__'
        ? effectiveVisual.bannerImageUrl
        : ''
    );
  }, [effectiveVisual.bannerImageUrl]);

  const activeAccent = isValidHexColor(effectiveVisual.accentColor)
    ? effectiveVisual.accentColor
    : '#C83246';
  const activePrimary = isValidHexColor(effectiveVisual.primaryColor)
    ? effectiveVisual.primaryColor
    : activeInstitution.primaryColor;
  const activeSecondary = isValidHexColor(effectiveVisual.secondaryColor)
    ? effectiveVisual.secondaryColor
    : activeInstitution.secondaryColor;
  const activeSurface = isValidHexColor(effectiveVisual.surfaceBg)
    ? effectiveVisual.surfaceBg
    : theme === 'dark'
    ? '#0B0E14'
    : '#F6F8FB';
  const activeCardBg = isValidHexColor(effectiveVisual.cardBg)
    ? effectiveVisual.cardBg
    : theme === 'dark'
    ? '#111622'
    : '#FFFFFF';
  const activeNavBarBg = isValidHexColor(effectiveVisual.navBarBg)
    ? effectiveVisual.navBarBg
    : activeSurface;
  const activeTextColor = isValidHexColor(effectiveVisual.textColor)
    ? effectiveVisual.textColor
    : theme === 'dark'
    ? '#F1F5F9'
    : '#0F172A';
  const activeBorderColor = isValidHexColor(effectiveVisual.borderColor)
    ? effectiveVisual.borderColor
    : activeAccent;
  const activeBannerStart = isValidHexColor(effectiveVisual.bannerStartColor)
    ? effectiveVisual.bannerStartColor
    : '#171C28';
  const activeBannerEnd = isValidHexColor(effectiveVisual.bannerEndColor)
    ? effectiveVisual.bannerEndColor
    : '#591C28';

  const currentCardStyle = (effectiveVisual.cardStyle ?? 'neon') as UltraCardStyle;
  const currentCardShadow = (effectiveVisual.cardShadow ?? 'md') as UltraShadowLevel;
  const currentHoverEffect = (effectiveVisual.cardHoverEffect ?? 'lift') as UltraCardHoverEffect;
  const currentButtonSize = (effectiveVisual.buttonSize ?? 'sm') as UltraButtonSize;
  const currentSpacingDensity = (effectiveVisual.spacingDensity ?? 'normal') as UltraSpacingDensity;
  const showCardImages = effectiveVisual.cardShowImages ?? true;

  const harmonyPreview = useMemo(
    () => generateHarmonyPalette(activeAccent, harmonyMode, theme === 'dark'),
    [activeAccent, harmonyMode, theme]
  );

  const contrastTextCard = useMemo(
    () => getContrastRatio(activeTextColor, activeCardBg),
    [activeTextColor, activeCardBg]
  );
  const contrastTextSurface = useMemo(
    () => getContrastRatio(activeTextColor, activeSurface),
    [activeTextColor, activeSurface]
  );
  const contrastWhiteAccent = useMemo(
    () => getContrastRatio('#FFFFFF', activeAccent),
    [activeAccent]
  );

  const tabs = useMemo(() => {
    const base: Array<{ id: DesignerTab; label: string; icon: React.ReactNode }> = [
      { id: 'presets', label: 'Temas & Paletas', icon: <Sparkles className="w-3.5 h-3.5" /> },
      { id: 'colors', label: 'Colores App', icon: <Palette className="w-3.5 h-3.5" /> },
      { id: 'cards', label: 'Diseño de Tarjetas', icon: <Layers className="w-3.5 h-3.5" /> },
      { id: 'typography', label: 'Tipografía & Fondo', icon: <Type className="w-3.5 h-3.5" /> },
      { id: 'lab', label: 'Laboratorio', icon: <FlaskConical className="w-3.5 h-3.5" /> },
      { id: 'library', label: 'Mis Diseños', icon: <Bookmark className="w-3.5 h-3.5" /> },
    ];
    if (isLeadership) {
      base.push({ id: 'institution', label: 'Identidad de Sede', icon: <Wand2 className="w-3.5 h-3.5" /> });
    }
    return base;
  }, [isLeadership]);

  const snapshotCurrentPrefs = (): UserVisualPreferences => ({
    ...userVisualPrefs,
    enabled: userVisualPrefs.enabled,
    themeMode: userVisualPrefs.themeMode ?? theme,
    primaryColor: activePrimary,
    secondaryColor: activeSecondary,
    accentColor: activeAccent,
    surfaceBg: activeSurface,
    cardBg: activeCardBg,
    navBarBg: activeNavBarBg,
    textColor: activeTextColor,
    borderColor: activeBorderColor,
    bannerStartColor: activeBannerStart,
    bannerEndColor: activeBannerEnd,
    cardStyle: currentCardStyle,
    cardShadow: currentCardShadow,
    cardHoverEffect: currentHoverEffect,
    cardBorderRadiusPx: effectiveVisual.cardBorderRadiusPx,
    cardBorderWidthPx: effectiveVisual.cardBorderWidthPx ?? 1,
    buttonRadiusPx: effectiveVisual.buttonRadiusPx,
    buttonSize: currentButtonSize,
    spacingDensity: currentSpacingDensity,
    cardShowImages: showCardImages,
    displayFont: effectiveVisual.displayFont,
    sansFont: effectiveVisual.sansFont,
    fontSizeScale: effectiveVisual.fontSizeScale,
    bannerImageUrl: effectiveVisual.bannerImageUrl,
    bgImageOpacity: effectiveVisual.bgImageOpacity,
  });

  const patchVisual = (
    patch: Parameters<typeof updateUserVisualPrefs>[0],
    opts?: { syncTheme?: boolean; skipHistory?: boolean }
  ) => {
    if (!opts?.skipHistory) {
      const snap = snapshotCurrentPrefs();
      setHistoryPast((prev) => [...prev.slice(-24), snap]);
      setHistoryFuture([]);
    }

    const nextPatch = { ...patch };
    let shouldSyncTheme = Boolean(opts?.syncTheme);

    const contrastTarget = patch.surfaceBg ?? patch.cardBg ?? patch.navBarBg;
    if (contrastTarget && !patch.themeMode) {
      const targetIsLight = isLightHexColor(contrastTarget);
      if (targetIsLight !== null) {
        nextPatch.themeMode = targetIsLight ? 'light' : 'dark';
        if (nextPatch.themeMode !== theme) {
          shouldSyncTheme = true;
        }
      }
    }

    updateUserVisualPrefs(nextPatch, {
      applyAllInstitutions,
      syncTheme: shouldSyncTheme,
    });
  };

  const handleUndo = () => {
    if (historyPast.length === 0) return;
    const previous = historyPast[historyPast.length - 1];
    const current = snapshotCurrentPrefs();
    setHistoryPast((prev) => prev.slice(0, -1));
    setHistoryFuture((prev) => [current, ...prev.slice(0, 24)]);
    patchVisual(previous, {
      skipHistory: true,
      syncTheme: Boolean(previous.themeMode && previous.themeMode !== theme),
    });
    sendQuickToast('Cambio visual deshecho.');
  };

  const handleRedo = () => {
    if (historyFuture.length === 0) return;
    const next = historyFuture[0];
    const current = snapshotCurrentPrefs();
    setHistoryFuture((prev) => prev.slice(1));
    setHistoryPast((prev) => [...prev.slice(-24), current]);
    patchVisual(next, {
      skipHistory: true,
      syncTheme: Boolean(next.themeMode && next.themeMode !== theme),
    });
    sendQuickToast('Cambio visual rehecho.');
  };

  const handleRandomTheme = () => {
    const patch = generateRandomThemePatch(theme);
    patchVisual(patch);
    sendQuickToast('Paleta aleatoria generada. Puedes deshacerla en 1 clic.');
  };

  const handleSaveCustomTheme = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newThemeName.trim() || `Diseño ${savedThemes.length + 1}`;
    const entry: SavedCustomTheme = {
      id: `utheme_${Date.now()}`,
      name: label,
      savedAtISO: new Date().toISOString(),
      prefs: snapshotCurrentPrefs(),
    };
    const next = [entry, ...savedThemes].slice(0, 12);
    setSavedThemes(next);
    saveCustomThemes(themeStorageKey, next);
    setNewThemeName('');
    sendQuickToast(`Diseño "${label}" guardado en tu biblioteca.`);
  };

  const handleDeleteCustomTheme = (id: string) => {
    const next = savedThemes.filter((t) => t.id !== id);
    setSavedThemes(next);
    saveCustomThemes(themeStorageKey, next);
    sendQuickToast('Diseño eliminado de tu biblioteca.');
  };

  const handleExportThemeJson = () => {
    const payload = {
      app: 'SPORTPRO_UNIVERSE_THEME',
      version: 1,
      exportedAtISO: new Date().toISOString(),
      name: newThemeName.trim() || `Tema ${activeInstitution.crestInitials}`,
      prefs: snapshotCurrentPrefs(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tema_sportpro_${activeInstitution.crestInitials.toLowerCase()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    sendQuickToast('Archivo JSON del tema descargado.');
  };

  const handleImportThemeJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        const sanitized = sanitizeImportedThemeJson(parsed);
        if (!sanitized) {
          sendQuickToast('El archivo JSON no contiene un diseño válido.');
          return;
        }
        patchVisual(sanitized, {
          syncTheme: Boolean(sanitized.themeMode && sanitized.themeMode !== theme),
        });
        sendQuickToast('Tema importado y aplicado en vivo.');
      } catch {
        sendQuickToast('No se pudo leer el archivo JSON.');
      }
    };
    reader.readAsText(file);
  };

  const handleCopyCssVars = async () => {
    try {
      await navigator.clipboard.writeText(buildCssVarsSnippet(effectiveVisual));
      sendQuickToast('Variables CSS copiadas al portapapeles.');
    } catch {
      sendQuickToast('No se pudo copiar al portapapeles.');
    }
  };

  const handleCopyTailwindTheme = async () => {
    try {
      await navigator.clipboard.writeText(buildTailwindThemeSnippet(effectiveVisual));
      sendQuickToast('Bloque Tailwind @theme copiado al portapapeles.');
    } catch {
      sendQuickToast('No se pudo copiar al portapapeles.');
    }
  };

  const handleCopyShareCode = async () => {
    try {
      const code = encodeShareableThemeCode(snapshotCurrentPrefs());
      await navigator.clipboard.writeText(code);
      sendQuickToast('Código compartible copiado. Pégalo en otro equipo para clonar tu diseño.');
    } catch {
      sendQuickToast('No se pudo copiar el código compartible.');
    }
  };

  const handleApplyShareCode = () => {
    const decoded = decodeShareableThemeCode(shareCodeDraft);
    if (!decoded) {
      sendQuickToast('El código ingresado no es válido. Debe comenzar con SPTHEME:.');
      return;
    }
    patchVisual(decoded, {
      syncTheme: Boolean(decoded.themeMode && decoded.themeMode !== theme),
    });
    setShareCodeDraft('');
    sendQuickToast('Diseño importado desde código compartible.');
  };

  const handleDownloadBrandSheet = () => {
    downloadBrandSheetPng({
      title: newThemeName.trim() || activeInstitution.name,
      subtitle: `${user?.displayName || 'Usuario'} · Sistema de Identidad Visual`,
      themeMode: theme,
      accentColor: activeAccent,
      primaryColor: activePrimary,
      secondaryColor: activeSecondary,
      surfaceBg: activeSurface,
      cardBg: activeCardBg,
      navBarBg: activeNavBarBg,
      textColor: activeTextColor,
      bannerStartColor: activeBannerStart,
      bannerEndColor: activeBannerEnd,
      displayFont: effectiveVisual.displayFont,
      sansFont: effectiveVisual.sansFont,
      cardStyle: currentCardStyle,
      cardBorderRadiusPx: effectiveVisual.cardBorderRadiusPx,
      buttonRadiusPx: effectiveVisual.buttonRadiusPx,
    });
    sendQuickToast('Ficha de identidad visual PNG descargada.');
  };

  const handleCopyHexRow = async () => {
    const row = [activeAccent, activePrimary, activeSecondary, activeSurface, activeCardBg].join(', ');
    try {
      await navigator.clipboard.writeText(row);
      sendQuickToast('Paleta en 1 línea copiada.');
    } catch {
      sendQuickToast('No se pudo copiar la paleta.');
    }
  };

  const handleLocalWallpaperUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      sendQuickToast('Selecciona un archivo de imagen válido.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      sendQuickToast('La imagen supera los 2 MB. Elige una más liviana.');
      return;
    }
    try {
      const url = await uploadSharedMediaFile({ institutionId: activeInstitution.id, route: 'asset', file });
      patchVisual({ bannerImageUrl: url });
      setCustomWallpaperUrl('');
      sendQuickToast('Imagen de fondo guardada en la nube y aplicada.');
    } catch (error) {
      sendQuickToast(error instanceof Error ? error.message : 'No se pudo guardar el fondo en la nube.');
    }
  };

  return (
    <div className="space-y-5">
      <CrimsonSectionBanner
        title="Personalización & Diseñador Universo"
        subtitle={`${user?.displayName || 'Usuario'} (${effectiveRole}) · Personaliza colores, estilo de tarjetas, tipografía y fondos a tu gusto`}
        icon={<Palette className="w-5 h-5" />}
        helpId="personalizacion"
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-xl border border-white/25 bg-black/30 p-0.5">
              <button
                type="button"
                onClick={handleUndo}
                disabled={historyPast.length === 0}
                title={`Deshacer (${historyPast.length})`}
                className="px-2 py-1.5 rounded-lg text-white hover:bg-white/15 disabled:opacity-40 cursor-pointer inline-flex items-center gap-1 text-xs font-semibold"
              >
                <Undo2 className="w-3.5 h-3.5" />
                {historyPast.length > 0 && (
                  <span className="font-mono text-[10px]">{historyPast.length}</span>
                )}
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={historyFuture.length === 0}
                title={`Rehacer (${historyFuture.length})`}
                className="px-2 py-1.5 rounded-lg text-white hover:bg-white/15 disabled:opacity-40 cursor-pointer inline-flex items-center gap-1 text-xs font-semibold"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <button
              type="button"
              onClick={handleRandomTheme}
              title="Generar una combinación aleatoria equilibrada"
              className="px-3 py-2 rounded-xl border border-white/25 bg-black/30 hover:bg-black/45 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Dice5 className="w-3.5 h-3.5 text-emerald-300" />
              <span>Sorpréndeme</span>
            </button>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  const nextMode = theme === 'dark' ? 'light' : 'dark';
                  toggleTheme();
                  patchVisual({
                    themeMode: nextMode,
                    surfaceBg: nextMode === 'dark' ? '#0B0E14' : '#F6F8FB',
                    cardBg: nextMode === 'dark' ? '#111622' : '#FFFFFF',
                  });
                }}
                className="px-3 py-2 rounded-xl border border-white/25 bg-black/30 hover:bg-black/45 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-amber-300" /> : <Moon className="w-3.5 h-3.5 text-sky-300" />}
                <span>{theme === 'dark' ? 'Cambiar a Claro' : 'Cambiar a Oscuro'}</span>
              </button>
              <HelpInfoButton helpId="personalizacion.btn_tema" size="xs" />
            </div>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setLightEditorOpen(true)}
                className="px-3 py-2 rounded-xl border border-white/25 bg-black/30 hover:bg-black/45 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                Apariencia Claro
              </button>
              <HelpInfoButton helpId="personalizacion.btn_claro" size="xs" />
            </div>
            {userVisualPrefs.enabled && (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => resetUserVisualPrefs({ applyAllInstitutions })}
                  className="px-3 py-2 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restablecer Base</span>
                </button>
                <HelpInfoButton helpId="personalizacion.btn_restablecer" size="xs" />
              </div>
            )}
            {effectiveRole === 'Superadmin' && (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => navigateTo('superadmin_ultra')}
                  className="px-3 py-2 rounded-xl bg-amber-400 text-slate-950 hover:bg-amber-300 text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0"
                >
                  Control Ultra 3.0
                </button>
                <HelpInfoButton helpId="superadmin_ultra" size="xs" />
              </div>
            )}
          </div>
        }
      />

      {/* Tabs + Global Scope Bar */}
      <div className="sp-card p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <div key={t.id} className="inline-flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => setTab(t.id)}
                  style={active ? { backgroundColor: activeAccent, borderRadius: `${effectiveVisual.buttonRadiusPx}px` } : { borderRadius: `${effectiveVisual.buttonRadiusPx}px` }}
                  className={`px-3 py-2 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-white shadow-sm'
                      : 'text-[var(--sp-text-muted)] hover:bg-slate-500/10'
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
                <HelpInfoButton helpId={`personalizacion.tab_${t.id}`} size="xs" />
              </div>
            );
          })}
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer select-none px-2">
          <input
            type="checkbox"
            checked={applyAllInstitutions}
            onChange={(e) => setApplyAllInstitutions(e.target.checked)}
            className="rounded accent-rose-600 cursor-pointer"
          />
          <span>Aplicar mi diseño en todas mis sedes</span>
        </label>
      </div>

      {/* Main Two-Column Studio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Controls Column */}
        <div className="lg:col-span-7 space-y-4">
          {tab === 'presets' && (
            <UniversePresetsBrowser
              userVisualPrefs={userVisualPrefs}
              activeAccent={activeAccent}
              buttonRadiusPx={effectiveVisual.buttonRadiusPx}
              favoriteIds={favoritePresetIds}
              recentIds={recentPresetIds}
              onToggleFavorite={handleToggleFavoritePreset}
              onApplyPreset={handleApplyPresetWithRecent}
            />
          )}

          {tab === 'colors' && (
            <div className="sp-card p-5 space-y-5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <h3 className="font-display text-sm font-bold">Estudio de Colores Personalizados</h3>
                  <p className="text-xs text-[var(--sp-text-muted)]">
                    Cualquier usuario, cliente, entrenador o administrador puede definir sus propios colores en vivo.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => resetUserVisualPrefs({ applyAllInstitutions })}
                  className="text-xs font-semibold text-[var(--sp-text-muted)] hover:text-[var(--sp-text)] inline-flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Restablecer colores</span>
                </button>
              </div>

              {/* Color Picker Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                {[
                  {
                    key: 'accentColor' as const,
                    label: 'Color Principal de la App (Botones, Menús, Íconos Activos)',
                    val: activeAccent,
                  },
                  {
                    key: 'primaryColor' as const,
                    label: 'Color Primario de Marca (Barra Superior y Centro Rápido)',
                    val: activePrimary,
                  },
                  {
                    key: 'secondaryColor' as const,
                    label: 'Color Secundario (Contrastes, Gráficos y Subtítulos)',
                    val: activeSecondary,
                  },
                  {
                    key: 'navBarBg' as const,
                    label: 'Color de Barra Superior y Menús Laterales',
                    val: activeNavBarBg,
                  },
                  {
                    key: 'surfaceBg' as const,
                    label: 'Color de Fondo Principal de Pantalla',
                    val: activeSurface,
                  },
                  {
                    key: 'cardBg' as const,
                    label: 'Color de Fondo de Tarjetas',
                    val: activeCardBg,
                  },
                  {
                    key: 'textColor' as const,
                    label: 'Color de Texto Principal',
                    val: activeTextColor,
                  },
                  {
                    key: 'borderColor' as const,
                    label: 'Color de Bordes y Líneas',
                    val: activeBorderColor,
                  },
                  {
                    key: 'bannerStartColor' as const,
                    label: 'Inicio Degradado de Encabezados',
                    val: activeBannerStart,
                  },
                  {
                    key: 'bannerEndColor' as const,
                    label: 'Fin Degradado de Encabezados',
                    val: activeBannerEnd,
                  },
                ].map((field) => (
                  <div
                    key={field.key}
                    className="sp-card-sub p-3 space-y-2"
                  >
                    <label className="block font-semibold text-[11px]">{field.label}</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={field.val}
                        onChange={(e) => patchVisual({ [field.key]: e.target.value })}
                        className="w-11 h-9 rounded-lg border border-[var(--sp-border)] bg-transparent cursor-pointer shrink-0"
                      />
                      <HexColorInput
                        value={field.val}
                        onValidChange={(hex) => patchVisual({ [field.key]: hex })}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Quick Actions: Swap & Harmony Generator */}
              <div className="sp-card-sub p-3.5 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" style={{ color: activeAccent }} />
                    Generador de Armonías & Atajos de Color
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        patchVisual({ primaryColor: activeSecondary, secondaryColor: activePrimary })
                      }
                      className="px-2 py-1 rounded-lg border border-[var(--sp-border)] hover:border-[var(--sp-accent)] text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <ArrowLeftRight className="w-3 h-3" />
                      <span>Primario ↔ Secund.</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        patchVisual({
                          bannerStartColor: activeBannerEnd,
                          bannerEndColor: activeBannerStart,
                        })
                      }
                      className="px-2 py-1 rounded-lg border border-[var(--sp-border)] hover:border-[var(--sp-accent)] text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <ArrowLeftRight className="w-3 h-3" />
                      <span>Invertir Degradado</span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {HARMONY_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setHarmonyMode(opt.id)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                        harmonyMode === opt.id
                          ? 'text-white border-transparent'
                          : 'border-[var(--sp-border)] hover:border-[var(--sp-accent)]'
                      }`}
                      style={harmonyMode === opt.id ? { backgroundColor: activeAccent } : undefined}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-1.5">
                    {[
                      { label: 'Acento', hex: harmonyPreview.accentColor },
                      { label: 'Primario', hex: harmonyPreview.primaryColor },
                      { label: 'Secund.', hex: harmonyPreview.secondaryColor },
                      { label: 'Banner 1', hex: harmonyPreview.bannerStartColor },
                      { label: 'Banner 2', hex: harmonyPreview.bannerEndColor },
                    ].map((item) => (
                      <div key={item.label} className="flex flex-col items-center gap-0.5">
                        <span
                          className="w-7 h-7 rounded-lg border border-white/25 shadow-xs"
                          style={{ backgroundColor: item.hex }}
                          title={`${item.label}: ${item.hex}`}
                        />
                        <span className="text-[9px] text-[var(--sp-text-muted)]">{item.label}</span>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      patchVisual(harmonyPreview);
                      sendQuickToast(`Armonía ${harmonyMode} aplicada.`);
                    }}
                    style={{
                      backgroundColor: activeAccent,
                      borderRadius: `${effectiveVisual.buttonRadiusPx}px`,
                    }}
                    className="px-3 py-1.5 text-white text-[11px] font-semibold cursor-pointer"
                  >
                    Aplicar Armonía
                  </button>
                </div>
              </div>

              {/* WCAG Live Contrast Checker */}
              <div className="sp-card-sub p-3.5 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold">Verificador de Contraste (Legibilidad WCAG)</span>
                  <button
                    type="button"
                    onClick={() => {
                      const safeText = autoFixContrastColor(activeCardBg);
                      patchVisual({ textColor: safeText });
                      sendQuickToast('Contraste de texto ajustado automáticamente.');
                    }}
                    className="px-2.5 py-1 rounded-lg border border-[var(--sp-border)] hover:border-[var(--sp-accent)] text-[10px] font-semibold cursor-pointer"
                  >
                    Autocorregir Texto
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    { label: 'Texto vs Tarjeta', ratio: contrastTextCard },
                    { label: 'Texto vs Fondo', ratio: contrastTextSurface },
                    { label: 'Blanco vs Botón', ratio: contrastWhiteAccent },
                  ].map((item) => {
                    const badge = getWcagBadge(item.ratio);
                    return (
                      <div
                        key={item.label}
                        className="rounded-lg border border-[var(--sp-border)] px-2.5 py-2 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-[10px] text-[var(--sp-text-muted)] truncate">
                            {item.label}
                          </p>
                          <p className="font-mono font-bold tabular-nums text-[11px]">
                            {item.ratio.toFixed(2)}:1
                          </p>
                        </div>
                        <span
                          className={`text-[10px] font-mono font-bold shrink-0 ${
                            badge.tone === 'emerald'
                              ? 'text-emerald-500'
                              : badge.tone === 'amber'
                              ? 'text-amber-500'
                              : 'text-rose-500'
                          }`}
                        >
                          {badge.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Quick Main App Color Swatches */}
              <div className="space-y-2">
                <p className="text-[11px] font-semibold text-[var(--sp-text-muted)]">
                  Toque rápido para Color Principal de la App (menús, botones, encabezados):
                </p>
                <div className="flex flex-wrap gap-2">
                  {QUICK_SWATCHES.slice(0, 8).map((sw) => (
                    <button
                      key={sw}
                      type="button"
                      onClick={() => patchVisual({ accentColor: sw, primaryColor: sw, bannerEndColor: sw })}
                      title={`Aplicar color principal ${sw}`}
                      className={`w-8 h-8 rounded-xl border transition cursor-pointer flex items-center justify-center ${
                        activeAccent.toLowerCase() === sw.toLowerCase()
                          ? 'scale-110 ring-2 ring-white shadow-md'
                          : 'border-white/20 hover:scale-105'
                      }`}
                      style={{ backgroundColor: sw }}
                    >
                      {activeAccent.toLowerCase() === sw.toLowerCase() && (
                        <Check className="w-4 h-4 text-white drop-shadow" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <UniverseColorLabExtras
                theme={theme}
                activeAccent={activeAccent}
                activePrimary={activePrimary}
                activeSecondary={activeSecondary}
                buttonRadiusPx={effectiveVisual.buttonRadiusPx}
                onPatchVisual={patchVisual}
                onToast={sendQuickToast}
              />
            </div>
          )}

          {tab === 'cards' && (
            <div className="sp-card p-5 space-y-5">
              <div>
                <h3 className="font-display text-sm font-bold">Diseñador de Tarjetas & Contenedores</h3>
                <p className="text-xs text-[var(--sp-text-muted)]">
                  Cambia la arquitectura visual, curvatura, sombras, bordes y fotografías de todas las tarjetas de la aplicación.
                </p>
              </div>

              {/* 6 Card Styles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {CARD_STYLE_OPTIONS.map((opt) => {
                  const selected = currentCardStyle === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => patchVisual({ cardStyle: opt.id })}
                      className={`text-left p-3.5 rounded-xl border transition cursor-pointer ${
                        selected
                          ? 'border-[var(--sp-accent)] bg-[var(--sp-accent-soft)]'
                          : 'border-[var(--sp-border)] hover:border-[var(--sp-border-strong)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-xs font-bold">{opt.name}</span>
                        {selected && (
                          <span
                            className="h-4 w-4 rounded-full flex items-center justify-center text-white"
                            style={{ backgroundColor: activeAccent }}
                          >
                            <Check className="w-2.5 h-2.5" />
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[var(--sp-text-muted)] mt-1 leading-snug">
                        {opt.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Sliders & Geometry */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="sp-card-sub p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">Curvatura de Tarjetas</span>
                    <span className="font-mono font-bold tabular-nums">{effectiveVisual.cardBorderRadiusPx}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={28}
                    step={2}
                    value={effectiveVisual.cardBorderRadiusPx}
                    onChange={(e) => patchVisual({ cardBorderRadiusPx: Number(e.target.value) })}
                    className="w-full accent-rose-600 cursor-pointer"
                  />
                  <div className="flex gap-1.5 flex-wrap">
                    {[
                      { label: 'Recto', px: 4 },
                      { label: 'Clásico', px: 12 },
                      { label: 'Arena', px: 16 },
                      { label: 'Suave', px: 24 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => patchVisual({ cardBorderRadiusPx: preset.px })}
                        className="px-2 py-1 rounded-md border border-[var(--sp-border)] text-[10px] font-medium hover:border-[var(--sp-accent)] cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="sp-card-sub p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">Curvatura de Botones</span>
                    <span className="font-mono font-bold tabular-nums">{effectiveVisual.buttonRadiusPx}px</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={24}
                    step={2}
                    value={effectiveVisual.buttonRadiusPx}
                    onChange={(e) => patchVisual({ buttonRadiusPx: Number(e.target.value) })}
                    className="w-full accent-rose-600 cursor-pointer"
                  />
                  <div className="flex items-center justify-between pt-1">
                    <span className="font-semibold">Grosor de Borde</span>
                    <div className="flex gap-1">
                      {[1, 2, 3].map((px) => (
                        <button
                          key={px}
                          type="button"
                          onClick={() => patchVisual({ cardBorderWidthPx: px })}
                          className={`px-2 py-0.5 rounded border text-[10px] font-mono cursor-pointer ${
                            (effectiveVisual.cardBorderWidthPx ?? 1) === px
                              ? 'bg-[var(--sp-accent)] text-white border-transparent'
                              : 'border-[var(--sp-border)]'
                          }`}
                        >
                          {px}px
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Shadow, Hover, Images */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="sp-card-sub p-3.5 space-y-2">
                  <span className="block font-semibold">Sombra y Profundidad</span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        { id: 'none', label: 'Plana' },
                        { id: 'sm', label: 'Suave' },
                        { id: 'md', label: 'Media' },
                        { id: 'glow', label: 'Neón' },
                      ] as Array<{ id: UltraShadowLevel; label: string }>
                    ).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => patchVisual({ cardShadow: s.id })}
                        className={`py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                          currentCardShadow === s.id
                            ? 'bg-[var(--sp-accent)] text-white border-transparent'
                            : 'border-[var(--sp-border)]'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="sp-card-sub p-3.5 space-y-2">
                  <span className="block font-semibold">Animación al Pasar el Cursor</span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        { id: 'lift', label: 'Elevar' },
                        { id: 'glow', label: 'Brillo' },
                        { id: 'scale', label: 'Zoom' },
                        { id: 'none', label: 'Fija' },
                      ] as Array<{ id: UltraCardHoverEffect; label: string }>
                    ).map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => patchVisual({ cardHoverEffect: h.id })}
                        className={`py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                          currentHoverEffect === h.id
                            ? 'bg-[var(--sp-accent)] text-white border-transparent'
                            : 'border-[var(--sp-border)]'
                        }`}
                      >
                        {h.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Button Size & Interface Density */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="sp-card-sub p-3.5 space-y-2">
                  <span className="block font-semibold">Tamaño de Botones</span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        { id: 'xs', label: 'XS' },
                        { id: 'sm', label: 'Pequeño' },
                        { id: 'md', label: 'Medio' },
                        { id: 'lg', label: 'Grande' },
                      ] as Array<{ id: UltraButtonSize; label: string }>
                    ).map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => patchVisual({ buttonSize: b.id })}
                        className={`py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                          currentButtonSize === b.id
                            ? 'bg-[var(--sp-accent)] text-white border-transparent'
                            : 'border-[var(--sp-border)]'
                        }`}
                      >
                        {b.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="sp-card-sub p-3.5 space-y-2">
                  <span className="block font-semibold">Densidad de Espaciado</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'compact', label: 'Compacta' },
                        { id: 'normal', label: 'Estándar' },
                        { id: 'relaxed', label: 'Amplia' },
                      ] as Array<{ id: UltraSpacingDensity; label: string }>
                    ).map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => patchVisual({ spacingDensity: d.id })}
                        className={`py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                          currentSpacingDensity === d.id
                            ? 'bg-[var(--sp-accent)] text-white border-transparent'
                            : 'border-[var(--sp-border)]'
                        }`}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <label className="sp-card-sub p-3.5 flex items-center justify-between gap-3 cursor-pointer">
                <div className="flex items-center gap-2.5">
                  <ImageIcon className="w-4 h-4" style={{ color: activeAccent }} />
                  <div>
                    <p className="text-xs font-bold">Mostrar Fotografías en Tarjetas y KPIs</p>
                    <p className="text-[11px] text-[var(--sp-text-muted)]">
                      Desactívalo para obtener un diseño minimalista puro con gradientes y tipografía limpia.
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={showCardImages}
                  onChange={(e) => patchVisual({ cardShowImages: e.target.checked })}
                  className="w-4 h-4 accent-rose-600 cursor-pointer"
                />
              </label>
            </div>
          )}

          {tab === 'typography' && (
            <div className="sp-card p-5 space-y-5 text-xs">
              <div>
                <h3 className="font-display text-sm font-bold">Tipografía & Fondo de Pantalla</h3>
                <p className="text-xs text-[var(--sp-text-muted)]">
                  Ajusta las fuentes de lectura, escala general y la imagen ambiental del espacio de trabajo.
                </p>
              </div>

              <div className="space-y-2">
                <span className="block font-semibold">Combinaciones Recomendadas en 1 Clic</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {FONT_PAIRINGS.map((pair) => {
                    const active =
                      effectiveVisual.displayFont === pair.displayFont &&
                      effectiveVisual.sansFont === pair.sansFont;
                    return (
                      <button
                        key={pair.id}
                        type="button"
                        onClick={() => {
                          patchVisual({
                            displayFont: pair.displayFont,
                            sansFont: pair.sansFont,
                          });
                          sendQuickToast(`Tipografía "${pair.name}" aplicada.`);
                        }}
                        className={`text-left p-2.5 rounded-xl border transition cursor-pointer ${
                          active
                            ? 'border-[var(--sp-accent)] bg-[var(--sp-accent-soft)]'
                            : 'border-[var(--sp-border)] bg-[var(--sp-surface)] hover:border-[var(--sp-border-strong)]'
                        }`}
                      >
                        <p
                          className="text-sm font-bold leading-tight truncate"
                          style={{ fontFamily: `'${pair.displayFont}', sans-serif` }}
                        >
                          {pair.name}
                        </p>
                        <p className="text-[10px] text-[var(--sp-text-muted)] mt-0.5 truncate">
                          {pair.displayFont} + {pair.sansFont}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1.5">Fuente de Títulos</label>
                  <select
                    value={effectiveVisual.displayFont}
                    onChange={(e) => patchVisual({ displayFont: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--sp-surface)] border border-[var(--sp-border)]"
                  >
                    {(DISPLAY_FONTS.includes(effectiveVisual.displayFont)
                      ? DISPLAY_FONTS
                      : [effectiveVisual.displayFont, ...DISPLAY_FONTS]
                    ).map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1.5">Fuente de Lectura / Cuerpo</label>
                  <select
                    value={effectiveVisual.sansFont}
                    onChange={(e) => patchVisual({ sansFont: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--sp-surface)] border border-[var(--sp-border)]"
                  >
                    {(SANS_FONTS.includes(effectiveVisual.sansFont)
                      ? SANS_FONTS
                      : [effectiveVisual.sansFont, ...SANS_FONTS]
                    ).map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="sp-card-sub p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Escala General de Texto</span>
                  <span className="font-mono font-bold tabular-nums">
                    {Math.round(effectiveVisual.fontSizeScale * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.85}
                  max={1.2}
                  step={0.05}
                  value={effectiveVisual.fontSizeScale}
                  onChange={(e) => patchVisual({ fontSizeScale: Number(e.target.value) })}
                  className="w-full accent-rose-600 cursor-pointer"
                />
                <div className="flex gap-1.5 flex-wrap">
                  {[0.9, 1, 1.1, 1.15].map((sc) => (
                    <button
                      key={sc}
                      type="button"
                      onClick={() => patchVisual({ fontSizeScale: sc })}
                      className={`px-2 py-0.5 rounded border text-[10px] font-mono cursor-pointer ${
                        Math.abs(effectiveVisual.fontSizeScale - sc) < 0.01
                          ? 'bg-[var(--sp-accent)] text-white border-transparent'
                          : 'border-[var(--sp-border)]'
                      }`}
                    >
                      {Math.round(sc * 100)}%
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Fondo Ambiental del Espacio de Trabajo</span>
                  <span className="font-mono text-[11px] tabular-nums">
                    Opacidad: {Math.round((effectiveVisual.bgImageOpacity ?? 0.5) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={effectiveVisual.bgImageOpacity ?? 0.5}
                  onChange={(e) => patchVisual({ bgImageOpacity: Number(e.target.value) })}
                  className="w-full accent-rose-600 cursor-pointer"
                />

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                  {WALLPAPER_OPTIONS.map((wp) => {
                    const selected = (effectiveVisual.bannerImageUrl || '/assets/aistudio/image_fde1484d.png') === wp.url;
                    return (
                      <button
                        key={wp.id}
                        type="button"
                        onClick={() => {
                          patchVisual({ bannerImageUrl: wp.url });
                          setCustomWallpaperUrl(wp.url === '__SOLID__' ? '' : wp.url);
                        }}
                        className={`group relative rounded-xl overflow-hidden border h-20 text-left cursor-pointer ${
                          selected ? 'ring-2 ring-[var(--sp-accent)] border-transparent' : 'border-[var(--sp-border)]'
                        }`}
                      >
                        {wp.url === '__SOLID__' ? (
                          <div
                            className="absolute inset-0 flex items-center justify-center text-[10px] font-mono opacity-80"
                            style={{ backgroundColor: activeSurface }}
                          >
                            Fondo Puro
                          </div>
                        ) : (
                          <img
                            src={wp.url}
                            alt={wp.label}
                            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                        )}
                        <div className="absolute inset-x-0 bottom-0 bg-black/70 px-2 py-1 text-[10px] font-semibold text-white truncate">
                          {wp.label}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <input
                    type="url"
                    value={customWallpaperUrl}
                    onChange={(e) => setCustomWallpaperUrl(e.target.value)}
                    placeholder="O pega URL personalizada de imagen (https://...)"
                    className="flex-1 min-w-[180px] px-3 py-2 rounded-xl bg-[var(--sp-surface)] border border-[var(--sp-border)]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const raw = customWallpaperUrl.trim();
                      if (!raw) return;
                      const safeUrl =
                        raw.startsWith('https://') ||
                        raw.startsWith('http://') ||
                        raw.startsWith('/') ||
                        raw.startsWith('data:image/');
                      if (!safeUrl) {
                        sendQuickToast('Ingresa una URL válida de imagen (https://... o ruta /).');
                        return;
                      }
                      patchVisual({ bannerImageUrl: raw });
                      sendQuickToast('Fondo personalizado aplicado.');
                    }}
                    style={{ backgroundColor: activeAccent, borderRadius: `${effectiveVisual.buttonRadiusPx}px` }}
                    className="px-3.5 py-2 text-white font-semibold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Usar URL
                  </button>
                  <input
                    ref={wallpaperInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleLocalWallpaperUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => wallpaperInputRef.current?.click()}
                    className="px-3 py-2 rounded-xl border border-[var(--sp-border)] hover:border-[var(--sp-accent)] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Subir imagen</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'lab' && (
            <UniverseDesignLabTab
              activeAccent={activeAccent}
              activePrimary={activePrimary}
              activeSecondary={activeSecondary}
              activeBannerStart={activeBannerStart}
              activeBannerEnd={activeBannerEnd}
              buttonRadiusPx={effectiveVisual.buttonRadiusPx}
              schedule={autoSchedule}
              onChangeSchedule={handleUpdateSchedule}
              onApplyPreset={handleApplyPresetWithRecent}
              onPatchVisual={patchVisual}
              onToast={sendQuickToast}
            />
          )}

          {tab === 'library' && (
            <div className="sp-card p-5 space-y-5 text-xs">
              <div>
                <h3 className="font-display text-sm font-bold">Mis Diseños Guardados & Exportación</h3>
                <p className="text-[var(--sp-text-muted)]">
                  Guarda tus combinaciones favoritas para alternar en 1 clic, compártelas como JSON o copia sus variables CSS.
                </p>
              </div>

              <form onSubmit={handleSaveCustomTheme} className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={newThemeName}
                  onChange={(e) => setNewThemeName(e.target.value)}
                  maxLength={36}
                  placeholder="Nombre de tu diseño (ej: Matchday Nocturno)"
                  className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-[var(--sp-surface)] border border-[var(--sp-border)]"
                />
                <button
                  type="submit"
                  style={{ backgroundColor: activeAccent, borderRadius: `${effectiveVisual.buttonRadiusPx}px` }}
                  className="px-4 py-2 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>Guardar Actual</span>
                </button>
              </form>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleExportThemeJson}
                  className="px-3 py-2 rounded-xl border border-[var(--sp-border)] hover:border-[var(--sp-accent)] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Exportar JSON</span>
                </button>
                <input
                  ref={importJsonInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportThemeJson}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => importJsonInputRef.current?.click()}
                  className="px-3 py-2 rounded-xl border border-[var(--sp-border)] hover:border-[var(--sp-accent)] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Importar JSON</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyCssVars()}
                  className="px-3 py-2 rounded-xl border border-[var(--sp-border)] hover:border-[var(--sp-accent)] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copiar CSS</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyTailwindTheme()}
                  className="px-3 py-2 rounded-xl border border-[var(--sp-border)] hover:border-[var(--sp-accent)] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copiar Tailwind</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyShareCode()}
                  className="px-3 py-2 rounded-xl border border-[var(--sp-border)] hover:border-[var(--sp-accent)] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Copy className="w-3.5 h-3.5" style={{ color: activeAccent }} />
                  <span>Copiar Código</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyHexRow()}
                  className="px-3 py-2 rounded-xl border border-[var(--sp-border)] hover:border-[var(--sp-accent)] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Palette className="w-3.5 h-3.5" />
                  <span>Copiar Hex</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadBrandSheet}
                  className="px-3 py-2 rounded-xl border border-[var(--sp-accent)] text-[var(--sp-accent)] hover:bg-[var(--sp-accent)] hover:text-white font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ImageDown className="w-3.5 h-3.5" />
                  <span>Descargar Ficha PNG</span>
                </button>
              </div>

              <div className="sp-card-sub p-3.5 space-y-2">
                <label className="block font-semibold">Importar desde Código Compartible</label>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={shareCodeDraft}
                    onChange={(e) => setShareCodeDraft(e.target.value)}
                    placeholder="Pega aquí el código SPTHEME:..."
                    className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-[var(--sp-surface-2)] border border-[var(--sp-border)] font-mono text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={handleApplyShareCode}
                    style={{ backgroundColor: activeAccent, borderRadius: `${effectiveVisual.buttonRadiusPx}px` }}
                    className="px-3.5 py-2 text-white font-semibold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Aplicar Código
                  </button>
                </div>
              </div>

              {savedThemes.length === 0 ? (
                <div className="sp-card-sub p-5 text-center text-[var(--sp-text-muted)]">
                  Todavía no guardaste diseños personalizados. Escribe un nombre arriba y presiona <strong>Guardar Actual</strong>.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {savedThemes.map((item) => (
                    <div
                      key={item.id}
                      className="sp-card-sub p-3.5 flex flex-col justify-between gap-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-display font-bold truncate">{item.name}</p>
                          <p className="text-[10px] text-[var(--sp-text-muted)]">
                            {new Date(item.savedAtISO).toLocaleDateString('es-AR')} ·{' '}
                            {item.prefs.themeMode === 'dark' ? 'Oscuro' : 'Claro'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomTheme(item.id)}
                          title="Eliminar diseño"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                          {[
                            item.prefs.accentColor || '#C83246',
                            item.prefs.primaryColor || '#2E8B6D',
                            item.prefs.secondaryColor || '#3B7DDD',
                            item.prefs.cardBg || '#111622',
                          ].map((hex, i) => (
                            <span
                              key={`${item.id}-sw-${i}`}
                              className="w-4 h-4 rounded-full border border-white/25"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            patchVisual(item.prefs, {
                              syncTheme: Boolean(
                                item.prefs.themeMode && item.prefs.themeMode !== theme
                              ),
                            });
                            sendQuickToast(`Diseño "${item.name}" aplicado.`);
                          }}
                          style={{
                            backgroundColor: activeAccent,
                            borderRadius: `${effectiveVisual.buttonRadiusPx}px`,
                          }}
                          className="px-3 py-1 text-white text-[11px] font-semibold cursor-pointer"
                        >
                          Aplicar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'institution' && isLeadership && (
            <div className="sp-card p-5 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold">
                    Identidad Oficial de {activeInstitution.name}
                  </h3>
                  <p className="text-[var(--sp-text-muted)]">
                    Solo Dirección/Administración: actualiza colores institucionales, siglas y escudo compartido por toda la sede.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setUserPermissionsModalOpen(true)}
                    className="px-3 py-1.5 rounded-lg border border-[var(--sp-border)] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Permisos RBAC</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBackupOfflineModalOpen(true)}
                    className="px-3 py-1.5 rounded-lg border border-[var(--sp-border)] font-semibold cursor-pointer"
                  >
                    Respaldo & Offline
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[var(--sp-text-muted)] mb-1 font-semibold">Color Primario Sede</label>
                  <input
                    type="color"
                    value={instPrimary}
                    onChange={(e) => setInstPrimary(e.target.value)}
                    className="w-full h-10 rounded-lg cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-[var(--sp-text-muted)] mb-1 font-semibold">Color Secundario Sede</label>
                  <input
                    type="color"
                    value={instSecondary}
                    onChange={(e) => setInstSecondary(e.target.value)}
                    className="w-full h-10 rounded-lg cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-[var(--sp-text-muted)] mb-1 font-semibold">Siglas del Escudo</label>
                  <input
                    type="text"
                    maxLength={4}
                    value={instInitials}
                    onChange={(e) => setInstInitials(e.target.value.toUpperCase())}
                    className="w-full h-10 px-3 rounded-lg bg-[var(--sp-surface)] border border-[var(--sp-border)] font-mono uppercase"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[var(--sp-text-muted)] mb-1 font-semibold">
                  URL Escudo / Logo Institucional (Opcional)
                </label>
                <input
                  type="url"
                  value={instLogoUrl}
                  onChange={(e) => setInstLogoUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-lg bg-[var(--sp-surface)] border border-[var(--sp-border)]"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  const cleanInitials = instInitials.trim() || activeInstitution.crestInitials;
                  const cleanLogo = instLogoUrl.trim();
                  const safeLogo =
                    cleanLogo &&
                    (cleanLogo.startsWith('https://') ||
                      cleanLogo.startsWith('http://') ||
                      cleanLogo.startsWith('/'))
                      ? cleanLogo
                      : undefined;
                  updateActiveInstitution({
                    primaryColor: instPrimary,
                    secondaryColor: instSecondary,
                    crestInitials: cleanInitials,
                    logoUrl: safeLogo,
                  });
                  logAudit(
                    'Diseñador Universo',
                    'personalizacion',
                    `Identidad institucional actualizada (${cleanInitials}).`
                  );
                  setInstFeedback(`Identidad institucional actualizada para ${activeInstitution.name}.`);
                  sendQuickToast(`Identidad de ${activeInstitution.name} guardada.`);
                }}
                style={{ backgroundColor: activeAccent, borderRadius: `${effectiveVisual.buttonRadiusPx}px` }}
                className="px-4 py-2.5 text-white font-semibold cursor-pointer"
              >
                Guardar Identidad Oficial de Sede
              </button>
              {instFeedback && <p className="text-emerald-500 font-semibold">{instFeedback}</p>}
            </div>
          )}
        </div>

        {/* Right Live Preview Column */}
        <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-20">
          {/* Inline SVG Color-Blindness Simulation Filters */}
          <svg aria-hidden="true" className="w-0 h-0 absolute pointer-events-none">
            <defs>
              <filter id="sp-cb-protanopia">
                <feColorMatrix type="matrix" values="0.567 0.433 0 0 0  0.558 0.442 0 0 0  0 0.242 0.758 0 0  0 0 0 1 0" />
              </filter>
              <filter id="sp-cb-deuteranopia">
                <feColorMatrix type="matrix" values="0.625 0.375 0 0 0  0.7 0.3 0 0 0  0 0.3 0.7 0 0  0 0 0 1 0" />
              </filter>
              <filter id="sp-cb-tritanopia">
                <feColorMatrix type="matrix" values="0.95 0.05 0 0 0  0 0.433 0.567 0 0  0 0.475 0.525 0 0  0 0 0 1 0" />
              </filter>
            </defs>
          </svg>

          <div className="sp-card p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4" style={{ color: activeAccent }} />
                <h3 className="font-display text-sm font-bold">Vista Previa en Tiempo Real</h3>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="inline-flex items-center p-0.5 rounded-lg bg-[var(--sp-surface)] border border-[var(--sp-border)]">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('desktop')}
                    title="Vista escritorio"
                    aria-label="Vista escritorio"
                    className={`p-1 rounded-md cursor-pointer transition ${
                      previewDevice === 'desktop'
                        ? 'bg-[var(--sp-surface-2)] text-[var(--sp-text)] shadow-xs'
                        : 'text-[var(--sp-text-muted)]'
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('mobile')}
                    title="Vista móvil"
                    aria-label="Vista móvil"
                    className={`p-1 rounded-md cursor-pointer transition ${
                      previewDevice === 'mobile'
                        ? 'bg-[var(--sp-surface-2)] text-[var(--sp-text)] shadow-xs'
                        : 'text-[var(--sp-text-muted)]'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setCompareBaseline((v) => !v)}
                  className="px-2.5 py-1 rounded-lg border border-[var(--sp-border)] hover:border-[var(--sp-accent)] text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Eye className="w-3 h-3" />
                  <span>{compareBaseline ? 'Ver Tu Diseño' : 'Comparar Base Sede'}</span>
                </button>
              </div>
            </div>

            {/* Accessibility Vision Simulator */}
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--sp-surface)] border border-[var(--sp-border)]">
              {VISION_SIM_OPTIONS.map((opt) => {
                const active = visionMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setVisionMode(opt.id)}
                    className={`flex-1 px-2 py-1 rounded-lg text-[10px] font-semibold transition cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[var(--sp-surface-2)] text-[var(--sp-text)] shadow-xs border border-[var(--sp-border)]'
                        : 'text-[var(--sp-text-muted)] hover:text-[var(--sp-text)] border border-transparent'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div
              className={`space-y-4 transition-all ${
                previewDevice === 'mobile'
                  ? 'max-w-[300px] mx-auto rounded-2xl border-2 border-[var(--sp-border-strong)] p-3 bg-[var(--sp-surface)] shadow-inner'
                  : ''
              }`}
              style={{
                filter:
                  visionMode === 'protanopia'
                    ? 'url(#sp-cb-protanopia)'
                    : visionMode === 'deuteranopia'
                    ? 'url(#sp-cb-deuteranopia)'
                    : visionMode === 'tritanopia'
                    ? 'url(#sp-cb-tritanopia)'
                    : visionMode === 'grayscale'
                    ? 'grayscale(100%)'
                    : undefined,
              }}
            >
            {/* Live App Shell Mini Preview */}
            {(() => {
              const pAccent = compareBaseline ? activeInstitution.primaryColor : activeAccent;
              const pPrimary = compareBaseline ? activeInstitution.primaryColor : activePrimary;
              const pSecondary = compareBaseline ? activeInstitution.secondaryColor : activeSecondary;
              const pSurface = compareBaseline
                ? theme === 'dark'
                  ? '#0B0E14'
                  : '#F6F8FB'
                : activeSurface;
              const pNavBg = compareBaseline ? pSurface : activeNavBarBg;
              const pBtnRadius = compareBaseline ? 12 : effectiveVisual.buttonRadiusPx;
              return (
                <div
                  className="rounded-xl overflow-hidden border"
                  style={{
                    backgroundColor: pSurface,
                    borderColor: 'var(--sp-border)',
                    color: compareBaseline ? (theme === 'dark' ? '#F1F5F9' : '#0F172A') : activeTextColor,
                  }}
                >
                  <div
                    className="px-3 py-2 flex items-center justify-between border-b text-[11px]"
                    style={{
                      backgroundColor: pNavBg,
                      borderColor: 'var(--sp-border)',
                      borderTop: `2.5px solid ${pPrimary}`,
                    }}
                  >
                    <div className="flex items-center gap-2 font-display font-bold truncate">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: pAccent }}
                      />
                      <span className="truncate">
                        {compareBaseline ? `${activeInstitution.name} (Base)` : activeInstitution.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className="px-2 py-0.5 rounded-md text-[10px] font-semibold text-white"
                        style={{ backgroundColor: pAccent, borderRadius: `${pBtnRadius}px` }}
                      >
                        Menú Activo
                      </span>
                      <span
                        className="px-2 py-0.5 rounded-md text-[10px] font-semibold text-white"
                        style={{ backgroundColor: pPrimary, borderRadius: `${pBtnRadius}px` }}
                      >
                        Marca
                      </span>
                    </div>
                  </div>
                  <div className="px-3 py-2 flex items-center justify-between gap-2 text-[11px]">
                    <span className="truncate font-medium">
                      {compareBaseline
                        ? 'Referencia original de la sede'
                        : 'Texto principal & bordes de estructura'}
                    </span>
                    <span className="font-mono text-[10px] shrink-0" style={{ color: pSecondary }}>
                      Secundario
                    </span>
                  </div>
                </div>
              );
            })()}

            <CrimsonSectionBanner
              title="Encabezado de Sección"
              subtitle="Degradado y radio de borde aplicados en vivo"
              icon={<Sparkles className="w-4 h-4" />}
              helpId="personalizacion.preview_banner"
            />

            <div className="grid grid-cols-2 gap-3">
              <NeonKpiCard
                label="Rendimiento Hoy"
                value="94%"
                subtitle="Objetivo cumplido"
                accentColor={activeAccent}
                subtitleAccent
                helpId="personalizacion.preview_kpi_rendimiento"
                onClick={() => sendQuickToast('Vista previa de KPI interactiva')}
              />
              <NeonKpiCard
                label="Sesiones Activas"
                value="18"
                secondaryValue="+12%"
                subtitle="Semana actual"
                accentColor={activeSecondary}
                helpId="personalizacion.preview_kpi_sesiones"
              />
            </div>

            <NeonArenaCard
              eyebrow="MÓDULO DE EJEMPLO"
              title="Tarjeta Arena Personalizada"
              subtitle="Refleja tu estilo, bordes, sombra, hover e imágenes"
              accentColor={activeAccent}
              metrics={[
                { label: 'Estilo', value: currentCardStyle.toUpperCase(), highlight: true },
                { label: 'Radio', value: `${effectiveVisual.cardBorderRadiusPx}px` },
                { label: 'Sombra', value: currentCardShadow.toUpperCase() },
              ]}
              onClick={() => sendQuickToast('Tu diseño de tarjeta está activo en toda la app')}
            />

            <div className="sp-card p-3.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold">Tarjeta Estándar & Botones</p>
                <p className="text-[11px] text-[var(--sp-text-muted)]">
                  Fuente {effectiveVisual.displayFont} / {effectiveVisual.sansFont}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    patchVisual({ enabled: true });
                    sendQuickToast('Tu diseño personal se guarda automáticamente en tu cuenta.');
                  }}
                  style={{
                    backgroundColor: activeAccent,
                    borderRadius: `${effectiveVisual.buttonRadiusPx}px`,
                  }}
                  className="px-3.5 py-2 text-white text-xs font-semibold cursor-pointer hover:brightness-110 transition"
                >
                  Confirmar Diseño
                </button>
              </div>
            </div>

            {/* Real Table & Controls Mini Preview */}
            <div className="sp-card overflow-hidden text-[11px]">
              <div className="px-3 py-2 border-b border-[var(--sp-border)] flex items-center justify-between">
                <span className="font-display font-bold">Tabla de Asistencia</span>
                <span className="font-mono text-[10px] text-[var(--sp-text-muted)] tabular-nums">
                  3 atletas
                </span>
              </div>
              <div className="divide-y divide-[var(--sp-border)]">
                {[
                  { name: 'Martín Álvarez', role: 'Fuerza', pct: '96%' },
                  { name: 'Valentina Sosa', role: 'Velocidad', pct: '92%' },
                  { name: 'Lucas Ferreyra', role: 'Funcional', pct: '84%' },
                ].map((row) => (
                  <div key={row.name} className="px-3 py-1.5 flex items-center justify-between gap-2">
                    <div className="min-w-0 truncate">
                      <span className="font-medium">{row.name}</span>
                      <span className="text-[var(--sp-text-muted)] ml-1.5">· {row.role}</span>
                    </div>
                    <span className="font-mono font-bold tabular-nums shrink-0" style={{ color: activeAccent }}>
                      {row.pct}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
