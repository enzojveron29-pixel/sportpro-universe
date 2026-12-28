import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { SYSTEM_AREAS, SYSTEM_MODULES } from '../data/catalog';
import {
  CURATED_ARTICLE_MAP,
  CURATED_HELP_ARTICLES,
  HELP_CHANGELOG,
  HELP_GLOSSARY,
  HELP_TUTORIALS,
  computeHelpCoverageReport,
  getAllCuratedAndDynamicModuleArticles,
  getAllHelpFaqs,
  getScreenHelpElements,
  resolveHelpArticle,
  searchHelpCenter,
  type HelpSearchResultItem,
} from '../data/helpCatalog';
import {
  loadCustomArticles,
  loadCustomArticlesLocal,
  loadCustomTutorialsLocal,
  loadFeedbackLocal,
  loadGlobalHelpSettings,
  loadGlobalHelpSettingsLocal,
  loadHelpAnalyticsLocal,
  loadHelpFeedback,
  loadHelpVersionsLocal,
  loadUnansweredQueriesLocal,
  loadUserHelpPrefsFromFirestore,
  loadUserHelpPrefsLocal,
  recordHelpStatEvent,
  recordHelpVersion,
  recordUnansweredQuery,
  saveCustomArticle,
  saveCustomTutorial,
  saveGlobalHelpSettings,
  saveUserHelpPrefs,
  submitHelpFeedback,
  updateFeedbackStatus,
} from '../lib/helpCenterService';
import {
  DEFAULT_HELP_GLOBAL_SETTINGS,
  DEFAULT_USER_HELP_PREFERENCES,
  HelpAnalyticsStat,
  HelpArticleEntity,
  HelpCoverageAuditItem,
  HelpDetailPreference,
  HelpFeedbackItem,
  HelpGlobalSettings,
  HelpHubSectionId,
  HelpModalityLevel,
  HelpTutorialEntity,
  HelpUnansweredQueryLog,
  HelpVersionEntry,
  UserHelpPreferences,
} from '../types/helpCenter';
import { useSportPro } from './SportProContext';

export interface ActiveContextualHint {
  id: string;
  helpId: string;
  title: string;
  message: string;
  severity: 'orientation' | 'warning';
  suggestedTutorialId?: string;
}

export interface HelpCenterContextValue {
  // Active contextual popover drawer
  activeHelpId: string | null;
  activeArticle: HelpArticleEntity | null;
  activeLevel: HelpModalityLevel;
  setActiveLevel: (level: HelpModalityLevel) => void;
  openHelp: (helpId: string, preferredLevel?: HelpModalityLevel) => void;
  closeHelp: () => void;

  // Hub navigation state (used when jumping to Centro de Ayuda sections / Preferencias)
  activeHubTab: 'hub' | 'preferencias' | 'admin';
  setActiveHubTab: (tab: 'hub' | 'preferencias' | 'admin') => void;
  activeHubSection: HelpHubSectionId;
  setActiveHubSection: (section: HelpHubSectionId) => void;
  openHelpHub: (tab?: 'hub' | 'preferencias' | 'admin', section?: HelpHubSectionId) => void;

  // Per-user isolated preferences
  userPrefs: UserHelpPreferences;
  updateUserPrefs: (patch: Partial<UserHelpPreferences>) => void;
  resetUserPrefs: () => void;

  // Context detector & non-blocking orientation hints
  contextualHint: ActiveContextualHint | null;
  dismissContextualHint: (hintId: string) => void;
  reportValidationHint: (helpId: string, message: string) => void;

  // Interactive guided tutorials
  tutorials: HelpTutorialEntity[];
  activeTutorial: HelpTutorialEntity | null;
  tutorialStepIndex: number;
  tutorialPaused: boolean;
  tutorialDemoMode: boolean;
  startTutorial: (tutorialId: string, safeDemo?: boolean) => void;
  nextTutorialStep: () => void;
  prevTutorialStep: () => void;
  togglePauseTutorial: () => void;
  restartTutorial: () => void;
  exitTutorial: () => void;

  // Search, articles & coverage
  searchArticles: (query: string) => HelpSearchResultItem[];
  logUnansweredSearch: (query: string) => void;
  resolveArticle: (helpId?: string | null) => HelpArticleEntity;
  getScreenElements: (moduleId: string) => HelpArticleEntity[];
  allModuleArticles: HelpArticleEntity[];
  allFaqs: ReturnType<typeof getAllHelpFaqs>;
  glossary: typeof HELP_GLOSSARY;
  changelog: typeof HELP_CHANGELOG;
  areas: typeof SYSTEM_AREAS;
  modules: typeof SYSTEM_MODULES;
  curatedArticles: HelpArticleEntity[];
  customArticles: Record<string, HelpArticleEntity>;
  coverageReport: HelpCoverageAuditItem[];

  // Global config & Admin CMS
  globalSettings: HelpGlobalSettings;
  canAdministerHelp: boolean;
  canSeeInfoButtons: boolean;
  updateGlobalSettings: (patch: Partial<HelpGlobalSettings>) => void;
  saveAdminArticle: (article: HelpArticleEntity, changeSummary?: string) => Promise<void>;
  saveAdminTutorial: (tutorial: HelpTutorialEntity) => Promise<void>;
  markArticleResolved: (helpId: string) => void;

  // Feedback, versions & analytics
  feedbackList: HelpFeedbackItem[];
  submitArticleFeedback: (params: {
    article: HelpArticleEntity;
    helpful: boolean;
    resolvedDoubt: boolean;
    clarityRating: 1 | 2 | 3 | 4 | 5;
    issueType: HelpFeedbackItem['issueType'];
    comment: string;
    extraInfoWanted?: string;
  }) => Promise<void>;
  setFeedbackItemStatus: (feedbackId: string, status: HelpFeedbackItem['status']) => Promise<void>;
  versionHistory: HelpVersionEntry[];
  analyticsStats: Record<string, HelpAnalyticsStat>;
  unansweredQueries: HelpUnansweredQueryLog[];
}

const HelpCenterContext = createContext<HelpCenterContextValue | undefined>(undefined);

function mapDetailPrefToModality(
  pref: HelpDetailPreference,
  allowedLevels: HelpModalityLevel[]
): HelpModalityLevel {
  const candidate: HelpModalityLevel =
    pref === 'basica' ? 'quick' : pref === 'avanzada' ? 'advanced' : 'complete';
  if (allowedLevels.includes(candidate)) return candidate;
  return allowedLevels[0] ?? 'complete';
}

export const HelpCenterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    user,
    activeInstitution,
    effectiveRole,
    activeModuleId,
    isModuleAllowed,
    navigateTo,
  } = useSportPro();

  const userId = user?.uid ?? 'anon';
  const institutionId = activeInstitution?.id || 'global';

  const [userPrefs, setUserPrefs] = useState<UserHelpPreferences>(() =>
    loadUserHelpPrefsLocal(userId, institutionId)
  );
  const [globalSettings, setGlobalSettings] = useState<HelpGlobalSettings>(() =>
    loadGlobalHelpSettingsLocal()
  );
  const [customArticles, setCustomArticles] = useState<Record<string, HelpArticleEntity>>(() =>
    loadCustomArticlesLocal()
  );
  const [customTutorials, setCustomTutorials] = useState<Record<string, HelpTutorialEntity>>(() =>
    loadCustomTutorialsLocal()
  );
  const [feedbackList, setFeedbackList] = useState<HelpFeedbackItem[]>(() => loadFeedbackLocal());
  const [versionHistory, setVersionHistory] = useState<HelpVersionEntry[]>(() =>
    loadHelpVersionsLocal()
  );
  const [analyticsStats, setAnalyticsStats] = useState<Record<string, HelpAnalyticsStat>>(() =>
    loadHelpAnalyticsLocal()
  );
  const [unansweredQueries, setUnansweredQueries] = useState<HelpUnansweredQueryLog[]>(() =>
    loadUnansweredQueriesLocal()
  );

  const [activeHelpId, setActiveHelpId] = useState<string | null>(null);
  const [activeLevel, setActiveLevelState] = useState<HelpModalityLevel>('complete');
  const [activeHubTab, setActiveHubTab] = useState<'hub' | 'preferencias' | 'admin'>('hub');
  const [activeHubSection, setActiveHubSection] = useState<HelpHubSectionId>('manual_general');

  const [activeTutorialId, setActiveTutorialId] = useState<string | null>(null);
  const [tutorialStepIndex, setTutorialStepIndex] = useState<number>(0);
  const [tutorialPaused, setTutorialPaused] = useState<boolean>(false);
  const [tutorialDemoMode, setTutorialDemoMode] = useState<boolean>(true);
  const [validationHint, setValidationHint] = useState<ActiveContextualHint | null>(null);

  const lastVisitedModulesRef = useRef<Set<string>>(new Set());

  const canAdministerHelp = useMemo(() => {
    if (
      effectiveRole === 'Superadmin' ||
      effectiveRole === 'Presidente' ||
      effectiveRole === 'Administrador' ||
      effectiveRole === 'Dueño de Gimnasio'
    ) {
      return true;
    }
    const email = (user?.email || '').trim().toLowerCase();
    return Boolean(
      email &&
        globalSettings.authorizedEditorEmails.some(
          (allowed) => allowed.trim().toLowerCase() === email
        )
    );
  }, [effectiveRole, user?.email, globalSettings.authorizedEditorEmails]);

  // Reload per-user preferences strictly scoped to (userId, institutionId) whenever account/institution changes
  useEffect(() => {
    const localPrefs = loadUserHelpPrefsLocal(userId, institutionId);
    setUserPrefs(localPrefs);
    setActiveHelpId(null);
    setValidationHint(null);

    let cancelled = false;
    if (user?.uid) {
      void loadUserHelpPrefsFromFirestore(user.uid, institutionId).then((remote) => {
        if (!cancelled && remote) {
          setUserPrefs(remote);
        }
      });
    }
    return () => {
      cancelled = true;
    };
  }, [userId, user?.uid, institutionId]);

  // Load global settings, CMS overrides, and feedback from Firestore on session ready
  useEffect(() => {
    let cancelled = false;
    void loadGlobalHelpSettings().then((settings) => {
      if (!cancelled) setGlobalSettings(settings);
    });
    void loadCustomArticles(canAdministerHelp).then((articles) => {
      if (!cancelled) setCustomArticles(articles);
    });
    void loadHelpFeedback().then((items) => {
      if (!cancelled) setFeedbackList(items);
    });
    return () => {
      cancelled = true;
    };
  }, [canAdministerHelp, user?.uid]);

  // Sync default modality level with user preference
  useEffect(() => {
    if (!activeHelpId) {
      setActiveLevelState(
        mapDetailPrefToModality(userPrefs.defaultDetailLevel, globalSettings.allowedLevels)
      );
    }
  }, [userPrefs.defaultDetailLevel, globalSettings.allowedLevels, activeHelpId]);

  // Global Esc shortcut to close help drawer cleanly
  useEffect(() => {
    if (!activeHelpId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveHelpId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeHelpId]);

  const updateUserPrefs = useCallback(
    (patch: Partial<UserHelpPreferences>) => {
      setUserPrefs((prev) => {
        const next: UserHelpPreferences = {
          ...prev,
          ...patch,
          updatedAtISO: new Date().toISOString(),
        };
        void saveUserHelpPrefs(userId, institutionId, next);
        return next;
      });
    },
    [userId, institutionId]
  );

  const resetUserPrefs = useCallback(() => {
    const restored: UserHelpPreferences = {
      ...DEFAULT_USER_HELP_PREFERENCES,
      updatedAtISO: new Date().toISOString(),
    };
    setUserPrefs(restored);
    setValidationHint(null);
    void saveUserHelpPrefs(userId, institutionId, restored);
  }, [userId, institutionId]);

  const setActiveLevel = useCallback(
    (level: HelpModalityLevel) => {
      const allowed = globalSettings.allowedLevels;
      if (allowed.includes(level)) {
        setActiveLevelState(level);
      } else if (allowed[0]) {
        setActiveLevelState(allowed[0]);
      }
    },
    [globalSettings.allowedLevels]
  );

  const openHelp = useCallback(
    (helpId: string, preferredLevel?: HelpModalityLevel) => {
      const article = resolveHelpArticle({
        helpId,
        activeModuleId,
        customArticles,
      });

      const targetLevel =
        preferredLevel && globalSettings.allowedLevels.includes(preferredLevel)
          ? preferredLevel
          : mapDetailPrefToModality(userPrefs.defaultDetailLevel, globalSettings.allowedLevels);

      setActiveHelpId(article.id);
      setActiveLevelState(targetLevel);

      const nextStats = recordHelpStatEvent({
        helpId: article.id,
        title: article.subfunctionName
          ? `${article.functionName} · ${article.subfunctionName}`
          : article.functionName,
        moduleId: article.moduleId,
        eventType: 'view',
        userId: user?.uid,
      });
      setAnalyticsStats(nextStats);

      if (!userPrefs.viewedIds.includes(article.id)) {
        updateUserPrefs({
          viewedIds: [article.id, ...userPrefs.viewedIds].slice(0, 150),
        });
      }
    },
    [
      activeModuleId,
      customArticles,
      globalSettings.allowedLevels,
      userPrefs.defaultDetailLevel,
      userPrefs.viewedIds,
      user?.uid,
      updateUserPrefs,
    ]
  );

  const closeHelp = useCallback(() => {
    setActiveHelpId(null);
  }, []);

  const openHelpHub = useCallback(
    (tab: 'hub' | 'preferencias' | 'admin' = 'hub', section: HelpHubSectionId = 'manual_general') => {
      setActiveHelpId(null);
      setActiveHubTab(tab);
      setActiveHubSection(section);
      navigateTo('centro_ayuda');
    },
    [navigateTo]
  );

  const tutorials = useMemo(() => {
    const merged = new Map<string, HelpTutorialEntity>();
    HELP_TUTORIALS.forEach((t) => merged.set(t.id, t));
    Object.values(customTutorials).forEach((t) => {
      if (t.status === 'published' || canAdministerHelp) merged.set(t.id, t);
    });
    return Array.from(merged.values());
  }, [customTutorials, canAdministerHelp]);

  const activeTutorial = useMemo(
    () => tutorials.find((t) => t.id === activeTutorialId) ?? null,
    [tutorials, activeTutorialId]
  );

  const navigateForTutorialStep = useCallback(
    (tut: HelpTutorialEntity, stepIndex: number) => {
      const step = tut.steps[stepIndex];
      if (!step) return;
      if (
        step.targetModuleId &&
        step.targetModuleId !== activeModuleId &&
        isModuleAllowed(step.targetModuleId)
      ) {
        navigateTo(step.targetModuleId);
      }
    },
    [activeModuleId, isModuleAllowed, navigateTo]
  );

  const startTutorial = useCallback(
    (tutorialId: string, safeDemo = true) => {
      const tut = tutorials.find((t) => t.id === tutorialId);
      if (!tut) return;
      setActiveHelpId(null);
      setActiveTutorialId(tut.id);
      setTutorialStepIndex(0);
      setTutorialPaused(false);
      setTutorialDemoMode(safeDemo);
      navigateForTutorialStep(tut, 0);

      const nextStats = recordHelpStatEvent({
        helpId: tut.id,
        title: tut.title,
        moduleId: tut.moduleId,
        eventType: 'tutorial_start',
        userId: user?.uid,
      });
      setAnalyticsStats(nextStats);
    },
    [tutorials, navigateForTutorialStep, user?.uid]
  );

  const nextTutorialStep = useCallback(() => {
    if (!activeTutorial) return;
    if (tutorialStepIndex + 1 >= activeTutorial.steps.length) {
      setActiveTutorialId(null);
      setTutorialStepIndex(0);
      return;
    }
    const nextIdx = tutorialStepIndex + 1;
    setTutorialStepIndex(nextIdx);
    navigateForTutorialStep(activeTutorial, nextIdx);
  }, [activeTutorial, tutorialStepIndex, navigateForTutorialStep]);

  const prevTutorialStep = useCallback(() => {
    if (!activeTutorial || tutorialStepIndex <= 0) return;
    const prevIdx = tutorialStepIndex - 1;
    setTutorialStepIndex(prevIdx);
    navigateForTutorialStep(activeTutorial, prevIdx);
  }, [activeTutorial, tutorialStepIndex, navigateForTutorialStep]);

  const togglePauseTutorial = useCallback(() => {
    setTutorialPaused((prev) => !prev);
  }, []);

  const restartTutorial = useCallback(() => {
    if (!activeTutorial) return;
    setTutorialStepIndex(0);
    setTutorialPaused(false);
    navigateForTutorialStep(activeTutorial, 0);
  }, [activeTutorial, navigateForTutorialStep]);

  const exitTutorial = useCallback(() => {
    setActiveTutorialId(null);
    setTutorialStepIndex(0);
    setTutorialPaused(false);
  }, []);

  // Context detector: automatically detects active screen & suggests relevant help / tutorial on first visit
  const contextualHint = useMemo<ActiveContextualHint | null>(() => {
    if (validationHint) {
      if (
        !userPrefs.reShowViewed &&
        userPrefs.dismissedHintIds.includes(validationHint.id)
      ) {
        return null;
      }
      return validationHint;
    }

    if (!globalSettings.globalEnabled) return null;
    if (!userPrefs.autoSuggestions && !userPrefs.orientationMessages) return null;
    if (activeModuleId === 'centro_ayuda') return null;

    const hintId = `hint_${activeModuleId}`;
    if (userPrefs.dismissedHintIds.includes(hintId)) return null;
    if (!userPrefs.reShowViewed && userPrefs.viewedIds.includes(activeModuleId)) return null;

    const art = resolveHelpArticle({ helpId: activeModuleId, activeModuleId, customArticles });
    const matchingTut = tutorials.find(
      (t) => t.moduleId === activeModuleId && t.status === 'published'
    );

    const isCriticalModule =
      activeModuleId === 'emergencias' ||
      activeModuleId === 'finanzas' ||
      activeModuleId === 'ficha_medica' ||
      activeModuleId === 'inscripcion_integral';

    if (!isCriticalModule && lastVisitedModulesRef.current.has(activeModuleId) && !matchingTut) {
      return null;
    }

    return {
      id: hintId,
      helpId: art.id,
      title: art.moduleName,
      message: art.quickSummary,
      severity: art.isMandatoryWarning ? 'warning' : 'orientation',
      suggestedTutorialId: userPrefs.showTutorials && userPrefs.guidedToursEnabled ? matchingTut?.id : undefined,
    };
  }, [
    validationHint,
    globalSettings.globalEnabled,
    userPrefs.autoSuggestions,
    userPrefs.orientationMessages,
    userPrefs.dismissedHintIds,
    userPrefs.reShowViewed,
    userPrefs.viewedIds,
    userPrefs.showTutorials,
    userPrefs.guidedToursEnabled,
    activeModuleId,
    customArticles,
    tutorials,
  ]);

  useEffect(() => {
    lastVisitedModulesRef.current.add(activeModuleId);
    setValidationHint(null);
  }, [activeModuleId]);

  const dismissContextualHint = useCallback(
    (hintId: string) => {
      if (validationHint?.id === hintId) {
        setValidationHint(null);
      }
      if (!userPrefs.dismissedHintIds.includes(hintId)) {
        updateUserPrefs({
          dismissedHintIds: [hintId, ...userPrefs.dismissedHintIds].slice(0, 80),
        });
      }
    },
    [validationHint, userPrefs.dismissedHintIds, updateUserPrefs]
  );

  const reportValidationHint = useCallback(
    (helpId: string, message: string) => {
      const art = resolveHelpArticle({ helpId, activeModuleId, customArticles });
      setValidationHint({
        id: `val_${helpId}_${Date.now()}`,
        helpId: art.id,
        title: `Asistencia ante validación en ${art.functionName}`,
        message,
        severity: 'warning',
      });
    },
    [activeModuleId, customArticles]
  );

  const activeArticle = useMemo(() => {
    if (!activeHelpId) return null;
    return resolveHelpArticle({
      helpId: activeHelpId,
      activeModuleId,
      customArticles,
    });
  }, [activeHelpId, activeModuleId, customArticles]);

  const resolveArticleFn = useCallback(
    (helpId?: string | null) =>
      resolveHelpArticle({ helpId, activeModuleId, customArticles }),
    [activeModuleId, customArticles]
  );

  const getScreenElementsFn = useCallback(
    (moduleId: string) => getScreenHelpElements(moduleId, customArticles),
    [customArticles]
  );

  const searchArticles = useCallback(
    (query: string) =>
      searchHelpCenter({
        query,
        effectiveRole,
        isModuleAllowed: (modId) => isModuleAllowed(modId),
        customArticles,
      }),
    [effectiveRole, isModuleAllowed, customArticles]
  );

  const logUnansweredSearch = useCallback(
    (query: string) => {
      const trimmed = query.trim();
      if (trimmed.length < 3) return;
      const next = recordUnansweredQuery({
        id: `uq_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        query: trimmed,
        role: effectiveRole,
        moduleId: activeModuleId,
        createdAtISO: new Date().toISOString(),
      });
      setUnansweredQueries(next);
    },
    [effectiveRole, activeModuleId]
  );

  const allModuleArticles = useMemo(
    () => getAllCuratedAndDynamicModuleArticles(customArticles),
    [customArticles]
  );

  const allFaqs = useMemo(() => getAllHelpFaqs(customArticles), [customArticles]);

  const coverageReport = useMemo(
    () => computeHelpCoverageReport(customArticles),
    [customArticles]
  );

  const updateGlobalSettings = useCallback(
    (patch: Partial<HelpGlobalSettings>) => {
      if (!canAdministerHelp) return;
      setGlobalSettings((prev) => {
        const next: HelpGlobalSettings = {
          ...prev,
          ...patch,
          updatedAtISO: new Date().toISOString(),
          updatedByName: user?.displayName || 'Administrador',
        };
        void saveGlobalHelpSettings(next);
        void recordHelpVersion({
          id: `ver_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          helpId: 'global_settings',
          articleTitle: 'Configuración Global del Centro de Ayuda',
          action: 'settings',
          summary: `Actualización de configuración global (${next.globalEnabled ? 'Activo' : 'Pausado'}).`,
          version: 1,
          editorUid: user?.uid || 'admin',
          editorName: user?.displayName || 'Administrador',
          createdAtISO: new Date().toISOString(),
        }).then(() => setVersionHistory(loadHelpVersionsLocal()));
        return next;
      });
    },
    [canAdministerHelp, user?.displayName, user?.uid]
  );

  const saveAdminArticle = useCallback(
    async (article: HelpArticleEntity, changeSummary = 'Actualización de ficha de ayuda') => {
      if (!canAdministerHelp) return;
      const prev = customArticles[article.id] ?? CURATED_ARTICLE_MAP[article.id];
      const nextVersion = (prev?.version ?? article.version ?? 0) + 1;
      const stamped: HelpArticleEntity = {
        ...article,
        version: nextVersion,
        updatedAtISO: new Date().toISOString(),
        updatedByName: user?.displayName || 'Administrador',
        isSystemGenerated: false,
      };
      setCustomArticles((curr) => ({ ...curr, [stamped.id]: stamped }));
      await saveCustomArticle(stamped);

      const verEntry: HelpVersionEntry = {
        id: `ver_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        helpId: stamped.id,
        articleTitle: stamped.functionName,
        action: stamped.status === 'published' ? (prev ? 'update' : 'create') : 'mark_review',
        summary: changeSummary,
        version: nextVersion,
        editorUid: user?.uid || 'admin',
        editorName: user?.displayName || 'Administrador',
        createdAtISO: new Date().toISOString(),
      };
      await recordHelpVersion(verEntry);
      setVersionHistory(loadHelpVersionsLocal());
    },
    [canAdministerHelp, customArticles, user?.displayName, user?.uid]
  );

  const saveAdminTutorial = useCallback(
    async (tutorial: HelpTutorialEntity) => {
      if (!canAdministerHelp) return;
      const stamped: HelpTutorialEntity = {
        ...tutorial,
        updatedAtISO: new Date().toISOString(),
      };
      setCustomTutorials((curr) => ({ ...curr, [stamped.id]: stamped }));
      await saveCustomTutorial(stamped);
    },
    [canAdministerHelp]
  );

  const markArticleResolved = useCallback(
    (helpId: string) => {
      const art = resolveHelpArticle({ helpId, activeModuleId, customArticles });
      const nextStats = recordHelpStatEvent({
        helpId: art.id,
        title: art.functionName,
        moduleId: art.moduleId,
        eventType: 'resolved',
        userId: user?.uid,
      });
      setAnalyticsStats(nextStats);
    },
    [activeModuleId, customArticles, user?.uid]
  );

  const submitArticleFeedback = useCallback(
    async ({
      article,
      helpful,
      resolvedDoubt,
      clarityRating,
      issueType,
      comment,
      extraInfoWanted,
    }: {
      article: HelpArticleEntity;
      helpful: boolean;
      resolvedDoubt: boolean;
      clarityRating: 1 | 2 | 3 | 4 | 5;
      issueType: HelpFeedbackItem['issueType'];
      comment: string;
      extraInfoWanted?: string;
    }) => {
      const item: HelpFeedbackItem = {
        id: `fb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        helpId: article.id,
        articleTitle: article.subfunctionName
          ? `${article.functionName} (${article.subfunctionName})`
          : article.functionName,
        moduleId: article.moduleId,
        userId: user?.uid || 'anon',
        userName: user?.displayName || 'Usuario',
        userRole: effectiveRole,
        helpful,
        resolvedDoubt,
        clarityRating,
        extraInfoWanted: extraInfoWanted?.trim() || undefined,
        issueType,
        comment: comment.trim(),
        status: 'open',
        createdAtISO: new Date().toISOString(),
      };
      setFeedbackList((prev) => [item, ...prev]);
      await submitHelpFeedback(item);

      const nextStats = recordHelpStatEvent({
        helpId: article.id,
        title: article.functionName,
        moduleId: article.moduleId,
        eventType: helpful ? 'helpful' : 'not_helpful',
        userId: user?.uid,
      });
      setAnalyticsStats(nextStats);
      if (resolvedDoubt) {
        markArticleResolved(article.id);
      }
    },
    [user?.uid, user?.displayName, effectiveRole, markArticleResolved]
  );

  const setFeedbackItemStatus = useCallback(
    async (feedbackId: string, status: HelpFeedbackItem['status']) => {
      if (!canAdministerHelp) return;
      setFeedbackList((prev) =>
        prev.map((f) => (f.id === feedbackId ? { ...f, status } : f))
      );
      await updateFeedbackStatus(feedbackId, status);
    },
    [canAdministerHelp]
  );

  const canSeeInfoButtons = globalSettings.globalEnabled && userPrefs.showInfoButtons;

  const value = useMemo<HelpCenterContextValue>(
    () => ({
      activeHelpId,
      activeArticle,
      activeLevel,
      setActiveLevel,
      openHelp,
      closeHelp,
      activeHubTab,
      setActiveHubTab,
      activeHubSection,
      setActiveHubSection,
      openHelpHub,
      userPrefs,
      updateUserPrefs,
      resetUserPrefs,
      contextualHint,
      dismissContextualHint,
      reportValidationHint,
      tutorials,
      activeTutorial,
      tutorialStepIndex,
      tutorialPaused,
      tutorialDemoMode,
      startTutorial,
      nextTutorialStep,
      prevTutorialStep,
      togglePauseTutorial,
      restartTutorial,
      exitTutorial,
      searchArticles,
      logUnansweredSearch,
      resolveArticle: resolveArticleFn,
      getScreenElements: getScreenElementsFn,
      allModuleArticles,
      allFaqs,
      glossary: HELP_GLOSSARY,
      changelog: HELP_CHANGELOG,
      areas: SYSTEM_AREAS,
      modules: SYSTEM_MODULES,
      curatedArticles: CURATED_HELP_ARTICLES,
      customArticles,
      coverageReport,
      globalSettings,
      canAdministerHelp,
      canSeeInfoButtons,
      updateGlobalSettings,
      saveAdminArticle,
      saveAdminTutorial,
      markArticleResolved,
      feedbackList,
      submitArticleFeedback,
      setFeedbackItemStatus,
      versionHistory,
      analyticsStats,
      unansweredQueries,
    }),
    [
      activeHelpId,
      activeArticle,
      activeLevel,
      setActiveLevel,
      openHelp,
      closeHelp,
      activeHubTab,
      activeHubSection,
      openHelpHub,
      userPrefs,
      updateUserPrefs,
      resetUserPrefs,
      contextualHint,
      dismissContextualHint,
      reportValidationHint,
      tutorials,
      activeTutorial,
      tutorialStepIndex,
      tutorialPaused,
      tutorialDemoMode,
      startTutorial,
      nextTutorialStep,
      prevTutorialStep,
      togglePauseTutorial,
      restartTutorial,
      exitTutorial,
      searchArticles,
      logUnansweredSearch,
      resolveArticleFn,
      getScreenElementsFn,
      allModuleArticles,
      allFaqs,
      customArticles,
      coverageReport,
      globalSettings,
      canAdministerHelp,
      canSeeInfoButtons,
      updateGlobalSettings,
      saveAdminArticle,
      saveAdminTutorial,
      markArticleResolved,
      feedbackList,
      submitArticleFeedback,
      setFeedbackItemStatus,
      versionHistory,
      analyticsStats,
      unansweredQueries,
    ]
  );

  return <HelpCenterContext.Provider value={value}>{children}</HelpCenterContext.Provider>;
};

export function useHelpCenter(): HelpCenterContextValue {
  const ctx = useContext(HelpCenterContext);
  if (!ctx) {
    throw new Error('useHelpCenter debe usarse dentro de HelpCenterProvider.');
  }
  return ctx;
}

export function useOptionalHelpCenter(): HelpCenterContextValue | null {
  return useContext(HelpCenterContext) ?? null;
}
