import {
  InitSnapshot,
  InitTaskId,
  InitTaskRecord,
  InitTaskStatus,
  SplashScreenConfig,
} from '../../types/startup';
import {
  checkBackendHealth,
  checkFirestoreConnectivity,
  checkInternetConnectivity,
} from './ConnectionChecker';
import { classifyStartupError } from './ErrorRecovery';
import { computeRealProgress, resolveCurrentStatusMessage } from './InitializationStatus';
import { createInitialTasks } from './InitializationTasks';
import {
  initializeNotificationSubsystem,
  preloadStartupAssets,
  scheduleBackgroundWarmup,
  validatePlatformModules,
  verifyStorageAvailability,
} from './ModuleInitializer';
import { resolveAuthSession } from './SessionInitializer';
import {
  DEFAULT_SPLASH_CONFIG,
  loadPublishedSplashConfig,
  readCachedSplashConfig,
  sanitizeSplashConfig,
  subscribeSplashConfig,
  writeCachedSplashConfig,
} from './SplashConfigService';

export interface ExternalAppContextState {
  authLoading: boolean;
  authenticated: boolean;
  role: string | null;
  institutionId: string | null;
  customModulesCount?: number;
  bannerImageUrl?: string;
}

type Listener = (snapshot: InitSnapshot) => void;

class AppInitializerEngine {
  private snapshot: InitSnapshot;
  private listeners = new Set<Listener>();
  private runningPromise: Promise<InitSnapshot> | null = null;
  private hasBootedOnce = false;
  private externalCtx: ExternalAppContextState = {
    authLoading: true,
    authenticated: false,
    role: null,
    institutionId: null,
  };
  private contextWaiters: Array<() => void> = [];
  private configUnsubscribe: (() => void) | null = null;
  private backgroundCleanup: (() => void) | null = null;

  constructor() {
    const cachedConfig = readCachedSplashConfig();
    const initialTasks = createInitialTasks();
    this.snapshot = {
      status: 'NOT_STARTED',
      progress: 0,
      currentMessage: 'Iniciando plataforma...',
      tasks: initialTasks,
      health: {
        online: checkInternetConnectivity(),
        serverOk: false,
        serverLatencyMs: null,
        firestoreOk: false,
        firestoreLatencyMs: null,
        authResolved: false,
        authenticated: false,
        activeRole: null,
        activeInstitutionId: null,
        validatedModulesCount: 0,
        nonCriticalWarnings: [],
      },
      errorSummary: null,
      failedCriticalTaskId: null,
      retryCount: 0,
      startedAtMs: 0,
      finishedAtMs: null,
      config: cachedConfig,
    };
  }

  public getSnapshot(): InitSnapshot {
    return this.snapshot;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.snapshot);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public syncExternalContext(ctx: ExternalAppContextState): void {
    const prevAuthLoading = this.externalCtx.authLoading;
    const prevAuthenticated = this.externalCtx.authenticated;
    const prevRole = this.externalCtx.role;
    const prevInst = this.externalCtx.institutionId;

    this.externalCtx = { ...ctx };

    if (!ctx.authLoading && this.contextWaiters.length > 0) {
      const waiters = [...this.contextWaiters];
      this.contextWaiters = [];
      waiters.forEach((fn) => fn());
    }

    // Keep health snapshot synced if user logs out or switches session cleanly
    if (
      prevAuthLoading !== ctx.authLoading ||
      prevAuthenticated !== ctx.authenticated ||
      prevRole !== ctx.role ||
      prevInst !== ctx.institutionId
    ) {
      this.patchSnapshot({
        health: {
          ...this.snapshot.health,
          authResolved: !ctx.authLoading,
          authenticated: ctx.authenticated,
          activeRole: ctx.authenticated ? ctx.role : null,
          activeInstitutionId: ctx.authenticated ? ctx.institutionId : null,
        },
      });
    }
  }

  public applyLiveConfig(config: SplashScreenConfig): void {
    this.patchSnapshot({ config });
  }

  public startConfigLiveSync(): void {
    if (this.configUnsubscribe || typeof window === 'undefined') return;
    const unsubFirestore = subscribeSplashConfig((cfg) => {
      this.applyLiveConfig(cfg);
    });
    const onServerUpdate = (evt: Event) => {
      const detail = (evt as CustomEvent).detail;
      if (!detail || typeof detail !== 'object') return;
      const sanitized = sanitizeSplashConfig(detail);
      writeCachedSplashConfig(sanitized);
      this.applyLiveConfig(sanitized);
    };
    window.addEventListener('sportpro-splash-updated', onServerUpdate);
    this.configUnsubscribe = () => {
      unsubFirestore();
      window.removeEventListener('sportpro-splash-updated', onServerUpdate);
    };
  }

  public async initialize(options?: { forceRetry?: boolean }): Promise<InitSnapshot> {
    if (this.runningPromise) {
      return this.runningPromise;
    }
    if (
      this.hasBootedOnce &&
      !options?.forceRetry &&
      (this.snapshot.status === 'READY' || this.snapshot.status === 'PARTIALLY_READY')
    ) {
      return this.snapshot;
    }

    const nextRetry = options?.forceRetry ? this.snapshot.retryCount + 1 : this.snapshot.retryCount;
    this.runningPromise = this.runPipeline(nextRetry).finally(() => {
      this.runningPromise = null;
    });

    return this.runningPromise;
  }

  private emit(): void {
    for (const listener of this.listeners) {
      listener(this.snapshot);
    }
  }

  private patchSnapshot(patch: Partial<InitSnapshot>): void {
    const nextTasks = patch.tasks ?? this.snapshot.tasks;
    const nextStatus = patch.status ?? this.snapshot.status;
    const progress = computeRealProgress(nextTasks, nextStatus);
    const currentMessage = resolveCurrentStatusMessage(nextTasks, nextStatus);

    this.snapshot = {
      ...this.snapshot,
      ...patch,
      tasks: nextTasks,
      status: nextStatus,
      progress,
      currentMessage,
    };
    this.emit();
  }

  private setTaskState(
    taskId: InitTaskId,
    status: InitTaskStatus,
    extra?: Partial<InitTaskRecord>
  ): void {
    const tasks = this.snapshot.tasks.map((task) =>
      task.id === taskId ? { ...task, status, ...extra } : task
    );
    this.patchSnapshot({ tasks });
  }

  private waitForSportProAuthReady(timeoutMs = 5500): Promise<void> {
    if (!this.externalCtx.authLoading) {
      return Promise.resolve();
    }
    return new Promise<void>((resolve) => {
      const timer = window.setTimeout(() => {
        this.contextWaiters = this.contextWaiters.filter((fn) => fn !== done);
        resolve();
      }, timeoutMs);

      const done = () => {
        window.clearTimeout(timer);
        resolve();
      };
      this.contextWaiters.push(done);
    });
  }

  private async runPipeline(retryCount: number): Promise<InitSnapshot> {
    const startedAtMs = Date.now();
    const warnings: string[] = [];
    const freshTasks = createInitialTasks();

    this.patchSnapshot({
      status: 'INITIALIZING',
      tasks: freshTasks,
      errorSummary: null,
      failedCriticalTaskId: null,
      retryCount,
      startedAtMs,
      finishedAtMs: null,
      health: {
        ...this.snapshot.health,
        nonCriticalWarnings: [],
      },
    });

    // Step 1: Core bootstrap
    this.setTaskState('platform_boot', 'running');
    const online = checkInternetConnectivity();
    this.setTaskState('platform_boot', 'completed', {
      durationMs: Date.now() - startedAtMs,
    });

    // Step 2: Critical parallel Tier 1 checks (Network, Server, Database, Splash Config, Auth)
    this.patchSnapshot({ status: 'LOADING' });
    this.setTaskState('network', 'running');
    if (!online) {
      const desc = classifyStartupError('network');
      this.setTaskState('network', 'failed', {
        error: desc.userMessage,
        recoverable: false,
      });
      this.patchSnapshot({
        status: 'ERROR',
        errorSummary: desc.userMessage,
        failedCriticalTaskId: 'network',
        finishedAtMs: Date.now(),
        health: {
          ...this.snapshot.health,
          online: false,
        },
      });
      return this.snapshot;
    }
    this.setTaskState('network', 'completed', { durationMs: 12 });

    this.setTaskState('backend', 'running');
    this.setTaskState('database', 'running');
    this.setTaskState('splash_config', 'running');
    this.setTaskState('auth', 'running');

    const [backendRes, dbRes, splashCfgRes, authRes] = await Promise.all([
      (async () => {
        let res = await checkBackendHealth(4000);
        if (!res.ok) {
          await new Promise((r) => window.setTimeout(r, 350));
          res = await checkBackendHealth(4000);
        }
        if (res.ok) {
          this.setTaskState('backend', 'completed', {
            durationMs: res.latencyMs ?? 0,
          });
        }
        return res;
      })(),
      (async () => {
        let res = await checkFirestoreConnectivity(4500);
        if (!res.ok) {
          await new Promise((r) => window.setTimeout(r, 350));
          res = await checkFirestoreConnectivity(4500);
        }
        if (res.ok) {
          this.setTaskState('database', 'completed', {
            durationMs: res.latencyMs ?? 0,
          });
        }
        return res;
      })(),
      loadPublishedSplashConfig()
        .catch(() => ({
          config: readCachedSplashConfig() || DEFAULT_SPLASH_CONFIG,
          source: 'cache' as const,
        }))
        .then((res) => {
          this.patchSnapshot({ config: res.config });
          this.setTaskState('splash_config', 'completed');
          return res;
        }),
      Promise.all([resolveAuthSession(5000), this.waitForSportProAuthReady(5500)]).then(
        ([sessionRes]) => {
          this.setTaskState('auth', 'completed');
          return sessionRes;
        }
      ),
    ]);

    // Evaluate Backend
    if (!backendRes.ok) {
      const desc = classifyStartupError('backend', backendRes.error);
      this.setTaskState('backend', 'failed', {
        error: desc.userMessage,
        durationMs: backendRes.latencyMs ?? undefined,
        recoverable: false,
      });
      this.patchSnapshot({
        status: 'ERROR',
        errorSummary: desc.userMessage,
        failedCriticalTaskId: 'backend',
        finishedAtMs: Date.now(),
        health: {
          ...this.snapshot.health,
          online: true,
          serverOk: false,
          serverLatencyMs: backendRes.latencyMs,
        },
      });
      return this.snapshot;
    }

    // Evaluate Firestore Database
    if (!dbRes.ok) {
      const desc = classifyStartupError('database', dbRes.error);
      this.setTaskState('database', 'failed', {
        error: desc.userMessage,
        durationMs: dbRes.latencyMs ?? undefined,
        recoverable: false,
      });
      this.patchSnapshot({
        status: 'ERROR',
        errorSummary: desc.userMessage,
        failedCriticalTaskId: 'database',
        finishedAtMs: Date.now(),
        health: {
          ...this.snapshot.health,
          online: true,
          serverOk: true,
          serverLatencyMs: backendRes.latencyMs,
          firestoreOk: false,
          firestoreLatencyMs: dbRes.latencyMs,
        },
      });
      return this.snapshot;
    }

    this.startConfigLiveSync();

    // Step 3: Permissions & Institutional Environment Hydration
    this.setTaskState('permissions', 'running');
    this.setTaskState('institution_sync', 'running');

    const isAuthed = Boolean(authRes.authenticated && this.externalCtx.authenticated);
    const activeRole = isAuthed ? this.externalCtx.role : null;
    const activeInstitutionId = isAuthed ? this.externalCtx.institutionId : null;

    this.setTaskState('permissions', 'completed');
    this.setTaskState('institution_sync', 'completed');

    // Step 4: Tier 2 Module Preparation (Notifications, Storage, Modules, Assets)
    this.setTaskState('notifications', 'running');
    this.setTaskState('storage', 'running');
    this.setTaskState('modules', 'running');
    this.setTaskState('assets', 'running');

    const notifRes = initializeNotificationSubsystem();
    if (!notifRes.supported) {
      warnings.push('Notificaciones de escritorio no disponibles en este navegador.');
    }
    this.setTaskState('notifications', 'completed');

    const storageRes = verifyStorageAvailability();
    if (!storageRes.localStorageOk) {
      warnings.push('Almacenamiento local restringido; operando en memoria de sesión.');
      this.setTaskState('storage', 'failed', {
        error: 'Caché local bloqueado por el navegador.',
        recoverable: true,
      });
    } else {
      this.setTaskState('storage', 'completed');
    }

    const modRes = validatePlatformModules(this.externalCtx.customModulesCount ?? 0);
    if (!modRes.valid) {
      warnings.push('Catálogo modular validado en modo de respaldo.');
      this.setTaskState('modules', 'failed', {
        error: 'Catálogo modular parcial.',
        recoverable: true,
      });
    } else {
      this.setTaskState('modules', 'completed');
    }

    const assetUrls = ['/assets/aistudio/image_fde1484d.png'];
    const isValidAssetUrl = (url?: string): url is string =>
      Boolean(
        url &&
          url !== '__SOLID__' &&
          (url.startsWith('/') || url.startsWith('https://') || url.startsWith('http://'))
      );
    if (isValidAssetUrl(this.externalCtx.bannerImageUrl) && !assetUrls.includes(this.externalCtx.bannerImageUrl)) {
      assetUrls.push(this.externalCtx.bannerImageUrl);
    }
    if (
      splashCfgRes.config.logoMode === 'custom_url' &&
      isValidAssetUrl(splashCfgRes.config.customLogoUrl) &&
      !assetUrls.includes(splashCfgRes.config.customLogoUrl)
    ) {
      assetUrls.push(splashCfgRes.config.customLogoUrl);
    }

    const assetsOutcome = await preloadStartupAssets(assetUrls, 1800);
    if (assetsOutcome.failedCount > 0 && assetsOutcome.loadedCount === 0) {
      warnings.push('Algunos recursos gráficos se descargarán progresivamente.');
    }
    this.setTaskState('assets', 'completed');

    // Finalize Tier 1 + Tier 2 state
    const finalStatus = warnings.length > 0 ? 'PARTIALLY_READY' : 'READY';
    this.hasBootedOnce = true;

    this.patchSnapshot({
      status: finalStatus,
      finishedAtMs: Date.now(),
      health: {
        online: true,
        serverOk: true,
        serverLatencyMs: backendRes.latencyMs,
        firestoreOk: true,
        firestoreLatencyMs: dbRes.latencyMs,
        authResolved: true,
        authenticated: isAuthed,
        activeRole,
        activeInstitutionId,
        validatedModulesCount: modRes.modulesCount,
        nonCriticalWarnings: warnings,
      },
    });

    // Step 5: Tier 3 Progressive Background Warmup (non-blocking)
    this.backgroundCleanup?.();
    this.backgroundCleanup = scheduleBackgroundWarmup(() => {
      this.setTaskState('background_warmup', 'running');
      // Pre-warm optional secondary image/UI routes without impacting responsiveness
      void preloadStartupAssets(['/assets/aistudio/image_fde1484d.png'], 1200).finally(() => {
        this.setTaskState('background_warmup', 'completed');
      });
    });

    return this.snapshot;
  }
}

export const appInitializer = new AppInitializerEngine();
