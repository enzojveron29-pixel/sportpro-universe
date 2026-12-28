import { isValidHexColor, type UserVisualPreferences } from './userPersonalization';
import type {
  UltraButtonSize,
  UltraCardHoverEffect,
  UltraCardStyle,
  UltraShadowLevel,
  UltraSpacingDensity,
  UltraVisualConfig,
} from '../types/ultraEditor';

export type ColorHarmonyMode =
  | 'analogous'
  | 'complementary'
  | 'triadic'
  | 'split'
  | 'monochromatic';

export interface SavedCustomTheme {
  id: string;
  name: string;
  savedAtISO: string;
  prefs: UserVisualPreferences;
}

interface HslColor {
  h: number;
  s: number;
  l: number;
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function normalizeHue(hue: number): number {
  const mod = hue % 360;
  return mod < 0 ? mod + 360 : mod;
}

function expandHex(hex: string): string {
  const clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3) {
    return `#${clean
      .split('')
      .map((c) => `${c}${c}`)
      .join('')}`.toUpperCase();
  }
  return `#${clean}`.toUpperCase();
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  if (!isValidHexColor(hex)) return null;
  const full = expandHex(hex).slice(1);
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toByte = (v: number) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`.toUpperCase();
}

export function hexToHsl(hex: string): HslColor {
  const rgb = hexToRgb(hex) ?? { r: 200, g: 50, b: 70 };
  const r = rgb.r / 255;
  const g = rgb.g / 255;
  const b = rgb.b / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
        break;
    }
    h *= 60;
  }

  return { h: normalizeHue(h), s: clamp(s * 100, 0, 100), l: clamp(l * 100, 0, 100) };
}

export function hslToHex(h: number, s: number, l: number): string {
  const hh = normalizeHue(h);
  const ss = clamp(s, 0, 100) / 100;
  const ll = clamp(l, 0, 100) / 100;
  const c = (1 - Math.abs(2 * ll - 1)) * ss;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = ll - c / 2;

  let r = 0;
  let g = 0;
  let b = 0;

  if (hh < 60) {
    r = c;
    g = x;
  } else if (hh < 120) {
    r = x;
    g = c;
  } else if (hh < 180) {
    g = c;
    b = x;
  } else if (hh < 240) {
    g = x;
    b = c;
  } else if (hh < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }

  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

export function getRelativeLuminance(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
}

export function getContrastRatio(fgHex: string, bgHex: string): number {
  const l1 = getRelativeLuminance(fgHex);
  const l2 = getRelativeLuminance(bgHex);
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (bright + 0.05) / (dark + 0.05);
}

export function getWcagBadge(ratio: number): {
  label: string;
  ok: boolean;
  tone: 'emerald' | 'amber' | 'rose';
} {
  if (ratio >= 7) return { label: 'AAA', ok: true, tone: 'emerald' };
  if (ratio >= 4.5) return { label: 'AA', ok: true, tone: 'emerald' };
  if (ratio >= 3) return { label: 'AA Grande', ok: false, tone: 'amber' };
  return { label: 'Bajo', ok: false, tone: 'rose' };
}

export function autoFixContrastColor(bgHex: string): string {
  const whiteRatio = getContrastRatio('#FFFFFF', bgHex);
  const darkRatio = getContrastRatio('#0F172A', bgHex);
  return whiteRatio >= darkRatio ? '#FFFFFF' : '#0F172A';
}

export function generateHarmonyPalette(
  baseHex: string,
  mode: ColorHarmonyMode,
  isDarkMode: boolean
): {
  accentColor: string;
  primaryColor: string;
  secondaryColor: string;
  bannerStartColor: string;
  bannerEndColor: string;
  borderColor: string;
} {
  const base = hexToHsl(baseHex);
  const accentSat = clamp(Math.max(base.s, 58), 50, 88);
  const accentLight = isDarkMode ? clamp(base.l, 44, 58) : clamp(base.l, 36, 50);
  const accentColor = hslToHex(base.h, accentSat, accentLight);

  let primaryH = base.h;
  let secondaryH = base.h;

  switch (mode) {
    case 'analogous':
      primaryH = normalizeHue(base.h + 28);
      secondaryH = normalizeHue(base.h - 28);
      break;
    case 'complementary':
      primaryH = normalizeHue(base.h + 180);
      secondaryH = normalizeHue(base.h + 155);
      break;
    case 'triadic':
      primaryH = normalizeHue(base.h + 120);
      secondaryH = normalizeHue(base.h + 240);
      break;
    case 'split':
      primaryH = normalizeHue(base.h + 150);
      secondaryH = normalizeHue(base.h + 210);
      break;
    case 'monochromatic':
    default:
      primaryH = base.h;
      secondaryH = base.h;
      break;
  }

  const primaryColor =
    mode === 'monochromatic'
      ? hslToHex(base.h, clamp(accentSat - 14, 30, 80), isDarkMode ? 38 : 30)
      : hslToHex(primaryH, clamp(accentSat - 6, 42, 82), isDarkMode ? 48 : 42);

  const secondaryColor =
    mode === 'monochromatic'
      ? hslToHex(base.h, clamp(accentSat - 24, 24, 72), isDarkMode ? 68 : 54)
      : hslToHex(secondaryH, clamp(accentSat - 10, 40, 80), isDarkMode ? 54 : 44);

  const bannerStartColor = isDarkMode
    ? hslToHex(base.h, clamp(accentSat * 0.45, 18, 42), 13)
    : hslToHex(base.h, clamp(accentSat * 0.55, 22, 48), 18);

  const bannerEndColor = hslToHex(base.h, clamp(accentSat, 55, 85), isDarkMode ? 34 : 38);

  return {
    accentColor,
    primaryColor,
    secondaryColor,
    bannerStartColor,
    bannerEndColor,
    borderColor: accentColor,
  };
}

export function generateRandomThemePatch(mode: 'dark' | 'light'): UserVisualPreferences {
  const randomHue = Math.floor(Math.random() * 360);
  const harmonyModes: ColorHarmonyMode[] = [
    'analogous',
    'complementary',
    'triadic',
    'split',
    'monochromatic',
  ];
  const cardStyles: UltraCardStyle[] = [
    'neon',
    'glass',
    'solid',
    'editorial',
    'gradient',
    'bordered',
  ];
  const shadows: UltraShadowLevel[] = ['sm', 'md', 'glow'];
  const hovers: UltraCardHoverEffect[] = ['lift', 'glow', 'scale'];

  const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
  const baseHex = hslToHex(randomHue, 70, mode === 'dark' ? 52 : 44);
  const harmony = generateHarmonyPalette(baseHex, pick(harmonyModes), mode === 'dark');

  const surfaceBg =
    mode === 'dark'
      ? hslToHex(randomHue, 24, 7)
      : hslToHex(randomHue, 25, 97);
  const cardBg =
    mode === 'dark'
      ? hslToHex(randomHue, 22, 11)
      : '#FFFFFF';
  const navBarBg =
    mode === 'dark'
      ? hslToHex(randomHue, 26, 9)
      : '#FFFFFF';
  const textColor = mode === 'dark' ? '#F1F5F9' : '#0F172A';

  return {
    enabled: true,
    themeMode: mode,
    ...harmony,
    surfaceBg,
    cardBg,
    navBarBg,
    textColor,
    cardStyle: pick(cardStyles),
    cardShadow: pick(shadows),
    cardHoverEffect: pick(hovers),
    cardBorderRadiusPx: pick([8, 12, 16, 20, 24]),
    buttonRadiusPx: pick([8, 10, 12, 16, 20]),
  };
}

export function buildCssVarsSnippet(visual: UltraVisualConfig): string {
  return [
    ':root {',
    `  --sp-accent: ${visual.accentColor};`,
    `  --sp-primary: ${visual.primaryColor};`,
    `  --sp-secondary: ${visual.secondaryColor};`,
    `  --sp-surface: ${visual.surfaceBg};`,
    `  --sp-card-bg: ${visual.cardBg};`,
    `  --sp-nav-bg: ${visual.navBarBg};`,
    `  --sp-text: ${visual.textColor};`,
    `  --sp-border-color: ${visual.borderColor};`,
    `  --sp-banner-start: ${visual.bannerStartColor};`,
    `  --sp-banner-end: ${visual.bannerEndColor};`,
    `  --sp-card-radius: ${visual.cardBorderRadiusPx}px;`,
    `  --sp-btn-radius: ${visual.buttonRadiusPx}px;`,
    `  --sp-font-display: '${visual.displayFont}', sans-serif;`,
    `  --sp-font-sans: '${visual.sansFont}', sans-serif;`,
    `  --sp-font-scale: ${visual.fontSizeScale};`,
    '}',
  ].join('\n');
}

const VALID_CARD_STYLES = new Set<UltraCardStyle>([
  'neon',
  'glass',
  'solid',
  'editorial',
  'gradient',
  'bordered',
]);
const VALID_SHADOWS = new Set<UltraShadowLevel>(['none', 'sm', 'md', 'glow']);
const VALID_HOVERS = new Set<UltraCardHoverEffect>(['lift', 'glow', 'scale', 'none']);
const VALID_BTN_SIZES = new Set<UltraButtonSize>(['xs', 'sm', 'md', 'lg']);
const VALID_DENSITIES = new Set<UltraSpacingDensity>(['compact', 'normal', 'relaxed']);

export function sanitizeImportedThemeJson(raw: unknown): UserVisualPreferences | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const source =
    obj.prefs && typeof obj.prefs === 'object' && !Array.isArray(obj.prefs)
      ? (obj.prefs as Record<string, unknown>)
      : obj;

  const out: UserVisualPreferences = { enabled: true };
  if (source.themeMode === 'dark' || source.themeMode === 'light') {
    out.themeMode = source.themeMode;
  }

  const hexKeys = [
    'primaryColor',
    'secondaryColor',
    'accentColor',
    'surfaceBg',
    'cardBg',
    'navBarBg',
    'textColor',
    'borderColor',
    'bannerStartColor',
    'bannerEndColor',
  ] as const;

  for (const key of hexKeys) {
    const val = source[key];
    if (typeof val === 'string' && isValidHexColor(val)) {
      out[key] = expandHex(val);
    }
  }

  if (typeof source.cardStyle === 'string' && VALID_CARD_STYLES.has(source.cardStyle as UltraCardStyle)) {
    out.cardStyle = source.cardStyle as UltraCardStyle;
  }
  if (typeof source.cardShadow === 'string' && VALID_SHADOWS.has(source.cardShadow as UltraShadowLevel)) {
    out.cardShadow = source.cardShadow as UltraShadowLevel;
  }
  if (
    typeof source.cardHoverEffect === 'string' &&
    VALID_HOVERS.has(source.cardHoverEffect as UltraCardHoverEffect)
  ) {
    out.cardHoverEffect = source.cardHoverEffect as UltraCardHoverEffect;
  }
  if (typeof source.buttonSize === 'string' && VALID_BTN_SIZES.has(source.buttonSize as UltraButtonSize)) {
    out.buttonSize = source.buttonSize as UltraButtonSize;
  }
  if (
    typeof source.spacingDensity === 'string' &&
    VALID_DENSITIES.has(source.spacingDensity as UltraSpacingDensity)
  ) {
    out.spacingDensity = source.spacingDensity as UltraSpacingDensity;
  }
  if (typeof source.cardShowImages === 'boolean') {
    out.cardShowImages = source.cardShowImages;
  }
  if (typeof source.cardBorderRadiusPx === 'number' && Number.isFinite(source.cardBorderRadiusPx)) {
    out.cardBorderRadiusPx = clamp(Math.round(source.cardBorderRadiusPx), 0, 28);
  }
  if (typeof source.cardBorderWidthPx === 'number' && Number.isFinite(source.cardBorderWidthPx)) {
    out.cardBorderWidthPx = clamp(Math.round(source.cardBorderWidthPx), 1, 3);
  }
  if (typeof source.buttonRadiusPx === 'number' && Number.isFinite(source.buttonRadiusPx)) {
    out.buttonRadiusPx = clamp(Math.round(source.buttonRadiusPx), 4, 24);
  }
  if (typeof source.fontSizeScale === 'number' && Number.isFinite(source.fontSizeScale)) {
    out.fontSizeScale = clamp(source.fontSizeScale, 0.85, 1.2);
  }
  if (typeof source.bgImageOpacity === 'number' && Number.isFinite(source.bgImageOpacity)) {
    out.bgImageOpacity = clamp(source.bgImageOpacity, 0, 1);
  }
  if (typeof source.displayFont === 'string' && source.displayFont.trim().length <= 48) {
    out.displayFont = source.displayFont.trim();
  }
  if (typeof source.sansFont === 'string' && source.sansFont.trim().length <= 48) {
    out.sansFont = source.sansFont.trim();
  }
  if (typeof source.bannerImageUrl === 'string') {
    const url = source.bannerImageUrl.trim();
    if (
      url === '__SOLID__' ||
      url.startsWith('https://') ||
      url.startsWith('http://') ||
      url.startsWith('/') ||
      url.startsWith('data:image/')
    ) {
      out.bannerImageUrl = url;
    }
  }

  // Must carry at least one meaningful design property besides enabled
  return Object.keys(out).length > 1 ? out : null;
}

export function loadSavedCustomThemes(storageKey: string): SavedCustomTheme[] {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is SavedCustomTheme => Boolean(item?.id && item?.name && item?.prefs))
      .slice(0, 12);
  } catch {
    return [];
  }
}

export function saveCustomThemes(storageKey: string, list: SavedCustomTheme[]): void {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(list.slice(0, 12)));
  } catch {
    // ignore storage quota errors
  }
}

export function loadFavoritePresetIds(storageKey: string): string[] {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string');
  } catch {
    return [];
  }
}

export function saveFavoritePresetIds(storageKey: string, ids: string[]): void {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // ignore storage quota errors
  }
}

export function buildSmartModeTogglePatch(
  accentHex: string,
  primaryHex: string,
  secondaryHex: string,
  targetMode: 'dark' | 'light'
): UserVisualPreferences {
  const accentHsl = hexToHsl(accentHex);
  const surfaceBg =
    targetMode === 'dark'
      ? hslToHex(accentHsl.h, clamp(accentHsl.s * 0.28, 12, 26), 7)
      : hslToHex(accentHsl.h, clamp(accentHsl.s * 0.25, 10, 28), 96);
  const cardBg =
    targetMode === 'dark'
      ? hslToHex(accentHsl.h, clamp(accentHsl.s * 0.26, 12, 24), 11)
      : '#FFFFFF';
  const navBarBg =
    targetMode === 'dark'
      ? hslToHex(accentHsl.h, clamp(accentHsl.s * 0.28, 12, 26), 9)
      : '#FFFFFF';
  const textColor = targetMode === 'dark' ? '#F1F5F9' : '#0F172A';
  const borderColor =
    targetMode === 'dark'
      ? hslToHex(accentHsl.h, clamp(accentHsl.s * 0.55, 22, 62), 38)
      : hslToHex(accentHsl.h, clamp(accentHsl.s * 0.35, 16, 42), 78);
  const nextAccent =
    targetMode === 'dark'
      ? hslToHex(accentHsl.h, clamp(accentHsl.s, 48, 86), clamp(accentHsl.l, 48, 62))
      : hslToHex(accentHsl.h, clamp(accentHsl.s, 48, 86), clamp(accentHsl.l, 32, 46));
  const bannerStartColor = hslToHex(accentHsl.h, clamp(accentHsl.s * 0.5, 16, 45), targetMode === 'dark' ? 11 : 18);
  const bannerEndColor = hslToHex(accentHsl.h, clamp(accentHsl.s, 45, 82), targetMode === 'dark' ? 32 : 36);

  return {
    enabled: true,
    themeMode: targetMode,
    accentColor: nextAccent,
    primaryColor: primaryHex,
    secondaryColor: secondaryHex,
    surfaceBg,
    cardBg,
    navBarBg,
    textColor,
    borderColor,
    bannerStartColor,
    bannerEndColor,
  };
}

export function buildTailwindThemeSnippet(visual: UltraVisualConfig): string {
  return [
    '@theme {',
    `  --color-brand-accent: ${visual.accentColor};`,
    `  --color-brand-primary: ${visual.primaryColor};`,
    `  --color-brand-secondary: ${visual.secondaryColor};`,
    `  --color-brand-surface: ${visual.surfaceBg};`,
    `  --color-brand-card: ${visual.cardBg};`,
    `  --color-brand-nav: ${visual.navBarBg};`,
    `  --color-brand-text: ${visual.textColor};`,
    `  --color-brand-border: ${visual.borderColor};`,
    `  --radius-card: ${visual.cardBorderRadiusPx}px;`,
    `  --radius-btn: ${visual.buttonRadiusPx}px;`,
    `  --font-display: '${visual.displayFont}', system-ui, sans-serif;`,
    `  --font-sans: '${visual.sansFont}', system-ui, sans-serif;`,
    '}',
  ].join('\n');
}

export function encodeShareableThemeCode(prefs: UserVisualPreferences): string {
  const compact: Record<string, unknown> = {
    m: prefs.themeMode,
    p: prefs.primaryColor,
    s: prefs.secondaryColor,
    a: prefs.accentColor,
    sf: prefs.surfaceBg,
    c: prefs.cardBg,
    n: prefs.navBarBg,
    t: prefs.textColor,
    b: prefs.borderColor,
    bs: prefs.bannerStartColor,
    be: prefs.bannerEndColor,
    cs: prefs.cardStyle,
    cr: prefs.cardBorderRadiusPx,
    cw: prefs.cardBorderWidthPx,
    sh: prefs.cardShadow,
    ch: prefs.cardHoverEffect,
    br: prefs.buttonRadiusPx,
    bz: prefs.buttonSize,
    sd: prefs.spacingDensity,
    df: prefs.displayFont,
    ff: prefs.sansFont,
    fs: prefs.fontSizeScale,
  };
  const json = JSON.stringify(compact);
  const b64 = btoa(unescape(encodeURIComponent(json)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
  return `SPTHEME:${b64}`;
}

export function decodeShareableThemeCode(raw: string): UserVisualPreferences | null {
  try {
    const cleaned = raw.trim().replace(/^SPTHEME:/i, '');
    if (!cleaned) return null;
    const padded = cleaned.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = padded.length % 4 === 0 ? 0 : 4 - (padded.length % 4);
    const json = decodeURIComponent(escape(atob(padded + '='.repeat(padLen))));
    const c = JSON.parse(json) as Record<string, unknown>;
    return sanitizeImportedThemeJson({
      themeMode: c.m,
      primaryColor: c.p,
      secondaryColor: c.s,
      accentColor: c.a,
      surfaceBg: c.sf,
      cardBg: c.c,
      navBarBg: c.n,
      textColor: c.t,
      borderColor: c.b,
      bannerStartColor: c.bs,
      bannerEndColor: c.be,
      cardStyle: c.cs,
      cardBorderRadiusPx: c.cr,
      cardBorderWidthPx: c.cw,
      cardShadow: c.sh,
      cardHoverEffect: c.ch,
      buttonRadiusPx: c.br,
      buttonSize: c.bz,
      spacingDensity: c.sd,
      displayFont: c.df,
      sansFont: c.ff,
      fontSizeScale: c.fs,
    });
  } catch {
    return null;
  }
}

export async function extractDominantColorsFromImage(file: File, maxColors = 5): Promise<string[]> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onerror = () => resolve([]);
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve([]);
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          const size = 64;
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          if (!ctx) return resolve([]);
          ctx.drawImage(img, 0, 0, size, size);
          const data = ctx.getImageData(0, 0, size, size).data;
          const buckets = new Map<string, { r: number; g: number; b: number; count: number }>();

          for (let i = 0; i < data.length; i += 4) {
            const a = data[i + 3];
            if (a < 180) continue;
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            // Skip near-white and near-black extremes so brand hues surface clearly
            const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
            if (lum < 22 || lum > 240) continue;

            const qr = Math.round(r / 32) * 32;
            const qg = Math.round(g / 32) * 32;
            const qb = Math.round(b / 32) * 32;
            const key = `${qr}_${qg}_${qb}`;
            const cur = buckets.get(key);
            if (cur) {
              cur.r += r;
              cur.g += g;
              cur.b += b;
              cur.count += 1;
            } else {
              buckets.set(key, { r, g, b, count: 1 });
            }
          }

          const ranked = Array.from(buckets.values())
            .sort((a, b) => b.count - a.count)
            .map((entry) => rgbToHex(entry.r / entry.count, entry.g / entry.count, entry.b / entry.count));

          const distinct: string[] = [];
          for (const hex of ranked) {
            const hsl = hexToHsl(hex);
            const tooClose = distinct.some((other) => {
              const oh = hexToHsl(other);
              const hueDiff = Math.min(Math.abs(hsl.h - oh.h), 360 - Math.abs(hsl.h - oh.h));
              const lumDiff = Math.abs(hsl.l - oh.l);
              return hueDiff < 24 && lumDiff < 18;
            });
            if (!tooClose) distinct.push(hex);
            if (distinct.length >= maxColors) break;
          }

          resolve(distinct.length > 0 ? distinct : ranked.slice(0, maxColors));
        } catch {
          resolve([]);
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}
