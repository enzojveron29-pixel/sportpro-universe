import assert from 'node:assert/strict';
import {
  buildUserNotifStorageKey,
  computeSnoozeUntilISO,
  computeUserUnreadBadgeCount,
  isQuietHoursActive,
  isSnoozeActive,
  resolveEffectiveAlertRules,
  resolveEffectiveNotifications,
  sortEffectiveNotifications,
} from '../src/lib/userNotificationsService';
import {
  createDefaultUserNotificationState,
  DEFAULT_USER_NOTIFICATION_PREFERENCES,
} from '../src/types/notifications';
import { AlertRule, AppNotification } from '../src/types/sportpro';

// 1. Storage key scoping strictly isolates (userId, institutionId)
const keyA1 = buildUserNotifStorageKey('user_a', 'inst_1');
const keyB1 = buildUserNotifStorageKey('user_b', 'inst_1');
const keyA2 = buildUserNotifStorageKey('user_a', 'inst_2');
assert.notEqual(keyA1, keyB1, 'Distinct users must have distinct storage keys');
assert.notEqual(keyA1, keyA2, 'Distinct institutions must have distinct storage keys');

// 2. Quiet hours (DND & overnight/daytime schedule)
assert.equal(
  isQuietHoursActive({
    dndEnabled: true,
    quietHoursEnabled: false,
    quietHoursStart: '22:00',
    quietHoursEnd: '07:00',
  }),
  true
);

// Overnight 22:00 -> 07:30 at 23:15 and 06:45 should be quiet; 14:00 should not
const overnightPrefs = {
  dndEnabled: false,
  quietHoursEnabled: true,
  quietHoursStart: '22:00',
  quietHoursEnd: '07:30',
};
assert.equal(isQuietHoursActive(overnightPrefs, new Date(2026, 0, 1, 23, 15)), true);
assert.equal(isQuietHoursActive(overnightPrefs, new Date(2026, 0, 1, 6, 45)), true);
assert.equal(isQuietHoursActive(overnightPrefs, new Date(2026, 0, 1, 14, 0)), false);

// Daytime 13:00 -> 15:00
const daytimePrefs = {
  dndEnabled: false,
  quietHoursEnabled: true,
  quietHoursStart: '13:00',
  quietHoursEnd: '15:00',
};
assert.equal(isQuietHoursActive(daytimePrefs, new Date(2026, 0, 1, 13, 30)), true);
assert.equal(isQuietHoursActive(daytimePrefs, new Date(2026, 0, 1, 16, 0)), false);

// 3. Snooze computation & expiration
const now = new Date('2026-06-15T10:00:00.000Z');
const snooze1h = computeSnoozeUntilISO('1h', now);
assert.equal(isSnoozeActive(snooze1h, now.getTime() + 30 * 60 * 1000), true);
assert.equal(isSnoozeActive(snooze1h, now.getTime() + 61 * 60 * 1000), false);

// 4. Per-user strict isolation on shared notifications + personal reminders
const sharedAlerts: AppNotification[] = [
  {
    id: 'n_med',
    institutionId: 'inst_1',
    title: 'Apto médico por vencer',
    body: 'Jugador 10 vence mañana',
    level: 'warning',
    category: 'Salud & Médica',
    status: 'open',
    read: false,
    assignee: 'User A',
    createdAt: '2026-06-15T08:00:00.000Z',
  },
  {
    id: 'n_fin',
    institutionId: 'inst_1',
    title: 'Mora en cuota',
    body: '3 cuotas pendientes',
    level: 'critical',
    category: 'Tesorería & Cuotas',
    status: 'open',
    read: false,
    assignee: 'Tesorería',
    createdAt: '2026-06-15T09:00:00.000Z',
  },
  {
    id: 'n_target_a',
    institutionId: 'inst_1',
    title: 'Solo para User A',
    body: 'Mensaje directo operativo',
    level: 'info',
    category: 'Sistema',
    status: 'open',
    read: false,
    targetUserId: 'user_a',
    createdAt: '2026-06-15T09:30:00.000Z',
  },
];

const stateUserA = createDefaultUserNotificationState('user_a', 'inst_1');
stateUserA.overrides['n_med'] = {
  read: true,
  pinned: true,
  personalNote: 'Llamar a familia hoy',
  tags: ['Urgente'],
  updatedAtISO: '2026-06-15T09:35:00.000Z',
};
stateUserA.overrides['n_fin'] = {
  archived: true,
  read: true,
  updatedAtISO: '2026-06-15T09:36:00.000Z',
};
stateUserA.personalReminders.push({
  id: 'rem_a_1',
  institutionId: 'inst_1',
  userId: 'user_a',
  title: 'Recordatorio privado de User A',
  body: 'Subir planilla',
  level: 'warning',
  category: 'Sistema',
  pinned: true,
  read: false,
  status: 'open',
  archived: false,
  createdAt: '2026-06-15T09:45:00.000Z',
});

const stateUserB = createDefaultUserNotificationState('user_b', 'inst_1');
stateUserB.prefs = {
  ...DEFAULT_USER_NOTIFICATION_PREFERENCES,
  mutedCategories: ['Salud & Médica'],
  minBadgeLevel: 'critical',
};

const effA = resolveEffectiveNotifications(sharedAlerts, stateUserA, 'user_a', 'inst_1', now.getTime());
const effB = resolveEffectiveNotifications(sharedAlerts, stateUserB, 'user_b', 'inst_1', now.getTime());

// User A sees n_med (pinned + personal note), n_fin (archived), n_target_a, and rem_a_1
assert.equal(effA.length, 4);
assert.equal(effA.find((n) => n.id === 'n_med')?.pinned, true);
assert.equal(effA.find((n) => n.id === 'n_med')?.personalNote, 'Llamar a familia hoy');
assert.equal(effA.find((n) => n.id === 'n_fin')?.archived, true);
assert.equal(effA.some((n) => n.id === 'rem_a_1' && n.isPersonalReminder), true);

// User B MUST NOT see User A's private reminder, targeted alert, pins, archives, or personal note
assert.equal(effB.length, 2);
assert.equal(effB.some((n) => n.id === 'rem_a_1'), false, 'Private reminders must never leak');
assert.equal(effB.some((n) => n.id === 'n_target_a'), false, 'TargetUserId alerts must stay isolated');
assert.equal(effB.find((n) => n.id === 'n_med')?.read, false, 'User A read state must not affect User B');
assert.equal(effB.find((n) => n.id === 'n_med')?.pinned, false, 'User A pin must not affect User B');
assert.equal(effB.find((n) => n.id === 'n_fin')?.archived, false, 'User A archive must not affect User B');
assert.equal(effB.find((n) => n.id === 'n_med')?.mutedByCategoryOrModule, true);

// Unread badge counts differ cleanly per user prefs & overrides
// User A: n_med (read), n_fin (archived), n_target_a (unread), rem_a_1 (unread) -> 2 unread
assert.equal(computeUserUnreadBadgeCount(effA, stateUserA.prefs, 'inst_1', 'User A'), 2);
// User B: muted Salud & Médica and minBadgeLevel='critical' -> only n_fin -> 1 unread
assert.equal(computeUserUnreadBadgeCount(effB, stateUserB.prefs, 'inst_1', 'User B'), 1);

// 5. Expired snooze automatically returns status to 'open'
const stateSnoozeTest = createDefaultUserNotificationState('user_c', 'inst_1');
stateSnoozeTest.overrides['n_med'] = {
  status: 'snoozed',
  snoozedUntilISO: '2026-06-15T09:00:00.000Z',
  read: true,
  updatedAtISO: '2026-06-15T08:30:00.000Z',
};
const effC = resolveEffectiveNotifications(sharedAlerts, stateSnoozeTest, 'user_c', 'inst_1', now.getTime());
assert.equal(effC.find((n) => n.id === 'n_med')?.status, 'open', 'Expired snooze should auto-wake');

// 6. Pinned sorting floats pinned items first
const sortedA = sortEffectiveNotifications(effA, 'chronological');
assert.equal(sortedA[0].pinned, true);

// 7. Per-user alert rule overrides
const baseRules: AlertRule[] = [
  {
    id: 'rule_1',
    title: 'ACWR',
    description: 'Carga',
    category: 'Rendimiento & GPS',
    level: 'critical',
    thresholdLabel: '> 1.35',
    enabled: true,
    moduleId: 'telemetria_gps',
  },
];
const effRules = resolveEffectiveAlertRules(baseRules, {
  rule_1: { enabled: false, customThreshold: '> 1.45', muted: true, soundEnabled: false, updatedAtISO: now.toISOString() },
});
assert.equal(effRules[0].enabled, false);
assert.equal(effRules[0].thresholdLabel, '> 1.45');
assert.equal(effRules[0].mutedForUser, true);
assert.equal(effRules[0].soundEnabledForUser, false);

console.log('ALL_USER_NOTIFICATIONS_TESTS_PASSED');
