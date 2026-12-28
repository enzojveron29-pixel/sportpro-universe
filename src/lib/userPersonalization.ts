import { setCloudLocalItem } from './cloudLocalWrite';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import {
  UltraButtonSize,
  UltraCardHoverEffect,
  UltraCardStyle,
  UltraShadowLevel,
  UltraSpacingDensity,
  UltraVisualConfig,
} from '../types/ultraEditor';
import heroAthleticArenaImg from '../assets/images/hero_athletic_arena_1797184780137.jpg';
import arenaBgImg from '../assets/images/sportpro_arena_bg_1796738276731.jpg';
import gymHeroImg from '../assets/images/sportpro_gym_hero_1796765380599.jpg';
import tacticalPitchImg from '../assets/images/sportpro_tactical_pitch_1796738276125.jpg';
import galleryTorneosNightImg from '../assets/images/gallery_torneos_night_1797184780930.jpg';
import sunsetTrainingImg from '../assets/images/muro_training_sunset_1796851686436.jpg';
import { EXTRA_50_THEME_PRESETS, type ThemePresetCategory } from '../data/universeThemePresets';

export interface UserVisualPreferences {
  enabled: boolean;
  presetId?: string;
  themeMode?: 'dark' | 'light';
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  surfaceBg?: string;
  cardBg?: string;
  navBarBg?: string;
  textColor?: string;
  borderColor?: string;
  bannerStartColor?: string;
  bannerEndColor?: string;
  cardStyle?: UltraCardStyle;
  cardBorderRadiusPx?: number;
  cardBorderWidthPx?: number;
  cardShadow?: UltraShadowLevel;
  cardHoverEffect?: UltraCardHoverEffect;
  cardShowImages?: boolean;
  buttonRadiusPx?: number;
  buttonSize?: UltraButtonSize;
  spacingDensity?: UltraSpacingDensity;
  displayFont?: string;
  sansFont?: string;
  fontSizeScale?: number;
  bannerImageUrl?: string;
  bgImageOpacity?: number;
  updatedAtISO?: string;
}

export const DEFAULT_USER_VISUAL_PREFS: UserVisualPreferences = {
  enabled: false,
};

export interface VisualThemePreset {
  id: string;
  name: string;
  subtitle: string;
  category?: ThemePresetCategory;
  themeMode: 'dark' | 'light';
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  surfaceBg: string;
  cardBg: string;
  navBarBg?: string;
  textColor?: string;
  borderColor?: string;
  bannerStartColor: string;
  bannerEndColor: string;
  cardStyle: UltraCardStyle;
  cardBorderRadiusPx: number;
  cardShadow: UltraShadowLevel;
  cardHoverEffect: UltraCardHoverEffect;
}

const BASE_VISUAL_THEME_PRESETS: VisualThemePreset[] = [
  {
    id: 'crimson_arena',
    name: 'Crimson Arena',
    subtitle: 'Obsidiana profunda, carmesí competitivo y tarjetas neon glass.',
    category: 'estadio',
    themeMode: 'dark',
    primaryColor: '#2E8B6D',
    secondaryColor: '#3B7DDD',
    accentColor: '#C83246',
    surfaceBg: '#0B0E14',
    cardBg: '#111622',
    navBarBg: '#0B0E14',
    bannerStartColor: '#171C28',
    bannerEndColor: '#591C28',
    cardStyle: 'neon',
    cardBorderRadiusPx: 16,
    cardShadow: 'md',
    cardHoverEffect: 'lift',
  },
  {
    id: 'emerald_olympic',
    name: 'Esmeralda Olímpico',
    subtitle: 'Verde estadio, acento esmeralda y bordes cristalinos.',
    category: 'clubes',
    themeMode: 'dark',
    primaryColor: '#2E8B6D',
    secondaryColor: '#2B8499',
    accentColor: '#2E8B6D',
    surfaceBg: '#091210',
    cardBg: '#0F1C19',
    navBarBg: '#0A1613',
    borderColor: '#2E8B6D',
    bannerStartColor: '#0F221D',
    bannerEndColor: '#1E5443',
    cardStyle: 'glass',
    cardBorderRadiusPx: 18,
    cardShadow: 'glow',
    cardHoverEffect: 'glow',
  },
  {
    id: 'galactic_blue',
    name: 'Azul Galáctico',
    subtitle: 'Pizarra nocturna, azul eléctrico y tarjetas con degradado.',
    category: 'energia',
    themeMode: 'dark',
    primaryColor: '#3B7DDD',
    secondaryColor: '#735EC2',
    accentColor: '#3B7DDD',
    surfaceBg: '#0A0F1A',
    cardBg: '#101829',
    navBarBg: '#0B1221',
    borderColor: '#3B7DDD',
    bannerStartColor: '#121D36',
    bannerEndColor: '#264B8A',
    cardStyle: 'gradient',
    cardBorderRadiusPx: 16,
    cardShadow: 'md',
    cardHoverEffect: 'lift',
  },
  {
    id: 'amber_champions',
    name: 'Oro Campeonato',
    subtitle: 'Grafito oscuro, detalles dorados y contorno deportivo.',
    category: 'lujo',
    themeMode: 'dark',
    primaryColor: '#C68A32',
    secondaryColor: '#C96846',
    accentColor: '#C68A32',
    surfaceBg: '#100E0B',
    cardBg: '#191612',
    navBarBg: '#14110D',
    borderColor: '#C68A32',
    bannerStartColor: '#1F1A12',
    bannerEndColor: '#69451A',
    cardStyle: 'bordered',
    cardBorderRadiusPx: 12,
    cardShadow: 'md',
    cardHoverEffect: 'scale',
  },
  {
    id: 'violet_studio',
    name: 'Estudio Nocturno',
    subtitle: 'Violeta técnico, tarjetas sólidas limpias y tipografía precisa.',
    category: 'estadio',
    themeMode: 'dark',
    primaryColor: '#735EC2',
    secondaryColor: '#B54B74',
    accentColor: '#735EC2',
    surfaceBg: '#0D0B14',
    cardBg: '#161324',
    navBarBg: '#110E1C',
    borderColor: '#735EC2',
    bannerStartColor: '#1B1630',
    bannerEndColor: '#483884',
    cardStyle: 'solid',
    cardBorderRadiusPx: 20,
    cardShadow: 'sm',
    cardHoverEffect: 'lift',
  },
  {
    id: 'light_editorial',
    name: 'Blanco Editorial',
    subtitle: 'Modo claro de alto contraste, líneas finas y lectura nítida.',
    category: 'claro',
    themeMode: 'light',
    primaryColor: '#2E8B6D',
    secondaryColor: '#3B7DDD',
    accentColor: '#C83246',
    surfaceBg: '#F6F8FB',
    cardBg: '#FFFFFF',
    navBarBg: '#FFFFFF',
    bannerStartColor: '#1E293B',
    bannerEndColor: '#8A1B2B',
    cardStyle: 'editorial',
    cardBorderRadiusPx: 12,
    cardShadow: 'sm',
    cardHoverEffect: 'lift',
  },
  {
    id: 'light_nordic_sky',
    name: 'Día Nórdico',
    subtitle: 'Claro suave con azul deportivo y tarjetas translúcidas.',
    category: 'claro',
    themeMode: 'light',
    primaryColor: '#3B7DDD',
    secondaryColor: '#2B8499',
    accentColor: '#2D64B5',
    surfaceBg: '#EEF3F9',
    cardBg: '#FFFFFF',
    navBarBg: '#F7FAFE',
    borderColor: '#3B7DDD',
    bannerStartColor: '#162844',
    bannerEndColor: '#2D64B5',
    cardStyle: 'glass',
    cardBorderRadiusPx: 18,
    cardShadow: 'sm',
    cardHoverEffect: 'lift',
  },
  {
    id: 'hydro_cyan',
    name: 'Cian Hidro',
    subtitle: 'Inspirado en natación y alto rendimiento metabólico.',
    category: 'naturaleza',
    themeMode: 'dark',
    primaryColor: '#2B8499',
    secondaryColor: '#3B7DDD',
    accentColor: '#2B8499',
    surfaceBg: '#081216',
    cardBg: '#0E1C22',
    navBarBg: '#09161B',
    borderColor: '#2B8499',
    bannerStartColor: '#0C232A',
    bannerEndColor: '#1C5563',
    cardStyle: 'neon',
    cardBorderRadiusPx: 16,
    cardShadow: 'glow',
    cardHoverEffect: 'glow',
  },
];

export const VISUAL_THEME_PRESETS: VisualThemePreset[] = [
  ...BASE_VISUAL_THEME_PRESETS,
  ...EXTRA_50_THEME_PRESETS,
];

export const CARD_STYLE_OPTIONS: Array<{
  id: UltraCardStyle;
  name: string;
  description: string;
}> = [
  {
    id: 'neon',
    name: 'Neon Arena',
    description: 'Borde luminoso sutil con barra superior de color y relieve deportivo.',
  },
  {
    id: 'glass',
    name: 'Cristal Glass',
    description: 'Superficie translúcida con desenfoque de fondo y reflejo limpio.',
  },
  {
    id: 'solid',
    name: 'Sólido Mate',
    description: 'Bloque sólido opaco de máxima legibilidad y contraste estable.',
  },
  {
    id: 'editorial',
    name: 'Minimal Editorial',
    description: 'Líneas finas de 1px, sin sombras pesadas y estética ejecutiva.',
  },
  {
    id: 'gradient',
    name: 'Degradado Dinámico',
    description: 'Lavado diagonal suave combinando tu color primario y secundario.',
  },
  {
    id: 'bordered',
    name: 'Contorno Pro',
    description: 'Marco definido de mayor grosor con acento marcado en cada tarjeta.',
  },
];

export const WALLPAPER_OPTIONS: Array<{ id: string; label: string; url: string }> = [
  { id: 'default_arena', label: 'Arena Principal', url: '/assets/aistudio/image_fde1484d.png' },
  { id: 'athletic_arena', label: 'Estadio Atlético', url: heroAthleticArenaImg },
  { id: 'arena_night', label: 'Arena Nocturna', url: arenaBgImg },
  { id: 'smart_gym', label: 'Gimnasio Elite', url: gymHeroImg },
  { id: 'tactical_pitch', label: 'Campo Táctico', url: tacticalPitchImg },
  { id: 'torneos_night', label: 'Noche de Torneos', url: galleryTorneosNightImg },
  { id: 'sunset_field', label: 'Entrenamiento Ocaso', url: sunsetTrainingImg },
  { id: 'solid_clean', label: 'Sin Imagen (Fondo Puro)', url: '__SOLID__' },
];

export function isValidHexColor(val?: string): val is string {
  return Boolean(val && /^#[0-9A-Fa-f]{6}$/.test(val.trim()));
}

export function getHexLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return 0;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function isLightHexColor(hex?: string): boolean | null {
  if (!isValidHexColor(hex)) return null;
  return getHexLuminance(hex) > 0.48;
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(200, 50, 70, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function adjustHexBrightness(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  const r = clamp(parseInt(clean.slice(0, 2), 16) * factor);
  const g = clamp(parseInt(clean.slice(2, 4), 16) * factor);
  const b = clamp(parseInt(clean.slice(4, 6), 16) * factor);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export function mixHexColors(hexA: string, hexB: string, weightA: number): string {
  const a = hexA.replace('#', '');
  const b = hexB.replace('#', '');
  if (a.length !== 6 || b.length !== 6) return hexA;
  const w = Math.max(0, Math.min(1, weightA));
  const r = Math.round(parseInt(a.slice(0, 2), 16) * w + parseInt(b.slice(0, 2), 16) * (1 - w));
  const g = Math.round(parseInt(a.slice(2, 4), 16) * w + parseInt(b.slice(2, 4), 16) * (1 - w));
  const bl = Math.round(parseInt(a.slice(4, 6), 16) * w + parseInt(b.slice(4, 6), 16) * (1 - w));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${bl.toString(16).padStart(2, '0')}`;
}

export function buildHexShadeScale(
  baseHex: string
): Record<'50' | '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900' | '950', string> {
  const base = isValidHexColor(baseHex) ? baseHex : '#C83246';
  return {
    '50': mixHexColors(base, '#FFFFFF', 0.08),
    '100': mixHexColors(base, '#FFFFFF', 0.16),
    '200': mixHexColors(base, '#FFFFFF', 0.30),
    '300': mixHexColors(base, '#FFFFFF', 0.50),
    '400': mixHexColors(base, '#FFFFFF', 0.74),
    '500': base,
    '600': mixHexColors(base, '#05070B', 0.84),
    '700': mixHexColors(base, '#05070B', 0.70),
    '800': mixHexColors(base, '#05070B', 0.56),
    '900': mixHexColors(base, '#05070B', 0.44),
    '950': mixHexColors(base, '#05070B', 0.24),
  };
}

export function getUserVisualStorageKey(userId: string, institutionId: string): string {
  return `sportpro_user_visual_v1_${userId}_${institutionId}`;
}

export function loadUserVisualPrefs(userId: string, institutionId: string): UserVisualPreferences {
  try {
    const scoped = localStorage.getItem(getUserVisualStorageKey(userId, institutionId));
    if (scoped) {
      const parsed = JSON.parse(scoped) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return { ...DEFAULT_USER_VISUAL_PREFS, ...(parsed as UserVisualPreferences) };
      }
    }
    const globalFallback = localStorage.getItem(`sportpro_user_visual_v1_${userId}_global`);
    if (globalFallback) {
      const parsed = JSON.parse(globalFallback) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return { ...DEFAULT_USER_VISUAL_PREFS, ...(parsed as UserVisualPreferences) };
      }
    }
    return DEFAULT_USER_VISUAL_PREFS;
  } catch {
    return DEFAULT_USER_VISUAL_PREFS;
  }
}

export function saveUserVisualPrefs(
  userId: string,
  institutionId: string,
  prefs: UserVisualPreferences,
  applyAllInstitutions = false
): void {
  try {
    const payload = JSON.stringify({ ...prefs, updatedAtISO: new Date().toISOString() });
    setCloudLocalItem(getUserVisualStorageKey(userId, institutionId), payload);
    if (applyAllInstitutions) {
      setCloudLocalItem(`sportpro_user_visual_v1_${userId}_global`, payload);
    }
  } catch {
    // Non-blocking storage quota fallback
  }
}

export function mergeUserVisualIntoEffective(
  base: UltraVisualConfig,
  userPrefs: UserVisualPreferences
): UltraVisualConfig {
  if (!userPrefs.enabled) return base;
  return {
    ...base,
    primaryColor: isValidHexColor(userPrefs.primaryColor) ? userPrefs.primaryColor : base.primaryColor,
    secondaryColor: isValidHexColor(userPrefs.secondaryColor) ? userPrefs.secondaryColor : base.secondaryColor,
    accentColor: isValidHexColor(userPrefs.accentColor) ? userPrefs.accentColor : base.accentColor,
    surfaceBg: userPrefs.surfaceBg !== undefined ? userPrefs.surfaceBg : base.surfaceBg,
    cardBg: userPrefs.cardBg !== undefined ? userPrefs.cardBg : base.cardBg,
    navBarBg: isValidHexColor(userPrefs.navBarBg) ? userPrefs.navBarBg : base.navBarBg,
    textColor: isValidHexColor(userPrefs.textColor) ? userPrefs.textColor : base.textColor,
    borderColor: isValidHexColor(userPrefs.borderColor) ? userPrefs.borderColor : base.borderColor,
    bannerStartColor: isValidHexColor(userPrefs.bannerStartColor)
      ? userPrefs.bannerStartColor
      : base.bannerStartColor,
    bannerEndColor: isValidHexColor(userPrefs.bannerEndColor)
      ? userPrefs.bannerEndColor
      : base.bannerEndColor,
    cardStyle: userPrefs.cardStyle ?? base.cardStyle ?? 'neon',
    cardBorderRadiusPx:
      typeof userPrefs.cardBorderRadiusPx === 'number'
        ? userPrefs.cardBorderRadiusPx
        : base.cardBorderRadiusPx,
    cardBorderWidthPx:
      typeof userPrefs.cardBorderWidthPx === 'number'
        ? userPrefs.cardBorderWidthPx
        : base.cardBorderWidthPx ?? 1,
    cardShadow: userPrefs.cardShadow ?? base.cardShadow,
    cardHoverEffect: userPrefs.cardHoverEffect ?? base.cardHoverEffect ?? 'lift',
    cardShowImages:
      typeof userPrefs.cardShowImages === 'boolean'
        ? userPrefs.cardShowImages
        : base.cardShowImages ?? true,
    buttonRadiusPx:
      typeof userPrefs.buttonRadiusPx === 'number' ? userPrefs.buttonRadiusPx : base.buttonRadiusPx,
    buttonSize: userPrefs.buttonSize ?? base.buttonSize,
    spacingDensity: userPrefs.spacingDensity ?? base.spacingDensity,
    displayFont: userPrefs.displayFont || base.displayFont,
    sansFont: userPrefs.sansFont || base.sansFont,
    fontSizeScale:
      typeof userPrefs.fontSizeScale === 'number' ? userPrefs.fontSizeScale : base.fontSizeScale,
    bannerImageUrl:
      userPrefs.bannerImageUrl !== undefined ? userPrefs.bannerImageUrl : base.bannerImageUrl,
    bgImageOpacity:
      typeof userPrefs.bgImageOpacity === 'number' ? userPrefs.bgImageOpacity : base.bgImageOpacity ?? 0.5,
  };
}

function sanitizePrefsForFirestore(prefs: UserVisualPreferences): Record<string, unknown> {
  const out: Record<string, unknown> = {
    enabled: Boolean(prefs.enabled),
  };
  if (prefs.presetId) out.presetId = String(prefs.presetId).slice(0, 64);
  if (prefs.themeMode === 'dark' || prefs.themeMode === 'light') out.themeMode = prefs.themeMode;
  if (isValidHexColor(prefs.primaryColor)) out.primaryColor = prefs.primaryColor;
  if (isValidHexColor(prefs.secondaryColor)) out.secondaryColor = prefs.secondaryColor;
  if (isValidHexColor(prefs.accentColor)) out.accentColor = prefs.accentColor;
  if (typeof prefs.surfaceBg === 'string' && prefs.surfaceBg.length <= 24) out.surfaceBg = prefs.surfaceBg;
  if (typeof prefs.cardBg === 'string' && prefs.cardBg.length <= 24) out.cardBg = prefs.cardBg;
  if (isValidHexColor(prefs.navBarBg)) out.navBarBg = prefs.navBarBg;
  if (isValidHexColor(prefs.textColor)) out.textColor = prefs.textColor;
  if (isValidHexColor(prefs.borderColor)) out.borderColor = prefs.borderColor;
  if (isValidHexColor(prefs.bannerStartColor)) out.bannerStartColor = prefs.bannerStartColor;
  if (isValidHexColor(prefs.bannerEndColor)) out.bannerEndColor = prefs.bannerEndColor;
  if (prefs.cardStyle) out.cardStyle = prefs.cardStyle;
  if (typeof prefs.cardBorderRadiusPx === 'number') {
    out.cardBorderRadiusPx = Math.max(0, Math.min(32, Math.round(prefs.cardBorderRadiusPx)));
  }
  if (typeof prefs.cardBorderWidthPx === 'number') {
    out.cardBorderWidthPx = Math.max(1, Math.min(4, Math.round(prefs.cardBorderWidthPx)));
  }
  if (prefs.cardShadow) out.cardShadow = prefs.cardShadow;
  if (prefs.cardHoverEffect) out.cardHoverEffect = prefs.cardHoverEffect;
  if (typeof prefs.cardShowImages === 'boolean') out.cardShowImages = prefs.cardShowImages;
  if (typeof prefs.buttonRadiusPx === 'number') {
    out.buttonRadiusPx = Math.max(0, Math.min(28, Math.round(prefs.buttonRadiusPx)));
  }
  if (prefs.displayFont) out.displayFont = String(prefs.displayFont).slice(0, 48);
  if (prefs.sansFont) out.sansFont = String(prefs.sansFont).slice(0, 48);
  if (typeof prefs.fontSizeScale === 'number') {
    out.fontSizeScale = Math.max(0.85, Math.min(1.25, Number(prefs.fontSizeScale.toFixed(2))));
  }
  if (typeof prefs.bannerImageUrl === 'string' && prefs.bannerImageUrl.length <= 500) {
    out.bannerImageUrl = prefs.bannerImageUrl;
  }
  if (typeof prefs.bgImageOpacity === 'number') {
    out.bgImageOpacity = Math.max(0, Math.min(1, Number(prefs.bgImageOpacity.toFixed(2))));
  }
  return out;
}

export async function loadUserVisualPrefsFromFirestore(
  userId: string,
  institutionId: string
): Promise<UserVisualPreferences | null> {
  if (!auth.currentUser || auth.currentUser.uid !== userId || !auth.currentUser.emailVerified) {
    return null;
  }
  try {
    const snap = await getDoc(doc(db, 'users', userId, 'visual_prefs', institutionId));
    if (!snap.exists()) return null;
    const data = snap.data() as { prefs?: UserVisualPreferences };
    return data?.prefs ? { ...DEFAULT_USER_VISUAL_PREFS, ...data.prefs } : null;
  } catch {
    return null;
  }
}

export async function saveUserVisualPrefsToFirestore(
  userId: string,
  institutionId: string,
  prefs: UserVisualPreferences
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== userId || !auth.currentUser.emailVerified) {
    return;
  }
  try {
    await setDoc(doc(db, 'users', userId, 'visual_prefs', institutionId), {
      userId,
      institutionId,
      prefs: sanitizePrefsForFirestore(prefs),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('No se pudo sincronizar visual_prefs en Firestore (se mantiene copia local):', err);
  }
}
