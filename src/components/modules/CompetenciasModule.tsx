import React, { useEffect, useMemo, useState } from 'react';
import { BulkImportButton } from '../bulkImport/BulkImportButton';
import {
  AlertTriangle,
  Award,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Copy,
  Download,
  FileSpreadsheet,
  Flag,
  Gavel,
  GitBranch,
  Plus,
  QrCode,
  RefreshCw,
  Save,
  Search,
  Settings2,
  Share2,
  Shield,
  Trash2,
  Trophy,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSportPro } from '../../context/SportProContext';
import { CrimsonSectionBanner, NeonKpiCard } from './shared/NeonArenaCard';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { useUnifiedCategoryRegistry } from '../../lib/unifiedCategorySync';
import { loadMatchSheets } from '../../lib/partidosUtils';
import {
  COMPETITION_TYPE_PRESETS,
  CompEventType,
  CompKnockoutTie,
  CompMatch,
  CompMatchEvent,
  CompPlayer,
  CompTeam,
  CompetitionFormat,
  CompetitionRecord,
  CompetitionStatus,
  CompetenciasStore,
  MatchStatus,
  TEAM_COLOR_PALETTE,
  computePlayerStats,
  computePointsProgression,
  computeStandings,
  exportCompetitionCSV,
  exportCompetitionPDF,
  formatCompetitionWhatsAppBrief,
  generateAutoFixtureForCompetition,
  getDisciplinePreset,
  loadCompetenciasStore,
  makeShortCode,
  mapMatchSheetToCompEvents,
  saveCompetenciasStore,
} from '../../lib/competenciasUtils';
import { Stage14CapabilityWorkbench } from './shared/Stage14CapabilityWorkbench';
import { Stage15CapabilityWorkbench } from './shared/Stage15CapabilityWorkbench';

type CompTab = 'tabla' | 'fixture' | 'equipos' | 'goleadores' | 'disciplina' | 'playoffs_reglas';
type CompStatusFilter = 'todas' | CompetitionStatus;

const FORMATS: CompetitionFormat[] = [
  'Liga Todos contra Todos',
  'Ida y Vuelta',
  'Zonas + Playoffs',
  'Copa Eliminatoria',
  'Torneo Relámpago',
  'Ranking / Circuito por Puntos',
];
const STATUSES: CompetitionStatus[] = ['Inscripción', 'En Curso', 'Playoffs', 'Finalizada'];

export const CompetenciasModule: React.FC = () => {
  const {
    activeInstitution,
    moduleItems,
    createModuleItem,
    updateModuleItem,
    softDeleteModuleItem,
    openSmartQR,
    navigateTo,
    logAudit,
    theme,
  } = useSportPro();

  const isDark = theme === 'dark';
  const instId = activeInstitution.id;
  const { categories, disciplines } = useUnifiedCategoryRegistry(instId);

  const availableDisciplines = useMemo(() => {
    return disciplines.map((d) => d.name).filter(Boolean);
  }, [disciplines]);

  const getCategoriesForDiscipline = (disciplineName: string): string[] => {
    if (!disciplineName) return [];
    const norm = disciplineName.trim().toLowerCase();
    const discRecord = disciplines.find(
      (d) => d.name.trim().toLowerCase() === norm
    );
    if (!discRecord) return [];
    return categories
      .filter((c) => c.disciplineId === discRecord.id)
      .map((c) => c.name)
      .filter(Boolean);
  };

  const getCategoriesForFilter = (disciplineFilter: string): string[] => {
    if (disciplineFilter === 'todas') {
      return Array.from(new Set(categories.map((c) => c.name).filter(Boolean)));
    }
    return getCategoriesForDiscipline(disciplineFilter);
  };

  const [store, setStore] = useState<CompetenciasStore>(() =>
    loadCompetenciasStore(instId, activeInstitution.name, disciplines, categories)
  );
  const [selectedCompId, setSelectedCompId] = useState<string>(
    () =>
      loadCompetenciasStore(instId, activeInstitution.name, disciplines, categories)
        .competitions[0]?.id ?? ''
  );

  useEffect(() => {
    const loaded = loadCompetenciasStore(instId, activeInstitution.name, disciplines, categories);
    setStore(loaded);
    setSelectedCompId((prev) =>
      loaded.competitions.some((c) => c.id === prev) ? prev : loaded.competitions[0]?.id ?? ''
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [instId, activeInstitution.name]);

  const updateStore = (updater: (prev: CompetenciasStore) => CompetenciasStore) => {
    setStore((prev) => {
      const next = updater(prev);
      saveCompetenciasStore(instId, next);
      return next;
    });
  };

  const [activeTab, setActiveTab] = useState<CompTab>('tabla');
  const [compStatusFilter, setCompStatusFilter] = useState<CompStatusFilter>('todas');
  const [compDisciplineFilter, setCompDisciplineFilter] = useState<string>('todas');
  const [compCategoryFilter, setCompCategoryFilter] = useState<string>('todas');
  const [compFormatFilter, setCompFormatFilter] = useState<string>('todos');
  const [venueFilter, setVenueFilter] = useState<'all' | 'home' | 'away'>('all');
  const [zoneFilter, setZoneFilter] = useState<'all' | 'A' | 'B'>('all');
  const [roundFilter, setRoundFilter] = useState<number | 'all'>('all');

  // Reconcile legacy default seeded items & renamed institutional Disciplinas y Categorías
  useEffect(() => {
    if (disciplines.length === 0) return;
    const primaryDisc = disciplines[0];
    const discById = new Map(disciplines.map((d) => [d.id, d]));
    const discCats = categories
      .filter((c) => c.disciplineId === primaryDisc.id)
      .map((c) => c.name)
      .filter(Boolean);
    const mainCat = discCats[0];
    const secCat = discCats[1] || discCats[0];

    const hasExactSeedDisc = disciplines.some(
      (d) => d.name.trim().toLowerCase() === 'fútbol'
    );
    const seedCompIds = new Set([
      `comp_${instId}_liga`,
      `comp_${instId}_copa`,
      `comp_${instId}_juv`,
    ]);

    setStore((prev) => {
      let changed = false;
      const nextComps = prev.competitions.map((c) => {
        if (c.sportId && discById.has(c.sportId)) {
          const matched = discById.get(c.sportId)!;
          if (matched.name !== c.discipline) {
            changed = true;
            return { ...c, discipline: matched.name };
          }
        }
        if (
          !hasExactSeedDisc &&
          mainCat &&
          seedCompIds.has(c.id) &&
          (c.discipline || '').trim().toLowerCase() === 'fútbol'
        ) {
          changed = true;
          const preset = getDisciplinePreset(primaryDisc.name);
          const mappedCat = c.id === `comp_${instId}_juv` ? secCat : mainCat;
          return {
            ...c,
            discipline: primaryDisc.name,
            sportId: primaryDisc.id,
            category: mappedCat,
            categories: [mappedCat],
            rules: {
              ...c.rules,
              pointsWin: preset.defaultPointsWin,
              pointsDraw: preset.defaultPointsDraw,
              pointsLoss: preset.defaultPointsLoss,
              yellowSuspensionLimit: preset.defaultYellowLimit,
            },
          };
        }
        return c;
      });

      const nextTeams = prev.teams.map((t) => {
        if (
          !hasExactSeedDisc &&
          mainCat &&
          t.id.startsWith(`tm_${instId}_`) &&
          (t.discipline || '').trim().toLowerCase() === 'fútbol'
        ) {
          changed = true;
          const mappedCat = t.id.includes('sub20') ? secCat : mainCat;
          return {
            ...t,
            discipline: primaryDisc.name,
            category: mappedCat,
          };
        }
        return t;
      });

      if (!changed) return prev;
      const next: CompetenciasStore = { ...prev, competitions: nextComps, teams: nextTeams };
      saveCompetenciasStore(instId, next);
      return next;
    });
  }, [instId, disciplines, categories]);

  // Reset stale header filters if a discipline/category was renamed or deleted in Disciplinas y Categorías
  useEffect(() => {
    if (
      compDisciplineFilter !== 'todas' &&
      !availableDisciplines.some((d) => d.toLowerCase() === compDisciplineFilter.toLowerCase())
    ) {
      setCompDisciplineFilter('todas');
      setCompCategoryFilter('todas');
      setTeamDisciplineFilter('todas');
      setTeamCategoryFilter('todas');
    } else if (compCategoryFilter !== 'todas') {
      const validCats = getCategoriesForFilter(compDisciplineFilter);
      if (!validCats.some((c) => c.toLowerCase() === compCategoryFilter.toLowerCase())) {
        setCompCategoryFilter('todas');
        setTeamCategoryFilter('todas');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [availableDisciplines, categories, compDisciplineFilter, compCategoryFilter]);

  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(null), 3500);
  };

  // New Competition Modal (Automated strictly from Disciplinas y Categorías)
  const [newCompOpen, setNewCompOpen] = useState(false);
  const [newCompForm, setNewCompForm] = useState(() => {
    const firstDisc = disciplines[0]?.name || '';
    const firstPreset = getDisciplinePreset(firstDisc);
    const firstCats = firstDisc
      ? categories
          .filter((c) => c.disciplineId === disciplines[0]?.id)
          .map((c) => c.name)
          .filter(Boolean)
      : [];
    return {
      name: '',
      discipline: firstDisc,
      season: '2026',
      selectedCategories: firstCats[0] ? [firstCats[0]] : ([] as string[]),
      organizer: 'Liga Oficial Integrada',
      format: 'Liga Todos contra Todos' as CompetitionFormat,
      pointsWin: firstPreset.defaultPointsWin,
      pointsDraw: firstPreset.defaultPointsDraw,
      pointsLoss: firstPreset.defaultPointsLoss,
      yellowLimit: firstPreset.defaultYellowLimit,
      qualifySpots: 4,
      relegationSpots: 2,
      autoSeedMatchingTeams: true,
      splitPerCategory: true,
      autoGenerateFixture: true,
    };
  });

  const applyDisciplineDefaultsToCompForm = (discipline: string) => {
    const preset = getDisciplinePreset(discipline);
    const discCats = getCategoriesForDiscipline(discipline);
    setNewCompForm((prev) => ({
      ...prev,
      discipline,
      pointsWin: preset.defaultPointsWin,
      pointsDraw: preset.defaultPointsDraw,
      pointsLoss: preset.defaultPointsLoss,
      yellowLimit: preset.defaultYellowLimit,
      selectedCategories: discCats[0] ? [discCats[0]] : [],
    }));
  };

  const applyFormatDefaultsToCompForm = (format: CompetitionFormat) => {
    const preset = COMPETITION_TYPE_PRESETS[format];
    setNewCompForm((prev) => ({
      ...prev,
      format,
      qualifySpots: preset.defaultQualifySpots,
      relegationSpots: preset.defaultRelegationSpots,
    }));
  };

  const openCreateCompModal = () => {
    const filteredDisc =
      compDisciplineFilter !== 'todas'
        ? availableDisciplines.find(
            (d) => d.toLowerCase() === compDisciplineFilter.toLowerCase()
          )
        : undefined;
    const preferredDisc =
      filteredDisc ||
      (activeComp?.discipline &&
      availableDisciplines.some((d) => d.toLowerCase() === activeComp.discipline.toLowerCase())
        ? availableDisciplines.find(
            (d) => d.toLowerCase() === activeComp.discipline.toLowerCase()
          )!
        : availableDisciplines[0] || '');
    const preset = getDisciplinePreset(preferredDisc);
    const discCats = getCategoriesForDiscipline(preferredDisc);
    const filteredCat =
      compCategoryFilter !== 'todas' && discCats.includes(compCategoryFilter)
        ? compCategoryFilter
        : undefined;
    const matchingActiveCat =
      filteredCat ||
      (activeComp?.category && discCats.includes(activeComp.category)
        ? activeComp.category
        : discCats[0] || '');
    setNewCompForm((prev) => ({
      ...prev,
      name: '',
      discipline: preferredDisc,
      format:
        compFormatFilter !== 'todos'
          ? (compFormatFilter as CompetitionFormat)
          : prev.format,
      pointsWin: preset.defaultPointsWin,
      pointsDraw: preset.defaultPointsDraw,
      pointsLoss: preset.defaultPointsLoss,
      yellowLimit: preset.defaultYellowLimit,
      selectedCategories: matchingActiveCat ? [matchingActiveCat] : [],
    }));
    setNewCompOpen(true);
  };

  // New Team Modal / Form
  const [newTeamOpen, setNewTeamOpen] = useState(false);
  const [teamDisciplineFilter, setTeamDisciplineFilter] = useState<string>('todas');
  const [teamCategoryFilter, setTeamCategoryFilter] = useState<string>('todas');
  const [newTeamForm, setNewTeamForm] = useState({
    name: '',
    shortCode: '',
    color: TEAM_COLOR_PALETTE[1],
    discipline: '',
    category: '',
    stadium: '',
    coach: '',
    zone: 'A' as 'A' | 'B',
    selectedCompIds: [] as string[],
    playersCsv: '',
    isOwnClub: false,
    autoRegenerateFixture: false,
  });

  // Open Team Modal pre-checking matching competitions automatically from institutional Disciplinas y Categorías
  const openCreateTeamModal = () => {
    const filteredDisc =
      compDisciplineFilter !== 'todas'
        ? availableDisciplines.find(
            (d) => d.toLowerCase() === compDisciplineFilter.toLowerCase()
          )
        : undefined;
    const defaultDisc =
      filteredDisc ||
      (activeComp?.discipline &&
      availableDisciplines.some((d) => d.toLowerCase() === activeComp.discipline.toLowerCase())
        ? availableDisciplines.find(
            (d) => d.toLowerCase() === activeComp.discipline.toLowerCase()
          )!
        : availableDisciplines[0] || '');
    const discCats = getCategoriesForDiscipline(defaultDisc);
    const filteredCat =
      compCategoryFilter !== 'todas' && discCats.includes(compCategoryFilter)
        ? compCategoryFilter
        : undefined;
    const defaultCat =
      filteredCat ||
      (activeComp?.category && discCats.includes(activeComp.category)
        ? activeComp.category
        : discCats[0] || '');
    const matchingCompIds = store.competitions
      .filter(
        (c) =>
          (c.discipline || '').toLowerCase() === defaultDisc.toLowerCase() &&
          (!defaultCat || c.category === defaultCat || c.categories?.includes(defaultCat))
      )
      .map((c) => c.id);
    setNewTeamForm({
      name: '',
      shortCode: '',
      color: TEAM_COLOR_PALETTE[store.teams.length % TEAM_COLOR_PALETTE.length],
      discipline: defaultDisc,
      category: defaultCat,
      stadium: '',
      coach: '',
      zone: 'A',
      selectedCompIds:
        matchingCompIds.length > 0
          ? matchingCompIds
          : activeComp
          ? [activeComp.id]
          : [],
      playersCsv: '',
      isOwnClub: false,
      autoRegenerateFixture: false,
    });
    setNewTeamOpen(true);
  };

  // Match Event Editor Drawer/Panel
  const [activeMatchId, setActiveMatchId] = useState<string | null>(null);
  const [autoSyncScore, setAutoSyncScore] = useState(true);
  const [eventForm, setEventForm] = useState({
    teamId: '',
    type: 'gol' as CompEventType,
    playerName: '',
    minute: 25,
    assistPlayerName: '',
    isPenalty: false,
    isOwnGoal: false,
    note: '',
  });

  // Manual Match Creator
  const [newMatchOpen, setNewMatchOpen] = useState(false);
  const [newMatchForm, setNewMatchForm] = useState({
    round: 1,
    homeTeamId: '',
    awayTeamId: '',
    dateStr: new Date().toISOString().slice(0, 10),
    timeStr: '17:00',
    stadium: '',
    referee: '',
  });

  // Team Roster Inline Editor
  const [expandedTeamId, setExpandedTeamId] = useState<string | null>(null);
  const [newPlayerForm, setNewPlayerForm] = useState({
    name: '',
    shirtNumber: 10,
    position: 'DEL' as CompPlayer['position'],
  });

  // Search / Filters for Scorers, Discipline & Teams
  const [teamSearch, setTeamSearch] = useState('');
  const [scorerSearch, setScorerSearch] = useState('');
  const [discFilter, setDiscFilter] = useState<'all' | 'Suspendido' | 'Al Límite' | 'Habilitado'>('all');
  const [discSearch, setDiscSearch] = useState('');

  const visibleCompetitions = useMemo(() => {
    return store.competitions.filter((c) => {
      if (compStatusFilter !== 'todas' && c.status !== compStatusFilter) return false;
      if (
        compDisciplineFilter !== 'todas' &&
        (c.discipline || '').toLowerCase() !== compDisciplineFilter.toLowerCase()
      ) {
        return false;
      }
      if (
        compCategoryFilter !== 'todas' &&
        c.category.toLowerCase() !== compCategoryFilter.toLowerCase() &&
        !(c.categories || []).some((cat) => cat.toLowerCase() === compCategoryFilter.toLowerCase())
      ) {
        return false;
      }
      if (compFormatFilter !== 'todos' && c.format !== compFormatFilter) return false;
      return true;
    });
  }, [store.competitions, compStatusFilter, compDisciplineFilter, compCategoryFilter, compFormatFilter]);

  const activeComp = useMemo(() => {
    return (
      visibleCompetitions.find((c) => c.id === selectedCompId) ||
      visibleCompetitions[0] ||
      null
    );
  }, [visibleCompetitions, selectedCompId]);

  const disciplinePreset = useMemo(
    () => getDisciplinePreset(activeComp?.discipline),
    [activeComp?.discipline]
  );

  const enrolledTeams = useMemo(() => {
    if (!activeComp) return [];
    return store.teams.filter((t) => t.competitionIds.includes(activeComp.id));
  }, [store.teams, activeComp]);

  const teamMap = useMemo(() => new Map(store.teams.map((t) => [t.id, t])), [store.teams]);

  const compMatches = useMemo(() => {
    if (!activeComp) return [];
    return store.matches
      .filter((m) => m.competitionId === activeComp.id)
      .sort((a, b) => a.round - b.round || a.dateStr.localeCompare(b.dateStr));
  }, [store.matches, activeComp]);

  const availableRounds = useMemo(
    () => Array.from(new Set(compMatches.map((m) => m.round))).sort((a, b) => a - b),
    [compMatches]
  );

  const standings = useMemo(() => {
    if (!activeComp) return [];
    return computeStandings(activeComp, enrolledTeams, store.matches, venueFilter, zoneFilter);
  }, [activeComp, enrolledTeams, store.matches, venueFilter, zoneFilter]);

  const playerStats = useMemo(() => {
    if (!activeComp) return [];
    return computePlayerStats(activeComp, enrolledTeams, store.matches);
  }, [activeComp, enrolledTeams, store.matches]);

  const scorersList = useMemo(() => {
    const q = scorerSearch.trim().toLowerCase();
    return [...playerStats]
      .filter((p) => p.goals > 0 || p.assists > 0)
      .filter((p) => !q || p.playerName.toLowerCase().includes(q) || p.teamName.toLowerCase().includes(q))
      .sort((a, b) => b.goals - a.goals || b.assists - a.assists || a.matchesPlayed - b.matchesPlayed);
  }, [playerStats, scorerSearch]);

  const disciplineList = useMemo(() => {
    const q = discSearch.trim().toLowerCase();
    return [...playerStats]
      .filter((p) => p.yellowCards > 0 || p.redCards > 0)
      .filter((p) => discFilter === 'all' || p.suspensionStatus === discFilter)
      .filter((p) => !q || p.playerName.toLowerCase().includes(q) || p.teamName.toLowerCase().includes(q))
      .sort((a, b) => b.fairPlayPoints - a.fairPlayPoints || b.redCards - a.redCards || b.yellowCards - a.yellowCards);
  }, [playerStats, discFilter, discSearch]);

  const progressionData = useMemo(() => {
    if (!activeComp) return [];
    return computePointsProgression(activeComp, standings, store.matches);
  }, [activeComp, standings, store.matches]);

  const teamChartData = useMemo(
    () =>
      standings.slice(0, 8).map((r) => ({
        equipo: r.shortCode,
        GF: r.gf,
        GC: r.gc,
        Amarillas: r.yellowCards,
        Rojas: r.redCards,
      })),
    [standings]
  );

  const kpis = useMemo(() => {
    const totalMatches = compMatches.length;
    const playedMatches = compMatches.filter(
      (m) => (m.status === 'Finalizado' || m.status === 'En Vivo') && m.homeScore !== null && m.awayScore !== null
    );
    const totalGoals = playedMatches.reduce(
      (acc, m) => acc + (Number(m.homeScore) || 0) + (Number(m.awayScore) || 0),
      0
    );
    const avgGoals = playedMatches.length > 0 ? (totalGoals / playedMatches.length).toFixed(2) : '0.00';
    const totalYellows = standings.reduce((acc, r) => acc + r.yellowCards, 0);
    const totalReds = standings.reduce((acc, r) => acc + r.redCards, 0);
    const suspendedCount = playerStats.filter((p) => p.suspensionStatus === 'Suspendido').length;
    const atLimitCount = playerStats.filter((p) => p.suspensionStatus === 'Al Límite').length;
    const leader = standings[0];
    const topScorer = scorersList[0];

    return {
      totalMatches,
      playedCount: playedMatches.length,
      progressPct: totalMatches > 0 ? Math.round((playedMatches.length / totalMatches) * 100) : 0,
      totalGoals,
      avgGoals,
      totalYellows,
      totalReds,
      suspendedCount,
      atLimitCount,
      leader,
      topScorer,
    };
  }, [compMatches, standings, playerStats, scorersList]);

  const activeMatch = useMemo(
    () => compMatches.find((m) => m.id === activeMatchId) ?? null,
    [compMatches, activeMatchId]
  );

  useEffect(() => {
    if (activeMatch) {
      setEventForm((prev) => ({
        ...prev,
        teamId: prev.teamId === activeMatch.homeTeamId || prev.teamId === activeMatch.awayTeamId ? prev.teamId : activeMatch.homeTeamId,
        playerName: '',
        assistPlayerName: '',
      }));
    }
  }, [activeMatch]);

  const scoutingRivals = useMemo(
    () =>
      moduleItems.filter(
        (i) => !i.deleted && i.institutionId === instId && i.moduleId === 'scouting_rivales'
      ),
    [moduleItems, instId]
  );

  const clubPersonas = useMemo(
    () =>
      moduleItems.filter(
        (i) => !i.deleted && i.institutionId === instId && i.moduleId === 'personas'
      ),
    [moduleItems, instId]
  );

  // --- Handlers ---
  const handleCreateCompetition = (e: React.FormEvent) => {
    e.preventDefault();
    const chosenDisc = newCompForm.discipline.trim() || availableDisciplines[0] || '';
    if (!chosenDisc) {
      showToast('Primero crea una disciplina en el módulo Disciplinas y Categorías.');
      return;
    }
    const discCats = getCategoriesForDiscipline(chosenDisc);
    const cats =
      newCompForm.selectedCategories.length > 0
        ? newCompForm.selectedCategories
        : discCats[0]
        ? [discCats[0]]
        : ['General'];
    const baseName = newCompForm.name.trim();
    const sportObj = disciplines.find(
      (d) => d.name.toLowerCase() === chosenDisc.toLowerCase()
    );

    const batches: string[][] = newCompForm.splitPerCategory ? cats.map((c) => [c]) : [cats];
    const createdComps: CompetitionRecord[] = [];
    const autoMatches: CompMatch[] = [];
    const teamExtraEnrolls = new Map<string, string[]>();

    batches.forEach((catGroup, idx) => {
      const mainCat = catGroup[0];
      const compId = `comp_${instId}_${Date.now()}_${idx}`;
      const compTitle = baseName
        ? newCompForm.splitPerCategory && cats.length > 1
          ? `${baseName} · ${mainCat}`
          : baseName
        : `${newCompForm.format} ${chosenDisc} · ${catGroup.join(' / ')} ${newCompForm.season}`;

      const record: CompetitionRecord = {
        id: compId,
        institutionId: instId,
        name: compTitle,
        discipline: chosenDisc,
        sportId: sportObj?.id,
        season: newCompForm.season.trim() || '2026',
        category: catGroup.length > 1 ? catGroup.join(' / ') : mainCat,
        categories: catGroup,
        organizer: newCompForm.organizer.trim() || 'Liga Oficial',
        format: newCompForm.format,
        status: 'En Curso',
        rules: {
          pointsWin: Math.max(1, Number(newCompForm.pointsWin) || 3),
          pointsDraw: Math.max(0, Number(newCompForm.pointsDraw) || 0),
          pointsLoss: Math.max(0, Number(newCompForm.pointsLoss) || 0),
          yellowSuspensionLimit: Math.max(1, Number(newCompForm.yellowLimit) || 5),
          directRedMatches: 1,
          qualifySpots: Math.max(1, Number(newCompForm.qualifySpots) || 4),
          relegationSpots: Math.max(0, Number(newCompForm.relegationSpots) || 0),
        },
        knockoutTies: [],
        updatedAt: new Date().toISOString(),
      };
      createdComps.push(record);

      if (newCompForm.autoSeedMatchingTeams) {
        const matchingTeams = store.teams.filter((t) => {
          const teamDisc = (t.discipline || '').toLowerCase();
          const discMatch = teamDisc === chosenDisc.toLowerCase();
          const catMatch = catGroup.some(
            (cg) => cg.toLowerCase() === t.category.toLowerCase()
          );
          return discMatch && (catMatch || t.isOwnClub);
        });
        matchingTeams.forEach((t) => {
          const prevList = teamExtraEnrolls.get(t.id) || [];
          teamExtraEnrolls.set(t.id, [...prevList, compId]);
        });
        if (newCompForm.autoGenerateFixture && matchingTeams.length >= 2) {
          autoMatches.push(...generateAutoFixtureForCompetition(record, matchingTeams, 1));
        }
      }
    });

    updateStore((prev) => ({
      ...prev,
      competitions: [...createdComps, ...prev.competitions],
      teams: prev.teams.map((t) => {
        const extra = teamExtraEnrolls.get(t.id);
        if (!extra) return t;
        return {
          ...t,
          competitionIds: Array.from(new Set([...t.competitionIds, ...extra])),
        };
      }),
      matches: [...prev.matches, ...autoMatches],
    }));

    setCompDisciplineFilter('todas');
    setCompCategoryFilter('todas');
    setCompFormatFilter('todos');
    setCompStatusFilter('todas');
    setSelectedCompId(createdComps[0].id);
    setNewCompOpen(false);
    setNewCompForm((p) => ({ ...p, name: '' }));
    showToast(
      `Creada(s) ${createdComps.length} competencia(s) de ${chosenDisc}${
        autoMatches.length > 0 ? ` con ${autoMatches.length} cruces generados automáticamente` : ''
      }.`
    );
  };

  const handleCreateTeam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamForm.name.trim()) return;
    const cleanName = newTeamForm.name.trim();
    const assignedIds =
      newTeamForm.selectedCompIds.length > 0
        ? newTeamForm.selectedCompIds
        : activeComp
        ? [activeComp.id]
        : [];

    const parsedPlayers: CompPlayer[] = newTeamForm.playersCsv
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((name, idx) => ({
        id: `pl_${Date.now()}_${idx}`,
        name,
        shirtNumber: idx + 1,
        position: idx === 0 ? 'ARQ' : idx < 4 ? 'DEF' : idx < 8 ? 'MED' : 'DEL',
      }));

    const zoneByComp: Record<string, 'A' | 'B'> = {};
    assignedIds.forEach((cid) => {
      zoneByComp[cid] = newTeamForm.zone;
    });

    const teamDisc = newTeamForm.discipline || availableDisciplines[0] || '';
    const teamCats = getCategoriesForDiscipline(teamDisc);
    const newTeam: CompTeam = {
      id: `tm_${instId}_${Date.now()}`,
      name: cleanName,
      shortCode: (newTeamForm.shortCode.trim() || makeShortCode(cleanName)).toUpperCase().slice(0, 4),
      color: newTeamForm.color,
      discipline: teamDisc,
      category: newTeamForm.category || teamCats[0] || 'General',
      stadium: newTeamForm.stadium.trim() || `Estadio ${cleanName}`,
      coach: newTeamForm.coach.trim() || 'Por confirmar',
      competitionIds: assignedIds,
      zoneByComp,
      isOwnClub: newTeamForm.isOwnClub,
      players: parsedPlayers,
    };

    updateStore((prev) => {
      const nextTeams = [newTeam, ...prev.teams];
      let nextMatches = [...prev.matches];

      if (newTeamForm.autoRegenerateFixture) {
        assignedIds.forEach((cid) => {
          const comp = prev.competitions.find((c) => c.id === cid);
          if (!comp) return;
          const compTeams = nextTeams.filter((t) => t.competitionIds.includes(cid));
          if (compTeams.length < 2) return;
          const played = nextMatches.filter(
            (m) => m.competitionId === cid && (m.status === 'Finalizado' || m.status === 'En Vivo')
          );
          const maxR = played.reduce((mx, m) => Math.max(mx, m.round), 0);
          nextMatches = [
            ...nextMatches.filter(
              (m) => m.competitionId !== cid || m.status === 'Finalizado' || m.status === 'En Vivo'
            ),
            ...generateAutoFixtureForCompetition(comp, compTeams, maxR + 1),
          ];
        });
      }

      return { ...prev, teams: nextTeams, matches: nextMatches };
    });

    setNewTeamOpen(false);
    showToast(
      `Equipo "${newTeam.name}" (${newTeam.discipline} · ${newTeam.category}) agregado a ${assignedIds.length} competencia(s).`
    );
  };

  const toggleTeamEnrollment = (teamId: string, competitionId: string) => {
    updateStore((prev) => ({
      ...prev,
      teams: prev.teams.map((t) => {
        if (t.id !== teamId) return t;
        const exists = t.competitionIds.includes(competitionId);
        return {
          ...t,
          competitionIds: exists
            ? t.competitionIds.filter((id) => id !== competitionId)
            : [...t.competitionIds, competitionId],
        };
      }),
    }));
  };

  const setTeamZone = (teamId: string, competitionId: string, zone: 'A' | 'B') => {
    updateStore((prev) => ({
      ...prev,
      teams: prev.teams.map((t) =>
        t.id === teamId
          ? { ...t, zoneByComp: { ...(t.zoneByComp || {}), [competitionId]: zone } }
          : t
      ),
    }));
  };

  const adjustTeamPoints = (teamId: string, competitionId: string, delta: number) => {
    updateStore((prev) => ({
      ...prev,
      teams: prev.teams.map((t) => {
        if (t.id !== teamId) return t;
        const cur = t.pointAdjustmentByComp?.[competitionId] ?? 0;
        return {
          ...t,
          pointAdjustmentByComp: { ...(t.pointAdjustmentByComp || {}), [competitionId]: cur + delta },
        };
      }),
    }));
  };

  const handleImportScoutingRivals = () => {
    if (!activeComp) return;
    if (scoutingRivals.length === 0) {
      showToast('No hay rivales guardados en Scouting de Rivales para importar.');
      return;
    }
    let added = 0;
    let enrolled = 0;
    updateStore((prev) => {
      const nextTeams = [...prev.teams];
      scoutingRivals.forEach((rv, idx) => {
        const cleanName = rv.title.replace(/\s*\([^)]*\)\s*$/, '').trim();
        if (!cleanName) return;
        const existingIdx = nextTeams.findIndex(
          (t) => t.name.toLowerCase() === cleanName.toLowerCase()
        );
        if (existingIdx >= 0) {
          if (!nextTeams[existingIdx].competitionIds.includes(activeComp.id)) {
            nextTeams[existingIdx] = {
              ...nextTeams[existingIdx],
              competitionIds: [...nextTeams[existingIdx].competitionIds, activeComp.id],
            };
            enrolled += 1;
          }
        } else {
          nextTeams.push({
            id: `tm_rv_${Date.now()}_${idx}`,
            name: cleanName,
            shortCode: makeShortCode(cleanName),
            color: TEAM_COLOR_PALETTE[(nextTeams.length + idx) % TEAM_COLOR_PALETTE.length],
            category: activeComp.category,
            stadium: `Sede ${cleanName}`,
            coach: 'DT Rival (Scouting)',
            competitionIds: [activeComp.id],
            players: [],
          });
          added += 1;
        }
      });
      return { ...prev, teams: nextTeams };
    });
    showToast(`Importación lista: ${added} equipos nuevos y ${enrolled} inscriptos a ${activeComp.name}.`);
  };

  const handleSyncPersonasToTeam = (teamId: string) => {
    const athletes = clubPersonas.filter(
      (p) =>
        !p.status.toLowerCase().includes('baja') &&
        !p.subtitle?.toLowerCase().includes('tutor')
    );
    if (athletes.length === 0) {
      showToast('No hay deportistas registrados en Personas del club.');
      return;
    }
    updateStore((prev) => ({
      ...prev,
      teams: prev.teams.map((t) => {
        if (t.id !== teamId) return t;
        const existingNames = new Set(t.players.map((pl) => pl.name.toLowerCase()));
        const additions: CompPlayer[] = [];
        athletes.forEach((p, idx) => {
          if (!existingNames.has(p.title.toLowerCase())) {
            additions.push({
              id: `pl_per_${Date.now()}_${idx}`,
              name: p.title,
              shirtNumber: t.players.length + additions.length + 1,
              position: 'MED',
            });
          }
        });
        return { ...t, players: [...t.players, ...additions] };
      }),
    }));
    showToast('Plantel sincronizado desde Personas del club.');
  };

  const handleGenerateFixture = (replacePending: boolean) => {
    if (!activeComp) return;
    if (enrolledTeams.length < 2) {
      showToast('Inscribí al menos 2 equipos en esta competencia para generar el fixture.');
      return;
    }
    const existingPlayed = activeComp
      ? compMatches.filter((m) => m.status === 'Finalizado' || m.status === 'En Vivo')
      : [];
    const maxRound = existingPlayed.reduce((mx, m) => Math.max(mx, m.round), 0);
    const startRound = replacePending ? (existingPlayed.length > 0 ? maxRound + 1 : 1) : maxRound + 1;
    const generated = generateAutoFixtureForCompetition(activeComp, enrolledTeams, startRound);

    updateStore((prev) => ({
      ...prev,
      matches: [
        ...prev.matches.filter((m) => {
          if (m.competitionId !== activeComp.id) return true;
          if (!replacePending) return true;
          return m.status === 'Finalizado' || m.status === 'En Vivo';
        }),
        ...generated,
      ],
    }));
    setRoundFilter('all');
    showToast(`Fixture generado automáticamente (${generated.length} partidos).`);
  };

  const handleAddManualMatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeComp || !newMatchForm.homeTeamId || !newMatchForm.awayTeamId) return;
    if (newMatchForm.homeTeamId === newMatchForm.awayTeamId) {
      showToast('El equipo local y visitante no pueden ser el mismo.');
      return;
    }
    const homeTeam = teamMap.get(newMatchForm.homeTeamId);
    const created: CompMatch = {
      id: `m_man_${Date.now()}`,
      competitionId: activeComp.id,
      round: Math.max(1, Number(newMatchForm.round) || 1),
      roundLabel: `Fecha ${Math.max(1, Number(newMatchForm.round) || 1)}`,
      homeTeamId: newMatchForm.homeTeamId,
      awayTeamId: newMatchForm.awayTeamId,
      homeScore: null,
      awayScore: null,
      status: 'Programado',
      dateStr: newMatchForm.dateStr,
      timeStr: newMatchForm.timeStr,
      stadium: newMatchForm.stadium.trim() || homeTeam?.stadium || 'Estadio Oficial',
      referee: newMatchForm.referee.trim() || 'Por designar',
      events: [],
    };
    updateStore((prev) => ({ ...prev, matches: [...prev.matches, created] }));
    setNewMatchOpen(false);
    showToast('Partido agregado al fixture de la competencia.');
  };

  const handleUpdateMatchScore = (
    matchId: string,
    side: 'home' | 'away',
    val: string
  ) => {
    const parsed = val === '' ? null : Math.max(0, Number(val));
    updateStore((prev) => ({
      ...prev,
      matches: prev.matches.map((m) => {
        if (m.id !== matchId) return m;
        const nextHome = side === 'home' ? parsed : m.homeScore;
        const nextAway = side === 'away' ? parsed : m.awayScore;
        const nextStatus: MatchStatus =
          nextHome !== null && nextAway !== null && m.status === 'Programado'
            ? 'Finalizado'
            : m.status;
        return {
          ...m,
          homeScore: nextHome,
          awayScore: nextAway,
          status: nextStatus,
        };
      }),
    }));
  };

  const handleCycleMatchStatus = (matchId: string, nextStatus: MatchStatus) => {
    updateStore((prev) => ({
      ...prev,
      matches: prev.matches.map((m) => {
        if (m.id !== matchId) return m;
        const homeScore =
          nextStatus !== 'Programado' && m.homeScore === null ? 0 : m.homeScore;
        const awayScore =
          nextStatus !== 'Programado' && m.awayScore === null ? 0 : m.awayScore;
        return { ...m, status: nextStatus, homeScore, awayScore };
      }),
    }));
  };

  const handleAddMatchEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMatch || !eventForm.teamId || !eventForm.playerName.trim()) return;
    const cleanPlayer = eventForm.playerName.trim();
    const cleanAssist = eventForm.assistPlayerName.trim();

    const newEv: CompMatchEvent = {
      id: `ev_${Date.now()}`,
      teamId: eventForm.teamId,
      playerName: cleanPlayer,
      type: eventForm.type,
      minute: Math.min(125, Math.max(1, Number(eventForm.minute) || 1)),
      isPenalty: eventForm.type === 'gol' ? eventForm.isPenalty : undefined,
      isOwnGoal: eventForm.type === 'gol' ? eventForm.isOwnGoal : undefined,
      assistPlayerName: eventForm.type === 'gol' && cleanAssist ? cleanAssist : undefined,
      note: eventForm.note.trim() || undefined,
    };

    updateStore((prev) => {
      // Auto-register player into team's roster if not already listed
      const updatedTeams = prev.teams.map((t) => {
        if (t.id !== eventForm.teamId) return t;
        const exists = t.players.some(
          (pl) => pl.name.toLowerCase() === cleanPlayer.toLowerCase()
        );
        if (exists) return t;
        return {
          ...t,
          players: [
            ...t.players,
            {
              id: `pl_auto_${Date.now()}`,
              name: cleanPlayer,
              shirtNumber: t.players.length + 1,
              position: 'MED' as const,
            },
          ],
        };
      });

      const updatedMatches = prev.matches.map((m) => {
        if (m.id !== activeMatch.id) return m;
        const nextEvents = [...m.events, newEv].sort((a, b) => a.minute - b.minute);
        let nextHome = m.homeScore;
        let nextAway = m.awayScore;
        let nextStatus = m.status;

        if (autoSyncScore && newEv.type === 'gol') {
          const baseH = nextHome ?? 0;
          const baseA = nextAway ?? 0;
          const scoredForHome =
            (newEv.teamId === m.homeTeamId && !newEv.isOwnGoal) ||
            (newEv.teamId === m.awayTeamId && !!newEv.isOwnGoal);
          nextHome = scoredForHome ? baseH + 1 : baseH;
          nextAway = scoredForHome ? baseA : baseA + 1;
          if (nextStatus === 'Programado') nextStatus = 'Finalizado';
        }

        return {
          ...m,
          homeScore: nextHome,
          awayScore: nextAway,
          status: nextStatus,
          events: nextEvents,
        };
      });

      return { ...prev, teams: updatedTeams, matches: updatedMatches };
    });

    setEventForm((prev) => ({
      ...prev,
      playerName: '',
      assistPlayerName: '',
      isPenalty: false,
      isOwnGoal: false,
      note: '',
    }));
    showToast('Incidencia registrada. Tabla, goleadores y tarjetas actualizados.');
  };

  const handleDeleteMatchEvent = (matchId: string, eventId: string) => {
    updateStore((prev) => ({
      ...prev,
      matches: prev.matches.map((m) => {
        if (m.id !== matchId) return m;
        const target = m.events.find((ev) => ev.id === eventId);
        let nextHome = m.homeScore;
        let nextAway = m.awayScore;
        if (autoSyncScore && target?.type === 'gol' && nextHome !== null && nextAway !== null) {
          const scoredForHome =
            (target.teamId === m.homeTeamId && !target.isOwnGoal) ||
            (target.teamId === m.awayTeamId && !!target.isOwnGoal);
          if (scoredForHome && nextHome > 0) nextHome -= 1;
          if (!scoredForHome && nextAway > 0) nextAway -= 1;
        }
        return {
          ...m,
          homeScore: nextHome,
          awayScore: nextAway,
          events: m.events.filter((ev) => ev.id !== eventId),
        };
      }),
    }));
  };

  const handleSyncFromPartidos = () => {
    if (!activeComp) return;
    const sheets = loadMatchSheets(instId, clubPersonas);
    if (sheets.length === 0) {
      showToast('No hay actas cargadas en el módulo Partidos.');
      return;
    }

    let syncedCount = 0;
    updateStore((prev) => {
      let nextTeams = [...prev.teams];
      const nextMatches = [...prev.matches];

      const ensureTeamByName = (name: string, isOwn = false): CompTeam => {
        const clean = name.trim();
        const found = nextTeams.find((t) => t.name.toLowerCase() === clean.toLowerCase());
        if (found) {
          if (!found.competitionIds.includes(activeComp.id)) {
            found.competitionIds = [...found.competitionIds, activeComp.id];
          }
          return found;
        }
        const created: CompTeam = {
          id: `tm_sync_${Date.now()}_${nextTeams.length}`,
          name: clean,
          shortCode: makeShortCode(clean),
          color: TEAM_COLOR_PALETTE[nextTeams.length % TEAM_COLOR_PALETTE.length],
          category: activeComp.category,
          stadium: `Estadio ${clean}`,
          coach: 'Cuerpo Técnico',
          competitionIds: [activeComp.id],
          isOwnClub: isOwn,
          players: [],
        };
        nextTeams = [...nextTeams, created];
        return created;
      };

      const clubTeam =
        nextTeams.find((t) => t.isOwnClub && t.competitionIds.includes(activeComp.id)) ||
        ensureTeamByName(activeInstitution.name, true);

      sheets.forEach((sheet) => {
        const matchBySheet = nextMatches.findIndex((m) => m.linkedMatchSheetId === sheet.id);
        const rivalTeam = ensureTeamByName(sheet.rivalName, false);
        const isClubHome = sheet.venue !== 'Visitante';
        const homeId = isClubHome ? clubTeam.id : rivalTeam.id;
        const awayId = isClubHome ? rivalTeam.id : clubTeam.id;
        const mappedEvents = mapMatchSheetToCompEvents(sheet, homeId, awayId);
        const matchStatus: MatchStatus =
          sheet.phase === 'Final'
            ? 'Finalizado'
            : sheet.phase === 'Previa'
            ? 'Programado'
            : 'En Vivo';

        if (matchBySheet >= 0) {
          nextMatches[matchBySheet] = {
            ...nextMatches[matchBySheet],
            homeScore: matchStatus === 'Programado' ? null : sheet.homeScore,
            awayScore: matchStatus === 'Programado' ? null : sheet.awayScore,
            status: matchStatus,
            events: mappedEvents.length > 0 ? mappedEvents : nextMatches[matchBySheet].events,
          };
          syncedCount += 1;
        } else {
          // Try matching by home/away pair or append
          const pairIdx = nextMatches.findIndex(
            (m) =>
              m.competitionId === activeComp.id &&
              ((m.homeTeamId === homeId && m.awayTeamId === awayId) ||
                (m.homeTeamId === awayId && m.awayTeamId === homeId)) &&
              m.status === 'Programado'
          );
          if (pairIdx >= 0) {
            const target = nextMatches[pairIdx];
            const sameOrder = target.homeTeamId === homeId;
            nextMatches[pairIdx] = {
              ...target,
              homeScore: sameOrder ? sheet.homeScore : sheet.awayScore,
              awayScore: sameOrder ? sheet.awayScore : sheet.homeScore,
              status: matchStatus,
              linkedMatchSheetId: sheet.id,
              events: mappedEvents.length > 0 ? mappedEvents : target.events,
            };
          } else {
            nextMatches.push({
              id: `m_psync_${sheet.id}_${Date.now()}`,
              competitionId: activeComp.id,
              round: availableRounds.length + 1,
              roundLabel: sheet.matchdayLabel || `Fecha ${availableRounds.length + 1}`,
              homeTeamId: homeId,
              awayTeamId: awayId,
              homeScore: matchStatus === 'Programado' ? null : sheet.homeScore,
              awayScore: matchStatus === 'Programado' ? null : sheet.awayScore,
              status: matchStatus,
              dateStr: sheet.dateStr,
              timeStr: sheet.kickoffTime,
              stadium: sheet.stadium,
              referee: sheet.refereeMain,
              events: mappedEvents,
              linkedMatchSheetId: sheet.id,
            });
          }
          syncedCount += 1;
        }
      });

      return { ...prev, teams: nextTeams, matches: nextMatches };
    });

    showToast(`Sincronizadas ${syncedCount} planilla(s) desde el módulo Partidos.`);
  };

  const handleSeedPlayoffs = () => {
    if (!activeComp) return;
    if (standings.length < 4) {
      showToast('Se necesitan al menos 4 equipos en tabla para sembrar Semifinales.');
      return;
    }
    const [t1, t2, t3, t4] = standings;
    const ties: CompKnockoutTie[] = [
      {
        id: 'ko_sf1',
        stage: 'Semifinal',
        slotIndex: 0,
        homeTeamId: t1.teamId,
        awayTeamId: t4.teamId,
        homeScore: null,
        awayScore: null,
        winnerTeamId: null,
      },
      {
        id: 'ko_sf2',
        stage: 'Semifinal',
        slotIndex: 1,
        homeTeamId: t2.teamId,
        awayTeamId: t3.teamId,
        homeScore: null,
        awayScore: null,
        winnerTeamId: null,
      },
      {
        id: 'ko_fin',
        stage: 'Final',
        slotIndex: 0,
        homeTeamId: null,
        awayTeamId: null,
        homeScore: null,
        awayScore: null,
        winnerTeamId: null,
      },
    ];
    updateStore((prev) => ({
      ...prev,
      competitions: prev.competitions.map((c) =>
        c.id === activeComp.id ? { ...c, knockoutTies: ties, status: 'Playoffs' } : c
      ),
    }));
    showToast('Playoffs sembrados automáticamente (#1 vs #4 y #2 vs #3).');
  };

  const handleUpdateKnockoutScore = (tieId: string, side: 'home' | 'away', val: string) => {
    if (!activeComp) return;
    const num = val === '' ? null : Math.max(0, Number(val));
    updateStore((prev) => ({
      ...prev,
      competitions: prev.competitions.map((c) => {
        if (c.id !== activeComp.id) return c;
        const nextTies = c.knockoutTies.map((t) => {
          if (t.id !== tieId) return t;
          const hs = side === 'home' ? num : t.homeScore;
          const as = side === 'away' ? num : t.awayScore;
          let winner = t.winnerTeamId ?? null;
          if (hs !== null && as !== null) {
            winner = hs > as ? t.homeTeamId : as > hs ? t.awayTeamId : winner;
          }
          return { ...t, homeScore: hs, awayScore: as, winnerTeamId: winner };
        });

        // Auto-propagate semifinal winners into Final
        const sf1 = nextTies.find((t) => t.stage === 'Semifinal' && t.slotIndex === 0);
        const sf2 = nextTies.find((t) => t.stage === 'Semifinal' && t.slotIndex === 1);
        const syncedTies = nextTies.map((t) => {
          if (t.stage !== 'Final') return t;
          return {
            ...t,
            homeTeamId: sf1?.winnerTeamId ?? t.homeTeamId,
            awayTeamId: sf2?.winnerTeamId ?? t.awayTeamId,
          };
        });

        return { ...c, knockoutTies: syncedTies };
      }),
    }));
  };

  const handleSendToTribunal = async (playerRow: (typeof playerStats)[number]) => {
    if (!activeComp) return;
    await createModuleItem({
      moduleId: 'tribunal_disciplina',
      areaId: 'area_competicion',
      title: `${playerRow.playerName} (${playerRow.teamName}) — ${activeComp.name}`,
      subtitle: playerRow.suspensionDetail,
      status: playerRow.suspensionStatus === 'Suspendido' ? 'Sancionado' : 'Observado',
      metricValue: `TA: ${playerRow.yellowCards} · TR: ${playerRow.redCards}`,
    });
    showToast(`Expediente disciplinario de ${playerRow.playerName} enviado al Tribunal.`);
  };

  const handleSyncCompetitionToFirestore = async () => {
    if (!activeComp) return;
    const leader = standings[0];
    const payload = {
      moduleId: 'competencias',
      areaId: 'area_competicion',
      title: `${activeComp.name} (${activeComp.category})`,
      subtitle: `Líder: ${leader ? `${leader.teamName} (${leader.pts} pts)` : 'Sin tabla'} · ${enrolledTeams.length} equipos · ${kpis.totalGoals} goles · ${kpis.totalYellows} TA`,
      category: activeComp.format,
      status: activeComp.status,
      metricValue: `${kpis.playedCount}/${kpis.totalMatches} PJ`,
    };

    if (activeComp.linkedModuleItemId) {
      await updateModuleItem(activeComp.linkedModuleItemId, payload);
    } else {
      const createdId = await createModuleItem(payload);
      if (createdId) {
        updateStore((prev) => ({
          ...prev,
          competitions: prev.competitions.map((c) =>
            c.id === activeComp.id ? { ...c, linkedModuleItemId: createdId } : c
          ),
        }));
      }
    }
    await logAudit('Sincronizar Competencia', 'competencias', activeComp.name);
    showToast('Competencia sincronizada con la nube institucional.');
  };

  const handleCopyWhatsApp = async () => {
    if (!activeComp) return;
    const suspended = playerStats.filter((p) => p.suspensionStatus !== 'Habilitado');
    const text = formatCompetitionWhatsAppBrief(
      activeComp,
      standings,
      scorersList,
      suspended,
      store.teams,
      store.matches
    );
    try {
      await navigator.clipboard.writeText(text);
      showToast('Boletín oficial copiado para WhatsApp.');
    } catch {
      showToast('No se pudo acceder al portapapeles.');
    }
  };

  const handleOpenSmartQR = () => {
    if (!activeComp) return;
    const leader = standings[0];
    openSmartQR({
      code: `COMP-${activeComp.id.slice(-6).toUpperCase()}`,
      type: 'public_card',
      institutionId: instId,
      targetId: activeComp.id,
      title: activeComp.name,
      subtitle: `${activeComp.category} · ${activeComp.format} · Temporada ${activeComp.season}`,
      metadata: {
        Lider: leader ? `${leader.teamName} (${leader.pts} pts)` : 'Por definir',
        Equipos: `${enrolledTeams.length}`,
        Goles: `${kpis.totalGoals}`,
        Tarjetas: `${kpis.totalYellows} TA / ${kpis.totalReds} TR`,
      },
    });
  };

  const filteredTeamsRegistry = useMemo(() => {
    const q = teamSearch.trim().toLowerCase();
    return store.teams.filter((t) => {
      if (
        teamDisciplineFilter !== 'todas' &&
        (t.discipline || '').toLowerCase() !== teamDisciplineFilter.toLowerCase()
      ) {
        return false;
      }
      if (
        teamCategoryFilter !== 'todas' &&
        (t.category || '').toLowerCase() !== teamCategoryFilter.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.shortCode.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        (t.discipline || '').toLowerCase().includes(q)
      );
    });
  }, [store.teams, teamSearch, teamDisciplineFilter, teamCategoryFilter]);

  const filteredMatches = useMemo(() => {
    if (roundFilter === 'all') return compMatches;
    return compMatches.filter((m) => m.round === roundFilter);
  }, [compMatches, roundFilter]);

  const championTeam = useMemo(() => {
    const finalTie = activeComp?.knockoutTies.find((t) => t.stage === 'Final');
    if (finalTie?.winnerTeamId) return teamMap.get(finalTie.winnerTeamId) ?? null;
    return null;
  }, [activeComp, teamMap]);

  return (
    <div className="space-y-4">
      <CrimsonSectionBanner
        title={activeComp ? activeComp.name : 'Competencias, Tablas y Estadísticas'}
        subtitle={
          activeComp
            ? `${activeComp.discipline || availableDisciplines[0] || 'Disciplina'} · ${activeComp.category} · ${activeComp.format} · ${activeComp.status}`
            : 'Gestión integral de ligas, copas, tablas, goleadores, disciplina y playoffs'
        }
        icon={<Trophy className="w-5 h-5" />}
        helpId="competencias"
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <BulkImportButton
              moduleId="partidos"
              alternateModuleIds={['partidos', 'equipos_convocatorias']}
              variant="banner"
            />
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={openCreateCompModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-rose-700 text-xs font-bold hover:bg-rose-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nueva Competencia</span>
              </button>
              <HelpInfoButton helpId="competencias.btn_nueva" size="xs" />
            </div>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={openCreateTeamModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-white/25 bg-black/30 text-white text-xs font-semibold hover:bg-black/45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Crear Equipo</span>
              </button>
              <HelpInfoButton helpId="competencias.btn_nuevo_equipo" size="xs" />
            </div>
          </div>
        }
      />

      {/* Top Control Header (Always visible so filters never disappear) */}
      <div className="p-4 sm:p-5 sp-neon-card space-y-4" style={{ '--neon-accent': '#C83246' } as React.CSSProperties}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <Trophy className="w-5 h-5 text-rose-500 shrink-0" />
              <select
                value={activeComp?.id || ''}
                disabled={visibleCompetitions.length === 0}
                onChange={(e) => {
                  setSelectedCompId(e.target.value);
                  setRoundFilter('all');
                  setActiveMatchId(null);
                }}
                className="font-display text-base sm:text-lg font-bold bg-transparent border-b border-slate-300 dark:border-white/20 pb-0.5 pr-4 focus:outline-none focus:border-rose-500 text-slate-900 dark:text-white cursor-pointer disabled:opacity-60"
              >
                {visibleCompetitions.length === 0 ? (
                  <option value="" className="bg-white dark:bg-[#121722]">
                    Sin competencias para este filtro
                  </option>
                ) : (
                  visibleCompetitions.map((c) => (
                    <option key={c.id} value={c.id} className="bg-white dark:bg-[#121722]">
                      {c.name}
                    </option>
                  ))
                )}
              </select>
            </div>
            {activeComp ? (
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-rose-500">
                  {activeComp.discipline || availableDisciplines[0] || 'Disciplina'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{activeComp.category}</span>
                <span aria-hidden="true">·</span>
                <span>{activeComp.format}</span>
                <span aria-hidden="true">·</span>
                <span>{activeComp.organizer}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {activeComp.rules.pointsWin}/{activeComp.rules.pointsDraw}/{activeComp.rules.pointsLoss} pts
                </span>
                <span aria-hidden="true">·</span>
                <span>Estado: {activeComp.status}</span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-rose-500">
                  {compDisciplineFilter === 'todas' ? 'Todas las disciplinas' : compDisciplineFilter}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {compCategoryFilter === 'todas' ? 'Todas las categorías' : compCategoryFilter}
                </span>
                <span aria-hidden="true">·</span>
                <span>0 competencias activas con este filtro</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={compDisciplineFilter}
              onChange={(e) => {
                const nextDisc = e.target.value;
                setCompDisciplineFilter(nextDisc);
                setCompCategoryFilter('todas');
                setTeamDisciplineFilter(nextDisc);
                setTeamCategoryFilter('todas');
                setRoundFilter('all');
                setActiveMatchId(null);
              }}
              className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-[#0B0E14] border border-slate-200/90 dark:border-white/[0.10] text-[11px] font-medium text-slate-700 dark:text-slate-200"
              title="Filtrar por disciplina creada en Disciplinas y Categorías"
            >
              <option value="todas">Todas las Disciplinas</option>
              {availableDisciplines.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <select
              value={compCategoryFilter}
              onChange={(e) => {
                const nextCat = e.target.value;
                setCompCategoryFilter(nextCat);
                setTeamCategoryFilter(nextCat);
                setRoundFilter('all');
                setActiveMatchId(null);
              }}
              className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-[#0B0E14] border border-slate-200/90 dark:border-white/[0.10] text-[11px] font-medium text-slate-700 dark:text-slate-200"
              title="Filtrar por categoría creada en Disciplinas y Categorías"
            >
              <option value="todas">Todas las Categorías</option>
              {getCategoriesForFilter(compDisciplineFilter).map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              value={compFormatFilter}
              onChange={(e) => {
                setCompFormatFilter(e.target.value);
                setRoundFilter('all');
                setActiveMatchId(null);
              }}
              className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-[#0B0E14] border border-slate-200/90 dark:border-white/[0.10] text-[11px] font-medium text-slate-700 dark:text-slate-200"
              title="Filtrar por tipo de competición"
            >
              <option value="todos">Todos los Tipos</option>
              {FORMATS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0B0E14] border border-slate-200/90 dark:border-white/[0.08]">
              {(['todas', ...STATUSES] as CompStatusFilter[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setCompStatusFilter(st);
                    setRoundFilter('all');
                    setActiveMatchId(null);
                  }}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    compStatusFilter === st
                      ? 'bg-white dark:bg-[#182032] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {st === 'todas' ? 'Todas' : st}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80 dark:border-white/[0.08]">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={openCreateCompModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nueva Competencia</span>
              </button>
              <HelpInfoButton helpId="competencias.btn_nueva" size="xs" />
            </div>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={openCreateTeamModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-white/[0.10] bg-slate-50/90 dark:bg-[#0B0E14] text-slate-800 dark:text-slate-100 text-xs font-semibold hover:border-rose-500/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5 text-rose-500" />
                <span>Crear Equipo</span>
              </button>
              <HelpInfoButton helpId="competencias.btn_nuevo_equipo" size="xs" />
            </div>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                disabled={!activeComp}
                onClick={handleSyncFromPartidos}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200/90 dark:border-white/[0.08] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <RefreshCw className="w-3.5 h-3.5 text-sky-500" />
                <span>Sincronizar Partidos</span>
              </button>
              <HelpInfoButton helpId="competencias.btn_sync" size="xs" />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div className="inline-flex items-center gap-0.5">
              <button
                type="button"
                disabled={!activeComp}
                onClick={() => void handleSyncCompetitionToFirestore()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200/90 dark:border-white/[0.08] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Save className="w-3.5 h-3.5 text-emerald-500" />
                <span>Guardar Nube</span>
              </button>
              <HelpInfoButton helpId="competencias.btn_nube" size="xs" />
            </div>
            <div className="inline-flex items-center gap-0.5">
              <button
                type="button"
                disabled={!activeComp}
                onClick={() => void handleCopyWhatsApp()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200/90 dark:border-white/[0.08] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Share2 className="w-3.5 h-3.5 text-emerald-500" />
                <span>WhatsApp</span>
              </button>
              <HelpInfoButton helpId="competencias.btn_whatsapp" size="xs" />
            </div>
            <div className="inline-flex items-center gap-0.5">
              <button
                type="button"
                disabled={!activeComp}
                onClick={handleOpenSmartQR}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200/90 dark:border-white/[0.08] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>SmartQR</span>
              </button>
              <HelpInfoButton helpId="competencias.btn_qr" size="xs" />
            </div>
            <div className="inline-flex items-center gap-0.5">
              <button
                type="button"
                disabled={!activeComp}
                onClick={() =>
                  activeComp &&
                  exportCompetitionPDF(
                    activeInstitution.name,
                    activeComp,
                    standings,
                    scorersList,
                    disciplineList
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200/90 dark:border-white/[0.08] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Download className="w-3.5 h-3.5 text-rose-500" />
                <span>PDF</span>
              </button>
              <HelpInfoButton helpId="competencias.btn_pdf" size="xs" />
            </div>
            <div className="inline-flex items-center gap-0.5">
              <button
                type="button"
                disabled={!activeComp}
                onClick={() => activeComp && exportCompetitionCSV(activeComp, standings, playerStats)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200/90 dark:border-white/[0.08] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-amber-500" />
                <span>CSV</span>
              </button>
              <HelpInfoButton helpId="competencias.btn_csv" size="xs" />
            </div>
          </div>
        </div>

        {feedbackMsg && (
          <div className="px-3.5 py-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedbackMsg}</span>
          </div>
        )}
      </div>

      {!activeComp ? (
        <div className="p-8 rounded-2xl border border-dashed border-slate-300 dark:border-white/15 bg-white dark:bg-[#121722] shadow-[var(--sp-card-shadow)] text-center space-y-4">
          <Trophy className="w-9 h-9 text-rose-500 mx-auto" />
          <div className="space-y-1 max-w-md mx-auto">
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              {store.competitions.length === 0
                ? 'No hay competencias creadas todavía'
                : 'No hay competencias registradas para este filtro'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {compDisciplineFilter !== 'todas'
                ? `Disciplina: ${compDisciplineFilter}`
                : 'Todas las disciplinas'}
              {compCategoryFilter !== 'todas' ? ` · Categoría: ${compCategoryFilter}` : ''}
              {compFormatFilter !== 'todos' ? ` · Tipo: ${compFormatFilter}` : ''}
              {compStatusFilter !== 'todas' ? ` · Estado: ${compStatusFilter}` : ''}
            </p>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 font-mono tabular-nums">
              {
                store.teams.filter(
                  (t) =>
                    (compDisciplineFilter === 'todas' ||
                      (t.discipline || '').toLowerCase() === compDisciplineFilter.toLowerCase()) &&
                    (compCategoryFilter === 'todas' ||
                      (t.category || '').toLowerCase() === compCategoryFilter.toLowerCase())
                ).length
              }{' '}
              equipo(s) registrado(s) en este criterio
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={openCreateCompModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-500 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>
                Crear Competencia
                {compDisciplineFilter !== 'todas' ? ` en ${compDisciplineFilter}` : ''}
                {compCategoryFilter !== 'todas' ? ` (${compCategoryFilter})` : ''}
              </span>
            </button>
            <button
              type="button"
              onClick={openCreateTeamModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-rose-500/60 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5 text-rose-500" />
              <span>Crear Equipo</span>
            </button>
            {store.competitions.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setCompDisciplineFilter('todas');
                  setCompCategoryFilter('todas');
                  setCompFormatFilter('todos');
                  setCompStatusFilter('todas');
                  setTeamDisciplineFilter('todas');
                  setTeamCategoryFilter('todas');
                }}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
              >
                Ver Todas las Competencias ({store.competitions.length})
              </button>
            )}
          </div>
        </div>
      ) : (
        <>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <NeonKpiCard
          label={championTeam ? 'Campeón Consagrado' : 'Líder de la Tabla'}
          value={
            championTeam
              ? championTeam.name
              : kpis.leader
              ? kpis.leader.teamName
              : 'Sin equipos aún'
          }
          valueClassName="text-lg sm:text-xl leading-tight line-clamp-1"
          subtitle={
            kpis.leader
              ? `${kpis.leader.pts} pts · DG ${kpis.leader.dg >= 0 ? `+${kpis.leader.dg}` : kpis.leader.dg} · ${kpis.leader.pj} PJ`
              : '0 partidos disputados'
          }
          subtitleAccent
          accentColor="#C83246"
          visualKey="campeón líder trofeo"
          indexSeed={0}
          helpId="competencias.kpi_lider"
          icon={<Trophy className="w-3.5 h-3.5" />}
        />

        <NeonKpiCard
          label={`Avance & ${disciplinePreset.scoreLabel}`}
          value={`${kpis.playedCount} / ${kpis.totalMatches} cruces`}
          secondaryValue={`${kpis.progressPct}%`}
          valueClassName="text-lg sm:text-xl leading-tight"
          subtitle={`${kpis.totalGoals} ${disciplinePreset.scoreLabel.toLowerCase()} · ${kpis.avgGoals} prom/PJ`}
          subtitleAccent
          accentColor="#3B7DDD"
          visualKey="partido fecha torneo"
          indexSeed={1}
          helpId="competencias.kpi_avance"
          icon={<Calendar className="w-3.5 h-3.5" />}
        />

        <NeonKpiCard
          label="Bota de Oro"
          value={kpis.topScorer ? kpis.topScorer.playerName : 'Sin goles cargados'}
          valueClassName="text-lg sm:text-xl leading-tight line-clamp-1"
          subtitle={
            kpis.topScorer
              ? `${kpis.topScorer.goals} goles · ${kpis.topScorer.assists} asist. · ${kpis.topScorer.shortCode}`
              : 'Registra goles en el acta'
          }
          subtitleAccent
          accentColor="#2E8B6D"
          visualKey="fútbol gol bota"
          indexSeed={2}
          helpId="competencias.kpi_goleador"
          icon={<Award className="w-3.5 h-3.5" />}
        />

        <NeonKpiCard
          label="Disciplina & Sanciones"
          value={`${kpis.totalYellows} TA · ${kpis.totalReds} TR`}
          valueClassName="text-lg sm:text-xl leading-tight"
          subtitle={`${kpis.suspendedCount} suspendido(s) · ${kpis.atLimitCount} al límite (${activeComp.rules.yellowSuspensionLimit} TA)`}
          subtitleAccent
          accentColor="#C68A32"
          visualKey="disciplina sanciones árbitro"
          indexSeed={3}
          helpId="competencias.kpi_disciplina"
          icon={<Shield className="w-3.5 h-3.5" />}
        />
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'tabla', label: 'Tabla de Posiciones', icon: Trophy },
            { id: 'fixture', label: `Fixture & Actas (${compMatches.length})`, icon: Calendar },
            { id: 'equipos', label: `Equipos & Planteles (${enrolledTeams.length})`, icon: Users },
            { id: 'goleadores', label: `Goleadores (${scorersList.length})`, icon: Award },
            { id: 'disciplina', label: `Amarillas & Sanciones (${disciplineList.length})`, icon: Gavel },
            { id: 'playoffs_reglas', label: 'Playoffs & Reglas', icon: GitBranch },
          ] as Array<{ id: CompTab; label: string; icon: React.ComponentType<{ className?: string }> }>
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <div key={tab.id} className="inline-flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                  active
                    ? 'bg-rose-600 text-white border-rose-600'
                    : 'bg-white dark:bg-[#121722] text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-white/[0.08] hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
              <HelpInfoButton helpId={`competencias.tab_${tab.id}`} size="xs" />
            </div>
          );
        })}
      </div>

      {/* TAB 1: TABLA DE POSICIONES EN VIVO */}
      {activeTab === 'tabla' && (
        <div className="space-y-4">
          <div className="p-4 sm:p-5 sp-neon-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  Tabla de Posiciones Automática
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Suma en tiempo real puntos, goles, amarillas, rojas y Fair Play de cada partido cargado.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0B0E14] border border-slate-200/90 dark:border-white/[0.08]">
                  {(
                    [
                      { id: 'all', label: 'General' },
                      { id: 'home', label: 'Local' },
                      { id: 'away', label: 'Visitante' },
                    ] as const
                  ).map((vf) => (
                    <button
                      key={vf.id}
                      type="button"
                      onClick={() => setVenueFilter(vf.id)}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
                        venueFilter === vf.id
                          ? 'bg-white dark:bg-[#182032] text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {vf.label}
                    </button>
                  ))}
                </div>

                {activeComp.format === 'Zonas + Playoffs' && (
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0B0E14] border border-slate-200/90 dark:border-white/[0.08]">
                    {(['all', 'A', 'B'] as const).map((zf) => (
                      <button
                        key={zf}
                        type="button"
                        onClick={() => setZoneFilter(zf)}
                        className={`px-2.5 py-1 text-[11px] font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
                          zoneFilter === zf
                            ? 'bg-white dark:bg-[#182032] text-slate-900 dark:text-white shadow-sm'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {zf === 'all' ? 'Todas las Zonas' : `Zona ${zf}`}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {standings.length === 0 ? (
              <div className="py-10 text-center space-y-2 border border-dashed border-slate-300 dark:border-white/15 rounded-xl">
                <Users className="w-7 h-7 text-slate-400 mx-auto" />
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Aún no hay equipos inscriptos en {activeComp.name}.
                </p>
                <button
                  type="button"
                  onClick={openCreateTeamModal}
                  className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Crear e Inscribir Primer Equipo
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-white/[0.08]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/90 dark:bg-[#0B0E14] text-slate-500 dark:text-slate-400 font-mono">
                    <tr>
                      <th className="p-2.5 w-10">#</th>
                      <th className="p-2.5 font-sans">Equipo</th>
                      <th className="p-2.5 text-center">PJ</th>
                      <th className="p-2.5 text-center">G</th>
                      <th className="p-2.5 text-center">E</th>
                      <th className="p-2.5 text-center">P</th>
                      <th className="p-2.5 text-center">GF/{disciplinePreset.gfLabel}</th>
                      <th className="p-2.5 text-center">GC/{disciplinePreset.gcLabel}</th>
                      <th className="p-2.5 text-center">Dif</th>
                      <th className="p-2.5 text-center text-amber-600 dark:text-amber-400">TA</th>
                      <th className="p-2.5 text-center text-rose-600 dark:text-rose-400">TR</th>
                      <th className="p-2.5 text-center">FP</th>
                      <th className="p-2.5 text-center font-sans">Forma</th>
                      <th className="p-2.5 text-center font-sans">Ajuste</th>
                      <th className="p-2.5 text-right text-rose-500">PTS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-white/5">
                    {standings.map((row) => {
                      const isQualify = row.pos <= activeComp.rules.qualifySpots;
                      const isRelegation =
                        activeComp.rules.relegationSpots > 0 &&
                        row.pos > standings.length - activeComp.rules.relegationSpots;
                      return (
                        <tr
                          key={row.teamId}
                          className={`hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors ${
                            row.isOwnClub ? 'bg-rose-500/[0.05]' : ''
                          }`}
                        >
                          <td className="p-2.5 font-mono tabular-nums font-bold">
                            <span
                              className={
                                isQualify
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : isRelegation
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-slate-500'
                              }
                            >
                              {row.pos}
                            </span>
                          </td>
                          <td className="p-2.5">
                            <div className="flex items-center gap-2">
                              <span
                                className="w-6 h-6 rounded-md text-[10px] font-bold text-white flex items-center justify-center shrink-0 font-mono"
                                style={{ backgroundColor: row.color }}
                              >
                                {row.shortCode.slice(0, 3)}
                              </span>
                              <div className="min-w-0">
                                <div className="font-semibold text-slate-900 dark:text-white truncate">
                                  {row.teamName}
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                  {row.isOwnClub ? 'Nuestro Club' : 'Rival'}
                                  {isQualify ? ' · Zona Clasificación' : ''}
                                  {isRelegation ? ' · Zona Descenso' : ''}
                                  {row.zone ? ` · Zona ${row.zone}` : ''}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="p-2.5 text-center font-mono tabular-nums">{row.pj}</td>
                          <td className="p-2.5 text-center font-mono tabular-nums">{row.g}</td>
                          <td className="p-2.5 text-center font-mono tabular-nums">{row.e}</td>
                          <td className="p-2.5 text-center font-mono tabular-nums">{row.p}</td>
                          <td className="p-2.5 text-center font-mono tabular-nums">{row.gf}</td>
                          <td className="p-2.5 text-center font-mono tabular-nums">{row.gc}</td>
                          <td className="p-2.5 text-center font-mono tabular-nums">
                            {row.dg >= 0 ? `+${row.dg}` : row.dg}
                          </td>
                          <td className="p-2.5 text-center font-mono tabular-nums text-amber-600 dark:text-amber-400 font-semibold">
                            {row.yellowCards}
                          </td>
                          <td className="p-2.5 text-center font-mono tabular-nums text-rose-600 dark:text-rose-400 font-semibold">
                            {row.redCards}
                          </td>
                          <td className="p-2.5 text-center font-mono tabular-nums text-slate-500">
                            {row.fairPlayScore}
                          </td>
                          <td className="p-2.5">
                            <div className="flex items-center justify-center gap-1">
                              {row.form.length === 0 ? (
                                <span className="text-slate-400 font-mono">-</span>
                              ) : (
                                row.form.map((f, idx) => (
                                  <span
                                    key={idx}
                                    className={`w-4 h-4 rounded text-[9px] font-mono font-bold flex items-center justify-center ${
                                      f === 'W'
                                        ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                                        : f === 'D'
                                        ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400'
                                        : 'bg-rose-500/20 text-rose-600 dark:text-rose-400'
                                    }`}
                                    title={f === 'W' ? 'Victoria' : f === 'D' ? 'Empate' : 'Derrota'}
                                  >
                                    {f === 'W' ? 'G' : f === 'D' ? 'E' : 'P'}
                                  </span>
                                ))
                              )}
                            </div>
                          </td>
                          <td className="p-2.5 text-center">
                            <div className="inline-flex items-center gap-1 font-mono tabular-nums">
                              <button
                                type="button"
                                onClick={() => adjustTeamPoints(row.teamId, activeComp.id, -1)}
                                title="Descontar 1 punto por sanción"
                                className="w-5 h-5 rounded border border-slate-200 dark:border-white/15 hover:border-rose-500 text-slate-500 hover:text-rose-500 cursor-pointer"
                              >
                                -
                              </button>
                              <span className="w-6 text-center text-[11px] text-slate-500">
                                {row.adjustmentPts >= 0 ? `+${row.adjustmentPts}` : row.adjustmentPts}
                              </span>
                              <button
                                type="button"
                                onClick={() => adjustTeamPoints(row.teamId, activeComp.id, 1)}
                                title="Sumar 1 punto de bonificación"
                                className="w-5 h-5 rounded border border-slate-200 dark:border-white/15 hover:border-emerald-500 text-slate-500 hover:text-emerald-500 cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          </td>
                          <td className="p-2.5 text-right font-mono tabular-nums font-bold text-sm text-rose-500">
                            {row.pts}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Analytics Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="p-4 sm:p-5 sp-neon-card space-y-3">
              <h4 className="font-display text-xs font-bold text-slate-900 dark:text-white">
                Evolución de Puntos por Fecha (Top 5)
              </h4>
              {progressionData.length === 0 ? (
                <p className="text-xs text-slate-500 py-12 text-center">
                  Carga resultados de partidos para visualizar la curva de puntos fecha a fecha.
                </p>
              ) : (
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={progressionData}>
                      <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#272D3A' : '#E2E8F0'} />
                      <XAxis dataKey="ronda" tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#475569' }} />
                      <YAxis tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#475569' }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: isDark ? '#121722' : '#FFFFFF',
                          borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#CBD5E1',
                          borderRadius: '12px',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      {standings.slice(0, 5).map((team) => (
                        <Line
                          key={team.teamId}
                          type="monotone"
                          dataKey={team.shortCode}
                          stroke={team.color}
                          strokeWidth={2}
                          dot={{ r: 3 }}
                        />
                      ))}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="p-4 sm:p-5 sp-neon-card space-y-3">
              <h4 className="font-display text-xs font-bold text-slate-900 dark:text-white">
                Balance Ofensivo vs Disciplinario por Equipo
              </h4>
              {teamChartData.length === 0 ? (
                <p className="text-xs text-slate-500 py-12 text-center">
                  Sin datos de goles ni tarjetas cargados todavía.
                </p>
              ) : (
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={teamChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#272D3A' : '#E2E8F0'} />
                      <XAxis dataKey="equipo" tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#475569' }} />
                      <YAxis tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#475569' }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: isDark ? '#121722' : '#FFFFFF',
                          borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#CBD5E1',
                          borderRadius: '12px',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Bar dataKey="GF" fill="#2E8B6D" radius={[3, 3, 0, 0]} />
                      <Bar dataKey="GC" fill="#64748B" radius={[3, 3, 0, 0]} />
                      <Bar dataKey="Amarillas" fill="#C68A32" radius={[3, 3, 0, 0]} />
                      <Bar dataKey="Rojas" fill="#C83246" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: FIXTURE & EDITOR DE ACTAS / GOLES / TARJETAS */}
      {activeTab === 'fixture' && (
        <div className="space-y-4">
          <div className="p-4 sp-neon-card flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Jornada:</span>
              <select
                value={roundFilter}
                onChange={(e) =>
                  setRoundFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
                }
                className="px-3 py-1.5 rounded-xl bg-slate-50/90 dark:bg-[#0B0E14] border border-slate-200/90 dark:border-white/[0.10] text-xs font-mono"
              >
                <option value="all">Todas ({compMatches.length})</option>
                {availableRounds.map((r) => (
                  <option key={r} value={r}>
                    Fecha {r}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleGenerateFixture(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Generar Fixture Automático ({enrolledTeams.length} eq.)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setNewMatchForm({
                    round: availableRounds.length + 1,
                    homeTeamId: enrolledTeams[0]?.id || '',
                    awayTeamId: enrolledTeams[1]?.id || '',
                    dateStr: new Date().toISOString().slice(0, 10),
                    timeStr: '17:00',
                    stadium: enrolledTeams[0]?.stadium || '',
                    referee: '',
                  });
                  setNewMatchOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200/90 dark:border-white/15 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Agregar Cruce</span>
              </button>
              <button
                type="button"
                onClick={() => navigateTo('partidos')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200/90 dark:border-white/[0.08] text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer whitespace-nowrap shrink-0"
              >
                <ClipboardList className="w-3.5 h-3.5" />
                <span>Ir a Partidos</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
            {/* Match List */}
            <div className={`${activeMatch ? 'xl:col-span-7' : 'xl:col-span-12'} space-y-2.5`}>
              {filteredMatches.length === 0 ? (
                <div className="p-8 rounded-2xl border border-dashed border-slate-300 dark:border-white/15 bg-white dark:bg-[#121722] shadow-[var(--sp-card-shadow)] text-center space-y-2">
                  <Calendar className="w-7 h-7 text-slate-400 mx-auto" />
                  <p className="text-xs text-slate-500">
                    No hay partidos programados todavía para {activeComp.name}.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleGenerateFixture(true)}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Generar Fixture Automático
                  </button>
                </div>
              ) : (
                filteredMatches.map((m) => {
                  const home = teamMap.get(m.homeTeamId);
                  const away = teamMap.get(m.awayTeamId);
                  const goalCount = m.events.filter((e) => e.type === 'gol').length;
                  const yellowCount = m.events.filter(
                    (e) => e.type === 'amarilla' || e.type === 'doble_amarilla'
                  ).length;
                  const redCount = m.events.filter(
                    (e) => e.type === 'roja' || e.type === 'doble_amarilla'
                  ).length;
                  const selected = activeMatchId === m.id;

                  return (
                    <div
                      key={m.id}
                      className={`p-3.5 rounded-2xl border transition-colors shadow-[var(--sp-card-shadow)] ${
                        selected
                          ? 'border-rose-500 bg-rose-500/[0.05]'
                          : 'border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#121722]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 mb-2">
                        <div className="flex flex-wrap items-center gap-2 font-mono">
                          <span className="font-bold text-rose-500">{m.roundLabel || `Fecha ${m.round}`}</span>
                          <span>·</span>
                          <span>{m.dateStr}</span>
                          <span>·</span>
                          <span>{m.timeStr} hs</span>
                          <span>·</span>
                          <span className="font-sans">{m.stadium}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <select
                            value={m.status}
                            onChange={(e) =>
                              handleCycleMatchStatus(m.id, e.target.value as CompMatch['status'])
                            }
                            className="px-2 py-0.5 rounded-lg border border-slate-200/90 dark:border-white/15 bg-slate-50/90 dark:bg-[#0B0E14] text-[11px] font-medium text-slate-700 dark:text-slate-200"
                          >
                            <option value="Programado">Programado</option>
                            <option value="En Vivo">En Vivo</option>
                            <option value="Finalizado">Finalizado</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
                        <div className="flex items-center justify-end gap-2 flex-1 min-w-0">
                          <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate text-right">
                            {home?.name || 'Local'}
                          </span>
                          <span
                            className="w-6 h-6 rounded text-[10px] font-mono font-bold text-white flex items-center justify-center shrink-0"
                            style={{ backgroundColor: home?.color || '#475569' }}
                          >
                            {home?.shortCode || 'LOC'}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <input
                            type="number"
                            min={0}
                            placeholder="-"
                            value={m.homeScore === null ? '' : m.homeScore}
                            onChange={(e) =>
                              handleUpdateMatchScore(m.id, 'home', e.target.value)
                            }
                            className="w-12 py-1 text-center rounded-xl border border-slate-200/90 dark:border-white/15 bg-slate-50/90 dark:bg-[#0B0E14] font-mono tabular-nums font-bold text-sm text-slate-900 dark:text-white"
                          />
                          <span className="text-xs font-mono text-slate-400">:</span>
                          <input
                            type="number"
                            min={0}
                            placeholder="-"
                            value={m.awayScore === null ? '' : m.awayScore}
                            onChange={(e) =>
                              handleUpdateMatchScore(m.id, 'away', e.target.value)
                            }
                            className="w-12 py-1 text-center rounded-xl border border-slate-200/90 dark:border-white/15 bg-slate-50/90 dark:bg-[#0B0E14] font-mono tabular-nums font-bold text-sm text-slate-900 dark:text-white"
                          />
                        </div>

                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <span
                            className="w-6 h-6 rounded text-[10px] font-mono font-bold text-white flex items-center justify-center shrink-0"
                            style={{ backgroundColor: away?.color || '#475569' }}
                          >
                            {away?.shortCode || 'VIS'}
                          </span>
                          <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                            {away?.name || 'Visitante'}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5 pt-2 border-t border-slate-100 dark:border-white/5 text-[11px]">
                        <div className="flex items-center gap-3 font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          <span>Goles acta: {goalCount}</span>
                          <span className="text-amber-600 dark:text-amber-400">TA: {yellowCount}</span>
                          <span className="text-rose-600 dark:text-rose-400">TR: {redCount}</span>
                          <span>Árbitro: {m.referee || 'Por designar'}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setActiveMatchId(selected ? null : m.id)}
                            className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                              selected
                                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                                : 'bg-rose-500/10 text-rose-500 hover:bg-rose-500/20'
                            }`}
                          >
                            {selected ? 'Cerrar Acta' : 'Cargar Goles y Tarjetas'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateStore((prev) => ({
                                ...prev,
                                matches: prev.matches.filter((x) => x.id !== m.id),
                              }));
                              if (selected) setActiveMatchId(null);
                            }}
                            title="Eliminar partido"
                            className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Active Match Events Editor (Goals, Assists, Yellows, Reds) */}
            {activeMatch && (
              <div className="xl:col-span-5 p-4 sm:p-5 sp-neon-card space-y-4 sticky top-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      Acta del Partido · {activeMatch.roundLabel || `Fecha ${activeMatch.round}`}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {teamMap.get(activeMatch.homeTeamId)?.name} ({activeMatch.homeScore ?? '-'}) vs{' '}
                      {teamMap.get(activeMatch.awayTeamId)?.name} ({activeMatch.awayScore ?? '-'})
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveMatchId(null)}
                    className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoSyncScore}
                    onChange={(e) => setAutoSyncScore(e.target.checked)}
                    className="accent-rose-500"
                  />
                  <span>Sumar automáticamente cada gol registrado al marcador del partido</span>
                </label>

                <form onSubmit={handleAddMatchEvent} className="space-y-2.5 text-xs">
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={eventForm.teamId}
                      onChange={(e) =>
                        setEventForm((prev) => ({
                          ...prev,
                          teamId: e.target.value,
                          playerName: '',
                          assistPlayerName: '',
                        }))
                      }
                      className="px-2.5 py-2 rounded-xl bg-slate-50/90 dark:bg-[#0B0E14] border border-slate-200/90 dark:border-white/[0.10] font-medium"
                    >
                      <option value={activeMatch.homeTeamId}>
                        Local: {teamMap.get(activeMatch.homeTeamId)?.name}
                      </option>
                      <option value={activeMatch.awayTeamId}>
                        Visita: {teamMap.get(activeMatch.awayTeamId)?.name}
                      </option>
                    </select>

                    <select
                      value={eventForm.type}
                      onChange={(e) =>
                        setEventForm((prev) => ({
                          ...prev,
                          type: e.target.value as CompEventType,
                        }))
                      }
                      className="px-2.5 py-2 rounded-xl bg-slate-50/90 dark:bg-[#0B0E14] border border-slate-200/90 dark:border-white/[0.10] font-semibold"
                    >
                      <option value="gol">{disciplinePreset.goalEventLabel}</option>
                      <option value="asistencia">{disciplinePreset.assistEventLabel}</option>
                      <option value="amarilla">{disciplinePreset.yellowLabel}</option>
                      <option value="roja">{disciplinePreset.redLabel}</option>
                      <option value="doble_amarilla">Doble Amarilla (Expulsión)</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <input
                        type="text"
                        required
                        list="active-team-players"
                        value={eventForm.playerName}
                        onChange={(e) =>
                          setEventForm((prev) => ({ ...prev, playerName: e.target.value }))
                        }
                        placeholder="Jugador (elige o escribe nuevo)"
                        className="w-full px-2.5 py-2 rounded-xl bg-slate-50/90 dark:bg-[#0B0E14] border border-slate-200/90 dark:border-white/[0.10]"
                      />
                      <datalist id="active-team-players">
                        {(teamMap.get(eventForm.teamId)?.players || []).map((pl) => (
                          <option key={pl.id} value={pl.name} />
                        ))}
                      </datalist>
                    </div>
                    <input
                      type="number"
                      min={1}
                      max={125}
                      value={eventForm.minute}
                      onChange={(e) =>
                        setEventForm((prev) => ({ ...prev, minute: Number(e.target.value) }))
                      }
                      placeholder="Min"
                      className="px-2.5 py-2 rounded-xl bg-slate-50/90 dark:bg-[#0B0E14] border border-slate-200/90 dark:border-white/[0.10] font-mono text-center"
                    />
                  </div>

                  {eventForm.type === 'gol' && (
                    <div className="space-y-2">
                      <input
                        type="text"
                        list="active-team-players"
                        value={eventForm.assistPlayerName}
                        onChange={(e) =>
                          setEventForm((prev) => ({
                            ...prev,
                            assistPlayerName: e.target.value,
                          }))
                        }
                        placeholder="Asistidor (opcional)"
                        className="w-full px-2.5 py-2 rounded-xl bg-slate-50/90 dark:bg-[#0B0E14] border border-slate-200/90 dark:border-white/[0.10]"
                      />
                      <div className="flex items-center gap-4 text-[11px] text-slate-600 dark:text-slate-300">
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={eventForm.isPenalty}
                            onChange={(e) =>
                              setEventForm((prev) => ({
                                ...prev,
                                isPenalty: e.target.checked,
                                isOwnGoal: e.target.checked ? false : prev.isOwnGoal,
                              }))
                            }
                            className="accent-rose-500"
                          />
                          <span>De Penal</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={eventForm.isOwnGoal}
                            onChange={(e) =>
                              setEventForm((prev) => ({
                                ...prev,
                                isOwnGoal: e.target.checked,
                                isPenalty: e.target.checked ? false : prev.isPenalty,
                              }))
                            }
                            className="accent-rose-500"
                          />
                          <span>En Contra</span>
                        </label>
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full py-2 rounded-xl bg-rose-600 text-white font-semibold hover:bg-rose-500 transition-colors cursor-pointer"
                  >
                    Registrar en Acta & Sumar Estadísticas
                  </button>
                </form>

                {/* Match Events Timeline */}
                <div className="space-y-1.5 max-h-72 overflow-y-auto pt-2 border-t border-slate-200/80 dark:border-white/[0.08]">
                  {activeMatch.events.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-4">
                      Sin goles ni tarjetas registradas en este partido.
                    </p>
                  ) : (
                    activeMatch.events.map((ev) => {
                      const evTeam = teamMap.get(ev.teamId);
                      return (
                        <div
                          key={ev.id}
                          className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50/90 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.06] text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-mono tabular-nums text-[11px] font-bold text-slate-500 w-7 shrink-0">
                              {ev.minute}&apos;
                            </span>
                            <span
                              className={`font-mono text-[10px] font-bold shrink-0 ${
                                ev.type === 'gol'
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : ev.type === 'asistencia'
                                  ? 'text-sky-500'
                                  : ev.type === 'amarilla'
                                  ? 'text-amber-500'
                                  : 'text-rose-500'
                              }`}
                            >
                              {ev.type === 'gol'
                                ? ev.isOwnGoal
                                  ? 'GEC'
                                  : ev.isPenalty
                                  ? 'GOL(P)'
                                  : 'GOL'
                                : ev.type === 'asistencia'
                                ? 'ASIST'
                                : ev.type === 'amarilla'
                                ? 'TA'
                                : ev.type === 'doble_amarilla'
                                ? '2xTA'
                                : 'TR'}
                            </span>
                            <span className="font-semibold text-slate-900 dark:text-white truncate">
                              {ev.playerName}
                            </span>
                            <span className="text-[11px] text-slate-400 truncate">
                              ({evTeam?.shortCode})
                              {ev.assistPlayerName ? ` · Asist: ${ev.assistPlayerName}` : ''}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteMatchEvent(activeMatch.id, ev.id)}
                            className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: EQUIPOS & ASIGNACIÓN AUTOMATIZADA POR COMPETICIÓN */}
      {activeTab === 'equipos' && (
        <div className="space-y-4">
          <div className="p-4 sm:p-5 sp-neon-card flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Registro Maestro de Equipos y Asignación por Competencia
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Crea equipos, elige en qué competencias participan y gestiona sus planteles y dorsales.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={teamDisciplineFilter}
                onChange={(e) => {
                  setTeamDisciplineFilter(e.target.value);
                  setTeamCategoryFilter('todas');
                }}
                className="px-2.5 py-1.5 rounded-xl bg-slate-50/90 dark:bg-[#0B0E14] border border-slate-200/90 dark:border-white/[0.10] text-xs"
              >
                <option value="todas">Todas las Disciplinas</option>
                {availableDisciplines.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <select
                value={teamCategoryFilter}
                onChange={(e) => setTeamCategoryFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl bg-slate-50/90 dark:bg-[#0B0E14] border border-slate-200/90 dark:border-white/[0.10] text-xs"
              >
                <option value="todas">Todas las Categorías</option>
                {getCategoriesForFilter(teamDisciplineFilter).map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  value={teamSearch}
                  onChange={(e) => setTeamSearch(e.target.value)}
                  placeholder="Buscar equipo..."
                  className="pl-8 pr-3 py-1.5 rounded-xl bg-slate-50/90 dark:bg-[#0B0E14] border border-slate-200/90 dark:border-white/[0.10] text-xs"
                />
              </div>
              <button
                type="button"
                onClick={handleImportScoutingRivals}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200/90 dark:border-white/[0.08] text-xs font-medium hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Flag className="w-3.5 h-3.5 text-amber-500" />
                <span>Importar desde Scouting ({scoutingRivals.length})</span>
              </button>
              <button
                type="button"
                onClick={openCreateTeamModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Crear Equipo</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredTeamsRegistry.map((team) => {
              const isEnrolledHere = team.competitionIds.includes(activeComp.id);
              const standingRow = standings.find((s) => s.teamId === team.id);
              const isExpanded = expandedTeamId === team.id;

              return (
                <div
                  key={team.id}
                  style={{ '--neon-accent': team.color || (isEnrolledHere ? '#C83246' : '#3B7DDD') } as React.CSSProperties}
                  className="p-4 sp-neon-card space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-9 h-9 rounded-xl text-xs font-mono font-bold text-white flex items-center justify-center shrink-0"
                        style={{ backgroundColor: team.color }}
                      >
                        {team.shortCode}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {team.name}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {team.discipline || availableDisciplines[0] || 'Disciplina'} · {team.category} · DT {team.coach} · {team.stadium}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleTeamEnrollment(team.id, activeComp.id)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                        isEnrolledHere
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                          : 'bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-rose-600 hover:text-white'
                      }`}
                    >
                      {isEnrolledHere ? 'En esta competencia' : '+ Agregar aquí'}
                    </button>
                  </div>

                  {/* Multi-Competition Assignment Chips (Functional toggles) */}
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Competencias asignadas al equipo:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {store.competitions.map((comp) => {
                        const checked = team.competitionIds.includes(comp.id);
                        return (
                          <button
                            key={comp.id}
                            type="button"
                            onClick={() => toggleTeamEnrollment(team.id, comp.id)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                              checked
                                ? 'bg-rose-500/12 border-rose-500/40 text-rose-500'
                                : 'bg-transparent border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 hover:border-slate-400'
                            }`}
                          >
                            {checked ? '✓ ' : '+ '}
                            {comp.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {isEnrolledHere && activeComp.format === 'Zonas + Playoffs' && (
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-500">Zona asignada:</span>
                      {(['A', 'B'] as const).map((z) => (
                        <button
                          key={z}
                          type="button"
                          onClick={() => setTeamZone(team.id, activeComp.id, z)}
                          className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-mono cursor-pointer ${
                            (team.zoneByComp?.[activeComp.id] || 'A') === z
                              ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-transparent'
                              : 'border-slate-200 dark:border-white/15 text-slate-500'
                          }`}
                        >
                          Zona {z}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Quick Stats + Roster Toggle */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80 dark:border-white/[0.08] text-xs">
                    <div className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                      {standingRow
                        ? `${standingRow.pts} pts · ${standingRow.gf} GF · ${standingRow.yellowCards} TA · ${standingRow.redCards} TR`
                        : `${team.players.length} jugadores en plantel`}
                    </div>
                    <div className="flex items-center gap-2">
                      {team.isOwnClub && (
                        <button
                          type="button"
                          onClick={() => handleSyncPersonasToTeam(team.id)}
                          className="text-[11px] font-medium text-sky-500 hover:underline cursor-pointer"
                        >
                          Traer de Personas
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setExpandedTeamId(isExpanded ? null : team.id)}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/15 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        {isExpanded ? 'Ocultar Plantel' : `Plantel (${team.players.length})`}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="pt-2 space-y-2 border-t border-slate-200/80 dark:border-white/[0.08]">
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!newPlayerForm.name.trim()) return;
                          const created: CompPlayer = {
                            id: `pl_${Date.now()}`,
                            name: newPlayerForm.name.trim(),
                            shirtNumber: Math.max(1, Number(newPlayerForm.shirtNumber) || 1),
                            position: newPlayerForm.position,
                          };
                          updateStore((prev) => ({
                            ...prev,
                            teams: prev.teams.map((t) =>
                              t.id === team.id ? { ...t, players: [...t.players, created] } : t
                            ),
                          }));
                          setNewPlayerForm((prev) => ({ ...prev, name: '' }));
                        }}
                        className="flex flex-wrap gap-1.5 text-xs"
                      >
                        <input
                          type="number"
                          min={1}
                          max={99}
                          value={newPlayerForm.shirtNumber}
                          onChange={(e) =>
                            setNewPlayerForm((p) => ({
                              ...p,
                              shirtNumber: Number(e.target.value),
                            }))
                          }
                          className="w-12 px-2 py-1 rounded-lg bg-slate-50/90 dark:bg-[#0B0E14] border border-slate-200/90 dark:border-white/[0.10] font-mono text-center"
                        />
                        <input
                          type="text"
                          required
                          value={newPlayerForm.name}
                          onChange={(e) =>
                            setNewPlayerForm((p) => ({ ...p, name: e.target.value }))
                          }
                          placeholder="Nombre jugador"
                          className="flex-1 min-w-[120px] px-2.5 py-1 rounded-lg bg-slate-50/90 dark:bg-[#0B0E14] border border-slate-200/90 dark:border-white/[0.10]"
                        />
                        <select
                          value={newPlayerForm.position}
                          onChange={(e) =>
                            setNewPlayerForm((p) => ({
                              ...p,
                              position: e.target.value as CompPlayer['position'],
                            }))
                          }
                          className="px-2 py-1 rounded-lg bg-slate-50/90 dark:bg-[#0B0E14] border border-slate-200/90 dark:border-white/[0.10] font-mono"
                        >
                          <option value="ARQ">ARQ</option>
                          <option value="DEF">DEF</option>
                          <option value="MED">MED</option>
                          <option value="DEL">DEL</option>
                        </select>
                        <button
                          type="submit"
                          className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
                        >
                          Agregar
                        </button>
                      </form>

                      <div className="max-h-40 overflow-y-auto divide-y divide-slate-200 dark:divide-white/5 text-xs">
                        {team.players.length === 0 ? (
                          <p className="text-slate-400 py-2">Sin jugadores cargados.</p>
                        ) : (
                          team.players.map((pl) => {
                            const pStat = playerStats.find(
                              (s) =>
                                s.teamId === team.id &&
                                s.playerName.toLowerCase() === pl.name.toLowerCase()
                            );
                            return (
                              <div key={pl.id} className="py-1.5 flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="font-mono text-slate-400 w-6">#{pl.shirtNumber}</span>
                                  <span className="font-mono text-[10px] text-slate-500">{pl.position}</span>
                                  <span className="font-medium text-slate-900 dark:text-white truncate">
                                    {pl.name}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 font-mono tabular-nums text-[11px] shrink-0">
                                  {pStat && (
                                    <span className="text-slate-500">
                                      {pStat.goals}G · {pStat.assists}A · {pStat.yellowCards}TA · {pStat.redCards}TR
                                    </span>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateStore((prev) => ({
                                        ...prev,
                                        teams: prev.teams.map((t) =>
                                          t.id === team.id
                                            ? {
                                                ...t,
                                                players: t.players.filter((x) => x.id !== pl.id),
                                              }
                                            : t
                                        ),
                                      }))
                                    }
                                    className="text-slate-400 hover:text-rose-500 cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: GOLEADORES & ASISTIDORES */}
      {activeTab === 'goleadores' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 p-4 sm:p-5 sp-neon-card space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                {disciplinePreset.scorersTitle}
              </h3>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  value={scorerSearch}
                  onChange={(e) => setScorerSearch(e.target.value)}
                  placeholder="Buscar jugador o club..."
                  className="pl-8 pr-3 py-1.5 rounded-xl bg-slate-50/90 dark:bg-[#0B0E14] border border-slate-200/90 dark:border-white/[0.10] text-xs"
                />
              </div>
            </div>

            {scorersList.length === 0 ? (
              <p className="text-xs text-slate-500 py-10 text-center">
                No hay goles ni asistencias cargados en las actas de {activeComp.name}.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-white/[0.08]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/90 dark:bg-[#0B0E14] text-slate-500 font-mono">
                    <tr>
                      <th className="p-2.5">#</th>
                      <th className="p-2.5 font-sans">Jugador</th>
                      <th className="p-2.5 font-sans">Equipo</th>
                      <th className="p-2.5 text-center">PJ</th>
                      <th className="p-2.5 text-center text-emerald-600 dark:text-emerald-400">Goles</th>
                      <th className="p-2.5 text-center">Pen</th>
                      <th className="p-2.5 text-center text-sky-500">Asist</th>
                      <th className="p-2.5 text-right font-bold">G+A</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-white/5">
                    {scorersList.map((s, idx) => (
                      <tr key={s.key} className="hover:bg-slate-50 dark:hover:bg-white/[0.03]">
                        <td className="p-2.5 font-mono tabular-nums text-slate-400">{idx + 1}</td>
                        <td className="p-2.5 font-semibold text-slate-900 dark:text-white">{s.playerName}</td>
                        <td className="p-2.5 text-slate-500 dark:text-slate-300">
                          <span className="font-mono text-[11px]">{s.shortCode}</span> · {s.teamName}
                        </td>
                        <td className="p-2.5 text-center font-mono tabular-nums">{s.matchesPlayed}</td>
                        <td className="p-2.5 text-center font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                          {s.goals}
                        </td>
                        <td className="p-2.5 text-center font-mono tabular-nums text-slate-500">
                          {s.penalties}
                        </td>
                        <td className="p-2.5 text-center font-mono tabular-nums text-sky-500 font-semibold">
                          {s.assists}
                        </td>
                        <td className="p-2.5 text-right font-mono tabular-nums font-bold text-rose-500">
                          {s.goals + s.assists}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 p-4 sm:p-5 sp-neon-card space-y-3">
            <h4 className="font-display text-xs font-bold text-slate-900 dark:text-white">
              Producción Ofensiva Top 8 (Goles + Asistencias)
            </h4>
            {scorersList.length === 0 ? (
              <p className="text-xs text-slate-500 py-12 text-center">Sin datos para graficar.</p>
            ) : (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={scorersList.slice(0, 8).map((s) => ({
                      jugador: s.playerName.split(' ').slice(-1)[0],
                      Goles: s.goals,
                      Asistencias: s.assists,
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#272D3A' : '#E2E8F0'} />
                    <XAxis type="number" tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#475569' }} />
                    <YAxis
                      type="category"
                      dataKey="jugador"
                      width={75}
                      tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#475569' }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? '#121722' : '#FFFFFF',
                        borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#CBD5E1',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="Goles" stackId="a" fill="#2E8B6D" />
                    <Bar dataKey="Asistencias" stackId="a" fill="#3B7DDD" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: AMARILLAS, ROJAS, FAIR PLAY & SANCIONES */}
      {activeTab === 'disciplina' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 p-4 sm:p-5 sp-neon-card space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  Control Automático de Amarillas, Rojas y Suspensiones
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Límite configurado: {activeComp.rules.yellowSuspensionLimit} amarillas acumuladas = suspensión automática.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={discSearch}
                  onChange={(e) => setDiscSearch(e.target.value)}
                  placeholder="Filtrar jugador..."
                  className="px-2.5 py-1.5 rounded-xl bg-slate-50/90 dark:bg-[#0B0E14] border border-slate-200/90 dark:border-white/[0.10] text-xs"
                />
                <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0B0E14] border border-slate-200/90 dark:border-white/[0.08]">
                  {(['all', 'Suspendido', 'Al Límite', 'Habilitado'] as const).map((df) => (
                    <button
                      key={df}
                      type="button"
                      onClick={() => setDiscFilter(df)}
                      className={`px-2 py-1 text-[11px] font-medium rounded-lg whitespace-nowrap cursor-pointer ${
                        discFilter === df
                          ? 'bg-white dark:bg-[#182032] text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-500'
                      }`}
                    >
                      {df === 'all' ? 'Todos' : df}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {disciplineList.length === 0 ? (
              <p className="text-xs text-slate-500 py-10 text-center">
                No hay jugadores con tarjetas registradas bajo este filtro.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-white/[0.08]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/90 dark:bg-[#0B0E14] text-slate-500 font-mono">
                    <tr>
                      <th className="p-2.5 font-sans">Jugador</th>
                      <th className="p-2.5 font-sans">Equipo</th>
                      <th className="p-2.5 text-center text-amber-600 dark:text-amber-400">TA</th>
                      <th className="p-2.5 text-center text-rose-600 dark:text-rose-400">TR</th>
                      <th className="p-2.5 font-sans">Estado</th>
                      <th className="p-2.5 text-right font-sans">Tribunal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-white/5">
                    {disciplineList.map((d) => (
                      <tr key={d.key} className="hover:bg-slate-50 dark:hover:bg-white/[0.03]">
                        <td className="p-2.5">
                          <div className="font-semibold text-slate-900 dark:text-white">{d.playerName}</div>
                          <div className="text-[11px] text-slate-500">{d.suspensionDetail}</div>
                        </td>
                        <td className="p-2.5 text-slate-600 dark:text-slate-300">
                          <span className="font-mono text-[11px]">{d.shortCode}</span> · {d.teamName}
                        </td>
                        <td className="p-2.5 text-center font-mono tabular-nums font-bold text-amber-600 dark:text-amber-400">
                          {d.yellowCards}/{activeComp.rules.yellowSuspensionLimit}
                        </td>
                        <td className="p-2.5 text-center font-mono tabular-nums font-bold text-rose-600 dark:text-rose-400">
                          {d.redCards}
                        </td>
                        <td className="p-2.5">
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                              d.suspensionStatus === 'Suspendido'
                                ? 'text-rose-600 dark:text-rose-400'
                                : d.suspensionStatus === 'Al Límite'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {d.suspensionStatus === 'Suspendido' && <AlertTriangle className="w-3 h-3" />}
                            <span>{d.suspensionStatus}</span>
                          </span>
                        </td>
                        <td className="p-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => void handleSendToTribunal(d)}
                            className="px-2.5 py-1 rounded-lg border border-slate-200/90 dark:border-white/15 text-[11px] font-semibold hover:border-rose-500 hover:text-rose-500 cursor-pointer whitespace-nowrap"
                          >
                            Enviar a Tribunal
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="lg:col-span-4 p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#121722] shadow-[var(--sp-card-shadow)] space-y-3">
            <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Ranking Fair Play por Equipo
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              1 pt por amarilla · 3 pts por roja. Menor puntaje = mejor conducta.
            </p>
            <div className="divide-y divide-slate-200 dark:divide-white/5 text-xs">
              {[...standings]
                .sort((a, b) => a.fairPlayScore - b.fairPlayScore)
                .map((r, idx) => (
                  <div key={r.teamId} className="py-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-slate-400 w-4">{idx + 1}</span>
                      <span className="font-semibold text-slate-900 dark:text-white truncate">
                        {r.teamName}
                      </span>
                    </div>
                    <div className="font-mono tabular-nums text-[11px] shrink-0 flex items-center gap-2">
                      <span className="text-amber-600 dark:text-amber-400">{r.yellowCards} TA</span>
                      <span className="text-rose-600 dark:text-rose-400">{r.redCards} TR</span>
                      <span className="font-bold text-slate-900 dark:text-white">{r.fairPlayScore} FP</span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: PLAYOFFS, REGLAS & GESTIÓN DE COMPETENCIAS */}
      {activeTab === 'playoffs_reglas' && (
        <div className="space-y-4">
          {/* Playoffs Bracket */}
          <div className="p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#121722] shadow-[var(--sp-card-shadow)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  Llave de Playoffs y Finales
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Siembra automáticamente los mejores 4 equipos de la tabla o edita los cruces eliminatorios.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSeedPlayoffs}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
              >
                <GitBranch className="w-3.5 h-3.5" />
                <span>Sembrar Top 4 Automático</span>
              </button>
            </div>

            {activeComp.knockoutTies.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center border border-dashed border-slate-300 dark:border-white/15 rounded-xl">
                Aún no hay llaves sembradas. Usa &quot;Sembrar Top 4 Automático&quot; cuando la tabla esté lista.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {activeComp.knockoutTies.map((tie) => {
                  const hTeam = tie.homeTeamId ? teamMap.get(tie.homeTeamId) : null;
                  const aTeam = tie.awayTeamId ? teamMap.get(tie.awayTeamId) : null;
                  const winner = tie.winnerTeamId ? teamMap.get(tie.winnerTeamId) : null;
                  return (
                    <div
                      key={tie.id}
                      className="p-3.5 rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/90 dark:bg-[#0B0E14] space-y-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span className="font-bold text-rose-500">{tie.stage}</span>
                        {winner && (
                          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                            Avanza: {winner.shortCode}
                          </span>
                        )}
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900 dark:text-white truncate">
                            {hTeam?.name || 'Por definir'}
                          </span>
                          <input
                            type="number"
                            min={0}
                            placeholder="-"
                            value={tie.homeScore === null ? '' : tie.homeScore}
                            onChange={(e) =>
                              handleUpdateKnockoutScore(tie.id, 'home', e.target.value)
                            }
                            className="w-12 py-1 text-center rounded-lg border border-slate-200/90 dark:border-white/15 bg-white dark:bg-[#121722] font-mono font-bold"
                          />
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900 dark:text-white truncate">
                            {aTeam?.name || 'Por definir'}
                          </span>
                          <input
                            type="number"
                            min={0}
                            placeholder="-"
                            value={tie.awayScore === null ? '' : tie.awayScore}
                            onChange={(e) =>
                              handleUpdateKnockoutScore(tie.id, 'away', e.target.value)
                            }
                            className="w-12 py-1 text-center rounded-lg border border-slate-200/90 dark:border-white/15 bg-white dark:bg-[#121722] font-mono font-bold"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Competition Rules & Directory */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#121722] shadow-[var(--sp-card-shadow)] space-y-3 text-xs">
              <div className="flex items-center gap-2">
                <Settings2 className="w-4 h-4 text-rose-500" />
                <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  Reglamento y Puntuación ({activeComp.name})
                </h4>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <label className="space-y-1">
                  <span className="text-slate-500">Disciplina</span>
                  <select
                    value={activeComp.discipline || availableDisciplines[0] || ''}
                    onChange={(e) => {
                      const nextDisc = e.target.value;
                      const preset = getDisciplinePreset(nextDisc);
                      const nextCats = getCategoriesForDiscipline(nextDisc);
                      const nextCat = nextCats[0] || activeComp.category;
                      const sportObj = disciplines.find(
                        (d) => d.name.toLowerCase() === nextDisc.toLowerCase()
                      );
                      updateStore((prev) => ({
                        ...prev,
                        competitions: prev.competitions.map((c) =>
                          c.id === activeComp.id
                            ? {
                                ...c,
                                discipline: nextDisc,
                                sportId: sportObj?.id,
                                category: nextCat,
                                categories: nextCat ? [nextCat] : c.categories,
                                rules: {
                                  ...c.rules,
                                  pointsWin: preset.defaultPointsWin,
                                  pointsDraw: preset.defaultPointsDraw,
                                  pointsLoss: preset.defaultPointsLoss,
                                  yellowSuspensionLimit: preset.defaultYellowLimit,
                                },
                              }
                            : c
                        ),
                      }));
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10"
                  >
                    {Array.from(
                      new Set([
                        ...availableDisciplines,
                        ...(activeComp.discipline ? [activeComp.discipline] : []),
                      ])
                    ).map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-slate-500">Categoría</span>
                  <select
                    value={activeComp.category}
                    onChange={(e) =>
                      updateStore((prev) => ({
                        ...prev,
                        competitions: prev.competitions.map((c) =>
                          c.id === activeComp.id
                            ? { ...c, category: e.target.value, categories: [e.target.value] }
                            : c
                        ),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10"
                  >
                    {Array.from(
                      new Set([
                        ...getCategoriesForDiscipline(activeComp.discipline || ''),
                        ...(activeComp.category ? [activeComp.category] : []),
                      ])
                    ).map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-slate-500">Estado</span>
                  <select
                    value={activeComp.status}
                    onChange={(e) =>
                      updateStore((prev) => ({
                        ...prev,
                        competitions: prev.competitions.map((c) =>
                          c.id === activeComp.id
                            ? { ...c, status: e.target.value as CompetitionStatus }
                            : c
                        ),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-slate-500">Tipo / Formato</span>
                  <select
                    value={activeComp.format}
                    onChange={(e) =>
                      updateStore((prev) => ({
                        ...prev,
                        competitions: prev.competitions.map((c) =>
                          c.id === activeComp.id
                            ? { ...c, format: e.target.value as CompetitionFormat }
                            : c
                        ),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10"
                  >
                    {FORMATS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-slate-500">Pts Victoria</span>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={activeComp.rules.pointsWin}
                    onChange={(e) =>
                      updateStore((prev) => ({
                        ...prev,
                        competitions: prev.competitions.map((c) =>
                          c.id === activeComp.id
                            ? {
                                ...c,
                                rules: { ...c.rules, pointsWin: Math.max(1, Number(e.target.value) || 3) },
                              }
                            : c
                        ),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 font-mono"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-slate-500">Pts Empate</span>
                  <input
                    type="number"
                    min={0}
                    max={5}
                    value={activeComp.rules.pointsDraw}
                    onChange={(e) =>
                      updateStore((prev) => ({
                        ...prev,
                        competitions: prev.competitions.map((c) =>
                          c.id === activeComp.id
                            ? {
                                ...c,
                                rules: { ...c.rules, pointsDraw: Math.max(0, Number(e.target.value) || 0) },
                              }
                            : c
                        ),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 font-mono"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-slate-500">Límite Amarillas</span>
                  <input
                    type="number"
                    min={1}
                    max={15}
                    value={activeComp.rules.yellowSuspensionLimit}
                    onChange={(e) =>
                      updateStore((prev) => ({
                        ...prev,
                        competitions: prev.competitions.map((c) =>
                          c.id === activeComp.id
                            ? {
                                ...c,
                                rules: {
                                  ...c.rules,
                                  yellowSuspensionLimit: Math.max(1, Number(e.target.value) || 5),
                                },
                              }
                            : c
                        ),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 font-mono"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-slate-500">Cupos Clasificación</span>
                  <input
                    type="number"
                    min={1}
                    max={16}
                    value={activeComp.rules.qualifySpots}
                    onChange={(e) =>
                      updateStore((prev) => ({
                        ...prev,
                        competitions: prev.competitions.map((c) =>
                          c.id === activeComp.id
                            ? {
                                ...c,
                                rules: {
                                  ...c.rules,
                                  qualifySpots: Math.max(1, Number(e.target.value) || 2),
                                },
                              }
                            : c
                        ),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 font-mono"
                  />
                </label>
              </div>
            </div>

            <div className="p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#121722] space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  Todas las Competencias ({store.competitions.length})
                </h4>
                <button
                  type="button"
                  onClick={openCreateCompModal}
                  className="text-xs font-semibold text-rose-500 cursor-pointer"
                >
                  + Nueva
                </button>
              </div>
              <div className="divide-y divide-slate-200 dark:divide-white/5 max-h-60 overflow-y-auto">
                {store.competitions.map((c) => {
                  const countTeams = store.teams.filter((t) =>
                    t.competitionIds.includes(c.id)
                  ).length;
                  const countMatches = store.matches.filter(
                    (m) => m.competitionId === c.id
                  ).length;
                  return (
                    <div key={c.id} className="py-2 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 dark:text-white truncate">
                          {c.name}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {c.discipline || availableDisciplines[0] || 'Disciplina'} · {c.category} · {c.format} · {c.status} · {countTeams} eq. · {countMatches} PJ
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCompId(c.id);
                            setActiveTab('tabla');
                          }}
                          className="px-2.5 py-1 rounded border border-slate-200 dark:border-white/15 font-semibold cursor-pointer"
                        >
                          Abrir
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const dupId = `comp_dup_${Date.now()}`;
                            const dup: CompetitionRecord = {
                              ...c,
                              id: dupId,
                              name: `${c.name} (Copia)`,
                              linkedModuleItemId: undefined,
                              updatedAt: new Date().toISOString(),
                            };
                            updateStore((prev) => ({
                              ...prev,
                              competitions: [dup, ...prev.competitions],
                              teams: prev.teams.map((t) =>
                                t.competitionIds.includes(c.id)
                                  ? { ...t, competitionIds: [...t.competitionIds, dupId] }
                                  : t
                              ),
                            }));
                            setSelectedCompId(dupId);
                          }}
                          title="Duplicar competencia"
                          className="p-1 text-slate-400 hover:text-sky-500 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        {store.competitions.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              if (c.linkedModuleItemId) {
                                void softDeleteModuleItem(c.linkedModuleItemId);
                              }
                              updateStore((prev) => ({
                                ...prev,
                                competitions: prev.competitions.filter((x) => x.id !== c.id),
                                matches: prev.matches.filter((m) => m.competitionId !== c.id),
                              }));
                            }}
                            title="Eliminar competencia"
                            className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
        </>
      )}

      {/* MODAL: NUEVA COMPETENCIA AUTOMATIZADA POR TIPO, DISCIPLINA Y CATEGORÍAS */}
      {newCompOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateCompetition}
            className="w-full max-w-2xl p-5 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#121722] space-y-4 text-xs shadow-xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Trophy className="w-4 h-4 text-rose-500" />
                <span>Asistente Automatizado de Competencias</span>
              </h3>
              <button
                type="button"
                onClick={() => setNewCompOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* 1. Disciplina Deportiva (desde Disciplinas y Categorías) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    1. Disciplina Deportiva
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setNewCompOpen(false);
                      navigateTo('categorias');
                    }}
                    className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
                  >
                    Disciplinas y Categorías →
                  </button>
                </div>
                {availableDisciplines.length === 0 ? (
                  <div className="p-2.5 rounded-lg border border-dashed border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 space-y-1.5">
                    <p className="text-[11px]">
                      No hay disciplinas creadas en Disciplinas y Categorías.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setNewCompOpen(false);
                        navigateTo('categorias');
                      }}
                      className="px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-semibold cursor-pointer"
                    >
                      Crear Disciplinas
                    </button>
                  </div>
                ) : (
                  <>
                    <select
                      value={newCompForm.discipline}
                      onChange={(e) => applyDisciplineDefaultsToCompForm(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 font-medium"
                    >
                      {availableDisciplines.map((disc) => (
                        <option key={disc} value={disc}>
                          {disc}
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Mostrando únicamente disciplinas creadas en Disciplinas y Categorías.
                    </p>
                  </>
                )}
              </div>

              {/* 2. Tipo de Competición */}
              <div className="space-y-1.5">
                <span className="font-semibold text-slate-700 dark:text-slate-200 block">
                  2. Tipo de Competición
                </span>
                <select
                  value={newCompForm.format}
                  onChange={(e) =>
                    applyFormatDefaultsToCompForm(e.target.value as CompetitionFormat)
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 font-medium"
                >
                  {FORMATS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {COMPETITION_TYPE_PRESETS[newCompForm.format].description}
                </p>
              </div>
            </div>

            {/* 3. Categorías creadas en Disciplinas y Categorías */}
            <div className="space-y-2 p-3 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-slate-800 dark:text-slate-100">
                  3. Categorías de {newCompForm.discipline || 'la disciplina'} ({newCompForm.selectedCategories.length} selec.)
                </span>
                {getCategoriesForDiscipline(newCompForm.discipline).length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setNewCompForm((p) => ({
                        ...p,
                        selectedCategories: getCategoriesForDiscipline(newCompForm.discipline),
                      }))
                    }
                    className="text-[11px] font-semibold text-rose-500 cursor-pointer"
                  >
                    Seleccionar todas
                  </button>
                )}
              </div>

              {getCategoriesForDiscipline(newCompForm.discipline).length === 0 ? (
                <div className="p-2.5 rounded-lg border border-dashed border-slate-300 dark:border-white/15 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Esta disciplina aún no tiene categorías creadas en Disciplinas y Categorías.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setNewCompOpen(false);
                      navigateTo('categorias');
                    }}
                    className="px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-semibold cursor-pointer"
                  >
                    Crear Categoría →
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {getCategoriesForDiscipline(newCompForm.discipline).map((cat) => {
                    const active = newCompForm.selectedCategories.includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() =>
                          setNewCompForm((p) => ({
                            ...p,
                            selectedCategories: active
                              ? p.selectedCategories.filter((x) => x !== cat)
                              : [...p.selectedCategories, cat],
                          }))
                        }
                        className={`px-2.5 py-1 rounded-md text-[11px] font-medium border cursor-pointer transition-colors ${
                          active
                            ? 'bg-rose-600 hover:bg-rose-500 text-white border-rose-500'
                            : 'bg-white dark:bg-[#121722] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 4. Nombre, Temporada & Reglas Auto-calculadas */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <label className="sm:col-span-2 space-y-1">
                <span className="font-medium text-slate-600 dark:text-slate-300">
                  Nombre (opcional — si queda vacío se autogenera)
                </span>
                <input
                  type="text"
                  value={newCompForm.name}
                  onChange={(e) => setNewCompForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder={`${newCompForm.format} ${newCompForm.discipline}`}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-slate-600 dark:text-slate-300">Temporada</span>
                <input
                  type="text"
                  value={newCompForm.season}
                  onChange={(e) => setNewCompForm((p) => ({ ...p, season: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 font-mono"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-slate-600 dark:text-slate-300">
                  Límite Tarjetas
                </span>
                <input
                  type="number"
                  min={1}
                  max={15}
                  value={newCompForm.yellowLimit}
                  onChange={(e) =>
                    setNewCompForm((p) => ({ ...p, yellowLimit: Number(e.target.value) }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 font-mono"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-slate-600 dark:text-slate-300">Pts Victoria</span>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={newCompForm.pointsWin}
                  onChange={(e) =>
                    setNewCompForm((p) => ({ ...p, pointsWin: Number(e.target.value) }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 font-mono"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-slate-600 dark:text-slate-300">Pts Empate</span>
                <input
                  type="number"
                  min={0}
                  max={10}
                  value={newCompForm.pointsDraw}
                  onChange={(e) =>
                    setNewCompForm((p) => ({ ...p, pointsDraw: Number(e.target.value) }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 font-mono"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-slate-600 dark:text-slate-300">Pts Derrota</span>
                <input
                  type="number"
                  min={0}
                  max={5}
                  value={newCompForm.pointsLoss}
                  onChange={(e) =>
                    setNewCompForm((p) => ({ ...p, pointsLoss: Number(e.target.value) }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 font-mono"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-slate-600 dark:text-slate-300">Organiza</span>
                <input
                  type="text"
                  value={newCompForm.organizer}
                  onChange={(e) => setNewCompForm((p) => ({ ...p, organizer: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10"
                />
              </label>
            </div>

            {/* Automatizaciones */}
            <div className="space-y-1.5 pt-1 text-slate-600 dark:text-slate-300">
              {newCompForm.selectedCategories.length > 1 && (
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newCompForm.splitPerCategory}
                    onChange={(e) =>
                      setNewCompForm((p) => ({ ...p, splitPerCategory: e.target.checked }))
                    }
                    className="accent-rose-500"
                  />
                  <span>
                    Crear una competencia independiente por cada categoría elegida (
                    {newCompForm.selectedCategories.length} torneos)
                  </span>
                </label>
              )}
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newCompForm.autoSeedMatchingTeams}
                  onChange={(e) =>
                    setNewCompForm((p) => ({ ...p, autoSeedMatchingTeams: e.target.checked }))
                  }
                  className="accent-rose-500"
                />
                <span>
                  Auto-inscribir equipos compatibles ({newCompForm.discipline} + categoría) y equipos propios del club
                </span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newCompForm.autoGenerateFixture}
                  onChange={(e) =>
                    setNewCompForm((p) => ({ ...p, autoGenerateFixture: e.target.checked }))
                  }
                  className="accent-rose-500"
                />
                <span>Generar fixture automático inmediatamente si hay 2 o más equipos compatibles</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setNewCompOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-white/15 font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
              >
                Crear Competencia Automatizada
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: CREACIÓN AUTOMATIZADA DE EQUIPO Y ASIGNACIÓN DE COMPETICIONES */}
      {newTeamOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateTeam}
            className="w-full max-w-xl p-5 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#121722] space-y-4 text-xs shadow-xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Shield className="w-4 h-4 text-rose-500" />
                <span>Crear Equipo y Asignar a Competencias</span>
              </h3>
              <button
                type="button"
                onClick={() => setNewTeamOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="sm:col-span-2 space-y-1">
                <span className="font-medium text-slate-600 dark:text-slate-300">
                  Nombre del Equipo / Club
                </span>
                <input
                  type="text"
                  required
                  value={newTeamForm.name}
                  onChange={(e) =>
                    setNewTeamForm((p) => ({
                      ...p,
                      name: e.target.value,
                      shortCode: p.shortCode || makeShortCode(e.target.value),
                    }))
                  }
                  placeholder="Ej. Atlético San Martín"
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-slate-600 dark:text-slate-300">Sigla (3-4)</span>
                <input
                  type="text"
                  maxLength={4}
                  value={newTeamForm.shortCode}
                  onChange={(e) =>
                    setNewTeamForm((p) => ({ ...p, shortCode: e.target.value.toUpperCase() }))
                  }
                  placeholder="ASM"
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 font-mono uppercase"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-slate-600 dark:text-slate-300">Disciplina</span>
                <select
                  value={newTeamForm.discipline}
                  onChange={(e) => {
                    const nextDisc = e.target.value;
                    const discCats = getCategoriesForDiscipline(nextDisc);
                    const nextCat = discCats[0] || '';
                    const autoComps = store.competitions
                      .filter(
                        (c) =>
                          (c.discipline || '').toLowerCase() === nextDisc.toLowerCase() &&
                          (!nextCat || c.category === nextCat || c.categories?.includes(nextCat))
                      )
                      .map((c) => c.id);
                    setNewTeamForm((p) => ({
                      ...p,
                      discipline: nextDisc,
                      category: nextCat,
                      selectedCompIds: autoComps,
                    }));
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10"
                >
                  {availableDisciplines.length === 0 ? (
                    <option value="">Sin disciplinas creadas</option>
                  ) : (
                    availableDisciplines.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))
                  )}
                </select>
              </label>

              <label className="space-y-1">
                <span className="font-medium text-slate-600 dark:text-slate-300">Categoría</span>
                <select
                  value={newTeamForm.category}
                  onChange={(e) => {
                    const nextCat = e.target.value;
                    const autoComps = store.competitions
                      .filter(
                        (c) =>
                          (c.discipline || '').toLowerCase() ===
                            newTeamForm.discipline.toLowerCase() &&
                          (c.category === nextCat || c.categories?.includes(nextCat))
                      )
                      .map((c) => c.id);
                    setNewTeamForm((p) => ({
                      ...p,
                      category: nextCat,
                      selectedCompIds: autoComps.length > 0 ? autoComps : p.selectedCompIds,
                    }));
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10"
                >
                  {getCategoriesForDiscipline(newTeamForm.discipline).length === 0 ? (
                    <option value="">Sin categorías creadas</option>
                  ) : (
                    getCategoriesForDiscipline(newTeamForm.discipline).map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))
                  )}
                </select>
              </label>

              <label className="space-y-1">
                <span className="font-medium text-slate-600 dark:text-slate-300">Estadio / Sede</span>
                <input
                  type="text"
                  value={newTeamForm.stadium}
                  onChange={(e) => setNewTeamForm((p) => ({ ...p, stadium: e.target.value }))}
                  placeholder="Estadio Municipal"
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10"
                />
              </label>

              <label className="sm:col-span-2 space-y-1">
                <span className="font-medium text-slate-600 dark:text-slate-300">DT / Entrenador</span>
                <input
                  type="text"
                  value={newTeamForm.coach}
                  onChange={(e) => setNewTeamForm((p) => ({ ...p, coach: e.target.value }))}
                  placeholder="Nombre del DT"
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-slate-600 dark:text-slate-300">Zona (si aplica)</span>
                <select
                  value={newTeamForm.zone}
                  onChange={(e) =>
                    setNewTeamForm((p) => ({ ...p, zone: e.target.value as 'A' | 'B' }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10"
                >
                  <option value="A">Zona A</option>
                  <option value="B">Zona B</option>
                </select>
              </label>
            </div>

            {/* Color Picker */}
            <div className="space-y-1.5">
              <span className="font-medium text-slate-600 dark:text-slate-300">Color Identitario</span>
              <div className="flex flex-wrap items-center gap-2">
                {TEAM_COLOR_PALETTE.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setNewTeamForm((p) => ({ ...p, color: hex }))}
                    className={`w-6 h-6 rounded-md cursor-pointer border-2 ${
                      newTeamForm.color === hex
                        ? 'border-slate-900 dark:border-white scale-110'
                        : 'border-transparent'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>

            {/* Competition Assignment Checkboxes */}
            <div className="space-y-2 p-3 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-800 dark:text-slate-100">
                  Competencias donde se agrega este equipo:
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setNewTeamOpen(false);
                      navigateTo('categorias');
                    }}
                    className="text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    Disciplinas y Categorías →
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const matched = store.competitions
                        .filter(
                          (c) =>
                            (c.discipline || '').toLowerCase() ===
                            newTeamForm.discipline.toLowerCase()
                        )
                        .map((c) => c.id);
                      setNewTeamForm((p) => ({ ...p, selectedCompIds: matched }));
                    }}
                    className="text-[11px] font-semibold text-rose-500 cursor-pointer"
                  >
                    Auto-marcar {newTeamForm.discipline}
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {store.competitions.map((comp) => {
                  const checked = newTeamForm.selectedCompIds.includes(comp.id);
                  return (
                    <label
                      key={comp.id}
                      className="flex items-center gap-2 p-1.5 rounded hover:bg-white dark:hover:bg-white/5 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setNewTeamForm((p) => ({
                            ...p,
                            selectedCompIds: checked
                              ? p.selectedCompIds.filter((id) => id !== comp.id)
                              : [...p.selectedCompIds, comp.id],
                          }))
                        }
                        className="accent-rose-500"
                      />
                      <span className="truncate font-medium">
                        {comp.name} ({comp.discipline || availableDisciplines[0] || 'Disciplina'})
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <label className="space-y-1 block">
              <span className="font-medium text-slate-600 dark:text-slate-300">
                Jugadores iniciales (opcional, separados por coma)
              </span>
              <input
                type="text"
                value={newTeamForm.playersCsv}
                onChange={(e) => setNewTeamForm((p) => ({ ...p, playersCsv: e.target.value }))}
                placeholder="Ej. Juan Pérez, Matías López, Diego Sosa"
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10"
              />
            </label>

            <div className="space-y-1.5 text-slate-600 dark:text-slate-300">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newTeamForm.isOwnClub}
                  onChange={(e) => setNewTeamForm((p) => ({ ...p, isOwnClub: e.target.checked }))}
                  className="accent-rose-500"
                />
                <span>Es equipo propio de nuestra institución ({activeInstitution.name})</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newTeamForm.autoRegenerateFixture}
                  onChange={(e) =>
                    setNewTeamForm((p) => ({ ...p, autoRegenerateFixture: e.target.checked }))
                  }
                  className="accent-rose-500"
                />
                <span>Actualizar automáticamente los cruces pendientes del fixture con este equipo</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setNewTeamOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-white/15 font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
              >
                Crear y Agregar a Competencia(s)
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: AGREGAR PARTIDO MANUAL */}
      {newMatchOpen && activeComp && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleAddManualMatch}
            className="w-full max-w-md p-5 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#121722] space-y-3 text-xs shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Agregar Cruce a {activeComp.name}
              </h3>
              <button
                type="button"
                onClick={() => setNewMatchOpen(false)}
                className="p-1 text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span>Local</span>
                <select
                  value={newMatchForm.homeTeamId}
                  onChange={(e) =>
                    setNewMatchForm((p) => ({ ...p, homeTeamId: e.target.value }))
                  }
                  className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10"
                >
                  {enrolledTeams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span>Visitante</span>
                <select
                  value={newMatchForm.awayTeamId}
                  onChange={(e) =>
                    setNewMatchForm((p) => ({ ...p, awayTeamId: e.target.value }))
                  }
                  className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10"
                >
                  {enrolledTeams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span>Fecha N°</span>
                <input
                  type="number"
                  min={1}
                  value={newMatchForm.round}
                  onChange={(e) =>
                    setNewMatchForm((p) => ({ ...p, round: Number(e.target.value) }))
                  }
                  className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 font-mono"
                />
              </label>

              <label className="space-y-1">
                <span>Día</span>
                <input
                  type="date"
                  value={newMatchForm.dateStr}
                  onChange={(e) =>
                    setNewMatchForm((p) => ({ ...p, dateStr: e.target.value }))
                  }
                  className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 font-mono"
                />
              </label>

              <label className="space-y-1">
                <span>Hora</span>
                <input
                  type="time"
                  value={newMatchForm.timeStr}
                  onChange={(e) =>
                    setNewMatchForm((p) => ({ ...p, timeStr: e.target.value }))
                  }
                  className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 font-mono"
                />
              </label>

              <label className="space-y-1">
                <span>Árbitro</span>
                <input
                  type="text"
                  value={newMatchForm.referee}
                  onChange={(e) =>
                    setNewMatchForm((p) => ({ ...p, referee: e.target.value }))
                  }
                  placeholder="Opcional"
                  className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10"
                />
              </label>
            </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNewMatchOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 dark:border-white/15 font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
                >
                  Guardar Partido
                </button>
              </div>
            </form>
          </div>
        )}

        <Stage14CapabilityWorkbench
          defaultCategoryIds={['14.6']}
          showAuditMatrix={false}
          compactMode={true}
          title="Competencias Acuáticas, Series (Heats), Tiempos, PBs, Postas y Códigos DQ"
          subtitle="Armado piramidal de andariveles, planilla de jueces y cronometristas, mejores marcas personales y emisión de Heat Sheets PDF."
        />
        <Stage15CapabilityWorkbench
          defaultCategoryIds={['15.5']}
          showAuditMatrix={false}
          compactMode={true}
          title="Torneos Marciales, Divisiones de Peso, Pesaje Oficial, Esquinas y Actas de Combate"
          subtitle="Fichas de competidor por reglamento, control documental habilitante, báscula oficial, calentamiento en zona de llamada e informes post-torneo."
        />
      </div>
    );
  };
