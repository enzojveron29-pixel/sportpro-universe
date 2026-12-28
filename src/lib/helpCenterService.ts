import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import {
  DEFAULT_HELP_GLOBAL_SETTINGS,
  DEFAULT_USER_HELP_PREFERENCES,
  HelpAnalyticsStat,
  HelpArticleEntity,
  HelpFeedbackItem,
  HelpGlobalSettings,
  HelpTutorialEntity,
  HelpUnansweredQueryLog,
  HelpVersionEntry,
  UserHelpPreferences,
} from '../types/helpCenter';

const PREFS_STORAGE_PREFIX = 'sportpro_help_prefs_v1';
const GLOBAL_SETTINGS_STORAGE_KEY = 'sportpro_help_global_settings_v1';
const CUSTOM_ARTICLES_STORAGE_KEY = 'sportpro_help_custom_articles_v1';
const CUSTOM_TUTORIALS_STORAGE_KEY = 'sportpro_help_custom_tutorials_v1';
const FEEDBACK_STORAGE_KEY = 'sportpro_help_feedback_v1';
const VERSIONS_STORAGE_KEY = 'sportpro_help_versions_v1';
const ANALYTICS_STORAGE_KEY = 'sportpro_help_analytics_v1';
const UNANSWERED_STORAGE_KEY = 'sportpro_help_unanswered_v1';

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

export function sanitizeFirestoreId(raw: string): string {
  return String(raw || 'doc')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 120);
}

function isVerifiedFirebaseSession(expectedUid?: string): boolean {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  if (expectedUid && user.uid !== expectedUid) return false;
  return true;
}

export function buildUserHelpPrefsStorageKey(userId: string, institutionId: string): string {
  return `${PREFS_STORAGE_PREFIX}::${userId || 'anon'}::${institutionId || 'global'}`;
}

export function loadUserHelpPrefsLocal(userId: string, institutionId: string): UserHelpPreferences {
  const storage = getStorageSafe();
  if (!storage || !userId) return { ...DEFAULT_USER_HELP_PREFERENCES };
  try {
    const raw = storage.getItem(buildUserHelpPrefsStorageKey(userId, institutionId));
    if (!raw) return { ...DEFAULT_USER_HELP_PREFERENCES };
    const parsed = JSON.parse(raw) as Partial<UserHelpPreferences>;
    return {
      ...DEFAULT_USER_HELP_PREFERENCES,
      ...parsed,
      viewedIds: Array.isArray(parsed.viewedIds) ? parsed.viewedIds.slice(0, 200) : [],
      dismissedHintIds: Array.isArray(parsed.dismissedHintIds) ? parsed.dismissedHintIds.slice(0, 100) : [],
    };
  } catch {
    return { ...DEFAULT_USER_HELP_PREFERENCES };
  }
}

export function saveUserHelpPrefsLocal(
  userId: string,
  institutionId: string,
  prefs: UserHelpPreferences
): void {
  const storage = getStorageSafe();
  if (!storage || !userId) return;
  try {
    storage.setItem(buildUserHelpPrefsStorageKey(userId, institutionId), JSON.stringify(prefs));
  } catch {
    // ignore quota issues
  }
}

function sanitizeHelpPrefsForFirestore(prefs: UserHelpPreferences): Record<string, unknown> {
  return {
    showInfoButtons: Boolean(prefs.showInfoButtons),
    showTutorials: Boolean(prefs.showTutorials),
    autoSuggestions: Boolean(prefs.autoSuggestions),
    orientationMessages: Boolean(prefs.orientationMessages),
    hoverExplanations: Boolean(prefs.hoverExplanations),
    guidedToursEnabled: Boolean(prefs.guidedToursEnabled),
    defaultDetailLevel:
      prefs.defaultDetailLevel === 'basica' ||
      prefs.defaultDetailLevel === 'avanzada'
        ? prefs.defaultDetailLevel
        : 'detallada',
    reShowViewed: Boolean(prefs.reShowViewed),
    viewedIds: Array.isArray(prefs.viewedIds) ? prefs.viewedIds.slice(0, 150) : [],
    dismissedHintIds: Array.isArray(prefs.dismissedHintIds) ? prefs.dismissedHintIds.slice(0, 80) : [],
    updatedAtISO: prefs.updatedAtISO || new Date().toISOString(),
  };
}

export async function loadUserHelpPrefsFromFirestore(
  userId: string,
  institutionId: string
): Promise<UserHelpPreferences | null> {
  if (!isVerifiedFirebaseSession(userId)) return null;
  try {
    const snap = await getDoc(doc(db, 'users', userId, 'help_prefs', institutionId || 'global'));
    if (!snap.exists()) return null;
    const data = snap.data() as { prefs?: Partial<UserHelpPreferences> };
    if (!data?.prefs) return null;
    const merged: UserHelpPreferences = {
      ...DEFAULT_USER_HELP_PREFERENCES,
      ...data.prefs,
      viewedIds: Array.isArray(data.prefs.viewedIds) ? data.prefs.viewedIds : [],
      dismissedHintIds: Array.isArray(data.prefs.dismissedHintIds) ? data.prefs.dismissedHintIds : [],
    };
    saveUserHelpPrefsLocal(userId, institutionId, merged);
    return merged;
  } catch {
    return null;
  }
}

export async function saveUserHelpPrefs(
  userId: string,
  institutionId: string,
  prefs: UserHelpPreferences
): Promise<void> {
  const stamped: UserHelpPreferences = {
    ...prefs,
    updatedAtISO: new Date().toISOString(),
  };
  saveUserHelpPrefsLocal(userId, institutionId, stamped);

  if (!isVerifiedFirebaseSession(userId)) return;
  try {
    await setDoc(doc(db, 'users', userId, 'help_prefs', institutionId || 'global'), {
      userId,
      institutionId: institutionId || 'global',
      prefs: sanitizeHelpPrefsForFirestore(stamped),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('No se pudo sincronizar help_prefs en Firestore (se mantiene copia local):', err);
  }
}

// ============================================================================
// CONFIGURACIÓN GLOBAL DE AYUDA
// ============================================================================

export function loadGlobalHelpSettingsLocal(): HelpGlobalSettings {
  const storage = getStorageSafe();
  if (!storage) return { ...DEFAULT_HELP_GLOBAL_SETTINGS };
  try {
    const raw = storage.getItem(GLOBAL_SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_HELP_GLOBAL_SETTINGS };
    return { ...DEFAULT_HELP_GLOBAL_SETTINGS, ...(JSON.parse(raw) as Partial<HelpGlobalSettings>) };
  } catch {
    return { ...DEFAULT_HELP_GLOBAL_SETTINGS };
  }
}

export async function loadGlobalHelpSettings(): Promise<HelpGlobalSettings> {
  const local = loadGlobalHelpSettingsLocal();
  if (!isVerifiedFirebaseSession()) return local;
  try {
    const snap = await getDoc(doc(db, 'help_settings', 'global'));
    if (!snap.exists()) return local;
    const data = snap.data() as Partial<HelpGlobalSettings>;
    const merged: HelpGlobalSettings = { ...DEFAULT_HELP_GLOBAL_SETTINGS, ...data };
    const storage = getStorageSafe();
    storage?.setItem(GLOBAL_SETTINGS_STORAGE_KEY, JSON.stringify(merged));
    return merged;
  } catch {
    return local;
  }
}

export async function saveGlobalHelpSettings(settings: HelpGlobalSettings): Promise<void> {
  const stamped: HelpGlobalSettings = {
    ...settings,
    updatedAtISO: new Date().toISOString(),
  };
  const storage = getStorageSafe();
  try {
    storage?.setItem(GLOBAL_SETTINGS_STORAGE_KEY, JSON.stringify(stamped));
  } catch {
    // ignore
  }
  if (!isVerifiedFirebaseSession()) return;
  try {
    await setDoc(doc(db, 'help_settings', 'global'), {
      ...stamped,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('No se pudo guardar settings de ayuda en Firestore:', err);
  }
}

// ============================================================================
// ARTÍCULOS Y TUTORIALES CMS (ADMIN / EDITORES AUTORIZADOS)
// ============================================================================

export function loadCustomArticlesLocal(): Record<string, HelpArticleEntity> {
  const storage = getStorageSafe();
  if (!storage) return {};
  try {
    const raw = storage.getItem(CUSTOM_ARTICLES_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, HelpArticleEntity>;
  } catch {
    return {};
  }
}

export async function loadCustomArticles(includeDrafts = false): Promise<Record<string, HelpArticleEntity>> {
  const local = loadCustomArticlesLocal();
  if (!isVerifiedFirebaseSession()) return local;
  try {
    const articlesCol = collection(db, 'help_articles');
    const q = includeDrafts
      ? articlesCol
      : query(articlesCol, where('status', '==', 'published'));
    const snap = await getDocs(q);
    const next = { ...local };
    snap.forEach((docSnap) => {
      const data = docSnap.data() as HelpArticleEntity;
      if (data?.id) {
        next[data.id] = data;
      }
    });
    const storage = getStorageSafe();
    storage?.setItem(CUSTOM_ARTICLES_STORAGE_KEY, JSON.stringify(next));
    return next;
  } catch {
    return local;
  }
}

export async function saveCustomArticle(article: HelpArticleEntity): Promise<void> {
  const current = loadCustomArticlesLocal();
  const next = { ...current, [article.id]: article };
  const storage = getStorageSafe();
  try {
    storage?.setItem(CUSTOM_ARTICLES_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  if (!isVerifiedFirebaseSession()) return;
  try {
    const docId = sanitizeFirestoreId(article.id);
    await setDoc(doc(db, 'help_articles', docId), {
      ...article,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('No se pudo guardar artículo de ayuda en Firestore:', err);
  }
}

export function loadCustomTutorialsLocal(): Record<string, HelpTutorialEntity> {
  const storage = getStorageSafe();
  if (!storage) return {};
  try {
    const raw = storage.getItem(CUSTOM_TUTORIALS_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, HelpTutorialEntity>;
  } catch {
    return {};
  }
}

export async function saveCustomTutorial(tut: HelpTutorialEntity): Promise<void> {
  const current = loadCustomTutorialsLocal();
  const next = { ...current, [tut.id]: tut };
  const storage = getStorageSafe();
  try {
    storage?.setItem(CUSTOM_TUTORIALS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  if (!isVerifiedFirebaseSession()) return;
  try {
    await setDoc(doc(db, 'help_tutorials', sanitizeFirestoreId(tut.id)), {
      ...tut,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('No se pudo guardar tutorial en Firestore:', err);
  }
}

// ============================================================================
// FEEDBACK, REPORTES DE ERROR Y VERSIONES
// ============================================================================

export function loadFeedbackLocal(): HelpFeedbackItem[] {
  const storage = getStorageSafe();
  if (!storage) return [];
  try {
    const raw = storage.getItem(FEEDBACK_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HelpFeedbackItem[]) : [];
  } catch {
    return [];
  }
}

export async function loadHelpFeedback(): Promise<HelpFeedbackItem[]> {
  const local = loadFeedbackLocal();
  if (!isVerifiedFirebaseSession()) return local;
  try {
    const q = query(
      collection(db, 'help_feedback'),
      orderBy('createdAtISO', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    const items: HelpFeedbackItem[] = [];
    snap.forEach((d) => items.push(d.data() as HelpFeedbackItem));
    const mergedMap = new Map<string, HelpFeedbackItem>();
    [...items, ...local].forEach((it) => mergedMap.set(it.id, it));
    const merged = Array.from(mergedMap.values()).sort((a, b) =>
      b.createdAtISO.localeCompare(a.createdAtISO)
    );
    getStorageSafe()?.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(merged.slice(0, 120)));
    return merged;
  } catch {
    return local;
  }
}

export async function submitHelpFeedback(item: HelpFeedbackItem): Promise<void> {
  const current = loadFeedbackLocal();
  const next = [item, ...current].slice(0, 120);
  try {
    getStorageSafe()?.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  if (!isVerifiedFirebaseSession(item.userId)) return;
  try {
    await setDoc(doc(db, 'help_feedback', sanitizeFirestoreId(item.id)), {
      ...item,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('No se pudo enviar feedback de ayuda a Firestore:', err);
  }
}

export async function updateFeedbackStatus(
  feedbackId: string,
  status: HelpFeedbackItem['status']
): Promise<void> {
  const current = loadFeedbackLocal().map((f) =>
    f.id === feedbackId ? { ...f, status } : f
  );
  try {
    getStorageSafe()?.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(current));
  } catch {
    // ignore
  }
  if (!isVerifiedFirebaseSession()) return;
  try {
    await updateDoc(doc(db, 'help_feedback', sanitizeFirestoreId(feedbackId)), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // ignore if local-only or non-admin
  }
}

export function loadHelpVersionsLocal(): HelpVersionEntry[] {
  const storage = getStorageSafe();
  if (!storage) return [];
  try {
    const raw = storage.getItem(VERSIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HelpVersionEntry[]) : [];
  } catch {
    return [];
  }
}

export async function recordHelpVersion(entry: HelpVersionEntry): Promise<void> {
  const current = loadHelpVersionsLocal();
  const next = [entry, ...current].slice(0, 150);
  try {
    getStorageSafe()?.setItem(VERSIONS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  if (!isVerifiedFirebaseSession(entry.editorUid)) return;
  try {
    await setDoc(doc(db, 'help_versions', sanitizeFirestoreId(entry.id)), {
      ...entry,
      createdAt: serverTimestamp(),
    });
  } catch {
    // ignore
  }
}

// ============================================================================
// ANALÍTICAS DE USO DE AYUDA (SIN INVENTAR DATOS Y PROTEGIENDO PRIVACIDAD)
// ============================================================================

export function loadHelpAnalyticsLocal(): Record<string, HelpAnalyticsStat> {
  const storage = getStorageSafe();
  if (!storage) return {};
  try {
    const raw = storage.getItem(ANALYTICS_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, HelpAnalyticsStat>;
  } catch {
    return {};
  }
}

export function recordHelpStatEvent(params: {
  helpId: string;
  title: string;
  moduleId: string;
  eventType: 'view' | 'helpful' | 'not_helpful' | 'resolved' | 'tutorial_start';
  userId?: string;
}): Record<string, HelpAnalyticsStat> {
  const current = loadHelpAnalyticsLocal();
  const prev = current[params.helpId] ?? {
    helpId: params.helpId,
    title: params.title,
    moduleId: params.moduleId,
    viewsCount: 0,
    helpfulCount: 0,
    notHelpfulCount: 0,
    resolvedCount: 0,
    tutorialStarts: 0,
    lastViewedISO: new Date().toISOString(),
  };

  const nextStat: HelpAnalyticsStat = {
    ...prev,
    title: params.title || prev.title,
    moduleId: params.moduleId || prev.moduleId,
    viewsCount: prev.viewsCount + (params.eventType === 'view' ? 1 : 0),
    helpfulCount: prev.helpfulCount + (params.eventType === 'helpful' ? 1 : 0),
    notHelpfulCount: prev.notHelpfulCount + (params.eventType === 'not_helpful' ? 1 : 0),
    resolvedCount: prev.resolvedCount + (params.eventType === 'resolved' ? 1 : 0),
    tutorialStarts: prev.tutorialStarts + (params.eventType === 'tutorial_start' ? 1 : 0),
    lastViewedISO: new Date().toISOString(),
  };

  const nextAll = { ...current, [params.helpId]: nextStat };
  try {
    getStorageSafe()?.setItem(ANALYTICS_STORAGE_KEY, JSON.stringify(nextAll));
  } catch {
    // ignore
  }

  if (params.userId && isVerifiedFirebaseSession(params.userId)) {
    const evtId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    void setDoc(doc(db, 'help_analytics_events', evtId), {
      id: evtId,
      userId: params.userId,
      helpId: params.helpId,
      moduleId: params.moduleId,
      eventType: params.eventType,
      createdAtISO: new Date().toISOString(),
      createdAt: serverTimestamp(),
    }).catch(() => {
      // non-fatal
    });
  }

  return nextAll;
}

export function loadUnansweredQueriesLocal(): HelpUnansweredQueryLog[] {
  const storage = getStorageSafe();
  if (!storage) return [];
  try {
    const raw = storage.getItem(UNANSWERED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HelpUnansweredQueryLog[]) : [];
  } catch {
    return [];
  }
}

export function recordUnansweredQuery(entry: HelpUnansweredQueryLog): HelpUnansweredQueryLog[] {
  const current = loadUnansweredQueriesLocal();
  const next = [entry, ...current].slice(0, 60);
  try {
    getStorageSafe()?.setItem(UNANSWERED_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}
