import { setCloudLocalItem } from './cloudLocalWrite';
import { collection, deleteDoc, doc, getDocs } from 'firebase/firestore';
import {
  auth,
  clearCachedDriveToken,
  db,
  getCachedSuperadminToken,
} from './firebase';
import { clearCentralRegistryMemoryCache } from './personasFirestore';

export const FACTORY_RESET_SENTINEL_KEY = 'sportpro_factory_reset_v2026_12_15';

const KNOWN_APP_INDEXED_DBS = [
  'sportpro_planning_media_blobs_v1',
  'sportpro_videolab_media_v1',
];

const STORE_REFRESH_EVENTS = [
  'sportpro-factory-reset',
  'sportpro-planning-updated',
  'sportpro-planning-external-updated',
  'sportpro-exercises-updated',
  'sportpro-training-lab-updated',
  'sportpro-tactical-arena-updated',
  'sportpro-videolab-updated',
  'sportpro-convocatorias-updated',
  'sportpro-instalaciones-updated',
  'sportpro-finanzas-updated',
  'sportpro-bookings-updated',
  'sportpro-personas-central-updated',
  'sportpro-exercise-pro-updated',
  'sportpro-media-updated',
  'sportpro-enrollment-updated',
  'sportpro-attendance-updated',
  'sportpro-categories-updated',
] as const;

const INSTITUTION_SUBCOLLECTIONS = [
  'module_items',
  'alerts',
  'chat_conversations',
  'chat_presence',
  'messages',
  'audit_logs',
  'planning_records',
  'planning_media',
  'exercises',
  'exerciseFavorites',
  'exerciseHistory',
  'dailyWorkouts',
  'workoutBlocks',
  'workoutExercises',
  'workoutGroups',
  'workoutParticipants',
  'workoutMaterials',
  'workoutTimers',
  'workoutDiagrams',
  'exerciseCategories',
  'exerciseTags',
  'exerciseVariants',
  'exerciseProgressions',
  'sports',
  'disciplineCategories',
  'trainingAreas',
  'facilities_pro',
  'dynamic_module_records',
  'workoutMedia',
  'exerciseMedia',
  'exerciseCollections',
  'convocatorias',
  'workoutExecution',
  'workoutTemplates',
  'hr_records',
  'contract_records',
  'scouting_records',
  'clearance_records',
  'enrollment_records',
  'technical_coaching_records',
  'physical_conditioning_records',
  'studio_class_records',
  'personal_training_records',
  'gym_operations_records',
  'strategic_hub',
  'academic_education_records',
  'training_academy_records',
  'artistic_academy_records',
  'aquatic_center_records',
  'martial_arts_records',
  'wellness_recovery_records',
  'camp_colony_records',
  'workoutHistory',
  'feed_posts',
  'feed_stories',
  'person_invitations',
  'join_requests',
  'family_links',
  'family_authorizations',
  'branches',
  'onboarding_batches',
  'clinical_intakes',
  'kinesiology_records',
  'nutrition_records',
  'food_operations_records',
  'memberships',
] as const;

const SUPERADMIN_ROOT_COLLECTIONS = [
  'institution_codes',
  'global_exercises',
  'ultra_live_config',
  'ultra_versions',
  'ultra_backups',
  'ultra_locks',
  'ultra_diagnostics',
  'platform_org_profiles',
  'platform_role_profiles',
  'platform_config',
  'users_public',
] as const;

function isFirebaseKey(key: string): boolean {
  return key.startsWith('firebase:') || key.startsWith('firebaseLocalStorage');
}

function isFirebaseDbName(name: string): boolean {
  const lower = name.toLowerCase();
  return lower.startsWith('firebase');
}

function removeSyncBrowserKeys(options: {
  preserveFirebaseAuth: boolean;
  preserveFactoryMarker: boolean;
}): number {
  if (typeof window === 'undefined') return 0;
  let removed = 0;

  try {
    const keys: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k) keys.push(k);
    }
    for (const key of keys) {
      if (options.preserveFactoryMarker && key === FACTORY_RESET_SENTINEL_KEY) continue;
      if (options.preserveFirebaseAuth && isFirebaseKey(key)) continue;
      window.localStorage.removeItem(key);
      removed += 1;
    }
  } catch {
    // ignore storage errors
  }

  try {
    const sessionKeys: string[] = [];
    for (let i = 0; i < window.sessionStorage.length; i += 1) {
      const k = window.sessionStorage.key(i);
      if (k) sessionKeys.push(k);
    }
    for (const key of sessionKeys) {
      if (options.preserveFirebaseAuth && isFirebaseKey(key)) continue;
      window.sessionStorage.removeItem(key);
    }
  } catch {
    // ignore sessionStorage errors
  }

  return removed;
}

function deleteIndexedDbByName(dbName: string): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.deleteDatabase(dbName);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
      req.onblocked = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

async function wipeIndexedDbsAndCaches(): Promise<{ indexedDbsCleared: number; cachesCleared: number }> {
  if (typeof window === 'undefined') {
    return { indexedDbsCleared: 0, cachesCleared: 0 };
  }

  let indexedDbsCleared = 0;
  let cachesCleared = 0;

  try {
    if (window.indexedDB) {
      const dbNames = new Set<string>(KNOWN_APP_INDEXED_DBS);
      const idbAny = window.indexedDB as IDBFactory & {
        databases?: () => Promise<Array<{ name?: string }>>;
      };
      if (typeof idbAny.databases === 'function') {
        try {
          const list = await idbAny.databases();
          for (const entry of list) {
            if (entry.name && !isFirebaseDbName(entry.name)) {
              dbNames.add(entry.name);
            }
          }
        } catch {
          // databases() unsupported in some browsers
        }
      }
      for (const name of dbNames) {
        if (!isFirebaseDbName(name)) {
          const ok = await deleteIndexedDbByName(name);
          if (ok) indexedDbsCleared += 1;
        }
      }
    }
  } catch {
    // ignore IndexedDB errors
  }

  try {
    if ('caches' in window && window.caches) {
      const cacheKeys = await window.caches.keys();
      await Promise.all(
        cacheKeys.map(async (cacheKey) => {
          const deleted = await window.caches.delete(cacheKey);
          if (deleted) cachesCleared += 1;
        })
      );
    }
  } catch {
    // ignore CacheStorage errors
  }

  return { indexedDbsCleared, cachesCleared };
}

export function dispatchStoreRefreshEvents(): void {
  if (typeof window === 'undefined') return;
  for (const eventName of STORE_REFRESH_EVENTS) {
    try {
      window.dispatchEvent(new CustomEvent(eventName));
    } catch {
      // ignore event dispatch errors
    }
  }
}

export async function wipeAllAppBrowserStorage(options?: {
  preserveFirebaseAuth?: boolean;
  preserveFactoryMarker?: boolean;
  clearTokens?: boolean;
}): Promise<{ localKeysRemoved: number; indexedDbsCleared: number; cachesCleared: number }> {
  const preserveFirebaseAuth = options?.preserveFirebaseAuth ?? true;
  const preserveFactoryMarker = options?.preserveFactoryMarker ?? true;

  clearCentralRegistryMemoryCache();
  if (options?.clearTokens) {
    clearCachedDriveToken();
  }

  const localKeysRemoved = removeSyncBrowserKeys({
    preserveFirebaseAuth,
    preserveFactoryMarker,
  });

  if (preserveFactoryMarker && typeof window !== 'undefined') {
    try {
      setCloudLocalItem(FACTORY_RESET_SENTINEL_KEY, 'done');
    } catch {
      // ignore storage errors
    }
  }

  const { indexedDbsCleared, cachesCleared } = await wipeIndexedDbsAndCaches();
  return { localKeysRemoved, indexedDbsCleared, cachesCleared };
}

/**
 * Runs once on startup before React mounts so any pre-existing browser data
 * from earlier sessions is removed immediately and never hydrates back.
 */
export function runOneTimeFactoryBootReset(): void {
  if (typeof window === 'undefined') return;
  try {
    if (window.localStorage.getItem(FACTORY_RESET_SENTINEL_KEY) === 'done') {
      return;
    }
    clearCentralRegistryMemoryCache();
    removeSyncBrowserKeys({
      preserveFirebaseAuth: true,
      preserveFactoryMarker: true,
    });
    setCloudLocalItem(FACTORY_RESET_SENTINEL_KEY, 'done');
    void wipeIndexedDbsAndCaches();
  } catch {
    // ignore startup storage failures
  }
}

async function deleteCollectionDocsSafe(pathSegments: [string, ...string[]]): Promise<number> {
  let deleted = 0;
  try {
    const colRef = collection(db, ...pathSegments);
    const snap = await getDocs(colRef);
    for (const d of snap.docs) {
      try {
        await deleteDoc(d.ref);
        deleted += 1;
      } catch {
        // skip docs blocked by granular security rules
      }
    }
  } catch {
    // skip unreadable collections for current role
  }
  return deleted;
}

async function deleteInstitutionCloudDataSafe(institutionId: string): Promise<number> {
  if (!institutionId) return 0;
  let deleted = 0;

  // Delete persons + nested private subdocs first
  try {
    const personsSnap = await getDocs(collection(db, 'institutions', institutionId, 'persons'));
    for (const personDoc of personsSnap.docs) {
      deleted += await deleteCollectionDocsSafe([
        'institutions',
        institutionId,
        'persons',
        personDoc.id,
        'private',
      ]);
      try {
        await deleteDoc(personDoc.ref);
        deleted += 1;
      } catch {
        // ignore rule-restricted delete
      }
    }
  } catch {
    // ignore if unreadable
  }

  for (const subCol of INSTITUTION_SUBCOLLECTIONS) {
    deleted += await deleteCollectionDocsSafe(['institutions', institutionId, subCol]);
  }

  try {
    await deleteDoc(doc(db, 'institutions', institutionId));
    deleted += 1;
  } catch {
    // ignore if non-admin
  }

  return deleted;
}

export interface FactoryResetReport {
  ok: boolean;
  localKeysRemoved: number;
  indexedDbsCleared: number;
  cachesCleared: number;
  serverPurged: boolean;
  firestoreDocsDeleted: number;
}

export async function executeFullFactoryReset(options: {
  institutionId?: string;
  isSuperadmin?: boolean;
  includeServerAndCloud?: boolean;
  onResetContexts?: () => void;
}): Promise<FactoryResetReport> {
  clearCentralRegistryMemoryCache();
  clearCachedDriveToken();

  options.onResetContexts?.();

  const browserReport = await wipeAllAppBrowserStorage({
    preserveFirebaseAuth: true,
    preserveFactoryMarker: true,
    clearTokens: true,
  });

  dispatchStoreRefreshEvents();

  let serverPurged = false;
  let firestoreDocsDeleted = 0;

  if (options.includeServerAndCloud && (auth?.currentUser || (options.isSuperadmin && getCachedSuperadminToken()))) {
    let bearerToken: string | null = getCachedSuperadminToken();
    if (!bearerToken && auth?.currentUser) {
      try {
        bearerToken = await auth.currentUser.getIdToken();
      } catch {
        bearerToken = null;
      }
    }

    if (bearerToken && options.isSuperadmin) {
      try {
        const res = await fetch('/api/admin/purge', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${bearerToken}`,
          },
          body: JSON.stringify({ confirmPhrase: 'PURGAR_SPORTPRO_DEFINITIVO' }),
        });
        if (res.ok) {
          serverPurged = true;
        }
      } catch {
        // ignore network errors during purge
      }
    }

    if (auth.currentUser?.emailVerified) {
      const instIdsToClean = new Set<string>();
      if (options.institutionId) {
        instIdsToClean.add(options.institutionId);
      }

      if (options.isSuperadmin) {
        try {
          const allInstSnap = await getDocs(collection(db, 'institutions'));
          for (const d of allInstSnap.docs) {
            instIdsToClean.add(d.id);
          }
        } catch {
          // ignore if query restricted
        }
      }

      for (const instId of instIdsToClean) {
        firestoreDocsDeleted += await deleteInstitutionCloudDataSafe(instId);
      }

      // Clean current user's preference/membership subcollections
      const uid = auth.currentUser.uid;
      for (const userSubCol of ['chat_prefs', 'feed_prefs', 'visual_prefs', 'memberships'] as const) {
        firestoreDocsDeleted += await deleteCollectionDocsSafe(['users', uid, userSubCol]);
      }

      if (options.isSuperadmin) {
        for (const rootCol of SUPERADMIN_ROOT_COLLECTIONS) {
          firestoreDocsDeleted += await deleteCollectionDocsSafe([rootCol]);
        }
      }
    }
  }

  // Final pass to clear any writes triggered asynchronously by effects during cleanup
  await wipeAllAppBrowserStorage({
    preserveFirebaseAuth: true,
    preserveFactoryMarker: true,
    clearTokens: true,
  });
  options.onResetContexts?.();
  dispatchStoreRefreshEvents();

  return {
    ok: true,
    localKeysRemoved: browserReport.localKeysRemoved,
    indexedDbsCleared: browserReport.indexedDbsCleared,
    cachesCleared: browserReport.cachesCleared,
    serverPurged,
    firestoreDocsDeleted,
  };
}
