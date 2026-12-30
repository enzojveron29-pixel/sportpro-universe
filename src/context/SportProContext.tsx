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
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  deleteDoc,
} from 'firebase/firestore';
import {
  ALL_ROLES,
  DEFAULT_INSTITUTIONS,
  INITIAL_MODULE_ITEMS,
  SYSTEM_MODULES,
} from '../data/catalog';
import {
  ATHLONIX_ORG_PROFILES,
  AthlonixOrgProfile,
  getOrgProfile,
  inferOrgProfileFromInstitution,
} from '../data/athlonixOrgCatalog';
import {
  ATHLONIX_ROLE_PROFILES,
  Ax02RoleProfile,
  getAx02RoleProfile,
  inferDefaultAx02RoleForBaseRole,
} from '../data/athlonixRoleCatalog';
import {
  loadInstitutionBranchesFromFirestore,
  loadPlatformRoleProfileOverrides,
  loadUserMembershipsFromFirestore,
  resolveMembershipForInstitution,
  saveInstitutionBranchToFirestore,
  savePlatformOrgProfileOverride,
  savePlatformRoleProfileOverride,
  saveUserInstitutionMembership,
} from '../lib/athlonixOnboarding';
import {
  auth,
  clearCachedDriveToken,
  clearCachedMemberToken,
  clearCachedSuperadminToken,
  db,
  getCachedDriveToken,
  handleFirestoreError,
  OperationType,
  resetFirebasePassword,
  registerFirebaseEmail,
  setCachedMemberToken,
  setCachedSuperadminToken,
  signInFirebaseEmail,
  signInWithGoogleWorkspace,
  signOutFirebase,
  subscribeAuthState,
} from '../lib/firebase';
import {
  fetchMembershipPlans,
  fetchServerInstitutions,
  fetchServerRegistrations,
  lookupInstitutionByCode,
  updateAdminMembershipPlans,
  upsertServerInstitution,
  type InstitutionLookupResult,
  type ServerAttendanceRecord,
  type ServerRegistrationItem,
  type UploadedReceiptMeta,
} from '../lib/registrationClient';
import { recordQuickAttendanceLocal } from '../lib/attendanceQuickSync';
import {
  MEMBERSHIP_PLANS,
  isInstitutionOwnerRole,
  type MembershipPlanOption,
} from '../lib/membershipUtils';
import {
  canSwitchRoleProfile,
  canUserEditCapability,
  getActivityCapabilityProfile,
  isActivityRegistrationApprover,
  isModuleAllowedForActivity,
} from '../lib/roleCapabilityMatrix';
import { getAuthBearerToken } from '../lib/firebase';
import { accessRequest, getAccessSummary, type AccessSummary } from '../lib/institutionAccessClient';
import {
  clearLocalCredentialSession,
  setUserKeepSignedInPreference,
} from '../lib/sessionPersistence';
import {
  playBoxingBellFinish,
  playBoxingBellStart,
  playNotificationChime,
  playResponderPing,
  startCprMetronome,
  startEmergencySiren,
  stopCprMetronome,
  stopEmergencySiren,
} from '../lib/audio';
import { MediaAttachment, saveEntityMedia } from '../lib/mediaUtils';
import {
  DEFAULT_USER_NOTIFICATION_PREFERENCES,
  EffectiveAlertRule,
  EffectiveNotification,
  SnoozePreset,
  UserAlertRuleOverride,
  UserNotificationPreferences,
  UserNotificationStateDoc,
  createDefaultUserNotificationState,
} from '../types/notifications';
import {
  computeSnoozeUntilISO,
  computeUserUnreadBadgeCount,
  isQuietHoursActive,
  loadUserNotificationStateFromFirestore,
  loadUserNotificationStateLocal,
  resolveEffectiveAlertRules,
  resolveEffectiveNotifications,
  saveUserNotificationStateLocal,
  saveUserNotificationStateToFirestore,
  sortEffectiveNotifications,
  tryShowDesktopNotification,
} from '../lib/userNotificationsService';
import {
  AlertCategory,
  AlertRule,
  AlertStatus,
  AppNotification,
  AuditLogEntry,
  ChatMessage,
  EmergencyAlert,
  EmergencyType,
  Institution,
  InstitutionBranch,
  InstitutionMembershipRecord,
  LightAppearanceSettings,
  ModuleItem,
  OfflineAction,
  QuickNote,
  RecentFunctionEntry,
  MusicTrack,
  ScreenTransitionMode,
  SmartQRPayload,
  SportProRole,
  UserProfile,
} from '../types/sportpro';
import { ALL_PLATFORM_FUNCTIONS } from '../lib/platformCatalogExplorer';

const EMPTY_MUSIC_TRACK: MusicTrack = {
  id: 'none',
  title: 'Sin pista seleccionada',
  artist: 'Reproductor en espera',
  bpm: 0,
  durationSec: 0,
  category: 'Sin categoría',
};

const DEFAULT_PLAYLIST: MusicTrack[] = [];

const EMPTY_INSTITUTION_PLACEHOLDER: Institution = {
  id: '',
  name: 'Sin institución activa',
  code: '',
  rubro: 'Sin configurar',
  orgProfileId: 'AX-01-001',
  sectorCode: 'S1',
  orgProfileTitle: 'Sin perfil activo',
  primaryColor: '#C83246',
  secondaryColor: '#3B7DDD',
  crestInitials: 'SP',
  plan: 'Pro Club',
  feeStatus: 'Vigente',
  currency: 'ARS$',
  ownerId: '',
  minorGuardianRequired: true,
  clinicalPrivacyEnabled: false,
  enabledServices: [],
};

function mapLookupToInstitution(raw: InstitutionLookupResult): Institution {
  const inferred = inferOrgProfileFromInstitution({
    id: raw.id,
    name: raw.name,
    rubro: raw.rubro,
    orgProfileId: raw.orgProfileId,
    plan: raw.plan,
  });
  return {
    id: raw.id,
    name: raw.name,
    code: raw.code,
    rubro: raw.rubro || inferred.sectorName,
    orgProfileId: raw.orgProfileId || inferred.id,
    sectorCode: raw.sectorCode || inferred.sectorId,
    orgProfileTitle: raw.orgProfileTitle || inferred.title,
    branches: Array.isArray(raw.branches) ? raw.branches : undefined,
    primaryColor: raw.primaryColor || '#C83246',
    secondaryColor: raw.secondaryColor || '#3B7DDD',
    crestInitials: raw.crestInitials || raw.name.slice(0, 3).toUpperCase() || 'AX',
    plan: raw.plan || inferred.planSuggested,
    feeStatus: raw.feeStatus || 'Vigente',
    currency: raw.currency || 'ARS$',
    ownerId: raw.ownerId || '',
    minorGuardianRequired:
      typeof raw.minorGuardianRequired === 'boolean'
        ? raw.minorGuardianRequired
        : inferred.minorProtectionDefault !== 'optional',
    clinicalPrivacyEnabled:
      typeof raw.clinicalPrivacyEnabled === 'boolean'
        ? raw.clinicalPrivacyEnabled
        : inferred.clinicalScope === 'clinical_restricted',
    enabledServices:
      Array.isArray(raw.enabledServices) && raw.enabledServices.length > 0
        ? raw.enabledServices
        : inferred.defaultDisciplinesOrServices,
  };
}

export interface CallOverlayState {
  active: boolean;
  mode: 'audio' | 'video';
  peerName: string;
  channelId: string;
  status: 'calling' | 'connected';
  muted: boolean;
  cameraOff: boolean;
  startedAt?: number;
}

export interface PendingApprovalAlert {
  id: string;
  count: number;
  institutionId: string;
  institutionName: string;
  latestApplicantName?: string;
  latestRoleLabel?: string;
  latestInstitutionName?: string;
  triggeredAtISO: string;
}

export interface ModuleHandoffPayload {
  targetModuleId: 'categorias' | 'ejercicios' | 'entrenamientos' | 'planificaciones' | 'videolab' | string;
  sportId?: string;
  categoryId?: string;
  areaId?: string;
  subareaId?: string;
  workoutId?: string;
  planId?: string;
  sessionId?: string;
  exerciseId?: string;
  videoId?: string;
  matchId?: string;
  athleteId?: string;
  rivalId?: string;
  rivalName?: string;
  clipId?: string;
  section?:
    | 'biblioteca'
    | 'reproductor'
    | 'clips'
    | 'pizarra'
    | 'etiquetado'
    | 'tactica'
    | 'jugador'
    | 'rival'
    | 'comparador'
    | 'estadisticas'
    | 'ia_vision'
    | 'mapas_tracking'
    | 'pelota_parada'
    | 'informes'
    | 'playlists';
  action?:
    | 'open_category'
    | 'open_category_exercises'
    | 'open_integrity'
    | 'create_exercise'
    | 'create_workout'
    | 'create_workout_from_session'
    | 'create_plan'
    | 'open_workout'
    | 'open_plan';
  workoutPrefillFromSession?: {
    planId?: string;
    sessionId: string;
    title: string;
    dateISO: string;
    timeRange: string;
    venue: string;
    objective: string;
    sportId?: string;
    categoryId: string;
    areaId?: string;
    subareaId?: string;
    targetRpe?: number;
    durationMin?: number;
  };
  nonce?: number;
}

interface SportProContextValue {
  // Auth & Multi-institution
  user: UserProfile | null;
  authLoading: boolean;
  institutions: Institution[];
  activeInstitution: Institution;
  activeOrgProfile: AthlonixOrgProfile;
  activeMembership: InstitutionMembershipRecord | null;
  activeAx02Role: Ax02RoleProfile;
  platformOrgProfiles: AthlonixOrgProfile[];
  platformRoleProfiles: Ax02RoleProfile[];
  updatePlatformOrgProfile: (profileId: string, patch: { active?: boolean; title?: string; notes?: string }) => Promise<void>;
  updatePlatformRoleProfile: (roleCode: string, patch: { active?: boolean; title?: string; notes?: string }) => Promise<void>;
  hasAx02Permission: (permission: string) => boolean;
  switchInstitution: (institutionId: string) => void;
  linkMembershipToInstitution: (membership: InstitutionMembershipRecord, institution?: Institution) => Promise<void>;
  addBranchToInstitution: (institutionId: string, branch: InstitutionBranch) => Promise<void>;
  loginWithGoogle: (keepSignedIn?: boolean) => Promise<void>;
  loginWithFirebaseEmail: (email: string, password: string, keepSignedIn?: boolean) => Promise<void>;
  loginAsSuperadmin: (username: string, password: string, keepSignedIn?: boolean) => Promise<void>;
  loginWithRegisteredAccount: (
    identifier: string,
    password: string,
    keepSignedIn?: boolean
  ) => Promise<'logged_in' | 'not_found'>;
  loginWithCredential: (
    identifier: string,
    role?: SportProRole,
    ax02RoleCode?: string,
    keepSignedIn?: boolean
  ) => void;
  registerAccount: (payload: {
    displayName: string;
    username: string;
    email: string;
    password?: string;
    dni: string;
    phone: string;
    role: SportProRole;
    roleLabel?: string;
    ax02RoleCode?: string;
    sedeId?: string;
    sedeName?: string;
    disciplines?: string[];
    assignedProfessorId?: string;
    assignedProfessorName?: string;
    birthDateISO?: string;
    isMinor?: boolean;
    guardianName?: string;
    guardianDni?: string;
    guardianPhone?: string;
    minorConsentAccepted?: boolean;
    allergies?: string;
    allergySource?: string;
    professionalLicense?: string;
    expiresAtISO?: string;
    extraFields?: Record<string, string | boolean>;
    institutionMode: 'join' | 'create';
    joinCode?: string;
    membershipPlanId: string;
    receipt: UploadedReceiptMeta;
    newInstitution?: {
      name: string;
      code: string;
      rubro: string;
      orgProfileId?: string;
      sectorCode?: string;
      orgProfileTitle?: string;
      branches?: InstitutionBranch[];
      enabledServices?: string[];
      minorGuardianRequired?: boolean;
      clinicalPrivacyEnabled?: boolean;
      plan: Institution['plan'];
      primaryColor: string;
      paymentReceiptRef: string;
    };
  }) => Promise<{ pendingApproval: true; registration: ServerRegistrationItem }>;
  membershipPlans: MembershipPlanOption[];
  updateMembershipPlans: (
    plans: Array<{ id: string; priceArs: number; name?: string; description?: string }>
  ) => Promise<MembershipPlanOption[]>;
  pendingRegistrationsCount: number;
  pendingApprovalAlert: PendingApprovalAlert | null;
  dismissPendingApprovalAlert: () => void;
  refreshPendingRegistrationsCount: () => Promise<void>;
  sendPasswordRecovery: (email: string) => Promise<void>;
  updateUserProfile: (patch: Partial<Pick<UserProfile, 'displayName' | 'username' | 'phone' | 'avatarUrl'>>) => Promise<void>;
  logout: () => Promise<void>;
  purgeInMemoryContextData: () => void;
  postLoginFeeAlertOpen: boolean;
  dismissPostLoginFeeAlert: () => void;

  // Smart QR
  activeSmartQR: SmartQRPayload | null;
  openSmartQR: (payload: SmartQRPayload) => void;
  closeSmartQR: () => void;

  // Navigation & UI Chrome
  activeModuleId: string;
  navigateTo: (moduleId: string) => void;
  moduleHandoff: ModuleHandoffPayload | null;
  navigateWithContext: (payload: Omit<ModuleHandoffPayload, 'nonce'>) => void;
  clearModuleHandoff: () => void;
  goBack: () => void;
  goForward: () => void;
  canGoBack: boolean;
  canGoForward: boolean;
  recentModuleIds: string[];
  favoriteModuleIds: string[];
  toggleFavorite: (moduleId: string) => void;
  recentFunctions: RecentFunctionEntry[];
  favoriteFunctionIds: string[];
  toggleFavoriteFunction: (functionId: string) => void;
  recordFunctionVisit: (fnCodeOrId: string) => void;
  leftSidebarCollapsed: boolean;
  setLeftSidebarCollapsed: (v: boolean) => void;
  rightSidebarExpanded: boolean;
  setRightSidebarExpanded: (v: boolean) => void;
  wingOpen: boolean;
  setWingOpen: (v: boolean) => void;
  wingTab: 'areas' | 'tools';
  setWingTab: (tab: 'areas' | 'tools') => void;
  mobileDrawerOpen: boolean;
  setMobileDrawerOpen: (v: boolean) => void;
  focusMode: boolean;
  setFocusMode: (v: boolean) => void;
  studioMode: boolean;
  setStudioMode: (v: boolean) => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  lightAppearance: LightAppearanceSettings;
  setLightAppearance: (v: LightAppearanceSettings) => void;
  transitionMode: ScreenTransitionMode;
  setTransitionMode: (mode: ScreenTransitionMode) => void;

  // RBAC & Simulator
  effectiveRole: SportProRole;
  canSwitchRole: boolean;
  canEditContent: boolean;
  simulatedRole: SportProRole | null;
  setSimulatedRole: (role: SportProRole | null) => void;
  simulatedAx02Code: string | null;
  setSimulatedAx02Code: (code: string | null) => void;
  isModuleAllowed: (moduleId: string) => boolean;
  roleCustomModules: Record<string, string[]>;
  toggleRoleModuleAccess: (role: SportProRole, moduleId: string) => void;
  toggleAx02ModuleAccess: (ax02Code: string, moduleId: string) => void;
  setRoleModulesList: (roleOrCode: string, moduleIds: string[]) => void;
  resetRoleModulesOverride: (roleOrCode: string) => void;
  userModuleOverrides: Record<string, string[]>;
  setUserModuleOverrides: React.Dispatch<React.SetStateAction<Record<string, string[]>>>;
  disabledModuleIds: string[];
  toggleGlobalModule: (moduleId: string) => void;
  moduleLabelOverrides: Record<string, string>;
  setModuleLabelOverride: (moduleId: string, label: string) => void;
  getModuleDisplayTitle: (moduleId: string) => string;
  updateActiveInstitution: (patch: Partial<Institution>) => void;
  addInstitution: (inst: Institution) => void;
  updateInstitutionById: (institutionId: string, patch: Partial<Institution>) => void;

  // Global Modals & Drawers
  moduleHubOpen: boolean;
  setModuleHubOpen: (v: boolean) => void;
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (v: boolean) => void;
  jornada360Open: boolean;
  setJornada360Open: (v: boolean) => void;
  quickDrawerOpen: boolean;
  setQuickDrawerOpen: (v: boolean) => void;
  quickAttendanceOpen: boolean;
  setQuickAttendanceOpen: (v: boolean) => void;
  quickEnrollmentOpen: boolean;
  setQuickEnrollmentOpen: (v: boolean) => void;
  quickApprovalsOpen: boolean;
  setQuickApprovalsOpen: (v: boolean) => void;
  aiDrawerOpen: boolean;
  setAiDrawerOpen: (v: boolean) => void;
  calculatorsOpen: boolean;
  setCalculatorsOpen: (v: boolean) => void;
  signaturePadOpen: boolean;
  setSignaturePadOpen: (v: boolean) => void;
  lastSignatureDataUrl: string | null;
  setLastSignatureDataUrl: (url: string | null) => void;
  qrScannerOpen: boolean;
  setQrScannerOpen: (v: boolean) => void;
  transitionsModalOpen: boolean;
  setTransitionsModalOpen: (v: boolean) => void;
  lightEditorOpen: boolean;
  setLightEditorOpen: (v: boolean) => void;
  dashboardCustomizerOpen: boolean;
  setDashboardCustomizerOpen: (v: boolean) => void;
  dashboardWidgets: string[];
  setDashboardWidgets: (w: string[]) => void;
  userPermissionsModalOpen: boolean;
  setUserPermissionsModalOpen: (v: boolean) => void;
  backupOfflineModalOpen: boolean;
  setBackupOfflineModalOpen: (v: boolean) => void;
  gymTvModalOpen: boolean;
  setGymTvModalOpen: (v: boolean) => void;
  notificationsDrawerOpen: boolean;
  setNotificationsDrawerOpen: (v: boolean) => void;

  // Critical Double Confirm Modal
  doubleConfirmRequest: {
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null;
  requestDoubleConfirm: (req: {
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => void;
  }) => void;
  closeDoubleConfirm: () => void;

  // Emergency Alerts (Real-time synchronized)
  activeEmergencyAlert: EmergencyAlert | null;
  emergencyHistory: EmergencyAlert[];
  sirenMuted: boolean;
  toggleSirenMute: () => void;
  cprMetronomeActive: boolean;
  toggleCprMetronome: () => void;
  triggerEmergencyAlert: (
    type: EmergencyType,
    title: string,
    location: string,
    mediaAttachments?: MediaAttachment[]
  ) => Promise<string>;
  respondToEmergency: (action: 'en_route' | 'acknowledged' | 'escalated' | 'resolved', etaMinutes?: number, note?: string) => Promise<void>;
  responderBanner: string | null;

  // Real-time Chat & WebRTC Calls
  chatMessages: ChatMessage[];
  sendChatMessage: (
    channelId: string,
    body: string,
    opts?: { attachmentName?: string; isVoiceNote?: boolean; mediaAttachments?: MediaAttachment[] }
  ) => Promise<void>;
  callOverlay: CallOverlayState;
  startCall: (mode: 'audio' | 'video', peerName: string, channelId: string) => void;
  endCall: () => void;
  toggleCallMute: () => void;
  toggleCallCamera: () => void;

  // Operational Module Items, Audit, Notifications & Offline Queue
  moduleItems: ModuleItem[];
  createModuleItem: (input: {
    moduleId: string;
    areaId: string;
    title: string;
    subtitle?: string;
    category?: string;
    status: string;
    metricValue?: string;
    dateStr?: string;
    mediaAttachments?: MediaAttachment[];
  }) => Promise<string>;
  updateModuleItemStatus: (itemId: string, status: string) => Promise<void>;
  updateModuleItem: (
    itemId: string,
    patch: Partial<Pick<ModuleItem, 'title' | 'subtitle' | 'category' | 'metricValue' | 'status'>>
  ) => Promise<void>;
  softDeleteModuleItem: (itemId: string) => Promise<void>;
  restoreModuleItem: (itemId: string) => Promise<void>;
  permanentlyDeleteModuleItem: (itemId: string) => Promise<void>;
  purgeRetentionData: (days: number) => { deletedItemsRemoved: number; auditLogsRemoved: number };
  auditLogs: AuditLogEntry[];
  logAudit: (action: string, moduleId: string, details: string) => void;
  notifications: EffectiveNotification[];
  alertRules: EffectiveAlertRule[];
  unreadNotificationsCount: number;
  userNotifPrefs: UserNotificationPreferences;
  isQuietHoursNow: boolean;
  alertCenterInitialTab: 'inbox' | 'reminders' | 'rules' | 'preferences' | 'history';
  setAlertCenterInitialTab: (tab: 'inbox' | 'reminders' | 'rules' | 'preferences' | 'history') => void;
  updateUserNotifPrefs: (patch: Partial<UserNotificationPreferences>) => void;
  resetUserNotifPrefs: () => void;
  togglePinNotification: (id: string) => void;
  snoozeNotification: (id: string, presetOrIso: SnoozePreset | string) => void;
  unsnoozeNotification: (id: string) => void;
  archiveNotification: (id: string, archived?: boolean) => void;
  saveNotificationPersonalNote: (id: string, note: string, tags?: string[]) => void;
  createPersonalReminder: (input: {
    title: string;
    body: string;
    level?: 'info' | 'warning' | 'critical';
    category?: AlertCategory;
    moduleId?: string;
    dueAtISO?: string;
  }) => string;
  deletePersonalReminder: (id: string) => void;
  updatePersonalRuleOverride: (ruleId: string, patch: Partial<UserAlertRuleOverride>) => void;
  playTestNotificationChime: (level?: 'info' | 'warning' | 'critical') => void;
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string, read?: boolean) => void;
  updateNotificationStatus: (
    id: string,
    status: AlertStatus,
    opts?: { assignee?: string; resolutionNote?: string; snoozedUntil?: string }
  ) => void;
  addNotification: (input: {
    title: string;
    body: string;
    level: 'info' | 'warning' | 'critical';
    category?: AlertCategory;
    moduleId?: string;
    assignee?: string;
    source?: string;
    dueDate?: string;
    targetUserId?: string;
    targetRole?: string;
    mediaAttachments?: MediaAttachment[];
  }) => string;
  dismissNotification: (id: string) => void;
  bulkUpdateNotifications: (
    ids: string[],
    patch: { read?: boolean; status?: AlertStatus; archived?: boolean; pinned?: boolean }
  ) => void;
  toggleAlertRule: (ruleId: string) => void;

  // Google Drive OAuth state
  driveConnected: boolean;
  driveAccessToken: string | null;
  connectGoogleDrive: () => Promise<void>;
  disconnectGoogleDrive: () => void;

  // Shared Stopwatch, HIIT Timer, Quick Notes, AI Quota, Music, Offline
  stopwatchRunning: boolean;
  stopwatchMs: number;
  stopwatchLaps: number[];
  toggleStopwatch: () => void;
  resetStopwatch: () => void;
  addStopwatchLap: () => void;
  hiitRunning: boolean;
  hiitPhase: 'work' | 'rest';
  hiitSecondsLeft: number;
  hiitRound: number;
  hiitTotalRounds: number;
  hiitWorkSec: number;
  hiitRestSec: number;
  setHiitConfig: (work: number, rest: number, rounds: number) => void;
  toggleHiit: () => void;
  resetHiit: () => void;
  quickNotes: QuickNote[];
  addQuickNote: (text: string, mediaAttachments?: MediaAttachment[]) => string;
  deleteQuickNote: (id: string) => void;
  aiRemainingQuota: number;
  aiDailyLimit: number;
  setAiQuotaState: (remaining: number, limit: number) => void;
  playlist: MusicTrack[];
  currentTrack: MusicTrack;
  musicPlaying: boolean;
  musicVolume: number;
  musicMuted: boolean;
  musicShuffle: boolean;
  musicRepeat: 'off' | 'all' | 'one';
  musicPlaybackRate: number;
  musicProgressSec: number;
  musicDurationSec: number;
  musicSeekRequest: { seconds: number; nonce: number } | null;
  toggleMusicPlay: () => void;
  setMusicPlayingState: (playing: boolean) => void;
  selectTrack: (trackId: string) => void;
  playExternalTrack: (track: Omit<MusicTrack, 'id'> & { id?: string }, addToQueue?: boolean) => void;
  nextTrack: () => void;
  prevTrack: () => void;
  seekMusicBy: (deltaSec: number) => void;
  seekMusicTo: (seconds: number) => void;
  setMusicVolume: (vol: number) => void;
  adjustMusicVolume: (delta: number) => void;
  toggleMusicMute: () => void;
  toggleMusicShuffle: () => void;
  cycleMusicRepeat: () => void;
  setMusicPlaybackRate: (rate: number) => void;
  setMusicTimeSnapshot: (currentSec: number, durationSec: number) => void;
  addPlaylistTrack: (title: string, youtubeUrl: string) => void;
  removePlaylistTrack: (trackId: string) => void;
  movePlaylistTrack: (trackId: string, direction: 'up' | 'down') => void;
  playNextInQueue: (track: Omit<MusicTrack, 'id'> & { id?: string }) => void;
  appendTrackToQueue: (track: Omit<MusicTrack, 'id'> & { id?: string }) => void;
  clearPlaylistQueue: () => void;
  replacePlaylist: (tracks: MusicTrack[], startPlaying?: boolean) => void;
  favoriteTracks: MusicTrack[];
  toggleFavoriteTrack: (track: MusicTrack) => void;
  isTrackFavorite: (track: MusicTrack) => boolean;
  musicSleepRemainingSec: number | null;
  setMusicSleepTimer: (minutes: number | null) => void;
  musicDucking: boolean;
  toggleMusicDucking: () => void;
  musicPipMinimized: boolean;
  setMusicPipMinimized: (v: boolean) => void;
  offlineSimulated: boolean;
  setOfflineSimulated: (v: boolean) => void;
  offlineQueue: OfflineAction[];
  syncingOfflineQueue: boolean;
  syncOfflineQueue: () => void;
  wsConnected: boolean;
  onlinePeersCount: number;
  sendWsPacket: (type: string, payload: Record<string, unknown>) => void;
}

const SportProContext = createContext<SportProContextValue | null>(null);

export const SportProProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Theme & Appearance
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('sportpro_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    setCloudLocalItem('sportpro_theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const [lightAppearance, setLightAppearance] = useState<LightAppearanceSettings>({
    surfaceTone: 'crisp',
    cardBorderContrast: 'subtle',
    sidebarContrast: 'light',
  });

  // Institutions & Active Tenant (enriched with AX-01 profiles)
  const [institutions, setInstitutions] = useState<Institution[]>(() =>
    DEFAULT_INSTITUTIONS.map((inst) => {
      const inferred = inferOrgProfileFromInstitution(inst);
      return {
        ...inst,
        orgProfileId: inst.orgProfileId || inferred.id,
        sectorCode: inst.sectorCode || inferred.sectorId,
        orgProfileTitle: inst.orgProfileTitle || inferred.title,
        enabledServices: inst.enabledServices || inferred.defaultDisciplinesOrServices,
        minorGuardianRequired: inst.minorGuardianRequired ?? inferred.minorProtectionDefault !== 'optional',
        clinicalPrivacyEnabled: inst.clinicalPrivacyEnabled ?? inferred.clinicalScope === 'clinical_restricted',
      };
    })
  );
  const [platformOrgProfiles, setPlatformOrgProfiles] = useState<AthlonixOrgProfile[]>(() =>
    ATHLONIX_ORG_PROFILES
  );
  const [platformRoleProfiles, setPlatformRoleProfiles] = useState<Ax02RoleProfile[]>(() =>
    ATHLONIX_ROLE_PROFILES
  );
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [postLoginFeeAlertOpen, setPostLoginFeeAlertOpen] = useState(false);
  const [membershipPlans, setMembershipPlans] = useState<MembershipPlanOption[]>(MEMBERSHIP_PLANS);
  const institutionsRef = useRef<Institution[]>(institutions);
  institutionsRef.current = institutions;
  const interactiveAuthRef = useRef<boolean>(false);
  const registrationIdentityRef = useRef(false);

  const mergeServerInstitutions = useCallback((serverList: InstitutionLookupResult[]) => {
    if (!Array.isArray(serverList) || serverList.length === 0) return;
    setInstitutions((prev) => {
      const byId = new Map<string, Institution>();
      prev.forEach((inst) => byId.set(inst.id, inst));
      serverList.forEach((raw) => {
        const mapped = mapLookupToInstitution(raw);
        const existing = byId.get(mapped.id);
        byId.set(mapped.id, existing ? { ...existing, ...mapped } : mapped);
      });
      return Array.from(byId.values());
    });
  }, []);

  const refreshServerConfig = useCallback(async () => {
    try {
      const [plans, serverInsts] = await Promise.all([
        fetchMembershipPlans().catch(() => null),
        fetchServerInstitutions().catch(() => []),
      ]);
      if (plans && plans.length > 0) {
        setMembershipPlans(plans);
      }
      if (serverInsts.length > 0) {
        mergeServerInstitutions(serverInsts);
      }
    } catch {
      // keep fallback state
    }
  }, [mergeServerInstitutions]);

  useEffect(() => {
    void refreshServerConfig();
  }, [refreshServerConfig]);

  const updateMembershipPlans = useCallback(
    async (plans: Array<{ id: string; priceArs: number; name?: string; description?: string }>) => {
      const updated = await updateAdminMembershipPlans(plans);
      setMembershipPlans(updated);
      window.dispatchEvent(new CustomEvent('sportpro-plans-updated', { detail: updated }));
      return updated;
    },
    []
  );

  const activeInstitution = useMemo(() => {
    if (!user) return institutions[0] ?? EMPTY_INSTITUTION_PLACEHOLDER;
    return institutions.find((i) => i.id === user.activeInstitutionId) ?? institutions[0] ?? EMPTY_INSTITUTION_PLACEHOLDER;
  }, [institutions, user]);

  const [accessEpoch,setAccessEpoch]=useState(0);
  const [accessState,setAccessState]=useState<{key:string; summary:AccessSummary|null; error:boolean}|null>(null);
  useEffect(()=>{
    const refresh=()=>setAccessEpoch(n=>n+1);
    window.addEventListener('sportpro-access-updated',refresh);
    return ()=>window.removeEventListener('sportpro-access-updated',refresh);
  },[]);
  useEffect(()=>{
    if(!user?.uid || !activeInstitution.id){setAccessState(null);return;}
    const key=user.uid+':'+activeInstitution.id; let cancelled=false;
    getAccessSummary(activeInstitution.id).then(summary=>{
      if(!cancelled)setAccessState({key,summary,error:false});
    }).catch(()=>{if(!cancelled)setAccessState({key,summary:null,error:true});});
    return ()=>{cancelled=true;};
  },[user?.uid,activeInstitution.id,accessEpoch]);
  useEffect(()=>{
    if(!user?.uid)return;
    let cancelled=false;
    accessRequest<{memberships:{institutionId:string;status:string}[]}>('memberships').then(({memberships})=>{
      if(cancelled)return;
      setUser(prev=>{
        if(!prev || prev.uid!==user.uid)return prev;
        const active=memberships.filter(m=>m.status==='active'&&!prev.institutionIds.includes(m.institutionId));
        if(!active.length)return prev;
        const linked={...prev.memberships};
        for(const m of active) linked[m.institutionId]={institutionId:m.institutionId,userId:prev.uid,role:'Usuario general',status:'active'};
        return {...prev,memberships:linked,institutionIds:[...prev.institutionIds,...active.map(m=>m.institutionId)]};
      });
    }).catch(()=>{});
    return ()=>{cancelled=true;};
  },[user?.uid,accessEpoch]);

  const activeOrgProfile = useMemo(() => {
    const inferred = inferOrgProfileFromInstitution(activeInstitution);
    return platformOrgProfiles.find((p) => p.id === (activeInstitution.orgProfileId || inferred.id)) ?? inferred;
  }, [activeInstitution, platformOrgProfiles]);

  const activeMembership = useMemo(
    () => (activeInstitution.id ? resolveMembershipForInstitution(user, activeInstitution.id) : null),
    [user, activeInstitution.id]
  );

  useEffect(() => {
    document.documentElement.style.setProperty('--inst-primary', activeInstitution.primaryColor);
    document.documentElement.style.setProperty('--inst-secondary', activeInstitution.secondaryColor);
  }, [activeInstitution]);

  // Smart QR context check (?qr=...)
  const [activeSmartQR, setActiveSmartQR] = useState<SmartQRPayload | null>(() => {
    const params = new URLSearchParams(window.location.search);
    const qrCode = params.get('qr');
    if (!qrCode) return null;
    const isMachine = qrCode.toUpperCase().includes('MAC') || qrCode.toUpperCase().includes('GYM');
    const isPass = qrCode.toUpperCase().includes('PASS') || qrCode.toUpperCase().includes('ACC');
    return {
      code: qrCode,
      type: isMachine ? 'machine' : 'athlete',
      institutionId: '',
      targetId: qrCode,
      title: isMachine
        ? `Equipo Smart Gym (${qrCode})`
        : isPass
        ? `Pase de Acceso QR (${qrCode})`
        : `Credencial QR (${qrCode})`,
      subtitle: 'Escaneo pendiente de validación contra institución activa',
      metadata: {
        Código: qrCode,
        Estado: 'Pendiente de verificación',
      },
    };
  });

  // Google Drive Token state
  const [driveAccessToken, setDriveAccessToken] = useState<string | null>(() => getCachedDriveToken());

  // Navigation & Layout Chrome
  const [activeModuleId, setActiveModuleId] = useState<string>('dashboard');
  const [navHistory, setNavHistory] = useState<{ stack: string[]; index: number }>({
    stack: ['dashboard'],
    index: 0,
  });
  const [recentModuleIds, setRecentModuleIds] = useState<string[]>(['dashboard']);
  const [favoriteModuleIds, setFavoriteModuleIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('sportpro_favorites_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return [];
  });
  const [recentFunctions, setRecentFunctions] = useState<RecentFunctionEntry[]>(() => {
    try {
      const saved = localStorage.getItem('sportpro_recent_functions_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return [];
  });
  const [favoriteFunctionIds, setFavoriteFunctionIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('sportpro_fav_functions_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return [];
  });
  const [leftSidebarCollapsed, setLeftSidebarCollapsed] = useState(false);
  const [rightSidebarExpanded, setRightSidebarExpanded] = useState(false);
  const [wingOpen, setWingOpen] = useState(false);
  const [wingTab, setWingTab] = useState<'areas' | 'tools'>('areas');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [studioMode, setStudioMode] = useState(false);
  const [transitionMode, setTransitionMode] = useState<ScreenTransitionMode>('depth');

  // RBAC & Role Simulator (per-institution membership aware)
  const [simulatedRole, setSimulatedRoleState] = useState<SportProRole | null>(null);
  const [simulatedAx02Code, setSimulatedAx02CodeState] = useState<string | null>(null);
  const realRole: SportProRole =
    user?.role === 'Superadmin'
      ? 'Superadmin'
      : activeMembership?.role ?? user?.role ?? 'Usuario general';
  const canSwitchRole = useMemo(
    () =>
      Boolean(user) &&
      canSwitchRoleProfile({
        baseRole: realRole,
        ax02RoleCode: activeMembership?.ax02RoleCode,
        roleLabel: activeMembership?.roleLabel,
      }),
    [user, realRole, activeMembership?.ax02RoleCode, activeMembership?.roleLabel]
  );
  const effectiveRole: SportProRole =
    canSwitchRole && simulatedRole ? simulatedRole : realRole;
  const effectiveAx02Code: string | undefined = useMemo(() => {
    if (canSwitchRole && simulatedRole) {
      return simulatedAx02Code || undefined;
    }
    return activeMembership?.ax02RoleCode || undefined;
  }, [canSwitchRole, simulatedRole, simulatedAx02Code, activeMembership?.ax02RoleCode]);
  const setSimulatedRole = useCallback(
    (role: SportProRole | null) => {
      if (!canSwitchRole) {
        setSimulatedRoleState(null);
        setSimulatedAx02CodeState(null);
        return;
      }
      setSimulatedRoleState(role);
      setSimulatedAx02CodeState(null);
    },
    [canSwitchRole]
  );
  const setSimulatedAx02Code = useCallback(
    (code: string | null) => {
      if (!canSwitchRole || !code) {
        setSimulatedAx02CodeState(null);
        if (!code) setSimulatedRoleState(null);
        return;
      }
      const profile =
        platformRoleProfiles.find((p) => p.code === code) ?? getAx02RoleProfile(code);
      if (!profile) return;
      setSimulatedRoleState(profile.baseRole);
      setSimulatedAx02CodeState(profile.code);
    },
    [canSwitchRole, platformRoleProfiles]
  );
  useEffect(() => {
    if (!canSwitchRole && (simulatedRole !== null || simulatedAx02Code !== null)) {
      setSimulatedRoleState(null);
      setSimulatedAx02CodeState(null);
    }
  }, [canSwitchRole, simulatedRole, simulatedAx02Code]);
  const canEditContent = useMemo(
    () =>
      Boolean(user) &&
      canUserEditCapability({
        baseRole: effectiveRole,
        ax02RoleCode: effectiveAx02Code,
        roleLabel: simulatedRole ? undefined : activeMembership?.roleLabel,
      }),
    [user, effectiveRole, effectiveAx02Code, simulatedRole, activeMembership?.roleLabel]
  );
  const [roleCustomModules, setRoleCustomModules] = useState<Record<string, string[]>>(() => {
    try {
      const saved = localStorage.getItem('sportpro_role_modules_v1');
      return saved ? (JSON.parse(saved) as Record<string, string[]>) : {};
    } catch {
      return {};
    }
  });
  const [userModuleOverrides, setUserModuleOverrides] = useState<Record<string, string[]>>({});
  const [disabledModuleIds, setDisabledModuleIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('sportpro_disabled_modules_v1');
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [moduleLabelOverrides, setModuleLabelOverrides] = useState<Record<string, string>>(() => {
    try {
      const saved = localStorage.getItem('sportpro_label_overrides_v1');
      return saved ? (JSON.parse(saved) as Record<string, string>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      setCloudLocalItem('sportpro_favorites_v1', JSON.stringify(favoriteModuleIds));
    } catch {
      // Ignore storage error
    }
  }, [favoriteModuleIds]);

  useEffect(() => {
    try {
      setCloudLocalItem('sportpro_role_modules_v1', JSON.stringify(roleCustomModules));
    } catch {
      // Ignore storage error
    }
  }, [roleCustomModules]);

  useEffect(() => {
    try {
      setCloudLocalItem('sportpro_disabled_modules_v1', JSON.stringify(disabledModuleIds));
    } catch {
      // Ignore storage error
    }
  }, [disabledModuleIds]);

  useEffect(() => {
    try {
      setCloudLocalItem('sportpro_label_overrides_v1', JSON.stringify(moduleLabelOverrides));
    } catch {
      // Ignore storage error
    }
  }, [moduleLabelOverrides]);

  // Global Overlays & Drawers
  const [moduleHubOpen, setModuleHubOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [jornada360Open, setJornada360Open] = useState(false);
  const [quickDrawerOpen, setQuickDrawerOpen] = useState(false);
  const [quickAttendanceOpen, setQuickAttendanceOpen] = useState(false);
  const [quickEnrollmentOpen, setQuickEnrollmentOpen] = useState(false);
  const [quickApprovalsOpen, setQuickApprovalsOpen] = useState(false);
  const [pendingRegistrationsCount, setPendingRegistrationsCount] = useState(0);
  const [pendingApprovalAlert, setPendingApprovalAlert] = useState<PendingApprovalAlert | null>(null);
  const prevPendingCountRef = useRef<number>(0);
  const lastNotifiedPendingKeyRef = useRef<string>('');
  const registrationWsHandlerRef = useRef<
    (msg: {
      type: string;
      institutionId?: string;
      registration?: Partial<ServerRegistrationItem>;
    }) => void
  >(() => {});
  const dismissPendingApprovalAlert = useCallback(() => {
    setPendingApprovalAlert(null);
  }, []);
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [calculatorsOpen, setCalculatorsOpen] = useState(false);
  const [signaturePadOpen, setSignaturePadOpen] = useState(false);
  const [lastSignatureDataUrl, setLastSignatureDataUrl] = useState<string | null>(null);
  const [qrScannerOpen, setQrScannerOpen] = useState(false);
  const [transitionsModalOpen, setTransitionsModalOpen] = useState(false);
  const [lightEditorOpen, setLightEditorOpen] = useState(false);
  const [dashboardCustomizerOpen, setDashboardCustomizerOpen] = useState(false);
  const [dashboardWidgets, setDashboardWidgets] = useState<string[]>([
    'kpis',
    'pulso_hoy',
    'rendimiento_chart',
    'salas_estado',
    'finanzas_resumen',
    'plantel_disponibilidad',
    'partidos_radar',
    'comunicacion_rapida',
    'musica_control',
    'agenda_turnos',
    'accesos_rapidos',
  ]);
  const [userPermissionsModalOpen, setUserPermissionsModalOpen] = useState(false);
  const [backupOfflineModalOpen, setBackupOfflineModalOpen] = useState(false);
  const [gymTvModalOpen, setGymTvModalOpen] = useState(false);
  const [notificationsDrawerOpen, setNotificationsDrawerOpen] = useState(false);

  const [doubleConfirmRequest, setDoubleConfirmRequest] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);
  const [moduleHandoff, setModuleHandoff] = useState<ModuleHandoffPayload | null>(null);

  // Operational State (clean empty production initial state)
  const [moduleItems, setModuleItems] = useState<ModuleItem[]>(INITIAL_MODULE_ITEMS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  const [baseNotifications, setBaseNotifications] = useState<AppNotification[]>([]);

  const [baseAlertRules, setBaseAlertRules] = useState<AlertRule[]>([
    {
      id: 'rule_medical',
      title: 'Vencimiento de Apto Médico',
      description: 'Notifica automáticamente al staff médico y administración antes del vencimiento del certificado.',
      category: 'Salud & Médica',
      level: 'warning',
      thresholdLabel: '< 15 días',
      enabled: true,
      moduleId: 'ficha_medica',
    },
    {
      id: 'rule_acwr',
      title: 'Umbral de Sobrecarga GPS (ACWR)',
      description: 'Dispara alerta crítica cuando la relación carga aguda/crónica supera el límite de riesgo lesional.',
      category: 'Rendimiento & GPS',
      level: 'critical',
      thresholdLabel: 'ACWR > 1.35',
      enabled: true,
      moduleId: 'telemetria_gps',
    },
    {
      id: 'rule_fees',
      title: 'Cuotas y Membresías en Mora',
      description: 'Envía aviso preventivo al vencer la fecha límite de cobro mensual en Tesorería.',
      category: 'Tesorería & Cuotas',
      level: 'warning',
      thresholdLabel: '> 3 días mora',
      enabled: true,
      moduleId: 'finanzas',
    },
    {
      id: 'rule_access',
      title: 'Desconexión de Molinete / Smart QR',
      description: 'Alerta técnica ante pérdida de latido en lectores de acceso o lockers.',
      category: 'Infraestructura',
      level: 'critical',
      thresholdLabel: '> 120 seg offline',
      enabled: true,
      moduleId: 'lockers_accesos',
    },
    {
      id: 'rule_match',
      title: 'Cierre de Lista de Buena Fe',
      description: 'Recordatorio operativo previo al inicio oficial de competencia o viaje.',
      category: 'Sistema',
      level: 'info',
      thresholdLabel: '24 h antes',
      enabled: false,
      moduleId: 'partidos',
    },
  ]);

  // Strictly per-user notification state, preferences, overrides & private reminders
  const [userNotifState, setUserNotifState] = useState<UserNotificationStateDoc>(() =>
    createDefaultUserNotificationState('anon', activeInstitution?.id || 'global')
  );
  const [notifClockMs, setNotifClockMs] = useState<number>(() => Date.now());
  const [alertCenterInitialTab, setAlertCenterInitialTab] = useState<
    'inbox' | 'reminders' | 'rules' | 'preferences' | 'history'
  >('inbox');

  useEffect(() => {
    const timer = window.setInterval(() => setNotifClockMs(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  const currentNotifUserId = user?.uid || 'anon';
  const currentNotifInstId = activeInstitution.id;

  useEffect(() => {
    let cancelled = false;
    const localState = loadUserNotificationStateLocal(currentNotifUserId, currentNotifInstId);
    setUserNotifState(localState);

    if (user?.uid) {
      void loadUserNotificationStateFromFirestore(user.uid, currentNotifInstId).then((cloudState) => {
        if (cancelled || !cloudState) return;
        const cloudTs = Date.parse(cloudState.updatedAtISO || '') || 0;
        const localTs = Date.parse(localState.updatedAtISO || '') || 0;
        if (cloudTs >= localTs) {
          setUserNotifState(cloudState);
          saveUserNotificationStateLocal(user.uid, currentNotifInstId, cloudState);
        }
      });
    }
    return () => {
      cancelled = true;
    };
  }, [currentNotifUserId, currentNotifInstId, user?.uid]);

  const commitUserNotifState = useCallback(
    (updater: (prev: UserNotificationStateDoc) => UserNotificationStateDoc) => {
      setUserNotifState((prev) => {
        const nextRaw = updater(prev);
        const next: UserNotificationStateDoc = {
          ...nextRaw,
          userId: currentNotifUserId,
          institutionId: currentNotifInstId,
          updatedAtISO: new Date().toISOString(),
        };
        saveUserNotificationStateLocal(currentNotifUserId, currentNotifInstId, next);
        if (user?.uid) {
          void saveUserNotificationStateToFirestore(user.uid, currentNotifInstId, next);
        }
        return next;
      });
    },
    [currentNotifUserId, currentNotifInstId, user?.uid]
  );

  const notifications = useMemo(
    () =>
      sortEffectiveNotifications(
        resolveEffectiveNotifications(
          baseNotifications,
          userNotifState,
          currentNotifUserId,
          currentNotifInstId,
          notifClockMs
        ),
        userNotifState.prefs.groupByMode
      ),
    [baseNotifications, userNotifState, currentNotifUserId, currentNotifInstId, notifClockMs]
  );

  const alertRules = useMemo(
    () => resolveEffectiveAlertRules(baseAlertRules, userNotifState.ruleOverrides),
    [baseAlertRules, userNotifState.ruleOverrides]
  );

  const userNotifPrefs = userNotifState.prefs;
  const isQuietHoursNow = useMemo(
    () => isQuietHoursActive(userNotifPrefs, new Date(notifClockMs)),
    [userNotifPrefs, notifClockMs]
  );

  const unreadNotificationsCount = useMemo(
    () =>
      computeUserUnreadBadgeCount(
        notifications,
        userNotifPrefs,
        currentNotifInstId,
        user?.displayName
      ),
    [notifications, userNotifPrefs, currentNotifInstId, user?.displayName]
  );

  // Emergency Alerts State
  const [activeEmergencyAlert, setActiveEmergencyAlert] = useState<EmergencyAlert | null>(null);
  const [emergencyHistory, setEmergencyHistory] = useState<EmergencyAlert[]>([]);
  const [sirenMuted, setSirenMuted] = useState(false);
  const [cprMetronomeActive, setCprMetronomeActive] = useState(false);
  const [responderBanner, setResponderBanner] = useState<string | null>(null);

  // Chat & WebRTC Call Overlay
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  const [callOverlay, setCallOverlay] = useState<CallOverlayState>({
    active: false,
    mode: 'video',
    peerName: '',
    channelId: 'general',
    status: 'calling',
    muted: false,
    cameraOff: false,
  });

  // Shared Stopwatch & HIIT Timer
  const [stopwatchRunning, setStopwatchRunning] = useState(false);
  const [stopwatchMs, setStopwatchMs] = useState(0);
  const stopwatchMsRef = useRef(0);
  stopwatchMsRef.current = stopwatchMs;
  const [stopwatchLaps, setStopwatchLaps] = useState<number[]>([]);

  useEffect(() => {
    if (!stopwatchRunning) return;
    const start = Date.now() - stopwatchMsRef.current;
    const id = window.setInterval(() => {
      const next = Date.now() - start;
      stopwatchMsRef.current = next;
      setStopwatchMs(next);
    }, 67);
    return () => window.clearInterval(id);
  }, [stopwatchRunning]);

  const toggleStopwatch = useCallback(() => {
    setStopwatchRunning((r) => {
      if (!r) playBoxingBellStart();
      return !r;
    });
  }, []);
  const resetStopwatch = useCallback(() => {
    setStopwatchRunning(false);
    stopwatchMsRef.current = 0;
    setStopwatchMs(0);
    setStopwatchLaps([]);
  }, []);
  const addStopwatchLap = useCallback(() => {
    setStopwatchLaps((prev) => [stopwatchMsRef.current, ...prev].slice(0, 20));
  }, []);

  const [hiitWorkSec, setHiitWorkSec] = useState(40);
  const [hiitRestSec, setHiitRestSec] = useState(20);
  const [hiitTotalRounds, setHiitTotalRounds] = useState(8);
  const [hiitRunning, setHiitRunning] = useState(false);
  const [hiitPhase, setHiitPhase] = useState<'work' | 'rest'>('work');
  const [hiitSecondsLeft, setHiitSecondsLeft] = useState(40);
  const [hiitRound, setHiitRound] = useState(1);

  useEffect(() => {
    if (!hiitRunning) return;
    const id = window.setInterval(() => {
      if (hiitSecondsLeft > 1) {
        setHiitSecondsLeft(hiitSecondsLeft - 1);
        return;
      }
      if (hiitPhase === 'work') {
        if (hiitRestSec <= 0 && hiitRound >= hiitTotalRounds) {
          playBoxingBellFinish();
          setHiitRunning(false);
          setHiitRound(1);
          setHiitPhase('work');
          setHiitSecondsLeft(hiitWorkSec);
        } else {
          playResponderPing();
          if (hiitRestSec > 0) {
            setHiitPhase('rest');
            setHiitSecondsLeft(hiitRestSec);
          } else {
            setHiitRound((r) => r + 1);
            setHiitPhase('work');
            setHiitSecondsLeft(hiitWorkSec);
          }
        }
      } else if (hiitRound >= hiitTotalRounds) {
        playBoxingBellFinish();
        setHiitRunning(false);
        setHiitRound(1);
        setHiitPhase('work');
        setHiitSecondsLeft(hiitWorkSec);
      } else {
        playBoxingBellStart();
        setHiitRound((r) => r + 1);
        setHiitPhase('work');
        setHiitSecondsLeft(hiitWorkSec);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [hiitRunning, hiitSecondsLeft, hiitPhase, hiitRound, hiitTotalRounds, hiitWorkSec, hiitRestSec]);

  const setHiitConfig = useCallback((work: number, rest: number, rounds: number) => {
    setHiitRunning(false);
    setHiitWorkSec(work);
    setHiitRestSec(rest);
    setHiitTotalRounds(rounds);
    setHiitPhase('work');
    setHiitRound(1);
    setHiitSecondsLeft(work);
  }, []);

  const toggleHiit = useCallback(() => {
    setHiitRunning((r) => {
      if (!r) playBoxingBellStart();
      return !r;
    });
  }, []);
  const resetHiit = useCallback(() => {
    setHiitRunning(false);
    setHiitPhase('work');
    setHiitRound(1);
    setHiitSecondsLeft(hiitWorkSec);
  }, [hiitWorkSec]);

  // Quick Notes, AI Quota, Music, Offline Queue
  const [quickNotes, setQuickNotes] = useState<QuickNote[]>(() => {
    try {
      const saved = localStorage.getItem('sportpro_quick_notes_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return [];
  });
  useEffect(() => {
    try {
      setCloudLocalItem('sportpro_quick_notes_v1', JSON.stringify(quickNotes));
    } catch {
      // Ignore storage error
    }
  }, [quickNotes]);
  const addQuickNote = useCallback((text: string, mediaAttachments?: MediaAttachment[]) => {
    const hasMedia = Boolean(mediaAttachments && mediaAttachments.length > 0);
    if (!text.trim() && !hasMedia) return '';
    const id = `qn_${Date.now()}`;
    if (hasMedia && mediaAttachments) {
      saveEntityMedia(id, mediaAttachments);
    }
    setQuickNotes((prev) => [
      {
        id,
        text: text.trim() || `Nota multimedia (${mediaAttachments?.length ?? 0})`,
        createdAt: new Date().toTimeString().slice(0, 5),
      },
      ...prev,
    ]);
    return id;
  }, []);
  const deleteQuickNote = useCallback((id: string) => {
    setQuickNotes((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const [aiRemainingQuota, setAiRemainingQuota] = useState(999);
  const [aiDailyLimit, setAiDailyLimit] = useState(999);
  const setAiQuotaState = useCallback((remaining: number, limitVal: number) => {
    setAiRemainingQuota(remaining);
    setAiDailyLimit(limitVal);
  }, []);

  const [playlist, setPlaylist] = useState<MusicTrack[]>(() => {
    try {
      const saved = localStorage.getItem('sportpro_playlist_v2');
      if (saved) {
        const parsed = JSON.parse(saved) as MusicTrack[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return DEFAULT_PLAYLIST;
  });
  const [currentTrack, setCurrentTrack] = useState<MusicTrack>(() => playlist[0] ?? EMPTY_MUSIC_TRACK);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [musicVolume, setMusicVolumeState] = useState(80);
  const [musicMuted, setMusicMuted] = useState(false);
  const [musicShuffle, setMusicShuffle] = useState(false);
  const [musicRepeat, setMusicRepeat] = useState<'off' | 'all' | 'one'>('all');
  const [musicPlaybackRate, setMusicPlaybackRateState] = useState(1);
  const [musicProgressSec, setMusicProgressSec] = useState(0);
  const [musicDurationSec, setMusicDurationSec] = useState(0);
  const [musicSeekRequest, setMusicSeekRequest] = useState<{ seconds: number; nonce: number } | null>(null);

  useEffect(() => {
    try {
      setCloudLocalItem('sportpro_playlist_v2', JSON.stringify(playlist));
    } catch {
      // Ignore storage quota errors
    }
  }, [playlist]);

  const toggleMusicPlay = useCallback(() => setMusicPlaying((p) => !p), []);
  const setMusicPlayingState = useCallback((playing: boolean) => setMusicPlaying(playing), []);

  const selectTrack = useCallback(
    (trackId: string) => {
      const found = playlist.find((t) => t.id === trackId);
      if (found) {
        setCurrentTrack(found);
        setMusicProgressSec(0);
        setMusicDurationSec(found.durationSec || 215);
        setMusicPlaying(true);
      }
    },
    [playlist]
  );

  const playExternalTrack = useCallback(
    (track: Omit<MusicTrack, 'id'> & { id?: string }, addToQueue = true) => {
      const existing = track.youtubeId
        ? playlist.find((t) => t.youtubeId === track.youtubeId)
        : undefined;
      if (existing) {
        setCurrentTrack(existing);
        setMusicProgressSec(0);
        setMusicDurationSec(existing.durationSec || 215);
        setMusicPlaying(true);
        return;
      }
      const created: MusicTrack = {
        ...track,
        id: track.id ?? `trk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      };
      if (addToQueue) {
        setPlaylist((prev) => [created, ...prev]);
      }
      setCurrentTrack(created);
      setMusicProgressSec(0);
      setMusicDurationSec(created.durationSec || 215);
      setMusicPlaying(true);
    },
    [playlist]
  );

  const nextTrack = useCallback(() => {
    if (playlist.length === 0) return;
    if (musicRepeat === 'one') {
      setMusicProgressSec(0);
      setMusicSeekRequest({ seconds: 0, nonce: Date.now() });
      setMusicPlaying(true);
      return;
    }
    const idx = playlist.findIndex((t) => t.id === currentTrack.id);
    let nextIdx = 0;
    if (musicShuffle && playlist.length > 1) {
      do {
        nextIdx = Math.floor(Math.random() * playlist.length);
      } while (nextIdx === idx);
    } else if (idx >= 0 && idx < playlist.length - 1) {
      nextIdx = idx + 1;
    } else if (musicRepeat === 'off' && idx === playlist.length - 1) {
      setMusicPlaying(false);
      return;
    }
    const target = playlist[nextIdx] ?? playlist[0];
    setCurrentTrack(target);
    setMusicProgressSec(0);
    setMusicDurationSec(target.durationSec || 215);
    setMusicPlaying(true);
  }, [playlist, currentTrack.id, musicShuffle, musicRepeat]);

  const prevTrack = useCallback(() => {
    if (playlist.length === 0) return;
    if (musicProgressSec > 5) {
      setMusicProgressSec(0);
      setMusicSeekRequest({ seconds: 0, nonce: Date.now() });
      return;
    }
    const idx = playlist.findIndex((t) => t.id === currentTrack.id);
    const prevIdx = idx <= 0 ? playlist.length - 1 : idx - 1;
    const target = playlist[prevIdx] ?? playlist[0];
    setCurrentTrack(target);
    setMusicProgressSec(0);
    setMusicDurationSec(target.durationSec || 215);
    setMusicPlaying(true);
  }, [playlist, currentTrack.id, musicProgressSec]);

  const seekMusicTo = useCallback(
    (seconds: number) => {
      const maxSec = musicDurationSec > 0 ? musicDurationSec : 3600;
      const clamped = Math.max(0, Math.min(maxSec, Math.floor(seconds)));
      setMusicProgressSec(clamped);
      setMusicSeekRequest({ seconds: clamped, nonce: Date.now() });
    },
    [musicDurationSec]
  );

  const seekMusicBy = useCallback(
    (deltaSec: number) => {
      const target = musicProgressSec + deltaSec;
      seekMusicTo(target);
    },
    [musicProgressSec, seekMusicTo]
  );

  const setMusicVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(vol)));
    setMusicVolumeState(clamped);
    if (clamped > 0) setMusicMuted(false);
  }, []);

  const adjustMusicVolume = useCallback((delta: number) => {
    setMusicVolumeState((prev) => {
      const next = Math.max(0, Math.min(100, prev + delta));
      if (next > 0) setMusicMuted(false);
      return next;
    });
  }, []);

  const toggleMusicMute = useCallback(() => setMusicMuted((m) => !m), []);
  const toggleMusicShuffle = useCallback(() => setMusicShuffle((s) => !s), []);
  const cycleMusicRepeat = useCallback(
    () =>
      setMusicRepeat((r) => (r === 'all' ? 'one' : r === 'one' ? 'off' : 'all')),
    []
  );
  const setMusicPlaybackRate = useCallback((rate: number) => setMusicPlaybackRateState(rate), []);

  const setMusicTimeSnapshot = useCallback((currentSec: number, durationSec: number) => {
    setMusicProgressSec(currentSec);
    if (durationSec > 0) setMusicDurationSec(durationSec);
  }, []);

  const addPlaylistTrack = useCallback((title: string, youtubeUrl: string) => {
    const raw = youtubeUrl.trim();
    const match =
      raw.match(/(?:v=|youtu\.be\/|shorts\/|live\/|embed\/)([a-zA-Z0-9_-]{11})/) ||
      raw.match(/^([a-zA-Z0-9_-]{11})$/);
    const videoId = match?.[1];
    const newTrack: MusicTrack = {
      id: `trk_${Date.now()}`,
      title: title.trim() || (videoId ? `Sesión YouTube (${videoId})` : 'Sesión YouTube'),
      artist: 'YouTube Institucional',
      bpm: 128,
      durationSec: 240,
      youtubeId: videoId,
      thumbnailUrl: videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : undefined,
      category: 'Agregado manual',
    };
    setPlaylist((prev) => [newTrack, ...prev]);
    setCurrentTrack(newTrack);
    setMusicProgressSec(0);
    setMusicDurationSec(newTrack.durationSec);
    setMusicPlaying(true);
  }, []);

  const removePlaylistTrack = useCallback(
    (trackId: string) => {
      setPlaylist((prev) => {
        const filtered = prev.filter((t) => t.id !== trackId);
        if (filtered.length === 0) {
          setCurrentTrack(EMPTY_MUSIC_TRACK);
          setMusicProgressSec(0);
          setMusicDurationSec(0);
          setMusicPlaying(false);
          return [];
        }
        if (currentTrack.id === trackId) {
          setCurrentTrack(filtered[0]);
          setMusicProgressSec(0);
          setMusicDurationSec(filtered[0].durationSec || 215);
        }
        return filtered;
      });
    },
    [currentTrack.id]
  );

  const movePlaylistTrack = useCallback((trackId: string, direction: 'up' | 'down') => {
    setPlaylist((prev) => {
      const idx = prev.findIndex((t) => t.id === trackId);
      if (idx < 0) return prev;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, item);
      return copy;
    });
  }, []);

  const playNextInQueue = useCallback(
    (track: Omit<MusicTrack, 'id'> & { id?: string }) => {
      const created: MusicTrack = {
        ...track,
        id: track.id ?? `trk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      };
      setPlaylist((prev) => {
        const filtered = track.youtubeId
          ? prev.filter((t) => t.youtubeId !== track.youtubeId || t.id === currentTrack.id)
          : prev;
        const curIdx = filtered.findIndex((t) => t.id === currentTrack.id);
        const insertAt = curIdx >= 0 ? curIdx + 1 : 0;
        const copy = [...filtered];
        copy.splice(insertAt, 0, created);
        return copy;
      });
    },
    [currentTrack.id]
  );

  const appendTrackToQueue = useCallback(
    (track: Omit<MusicTrack, 'id'> & { id?: string }) => {
      const created: MusicTrack = {
        ...track,
        id: track.id ?? `trk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      };
      setPlaylist((prev) => {
        if (track.youtubeId && prev.some((t) => t.youtubeId === track.youtubeId)) {
          return prev;
        }
        return [...prev, created];
      });
    },
    []
  );

  const clearPlaylistQueue = useCallback(() => {
    setPlaylist([]);
    setCurrentTrack(EMPTY_MUSIC_TRACK);
    setMusicProgressSec(0);
    setMusicDurationSec(0);
    setMusicPlaying(false);
  }, []);

  const replacePlaylist = useCallback((tracks: MusicTrack[], startPlaying = true) => {
    if (tracks.length === 0) {
      setPlaylist([]);
      setCurrentTrack(EMPTY_MUSIC_TRACK);
      setMusicProgressSec(0);
      setMusicDurationSec(0);
      setMusicPlaying(false);
      return;
    }
    setPlaylist(tracks);
    setCurrentTrack(tracks[0]);
    setMusicProgressSec(0);
    setMusicDurationSec(tracks[0].durationSec || 215);
    setMusicPlaying(startPlaying);
  }, []);

  const [favoriteTracks, setFavoriteTracks] = useState<MusicTrack[]>(() => {
    try {
      const raw = localStorage.getItem('sportpro_favorite_tracks_v1');
      return raw ? (JSON.parse(raw) as MusicTrack[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      setCloudLocalItem('sportpro_favorite_tracks_v1', JSON.stringify(favoriteTracks));
    } catch {
      // Ignore storage error
    }
  }, [favoriteTracks]);

  const isTrackFavorite = useCallback(
    (track: MusicTrack) =>
      favoriteTracks.some((f) =>
        track.youtubeId ? f.youtubeId === track.youtubeId : f.id === track.id
      ),
    [favoriteTracks]
  );

  const toggleFavoriteTrack = useCallback((track: MusicTrack) => {
    setFavoriteTracks((prev) => {
      const exists = prev.some((f) =>
        track.youtubeId ? f.youtubeId === track.youtubeId : f.id === track.id
      );
      if (exists) {
        return prev.filter((f) =>
          track.youtubeId ? f.youtubeId !== track.youtubeId : f.id !== track.id
        );
      }
      return [track, ...prev];
    });
  }, []);

  const [musicSleepRemainingSec, setMusicSleepRemainingSec] = useState<number | null>(null);
  const setMusicSleepTimer = useCallback((minutes: number | null) => {
    if (minutes === null || minutes <= 0) {
      setMusicSleepRemainingSec(null);
      return;
    }
    setMusicSleepRemainingSec(Math.round(minutes * 60));
  }, []);

  useEffect(() => {
    if (musicSleepRemainingSec === null) return;
    const timer = window.setInterval(() => {
      setMusicSleepRemainingSec((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          setMusicPlaying(false);
          return null;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [musicSleepRemainingSec]);

  const [musicDucking, setMusicDucking] = useState(false);
  const preDuckVolumeRef = useRef<number>(80);
  const toggleMusicDucking = useCallback(() => {
    setMusicDucking((prev) => {
      if (!prev) {
        preDuckVolumeRef.current = musicVolume;
        setMusicVolumeState(20);
        setMusicMuted(false);
        return true;
      }
      setMusicVolumeState(preDuckVolumeRef.current || 80);
      return false;
    });
  }, [musicVolume]);

  const [musicPipMinimized, setMusicPipMinimized] = useState(false);

  const [offlineSimulated, setOfflineSimulated] = useState(false);
  const [offlineQueue, setOfflineQueue] = useState<OfflineAction[]>([]);
  const offlineQueueRef = useRef(offlineQueue);
  offlineQueueRef.current = offlineQueue;
  const [syncingOfflineQueue, setSyncingOfflineQueue] = useState(false);
  const syncingOfflineQueueRef = useRef(false);

  // WebSocket Real-Time Client
  const wsRef = useRef<WebSocket | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [onlinePeersCount, setOnlinePeersCount] = useState(1);

  const sendWsPacket = useCallback((type: string, payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN && activeInstitution.id) {
      ws.send(
        JSON.stringify({
          type,
          institutionId: activeInstitution.id,
          userId: user?.uid ?? 'anon',
          displayName: user?.displayName ?? 'Usuario',
          payload,
        })
      );
    }
  }, [activeInstitution.id, user]);

  useEffect(() => {
    if (!user || !activeInstitution.id) return;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setWsConnected(true);
      ws.send(
        JSON.stringify({
          type: 'join',
          institutionId: activeInstitution.id,
          userId: user.uid,
          displayName: user.displayName,
          role: effectiveRole,
          avatarUrl: user.avatarUrl,
        })
      );
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data) as {
          type: string;
          institutionId?: string;
          onlineCount?: number;
          senderId?: string;
          senderName?: string;
          plans?: MembershipPlanOption[];
          config?: Record<string, unknown>;
          institution?: InstitutionLookupResult;
          record?: ServerAttendanceRecord;
          payload?: Record<string, unknown>;
        };
        window.dispatchEvent(new CustomEvent('sportpro-ws-packet', { detail: msg }));
        if (msg.type === 'presence:update' && typeof msg.onlineCount === 'number') {
          setOnlinePeersCount(msg.onlineCount);
        } else if (msg.type === 'emergency:trigger' && msg.payload?.alert) {
          const alert = msg.payload.alert as EmergencyAlert;
          setActiveEmergencyAlert(alert);
          setEmergencyHistory((prev) => [alert, ...prev.filter((a) => a.id !== alert.id)]);
          if (!sirenMuted) startEmergencySiren();
          if (alert.type === 'Paro cardíaco / RCP') {
            setCprMetronomeActive(true);
            startCprMetronome(110);
          }
        } else if (msg.type === 'emergency:respond' && msg.payload?.alert) {
          const updated = msg.payload.alert as EmergencyAlert;
          setEmergencyHistory((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
          if (updated.status === 'resolved') {
            setActiveEmergencyAlert(null);
            stopEmergencySiren();
            stopCprMetronome();
            setCprMetronomeActive(false);
          } else {
            setActiveEmergencyAlert(updated);
            playResponderPing();
            if (updated.lastResponderName) {
              setResponderBanner(
                `${updated.lastResponderName} respondió (${updated.status === 'en_route' ? `En camino · ETA ${updated.etaMinutes ?? 2} min` : updated.status})${updated.responderNote ? ` — "${updated.responderNote}"` : ''}`
              );
              window.setTimeout(() => setResponderBanner(null), 8000);
            }
          }
        } else if (msg.type === 'chat:send' && msg.payload?.message) {
          const incomingMsg = msg.payload.message as ChatMessage;
          setChatMessages((prev) => (prev.some((m) => m.id === incomingMsg.id) ? prev : [...prev, incomingMsg]));
        } else if (msg.type === 'chat:message_update' && msg.payload?.message) {
          const updatedMsg = msg.payload.message as ChatMessage;
          setChatMessages((prev) => prev.map((m) => (m.id === updatedMsg.id ? updatedMsg : m)));
        } else if (msg.type === 'system:master_purge') {
          window.dispatchEvent(new CustomEvent('sportpro-factory-reset'));
        } else if (msg.type === 'membership_plans:updated' && Array.isArray(msg.plans)) {
          setMembershipPlans(msg.plans);
          window.dispatchEvent(new CustomEvent('sportpro-plans-updated', { detail: msg.plans }));
        } else if (msg.type === 'splash_config:updated' && msg.config && typeof msg.config === 'object') {
          window.dispatchEvent(new CustomEvent('sportpro-splash-updated', { detail: msg.config }));
        } else if ((msg.type === 'institution:created' || msg.type === 'institution:updated') && msg.institution) {
          mergeServerInstitutions([msg.institution]);
          window.dispatchEvent(new CustomEvent('sportpro-institutions-updated', { detail: msg.institution }));
        } else if (msg.type === 'registration:created' || msg.type === 'registration:reviewed') {
          registrationWsHandlerRef.current(
            msg as {
              type: string;
              institutionId?: string;
              registration?: Partial<ServerRegistrationItem>;
            }
          );
          window.dispatchEvent(new CustomEvent('sportpro-registrations-updated', { detail: msg }));
          if (msg.type === 'registration:reviewed') {
            void refreshServerConfig();
          }
        } else if (
          msg.type === 'attendance:recorded' &&
          msg.record &&
          msg.institutionId === activeInstitution.id
        ) {
          const rec = msg.record;
          recordQuickAttendanceLocal({
            institutionId: rec.institutionId,
            fullName: rec.fullName,
            code: rec.officialId,
            dni: rec.dni,
            sportName: rec.discipline,
            categoryName: rec.categoryName || rec.discipline,
            positionOrRole: rec.role,
            feeStatus: 'Al día',
            mark: rec.mark,
            note: rec.notes,
            actorName: rec.professorName || 'QR TV Sala',
            method: rec.method,
            professorName: rec.professorName,
            turnSlot: rec.turnSlot,
            dateISO: rec.dateISO,
            checkInTime: rec.checkInTime,
          });
          window.dispatchEvent(
            new CustomEvent('sportpro-tv-attendance-updated', {
              detail: { institutionId: rec.institutionId, record: rec },
            })
          );
          if (rec.userId !== user?.uid) {
            const notif: AppNotification = {
              id: `att_ws_${rec.id}`,
              institutionId: rec.institutionId,
              title: `Asistencia QR · ${rec.fullName}`,
              body: `${rec.discipline}${rec.professorName ? ` · Prof. ${rec.professorName}` : ''} · ${rec.checkInTime}`,
              level: 'info',
              read: false,
              category: 'Asistencia',
              moduleId: 'asistencia',
              source: 'Monitor QR Live',
              targetRole: rec.professorName || effectiveRole,
              createdAt: new Date().toISOString(),
            };
            setBaseNotifications((prev) =>
              prev.some((n) => n.id === notif.id) ? prev : [notif, ...prev].slice(0, 40)
            );
          }
        }
      } catch {
        // Ignore malformed
      }
    };

    ws.onclose = () => {
      setWsConnected(false);
    };

    return () => {
      ws.close();
    };
  }, [user?.uid, activeInstitution.id, effectiveRole]);

  // Firebase Auth Subscription + Multi-Institution Membership & Catalog Hydration
  useEffect(() => {
    const unsub = subscribeAuthState(async (fbUser) => {
      if (registrationIdentityRef.current) return;
      if (fbUser) {
        const isSuperAdminEmail = [
          'enzojoseveron@gmail.com',
          'lic.enzojveron@gmail.com',
          'lic.prof.enzoveron@gmail.com',
          'licen.enzojoseveron@gmail.com',
        ].includes((fbUser.email || '').toLowerCase());
        let baseRole: SportProRole = isSuperAdminEmail ? 'Superadmin' : 'Administrador';
        let activeInstId = '';
        let membershipsMap: Record<string, InstitutionMembershipRecord> = {};
        let userDocExists = false;
        let resolvedInstitutionIds: string[] = [];

        if (fbUser.emailVerified) {
          try {
            const [userSnap, loadedMemberships, profilesSnap, roleOverridesMap] = await Promise.all([
              getDoc(doc(db, 'users', fbUser.uid)),
              loadUserMembershipsFromFirestore(fbUser.uid),
              getDocs(collection(db, 'platform_org_profiles')),
              loadPlatformRoleProfileOverrides(),
            ]);
            membershipsMap = loadedMemberships;
            userDocExists = userSnap.exists();
            if (userDocExists) {
              const uData = userSnap.data();
              if (!isSuperAdminEmail && uData?.role) {
                baseRole = uData.role as SportProRole;
              }
              if (uData?.activeInstitutionId) {
                activeInstId = String(uData.activeInstitutionId);
              }
            }
            if (!profilesSnap.empty) {
              const overrideMap = new Map<string, { title?: string; active?: boolean; notes?: string }>();
              profilesSnap.forEach((d) => {
                const p = d.data();
                overrideMap.set(d.id, {
                  title: p.title ? String(p.title) : undefined,
                  active: typeof p.active === 'boolean' ? p.active : undefined,
                  notes: p.notes ? String(p.notes) : undefined,
                });
              });
              setPlatformOrgProfiles((prev) =>
                prev.map((item) => {
                  const ov = overrideMap.get(item.id);
                  if (!ov) return item;
                  return {
                    ...item,
                    title: ov.title || item.title,
                    active: ov.active ?? item.active,
                    notes: ov.notes ?? item.notes,
                  };
                })
              );
            }
            if (Object.keys(roleOverridesMap).length > 0) {
              setPlatformRoleProfiles((prev) =>
                prev.map((item) => {
                  const ov = roleOverridesMap[item.code];
                  if (!ov) return item;
                  return {
                    ...item,
                    title: ov.title || item.title,
                    active: ov.active ?? item.active,
                    notes: ov.notes ?? item.notes,
                  };
                })
              );
            }

            // Bounded institution reads complying with firestore.rules list restrictions
            const remoteDocs: Array<{ id: string; data: Record<string, unknown> }> = [];
            const seenDocIds = new Set<string>();
            if (isSuperAdminEmail) {
              const allInstSnap = await getDocs(query(collection(db, 'institutions'), limit(40)));
              allInstSnap.forEach((d) => {
                seenDocIds.add(d.id);
                remoteDocs.push({ id: d.id, data: d.data() });
              });
            } else {
              const ownedSnap = await getDocs(
                query(collection(db, 'institutions'), where('ownerId', '==', fbUser.uid), limit(25))
              );
              ownedSnap.forEach((d) => {
                seenDocIds.add(d.id);
                remoteDocs.push({ id: d.id, data: d.data() });
              });
              const membershipInstIds = Object.keys(loadedMemberships).filter((id) => !seenDocIds.has(id));
              if (membershipInstIds.length > 0) {
                const memSnaps = await Promise.allSettled(
                  membershipInstIds.slice(0, 20).map((id) => getDoc(doc(db, 'institutions', id)))
                );
                memSnaps.forEach((res) => {
                  if (res.status === 'fulfilled' && res.value.exists()) {
                    const snap = res.value;
                    if (!seenDocIds.has(snap.id)) {
                      seenDocIds.add(snap.id);
                      remoteDocs.push({ id: snap.id, data: snap.data() });
                    }
                  }
                });
              }
            }

            const branchMap = new Map<string, InstitutionBranch[]>();
            if (remoteDocs.length > 0) {
              const branchLookups = await Promise.allSettled(
                remoteDocs.slice(0, 12).map(async (entry) => ({
                  id: entry.id,
                  branches: await loadInstitutionBranchesFromFirestore(entry.id),
                }))
              );
              branchLookups.forEach((res) => {
                if (res.status === 'fulfilled' && res.value.branches.length > 0) {
                  branchMap.set(res.value.id, res.value.branches);
                }
              });
            }

            const remoteInsts: Institution[] = remoteDocs.map(({ id, data: raw }) => {
              const inferred = inferOrgProfileFromInstitution({
                id,
                name: raw.name ? String(raw.name) : undefined,
                rubro: raw.rubro ? String(raw.rubro) : undefined,
                orgProfileId: raw.orgProfileId ? String(raw.orgProfileId) : undefined,
                plan: raw.plan ? (String(raw.plan) as Institution['plan']) : undefined,
              });
              return {
                id,
                name: String(raw.name || id),
                code: String(raw.code || id.toUpperCase()),
                rubro: String(raw.rubro || inferred.sectorName),
                orgProfileId: raw.orgProfileId ? String(raw.orgProfileId) : inferred.id,
                sectorCode: raw.sectorCode ? String(raw.sectorCode) : inferred.sectorId,
                orgProfileTitle: raw.orgProfileTitle ? String(raw.orgProfileTitle) : inferred.title,
                branches: branchMap.get(id),
                primaryColor: String(raw.primaryColor || '#C83246'),
                secondaryColor: String(raw.secondaryColor || '#3B7DDD'),
                crestInitials: String(raw.crestInitials || 'AX'),
                plan: (raw.plan || inferred.planSuggested) as Institution['plan'],
                feeStatus: (raw.feeStatus || 'Vigente') as Institution['feeStatus'],
                currency: String(raw.currency || 'ARS$'),
                ownerId: String(raw.ownerId || fbUser.uid),
                minorGuardianRequired:
                  typeof raw.minorGuardianRequired === 'boolean'
                    ? raw.minorGuardianRequired
                    : inferred.minorProtectionDefault !== 'optional',
                clinicalPrivacyEnabled:
                  typeof raw.clinicalPrivacyEnabled === 'boolean'
                    ? raw.clinicalPrivacyEnabled
                    : inferred.clinicalScope === 'clinical_restricted',
                enabledServices: Array.isArray(raw.enabledServices)
                  ? raw.enabledServices.map(String)
                  : inferred.defaultDisciplinesOrServices,
              };
            });
            setInstitutions(remoteInsts);
            resolvedInstitutionIds = Array.from(
              new Set([...Object.keys(membershipsMap), ...remoteInsts.map((i) => i.id)])
            );
            if (!activeInstId || !resolvedInstitutionIds.includes(activeInstId)) {
              activeInstId = remoteInsts[0]?.id || Object.keys(loadedMemberships)[0] || '';
            }
          } catch {
            // Non-blocking fallback when offline or without membership docs yet
          }
        }

        // Check server registration approval gate before granting workspace access
        let approvedReg: ServerRegistrationItem | null = null;
        if (!isSuperAdminEmail && fbUser.email) {
          try {
            const idToken = await fbUser.getIdToken().catch(() => '');
            const checkResp = await fetch('/api/auth/check-approval', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
              },
              body: JSON.stringify({ email: fbUser.email }),
            });
            const checkData = (await checkResp.json().catch(() => ({}))) as {
              status?: string;
              token?: string;
              registration?: ServerRegistrationItem;
            };
            if (!checkResp.ok || checkData.status !== 'Aprobado') {
              await signOutFirebase().catch(() => undefined);
              setUser(null);
              setAuthLoading(false);
              return;
            }
            if (checkResp.ok && checkData.status === 'Aprobado' && checkData.registration) {
              approvedReg = checkData.registration;
              if (checkData.token) setCachedMemberToken(checkData.token);
            }
          } catch {
            await signOutFirebase().catch(() => undefined);
            setUser(null);
            setAuthLoading(false);
            return;
          }
        }

        const activeMemRole = activeInstId ? membershipsMap[activeInstId]?.role : undefined;
        const resolvedRole: SportProRole = isSuperAdminEmail
          ? 'Superadmin'
          : approvedReg?.role || activeMemRole || baseRole;

        const profile: UserProfile = {
          uid: fbUser.uid,
          officialId:
            approvedReg?.officialId ||
            (isSuperAdminEmail ? 'USR-0001' : `USR-${fbUser.uid.slice(0, 4).toUpperCase()}`),
          displayName:
            approvedReg?.fullName ||
            fbUser.displayName ||
            fbUser.email?.split('@')[0] ||
            'Usuario SportPro',
          email: fbUser.email || '',
          dni: approvedReg?.dni,
          phone: approvedReg?.phone,
          role: resolvedRole,
          activeInstitutionId: approvedReg?.institutionId || activeInstId,
          institutionIds: resolvedInstitutionIds,
          memberships: membershipsMap,
          feeStatus: isSuperAdminEmail ? 'Vitalicia' : 'Vigente',
          avatarUrl: fbUser.photoURL ?? undefined,
          authMode: getCachedDriveToken() ? 'google' : 'firebase',
          ...(approvedReg
            ? {
                assignedDiscipline: approvedReg.disciplines?.[0],
                assignedProfessorId: approvedReg.assignedProfessorId,
                assignedProfessorName: approvedReg.assignedProfessorName,
                membershipPlanId: approvedReg.membershipPlanId,
                membershipPlanName: approvedReg.membershipPlanName,
                membershipDurationUnit: approvedReg.membershipDurationUnit,
                membershipDurationValue: approvedReg.membershipDurationValue,
                membershipDurationLabel: approvedReg.membershipDurationLabel,
                membershipApprovedAtISO: approvedReg.approvedAtISO || undefined,
                membershipExpiresAtISO: approvedReg.membershipExpiresAtISO || undefined,
                membershipStatus: approvedReg.status,
                receiptUrl: approvedReg.receiptUrl,
                receiptName: approvedReg.receiptName,
              }
            : {}),
        };
        setUser(profile);
        setDriveAccessToken(getCachedDriveToken());
        if (interactiveAuthRef.current) {
          setPostLoginFeeAlertOpen(true);
          interactiveAuthRef.current = false;
        }

        // Sync profile to Firestore when email_verified is true
        if (fbUser.emailVerified) {
          try {
            const userRef = doc(db, 'users', fbUser.uid);
            if (userDocExists) {
              await updateDoc(userRef, {
                displayName: profile.displayName,
                activeInstitutionId: profile.activeInstitutionId,
                feeStatus: profile.feeStatus,
                updatedAt: serverTimestamp(),
              });
            } else {
              await setDoc(userRef, {
                uid: fbUser.uid,
                officialId: profile.officialId,
                displayName: profile.displayName,
                email: profile.email,
                role: resolvedRole === 'Superadmin' ? 'Administrador' : resolvedRole,
                activeInstitutionId: profile.activeInstitutionId,
                feeStatus: profile.feeStatus,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
          } catch {
            // Non-blocking initial sync
          }
        }
      } else {
        // Restore persistent or active-browser non-Firebase session (Superadmin, Registered Member, or USR- credential)
        let restored = false;
        try {
          const sessResp = await fetch('/api/auth/session', {
            method: 'GET',
            credentials: 'include',
            cache: 'no-store',
          });
          if (sessResp.ok) {
            const sessData = (await sessResp.json().catch(() => ({}))) as {
              kind?: 'superadmin' | 'member';
              token?: string;
              user?: {
                uid?: string;
                officialId?: string;
                displayName?: string;
                role?: SportProRole;
                feeStatus?: UserProfile['feeStatus'];
              };
              registration?: ServerRegistrationItem;
            };
            const serverInsts = await fetchServerInstitutions().catch(() => []);
            const currentInsts = [...institutionsRef.current];
            const byId = new Map<string, Institution>();
            currentInsts.forEach((inst) => byId.set(inst.id, inst));
            serverInsts.forEach((raw) => {
              const mapped = mapLookupToInstitution(raw);
              const existing = byId.get(mapped.id);
              byId.set(mapped.id, existing ? { ...existing, ...mapped } : mapped);
            });
            const mergedInsts = Array.from(byId.values());
            if (mergedInsts.length > 0) {
              setInstitutions(mergedInsts);
            }

            if (sessData.kind === 'superadmin' && sessData.token) {
              clearCachedMemberToken();
              setCachedSuperadminToken(sessData.token);
              const defaultInstId = mergedInsts[0]?.id || '';
              setUser({
                uid: sessData.user?.uid || 'superadmin_enzo',
                officialId: sessData.user?.officialId || 'USR-0001',
                displayName: sessData.user?.displayName || 'Enzo',
                email: '',
                role: 'Superadmin',
                activeInstitutionId: defaultInstId,
                institutionIds: mergedInsts.map((i) => i.id),
                feeStatus: sessData.user?.feeStatus || 'Vitalicia',
                authMode: 'official_id',
              });
              restored = true;
            } else if (sessData.kind === 'member' && sessData.token && sessData.registration) {
              const reg = sessData.registration;
              clearCachedSuperadminToken();
              setCachedMemberToken(sessData.token);
              let nextInstitutions = mergedInsts;
              if (
                reg.institutionMode === 'create' &&
                reg.newInstitution &&
                !nextInstitutions.some((i) => i.id === reg.institutionId)
              ) {
                const rawInst = reg.newInstitution as Partial<Institution>;
                const newInstName = String(rawInst.name || reg.institutionName || 'Institución Nueva');
                const createdInst: Institution = {
                  id: reg.institutionId,
                  name: newInstName,
                  code: String(rawInst.code || 'AX-NEW'),
                  rubro: String(rawInst.rubro || 'Institución Deportiva'),
                  orgProfileId: rawInst.orgProfileId ? String(rawInst.orgProfileId) : undefined,
                  sectorCode: rawInst.sectorCode ? String(rawInst.sectorCode) : undefined,
                  orgProfileTitle: rawInst.orgProfileTitle ? String(rawInst.orgProfileTitle) : undefined,
                  branches: Array.isArray(rawInst.branches)
                    ? (rawInst.branches as InstitutionBranch[])
                    : undefined,
                  enabledServices: Array.isArray(rawInst.enabledServices)
                    ? rawInst.enabledServices.map(String)
                    : undefined,
                  minorGuardianRequired:
                    typeof rawInst.minorGuardianRequired === 'boolean'
                      ? rawInst.minorGuardianRequired
                      : undefined,
                  clinicalPrivacyEnabled:
                    typeof rawInst.clinicalPrivacyEnabled === 'boolean'
                      ? rawInst.clinicalPrivacyEnabled
                      : undefined,
                  primaryColor:
                    typeof rawInst.primaryColor === 'string' && /^#[0-9A-Fa-f]{6}$/.test(rawInst.primaryColor)
                      ? rawInst.primaryColor
                      : '#C83246',
                  secondaryColor: '#3B7DDD',
                  crestInitials: newInstName.slice(0, 3).toUpperCase() || 'AX',
                  plan: (rawInst.plan as Institution['plan']) || 'Pro Club',
                  feeStatus: 'Vigente',
                  currency: 'ARS$',
                  ownerId: reg.id,
                };
                nextInstitutions = [createdInst, ...nextInstitutions];
                setInstitutions(nextInstitutions);
              }
              const targetInstId = reg.institutionId || nextInstitutions[0]?.id || '';
              const resolvedAx02Prof = reg.ax02RoleCode ? getAx02RoleProfile(reg.ax02RoleCode) : null;
              const isExpired = reg.membershipExpiresAtISO
                ? new Date(reg.membershipExpiresAtISO).getTime() <= Date.now()
                : false;
              setUser({
                uid: reg.id,
                officialId: reg.officialId,
                displayName: reg.fullName,
                email: reg.email,
                phone: reg.phone,
                dni: reg.dni,
                role: reg.role,
                activeInstitutionId: targetInstId,
                institutionIds: targetInstId ? [targetInstId] : [],
                ...(targetInstId
                  ? {
                      memberships: {
                        [targetInstId]: {
                          institutionId: targetInstId,
                          userId: reg.id,
                          role: reg.role,
                          roleLabel: reg.roleLabel,
                          ax02RoleCode: reg.ax02RoleCode,
                          ax02RoleTitle: resolvedAx02Prof?.title || reg.roleLabel,
                          scopeLevel: resolvedAx02Prof?.scopeLevel,
                          professionalLicense: reg.professionalLicense,
                          expiresAtISO: reg.expiresAtISO || reg.membershipExpiresAtISO || undefined,
                          sedeId: reg.sedeId,
                          sedeName: reg.sedeName,
                          disciplines: reg.disciplines,
                          assignedProfessorId: reg.assignedProfessorId,
                          assignedProfessorName: reg.assignedProfessorName,
                          status: 'active',
                          joinedAt: reg.approvedAtISO || reg.createdAtISO,
                          updatedAt: reg.updatedAtISO,
                        },
                      },
                    }
                  : {}),
                feeStatus: isExpired ? 'Pendiente' : 'Vigente',
                authMode: 'official_id',
                assignedDiscipline: reg.disciplines?.[0],
                assignedProfessorId: reg.assignedProfessorId,
                assignedProfessorName: reg.assignedProfessorName,
                membershipPlanId: reg.membershipPlanId,
                membershipPlanName: reg.membershipPlanName,
                membershipDurationUnit: reg.membershipDurationUnit,
                membershipDurationValue: reg.membershipDurationValue,
                membershipDurationLabel: reg.membershipDurationLabel,
                membershipApprovedAtISO: reg.approvedAtISO || undefined,
                membershipExpiresAtISO: reg.membershipExpiresAtISO || undefined,
                membershipStatus: isExpired ? 'Vencida' : 'Aprobado',
                receiptUrl: reg.receiptUrl,
                receiptName: reg.receiptName,
              });
              restored = true;
            }
          }
        } catch {
          // Ignore server session probe failure
        }

        if (!restored) clearLocalCredentialSession();
      }
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  // Firestore real-time listeners (strictly gated on verified Firebase Auth and real institutionId)
  useEffect(() => {
    const fbUser = auth.currentUser;
    const instId = activeInstitution.id;
    if (!fbUser || !fbUser.emailVerified || !user || !instId) return;

    const alertsPath = `institutions/${instId}/alerts`;
    const alertsQuery = query(collection(db, alertsPath), orderBy('createdAt', 'desc'), limit(20));
    const unsubAlerts = onSnapshot(
      alertsQuery,
      (snap) => {
        const docs = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            institutionId: data.institutionId,
            type: data.type as EmergencyType,
            title: data.title,
            location: data.location,
            status: data.status,
            emitterUid: data.emitterUid,
            emitterName: data.emitterName,
            lastResponderName: data.lastResponderName,
            etaMinutes: data.etaMinutes,
            responderNote: data.responderNote,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            responses: [],
          } satisfies EmergencyAlert;
        });
        setEmergencyHistory(docs);
        const open = docs.find((a) => a.status !== 'resolved') ?? null;
        setActiveEmergencyAlert(open);
      },
      (err) => {
        console.warn('Firestore alerts listener:', err.message);
      }
    );

    const itemsPath = `institutions/${instId}/module_items`;
    const itemsQuery = query(collection(db, itemsPath), orderBy('updatedAt', 'desc'), limit(80));
    const unsubItems = onSnapshot(
      itemsQuery,
      (snap) => {
        const docs = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            institutionId: data.institutionId,
            moduleId: data.moduleId,
            areaId: data.areaId,
            title: data.title,
            subtitle: data.subtitle,
            category: data.category,
            status: data.status,
            metricValue: data.metricValue,
            dateStr: data.dateStr,
            createdBy: data.createdBy,
            deleted: Boolean(data.deleted),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          } satisfies ModuleItem;
        });
        setModuleItems((prev) => {
          const others = prev.filter((item) => item.institutionId !== instId);
          const visible = new Map<string, ModuleItem>(docs.map(item => [item.id, item]));
          for (const action of offlineQueueRef.current) {
            const p = action.payload;
            if (p?.institutionId !== instId || p?.createdBy !== fbUser.uid) continue;
            if (p.operation === 'update' && typeof p.itemId === 'string' && p.patch && typeof p.patch === 'object') {
              const current = visible.get(p.itemId);
              if (current) visible.set(p.itemId, { ...current, ...p.patch } as ModuleItem);
            } else if (typeof p.id === 'string' && typeof p.moduleId === 'string' && typeof p.title === 'string') {
              visible.set(p.id, p as unknown as ModuleItem);
            }
          }
          return [...visible.values(), ...others];
        });
      },
      (err) => {
        console.warn('Firestore module_items listener:', err.message);
      }
    );

    return () => {
      unsubAlerts();
      unsubItems();
    };
  }, [user?.uid, activeInstitution.id]);

  // Global Keyboard Shortcuts (⌘K Search, ⌘J Jornada 360°, ⌘⇧F Focus Mode)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((v) => !v);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        setJornada360Open((v) => !v);
      } else if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setFocusMode((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const refreshPendingRegistrationsCount = useCallback(async () => {
    const canApproveRegistrations = isActivityRegistrationApprover(
      effectiveRole,
      simulatedRole ? undefined : activeMembership?.ax02RoleCode
    );
    if (!user || !canApproveRegistrations) {
      setPendingRegistrationsCount(0);
      setPendingApprovalAlert(null);
      prevPendingCountRef.current = 0;
      lastNotifiedPendingKeyRef.current = '';
      return;
    }
    try {
      const list = await fetchServerRegistrations(
        effectiveRole === 'Superadmin' ? undefined : activeInstitution.id
      );
      const pendingList = list.filter((r) => ['Pendiente', 'En revisión', 'Requiere corrección'].includes(r.status));
      const nextCount = pendingList.length;
      setPendingRegistrationsCount(nextCount);
      if (nextCount === 0) {
        prevPendingCountRef.current = 0;
        setPendingApprovalAlert(null);
        return;
      }
      const contextKey = `${user.uid}:${activeInstitution.id || 'global'}`;
      const shouldAlert =
        lastNotifiedPendingKeyRef.current !== contextKey ||
        nextCount > prevPendingCountRef.current;
      prevPendingCountRef.current = nextCount;
      if (shouldAlert) {
        lastNotifiedPendingKeyRef.current = contextKey;
        const latest = pendingList[0];
        setPendingApprovalAlert({
          id: `pending_alert_${Date.now()}`,
          count: nextCount,
          institutionId: latest?.institutionId || activeInstitution.id,
          institutionName: latest?.institutionName || activeInstitution.name,
          latestApplicantName: latest?.fullName,
          latestRoleLabel: latest?.roleLabel || latest?.role,
          latestInstitutionName: latest?.institutionName,
          triggeredAtISO: new Date().toISOString(),
        });
        if (!isQuietHoursNow && userNotifPrefs.soundEnabled) {
          playNotificationChime('warning', userNotifPrefs.soundVolume);
        }
        const notifPrefix = `pending_approvals_${activeInstitution.id || 'global'}_`;
        const notifId = `${notifPrefix}${nextCount}`;
        const notif: AppNotification = {
          id: notifId,
          institutionId: activeInstitution.id || 'global',
          title:
            nextCount === 1
              ? '1 cuenta pendiente de aprobación y activación'
              : `${nextCount} cuentas pendientes de aprobación y activación`,
          body: latest
            ? `Última solicitud: ${latest.fullName} (${latest.roleLabel || latest.role}) — ${latest.institutionName || activeInstitution.name}.`
            : 'Hay personas esperando aprobación y activación de cuenta.',
          level: 'warning',
          read: false,
          category: 'Sistema',
          moduleId: 'personas',
          source: 'Aprobación de Cuentas',
          targetUserId: user.uid,
          createdAt: new Date().toISOString(),
        };
        setBaseNotifications((prev) =>
          prev.some((n) => n.id === notifId)
            ? prev
            : [notif, ...prev.filter((n) => !n.id.startsWith(notifPrefix))].slice(0, 60)
        );
      }
    } catch {
      // ignore fetch errors
    }
  }, [
    user,
    effectiveRole,
    simulatedRole,
    activeMembership?.ax02RoleCode,
    activeInstitution.id,
    activeInstitution.name,
    isQuietHoursNow,
    userNotifPrefs.soundEnabled,
    userNotifPrefs.soundVolume,
  ]);

  useEffect(() => {
    registrationWsHandlerRef.current = (msg) => {
      if (msg.type !== 'registration:created') return;
      const canApproveRegistrations = isActivityRegistrationApprover(
        effectiveRole,
        simulatedRole ? undefined : activeMembership?.ax02RoleCode
      );
      if (!user || !canApproveRegistrations) return;
      const targetInstId = msg.institutionId || msg.registration?.institutionId;
      if (effectiveRole !== 'Superadmin' && targetInstId && targetInstId !== activeInstitution.id) {
        return;
      }
      const nextEstimatedCount = Math.max(prevPendingCountRef.current + 1, 1);
      prevPendingCountRef.current = nextEstimatedCount;
      lastNotifiedPendingKeyRef.current = `${user.uid}:${activeInstitution.id || 'global'}`;
      const applicantName = msg.registration?.fullName || 'Nuevo usuario';
      const applicantRole = msg.registration?.roleLabel || msg.registration?.role || 'Solicitud';
      const instName = msg.registration?.institutionName || activeInstitution.name;
      setPendingApprovalAlert({
        id: `pending_ws_${Date.now()}`,
        count: nextEstimatedCount,
        institutionId: targetInstId || activeInstitution.id,
        institutionName: instName,
        latestApplicantName: applicantName,
        latestRoleLabel: applicantRole,
        latestInstitutionName: instName,
        triggeredAtISO: new Date().toISOString(),
      });
      if (!isQuietHoursNow && userNotifPrefs.soundEnabled) {
        playNotificationChime('warning', userNotifPrefs.soundVolume);
      }
      const notifId = `pending_reg_${msg.registration?.id || Date.now()}`;
      const notif: AppNotification = {
        id: notifId,
        institutionId: targetInstId || activeInstitution.id || 'global',
        title: `Nueva cuenta para aprobar y activar · ${applicantName}`,
        body: `Rol solicitado: ${applicantRole} · Sede: ${instName}. Abre Aprobaciones para activar su acceso.`,
        level: 'warning',
        read: false,
        category: 'Sistema',
        moduleId: 'personas',
        source: 'Registro en Tiempo Real',
        targetUserId: user.uid,
        createdAt: new Date().toISOString(),
      };
      setBaseNotifications((prev) =>
        prev.some((n) => n.id === notifId) ? prev : [notif, ...prev].slice(0, 60)
      );
    };
  }, [
    user,
    effectiveRole,
    simulatedRole,
    activeMembership?.ax02RoleCode,
    activeInstitution.id,
    activeInstitution.name,
    isQuietHoursNow,
    userNotifPrefs.soundEnabled,
    userNotifPrefs.soundVolume,
  ]);

  useEffect(() => {
    void refreshPendingRegistrationsCount();
  }, [refreshPendingRegistrationsCount]);

  useEffect(() => {
    const onRegUpdate = () => {
      void refreshPendingRegistrationsCount();
    };
    window.addEventListener('sportpro-registrations-updated', onRegUpdate);
    return () => window.removeEventListener('sportpro-registrations-updated', onRegUpdate);
  }, [refreshPendingRegistrationsCount]);

  // Vercel functions do not share a WebSocket process. Refresh the authorized
  // server view while the panel is open, including after returning online.
  useEffect(() => {
    if (!user || !isActivityRegistrationApprover(effectiveRole, simulatedRole ? undefined : activeMembership?.ax02RoleCode)) return;
    let stopped = false;
    let busy = false;
    let previous = '';
    const sync = async () => {
      if (stopped || busy || !navigator.onLine || document.visibilityState === 'hidden') return;
      busy = true;
      try {
        const rows = await fetchServerRegistrations(effectiveRole === 'Superadmin' ? undefined : activeInstitution.id);
        const fingerprint = JSON.stringify(rows.map((r) => [r.id, r.status, r.updatedAtISO]));
        if (!stopped && fingerprint !== previous) {
          previous = fingerprint;
          window.dispatchEvent(new CustomEvent('sportpro-registrations-updated'));
        }
      } catch {
        // Keep the last successful view; retry when connectivity returns.
      } finally { busy = false; }
    };
    void sync();
    const timer = window.setInterval(() => void sync(), 30000);
    const wake = () => void sync();
    window.addEventListener('online', wake);
    window.addEventListener('focus', wake);
    document.addEventListener('visibilitychange', wake);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      window.removeEventListener('online', wake);
      window.removeEventListener('focus', wake);
      document.removeEventListener('visibilitychange', wake);
    };
  }, [user, effectiveRole, simulatedRole, activeMembership?.ax02RoleCode, activeInstitution.id]);

  // Auth Actions
  const loginWithGoogle = useCallback(async (keepSignedIn = false) => {
    interactiveAuthRef.current = true;
    clearLocalCredentialSession();
    try {
      const res = await signInWithGoogleWorkspace(keepSignedIn);
      setDriveAccessToken(res.accessToken);
      const aliases = [res.user.email || '', res.user.uid].filter(Boolean);
      if (aliases.length > 0) {
        setUserKeepSignedInPreference(aliases, Boolean(keepSignedIn));
      }
    } catch (err) {
      interactiveAuthRef.current = false;
      throw err;
    }
  }, []);

  const loginWithFirebaseEmail = useCallback(
    async (email: string, password: string, keepSignedIn = false) => {
      interactiveAuthRef.current = true;
      clearLocalCredentialSession();
      let fbUser;
      try {
        fbUser = await signInFirebaseEmail(email, password, keepSignedIn);
      } catch (err) {
        interactiveAuthRef.current = false;
        throw err;
      }
      setUserKeepSignedInPreference(
        [email, fbUser.email || '', fbUser.uid].filter(Boolean),
        Boolean(keepSignedIn)
      );
      try {
        const idToken = await fbUser.getIdToken().catch(() => '');
        const checkResp = await fetch('/api/auth/check-approval', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
          },
          body: JSON.stringify({ email: fbUser.email || email }),
        });
        if (!checkResp.ok) {
          const errData = (await checkResp.json().catch(() => ({}))) as { error?: string };
          await signOutFirebase().catch(() => undefined);
          interactiveAuthRef.current = false;
          setUser(null);
          throw new Error(
            errData.error || 'Tu cuenta está pendiente de aprobación por un administrador.'
          );
        }
      } catch (err) {
        await signOutFirebase().catch(() => undefined);
        interactiveAuthRef.current = false;
        throw err;
      }
    },
    []
  );

  const loginAsSuperadmin = useCallback(
    async (username: string, password: string, keepSignedIn = false) => {
      const resp = await fetch('/api/auth/superadmin-login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          password,
          keepSignedIn: Boolean(keepSignedIn),
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        token?: string;
        error?: string;
        user?: {
          uid?: string;
          officialId?: string;
          displayName?: string;
          role?: SportProRole;
          feeStatus?: UserProfile['feeStatus'];
        };
      };
      if (!resp.ok || !data.token) {
        clearCachedSuperadminToken();
        throw new Error(data.error || 'Usuario o contraseña de Superadministrador incorrectos.');
      }

      if (auth.currentUser) {
        await signOutFirebase().catch(() => undefined);
      }
      clearLocalCredentialSession();
      clearCachedMemberToken();
      setCachedSuperadminToken(data.token);
      setUserKeepSignedInPreference(
        [username, data.user?.officialId || 'USR-0001', data.user?.uid || 'superadmin_enzo'],
        Boolean(keepSignedIn)
      );
      const defaultInstId = institutions[0]?.id || '';
      setUser({
        uid: data.user?.uid || 'superadmin_enzo',
        officialId: data.user?.officialId || 'USR-0001',
        displayName: data.user?.displayName || 'Enzo',
        email: '',
        role: 'Superadmin',
        activeInstitutionId: defaultInstId,
        institutionIds: institutions.map((i) => i.id),
        feeStatus: data.user?.feeStatus || 'Vitalicia',
        authMode: 'official_id',
      });
      setPostLoginFeeAlertOpen(true);
    },
    [institutions]
  );

  const loginWithRegisteredAccount = useCallback(
    async (
      identifier: string,
      password: string,
      keepSignedIn = false
    ): Promise<'logged_in' | 'not_found'> => {
      const resp = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: identifier.trim(),
          password,
          keepSignedIn: Boolean(keepSignedIn),
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        code?: string;
        error?: string;
        token?: string;
        registration?: ServerRegistrationItem;
      };

      if (resp.status === 404 && data.code === 'NOT_FOUND') {
        return 'not_found';
      }
      if (!resp.ok || !data.token || !data.registration) {
        throw new Error(data.error || 'No se pudo iniciar sesión.');
      }

      const reg = data.registration;
      if (auth.currentUser) {
        await signOutFirebase().catch(() => undefined);
      }
      clearLocalCredentialSession();
      clearCachedSuperadminToken();
      setCachedMemberToken(data.token);
      setUserKeepSignedInPreference(
        [identifier, reg.email, reg.officialId, reg.dni, reg.id].filter(Boolean),
        Boolean(keepSignedIn)
      );

      let nextInstitutions = institutions;
      if (
        reg.institutionMode === 'create' &&
        reg.newInstitution &&
        !institutions.some((i) => i.id === reg.institutionId)
      ) {
        const rawInst = reg.newInstitution as Partial<Institution>;
        const newInstName = String(rawInst.name || reg.institutionName || 'Institución Nueva');
        const newInstCode = String(rawInst.code || 'AX-NEW');
        const createdInst: Institution = {
          id: reg.institutionId,
          name: newInstName,
          code: newInstCode,
          rubro: String(rawInst.rubro || 'Institución Deportiva'),
          orgProfileId: rawInst.orgProfileId ? String(rawInst.orgProfileId) : undefined,
          sectorCode: rawInst.sectorCode ? String(rawInst.sectorCode) : undefined,
          orgProfileTitle: rawInst.orgProfileTitle ? String(rawInst.orgProfileTitle) : undefined,
          branches: Array.isArray(rawInst.branches) ? (rawInst.branches as InstitutionBranch[]) : undefined,
          enabledServices: Array.isArray(rawInst.enabledServices)
            ? rawInst.enabledServices.map(String)
            : undefined,
          minorGuardianRequired:
            typeof rawInst.minorGuardianRequired === 'boolean'
              ? rawInst.minorGuardianRequired
              : undefined,
          clinicalPrivacyEnabled:
            typeof rawInst.clinicalPrivacyEnabled === 'boolean'
              ? rawInst.clinicalPrivacyEnabled
              : undefined,
          primaryColor:
            typeof rawInst.primaryColor === 'string' && /^#[0-9A-Fa-f]{6}$/.test(rawInst.primaryColor)
              ? rawInst.primaryColor
              : '#C83246',
          secondaryColor: '#3B7DDD',
          crestInitials: newInstName.slice(0, 3).toUpperCase() || 'AX',
          plan: (rawInst.plan as Institution['plan']) || 'Pro Club',
          feeStatus: 'Vigente',
          currency: 'ARS$',
          ownerId: reg.id,
        };
        nextInstitutions = [createdInst, ...institutions];
        setInstitutions(nextInstitutions);
      }

      const targetInstId = reg.institutionId || nextInstitutions[0]?.id || '';
      const resolvedAx02Prof = reg.ax02RoleCode ? getAx02RoleProfile(reg.ax02RoleCode) : null;
      const isExpired = reg.membershipExpiresAtISO
        ? new Date(reg.membershipExpiresAtISO).getTime() <= Date.now()
        : false;

      setUser({
        uid: reg.id,
        officialId: reg.officialId,
        displayName: reg.fullName,
        username: reg.username,
        email: reg.email,
        phone: reg.phone,
        dni: reg.dni,
        role: reg.role,
        activeInstitutionId: targetInstId,
                institutionIds: targetInstId ? [targetInstId] : [],
        ...(targetInstId
          ? {
              memberships: {
                [targetInstId]: {
                  institutionId: targetInstId,
                  userId: reg.id,
                  role: reg.role,
                  roleLabel: reg.roleLabel,
                  ax02RoleCode: reg.ax02RoleCode,
                  ax02RoleTitle: resolvedAx02Prof?.title || reg.roleLabel,
                  scopeLevel: resolvedAx02Prof?.scopeLevel,
                  professionalLicense: reg.professionalLicense,
                  expiresAtISO: reg.expiresAtISO || reg.membershipExpiresAtISO || undefined,
                  sedeId: reg.sedeId,
                  sedeName: reg.sedeName,
                  disciplines: reg.disciplines,
                  assignedProfessorId: reg.assignedProfessorId,
                  assignedProfessorName: reg.assignedProfessorName,
                  status: 'active',
                  joinedAt: reg.approvedAtISO || reg.createdAtISO,
                  updatedAt: reg.updatedAtISO,
                },
              },
            }
          : {}),
        feeStatus: isExpired ? 'Pendiente' : 'Vigente',
        authMode: 'official_id',
        assignedDiscipline: reg.disciplines?.[0],
        assignedProfessorId: reg.assignedProfessorId,
        assignedProfessorName: reg.assignedProfessorName,
        membershipPlanId: reg.membershipPlanId,
        membershipPlanName: reg.membershipPlanName,
        membershipDurationUnit: reg.membershipDurationUnit,
        membershipDurationValue: reg.membershipDurationValue,
        membershipDurationLabel: reg.membershipDurationLabel,
        membershipApprovedAtISO: reg.approvedAtISO || undefined,
        membershipExpiresAtISO: reg.membershipExpiresAtISO || undefined,
        membershipStatus: isExpired ? 'Vencida' : 'Aprobado',
        receiptUrl: reg.receiptUrl,
        receiptName: reg.receiptName,
      });
      if (reg.reviewHistory?.length) {
        const notice: AppNotification = {
          id: `registration_approved_${reg.id}_${reg.updatedAtISO}`,
          institutionId: targetInstId, targetUserId: reg.id,
          title: 'Solicitud de registro aprobada',
          body: `Tu acceso a ${reg.institutionName || 'la institución'} fue habilitado.`,
          level: 'info', read: false, category: 'Sistema', status: 'open',
          source: 'Aprobación de cuentas', createdAt: reg.approvedAtISO || reg.updatedAtISO,
        };
        setBaseNotifications(prev => prev.some(n => n.id === notice.id) ? prev : [notice, ...prev]);
      }
      setPostLoginFeeAlertOpen(true);
      return 'logged_in';
    },
    [institutions]
  );

  const loginWithCredential = useCallback(() => {
    throw new Error('Ingresá con tu cuenta y contraseña para continuar.');
  }, []);

  const registerAccount = useCallback(
    async (payload: {
      displayName: string;
      username: string;
      email: string;
      password?: string;
      dni: string;
      phone: string;
      role: SportProRole;
      roleLabel?: string;
      ax02RoleCode?: string;
      sedeId?: string;
      sedeName?: string;
      disciplines?: string[];
      assignedProfessorId?: string;
      assignedProfessorName?: string;
      birthDateISO?: string;
      isMinor?: boolean;
      guardianName?: string;
      guardianDni?: string;
      guardianPhone?: string;
      minorConsentAccepted?: boolean;
      allergies?: string;
      allergySource?: string;
      professionalLicense?: string;
      expiresAtISO?: string;
      extraFields?: Record<string, string | boolean>;
      institutionMode: 'join' | 'create';
      joinCode?: string;
      membershipPlanId: string;
      receipt: UploadedReceiptMeta;
      newInstitution?: {
        name: string;
        code: string;
        rubro: string;
        orgProfileId?: string;
        sectorCode?: string;
        orgProfileTitle?: string;
        branches?: InstitutionBranch[];
        enabledServices?: string[];
        minorGuardianRequired?: boolean;
        clinicalPrivacyEnabled?: boolean;
        plan: Institution['plan'];
        primaryColor: string;
        paymentReceiptRef: string;
      };
    }): Promise<{ pendingApproval: true; registration: ServerRegistrationItem }> => {
      if (!payload.password || payload.password.length < 6) {
        throw new Error('Creá una contraseña de al menos 6 caracteres para poder iniciar sesión luego de la aprobación.');
      }
      if (!payload.membershipPlanId) {
        throw new Error('Seleccioná un plan de membresía para completar el registro.');
      }
      if (!payload.receipt?.url) {
        throw new Error('Subí el comprobante de pago (imagen, PDF o Word) antes de enviar tu solicitud.');
      }

      const isOwner = isInstitutionOwnerRole(payload.role, payload.ax02RoleCode, payload.roleLabel);
      if (payload.institutionMode === 'create' && !isOwner) {
        throw new Error('Solo el Dueño o Propietario de la institución puede crear una nueva institución. Ingresá el código institucional.');
      }

      let targetInstId = '';
      let targetInstName = '';

      if (payload.institutionMode === 'create' && payload.newInstitution) {
        const cleanCode = payload.newInstitution.code.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
        if (!cleanCode || cleanCode.length < 3) {
          throw new Error('Ingresa un código institucional único de al menos 3 caracteres alfanuméricos.');
        }
        if (institutions.some((i) => i.code.toUpperCase() === cleanCode)) {
          throw new Error(`El código institucional "${cleanCode}" ya está registrado. Elige otro código único.`);
        }
        targetInstId = `inst_${cleanCode.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
        targetInstName = payload.newInstitution.name.trim();
      } else {
        const cleanJoin = (payload.joinCode || '').trim().toUpperCase();
        if (!cleanJoin || cleanJoin.length < 2) {
          throw new Error('Ingresá el código de tu institución para poder registrarte.');
        }
        try {
          const remoteInst = await lookupInstitutionByCode(cleanJoin);
          mergeServerInstitutions([remoteInst]);
          targetInstId = remoteInst.id;
          targetInstName = remoteInst.name;
        } catch (err) {
          const matchedLocal = institutions.find((i) => i.code.toUpperCase() === cleanJoin);
          if (matchedLocal) {
            targetInstId = matchedLocal.id;
            targetInstName = matchedLocal.name;
          } else {
            throw err instanceof Error
              ? err
              : new Error(`El código "${cleanJoin}" no corresponde a una institución registrada.`);
          }
        }
      }

      let registrationToken: string;
      registrationIdentityRef.current = true;
      try {
        let identity;
        try {
          identity = await registerFirebaseEmail(payload.email.trim(), payload.password, payload.displayName.trim());
        } catch (error) {
          if ((error as { code?: string }).code !== 'auth/email-already-in-use') throw error;
          identity = await signInFirebaseEmail(payload.email.trim(), payload.password);
        }
        registrationToken = await identity.getIdToken();
      } catch {
        throw new Error('No se pudo verificar el correo con Firebase. Revisá la conexión o usá la contraseña de la cuenta existente.');
      } finally {
        await signOutFirebase().catch(() => undefined);
        registrationIdentityRef.current = false;
      }
      const submit = () => fetch('/api/auth/register-pending', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${registrationToken}` },
        body: JSON.stringify({
          fullName: payload.displayName.trim(),
          username: payload.username.trim().toLowerCase(),
          dni: payload.dni.trim(),
          email: payload.email.trim(),
          phone: payload.phone.trim(),
          password: payload.password,
          role: payload.role,
          roleLabel: payload.roleLabel,
          ax02RoleCode: payload.ax02RoleCode,
          institutionId: targetInstId,
          institutionName: targetInstName || undefined,
          joinCode: payload.joinCode?.trim().toUpperCase(),
          institutionMode: payload.institutionMode,
          newInstitution: payload.newInstitution,
          sedeId: payload.sedeId,
          sedeName: payload.sedeName,
          disciplines: payload.disciplines,
          assignedProfessorId: payload.assignedProfessorId,
          assignedProfessorName: payload.assignedProfessorName,
          birthDateISO: payload.birthDateISO,
          isMinor: payload.isMinor,
          guardianName: payload.guardianName,
          guardianDni: payload.guardianDni,
          guardianPhone: payload.guardianPhone,
          minorConsentAccepted: payload.minorConsentAccepted,
          allergies: payload.allergies,
          allergySource: payload.allergySource,
          professionalLicense: payload.professionalLicense,
          expiresAtISO: payload.expiresAtISO,
          extraFields: payload.extraFields,
          membershipPlanId: payload.membershipPlanId,
          receipt: payload.receipt,
        }),
      });
      let resp = await submit();
      if (resp.status === 409 && (await resp.clone().json().catch(() => ({})) as { code?: string }).code === 'STORE_CONFLICT') {
        resp = await submit();
      }

      const data = (await resp.json().catch(() => ({}))) as {
        pendingApproval?: true;
        registration?: ServerRegistrationItem;
        error?: string;
      };
      if (!resp.ok || !data.registration) {
        throw new Error(data.error || 'No se pudo enviar tu solicitud de registro.');
      }

      // Ensure no unapproved session remains active
      try {
        if (auth.currentUser) {
          await signOutFirebase();
        }
      } catch {
        // ignore signOut failure
      }
      clearCachedMemberToken();
      clearCachedSuperadminToken();
      clearLocalCredentialSession();
      setUser(null);

      return {
        pendingApproval: true,
        registration: data.registration,
      };
    },
    [institutions, mergeServerInstitutions]
  );

  const sendPasswordRecovery = useCallback(async (email: string) => {
    try {
      await resetFirebasePassword(email);
    } catch {
      // Allow graceful recovery notice in preview
    }
  }, []);

  const updateUserProfile = useCallback(
    async (patch: Partial<Pick<UserProfile, 'displayName' | 'username' | 'phone' | 'avatarUrl'>>) => {
      if (patch.username !== undefined) {
        const username = patch.username.trim().toLowerCase();
        if (!/^[a-z0-9_.-]{3,30}$/.test(username)) {
          throw new Error('El usuario debe tener entre 3 y 30 caracteres válidos.');
        }
        const token = await getAuthBearerToken();
        const response = await fetch('/api/auth/profile/username', {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ username }),
        });
        const result = await response.json().catch(() => ({})) as { error?: string; username?: string };
        if (!response.ok) throw new Error(result.error || 'No se pudo actualizar el nombre de usuario.');
        patch = { ...patch, username: result.username || username };
      }
      setUser((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          ...(patch.displayName !== undefined ? { displayName: patch.displayName.trim() || prev.displayName } : {}),
          ...(patch.username !== undefined ? { username: patch.username.trim().toLowerCase() } : {}),
          ...(patch.phone !== undefined ? { phone: patch.phone.trim() } : {}),
          ...(patch.avatarUrl !== undefined ? { avatarUrl: patch.avatarUrl } : {}),
        };
      });
      if (auth.currentUser?.emailVerified && user) {
        try {
          const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
          if (patch.displayName !== undefined) payload.displayName = patch.displayName.trim().slice(0, 120) || user.displayName;
          if (patch.phone !== undefined) payload.phone = patch.phone.trim().slice(0, 32);
          if (patch.avatarUrl !== undefined && (patch.avatarUrl.startsWith('https://') || patch.avatarUrl.startsWith('/api/chat/files/') || patch.avatarUrl === '')) {
            payload.avatarUrl = patch.avatarUrl;
          }
          const userRef = doc(db, 'users', auth.currentUser.uid);
          const userSnap = await getDoc(userRef);
          if (userSnap.exists()) {
            await updateDoc(userRef, payload);
          } else {
            await setDoc(userRef, {
              uid: auth.currentUser.uid,
              officialId: user.officialId,
              displayName: (payload.displayName as string) || user.displayName,
              email: user.email,
              role: user.role === 'Superadmin' ? 'Administrador' : user.role,
              activeInstitutionId: user.activeInstitutionId,
              feeStatus: user.feeStatus,
              createdAt: serverTimestamp(),
              ...payload,
            });
          }

          const pubPayload: Record<string, unknown> = { updatedAt: serverTimestamp() };
          if (patch.displayName !== undefined) pubPayload.displayName = patch.displayName.trim().slice(0, 120) || user.displayName;
          if (patch.avatarUrl !== undefined && (patch.avatarUrl.startsWith('https://') || patch.avatarUrl.startsWith('/api/chat/files/') || patch.avatarUrl === '')) {
            pubPayload.avatarUrl = patch.avatarUrl;
          }
          const pubRef = doc(db, 'users_public', auth.currentUser.uid);
          const pubSnap = await getDoc(pubRef);
          if (pubSnap.exists()) {
            await updateDoc(pubRef, pubPayload);
          } else {
            await setDoc(pubRef, {
              uid: auth.currentUser.uid,
              officialId: user.officialId,
              displayName: (pubPayload.displayName as string) || user.displayName,
              role: user.role === 'Superadmin' ? 'Administrador' : user.role,
              activeInstitutionId: user.activeInstitutionId,
              ...pubPayload,
            });
          }
        } catch {
          // Non-blocking sync
        }
      }
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN && user) {
        wsRef.current.send(
          JSON.stringify({
            type: 'join',
            institutionId: activeInstitution.id,
            userId: user.uid,
            displayName: patch.displayName ?? user.displayName,
            role: effectiveRole,
            avatarUrl: patch.avatarUrl ?? user.avatarUrl,
          })
        );
      }
    },
    [user, activeInstitution.id, effectiveRole]
  );

  const logout = useCallback(async () => {
    stopEmergencySiren();
    stopCprMetronome();
    clearCachedDriveToken();
    clearCachedSuperadminToken();
    clearCachedMemberToken();
    clearLocalCredentialSession();
    setDriveAccessToken(null);
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
      });
    } catch {
      // Ignore network errors during logout
    }
    try {
      await signOutFirebase();
    } catch {
      // Ignore if local credential session
    }
    setUser(null);
    setSimulatedRoleState(null);
    setPendingRegistrationsCount(0);
    setPendingApprovalAlert(null);
    prevPendingCountRef.current = 0;
    lastNotifiedPendingKeyRef.current = '';
    setActiveModuleId('dashboard');
  }, []);

  const purgeInMemoryContextData = useCallback(() => {
    stopEmergencySiren();
    stopCprMetronome();
    setInstitutions([]);
    setModuleItems([]);
    setAuditLogs([]);
    setBaseNotifications([]);
    setUserNotifState(createDefaultUserNotificationState('anon', 'global'));
    setChatMessages([]);
    setEmergencyHistory([]);
    setActiveEmergencyAlert(null);
    setResponderBanner(null);
    setQuickNotes([]);
    setPlaylist([]);
    setCurrentTrack(EMPTY_MUSIC_TRACK);
    setMusicPlaying(false);
    setMusicProgressSec(0);
    setMusicDurationSec(0);
    setFavoriteTracks([]);
    setOfflineQueue([]);
    setModuleHandoff(null);
    setActiveSmartQR(null);
    setRecentModuleIds(['dashboard']);
    setFavoriteModuleIds([]);
    setRecentFunctions([]);
    setFavoriteFunctionIds([]);
    setRoleCustomModules({});
    setUserModuleOverrides({});
    setDisabledModuleIds([]);
    setModuleLabelOverrides({});
    setSimulatedRoleState(null);
    setActiveModuleId('dashboard');
    setNavHistory({ stack: ['dashboard'], index: 0 });
    setUser((prev) =>
      prev
        ? {
            ...prev,
            activeInstitutionId: '',
            institutionIds: [],
            memberships: {},
          }
        : prev
    );
  }, []);

  useEffect(() => {
    const onFactoryReset = () => {
      purgeInMemoryContextData();
    };
    window.addEventListener('sportpro-factory-reset', onFactoryReset);
    return () => window.removeEventListener('sportpro-factory-reset', onFactoryReset);
  }, [purgeInMemoryContextData]);

  const switchInstitution = useCallback((institutionId: string) => {
    setUser((prev) => {
      if (!prev) return prev;
      const instMem = prev.memberships?.[institutionId];
      const nextRole: SportProRole =
        prev.role === 'Superadmin' ? 'Superadmin' : instMem?.role ?? prev.role;
      return {
        ...prev,
        activeInstitutionId: institutionId,
        role: nextRole,
      };
    });
    setWingOpen(false);
  }, []);

  const linkMembershipToInstitution = useCallback(
    async (membership: InstitutionMembershipRecord, institution?: Institution) => {
      if (institution) {
        setInstitutions((prev) =>
          prev.some((i) => i.id === institution.id) ? prev : [institution, ...prev]
        );
      }
      setUser((prev) => {
        if (!prev) return prev;
        const nextMemberships = {
          ...(prev.memberships || {}),
          [membership.institutionId]: membership,
        };
        return {
          ...prev,
          institutionIds: Array.from(new Set([...prev.institutionIds, membership.institutionId])),
          memberships: nextMemberships,
        };
      });
      if (auth.currentUser?.emailVerified && user) {
        await saveUserInstitutionMembership({
          uid: membership.userId || user.uid,
          institutionId: membership.institutionId,
          displayName: user.displayName,
          role: membership.role,
          roleLabel: membership.roleLabel,
          ax02RoleCode: membership.ax02RoleCode,
          ax02RoleTitle: membership.ax02RoleTitle,
          scopeLevel: membership.scopeLevel,
          professionalLicense: membership.professionalLicense,
          expiresAtISO: membership.expiresAtISO,
          minorSafeguardingCleared: membership.minorSafeguardingCleared,
          orgProfileId: membership.orgProfileId,
          sedeId: membership.sedeId,
          sedeName: membership.sedeName,
          disciplines: membership.disciplines,
          status: membership.status,
        });
      }
    },
    [user]
  );

  const addBranchToInstitution = useCallback(
    async (institutionId: string, branch: InstitutionBranch) => {
      if (!canEditContent || !['Superadmin', 'Presidente', 'Administrador', 'Dueño de Gimnasio'].includes(effectiveRole)) {
        throw new Error('Permiso insuficiente: solo Dirección o Administración puede registrar o editar sedes.');
      }
      let updatedTarget: Institution | undefined;
      setInstitutions((prev) =>
        prev.map((inst) => {
          if (inst.id !== institutionId) return inst;
          const current = inst.branches || [];
          const exists = current.some((b) => b.id === branch.id);
          updatedTarget = {
            ...inst,
            branches: exists ? current.map((b) => (b.id === branch.id ? branch : b)) : [...current, branch],
          };
          return updatedTarget;
        })
      );
      if (auth.currentUser?.emailVerified && user) {
        await saveInstitutionBranchToFirestore(institutionId, branch, user.uid);
      }
      if (updatedTarget && (await getAuthBearerToken())) {
        void upsertServerInstitution(updatedTarget).catch(() => undefined);
      }
    },
    [user, effectiveRole]
  );

  const updatePlatformOrgProfile = useCallback(
    async (profileId: string, patch: { active?: boolean; title?: string; notes?: string }) => {
      let nextItem: AthlonixOrgProfile | undefined;
      setPlatformOrgProfiles((prev) =>
        prev.map((item) => {
          if (item.id !== profileId) return item;
          nextItem = {
            ...item,
            ...(patch.active !== undefined ? { active: patch.active } : {}),
            ...(patch.title !== undefined ? { title: patch.title } : {}),
            ...(patch.notes !== undefined ? { notes: patch.notes } : {}),
          };
          return nextItem;
        })
      );
      if (nextItem && auth.currentUser?.emailVerified && user) {
        await savePlatformOrgProfileOverride({
          profileId,
          active: nextItem.active,
          customTitle: nextItem.title,
          customNotes: nextItem.notes,
          actorUid: user.uid,
        });
      }
    },
    [user]
  );

  const updatePlatformRoleProfile = useCallback(
    async (roleCode: string, patch: { active?: boolean; title?: string; notes?: string }) => {
      let nextItem: Ax02RoleProfile | undefined;
      setPlatformRoleProfiles((prev) =>
        prev.map((item) => {
          if (item.code !== roleCode) return item;
          nextItem = {
            ...item,
            ...(patch.active !== undefined ? { active: patch.active } : {}),
            ...(patch.title !== undefined ? { title: patch.title } : {}),
            ...(patch.notes !== undefined ? { notes: patch.notes } : {}),
          };
          return nextItem;
        })
      );
      if (nextItem && auth.currentUser?.emailVerified && user) {
        await savePlatformRoleProfileOverride({
          roleCode,
          active: nextItem.active,
          customTitle: nextItem.title,
          customNotes: nextItem.notes,
          actorUid: user.uid,
        });
      }
    },
    [user]
  );

  const activeAx02Role = useMemo(() => {
    const fallback = inferDefaultAx02RoleForBaseRole(effectiveRole, activeOrgProfile.sectorId);
    const code = activeMembership?.ax02RoleCode || fallback.code;
    return (
      platformRoleProfiles.find((r) => r.code === code) ||
      getAx02RoleProfile(code) ||
      fallback
    );
  }, [activeMembership?.ax02RoleCode, effectiveRole, activeOrgProfile.sectorId, platformRoleProfiles]);

  const hasAx02Permission = useCallback(
    (permission: string) => {
      if (effectiveRole === 'Superadmin') return true;
      return activeAx02Role.permissions.includes(permission) || activeAx02Role.permissions.includes('global_tenant_governance');
    },
    [effectiveRole, activeAx02Role]
  );

  const updateActiveInstitution = useCallback((patch: Partial<Institution>) => {
    if (!canEditContent) return;
    setInstitutions((prev) =>
      prev.map((inst) => (inst.id === activeInstitution.id ? { ...inst, ...patch } : inst))
    );
  }, [activeInstitution.id, canEditContent]);

  const addInstitution = useCallback((inst: Institution) => {
    if (!canEditContent) return;
    setInstitutions((prev) => [inst, ...prev]);
    void (async () => {
      if (await getAuthBearerToken()) {
        await upsertServerInstitution(inst).catch(() => undefined);
      }
    })();
    if (auth.currentUser?.emailVerified && user) {
      const profile = getOrgProfile(inst.orgProfileId);
      const instRef = doc(db, 'institutions', inst.id);
      void (async () => {
        const snap = await getDoc(instRef);
        if (!snap.exists()) {
          await setDoc(instRef, {
            id: inst.id,
            name: inst.name,
            code: inst.code,
            rubro: inst.rubro,
            orgProfileId: inst.orgProfileId || profile.id,
            sectorCode: inst.sectorCode || profile.sectorId,
            orgProfileTitle: inst.orgProfileTitle || profile.title,
            primaryColor: inst.primaryColor,
            secondaryColor: inst.secondaryColor,
            crestInitials: inst.crestInitials,
            plan: inst.plan,
            feeStatus: inst.feeStatus,
            currency: inst.currency,
            ownerId: user.uid,
            minorGuardianRequired: inst.minorGuardianRequired ?? profile.minorProtectionDefault !== 'optional',
            clinicalPrivacyEnabled: inst.clinicalPrivacyEnabled ?? profile.clinicalScope === 'clinical_restricted',
            enabledServices: inst.enabledServices || profile.defaultDisciplinesOrServices,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      })().catch(() => undefined);
    }
  }, [user]);

  const updateInstitutionById = useCallback((institutionId: string, patch: Partial<Institution>) => {
    if (!canEditContent) return;
    let mergedInst: Institution | undefined;
    setInstitutions((prev) =>
      prev.map((inst) => {
        if (inst.id !== institutionId) return inst;
        mergedInst = { ...inst, ...patch };
        return mergedInst;
      })
    );
    void (async () => {
      if (mergedInst && (await getAuthBearerToken())) {
        await upsertServerInstitution(mergedInst).catch(() => undefined);
      }
    })();
    if (auth.currentUser?.emailVerified) {
      const allowedKeys: Array<keyof Institution> = [
        'name',
        'rubro',
        'orgProfileId',
        'sectorCode',
        'orgProfileTitle',
        'primaryColor',
        'secondaryColor',
        'crestInitials',
        'plan',
        'feeStatus',
        'currency',
        'minorGuardianRequired',
        'clinicalPrivacyEnabled',
        'enabledServices',
      ];
      const safePatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
      for (const key of allowedKeys) {
        if (patch[key] !== undefined) {
          safePatch[key] = patch[key];
        }
      }
      void updateDoc(doc(db, 'institutions', institutionId), safePatch).catch(() => undefined);
    }
  }, []);

  // Navigation Helpers
  const navigateTo = useCallback((moduleId: string) => {
    setModuleHandoff(null);
    setActiveModuleId(moduleId);
    setNavHistory((prev) => {
      const sliced = prev.stack.slice(0, prev.index + 1);
      if (sliced[sliced.length - 1] === moduleId) return prev;
      const nextStack = [...sliced, moduleId].slice(-30);
      return { stack: nextStack, index: nextStack.length - 1 };
    });
    setRecentModuleIds((prev) => [moduleId, ...prev.filter((id) => id !== moduleId)].slice(0, 8));
    setWingOpen(false);
    setMobileDrawerOpen(false);
  }, []);

  const recordFunctionVisit = useCallback((fnCodeOrId: string) => {
    const matched = ALL_PLATFORM_FUNCTIONS.find(
      (f) => f.code === fnCodeOrId || f.id === fnCodeOrId
    );
    if (!matched) return;
    setRecentFunctions((prev) => {
      const next: RecentFunctionEntry[] = [
        {
          functionId: matched.id,
          code: matched.code,
          title: matched.title,
          hostModuleId: matched.hostModuleId,
          usedAtISO: new Date().toISOString(),
        },
        ...prev.filter((item) => item.functionId !== matched.id),
      ].slice(0, 12);
      try {
        setCloudLocalItem('sportpro_recent_functions_v1', JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  }, []);

  const navigateWithContext = useCallback(
    (payload: Omit<ModuleHandoffPayload, 'nonce'>) => {
      navigateTo(payload.targetModuleId);
      setModuleHandoff({ ...payload, nonce: Date.now() });
      if (payload.subareaId) {
        recordFunctionVisit(payload.subareaId);
      }
    },
    [navigateTo, recordFunctionVisit]
  );

  const clearModuleHandoff = useCallback(() => {
    setModuleHandoff(null);
  }, []);

  const goBack = useCallback(() => {
    if (navHistory.index > 0) {
      const nextIdx = navHistory.index - 1;
      setModuleHandoff(null);
      setNavHistory((prev) => ({ ...prev, index: nextIdx }));
      setActiveModuleId(navHistory.stack[nextIdx]);
    }
  }, [navHistory]);

  const goForward = useCallback(() => {
    if (navHistory.index < navHistory.stack.length - 1) {
      const nextIdx = navHistory.index + 1;
      setModuleHandoff(null);
      setNavHistory((prev) => ({ ...prev, index: nextIdx }));
      setActiveModuleId(navHistory.stack[nextIdx]);
    }
  }, [navHistory]);

  const toggleFavorite = useCallback((moduleId: string) => {
    setFavoriteModuleIds((prev) =>
      prev.includes(moduleId) ? prev.filter((id) => id !== moduleId) : [moduleId, ...prev]
    );
  }, []);

  const toggleFavoriteFunction = useCallback((functionId: string) => {
    setFavoriteFunctionIds((prev) => {
      const next = prev.includes(functionId)
        ? prev.filter((id) => id !== functionId)
        : [functionId, ...prev];
      try {
        setCloudLocalItem('sportpro_fav_functions_v1', JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  }, []);

  // RBAC Check (Base Role + AX-02 / Activity Policy aware)
  const isModuleAllowed = useCallback(
    (moduleId: string) => {
      const accessKey=user?.uid+':'+activeInstitution.id;
      if(user?.uid && activeInstitution.id) {
        const state=accessState?.key===accessKey?accessState:null;
        if(!state || state.error) {
          if(moduleId==='dashboard') return true;
          if(moduleId==='administracion_institucional' && ['Superadmin','Presidente','Administrador','Dueño de Gimnasio'].includes(effectiveRole)) return true;
          if(moduleId==='superadmin' || moduleId.startsWith('superadmin_')) return effectiveRole==='Superadmin';
          return false;
        }
        if(state.summary?.active) {
          if(moduleId==='dashboard') return true;
          if(moduleId==='administracion_institucional' && state.summary.canManage) return true;
          if(moduleId==='superadmin' || moduleId.startsWith('superadmin_')) return effectiveRole==='Superadmin';
          return state.summary.modules.includes(moduleId);
        }
      }
      if (
        moduleId !== 'superadmin' &&
        !moduleId.startsWith('superadmin_') &&
        disabledModuleIds.includes(moduleId) &&
        effectiveRole !== 'Superadmin'
      ) {
        return false;
      }
      if (effectiveRole === 'Superadmin' && !simulatedRole) return true;
      const userOverride = user?.officialId ? userModuleOverrides[user.officialId] : undefined;
      if (userOverride && !simulatedRole) {
        return userOverride.includes(moduleId);
      }
      const customForAx02 = effectiveAx02Code ? roleCustomModules[effectiveAx02Code] : undefined;
      if (customForAx02) {
        return customForAx02.includes(moduleId);
      }
      const customForRole = !effectiveAx02Code ? roleCustomModules[effectiveRole] : undefined;
      if (customForRole) {
        return customForRole.includes(moduleId);
      }
      if (moduleId.startsWith('dynamic_custom_')) return true;
      const mod = SYSTEM_MODULES.find((m) => m.id === moduleId);
      if (!mod) return false;
      return isModuleAllowedForActivity(mod, {
        baseRole: effectiveRole,
        ax02RoleCode: effectiveAx02Code,
        roleLabel: simulatedRole ? undefined : activeMembership?.roleLabel,
      });
    },
    [
      effectiveRole,
      effectiveAx02Code,
      roleCustomModules,
      disabledModuleIds,
      user?.officialId,
      userModuleOverrides,
      simulatedRole,
      activeMembership?.roleLabel,
      activeInstitution.id,
      user?.uid,
      accessState,
    ]
  );

  const toggleGlobalModule = useCallback((moduleId: string) => {
    setDisabledModuleIds((prev) =>
      prev.includes(moduleId) ? prev.filter((id) => id !== moduleId) : [...prev, moduleId]
    );
  }, []);

  const setModuleLabelOverride = useCallback((moduleId: string, label: string) => {
    setModuleLabelOverrides((prev) => {
      const next = { ...prev };
      if (!label.trim()) {
        delete next[moduleId];
      } else {
        next[moduleId] = label.trim();
      }
      return next;
    });
  }, []);

  const getModuleDisplayTitle = useCallback(
    (moduleId: string) => {
      if (moduleLabelOverrides[moduleId]) return moduleLabelOverrides[moduleId];
      return SYSTEM_MODULES.find((m) => m.id === moduleId)?.title ?? moduleId;
    },
    [moduleLabelOverrides]
  );

  const toggleRoleModuleAccess = useCallback((role: SportProRole, moduleId: string) => {
    setRoleCustomModules((prev) => {
      const current =
        prev[role] ??
        SYSTEM_MODULES.filter((m) => m.allowedRoles.includes(role)).map((m) => m.id);
      const exists = current.includes(moduleId);
      return {
        ...prev,
        [role]: exists ? current.filter((id) => id !== moduleId) : [...current, moduleId],
      };
    });
  }, []);

  const toggleAx02ModuleAccess = useCallback(
    (ax02Code: string, moduleId: string) => {
      const profile =
        platformRoleProfiles.find((p) => p.code === ax02Code) ?? getAx02RoleProfile(ax02Code);
      if (!profile) return;
      setRoleCustomModules((prev) => {
        const current =
          prev[ax02Code] ??
          Array.from(
            getActivityCapabilityProfile({
              baseRole: profile.baseRole,
              ax02RoleCode: ax02Code,
            }).allowedModuleIds
          );
        const exists = current.includes(moduleId);
        return {
          ...prev,
          [ax02Code]: exists ? current.filter((id) => id !== moduleId) : [...current, moduleId],
        };
      });
    },
    [platformRoleProfiles]
  );

  const setRoleModulesList = useCallback((roleOrCode: string, moduleIds: string[]) => {
    const unique = Array.from(new Set(moduleIds));
    setRoleCustomModules((prev) => ({
      ...prev,
      [roleOrCode]: unique,
    }));
  }, []);

  const resetRoleModulesOverride = useCallback((roleOrCode: string) => {
    setRoleCustomModules((prev) => {
      if (!(roleOrCode in prev)) return prev;
      const next = { ...prev };
      delete next[roleOrCode];
      return next;
    });
  }, []);

  // Audit Log
  const logAudit = useCallback(
    (action: string, moduleId: string, details: string) => {
      const entry: AuditLogEntry = {
        id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        institutionId: activeInstitution.id,
        actorUid: user?.uid ?? 'system',
        actorName: user?.displayName ?? 'Sistema',
        action,
        moduleId,
        details,
        createdAt: new Date().toISOString(),
      };
      setAuditLogs((prev) => [entry, ...prev].slice(0, 150));
    },
    [activeInstitution.id, user]
  );

  // Operational Module Items CRUD (with Offline Queue support)
  const createModuleItem = useCallback(
    async (input: {
      moduleId: string;
      areaId: string;
      title: string;
      subtitle?: string;
      category?: string;
      status: string;
      metricValue?: string;
      dateStr?: string;
      mediaAttachments?: MediaAttachment[];
    }) => {
      if (!canEditContent) return '';
      const now = new Date().toISOString();
      const newItem: ModuleItem = {
        id: `item_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        institutionId: activeInstitution.id,
        moduleId: input.moduleId,
        areaId: input.areaId,
        title: input.title,
        subtitle: input.subtitle,
        category: input.category,
        status: input.status,
        metricValue: input.metricValue,
        dateStr: input.dateStr ?? now.slice(0, 10),
        createdBy: auth.currentUser?.uid ?? user?.uid ?? 'local_user',
        deleted: false,
        createdAt: now,
        updatedAt: now,
      };
      if (input.mediaAttachments && input.mediaAttachments.length > 0) {
        saveEntityMedia(newItem.id, input.mediaAttachments);
      }
      setModuleItems((prev) => [newItem, ...prev]);
      logAudit('Creación', input.moduleId, `Registro creado: ${input.title}`);

      if (offlineSimulated || !navigator.onLine) {
        setOfflineQueue((prev) => [
          ...prev,
          { id: newItem.id, label: `Crear en ${input.moduleId}: ${input.title}`, moduleId: input.moduleId, createdAt: now, payload: newItem as unknown as Record<string, unknown> },
        ]);
        return newItem.id;
      }

      if (auth.currentUser?.emailVerified) {
        try {
          await setDoc(doc(db, 'institutions', activeInstitution.id, 'module_items', newItem.id), {
            id: newItem.id,
            institutionId: activeInstitution.id,
            moduleId: input.moduleId,
            areaId: input.areaId,
            title: input.title,
            subtitle: input.subtitle ?? '',
            category: input.category ?? '',
            status: input.status,
            metricValue: input.metricValue ?? '',
            dateStr: newItem.dateStr,
            createdBy: auth.currentUser.uid,
            deleted: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch {
          const queued = { ...newItem, createdBy: auth.currentUser?.uid || newItem.createdBy };
          setOfflineQueue(prev => [...prev, { id: queued.id, label: 'Crear en ' + input.moduleId + ': ' + input.title,
            moduleId: input.moduleId, createdAt: now, payload: queued as unknown as Record<string, unknown> }]);
        }
      }
      return newItem.id;
    },
    [activeInstitution.id, user?.uid, offlineSimulated, logAudit]
  );

  const persistModulePatch = useCallback(async (itemId: string, patch: Record<string, unknown>) => {
    const uid = auth.currentUser?.uid || user?.uid;
    if (!uid) return;
    const waiting = offlineQueue.some(a => a.payload?.institutionId === activeInstitution.id &&
      (a.payload?.itemId === itemId || a.payload?.id === itemId));
    if (!waiting && auth.currentUser?.emailVerified && navigator.onLine && !offlineSimulated) {
      try {
        await updateDoc(doc(db, 'institutions', activeInstitution.id, 'module_items', itemId), {
          ...patch, updatedAt: serverTimestamp(),
        });
        return;
      } catch { /* Retain the change for a later retry. */ }
    }
    const now = new Date().toISOString();
    setOfflineQueue(prev => [...prev, {
      id: 'patch_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8),
      label: 'Actualizar registro ' + itemId, moduleId: activeModuleId, createdAt: now,
      payload: { operation: 'update', institutionId: activeInstitution.id, createdBy: uid, itemId, patch },
    }]);
  }, [activeInstitution.id, activeModuleId, user?.uid, offlineSimulated, offlineQueue]);

  const updateModuleItemStatus = useCallback(
    async (itemId: string, status: string) => {
      if (!canEditContent) return;
      setModuleItems((prev) =>
        prev.map((item) => (item.id === itemId ? { ...item, status, updatedAt: new Date().toISOString() } : item))
      );
      logAudit('Actualización', activeModuleId, `Cambio de estado a "${status}" en ${itemId}`);
      await persistModulePatch(itemId, { status });
    },
    [activeModuleId, logAudit, persistModulePatch]
  );

  const updateModuleItem = useCallback(
    async (
      itemId: string,
      patch: Partial<Pick<ModuleItem, 'title' | 'subtitle' | 'category' | 'metricValue' | 'status'>>
    ) => {
      if (!canEditContent) return;
      setModuleItems((prev) =>
        prev.map((item) =>
          item.id === itemId ? { ...item, ...patch, updatedAt: new Date().toISOString() } : item
        )
      );
      logAudit('Edición Ficha 360°', activeModuleId, `Registro actualizado (${itemId})`);
      await persistModulePatch(itemId, patch);
    },
    [activeModuleId, logAudit, persistModulePatch]
  );

  const softDeleteModuleItem = useCallback(
    async (itemId: string) => {
      if (!canEditContent) return;
      setModuleItems((prev) =>
        prev.map((item) => (item.id === itemId ? { ...item, deleted: true, updatedAt: new Date().toISOString() } : item))
      );
      logAudit('Envío a Papelera', activeModuleId, `Elemento movido a Papelera (${itemId})`);
      await persistModulePatch(itemId, { deleted: true });
    },
    [activeModuleId, logAudit, persistModulePatch]
  );

  const restoreModuleItem = useCallback(
    async (itemId: string) => {
      if (!canEditContent) return;
      setModuleItems((prev) =>
        prev.map((item) => (item.id === itemId ? { ...item, deleted: false, updatedAt: new Date().toISOString() } : item))
      );
      logAudit('Restauración', 'papelera', `Elemento restaurado desde Papelera (${itemId})`);
      await persistModulePatch(itemId, { deleted: false });
    },
    [logAudit, persistModulePatch]
  );

  const permanentlyDeleteModuleItem = useCallback(
    async (itemId: string) => {
      if (!canEditContent) return;
      setModuleItems((prev) => prev.filter((item) => item.id !== itemId));
      logAudit('Eliminación Definitiva', 'papelera', `Elemento eliminado definitivamente (${itemId})`);
      if (auth.currentUser?.emailVerified) {
        try {
          await deleteDoc(doc(db, 'institutions', activeInstitution.id, 'module_items', itemId));
        } catch {
          // Ignore if local seed
        }
      }
    },
    [activeInstitution.id, logAudit]
  );

  const purgeRetentionData = useCallback(
    (days: number) => {
      if (!canEditContent) return { deletedItemsRemoved: 0, auditLogsRemoved: 0 };
      const cutoff = days <= 0 ? Infinity : Date.now() - days * 86400000;
      let deletedItemsRemoved = 0;
      let auditLogsRemoved = 0;

      setModuleItems((prev) =>
        prev.filter((item) => {
          if (item.institutionId === activeInstitution.id && item.deleted) {
            const ts = Date.parse(item.updatedAt || item.createdAt || '');
            const expired = days <= 0 || Number.isNaN(ts) || ts < cutoff;
            if (expired) {
              deletedItemsRemoved += 1;
              return false;
            }
          }
          return true;
        })
      );

      setAuditLogs((prev) =>
        prev.filter((entry) => {
          if (days <= 0) return true;
          const ts = Date.parse(entry.createdAt);
          if (!Number.isNaN(ts) && ts < cutoff) {
            auditLogsRemoved += 1;
            return false;
          }
          return true;
        })
      );

      logAudit(
        'Limpieza de Retención',
        'configuracion',
        `Política ${days === 0 ? 'Papelera completa' : `${days} días`} aplicada.`
      );
      return { deletedItemsRemoved, auditLogsRemoved };
    },
    [activeInstitution.id, logAudit]
  );

  // Emergency Actions
  const triggerEmergencyAlert = useCallback(
    async (
      type: EmergencyType,
      title: string,
      location: string,
      mediaAttachments?: MediaAttachment[]
    ) => {
      const now = new Date().toISOString();
      const alert: EmergencyAlert = {
        id: `alr_${Date.now()}`,
        institutionId: activeInstitution.id,
        type,
        title: title.trim() || type,
        location: location.trim() || 'Sector Principal',
        status: 'active',
        emitterUid: user?.uid ?? 'local_user',
        emitterName: user?.displayName ?? 'Personal de Sede',
        createdAt: now,
        updatedAt: now,
        responses: [],
      };
      if (mediaAttachments && mediaAttachments.length > 0) {
        saveEntityMedia(alert.id, mediaAttachments);
      }
      setActiveEmergencyAlert(alert);
      setEmergencyHistory((prev) => [alert, ...prev]);
      setSirenMuted(false);
      startEmergencySiren();
      if (type === 'Paro cardíaco / RCP') {
        setCprMetronomeActive(true);
        startCprMetronome(110);
      }
      sendWsPacket('emergency:trigger', { alert });
      logAudit('Alerta de Emergencia', 'emergencias', `${type} en ${alert.location}`);
      setBaseNotifications((prev) => [
        {
          id: `not_emg_${alert.id}`,
          institutionId: activeInstitution.id,
          title: `Emergencia SOS: ${type}`,
          body: `${alert.title} · Ubicación: ${alert.location} · Emitido por ${alert.emitterName}`,
          level: 'critical',
          category: 'Seguridad & SOS',
          status: 'open',
          read: false,
          moduleId: 'emergencias',
          assignee: 'Brigada de Emergencias',
          source: 'Botón SOS Global',
          createdAt: now,
        },
        ...prev,
      ]);

      if (auth.currentUser?.emailVerified) {
        try {
          await setDoc(doc(db, 'institutions', activeInstitution.id, 'alerts', alert.id), {
            id: alert.id,
            institutionId: activeInstitution.id,
            type: alert.type,
            title: alert.title,
            location: alert.location,
            status: 'active',
            emitterUid: auth.currentUser.uid,
            emitterName: alert.emitterName,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch {
          // Broadcast via WS already succeeded
        }
      }
      return alert.id;
    },
    [activeInstitution.id, user, sendWsPacket, logAudit]
  );

  const respondToEmergency = useCallback(
    async (
      action: 'en_route' | 'acknowledged' | 'escalated' | 'resolved',
      etaMinutes?: number,
      note?: string
    ) => {
      if (!activeEmergencyAlert) return;
      const responderName = user?.displayName ?? 'Brigadista';
      const now = new Date().toISOString();
      const updated: EmergencyAlert = {
        ...activeEmergencyAlert,
        status: action,
        lastResponderName: responderName,
        etaMinutes: etaMinutes ?? activeEmergencyAlert.etaMinutes,
        responderNote: note ?? activeEmergencyAlert.responderNote,
        updatedAt: now,
        responses: [
          ...activeEmergencyAlert.responses,
          { responderName, action, etaMinutes, note, at: now },
        ],
      };

      setEmergencyHistory((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      sendWsPacket('emergency:respond', { alert: updated });

      if (action === 'resolved') {
        setActiveEmergencyAlert(null);
        stopEmergencySiren();
        stopCprMetronome();
        setCprMetronomeActive(false);
        logAudit('Cierre de Emergencia', 'emergencias', `Incidente resuelto por ${responderName}`);
      } else {
        setActiveEmergencyAlert(updated);
        playResponderPing();
        setResponderBanner(
          `${responderName}: ${action === 'en_route' ? `En camino (${etaMinutes ?? 2} min)` : action === 'escalated' ? 'Refuerzos solicitados' : 'Lectura confirmada'}${note ? ` — "${note}"` : ''}`
        );
        window.setTimeout(() => setResponderBanner(null), 8000);
      }

      if (auth.currentUser?.emailVerified) {
        try {
          await updateDoc(doc(db, 'institutions', activeInstitution.id, 'alerts', updated.id), {
            status: action,
            lastResponderName: responderName,
            ...(typeof etaMinutes === 'number' ? { etaMinutes } : {}),
            ...(note ? { responderNote: note } : {}),
            updatedAt: serverTimestamp(),
          });
        } catch {
          // Handled via WS
        }
      }
    },
    [activeEmergencyAlert, activeInstitution.id, user, sendWsPacket, logAudit]
  );

  const toggleSirenMute = useCallback(() => {
    setSirenMuted((prev) => {
      const next = !prev;
      if (next) stopEmergencySiren();
      else if (activeEmergencyAlert) startEmergencySiren();
      return next;
    });
  }, [activeEmergencyAlert]);

  const toggleCprMetronome = useCallback(() => {
    setCprMetronomeActive((prev) => {
      const next = !prev;
      if (next) startCprMetronome(110);
      else stopCprMetronome();
      return next;
    });
  }, []);

  // Chat & Calls
  const sendChatMessage = useCallback(
    async (
      channelId: string,
      body: string,
      opts?: { attachmentName?: string; isVoiceNote?: boolean; mediaAttachments?: MediaAttachment[] }
    ) => {
      const hasMedia = Boolean(opts?.mediaAttachments && opts.mediaAttachments.length > 0);
      if (!body.trim() && !hasMedia) return;
      const msg: ChatMessage = {
        id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        institutionId: activeInstitution.id,
        channelId,
        senderUid: user?.uid ?? 'local_user',
        senderName: user?.displayName ?? 'Usuario',
        senderRole: effectiveRole,
        body: body.trim() || (hasMedia ? `Adjunto multimedia (${opts?.mediaAttachments?.length})` : ''),
        attachmentName: opts?.attachmentName,
        isVoiceNote: opts?.isVoiceNote,
        createdAt: new Date().toISOString(),
      };
      if (hasMedia && opts?.mediaAttachments) {
        saveEntityMedia(msg.id, opts.mediaAttachments);
      }
      setChatMessages((prev) => [...prev, msg]);
      sendWsPacket('chat:send', { message: msg });

      if (auth.currentUser?.emailVerified) {
        try {
          await setDoc(doc(db, 'institutions', activeInstitution.id, 'messages', msg.id), {
            id: msg.id,
            institutionId: activeInstitution.id,
            channelId,
            senderUid: auth.currentUser.uid,
            senderName: msg.senderName,
            senderRole: msg.senderRole,
            body: msg.body,
            createdAt: serverTimestamp(),
          });
        } catch {
          // Broadcast via WS
        }
      }
    },
    [activeInstitution.id, user, effectiveRole, sendWsPacket]
  );

  const startCall = useCallback((mode: 'audio' | 'video', peerName: string, channelId: string) => {
    setCallOverlay({
      active: true,
      mode,
      peerName,
      channelId,
      status: 'calling',
      muted: false,
      cameraOff: mode === 'audio',
      startedAt: Date.now(),
    });
    window.setTimeout(() => {
      setCallOverlay((prev) => (prev.active ? { ...prev, status: 'connected' } : prev));
    }, 1200);
  }, []);

  const endCall = useCallback(() => {
    setCallOverlay((prev) => ({ ...prev, active: false }));
  }, []);

  const toggleCallMute = useCallback(() => {
    setCallOverlay((prev) => ({ ...prev, muted: !prev.muted }));
  }, []);

  const toggleCallCamera = useCallback(() => {
    setCallOverlay((prev) => ({ ...prev, cameraOff: !prev.cameraOff }));
  }, []);

  // Google Drive Connect
  const connectGoogleDrive = useCallback(async () => {
    const res = await signInWithGoogleWorkspace();
    setDriveAccessToken(res.accessToken);
  }, []);

  const disconnectGoogleDrive = useCallback(() => {
    clearCachedDriveToken();
    setDriveAccessToken(null);
  }, []);

  const syncOfflineQueue = useCallback(() => {
    if (syncingOfflineQueueRef.current || !auth.currentUser?.emailVerified || !navigator.onLine) return;
    const uid = auth.currentUser.uid;
    const pending = offlineQueue.filter(action =>
      action.payload?.institutionId === activeInstitution.id && action.payload?.createdBy === uid);
    if (pending.length > 0) {
      setOfflineSimulated(false);
      syncingOfflineQueueRef.current = true;
      setSyncingOfflineQueue(true);
      void (async () => {
        const sent = new Set<string>();
        for (const action of pending) {
          if (action.payload?.operation === 'update') {
            const { itemId, patch } = action.payload;
            if (typeof itemId !== 'string' || !patch || typeof patch !== 'object') break;
            try {
              await updateDoc(doc(db, 'institutions', activeInstitution.id, 'module_items', itemId), {
                ...patch, updatedAt: serverTimestamp(),
              });
              sent.add(action.id);
            } catch { break; }
            continue;
          }
          const p = action.payload as Partial<ModuleItem> | undefined;
          if (!p?.id || !p.institutionId || !p.moduleId || !p.areaId || !p.title || !p.status) break;
          try {
            await setDoc(doc(db, 'institutions', p.institutionId, 'module_items', p.id), {
              id: p.id,
              institutionId: p.institutionId,
              moduleId: p.moduleId,
              areaId: p.areaId,
              title: p.title,
              subtitle: p.subtitle ?? '',
              category: p.category ?? '',
              status: p.status,
              metricValue: p.metricValue ?? '',
              dateStr: p.dateStr ?? new Date().toISOString().slice(0, 10),
              createdBy: auth.currentUser?.uid ?? p.createdBy ?? 'local_user',
              deleted: false,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            sent.add(action.id);
          } catch { break; /* Keep this and later operations for a retry in order. */ }
        }
        setOfflineQueue(prev => prev.filter(action => !sent.has(action.id)));
        syncingOfflineQueueRef.current = false;
        setSyncingOfflineQueue(false);
        logAudit(
          'Sincronización Offline',
          'sistema',
          `Cola offline sincronizada (${sent.size}/${pending.length} operaciones enviadas a la nube).`
        );
      })();
      return;
    }
    setOfflineSimulated(false);
  }, [offlineQueue, activeInstitution.id, logAudit]);

  const updateUserNotifPrefs = useCallback(
    (patch: Partial<UserNotificationPreferences>) => {
      commitUserNotifState((prev) => ({
        ...prev,
        prefs: {
          ...prev.prefs,
          ...patch,
          updatedAtISO: new Date().toISOString(),
        },
      }));
    },
    [commitUserNotifState]
  );

  const resetUserNotifPrefs = useCallback(() => {
    commitUserNotifState((prev) => ({
      ...prev,
      prefs: {
        ...DEFAULT_USER_NOTIFICATION_PREFERENCES,
        updatedAtISO: new Date().toISOString(),
      },
      ruleOverrides: {},
    }));
  }, [commitUserNotifState]);

  const playTestNotificationChime = useCallback(
    (level: 'info' | 'warning' | 'critical' = 'info') => {
      playNotificationChime(level, userNotifPrefs.soundVolume);
    },
    [userNotifPrefs.soundVolume]
  );

  const markAllNotificationsRead = useCallback(() => {
    const nowIso = new Date().toISOString();
    commitUserNotifState((prev) => {
      const nextOverrides = { ...prev.overrides };
      for (const n of notifications) {
        if (!n.archived && n.status !== 'resolved') {
          nextOverrides[n.id] = {
            ...nextOverrides[n.id],
            read: true,
            updatedAtISO: nowIso,
          };
        }
      }
      const nextReminders = prev.personalReminders.map((r) =>
        r.archived || r.status === 'resolved' ? r : { ...r, read: true }
      );
      return {
        ...prev,
        overrides: nextOverrides,
        personalReminders: nextReminders,
      };
    });
  }, [commitUserNotifState, notifications]);

  const markNotificationRead = useCallback(
    (id: string, read?: boolean) => {
      const current = notifications.find((n) => n.id === id);
      const nextRead = typeof read === 'boolean' ? read : !(current?.read ?? false);
      const nowIso = new Date().toISOString();
      commitUserNotifState((prev) => ({
        ...prev,
        overrides: {
          ...prev.overrides,
          [id]: {
            ...prev.overrides[id],
            read: nextRead,
            updatedAtISO: nowIso,
          },
        },
        personalReminders: prev.personalReminders.map((r) =>
          r.id === id ? { ...r, read: nextRead } : r
        ),
      }));
    },
    [commitUserNotifState, notifications]
  );

  const togglePinNotification = useCallback(
    (id: string) => {
      const current = notifications.find((n) => n.id === id);
      const nextPinned = !(current?.pinned ?? false);
      const nowIso = new Date().toISOString();
      commitUserNotifState((prev) => ({
        ...prev,
        overrides: {
          ...prev.overrides,
          [id]: {
            ...prev.overrides[id],
            pinned: nextPinned,
            updatedAtISO: nowIso,
          },
        },
        personalReminders: prev.personalReminders.map((r) =>
          r.id === id ? { ...r, pinned: nextPinned } : r
        ),
      }));
    },
    [commitUserNotifState, notifications]
  );

  const snoozeNotification = useCallback(
    (id: string, presetOrIso: SnoozePreset | string) => {
      const presets: SnoozePreset[] = ['15m', '1h', '2h', '4h', 'tomorrow_9am'];
      const snoozedUntilISO = presets.includes(presetOrIso as SnoozePreset)
        ? computeSnoozeUntilISO(presetOrIso as SnoozePreset)
        : presetOrIso;
      const nowIso = new Date().toISOString();
      commitUserNotifState((prev) => ({
        ...prev,
        overrides: {
          ...prev.overrides,
          [id]: {
            ...prev.overrides[id],
            status: 'snoozed',
            snoozedUntilISO,
            read: true,
            updatedAtISO: nowIso,
          },
        },
        personalReminders: prev.personalReminders.map((r) =>
          r.id === id ? { ...r, status: 'snoozed', snoozedUntilISO, read: true } : r
        ),
      }));
    },
    [commitUserNotifState]
  );

  const unsnoozeNotification = useCallback(
    (id: string) => {
      const nowIso = new Date().toISOString();
      commitUserNotifState((prev) => ({
        ...prev,
        overrides: {
          ...prev.overrides,
          [id]: {
            ...prev.overrides[id],
            status: 'open',
            snoozedUntilISO: undefined,
            snoozedUntil: undefined,
            updatedAtISO: nowIso,
          },
        },
        personalReminders: prev.personalReminders.map((r) =>
          r.id === id ? { ...r, status: 'open', snoozedUntilISO: undefined, snoozedUntil: undefined } : r
        ),
      }));
    },
    [commitUserNotifState]
  );

  const archiveNotification = useCallback(
    (id: string, archived?: boolean) => {
      const current = notifications.find((n) => n.id === id);
      const nextArchived = typeof archived === 'boolean' ? archived : !(current?.archived ?? false);
      const nowIso = new Date().toISOString();
      commitUserNotifState((prev) => ({
        ...prev,
        overrides: {
          ...prev.overrides,
          [id]: {
            ...prev.overrides[id],
            archived: nextArchived,
            read: nextArchived ? true : prev.overrides[id]?.read,
            updatedAtISO: nowIso,
          },
        },
        personalReminders: prev.personalReminders.map((r) =>
          r.id === id ? { ...r, archived: nextArchived, read: nextArchived ? true : r.read } : r
        ),
      }));
    },
    [commitUserNotifState, notifications]
  );

  const saveNotificationPersonalNote = useCallback(
    (id: string, note: string, tags?: string[]) => {
      const nowIso = new Date().toISOString();
      const cleanNote = note.trim().slice(0, 600);
      commitUserNotifState((prev) => ({
        ...prev,
        overrides: {
          ...prev.overrides,
          [id]: {
            ...prev.overrides[id],
            personalNote: cleanNote,
            ...(tags !== undefined ? { tags: tags.slice(0, 8) } : {}),
            updatedAtISO: nowIso,
          },
        },
        personalReminders: prev.personalReminders.map((r) =>
          r.id === id
            ? {
                ...r,
                personalNote: cleanNote,
                ...(tags !== undefined ? { tags: tags.slice(0, 8) } : {}),
              }
            : r
        ),
      }));
    },
    [commitUserNotifState]
  );

  const createPersonalReminder = useCallback(
    (input: {
      title: string;
      body: string;
      level?: 'info' | 'warning' | 'critical';
      category?: AlertCategory;
      moduleId?: string;
      dueAtISO?: string;
    }) => {
      const id = `rem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const reminder = {
        id,
        institutionId: currentNotifInstId,
        userId: currentNotifUserId,
        title: input.title.trim(),
        body: input.body.trim(),
        level: input.level ?? 'info',
        category: input.category ?? 'Sistema',
        moduleId: input.moduleId,
        dueAtISO: input.dueAtISO,
        pinned: true,
        read: false,
        status: 'open' as AlertStatus,
        archived: false,
        createdAt: new Date().toISOString(),
      };
      commitUserNotifState((prev) => ({
        ...prev,
        personalReminders: [reminder, ...prev.personalReminders].slice(0, 100),
      }));
      return id;
    },
    [commitUserNotifState, currentNotifInstId, currentNotifUserId]
  );

  const deletePersonalReminder = useCallback(
    (id: string) => {
      commitUserNotifState((prev) => {
        const nextOverrides = { ...prev.overrides };
        delete nextOverrides[id];
        return {
          ...prev,
          overrides: nextOverrides,
          personalReminders: prev.personalReminders.filter((r) => r.id !== id),
        };
      });
    },
    [commitUserNotifState]
  );

  const updatePersonalRuleOverride = useCallback(
    (ruleId: string, patch: Partial<UserAlertRuleOverride>) => {
      const nowIso = new Date().toISOString();
      commitUserNotifState((prev) => ({
        ...prev,
        ruleOverrides: {
          ...prev.ruleOverrides,
          [ruleId]: {
            ...prev.ruleOverrides[ruleId],
            ...patch,
            updatedAtISO: nowIso,
          },
        },
      }));
    },
    [commitUserNotifState]
  );

  const updateNotificationStatus = useCallback(
    (
      id: string,
      status: AlertStatus,
      opts?: { assignee?: string; resolutionNote?: string; snoozedUntil?: string }
    ) => {
      const nowIso = new Date().toISOString();
      const snoozeISO =
        status === 'snoozed'
          ? opts?.snoozedUntil && !Number.isNaN(Date.parse(opts.snoozedUntil))
            ? opts.snoozedUntil
            : computeSnoozeUntilISO('2h')
          : undefined;

      // Per-user status & read state isolation
      commitUserNotifState((prev) => ({
        ...prev,
        overrides: {
          ...prev.overrides,
          [id]: {
            ...prev.overrides[id],
            status,
            read: status === 'resolved' || status === 'acknowledged' || status === 'snoozed' ? true : prev.overrides[id]?.read,
            ...(snoozeISO !== undefined ? { snoozedUntilISO: snoozeISO } : {}),
            ...(status !== 'snoozed' ? { snoozedUntilISO: undefined, snoozedUntil: undefined } : {}),
            updatedAtISO: nowIso,
          },
        },
        personalReminders: prev.personalReminders.map((r) =>
          r.id === id
            ? {
                ...r,
                status,
                read: status === 'resolved' || status === 'acknowledged' || status === 'snoozed' ? true : r.read,
                ...(snoozeISO !== undefined ? { snoozedUntilISO: snoozeISO } : {}),
              }
            : r
        ),
      }));

      // Shared operational metadata (assignee / resolution note) if supplied
      if (opts?.assignee !== undefined || opts?.resolutionNote !== undefined) {
        setBaseNotifications((prev) =>
          prev.map((n) => {
            if (n.id !== id) return n;
            return {
              ...n,
              ...(opts?.assignee !== undefined ? { assignee: opts.assignee } : {}),
              ...(opts?.resolutionNote !== undefined ? { resolutionNote: opts.resolutionNote } : {}),
            };
          })
        );
      }

      logAudit(
        'Gestión de Alerta',
        'alertas',
        `Alerta ${id} actualizada por ${user?.displayName || 'Usuario'} a estado "${status}"${opts?.assignee ? ` (${opts.assignee})` : ''}.`
      );
    },
    [commitUserNotifState, logAudit, user?.displayName]
  );

  const addNotification = useCallback(
    (input: {
      title: string;
      body: string;
      level: 'info' | 'warning' | 'critical';
      category?: AlertCategory;
      moduleId?: string;
      assignee?: string;
      source?: string;
      dueDate?: string;
      targetUserId?: string;
      targetRole?: string;
      mediaAttachments?: MediaAttachment[];
    }) => {
      const created: AppNotification = {
        id: `not_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        institutionId: activeInstitution.id,
        title: input.title.trim(),
        body: input.body.trim(),
        level: input.level,
        category: input.category ?? 'Sistema',
        status: 'open',
        read: false,
        moduleId: input.moduleId,
        assignee: input.assignee || user?.displayName || 'Sin asignar',
        source: input.source || `Emisión manual (${user?.displayName ?? 'Comando'})`,
        dueDate: input.dueDate,
        targetUserId: input.targetUserId,
        targetRole: input.targetRole,
        createdAt: new Date().toISOString(),
      };
      if (input.mediaAttachments && input.mediaAttachments.length > 0) {
        saveEntityMedia(created.id, input.mediaAttachments);
      }
      setBaseNotifications((prev) => [created, ...prev]);

      // Notify sound & desktop only if targeted to this user (or general) and not muted / DND
      const forCurrentUser = !created.targetUserId || created.targetUserId === currentNotifUserId;
      const mutedCategory = userNotifPrefs.mutedCategories.includes(created.category ?? 'Sistema');
      const mutedModule = Boolean(created.moduleId && userNotifPrefs.mutedModules.includes(created.moduleId));
      if (forCurrentUser && !isQuietHoursNow && !mutedCategory && !mutedModule) {
        if (userNotifPrefs.soundEnabled) {
          playNotificationChime(created.level, userNotifPrefs.soundVolume);
        }
        if (userNotifPrefs.desktopNotificationsEnabled) {
          tryShowDesktopNotification(created.title, created.body);
        }
      }

      logAudit('Nueva Alerta', 'alertas', `Alerta "${created.title}" (${created.level}) emitida.`);
      return created.id;
    },
    [
      activeInstitution.id,
      user?.displayName,
      currentNotifUserId,
      userNotifPrefs.mutedCategories,
      userNotifPrefs.mutedModules,
      userNotifPrefs.soundEnabled,
      userNotifPrefs.soundVolume,
      userNotifPrefs.desktopNotificationsEnabled,
      isQuietHoursNow,
      logAudit,
    ]
  );

  const dismissNotification = useCallback(
    (id: string) => {
      const nowIso = new Date().toISOString();
      commitUserNotifState((prev) => ({
        ...prev,
        overrides: {
          ...prev.overrides,
          [id]: {
            ...prev.overrides[id],
            dismissed: true,
            read: true,
            updatedAtISO: nowIso,
          },
        },
        personalReminders: prev.personalReminders.filter((r) => r.id !== id),
      }));
      logAudit('Descarte Personal de Alerta', 'alertas', `Alerta ${id} ocultada en bandeja personal.`);
    },
    [commitUserNotifState, logAudit]
  );

  const bulkUpdateNotifications = useCallback(
    (
      ids: string[],
      patch: { read?: boolean; status?: AlertStatus; archived?: boolean; pinned?: boolean }
    ) => {
      const idSet = new Set(ids);
      const nowIso = new Date().toISOString();
      commitUserNotifState((prev) => {
        const nextOverrides = { ...prev.overrides };
        for (const id of ids) {
          nextOverrides[id] = {
            ...nextOverrides[id],
            ...(patch.read !== undefined ? { read: patch.read } : {}),
            ...(patch.archived !== undefined ? { archived: patch.archived } : {}),
            ...(patch.pinned !== undefined ? { pinned: patch.pinned } : {}),
            ...(patch.status !== undefined
              ? {
                  status: patch.status,
                  read: patch.status === 'resolved' || patch.status === 'acknowledged' ? true : nextOverrides[id]?.read,
                }
              : {}),
            updatedAtISO: nowIso,
          };
        }
        const nextReminders = prev.personalReminders.map((r) => {
          if (!idSet.has(r.id)) return r;
          return {
            ...r,
            ...(patch.read !== undefined ? { read: patch.read } : {}),
            ...(patch.archived !== undefined ? { archived: patch.archived } : {}),
            ...(patch.pinned !== undefined ? { pinned: patch.pinned } : {}),
            ...(patch.status !== undefined
              ? { status: patch.status, read: patch.status === 'resolved' ? true : r.read }
              : {}),
          };
        });
        return {
          ...prev,
          overrides: nextOverrides,
          personalReminders: nextReminders,
        };
      });
      logAudit('Acción Masiva Alertas', 'alertas', `${ids.length} alertas actualizadas en bandeja personal.`);
    },
    [commitUserNotifState, logAudit]
  );

  const toggleAlertRule = useCallback(
    (ruleId: string) => {
      const current = alertRules.find((r) => r.id === ruleId);
      const nextEnabled = !(current?.enabled ?? true);
      updatePersonalRuleOverride(ruleId, { enabled: nextEnabled });
      logAudit('Regla Personal de Alerta', 'alertas', `Regla ${ruleId} ${nextEnabled ? 'activada' : 'pausada'} para ${user?.displayName || 'usuario'}.`);
    },
    [alertRules, updatePersonalRuleOverride, logAudit, user?.displayName]
  );

  const dismissPostLoginFeeAlert = useCallback(() => setPostLoginFeeAlertOpen(false), []);
  const openSmartQR = useCallback((payload: SmartQRPayload) => setActiveSmartQR(payload), []);
  const closeSmartQR = useCallback(() => setActiveSmartQR(null), []);
  const requestDoubleConfirm = useCallback(
    (req: SportProContextValue['doubleConfirmRequest']) => setDoubleConfirmRequest(req),
    []
  );
  const closeDoubleConfirm = useCallback(() => setDoubleConfirmRequest(null), []);

  const canGoBack = navHistory.index > 0;
  const canGoForward = navHistory.index < navHistory.stack.length - 1;
  const driveConnected = Boolean(driveAccessToken);

  const value = useMemo<SportProContextValue>(
    () => ({
      user,
      authLoading,
      institutions,
      activeInstitution,
      activeOrgProfile,
      activeMembership,
      activeAx02Role,
      platformOrgProfiles,
      platformRoleProfiles,
      updatePlatformOrgProfile,
      updatePlatformRoleProfile,
      hasAx02Permission,
      switchInstitution,
      linkMembershipToInstitution,
      addBranchToInstitution,
      loginWithGoogle,
      loginWithFirebaseEmail,
      loginAsSuperadmin,
      loginWithRegisteredAccount,
      loginWithCredential,
      registerAccount,
      membershipPlans,
      updateMembershipPlans,
      pendingRegistrationsCount,
      pendingApprovalAlert,
      dismissPendingApprovalAlert,
      refreshPendingRegistrationsCount,
      sendPasswordRecovery,
      updateUserProfile,
      logout,
      purgeInMemoryContextData,
      postLoginFeeAlertOpen,
      dismissPostLoginFeeAlert,

      activeSmartQR,
      openSmartQR,
      closeSmartQR,

      activeModuleId,
      navigateTo,
      moduleHandoff,
      navigateWithContext,
      clearModuleHandoff,
      goBack,
      goForward,
      canGoBack,
      canGoForward,
      recentModuleIds,
      favoriteModuleIds,
      toggleFavorite,
      recentFunctions,
      favoriteFunctionIds,
      toggleFavoriteFunction,
      recordFunctionVisit,
      leftSidebarCollapsed,
      setLeftSidebarCollapsed,
      rightSidebarExpanded,
      setRightSidebarExpanded,
      wingOpen,
      setWingOpen,
      wingTab,
      setWingTab,
      mobileDrawerOpen,
      setMobileDrawerOpen,
      focusMode,
      setFocusMode,
      studioMode,
      setStudioMode,
      theme,
      toggleTheme,
      lightAppearance,
      setLightAppearance,
      transitionMode,
      setTransitionMode,

      effectiveRole,
      canSwitchRole,
      canEditContent,
      simulatedRole,
      setSimulatedRole,
      simulatedAx02Code,
      setSimulatedAx02Code,
      isModuleAllowed,
      roleCustomModules,
      toggleRoleModuleAccess,
      toggleAx02ModuleAccess,
      setRoleModulesList,
      resetRoleModulesOverride,
      userModuleOverrides,
      setUserModuleOverrides,
      disabledModuleIds,
      toggleGlobalModule,
      moduleLabelOverrides,
      setModuleLabelOverride,
      getModuleDisplayTitle,
      updateActiveInstitution,
      addInstitution,
      updateInstitutionById,

      moduleHubOpen,
      setModuleHubOpen,
      commandPaletteOpen,
      setCommandPaletteOpen,
      jornada360Open,
      setJornada360Open,
      quickDrawerOpen,
      setQuickDrawerOpen,
      quickAttendanceOpen,
      setQuickAttendanceOpen,
      quickEnrollmentOpen,
      setQuickEnrollmentOpen,
      quickApprovalsOpen,
      setQuickApprovalsOpen,
      aiDrawerOpen,
      setAiDrawerOpen,
      calculatorsOpen,
      setCalculatorsOpen,
      signaturePadOpen,
      setSignaturePadOpen,
      lastSignatureDataUrl,
      setLastSignatureDataUrl,
      qrScannerOpen,
      setQrScannerOpen,
      transitionsModalOpen,
      setTransitionsModalOpen,
      lightEditorOpen,
      setLightEditorOpen,
      dashboardCustomizerOpen,
      setDashboardCustomizerOpen,
      dashboardWidgets,
      setDashboardWidgets,
      userPermissionsModalOpen,
      setUserPermissionsModalOpen,
      backupOfflineModalOpen,
      setBackupOfflineModalOpen,
      gymTvModalOpen,
      setGymTvModalOpen,
      notificationsDrawerOpen,
      setNotificationsDrawerOpen,

      doubleConfirmRequest,
      requestDoubleConfirm,
      closeDoubleConfirm,

      activeEmergencyAlert,
      emergencyHistory,
      sirenMuted,
      toggleSirenMute,
      cprMetronomeActive,
      toggleCprMetronome,
      triggerEmergencyAlert,
      respondToEmergency,
      responderBanner,

      chatMessages,
      sendChatMessage,
      callOverlay,
      startCall,
      endCall,
      toggleCallMute,
      toggleCallCamera,

      moduleItems,
      createModuleItem,
      updateModuleItemStatus,
      updateModuleItem,
      softDeleteModuleItem,
      restoreModuleItem,
      permanentlyDeleteModuleItem,
      purgeRetentionData,
      auditLogs,
      logAudit,
      notifications,
      alertRules,
      unreadNotificationsCount,
      userNotifPrefs,
      isQuietHoursNow,
      alertCenterInitialTab,
      setAlertCenterInitialTab,
      updateUserNotifPrefs,
      resetUserNotifPrefs,
      togglePinNotification,
      snoozeNotification,
      unsnoozeNotification,
      archiveNotification,
      saveNotificationPersonalNote,
      createPersonalReminder,
      deletePersonalReminder,
      updatePersonalRuleOverride,
      playTestNotificationChime,
      markAllNotificationsRead,
      markNotificationRead,
      updateNotificationStatus,
      addNotification,
      dismissNotification,
      bulkUpdateNotifications,
      toggleAlertRule,

      driveConnected,
      driveAccessToken,
      connectGoogleDrive,
      disconnectGoogleDrive,

      stopwatchRunning,
      stopwatchMs,
      stopwatchLaps,
      toggleStopwatch,
      resetStopwatch,
      addStopwatchLap,
      hiitRunning,
      hiitPhase,
      hiitSecondsLeft,
      hiitRound,
      hiitTotalRounds,
      hiitWorkSec,
      hiitRestSec,
      setHiitConfig,
      toggleHiit,
      resetHiit,
      quickNotes,
      addQuickNote,
      deleteQuickNote,
      aiRemainingQuota,
      aiDailyLimit,
      setAiQuotaState,
      playlist,
      currentTrack,
      musicPlaying,
      musicVolume,
      musicMuted,
      musicShuffle,
      musicRepeat,
      musicPlaybackRate,
      musicProgressSec,
      musicDurationSec,
      musicSeekRequest,
      toggleMusicPlay,
      setMusicPlayingState,
      selectTrack,
      playExternalTrack,
      nextTrack,
      prevTrack,
      seekMusicBy,
      seekMusicTo,
      setMusicVolume,
      adjustMusicVolume,
      toggleMusicMute,
      toggleMusicShuffle,
      cycleMusicRepeat,
      setMusicPlaybackRate,
      setMusicTimeSnapshot,
      addPlaylistTrack,
      removePlaylistTrack,
      movePlaylistTrack,
      playNextInQueue,
      appendTrackToQueue,
      clearPlaylistQueue,
      replacePlaylist,
      favoriteTracks,
      toggleFavoriteTrack,
      isTrackFavorite,
      musicSleepRemainingSec,
      setMusicSleepTimer,
      musicDucking,
      toggleMusicDucking,
      musicPipMinimized,
      setMusicPipMinimized,
      offlineSimulated,
      setOfflineSimulated,
      offlineQueue,
      syncingOfflineQueue,
      syncOfflineQueue,
      wsConnected,
      onlinePeersCount,
      sendWsPacket,
    }),
    [
      user,
      authLoading,
      institutions,
      activeInstitution,
      activeOrgProfile,
      activeMembership,
      activeAx02Role,
      platformOrgProfiles,
      platformRoleProfiles,
      updatePlatformOrgProfile,
      updatePlatformRoleProfile,
      hasAx02Permission,
      switchInstitution,
      linkMembershipToInstitution,
      addBranchToInstitution,
      loginWithGoogle,
      loginWithFirebaseEmail,
      loginAsSuperadmin,
      loginWithCredential,
      registerAccount,
      membershipPlans,
      updateMembershipPlans,
      pendingRegistrationsCount,
      pendingApprovalAlert,
      dismissPendingApprovalAlert,
      refreshPendingRegistrationsCount,
      sendPasswordRecovery,
      updateUserProfile,
      logout,
      purgeInMemoryContextData,
      postLoginFeeAlertOpen,
      dismissPostLoginFeeAlert,
      activeSmartQR,
      openSmartQR,
      closeSmartQR,
      activeModuleId,
      navigateTo,
      moduleHandoff,
      navigateWithContext,
      clearModuleHandoff,
      goBack,
      goForward,
      canGoBack,
      canGoForward,
      recentModuleIds,
      favoriteModuleIds,
      toggleFavorite,
      recentFunctions,
      favoriteFunctionIds,
      toggleFavoriteFunction,
      recordFunctionVisit,
      leftSidebarCollapsed,
      rightSidebarExpanded,
      wingOpen,
      wingTab,
      mobileDrawerOpen,
      focusMode,
      studioMode,
      theme,
      toggleTheme,
      lightAppearance,
      transitionMode,
      effectiveRole,
      canSwitchRole,
      canEditContent,
      simulatedRole,
      setSimulatedRole,
      simulatedAx02Code,
      setSimulatedAx02Code,
      isModuleAllowed,
      roleCustomModules,
      toggleRoleModuleAccess,
      toggleAx02ModuleAccess,
      setRoleModulesList,
      resetRoleModulesOverride,
      userModuleOverrides,
      disabledModuleIds,
      toggleGlobalModule,
      moduleLabelOverrides,
      setModuleLabelOverride,
      getModuleDisplayTitle,
      updateActiveInstitution,
      addInstitution,
      updateInstitutionById,
      moduleHubOpen,
      commandPaletteOpen,
      jornada360Open,
      quickDrawerOpen,
      quickAttendanceOpen,
      quickEnrollmentOpen,
      quickApprovalsOpen,
      aiDrawerOpen,
      calculatorsOpen,
      signaturePadOpen,
      lastSignatureDataUrl,
      qrScannerOpen,
      transitionsModalOpen,
      lightEditorOpen,
      dashboardCustomizerOpen,
      dashboardWidgets,
      userPermissionsModalOpen,
      backupOfflineModalOpen,
      gymTvModalOpen,
      notificationsDrawerOpen,
      doubleConfirmRequest,
      requestDoubleConfirm,
      closeDoubleConfirm,
      activeEmergencyAlert,
      emergencyHistory,
      sirenMuted,
      toggleSirenMute,
      cprMetronomeActive,
      toggleCprMetronome,
      triggerEmergencyAlert,
      respondToEmergency,
      responderBanner,
      chatMessages,
      sendChatMessage,
      callOverlay,
      startCall,
      endCall,
      toggleCallMute,
      toggleCallCamera,
      moduleItems,
      createModuleItem,
      updateModuleItemStatus,
      updateModuleItem,
      softDeleteModuleItem,
      restoreModuleItem,
      permanentlyDeleteModuleItem,
      purgeRetentionData,
      auditLogs,
      logAudit,
      notifications,
      alertRules,
      unreadNotificationsCount,
      userNotifPrefs,
      isQuietHoursNow,
      alertCenterInitialTab,
      updateUserNotifPrefs,
      resetUserNotifPrefs,
      togglePinNotification,
      snoozeNotification,
      unsnoozeNotification,
      archiveNotification,
      saveNotificationPersonalNote,
      createPersonalReminder,
      deletePersonalReminder,
      updatePersonalRuleOverride,
      playTestNotificationChime,
      markAllNotificationsRead,
      markNotificationRead,
      updateNotificationStatus,
      addNotification,
      dismissNotification,
      bulkUpdateNotifications,
      toggleAlertRule,
      driveConnected,
      driveAccessToken,
      connectGoogleDrive,
      disconnectGoogleDrive,
      stopwatchRunning,
      stopwatchMs,
      stopwatchLaps,
      toggleStopwatch,
      resetStopwatch,
      addStopwatchLap,
      hiitRunning,
      hiitPhase,
      hiitSecondsLeft,
      hiitRound,
      hiitTotalRounds,
      hiitWorkSec,
      hiitRestSec,
      setHiitConfig,
      toggleHiit,
      resetHiit,
      quickNotes,
      addQuickNote,
      deleteQuickNote,
      aiRemainingQuota,
      aiDailyLimit,
      playlist,
      currentTrack,
      musicPlaying,
      musicVolume,
      musicMuted,
      musicShuffle,
      musicRepeat,
      musicPlaybackRate,
      musicProgressSec,
      musicDurationSec,
      musicSeekRequest,
      toggleMusicPlay,
      setMusicPlayingState,
      selectTrack,
      playExternalTrack,
      nextTrack,
      prevTrack,
      seekMusicBy,
      seekMusicTo,
      adjustMusicVolume,
      toggleMusicMute,
      toggleMusicShuffle,
      cycleMusicRepeat,
      setMusicPlaybackRate,
      setMusicTimeSnapshot,
      addPlaylistTrack,
      removePlaylistTrack,
      movePlaylistTrack,
      playNextInQueue,
      appendTrackToQueue,
      clearPlaylistQueue,
      replacePlaylist,
      favoriteTracks,
      toggleFavoriteTrack,
      isTrackFavorite,
      musicSleepRemainingSec,
      setMusicSleepTimer,
      musicDucking,
      toggleMusicDucking,
      musicPipMinimized,
      offlineSimulated,
      offlineQueue,
      syncingOfflineQueue,
      syncOfflineQueue,
      wsConnected,
      onlinePeersCount,
      sendWsPacket,
    ]
  );

  return <SportProContext.Provider value={value}>{children}</SportProContext.Provider>;
};

export function useSportPro() {
  const ctx = useContext(SportProContext);
  if (!ctx) throw new Error('useSportPro must be used inside SportProProvider');
  return ctx;
}

export { ALL_ROLES };
