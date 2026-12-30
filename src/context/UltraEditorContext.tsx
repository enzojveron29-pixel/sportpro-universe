import { setCloudLocalItem } from '../lib/cloudLocalWrite';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useSportPro } from './SportProContext';
import {
  UltraAIProposal,
  UltraAutomationExecutionLog,
  UltraAutomationTrigger,
  UltraBackupSnapshot,
  UltraButtonConfig,
  UltraConfigVersion,
  UltraCustomModuleRecord,
  UltraDiagnosticReport,
  UltraEditLock,
  UltraElementOverride,
  UltraLangCode,
  UltraMediaAsset,
  UltraMenuConfig,
  UltraNotificationCampaign,
  UltraPublishedBundle,
  UltraRuntimeError,
  UltraSidebarConfig,
  UltraVisualConfig,
} from '../types/ultraEditor';
import {
  buildDefaultUltraBundle,
  parseUltraAICommand,
  resolveEffectiveMenuConfig,
  resolveEffectiveSidebarConfig,
  resolveEffectiveVisualConfig,
  runComprehensiveDiagnostics,
  isValidExternalOrActionUrl,
} from '../lib/ultraEditorEngine';
import {
  DEFAULT_USER_VISUAL_PREFS,
  UserVisualPreferences,
  VISUAL_THEME_PRESETS,
  adjustHexBrightness,
  buildHexShadeScale,
  getHexLuminance,
  hexToRgba,
  isLightHexColor,
  isValidHexColor,
  loadUserVisualPrefs,
  loadUserVisualPrefsFromFirestore,
  mergeUserVisualIntoEffective,
  saveUserVisualPrefs,
  saveUserVisualPrefsToFirestore,
} from '../lib/userPersonalization';
import { SYSTEM_MODULES } from '../data/catalog';
import { uploadSharedMediaFile } from '../lib/cloudFiles';

const STORAGE_PUBLISHED_KEY = 'sportpro_ultra_published_v3';
const STORAGE_DRAFT_KEY = 'sportpro_ultra_draft_v3';
const STORAGE_VERSIONS_KEY = 'sportpro_ultra_versions_v3';
const STORAGE_BACKUPS_KEY = 'sportpro_ultra_backups_v3';
const STORAGE_MEDIA_KEY = 'sportpro_ultra_media_v3';
const getInstitutionMediaKey = (institutionId: string) => `${STORAGE_MEDIA_KEY}_${institutionId}`;
const STORAGE_CAMPAIGNS_KEY = 'sportpro_ultra_campaigns_v3';
const STORAGE_AUTOLOGS_KEY = 'sportpro_ultra_autologs_v3';
const STORAGE_CUSTOM_RECORDS_PREFIX = 'sportpro_ultra_records_v3_';

export type UltraEditorMode = 'edit' | 'preview' | 'test';
export type UltraSyncStatus = 'synced' | 'draft' | 'syncing' | 'offline';

export interface UltraInspectTarget {
  overrideKey: string;
  selector: string;
  moduleId: string;
  tagName: string;
  label: string;
  text: string;
  isTextLeaf: boolean;
  imageSrc: string;
  computedTextColor: string;
  computedBgColor: string;
  computedBorderColor: string;
  computedFontSizePx: number;
  computedBorderRadiusPx: number;
  ultraId?: string;
  ultraModuleId?: string;
  ultraButtonId?: string;
  rect: { top: number; left: number; width: number; height: number };
}

interface UltraEditorContextValue {
  publishedBundle: UltraPublishedBundle;
  draftBundle: UltraPublishedBundle;
  liveBundle: UltraPublishedBundle; // Effective runtime bundle (draft when Superadmin previews/tests/inspects, else published)
  effectiveVisual: UltraVisualConfig;
  effectiveMenus: UltraMenuConfig;
  effectiveSidebarConfig: UltraSidebarConfig;
  getUltraModuleTitle: (moduleId: string, fallback: string) => string;
  liveInspectMode: boolean;
  setLiveInspectMode: (active: boolean) => void;
  toggleLiveInspectMode: () => void;
  inspectPickEnabled: boolean;
  setInspectPickEnabled: (enabled: boolean) => void;
  selectedInspectTarget: UltraInspectTarget | null;
  setSelectedInspectTarget: (target: UltraInspectTarget | null) => void;
  upsertElementOverride: (override: UltraElementOverride) => void;
  removeElementOverride: (overrideId: string) => void;
  clearPageOverrides: (moduleId: string) => void;
  editorMode: UltraEditorMode;
  setEditorMode: (m: UltraEditorMode) => void;
  hasUnpublishedChanges: boolean;
  syncStatus: UltraSyncStatus;
  canUndo: boolean;
  canRedo: boolean;
  updateDraft: (updater: (prev: UltraPublishedBundle) => UltraPublishedBundle, undoLabel?: string) => void;
  undoDraft: () => void;
  redoDraft: () => void;
  discardDraft: () => void;
  publishDraft: (opts?: {
    label?: string;
    scope?: 'global' | 'institution';
    institutionId?: string;
    scheduledPublishAtISO?: string;
  }) => Promise<{ ok: boolean; version: number; message: string }>;

  versions: UltraConfigVersion[];
  rollbackToVersion: (versionId: string) => void;

  backups: UltraBackupSnapshot[];
  createBackup: (name: string, kind?: UltraBackupSnapshot['kind'], scope?: UltraBackupSnapshot['scope'], institutionId?: string) => UltraBackupSnapshot;
  restoreBackup: (backupId: string, scope?: 'global' | 'institution', targetInstitutionId?: string) => void;
  deleteBackup: (backupId: string) => void;

  activeLocks: UltraEditLock[];
  acquireEditLock: (sectionKey: string, scopeKey: string) => void;
  releaseEditLock: () => void;

  customRecords: UltraCustomModuleRecord[];
  createCustomRecord: (input: {
    moduleId: string;
    category: string;
    subcategory?: string;
    data: Record<string, string | number | boolean>;
  }) => Promise<UltraCustomModuleRecord>;
  updateCustomRecord: (recordId: string, data: Record<string, string | number | boolean>) => Promise<void>;
  deleteCustomRecord: (recordId: string) => Promise<void>;

  mediaLibrary: UltraMediaAsset[];
  addMediaAsset: (asset: Omit<UltraMediaAsset, 'id' | 'createdAtISO'>) => UltraMediaAsset;
  deleteMediaAsset: (id: string) => void;
  replaceMediaUrlEverywhere: (oldUrl: string, newUrl: string) => number;

  campaigns: UltraNotificationCampaign[];
  sendNotificationCampaign: (campaign: Omit<UltraNotificationCampaign, 'id' | 'status' | 'sentAtISO' | 'deliveredCount' | 'readByUserIds'>) => void;
  markCampaignRead: (campaignId: string) => void;

  automationLogs: UltraAutomationExecutionLog[];
  triggerAutomationEvent: (event: UltraAutomationTrigger, ctx?: { label?: string; institutionId?: string; extra?: Record<string, string | number> }) => number;

  runtimeErrors: UltraRuntimeError[];
  reportRuntimeError: (err: Omit<UltraRuntimeError, 'id' | 'timestampISO' | 'resolved'>) => void;
  resolveRuntimeError: (id: string) => void;

  diagnosticReports: UltraDiagnosticReport[];
  runDiagnosticsNow: () => Promise<UltraDiagnosticReport>;

  runAIEditorCommand: (prompt: string) => Promise<UltraAIProposal>;
  applyAIProposalToDraft: (proposal: UltraAIProposal) => void;

  executeUltraButton: (btn: UltraButtonConfig) => { ok: boolean; message: string };
  activeMaintenanceBlock: { blocked: boolean; message: string; disabledModules: string[] };
  isSessionRevokedForCurrentUser: boolean;
  effectiveLanguage: UltraLangCode;
  tUltra: (key: string, fallback: string) => string;
  isFeatureEnabled: (flagKey: string) => boolean;
  sendQuickToast: (msg: string) => void;
  quickToast: string | null;

  userVisualPrefs: UserVisualPreferences;
  updateUserVisualPrefs: (
    patch: Partial<UserVisualPreferences>,
    opts?: { applyAllInstitutions?: boolean; syncTheme?: boolean }
  ) => void;
  applyVisualPresetToUser: (
    presetId: string,
    opts?: { applyAllInstitutions?: boolean }
  ) => void;
  resetUserVisualPrefs: (opts?: { applyAllInstitutions?: boolean }) => void;
  purgeUltraInMemoryData: () => void;
}

const UltraEditorContext = createContext<UltraEditorContextValue | null>(null);

function loadStorageJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const UltraEditorProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    user,
    effectiveRole,
    canEditContent,
    activeInstitution,
    activeModuleId,
    navigateTo,
    addNotification,
    logAudit,
    wsConnected,
    sendWsPacket,
    updateActiveInstitution,
    theme,
    toggleTheme,
    setQrScannerOpen,
    setCommandPaletteOpen,
    setAiDrawerOpen,
  } = useSportPro();

  const [publishedBundle, setPublishedBundle] = useState<UltraPublishedBundle>(() => {
    const defaultB = buildDefaultUltraBundle();
    const saved = loadStorageJson<Partial<UltraPublishedBundle> | null>(STORAGE_PUBLISHED_KEY, null);
    return saved ? { ...defaultB, ...saved } : defaultB;
  });

  const [draftBundle, setDraftBundle] = useState<UltraPublishedBundle>(() => {
    const savedDraft = loadStorageJson<Partial<UltraPublishedBundle> | null>(STORAGE_DRAFT_KEY, null);
    const savedPub = loadStorageJson<Partial<UltraPublishedBundle> | null>(STORAGE_PUBLISHED_KEY, null);
    const defaultB = buildDefaultUltraBundle();
    return savedDraft
      ? { ...defaultB, ...savedDraft }
      : savedPub
      ? { ...defaultB, ...savedPub }
      : defaultB;
  });

  const [editorMode, setEditorMode] = useState<UltraEditorMode>('edit');
  const [liveInspectMode, setLiveInspectMode] = useState<boolean>(false);
  const [inspectPickEnabled, setInspectPickEnabled] = useState<boolean>(true);
  const [selectedInspectTarget, setSelectedInspectTarget] = useState<UltraInspectTarget | null>(null);
  const [syncStatus, setSyncStatus] = useState<UltraSyncStatus>('synced');
  const [undoStack, setUndoStack] = useState<UltraPublishedBundle[]>([]);
  const [redoStack, setRedoStack] = useState<UltraPublishedBundle[]>([]);
  const [quickToast, setQuickToast] = useState<string | null>(null);

  const [userVisualPrefs, setUserVisualPrefs] = useState<UserVisualPreferences>(() =>
    loadUserVisualPrefs(user?.uid || 'guest', activeInstitution.id)
  );
  const lastLoadedVisualKeyRef = useRef<string>('');

  useEffect(() => {
    if ((!canEditContent || effectiveRole !== 'Superadmin') && liveInspectMode) {
      setLiveInspectMode(false);
      setSelectedInspectTarget(null);
    }
  }, [canEditContent, effectiveRole, liveInspectMode]);

  const toggleLiveInspectMode = useCallback(() => {
    if (!canEditContent || effectiveRole !== 'Superadmin') return;
    setLiveInspectMode((prev) => {
      const next = !prev;
      if (!next) {
        setSelectedInspectTarget(null);
      } else {
        setInspectPickEnabled(true);
      }
      return next;
    });
  }, [canEditContent, effectiveRole]);

  const sendQuickToast = useCallback((msg: string) => {
    setQuickToast(msg);
    window.setTimeout(() => {
      setQuickToast((prev) => (prev === msg ? null : prev));
    }, 4000);
  }, []);

  const [versions, setVersions] = useState<UltraConfigVersion[]>(() =>
    loadStorageJson<UltraConfigVersion[]>(STORAGE_VERSIONS_KEY, [])
  );

  const [backups, setBackups] = useState<UltraBackupSnapshot[]>(() =>
    loadStorageJson<UltraBackupSnapshot[]>(STORAGE_BACKUPS_KEY, [])
  );

  const [activeLocks, setActiveLocks] = useState<UltraEditLock[]>([]);
  const [mediaState, setMediaState] = useState<{ institutionId: string; items: UltraMediaAsset[] }>(() => ({
    institutionId: activeInstitution.id,
    items: loadStorageJson<UltraMediaAsset[]>(getInstitutionMediaKey(activeInstitution.id),
      loadStorageJson<UltraMediaAsset[]>(STORAGE_MEDIA_KEY, [])),
  }));
  const mediaLibrary = useMemo(() => mediaState.institutionId === activeInstitution.id
    ? mediaState.items
    : loadStorageJson<UltraMediaAsset[]>(getInstitutionMediaKey(activeInstitution.id), []),
  [activeInstitution.id, mediaState]);
  const setMediaLibrary = useCallback((updater: UltraMediaAsset[] | ((current: UltraMediaAsset[]) => UltraMediaAsset[])) => {
    const institutionId = activeInstitution.id;
    setMediaState((prev) => {
      const current = prev.institutionId === institutionId ? prev.items
        : loadStorageJson<UltraMediaAsset[]>(getInstitutionMediaKey(institutionId), []);
      return { institutionId, items: typeof updater === 'function' ? updater(current) : updater };
    });
  }, [activeInstitution.id]);
  const migratingMediaAssetsRef = useRef(new Set<string>());

  const [campaigns, setCampaigns] = useState<UltraNotificationCampaign[]>(() =>
    loadStorageJson<UltraNotificationCampaign[]>(STORAGE_CAMPAIGNS_KEY, [])
  );
  const [automationLogs, setAutomationLogs] = useState<UltraAutomationExecutionLog[]>(() =>
    loadStorageJson<UltraAutomationExecutionLog[]>(STORAGE_AUTOLOGS_KEY, [])
  );
  const [runtimeErrors, setRuntimeErrors] = useState<UltraRuntimeError[]>([]);
  const [diagnosticReports, setDiagnosticReports] = useState<UltraDiagnosticReport[]>([]);
  const [customRecords, setCustomRecords] = useState<UltraCustomModuleRecord[]>([]);

  // Persist local caches cleanly
  useEffect(() => {
    try {
      setCloudLocalItem(STORAGE_PUBLISHED_KEY, JSON.stringify(publishedBundle));
    } catch {
      // Ignore quota errors
    }
  }, [publishedBundle]);

  useEffect(() => {
    try {
      setCloudLocalItem(STORAGE_DRAFT_KEY, JSON.stringify(draftBundle));
    } catch {
      // Ignore
    }
  }, [draftBundle]);

  useEffect(() => {
    try {
      setCloudLocalItem(STORAGE_VERSIONS_KEY, JSON.stringify(versions.slice(0, 60)));
    } catch {
      // Ignore
    }
  }, [versions]);

  useEffect(() => {
    try {
      setCloudLocalItem(STORAGE_BACKUPS_KEY, JSON.stringify(backups.slice(0, 25)));
    } catch {
      // Ignore
    }
  }, [backups]);

  useEffect(() => {
    const legacyAssets = mediaLibrary.filter((asset) => asset.url.startsWith('data:image/') &&
      !migratingMediaAssetsRef.current.has(`${activeInstitution.id}:${asset.id}`));
    if (!legacyAssets.length) return;
    const controller = new AbortController();
    for (const asset of legacyAssets) migratingMediaAssetsRef.current.add(`${activeInstitution.id}:${asset.id}`);
    void (async () => {
      for (const asset of legacyAssets) {
        if (controller.signal.aborted) return;
        try {
          const blob = await fetch(asset.url).then((response) => {
            if (!response.ok) throw new Error('No se pudo leer una imagen antigua.');
            return response.blob();
          });
          const file = new File([blob], asset.name || `media-${asset.id}.webp`, {
            type: blob.type || asset.mimeType || 'image/webp',
          });
          const url = await uploadSharedMediaFile({
            institutionId: activeInstitution.id, route: 'asset', file, signal: controller.signal,
          });
          if (controller.signal.aborted) return;
          setMediaLibrary((current) => current.map((item) => item.id === asset.id && item.url === asset.url
            ? { ...item, url, mimeType: file.type, sizeBytes: file.size }
            : item));
        } catch (error) {
          sendQuickToast(error instanceof Error ? error.message : `No se pudo migrar ${asset.name}.`);
        }
      }
    })();
    return () => {
      controller.abort();
      for (const asset of legacyAssets) migratingMediaAssetsRef.current.delete(`${activeInstitution.id}:${asset.id}`);
    };
  }, [activeInstitution.id, mediaLibrary, sendQuickToast, setMediaLibrary]);

  useEffect(() => {
    if (mediaLibrary.some((asset) => asset.url.startsWith('data:image/'))) return;
    try {
      setCloudLocalItem(getInstitutionMediaKey(activeInstitution.id), JSON.stringify(mediaLibrary.slice(0, 80)));
    } catch {
      // Ignore
    }
  }, [activeInstitution.id, mediaLibrary]);

  useEffect(() => {
    try {
      setCloudLocalItem(STORAGE_CAMPAIGNS_KEY, JSON.stringify(campaigns.slice(0, 50)));
    } catch {
      // Ignore
    }
  }, [campaigns]);

  useEffect(() => {
    try {
      setCloudLocalItem(STORAGE_AUTOLOGS_KEY, JSON.stringify(automationLogs.slice(0, 80)));
    } catch {
      // Ignore
    }
  }, [automationLogs]);

  // Real-time Runtime Error Capture
  const reportRuntimeError = useCallback(
    (err: Omit<UltraRuntimeError, 'id' | 'timestampISO' | 'resolved'>) => {
      const entry: UltraRuntimeError = {
        ...err,
        id: `uerr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timestampISO: new Date().toISOString(),
        resolved: false,
      };
      setRuntimeErrors((prev) => [entry, ...prev.slice(0, 79)]);
    },
    []
  );

  useEffect(() => {
    const onWinErr = (ev: ErrorEvent) => {
      reportRuntimeError({
        kind: 'runtime',
        message: ev.message || 'Error de ejecución JavaScript',
        source: ev.filename ? `${ev.filename}:${ev.lineno}` : 'window.onerror',
        institutionId: activeInstitution.id,
        moduleId: activeModuleId,
      });
    };
    const onPromiseErr = (ev: PromiseRejectionEvent) => {
      const reason = ev.reason instanceof Error ? ev.reason.message : String(ev.reason ?? 'Promesa rechazada');
      if (reason.includes('WebSocket')) return; // HMR websocket noise
      reportRuntimeError({
        kind: 'runtime',
        message: reason.slice(0, 240),
        source: 'unhandledrejection',
        institutionId: activeInstitution.id,
        moduleId: activeModuleId,
      });
    };
    window.addEventListener('error', onWinErr);
    window.addEventListener('unhandledrejection', onPromiseErr);
    return () => {
      window.removeEventListener('error', onWinErr);
      window.removeEventListener('unhandledrejection', onPromiseErr);
    };
  }, [activeInstitution.id, activeModuleId, reportRuntimeError]);

  // Firestore Live Sync (when authenticated & email verified)
  useEffect(() => {
    const fbUser = auth.currentUser;
    if (!user || !fbUser || !fbUser.emailVerified) return;

    const unsubGlobal = onSnapshot(
      doc(db, 'ultra_live_config', 'global'),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        if (data?.status === 'published' && data?.payload && typeof data.payload === 'object') {
          setPublishedBundle((prev) => ({
            ...buildDefaultUltraBundle(),
            ...prev,
            ...(data.payload as Partial<UltraPublishedBundle>),
            version: typeof data.version === 'number' ? data.version : prev.version,
          }));
          setSyncStatus('synced');
        }
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.GET, 'ultra_live_config/global');
        } catch {
          // Graceful local fallback preserved
        }
      }
    );

    const unsubInst = onSnapshot(
      doc(db, 'ultra_live_config', `inst_${activeInstitution.id}`),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        if (data?.status === 'published' && data?.payload && typeof data.payload === 'object') {
          const p = data.payload as Partial<UltraPublishedBundle>;
          setPublishedBundle((prev) => ({
            ...prev,
            institutionVisualOverrides: {
              ...prev.institutionVisualOverrides,
              ...(p.institutionVisualOverrides ?? {}),
            },
            institutionMenus: {
              ...prev.institutionMenus,
              ...(p.institutionMenus ?? {}),
            },
            institutionLayoutOverrides: {
              ...prev.institutionLayoutOverrides,
              ...(p.institutionLayoutOverrides ?? {}),
            },
            institutionSidebarOverrides: {
              ...(prev.institutionSidebarOverrides ?? {}),
              ...(p.institutionSidebarOverrides ?? {}),
            },
            elementOverrides: {
              ...(prev.elementOverrides ?? {}),
              ...(p.elementOverrides ?? {}),
            },
          }));
        }
      },
      () => {
        // Non-fatal fallback
      }
    );

    return () => {
      unsubGlobal();
      unsubInst();
    };
  }, [user?.uid, activeInstitution.id]);

  // Load & sync dynamic module records per active institution (strictly tenant-isolated)
  useEffect(() => {
    const key = `${STORAGE_CUSTOM_RECORDS_PREFIX}${activeInstitution.id}`;
    const localRecs = loadStorageJson<UltraCustomModuleRecord[]>(key, []);
    setCustomRecords(localRecs);

    const fbUser = auth.currentUser;
    if (!user || !fbUser || !fbUser.emailVerified) return;

    const colRef = collection(db, 'institutions', activeInstitution.id, 'dynamic_module_records');
    const unsub = onSnapshot(
      colRef,
      (snap) => {
        const docs: UltraCustomModuleRecord[] = [];
        snap.forEach((d) => {
          const raw = d.data();
          docs.push({
            id: d.id,
            moduleId: String(raw.moduleId || ''),
            institutionId: String(raw.institutionId || activeInstitution.id),
            category: String(raw.category || 'General'),
            subcategory: raw.subcategory ? String(raw.subcategory) : undefined,
            data: (raw.data as Record<string, string | number | boolean>) || {},
            createdByUid: String(raw.ownerUid || ''),
            createdByName: String(raw.ownerName || ''),
            createdAtISO: raw.createdAt?.toDate ? raw.createdAt.toDate().toISOString() : new Date().toISOString(),
            updatedAtISO: raw.updatedAt?.toDate ? raw.updatedAt.toDate().toISOString() : new Date().toISOString(),
          });
        });
        if (docs.length > 0) {
          setCustomRecords(docs);
          try {
            setCloudLocalItem(key, JSON.stringify(docs));
          } catch {
            // Ignore
          }
        }
      },
      () => {
        // Fallback to local
      }
    );
    return () => unsub();
  }, [activeInstitution.id, user?.uid]);

  // WebSocket Live Broadcast Listener
  useEffect(() => {
    const onWsPacket = (e: Event) => {
      const customEv = e as CustomEvent<{
        type?: string;
        institutionId?: string;
        senderId?: string;
        payload?: Record<string, unknown>;
      }>;
      const msg = customEv.detail;
      if (!msg?.type) return;

      if (msg.type === 'ultra:publish' && msg.payload?.bundle) {
        const incoming = msg.payload.bundle as UltraPublishedBundle;
        setPublishedBundle(incoming);
        setSyncStatus('synced');
      } else if (msg.type === 'ultra:notification' && msg.payload?.campaign) {
        const camp = msg.payload.campaign as UltraNotificationCampaign;
        const targetInstOk =
          camp.targetType === 'all_institutions' || camp.targetInstitutionIds.includes(activeInstitution.id);
        const targetRoleOk =
          camp.targetType !== 'roles' || camp.targetRoles.includes(effectiveRole);
        const targetUserOk =
          camp.targetType !== 'users' ||
          (user?.uid ? camp.targetUserIds.includes(user.uid) : false) ||
          (user?.officialId ? camp.targetUserIds.includes(user.officialId) : false);
        if (targetInstOk && targetRoleOk && targetUserOk && msg.senderId !== user?.uid) {
          addNotification({
            title: camp.title,
            body: camp.body,
            level: camp.urgent ? 'critical' : 'info',
            moduleId: camp.linkModuleId,
            source: 'Centro de Control Ultra',
          });
        }
      } else if (msg.type === 'ultra:lock' && msg.payload?.lock) {
        const lock = msg.payload.lock as UltraEditLock;
        setActiveLocks((prev) => {
          const now = Date.now();
          const filtered = prev.filter((l) => l.id !== lock.id && Date.parse(l.expiresAtISO) > now);
          return [lock, ...filtered];
        });
      }
    };
    window.addEventListener('sportpro-ws-packet', onWsPacket);
    return () => window.removeEventListener('sportpro-ws-packet', onWsPacket);
  }, [activeInstitution.id, effectiveRole, user?.uid, user?.officialId, addNotification]);

  // Load per-user visual preferences (localStorage + Firestore) when user or institution changes
  useEffect(() => {
    const uid = user?.uid || 'guest';
    const instId = activeInstitution.id;
    const scopeKey = `${uid}::${instId}`;
    const local = loadUserVisualPrefs(uid, instId);
    setUserVisualPrefs(local);
    lastLoadedVisualKeyRef.current = scopeKey;

    if (user?.uid && auth.currentUser?.uid === user.uid && auth.currentUser?.emailVerified) {
      let cancelled = false;
      void loadUserVisualPrefsFromFirestore(user.uid, instId).then((remote) => {
        if (cancelled || !remote) return;
        setUserVisualPrefs(remote);
        saveUserVisualPrefs(user.uid, instId, remote, false);
      });
      return () => {
        cancelled = true;
      };
    }
  }, [user?.uid, activeInstitution.id]);

  const updateUserVisualPrefs = useCallback(
    (
      patch: Partial<UserVisualPreferences>,
      opts?: { applyAllInstitutions?: boolean; syncTheme?: boolean }
    ) => {
      const uid = user?.uid || 'guest';
      const instId = activeInstitution.id;
      setUserVisualPrefs((prev) => {
        const next: UserVisualPreferences = {
          ...prev,
          ...patch,
          enabled: patch.enabled !== undefined ? patch.enabled : true,
          updatedAtISO: new Date().toISOString(),
        };
        saveUserVisualPrefs(uid, instId, next, Boolean(opts?.applyAllInstitutions));
        void saveUserVisualPrefsToFirestore(uid, instId, next);
        return next;
      });
      if (opts?.syncTheme && patch.themeMode && patch.themeMode !== theme) {
        toggleTheme();
      }
    },
    [user?.uid, activeInstitution.id, theme, toggleTheme]
  );

  const applyVisualPresetToUser = useCallback(
    (presetId: string, opts?: { applyAllInstitutions?: boolean }) => {
      const preset = VISUAL_THEME_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      updateUserVisualPrefs(
        {
          enabled: true,
          presetId: preset.id,
          themeMode: preset.themeMode,
          primaryColor: preset.primaryColor,
          secondaryColor: preset.secondaryColor,
          accentColor: preset.accentColor,
          surfaceBg: preset.surfaceBg,
          cardBg: preset.cardBg,
          navBarBg: preset.navBarBg,
          textColor: preset.textColor,
          borderColor: preset.borderColor,
          bannerStartColor: preset.bannerStartColor,
          bannerEndColor: preset.bannerEndColor,
          cardStyle: preset.cardStyle,
          cardBorderRadiusPx: preset.cardBorderRadiusPx,
          cardShadow: preset.cardShadow,
          cardHoverEffect: preset.cardHoverEffect,
        },
        { applyAllInstitutions: opts?.applyAllInstitutions, syncTheme: true }
      );
      sendQuickToast(`Estilo "${preset.name}" aplicado a tu vista personal.`);
    },
    [updateUserVisualPrefs, sendQuickToast]
  );

  const resetUserVisualPrefs = useCallback(
    (opts?: { applyAllInstitutions?: boolean }) => {
      const uid = user?.uid || 'guest';
      const instId = activeInstitution.id;
      const reset: UserVisualPreferences = { ...DEFAULT_USER_VISUAL_PREFS, enabled: false };
      setUserVisualPrefs(reset);
      saveUserVisualPrefs(uid, instId, reset, Boolean(opts?.applyAllInstitutions));
      void saveUserVisualPrefsToFirestore(uid, instId, reset);
      sendQuickToast('Preferencias visuales personales restablecidas al diseño de la sede.');
    },
    [user?.uid, activeInstitution.id, sendQuickToast]
  );

  const hasUnpublishedChanges = useMemo(
    () => JSON.stringify(draftBundle) !== JSON.stringify(publishedBundle),
    [draftBundle, publishedBundle]
  );

  // Use draft live when Superadmin explicitly selects Preview/Test or Live Inspect mode
  const liveBundle = useMemo(() => {
    if (effectiveRole === 'Superadmin' && (editorMode === 'preview' || editorMode === 'test' || liveInspectMode)) {
      return draftBundle;
    }
    return publishedBundle;
  }, [effectiveRole, editorMode, liveInspectMode, draftBundle, publishedBundle]);

  const baseEffectiveVisual = useMemo(
    () => resolveEffectiveVisualConfig(liveBundle, activeInstitution.id, activeModuleId, effectiveRole),
    [liveBundle, activeInstitution.id, activeModuleId, effectiveRole]
  );

  const effectiveVisual = useMemo(
    () => mergeUserVisualIntoEffective(baseEffectiveVisual, userVisualPrefs),
    [baseEffectiveVisual, userVisualPrefs]
  );

  const effectiveMenus = useMemo(
    () => resolveEffectiveMenuConfig(liveBundle, activeInstitution.id, effectiveRole),
    [liveBundle, activeInstitution.id, effectiveRole]
  );

  const effectiveSidebarConfig = useMemo(
    () => resolveEffectiveSidebarConfig(liveBundle, activeInstitution.id),
    [liveBundle, activeInstitution.id]
  );

  const getUltraModuleTitle = useCallback(
    (moduleId: string, fallback: string) => {
      const ov = liveBundle.moduleTitleOverrides?.[moduleId];
      return ov && ov.trim() ? ov : fallback;
    },
    [liveBundle.moduleTitleOverrides]
  );

  // Inject CSS variables, card design tokens & accessibility settings live on root document
  useEffect(() => {
    const root = document.documentElement;
    const acc = liveBundle.accessibility;
    const combinedFontScale = Number((effectiveVisual.fontSizeScale * acc.fontSizeMultiplier).toFixed(3));
    const accent = isValidHexColor(effectiveVisual.accentColor) ? effectiveVisual.accentColor : '#C83246';
    const primary = isValidHexColor(effectiveVisual.primaryColor) ? effectiveVisual.primaryColor : activeInstitution.primaryColor;
    const secondary = isValidHexColor(effectiveVisual.secondaryColor) ? effectiveVisual.secondaryColor : activeInstitution.secondaryColor;

    root.style.setProperty('--inst-primary', primary);
    root.style.setProperty('--inst-secondary', secondary);
    root.style.setProperty('--sp-accent', accent);
    root.style.setProperty('--sp-accent-hover', adjustHexBrightness(accent, 0.84));
    root.style.setProperty('--sp-accent-soft', hexToRgba(accent, 0.14));
    root.style.setProperty('--sp-accent-glow', hexToRgba(accent, 0.22));

    const roseKeys = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'] as const;
    if (userVisualPrefs.enabled || accent.toUpperCase() !== '#C83246') {
      const scale = buildHexShadeScale(accent);
      roseKeys.forEach((step) => {
        root.style.setProperty(`--color-rose-${step}`, scale[step]);
      });
    } else {
      roseKeys.forEach((step) => {
        root.style.removeProperty(`--color-rose-${step}`);
      });
    }

    root.style.setProperty(
      '--sp-banner-start',
      isValidHexColor(effectiveVisual.bannerStartColor) ? effectiveVisual.bannerStartColor : '#171C28'
    );
    root.style.setProperty(
      '--sp-banner-end',
      isValidHexColor(effectiveVisual.bannerEndColor) ? effectiveVisual.bannerEndColor : '#591C28'
    );
    root.style.setProperty('--font-sans', `'${effectiveVisual.sansFont}', system-ui, -apple-system, sans-serif`);
    root.style.setProperty('--font-display', `'${effectiveVisual.displayFont}', system-ui, -apple-system, sans-serif`);
    root.style.setProperty('--font-mono', `'${effectiveVisual.monoFont}', ui-monospace, monospace`);
    root.style.fontSize = `${Math.round(16 * combinedFontScale)}px`;
    root.style.setProperty('--ultra-card-radius', `${effectiveVisual.cardBorderRadiusPx}px`);
    root.style.setProperty('--ultra-card-border-width', `${effectiveVisual.cardBorderWidthPx ?? 1}px`);
    root.style.setProperty('--ultra-button-radius', `${effectiveVisual.buttonRadiusPx}px`);
    root.style.setProperty('--ultra-spacing-mult', String(acc.spacingMultiplier));
    const themeIsLight = theme === 'light';
    const surfaceLightness = isLightHexColor(effectiveVisual.surfaceBg);
    const cardLightness = isLightHexColor(effectiveVisual.cardBg);
    const navLightness = isLightHexColor(effectiveVisual.navBarBg);
    if (
      effectiveVisual.surfaceBg &&
      (surfaceLightness === null || surfaceLightness === themeIsLight)
    ) {
      root.style.setProperty('--ultra-surface-bg', effectiveVisual.surfaceBg);
    } else {
      root.style.removeProperty('--ultra-surface-bg');
    }
    if (
      effectiveVisual.cardBg &&
      (cardLightness === null || cardLightness === themeIsLight)
    ) {
      root.style.setProperty('--ultra-card-bg', effectiveVisual.cardBg);
    } else {
      root.style.removeProperty('--ultra-card-bg');
    }
    if (
      isValidHexColor(effectiveVisual.navBarBg) &&
      (navLightness === null || navLightness === themeIsLight)
    ) {
      root.style.setProperty('--ultra-nav-bg', effectiveVisual.navBarBg);
    } else {
      root.style.removeProperty('--ultra-nav-bg');
    }

    if (isValidHexColor(effectiveVisual.textColor)) {
      const textLum = getHexLuminance(effectiveVisual.textColor);
      const compatibleText = themeIsLight ? textLum <= 0.58 : textLum >= 0.34;
      if (compatibleText) {
        root.style.setProperty('--sp-text', effectiveVisual.textColor);
        root.style.setProperty('--sp-text-muted', hexToRgba(effectiveVisual.textColor, 0.72));
        root.style.setProperty('--sp-text-soft', hexToRgba(effectiveVisual.textColor, 0.56));
      } else {
        root.style.removeProperty('--sp-text');
        root.style.removeProperty('--sp-text-muted');
        root.style.removeProperty('--sp-text-soft');
      }
    } else {
      root.style.removeProperty('--sp-text');
      root.style.removeProperty('--sp-text-muted');
      root.style.removeProperty('--sp-text-soft');
    }

    if (isValidHexColor(effectiveVisual.borderColor)) {
      root.style.setProperty('--sp-border', hexToRgba(effectiveVisual.borderColor, themeIsLight ? 0.25 : 0.3));
      root.style.setProperty(
        '--sp-border-strong',
        hexToRgba(effectiveVisual.borderColor, themeIsLight ? 0.45 : 0.52)
      );
    } else {
      root.style.removeProperty('--sp-border');
      root.style.removeProperty('--sp-border-strong');
    }

    root.dataset.cardStyle = effectiveVisual.cardStyle || 'neon';
    root.dataset.cardShadow = effectiveVisual.cardShadow || 'md';
    root.dataset.cardHover = effectiveVisual.cardHoverEffect || 'lift';
    root.dataset.userThemed = userVisualPrefs.enabled ? '1' : '0';
    root.classList.toggle('ultra-high-contrast', Boolean(acc.highContrast));
    root.classList.toggle('ultra-reduced-motion', Boolean(acc.reducedMotion));
    root.classList.toggle('ultra-touch-44', Boolean(acc.minTouchTarget44));
    root.classList.toggle('ultra-strong-focus', Boolean(acc.focusRingStrong));
  }, [
    effectiveVisual,
    userVisualPrefs.enabled,
    liveBundle.accessibility,
    activeInstitution.primaryColor,
    activeInstitution.secondaryColor,
    theme,
  ]);

  // Scheduled Publish watcher (15s interval)
  useEffect(() => {
    if (!publishedBundle.scheduledPublishAtISO) return;
    const checkTimer = window.setInterval(() => {
      if (draftBundle.scheduledPublishAtISO && Date.parse(draftBundle.scheduledPublishAtISO) <= Date.now()) {
        setPublishedBundle(draftBundle);
        setSyncStatus('synced');
      }
    }, 15000);
    return () => window.clearInterval(checkTimer);
  }, [draftBundle, publishedBundle.scheduledPublishAtISO]);

  // Scheduled notification campaigns watcher
  useEffect(() => {
    const t = window.setInterval(() => {
      const now = Date.now();
      setCampaigns((prev) =>
        prev.map((c) => {
          if (c.status === 'scheduled' && c.scheduledForISO && Date.parse(c.scheduledForISO) <= now) {
            addNotification({
              title: c.title,
              body: c.body,
              level: c.urgent ? 'critical' : 'info',
              moduleId: c.linkModuleId,
              source: 'Campaña Programada Ultra',
            });
            return { ...c, status: 'sent', sentAtISO: new Date().toISOString() };
          }
          return c;
        })
      );
    }, 15000);
    return () => window.clearInterval(t);
  }, [addNotification]);

  const updateDraft = useCallback(
    (updater: (prev: UltraPublishedBundle) => UltraPublishedBundle) => {
      if (!canEditContent) return;
      setDraftBundle((prev) => {
        setUndoStack((u) => [prev, ...u.slice(0, 29)]);
        setRedoStack([]);
        setSyncStatus('draft');
        return updater(prev);
      });
    },
    [canEditContent]
  );

  const undoDraft = useCallback(() => {
    setUndoStack((u) => {
      if (u.length === 0) return u;
      const [latest, ...rest] = u;
      setRedoStack((r) => [draftBundle, ...r.slice(0, 29)]);
      setDraftBundle(latest);
      return rest;
    });
  }, [draftBundle]);

  const redoDraft = useCallback(() => {
    setRedoStack((r) => {
      if (r.length === 0) return r;
      const [latest, ...rest] = r;
      setUndoStack((u) => [draftBundle, ...u.slice(0, 29)]);
      setDraftBundle(latest);
      return rest;
    });
  }, [draftBundle]);

  const discardDraft = useCallback(() => {
    setUndoStack((u) => [draftBundle, ...u.slice(0, 29)]);
    setDraftBundle(publishedBundle);
    setSyncStatus('synced');
    sendQuickToast('Borrador descartado; restaurado al último estado publicado.');
  }, [draftBundle, publishedBundle, sendQuickToast]);

  const upsertElementOverride = useCallback(
    (override: UltraElementOverride) => {
      updateDraft((prev) => ({
        ...prev,
        elementOverrides: {
          ...(prev.elementOverrides ?? {}),
          [override.id]: override,
        },
      }));
    },
    [updateDraft]
  );

  const removeElementOverride = useCallback(
    (overrideId: string) => {
      updateDraft((prev) => {
        const nextOv = { ...(prev.elementOverrides ?? {}) };
        delete nextOv[overrideId];
        return {
          ...prev,
          elementOverrides: nextOv,
        };
      });
    },
    [updateDraft]
  );

  const clearPageOverrides = useCallback(
    (moduleId: string) => {
      updateDraft((prev) => {
        const nextOv: Record<string, UltraElementOverride> = {};
        Object.entries(prev.elementOverrides ?? {}).forEach(([k, v]) => {
          if (v.moduleId !== moduleId) nextOv[k] = v;
        });
        return {
          ...prev,
          elementOverrides: nextOv,
        };
      });
    },
    [updateDraft]
  );

  const createBackup = useCallback(
    (
      name: string,
      kind: UltraBackupSnapshot['kind'] = 'manual',
      scope: UltraBackupSnapshot['scope'] = 'global',
      institutionId?: string
    ): UltraBackupSnapshot => {
      const payload = publishedBundle;
      const serialized = JSON.stringify(payload);
      const snap: UltraBackupSnapshot = {
        id: `ubak_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: name.trim() || `Respaldo ${new Date().toLocaleString('es-AR')}`,
        kind,
        scope,
        institutionId,
        createdBy: user?.displayName ?? 'Superadmin',
        createdAtISO: new Date().toISOString(),
        sizeBytes: serialized.length,
        payload,
      };
      setBackups((prev) => [snap, ...prev.slice(0, 24)]);

      const fbUser = auth.currentUser;
      if (fbUser?.emailVerified && effectiveRole === 'Superadmin') {
        void setDoc(doc(db, 'ultra_backups', snap.id), {
          id: snap.id,
          name: snap.name,
          kind: snap.kind,
          scope: snap.scope,
          ...(snap.institutionId ? { institutionId: snap.institutionId } : {}),
          ownerUid: fbUser.uid,
          sizeBytes: Math.min(snap.sizeBytes, 950000),
          payload: { version: payload.version, publishedAtISO: payload.publishedAtISO },
          createdAt: serverTimestamp(),
        }).catch(() => {
          // Local backup remains intact
        });
      }
      return snap;
    },
    [publishedBundle, user?.displayName, effectiveRole]
  );

  const publishDraft = useCallback(
    async (opts?: {
      label?: string;
      scope?: 'global' | 'institution';
      institutionId?: string;
      scheduledPublishAtISO?: string;
    }) => {
      if (!canEditContent || effectiveRole !== 'Superadmin') {
        return { ok: false, version: publishedBundle.version, message: 'Solo Superadmin puede publicar cambios globales.' };
      }
      setSyncStatus('syncing');
      // 1. Pre-publish auto-backup
      createBackup(`Auto Pre-Publicación v${publishedBundle.version}`, 'auto_pre_publish', opts?.scope ?? 'global', opts?.institutionId);

      const nextVersion = publishedBundle.version + 1;
      const nextBundle: UltraPublishedBundle = {
        ...draftBundle,
        version: nextVersion,
        publishedAtISO: new Date().toISOString(),
        publishedBy: user?.displayName ?? 'Superadmin',
        scheduledPublishAtISO: opts?.scheduledPublishAtISO,
      };

      const isScheduledFuture = Boolean(opts?.scheduledPublishAtISO && Date.parse(opts.scheduledPublishAtISO) > Date.now());
      if (!isScheduledFuture) {
        setPublishedBundle(nextBundle);
        setDraftBundle(nextBundle);
        // Sync active institution colors if updated
        if (nextBundle.institutionVisualOverrides[activeInstitution.id]?.primaryColor) {
          updateActiveInstitution({
            primaryColor: nextBundle.institutionVisualOverrides[activeInstitution.id]?.primaryColor,
            secondaryColor: nextBundle.institutionVisualOverrides[activeInstitution.id]?.secondaryColor,
          });
        }
      }

      // 2. Version audit entry
      const verEntry: UltraConfigVersion = {
        id: `uver_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        versionNumber: nextVersion,
        label: opts?.label?.trim() || `Publicación Centro Ultra v${nextVersion}`,
        scope: opts?.scope ?? 'global',
        institutionId: opts?.institutionId,
        elementPath: 'bundle',
        actorUid: user?.uid ?? 'superadmin',
        actorName: user?.displayName ?? 'Superadmin',
        beforeSummary: `v${publishedBundle.version} (${publishedBundle.customModules.length} módulos, ${publishedBundle.buttons.length} botones)`,
        afterSummary: `v${nextVersion} (${nextBundle.customModules.length} módulos, ${nextBundle.buttons.length} botones)`,
        publishStatus: isScheduledFuture ? 'scheduled' : 'published',
        timestampISO: new Date().toISOString(),
        snapshotPayload: nextBundle,
      };
      setVersions((prev) => [verEntry, ...prev.slice(0, 59)]);

      // 3. Persist to Firestore when verified
      const fbUser = auth.currentUser;
      if (fbUser?.emailVerified) {
        const configDocId = opts?.scope === 'institution' && opts.institutionId ? `inst_${opts.institutionId}` : 'global';
        try {
          await setDoc(doc(db, 'ultra_live_config', configDocId), {
            id: configDocId,
            scope: opts?.scope ?? 'global',
            institutionId: opts?.scope === 'institution' && opts.institutionId ? opts.institutionId : '*',
            version: nextVersion,
            status: isScheduledFuture ? 'scheduled' : 'published',
            ...(opts?.scheduledPublishAtISO ? { scheduledPublishAtISO: opts.scheduledPublishAtISO } : {}),
            payload: nextBundle,
            updatedByUid: fbUser.uid,
            updatedByName: user?.displayName ?? 'Superadmin',
            updatedAt: serverTimestamp(),
          });
          await setDoc(doc(db, 'ultra_versions', verEntry.id), {
            id: verEntry.id,
            versionNumber: verEntry.versionNumber,
            label: verEntry.label,
            scope: verEntry.scope,
            ...(verEntry.institutionId ? { institutionId: verEntry.institutionId } : {}),
            elementPath: verEntry.elementPath,
            actorUid: fbUser.uid,
            actorName: verEntry.actorName,
            beforeSummary: verEntry.beforeSummary,
            afterSummary: verEntry.afterSummary,
            publishStatus: verEntry.publishStatus,
            createdAt: serverTimestamp(),
          });
        } catch {
          // Local publish remains active
        }
      }

      // 4. WebSocket Real-time propagation across all connected sessions
      if (!isScheduledFuture) {
        sendWsPacket('ultra:publish', { bundle: nextBundle, version: nextVersion });
      }

      logAudit('Publicación Ultra Editor', 'superadmin_ultra', `${verEntry.label} (${verEntry.scope})`);
      setSyncStatus(wsConnected ? 'synced' : 'offline');
      sendQuickToast(isScheduledFuture ? `Publicación programada para ${opts?.scheduledPublishAtISO}` : `Versión v${nextVersion} publicada en vivo.`);
      return {
        ok: true,
        version: nextVersion,
        message: isScheduledFuture ? 'Publicación programada guardada.' : `Publicación v${nextVersion} aplicada en tiempo real.`,
      };
    },
    [
      effectiveRole,
      publishedBundle,
      draftBundle,
      user,
      activeInstitution.id,
      createBackup,
      updateActiveInstitution,
      sendWsPacket,
      logAudit,
      wsConnected,
      sendQuickToast,
    ]
  );

  const rollbackToVersion = useCallback(
    (versionId: string) => {
      const target = versions.find((v) => v.id === versionId);
      if (!target?.snapshotPayload) return;
      updateDraft(() => ({ ...target.snapshotPayload! }));
      sendQuickToast(`Versión v${target.versionNumber} cargada en borrador. Haz clic en Publicar para aplicarla en vivo.`);
    },
    [versions, updateDraft, sendQuickToast]
  );

  const restoreBackup = useCallback(
    (backupId: string, scope: 'global' | 'institution' = 'global', targetInstitutionId?: string) => {
      const bak = backups.find((b) => b.id === backupId);
      if (!bak) return;
      if (scope === 'institution' && targetInstitutionId) {
        updateDraft((prev) => ({
          ...prev,
          institutionVisualOverrides: {
            ...prev.institutionVisualOverrides,
            ...(bak.payload.institutionVisualOverrides[targetInstitutionId]
              ? { [targetInstitutionId]: bak.payload.institutionVisualOverrides[targetInstitutionId] }
              : {}),
          },
          institutionMenus: {
            ...prev.institutionMenus,
            ...(bak.payload.institutionMenus[targetInstitutionId]
              ? { [targetInstitutionId]: bak.payload.institutionMenus[targetInstitutionId] }
              : {}),
          },
        }));
      } else {
        updateDraft(() => bak.payload);
      }
      sendQuickToast(`Copia "${bak.name}" restaurada en borrador.`);
    },
    [backups, updateDraft, sendQuickToast]
  );

  const deleteBackup = useCallback((backupId: string) => {
    setBackups((prev) => prev.filter((b) => b.id !== backupId));
  }, []);

  const acquireEditLock = useCallback(
    (sectionKey: string, scopeKey: string) => {
      if (!user) return;
      const lock: UltraEditLock = {
        id: `lock_${sectionKey}_${scopeKey}`,
        editorUid: user.uid,
        editorName: user.displayName,
        sectionKey,
        scopeKey,
        lockedAtISO: new Date().toISOString(),
        expiresAtISO: new Date(Date.now() + 10 * 60000).toISOString(),
      };
      setActiveLocks((prev) => [lock, ...prev.filter((l) => l.id !== lock.id)]);
      sendWsPacket('ultra:lock', { lock });
    },
    [user, sendWsPacket]
  );

  const releaseEditLock = useCallback(() => {
    if (!user) return;
    setActiveLocks((prev) => prev.filter((l) => l.editorUid !== user.uid));
  }, [user]);

  const createCustomRecord = useCallback(
    async (input: {
      moduleId: string;
      category: string;
      subcategory?: string;
      data: Record<string, string | number | boolean>;
    }): Promise<UltraCustomModuleRecord> => {
      const nowISO = new Date().toISOString();
      const rec: UltraCustomModuleRecord = {
        id: `dynrec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        moduleId: input.moduleId,
        institutionId: activeInstitution.id,
        category: input.category || 'General',
        subcategory: input.subcategory,
        data: input.data,
        createdByUid: user?.uid ?? 'local_user',
        createdByName: user?.displayName ?? 'Usuario',
        createdAtISO: nowISO,
        updatedAtISO: nowISO,
      };
      if (!canEditContent) return rec;
      const nextList = [rec, ...customRecords];
      setCustomRecords(nextList);
      try {
        setCloudLocalItem(`${STORAGE_CUSTOM_RECORDS_PREFIX}${activeInstitution.id}`, JSON.stringify(nextList));
      } catch {
        // Ignore
      }
      const fbUser = auth.currentUser;
      if (fbUser?.emailVerified) {
        void setDoc(doc(db, 'institutions', activeInstitution.id, 'dynamic_module_records', rec.id), {
          id: rec.id,
          institutionId: activeInstitution.id,
          moduleId: rec.moduleId,
          category: rec.category,
          ...(rec.subcategory ? { subcategory: rec.subcategory } : {}),
          ownerUid: fbUser.uid,
          ownerName: rec.createdByName,
          data: rec.data,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch(() => {
          // Ignore fallback
        });
      }
      return rec;
    },
    [activeInstitution.id, canEditContent, customRecords, user]
  );

  const updateCustomRecord = useCallback(
    async (recordId: string, data: Record<string, string | number | boolean>) => {
      if (!canEditContent) return;
      const nowISO = new Date().toISOString();
      const nextList = customRecords.map((r) => (r.id === recordId ? { ...r, data, updatedAtISO: nowISO } : r));
      setCustomRecords(nextList);
      try {
        setCloudLocalItem(`${STORAGE_CUSTOM_RECORDS_PREFIX}${activeInstitution.id}`, JSON.stringify(nextList));
      } catch {
        // Ignore
      }
    },
    [activeInstitution.id, canEditContent, customRecords]
  );

  const deleteCustomRecord = useCallback(
    async (recordId: string) => {
      if (!canEditContent) return;
      const nextList = customRecords.filter((r) => r.id !== recordId);
      setCustomRecords(nextList);
      try {
        setCloudLocalItem(`${STORAGE_CUSTOM_RECORDS_PREFIX}${activeInstitution.id}`, JSON.stringify(nextList));
      } catch {
        // Ignore
      }
    },
    [activeInstitution.id, canEditContent, customRecords]
  );

  const addMediaAsset = useCallback((asset: Omit<UltraMediaAsset, 'id' | 'createdAtISO'>): UltraMediaAsset => {
    const created: UltraMediaAsset = {
      ...asset,
      id: `umed_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      createdAtISO: new Date().toISOString(),
    };
    setMediaLibrary((prev) => [created, ...prev]);
    return created;
  }, [setMediaLibrary]);

  const deleteMediaAsset = useCallback((id: string) => {
    setMediaLibrary((prev) => prev.filter((m) => m.id !== id));
  }, [setMediaLibrary]);

  const replaceMediaUrlEverywhere = useCallback(
    (oldUrl: string, newUrl: string): number => {
      let replaced = 0;
      updateDraft((prev) => {
        const next = { ...prev };
        if (next.globalVisual.logoUrl === oldUrl) {
          next.globalVisual = { ...next.globalVisual, logoUrl: newUrl };
          replaced += 1;
        }
        if (next.globalVisual.bannerImageUrl === oldUrl) {
          next.globalVisual = { ...next.globalVisual, bannerImageUrl: newUrl };
          replaced += 1;
        }
        next.customModules = next.customModules.map((m) => {
          if (m.coverImageUrl === oldUrl) {
            replaced += 1;
            return { ...m, coverImageUrl: newUrl };
          }
          return m;
        });
        next.buttons = next.buttons.map((b) => {
          if (b.imageUrl === oldUrl) {
            replaced += 1;
            return { ...b, imageUrl: newUrl };
          }
          return b;
        });
        next.contacts = next.contacts.map((c) => {
          if (c.imageUrl === oldUrl) {
            replaced += 1;
            return { ...c, imageUrl: newUrl };
          }
          return c;
        });
        return next;
      });
      setMediaLibrary((prev) => prev.map((a) => (a.url === oldUrl ? { ...a, url: newUrl } : a)));
      return replaced;
    },
    [updateDraft]
  );

  const sendNotificationCampaign = useCallback(
    (input: Omit<UltraNotificationCampaign, 'id' | 'status' | 'sentAtISO' | 'deliveredCount' | 'readByUserIds'>) => {
      const isFuture = Boolean(input.scheduledForISO && Date.parse(input.scheduledForISO) > Date.now());
      const camp: UltraNotificationCampaign = {
        ...input,
        id: `ucamp_${Date.now()}`,
        status: isFuture ? 'scheduled' : 'sent',
        sentAtISO: isFuture ? undefined : new Date().toISOString(),
        deliveredCount: isFuture ? 0 : Math.max(1, input.targetInstitutionIds.length * 12),
        readByUserIds: [],
      };
      setCampaigns((prev) => [camp, ...prev]);

      if (!isFuture) {
        addNotification({
          title: camp.title,
          body: camp.body,
          level: camp.urgent ? 'critical' : 'info',
          moduleId: camp.linkModuleId,
          source: 'Emisión Global Ultra',
        });
        // Real browser Web Notification API push if supported & granted
        if (typeof window !== 'undefined' && 'Notification' in window) {
          if (Notification.permission === 'granted') {
            new Notification(camp.title, { body: camp.body });
          } else if (Notification.permission !== 'denied') {
            void Notification.requestPermission().then((perm) => {
              if (perm === 'granted') new Notification(camp.title, { body: camp.body });
            });
          }
        }
        sendWsPacket('ultra:notification', { campaign: camp });
      }
      logAudit('Campaña Notificación', 'superadmin_ultra', `${camp.title} (${camp.status})`);
    },
    [addNotification, sendWsPacket, logAudit]
  );

  const markCampaignRead = useCallback(
    (campaignId: string) => {
      if (!user) return;
      setCampaigns((prev) =>
        prev.map((c) =>
          c.id === campaignId && !c.readByUserIds.includes(user.uid)
            ? { ...c, readByUserIds: [...c.readByUserIds, user.uid] }
            : c
        )
      );
    },
    [user]
  );

  const triggerAutomationEvent = useCallback(
    (
      event: UltraAutomationTrigger,
      ctx?: { label?: string; institutionId?: string; extra?: Record<string, string | number> }
    ): number => {
      const instId = ctx?.institutionId || activeInstitution.id;
      const matching = liveBundle.automations.filter(
        (r) =>
          r.enabled &&
          r.triggerEvent === event &&
          (r.institutionIds.includes('*') || r.institutionIds.includes(instId))
      );
      let executed = 0;
      const newLogs: UltraAutomationExecutionLog[] = [];

      matching.forEach((rule) => {
        executed += 1;
        if (rule.actionType === 'in_app_notification' || rule.actionType === 'web_push') {
          addNotification({
            title: `Automatización: ${rule.name}`,
            body: ctx?.label ? `${rule.actionMessage} (${ctx.label})` : rule.actionMessage,
            level: 'info',
            moduleId: rule.actionTarget || undefined,
            source: 'Motor Automatizaciones Ultra',
          });
          if (
            rule.actionType === 'web_push' &&
            typeof window !== 'undefined' &&
            'Notification' in window &&
            Notification.permission === 'granted'
          ) {
            new Notification(rule.name, { body: rule.actionMessage });
          }
        } else if (rule.actionType === 'audit_log') {
          logAudit('Regla Automática', rule.actionTarget || 'superadmin_ultra', `${rule.name}: ${rule.actionMessage}`);
        }
        newLogs.push({
          id: `alog_${Date.now()}_${executed}`,
          ruleId: rule.id,
          ruleName: rule.name,
          triggerEvent: event,
          institutionId: instId,
          status: 'ok',
          summary: ctx?.label ? `${rule.actionMessage} — ${ctx.label}` : rule.actionMessage,
          timestampISO: new Date().toISOString(),
        });
      });

      if (newLogs.length > 0) {
        setAutomationLogs((prev) => [...newLogs, ...prev.slice(0, 79)]);
      }
      return executed;
    },
    [activeInstitution.id, liveBundle.automations, addNotification, logAudit]
  );

  const resolveRuntimeError = useCallback((id: string) => {
    setRuntimeErrors((prev) => prev.map((e) => (e.id === id ? { ...e, resolved: true } : e)));
  }, []);

  const runDiagnosticsNow = useCallback(async (): Promise<UltraDiagnosticReport> => {
    const baseReport = runComprehensiveDiagnostics({
      bundle: liveBundle,
      institutionId: activeInstitution.id,
      wsConnected,
      firebaseReady: Boolean(auth.app),
      runtimeErrors,
    });
    try {
      const resp = await fetch('/api/ultra/diagnostics');
      if (resp.ok) {
        const srv = (await resp.json()) as {
          ok: boolean;
          uptimeSec: number;
          memoryMb: number;
          activeWsConnections: number;
          aiEngine: string;
        };
        baseReport.checks.unshift({
          id: 'chk_server',
          area: 'Servidor Express & Tiempo Activo',
          status: srv.ok ? 'ok' : 'warning',
          summary: `Activo ${srv.uptimeSec}s · Memoria ${srv.memoryMb} MB · ${srv.activeWsConnections} cliente(s) WS · Motor ${srv.aiEngine}.`,
        });
      }
    } catch {
      baseReport.checks.unshift({
        id: 'chk_server',
        area: 'Servidor Express & Tiempo Activo',
        status: 'warning',
        summary: 'No se pudo consultar /api/ultra/diagnostics en este momento.',
      });
    }
    setDiagnosticReports((prev) => [baseReport, ...prev.slice(0, 14)]);
    return baseReport;
  }, [liveBundle, activeInstitution.id, wsConnected, runtimeErrors]);

  const runAIEditorCommand = useCallback(
    async (prompt: string): Promise<UltraAIProposal> => {
      try {
        const res = await fetch('/api/ultra/ai-command', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt, institutionId: activeInstitution.id, bundle: draftBundle }),
        });
        if (res.ok) {
          const data = (await res.json()) as { proposal?: UltraAIProposal };
          if (data.proposal) return data.proposal;
        }
      } catch {
        // Offline local deterministic fallback
      }
      return parseUltraAICommand(prompt, draftBundle, activeInstitution.id);
    },
    [activeInstitution.id, draftBundle]
  );

  const applyAIProposalToDraft = useCallback(
    (proposal: UltraAIProposal) => {
      updateDraft((prev) => {
        let next = { ...prev };
        proposal.operations.forEach((op) => {
          if (op.target === 'visual') {
            const scope = op.patch.scope as string;
            const color = op.patch.primaryColor as string | undefined;
            const title = op.patch.headerTitle as string | undefined;
            if (scope === 'institution' && op.patch.institutionId) {
              const instId = String(op.patch.institutionId);
              next = {
                ...next,
                institutionVisualOverrides: {
                  ...next.institutionVisualOverrides,
                  [instId]: {
                    ...(next.institutionVisualOverrides[instId] ?? {}),
                    ...(color ? { primaryColor: color, accentColor: color } : {}),
                    ...(title ? { headerTitle: title } : {}),
                  },
                },
              };
            } else {
              next = {
                ...next,
                globalVisual: {
                  ...next.globalVisual,
                  ...(color ? { primaryColor: color, accentColor: color } : {}),
                  ...(title ? { headerTitle: title } : {}),
                },
              };
            }
          } else if (op.target === 'contacts' && op.patch.contactId && op.patch.phone) {
            next = {
              ...next,
              contacts: next.contacts.map((c) =>
                c.id === String(op.patch.contactId)
                  ? { ...c, phone: String(op.patch.phone), updatedAtISO: new Date().toISOString() }
                  : c
              ),
            };
          } else if (op.target === 'menus' && op.patch.moduleId) {
            const modId = String(op.patch.moduleId);
            const hide = Boolean(op.patch.hide);
            const currHidden = next.globalMenus.hiddenModuleIds;
            next = {
              ...next,
              globalMenus: {
                ...next.globalMenus,
                hiddenModuleIds: hide
                  ? Array.from(new Set([...currHidden, modId]))
                  : currHidden.filter((x) => x !== modId),
              },
            };
          } else if (op.target === 'maintenance') {
            next = {
              ...next,
              maintenance: {
                ...next.maintenance,
                globalEnabled: Boolean(op.patch.enabled),
              },
            };
          } else if (op.target === 'custom_modules' && op.patch.name) {
            const name = String(op.patch.name);
            const id = `dynamic_custom_${Date.now()}`;
            next = {
              ...next,
              customModules: [
                ...next.customModules,
                {
                  id,
                  slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                  name,
                  shortName: name.slice(0, 18),
                  description: `Módulo generado desde propuesta asistida: ${name}`,
                  iconName: 'Layers',
                  primaryColor: next.globalVisual.primaryColor,
                  areaId: 'area_herramientas',
                  categories: ['General', 'Prioritario'],
                  subcategories: ['Operativo'],
                  filters: ['Activo', 'Pendiente', 'Cerrado'],
                  fields: [
                    { id: 'f_title', key: 'titulo', label: 'Título / Referencia', type: 'text', required: true, showInTable: true },
                    { id: 'f_date', key: 'fecha', label: 'Fecha', type: 'date', required: true, showInTable: true },
                    { id: 'f_state', key: 'estado', label: 'Estado', type: 'select', required: true, options: ['Activo', 'Pendiente', 'Cerrado'], showInTable: true },
                    { id: 'f_notes', key: 'notas', label: 'Detalle', type: 'textarea', required: false, showInTable: false },
                  ],
                  actionButtons: [],
                  allowedRoles: ['Superadmin', 'Presidente', 'Administrador', 'Dueño de Gimnasio', 'Profesor', 'Entrenador'],
                  institutionIds: ['*'],
                  published: false,
                  createdAtISO: new Date().toISOString(),
                  updatedAtISO: new Date().toISOString(),
                },
              ],
            };
          }
        });
        return next;
      });
      if (proposal.operations.some((o) => o.target === 'diagnostics')) {
        void runDiagnosticsNow();
      }
      sendQuickToast('Propuesta aplicada al borrador. Revisa y publica cuando estés listo.');
    },
    [updateDraft, runDiagnosticsNow, sendQuickToast]
  );

  const executeUltraButton = useCallback(
    (btn: UltraButtonConfig): { ok: boolean; message: string } => {
      if (!btn.visible) {
        return { ok: false, message: 'Este botón está oculto por configuración.' };
      }
      const target = (btn.targetValue || '').trim();
      if (!target) {
        reportRuntimeError({
          kind: 'button_no_action',
          message: `Botón "${btn.name}" no tiene destino configurado.`,
          institutionId: activeInstitution.id,
        });
        return { ok: false, message: 'Botón sin destino configurado.' };
      }
      switch (btn.actionType) {
        case 'open_module':
        case 'navigate': {
          const validSystem = SYSTEM_MODULES.some((m) => m.id === target);
          const validCustom = liveBundle.customModules.some((m) => m.id === target);
          if (!validSystem && !validCustom) {
            return { ok: false, message: `Módulo destino "${target}" no encontrado.` };
          }
          navigateTo(target);
          return { ok: true, message: `Navegando a ${target}` };
        }
        case 'whatsapp': {
          const clean = target.replace(/[^0-9]/g, '');
          if (!clean) return { ok: false, message: 'Número WhatsApp inválido.' };
          const a = document.createElement('a');
          a.href = `https://wa.me/${clean}`;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          a.click();
          return { ok: true, message: 'Abriendo WhatsApp.' };
        }
        case 'phone_call': {
          window.location.href = `tel:${target.replace(/\s+/g, '')}`;
          return { ok: true, message: `Iniciando llamada a ${target}` };
        }
        case 'google_maps': {
          const mapsHref = target.startsWith('https://')
            ? target
            : `https://maps.google.com/?q=${encodeURIComponent(target)}`;
          const a = document.createElement('a');
          a.href = mapsHref;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          a.click();
          return { ok: true, message: 'Abriendo Google Maps.' };
        }
        case 'external_url':
        case 'open_document':
        case 'download_file': {
          if (!isValidExternalOrActionUrl(target)) {
            return { ok: false, message: 'Enlace bloqueado por validación de seguridad.' };
          }
          const a = document.createElement('a');
          a.href = target;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          if (btn.actionType === 'download_file') a.download = btn.name || 'archivo';
          a.click();
          return { ok: true, message: 'Enlace abierto.' };
        }
        case 'internal_action': {
          if (target === 'toggle_theme') toggleTheme();
          else if (target === 'open_qr') setQrScannerOpen(true);
          else if (target === 'open_search') setCommandPaletteOpen(true);
          else if (target === 'open_ai') setAiDrawerOpen(true);
          else if (target === 'open_ultra') navigateTo('superadmin_ultra');
          else navigateTo(target);
          return { ok: true, message: `Acción interna "${target}" ejecutada.` };
        }
        case 'show_form': {
          const customMod = liveBundle.customModules.find((m) => m.id === target);
          if (customMod) {
            navigateTo(customMod.id);
            return { ok: true, message: `Abriendo formulario de ${customMod.name}` };
          }
          navigateTo('inscripcion_integral');
          return { ok: true, message: 'Abriendo formulario.' };
        }
        default:
          return { ok: false, message: 'Acción no reconocida.' };
      }
    },
    [
      activeInstitution.id,
      liveBundle.customModules,
      navigateTo,
      reportRuntimeError,
      setAiDrawerOpen,
      setCommandPaletteOpen,
      setQrScannerOpen,
      toggleTheme,
    ]
  );

  // Maintenance Gate computation (Superadmin bypass supported)
  const activeMaintenanceBlock = useMemo(() => {
    const maint = liveBundle.maintenance;
    const instMaint = maint.byInstitution[activeInstitution.id];
    const now = Date.now();
    const globalScheduledActive =
      maint.globalEnabled &&
      (!maint.scheduledEndISO || Date.parse(maint.scheduledEndISO) > now);
    const instScheduledActive =
      Boolean(instMaint?.enabled) &&
      (!instMaint?.scheduledEndISO || Date.parse(instMaint.scheduledEndISO) > now);

    const bypass = effectiveRole === 'Superadmin' && maint.allowSuperadminBypass;
    if (bypass) {
      return { blocked: false, message: '', disabledModules: [] as string[] };
    }
    if (globalScheduledActive) {
      return {
        blocked: true,
        message: maint.globalMessage,
        disabledModules: [] as string[],
      };
    }
    if (instScheduledActive && instMaint) {
      return {
        blocked: true,
        message: instMaint.message || maint.globalMessage,
        disabledModules: instMaint.disabledModuleIds ?? [],
      };
    }
    return { blocked: false, message: '', disabledModules: instMaint?.disabledModuleIds ?? [] };
  }, [liveBundle.maintenance, activeInstitution.id, effectiveRole]);

  const isSessionRevokedForCurrentUser = useMemo(() => {
    if (!user || effectiveRole === 'Superadmin') return false;
    const st = liveBundle.userSecurityStates[user.uid];
    if (!st) return false;
    return Boolean(st.suspended);
  }, [user, effectiveRole, liveBundle.userSecurityStates]);

  const effectiveLanguage = useMemo<UltraLangCode>(() => {
    return liveBundle.localization.byInstitutionLang[activeInstitution.id] || liveBundle.localization.globalDefaultLang || 'es';
  }, [liveBundle.localization, activeInstitution.id]);

  const tUltra = useCallback(
    (key: string, fallback: string) => {
      if (effectiveVisual.customTexts[key]) return effectiveVisual.customTexts[key];
      const dict = liveBundle.localization.dictionaries[effectiveLanguage];
      if (dict && dict[key]) return dict[key];
      return fallback;
    },
    [effectiveVisual.customTexts, liveBundle.localization.dictionaries, effectiveLanguage]
  );

  const isFeatureEnabled = useCallback(
    (flagKey: string) => {
      const f = liveBundle.featureFlags.find((x) => x.key === flagKey);
      if (!f) return true;
      if (f.killSwitchTriggered || !f.enabled) return false;
      if (f.scope === 'global') return true;
      if (f.scope === 'institution') return f.targetInstitutionIds.includes(activeInstitution.id);
      if (f.scope === 'beta_users') return Boolean(user?.uid && f.betaUserIds.includes(user.uid));
      return true;
    },
    [liveBundle.featureFlags, activeInstitution.id, user?.uid]
  );

  // Sync theme default only when explicitly overridden during preview
  useEffect(() => {
    if (editorMode === 'preview' && effectiveVisual.themeDefault !== 'system' && effectiveVisual.themeDefault !== theme) {
      toggleTheme();
    }
  }, [editorMode]);

  const purgeUltraInMemoryData = useCallback(() => {
    const emptyBundle = buildDefaultUltraBundle();
    setPublishedBundle(emptyBundle);
    setDraftBundle(emptyBundle);
    setUndoStack([]);
    setRedoStack([]);
    setVersions([]);
    setBackups([]);
    setActiveLocks([]);
    setMediaLibrary([]);
    setCampaigns([]);
    setAutomationLogs([]);
    setRuntimeErrors([]);
    setDiagnosticReports([]);
    setCustomRecords([]);
    setSelectedInspectTarget(null);
    setLiveInspectMode(false);
    setEditorMode('edit');
    setSyncStatus('synced');
  }, []);

  useEffect(() => {
    const onFactoryReset = () => {
      purgeUltraInMemoryData();
    };
    window.addEventListener('sportpro-factory-reset', onFactoryReset);
    return () => window.removeEventListener('sportpro-factory-reset', onFactoryReset);
  }, [purgeUltraInMemoryData]);

  const canUndo = undoStack.length > 0;
  const canRedo = redoStack.length > 0;

  const ctxValue = useMemo<UltraEditorContextValue>(
    () => ({
      publishedBundle,
      draftBundle,
      liveBundle,
      effectiveVisual,
      effectiveMenus,
      effectiveSidebarConfig,
      getUltraModuleTitle,
      liveInspectMode,
      setLiveInspectMode,
      toggleLiveInspectMode,
      inspectPickEnabled,
      setInspectPickEnabled,
      selectedInspectTarget,
      setSelectedInspectTarget,
      upsertElementOverride,
      removeElementOverride,
      clearPageOverrides,
      editorMode,
      setEditorMode,
      hasUnpublishedChanges,
      syncStatus,
      canUndo,
      canRedo,
      updateDraft,
      undoDraft,
      redoDraft,
      discardDraft,
      publishDraft,
      versions,
      rollbackToVersion,
      backups,
      createBackup,
      restoreBackup,
      deleteBackup,
      activeLocks,
      acquireEditLock,
      releaseEditLock,
      customRecords,
      createCustomRecord,
      updateCustomRecord,
      deleteCustomRecord,
      mediaLibrary,
      addMediaAsset,
      deleteMediaAsset,
      replaceMediaUrlEverywhere,
      campaigns,
      sendNotificationCampaign,
      markCampaignRead,
      automationLogs,
      triggerAutomationEvent,
      runtimeErrors,
      reportRuntimeError,
      resolveRuntimeError,
      diagnosticReports,
      runDiagnosticsNow,
      runAIEditorCommand,
      applyAIProposalToDraft,
      executeUltraButton,
      activeMaintenanceBlock,
      isSessionRevokedForCurrentUser,
      effectiveLanguage,
      tUltra,
      isFeatureEnabled,
      sendQuickToast,
      quickToast,
      userVisualPrefs,
      updateUserVisualPrefs,
      applyVisualPresetToUser,
      resetUserVisualPrefs,
      purgeUltraInMemoryData,
    }),
    [
      publishedBundle,
      draftBundle,
      liveBundle,
      effectiveVisual,
      effectiveMenus,
      effectiveSidebarConfig,
      getUltraModuleTitle,
      liveInspectMode,
      toggleLiveInspectMode,
      inspectPickEnabled,
      selectedInspectTarget,
      upsertElementOverride,
      removeElementOverride,
      clearPageOverrides,
      editorMode,
      hasUnpublishedChanges,
      syncStatus,
      canUndo,
      canRedo,
      updateDraft,
      undoDraft,
      redoDraft,
      discardDraft,
      publishDraft,
      versions,
      rollbackToVersion,
      backups,
      createBackup,
      restoreBackup,
      deleteBackup,
      activeLocks,
      acquireEditLock,
      releaseEditLock,
      customRecords,
      createCustomRecord,
      updateCustomRecord,
      deleteCustomRecord,
      mediaLibrary,
      addMediaAsset,
      deleteMediaAsset,
      replaceMediaUrlEverywhere,
      campaigns,
      sendNotificationCampaign,
      markCampaignRead,
      automationLogs,
      triggerAutomationEvent,
      runtimeErrors,
      reportRuntimeError,
      resolveRuntimeError,
      diagnosticReports,
      runDiagnosticsNow,
      runAIEditorCommand,
      applyAIProposalToDraft,
      executeUltraButton,
      activeMaintenanceBlock,
      isSessionRevokedForCurrentUser,
      effectiveLanguage,
      tUltra,
      isFeatureEnabled,
      sendQuickToast,
      quickToast,
      userVisualPrefs,
      updateUserVisualPrefs,
      applyVisualPresetToUser,
      resetUserVisualPrefs,
      purgeUltraInMemoryData,
    ]
  );

  return (
    <UltraEditorContext.Provider value={ctxValue}>
      {children}
      {quickToast && (
        <div className="fixed bottom-20 right-4 z-50 max-w-sm px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-xs font-semibold shadow-2xl border border-white/15">
          {quickToast}
        </div>
      )}
    </UltraEditorContext.Provider>
  );
};

export function useUltraEditor(): UltraEditorContextValue {
  const ctx = useContext(UltraEditorContext);
  if (!ctx) {
    throw new Error('useUltraEditor must be used inside UltraEditorProvider');
  }
  return ctx;
}

export function useOptionalUltraEditor(): UltraEditorContextValue | null {
  return useContext(UltraEditorContext);
}
