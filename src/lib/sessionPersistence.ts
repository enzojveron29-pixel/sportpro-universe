import type { UserProfile } from '../types/sportpro';

export const KEEP_SIGNED_IN_PREFS_KEY = 'sportpro_keep_signed_in_prefs_v1';
export const LOCAL_CREDENTIAL_SESSION_KEY = 'sportpro_local_credential_session_v1';

export interface KeepSignedInPreferenceEntry {
  keepSignedIn: boolean;
  updatedAtISO: string;
}

export interface LocalCredentialSessionSnapshot {
  profile: UserProfile;
  keepSignedIn: boolean;
  savedAtISO: string;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface DualStorageLike {
  local?: StorageLike | null;
  session?: StorageLike | null;
}

function getDefaultStorages(): DualStorageLike {
  if (typeof window === 'undefined') {
    return { local: null, session: null };
  }
  return {
    local: window.localStorage,
    session: window.sessionStorage,
  };
}

export function normalizeSessionIdentifier(identifier: string): string {
  return identifier.trim().toLowerCase();
}

export function readKeepSignedInPrefsMap(
  localStore?: StorageLike | null
): Record<string, KeepSignedInPreferenceEntry> {
  const store = localStore === undefined ? getDefaultStorages().local : localStore;
  if (!store) return {};
  try {
    const raw = store.getItem(KEEP_SIGNED_IN_PREFS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const result: Record<string, KeepSignedInPreferenceEntry> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (
        v &&
        typeof v === 'object' &&
        typeof (v as KeepSignedInPreferenceEntry).keepSignedIn === 'boolean'
      ) {
        result[normalizeSessionIdentifier(k)] = {
          keepSignedIn: (v as KeepSignedInPreferenceEntry).keepSignedIn,
          updatedAtISO:
            typeof (v as KeepSignedInPreferenceEntry).updatedAtISO === 'string'
              ? (v as KeepSignedInPreferenceEntry).updatedAtISO
              : new Date().toISOString(),
        };
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function getUserKeepSignedInPreference(
  identifier: string,
  localStore?: StorageLike | null
): boolean | null {
  const key = normalizeSessionIdentifier(identifier);
  if (!key) return null;
  const map = readKeepSignedInPrefsMap(localStore);
  return key in map ? map[key].keepSignedIn : null;
}

export function setUserKeepSignedInPreference(
  identifiers: string | string[],
  keepSignedIn: boolean,
  localStore?: StorageLike | null
): void {
  const store = localStore === undefined ? getDefaultStorages().local : localStore;
  if (!store) return;
  const list = (Array.isArray(identifiers) ? identifiers : [identifiers])
    .map(normalizeSessionIdentifier)
    .filter(Boolean);
  if (list.length === 0) return;

  try {
    const existing = readKeepSignedInPrefsMap(store);
    const nowISO = new Date().toISOString();
    for (const key of list) {
      existing[key] = { keepSignedIn, updatedAtISO: nowISO };
    }
    store.setItem(KEEP_SIGNED_IN_PREFS_KEY, JSON.stringify(existing));
  } catch {
    // ignore storage quota errors
  }
}

export function saveLocalCredentialSession(
  profile: UserProfile,
  keepSignedIn: boolean,
  storages?: DualStorageLike
): void {
  const { local, session } = storages || getDefaultStorages();
  const payload: LocalCredentialSessionSnapshot = {
    profile,
    keepSignedIn,
    savedAtISO: new Date().toISOString(),
  };
  const serialized = JSON.stringify(payload);
  try {
    if (keepSignedIn) {
      local?.setItem(LOCAL_CREDENTIAL_SESSION_KEY, serialized);
      session?.removeItem(LOCAL_CREDENTIAL_SESSION_KEY);
    } else {
      session?.setItem(LOCAL_CREDENTIAL_SESSION_KEY, serialized);
      local?.removeItem(LOCAL_CREDENTIAL_SESSION_KEY);
    }
  } catch {
    // ignore storage quota errors
  }
}

export function loadLocalCredentialSession(
  storages?: DualStorageLike
): LocalCredentialSessionSnapshot | null {
  const { local, session } = storages || getDefaultStorages();
  const candidates = [session, local];
  for (const store of candidates) {
    if (!store) continue;
    try {
      const raw = store.getItem(LOCAL_CREDENTIAL_SESSION_KEY);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as Partial<LocalCredentialSessionSnapshot>;
      if (
        parsed?.profile &&
        typeof parsed.profile.uid === 'string' &&
        parsed.profile.uid.startsWith('local_') &&
        parsed.profile.role !== 'Superadmin'
      ) {
        return {
          profile: parsed.profile,
          keepSignedIn: Boolean(parsed.keepSignedIn),
          savedAtISO:
            typeof parsed.savedAtISO === 'string'
              ? parsed.savedAtISO
              : new Date().toISOString(),
        };
      }
    } catch {
      // ignore corrupted entry
    }
  }
  return null;
}

export function clearLocalCredentialSession(storages?: DualStorageLike): void {
  const { local, session } = storages || getDefaultStorages();
  try {
    local?.removeItem(LOCAL_CREDENTIAL_SESSION_KEY);
  } catch {
    // ignore storage error
  }
  try {
    session?.removeItem(LOCAL_CREDENTIAL_SESSION_KEY);
  } catch {
    // ignore storage error
  }
}
