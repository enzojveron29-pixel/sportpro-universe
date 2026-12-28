import React, { useEffect, useMemo, useState } from 'react';
import { BulkImportButton } from '../bulkImport/BulkImportButton';
import {
  Activity,
  ArrowRightLeft,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  CloudSun,
  Compass,
  Copy,
  Cpu,
  Crosshair,
  Download,
  FileSpreadsheet,
  Film,
  Flag,
  MapPin,
  Pause,
  Play,
  Plus,
  QrCode,
  RotateCcw,
  Save,
  Search,
  Share2,
  Shield,
  SlidersHorizontal,
  Target,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSportPro } from '../../context/SportProContext';
import { CrimsonSectionBanner, NeonKpiCard } from './shared/NeonArenaCard';
import { Stage15CapabilityWorkbench } from './shared/Stage15CapabilityWorkbench';
import { useUnifiedCategoryRegistry } from '../../lib/unifiedCategorySync';
import { MediaAttachment, getEntityMedia, saveEntityMedia } from '../../lib/mediaUtils';
import { MediaAttachmentGallery, MediaAttachmentUploader } from '../MediaAttachmentUploader';
import { HelpInfoButton } from '../help/HelpInfoButton';
import {
  FORMATION_LAYOUTS,
  MatchChecklistState,
  MatchEvent,
  MatchEventType,
  MatchFormation,
  MatchPhase,
  MatchPlayerSlot,
  MatchSheet,
  MatchVenue,
  PenaltyKick,
  ShotRecord,
  WeatherType,
  buildLiveLeagueStandings,
  buildMatchSquadFromPersonas,
  buildSeasonPlayerLeaders,
  computeShotXG,
  createDefaultPenaltyShootout,
  exportMatchActaPDF,
  exportSeasonMatchesCSV,
  formatMatchClock,
  formatWhatsAppMatchBrief,
  loadMatchSheets,
  saveMatchSheets,
} from '../../lib/partidosUtils';
import { loadTorneosProStore, computeProStandings } from '../../lib/torneosFixtureUtils';
import { Stage3CapabilityWorkbench } from './shared/Stage3CapabilityWorkbench';
import { Stage6CapabilityWorkbench } from './shared/Stage6CapabilityWorkbench';
import { useCentralPersonasRegistry } from '../../lib/personasFirestore';
import { useConvocatoriasRegistry } from '../../lib/convocatoriasFirestore';
import {
  ConvocatoriaPlayerEntry,
  ConvocatoriaRecord,
  DEFAULT_WHATSAPP_CHECKLIST,
  DEFAULT_WHATSAPP_GREETING,
  DEFAULT_WHATSAPP_IMPORTANT,
  formatSpanishDateLabel,
  inferPlayerPosition,
  subtractMinutesFromHHMM,
} from '../../lib/convocatoriasPure';

type PartidosTab = 'competencias' | 'envivo' | 'alineacion' | 'evaluacion' | 'logistica' | 'historial' | 'tabla' | 'ax03_partido' | 'ax06_nutri';
type StatusFilter = 'todos' | 'programados' | 'envivo' | 'finalizados';

const PHASES: MatchPhase[] = ['Previa', '1T', 'ET', '2T', 'Alargue', 'Penales', 'Final'];

const EVENT_TYPE_META: Record<MatchEventType, { label: string; short: string; tone: string }> = {
  gol: { label: 'Gol a Favor', short: 'GOL', tone: 'text-emerald-500' },
  gol_rival: { label: 'Gol Rival', short: 'GOL RIVAL', tone: 'text-rose-500' },
  asistencia: { label: 'Asistencia', short: 'ASIST', tone: 'text-sky-500' },
  amarilla: { label: 'Tarjeta Amarilla', short: 'AMARILLA', tone: 'text-amber-500' },
  roja: { label: 'Tarjeta Roja', short: 'ROJA', tone: 'text-rose-600' },
  cambio: { label: 'Sustitución', short: 'CAMBIO', tone: 'text-sky-400' },
  lesion: { label: 'Atención / Lesión', short: 'LESIÓN', tone: 'text-amber-600' },
  nota: { label: 'Nota Táctica', short: 'TÁCTICA', tone: 'text-slate-400' },
};

const CHECKLIST_ITEMS: Array<{ key: keyof MatchChecklistState; label: string }> = [
  { key: 'planilla', label: 'Planilla médica & carnets habilitados' },
  { key: 'indumentaria', label: 'Kit oficial + indumentaria alternativa' },
  { key: 'arbitros', label: 'Terna arbitral y planillero confirmados' },
  { key: 'hidratacion', label: 'Hidratación, hielo y botiquín / DEA' },
  { key: 'balones', label: 'Balones reglamentarios calibrados' },
  { key: 'seguridad', label: 'Vestuarios, accesos y acreditaciones' },
];

export const PartidosModule: React.FC = () => {
  const {
    activeInstitution,
    user,
    effectiveRole,
    moduleItems,
    createModuleItem,
    updateModuleItem,
    softDeleteModuleItem,
    openSmartQR,
    navigateTo,
    navigateWithContext,
    logAudit,
    theme,
  } = useSportPro();

  const isDark = theme === 'dark';
  const instId = activeInstitution.id;
  const { persons: centralPersonas } = useCentralPersonasRegistry(
    instId,
    user,
    effectiveRole,
    moduleItems
  );
  const {
    convocatorias,
    upsertConvocatoria,
  } = useConvocatoriasRegistry(instId, activeInstitution.name, user, effectiveRole, centralPersonas);
  const [convocatoriaSyncMsg, setConvocatoriaSyncMsg] = useState<string | null>(null);
  const { categories, disciplines } = useUnifiedCategoryRegistry(instId);
  const categoryNames = useMemo(
    () => Array.from(new Set(categories.map((c) => c.name).filter(Boolean))),
    [categories]
  );

  const institutionPersonas = useMemo(
    () =>
      moduleItems.filter(
        (i) => !i.deleted && i.institutionId === instId && i.moduleId === 'personas'
      ),
    [moduleItems, instId]
  );

  const scoutingRivals = useMemo(
    () =>
      moduleItems.filter(
        (i) => !i.deleted && i.institutionId === instId && i.moduleId === 'scouting_rivales'
      ),
    [moduleItems, instId]
  );

  const [sheets, setSheets] = useState<MatchSheet[]>(() =>
    loadMatchSheets(instId, institutionPersonas)
  );
  const [selectedMatchId, setSelectedMatchId] = useState<string>(() => {
    const loaded = loadMatchSheets(instId, institutionPersonas);
    return loaded[0]?.id ?? '';
  });

  // Reload scoped sheets when active institution changes
  useEffect(() => {
    const loaded = loadMatchSheets(instId, institutionPersonas);
    setSheets(loaded);
    setSelectedMatchId(loaded[0]?.id ?? '');
    setClockRunning(false);
  }, [instId]);

  const [activeTab, setActiveTab] = useState<PartidosTab>('competencias');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos');
  const [categoryFilter, setCategoryFilter] = useState<string>('Todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [clockRunning, setClockRunning] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [torneoStore, setTorneoStore] = useState(() =>
    loadTorneosProStore(instId, activeInstitution.name, disciplines, categories)
  );
  useEffect(() => {
    setTorneoStore(loadTorneosProStore(instId, activeInstitution.name, disciplines, categories));
  }, [instId, activeInstitution.name, disciplines, categories]);

  // New Match Modal
  const [newMatchOpen, setNewMatchOpen] = useState(false);
  const [newForm, setNewForm] = useState({
    rivalName: '',
    competition: '',
    matchdayLabel: '',
    category: categoryNames[0] ?? '',
    dateStr: new Date().toISOString().slice(0, 10),
    kickoffTime: '',
    stadium: '',
    venue: 'Local' as MatchVenue,
    formation: '4-3-3' as MatchFormation,
  });

  // Live Event Quick Logger State
  const [eventType, setEventType] = useState<MatchEventType>('gol');
  const [eventPlayer, setEventPlayer] = useState('');
  const [eventSecondary, setEventSecondary] = useState('');
  const [eventMinuteInput, setEventMinuteInput] = useState<number>(0);
  const [eventNote, setEventNote] = useState('');

  // Pitch Swap Selection
  const [swapStarterId, setSwapStarterId] = useState<string | null>(null);

  // Shot Map Controls
  const [shotTeam, setShotTeam] = useState<'home' | 'away'>('home');
  const [shotOutcome, setShotOutcome] = useState<ShotRecord['outcome']>('al_arco');
  const [shotShooter, setShotShooter] = useState('');

  // Penalty Shootout Panel Toggle & Copy Brief Feedback
  const [showPenalties, setShowPenalties] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);

  // Media attachments per match
  const [matchMedia, setMatchMedia] = useState<MediaAttachment[]>([]);

  const updateAndPersistSheets = (updater: (prev: MatchSheet[]) => MatchSheet[]) => {
    setSheets((prev) => {
      const next = updater(prev);
      saveMatchSheets(instId, next);
      return next;
    });
  };

  const activeMatch = useMemo(
    () => sheets.find((s) => s.id === selectedMatchId) ?? sheets[0] ?? null,
    [sheets, selectedMatchId]
  );

  // Sync media attachments & event default player when switching match
  useEffect(() => {
    if (!activeMatch) return;
    setMatchMedia(getEntityMedia(activeMatch.id));
    setEventMinuteInput(Math.max(1, Math.floor(activeMatch.clockSeconds / 60)));
    const firstStarter = activeMatch.squad.find((p) => p.role === 'titular');
    if (firstStarter) setEventPlayer(firstStarter.name);
    setSwapStarterId(null);
  }, [activeMatch?.id]);

  // Live Match Timer Interval
  useEffect(() => {
    if (!clockRunning || !activeMatch) return;
    const timer = window.setInterval(() => {
      updateAndPersistSheets((prev) =>
        prev.map((m) =>
          m.id === activeMatch.id
            ? { ...m, clockSeconds: m.clockSeconds + 1, updatedAt: new Date().toISOString() }
            : m
        )
      );
    }, 1000);
    return () => window.clearInterval(timer);
  }, [clockRunning, activeMatch?.id]);

  const updateActiveMatch = (patch: Partial<MatchSheet>) => {
    if (!activeMatch) return;
    updateAndPersistSheets((prev) =>
      prev.map((m) =>
        m.id === activeMatch.id ? { ...m, ...patch, updatedAt: new Date().toISOString() } : m
      )
    );
  };

  // Filtered matches for selector & season history
  const filteredMatches = useMemo(() => {
    return sheets.filter((m) => {
      if (categoryFilter !== 'Todas' && m.category !== categoryFilter) return false;
      if (statusFilter === 'programados' && m.phase !== 'Previa') return false;
      if (statusFilter === 'envivo' && !['1T', 'ET', '2T', 'Alargue', 'Penales'].includes(m.phase)) {
        return false;
      }
      if (statusFilter === 'finalizados' && m.phase !== 'Final') return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${m.rivalName} ${m.competition} ${m.matchdayLabel} ${m.stadium} ${m.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sheets, categoryFilter, statusFilter, searchQuery]);

  // Season KPI calculations
  const seasonStats = useMemo(() => {
    const completed = sheets.filter((s) => s.phase === 'Final');
    const live = sheets.filter((s) => ['1T', 'ET', '2T', 'Alargue', 'Penales'].includes(s.phase));
    const scheduled = sheets.filter((s) => s.phase === 'Previa');
    let wins = 0;
    let draws = 0;
    let losses = 0;
    let gf = 0;
    let ga = 0;
    let xgFor = 0;
    let xgAgainst = 0;
    const streak: string[] = [];

    completed.forEach((m) => {
      gf += m.homeScore;
      ga += m.awayScore;
      xgFor += m.stats.xgHome;
      xgAgainst += m.stats.xgAway;
      if (m.homeScore > m.awayScore) {
        wins += 1;
        streak.push('G');
      } else if (m.homeScore === m.awayScore) {
        draws += 1;
        streak.push('E');
      } else {
        losses += 1;
        streak.push('P');
      }
    });

    const points = wins * 3 + draws;
    const maxPoints = completed.length * 3;
    const effectivenessPct = maxPoints > 0 ? Math.round((points / maxPoints) * 100) : 0;

    return {
      total: sheets.length,
      completedCount: completed.length,
      liveCount: live.length,
      scheduledCount: scheduled.length,
      wins,
      draws,
      losses,
      points,
      effectivenessPct,
      gf,
      ga,
      gd: gf - ga,
      xgFor: Number(xgFor.toFixed(2)),
      xgAgainst: Number(xgAgainst.toFixed(2)),
      streak: streak.slice(-5).join('-'),
    };
  }, [sheets]);

  const handleCreateMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newForm.rivalName.trim()) return;
    const matchId = `match_${instId}_${Date.now()}`;
    const squad = buildMatchSquadFromPersonas(institutionPersonas);

    const linkedId = await createModuleItem({
      moduleId: 'partidos',
      areaId: 'area_competicion',
      title: `${activeInstitution.crestInitials} vs ${newForm.rivalName.trim()} — ${newForm.matchdayLabel}`,
      subtitle: `${newForm.stadium} · ${newForm.category} · ${newForm.kickoffTime}hs`,
      category: newForm.competition,
      status: 'Confirmado',
      metricValue: `${newForm.kickoffTime} hs`,
      dateStr: newForm.dateStr,
    });

    const created: MatchSheet = {
      id: matchId,
      institutionId: instId,
      linkedModuleItemId: linkedId,
      competition: newForm.competition,
      matchdayLabel: newForm.matchdayLabel,
      category: newForm.category,
      dateStr: newForm.dateStr,
      kickoffTime: newForm.kickoffTime,
      stadium: newForm.stadium,
      venue: newForm.venue,
      rivalName: newForm.rivalName.trim(),
      rivalFormation: '4-3-3',
      rivalForm: 'G-E-P-G-E',
      rivalKeyThreats: '',
      tacticalPlan: '',
      formation: newForm.formation,
      phase: 'Previa',
      clockSeconds: 0,
      homeScore: 0,
      awayScore: 0,
      refereeMain: 'A designar',
      refereeAssist1: 'A designar',
      refereeAssist2: 'A designar',
      refereeFourth: 'A designar',
      refereeRating: 7,
      weather: 'Despejado',
      temperatureC: 21,
      arrivalTime: '16:30',
      attendanceCount: 0,
      checklist: {
        planilla: false,
        indumentaria: true,
        arbitros: false,
        hidratacion: false,
        balones: true,
        seguridad: true,
      },
      stats: {
        possessionHome: 50,
        shotsHome: 0,
        shotsAway: 0,
        shotsOnTargetHome: 0,
        shotsOnTargetAway: 0,
        cornersHome: 0,
        cornersAway: 0,
        foulsHome: 0,
        foulsAway: 0,
        passAccuracyHome: 80,
        highRecoveriesHome: 0,
        xgHome: 0,
        xgAway: 0,
      },
      events: [],
      squad,
      postMatchSummary: '',
      updatedAt: new Date().toISOString(),
    };

    updateAndPersistSheets((prev) => [created, ...prev]);
    setSelectedMatchId(matchId);
    setNewMatchOpen(false);
    setNewForm((f) => ({ ...f, rivalName: '' }));
  };

  const handleSyncToInstitution = async () => {
    if (!activeMatch) return;
    const title = `${activeInstitution.crestInitials} ${activeMatch.homeScore}-${activeMatch.awayScore} ${activeMatch.rivalName} — ${activeMatch.matchdayLabel}`;
    const startersCount = activeMatch.squad.filter((p) => p.role === 'titular').length;
    const subsCount = activeMatch.squad.filter((p) => p.role === 'suplente').length;
    const subtitle = `${activeMatch.stadium} · ${activeMatch.phase} · ${startersCount}+${subsCount} convocados · xG ${activeMatch.stats.xgHome.toFixed(1)}-${activeMatch.stats.xgAway.toFixed(1)}`;
    const status =
      activeMatch.phase === 'Final'
        ? 'Completado'
        : activeMatch.phase === 'Previa'
        ? 'Confirmado'
        : 'En Curso';

    if (activeMatch.linkedModuleItemId) {
      await updateModuleItem(activeMatch.linkedModuleItemId, {
        title,
        subtitle,
        category: activeMatch.competition,
        status,
        metricValue: `${activeMatch.homeScore}-${activeMatch.awayScore}`,
      });
    } else {
      const newLinkedId = await createModuleItem({
        moduleId: 'partidos',
        areaId: 'area_competicion',
        title,
        subtitle,
        category: activeMatch.competition,
        status,
        metricValue: `${activeMatch.homeScore}-${activeMatch.awayScore}`,
        dateStr: activeMatch.dateStr,
        mediaAttachments: matchMedia,
      });
      updateActiveMatch({ linkedModuleItemId: newLinkedId });
    }

    logAudit('SYNC_MATCH_ACTA', 'partidos', `${title} (${status})`);
    setSyncMessage('Acta sincronizada');
    window.setTimeout(() => setSyncMessage(null), 2200);
  };

  const handleSyncMatchToConvocatoria = async (openAfter = false) => {
    if (!activeMatch) return;
    const nowISO = new Date().toISOString();
    const existing = convocatorias.find((c) => c.linkedMatchId === activeMatch.id);
    const existingByPerson = new Map<string, ConvocatoriaPlayerEntry>();
    existing?.players.forEach((p) => {
      existingByPerson.set(p.personId, p);
      existingByPerson.set(p.name.trim().toLowerCase(), p);
    });

    const mappedPlayers: ConvocatoriaPlayerEntry[] = activeMatch.squad.map((slot, idx) => {
      const matchedPersona = centralPersonas.find(
        (cp) => cp.fullName.trim().toLowerCase() === slot.name.trim().toLowerCase()
      );
      const prev =
        (matchedPersona && existingByPerson.get(matchedPersona.id)) ||
        existingByPerson.get(slot.name.trim().toLowerCase());
      const selectionStatus =
        slot.role === 'titular'
          ? 'convocado'
          : slot.role === 'suplente'
          ? 'suplente'
          : 'no_convocado';
      return {
        personId: prev?.personId || matchedPersona?.id || slot.id,
        linkedUserId: prev?.linkedUserId || matchedPersona?.linkedUserId,
        name: slot.name,
        dorsal: slot.shirtNumber || idx + 1,
        position: inferPlayerPosition(slot.position, idx),
        positionLabel: prev?.positionLabel || slot.position,
        selectionStatus,
        rsvpStatus: prev?.rsvpStatus || 'pendiente',
        rsvpUpdatedAtISO: prev?.rsvpUpdatedAtISO,
        declineReason: prev?.declineReason,
        tacticalRole: slot.role === 'suplente' ? 'suplente' : 'titular',
        minutesPlayed: slot.minutesPlayed || prev?.minutesPlayed || 0,
        attendanceOutcome:
          slot.minutesPlayed > 0
            ? 'asistio'
            : prev?.attendanceOutcome || 'pendiente',
        dtObservation: prev?.dtObservation || '',
      };
    });

    const localTeam =
      activeMatch.venue === 'Visitante' ? activeMatch.rivalName : activeInstitution.name;
    const visitorTeam =
      activeMatch.venue === 'Visitante' ? activeInstitution.name : activeMatch.rivalName;
    const presentationTime =
      activeMatch.arrivalTime || subtractMinutesFromHHMM(activeMatch.kickoffTime || '16:00', 75);
    const resultStr =
      activeMatch.phase === 'Final'
        ? `${activeMatch.homeScore} - ${activeMatch.awayScore}`
        : existing?.matchResult || '';

    const record: ConvocatoriaRecord = {
      id: existing?.id || `conv_match_${activeMatch.id.replace(/[^a-zA-Z0-9_-]/g, '_')}`,
      institutionId: instId,
      ownerUid: existing?.ownerUid || user?.uid || 'system',
      ownerName: existing?.ownerName || user?.displayName || 'Cuerpo Técnico',
      linkedMatchId: activeMatch.id,
      eventType: existing?.eventType || 'Partido',
      title: `${activeMatch.category} — ${activeMatch.matchdayLabel}`,
      category: activeMatch.category,
      discipline:
        existing?.discipline ||
        disciplines.find(
          (d) =>
            d.id ===
            categories.find((c) => c.name === activeMatch.category)?.disciplineId
        )?.name ||
        'Fútbol',
      localTeam,
      visitorTeam,
      dateISO: activeMatch.dateStr || nowISO.slice(0, 10),
      dateLabel: formatSpanishDateLabel(activeMatch.dateStr),
      matchTime: activeMatch.kickoffTime || '16:00',
      presentationTime,
      venue: activeMatch.stadium || 'Estadio principal',
      attire: existing?.attire || 'Oficial',
      targetSquadSize: Math.max(
        11,
        mappedPlayers.filter((p) => p.selectionStatus !== 'no_convocado').length || 18
      ),
      status: activeMatch.phase === 'Final' ? 'Finalizada' : existing?.status || 'Abierta',
      matchResult: resultStr,
      dtSummaryObservation: activeMatch.postMatchSummary || existing?.dtSummaryObservation || '',
      whatsappGreeting: existing?.whatsappGreeting || DEFAULT_WHATSAPP_GREETING,
      whatsappImportantNote: existing?.whatsappImportantNote || DEFAULT_WHATSAPP_IMPORTANT,
      whatsappChecklist: existing?.whatsappChecklist || [...DEFAULT_WHATSAPP_CHECKLIST],
      players: mappedPlayers,
      memberRsvps: existing?.memberRsvps || {},
      createdAtISO: existing?.createdAtISO || nowISO,
      updatedAtISO: nowISO,
    };

    await upsertConvocatoria(record, !existing);
    logAudit('SYNC_MATCH_CONVOCATORIA', 'convocatorias_citaciones', `${record.title} (${localTeam} vs ${visitorTeam})`);
    setConvocatoriaSyncMsg(existing ? 'Convocatoria actualizada' : 'Convocatoria publicada');
    window.setTimeout(() => setConvocatoriaSyncMsg(null), 2600);
    if (openAfter) {
      navigateTo('convocatorias_citaciones');
    }
  };

  const handleLogEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMatch) return;
    const minute = Math.max(1, Math.min(125, eventMinuteInput || Math.floor(activeMatch.clockSeconds / 60) || 1));
    const protagonist =
      eventType === 'gol_rival'
        ? eventPlayer.trim() || `Jugador ${activeMatch.rivalName}`
        : eventPlayer || activeMatch.squad[0]?.name || 'Jugador';

    const newEv: MatchEvent = {
      id: `ev_${Date.now()}`,
      minute,
      phase: activeMatch.phase === 'Previa' ? '1T' : activeMatch.phase,
      type: eventType,
      playerName: protagonist,
      secondaryPlayerName: eventSecondary || undefined,
      note: eventNote.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    let nextHome = activeMatch.homeScore;
    let nextAway = activeMatch.awayScore;
    const nextStats = { ...activeMatch.stats };
    let nextSquad = activeMatch.squad.map((p) => ({ ...p }));

    if (eventType === 'gol') {
      nextHome += 1;
      nextStats.shotsHome += 1;
      nextStats.shotsOnTargetHome += 1;
      nextStats.xgHome = Number((nextStats.xgHome + 0.34).toFixed(2));
      nextSquad = nextSquad.map((p) => {
        if (p.name === protagonist) return { ...p, goals: p.goals + 1, rating: Math.min(10, Number((p.rating + 0.6).toFixed(1))) };
        if (eventSecondary && p.name === eventSecondary) return { ...p, assists: p.assists + 1, rating: Math.min(10, Number((p.rating + 0.4).toFixed(1))) };
        return p;
      });
    } else if (eventType === 'gol_rival') {
      nextAway += 1;
      nextStats.shotsAway += 1;
      nextStats.shotsOnTargetAway += 1;
      nextStats.xgAway = Number((nextStats.xgAway + 0.32).toFixed(2));
    } else if (eventType === 'asistencia') {
      nextSquad = nextSquad.map((p) =>
        p.name === protagonist ? { ...p, assists: p.assists + 1 } : p
      );
    } else if (eventType === 'amarilla') {
      nextStats.foulsHome += 1;
      nextSquad = nextSquad.map((p) =>
        p.name === protagonist ? { ...p, yellowCards: p.yellowCards + 1, rating: Math.max(3, Number((p.rating - 0.2).toFixed(1))) } : p
      );
    } else if (eventType === 'roja') {
      nextStats.foulsHome += 1;
      nextSquad = nextSquad.map((p) =>
        p.name === protagonist ? { ...p, redCards: p.redCards + 1, rating: Math.max(2, Number((p.rating - 1.2).toFixed(1))) } : p
      );
    }
    let nextSubsUsed = activeMatch.subsUsed ?? 0;
    let nextSubWindows = activeMatch.subWindowsUsed ?? 0;

    if (eventType === 'cambio' && eventSecondary) {
      const outIdx = nextSquad.findIndex((p) => p.name === protagonist);
      const inIdx = nextSquad.findIndex((p) => p.name === eventSecondary);
      if (outIdx >= 0 && inIdx >= 0) {
        const slot = nextSquad[outIdx].pitchSlotIndex;
        nextSquad[outIdx] = {
          ...nextSquad[outIdx],
          role: 'suplente',
          pitchSlotIndex: undefined,
          minutesPlayed: minute,
        };
        nextSquad[inIdx] = {
          ...nextSquad[inIdx],
          role: 'titular',
          pitchSlotIndex: slot,
          minutesPlayed: Math.max(1, 90 - minute),
        };
        nextSubsUsed = Math.min(5, nextSubsUsed + 1);
        if (activeMatch.phase !== 'ET') {
          const sameMinuteSubExists = activeMatch.events.some(
            (ev) => ev.type === 'cambio' && ev.minute === minute
          );
          if (!sameMinuteSubExists) {
            nextSubWindows = Math.min(3, nextSubWindows + 1);
          }
        }
      }
    }

    updateActiveMatch({
      homeScore: nextHome,
      awayScore: nextAway,
      subsUsed: nextSubsUsed,
      subWindowsUsed: nextSubWindows,
      stats: nextStats,
      squad: nextSquad,
      events: [...activeMatch.events, newEv].sort((a, b) => a.minute - b.minute),
    });

    setEventNote('');
    setEventSecondary('');
  };

  const handleDeleteEvent = (ev: MatchEvent) => {
    if (!activeMatch) return;
    let nextHome = activeMatch.homeScore;
    let nextAway = activeMatch.awayScore;
    let nextSquad = activeMatch.squad.map((p) => ({ ...p }));

    if (ev.type === 'gol') {
      nextHome = Math.max(0, nextHome - 1);
      nextSquad = nextSquad.map((p) =>
        p.name === ev.playerName ? { ...p, goals: Math.max(0, p.goals - 1) } : p
      );
    } else if (ev.type === 'gol_rival') {
      nextAway = Math.max(0, nextAway - 1);
    } else if (ev.type === 'amarilla') {
      nextSquad = nextSquad.map((p) =>
        p.name === ev.playerName ? { ...p, yellowCards: Math.max(0, p.yellowCards - 1) } : p
      );
    } else if (ev.type === 'roja') {
      nextSquad = nextSquad.map((p) =>
        p.name === ev.playerName ? { ...p, redCards: Math.max(0, p.redCards - 1) } : p
      );
    }

    updateActiveMatch({
      homeScore: nextHome,
      awayScore: nextAway,
      squad: nextSquad,
      events: activeMatch.events.filter((e) => e.id !== ev.id),
    });
  };

  const handlePitchNodeClick = (player: MatchPlayerSlot) => {
    if (!activeMatch) return;
    if (!swapStarterId) {
      setSwapStarterId(player.id);
      return;
    }
    if (swapStarterId === player.id) {
      setSwapStarterId(null);
      return;
    }
    const first = activeMatch.squad.find((p) => p.id === swapStarterId);
    if (!first) {
      setSwapStarterId(null);
      return;
    }
    const nextSquad = activeMatch.squad.map((p) => {
      if (p.id === first.id) {
        return { ...p, role: player.role, pitchSlotIndex: player.pitchSlotIndex };
      }
      if (p.id === player.id) {
        return { ...p, role: first.role, pitchSlotIndex: first.pitchSlotIndex };
      }
      return p;
    });
    updateActiveMatch({ squad: nextSquad });
    setSwapStarterId(null);
  };

  const handleSetPlayerRole = (playerId: string, nextRole: MatchPlayerSlot['role']) => {
    if (!activeMatch) return;
    const currentStarters = activeMatch.squad.filter((p) => p.role === 'titular');
    let assignedSlot: number | undefined = undefined;
    if (nextRole === 'titular') {
      const usedSlots = new Set(currentStarters.map((s) => s.pitchSlotIndex).filter((v) => v !== undefined));
      for (let i = 0; i < 11; i += 1) {
        if (!usedSlots.has(i)) {
          assignedSlot = i;
          break;
        }
      }
      if (assignedSlot === undefined) return; // Max 11 starters on pitch
    }
    const nextSquad = activeMatch.squad.map((p) =>
      p.id === playerId
        ? {
            ...p,
            role: nextRole,
            pitchSlotIndex: nextRole === 'titular' ? assignedSlot : undefined,
            minutesPlayed: nextRole === 'titular' ? Math.max(p.minutesPlayed, 75) : nextRole === 'no_convocado' ? 0 : p.minutesPlayed,
          }
        : p
    );
    updateActiveMatch({ squad: nextSquad });
  };

  const handleDeleteMatch = async (match: MatchSheet) => {
    if (match.linkedModuleItemId) {
      await softDeleteModuleItem(match.linkedModuleItemId);
    }
    updateAndPersistSheets((prev) => {
      const remaining = prev.filter((m) => m.id !== match.id);
      if (selectedMatchId === match.id) {
        setSelectedMatchId(remaining[0]?.id ?? '');
      }
      return remaining;
    });
  };

  const handleDuplicateMatch = (match: MatchSheet) => {
    const copy: MatchSheet = {
      ...match,
      id: `match_${instId}_${Date.now()}`,
      linkedModuleItemId: undefined,
      matchdayLabel: `${match.matchdayLabel} (Revancha)`,
      phase: 'Previa',
      clockSeconds: 0,
      homeScore: 0,
      awayScore: 0,
      events: [],
      venue: match.venue === 'Local' ? 'Visitante' : 'Local',
      updatedAt: new Date().toISOString(),
    };
    updateAndPersistSheets((prev) => [copy, ...prev]);
    setSelectedMatchId(copy.id);
  };

  // Momentum chart data (15-min bins from events + xG)
  const momentumData = useMemo(() => {
    if (!activeMatch) return [];
    const bins = [
      { label: '0-15\'', minStart: 0, minEnd: 15 },
      { label: '16-30\'', minStart: 16, minEnd: 30 },
      { label: '31-45\'', minStart: 31, minEnd: 45 },
      { label: '46-60\'', minStart: 46, minEnd: 60 },
      { label: '61-75\'', minStart: 61, minEnd: 75 },
      { label: '76-90\'', minStart: 76, minEnd: 120 },
    ];
    return bins.map((b) => {
      const binEvents = activeMatch.events.filter((e) => e.minute >= b.minStart && e.minute <= b.minEnd);
      const homePulse =
        Math.round((activeMatch.stats.possessionHome / 10) * 1.1) +
        binEvents.filter((e) => e.type === 'gol' || e.type === 'asistencia').length * 5;
      const awayPulse =
        Math.round(((100 - activeMatch.stats.possessionHome) / 10) * 1.1) +
        binEvents.filter((e) => e.type === 'gol_rival').length * 5;
      return {
        tramo: b.label,
        local: homePulse,
        rival: awayPulse,
      };
    });
  }, [activeMatch]);

  // Ratings by tactical line
  const lineRatingsData = useMemo(() => {
    if (!activeMatch) return [];
    const lines: Array<'ARQ' | 'DEF' | 'MED' | 'DEL'> = ['ARQ', 'DEF', 'MED', 'DEL'];
    return lines.map((line) => {
      const players = activeMatch.squad.filter((p) => p.position === line && p.minutesPlayed > 0);
      const avg =
        players.length > 0
          ? Number((players.reduce((acc, p) => acc + p.rating, 0) / players.length).toFixed(2))
          : 0;
      return { linea: line, promedio: avg };
    });
  }, [activeMatch]);

  // Season Goals Chart Data
  const seasonChartData = useMemo(
    () =>
      sheets
        .slice()
        .reverse()
        .map((m) => ({
          partido: `${m.matchdayLabel} · ${m.rivalName.slice(0, 10)}`,
          gf: m.homeScore,
          gc: m.awayScore,
        })),
    [sheets]
  );

  const chartGridColor = isDark ? '#1e293b' : '#e2e8f0';
  const chartTextColor = isDark ? '#94a3b8' : '#64748b';
  const tooltipStyle = {
    backgroundColor: isDark ? '#0f172a' : '#ffffff',
    borderColor: isDark ? '#1e293b' : '#cbd5e1',
    borderRadius: '0.5rem',
    fontSize: '12px',
    color: isDark ? '#f8fafc' : '#0f172a',
  };

  const starters = useMemo(() => {
    if (!activeMatch) return [];
    return activeMatch.squad
      .filter((p) => p.role === 'titular')
      .sort((a, b) => (a.pitchSlotIndex ?? 99) - (b.pitchSlotIndex ?? 99))
      .slice(0, 11);
  }, [activeMatch]);

  const bench = useMemo(() => {
    if (!activeMatch) return [];
    return activeMatch.squad.filter((p) => p.role === 'suplente');
  }, [activeMatch]);

  const checklistDoneCount = activeMatch
    ? CHECKLIST_ITEMS.filter((c) => activeMatch.checklist[c.key]).length
    : 0;
  const checklistPct = Math.round((checklistDoneCount / CHECKLIST_ITEMS.length) * 100);

  const mvpPlayer = useMemo(() => {
    if (!activeMatch) return null;
    const played = activeMatch.squad.filter((p) => p.minutesPlayed > 0);
    if (played.length === 0) return null;
    return played.slice().sort((a, b) => b.rating - a.rating)[0];
  }, [activeMatch]);

  const liveStandings = useMemo(
    () => buildLiveLeagueStandings(activeInstitution.name, sheets, activeMatch),
    [activeInstitution.name, sheets, activeMatch]
  );

  const seasonLeaders = useMemo(() => buildSeasonPlayerLeaders(sheets), [sheets]);

  const handleShotMapClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!activeMatch) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(4, Math.min(96, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
    const y = Math.max(4, Math.min(94, Math.round(((e.clientY - rect.top) / rect.height) * 100)));
    const xg = computeShotXG(x, y);
    const minute = Math.max(1, Math.floor(activeMatch.clockSeconds / 60) || 1);
    const shooter =
      shotTeam === 'home'
        ? shotShooter || starters[starters.length - 1]?.name || 'Delantero'
        : `Jugador ${activeMatch.rivalName}`;

    const newShot: ShotRecord = {
      id: `sh_${Date.now()}`,
      team: shotTeam,
      x,
      y,
      outcome: shotOutcome,
      playerName: shooter,
      minute,
      xg,
    };

    const nextStats = { ...activeMatch.stats };
    let nextHome = activeMatch.homeScore;
    let nextAway = activeMatch.awayScore;
    let nextEvents = activeMatch.events;

    if (shotTeam === 'home') {
      nextStats.shotsHome += 1;
      if (shotOutcome === 'gol' || shotOutcome === 'al_arco') nextStats.shotsOnTargetHome += 1;
      nextStats.xgHome = Number((nextStats.xgHome + xg).toFixed(2));
      if (shotOutcome === 'gol') {
        nextHome += 1;
        nextEvents = [
          ...nextEvents,
          {
            id: `ev_${Date.now()}`,
            minute,
            phase: activeMatch.phase === 'Previa' ? '1T' : activeMatch.phase,
            type: 'gol',
            playerName: shooter,
            note: `Remate desde mapa xG (${xg.toFixed(2)})`,
            createdAt: new Date().toISOString(),
          },
        ];
      }
    } else {
      nextStats.shotsAway += 1;
      if (shotOutcome === 'gol' || shotOutcome === 'al_arco') nextStats.shotsOnTargetAway += 1;
      nextStats.xgAway = Number((nextStats.xgAway + xg).toFixed(2));
      if (shotOutcome === 'gol') {
        nextAway += 1;
        nextEvents = [
          ...nextEvents,
          {
            id: `ev_${Date.now()}`,
            minute,
            phase: activeMatch.phase === 'Previa' ? '1T' : activeMatch.phase,
            type: 'gol_rival',
            playerName: shooter,
            note: `Remate rival xG (${xg.toFixed(2)})`,
            createdAt: new Date().toISOString(),
          },
        ];
      }
    }

    updateActiveMatch({
      homeScore: nextHome,
      awayScore: nextAway,
      stats: nextStats,
      events: nextEvents.sort((a, b) => a.minute - b.minute),
      shotsMap: [...(activeMatch.shotsMap ?? []), newShot],
    });
  };

  const handleTogglePenaltyKick = (round: number, team: 'home' | 'away') => {
    if (!activeMatch) return;
    const base = activeMatch.penalties?.length
      ? activeMatch.penalties
      : createDefaultPenaltyShootout(activeMatch.squad);
    const next = base.map((k) => {
      if (k.round !== round || k.team !== team) return k;
      const nextRes: PenaltyKick['result'] =
        k.result === 'pending' ? 'scored' : k.result === 'scored' ? 'missed' : 'pending';
      return { ...k, result: nextRes };
    });
    updateActiveMatch({ penalties: next });
  };

  const handleAddSuddenDeathRound = () => {
    if (!activeMatch) return;
    const base = activeMatch.penalties?.length
      ? activeMatch.penalties
      : createDefaultPenaltyShootout(activeMatch.squad);
    const maxRound = Math.max(...base.map((b) => b.round), 5);
    const nextRound = maxRound + 1;
    updateActiveMatch({
      penalties: [
        ...base,
        { round: nextRound, team: 'home', taker: `Ejecutante #${nextRound}`, result: 'pending' },
        { round: nextRound, team: 'away', taker: `Rival #${nextRound}`, result: 'pending' },
      ],
    });
  };

  const handleCopyWhatsAppBrief = async () => {
    if (!activeMatch) return;
    const text = formatWhatsAppMatchBrief(activeMatch, activeInstitution.name);
    try {
      await navigator.clipboard.writeText(text);
      setCopyFeedback('Parte copiado');
    } catch {
      setCopyFeedback('Copiado');
    }
    window.setTimeout(() => setCopyFeedback(null), 2200);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <CrimsonSectionBanner
        title="Partidos & Actas Oficiales"
        subtitle={`${activeInstitution.name} · Marcador en vivo, minuto a minuto, alineación táctica, puntajes y exportación oficial`}
        icon={<Trophy className="w-5 h-5" />}
        helpId="partidos"
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => exportSeasonMatchesCSV(sheets, activeInstitution.name)}
                className="px-3 py-2 rounded-xl text-xs font-semibold border border-white/25 bg-black/30 text-white hover:bg-black/45 flex items-center gap-1.5 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>CSV Temporada</span>
              </button>
              <HelpInfoButton helpId="partidos.btn_csv" label="CSV Temporada" size="xs" />
            </div>

            {activeMatch && (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => exportMatchActaPDF(activeMatch, activeInstitution.name)}
                  className="px-3 py-2 rounded-xl text-xs font-semibold border border-white/25 bg-black/30 text-white hover:bg-black/45 flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Exportar Acta PDF</span>
                </button>
                <HelpInfoButton helpId="partidos.btn_pdf" label="Exportar Acta PDF" size="xs" />
              </div>
            )}

            <BulkImportButton
              moduleId="partidos"
              alternateModuleIds={['partidos', 'equipos_convocatorias']}
              variant="banner"
            />
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setNewMatchOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-white text-rose-700 hover:bg-rose-50 font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nuevo Partido</span>
              </button>
              <HelpInfoButton helpId="partidos.btn_nuevo" label="Nuevo Partido" size="xs" />
            </div>
          </div>
        }
      />

      {/* 4-Column Season KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <NeonKpiCard
          label="Calendario & Estado"
          value={seasonStats.total}
          secondaryValue={
            seasonStats.liveCount > 0
              ? `${seasonStats.liveCount} en vivo`
              : `${seasonStats.scheduledCount} próximos`
          }
          subtitle={`${seasonStats.completedCount} finalizados · ${seasonStats.scheduledCount} programados`}
          subtitleAccent
          accentColor="#C83246"
          visualKey="partido match fecha"
          indexSeed={0}
          icon={<Calendar className="w-3.5 h-3.5" />}
          helpId="partidos.kpi_calendario"
        />

        <NeonKpiCard
          label="Efectividad & Racha"
          value={`${seasonStats.effectivenessPct}%`}
          secondaryValue={`${seasonStats.wins}G · ${seasonStats.draws}E · ${seasonStats.losses}P`}
          subtitle={`${seasonStats.points} pts · Últimos: ${seasonStats.streak || 'Sin historial'}`}
          subtitleAccent
          accentColor="#2E8B6D"
          visualKey="fútbol estadio"
          indexSeed={1}
          icon={<Trophy className="w-3.5 h-3.5" />}
          helpId="partidos.kpi_efectividad"
        />

        <NeonKpiCard
          label="Balance de Goles & xG"
          value={`${seasonStats.gf} / ${seasonStats.ga}`}
          secondaryValue={`Dif ${seasonStats.gd >= 0 ? `+${seasonStats.gd}` : seasonStats.gd}`}
          subtitle={`xG acumulado: ${seasonStats.xgFor} a favor · ${seasonStats.xgAgainst} en contra`}
          subtitleAccent
          accentColor="#C96846"
          visualKey="velocidad atletismo"
          indexSeed={2}
          icon={<Target className="w-3.5 h-3.5" />}
          helpId="partidos.kpi_goles_xg"
        />

        <NeonKpiCard
          label="Planilla & Preparación Activa"
          value={`${checklistPct}%`}
          secondaryValue={`${starters.length} tit. / ${bench.length} sup.`}
          subtitle={`${checklistDoneCount}/${CHECKLIST_ITEMS.length} requisitos operativos verificados`}
          subtitleAccent
          accentColor="#3B7DDD"
          visualKey="táctica pizarra"
          indexSeed={3}
          icon={<ClipboardCheck className="w-3.5 h-3.5" />}
          helpId="partidos.kpi_planilla"
        />
      </div>

      {/* Match Switcher & Filter Bar */}
      <div className="p-3.5 sp-neon-card flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={activeMatch?.id ?? ''}
            onChange={(e) => {
              setClockRunning(false);
              setSelectedMatchId(e.target.value);
            }}
            className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-semibold min-w-64"
          >
            {sheets.map((m) => (
              <option key={m.id} value={m.id}>
                {m.matchdayLabel} · {activeInstitution.crestInitials} {m.homeScore}-{m.awayScore} {m.rivalName} ({m.phase})
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
          >
            <option value="Todas">Todas las categorías</option>
            {Array.from(new Set([...categoryNames, ...sheets.map((s) => s.category)])).map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            {(
              [
                { id: 'todos', label: 'Todos' },
                { id: 'envivo', label: 'En Vivo' },
                { id: 'programados', label: 'Próximos' },
                { id: 'finalizados', label: 'Finales' },
              ] as Array<{ id: StatusFilter; label: string }>
            ).map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer ${
                  statusFilter === st.id
                    ? 'bg-white dark:bg-slate-800 text-emerald-500 font-semibold'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full sm:w-56">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar rival, sede o torneo..."
            className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
          />
        </div>
      </div>

      {/* Active Match Scoreboard & Live Clock Console */}
      {activeMatch ? (
        <div className="p-5 sp-neon-card space-y-4">
          {/* Top metadata & Phase Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-emerald-500">{activeMatch.competition}</span>
              <span aria-hidden="true">·</span>
              <span>{activeMatch.matchdayLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{activeMatch.category}</span>
              <span aria-hidden="true">·</span>
              <span>
                {activeMatch.dateStr} {activeMatch.kickoffTime}hs
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {activeMatch.stadium} ({activeMatch.venue})
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {PHASES.map((ph) => (
                <button
                  key={ph}
                  type="button"
                  onClick={() => {
                    if (ph === 'Final' || ph === 'Previa' || ph === 'ET') setClockRunning(false);
                    updateActiveMatch({ phase: ph });
                  }}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-mono cursor-pointer transition-colors ${
                    activeMatch.phase === ph
                      ? 'bg-emerald-500 text-slate-950 font-bold'
                      : 'bg-slate-100 dark:bg-slate-950 text-slate-500 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {ph}
                </button>
              ))}
            </div>
          </div>

          {/* Main Scoreboard Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            {/* Home / Club */}
            <div className="lg:col-span-4 flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div>
                <p className="text-[11px] font-mono text-slate-500">
                  {activeMatch.venue === 'Visitante' ? 'NUESTRO CLUB (VIS)' : 'NUESTRO CLUB (LOC)'}
                </p>
                <p className="text-base font-display font-bold mt-0.5">{activeInstitution.name}</p>
                <p className="text-[11px] font-mono text-emerald-500 mt-0.5">
                  Esquema {activeMatch.formation} · xG {activeMatch.stats.xgHome.toFixed(2)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateActiveMatch({ homeScore: Math.max(0, activeMatch.homeScore - 1) })}
                  className="w-7 h-7 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer"
                >
                  -
                </button>
                <span className="text-4xl font-mono font-bold tabular-nums text-emerald-500 min-w-8 text-center">
                  {activeMatch.homeScore}
                </span>
                <button
                  type="button"
                  onClick={() => updateActiveMatch({ homeScore: activeMatch.homeScore + 1 })}
                  className="w-7 h-7 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            {/* Match Clock & Controls */}
            <div className="lg:col-span-4 flex flex-col items-center justify-center gap-2.5 py-2">
              <div className="text-3xl font-mono font-bold tabular-nums tracking-wider">
                {formatMatchClock(activeMatch.clockSeconds)}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    if (activeMatch.phase === 'Previa') updateActiveMatch({ phase: '1T' });
                    setClockRunning((r) => !r);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                    clockRunning
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-emerald-500 text-slate-950'
                  }`}
                >
                  {clockRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{clockRunning ? 'Pausar' : 'Iniciar Reloj'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => updateActiveMatch({ clockSeconds: activeMatch.clockSeconds + 60 })}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-[11px] font-mono cursor-pointer hover:border-slate-400"
                >
                  +1m
                </button>
                <button
                  type="button"
                  onClick={() => updateActiveMatch({ clockSeconds: activeMatch.clockSeconds + 300 })}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-[11px] font-mono cursor-pointer hover:border-slate-400"
                >
                  +5m
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setClockRunning(false);
                    updateActiveMatch({ clockSeconds: 0 });
                  }}
                  title="Reiniciar reloj"
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Rival */}
            <div className="lg:col-span-4 flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateActiveMatch({ awayScore: Math.max(0, activeMatch.awayScore - 1) })}
                  className="w-7 h-7 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer"
                >
                  -
                </button>
                <span className="text-4xl font-mono font-bold tabular-nums min-w-8 text-center">
                  {activeMatch.awayScore}
                </span>
                <button
                  type="button"
                  onClick={() => updateActiveMatch({ awayScore: activeMatch.awayScore + 1 })}
                  className="w-7 h-7 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer"
                >
                  +
                </button>
              </div>
              <div className="text-right">
                <p className="text-[11px] font-mono text-slate-500">RIVAL</p>
                <input
                  type="text"
                  value={activeMatch.rivalName}
                  onChange={(e) => updateActiveMatch({ rivalName: e.target.value })}
                  className="text-base font-display font-bold text-right bg-transparent border-b border-transparent focus:border-emerald-500 outline-none w-44"
                />
                <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                  Esquema {activeMatch.rivalFormation} · xG {activeMatch.stats.xgAway.toFixed(2)}
                </p>
              </div>
            </div>
          </div>

          {/* Action Footer Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() =>
                    openSmartQR({
                      title: `Planilla Oficial · ${activeMatch.matchdayLabel}`,
                      subtitle: `${activeInstitution.name} ${activeMatch.homeScore}-${activeMatch.awayScore} ${activeMatch.rivalName}`,
                      code: `PARTIDO-${activeMatch.id.slice(-8).toUpperCase()}`,
                      type: 'public_card',
                      institutionId: instId,
                      targetId: activeMatch.id,
                      metadata: {
                        Torneo: activeMatch.competition,
                        Estadio: activeMatch.stadium,
                        Titulares: `${starters.length} confirmados`,
                        Arbitro: activeMatch.refereeMain,
                      },
                    })
                  }
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 flex items-center gap-1.5 cursor-pointer"
                >
                  <QrCode className="w-3.5 h-3.5 text-sky-500" />
                  <span>QR Planilla</span>
                </button>
                <HelpInfoButton helpId="partidos.qr_planilla" label="QR Planilla" size="xs" />
              </div>

              <div className="inline-flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => void handleCopyWhatsAppBrief()}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 flex items-center gap-1.5 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5 text-emerald-500" />
                  <span>{copyFeedback ?? 'Copiar Parte WhatsApp'}</span>
                </button>
                <HelpInfoButton helpId="partidos.whatsapp_brief" label="Copiar Parte WhatsApp" size="xs" />
              </div>

              <div className="inline-flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => setShowPenalties((v) => !v)}
                  className={`px-3 py-1.5 rounded-lg border flex items-center gap-1.5 cursor-pointer ${
                    showPenalties || activeMatch.phase === 'Penales'
                      ? 'border-amber-500 bg-amber-500/10 text-amber-500 font-semibold'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <Target className="w-3.5 h-3.5" />
                  <span>Tanda Penales</span>
                </button>
                <HelpInfoButton helpId="partidos.tanda_penales" label="Tanda Penales" size="xs" />
              </div>

              <div className="inline-flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => navigateTo('gemelo_digital_simulador')}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Cpu className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Simular en Gemelo What-If</span>
                </button>
                <HelpInfoButton helpId="partidos.gemelo_sim" label="Simular en Gemelo What-If" size="xs" />
              </div>

              <div className="inline-flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => void handleSyncMatchToConvocatoria(false)}
                  className="px-3 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>{convocatoriaSyncMsg ?? 'Sincronizar Convocatoria'}</span>
                </button>
                <HelpInfoButton helpId="partidos.sync_convocatoria" label="Sincronizar Convocatoria" size="xs" />
              </div>
            </div>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => void handleSyncToInstitution()}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{syncMessage ?? 'Guardar & Sincronizar Acta'}</span>
              </button>
              <HelpInfoButton helpId="partidos.guardar_acta" label="Guardar y Sincronizar Acta" size="xs" />
            </div>
          </div>
        </div>
      ) : (
        <div className="p-8 sp-neon-card text-center space-y-3">
          <p className="text-sm font-semibold">No hay partidos registrados todavía</p>
          <button
            type="button"
            onClick={() => setNewMatchOpen(true)}
            className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 text-xs font-semibold cursor-pointer"
          >
            Programar Primer Partido
          </button>
        </div>
      )}

      {/* Workspace Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-2">
        {[
          { id: 'competencias', helpId: 'partidos.tab_competencias', label: '1. Competencias & Torneos', icon: Trophy },
          { id: 'envivo', helpId: 'partidos.tab_envivo', label: '2. Centro en Vivo & Mapa xG', icon: Activity },
          { id: 'alineacion', helpId: 'partidos.tab_alineacion', label: 'Convocatoria & 11 Titulares', icon: Compass },
          { id: 'evaluacion', helpId: 'partidos.tab_evaluacion', label: 'Rendimiento & Puntajes DT', icon: Award },
          { id: 'logistica', helpId: 'partidos.tab_logistica', label: 'Rival & Árbitros', icon: Shield },
          { id: 'tabla', helpId: 'partidos.tab_tabla', label: 'Tabla en Vivo & Goleadores', icon: Trophy },
          { id: 'historial', helpId: 'partidos.tab_historial', label: `Historial Temporada (${filteredMatches.length})`, icon: Calendar },
          { id: 'ax03_partido', helpId: 'partidos.tab_ax03', label: 'Gestión DT Partido (3.8)', icon: ClipboardCheck },
          { id: 'ax06_nutri', helpId: 'partidos.tab_ax06', label: 'Nutrición & Hidratación Partido (6.4)', icon: Activity },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <div key={tab.id} className="inline-flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab(tab.id as PartidosTab)}
                className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-emerald-500 text-slate-950 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
              <HelpInfoButton helpId={tab.helpId} label={tab.label} size="xs" />
            </div>
          );
        })}
      </div>

      {/* TAB 0: COMPETENCIAS & TORNEOS */}
      {activeTab === 'competencias' && (
        <div className="space-y-4">
          <div className="p-5 sp-neon-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-amber-500" />
                  <span>Competencias Creadas, Fixture y Tablas de Posiciones</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Torneos y ligas del club vinculados directamente al fixture y partidos oficiales.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigateTo('torneos_fixture')}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Trophy className="w-4 h-4" />
                  <span>Torneos &amp; Fixture Pro</span>
                </button>
                <button
                  type="button"
                  onClick={() => setNewMatchOpen(true)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ Programar Partido</span>
                </button>
              </div>
            </div>

            {torneoStore.tournaments.length === 0 ? (
              <div className="p-8 text-center rounded-xl border border-dashed border-slate-700 space-y-3">
                <p className="text-sm text-slate-400">No hay competencias o torneos creados aún.</p>
                <button
                  type="button"
                  onClick={() => navigateTo('torneos_fixture')}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Crear competencia en Torneos &amp; Fixture
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {torneoStore.tournaments.map((torneo) => (
                  <div key={torneo.id} className="p-4 rounded-xl border border-slate-800 bg-slate-900/60 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-amber-500/15 text-amber-400">
                        {torneo.format} · {torneo.status}
                      </span>
                      <span className="text-xs font-mono text-slate-400">{torneo.discipline}</span>
                    </div>
                    <div>
                      <h4 className="font-display text-sm font-bold">{torneo.name}</h4>
                      <p className="text-xs text-slate-400">{torneo.category} · {torneo.teams.length} equipos</p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                      <button
                        type="button"
                        onClick={() => setActiveTab('tabla')}
                        className="text-xs font-semibold text-emerald-400 hover:underline cursor-pointer"
                      >
                        Ver Tabla de Posiciones ({computeProStandings(torneo).length})
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateTo('torneos_fixture')}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
                      >
                        Ver Fixture
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 1: CENTRO EN VIVO & INCIDENCIAS */}
      {activeMatch && activeTab === 'envivo' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Left: Event Logger & Chronological Timeline */}
          <div className="xl:col-span-7 p-5 sp-neon-card space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-500" />
                <span>Cronología &amp; Registro de Incidencias</span>
                <HelpInfoButton helpId="partidos.cronologia" label="Cronología e Incidencias" size="xs" />
              </h3>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                {activeMatch.events.length} eventos registrados
              </span>
            </div>

            {/* Quick Event Form */}
            <form
              onSubmit={handleLogEvent}
              className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {(Object.keys(EVENT_TYPE_META) as MatchEventType[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setEventType(t)}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border cursor-pointer text-left truncate ${
                      eventType === t
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500'
                        : 'border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    {EVENT_TYPE_META[t].label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="sm:col-span-2">
                  <label className="text-[10px] font-mono text-slate-500 block mb-1">Minuto</label>
                  <input
                    type="number"
                    min={1}
                    max={125}
                    value={eventMinuteInput}
                    onChange={(e) => setEventMinuteInput(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono tabular-nums"
                  />
                </div>

                <div className="sm:col-span-5">
                  <label className="text-[10px] font-mono text-slate-500 block mb-1">
                    {eventType === 'gol_rival'
                      ? 'Autor Rival'
                      : eventType === 'cambio'
                      ? 'Jugador que Sale'
                      : 'Protagonista'}
                  </label>
                  {eventType === 'gol_rival' ? (
                    <input
                      type="text"
                      value={eventPlayer}
                      onChange={(e) => setEventPlayer(e.target.value)}
                      placeholder="Ej. Rival #9"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                    />
                  ) : (
                    <select
                      value={eventPlayer}
                      onChange={(e) => setEventPlayer(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                    >
                      {activeMatch.squad
                        .filter((p) => p.role !== 'no_convocado')
                        .map((p) => (
                          <option key={p.id} value={p.name}>
                            #{p.shirtNumber} {p.name} ({p.role === 'titular' ? 'Tit' : 'Sup'})
                          </option>
                        ))}
                    </select>
                  )}
                </div>

                <div className="sm:col-span-5">
                  <label className="text-[10px] font-mono text-slate-500 block mb-1">
                    {eventType === 'cambio'
                      ? 'Jugador que Entra'
                      : eventType === 'gol'
                      ? 'Asistencia (opcional)'
                      : 'Detalle / Referencia'}
                  </label>
                  {eventType === 'cambio' || eventType === 'gol' ? (
                    <select
                      value={eventSecondary}
                      onChange={(e) => setEventSecondary(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                    >
                      <option value="">Ninguno</option>
                      {activeMatch.squad
                        .filter((p) => p.role !== 'no_convocado')
                        .map((p) => (
                          <option key={p.id} value={p.name}>
                            #{p.shirtNumber} {p.name}
                          </option>
                        ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={eventNote}
                      onChange={(e) => setEventNote(e.target.value)}
                      placeholder="Observación breve..."
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                    />
                  )}
                </div>
              </div>

              {(eventType === 'cambio' || eventType === 'gol') && (
                <input
                  type="text"
                  value={eventNote}
                  onChange={(e) => setEventNote(e.target.value)}
                  placeholder="Descripción de la jugada o motivo táctico del cambio..."
                  className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                />
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold cursor-pointer"
                >
                  Registrar Incidencia
                </button>
              </div>
            </form>

            {/* Chronological Events List */}
            {activeMatch.events.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">
                Sin incidencias registradas en este encuentro. Usá el panel superior para cargar goles, tarjetas o cambios.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {activeMatch.events.map((ev) => {
                  const meta = EVENT_TYPE_META[ev.type];
                  return (
                    <div
                      key={ev.id}
                      className="py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono font-bold tabular-nums w-10 text-slate-500 shrink-0">
                          {ev.minute}&apos;
                        </span>
                        <span className={`font-mono font-bold text-[11px] w-20 shrink-0 ${meta.tone}`}>
                          {meta.short}
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold truncate">
                            {ev.playerName}
                            {ev.secondaryPlayerName && (
                              <span className="font-normal text-slate-500">
                                {ev.type === 'cambio'
                                  ? ` → entra ${ev.secondaryPlayerName}`
                                  : ` (Asist: ${ev.secondaryPlayerName})`}
                              </span>
                            )}
                          </p>
                          {ev.note && <p className="text-[11px] text-slate-500 truncate">{ev.note}</p>}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteEvent(ev)}
                        title="Eliminar incidencia"
                        className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Live Stats Steppers & Momentum Chart */}
          <div className="xl:col-span-5 space-y-5">
            <div className="p-5 sp-neon-card space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-sky-500" />
                  <span>Estadísticas de Partido</span>
                </h3>
                <span className="font-mono text-[11px] text-slate-500">
                  {activeInstitution.crestInitials} vs {activeMatch.rivalName.slice(0, 12)}
                </span>
              </div>

              {/* Possession slider */}
              <div className="space-y-1">
                <div className="flex justify-between font-mono tabular-nums">
                  <span className="text-emerald-500 font-bold">{activeMatch.stats.possessionHome}%</span>
                  <span className="text-slate-500 font-sans">Posesión de Balón</span>
                  <span className="font-bold">{100 - activeMatch.stats.possessionHome}%</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={80}
                  value={activeMatch.stats.possessionHome}
                  onChange={(e) =>
                    updateActiveMatch({
                      stats: { ...activeMatch.stats, possessionHome: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-emerald-500"
                />
              </div>

              {(
                [
                  { label: 'Remates Totales', kH: 'shotsHome', kA: 'shotsAway' },
                  { label: 'Remates al Arco', kH: 'shotsOnTargetHome', kA: 'shotsOnTargetAway' },
                  { label: 'Córners', kH: 'cornersHome', kA: 'cornersAway' },
                  { label: 'Faltas Cometidas', kH: 'foulsHome', kA: 'foulsAway' },
                ] as const
              ).map((row) => {
                const vH = activeMatch.stats[row.kH];
                const vA = activeMatch.stats[row.kA];
                const total = Math.max(1, vH + vA);
                const pctH = Math.round((vH / total) * 100);
                return (
                  <div key={row.label} className="space-y-1">
                    <div className="flex items-center justify-between font-mono tabular-nums">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateActiveMatch({
                              stats: { ...activeMatch.stats, [row.kH]: Math.max(0, vH - 1) },
                            })
                          }
                          className="w-5 h-5 rounded border border-slate-200 dark:border-slate-800 cursor-pointer"
                        >
                          -
                        </button>
                        <span className="font-bold text-emerald-500 w-5 text-center">{vH}</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateActiveMatch({
                              stats: { ...activeMatch.stats, [row.kH]: vH + 1 },
                            })
                          }
                          className="w-5 h-5 rounded border border-slate-200 dark:border-slate-800 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                      <span className="font-sans text-slate-500">{row.label}</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateActiveMatch({
                              stats: { ...activeMatch.stats, [row.kA]: Math.max(0, vA - 1) },
                            })
                          }
                          className="w-5 h-5 rounded border border-slate-200 dark:border-slate-800 cursor-pointer"
                        >
                          -
                        </button>
                        <span className="font-bold w-5 text-center">{vA}</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateActiveMatch({
                              stats: { ...activeMatch.stats, [row.kA]: vA + 1 },
                            })
                          }
                          className="w-5 h-5 rounded border border-slate-200 dark:border-slate-800 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex">
                      <div className="bg-emerald-500 h-full" style={{ width: `${pctH}%` }} />
                    </div>
                  </div>
                );
              })}

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 font-mono tabular-nums">
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <span className="font-sans text-slate-500">Precisión Pase</span>
                  <span className="font-bold text-sky-500">{activeMatch.stats.passAccuracyHome}%</span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <span className="font-sans text-slate-500">Recup. Altas</span>
                  <span className="font-bold text-emerald-500">{activeMatch.stats.highRecoveriesHome}</span>
                </div>
              </div>
            </div>

            {/* Momentum Chart */}
            <div className="p-5 sp-neon-card space-y-2">
              <h3 className="text-sm font-semibold">Flujo de Presión por Tramo (15&apos;)</h3>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={momentumData} margin={{ top: 6, right: 6, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} />
                    <XAxis dataKey="tramo" tick={{ fill: chartTextColor, fontSize: 10 }} />
                    <YAxis tick={{ fill: chartTextColor, fontSize: 10 }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="local" name={activeInstitution.crestInitials} fill="#2E8B6D" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="rival" name="Rival" fill="#64748b" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* FIFA Substitutions Control & Caution Watch */}
          <div className="xl:col-span-5 p-5 sp-neon-card space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Control Reglamentario FIFA</h3>
              <span className="font-mono text-emerald-500 font-semibold tabular-nums">
                {activeMatch.subsUsed ?? 0}/5 cambios · {activeMatch.subWindowsUsed ?? 0}/3 ventanas
              </span>
            </div>
            <p className="text-slate-500 dark:text-slate-400">
              Las sustituciones en entretiempo (ET) no consumen ventana reglamentaria.
            </p>
            <div className="space-y-1.5 pt-1">
              <p className="text-[11px] font-mono text-amber-500">Alerta de Amarillas / Riesgo de Expulsión</p>
              {activeMatch.squad.filter((p) => p.role === 'titular' && p.yellowCards > 0).length === 0 ? (
                <p className="text-[11px] text-slate-500">Sin titulares amonestados actualmente.</p>
              ) : (
                activeMatch.squad
                  .filter((p) => p.role === 'titular' && p.yellowCards > 0)
                  .map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between p-2 rounded-lg border border-amber-500/30 bg-amber-500/5"
                    >
                      <span>
                        #{p.shirtNumber} {p.name} ({p.position}) · {p.yellowCards} amarilla(s)
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEventType('cambio');
                          setEventPlayer(p.name);
                          if (bench[0]) setEventSecondary(bench[0].name);
                        }}
                        className="text-[11px] font-semibold text-emerald-500 hover:underline cursor-pointer"
                      >
                        Preparar cambio
                      </button>
                    </div>
                  ))
              )}
            </div>
          </div>

          {/* Interactive Shot Map & Geometric xG */}
          <div className="xl:col-span-7 p-5 sp-neon-card space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold flex items-center gap-2">
                  <Crosshair className="w-4 h-4 text-emerald-500" />
                  <span>Mapa Interactivo de Remates &amp; xG</span>
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Hacé clic en el campo de ataque para registrar un disparo y calcular su xG por ángulo y distancia
                </p>
              </div>
              <button
                type="button"
                onClick={() => updateActiveMatch({ shotsMap: [] })}
                className="text-[11px] text-slate-400 hover:text-rose-500 cursor-pointer"
              >
                Limpiar Mapa
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="flex rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShotTeam('home')}
                  className={`flex-1 py-1.5 font-semibold cursor-pointer ${
                    shotTeam === 'home' ? 'bg-emerald-500 text-slate-950' : 'text-slate-500'
                  }`}
                >
                  {activeInstitution.crestInitials}
                </button>
                <button
                  type="button"
                  onClick={() => setShotTeam('away')}
                  className={`flex-1 py-1.5 font-semibold cursor-pointer ${
                    shotTeam === 'away' ? 'bg-rose-500 text-white' : 'text-slate-500'
                  }`}
                >
                  Rival
                </button>
              </div>

              <select
                value={shotOutcome}
                onChange={(e) => setShotOutcome(e.target.value as ShotRecord['outcome'])}
                className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
              >
                <option value="gol">Gol</option>
                <option value="al_arco">Al Arco (Atajada)</option>
                <option value="desviado">Desviado / Palo</option>
                <option value="bloqueado">Bloqueado</option>
              </select>

              <select
                value={shotShooter}
                onChange={(e) => setShotShooter(e.target.value)}
                disabled={shotTeam === 'away'}
                className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 disabled:opacity-50"
              >
                <option value="">Rematador (Nuestro Club)</option>
                {starters.map((p) => (
                  <option key={p.id} value={p.name}>
                    #{p.shirtNumber} {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative aspect-[16/9] w-full rounded-xl overflow-hidden border border-emerald-500/30 bg-emerald-950">
              <svg viewBox="0 0 100 62" onClick={handleShotMapClick} className="w-full h-full block cursor-crosshair">
                <rect x="0" y="0" width="100" height="62" fill="#064e3b" />
                {[0, 20, 40, 60, 80].map((s) => (
                  <rect key={s} x={s} y="0" width="10" height="62" fill="#065f46" opacity="0.45" />
                ))}
                {/* Attacking Half Pitch Lines (Goal at Top) */}
                <rect x="3" y="3" width="94" height="56" fill="none" stroke="#a7f3d0" strokeWidth="0.45" opacity="0.6" />
                <rect x="43" y="1" width="14" height="2" fill="none" stroke="#ffffff" strokeWidth="0.6" />
                <rect x="22" y="3" width="56" height="24" fill="none" stroke="#a7f3d0" strokeWidth="0.45" opacity="0.6" />
                <rect x="36" y="3" width="28" height="9" fill="none" stroke="#a7f3d0" strokeWidth="0.45" opacity="0.6" />
                <circle cx="50" cy="18" r="0.6" fill="#a7f3d0" />
                <path d="M 38 27 A 15 15 0 0 0 62 27" fill="none" stroke="#a7f3d0" strokeWidth="0.45" opacity="0.6" />

                {(activeMatch.shotsMap ?? []).map((sh) => {
                  const cx = sh.x;
                  const cy = (sh.y / 100) * 62;
                  const r = 1.4 + sh.xg * 2.8;
                  const fill =
                    sh.outcome === 'gol'
                      ? '#2E8B6D'
                      : sh.team === 'away'
                      ? '#C83246'
                      : sh.outcome === 'al_arco'
                      ? '#3B7DDD'
                      : '#C68A32';
                  return (
                    <g key={sh.id}>
                      <circle cx={cx} cy={cy} r={r} fill={fill} opacity={0.85} stroke="#ffffff" strokeWidth="0.4" />
                      <title>{`${sh.minute}' · ${sh.playerName} (${sh.outcome}) · xG ${sh.xg}`}</title>
                    </g>
                  );
                })}
              </svg>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 font-mono tabular-nums">
              <span>Verde: Gol · Azul: Al arco · Ámbar: Desviado · Rojo: Rival</span>
              <span>{(activeMatch.shotsMap ?? []).length} remates mapeados</span>
            </div>
          </div>

          {/* Interactive Penalty Shootout Panel */}
          {(showPenalties || activeMatch.phase === 'Penales') && (
            <div className="xl:col-span-12 p-5 rounded-xl border border-amber-500/40 bg-white dark:bg-slate-900/75 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold">Tanda de Penales Oficial</h3>
                  <p className="text-slate-500 dark:text-slate-400">
                    Tocá cada ejecución para alternar entre Pendiente, Convertido y Errado/Atajado
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAddSuddenDeathRound}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-amber-500 font-semibold cursor-pointer"
                  >
                    + Muerte Súbita
                  </button>
                  <button
                    type="button"
                    onClick={() => updateActiveMatch({ penalties: createDefaultPenaltyShootout(activeMatch.squad) })}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    Reiniciar Tanda
                  </button>
                </div>
              </div>

              {(() => {
                const kicks = activeMatch.penalties?.length
                  ? activeMatch.penalties
                  : createDefaultPenaltyShootout(activeMatch.squad);
                const rounds = Array.from(new Set(kicks.map((k) => k.round))).sort((a, b) => a - b);
                const homePen = kicks.filter((k) => k.team === 'home' && k.result === 'scored').length;
                const awayPen = kicks.filter((k) => k.team === 'away' && k.result === 'scored').length;

                return (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between px-4 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono font-bold text-sm tabular-nums">
                      <span className="text-emerald-500">{activeInstitution.name}: {homePen}</span>
                      <span className="text-slate-400">PENALES</span>
                      <span>{activeMatch.rivalName}: {awayPen}</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {(['home', 'away'] as const).map((side) => (
                        <div key={side} className="space-y-1.5">
                          <p className="font-semibold text-[11px] font-mono text-slate-500">
                            {side === 'home' ? activeInstitution.name : activeMatch.rivalName}
                          </p>
                          <div className="grid grid-cols-5 gap-1.5">
                            {rounds.map((r) => {
                              const kick = kicks.find((k) => k.round === r && k.team === side);
                              const res = kick?.result ?? 'pending';
                              return (
                                <button
                                  key={`${side}_${r}`}
                                  type="button"
                                  onClick={() => handleTogglePenaltyKick(r, side)}
                                  className={`p-2 rounded-lg border text-center cursor-pointer transition-colors ${
                                    res === 'scored'
                                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500 font-bold'
                                      : res === 'missed'
                                      ? 'border-rose-500 bg-rose-500/15 text-rose-500 font-bold'
                                      : 'border-slate-200 dark:border-slate-800 text-slate-500'
                                  }`}
                                >
                                  <div className="text-[10px] font-mono">#{r}</div>
                                  <div className="text-[11px] truncate">{kick?.taker.split(' ').slice(-1)[0]}</div>
                                  <div className="text-[10px] mt-0.5">
                                    {res === 'scored' ? 'GOL' : res === 'missed' ? 'ERRÓ' : '—'}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: CONVOCATORIA, 11 TITULARES & PIZARRA */}
      {activeMatch && activeTab === 'alineacion' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Tactical Pitch */}
          <div className="xl:col-span-5 p-5 sp-neon-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold">11 Titulares en Campo</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {swapStarterId
                    ? 'Hacé clic en otro jugador o suplente para intercambiar posiciones'
                    : 'Tocá un jugador para intercambiar puesto con otro o con el banco'}
                </p>
              </div>

              <select
                value={activeMatch.formation}
                onChange={(e) => updateActiveMatch({ formation: e.target.value as MatchFormation })}
                className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono font-semibold"
              >
                {(['4-3-3', '4-4-2', '3-5-2', '4-2-3-1', '5-3-2'] as MatchFormation[]).map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden border border-emerald-500/30 bg-emerald-950">
              <svg viewBox="0 0 100 62.5" className="w-full h-full block">
                <rect x="0" y="0" width="100" height="62.5" fill="#064e3b" />
                {[0, 20, 40, 60, 80].map((stripe) => (
                  <rect key={stripe} x={stripe} y="0" width="10" height="62.5" fill="#065f46" opacity="0.45" />
                ))}
                <rect x="2" y="2" width="96" height="58.5" fill="none" stroke="#a7f3d0" strokeWidth="0.4" opacity="0.55" />
                <line x1="50" y1="2" x2="50" y2="60.5" stroke="#a7f3d0" strokeWidth="0.4" opacity="0.55" />
                <circle cx="50" cy="31.25" r="8.5" fill="none" stroke="#a7f3d0" strokeWidth="0.4" opacity="0.55" />
                <rect x="2" y="15.5" width="13.5" height="31.5" fill="none" stroke="#a7f3d0" strokeWidth="0.4" opacity="0.55" />
                <rect x="84.5" y="15.5" width="13.5" height="31.5" fill="none" stroke="#a7f3d0" strokeWidth="0.4" opacity="0.55" />
              </svg>

              {FORMATION_LAYOUTS[activeMatch.formation].map((slot, idx) => {
                const player = starters[idx];
                if (!player) return null;
                const isSelected = swapStarterId === player.id;
                return (
                  <button
                    key={player.id}
                    type="button"
                    onClick={() => handlePitchNodeClick(player)}
                    style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-0.5 cursor-pointer group"
                  >
                    <div
                      className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-[11px] font-mono font-bold shadow-md tabular-nums transition-transform group-hover:scale-110 ${
                        isSelected
                          ? 'bg-amber-400 border-white text-slate-950 scale-110'
                          : player.position === 'ARQ'
                          ? 'bg-sky-500 border-white text-slate-950'
                          : 'bg-emerald-500 border-white text-slate-950'
                      }`}
                    >
                      {player.shirtNumber}
                    </div>
                    <span className="text-[9px] font-semibold text-white bg-slate-950/80 px-1.5 rounded whitespace-nowrap max-w-20 truncate">
                      {player.name.split(' ').slice(-1)[0]}
                      {player.goals > 0 ? ` (${player.goals}G)` : ''}
                      {player.yellowCards > 0 ? ' [TA]' : ''}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Pre-match Operational Checklist */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold flex items-center gap-1.5">
                  <ClipboardCheck className="w-4 h-4 text-emerald-500" />
                  Checklist Operativo Pre-Partido
                </span>
                <span className="font-mono font-semibold text-emerald-500 tabular-nums">{checklistPct}%</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {CHECKLIST_ITEMS.map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <input
                      type="checkbox"
                      checked={activeMatch.checklist[item.key]}
                      onChange={() =>
                        updateActiveMatch({
                          checklist: {
                            ...activeMatch.checklist,
                            [item.key]: !activeMatch.checklist[item.key],
                          },
                        })
                      }
                      className="accent-emerald-500"
                    />
                    <span className="text-[11px]">{item.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Full Squad Call-Up Table */}
          <div className="xl:col-span-7 p-5 sp-neon-card space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold flex items-center gap-2">
                  <Users className="w-4 h-4 text-emerald-500" />
                  <span>Lista de Convocados ({starters.length} Titulares · {bench.length} Suplentes)</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Hacé clic en un suplente para intercambiarlo si ya seleccionaste un titular, o cambiá su estado directamente
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => void handleSyncMatchToConvocatoria(true)}
                  className="px-2.5 py-1 rounded-md border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-xs font-medium text-emerald-500 cursor-pointer whitespace-nowrap shrink-0"
                >
                  Publicar en Convocatorias
                </button>
                <button
                  type="button"
                  onClick={() => updateActiveMatch({ squad: buildMatchSquadFromPersonas(institutionPersonas) })}
                  className="text-xs text-emerald-500 hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  Sincronizar Plantel Real
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-500">
                    <th className="py-2 pr-2">#</th>
                    <th className="py-2 pr-3">Futbolista</th>
                    <th className="py-2 pr-3">Pos</th>
                    <th className="py-2 pr-3">Apto Médico</th>
                    <th className="py-2 text-right">Convocatoria</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {activeMatch.squad.map((player) => {
                    const selectedForSwap = swapStarterId === player.id;
                    return (
                      <tr
                        key={player.id}
                        className={`${
                          selectedForSwap
                            ? 'bg-amber-500/10'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                        }`}
                      >
                        <td className="py-2 pr-2 font-mono text-slate-400 tabular-nums">{player.shirtNumber}</td>
                        <td className="py-2 pr-3 font-medium">
                          <button
                            type="button"
                            onClick={() => handlePitchNodeClick(player)}
                            className="text-left hover:text-emerald-500 cursor-pointer flex items-center gap-1.5"
                          >
                            <span>{player.name}</span>
                            {swapStarterId && swapStarterId !== player.id && (
                              <ArrowRightLeft className="w-3 h-3 text-amber-500" />
                            )}
                          </button>
                        </td>
                        <td className="py-2 pr-3 font-mono text-slate-500">{player.position}</td>
                        <td className="py-2 pr-3">
                          <span
                            className={`text-[11px] font-medium ${
                              player.medicalOk ? 'text-emerald-500' : 'text-rose-500'
                            }`}
                          >
                            {player.medicalOk ? 'Habilitado' : 'Observado'}
                          </span>
                        </td>
                        <td className="py-2 text-right">
                          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
                            {(
                              [
                                { id: 'titular', label: 'Titular' },
                                { id: 'suplente', label: 'Supl.' },
                                { id: 'no_convocado', label: 'Fuera' },
                              ] as Array<{ id: MatchPlayerSlot['role']; label: string }>
                            ).map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => handleSetPlayerRole(player.id, opt.id)}
                                className={`px-2 py-1 text-[11px] cursor-pointer ${
                                  player.role === opt.id
                                    ? 'bg-emerald-500 text-slate-950 font-semibold'
                                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: RENDIMIENTO & PUNTAJES DT */}
      {activeMatch && activeTab === 'evaluacion' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-8 p-5 sp-neon-card space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold">Boletín Individual &amp; Calificación Post-Partido</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Ajustá minutos y puntaje (1.0 – 10.0) de los jugadores participantes
                </p>
              </div>
              {mvpPlayer && (
                <span className="text-xs font-semibold text-amber-500 flex items-center gap-1.5">
                  <Award className="w-4 h-4" />
                  MVP: {mvpPlayer.name} ({mvpPlayer.rating.toFixed(1)})
                </span>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-500">
                    <th className="py-2 pr-2">#</th>
                    <th className="py-2 pr-3">Jugador</th>
                    <th className="py-2 pr-3">Min</th>
                    <th className="py-2 pr-3 text-center">G / A</th>
                    <th className="py-2 pr-3">Nota Técnica</th>
                    <th className="py-2 text-right">Puntaje</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {activeMatch.squad
                    .filter((p) => p.role !== 'no_convocado')
                    .map((player) => (
                      <tr key={player.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-2 pr-2 font-mono text-slate-400 tabular-nums">{player.shirtNumber}</td>
                        <td className="py-2 pr-3 font-medium">
                          {player.name}
                          <span className="text-[10px] font-mono text-slate-400 ml-1.5">{player.position}</span>
                        </td>
                        <td className="py-2 pr-3">
                          <input
                            type="number"
                            min={0}
                            max={120}
                            value={player.minutesPlayed}
                            onChange={(e) => {
                              const val = Math.max(0, Math.min(120, Number(e.target.value)));
                              updateActiveMatch({
                                squad: activeMatch.squad.map((p) =>
                                  p.id === player.id ? { ...p, minutesPlayed: val } : p
                                ),
                              });
                            }}
                            className="w-14 px-2 py-1 rounded bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono tabular-nums"
                          />
                        </td>
                        <td className="py-2 pr-3 text-center font-mono tabular-nums">
                          {player.goals} / {player.assists}
                        </td>
                        <td className="py-2 pr-3">
                          <input
                            type="text"
                            value={player.note ?? ''}
                            onChange={(e) => {
                              const val = e.target.value;
                              updateActiveMatch({
                                squad: activeMatch.squad.map((p) =>
                                  p.id === player.id ? { ...p, note: val } : p
                                ),
                              });
                            }}
                            placeholder="Observación táctica o física..."
                            className="w-full min-w-36 px-2 py-1 rounded bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                          />
                        </td>
                        <td className="py-2 text-right">
                          <input
                            type="number"
                            min={1}
                            max={10}
                            step={0.1}
                            value={player.rating}
                            onChange={(e) => {
                              const val = Math.max(1, Math.min(10, Number(e.target.value)));
                              updateActiveMatch({
                                squad: activeMatch.squad.map((p) =>
                                  p.id === player.id ? { ...p, rating: val } : p
                                ),
                              });
                            }}
                            className="w-16 px-2 py-1 rounded bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono font-bold text-right tabular-nums text-emerald-500"
                          />
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right: Line Ratings Chart & Cross-Module Actions */}
          <div className="xl:col-span-4 space-y-5">
            <div className="p-5 sp-neon-card space-y-3">
              <h3 className="text-sm font-semibold">Rendimiento Promedio por Línea</h3>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={lineRatingsData} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} />
                    <XAxis dataKey="linea" tick={{ fill: chartTextColor, fontSize: 11 }} />
                    <YAxis domain={[0, 10]} tick={{ fill: chartTextColor, fontSize: 11 }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="promedio" name="Puntaje" radius={[4, 4, 0, 0]}>
                      {lineRatingsData.map((entry) => (
                        <Cell
                          key={entry.linea}
                          fill={entry.promedio >= 7.5 ? '#2E8B6D' : entry.promedio >= 6.5 ? '#3B7DDD' : '#C68A32'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="p-5 sp-neon-card space-y-3 text-xs">
              <h3 className="text-sm font-semibold">Conclusión Post-Partido DT</h3>
              <textarea
                rows={4}
                value={activeMatch.postMatchSummary}
                onChange={(e) => updateActiveMatch({ postMatchSummary: e.target.value })}
                placeholder="Síntesis táctica del partido, ajustes para el próximo microciclo..."
                className="w-full p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
              />
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await createModuleItem({
                      moduleId: 'cuaderno_dt',
                      areaId: 'area_tactica',
                      title: `Post-Partido ${activeMatch.matchdayLabel} vs ${activeMatch.rivalName}`,
                      subtitle:
                        activeMatch.postMatchSummary ||
                        `Resultado ${activeMatch.homeScore}-${activeMatch.awayScore} · ${activeMatch.formation}`,
                      category: activeMatch.category,
                      status: 'Registrado',
                      metricValue: `${activeMatch.homeScore}-${activeMatch.awayScore}`,
                      dateStr: activeMatch.dateStr,
                    });
                    navigateWithContext({
                      targetModuleId: 'cuaderno_dt',
                      categoryId: activeMatch.category,
                    });
                  }}
                  className="w-full py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-emerald-500 text-left font-medium flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <BookOpen className="w-3.5 h-3.5 text-emerald-500" />
                    Enviar Síntesis a Cuaderno DT
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    navigateWithContext({
                      targetModuleId: 'videolab',
                      matchId: activeMatch.id,
                      rivalName: activeMatch.rivalName,
                      categoryId: activeMatch.category,
                      section: 'reproductor',
                    })
                  }
                  className="w-full py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-sky-500 text-left font-medium flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Film className="w-3.5 h-3.5 text-sky-500" />
                    Abrir Análisis de Video en VideoLab
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: RIVAL, ARBITRAJE & LOGÍSTICA */}
      {activeMatch && activeTab === 'logistica' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          {/* Rival & Tactical Gameplan */}
          <div className="p-5 sp-neon-card space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Target className="w-4 h-4 text-rose-500" />
                <span>Scouting del Rival &amp; Plan de Partido</span>
              </h3>
              {scoutingRivals.length > 0 && (
                <select
                  defaultValue=""
                  onChange={(e) => {
                    const found = scoutingRivals.find((r) => r.id === e.target.value);
                    if (!found) return;
                    updateActiveMatch({
                      rivalName: found.title.split('(')[0].trim(),
                      rivalKeyThreats: found.subtitle ?? '',
                    });
                  }}
                  className="px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[11px]"
                >
                  <option value="">Importar de Scouting...</option>
                  {scoutingRivals.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">Esquema del Rival</label>
                <select
                  value={activeMatch.rivalFormation}
                  onChange={(e) => updateActiveMatch({ rivalFormation: e.target.value as MatchFormation })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono"
                >
                  {(['4-3-3', '4-4-2', '3-5-2', '4-2-3-1', '5-3-2'] as MatchFormation[]).map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">Racha Reciente Rival</label>
                <input
                  type="text"
                  value={activeMatch.rivalForm}
                  onChange={(e) => updateActiveMatch({ rivalForm: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] text-slate-500 block mb-1">Amenazas y Jugadores Clave</label>
              <textarea
                rows={2}
                value={activeMatch.rivalKeyThreats}
                onChange={(e) => updateActiveMatch({ rivalKeyThreats: e.target.value })}
                className="w-full p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
              />
            </div>

            <div>
              <label className="text-[11px] text-slate-500 block mb-1">Plan Táctico Propio</label>
              <textarea
                rows={2}
                value={activeMatch.tacticalPlan}
                onChange={(e) => updateActiveMatch({ tacticalPlan: e.target.value })}
                className="w-full p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
              />
            </div>
          </div>

          {/* Referee, Venue & Multimedia */}
          <div className="p-5 sp-neon-card space-y-3">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Flag className="w-4 h-4 text-amber-500" />
              <span>Terna Arbitral, Sede &amp; Evidencia Multimedia</span>
            </h3>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">Árbitro Principal</label>
                <input
                  type="text"
                  value={activeMatch.refereeMain}
                  onChange={(e) => updateActiveMatch({ refereeMain: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">4° Árbitro / Planillero</label>
                <input
                  type="text"
                  value={activeMatch.refereeFourth}
                  onChange={(e) => updateActiveMatch({ refereeFourth: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">Asistente 1</label>
                <input
                  type="text"
                  value={activeMatch.refereeAssist1}
                  onChange={(e) => updateActiveMatch({ refereeAssist1: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">Asistente 2</label>
                <input
                  type="text"
                  value={activeMatch.refereeAssist2}
                  onChange={(e) => updateActiveMatch({ refereeAssist2: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="text-[11px] text-slate-500 flex items-center gap-1 mb-1">
                  <MapPin className="w-3 h-3" /> Estadio / Cancha
                </label>
                <input
                  type="text"
                  value={activeMatch.stadium}
                  onChange={(e) => updateActiveMatch({ stadium: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500 flex items-center gap-1 mb-1">
                  <CloudSun className="w-3 h-3" /> Clima
                </label>
                <select
                  value={activeMatch.weather}
                  onChange={(e) => updateActiveMatch({ weather: e.target.value as WeatherType })}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                >
                  {(['Despejado', 'Nublado', 'Lluvia', 'Calor Intenso', 'Viento'] as WeatherType[]).map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">Citación Vestuario</label>
                <input
                  type="time"
                  value={activeMatch.arrivalTime}
                  onChange={(e) => updateActiveMatch({ arrivalTime: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <MediaAttachmentUploader
                compact
                isDark={isDark}
                label="Adjuntar Foto, Video o GIF del partido"
                attachments={matchMedia}
                onChange={(next) => {
                  setMatchMedia(next);
                  saveEntityMedia(activeMatch.id, next);
                }}
              />
              <MediaAttachmentGallery entityId={activeMatch.id} compact />
            </div>
          </div>
        </div>
      )}

      {/* TAB: TABLA EN VIVO & GOLEADORES */}
      {activeTab === 'tabla' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-7 p-5 sp-neon-card space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold">Tabla de Posiciones Proyectada en Vivo</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Actualización instantánea según el marcador actual y los partidos disputados
                </p>
              </div>
              <span className="text-xs font-mono text-emerald-500 font-semibold">
                {activeMatch?.competition ?? 'Liga Metropolitana'}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-500">
                    <th className="py-2 pr-2">#</th>
                    <th className="py-2 pr-3">Club</th>
                    <th className="py-2 px-2 text-right">PJ</th>
                    <th className="py-2 px-2 text-right">G</th>
                    <th className="py-2 px-2 text-right">E</th>
                    <th className="py-2 px-2 text-right">P</th>
                    <th className="py-2 px-2 text-right">GF:GC</th>
                    <th className="py-2 px-2 text-right">DG</th>
                    <th className="py-2 pl-2 text-right">PTS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-mono tabular-nums">
                  {liveStandings.map((row) => (
                    <tr
                      key={row.team}
                      className={
                        row.isClub
                          ? 'bg-emerald-500/10 font-semibold'
                          : row.isRival
                          ? 'bg-amber-500/10'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }
                    >
                      <td className="py-2.5 pr-2 text-slate-500">{row.pos}</td>
                      <td className="py-2.5 pr-3 font-sans">
                        {row.team}
                        {row.isClub && <span className="text-[10px] font-mono text-emerald-500 ml-1.5">(Nosotros)</span>}
                        {row.isRival && <span className="text-[10px] font-mono text-amber-500 ml-1.5">(Rival Hoy)</span>}
                      </td>
                      <td className="py-2.5 px-2 text-right">{row.pj}</td>
                      <td className="py-2.5 px-2 text-right">{row.g}</td>
                      <td className="py-2.5 px-2 text-right">{row.e}</td>
                      <td className="py-2.5 px-2 text-right">{row.p}</td>
                      <td className="py-2.5 px-2 text-right">
                        {row.gf}:{row.gc}
                      </td>
                      <td className={`py-2.5 px-2 text-right ${row.dg >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                        {row.dg >= 0 ? `+${row.dg}` : row.dg}
                      </td>
                      <td className="py-2.5 pl-2 text-right font-bold">{row.pts}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="xl:col-span-5 p-5 sp-neon-card space-y-3">
            <div>
              <h3 className="text-sm font-semibold">Líderes Estadísticos del Plantel</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Acumulado de goles, asistencias, minutos y promedio de calificación
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-500">
                    <th className="py-2 pr-3">Futbolista</th>
                    <th className="py-2 px-2 text-right">Min</th>
                    <th className="py-2 px-2 text-right">G</th>
                    <th className="py-2 px-2 text-right">A</th>
                    <th className="py-2 pl-2 text-right">Prom.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-mono tabular-nums">
                  {seasonLeaders.slice(0, 10).map((pl) => (
                    <tr key={pl.name} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2 pr-3 font-sans font-medium">
                        {pl.name} <span className="text-[10px] font-mono text-slate-400">{pl.position}</span>
                      </td>
                      <td className="py-2 px-2 text-right text-slate-500">{pl.minutes}&apos;</td>
                      <td className="py-2 px-2 text-right font-bold text-emerald-500">{pl.goals}</td>
                      <td className="py-2 px-2 text-right text-sky-500">{pl.assists}</td>
                      <td className="py-2 pl-2 text-right font-semibold">{pl.avgRating.toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: HISTORIAL DE TEMPORADA */}
      {activeTab === 'historial' && (
        <div className="space-y-5">
          <div className="p-5 sp-neon-card space-y-3">
            <h3 className="text-sm font-semibold">Balance de Goles por Encuentro</h3>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={seasonChartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} />
                  <XAxis dataKey="partido" tick={{ fill: chartTextColor, fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fill: chartTextColor, fontSize: 11 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="gf" name="Goles a Favor" fill="#2E8B6D" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="gc" name="Goles en Contra" fill="#C83246" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="p-5 sp-neon-card space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Registro Completo de Partidos</h3>
              <span className="text-xs font-mono text-slate-500 tabular-nums">{filteredMatches.length} resultados</span>
            </div>

            {filteredMatches.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">
                No hay partidos que coincidan con el filtro seleccionado.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-500">
                      <th className="py-2 pr-3">Fecha</th>
                      <th className="py-2 pr-3">Competición</th>
                      <th className="py-2 pr-3">Rival</th>
                      <th className="py-2 pr-3">Categoría</th>
                      <th className="py-2 pr-3 text-center">Marcador</th>
                      <th className="py-2 pr-3">Estado</th>
                      <th className="py-2 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {filteredMatches.map((m) => (
                      <tr key={m.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-2.5 pr-3 font-mono text-slate-500 tabular-nums">
                          {m.dateStr} · {m.kickoffTime}
                        </td>
                        <td className="py-2.5 pr-3">
                          <span className="font-medium">{m.competition}</span>
                          <span className="text-slate-400"> · {m.matchdayLabel}</span>
                        </td>
                        <td className="py-2.5 pr-3 font-semibold">
                          {m.rivalName}
                          <span className="text-[11px] font-normal text-slate-500 ml-1.5">({m.venue})</span>
                        </td>
                        <td className="py-2.5 pr-3 text-slate-500">{m.category}</td>
                        <td className="py-2.5 pr-3 text-center font-mono font-bold tabular-nums">
                          {m.homeScore} – {m.awayScore}
                        </td>
                        <td className="py-2.5 pr-3">
                          <span
                            className={`font-mono text-[11px] font-semibold ${
                              m.phase === 'Final'
                                ? 'text-emerald-500'
                                : m.phase === 'Previa'
                                ? 'text-sky-500'
                                : 'text-amber-500'
                            }`}
                          >
                            {m.phase}
                          </span>
                        </td>
                        <td className="py-2.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedMatchId(m.id);
                                setActiveTab('envivo');
                              }}
                              className="px-2.5 py-1 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-semibold hover:bg-emerald-500/25 cursor-pointer"
                            >
                              Abrir
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDuplicateMatch(m)}
                              title="Crear partido revancha"
                              className="p-1 text-slate-400 hover:text-sky-500 cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => exportMatchActaPDF(m, activeInstitution.name)}
                              title="Exportar Acta PDF"
                              className="p-1 text-slate-400 hover:text-emerald-500 cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteMatch(m)}
                              title="Eliminar partido"
                              className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 7: GESTIÓN DE PARTIDOS DESDE EL ROL TÉCNICO (AX-03 3.8) */}
      {activeTab === 'ax03_partido' && (
        <Stage3CapabilityWorkbench
          defaultCategoryIds={['3.8', '3.3', '3.7']}
          lockedCapabilityCodes={[
            'AX-03-071',
            'AX-03-072',
            'AX-03-073',
            'AX-03-074',
            'AX-03-075',
            'AX-03-076',
            'AX-03-077',
            'AX-03-078',
            'AX-03-079',
            'AX-03-080',
            'AX-03-029',
            'AX-03-067',
          ]}
          showAuditMatrix={false}
          title="Gestión de Partidos desde el Rol Técnico"
          subtitle="Convocatoria con motivo técnico, titularidad/rotación, charla previa y entretiempo, ajustes tácticos, notas rápidas, evaluación de reemplazos, incidentes, debriefing y transferencia al microciclo."
        />
      )}

      {activeTab === 'ax06_nutri' && (
        <Stage6CapabilityWorkbench
          lockedCapabilityCodes={[
            'AX-06-031',
            'AX-06-032',
            'AX-06-033',
            'AX-06-034',
            'AX-06-039',
            'AX-06-049',
          ]}
          showAuditMatrix={false}
          compactMode={true}
          title="Estrategia Nutricional Pre/Intra/Post Competencia e Hidratación"
          subtitle="Comida previa, entretiempo, kit post-partido, pausas de hidratación y alergias operativas sin historia clínica privada."
        />
      )}

      {/* Modal: Nuevo Partido */}
      {newMatchOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateMatch}
            className="w-full max-w-lg p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-display font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span>Programar Nuevo Partido Oficial</span>
              </h3>
              <button
                type="button"
                onClick={() => setNewMatchOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">Club / Equipo Rival</label>
                <input
                  type="text"
                  required
                  value={newForm.rivalName}
                  onChange={(e) => setNewForm((f) => ({ ...f, rivalName: e.target.value }))}
                  placeholder="Ej. Atlético Central"
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">Competición / Torneo</label>
                <input
                  type="text"
                  value={newForm.competition}
                  onChange={(e) => setNewForm((f) => ({ ...f, competition: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">Instancia / Fecha</label>
                <input
                  type="text"
                  value={newForm.matchdayLabel}
                  onChange={(e) => setNewForm((f) => ({ ...f, matchdayLabel: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">Categoría</label>
                <select
                  value={newForm.category}
                  onChange={(e) => setNewForm((f) => ({ ...f, category: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                >
                  {Array.from(new Set([...categoryNames, 'Primera División'])).map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">Fecha</label>
                <input
                  type="date"
                  value={newForm.dateStr}
                  onChange={(e) => setNewForm((f) => ({ ...f, dateStr: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">Hora de Inicio</label>
                <input
                  type="time"
                  value={newForm.kickoffTime}
                  onChange={(e) => setNewForm((f) => ({ ...f, kickoffTime: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">Estadio / Sede</label>
                <input
                  type="text"
                  value={newForm.stadium}
                  onChange={(e) => setNewForm((f) => ({ ...f, stadium: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] text-slate-500 block mb-1">Condición</label>
                  <select
                    value={newForm.venue}
                    onChange={(e) => setNewForm((f) => ({ ...f, venue: e.target.value as MatchVenue }))}
                    className="w-full px-2 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                  >
                    <option value="Local">Local</option>
                    <option value="Visitante">Visitante</option>
                    <option value="Neutral">Neutral</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-slate-500 block mb-1">Sistema</label>
                  <select
                    value={newForm.formation}
                    onChange={(e) => setNewForm((f) => ({ ...f, formation: e.target.value as MatchFormation }))}
                    className="w-full px-2 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono"
                  >
                    {(['4-3-3', '4-4-2', '3-5-2', '4-2-3-1', '5-3-2'] as MatchFormation[]).map((fm) => (
                      <option key={fm} value={fm}>
                        {fm}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setNewMatchOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold cursor-pointer"
              >
                Crear Partido
              </button>
            </div>
          </form>
        </div>
      )}

      <Stage15CapabilityWorkbench
        lockedCapabilityCodes={['AX-15-045']}
        showAuditMatrix={false}
        compactMode={true}
        title="Historial de Combates (Bouts), Puntuación y Resultados Oficiales"
        subtitle="Registro por competidor de combates disputados, puntos a favor/contra, método de definición y récord en torneos."
      />
    </div>
  );
};
