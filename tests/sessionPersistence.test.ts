import assert from 'node:assert/strict';
import test from 'node:test';
import type { UserProfile } from '../src/types/sportpro';
import {
  KEEP_SIGNED_IN_PREFS_KEY,
  LOCAL_CREDENTIAL_SESSION_KEY,
  clearLocalCredentialSession,
  getUserKeepSignedInPreference,
  loadLocalCredentialSession,
  saveLocalCredentialSession,
  setUserKeepSignedInPreference,
  type StorageLike,
} from '../src/lib/sessionPersistence.ts';

function createMemoryStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem: (key) => (store.has(key) ? store.get(key)! : null),
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

function makeLocalProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    uid: 'local_usr_1020',
    officialId: 'USR-1020',
    displayName: 'Usuario USR-1020',
    email: '',
    role: 'Director Técnico (DT)',
    activeInstitutionId: 'inst_vanguardia',
    institutionIds: ['inst_vanguardia'],
    feeStatus: 'Vigente',
    authMode: 'official_id',
    ...overrides,
  };
}

test('recalls keep-signed-in preference independently for each user and across aliases', () => {
  const local = createMemoryStorage();

  assert.equal(getUserKeepSignedInPreference('enzo', local), null);
  assert.equal(getUserKeepSignedInPreference('maria@club.com', local), null);

  // User A (Enzo) enables Mantener sesión abierta across username and officialId aliases
  setUserKeepSignedInPreference(['Enzo', 'USR-0001', 'superadmin_enzo'], true, local);

  // User B (Maria) disables Mantener sesión abierta
  setUserKeepSignedInPreference(['Maria@Club.com', 'USR-2040'], false, local);

  assert.equal(getUserKeepSignedInPreference('  enzo ', local), true);
  assert.equal(getUserKeepSignedInPreference('usr-0001', local), true);
  assert.equal(getUserKeepSignedInPreference('maria@club.com', local), false);
  assert.equal(getUserKeepSignedInPreference('USR-2040', local), false);
  assert.equal(getUserKeepSignedInPreference('nuevo@club.com', local), null);

  // Updating User B does not affect User A
  setUserKeepSignedInPreference('maria@club.com', true, local);
  assert.equal(getUserKeepSignedInPreference('maria@club.com', local), true);
  assert.equal(getUserKeepSignedInPreference('enzo', local), true);
});

test('stores persistent credential session in localStorage when keepSignedIn=true and sessionStorage when false', () => {
  const local = createMemoryStorage();
  const session = createMemoryStorage();
  const storages = { local, session };

  const userA = makeLocalProfile({ uid: 'local_usr_1020', officialId: 'USR-1020' });
  saveLocalCredentialSession(userA, true, storages);

  assert.ok(local.getItem(LOCAL_CREDENTIAL_SESSION_KEY), 'should persist in localStorage');
  assert.equal(session.getItem(LOCAL_CREDENTIAL_SESSION_KEY), null, 'should not duplicate in sessionStorage');
  assert.equal(loadLocalCredentialSession(storages)?.profile.officialId, 'USR-1020');

  // Switch to User B without keepSignedIn -> clears persistent localStorage entry and uses sessionStorage only
  const userB = makeLocalProfile({ uid: 'local_usr_3050', officialId: 'USR-3050' });
  saveLocalCredentialSession(userB, false, storages);

  assert.equal(local.getItem(LOCAL_CREDENTIAL_SESSION_KEY), null, 'previous persistent session must be cleared');
  assert.ok(session.getItem(LOCAL_CREDENTIAL_SESSION_KEY), 'session-only storage must hold active session');
  assert.equal(loadLocalCredentialSession(storages)?.profile.officialId, 'USR-3050');
  assert.equal(loadLocalCredentialSession({ local, session: createMemoryStorage() }), null, 'closing sessionStorage ends User B session');
});

test('clearLocalCredentialSession clears active sessions on logout while preserving per-user checkbox preferences', () => {
  const local = createMemoryStorage();
  const session = createMemoryStorage();
  const storages = { local, session };

  setUserKeepSignedInPreference(['USR-1020'], true, local);
  saveLocalCredentialSession(makeLocalProfile(), true, storages);

  clearLocalCredentialSession(storages);

  assert.equal(loadLocalCredentialSession(storages), null);
  assert.equal(local.getItem(LOCAL_CREDENTIAL_SESSION_KEY), null);
  assert.equal(session.getItem(LOCAL_CREDENTIAL_SESSION_KEY), null);
  assert.ok(local.getItem(KEEP_SIGNED_IN_PREFS_KEY), 'per-user preference remains for future login convenience');
  assert.equal(getUserKeepSignedInPreference('USR-1020', local), true);
});

test('rejects tampered Superadmin or non-local profiles from local credential restoration', () => {
  const local = createMemoryStorage();
  const session = createMemoryStorage();

  local.setItem(
    LOCAL_CREDENTIAL_SESSION_KEY,
    JSON.stringify({
      profile: makeLocalProfile({ uid: 'superadmin_enzo', role: 'Superadmin' }),
      keepSignedIn: true,
      savedAtISO: new Date().toISOString(),
    })
  );

  assert.equal(loadLocalCredentialSession({ local, session }), null);
});
