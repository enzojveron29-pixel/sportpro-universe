import { AlertCategory, AlertRule, AlertStatus, AppNotification } from './sportpro';

export type NotificationGroupMode = 'unread_first' | 'chronological' | 'category' | 'priority';
export type NotificationDigestMode = 'instant' | 'hourly' | 'daily';
export type NotificationBadgeThreshold = 'all' | 'warning' | 'critical';
export type SnoozePreset = '15m' | '1h' | '2h' | '4h' | 'tomorrow_9am';

export interface UserNotificationOverride {
  read?: boolean;
  pinned?: boolean;
  archived?: boolean;
  dismissed?: boolean;
  status?: AlertStatus;
  snoozedUntil?: string;
  snoozedUntilISO?: string;
  personalNote?: string;
  tags?: string[];
  updatedAtISO: string;
}

export interface UserPersonalReminder {
  id: string;
  institutionId: string;
  userId: string;
  title: string;
  body: string;
  level: 'info' | 'warning' | 'critical';
  category: AlertCategory;
  moduleId?: string;
  dueAtISO?: string;
  pinned: boolean;
  read: boolean;
  status: AlertStatus;
  archived: boolean;
  snoozedUntil?: string;
  snoozedUntilISO?: string;
  personalNote?: string;
  tags?: string[];
  createdAt: string;
}

export interface UserAlertRuleOverride {
  enabled?: boolean;
  muted?: boolean;
  customThreshold?: string;
  soundEnabled?: boolean;
  updatedAtISO: string;
}

export interface EffectiveAlertRule extends AlertRule {
  mutedForUser: boolean;
  soundEnabledForUser: boolean;
  customizedByUser: boolean;
}

export interface UserNotificationFilterPreset {
  id: string;
  label: string;
  statusFilter: string;
  levelFilter: 'all' | 'critical' | 'warning' | 'info';
  categoryFilter: 'all' | AlertCategory;
}

export interface UserNotificationPreferences {
  dndEnabled: boolean;
  quietHoursEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
  soundEnabled: boolean;
  soundVolume: number;
  desktopNotificationsEnabled: boolean;
  groupByMode: NotificationGroupMode;
  digestMode: NotificationDigestMode;
  minBadgeLevel: NotificationBadgeThreshold;
  mutedCategories: AlertCategory[];
  mutedModules: string[];
  showSnoozedInBadge: boolean;
  onlyAssignedToMeInBadge: boolean;
  autoMarkReadOnOpen: boolean;
  compactDensity: boolean;
  hideOtherUserTargets: boolean;
  savedPresets: UserNotificationFilterPreset[];
  updatedAtISO: string;
}

export interface UserNotificationStateDoc {
  userId: string;
  institutionId: string;
  overrides: Record<string, UserNotificationOverride>;
  personalReminders: UserPersonalReminder[];
  ruleOverrides: Record<string, UserAlertRuleOverride>;
  prefs: UserNotificationPreferences;
  updatedAtISO: string;
}

export type EffectiveNotification = AppNotification & {
  pinned: boolean;
  archived: boolean;
  dismissed: boolean;
  isPersonalReminder: boolean;
  mutedByCategoryOrModule: boolean;
  snoozeActive: boolean;
};

export const DEFAULT_USER_NOTIFICATION_PREFERENCES: UserNotificationPreferences = {
  dndEnabled: false,
  quietHoursEnabled: false,
  quietHoursStart: '22:00',
  quietHoursEnd: '07:30',
  soundEnabled: true,
  soundVolume: 45,
  desktopNotificationsEnabled: false,
  groupByMode: 'unread_first',
  digestMode: 'instant',
  minBadgeLevel: 'all',
  mutedCategories: [],
  mutedModules: [],
  showSnoozedInBadge: false,
  onlyAssignedToMeInBadge: false,
  autoMarkReadOnOpen: true,
  compactDensity: false,
  hideOtherUserTargets: true,
  savedPresets: [],
  updatedAtISO: new Date(0).toISOString(),
};

export function createDefaultUserNotificationState(
  userId: string,
  institutionId: string
): UserNotificationStateDoc {
  return {
    userId,
    institutionId,
    overrides: {},
    personalReminders: [],
    ruleOverrides: {},
    prefs: {
      ...DEFAULT_USER_NOTIFICATION_PREFERENCES,
      updatedAtISO: new Date().toISOString(),
    },
    updatedAtISO: new Date().toISOString(),
  };
}
