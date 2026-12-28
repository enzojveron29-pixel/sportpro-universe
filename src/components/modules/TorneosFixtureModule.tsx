import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Award,
  Calendar,
  CheckCircle2,
  Copy,
  Download,
  FileSpreadsheet,
  Flag,
  GitBranch,
  Grid,
  List,
  MapPin,
  Plus,
  QrCode,
  RefreshCw,
  Save,
  Settings2,
  Share2,
  Shield,
  Shuffle,
  Sliders,
  Trash2,
  Trophy,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSportPro } from '../../context/SportProContext';
import { CrimsonSectionBanner, NeonKpiCard } from './shared/NeonArenaCard';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { useUnifiedCategoryRegistry } from '../../lib/unifiedCategorySync';
import { getDisciplinePreset, loadCompetenciasStore, makeShortCode } from '../../lib/competenciasUtils';
import {
  TORNEO_FORMATS,
  TORNEO_FORMAT_DESCRIPTIONS,
  TORNEO_STATUSES,
  TorneoBracketNode,
  TorneoMatchStatus,
  TorneoProFormat,
  TorneoProMatch,
  TorneoProRecord,
  TorneoProStatus,
  TorneoProStore,
  TorneoProTeam,
  TorneoTiebreaker,
  buildKnockoutBracket,
  computeProStandings,
  detectScheduleConflicts,
  executeSeededDraw,
  exportTournamentProCSV,
  exportTournamentProPDF,
  formatTournamentProWhatsApp,
  generateNextSwissRound,
  generateSmartFixture,
  loadTorneosProStore,
  makeDefaultColorForIndex,
  recalculateBracket,
  saveTorneosProStore,
  syncTournamentToCompetencias,
} from '../../lib/torneosFixtureUtils';

type TorneoTab = 'fixture' | 'bracket' | 'tabla_whatif' | 'equipos_sorteo' | 'canchas_agenda';

export const TorneosFixtureModule: React.FC = () => {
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

  const availableDisciplines = useMemo(
    () => disciplines.map((d) => d.name).filter(Boolean),
    [disciplines]
  );

  const getCategoriesForDiscipline = (disciplineName: string): string[] => {
    if (!disciplineName) return [];
    const norm = disciplineName.trim().toLowerCase();
    const discRecord = disciplines.find((d) => d.name.trim().toLowerCase() === norm);
    if (!discRecord) return [];
    return categories
      .filter((c) => c.disciplineId === discRecord.id && c.archiveStatus !== 'archived')
      .map((c) => c.name)
      .filter(Boolean);
  };

  const getCategoriesForFilter = (disciplineFilter: string): string[] => {
    if (disciplineFilter === 'todas') {
      return Array.from(
        new Set(
          categories
            .filter((c) => c.archiveStatus !== 'archived')
            .map((c) => c.name)
            .filter(Boolean)
        )
      );
    }
    return getCategoriesForDiscipline(disciplineFilter);
  };

  const [store, setStore] = useState<TorneoProStore>(() =>
    loadTorneosProStore(instId, activeInstitution.name, disciplines, categories)
  );
  const [selectedId, setSelectedId] = useState<string>(
    () =>
      loadTorneosProStore(instId, activeInstitution.name, disciplines, categories).tournaments[0]
        ?.id ?? ''
  );

  useEffect(() => {
    const loaded = loadTorneosProStore(instId, activeInstitution.name, disciplines, categories);
    setStore(loaded);
    setSelectedId((prev) =>
      loaded.tournaments.some((t) => t.id === prev) ? prev : loaded.tournaments[0]?.id ?? ''
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [instId, activeInstitution.name]);

  const updateStore = (updater: (prev: TorneoProStore) => TorneoProStore) => {
    setStore((prev) => {
      const next = updater(prev);
      saveTorneosProStore(instId, next);
      return next;
    });
  };

  const updateActiveTournament = (updater: (t: TorneoProRecord) => TorneoProRecord) => {
    if (!activeTournament) return;
    updateStore((prev) => ({
      ...prev,
      tournaments: prev.tournaments.map((t) =>
        t.id === activeTournament.id
          ? { ...updater(t), updatedAt: new Date().toISOString() }
          : t
      ),
    }));
  };

  // Filters & Tabs
  const [activeTab, setActiveTab] = useState<TorneoTab>('fixture');
  const [discFilter, setDiscFilter] = useState<string>('todas');
  const [catFilter, setCatFilter] = useState<string>('todas');
  const [formatFilter, setFormatFilter] = useState<string>('todos');
  const [statusFilter, setStatusFilter] = useState<'todos' | TorneoProStatus>('todos');

  // Fixture sub-views & filters
  const [fixtureViewMode, setFixtureViewMode] = useState<'list' | 'matrix'>('list');
  const [roundFilter, setRoundFilter] = useState<number | 'all'>('all');
  const [zoneFilter, setZoneFilter] = useState<'all' | 'A' | 'B' | 'C' | 'D'>('all');
  const [teamFilterId, setTeamFilterId] = useState<string>('all');

  // What-If Simulation state
  const [simEnabled, setSimEnabled] = useState(false);
  const [simOverrides, setSimOverrides] = useState<
    Record<string, { homeScore: string; awayScore: string }>
  >({});

  // Toast feedback
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Reconcile seeded tournament discipline/category names with registry updates
  useEffect(() => {
    if (disciplines.length === 0) return;
    const primaryDisc = disciplines[0];
    const discById = new Map(disciplines.map((d) => [d.id, d]));
    const primaryCats = categories
      .filter((c) => c.disciplineId === primaryDisc.id && c.archiveStatus !== 'archived')
      .map((c) => c.name)
      .filter(Boolean);
    const mainCat = primaryCats[0];
    const hasExactFutbol = disciplines.some((d) => d.name.trim().toLowerCase() === 'fútbol');

    setStore((prev) => {
      let changed = false;
      const nextTournaments = prev.tournaments.map((t) => {
        if (t.sportId && discById.has(t.sportId)) {
          const matched = discById.get(t.sportId)!;
          if (matched.name !== t.discipline) {
            changed = true;
            return { ...t, discipline: matched.name };
          }
        }
        if (
          !hasExactFutbol &&
          mainCat &&
          t.id === `tpro_${instId}_apertura` &&
          t.discipline.trim().toLowerCase() === 'fútbol'
        ) {
          changed = true;
          return {
            ...t,
            discipline: primaryDisc.name,
            sportId: primaryDisc.id,
            category: mainCat,
            name: `Torneo Apertura ${primaryDisc.name} · ${mainCat}`,
          };
        }
        return t;
      });
      if (!changed) return prev;
      const next = { ...prev, tournaments: nextTournaments };
      saveTorneosProStore(instId, next);
      return next;
    });
  }, [instId, disciplines, categories]);

  // Reset stale header filters if removed in Disciplinas y Categorías
  useEffect(() => {
    if (
      discFilter !== 'todas' &&
      !availableDisciplines.some((d) => d.toLowerCase() === discFilter.toLowerCase())
    ) {
      setDiscFilter('todas');
      setCatFilter('todas');
    } else if (catFilter !== 'todas') {
      const validCats = getCategoriesForFilter(discFilter);
      if (!validCats.some((c) => c.toLowerCase() === catFilter.toLowerCase())) {
        setCatFilter('todas');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [availableDisciplines, categories, discFilter, catFilter]);

  const visibleTournaments = useMemo(() => {
    return store.tournaments.filter((t) => {
      if (discFilter !== 'todas' && t.discipline.toLowerCase() !== discFilter.toLowerCase()) {
        return false;
      }
      if (catFilter !== 'todas' && t.category.toLowerCase() !== catFilter.toLowerCase()) {
        return false;
      }
      if (formatFilter !== 'todos' && t.format !== formatFilter) return false;
      if (statusFilter !== 'todos' && t.status !== statusFilter) return false;
      return true;
    });
  }, [store.tournaments, discFilter, catFilter, formatFilter, statusFilter]);

  const activeTournament = useMemo(
    () =>
      visibleTournaments.find((t) => t.id === selectedId) || visibleTournaments[0] || null,
    [visibleTournaments, selectedId]
  );

  // External club registries
  const clubReferees = useMemo(
    () =>
      moduleItems
        .filter((i) => !i.deleted && i.institutionId === instId && i.moduleId === 'arbitraje')
        .map((i) => i.title),
    [moduleItems, instId]
  );

  const scoutingRivals = useMemo(
    () =>
      moduleItems.filter(
        (i) => !i.deleted && i.institutionId === instId && i.moduleId === 'scouting_rivales'
      ),
    [moduleItems, instId]
  );

  const clubCompetencias = useMemo(
    () => loadCompetenciasStore(instId, activeInstitution.name, disciplines, categories),
    [instId, activeInstitution.name, disciplines, categories]
  );

  const teamMap = useMemo(() => {
    if (!activeTournament) return new Map<string, TorneoProTeam>();
    return new Map(activeTournament.teams.map((t) => [t.id, t]));
  }, [activeTournament]);

  const disciplinePreset = useMemo(
    () => getDisciplinePreset(activeTournament?.discipline),
    [activeTournament?.discipline]
  );

  const standings = useMemo(() => {
    if (!activeTournament) return [];
    return computeProStandings(
      activeTournament,
      zoneFilter,
      simEnabled ? simOverrides : undefined
    );
  }, [activeTournament, zoneFilter, simEnabled, simOverrides]);

  const baseStandings = useMemo(() => {
    if (!activeTournament) return [];
    return computeProStandings(activeTournament, zoneFilter);
  }, [activeTournament, zoneFilter]);

  const conflicts = useMemo(() => {
    if (!activeTournament) return [];
    return detectScheduleConflicts(activeTournament.matches, activeTournament.teams);
  }, [activeTournament]);

  const availableRounds = useMemo(() => {
    if (!activeTournament) return [];
    return Array.from(new Set(activeTournament.matches.map((m) => m.round))).sort((a, b) => a - b);
  }, [activeTournament]);

  const filteredMatches = useMemo(() => {
    if (!activeTournament) return [];
    return activeTournament.matches
      .filter((m) => {
        if (roundFilter !== 'all' && m.round !== roundFilter) return false;
        if (zoneFilter !== 'all' && m.zone && m.zone !== zoneFilter) return false;
        if (
          teamFilterId !== 'all' &&
          m.homeTeamId !== teamFilterId &&
          m.awayTeamId !== teamFilterId
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.round - b.round || a.dateStr.localeCompare(b.dateStr) || a.timeStr.localeCompare(b.timeStr));
  }, [activeTournament, roundFilter, zoneFilter, teamFilterId]);

  const kpis = useMemo(() => {
    if (!activeTournament) {
      return {
        leader: null,
        champion: null,
        played: 0,
        total: 0,
        pct: 0,
        totalGoals: 0,
        conflictsCount: 0,
      };
    }
    const played = activeTournament.matches.filter(
      (m) => m.homeScore !== '' && m.awayScore !== ''
    );
    const totalGoals = played.reduce(
      (acc, m) => acc + (Number(m.homeScore) || 0) + (Number(m.awayScore) || 0),
      0
    );
    const finalNode = activeTournament.bracket.find((b) => b.stage === 'Final');
    const champion = finalNode?.winnerTeamId ? teamMap.get(finalNode.winnerTeamId) || null : null;
    const total = activeTournament.matches.length;
    return {
      leader: standings[0] || null,
      champion,
      played: played.length,
      total,
      pct: total > 0 ? Math.round((played.length / total) * 100) : 0,
      totalGoals,
      conflictsCount: conflicts.length,
    };
  }, [activeTournament, standings, conflicts.length, teamMap]);

  // --- Modals State ---
  const [newTorneoOpen, setNewTorneoOpen] = useState(false);
  const [newTorneoForm, setNewTorneoForm] = useState({
    name: '',
    discipline: availableDisciplines[0] || '',
    category: '',
    season: '2026',
    format: 'Liga Todos contra Todos' as TorneoProFormat,
    zoneCount: 2 as 2 | 4,
    qualifyPerZone: 2,
    startDate: new Date().toISOString().slice(0, 10),
    daysBetweenRounds: 7,
    venuesCsv: '',
    slotsCsv: '15:00, 17:00, 19:00',
    teamsCsv: activeInstitution.name ? `${activeInstitution.name}, ` : '',
    autoGenerate: true,
    syncToCompetencias: true,
  });

  const openCreateTorneoModal = () => {
    const preferredDisc =
      discFilter !== 'todas'
        ? availableDisciplines.find((d) => d.toLowerCase() === discFilter.toLowerCase()) ||
          availableDisciplines[0] ||
          ''
        : activeTournament?.discipline &&
          availableDisciplines.some(
            (d) => d.toLowerCase() === activeTournament.discipline.toLowerCase()
          )
        ? activeTournament.discipline
        : availableDisciplines[0] || '';
    const discCats = getCategoriesForDiscipline(preferredDisc);
    const preferredCat =
      catFilter !== 'todas' && discCats.includes(catFilter)
        ? catFilter
        : discCats[0] || '';

    setNewTorneoForm((p) => ({
      ...p,
      name: '',
      discipline: preferredDisc,
      category: preferredCat,
      format: formatFilter !== 'todos' ? (formatFilter as TorneoProFormat) : p.format,
    }));
    setNewTorneoOpen(true);
  };

  // Quick Add Team inside Tab 4
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamZone, setNewTeamZone] = useState<'A' | 'B' | 'C' | 'D'>('A');
  const [newTeamSeeded, setNewTeamSeeded] = useState(false);
  const [bulkTeamsCsv, setBulkTeamsCsv] = useState('');

  // Quick Manual Match Modal
  const [manualMatchOpen, setManualMatchOpen] = useState(false);
  const [manualMatchForm, setManualMatchForm] = useState({
    round: 1,
    homeTeamId: '',
    awayTeamId: '',
    dateStr: new Date().toISOString().slice(0, 10),
    timeStr: '17:00',
    venue: 'Estadio Central',
    referee: '',
  });

  // --- Handlers ---
  const handleCreateTournament = (e: React.FormEvent) => {
    e.preventDefault();
    const disc = newTorneoForm.discipline || availableDisciplines[0] || '';
    if (!disc) {
      showToast('Primero crea una disciplina en Disciplinas y Categorías.');
      return;
    }
    const discCats = getCategoriesForDiscipline(disc);
    const cat = newTorneoForm.category || discCats[0] || 'General';
    const sportObj = disciplines.find((d) => d.name.toLowerCase() === disc.toLowerCase());
    const preset = getDisciplinePreset(disc);

    const parsedNames = newTorneoForm.teamsCsv
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const zones: Array<'A' | 'B' | 'C' | 'D'> =
      newTorneoForm.zoneCount === 4 ? ['A', 'B', 'C', 'D'] : ['A', 'B'];
    const teams: TorneoProTeam[] = parsedNames.map((name, idx) => ({
      id: `tpt_${Date.now()}_${idx}`,
      name,
      shortCode: makeShortCode(name),
      color: makeDefaultColorForIndex(idx),
      zone: zones[idx % zones.length],
      isSeeded: idx < newTorneoForm.zoneCount,
      seedRank: idx < newTorneoForm.zoneCount ? idx + 1 : undefined,
      stadium: idx === 0 ? 'Estadio Central' : `Sede ${name}`,
      isOwnClub: name.toLowerCase().includes(activeInstitution.name.toLowerCase()),
    }));

    const venues = newTorneoForm.venuesCsv
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const timeSlots = newTorneoForm.slotsCsv
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const title =
      newTorneoForm.name.trim() ||
      `${newTorneoForm.format} ${disc} · ${cat} ${newTorneoForm.season}`;

    let created: TorneoProRecord = {
      id: `tpro_${instId}_${Date.now()}`,
      institutionId: instId,
      name: title,
      discipline: disc,
      sportId: sportObj?.id,
      category: cat,
      season: newTorneoForm.season.trim() || '2026',
      format: newTorneoForm.format,
      status: newTorneoForm.autoGenerate ? 'En Curso' : 'Borrador',
      zoneCount: newTorneoForm.zoneCount,
      qualifyPerZone: Math.max(1, Number(newTorneoForm.qualifyPerZone) || 2),
      bracketTwoLegged: false,
      includeThirdPlace: true,
      tiebreaker: 'dg_gf',
      pointsWin: preset.defaultPointsWin,
      pointsDraw: preset.defaultPointsDraw,
      pointsLoss: preset.defaultPointsLoss,
      startDate: newTorneoForm.startDate,
      daysBetweenRounds: Math.max(1, Number(newTorneoForm.daysBetweenRounds) || 7),
      timeSlots: timeSlots.length > 0 ? timeSlots : ['15:00', '17:00'],
      venues: venues.length > 0 ? venues : ['Estadio Central'],
      teams,
      matches: [],
      bracket: [],
      updatedAt: new Date().toISOString(),
    };

    if (newTorneoForm.autoGenerate && teams.length >= 2) {
      if (created.format === 'Copa Eliminatoria') {
        created.bracket = buildKnockoutBracket(created);
      } else {
        created.matches = generateSmartFixture(created, clubReferees);
        if (created.format === 'Zonas + Playoffs') {
          created.bracket = buildKnockoutBracket(
            created,
            teams.slice(0, created.zoneCount * created.qualifyPerZone).map((t) => t.id)
          );
        }
      }
    }

    if (newTorneoForm.syncToCompetencias) {
      const synced = syncTournamentToCompetencias(instId, activeInstitution.name, created);
      created = { ...created, linkedCompetitionId: synced.competitionId };
    }

    updateStore((prev) => ({ ...prev, tournaments: [created, ...prev.tournaments] }));
    setDiscFilter('todas');
    setCatFilter('todas');
    setFormatFilter('todos');
    setStatusFilter('todos');
    setSelectedId(created.id);
    setRoundFilter('all');
    setZoneFilter('all');
    setTeamFilterId('all');
    setSimEnabled(false);
    setSimOverrides({});
    setNewTorneoOpen(false);
    showToast(
      `Torneo "${created.name}" creado con ${teams.length} equipos y ${created.matches.length} cruces.`
    );
  };

  const handleRegenerateFixture = () => {
    if (!activeTournament) return;
    if (activeTournament.teams.length < 2) {
      showToast('Agrega al menos 2 equipos antes de generar el fixture.');
      return;
    }
    if (activeTournament.format === 'Copa Eliminatoria') {
      const nextBracket = buildKnockoutBracket(activeTournament);
      updateActiveTournament((t) => ({ ...t, bracket: nextBracket, status: 'Playoffs' }));
      setActiveTab('bracket');
      showToast('Llave eliminatoria generada con cabezas de serie.');
      return;
    }

    const generated = generateSmartFixture(activeTournament, clubReferees);
    updateActiveTournament((t) => ({
      ...t,
      matches: generated,
      status: t.status === 'Borrador' ? 'En Curso' : t.status,
    }));
    setRoundFilter('all');
    setSimOverrides({});
    showToast(`Fixture generado automáticamente (${generated.length} cruces).`);
  };

  const handleAddSwissRound = () => {
    if (!activeTournament) return;
    const nextMatches = generateNextSwissRound(activeTournament, clubReferees);
    if (nextMatches.length === 0) {
      showToast('No hay suficientes equipos para generar una nueva ronda suiza.');
      return;
    }
    updateActiveTournament((t) => ({
      ...t,
      matches: [...t.matches, ...nextMatches],
    }));
    showToast(`Ronda Suiza agregada (${nextMatches.length} cruces por puntaje actual).`);
  };

  const handleAutoAssignSchedule = () => {
    if (!activeTournament || activeTournament.matches.length === 0) return;
    const venues = activeTournament.venues.length > 0 ? activeTournament.venues : ['Estadio Central'];
    const slots = activeTournament.timeSlots.length > 0 ? activeTournament.timeSlots : ['15:00', '17:00'];
    const refs = clubReferees.length > 0 ? clubReferees : ['F. Beligoy', 'N. Lamolina', 'D. Herrera'];

    const roundCounter = new Map<number, number>();
    const updatedMatches = activeTournament.matches.map((m) => {
      const idxInRound = roundCounter.get(m.round) || 0;
      roundCounter.set(m.round, idxInRound + 1);
      const dateStr =
        activeTournament.format === 'Torneo Relámpago'
          ? activeTournament.startDate
          : new Date(
              new Date(`${activeTournament.startDate}T12:00:00`).getTime() +
                (m.round - 1) * activeTournament.daysBetweenRounds * 86400000
            )
              .toISOString()
              .slice(0, 10);
      const venue = venues[idxInRound % venues.length];
      const slot = slots[Math.floor(idxInRound / venues.length) % slots.length];
      return {
        ...m,
        dateStr,
        timeStr: slot,
        venue,
        referee: refs[idxInRound % refs.length],
      };
    });

    updateActiveTournament((t) => ({ ...t, matches: updatedMatches }));
    showToast('Canchas, horarios, fechas y árbitros reasignados sin superposiciones.');
  };

  const handleUpdateMatchField = <K extends keyof TorneoProMatch>(
    matchId: string,
    field: K,
    value: TorneoProMatch[K]
  ) => {
    updateActiveTournament((t) => ({
      ...t,
      matches: t.matches.map((m) => {
        if (m.id !== matchId) return m;
        const next = { ...m, [field]: value };
        if (
          (field === 'homeScore' || field === 'awayScore') &&
          next.homeScore !== '' &&
          next.awayScore !== '' &&
          next.status === 'Programado'
        ) {
          next.status = 'Finalizado';
        }
        return next;
      }),
    }));
  };

  const handleSwapMatchSides = (matchId: string) => {
    updateActiveTournament((t) => ({
      ...t,
      matches: t.matches.map((m) =>
        m.id === matchId
          ? {
              ...m,
              homeTeamId: m.awayTeamId,
              awayTeamId: m.homeTeamId,
              homeScore: m.awayScore,
              awayScore: m.homeScore,
              venue: teamMap.get(m.awayTeamId || '')?.stadium || m.venue,
            }
          : m
      ),
    }));
  };

  const handleDeleteMatch = (matchId: string) => {
    updateActiveTournament((t) => ({
      ...t,
      matches: t.matches.filter((m) => m.id !== matchId),
    }));
  };

  const handleAddManualMatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTournament || !manualMatchForm.homeTeamId || !manualMatchForm.awayTeamId) return;
    if (manualMatchForm.homeTeamId === manualMatchForm.awayTeamId) {
      showToast('Local y Visitante deben ser equipos distintos.');
      return;
    }
    const created: TorneoProMatch = {
      id: `tfx_man_${Date.now()}`,
      round: Math.max(1, Number(manualMatchForm.round) || 1),
      roundLabel: `Fecha ${Math.max(1, Number(manualMatchForm.round) || 1)}`,
      phase: activeTournament.format === 'Zonas + Playoffs' ? 'Grupos' : 'Liga',
      homeTeamId: manualMatchForm.homeTeamId,
      awayTeamId: manualMatchForm.awayTeamId,
      homeScore: '',
      awayScore: '',
      dateStr: manualMatchForm.dateStr,
      timeStr: manualMatchForm.timeStr,
      venue: manualMatchForm.venue.trim() || 'Estadio Central',
      referee: manualMatchForm.referee.trim() || 'Por designar',
      status: 'Programado',
    };
    updateActiveTournament((t) => ({ ...t, matches: [...t.matches, created] }));
    setManualMatchOpen(false);
    showToast('Cruce manual agregado al fixture.');
  };

  const handleSeedBracketFromStandings = () => {
    if (!activeTournament) return;
    let orderedIds: string[] = [];

    if (activeTournament.format === 'Zonas + Playoffs') {
      const zones: Array<'A' | 'B' | 'C' | 'D'> =
        activeTournament.zoneCount === 4 ? ['A', 'B', 'C', 'D'] : ['A', 'B'];
      const perZone = zones.map((z) =>
        computeProStandings(activeTournament, z).slice(0, activeTournament.qualifyPerZone)
      );
      if (zones.length === 2 && perZone[0].length >= 2 && perZone[1].length >= 2) {
        // Cross seeding: 1A vs 2B, 1B vs 2A
        orderedIds = [
          perZone[0][0].teamId,
          perZone[1][0].teamId,
          perZone[0][1].teamId,
          perZone[1][1].teamId,
        ];
      } else {
        orderedIds = perZone.flat().map((r) => r.teamId);
      }
    } else {
      orderedIds = standings.slice(0, Math.min(16, standings.length)).map((r) => r.teamId);
    }

    if (orderedIds.length < 2) {
      showToast('Se necesitan al menos 2 equipos para armar la llave.');
      return;
    }

    const nextBracket = buildKnockoutBracket(activeTournament, orderedIds);
    updateActiveTournament((t) => ({ ...t, bracket: nextBracket, status: 'Playoffs' }));
    showToast(`Llave sembrada desde posiciones (${orderedIds.length} clasificados).`);
  };

  const handleRandomBracketDraw = () => {
    if (!activeTournament || activeTournament.teams.length < 2) return;
    const shuffled = [...activeTournament.teams].sort(() => Math.random() - 0.5);
    const nextBracket = buildKnockoutBracket(
      activeTournament,
      shuffled.map((t) => t.id)
    );
    updateActiveTournament((t) => ({ ...t, bracket: nextBracket, status: 'Playoffs' }));
    showToast('Llave eliminatoria sorteada aleatoriamente.');
  };

  const handleUpdateBracketNode = (
    nodeId: string,
    patch: Partial<TorneoBracketNode>
  ) => {
    if (!activeTournament) return;
    updateActiveTournament((t) => {
      const updated = t.bracket.map((n) => (n.id === nodeId ? { ...n, ...patch } : n));
      return {
        ...t,
        bracket: recalculateBracket(updated, t.bracketTwoLegged),
      };
    });
  };

  const handleRunSeededDraw = () => {
    if (!activeTournament || activeTournament.teams.length < 2) return;
    const result = executeSeededDraw(activeTournament.teams, activeTournament.zoneCount);
    const nextRecord: TorneoProRecord = {
      ...activeTournament,
      teams: result.teams,
      lastDrawSummary: result.summary,
      status: activeTournament.status === 'Borrador' ? 'Sorteo' : activeTournament.status,
    };
    const nextMatches =
      activeTournament.format === 'Copa Eliminatoria'
        ? activeTournament.matches
        : generateSmartFixture(nextRecord, clubReferees);
    updateActiveTournament(() => ({
      ...nextRecord,
      matches: nextMatches,
    }));
    showToast(result.summary);
  };

  const handleAddTeam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTournament || !newTeamName.trim()) return;
    const clean = newTeamName.trim();
    const team: TorneoProTeam = {
      id: `tpt_${Date.now()}`,
      name: clean,
      shortCode: makeShortCode(clean),
      color: makeDefaultColorForIndex(activeTournament.teams.length),
      zone: newTeamZone,
      isSeeded: newTeamSeeded,
      stadium: `Sede ${clean}`,
    };
    updateActiveTournament((t) => ({ ...t, teams: [...t.teams, team] }));
    setNewTeamName('');
    setNewTeamSeeded(false);
    showToast(`Equipo "${clean}" agregado al torneo.`);
  };

  const handleBulkAddTeams = () => {
    if (!activeTournament || !bulkTeamsCsv.trim()) return;
    const names = bulkTeamsCsv
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (names.length === 0) return;
    const existing = new Set(activeTournament.teams.map((t) => t.name.toLowerCase()));
    const zones: Array<'A' | 'B' | 'C' | 'D'> =
      activeTournament.zoneCount === 4 ? ['A', 'B', 'C', 'D'] : ['A', 'B'];
    const additions: TorneoProTeam[] = [];
    names.forEach((n, idx) => {
      if (!existing.has(n.toLowerCase())) {
        additions.push({
          id: `tpt_bulk_${Date.now()}_${idx}`,
          name: n,
          shortCode: makeShortCode(n),
          color: makeDefaultColorForIndex(activeTournament.teams.length + additions.length),
          zone: zones[(activeTournament.teams.length + additions.length) % zones.length],
          isSeeded: false,
          stadium: `Sede ${n}`,
        });
      }
    });
    if (additions.length === 0) {
      showToast('Todos los equipos ingresados ya forman parte del torneo.');
      return;
    }
    updateActiveTournament((t) => ({ ...t, teams: [...t.teams, ...additions] }));
    setBulkTeamsCsv('');
    showToast(`Agregados ${additions.length} equipo(s) al torneo.`);
  };

  const handleImportScouting = () => {
    if (!activeTournament) return;
    if (scoutingRivals.length === 0) {
      showToast('No hay rivales cargados en Scouting de Rivales.');
      return;
    }
    const existing = new Set(activeTournament.teams.map((t) => t.name.toLowerCase()));
    const zones: Array<'A' | 'B' | 'C' | 'D'> =
      activeTournament.zoneCount === 4 ? ['A', 'B', 'C', 'D'] : ['A', 'B'];
    const additions: TorneoProTeam[] = [];
    scoutingRivals.forEach((rv, idx) => {
      const clean = rv.title.replace(/\s*\([^)]*\)\s*$/, '').trim();
      if (clean && !existing.has(clean.toLowerCase())) {
        additions.push({
          id: `tpt_rv_${Date.now()}_${idx}`,
          name: clean,
          shortCode: makeShortCode(clean),
          color: makeDefaultColorForIndex(activeTournament.teams.length + additions.length),
          zone: zones[(activeTournament.teams.length + additions.length) % zones.length],
          isSeeded: false,
          stadium: `Sede ${clean}`,
        });
      }
    });
    if (additions.length === 0) {
      showToast('Los rivales de Scouting ya están inscriptos.');
      return;
    }
    updateActiveTournament((t) => ({ ...t, teams: [...t.teams, ...additions] }));
    showToast(`${additions.length} rival(es) importados desde Scouting.`);
  };

  const handleImportFromCompetencia = (compId: string) => {
    const comp = clubCompetencias.competitions.find((c) => c.id === compId);
    if (!comp) return;
    const compTeams = clubCompetencias.teams.filter((t) => t.competitionIds.includes(comp.id));
    const compMatches = clubCompetencias.matches.filter((m) => m.competitionId === comp.id);

    const mappedTeams: TorneoProTeam[] = compTeams.map((t, idx) => ({
      id: t.id,
      name: t.name,
      shortCode: t.shortCode,
      color: t.color,
      zone: t.zoneByComp?.[comp.id] || (idx % 2 === 0 ? 'A' : 'B'),
      isSeeded: idx < 2,
      stadium: t.stadium,
      coach: t.coach,
      isOwnClub: t.isOwnClub,
    }));

    const mappedMatches: TorneoProMatch[] = compMatches.map((m) => ({
      id: m.id,
      round: m.round,
      roundLabel: m.roundLabel || `Fecha ${m.round}`,
      phase: comp.format === 'Zonas + Playoffs' ? 'Grupos' : 'Liga',
      zone: m.zone === 'B' ? 'B' : m.zone === 'A' ? 'A' : undefined,
      homeTeamId: m.homeTeamId,
      awayTeamId: m.awayTeamId,
      homeScore: m.homeScore === null ? '' : String(m.homeScore),
      awayScore: m.awayScore === null ? '' : String(m.awayScore),
      dateStr: m.dateStr,
      timeStr: m.timeStr,
      venue: m.stadium,
      referee: m.referee,
      status: m.status,
    }));

    const imported: TorneoProRecord = {
      id: `tpro_imp_${comp.id}_${Date.now()}`,
      institutionId: instId,
      name: `${comp.name} (Fixture PRO)`,
      discipline: comp.discipline,
      sportId: comp.sportId,
      category: comp.category,
      season: comp.season,
      format:
        comp.format === 'Ida y Vuelta'
          ? 'Liga Ida y Vuelta'
          : comp.format === 'Ranking / Circuito por Puntos'
          ? 'Sistema Suizo'
          : comp.format,
      status: comp.status === 'Inscripción' ? 'Sorteo' : comp.status === 'Finalizada' ? 'Finalizado' : comp.status,
      zoneCount: 2,
      qualifyPerZone: Math.max(1, Math.floor(comp.rules.qualifySpots / 2) || 2),
      bracketTwoLegged: false,
      includeThirdPlace: true,
      tiebreaker: 'dg_gf',
      pointsWin: comp.rules.pointsWin,
      pointsDraw: comp.rules.pointsDraw,
      pointsLoss: comp.rules.pointsLoss,
      startDate: mappedMatches[0]?.dateStr || new Date().toISOString().slice(0, 10),
      daysBetweenRounds: 7,
      timeSlots: ['15:00', '17:00', '19:00'],
      venues: Array.from(new Set(mappedMatches.map((m) => m.venue).filter(Boolean))),
      teams: mappedTeams,
      matches: mappedMatches,
      bracket:
        comp.knockoutTies.length > 0
          ? recalculateBracket(
              comp.knockoutTies.map((k) => ({
                id: k.id,
                stage: k.stage,
                slotIndex: k.slotIndex,
                homeTeamId: k.homeTeamId,
                awayTeamId: k.awayTeamId,
                homeScore: k.homeScore === null ? '' : String(k.homeScore),
                awayScore: k.awayScore === null ? '' : String(k.awayScore),
                dateStr: new Date().toISOString().slice(0, 10),
                timeStr: '18:00',
                venue: 'Estadio Central',
                winnerTeamId: k.winnerTeamId ?? null,
                loserTeamId: null,
              }))
            )
          : buildKnockoutBracket({
              id: comp.id,
              institutionId: instId,
              name: comp.name,
              discipline: comp.discipline,
              category: comp.category,
              season: comp.season,
              format: 'Copa Eliminatoria',
              status: 'En Curso',
              zoneCount: 2,
              qualifyPerZone: 2,
              bracketTwoLegged: false,
              includeThirdPlace: true,
              tiebreaker: 'dg_gf',
              pointsWin: comp.rules.pointsWin,
              pointsDraw: comp.rules.pointsDraw,
              pointsLoss: comp.rules.pointsLoss,
              startDate: new Date().toISOString().slice(0, 10),
              daysBetweenRounds: 7,
              timeSlots: ['17:00'],
              venues: ['Estadio Central'],
              teams: mappedTeams,
              matches: [],
              bracket: [],
              updatedAt: new Date().toISOString(),
            }),
      linkedCompetitionId: comp.id,
      updatedAt: new Date().toISOString(),
    };

    updateStore((prev) => ({ ...prev, tournaments: [imported, ...prev.tournaments] }));
    setSelectedId(imported.id);
    showToast(`Importado "${comp.name}" con ${mappedTeams.length} equipos y ${mappedMatches.length} partidos.`);
  };

  const handlePublishToCompetencias = () => {
    if (!activeTournament) return;
    const res = syncTournamentToCompetencias(instId, activeInstitution.name, activeTournament);
    updateActiveTournament((t) => ({ ...t, linkedCompetitionId: res.competitionId }));
    showToast(
      `Sincronizado con Competencias (${res.teamCount} equipos · ${res.matchCount} cruces).`
    );
  };

  const handleSaveToFirestore = async () => {
    if (!activeTournament) return;
    const payload = {
      moduleId: 'torneos_fixture',
      areaId: 'area_competicion',
      title: `${activeTournament.name} (${activeTournament.format})`,
      subtitle: `${activeTournament.discipline} · ${activeTournament.category} · Líder: ${
        kpis.leader ? `${kpis.leader.name} (${kpis.leader.pts} pts)` : 'Sin tabla'
      }`,
      category: activeTournament.discipline,
      status: activeTournament.status,
      metricValue: `${kpis.played}/${kpis.total} cruces`,
    };
    if (activeTournament.linkedModuleItemId) {
      await updateModuleItem(activeTournament.linkedModuleItemId, payload);
    } else {
      const createdId = await createModuleItem(payload);
      if (createdId) {
        updateActiveTournament((t) => ({ ...t, linkedModuleItemId: createdId }));
      }
    }
    await logAudit('Guardar Torneo PRO', 'torneos_fixture', activeTournament.name);
    showToast('Torneo & Fixture guardado en la nube institucional.');
  };

  const handleApplySimulation = () => {
    if (!activeTournament || Object.keys(simOverrides).length === 0) return;
    updateActiveTournament((t) => ({
      ...t,
      matches: t.matches.map((m) => {
        const sim = simOverrides[m.id];
        if (!sim || sim.homeScore === '' || sim.awayScore === '') return m;
        return {
          ...m,
          homeScore: sim.homeScore,
          awayScore: sim.awayScore,
          status: 'Finalizado',
        };
      }),
    }));
    setSimOverrides({});
    setSimEnabled(false);
    showToast('Marcadores simulados aplicados al fixture oficial.');
  };

  const handleCopyWhatsApp = async () => {
    if (!activeTournament) return;
    try {
      await navigator.clipboard.writeText(formatTournamentProWhatsApp(activeTournament, standings));
      showToast('Programación y tabla copiada para WhatsApp.');
    } catch {
      showToast('No se pudo copiar al portapapeles.');
    }
  };

  const handleOpenSmartQR = () => {
    if (!activeTournament) return;
    openSmartQR({
      code: `FXPRO-${activeTournament.id.slice(-6).toUpperCase()}`,
      type: 'public_card',
      institutionId: instId,
      targetId: activeTournament.id,
      title: activeTournament.name,
      subtitle: `${activeTournament.discipline} · ${activeTournament.category} · ${activeTournament.format}`,
      metadata: {
        Lider: kpis.leader ? `${kpis.leader.name} (${kpis.leader.pts} pts)` : 'Por definir',
        Equipos: `${activeTournament.teams.length}`,
        Avance: `${kpis.played}/${kpis.total} partidos`,
        Sedes: activeTournament.venues.join(', '),
      },
    });
  };

  // Matches grouped by venue for Tab 5
  const matchesByVenue = useMemo(() => {
    if (!activeTournament) return [];
    const map = new Map<string, TorneoProMatch[]>();
    activeTournament.matches.forEach((m) => {
      const key = m.venue || 'Sin sede asignada';
      map.set(key, [...(map.get(key) || []), m]);
    });
    return Array.from(map.entries()).map(([venue, list]) => ({
      venue,
      matches: list.sort(
        (a, b) => a.dateStr.localeCompare(b.dateStr) || a.timeStr.localeCompare(b.timeStr)
      ),
    }));
  }, [activeTournament]);

  const bracketStages = useMemo(() => {
    if (!activeTournament) return [];
    const order: Array<TorneoBracketNode['stage']> = [
      'Octavos',
      'Cuartos',
      'Semifinal',
      'Final',
      'Tercer Puesto',
    ];
    return order
      .map((stage) => ({
        stage,
        nodes: activeTournament.bracket
          .filter((n) => n.stage === stage)
          .sort((a, b) => a.slotIndex - b.slotIndex),
      }))
      .filter((g) => g.nodes.length > 0);
  }, [activeTournament]);

  return (
    <div className="space-y-4">
      <CrimsonSectionBanner
        title={activeTournament ? activeTournament.name : 'Torneos & Fixture PRO'}
        subtitle={
          activeTournament
            ? `${activeTournament.discipline} · ${activeTournament.category} · ${activeTournament.format} · ${activeTournament.teams.length} equipos`
            : 'Generador de fixtures, llaves eliminatorias con propagación automática y simulador What-If'
        }
        icon={<GitBranch className="w-5 h-5" />}
        helpId="torneos_fixture"
        rightSlot={
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={openCreateTorneoModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-rose-700 text-xs font-bold hover:bg-rose-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nuevo Torneo PRO</span>
            </button>
            <HelpInfoButton helpId="torneos_fixture.btn_nuevo" size="xs" />
          </div>
        }
      />

      {/* Top Control Header */}
      <div className="p-4 sm:p-5 sp-neon-card space-y-4" style={{ '--neon-accent': '#C83246' } as React.CSSProperties}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <GitBranch className="w-5 h-5 text-rose-500 shrink-0" />
              <select
                value={activeTournament?.id || ''}
                disabled={visibleTournaments.length === 0}
                onChange={(e) => {
                  setSelectedId(e.target.value);
                  setRoundFilter('all');
                  setZoneFilter('all');
                  setTeamFilterId('all');
                  setSimEnabled(false);
                  setSimOverrides({});
                }}
                className="font-display text-base sm:text-lg font-bold bg-transparent border-b border-slate-300 dark:border-white/20 pb-0.5 pr-4 focus:outline-none focus:border-rose-500 text-slate-900 dark:text-white cursor-pointer disabled:opacity-60"
              >
                {visibleTournaments.length === 0 ? (
                  <option value="" className="bg-white dark:bg-[#121722]">
                    Sin torneos para este filtro
                  </option>
                ) : (
                  visibleTournaments.map((t) => (
                    <option key={t.id} value={t.id} className="bg-white dark:bg-[#121722]">
                      {t.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            {activeTournament ? (
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-rose-500">{activeTournament.discipline}</span>
                <span aria-hidden="true">·</span>
                <span>{activeTournament.category}</span>
                <span aria-hidden="true">·</span>
                <span>{activeTournament.format}</span>
                <span aria-hidden="true">·</span>
                <span>Estado: {activeTournament.status}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {activeTournament.teams.length} equipos · {activeTournament.matches.length} cruces
                </span>
                {activeTournament.lastDrawSummary && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{activeTournament.lastDrawSummary}</span>
                  </>
                )}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-rose-500">
                  {discFilter === 'todas' ? 'Todas las disciplinas' : discFilter}
                </span>
                <span aria-hidden="true">·</span>
                <span>{catFilter === 'todas' ? 'Todas las categorías' : catFilter}</span>
                <span aria-hidden="true">·</span>
                <span>0 torneos activos con este filtro</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={discFilter}
              onChange={(e) => {
                setDiscFilter(e.target.value);
                setCatFilter('todas');
              }}
              className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 text-[11px] font-medium text-slate-700 dark:text-slate-200"
              title="Filtrar por disciplina institucional"
            >
              <option value="todas">Todas las Disciplinas</option>
              {availableDisciplines.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 text-[11px] font-medium text-slate-700 dark:text-slate-200"
              title="Filtrar por categoría institucional"
            >
              <option value="todas">Todas las Categorías</option>
              {getCategoriesForFilter(discFilter).map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              value={formatFilter}
              onChange={(e) => setFormatFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 text-[11px] font-medium text-slate-700 dark:text-slate-200"
            >
              <option value="todos">Todos los Formatos</option>
              {TORNEO_FORMATS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10">
              {(['todos', ...TORNEO_STATUSES] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    statusFilter === st
                      ? 'bg-white dark:bg-[#182032] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {st === 'todos' ? 'Todos' : st}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-white/10">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={openCreateTorneoModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nuevo Torneo PRO</span>
              </button>
              <HelpInfoButton helpId="torneos_fixture.btn_nuevo" size="xs" />
            </div>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                disabled={!activeTournament}
                onClick={handlePublishToCompetencias}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0B0E14] text-slate-800 dark:text-slate-100 text-xs font-semibold hover:border-rose-500/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
              >
                <RefreshCw className="w-3.5 h-3.5 text-rose-500" />
                <span>Publicar en Competencias</span>
              </button>
              <HelpInfoButton helpId="torneos_fixture.btn_publicar" size="xs" />
            </div>

            {clubCompetencias.competitions.length > 0 && (
              <select
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) {
                    handleImportFromCompetencia(e.target.value);
                    e.target.value = '';
                  }
                }}
                className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0B0E14] text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <option value="">Importar desde Competencias...</option>
                {clubCompetencias.competitions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.discipline})
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div className="inline-flex items-center gap-0.5">
              <button
                type="button"
                disabled={!activeTournament}
                onClick={() => void handleSaveToFirestore()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
              >
                <Save className="w-3.5 h-3.5 text-emerald-500" />
                <span>Guardar Nube</span>
              </button>
              <HelpInfoButton helpId="torneos_fixture.btn_nube" size="xs" />
            </div>
            <div className="inline-flex items-center gap-0.5">
              <button
                type="button"
                disabled={!activeTournament}
                onClick={() => void handleCopyWhatsApp()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
              >
                <Share2 className="w-3.5 h-3.5 text-emerald-500" />
                <span>WhatsApp</span>
              </button>
              <HelpInfoButton helpId="torneos_fixture.btn_whatsapp" size="xs" />
            </div>
            <div className="inline-flex items-center gap-0.5">
              <button
                type="button"
                disabled={!activeTournament}
                onClick={handleOpenSmartQR}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>SmartQR</span>
              </button>
              <HelpInfoButton helpId="torneos_fixture.btn_qr" size="xs" />
            </div>
            <div className="inline-flex items-center gap-0.5">
              <button
                type="button"
                disabled={!activeTournament}
                onClick={() =>
                  activeTournament &&
                  exportTournamentProPDF(activeInstitution.name, activeTournament, standings)
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
              >
                <Download className="w-3.5 h-3.5 text-rose-500" />
                <span>PDF</span>
              </button>
              <HelpInfoButton helpId="torneos_fixture.btn_pdf" size="xs" />
            </div>
            <div className="inline-flex items-center gap-0.5">
              <button
                type="button"
                disabled={!activeTournament}
                onClick={() =>
                  activeTournament && exportTournamentProCSV(activeTournament, standings)
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-amber-500" />
                <span>CSV</span>
              </button>
              <HelpInfoButton helpId="torneos_fixture.btn_csv" size="xs" />
            </div>
          </div>
        </div>

        {toastMsg && (
          <div className="px-3.5 py-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toastMsg}</span>
          </div>
        )}
      </div>

      {/* Empty State when filters have 0 matching tournaments */}
      {!activeTournament ? (
        <div className="p-8 rounded-xl border border-dashed border-slate-300 dark:border-white/15 bg-white dark:bg-[#121722] text-center space-y-4">
          <Trophy className="w-9 h-9 text-rose-500 mx-auto" />
          <div className="space-y-1 max-w-md mx-auto">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {store.tournaments.length === 0
                ? 'Aún no hay torneos creados en Fixture PRO'
                : 'No hay torneos para esta combinación de filtros'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {discFilter === 'todas' ? 'Todas las disciplinas' : discFilter}
              {catFilter !== 'todas' ? ` · ${catFilter}` : ''}
              {formatFilter !== 'todos' ? ` · ${formatFilter}` : ''}
              {statusFilter !== 'todos' ? ` · ${statusFilter}` : ''}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={openCreateTorneoModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-500 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>
                Crear Torneo
                {discFilter !== 'todas' ? ` en ${discFilter}` : ''}
                {catFilter !== 'todas' ? ` (${catFilter})` : ''}
              </span>
            </button>
            {store.tournaments.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setDiscFilter('todas');
                  setCatFilter('todas');
                  setFormatFilter('todos');
                  setStatusFilter('todos');
                }}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Ver Todos ({store.tournaments.length})
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* 4-Column KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <NeonKpiCard
              label={kpis.champion ? 'Campeón Consagrado' : 'Puntero Actual'}
              value={
                kpis.champion
                  ? kpis.champion.name
                  : kpis.leader
                  ? kpis.leader.name
                  : 'Sin equipos'
              }
              valueClassName="text-lg sm:text-xl leading-tight line-clamp-1"
              subtitle={
                kpis.leader
                  ? `${kpis.leader.pts} pts · DG ${
                      kpis.leader.dg >= 0 ? `+${kpis.leader.dg}` : kpis.leader.dg
                    } · ${kpis.leader.pct}% efec.`
                  : '0 puntos'
              }
              subtitleAccent
              accentColor="#C83246"
              visualKey="campeón puntero trofeo"
              indexSeed={0}
              helpId="torneos_fixture.kpi_puntero"
              icon={<Trophy className="w-3.5 h-3.5" />}
            />

            <NeonKpiCard
              label={`Avance & ${disciplinePreset.scoreLabel}`}
              value={`${kpis.played} / ${kpis.total} cruces`}
              secondaryValue={`${kpis.pct}%`}
              valueClassName="text-lg sm:text-xl leading-tight"
              subtitle={`${kpis.totalGoals} ${disciplinePreset.scoreLabel.toLowerCase()} totales · ${
                kpis.played > 0 ? (kpis.totalGoals / kpis.played).toFixed(2) : '0.00'
              } prom/PJ`}
              subtitleAccent
              accentColor="#3B7DDD"
              visualKey="partido match torneo"
              indexSeed={1}
              helpId="torneos_fixture.kpi_avance"
              icon={<Calendar className="w-3.5 h-3.5" />}
            />

            <NeonKpiCard
              label="Llave Eliminatoria"
              value={`${activeTournament.bracket.length} cruces`}
              valueClassName="text-lg sm:text-xl leading-tight"
              subtitle={
                kpis.champion
                  ? `Final definida (${kpis.champion.shortCode})`
                  : activeTournament.bracket.length > 0
                  ? `${activeTournament.bracketTwoLegged ? 'Ida y Vuelta' : 'Partido Único'} · ${
                      activeTournament.includeThirdPlace ? 'Con 3° Puesto' : 'Solo Final'
                    }`
                  : 'Listo para sembrar playoffs'
              }
              subtitleAccent
              accentColor="#735EC2"
              visualKey="llave copa playoff"
              indexSeed={2}
              helpId="torneos_fixture.kpi_llave"
              icon={<GitBranch className="w-3.5 h-3.5" />}
            />

            <NeonKpiCard
              label="Salud de Programación"
              value={
                kpis.conflictsCount === 0
                  ? 'Sin superposiciones'
                  : `${kpis.conflictsCount} conflicto(s)`
              }
              valueClassName="text-lg sm:text-xl leading-tight"
              subtitle={`${activeTournament.venues.length} sedes · ${activeTournament.timeSlots.length} turnos`}
              subtitleAccent
              accentColor={kpis.conflictsCount > 0 ? '#C96846' : '#2E8B6D'}
              visualKey="calendario sede cancha"
              indexSeed={3}
              helpId="torneos_fixture.kpi_salud"
              icon={<CheckCircle2 className="w-3.5 h-3.5" />}
            />
          </div>

          {/* Conflict Alert Banner (only shown when real schedule overlaps exist) */}
          {conflicts.length > 0 && (
            <div className="p-3.5 rounded-xl border border-amber-500/35 bg-amber-500/10 text-xs space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold text-amber-700 dark:text-amber-300">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    Detector de Conflictos de Programación ({conflicts.length})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleAutoAssignSchedule}
                  className="px-3 py-1 rounded-md bg-amber-600 text-white font-semibold cursor-pointer"
                >
                  Resolver Canchas y Horarios Automáticamente
                </button>
              </div>
              <ul className="space-y-0.5 text-amber-800 dark:text-amber-200/90 pl-6 list-disc">
                {conflicts.slice(0, 4).map((c) => (
                  <li key={c.id}>{c.message}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Navigation Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {(
              [
                {
                  id: 'fixture',
                  label: `Fixture & Matriz (${activeTournament.matches.length})`,
                  icon: Calendar,
                },
                {
                  id: 'bracket',
                  label: `Llaves & Playoffs (${activeTournament.bracket.length})`,
                  icon: GitBranch,
                },
                {
                  id: 'tabla_whatif',
                  label: simEnabled ? 'Tabla & Simulador (Activo)' : 'Tabla & Simulador What-If',
                  icon: Sliders,
                },
                {
                  id: 'equipos_sorteo',
                  label: `Equipos & Sorteo (${activeTournament.teams.length})`,
                  icon: Shuffle,
                },
                {
                  id: 'canchas_agenda',
                  label: 'Agenda Canchas & Reglas',
                  icon: MapPin,
                },
              ] as Array<{
                id: TorneoTab;
                label: string;
                icon: React.ComponentType<{ className?: string }>;
              }>
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <div key={tab.id} className="inline-flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                      active
                        ? 'bg-rose-600 hover:bg-rose-500 text-white border-rose-500'
                        : 'bg-white dark:bg-[#121722] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                  <HelpInfoButton helpId={`torneos_fixture.tab_${tab.id}`} size="xs" />
                </div>
              );
            })}
          </div>

          {/* TAB 1: FIXTURE GENERATOR, EDITABLE CRUISES & CROSS MATRIX */}
          {activeTab === 'fixture' && (
            <div className="p-4 sm:p-5 sp-neon-card space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRegenerateFixture}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>
                      {activeTournament.matches.length > 0
                        ? 'Regenerar Fixture Balanceado'
                        : 'Generar Fixture Automático'}
                    </span>
                  </button>

                  {activeTournament.format === 'Sistema Suizo' && (
                    <button
                      type="button"
                      onClick={handleAddSwissRound}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-sky-500/40 text-sky-600 dark:text-sky-400 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Generar Siguiente Ronda Suiza</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleAutoAssignSchedule}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <MapPin className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Auto-Asignar Canchas y Árbitros</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (activeTournament.teams.length < 2) {
                        showToast('Necesitas al menos 2 equipos para crear un cruce.');
                        return;
                      }
                      setManualMatchForm((p) => ({
                        ...p,
                        round: (availableRounds[availableRounds.length - 1] || 0) + 1,
                        homeTeamId: activeTournament.teams[0].id,
                        awayTeamId: activeTournament.teams[1].id,
                        venue: activeTournament.venues[0] || 'Estadio Central',
                      }));
                      setManualMatchOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Agregar Cruce</span>
                  </button>
                </div>

                {/* View Mode + Sub-filters */}
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={roundFilter}
                    onChange={(e) =>
                      setRoundFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 text-xs"
                  >
                    <option value="all">Todas las Fechas</option>
                    {availableRounds.map((r) => (
                      <option key={r} value={r}>
                        Fecha {r}
                      </option>
                    ))}
                  </select>

                  {activeTournament.format === 'Zonas + Playoffs' && (
                    <select
                      value={zoneFilter}
                      onChange={(e) =>
                        setZoneFilter(e.target.value as 'all' | 'A' | 'B' | 'C' | 'D')
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 text-xs"
                    >
                      <option value="all">Todas las Zonas</option>
                      <option value="A">Zona A</option>
                      <option value="B">Zona B</option>
                      {activeTournament.zoneCount === 4 && (
                        <>
                          <option value="C">Zona C</option>
                          <option value="D">Zona D</option>
                        </>
                      )}
                    </select>
                  )}

                  <select
                    value={teamFilterId}
                    onChange={(e) => setTeamFilterId(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 text-xs"
                  >
                    <option value="all">Todos los Equipos</option>
                    {activeTournament.teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>

                  <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10">
                    <button
                      type="button"
                      onClick={() => setFixtureViewMode('list')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                        fixtureViewMode === 'list'
                          ? 'bg-white dark:bg-[#182032] text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-500'
                      }`}
                    >
                      <List className="w-3.5 h-3.5" />
                      <span>Lista</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFixtureViewMode('matrix')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                        fixtureViewMode === 'matrix'
                          ? 'bg-white dark:bg-[#182032] text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-500'
                      }`}
                    >
                      <Grid className="w-3.5 h-3.5" />
                      <span>Matriz</span>
                    </button>
                  </div>
                </div>
              </div>

              <datalist id="tpro-referees-list">
                {clubReferees.map((r) => (
                  <option key={r} value={r} />
                ))}
              </datalist>

              {fixtureViewMode === 'matrix' ? (
                <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-white/10">
                  <table className="w-full text-xs border-collapse">
                    <thead className="bg-slate-50 dark:bg-[#0B0E14] font-mono">
                      <tr>
                        <th className="p-2.5 text-left border-b border-r border-slate-200 dark:border-white/10">
                          Local \ Visitante
                        </th>
                        {activeTournament.teams.map((away) => (
                          <th
                            key={away.id}
                            className="p-2 text-center border-b border-slate-200 dark:border-white/10 min-w-[74px]"
                            title={away.name}
                          >
                            {away.shortCode}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-white/5">
                      {activeTournament.teams.map((home) => (
                        <tr key={home.id}>
                          <td className="p-2.5 font-semibold border-r border-slate-200 dark:border-white/10 whitespace-nowrap">
                            <span className="font-mono text-rose-500 mr-1.5">
                              {home.shortCode}
                            </span>
                            {home.name}
                          </td>
                          {activeTournament.teams.map((away) => {
                            if (home.id === away.id) {
                              return (
                                <td
                                  key={away.id}
                                  className="p-2 text-center bg-slate-100/70 dark:bg-white/[0.03] text-slate-400"
                                >
                                  —
                                </td>
                              );
                            }
                            const match = activeTournament.matches.find(
                              (m) => m.homeTeamId === home.id && m.awayTeamId === away.id
                            );
                            return (
                              <td
                                key={away.id}
                                className="p-2 text-center font-mono tabular-nums text-[11px]"
                              >
                                {match ? (
                                  match.homeScore !== '' && match.awayScore !== '' ? (
                                    <span className="font-bold text-slate-900 dark:text-white">
                                      {match.homeScore} - {match.awayScore}
                                    </span>
                                  ) : (
                                    <span className="text-slate-400">
                                      F{match.round} · {match.dateStr.slice(5)}
                                    </span>
                                  )
                                ) : (
                                  <span className="text-slate-300 dark:text-slate-600">·</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : filteredMatches.length === 0 ? (
                <div className="py-10 text-center space-y-2 border border-dashed border-slate-300 dark:border-white/15 rounded-xl">
                  <Calendar className="w-7 h-7 text-slate-400 mx-auto" />
                  <p className="text-xs text-slate-500">
                    No hay cruces generados aún para esta vista.
                  </p>
                  <button
                    type="button"
                    onClick={handleRegenerateFixture}
                    className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Generar Fixture Ahora
                  </button>
                </div>
              ) : (
                <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
                  {filteredMatches.map((m) => {
                    const home = m.homeTeamId ? teamMap.get(m.homeTeamId) : null;
                    const away = m.awayTeamId ? teamMap.get(m.awayTeamId) : null;
                    const hasConflict = conflicts.some((c) => c.matchIds.includes(m.id));
                    return (
                      <div
                        key={m.id}
                        className={`p-3 rounded-xl border text-xs space-y-2 ${
                          hasConflict
                            ? 'border-amber-500/60 bg-amber-500/[0.04]'
                            : 'border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#0B0E14]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                            <span className="font-mono font-bold text-rose-500">
                              {m.roundLabel}
                            </span>
                            <span aria-hidden="true">·</span>
                            <input
                              type="date"
                              value={m.dateStr}
                              onChange={(e) =>
                                handleUpdateMatchField(m.id, 'dateStr', e.target.value)
                              }
                              className="bg-transparent border-b border-slate-300 dark:border-white/15 font-mono text-[11px] focus:outline-none"
                            />
                            <input
                              type="time"
                              value={m.timeStr}
                              onChange={(e) =>
                                handleUpdateMatchField(m.id, 'timeStr', e.target.value)
                              }
                              className="bg-transparent border-b border-slate-300 dark:border-white/15 font-mono text-[11px] focus:outline-none"
                            />
                            <input
                              type="text"
                              value={m.venue}
                              onChange={(e) =>
                                handleUpdateMatchField(m.id, 'venue', e.target.value)
                              }
                              placeholder="Cancha / Sede"
                              className="w-32 bg-transparent border-b border-slate-300 dark:border-white/15 text-[11px] focus:outline-none"
                            />
                            <input
                              type="text"
                              list="tpro-referees-list"
                              value={m.referee}
                              onChange={(e) =>
                                handleUpdateMatchField(m.id, 'referee', e.target.value)
                              }
                              placeholder="Árbitro"
                              className="w-28 bg-transparent border-b border-slate-300 dark:border-white/15 text-[11px] focus:outline-none"
                            />
                          </div>

                          <div className="flex items-center gap-1.5">
                            <select
                              value={m.status}
                              onChange={(e) =>
                                handleUpdateMatchField(
                                  m.id,
                                  'status',
                                  e.target.value as TorneoMatchStatus
                                )
                              }
                              className="px-2 py-0.5 rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0B0E14] text-[11px]"
                            >
                              <option value="Programado">Programado</option>
                              <option value="En Vivo">En Vivo</option>
                              <option value="Finalizado">Finalizado</option>
                              <option value="Postergado">Postergado</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => handleSwapMatchSides(m.id)}
                              title="Invertir Local / Visitante"
                              className="p-1 text-slate-400 hover:text-sky-500 cursor-pointer"
                            >
                              <ArrowLeftRight className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteMatch(m.id)}
                              title="Eliminar partido"
                              className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <div className="flex-1 flex items-center justify-end gap-2 min-w-0">
                            <span className="font-semibold text-slate-900 dark:text-white truncate">
                              {home?.name || 'Por definir'}
                            </span>
                            {home && (
                              <span
                                className="w-6 h-6 rounded text-[10px] font-mono font-bold text-white flex items-center justify-center shrink-0"
                                style={{ backgroundColor: home.color }}
                              >
                                {home.shortCode}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0 font-mono">
                            <input
                              type="number"
                              min={0}
                              placeholder="-"
                              value={m.homeScore}
                              onChange={(e) =>
                                handleUpdateMatchField(m.id, 'homeScore', e.target.value)
                              }
                              className="w-11 py-1 text-center rounded border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0B0E14] font-bold tabular-nums"
                            />
                            <span className="text-slate-400">-</span>
                            <input
                              type="number"
                              min={0}
                              placeholder="-"
                              value={m.awayScore}
                              onChange={(e) =>
                                handleUpdateMatchField(m.id, 'awayScore', e.target.value)
                              }
                              className="w-11 py-1 text-center rounded border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0B0E14] font-bold tabular-nums"
                            />
                          </div>

                          <div className="flex-1 flex items-center gap-2 min-w-0">
                            {away && (
                              <span
                                className="w-6 h-6 rounded text-[10px] font-mono font-bold text-white flex items-center justify-center shrink-0"
                                style={{ backgroundColor: away.color }}
                              >
                                {away.shortCode}
                              </span>
                            )}
                            <span className="font-semibold text-slate-900 dark:text-white truncate">
                              {away?.name || 'Por definir'}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: KNOCKOUT BRACKET TREE (INTERACTIVE PROPAGATION + PENALTIES + 2-LEG) */}
          {activeTab === 'bracket' && (
            <div className="p-4 sm:p-5 sp-neon-card space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Árbol de Llaves & Playoffs con Propagación Automática
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Carga marcadores (o penales en empate) y los ganadores avanzan automáticamente hasta consagrar al campeón.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeTournament.bracketTwoLegged}
                      onChange={(e) =>
                        updateActiveTournament((t) => ({
                          ...t,
                          bracketTwoLegged: e.target.checked,
                          bracket: recalculateBracket(t.bracket, e.target.checked),
                        }))
                      }
                      className="accent-rose-500"
                    />
                    <span>Ida y Vuelta</span>
                  </label>

                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeTournament.includeThirdPlace}
                      onChange={(e) => {
                        const includeThird = e.target.checked;
                        updateActiveTournament((t) => {
                          const updated = { ...t, includeThirdPlace: includeThird };
                          return {
                            ...updated,
                            bracket: buildKnockoutBracket(updated),
                          };
                        });
                      }}
                      className="accent-rose-500"
                    />
                    <span>3° y 4° Puesto</span>
                  </label>

                  <button
                    type="button"
                    onClick={handleSeedBracketFromStandings}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    <span>Sembrar desde Tabla</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleRandomBracketDraw}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 font-semibold cursor-pointer"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span>Sortear Llave</span>
                  </button>
                </div>
              </div>

              {bracketStages.length === 0 ? (
                <div className="py-10 text-center space-y-2 border border-dashed border-slate-300 dark:border-white/15 rounded-xl">
                  <GitBranch className="w-7 h-7 text-slate-400 mx-auto" />
                  <p className="text-xs text-slate-500">
                    Todavía no hay llaves generadas en este torneo.
                  </p>
                  <button
                    type="button"
                    onClick={handleSeedBracketFromStandings}
                    className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Generar Llave Eliminatoria
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto pb-2">
                  <div className="grid grid-flow-col auto-cols-[minmax(255px,1fr)] gap-4 items-start">
                    {bracketStages.map((group) => (
                      <div key={group.stage} className="space-y-3">
                        <div className="pb-1.5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between text-xs">
                          <span className="font-bold text-slate-900 dark:text-white">
                            {group.stage}
                          </span>
                          <span className="font-mono text-[11px] text-slate-400">
                            {group.nodes.length} cruce(s)
                          </span>
                        </div>

                        <div className="space-y-3">
                          {group.nodes.map((node) => {
                            const hTeam = node.homeTeamId ? teamMap.get(node.homeTeamId) : null;
                            const aTeam = node.awayTeamId ? teamMap.get(node.awayTeamId) : null;
                            const winner = node.winnerTeamId
                              ? teamMap.get(node.winnerTeamId)
                              : null;

                            const hTot =
                              (Number(node.homeScore) || 0) +
                              (activeTournament.bracketTwoLegged
                                ? Number(node.homeAgg2) || 0
                                : 0);
                            const aTot =
                              (Number(node.awayScore) || 0) +
                              (activeTournament.bracketTwoLegged
                                ? Number(node.awayAgg2) || 0
                                : 0);
                            const isTied =
                              node.homeTeamId &&
                              node.awayTeamId &&
                              node.homeScore !== '' &&
                              node.awayScore !== '' &&
                              hTot === aTot;

                            return (
                              <div
                                key={node.id}
                                className="p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0E14] space-y-2 text-xs"
                              >
                                <div className="flex items-center justify-between text-[11px] text-slate-500">
                                  <span className="font-mono">
                                    {node.dateStr} · {node.timeStr}
                                  </span>
                                  {winner && (
                                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                      {node.stage === 'Final'
                                        ? `Campeón: ${winner.shortCode}`
                                        : `Avanza: ${winner.shortCode}`}
                                    </span>
                                  )}
                                </div>

                                {/* Home row */}
                                <div className="flex items-center justify-between gap-1.5">
                                  <select
                                    value={node.homeTeamId || ''}
                                    onChange={(e) =>
                                      handleUpdateBracketNode(node.id, {
                                        homeTeamId: e.target.value || null,
                                      })
                                    }
                                    className={`flex-1 min-w-0 px-2 py-1 rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0B0E14] text-xs truncate ${
                                      winner?.id === hTeam?.id ? 'font-bold text-rose-500' : ''
                                    }`}
                                  >
                                    <option value="">Por definir</option>
                                    {activeTournament.teams.map((t) => (
                                      <option key={t.id} value={t.id}>
                                        {t.name}
                                      </option>
                                    ))}
                                  </select>
                                  <input
                                    type="number"
                                    min={0}
                                    placeholder="-"
                                    value={node.homeScore}
                                    onChange={(e) =>
                                      handleUpdateBracketNode(node.id, {
                                        homeScore: e.target.value,
                                      })
                                    }
                                    className="w-11 py-1 text-center rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0B0E14] font-mono font-bold"
                                  />
                                  {activeTournament.bracketTwoLegged && (
                                    <input
                                      type="number"
                                      min={0}
                                      placeholder="V"
                                      value={node.homeAgg2 || ''}
                                      onChange={(e) =>
                                        handleUpdateBracketNode(node.id, {
                                          homeAgg2: e.target.value,
                                        })
                                      }
                                      className="w-11 py-1 text-center rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0B0E14] font-mono"
                                    />
                                  )}
                                </div>

                                {/* Away row */}
                                <div className="flex items-center justify-between gap-1.5">
                                  <select
                                    value={node.awayTeamId || ''}
                                    onChange={(e) =>
                                      handleUpdateBracketNode(node.id, {
                                        awayTeamId: e.target.value || null,
                                      })
                                    }
                                    className={`flex-1 min-w-0 px-2 py-1 rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0B0E14] text-xs truncate ${
                                      winner?.id === aTeam?.id ? 'font-bold text-rose-500' : ''
                                    }`}
                                  >
                                    <option value="">Por definir / LIBRE</option>
                                    {activeTournament.teams.map((t) => (
                                      <option key={t.id} value={t.id}>
                                        {t.name}
                                      </option>
                                    ))}
                                  </select>
                                  <input
                                    type="number"
                                    min={0}
                                    placeholder="-"
                                    value={node.awayScore}
                                    onChange={(e) =>
                                      handleUpdateBracketNode(node.id, {
                                        awayScore: e.target.value,
                                      })
                                    }
                                    className="w-11 py-1 text-center rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0B0E14] font-mono font-bold"
                                  />
                                  {activeTournament.bracketTwoLegged && (
                                    <input
                                      type="number"
                                      min={0}
                                      placeholder="V"
                                      value={node.awayAgg2 || ''}
                                      onChange={(e) =>
                                        handleUpdateBracketNode(node.id, {
                                          awayAgg2: e.target.value,
                                        })
                                      }
                                      className="w-11 py-1 text-center rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0B0E14] font-mono"
                                    />
                                  )}
                                </div>

                                {isTied && (
                                  <div className="pt-1 flex items-center justify-between gap-2 text-[11px] text-amber-600 dark:text-amber-400">
                                    <span>Penales:</span>
                                    <div className="flex items-center gap-1 font-mono">
                                      <input
                                        type="number"
                                        min={0}
                                        placeholder="P"
                                        value={node.homePen || ''}
                                        onChange={(e) =>
                                          handleUpdateBracketNode(node.id, {
                                            homePen: e.target.value,
                                          })
                                        }
                                        className="w-10 py-0.5 text-center rounded border border-amber-500/40 bg-white dark:bg-[#0B0E14]"
                                      />
                                      <span>-</span>
                                      <input
                                        type="number"
                                        min={0}
                                        placeholder="P"
                                        value={node.awayPen || ''}
                                        onChange={(e) =>
                                          handleUpdateBracketNode(node.id, {
                                            awayPen: e.target.value,
                                          })
                                        }
                                        className="w-10 py-0.5 text-center rounded border border-amber-500/40 bg-white dark:bg-[#0B0E14]"
                                      />
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: LIVE STANDINGS + WHAT-IF SIMULATOR */}
          {activeTab === 'tabla_whatif' && (
            <div className="space-y-4">
              <div className="p-4 sm:p-5 sp-neon-card space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Tabla de Posiciones & Simulador What-If de Cierre
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Activa el modo simulación para probar marcadores hipotéticos en cruces pendientes sin alterar el fixture real.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {activeTournament.format === 'Zonas + Playoffs' && (
                      <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10">
                        {(['all', 'A', 'B'] as const).map((z) => (
                          <button
                            key={z}
                            type="button"
                            onClick={() => setZoneFilter(z)}
                            className={`px-2.5 py-1 text-[11px] font-medium rounded cursor-pointer ${
                              zoneFilter === z
                                ? 'bg-white dark:bg-[#182032] text-slate-900 dark:text-white shadow-sm'
                                : 'text-slate-500'
                            }`}
                          >
                            {z === 'all' ? 'General' : `Zona ${z}`}
                          </button>
                        ))}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => setSimEnabled((v) => !v)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                        simEnabled
                          ? 'bg-amber-500/15 border-amber-500/40 text-amber-600 dark:text-amber-300'
                          : 'border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <Sliders className="w-3.5 h-3.5" />
                      <span>{simEnabled ? 'Simulador Activo' : 'Activar Simulador What-If'}</span>
                    </button>
                  </div>
                </div>

                {simEnabled && (
                  <div className="p-3.5 rounded-xl border border-amber-500/35 bg-amber-500/[0.06] space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-amber-700 dark:text-amber-300">
                        Simula marcadores de cruces pendientes para proyectar la tabla final:
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleApplySimulation}
                          className="px-3 py-1 rounded bg-emerald-600 text-white font-semibold cursor-pointer"
                        >
                          Aplicar al Fixture Real
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSimOverrides({});
                            setSimEnabled(false);
                          }}
                          className="px-3 py-1 rounded border border-slate-300 dark:border-white/15 font-semibold cursor-pointer"
                        >
                          Descartar Simulación
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 max-h-48 overflow-y-auto">
                      {activeTournament.matches
                        .filter((m) => m.homeScore === '' || m.awayScore === '')
                        .slice(0, 9)
                        .map((m) => {
                          const h = m.homeTeamId ? teamMap.get(m.homeTeamId) : null;
                          const a = m.awayTeamId ? teamMap.get(m.awayTeamId) : null;
                          const cur = simOverrides[m.id] || { homeScore: '', awayScore: '' };
                          return (
                            <div
                              key={m.id}
                              className="p-2 rounded-lg bg-white dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 flex items-center justify-between gap-1.5"
                            >
                              <span className="font-mono text-[11px] truncate flex-1 text-right">
                                {h?.shortCode || 'LOC'}
                              </span>
                              <input
                                type="number"
                                min={0}
                                placeholder="-"
                                value={cur.homeScore}
                                onChange={(e) =>
                                  setSimOverrides((p) => ({
                                    ...p,
                                    [m.id]: { ...cur, homeScore: e.target.value },
                                  }))
                                }
                                className="w-9 py-0.5 text-center rounded border border-slate-200 dark:border-white/10 font-mono"
                              />
                              <span>-</span>
                              <input
                                type="number"
                                min={0}
                                placeholder="-"
                                value={cur.awayScore}
                                onChange={(e) =>
                                  setSimOverrides((p) => ({
                                    ...p,
                                    [m.id]: { ...cur, awayScore: e.target.value },
                                  }))
                                }
                                className="w-9 py-0.5 text-center rounded border border-slate-200 dark:border-white/10 font-mono"
                              />
                              <span className="font-mono text-[11px] truncate flex-1">
                                {a?.shortCode || 'VIS'}
                              </span>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                )}

                <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-white/10">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-[#0B0E14] text-slate-500 font-mono">
                      <tr>
                        <th className="p-2.5 w-10">#</th>
                        <th className="p-2.5 font-sans">Equipo</th>
                        <th className="p-2.5 text-center">Zona</th>
                        <th className="p-2.5 text-center">PJ</th>
                        <th className="p-2.5 text-center">G</th>
                        <th className="p-2.5 text-center">E</th>
                        <th className="p-2.5 text-center">P</th>
                        <th className="p-2.5 text-center">{disciplinePreset.gfLabel}</th>
                        <th className="p-2.5 text-center">{disciplinePreset.gcLabel}</th>
                        <th className="p-2.5 text-center">DG</th>
                        <th className="p-2.5 text-center">Efec.</th>
                        <th className="p-2.5 text-center font-sans">Forma</th>
                        <th className="p-2.5 text-right text-rose-500">PTS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-white/5">
                      {standings.map((row) => {
                        const basePos =
                          baseStandings.find((b) => b.teamId === row.teamId)?.pos ?? row.pos;
                        const delta = basePos - row.pos;
                        const qualifies = row.pos <= activeTournament.qualifyPerZone * (zoneFilter === 'all' ? activeTournament.zoneCount : 1);
                        return (
                          <tr
                            key={row.teamId}
                            className={`hover:bg-slate-50 dark:hover:bg-white/[0.03] ${
                              row.isOwnClub ? 'bg-rose-500/[0.05]' : ''
                            }`}
                          >
                            <td className="p-2.5 font-mono tabular-nums font-bold">
                              <span
                                className={
                                  qualifies
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-slate-500'
                                }
                              >
                                {row.pos}
                              </span>
                              {simEnabled && delta !== 0 && (
                                <span
                                  className={`ml-1 text-[10px] ${
                                    delta > 0 ? 'text-emerald-500' : 'text-rose-500'
                                  }`}
                                >
                                  {delta > 0 ? `+${delta}` : delta}
                                </span>
                              )}
                            </td>
                            <td className="p-2.5">
                              <div className="flex items-center gap-2">
                                <span
                                  className="w-6 h-6 rounded text-[10px] font-mono font-bold text-white flex items-center justify-center shrink-0"
                                  style={{ backgroundColor: row.color }}
                                >
                                  {row.shortCode}
                                </span>
                                <span className="font-semibold text-slate-900 dark:text-white">
                                  {row.name}
                                </span>
                                {row.isSeeded && (
                                  <span className="text-[10px] text-amber-500 font-medium">
                                    · Cabeza de serie
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="p-2.5 text-center font-mono">{row.zone}</td>
                            <td className="p-2.5 text-center font-mono tabular-nums">{row.pj}</td>
                            <td className="p-2.5 text-center font-mono tabular-nums">{row.g}</td>
                            <td className="p-2.5 text-center font-mono tabular-nums">{row.e}</td>
                            <td className="p-2.5 text-center font-mono tabular-nums">{row.p}</td>
                            <td className="p-2.5 text-center font-mono tabular-nums">{row.gf}</td>
                            <td className="p-2.5 text-center font-mono tabular-nums">{row.gc}</td>
                            <td className="p-2.5 text-center font-mono tabular-nums">
                              {row.dg >= 0 ? `+${row.dg}` : row.dg}
                            </td>
                            <td className="p-2.5 text-center font-mono tabular-nums text-slate-500">
                              {row.pct}%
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
                                    >
                                      {f === 'W' ? 'G' : f === 'D' ? 'E' : 'P'}
                                    </span>
                                  ))
                                )}
                              </div>
                            </td>
                            <td className="p-2.5 text-right font-mono tabular-nums font-bold text-rose-500">
                              {row.pts}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {standings.length > 0 && (
                <div className="p-4 sm:p-5 sp-neon-card space-y-3">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                    Comparativa de Puntos y Producción ({disciplinePreset.scoreLabel})
                  </h4>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={standings.map((r) => ({
                          equipo: r.shortCode,
                          Puntos: r.pts,
                          Favor: r.gf,
                          Contra: r.gc,
                        }))}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke={isDark ? '#272D3A' : '#E2E8F0'}
                        />
                        <XAxis
                          dataKey="equipo"
                          tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#475569' }}
                        />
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
                        <Bar dataKey="Puntos" fill="#C83246" />
                        <Bar dataKey="Favor" fill="#2E8B6D" />
                        <Bar dataKey="Contra" fill="#64748B" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: TEAMS, SEEDS & LIVE PROTECTED DRAW */}
          {activeTab === 'equipos_sorteo' && (
            <div className="space-y-4">
              <div className="p-4 sm:p-5 sp-neon-card space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Equipos Participantes, Cabezas de Serie & Sorteo Protegido
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Marca los cabezas de serie para que el sorteo los reparta automáticamente en zonas distintas.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleImportScouting}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-medium cursor-pointer"
                    >
                      <Flag className="w-3.5 h-3.5 text-amber-500" />
                      <span>Traer de Scouting ({scoutingRivals.length})</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleRunSeededDraw}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                      <span>Ejecutar Sorteo & Generar Fixture</span>
                    </button>
                  </div>
                </div>

                <form onSubmit={handleAddTeam} className="grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs">
                  <input
                    type="text"
                    value={newTeamName}
                    onChange={(e) => setNewTeamName(e.target.value)}
                    placeholder="Nombre del nuevo equipo..."
                    className="sm:col-span-5 px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10"
                  />
                  <select
                    value={newTeamZone}
                    onChange={(e) =>
                      setNewTeamZone(e.target.value as 'A' | 'B' | 'C' | 'D')
                    }
                    className="sm:col-span-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10"
                  >
                    <option value="A">Zona A</option>
                    <option value="B">Zona B</option>
                    <option value="C">Zona C</option>
                    <option value="D">Zona D</option>
                  </select>
                  <label className="sm:col-span-3 flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-white/10 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newTeamSeeded}
                      onChange={(e) => setNewTeamSeeded(e.target.checked)}
                      className="accent-rose-500"
                    />
                    <span>Cabeza de Serie</span>
                  </label>
                  <button
                    type="submit"
                    className="sm:col-span-2 px-3 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold cursor-pointer"
                  >
                    + Agregar
                  </button>
                </form>

                <div className="flex flex-wrap gap-2 text-xs">
                  <input
                    type="text"
                    value={bulkTeamsCsv}
                    onChange={(e) => setBulkTeamsCsv(e.target.value)}
                    placeholder="Carga masiva rápida (ej. Defensores, Central Córdoba, San Lorenzo...)"
                    className="flex-1 min-w-[240px] px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10"
                  />
                  <button
                    type="button"
                    onClick={handleBulkAddTeams}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-white/10 font-semibold cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Agregar Lista</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {activeTournament.teams.map((team) => (
                    <div
                      key={team.id}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#0B0E14] space-y-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-8 h-8 rounded-lg text-[11px] font-mono font-bold text-white flex items-center justify-center shrink-0"
                            style={{ backgroundColor: team.color }}
                          >
                            {team.shortCode}
                          </span>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 dark:text-white truncate">
                              {team.name}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate">
                              {team.stadium || 'Sede general'}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            updateActiveTournament((t) => ({
                              ...t,
                              teams: t.teams.filter((x) => x.id !== team.id),
                              matches: t.matches.filter(
                                (m) => m.homeTeamId !== team.id && m.awayTeamId !== team.id
                              ),
                            }))
                          }
                          className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-200 dark:border-white/10">
                        <select
                          value={team.zone}
                          onChange={(e) => {
                            const nextZ = e.target.value as 'A' | 'B' | 'C' | 'D';
                            updateActiveTournament((t) => ({
                              ...t,
                              teams: t.teams.map((x) =>
                                x.id === team.id ? { ...x, zone: nextZ } : x
                              ),
                            }));
                          }}
                          className="px-2 py-1 rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0B0E14] font-mono text-[11px]"
                        >
                          <option value="A">Zona A</option>
                          <option value="B">Zona B</option>
                          <option value="C">Zona C</option>
                          <option value="D">Zona D</option>
                        </select>

                        <button
                          type="button"
                          onClick={() =>
                            updateActiveTournament((t) => ({
                              ...t,
                              teams: t.teams.map((x) =>
                                x.id === team.id ? { ...x, isSeeded: !x.isSeeded } : x
                              ),
                            }))
                          }
                          className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                            team.isSeeded
                              ? 'bg-amber-500/20 text-amber-600 dark:text-amber-300'
                              : 'bg-slate-200/70 dark:bg-white/5 text-slate-500'
                          }`}
                        >
                          {team.isSeeded ? '★ Cabeza de Serie' : 'Regular'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: VENUE AGENDA & TOURNAMENT RULES */}
          {activeTab === 'canchas_agenda' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 p-4 sm:p-5 sp-neon-card space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Agenda Operativa por Cancha & Franja Horaria
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Organización cronológica de cada escenario para utilería, ambulancia y arbitraje.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAutoAssignSchedule}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Reordenar Canchas
                  </button>
                </div>

                {matchesByVenue.length === 0 ? (
                  <p className="text-xs text-slate-500 py-8 text-center">
                    Genera el fixture para visualizar la ocupación por cancha.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {matchesByVenue.map((group) => (
                      <div
                        key={group.venue}
                        className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#0B0E14] space-y-2 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-rose-500" />
                            {group.venue}
                          </span>
                          <span className="font-mono text-[11px] text-slate-500">
                            {group.matches.length} partido(s)
                          </span>
                        </div>
                        <div className="divide-y divide-slate-200 dark:divide-white/5">
                          {group.matches.map((m) => {
                            const h = m.homeTeamId ? teamMap.get(m.homeTeamId) : null;
                            const a = m.awayTeamId ? teamMap.get(m.awayTeamId) : null;
                            return (
                              <div
                                key={m.id}
                                className="py-1.5 flex flex-wrap items-center justify-between gap-2"
                              >
                                <span className="font-mono text-[11px] text-slate-500">
                                  {m.dateStr} · {m.timeStr} · {m.roundLabel}
                                </span>
                                <span className="font-semibold text-slate-900 dark:text-white">
                                  {h?.shortCode || 'TBD'} vs {a?.shortCode || 'TBD'}
                                </span>
                                <span className="text-[11px] text-slate-400">
                                  Árb: {m.referee || 'Por designar'}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 p-4 sm:p-5 sp-neon-card space-y-3 text-xs">
                <div className="flex items-center gap-2">
                  <Settings2 className="w-4 h-4 text-rose-500" />
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Configuración, Sedes & Desempate
                  </h4>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="col-span-2 space-y-1">
                    <span className="text-slate-500">Nombre del Torneo</span>
                    <input
                      type="text"
                      value={activeTournament.name}
                      onChange={(e) =>
                        updateActiveTournament((t) => ({ ...t, name: e.target.value }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-slate-500">Disciplina</span>
                    <select
                      value={activeTournament.discipline}
                      onChange={(e) => {
                        const nextDisc = e.target.value;
                        const nextCats = getCategoriesForDiscipline(nextDisc);
                        const preset = getDisciplinePreset(nextDisc);
                        const sportObj = disciplines.find(
                          (d) => d.name.toLowerCase() === nextDisc.toLowerCase()
                        );
                        updateActiveTournament((t) => ({
                          ...t,
                          discipline: nextDisc,
                          sportId: sportObj?.id,
                          category: nextCats[0] || t.category,
                          pointsWin: preset.defaultPointsWin,
                          pointsDraw: preset.defaultPointsDraw,
                          pointsLoss: preset.defaultPointsLoss,
                        }));
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10"
                    >
                      {Array.from(
                        new Set([...availableDisciplines, activeTournament.discipline])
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
                      value={activeTournament.category}
                      onChange={(e) =>
                        updateActiveTournament((t) => ({ ...t, category: e.target.value }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10"
                    >
                      {Array.from(
                        new Set([
                          ...getCategoriesForDiscipline(activeTournament.discipline),
                          activeTournament.category,
                        ])
                      ).map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="text-slate-500">Formato</span>
                    <select
                      value={activeTournament.format}
                      onChange={(e) =>
                        updateActiveTournament((t) => ({
                          ...t,
                          format: e.target.value as TorneoProFormat,
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10"
                    >
                      {TORNEO_FORMATS.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="text-slate-500">Estado</span>
                    <select
                      value={activeTournament.status}
                      onChange={(e) =>
                        updateActiveTournament((t) => ({
                          ...t,
                          status: e.target.value as TorneoProStatus,
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10"
                    >
                      {TORNEO_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="text-slate-500">Criterio Desempate</span>
                    <select
                      value={activeTournament.tiebreaker}
                      onChange={(e) =>
                        updateActiveTournament((t) => ({
                          ...t,
                          tiebreaker: e.target.value as TorneoTiebreaker,
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10"
                    >
                      <option value="dg_gf">Diferencia de Gol &gt; GF</option>
                      <option value="gf_dg">Goles a Favor &gt; DG</option>
                      <option value="head_to_head">Enfrentamiento Directo</option>
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="text-slate-500">Cupos Playoffs / Zona</span>
                    <input
                      type="number"
                      min={1}
                      max={8}
                      value={activeTournament.qualifyPerZone}
                      onChange={(e) =>
                        updateActiveTournament((t) => ({
                          ...t,
                          qualifyPerZone: Math.max(1, Number(e.target.value) || 2),
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 font-mono"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-slate-500">Pts Victoria</span>
                    <input
                      type="number"
                      min={1}
                      value={activeTournament.pointsWin}
                      onChange={(e) =>
                        updateActiveTournament((t) => ({
                          ...t,
                          pointsWin: Math.max(1, Number(e.target.value) || 3),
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
                      value={activeTournament.pointsDraw}
                      onChange={(e) =>
                        updateActiveTournament((t) => ({
                          ...t,
                          pointsDraw: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 font-mono"
                    />
                  </label>

                  <label className="col-span-2 space-y-1">
                    <span className="text-slate-500">Canchas / Sedes (separadas por coma)</span>
                    <input
                      type="text"
                      value={activeTournament.venues.join(', ')}
                      onChange={(e) =>
                        updateActiveTournament((t) => ({
                          ...t,
                          venues: e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10"
                    />
                  </label>

                  <label className="col-span-2 space-y-1">
                    <span className="text-slate-500">Franjas Horarias (separadas por coma)</span>
                    <input
                      type="text"
                      value={activeTournament.timeSlots.join(', ')}
                      onChange={(e) =>
                        updateActiveTournament((t) => ({
                          ...t,
                          timeSlots: e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 font-mono"
                    />
                  </label>
                </div>

                <div className="pt-2 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const dup: TorneoProRecord = {
                        ...activeTournament,
                        id: `tpro_dup_${Date.now()}`,
                        name: `${activeTournament.name} (Copia)`,
                        linkedModuleItemId: undefined,
                        linkedCompetitionId: undefined,
                        updatedAt: new Date().toISOString(),
                      };
                      updateStore((prev) => ({
                        ...prev,
                        tournaments: [dup, ...prev.tournaments],
                      }));
                      setSelectedId(dup.id);
                      showToast('Torneo duplicado.');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 font-semibold cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Duplicar Torneo</span>
                  </button>

                  {store.tournaments.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (activeTournament.linkedModuleItemId) {
                          void softDeleteModuleItem(activeTournament.linkedModuleItemId);
                        }
                        updateStore((prev) => ({
                          ...prev,
                          tournaments: prev.tournaments.filter(
                            (x) => x.id !== activeTournament.id
                          ),
                        }));
                        showToast('Torneo eliminado.');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-500/30 text-rose-600 dark:text-rose-400 font-semibold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Eliminar Torneo</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* MODAL: NUEVO TORNEO & FIXTURE PRO */}
      {newTorneoOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateTournament}
            className="w-full max-w-2xl p-5 rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#121722] space-y-4 text-xs shadow-[var(--sp-card-shadow)] max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Trophy className="w-4 h-4 text-rose-500" />
                <span>Nuevo Torneo & Generador de Fixture PRO</span>
              </h3>
              <button
                type="button"
                onClick={() => setNewTorneoOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    Disciplina
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setNewTorneoOpen(false);
                      navigateTo('categorias');
                    }}
                    className="text-[11px] font-semibold text-rose-500 cursor-pointer"
                  >
                    Disciplinas y Categorías →
                  </button>
                </div>
                <select
                  value={newTorneoForm.discipline}
                  onChange={(e) => {
                    const nextDisc = e.target.value;
                    const nextCats = getCategoriesForDiscipline(nextDisc);
                    setNewTorneoForm((p) => ({
                      ...p,
                      discipline: nextDisc,
                      category: nextCats[0] || '',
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
                <span className="font-semibold text-slate-700 dark:text-slate-200 block">
                  Categoría
                </span>
                <select
                  value={newTorneoForm.category}
                  onChange={(e) =>
                    setNewTorneoForm((p) => ({ ...p, category: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10"
                >
                  {getCategoriesForDiscipline(newTorneoForm.discipline).length === 0 ? (
                    <option value="">Sin categorías</option>
                  ) : (
                    getCategoriesForDiscipline(newTorneoForm.discipline).map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))
                  )}
                </select>
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-slate-700 dark:text-slate-200 block">
                  Formato de Fixture
                </span>
                <select
                  value={newTorneoForm.format}
                  onChange={(e) =>
                    setNewTorneoForm((p) => ({
                      ...p,
                      format: e.target.value as TorneoProFormat,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10"
                >
                  {TORNEO_FORMATS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-500">
                  {TORNEO_FORMAT_DESCRIPTIONS[newTorneoForm.format]}
                </p>
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-slate-700 dark:text-slate-200 block">
                  Nombre del Torneo (opcional)
                </span>
                <input
                  type="text"
                  value={newTorneoForm.name}
                  onChange={(e) => setNewTorneoForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder={`${newTorneoForm.format} ${newTorneoForm.discipline}`}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10"
                />
              </label>

              <label className="space-y-1">
                <span className="text-slate-500">Fecha de Inicio</span>
                <input
                  type="date"
                  value={newTorneoForm.startDate}
                  onChange={(e) =>
                    setNewTorneoForm((p) => ({ ...p, startDate: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 font-mono"
                />
              </label>

              <label className="space-y-1">
                <span className="text-slate-500">Días entre Fechas</span>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={newTorneoForm.daysBetweenRounds}
                  onChange={(e) =>
                    setNewTorneoForm((p) => ({
                      ...p,
                      daysBetweenRounds: Number(e.target.value),
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 font-mono"
                />
              </label>

              <label className="space-y-1">
                <span className="text-slate-500">Canchas / Sedes</span>
                <input
                  type="text"
                  value={newTorneoForm.venuesCsv}
                  onChange={(e) =>
                    setNewTorneoForm((p) => ({ ...p, venuesCsv: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10"
                />
              </label>

              <label className="space-y-1">
                <span className="text-slate-500">Franjas Horarias</span>
                <input
                  type="text"
                  value={newTorneoForm.slotsCsv}
                  onChange={(e) =>
                    setNewTorneoForm((p) => ({ ...p, slotsCsv: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 font-mono"
                />
              </label>
            </div>

            <label className="space-y-1 block">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                Equipos Participantes (separados por coma o línea)
              </span>
              <textarea
                rows={3}
                value={newTorneoForm.teamsCsv}
                onChange={(e) =>
                  setNewTorneoForm((p) => ({ ...p, teamsCsv: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10"
              />
            </label>

            <div className="space-y-1.5 text-slate-600 dark:text-slate-300">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newTorneoForm.autoGenerate}
                  onChange={(e) =>
                    setNewTorneoForm((p) => ({ ...p, autoGenerate: e.target.checked }))
                  }
                  className="accent-rose-500"
                />
                <span>Generar fixture y programación de canchas/horarios automáticamente</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newTorneoForm.syncToCompetencias}
                  onChange={(e) =>
                    setNewTorneoForm((p) => ({ ...p, syncToCompetencias: e.target.checked }))
                  }
                  className="accent-rose-500"
                />
                <span>Publicar también en Competencias para sumar puntos, goleadores y tarjetas</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setNewTorneoOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-white/15 font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
              >
                Crear Torneo PRO
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: AGREGAR CRUCE MANUAL */}
      {manualMatchOpen && activeTournament && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleAddManualMatch}
            className="w-full max-w-md p-5 rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#121722] space-y-3 text-xs shadow-[var(--sp-card-shadow)]"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Agregar Cruce Manual
              </h3>
              <button
                type="button"
                onClick={() => setManualMatchOpen(false)}
                className="p-1 text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span>Local</span>
                <select
                  value={manualMatchForm.homeTeamId}
                  onChange={(e) =>
                    setManualMatchForm((p) => ({ ...p, homeTeamId: e.target.value }))
                  }
                  className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10"
                >
                  {activeTournament.teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span>Visitante</span>
                <select
                  value={manualMatchForm.awayTeamId}
                  onChange={(e) =>
                    setManualMatchForm((p) => ({ ...p, awayTeamId: e.target.value }))
                  }
                  className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10"
                >
                  {activeTournament.teams.map((t) => (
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
                  value={manualMatchForm.round}
                  onChange={(e) =>
                    setManualMatchForm((p) => ({ ...p, round: Number(e.target.value) }))
                  }
                  className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 font-mono"
                />
              </label>

              <label className="space-y-1">
                <span>Cancha / Sede</span>
                <input
                  type="text"
                  value={manualMatchForm.venue}
                  onChange={(e) =>
                    setManualMatchForm((p) => ({ ...p, venue: e.target.value }))
                  }
                  className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10"
                />
              </label>

              <label className="space-y-1">
                <span>Día</span>
                <input
                  type="date"
                  value={manualMatchForm.dateStr}
                  onChange={(e) =>
                    setManualMatchForm((p) => ({ ...p, dateStr: e.target.value }))
                  }
                  className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 font-mono"
                />
              </label>

              <label className="space-y-1">
                <span>Hora</span>
                <input
                  type="time"
                  value={manualMatchForm.timeStr}
                  onChange={(e) =>
                    setManualMatchForm((p) => ({ ...p, timeStr: e.target.value }))
                  }
                  className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 font-mono"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setManualMatchOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-white/15 font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
              >
                Guardar Cruce
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
