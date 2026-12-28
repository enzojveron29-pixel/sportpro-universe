import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import { AlertCategory, AlertRule, AppNotification } from '../types/sportpro';
import {
  createDefaultUserNotificationState,
  DEFAULT_USER_NOTIFICATION_PREFERENCES,
  EffectiveAlertRule,
  EffectiveNotification,
  NotificationGroupMode,
  SnoozePreset,
  UserAlertRuleOverride,
  UserNotificationOverride,
  UserNotificationPreferences,
  UserNotificationStateDoc,
  UserPersonalReminder,
} from '../types/notifications';

const STORAGE_PREFIX = 'sportpro_notif_state_v2';

function getStorageSafe(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function sanitizeNotifFirestoreId(raw: string): string {
  const clean = String(raw || 'global')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 120);
  return clean || 'global';
}

function isVerifiedFirebaseSession(expectedUid?: string): boolean {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  if (expectedUid && user.uid !== expectedUid) return false;
  return true;
}

export function buildUserNotifStorageKey(userId: string, institutionId: string): string {
  return `${STORAGE_PREFIX}::${userId || 'anon'}::${institutionId || 'global'}`;
}

export function normalizeUserNotificationState(
  userId: string,
  institutionId: string,
  raw?: Partial<UserNotificationStateDoc> | null
): UserNotificationStateDoc {
  const base = createDefaultUserNotificationState(userId, institutionId);
  if (!raw) return base;

  const rawPrefs = (raw.prefs ?? {}) as Partial<UserNotificationPreferences>;
  const prefs: UserNotificationPreferences = {
    ...DEFAULT_USER_NOTIFICATION_PREFERENCES,
    ...rawPrefs,
    soundVolume:
      typeof rawPrefs.soundVolume === 'number'
        ? Math.max(0, Math.min(100, rawPrefs.soundVolume))
        : DEFAULT_USER_NOTIFICATION_PREFERENCES.soundVolume,
    mutedCategories: Array.isArray(rawPrefs.mutedCategories)
      ? rawPrefs.mutedCategories.slice(0, 20)
      : [],
    mutedModules: Array.isArray(rawPrefs.mutedModules)
      ? rawPrefs.mutedModules.slice(0, 100)
      : [],
    savedPresets: Array.isArray(rawPrefs.savedPresets)
      ? rawPrefs.savedPresets.slice(0, 12)
      : [],
    updatedAtISO: rawPrefs.updatedAtISO || base.updatedAtISO,
  };

  const overrides: Record<string, UserNotificationOverride> = {};
  if (raw.overrides && typeof raw.overrides === 'object') {
    for (const [k, v] of Object.entries(raw.overrides).slice(0, 250)) {
      if (v && typeof v === 'object') {
        overrides[k] = {
          ...(typeof v.read === 'boolean' ? { read: v.read } : {}),
          ...(typeof v.pinned === 'boolean' ? { pinned: v.pinned } : {}),
          ...(typeof v.archived === 'boolean' ? { archived: v.archived } : {}),
          ...(typeof v.dismissed === 'boolean' ? { dismissed: v.dismissed } : {}),
          ...(v.status ? { status: v.status } : {}),
          ...(v.snoozedUntil ? { snoozedUntil: v.snoozedUntil } : {}),
          ...(v.snoozedUntilISO ? { snoozedUntilISO: v.snoozedUntilISO } : {}),
          ...(typeof v.personalNote === 'string'
            ? { personalNote: v.personalNote.slice(0, 600) }
            : {}),
          ...(Array.isArray(v.tags) ? { tags: v.tags.slice(0, 8) } : {}),
          updatedAtISO: v.updatedAtISO || new Date().toISOString(),
        };
      }
    }
  }

  const personalReminders: UserPersonalReminder[] = Array.isArray(raw.personalReminders)
    ? raw.personalReminders
        .filter((r) => r && typeof r.id === 'string' && typeof r.title === 'string')
        .slice(0, 100)
        .map((r) => ({
          ...r,
          userId,
          institutionId: r.institutionId || institutionId,
          pinned: Boolean(r.pinned),
          read: Boolean(r.read),
          archived: Boolean(r.archived),
          status: r.status || 'open',
        }))
    : [];

  const ruleOverrides: Record<string, UserAlertRuleOverride> = {};
  if (raw.ruleOverrides && typeof raw.ruleOverrides === 'object') {
    for (const [k, v] of Object.entries(raw.ruleOverrides).slice(0, 50)) {
      if (v && typeof v === 'object') {
        ruleOverrides[k] = {
          ...(typeof v.enabled === 'boolean' ? { enabled: v.enabled } : {}),
          ...(typeof v.muted === 'boolean' ? { muted: v.muted } : {}),
          ...(typeof v.customThreshold === 'string'
            ? { customThreshold: v.customThreshold.slice(0, 60) }
            : {}),
          ...(typeof v.soundEnabled === 'boolean' ? { soundEnabled: v.soundEnabled } : {}),
          updatedAtISO: v.updatedAtISO || new Date().toISOString(),
        };
      }
    }
  }

  return {
    userId,
    institutionId,
    overrides,
    personalReminders,
    ruleOverrides,
    prefs,
    updatedAtISO: raw.updatedAtISO || base.updatedAtISO,
  };
}

export function loadUserNotificationStateLocal(
  userId: string,
  institutionId: string
): UserNotificationStateDoc {
  const fallback = createDefaultUserNotificationState(userId, institutionId);
  const storage = getStorageSafe();
  if (!storage || !userId) return fallback;
  try {
    const raw = storage.getItem(buildUserNotifStorageKey(userId, institutionId));
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<UserNotificationStateDoc>;
    return normalizeUserNotificationState(userId, institutionId, parsed);
  } catch {
    return fallback;
  }
}

export function saveUserNotificationStateLocal(
  userId: string,
  institutionId: string,
  state: UserNotificationStateDoc
): void {
  const storage = getStorageSafe();
  if (!storage || !userId) return;
  try {
    storage.setItem(
      buildUserNotifStorageKey(userId, institutionId),
      JSON.stringify(normalizeUserNotificationState(userId, institutionId, state))
    );
  } catch {
    // Ignore storage quota issues
  }
}

function stripUndefinedDeep<T>(val: T): T {
  if (Array.isArray(val)) {
    return val.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return val;
}

export async function loadUserNotificationStateFromFirestore(
  userId: string,
  institutionId: string
): Promise<UserNotificationStateDoc | null> {
  if (!isVerifiedFirebaseSession(userId)) return null;
  try {
    const safeInst = sanitizeNotifFirestoreId(institutionId);
    const snap = await getDoc(doc(db, 'users', userId, 'notification_state', safeInst));
    if (!snap.exists()) return null;
    const data = snap.data() as {
      prefs?: {
        settings?: Partial<UserNotificationPreferences>;
        overrides?: UserNotificationStateDoc['overrides'];
        personalReminders?: UserNotificationStateDoc['personalReminders'];
        ruleOverrides?: UserNotificationStateDoc['ruleOverrides'];
        updatedAtISO?: string;
      };
    };
    const envelope = data?.prefs;
    if (!envelope) return null;
    return normalizeUserNotificationState(userId, institutionId, {
      userId,
      institutionId,
      prefs: envelope.settings as UserNotificationPreferences,
      overrides: envelope.overrides,
      personalReminders: envelope.personalReminders,
      ruleOverrides: envelope.ruleOverrides,
      updatedAtISO: envelope.updatedAtISO,
    });
  } catch {
    return null;
  }
}

export async function saveUserNotificationStateToFirestore(
  userId: string,
  institutionId: string,
  state: UserNotificationStateDoc
): Promise<void> {
  if (!isVerifiedFirebaseSession(userId)) return;
  try {
    const safeInst = sanitizeNotifFirestoreId(institutionId);
    const normalized = normalizeUserNotificationState(userId, institutionId, state);
    const payload = stripUndefinedDeep({
      userId,
      institutionId: safeInst,
      prefs: {
        settings: normalized.prefs,
        overrides: normalized.overrides,
        personalReminders: normalized.personalReminders,
        ruleOverrides: normalized.ruleOverrides,
        updatedAtISO: normalized.updatedAtISO,
      },
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'users', userId, 'notification_state', safeInst), payload, {
      merge: true,
    });
  } catch {
    // Silently keep local copy if offline or unverified
  }
}

function parseTimeToMinutes(hhmm: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec((hhmm || '').trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (Number.isNaN(h) || Number.isNaN(min) || h < 0 || h > 23 || min < 0 || min > 59) {
    return null;
  }
  return h * 60 + min;
}

/** Evaluates whether the user is currently in Do Not Disturb or scheduled Quiet Hours. */
export function isQuietHoursActive(
  prefs: Pick<
    UserNotificationPreferences,
    'dndEnabled' | 'quietHoursEnabled' | 'quietHoursStart' | 'quietHoursEnd'
  >,
  now: Date = new Date()
): boolean {
  if (prefs.dndEnabled) return true;
  if (!prefs.quietHoursEnabled) return false;
  const startMin = parseTimeToMinutes(prefs.quietHoursStart);
  const endMin = parseTimeToMinutes(prefs.quietHoursEnd);
  if (startMin === null || endMin === null || startMin === endMin) return false;
  const curMin = now.getHours() * 60 + now.getMinutes();
  if (startMin < endMin) {
    return curMin >= startMin && curMin < endMin;
  }
  // Overnight window (e.g., 22:00 -> 07:30)
  return curMin >= startMin || curMin < endMin;
}

/** Returns true if snoozedUntilISO represents a future timestamp (or a legacy relative snooze label). */
export function isSnoozeActive(snoozedUntilISO?: string, nowMs: number = Date.now()): boolean {
  if (!snoozedUntilISO) return false;
  const ts = Date.parse(snoozedUntilISO);
  if (Number.isNaN(ts)) {
    // Legacy string marker like '2 h'
    return true;
  }
  return ts > nowMs;
}

export function computeSnoozeUntilISO(preset: SnoozePreset, now: Date = new Date()): string {
  const target = new Date(now.getTime());
  switch (preset) {
    case '15m':
      target.setMinutes(target.getMinutes() + 15);
      return target.toISOString();
    case '1h':
      target.setHours(target.getHours() + 1);
      return target.toISOString();
    case '2h':
      target.setHours(target.getHours() + 2);
      return target.toISOString();
    case '4h':
      target.setHours(target.getHours() + 4);
      return target.toISOString();
    case 'tomorrow_9am': {
      target.setDate(target.getDate() + 1);
      target.setHours(9, 0, 0, 0);
      return target.toISOString();
    }
  }
}

export function formatSnoozeLabel(snoozedUntilISO?: string, nowMs: number = Date.now()): string {
  if (!snoozedUntilISO) return '';
  const ts = Date.parse(snoozedUntilISO);
  if (Number.isNaN(ts)) return snoozedUntilISO;
  const diffMin = Math.max(0, Math.round((ts - nowMs) / 60000));
  if (diffMin < 60) return `Hasta dentro de ${diffMin} min`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 18) {
    const timeStr = new Date(ts).toLocaleTimeString('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
    });
    return `Hasta ${timeStr} hs`;
  }
  return `Hasta ${new Date(ts).toLocaleDateString('es-AR', {
    day: '2-digit',
    month: 'short',
  })} 09:00`;
}

/**
 * Merges shared/institution notifications + the user's private personal reminders +
 * strictly per-user overrides (`read`, `pinned`, `archived`, `dismissed`, `status`,
 * `snoozedUntilISO`, `personalNote`, `tags`) without mutating any other user's inbox.
 */
export function resolveEffectiveNotifications(
  baseNotifications: AppNotification[],
  userState: UserNotificationStateDoc,
  currentUserId: string,
  activeInstitutionId: string,
  nowMs: number = Date.now()
): EffectiveNotification[] {
  const { overrides, personalReminders, prefs } = userState;
  const mutedCategorySet = new Set(prefs.mutedCategories);
  const mutedModuleSet = new Set(prefs.mutedModules);

  const combined: Array<{ item: AppNotification; isPersonalReminder: boolean }> = [];

  for (const n of baseNotifications) {
    if (n.institutionId && n.institutionId !== activeInstitutionId) continue;
    if (prefs.hideOtherUserTargets && n.targetUserId && currentUserId && n.targetUserId !== currentUserId) {
      continue;
    }
    combined.push({ item: n, isPersonalReminder: Boolean(n.isPersonalReminder) });
  }

  for (const rem of personalReminders) {
    if (rem.userId && currentUserId && rem.userId !== currentUserId) continue;
    if (rem.institutionId && rem.institutionId !== activeInstitutionId) continue;
    combined.push({
      item: {
        id: rem.id,
        institutionId: rem.institutionId,
        title: rem.title,
        body: rem.body,
        level: rem.level,
        category: rem.category,
        status: rem.status,
        read: rem.read,
        moduleId: rem.moduleId,
        assignee: 'Recordatorio personal',
        source: 'Recordatorio privado',
        dueAtISO: rem.dueAtISO,
        dueDate: rem.dueAtISO ? rem.dueAtISO.slice(0, 10) : undefined,
        snoozedUntil: rem.snoozedUntil,
        snoozedUntilISO: rem.snoozedUntilISO,
        createdAt: rem.createdAt,
        targetUserId: rem.userId,
        pinned: rem.pinned,
        archived: rem.archived,
        personalNote: rem.personalNote,
        tags: rem.tags,
        isPersonalReminder: true,
      },
      isPersonalReminder: true,
    });
  }

  const effectiveList: EffectiveNotification[] = [];

  for (const { item, isPersonalReminder } of combined) {
    const ov = overrides[item.id];
    const dismissed = ov?.dismissed ?? Boolean(item.dismissed);
    if (dismissed) continue;

    const rawSnoozeISO = ov?.snoozedUntilISO ?? item.snoozedUntilISO ?? ov?.snoozedUntil ?? item.snoozedUntil;
    const baseStatus = ov?.status ?? item.status ?? 'open';
    const snoozeActive = baseStatus === 'snoozed' && isSnoozeActive(rawSnoozeISO, nowMs);
    const effectiveStatus = baseStatus === 'snoozed' && !snoozeActive ? 'open' : baseStatus;

    const category = (item.category ?? 'Sistema') as AlertCategory;
    const mutedByCategoryOrModule =
      mutedCategorySet.has(category) || (Boolean(item.moduleId) && mutedModuleSet.has(item.moduleId!));

    effectiveList.push({
      ...item,
      read: ov?.read ?? Boolean(item.read),
      status: effectiveStatus,
      pinned: ov?.pinned ?? Boolean(item.pinned),
      archived: ov?.archived ?? Boolean(item.archived),
      dismissed: false,
      snoozedUntil: snoozeActive ? formatSnoozeLabel(rawSnoozeISO, nowMs) : undefined,
      snoozedUntilISO: snoozeActive ? rawSnoozeISO : undefined,
      personalNote: ov?.personalNote ?? item.personalNote,
      tags: ov?.tags ?? item.tags ?? [],
      isPersonalReminder,
      mutedByCategoryOrModule,
      snoozeActive,
    });
  }

  return effectiveList;
}

export function sortEffectiveNotifications(
  items: EffectiveNotification[],
  mode: NotificationGroupMode
): EffectiveNotification[] {
  const rank = { critical: 0, warning: 1, info: 2 };
  return [...items].sort((a, b) => {
    // Pinned always float to the top of the user's inbox
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;

    if (mode === 'chronological') {
      return Date.parse(b.createdAt) - Date.parse(a.createdAt);
    }

    if (mode === 'priority') {
      if (rank[a.level] !== rank[b.level]) return rank[a.level] - rank[b.level];
      if (a.read !== b.read) return a.read ? 1 : -1;
      return Date.parse(b.createdAt) - Date.parse(a.createdAt);
    }

    if (mode === 'category') {
      const catCmp = (a.category ?? 'Sistema').localeCompare(b.category ?? 'Sistema', 'es');
      if (catCmp !== 0) return catCmp;
      if (a.read !== b.read) return a.read ? 1 : -1;
      return Date.parse(b.createdAt) - Date.parse(a.createdAt);
    }

    // default 'unread_first'
    if (a.read !== b.read) return a.read ? 1 : -1;
    if (rank[a.level] !== rank[b.level]) return rank[a.level] - rank[b.level];
    return Date.parse(b.createdAt) - Date.parse(a.createdAt);
  });
}

export function computeUserUnreadBadgeCount(
  effectiveAlerts: EffectiveNotification[],
  prefs: UserNotificationPreferences,
  activeInstitutionId: string,
  userDisplayName?: string
): number {
  const normName = (userDisplayName || '').trim().toLowerCase();
  return effectiveAlerts.filter((a) => {
    if (a.institutionId && a.institutionId !== activeInstitutionId) return false;
    if (a.read || a.archived || a.dismissed || a.status === 'resolved') return false;
    if (a.mutedByCategoryOrModule) return false;
    if (a.status === 'snoozed' && !prefs.showSnoozedInBadge) return false;
    if (prefs.minBadgeLevel === 'critical' && a.level !== 'critical') return false;
    if (prefs.minBadgeLevel === 'warning' && a.level === 'info') return false;
    if (prefs.onlyAssignedToMeInBadge && !a.isPersonalReminder) {
      const assigned = (a.assignee || '').trim().toLowerCase();
      if (!normName || (assigned !== normName && !assigned.includes(normName))) return false;
    }
    return true;
  }).length;
}

export function resolveEffectiveAlertRules(
  baseRules: AlertRule[],
  ruleOverrides: Record<string, UserAlertRuleOverride>
): EffectiveAlertRule[] {
  return baseRules.map((rule) => {
    const ov = ruleOverrides[rule.id];
    const customizedByUser = Boolean(ov);
    return {
      ...rule,
      enabled: ov?.enabled ?? rule.enabled,
      thresholdLabel: ov?.customThreshold || rule.thresholdLabel,
      mutedForUser: Boolean(ov?.muted),
      soundEnabledForUser: ov?.soundEnabled ?? true,
      customizedByUser,
    };
  });
}

export function tryShowDesktopNotification(title: string, body: string): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  try {
    if (window.Notification.permission === 'granted') {
      new window.Notification(title, { body });
    }
  } catch {
    // Ignore blocked Notification constructor inside restricted iframes
  }
}
