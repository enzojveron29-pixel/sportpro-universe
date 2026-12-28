import { setCloudLocalItem } from '../cloudLocalWrite';
import { doc, getDoc, getDocFromServer, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, getAuthBearerToken } from '../firebase';
import { SplashPaletteColors, SplashScreenConfig, SplashStartupMode } from '../../types/startup';

export const OFFICIAL_SPLASH_PALETTE: SplashPaletteColors = {
  bgDeep: '#050505',
  bgCharcoal: '#101010',
  bgSecondary: '#171717',
  redDark: '#650000',
  redIntense: '#A00000',
  redLuminous: '#D00000',
  textWhite: '#FFFFFF',
};

export const DEFAULT_SPLASH_CONFIG: SplashScreenConfig = {
  id: 'splash_screen',
  enabled: true,
  animationsEnabled: true,
  logoMode: 'official',
  customLogoUrl: '',
  platformName: 'SPORTPRO UNIVERSE',
  slogan: 'TU INSTITUCIÓN. TU UNIVERSO. TU DEPORTE.',
  welcomeMessage: 'BIENVENIDO. TU PLATAFORMA, SIEMPRE CONECTADA.',
  colors: { ...OFFICIAL_SPLASH_PALETTE },
  durationMs: 3200,
  effects: {
    particles: true,
    lightRays: true,
    smokeDepth: true,
    redFlash: true,
  },
  ui: {
    showProgressBar: true,
    showPercentage: true,
    showEnterButton: true,
    enterButtonLabel: 'INGRESAR',
  },
  behavior: {
    startupMode: 'require_enter',
    playOncePerSession: false,
  },
  version: 1,
};

const LOCAL_CACHE_KEY = 'sportpro_splash_config_v1';

const FIRESTORE_SUPERADMIN_EMAILS = new Set([
  'enzojoseveron@gmail.com',
  'lic.prof.enzoveron@gmail.com',
  'licen.enzojoseveron@gmail.com',
  'lic.enzojveron@gmail.com',
]);

function isVerifiedFirestoreAdmin(): boolean {
  const current = auth.currentUser;
  if (!current || !current.emailVerified || !current.email) return false;
  return FIRESTORE_SUPERADMIN_EMAILS.has(current.email.trim().toLowerCase());
}

function isValidHex(val: unknown): val is string {
  return typeof val === 'string' && /^#[0-9A-Fa-f]{6}$/.test(val.trim());
}

export function isValidSafeSplashLogoUrl(url: unknown): string {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/assets/') ||
    trimmed.startsWith('/src/assets/')
  ) {
    return trimmed.slice(0, 500);
  }
  return '';
}

export function sanitizeSplashConfig(raw: unknown): SplashScreenConfig {
  const input = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const rawColors = (input.colors && typeof input.colors === 'object' ? input.colors : {}) as Record<string, unknown>;
  const rawEffects = (input.effects && typeof input.effects === 'object' ? input.effects : {}) as Record<string, unknown>;
  const rawUi = (input.ui && typeof input.ui === 'object' ? input.ui : {}) as Record<string, unknown>;
  const rawBehavior = (input.behavior && typeof input.behavior === 'object' ? input.behavior : {}) as Record<string, unknown>;

  const startupMode: SplashStartupMode =
    rawBehavior.startupMode === 'auto_continue' || rawBehavior.startupMode === 'auto_if_authenticated'
      ? rawBehavior.startupMode
      : 'require_enter';

  const durationNum = Number(input.durationMs);
  const clampedDuration = Number.isFinite(durationNum)
    ? Math.max(1200, Math.min(12000, Math.round(durationNum)))
    : DEFAULT_SPLASH_CONFIG.durationMs;

  const platformName =
    typeof input.platformName === 'string' && input.platformName.trim().length >= 2
      ? input.platformName.trim().slice(0, 100)
      : DEFAULT_SPLASH_CONFIG.platformName;

  const slogan =
    typeof input.slogan === 'string'
      ? input.slogan.trim().slice(0, 160)
      : DEFAULT_SPLASH_CONFIG.slogan;

  const welcomeMessage =
    typeof input.welcomeMessage === 'string'
      ? input.welcomeMessage.trim().slice(0, 200)
      : DEFAULT_SPLASH_CONFIG.welcomeMessage;

  const customLogoUrl = isValidSafeSplashLogoUrl(input.customLogoUrl);
  const logoMode =
    input.logoMode === 'custom_url' && customLogoUrl ? 'custom_url' : 'official';

  return {
    id: 'splash_screen',
    enabled: typeof input.enabled === 'boolean' ? input.enabled : DEFAULT_SPLASH_CONFIG.enabled,
    animationsEnabled:
      typeof input.animationsEnabled === 'boolean'
        ? input.animationsEnabled
        : DEFAULT_SPLASH_CONFIG.animationsEnabled,
    logoMode,
    customLogoUrl,
    platformName,
    slogan,
    welcomeMessage,
    colors: {
      bgDeep: isValidHex(rawColors.bgDeep) ? rawColors.bgDeep : OFFICIAL_SPLASH_PALETTE.bgDeep,
      bgCharcoal: isValidHex(rawColors.bgCharcoal) ? rawColors.bgCharcoal : OFFICIAL_SPLASH_PALETTE.bgCharcoal,
      bgSecondary: isValidHex(rawColors.bgSecondary) ? rawColors.bgSecondary : OFFICIAL_SPLASH_PALETTE.bgSecondary,
      redDark: isValidHex(rawColors.redDark) ? rawColors.redDark : OFFICIAL_SPLASH_PALETTE.redDark,
      redIntense: isValidHex(rawColors.redIntense) ? rawColors.redIntense : OFFICIAL_SPLASH_PALETTE.redIntense,
      redLuminous: isValidHex(rawColors.redLuminous) ? rawColors.redLuminous : OFFICIAL_SPLASH_PALETTE.redLuminous,
      textWhite: isValidHex(rawColors.textWhite) ? rawColors.textWhite : OFFICIAL_SPLASH_PALETTE.textWhite,
    },
    durationMs: clampedDuration,
    effects: {
      particles: typeof rawEffects.particles === 'boolean' ? rawEffects.particles : true,
      lightRays: typeof rawEffects.lightRays === 'boolean' ? rawEffects.lightRays : true,
      smokeDepth: typeof rawEffects.smokeDepth === 'boolean' ? rawEffects.smokeDepth : true,
      redFlash: typeof rawEffects.redFlash === 'boolean' ? rawEffects.redFlash : true,
    },
    ui: {
      showProgressBar: typeof rawUi.showProgressBar === 'boolean' ? rawUi.showProgressBar : true,
      showPercentage: typeof rawUi.showPercentage === 'boolean' ? rawUi.showPercentage : true,
      showEnterButton: typeof rawUi.showEnterButton === 'boolean' ? rawUi.showEnterButton : true,
      enterButtonLabel:
        typeof rawUi.enterButtonLabel === 'string' && rawUi.enterButtonLabel.trim().length >= 1
          ? rawUi.enterButtonLabel.trim().slice(0, 32)
          : DEFAULT_SPLASH_CONFIG.ui.enterButtonLabel,
    },
    behavior: {
      startupMode,
      playOncePerSession:
        typeof rawBehavior.playOncePerSession === 'boolean'
          ? rawBehavior.playOncePerSession
          : false,
    },
    version: typeof input.version === 'number' && input.version >= 1 ? Math.floor(input.version) : 1,
    updatedByUid: typeof input.updatedByUid === 'string' ? input.updatedByUid : undefined,
    updatedByName: typeof input.updatedByName === 'string' ? input.updatedByName : undefined,
    updatedAtISO: typeof input.updatedAtISO === 'string' ? input.updatedAtISO : undefined,
  };
}

export function readCachedSplashConfig(): SplashScreenConfig {
  if (typeof window === 'undefined') return DEFAULT_SPLASH_CONFIG;
  try {
    const raw = window.localStorage.getItem(LOCAL_CACHE_KEY);
    if (!raw) return DEFAULT_SPLASH_CONFIG;
    return sanitizeSplashConfig(JSON.parse(raw));
  } catch {
    return DEFAULT_SPLASH_CONFIG;
  }
}

export function writeCachedSplashConfig(config: SplashScreenConfig): void {
  if (typeof window === 'undefined') return;
  try {
    setCloudLocalItem(LOCAL_CACHE_KEY, JSON.stringify(config));
  } catch {
    // Non-blocking storage quota error
  }
}

function parseDocEnvelope(data: Record<string, unknown> | undefined): SplashScreenConfig | null {
  if (!data) return null;
  const payload =
    data.payload && typeof data.payload === 'object'
      ? (data.payload as Record<string, unknown>)
      : data;
  return sanitizeSplashConfig({
    ...payload,
    version: typeof data.version === 'number' ? data.version : payload.version,
    updatedByUid: typeof data.updatedByUid === 'string' ? data.updatedByUid : payload.updatedByUid,
    updatedByName: typeof data.updatedByName === 'string' ? data.updatedByName : payload.updatedByName,
  });
}

async function fetchSplashConfigFromServer(): Promise<SplashScreenConfig | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 3200);
  try {
    const resp = await fetch('/api/platform/splash-config', { signal: controller.signal });
    if (!resp.ok) return null;
    const data = (await resp.json()) as { config?: unknown };
    if (!data?.config || typeof data.config !== 'object') return null;
    return sanitizeSplashConfig(data.config);
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function loadPublishedSplashConfig(): Promise<{
  config: SplashScreenConfig;
  source: 'firestore' | 'cache' | 'default';
}> {
  const ref = doc(db, 'platform_config', 'splash_screen');
  const [firestoreResult, serverResult] = await Promise.allSettled([
    Promise.race([
      getDocFromServer(ref),
      new Promise<never>((_, reject) =>
        window.setTimeout(() => reject(new Error('timeout')), 3200)
      ),
    ]),
    fetchSplashConfigFromServer(),
  ]);

  let fsConfig: SplashScreenConfig | null = null;
  if (firestoreResult.status === 'fulfilled' && firestoreResult.value.exists()) {
    fsConfig = parseDocEnvelope(firestoreResult.value.data() as Record<string, unknown>);
  }
  const serverConfig = serverResult.status === 'fulfilled' ? serverResult.value : null;

  if (fsConfig && serverConfig) {
    const best = serverConfig.version >= fsConfig.version ? serverConfig : fsConfig;
    writeCachedSplashConfig(best);
    return { config: best, source: 'firestore' };
  }
  if (serverConfig) {
    writeCachedSplashConfig(serverConfig);
    return { config: serverConfig, source: 'firestore' };
  }
  if (fsConfig) {
    writeCachedSplashConfig(fsConfig);
    return { config: fsConfig, source: 'firestore' };
  }

  try {
    const cachedSnap = await getDoc(ref);
    if (cachedSnap.exists()) {
      const parsed = parseDocEnvelope(cachedSnap.data() as Record<string, unknown>);
      if (parsed) {
        writeCachedSplashConfig(parsed);
        return { config: parsed, source: 'cache' };
      }
    }
  } catch {
    // Fall back safely to local cache / default
  }
  const local = readCachedSplashConfig();
  return { config: local, source: local.version > 1 ? 'cache' : 'default' };
}

export function subscribeSplashConfig(onUpdate: (config: SplashScreenConfig) => void): () => void {
  const ref = doc(db, 'platform_config', 'splash_screen');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) return;
      const parsed = parseDocEnvelope(snap.data() as Record<string, unknown>);
      if (parsed) {
        const current = readCachedSplashConfig();
        if (parsed.version < current.version) return;
        writeCachedSplashConfig(parsed);
        onUpdate(parsed);
      }
    },
    (error) => {
      // Non-fatal read listener warning; preserve cached config without crashing UI
      console.warn('Splash config subscription warning:', error.message);
    }
  );
}

export async function publishSplashConfig(
  config: SplashScreenConfig,
  actorUid: string,
  actorName: string
): Promise<SplashScreenConfig> {
  const sanitized = sanitizeSplashConfig(config);
  const nextVersion = Math.max(1, sanitized.version + 1);
  let finalConfig: SplashScreenConfig = {
    ...sanitized,
    version: nextVersion,
    updatedByUid: actorUid,
    updatedByName: actorName,
    updatedAtISO: new Date().toISOString(),
  };

  let persistedOnServer = false;
  const token = await getAuthBearerToken();
  if (token) {
    try {
      const resp = await fetch('/api/admin/splash-config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          config: finalConfig,
          actorName,
        }),
      });
      if (resp.ok) {
        const data = (await resp.json().catch(() => ({}))) as { config?: unknown };
        if (data?.config && typeof data.config === 'object') {
          finalConfig = sanitizeSplashConfig(data.config);
        }
        persistedOnServer = true;
      } else {
        const errData = (await resp.json().catch(() => ({}))) as { error?: string };
        if (!isVerifiedFirestoreAdmin()) {
          throw new Error(
            errData.error || 'No se pudo publicar la configuración. Verificá tu sesión de Superadmin.'
          );
        }
      }
    } catch (err) {
      if (!isVerifiedFirestoreAdmin()) {
        throw err instanceof Error
          ? err
          : new Error('No se pudo publicar la configuración de pantalla de inicio.');
      }
    }
  } else if (!isVerifiedFirestoreAdmin()) {
    throw new Error('Necesitás una sesión verificada de Superadministrador para publicar.');
  }

  // Mirror to Firestore when signed in with a verified Firestore Superadmin account
  if (isVerifiedFirestoreAdmin()) {
    const payload = {
      enabled: finalConfig.enabled,
      animationsEnabled: finalConfig.animationsEnabled,
      logoMode: finalConfig.logoMode,
      customLogoUrl: finalConfig.customLogoUrl,
      platformName: finalConfig.platformName,
      slogan: finalConfig.slogan,
      welcomeMessage: finalConfig.welcomeMessage,
      colors: finalConfig.colors,
      durationMs: finalConfig.durationMs,
      effects: finalConfig.effects,
      ui: finalConfig.ui,
      behavior: finalConfig.behavior,
      updatedAtISO: finalConfig.updatedAtISO,
    };
    const ref = doc(db, 'platform_config', 'splash_screen');
    try {
      await setDoc(ref, {
        id: 'splash_screen',
        payload,
        version: finalConfig.version,
        updatedByUid: auth.currentUser?.uid || actorUid,
        updatedByName: actorName,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      if (!persistedOnServer) {
        throw err instanceof Error
          ? err
          : new Error('No se pudo sincronizar la pantalla de inicio con Firestore.');
      }
      console.warn(
        'Splash config Firestore mirror skipped:',
        err instanceof Error ? err.message : String(err)
      );
    }
  }

  writeCachedSplashConfig(finalConfig);
  return finalConfig;
}
