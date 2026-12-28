export type InitStatus =
  | 'NOT_STARTED'
  | 'INITIALIZING'
  | 'LOADING'
  | 'READY'
  | 'PARTIALLY_READY'
  | 'ERROR';

export type InitTaskTier = 'critical' | 'module_prep' | 'background';

export type InitTaskStatus = 'pending' | 'running' | 'completed' | 'failed' | 'skipped';

export type InitTaskId =
  | 'platform_boot'
  | 'network'
  | 'backend'
  | 'database'
  | 'splash_config'
  | 'auth'
  | 'permissions'
  | 'institution_sync'
  | 'notifications'
  | 'storage'
  | 'modules'
  | 'assets'
  | 'background_warmup';

export interface InitTaskRecord {
  id: InitTaskId;
  label: string;
  statusMessage: string;
  tier: InitTaskTier;
  weight: number;
  status: InitTaskStatus;
  durationMs?: number;
  error?: string;
  recoverable: boolean;
}

export interface ServiceHealthSnapshot {
  online: boolean;
  serverOk: boolean;
  serverLatencyMs: number | null;
  firestoreOk: boolean;
  firestoreLatencyMs: number | null;
  authResolved: boolean;
  authenticated: boolean;
  activeRole: string | null;
  activeInstitutionId: string | null;
  validatedModulesCount: number;
  nonCriticalWarnings: string[];
}

export interface SplashPaletteColors {
  bgDeep: string;
  bgCharcoal: string;
  bgSecondary: string;
  redDark: string;
  redIntense: string;
  redLuminous: string;
  textWhite: string;
}

export type SplashStartupMode = 'require_enter' | 'auto_continue' | 'auto_if_authenticated';

export interface SplashScreenConfig {
  id: 'splash_screen';
  enabled: boolean;
  animationsEnabled: boolean;
  logoMode: 'official' | 'custom_url';
  customLogoUrl: string;
  platformName: string;
  slogan: string;
  welcomeMessage: string;
  colors: SplashPaletteColors;
  durationMs: number;
  effects: {
    particles: boolean;
    lightRays: boolean;
    smokeDepth: boolean;
    redFlash: boolean;
  };
  ui: {
    showProgressBar: boolean;
    showPercentage: boolean;
    showEnterButton: boolean;
    enterButtonLabel: string;
  };
  behavior: {
    startupMode: SplashStartupMode;
    playOncePerSession: boolean;
  };
  version: number;
  updatedByUid?: string;
  updatedByName?: string;
  updatedAtISO?: string;
}

export interface InitSnapshot {
  status: InitStatus;
  progress: number;
  currentMessage: string;
  tasks: InitTaskRecord[];
  health: ServiceHealthSnapshot;
  errorSummary: string | null;
  failedCriticalTaskId: InitTaskId | null;
  retryCount: number;
  startedAtMs: number;
  finishedAtMs: number | null;
  config: SplashScreenConfig;
}
