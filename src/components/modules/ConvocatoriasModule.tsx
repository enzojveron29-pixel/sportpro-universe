import React, { useMemo, useState } from 'react';
import { BulkImportButton } from '../bulkImport/BulkImportButton';
import {
  AlertTriangle,
  ArrowRightLeft,
  Bot,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Download,
  ExternalLink,
  History,
  MapPin,
  MessageCircle,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Shirt,
  Smartphone,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { useSportPro } from '../../context/SportProContext';
import { useCentralPersonasRegistry } from '../../lib/personasFirestore';
import { useUnifiedCategoryRegistry } from '../../lib/unifiedCategorySync';
import { loadMatchSheets, MatchSheet } from '../../lib/partidosUtils';
import { getAttendanceStorageKey, StoredAttendanceSystem } from '../../lib/attendanceQuickSync';
import { SaludStoreState } from '../../lib/saludUtils';
import { CrimsonSectionBanner, NeonKpiCard } from './shared/NeonArenaCard';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { ClockTimeInput } from './shared/ClockTimeInput';
import {
  ConvocatoriaAttendanceOutcome,
  ConvocatoriaEventType,
  ConvocatoriaPlayerEntry,
  ConvocatoriaRecord,
  ConvocatoriaRsvpStatus,
  ConvocatoriaSelectionStatus,
  DEFAULT_WHATSAPP_CHECKLIST,
  DEFAULT_WHATSAPP_GREETING,
  DEFAULT_WHATSAPP_IMPORTANT,
  RSVP_STATUS_META,
  SELECTION_STATUS_META,
  SquadSuggestionCandidate,
  SquadSuggestionObjective,
  buildConvocatoriaEntriesFromPersonas,
  buildWhatsAppShareUrl,
  computeConvocatoriaControl,
  computePlayerConvocatoriaStats,
  computeSquadSuggestion,
  formatCategoryFirstCallupTitle,
  formatConvocatoriaWhatsApp,
  formatSpanishDateLabel,
  inferPlayerPosition,
  matchesPersonEntry,
  resolveEffectivePlayers,
  subtractMinutesFromHHMM,
} from '../../lib/convocatoriasPure';
import { useConvocatoriasRegistry } from '../../lib/convocatoriasFirestore';

type TabId = 'gestion' | 'jugador' | 'whatsapp' | 'historial';

function readSaludSnapshot(institutionId: string): Partial<SaludStoreState> {
  try {
    const raw = localStorage.getItem(`sportpro_salud_v2_${institutionId}`);
    return raw ? (JSON.parse(raw) as Partial<SaludStoreState>) : {};
  } catch {
    return {};
  }
}

function readAttendanceSnapshot(institutionId: string): StoredAttendanceSystem | null {
  try {
    const raw = localStorage.getItem(getAttendanceStorageKey(institutionId));
    return raw ? (JSON.parse(raw) as StoredAttendanceSystem) : null;
  } catch {
    return null;
  }
}

function downloadCsv(filename: string, rows: Array<Array<string | number>>) {
  const esc = (v: string | number) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = '\uFEFF' + rows.map((r) => r.map(esc).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const ConvocatoriasModule: React.FC = () => {
  const { activeInstitution, user, effectiveRole, moduleItems, theme } = useSportPro();
  const isDark = theme === 'dark';

  const { persons } = useCentralPersonasRegistry(
    activeInstitution.id,
    user,
    effectiveRole,
    moduleItems
  );
  const { categories, disciplines } = useUnifiedCategoryRegistry(activeInstitution.id);

  const {
    convocatorias,
    isStaff,
    upsertConvocatoria,
    removeConvocatoria,
    respondToConvocatoria,
  } = useConvocatoriasRegistry(
    activeInstitution.id,
    activeInstitution.name,
    user,
    effectiveRole,
    persons
  );

  const matchSheets = useMemo(
    () => loadMatchSheets(activeInstitution.id, moduleItems),
    [activeInstitution.id, moduleItems]
  );

  const [activeTab, setActiveTab] = useState<TabId>(() =>
    effectiveRole === 'Atleta/Deportista' || effectiveRole === 'Alumno' ? 'jugador' : 'gestion'
  );
  const [selectedId, setSelectedId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSelection, setFilterSelection] = useState<'all' | ConvocatoriaSelectionStatus>('all');
  const [filterCategory, setFilterCategory] = useState<string>('Todas');

  // Toast feedback
  const [toastMsg, setToastMsg] = useState<string>('');
  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((prev) => (prev === msg ? '' : prev)), 3200);
  };

  // Active convocatoria selection
  const activeConv = useMemo<ConvocatoriaRecord | null>(() => {
    if (convocatorias.length === 0) return null;
    const found = convocatorias.find((c) => c.id === selectedId);
    return found || convocatorias[0];
  }, [convocatorias, selectedId]);

  const effectivePlayers = useMemo(
    () => (activeConv ? resolveEffectivePlayers(activeConv) : []),
    [activeConv]
  );

  const control = useMemo(
    () => (activeConv ? computeConvocatoriaControl(activeConv) : null),
    [activeConv]
  );

  // WhatsApp options & checklist editor
  const [waIncludeDorsal, setWaIncludeDorsal] = useState(false);
  const [waIncludeSuplentesTag, setWaIncludeSuplentesTag] = useState(false);
  const [waExcludeDeclined, setWaExcludeDeclined] = useState(true);
  const [waCopied, setWaCopied] = useState(false);
  const [newChecklistItem, setNewChecklistItem] = useState('');
  const [editingChecklistIdx, setEditingChecklistIdx] = useState<number | null>(null);
  const [editingChecklistDraft, setEditingChecklistDraft] = useState('');

  const whatsappMessage = useMemo(() => {
    if (!activeConv) return '';
    return formatConvocatoriaWhatsApp(activeConv, {
      includeDorsal: waIncludeDorsal,
      includeSuplentesTag: waIncludeSuplentesTag,
      excludeDeclined: waExcludeDeclined,
    });
  }, [activeConv, waIncludeDorsal, waIncludeSuplentesTag, waExcludeDeclined]);

  // Create / Edit convocatoria modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingConvId, setEditingConvId] = useState<string | null>(null);
  const [confirmDeleteConvId, setConfirmDeleteConvId] = useState<string | null>(null);
  const [titleAutoSync, setTitleAutoSync] = useState(true);
  const [newEventType, setNewEventType] = useState<ConvocatoriaEventType>('Partido');
  const [newCategory, setNewCategory] = useState(categories[0]?.name || 'Primera División');
  const [newDiscipline, setNewDiscipline] = useState(disciplines[0]?.name || 'Fútbol');
  const [newTitle, setNewTitle] = useState(
    `${categories[0]?.name || 'Primera División'} — Partido`
  );
  const [newLocalTeam, setNewLocalTeam] = useState(activeInstitution.name || 'Local');
  const [newVisitorTeam, setNewVisitorTeam] = useState('Club Rival');
  const [newDateISO, setNewDateISO] = useState(() => new Date().toISOString().slice(0, 10));
  const [newMatchTime, setNewMatchTime] = useState('16:00');
  const [newPresentationTime, setNewPresentationTime] = useState('14:30');
  const [newVenue, setNewVenue] = useState('Estadio principal');
  const [newAttire, setNewAttire] = useState('Oficial');
  const [newTargetSize, setNewTargetSize] = useState(18);
  const [newStatus, setNewStatus] = useState<ConvocatoriaRecord['status']>('Abierta');
  const [newMatchResult, setNewMatchResult] = useState('');
  const [newDtSummary, setNewDtSummary] = useState('');
  const [newLinkedMatchId, setNewLinkedMatchId] = useState('');

  // Quick replacement modal state
  const [replacingPlayer, setReplacingPlayer] = useState<ConvocatoriaPlayerEntry | null>(null);
  const [replacementSearch, setReplacementSearch] = useState('');

  // AI/Smart Squad Suggestion Modal + inline CRUD overrides
  const [showSuggestModal, setShowSuggestModal] = useState(false);
  const [suggestObjective, setSuggestObjective] = useState<SquadSuggestionObjective>('equilibrado');
  const [suggestionOverrides, setSuggestionOverrides] = useState<
    Record<string, ConvocatoriaSelectionStatus | 'removed'>
  >({});
  const [suggestionAddPersonId, setSuggestionAddPersonId] = useState('');

  // Add / Edit player modal (works across Roster, Vista Jugador, WhatsApp & Historial)
  const [playerModal, setPlayerModal] = useState<{
    mode: 'add' | 'edit';
    convocatoriaId: string;
    personId?: string;
    selectedExistingPersonId: string;
    name: string;
    dorsal: number;
    position: 'ARQ' | 'DEF' | 'MED' | 'DEL';
    positionLabel: string;
    selectionStatus: ConvocatoriaSelectionStatus;
    tacticalRole: 'titular' | 'suplente';
    rsvpStatus: ConvocatoriaRsvpStatus;
    declineReason: string;
    attendanceOutcome: ConvocatoriaAttendanceOutcome;
    minutesPlayed: number;
    dtObservation: string;
  } | null>(null);

  // Add manual player form
  const [manualName, setManualName] = useState('');
  const [manualDorsal, setManualDorsal] = useState('22');
  const [manualPos, setManualPos] = useState<'ARQ' | 'DEF' | 'MED' | 'DEL'>('MED');

  // Player preview & athlete response state
  const [previewPlayerId, setPreviewPlayerId] = useState<string>('');
  const [declineReasonDraft, setDeclineReasonDraft] = useState('');

  // Season player history inspector + Add historical entry modal
  const [historyPlayerKey, setHistoryPlayerKey] = useState<string>('');
  const [historyAddOpen, setHistoryAddOpen] = useState(false);
  const [histTargetConvId, setHistTargetConvId] = useState('__new__');
  const [histTitle, setHistTitle] = useState('Partido — Primera División');
  const [histOpponent, setHistOpponent] = useState('Club Rival');
  const [histDateISO, setHistDateISO] = useState(() => new Date().toISOString().slice(0, 10));
  const [histRole, setHistRole] = useState<'titular' | 'suplente'>('titular');
  const [histAttendance, setHistAttendance] = useState<ConvocatoriaAttendanceOutcome>('asistio');
  const [histMinutes, setHistMinutes] = useState(90);
  const [histResult, setHistResult] = useState('2 - 1');
  const [histObservation, setHistObservation] = useState('');

  const squadSuggestion = useMemo(() => {
    if (!showSuggestModal && !replacingPlayer) return null;
    const salud = readSaludSnapshot(activeInstitution.id);
    const att = readAttendanceSnapshot(activeInstitution.id);
    return computeSquadSuggestion({
      persons,
      category: activeConv?.category || newCategory,
      discipline: activeConv?.discipline || newDiscipline,
      targetCount: activeConv?.targetSquadSize || 18,
      objective: suggestObjective,
      evaluations: salud.evaluations || [],
      injuries: salud.injuries || [],
      wellnessLogs: salud.wellnessLogs || [],
      matchSheets,
      attendanceSystem: att,
      previousConvocatorias: convocatorias.filter((c) => c.id !== activeConv?.id),
    });
  }, [
    showSuggestModal,
    replacingPlayer,
    activeInstitution.id,
    persons,
    activeConv,
    newCategory,
    newDiscipline,
    suggestObjective,
    matchSheets,
    convocatorias,
  ]);

  // Filtered roster list for Tab 1
  const filteredRoster = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return effectivePlayers.filter((p) => {
      if (filterSelection !== 'all' && p.selectionStatus !== filterSelection) return false;
      if (q && !p.name.toLowerCase().includes(q) && !String(p.dorsal).includes(q)) return false;
      if (filterCategory !== 'Todas') {
        const matchedPerson = persons.find((per) => matchesPersonEntry(p, per));
        if (matchedPerson && matchedPerson.categoryName !== filterCategory) return false;
      }
      return true;
    });
  }, [effectivePlayers, filterSelection, searchQuery, filterCategory, persons]);

  // Replacement candidates sorted by readiness/score
  const replacementCandidates = useMemo(() => {
    if (!replacingPlayer || !activeConv) return [];
    const currentByPerson = new Map(effectivePlayers.map((p) => [p.personId, p]));
    const q = replacementSearch.trim().toLowerCase();

    const pool: Array<{
      personId: string;
      linkedUserId?: string;
      name: string;
      dorsal: number;
      position: 'ARQ' | 'DEF' | 'MED' | 'DEL';
      score: number;
      statusText: string;
      eligible: boolean;
    }> = [];

    if (squadSuggestion) {
      squadSuggestion.candidates.forEach((cand: SquadSuggestionCandidate) => {
        const existing = currentByPerson.get(cand.person.id);
        const alreadyCited =
          existing &&
          existing.selectionStatus !== 'no_convocado' &&
          existing.rsvpStatus !== 'no_asiste';
        if (alreadyCited) return;
        if (existing?.personId === replacingPlayer.personId) return;
        if (q && !cand.person.fullName.toLowerCase().includes(q)) return;
        pool.push({
          personId: cand.person.id,
          linkedUserId: cand.person.linkedUserId,
          name: cand.person.fullName,
          dorsal: existing?.dorsal || cand.dorsal,
          position: existing?.position || cand.position,
          score: cand.totalScore,
          statusText: cand.ineligibleReason || cand.reasons.slice(0, 2).join(' · ') || 'Disponible',
          eligible: cand.eligible,
        });
      });
    }

    // Include any non-convocado entry not in central personas
    effectivePlayers.forEach((p) => {
      if (p.selectionStatus !== 'no_convocado') return;
      if (p.personId === replacingPlayer.personId) return;
      if (pool.some((x) => x.personId === p.personId)) return;
      if (q && !p.name.toLowerCase().includes(q)) return;
      pool.push({
        personId: p.personId,
        linkedUserId: p.linkedUserId,
        name: p.name,
        dorsal: p.dorsal,
        position: p.position,
        score: 74,
        statusText: 'Disponible en plantel',
        eligible: true,
      });
    });

    return pool.sort((a, b) => {
      if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
      return b.score - a.score;
    });
  }, [replacingPlayer, activeConv, effectivePlayers, squadSuggestion, replacementSearch]);

  // Logged-in / previewed athlete entry
  const activePlayerPreview = useMemo(() => {
    if (!activeConv || effectivePlayers.length === 0) return null;
    if (previewPlayerId) {
      const byPreview = effectivePlayers.find((p) => p.personId === previewPlayerId);
      if (byPreview) return byPreview;
    }
    if (user?.uid) {
      const byUid = effectivePlayers.find(
        (p) => p.linkedUserId === user.uid || p.personId === user.uid
      );
      if (byUid) return byUid;
    }
    if (user?.displayName) {
      const byName = effectivePlayers.find(
        (p) => p.name.trim().toLowerCase() === user.displayName.trim().toLowerCase()
      );
      if (byName) return byName;
    }
    return (
      effectivePlayers.find((p) => p.selectionStatus !== 'no_convocado') ||
      effectivePlayers[0]
    );
  }, [activeConv, effectivePlayers, previewPlayerId, user?.uid, user?.displayName]);

  // Season history target player
  const historyTarget = useMemo(() => {
    if (historyPlayerKey) {
      const p = persons.find((x) => x.id === historyPlayerKey);
      if (p) return { id: p.id, linkedUserId: p.linkedUserId, fullName: p.fullName };
      const e = effectivePlayers.find((x) => x.personId === historyPlayerKey);
      if (e) return { id: e.personId, linkedUserId: e.linkedUserId, fullName: e.name };
    }
    if (
      user?.displayName &&
      (effectiveRole === 'Atleta/Deportista' || effectiveRole === 'Alumno')
    ) {
      const found = persons.find(
        (x) =>
          x.linkedUserId === user.uid ||
          x.fullName.toLowerCase() === user.displayName.toLowerCase()
      );
      if (found) return { id: found.id, linkedUserId: found.linkedUserId, fullName: found.fullName };
    }
    const first = persons.find((p) => p.profileKind === 'Deportista') || persons[0];
    if (first) return { id: first.id, linkedUserId: first.linkedUserId, fullName: first.fullName };
    if (effectivePlayers[0]) {
      return {
        id: effectivePlayers[0].personId,
        linkedUserId: effectivePlayers[0].linkedUserId,
        fullName: effectivePlayers[0].name,
      };
    }
    return { id: '__none__', fullName: '' };
  }, [historyPlayerKey, persons, effectivePlayers, user?.uid, user?.displayName, effectiveRole]);

  const seasonStats = useMemo(
    () => computePlayerConvocatoriaStats(convocatorias, historyTarget),
    [convocatorias, historyTarget]
  );

  const resolveDisciplineByCategoryName = (catName: string): string | undefined => {
    const clean = catName.trim().toLowerCase();
    const matchedCat = categories.find((c) => c.name.trim().toLowerCase() === clean);
    if (!matchedCat) return undefined;
    return disciplines.find((d) => d.id === matchedCat.disciplineId)?.name;
  };

  // Handlers
  const handleSelectLinkedMatch = (matchId: string) => {
    setNewLinkedMatchId(matchId);
    const sheet: MatchSheet | undefined = matchSheets.find((m) => m.id === matchId);
    if (!sheet) return;
    const sheetCat = sheet.category || categories[0]?.name || 'Primera División';
    const sheetDisc = resolveDisciplineByCategoryName(sheetCat);
    setNewEventType('Partido');
    setNewCategory(sheetCat);
    if (sheetDisc) setNewDiscipline(sheetDisc);
    setNewTitle(`${sheetCat} — ${sheet.competition || 'Partido'}`);
    setTitleAutoSync(true);
    setNewLocalTeam(sheet.venue === 'Local' ? activeInstitution.name : sheet.rivalName);
    setNewVisitorTeam(sheet.venue === 'Local' ? sheet.rivalName : activeInstitution.name);
    setNewDateISO(sheet.dateStr || newDateISO);
    setNewMatchTime(sheet.kickoffTime || '16:00');
    setNewPresentationTime(
      sheet.arrivalTime || subtractMinutesFromHHMM(sheet.kickoffTime || '16:00', 80)
    );
    setNewVenue(sheet.stadium || 'Estadio principal');
  };

  const openCreateConvModal = () => {
    const defaultCat = categories[0]?.name || 'Primera División';
    const defaultDisc = resolveDisciplineByCategoryName(defaultCat) || disciplines[0]?.name || 'Fútbol';
    setEditingConvId(null);
    setNewEventType('Partido');
    setNewCategory(defaultCat);
    setNewDiscipline(defaultDisc);
    setNewTitle(`${defaultCat} — Partido`);
    setTitleAutoSync(true);
    setNewLocalTeam(activeInstitution.name || 'Local');
    setNewVisitorTeam('Club Rival');
    setNewDateISO(new Date().toISOString().slice(0, 10));
    setNewMatchTime('16:00');
    setNewPresentationTime('14:30');
    setNewVenue('Estadio principal');
    setNewAttire('Oficial');
    setNewTargetSize(18);
    setNewStatus('Abierta');
    setNewMatchResult('');
    setNewDtSummary('');
    setNewLinkedMatchId('');
    setShowCreateModal(true);
  };

  const openEditConvModal = (conv: ConvocatoriaRecord) => {
    setEditingConvId(conv.id);
    setNewEventType(conv.eventType);
    const formattedTitle = formatCategoryFirstCallupTitle(conv.title, conv.category, conv.eventType);
    setNewTitle(formattedTitle);
    setTitleAutoSync(
      formattedTitle === `${conv.category} — ${conv.eventType}` ||
        conv.title === `${conv.eventType} — ${conv.category}`
    );
    setNewCategory(conv.category);
    setNewDiscipline(conv.discipline);
    setNewLocalTeam(conv.localTeam);
    setNewVisitorTeam(conv.visitorTeam);
    setNewDateISO(conv.dateISO);
    setNewMatchTime(conv.matchTime);
    setNewPresentationTime(conv.presentationTime);
    setNewVenue(conv.venue);
    setNewAttire(conv.attire);
    setNewTargetSize(conv.targetSquadSize);
    setNewStatus(conv.status);
    setNewMatchResult(conv.matchResult);
    setNewDtSummary(conv.dtSummaryObservation);
    setNewLinkedMatchId(conv.linkedMatchId || '');
    setShowCreateModal(true);
  };

  const handleCreateConvocatoria = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isStaff) return;
    const nowISO = new Date().toISOString();

    if (editingConvId) {
      const existing = convocatorias.find((c) => c.id === editingConvId);
      if (!existing) return;
      const updated = await upsertConvocatoria({
        ...existing,
        linkedMatchId: newLinkedMatchId || undefined,
        eventType: newEventType,
        title: newTitle.trim() || existing.title,
        category: newCategory.trim() || existing.category,
        discipline: newDiscipline.trim() || existing.discipline,
        localTeam: newLocalTeam.trim() || existing.localTeam,
        visitorTeam: newVisitorTeam.trim() || existing.visitorTeam,
        dateISO: newDateISO,
        dateLabel: formatSpanishDateLabel(newDateISO),
        matchTime: newMatchTime,
        presentationTime: newPresentationTime,
        venue: newVenue.trim() || existing.venue,
        attire: newAttire.trim() || existing.attire,
        targetSquadSize: Math.max(1, Math.min(60, newTargetSize || 18)),
        status: newStatus,
        matchResult: newMatchResult.trim(),
        dtSummaryObservation: newDtSummary.trim(),
      });
      setSelectedId(updated.id);
      setShowCreateModal(false);
      setEditingConvId(null);
      showToast(`Convocatoria "${updated.title}" actualizada.`);
      return;
    }

    const linkedSheet = newLinkedMatchId
      ? matchSheets.find((m) => m.id === newLinkedMatchId)
      : undefined;

    let players: ConvocatoriaPlayerEntry[];
    if (linkedSheet && linkedSheet.squad.length > 0) {
      players = linkedSheet.squad.map((s, idx) => ({
        personId: s.id || `match_p_${idx}`,
        name: s.name,
        dorsal: s.shirtNumber || idx + 1,
        position: inferPlayerPosition(s.position, idx),
        positionLabel: s.position,
        selectionStatus:
          s.role === 'titular'
            ? 'convocado'
            : s.role === 'suplente'
            ? 'suplente'
            : 'no_convocado',
        rsvpStatus: 'pendiente',
        tacticalRole: s.role === 'titular' ? 'titular' : 'suplente',
        minutesPlayed: s.minutesPlayed || 0,
        attendanceOutcome: 'pendiente',
        dtObservation: '',
      }));
    } else {
      players = buildConvocatoriaEntriesFromPersonas(persons, newCategory);
    }

    const created = await upsertConvocatoria(
      {
        id: `conv_${Date.now()}`,
        institutionId: activeInstitution.id,
        ownerUid: user?.uid || 'system',
        ownerName: user?.displayName || 'Director Técnico',
        linkedMatchId: newLinkedMatchId || undefined,
        eventType: newEventType,
        title: newTitle.trim() || `${newCategory} — ${newEventType}`,
        category: newCategory,
        discipline: newDiscipline,
        localTeam: newLocalTeam.trim() || activeInstitution.name,
        visitorTeam: newVisitorTeam.trim() || 'Rival',
        dateISO: newDateISO,
        dateLabel: formatSpanishDateLabel(newDateISO),
        matchTime: newMatchTime,
        presentationTime: newPresentationTime,
        venue: newVenue.trim() || 'Estadio principal',
        attire: newAttire.trim() || 'Oficial',
        targetSquadSize: newTargetSize,
        status: newStatus,
        matchResult:
          newMatchResult.trim() ||
          (linkedSheet ? `${linkedSheet.homeScore} - ${linkedSheet.awayScore}` : ''),
        dtSummaryObservation: newDtSummary.trim(),
        whatsappGreeting: DEFAULT_WHATSAPP_GREETING,
        whatsappImportantNote: DEFAULT_WHATSAPP_IMPORTANT,
        whatsappChecklist: [...DEFAULT_WHATSAPP_CHECKLIST],
        players,
        memberRsvps: {},
        createdAtISO: nowISO,
        updatedAtISO: nowISO,
      },
      true
    );

    setSelectedId(created.id);
    setShowCreateModal(false);
    showToast(`Convocatoria "${created.title}" creada.`);
  };

  const updateActiveConv = (patch: Partial<ConvocatoriaRecord>) => {
    if (!activeConv || !isStaff) return;
    void upsertConvocatoria({
      ...activeConv,
      ...patch,
      players: patch.players ?? effectivePlayers,
    });
  };

  const handleDeleteConvocatoriaConfirmed = async (convId: string) => {
    if (!isStaff) return;
    await removeConvocatoria(convId);
    setConfirmDeleteConvId(null);
    if (selectedId === convId) setSelectedId('');
    showToast('Convocatoria eliminada.');
  };

  const openAddPlayerModal = (
    convocatoriaId: string,
    defaultSelection: ConvocatoriaSelectionStatus = 'convocado'
  ) => {
    setPlayerModal({
      mode: 'add',
      convocatoriaId,
      selectedExistingPersonId: '',
      name: '',
      dorsal: 22,
      position: 'MED',
      positionLabel: 'Mediocampista',
      selectionStatus: defaultSelection,
      tacticalRole: defaultSelection === 'suplente' ? 'suplente' : 'titular',
      rsvpStatus: 'pendiente',
      declineReason: '',
      attendanceOutcome: 'pendiente',
      minutesPlayed: 0,
      dtObservation: '',
    });
  };

  const openEditPlayerModal = (convocatoriaId: string, entry: ConvocatoriaPlayerEntry) => {
    setPlayerModal({
      mode: 'edit',
      convocatoriaId,
      personId: entry.personId,
      selectedExistingPersonId: entry.personId,
      name: entry.name,
      dorsal: entry.dorsal,
      position: entry.position,
      positionLabel: entry.positionLabel || entry.position,
      selectionStatus: entry.selectionStatus,
      tacticalRole: entry.tacticalRole,
      rsvpStatus: entry.rsvpStatus,
      declineReason: entry.declineReason || '',
      attendanceOutcome: entry.attendanceOutcome,
      minutesPlayed: entry.minutesPlayed,
      dtObservation: entry.dtObservation || '',
    });
  };

  const handleSavePlayerModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerModal || !isStaff) return;
    const targetConv = convocatorias.find((c) => c.id === playerModal.convocatoriaId);
    if (!targetConv) return;
    const targetPlayers = resolveEffectivePlayers(targetConv);

    if (playerModal.mode === 'add') {
      const pickedPerson = playerModal.selectedExistingPersonId
        ? persons.find((p) => p.id === playerModal.selectedExistingPersonId)
        : undefined;
      const finalName = (playerModal.name || pickedPerson?.fullName || '').trim();
      if (!finalName) return;

      const newEntry: ConvocatoriaPlayerEntry = {
        personId: pickedPerson?.id || `manual_${Date.now()}`,
        linkedUserId: pickedPerson?.linkedUserId,
        name: finalName,
        dorsal: Math.max(1, Number(playerModal.dorsal) || 1),
        position: playerModal.position,
        positionLabel: playerModal.positionLabel.trim() || playerModal.position,
        selectionStatus: playerModal.selectionStatus,
        rsvpStatus: playerModal.rsvpStatus,
        declineReason: playerModal.declineReason.trim() || undefined,
        tacticalRole: playerModal.tacticalRole,
        minutesPlayed: Math.max(0, Number(playerModal.minutesPlayed) || 0),
        attendanceOutcome: playerModal.attendanceOutcome,
        dtObservation: playerModal.dtObservation.trim(),
      };

      const exists = targetPlayers.some((p) => p.personId === newEntry.personId);
      const nextPlayers = exists
        ? targetPlayers.map((p) => (p.personId === newEntry.personId ? newEntry : p))
        : [...targetPlayers, newEntry];
      await upsertConvocatoria({ ...targetConv, players: nextPlayers });
      showToast(`${newEntry.name} agregado a "${targetConv.title}".`);
    } else if (playerModal.personId) {
      const nextPlayers = targetPlayers.map((p) => {
        if (p.personId !== playerModal.personId) return p;
        return {
          ...p,
          name: playerModal.name.trim() || p.name,
          dorsal: Math.max(1, Number(playerModal.dorsal) || p.dorsal),
          position: playerModal.position,
          positionLabel: playerModal.positionLabel.trim() || playerModal.position,
          selectionStatus: playerModal.selectionStatus,
          tacticalRole: playerModal.tacticalRole,
          rsvpStatus: playerModal.rsvpStatus,
          rsvpUpdatedAtISO: new Date().toISOString(),
          declineReason:
            playerModal.rsvpStatus === 'no_asiste'
              ? playerModal.declineReason.trim() || p.declineReason
              : undefined,
          attendanceOutcome: playerModal.attendanceOutcome,
          minutesPlayed: Math.max(0, Number(playerModal.minutesPlayed) || 0),
          dtObservation: playerModal.dtObservation.trim(),
        };
      });
      await upsertConvocatoria({ ...targetConv, players: nextPlayers });
      showToast(`Jugador "${playerModal.name.trim()}" actualizado.`);
    }

    setPlayerModal(null);
  };

  const handleRemovePlayerFromConv = async (
    convocatoriaId: string,
    personId: string,
    playerName: string
  ) => {
    if (!isStaff) return;
    const targetConv = convocatorias.find((c) => c.id === convocatoriaId);
    if (!targetConv) return;
    const targetPlayers = resolveEffectivePlayers(targetConv);
    const nextPlayers = targetPlayers.filter(
      (p) => p.personId !== personId && p.name.toLowerCase() !== playerName.toLowerCase()
    );
    await upsertConvocatoria({ ...targetConv, players: nextPlayers });
    showToast(`${playerName} eliminado de "${targetConv.title}".`);
  };

  const handleSaveHistoryAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isStaff) return;
    const nowISO = new Date().toISOString();
    const targetPerson = persons.find((p) => p.id === historyTarget.id);
    const entry: ConvocatoriaPlayerEntry = {
      personId: historyTarget.id || `hist_p_${Date.now()}`,
      linkedUserId: historyTarget.linkedUserId,
      name: historyTarget.fullName,
      dorsal: Number.parseInt(targetPerson?.jerseyNumber || '10', 10) || 10,
      position: inferPlayerPosition(
        targetPerson?.positionOrSpecialty || targetPerson?.squadRole,
        0
      ),
      positionLabel: targetPerson?.positionOrSpecialty || targetPerson?.squadRole,
      selectionStatus: histRole === 'titular' ? 'convocado' : 'suplente',
      rsvpStatus: histAttendance === 'no_asistio' ? 'no_asiste' : 'confirmado',
      tacticalRole: histRole,
      minutesPlayed: Math.max(0, Number(histMinutes) || 0),
      attendanceOutcome: histAttendance,
      dtObservation: histObservation.trim(),
    };

    if (histTargetConvId !== '__new__') {
      const existing = convocatorias.find((c) => c.id === histTargetConvId);
      if (existing) {
        const eff = resolveEffectivePlayers(existing);
        const matched = eff.some((p) => matchesPersonEntry(p, historyTarget));
        const nextPlayers = matched
          ? eff.map((p) => (matchesPersonEntry(p, historyTarget) ? { ...p, ...entry, personId: p.personId } : p))
          : [...eff, entry];
        await upsertConvocatoria({
          ...existing,
          matchResult: histResult.trim() || existing.matchResult,
          players: nextPlayers,
        });
        setHistoryAddOpen(false);
        showToast(`Registro agregado al historial de ${historyTarget.fullName}.`);
        return;
      }
    }

    await upsertConvocatoria(
      {
        id: `conv_hist_${Date.now()}`,
        institutionId: activeInstitution.id,
        ownerUid: user?.uid || 'system',
        ownerName: user?.displayName || 'Cuerpo Técnico',
        eventType: 'Partido',
        title: histTitle.trim() || 'Registro histórico de partido',
        category: targetPerson?.categoryName || activeConv?.category || 'Primera División',
        discipline: targetPerson?.primaryDiscipline || activeConv?.discipline || 'Fútbol',
        localTeam: activeInstitution.name,
        visitorTeam: histOpponent.trim() || 'Club Rival',
        dateISO: histDateISO,
        dateLabel: formatSpanishDateLabel(histDateISO),
        matchTime: '16:00',
        presentationTime: '14:30',
        venue: 'Estadio principal',
        attire: 'Oficial',
        targetSquadSize: 18,
        status: 'Finalizada',
        matchResult: histResult.trim(),
        dtSummaryObservation: histObservation.trim(),
        whatsappGreeting: DEFAULT_WHATSAPP_GREETING,
        whatsappImportantNote: DEFAULT_WHATSAPP_IMPORTANT,
        whatsappChecklist: [...DEFAULT_WHATSAPP_CHECKLIST],
        players: [entry],
        memberRsvps: {},
        createdAtISO: nowISO,
        updatedAtISO: nowISO,
      },
      true
    );
    setHistoryAddOpen(false);
    showToast(`Nuevo registro histórico agregado para ${historyTarget.fullName}.`);
  };

  const handleSetSelectionStatus = (
    personId: string,
    selectionStatus: ConvocatoriaSelectionStatus
  ) => {
    if (!activeConv || !isStaff) return;
    const nextPlayers = effectivePlayers.map((p) => {
      if (p.personId !== personId) return p;
      return {
        ...p,
        selectionStatus,
        tacticalRole:
          selectionStatus === 'convocado'
            ? ('titular' as const)
            : selectionStatus === 'suplente'
            ? ('suplente' as const)
            : p.tacticalRole,
      };
    });
    updateActiveConv({ players: nextPlayers });
  };

  const handleSetPlayerPatch = (
    personId: string,
    patch: Partial<ConvocatoriaPlayerEntry>
  ) => {
    if (!activeConv || !isStaff) return;
    const nextPlayers = effectivePlayers.map((p) =>
      p.personId === personId ? { ...p, ...patch } : p
    );
    updateActiveConv({ players: nextPlayers });
  };

  const handleExecuteReplacement = (candidate: {
    personId: string;
    linkedUserId?: string;
    name: string;
    dorsal: number;
    position: 'ARQ' | 'DEF' | 'MED' | 'DEL';
  }) => {
    if (!activeConv || !replacingPlayer || !isStaff) return;
    const inheritedSelection: ConvocatoriaSelectionStatus =
      replacingPlayer.selectionStatus === 'suplente' ? 'suplente' : 'convocado';
    const inheritedRole = replacingPlayer.tacticalRole || 'titular';

    const existsInList = effectivePlayers.some((p) => p.personId === candidate.personId);
    let nextPlayers = effectivePlayers.map((p) => {
      if (p.personId === replacingPlayer.personId) {
        return {
          ...p,
          selectionStatus: 'no_convocado' as const,
          dtObservation: p.dtObservation || `Reemplazado por ${candidate.name}`,
        };
      }
      if (p.personId === candidate.personId) {
        return {
          ...p,
          selectionStatus: inheritedSelection,
          tacticalRole: inheritedRole,
          rsvpStatus: 'pendiente' as const,
          replacedFromPersonId: replacingPlayer.personId,
          replacedFromName: replacingPlayer.name,
          selectionReason: `Reemplazo rápido de ${replacingPlayer.name}`,
        };
      }
      return p;
    });

    if (!existsInList) {
      nextPlayers = [
        ...nextPlayers,
        {
          personId: candidate.personId,
          linkedUserId: candidate.linkedUserId,
          name: candidate.name,
          dorsal: candidate.dorsal,
          position: candidate.position,
          selectionStatus: inheritedSelection,
          rsvpStatus: 'pendiente',
          tacticalRole: inheritedRole,
          minutesPlayed: 0,
          attendanceOutcome: 'pendiente',
          dtObservation: '',
          replacedFromPersonId: replacingPlayer.personId,
          replacedFromName: replacingPlayer.name,
          selectionReason: `Reemplazo rápido de ${replacingPlayer.name}`,
        },
      ];
    }

    updateActiveConv({ players: nextPlayers });
    showToast(`Reemplazo aplicado: ${candidate.name} entra por ${replacingPlayer.name}.`);
    setReplacingPlayer(null);
    setReplacementSearch('');
  };

  const handleApplySuggestion = () => {
    if (!activeConv || !squadSuggestion || !isStaff) return;
    const prevRsvpMap = new Map(effectivePlayers.map((p) => [p.personId, p]));
    const merged: ConvocatoriaPlayerEntry[] = squadSuggestion.proposedEntries
      .filter((prop) => suggestionOverrides[prop.personId] !== 'removed')
      .map((prop) => {
        const overrideSel = suggestionOverrides[prop.personId];
        const finalSelection =
          overrideSel && overrideSel !== 'removed' ? overrideSel : prop.selectionStatus;
        const prev = prevRsvpMap.get(prop.personId);
        if (!prev) {
          return {
            ...prop,
            selectionStatus: finalSelection,
            tacticalRole: finalSelection === 'suplente' ? 'suplente' : prop.tacticalRole,
          };
        }
        return {
          ...prop,
          selectionStatus: finalSelection,
          tacticalRole: finalSelection === 'suplente' ? 'suplente' : prev.tacticalRole,
          dorsal: prev.dorsal || prop.dorsal,
          rsvpStatus: prev.rsvpStatus,
          rsvpUpdatedAtISO: prev.rsvpUpdatedAtISO,
          declineReason: prev.declineReason,
          minutesPlayed: prev.minutesPlayed,
          attendanceOutcome: prev.attendanceOutcome,
          dtObservation: prev.dtObservation,
        };
      });
    updateActiveConv({ players: merged });
    setShowSuggestModal(false);
    setSuggestionOverrides({});
    showToast('Lista sugerida aplicada al plantel. Podés ajustar cada jugador manualmente.');
  };

  const handleAddManualPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || !isStaff || !manualName.trim()) return;
    const entry: ConvocatoriaPlayerEntry = {
      personId: `manual_${Date.now()}`,
      name: manualName.trim(),
      dorsal: Math.max(1, Number.parseInt(manualDorsal, 10) || 22),
      position: manualPos,
      positionLabel: manualPos,
      selectionStatus: 'convocado',
      rsvpStatus: 'pendiente',
      tacticalRole: 'suplente',
      minutesPlayed: 0,
      attendanceOutcome: 'pendiente',
      dtObservation: '',
    };
    updateActiveConv({ players: [...effectivePlayers, entry] });
    setManualName('');
    showToast(`${entry.name} agregado a la convocatoria.`);
  };

  const handleSyncFromLinkedMatch = () => {
    if (!activeConv || !isStaff) return;
    const sheet =
      matchSheets.find((m) => m.id === activeConv.linkedMatchId) ||
      matchSheets.find(
        (m) =>
          m.rivalName.toLowerCase() === activeConv.visitorTeam.toLowerCase() ||
          m.dateStr === activeConv.dateISO
      );
    if (!sheet) {
      showToast('No se encontró una planilla de partido coincidente para sincronizar.');
      return;
    }

    const nextPlayers = effectivePlayers.map((p) => {
      const slot = sheet.squad.find(
        (s) => s.name.trim().toLowerCase() === p.name.trim().toLowerCase()
      );
      if (!slot) return p;
      return {
        ...p,
        tacticalRole: slot.role === 'titular' ? ('titular' as const) : ('suplente' as const),
        minutesPlayed: slot.minutesPlayed || p.minutesPlayed,
        attendanceOutcome:
          slot.minutesPlayed > 0
            ? ('asistio' as const)
            : p.attendanceOutcome,
      };
    });

    updateActiveConv({
      linkedMatchId: sheet.id,
      matchResult: `${sheet.homeScore} - ${sheet.awayScore} (${sheet.rivalName})`,
      players: nextPlayers,
    });
    showToast(`Minutos y resultado sincronizados desde Partido (${sheet.homeScore}-${sheet.awayScore}).`);
  };

  const handleCopyWhatsApp = async () => {
    if (!whatsappMessage) return;
    try {
      await navigator.clipboard.writeText(whatsappMessage);
      setWaCopied(true);
      showToast('Lista de convocados copiada para WhatsApp.');
      window.setTimeout(() => setWaCopied(false), 2400);
    } catch {
      showToast('No se pudo copiar automáticamente; seleccioná el texto manualmente.');
    }
  };

  const surfaceCls = isDark
    ? 'bg-slate-900/90 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';
  const mutedTextCls = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputCls = `w-full rounded-xl border px-3 py-2 text-xs outline-none transition-colors ${
    isDark
      ? 'bg-slate-950 border-slate-800 text-slate-100 focus:border-rose-500'
      : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-rose-600'
  }`;

  const categoryFilterOptions = useMemo(() => {
    const names = new Set<string>(['Todas']);
    categories.forEach((c) => names.add(c.name));
    persons.forEach((p) => {
      if (p.categoryName) names.add(p.categoryName);
    });
    return Array.from(names);
  }, [categories, persons]);

  const categorySelectOptions = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{ id: string; name: string; disciplineName: string }> = [];
    categories.forEach((c) => {
      const cleanName = c.name.trim();
      if (!cleanName || seen.has(cleanName.toLowerCase())) return;
      seen.add(cleanName.toLowerCase());
      const discName = disciplines.find((d) => d.id === c.disciplineId)?.name || '';
      list.push({ id: c.id, name: cleanName, disciplineName: discName });
    });
    return list;
  }, [categories, disciplines]);

  const disciplineSelectOptions = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{ id: string; name: string }> = [];
    disciplines.forEach((d) => {
      const cleanName = d.name.trim();
      if (!cleanName || seen.has(cleanName.toLowerCase())) return;
      seen.add(cleanName.toLowerCase());
      list.push({ id: d.id, name: cleanName });
    });
    return list;
  }, [disciplines]);

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <CrimsonSectionBanner
        title="Sistema de Convocatorias y Selección de Planteles"
        subtitle={`${activeInstitution.name} · Citaciones oficiales, confirmación de jugadores, reemplazo rápido, WhatsApp e historial`}
        icon={<Users className="h-4 w-4" />}
        helpId="convocatorias_citaciones"
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <BulkImportButton
              moduleId="equipos_convocatorias"
              alternateModuleIds={['equipos_convocatorias', 'partidos']}
              variant="banner"
            />
            {isStaff && (
              <>
                <button
                  type="button"
                  onClick={() => setShowSuggestModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-black/35 px-3 py-1.5 text-xs font-bold text-white hover:bg-black/55 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Bot className="h-3.5 w-3.5 text-emerald-300" />
                  Sugerir plantel
                </button>
                <button
                  type="button"
                  onClick={openCreateConvModal}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-1.5 text-xs font-extrabold text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Agregar convocatoria
                </button>
              </>
            )}
          </div>
        }
      />

      {toastMsg && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-2.5 text-xs font-semibold flex items-center justify-between gap-2 ${
            isDark
              ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
              : 'bg-emerald-50 border-emerald-300 text-emerald-800'
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {toastMsg}
          </span>
          <button
            type="button"
            onClick={() => setToastMsg('')}
            className="text-[11px] underline cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* Call-up Selector Bar */}
      <div className={`rounded-2xl border p-3.5 ${surfaceCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className={`text-[11px] font-bold uppercase tracking-wider ${mutedTextCls}`}>
              Convocatorias ({convocatorias.length})
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {convocatorias.map((c) => {
                const isSelected = activeConv?.id === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(c.id);
                      setConfirmDeleteConvId(null);
                    }}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isSelected
                        ? 'bg-rose-600 border-rose-500 text-white'
                        : isDark
                        ? 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {formatCategoryFirstCallupTitle(c.title, c.category, c.eventType)} ·{' '}
                    {c.dateLabel || formatSpanishDateLabel(c.dateISO)}
                  </button>
                );
              })}
            </div>
          </div>

          {isStaff && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={openCreateConvModal}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-500 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Agregar
              </button>
              {activeConv && (
                <>
                  <button
                    type="button"
                    onClick={() => openEditConvModal(activeConv)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                      isDark
                        ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                        : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Pencil className="h-3.5 w-3.5 text-sky-500" />
                    Editar
                  </button>
                  {confirmDeleteConvId === activeConv.id ? (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void handleDeleteConvocatoriaConfirmed(activeConv.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-rose-500 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Confirmar eliminar
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteConvId(null)}
                        className="rounded-lg border border-slate-700 px-2 py-1.5 text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteConvId(activeConv.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 px-2.5 py-1.5 text-[11px] font-semibold text-rose-500 hover:bg-rose-500/10 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Eliminar
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 4-Column Control KPIs */}
      {activeConv && control && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <NeonKpiCard
            label="Convocados"
            value={`${control.calledCount}/${control.targetCount}`}
            subtitle={`${control.titularesCount} titulares · ${control.suplentesCount} suplentes`}
            accentColor="#3B7DDD"
            visualKey="partido"
            helpId="convocatorias.kpi_convocados"
            icon={<Users className="h-4 w-4" />}
          />
          <NeonKpiCard
            label="Confirmados"
            value={control.confirmadosCount}
            subtitle="Asistencia confirmada por el jugador"
            accentColor="#2E8B6D"
            visualKey="asistencia"
            helpId="convocatorias.kpi_confirmados"
            icon={<CheckCircle2 className="h-4 w-4" />}
          />
          <NeonKpiCard
            label="Pendientes"
            value={control.pendientesRsvpCount}
            subtitle="Esperando respuesta de citación"
            accentColor="#C68A32"
            visualKey="calendario"
            helpId="convocatorias.kpi_pendientes"
            icon={<Smartphone className="h-4 w-4" />}
          />
          <NeonKpiCard
            label="No asistirán"
            value={control.noAsistiranCount}
            subtitle={
              control.noAsistiranCount > 0
                ? 'Requiere selección de reemplazo'
                : 'Sin bajas reportadas'
            }
            accentColor="#C83246"
            visualKey="alerta"
            subtitleAccent={control.noAsistiranCount > 0}
            helpId="convocatorias.kpi_bajas"
            icon={<AlertTriangle className="h-4 w-4" />}
            onClick={
              control.replacementNeeded[0] && isStaff
                ? () => setReplacingPlayer(control.replacementNeeded[0])
                : undefined
            }
          />
        </div>
      )}

      {/* Segmented Module Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className={`inline-flex flex-wrap items-center gap-1.5 rounded-xl border p-1 ${
            isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-100 border-slate-200'
          }`}
        >
          {(
            [
              { id: 'gestion', label: 'Plantel y Control', icon: Users },
              { id: 'jugador', label: 'Vista Jugador', icon: Smartphone },
              { id: 'whatsapp', label: 'Lista WhatsApp', icon: MessageCircle },
              { id: 'historial', label: 'Historial y Perfil', icon: History },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <div key={t.id} className="inline-flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-rose-600 text-white shadow-sm'
                      : isDark
                      ? 'text-slate-300 hover:bg-slate-800'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
                <HelpInfoButton helpId={`convocatorias.tab_${t.id}`} size="xs" />
              </div>
            );
          })}
        </div>

        {activeConv && (
          <div className={`text-xs font-medium tabular-nums ${mutedTextCls}`}>
            <span>{activeConv.eventType}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{activeConv.dateLabel || formatSpanishDateLabel(activeConv.dateISO)}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{activeConv.matchTime} hs</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{activeConv.venue}</span>
          </div>
        )}
      </div>

      {/* Empty State */}
      {!activeConv && (
        <div className={`rounded-2xl border p-10 text-center space-y-3 ${surfaceCls}`}>
          <p className="font-display text-lg font-bold">No hay convocatorias creadas</p>
          <p className={`text-xs max-w-md mx-auto ${mutedTextCls}`}>
            Creá la primera convocatoria para partido, torneo o entrenamiento especial y gestioná el plantel completo.
          </p>
          {isStaff && (
            <button
              type="button"
              onClick={openCreateConvModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Crear convocatoria
            </button>
          )}
        </div>
      )}

      {/* TAB 1: GESTIÓN DE PLANTEL Y CONTROL */}
      {activeConv && activeTab === 'gestion' && (
        <div className="space-y-4">
          {/* Quick Replacement Banner if any declined */}
          {control && control.replacementNeeded.length > 0 && isStaff && (
            <div
              className={`rounded-2xl border p-4 space-y-3 ${
                isDark
                  ? 'bg-rose-950/35 border-rose-500/40'
                  : 'bg-rose-50 border-rose-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-rose-500 shrink-0" />
                  <h4 className="font-display text-sm font-extrabold">
                    Bajas confirmadas ({control.replacementNeeded.length}) · Reemplazo rápido disponible
                  </h4>
                </div>
                <span className={`text-xs ${mutedTextCls}`}>
                  Seleccioná un reemplazo para completar el cupo {control.calledCount}/{control.targetCount}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {control.replacementNeeded.map((declined) => (
                  <div
                    key={declined.personId}
                    className={`rounded-xl border p-3 flex items-center justify-between gap-3 ${surfaceCls}`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">
                        ❌ #{declined.dorsal} {declined.name} · {declined.position}
                      </p>
                      <p className={`text-[11px] truncate ${mutedTextCls}`}>
                        Motivo: {declined.declineReason || 'Informó que no podrá asistir'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditPlayerModal(activeConv.id, declined)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                          isDark
                            ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                            : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <Pencil className="h-3 w-3 text-sky-500" />
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => setReplacingPlayer(declined)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-rose-500 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <ArrowRightLeft className="h-3.5 w-3.5" />
                        Elegir reemplazo
                      </button>
                      <button
                        type="button"
                        aria-label={`Eliminar a ${declined.name}`}
                        onClick={() =>
                          void handleRemovePlayerFromConv(
                            activeConv.id,
                            declined.personId,
                            declined.name
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 p-1.5 text-[11px] font-semibold text-rose-500 hover:bg-rose-500/10 cursor-pointer shrink-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Event Metadata Card */}
          <div className={`rounded-2xl border p-4 space-y-3 ${surfaceCls}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-extrabold">
                Datos de la citación ·{' '}
                {formatCategoryFirstCallupTitle(
                  activeConv.title,
                  activeConv.category,
                  activeConv.eventType
                )}
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                {isStaff && (
                  <>
                    <button
                      type="button"
                      onClick={openCreateConvModal}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-500 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Plus className="h-3 w-3" />
                      Agregar
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditConvModal(activeConv)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                        isDark
                          ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                          : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Pencil className="h-3 w-3 text-sky-500" />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteConvId(activeConv.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 px-2.5 py-1 text-[11px] font-semibold text-rose-500 hover:bg-rose-500/10 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="h-3 w-3" />
                      Eliminar
                    </button>
                    <select
                      value={activeConv.status}
                      onChange={(e) =>
                        updateActiveConv({
                          status: e.target.value as ConvocatoriaRecord['status'],
                        })
                      }
                      className={`rounded-lg border px-2.5 py-1 text-xs font-bold outline-none ${
                        isDark
                          ? 'bg-slate-950 border-slate-700 text-slate-100'
                          : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    >
                      <option value="Abierta">Abierta</option>
                      <option value="Cerrada">Cerrada</option>
                      <option value="Finalizada">Finalizada</option>
                    </select>
                  </>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                  Categoría / División
                </label>
                <select
                  disabled={!isStaff}
                  value={activeConv.category}
                  onChange={(e) => {
                    const nextCat = e.target.value;
                    const linkedDisc = resolveDisciplineByCategoryName(nextCat);
                    const prevAutoTitle1 = `${activeConv.category} — ${activeConv.eventType}`;
                    const prevAutoTitle2 = `${activeConv.eventType} — ${activeConv.category}`;
                    const shouldSyncTitle =
                      activeConv.title === prevAutoTitle1 ||
                      activeConv.title === prevAutoTitle2 ||
                      !activeConv.title.trim();
                    updateActiveConv({
                      category: nextCat,
                      ...(linkedDisc ? { discipline: linkedDisc } : {}),
                      ...(shouldSyncTitle ? { title: `${nextCat} — ${activeConv.eventType}` } : {}),
                    });
                  }}
                  className={inputCls}
                >
                  {activeConv.category &&
                    !categorySelectOptions.some(
                      (c) => c.name.toLowerCase() === activeConv.category.trim().toLowerCase()
                    ) && (
                      <option value={activeConv.category}>{activeConv.category}</option>
                    )}
                  {categorySelectOptions.length > 0 ? (
                    categorySelectOptions.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                        {c.disciplineName ? ` · ${c.disciplineName}` : ''}
                      </option>
                    ))
                  ) : (
                    <option value="Primera División">Primera División</option>
                  )}
                </select>
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                  Local
                </label>
                <input
                  type="text"
                  disabled={!isStaff}
                  value={activeConv.localTeam}
                  onChange={(e) => updateActiveConv({ localTeam: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                  Visitante / Rival
                </label>
                <input
                  type="text"
                  disabled={!isStaff}
                  value={activeConv.visitorTeam}
                  onChange={(e) => updateActiveConv({ visitorTeam: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                  Fecha
                </label>
                <input
                  type="date"
                  disabled={!isStaff}
                  value={activeConv.dateISO}
                  style={{ colorScheme: isDark ? 'dark' : 'light' }}
                  onChange={(e) =>
                    updateActiveConv({
                      dateISO: e.target.value,
                      dateLabel: formatSpanishDateLabel(e.target.value),
                    })
                  }
                  className={`${inputCls} tabular-nums`}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                    Hora partido
                  </label>
                  <ClockTimeInput
                    disabled={!isStaff}
                    isDark={isDark}
                    label="Hora partido"
                    value={activeConv.matchTime}
                    onChange={(val) => updateActiveConv({ matchTime: val })}
                    inputClassName={inputCls}
                  />
                </div>
                <div>
                  <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                    Presentación
                  </label>
                  <ClockTimeInput
                    disabled={!isStaff}
                    isDark={isDark}
                    label="Presentación"
                    value={activeConv.presentationTime}
                    onChange={(val) => updateActiveConv({ presentationTime: val })}
                    inputClassName={inputCls}
                  />
                </div>
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                  Lugar / Estadio
                </label>
                <input
                  type="text"
                  disabled={!isStaff}
                  value={activeConv.venue}
                  onChange={(e) => updateActiveConv({ venue: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                  Vestimenta
                </label>
                <input
                  type="text"
                  disabled={!isStaff}
                  value={activeConv.attire}
                  onChange={(e) => updateActiveConv({ attire: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                  Cupo objetivo
                </label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  disabled={!isStaff}
                  value={activeConv.targetSquadSize}
                  onChange={(e) =>
                    updateActiveConv({
                      targetSquadSize: Math.max(1, Math.min(60, Number(e.target.value) || 18)),
                    })
                  }
                  className={`${inputCls} tabular-nums`}
                />
              </div>
            </div>
          </div>

          {/* Squad Selection Toolbar & Table */}
          <div className={`rounded-2xl border p-4 space-y-4 ${surfaceCls}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
                <div className="relative flex-1 min-w-[180px] max-w-xs">
                  <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar jugador o dorsal..."
                    className={`${inputCls} pl-8`}
                  />
                </div>
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className={`rounded-xl border px-3 py-2 text-xs outline-none ${
                    isDark
                      ? 'bg-slate-950 border-slate-800 text-slate-100'
                      : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                >
                  {categoryFilterOptions.map((c) => (
                    <option key={c} value={c}>
                      {c === 'Todas' ? 'Todas las categorías' : c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {isStaff && (
                  <button
                    type="button"
                    onClick={() => openAddPlayerModal(activeConv.id, 'convocado')}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-500 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Agregar jugador
                  </button>
                )}
                {(
                  [
                    { id: 'all', label: 'Todos' },
                    { id: 'convocado', label: '🟢 Convocado' },
                    { id: 'suplente', label: '🟡 Suplente' },
                    { id: 'pendiente', label: '⚪ Pendiente' },
                    { id: 'no_convocado', label: '🔴 No conv.' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilterSelection(f.id)}
                    className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      filterSelection === f.id
                        ? 'bg-rose-600 border-rose-500 text-white'
                        : isDark
                        ? 'bg-slate-950 border-slate-800 text-slate-300'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Roster Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr
                    className={`border-b text-[11px] font-bold uppercase tracking-wider ${
                      isDark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'
                    }`}
                  >
                    <th className="py-2.5 px-2">#</th>
                    <th className="py-2.5 px-2">Jugador</th>
                    <th className="py-2.5 px-2">Estado de citación</th>
                    <th className="py-2.5 px-2">Rol táctico</th>
                    <th className="py-2.5 px-2">Confirmación (RSVP)</th>
                    {isStaff && <th className="py-2.5 px-2 text-right">Acciones</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/30 text-xs">
                  {filteredRoster.map((player) => {
                    const rsvpMeta = RSVP_STATUS_META[player.rsvpStatus];
                    return (
                      <tr
                        key={player.personId}
                        className={isDark ? 'hover:bg-slate-800/40' : 'hover:bg-slate-50'}
                      >
                        <td className="py-2.5 px-2 w-16">
                          <input
                            type="number"
                            min={1}
                            max={99}
                            disabled={!isStaff}
                            value={player.dorsal}
                            onChange={(e) =>
                              handleSetPlayerPatch(player.personId, {
                                dorsal: Math.max(1, Number(e.target.value) || 1),
                              })
                            }
                            className={`w-12 rounded-lg border px-1.5 py-1 text-center font-mono font-bold tabular-nums text-xs ${
                              isDark
                                ? 'bg-slate-950 border-slate-800 text-slate-100'
                                : 'bg-white border-slate-300 text-slate-900'
                            }`}
                          />
                        </td>
                        <td className="py-2.5 px-2 min-w-[180px]">
                          <p className="font-bold leading-tight">{player.name}</p>
                          <p className={`text-[11px] ${mutedTextCls}`}>
                            {player.positionLabel || player.position}
                            {player.replacedFromName && (
                              <>
                                <span className="mx-1" aria-hidden="true">·</span>
                                <span className="text-emerald-500 font-semibold">
                                  Entra por {player.replacedFromName}
                                </span>
                              </>
                            )}
                            {player.selectionReason && !player.replacedFromName && (
                              <>
                                <span className="mx-1" aria-hidden="true">·</span>
                                <span>{player.selectionReason}</span>
                              </>
                            )}
                          </p>
                        </td>
                        <td className="py-2.5 px-2">
                          <div className="flex flex-wrap items-center gap-1">
                            {(
                              ['convocado', 'suplente', 'pendiente', 'no_convocado'] as const
                            ).map((st) => {
                              const meta = SELECTION_STATUS_META[st];
                              const active = player.selectionStatus === st;
                              return (
                                <button
                                  key={st}
                                  type="button"
                                  disabled={!isStaff}
                                  onClick={() => handleSetSelectionStatus(player.personId, st)}
                                  className={`rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                                    isStaff ? 'cursor-pointer' : 'cursor-default opacity-80'
                                  } ${
                                    active
                                      ? meta.toneClass
                                      : isDark
                                      ? 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200'
                                      : 'border-slate-200 bg-white text-slate-500 hover:text-slate-900'
                                  }`}
                                >
                                  {meta.dot} {meta.short}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                        <td className="py-2.5 px-2">
                          <select
                            disabled={!isStaff || player.selectionStatus === 'no_convocado'}
                            value={player.tacticalRole}
                            onChange={(e) =>
                              handleSetPlayerPatch(player.personId, {
                                tacticalRole: e.target.value as 'titular' | 'suplente',
                              })
                            }
                            className={`rounded-lg border px-2 py-1 text-[11px] font-semibold outline-none ${
                              isDark
                                ? 'bg-slate-950 border-slate-800 text-slate-200'
                                : 'bg-white border-slate-300 text-slate-800'
                            }`}
                          >
                            <option value="titular">Titular</option>
                            <option value="suplente">Suplente</option>
                          </select>
                        </td>
                        <td className="py-2.5 px-2">
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[11px] font-bold">
                                {rsvpMeta.icon} {rsvpMeta.label}
                              </span>
                              {isStaff && (
                                <select
                                  aria-label={`RSVP ${player.name}`}
                                  value={player.rsvpStatus}
                                  onChange={(e) => {
                                    const nextRsvp = e.target.value as ConvocatoriaRsvpStatus;
                                    void respondToConvocatoria(activeConv.id, {
                                      personId: player.personId,
                                      playerName: player.name,
                                      status: nextRsvp,
                                    });
                                  }}
                                  className={`rounded border px-1.5 py-0.5 text-[10px] ${
                                    isDark
                                      ? 'bg-slate-950 border-slate-800 text-slate-300'
                                      : 'bg-slate-50 border-slate-300 text-slate-700'
                                  }`}
                                >
                                  <option value="pendiente">Pendiente</option>
                                  <option value="confirmado">Confirmado</option>
                                  <option value="no_asiste">No asistirá</option>
                                </select>
                              )}
                            </div>
                            {player.rsvpStatus === 'no_asiste' && player.declineReason && (
                              <span className="text-[10px] text-rose-400 truncate max-w-[180px]">
                                {player.declineReason}
                              </span>
                            )}
                          </div>
                        </td>
                        {isStaff && (
                          <td className="py-2.5 px-2 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {player.rsvpStatus === 'no_asiste' &&
                                player.selectionStatus !== 'no_convocado' && (
                                  <button
                                    type="button"
                                    onClick={() => setReplacingPlayer(player)}
                                    className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-500 cursor-pointer whitespace-nowrap shrink-0"
                                  >
                                    <ArrowRightLeft className="h-3 w-3" />
                                    Reemplazar
                                  </button>
                                )}
                              <button
                                type="button"
                                onClick={() => openEditPlayerModal(activeConv.id, player)}
                                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                                  isDark
                                    ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                                    : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                                }`}
                              >
                                <Pencil className="h-3 w-3 text-sky-500" />
                                Editar
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void handleRemovePlayerFromConv(
                                    activeConv.id,
                                    player.personId,
                                    player.name
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 px-2 py-1 text-[11px] font-semibold text-rose-500 hover:bg-rose-500/10 cursor-pointer whitespace-nowrap shrink-0"
                              >
                                <Trash2 className="h-3 w-3" />
                                Eliminar
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setPreviewPlayerId(player.personId);
                                  setActiveTab('jugador');
                                }}
                                className={`rounded-lg border px-2 py-1 text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                                  isDark
                                    ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                                    : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                                }`}
                              >
                                Ver aviso
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Quick Add Player */}
            {isStaff && (
              <form
                onSubmit={handleAddManualPlayer}
                className={`pt-3 border-t flex flex-wrap items-end gap-2.5 ${
                  isDark ? 'border-slate-800' : 'border-slate-200'
                }`}
              >
                <div className="flex-1 min-w-[180px]">
                  <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                    Agregar jugador rápido a la convocatoria
                  </label>
                  <input
                    type="text"
                    value={manualName}
                    onChange={(e) => setManualName(e.target.value)}
                    placeholder="Nombre y apellido..."
                    className={inputCls}
                  />
                </div>
                <div className="w-20">
                  <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                    Dorsal
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={manualDorsal}
                    onChange={(e) => setManualDorsal(e.target.value)}
                    className={`${inputCls} tabular-nums`}
                  />
                </div>
                <div className="w-28">
                  <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                    Posición
                  </label>
                  <select
                    value={manualPos}
                    onChange={(e) =>
                      setManualPos(e.target.value as 'ARQ' | 'DEF' | 'MED' | 'DEL')
                    }
                    className={inputCls}
                  >
                    <option value="ARQ">ARQ</option>
                    <option value="DEF">DEF</option>
                    <option value="MED">MED</option>
                    <option value="DEL">DEL</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-500 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Agregar
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: VISTA DEL JUGADOR (📱 El jugador recibe) */}
      {activeConv && activeTab === 'jugador' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Interactive Player Notification Card */}
          <div className={`lg:col-span-7 rounded-2xl border p-5 space-y-4 ${surfaceCls}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xl" aria-hidden="true">📢</span>
                <div>
                  <h3 className="font-display text-lg font-extrabold leading-tight">
                    {activePlayerPreview?.selectionStatus === 'no_convocado'
                      ? 'Estado de convocatoria'
                      : 'Fuiste convocado'}
                  </h3>
                  <p className={`text-xs ${mutedTextCls}`}>
                    {activePlayerPreview
                      ? `${activePlayerPreview.name} · ${
                          SELECTION_STATUS_META[activePlayerPreview.selectionStatus].dot
                        } ${SELECTION_STATUS_META[activePlayerPreview.selectionStatus].label}`
                      : 'Sin jugador seleccionado'}
                  </p>
                </div>
              </div>

              {isStaff && (
                <select
                  aria-label="Simular vista jugador"
                  value={activePlayerPreview?.personId || ''}
                  onChange={(e) => setPreviewPlayerId(e.target.value)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold outline-none ${
                    isDark
                      ? 'bg-slate-950 border-slate-800 text-slate-100'
                      : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                >
                  {effectivePlayers.map((p) => (
                    <option key={p.personId} value={p.personId}>
                      Vista como: #{p.dorsal} {p.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Structured Match Info matching user spec */}
            <div
              className={`rounded-xl border p-4 space-y-2.5 text-sm ${
                isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <p className="font-bold text-base">
                {activeConv.eventType}: {activeConv.localTeam} vs. {activeConv.visitorTeam}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs tabular-nums">
                <p>
                  <span className={mutedTextCls}>Fecha:</span>{' '}
                  <strong className="font-bold">
                    {activeConv.dateLabel || formatSpanishDateLabel(activeConv.dateISO)}
                  </strong>
                </p>
                <p>
                  <span className={mutedTextCls}>Hora de presentación:</span>{' '}
                  <strong className="font-bold">{activeConv.presentationTime} hs</strong>
                </p>
                <p className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-rose-500 shrink-0" />
                  <span className={mutedTextCls}>Lugar:</span>{' '}
                  <strong className="font-bold">{activeConv.venue}</strong>
                </p>
                <p className="flex items-center gap-1">
                  <Shirt className="h-3.5 w-3.5 text-sky-500 shrink-0" />
                  <span className={mutedTextCls}>Vestimenta:</span>{' '}
                  <strong className="font-bold">{activeConv.attire}</strong>
                </p>
              </div>
              {activeConv.dtSummaryObservation && (
                <p className={`pt-2 border-t text-xs ${isDark ? 'border-slate-800' : 'border-slate-200'} ${mutedTextCls}`}>
                  Indicaciones del DT: {activeConv.dtSummaryObservation}
                </p>
              )}
            </div>

            {activePlayerPreview && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-extrabold">¿Vas a asistir?</p>
                  <span className="text-xs font-bold">
                    Estado actual: {RSVP_STATUS_META[activePlayerPreview.rsvpStatus].icon}{' '}
                    {RSVP_STATUS_META[activePlayerPreview.rsvpStatus].label}
                  </span>
                </div>

                <div>
                  <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                    Motivo / observación (opcional si no podés asistir)
                  </label>
                  <input
                    type="text"
                    value={declineReasonDraft}
                    onChange={(e) => setDeclineReasonDraft(e.target.value)}
                    placeholder="Ej: Lesión, compromiso familiar, estudio..."
                    className={inputCls}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      void respondToConvocatoria(activeConv.id, {
                        personId: activePlayerPreview.personId,
                        playerName: activePlayerPreview.name,
                        status: 'confirmado',
                      });
                      showToast(`${activePlayerPreview.name} confirmó asistencia.`);
                    }}
                    className={`rounded-xl border px-4 py-3 text-xs font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      activePlayerPreview.rsvpStatus === 'confirmado'
                        ? 'bg-emerald-600 border-emerald-500 text-white'
                        : isDark
                        ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300 hover:bg-emerald-900/60'
                        : 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    CONFIRMAR
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void respondToConvocatoria(activeConv.id, {
                        personId: activePlayerPreview.personId,
                        playerName: activePlayerPreview.name,
                        status: 'no_asiste',
                        reason: declineReasonDraft,
                      });
                      showToast(`${activePlayerPreview.name} informó que no podrá asistir.`);
                    }}
                    className={`rounded-xl border px-4 py-3 text-xs font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      activePlayerPreview.rsvpStatus === 'no_asiste'
                        ? 'bg-rose-600 border-rose-500 text-white'
                        : isDark
                        ? 'bg-rose-950/40 border-rose-500/40 text-rose-300 hover:bg-rose-900/60'
                        : 'bg-rose-50 border-rose-300 text-rose-800 hover:bg-rose-100'
                    }`}
                  >
                    <XCircle className="h-4 w-4" />
                    NO PUEDO ASISTIR
                  </button>
                </div>

                {activePlayerPreview.rsvpStatus !== 'pendiente' && (
                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setDeclineReasonDraft(activePlayerPreview.declineReason || '');
                        showToast('Editá el motivo y confirmá nuevamente.');
                      }}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                        isDark
                          ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                          : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Pencil className="h-3 w-3 text-sky-500" />
                      Editar respuesta
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void respondToConvocatoria(activeConv.id, {
                          personId: activePlayerPreview.personId,
                          playerName: activePlayerPreview.name,
                          status: 'pendiente',
                          reason: '',
                        });
                        setDeclineReasonDraft('');
                        showToast('Respuesta restablecida a Pendiente.');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 px-2.5 py-1 text-[11px] font-semibold text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                      Eliminar respuesta
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Summary of Confirmation Status */}
          <div className={`lg:col-span-5 rounded-2xl border p-5 space-y-3 ${surfaceCls}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-display text-sm font-extrabold">
                Lista de citados ({control?.calledCount || 0})
              </h4>
              {isStaff && (
                <button
                  type="button"
                  onClick={() => openAddPlayerModal(activeConv.id, 'convocado')}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-500 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3 w-3" />
                  Agregar
                </button>
              )}
            </div>
            <div className="space-y-1.5 max-h-[380px] overflow-y-auto pr-1">
              {effectivePlayers
                .filter((p) => p.selectionStatus !== 'no_convocado')
                .map((p) => (
                  <div
                    key={p.personId}
                    className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 text-xs ${
                      isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <span className="font-semibold truncate">
                      {SELECTION_STATUS_META[p.selectionStatus].dot} #{p.dorsal} {p.name}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[11px] font-bold whitespace-nowrap">
                        {RSVP_STATUS_META[p.rsvpStatus].icon} {RSVP_STATUS_META[p.rsvpStatus].label}
                      </span>
                      {isStaff && (
                        <>
                          <button
                            type="button"
                            aria-label={`Editar ${p.name}`}
                            onClick={() => openEditPlayerModal(activeConv.id, p)}
                            className={`rounded border p-1 cursor-pointer ${
                              isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-100'
                            }`}
                          >
                            <Pencil className="h-3 w-3 text-sky-500" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Eliminar ${p.name}`}
                            onClick={() =>
                              void handleRemovePlayerFromConv(activeConv.id, p.personId, p.name)
                            }
                            className="rounded border border-rose-500/30 p-1 text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: COMPARTIR POR WHATSAPP */}
      {activeConv && activeTab === 'whatsapp' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Config Left */}
          <div className={`lg:col-span-5 rounded-2xl border p-5 space-y-4 ${surfaceCls}`}>
            <div>
              <h3 className="font-display text-base font-extrabold">
                Configurar lista de citados para WhatsApp
              </h3>
              <p className={`text-xs mt-0.5 ${mutedTextCls}`}>
                Personalizá el saludo, la nota importante y los elementos obligatorios antes de enviar al grupo.
              </p>
            </div>

            <div>
              <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                Saludo inicial
              </label>
              <textarea
                rows={2}
                disabled={!isStaff}
                value={activeConv.whatsappGreeting}
                onChange={(e) => updateActiveConv({ whatsappGreeting: e.target.value })}
                className={inputCls}
              />
            </div>

            <div>
              <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                Nota importante (💧 IMPORTANTE)
              </label>
              <input
                type="text"
                disabled={!isStaff}
                value={activeConv.whatsappImportantNote}
                onChange={(e) => updateActiveConv({ whatsappImportantNote: e.target.value })}
                className={inputCls}
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className={`block text-[11px] font-semibold ${mutedTextCls}`}>
                  Recordatorios (⚠️ NO OLVIDAR)
                </label>
                {isStaff && (
                  <button
                    type="button"
                    onClick={() => {
                      updateActiveConv({ whatsappChecklist: [...DEFAULT_WHATSAPP_CHECKLIST] });
                      setEditingChecklistIdx(null);
                      showToast('Recordatorios predeterminados restaurados.');
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-500 hover:underline cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Restaurar
                  </button>
                )}
              </div>
              <div className="space-y-1.5">
                {activeConv.whatsappChecklist.map((item, idx) => {
                  const isEditingThis = editingChecklistIdx === idx;
                  return (
                    <div key={`${item}_${idx}`} className="flex items-center gap-1.5">
                      {isEditingThis ? (
                        <input
                          type="text"
                          autoFocus
                          value={editingChecklistDraft}
                          onChange={(e) => setEditingChecklistDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              if (!editingChecklistDraft.trim()) return;
                              const next = [...activeConv.whatsappChecklist];
                              next[idx] = editingChecklistDraft.trim();
                              updateActiveConv({ whatsappChecklist: next });
                              setEditingChecklistIdx(null);
                            }
                          }}
                          className={inputCls}
                        />
                      ) : (
                        <div
                          className={`flex-1 rounded-xl border px-3 py-2 text-xs font-medium ${
                            isDark
                              ? 'bg-slate-950 border-slate-800 text-slate-200'
                              : 'bg-slate-50 border-slate-300 text-slate-800'
                          }`}
                        >
                          {item}
                        </div>
                      )}
                      {isStaff && (
                        <>
                          {isEditingThis ? (
                            <button
                              type="button"
                              aria-label="Guardar ítem"
                              onClick={() => {
                                if (!editingChecklistDraft.trim()) return;
                                const next = [...activeConv.whatsappChecklist];
                                next[idx] = editingChecklistDraft.trim();
                                updateActiveConv({ whatsappChecklist: next });
                                setEditingChecklistIdx(null);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-2 text-[11px] font-bold text-white hover:bg-emerald-500 cursor-pointer shrink-0"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Guardar
                            </button>
                          ) : (
                            <button
                              type="button"
                              aria-label="Editar ítem"
                              onClick={() => {
                                setEditingChecklistIdx(idx);
                                setEditingChecklistDraft(item);
                              }}
                              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-2 text-[11px] font-semibold cursor-pointer shrink-0 ${
                                isDark
                                  ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                                  : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              <Pencil className="h-3.5 w-3.5 text-sky-500" />
                              Editar
                            </button>
                          )}
                          <button
                            type="button"
                            aria-label="Eliminar ítem"
                            onClick={() => {
                              const next = activeConv.whatsappChecklist.filter((_, i) => i !== idx);
                              updateActiveConv({ whatsappChecklist: next });
                              if (editingChecklistIdx === idx) setEditingChecklistIdx(null);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 px-2 py-2 text-[11px] font-semibold text-rose-500 hover:bg-rose-500/10 cursor-pointer shrink-0"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Eliminar
                          </button>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
              {isStaff && (
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={newChecklistItem}
                    onChange={(e) => setNewChecklistItem(e.target.value)}
                    placeholder="Agregar ítem (ej: 🧥 Campera del club)"
                    className={inputCls}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newChecklistItem.trim()) return;
                      updateActiveConv({
                        whatsappChecklist: [
                          ...activeConv.whatsappChecklist,
                          newChecklistItem.trim(),
                        ],
                      });
                      setNewChecklistItem('');
                    }}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-500 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Agregar
                  </button>
                </div>
              )}
            </div>

            {isStaff && (
              <div className="space-y-2 pt-2 border-t border-slate-800/40">
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-[11px] font-semibold ${mutedTextCls}`}>
                    Citados en lista WhatsApp (
                    {effectivePlayers.filter((p) => p.selectionStatus !== 'no_convocado').length})
                  </span>
                  <button
                    type="button"
                    onClick={() => openAddPlayerModal(activeConv.id, 'convocado')}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-500 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-3 w-3" />
                    Agregar jugador
                  </button>
                </div>
                <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
                  {effectivePlayers
                    .filter((p) => p.selectionStatus !== 'no_convocado')
                    .map((p) => (
                      <div
                        key={p.personId}
                        className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs ${
                          isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <span className="truncate font-medium">
                          #{p.dorsal} {p.name}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditPlayerModal(activeConv.id, p)}
                            className="rounded border border-slate-700/50 px-1.5 py-0.5 text-[10px] font-semibold text-sky-500 hover:bg-sky-500/10 cursor-pointer"
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void handleRemovePlayerFromConv(activeConv.id, p.personId, p.name)
                            }
                            className="rounded border border-rose-500/30 px-1.5 py-0.5 text-[10px] font-semibold text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                          >
                            Eliminar
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            <div className="space-y-2 pt-2 border-t border-slate-800/40 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={waExcludeDeclined}
                  onChange={(e) => setWaExcludeDeclined(e.target.checked)}
                />
                <span>Excluir jugadores que informaron &quot;No asistirá&quot;</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={waIncludeDorsal}
                  onChange={(e) => setWaIncludeDorsal(e.target.checked)}
                />
                <span>Incluir número de dorsal (#) delante del nombre</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={waIncludeSuplentesTag}
                  onChange={(e) => setWaIncludeSuplentesTag(e.target.checked)}
                />
                <span>Diferenciar suplentes en la lista</span>
              </label>
            </div>
          </div>

          {/* Live WhatsApp Message Preview Right */}
          <div className={`lg:col-span-7 rounded-2xl border p-5 space-y-4 ${surfaceCls}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-display text-sm font-extrabold flex items-center gap-2">
                <MessageCircle className="h-4 w-4 text-emerald-500" />
                Vista previa exacta de WhatsApp
              </h4>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyWhatsApp()}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    waCopied
                      ? 'bg-emerald-600 border-emerald-500 text-white'
                      : isDark
                      ? 'border-slate-700 bg-slate-950 text-slate-100 hover:bg-slate-800'
                      : 'border-slate-300 bg-white text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  {waCopied ? <Check className="h-3.5 w-3.5" /> : <ClipboardCopy className="h-3.5 w-3.5" />}
                  {waCopied ? 'Copiado' : 'Copiar texto'}
                </button>
                <a
                  href={buildWhatsAppShareUrl(whatsappMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-emerald-500 transition-colors whitespace-nowrap shrink-0"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Enviar por WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(`convocatoria_${activeConv.dateISO}.csv`, [
                      ['Dorsal', 'Jugador', 'Posición', 'Citación', 'Rol', 'RSVP', 'Asistencia', 'Minutos', 'Observación DT'],
                      ...effectivePlayers
                        .filter((p) => p.selectionStatus !== 'no_convocado')
                        .map((p) => [
                          p.dorsal,
                          p.name,
                          p.position,
                          SELECTION_STATUS_META[p.selectionStatus].label,
                          p.tacticalRole,
                          RSVP_STATUS_META[p.rsvpStatus].label,
                          p.attendanceOutcome,
                          p.minutesPlayed,
                          p.dtObservation,
                        ]),
                    ])
                  }
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                    isDark
                      ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                      : 'border-slate-300 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <Download className="h-3.5 w-3.5" />
                  CSV
                </button>
              </div>
            </div>

            <pre
              className={`rounded-xl border p-4 text-xs leading-relaxed whitespace-pre-wrap font-sans select-all ${
                isDark
                  ? 'bg-[#0B141A] border-emerald-900/50 text-slate-100'
                  : 'bg-[#ECE5DD] border-emerald-300 text-slate-900'
              }`}
            >
              {whatsappMessage}
            </pre>
          </div>
        </div>
      )}

      {/* TAB 4: HISTORIAL, REGISTRO POST-PARTIDO Y PERFIL DEL JUGADOR */}
      {activeConv && activeTab === 'historial' && (
        <div className="space-y-5">
          {/* Post-match / Call-up Attendance, Minutes, Result & DT Notes */}
          <div className={`rounded-2xl border p-4 space-y-4 ${surfaceCls}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-extrabold">
                  Registro de asistencia, minutos y observaciones · {activeConv.title}
                </h3>
                <p className={`text-xs ${mutedTextCls}`}>
                  Estos datos alimentan automáticamente el historial de temporada en el perfil de cada jugador.
                </p>
              </div>
              {isStaff && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openAddPlayerModal(activeConv.id, 'convocado')}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Agregar jugador
                  </button>
                  <button
                    type="button"
                    onClick={handleSyncFromLinkedMatch}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                      isDark
                        ? 'border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800'
                        : 'border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                    Sincronizar con Partido
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                  Resultado del partido / evento
                </label>
                <input
                  type="text"
                  disabled={!isStaff}
                  value={activeConv.matchResult}
                  onChange={(e) => updateActiveConv({ matchResult: e.target.value })}
                  placeholder="Ej: 2 - 1 (Victoria)"
                  className={inputCls}
                />
              </div>
              <div className="md:col-span-2">
                <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                  Observación general del DT
                </label>
                <input
                  type="text"
                  disabled={!isStaff}
                  value={activeConv.dtSummaryObservation}
                  onChange={(e) => updateActiveConv({ dtSummaryObservation: e.target.value })}
                  placeholder="Balance táctico, puntualidad, aspectos a mejorar..."
                  className={inputCls}
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr
                    className={`border-b text-[11px] font-bold uppercase tracking-wider ${
                      isDark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'
                    }`}
                  >
                    <th className="py-2 px-2">Jugador</th>
                    <th className="py-2 px-2">Titular / Suplente</th>
                    <th className="py-2 px-2">Asistencia real</th>
                    <th className="py-2 px-2">Minutos jugados</th>
                    <th className="py-2 px-2">Observaciones del DT</th>
                    {isStaff && <th className="py-2 px-2 text-right">Acciones</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/30 text-xs">
                  {effectivePlayers
                    .filter((p) => p.selectionStatus !== 'no_convocado')
                    .map((p) => (
                      <tr key={p.personId}>
                        <td className="py-2 px-2 font-bold">
                          #{p.dorsal} {p.name}
                        </td>
                        <td className="py-2 px-2">
                          <select
                            disabled={!isStaff}
                            value={p.tacticalRole}
                            onChange={(e) =>
                              handleSetPlayerPatch(p.personId, {
                                tacticalRole: e.target.value as 'titular' | 'suplente',
                              })
                            }
                            className={`rounded-lg border px-2 py-1 text-xs ${
                              isDark
                                ? 'bg-slate-950 border-slate-800 text-slate-100'
                                : 'bg-white border-slate-300 text-slate-900'
                            }`}
                          >
                            <option value="titular">Titular</option>
                            <option value="suplente">Suplente</option>
                          </select>
                        </td>
                        <td className="py-2 px-2">
                          <select
                            disabled={!isStaff}
                            value={p.attendanceOutcome}
                            onChange={(e) =>
                              handleSetPlayerPatch(p.personId, {
                                attendanceOutcome: e.target
                                  .value as ConvocatoriaAttendanceOutcome,
                              })
                            }
                            className={`rounded-lg border px-2 py-1 text-xs ${
                              isDark
                                ? 'bg-slate-950 border-slate-800 text-slate-100'
                                : 'bg-white border-slate-300 text-slate-900'
                            }`}
                          >
                            <option value="pendiente">Pendiente</option>
                            <option value="asistio">Asistió</option>
                            <option value="no_asistio">No asistió</option>
                          </select>
                        </td>
                        <td className="py-2 px-2 w-28">
                          <input
                            type="number"
                            min={0}
                            max={150}
                            disabled={!isStaff}
                            value={p.minutesPlayed}
                            onChange={(e) =>
                              handleSetPlayerPatch(p.personId, {
                                minutesPlayed: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className={`${inputCls} w-20 tabular-nums text-center`}
                          />
                        </td>
                        <td className="py-2 px-2 min-w-[220px]">
                          <input
                            type="text"
                            disabled={!isStaff}
                            value={p.dtObservation}
                            onChange={(e) =>
                              handleSetPlayerPatch(p.personId, { dtObservation: e.target.value })
                            }
                            placeholder="Nota técnica del jugador..."
                            className={inputCls}
                          />
                        </td>
                        {isStaff && (
                          <td className="py-2 px-2 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditPlayerModal(activeConv.id, p)}
                                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                                  isDark
                                    ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                                    : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                                }`}
                              >
                                <Pencil className="h-3 w-3 text-sky-500" />
                                Editar
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void handleRemovePlayerFromConv(
                                    activeConv.id,
                                    p.personId,
                                    p.name
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 px-2 py-1 text-[11px] font-semibold text-rose-500 hover:bg-rose-500/10 cursor-pointer whitespace-nowrap shrink-0"
                              >
                                <Trash2 className="h-3 w-3" />
                                Eliminar
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Season Player Profile Inspector */}
          <div className={`rounded-2xl border p-5 space-y-4 ${surfaceCls}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-extrabold">
                  Perfil de Convocatorias del Jugador (Temporada)
                </h3>
                <p className={`text-xs ${mutedTextCls}`}>
                  Resumen acumulado en convocatorias, titularidades, suplencias, asistencias y minutos jugados.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {isStaff && (
                  <button
                    type="button"
                    onClick={() => {
                      setHistTargetConvId(convocatorias[0]?.id || '__new__');
                      setHistDateISO(new Date().toISOString().slice(0, 10));
                      setHistObservation('');
                      setHistoryAddOpen(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-500 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Agregar registro
                  </button>
                )}
                <select
                  aria-label="Seleccionar jugador para historial"
                  value={historyTarget.id || ''}
                  onChange={(e) => setHistoryPlayerKey(e.target.value)}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold outline-none ${
                    isDark
                      ? 'bg-slate-950 border-slate-800 text-slate-100'
                      : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                >
                  {persons
                    .filter((p) => p.profileKind === 'Deportista')
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.fullName} · {p.categoryName}
                      </option>
                    ))}
                  {persons.filter((p) => p.profileKind === 'Deportista').length === 0 &&
                    effectivePlayers.map((p) => (
                      <option key={p.personId} value={p.personId}>
                        {p.name}
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { label: 'Convocatorias esta temporada', value: seasonStats.totalConvocatorias },
                { label: 'Titular', value: seasonStats.titularCount },
                { label: 'Suplente', value: seasonStats.suplenteCount },
                { label: 'Asistencias', value: seasonStats.asistenciasCount },
                { label: 'No asistió', value: seasonStats.noAsistioCount },
                { label: 'Minutos jugados', value: `${seasonStats.totalMinutesPlayed}'` },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className={`rounded-xl border p-3 ${
                    isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <p className={`text-[11px] font-semibold ${mutedTextCls}`}>{stat.label}</p>
                  <p className="font-display text-2xl font-extrabold tabular-nums mt-1">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            {seasonStats.historyEntries.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr
                      className={`border-b text-[11px] font-bold uppercase tracking-wider ${
                        isDark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'
                      }`}
                    >
                      <th className="py-2 px-2">Fecha</th>
                      <th className="py-2 px-2">Convocatoria / Partido</th>
                      <th className="py-2 px-2">Rol</th>
                      <th className="py-2 px-2">Asistencia</th>
                      <th className="py-2 px-2">Minutos</th>
                      <th className="py-2 px-2">Resultado</th>
                      <th className="py-2 px-2">Observaciones DT</th>
                      {isStaff && <th className="py-2 px-2 text-right">Acciones</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/30 text-xs tabular-nums">
                    {seasonStats.historyEntries.map((item) => {
                      const sourceConv = convocatorias.find((c) => c.id === item.convocatoriaId);
                      const sourceEntry = sourceConv
                        ? resolveEffectivePlayers(sourceConv).find((ep) =>
                            matchesPersonEntry(ep, historyTarget)
                          )
                        : undefined;
                      return (
                        <tr key={item.convocatoriaId}>
                          <td className="py-2 px-2 whitespace-nowrap">{item.dateLabel || item.dateISO}</td>
                          <td className="py-2 px-2">
                            <p className="font-bold">{item.title}</p>
                            <p className={`text-[11px] ${mutedTextCls}`}>{item.opponentLabel}</p>
                          </td>
                          <td className="py-2 px-2 capitalize">{item.tacticalRole}</td>
                          <td className="py-2 px-2">
                            {item.attendanceOutcome === 'asistio'
                              ? 'Asistió'
                              : item.attendanceOutcome === 'no_asistio'
                              ? 'No asistió'
                              : 'Pendiente'}
                          </td>
                          <td className="py-2 px-2 font-mono font-bold">{item.minutesPlayed}&apos;</td>
                          <td className="py-2 px-2">{item.matchResult}</td>
                          <td className="py-2 px-2">{item.dtObservation || '—'}</td>
                          {isStaff && (
                            <td className="py-2 px-2 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                {sourceEntry && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openEditPlayerModal(item.convocatoriaId, sourceEntry)
                                    }
                                    className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                                      isDark
                                        ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                                        : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                                    }`}
                                  >
                                    <Pencil className="h-3 w-3 text-sky-500" />
                                    Editar
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleRemovePlayerFromConv(
                                      item.convocatoriaId,
                                      sourceEntry?.personId || historyTarget.id || '',
                                      sourceEntry?.name || historyTarget.fullName
                                    )
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 px-2 py-1 text-[11px] font-semibold text-rose-500 hover:bg-rose-500/10 cursor-pointer whitespace-nowrap shrink-0"
                                >
                                  <Trash2 className="h-3 w-3" />
                                  Eliminar
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className={`text-xs ${mutedTextCls}`}>
                Este jugador todavía no registra citaciones en convocatorias de esta temporada.
              </p>
            )}
          </div>
        </div>
      )}

      {/* MODAL: CREAR / EDITAR CONVOCATORIA */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateConvocatoria}
            className={`w-full max-w-2xl rounded-2xl border p-5 space-y-4 max-h-[90vh] overflow-y-auto ${surfaceCls}`}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-lg font-extrabold">
                {editingConvId ? 'Editar Convocatoria' : 'Nueva Convocatoria'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingConvId(null);
                }}
                className="text-xs font-bold text-slate-400 hover:text-rose-500 cursor-pointer"
              >
                Cerrar
              </button>
            </div>

            {matchSheets.length > 0 && (
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                  Importar desde Partido cargado (opcional)
                </label>
                <select
                  value={newLinkedMatchId}
                  onChange={(e) => handleSelectLinkedMatch(e.target.value)}
                  className={inputCls}
                >
                  <option value="">Crear convocatoria manual</option>
                  {matchSheets.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.dateStr} · {m.competition} vs. {m.rivalName} ({m.category})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                  Categoría / División
                </label>
                <select
                  value={newCategory}
                  onChange={(e) => {
                    const nextCat = e.target.value;
                    setNewCategory(nextCat);
                    const linkedDisc = resolveDisciplineByCategoryName(nextCat);
                    if (linkedDisc) setNewDiscipline(linkedDisc);
                    if (titleAutoSync) {
                      setNewTitle(`${nextCat} — ${newEventType}`);
                    }
                  }}
                  className={inputCls}
                >
                  {newCategory &&
                    !categorySelectOptions.some(
                      (c) => c.name.toLowerCase() === newCategory.trim().toLowerCase()
                    ) && <option value={newCategory}>{newCategory}</option>}
                  {categorySelectOptions.length > 0 ? (
                    categorySelectOptions.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                        {c.disciplineName ? ` · ${c.disciplineName}` : ''}
                      </option>
                    ))
                  ) : (
                    <option value="Primera División">Primera División</option>
                  )}
                </select>
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                  Disciplina
                </label>
                <select
                  value={newDiscipline}
                  onChange={(e) => setNewDiscipline(e.target.value)}
                  className={inputCls}
                >
                  {newDiscipline &&
                    !disciplineSelectOptions.some(
                      (d) => d.name.toLowerCase() === newDiscipline.trim().toLowerCase()
                    ) && <option value={newDiscipline}>{newDiscipline}</option>}
                  {disciplineSelectOptions.length > 0 ? (
                    disciplineSelectOptions.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.name}
                      </option>
                    ))
                  ) : (
                    <option value="Fútbol">Fútbol</option>
                  )}
                </select>
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                  Tipo de citación
                </label>
                <select
                  value={newEventType}
                  onChange={(e) => {
                    const nextType = e.target.value as ConvocatoriaEventType;
                    setNewEventType(nextType);
                    if (titleAutoSync) {
                      setNewTitle(`${newCategory} — ${nextType}`);
                    }
                  }}
                  className={inputCls}
                >
                  <option value="Partido">Partido</option>
                  <option value="Torneo">Torneo</option>
                  <option value="Entrenamiento especial">Entrenamiento especial</option>
                </select>
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                  Título
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => {
                    setNewTitle(e.target.value);
                    setTitleAutoSync(false);
                  }}
                  placeholder={`${newCategory || 'Primera División'} — ${newEventType}`}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                  Equipo Local
                </label>
                <input
                  type="text"
                  value={newLocalTeam}
                  onChange={(e) => setNewLocalTeam(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                  Equipo Visitante / Rival
                </label>
                <input
                  type="text"
                  value={newVisitorTeam}
                  onChange={(e) => setNewVisitorTeam(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                  Fecha
                </label>
                <input
                  type="date"
                  required
                  value={newDateISO}
                  style={{ colorScheme: isDark ? 'dark' : 'light' }}
                  onChange={(e) => setNewDateISO(e.target.value)}
                  className={`${inputCls} tabular-nums`}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                    Hora inicio
                  </label>
                  <ClockTimeInput
                    isDark={isDark}
                    label="Hora inicio"
                    value={newMatchTime}
                    onChange={setNewMatchTime}
                    inputClassName={inputCls}
                  />
                </div>
                <div>
                  <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                    Presentación
                  </label>
                  <ClockTimeInput
                    isDark={isDark}
                    label="Presentación"
                    value={newPresentationTime}
                    onChange={setNewPresentationTime}
                    inputClassName={inputCls}
                  />
                </div>
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                  Lugar / Estadio
                </label>
                <input
                  type="text"
                  value={newVenue}
                  onChange={(e) => setNewVenue(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                    Vestimenta
                  </label>
                  <input
                    type="text"
                    value={newAttire}
                    onChange={(e) => setNewAttire(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                    Cupo citados
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={newTargetSize}
                    onChange={(e) => setNewTargetSize(Number(e.target.value) || 18)}
                    className={`${inputCls} tabular-nums`}
                  />
                </div>
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                  Estado de la convocatoria
                </label>
                <select
                  value={newStatus}
                  onChange={(e) =>
                    setNewStatus(e.target.value as ConvocatoriaRecord['status'])
                  }
                  className={inputCls}
                >
                  <option value="Abierta">Abierta</option>
                  <option value="Cerrada">Cerrada</option>
                  <option value="Finalizada">Finalizada</option>
                </select>
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                  Resultado (opcional)
                </label>
                <input
                  type="text"
                  value={newMatchResult}
                  onChange={(e) => setNewMatchResult(e.target.value)}
                  placeholder="Ej: 2 - 1 (Victoria)"
                  className={inputCls}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                  Observaciones generales del DT
                </label>
                <input
                  type="text"
                  value={newDtSummary}
                  onChange={(e) => setNewDtSummary(e.target.value)}
                  placeholder="Indicaciones tácticas, punto de encuentro o notas..."
                  className={inputCls}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingConvId(null);
                }}
                className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-rose-500 cursor-pointer"
              >
                {editingConvId ? 'Guardar cambios' : 'Guardar convocatoria'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: AGREGAR / EDITAR JUGADOR EN CONVOCATORIA */}
      {playerModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSavePlayerModal}
            className={`w-full max-w-xl rounded-2xl border p-5 space-y-4 max-h-[90vh] overflow-y-auto ${surfaceCls}`}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-lg font-extrabold">
                {playerModal.mode === 'add' ? 'Agregar jugador a convocatoria' : 'Editar jugador'}
              </h3>
              <button
                type="button"
                onClick={() => setPlayerModal(null)}
                className="text-xs font-bold text-slate-400 hover:text-rose-500 cursor-pointer"
              >
                Cerrar
              </button>
            </div>

            {playerModal.mode === 'add' && persons.length > 0 && (
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                  Seleccionar del padrón institucional (opcional)
                </label>
                <select
                  value={playerModal.selectedExistingPersonId}
                  onChange={(e) => {
                    const pid = e.target.value;
                    const found = persons.find((p) => p.id === pid);
                    setPlayerModal((prev) =>
                      prev
                        ? {
                            ...prev,
                            selectedExistingPersonId: pid,
                            name: found ? found.fullName : prev.name,
                            dorsal: found
                              ? Number.parseInt(found.jerseyNumber, 10) || prev.dorsal
                              : prev.dorsal,
                            position: found
                              ? inferPlayerPosition(
                                  found.positionOrSpecialty || found.squadRole,
                                  0
                                )
                              : prev.position,
                            positionLabel: found
                              ? found.positionOrSpecialty || found.squadRole || prev.positionLabel
                              : prev.positionLabel,
                          }
                        : null
                    );
                  }}
                  className={inputCls}
                >
                  <option value="">Ingresar jugador manualmente...</option>
                  {persons
                    .filter((p) => p.profileKind === 'Deportista')
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        #{p.jerseyNumber || '—'} {p.fullName} · {p.categoryName}
                      </option>
                    ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                  Nombre y apellido
                </label>
                <input
                  type="text"
                  required
                  value={playerModal.name}
                  onChange={(e) =>
                    setPlayerModal((prev) => (prev ? { ...prev, name: e.target.value } : null))
                  }
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                    Dorsal
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={playerModal.dorsal}
                    onChange={(e) =>
                      setPlayerModal((prev) =>
                        prev ? { ...prev, dorsal: Number(e.target.value) || 1 } : null
                      )
                    }
                    className={`${inputCls} tabular-nums`}
                  />
                </div>
                <div>
                  <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                    Posición
                  </label>
                  <select
                    value={playerModal.position}
                    onChange={(e) =>
                      setPlayerModal((prev) =>
                        prev
                          ? {
                              ...prev,
                              position: e.target.value as 'ARQ' | 'DEF' | 'MED' | 'DEL',
                            }
                          : null
                      )
                    }
                    className={inputCls}
                  >
                    <option value="ARQ">ARQ</option>
                    <option value="DEF">DEF</option>
                    <option value="MED">MED</option>
                    <option value="DEL">DEL</option>
                  </select>
                </div>
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                  Estado de citación
                </label>
                <select
                  value={playerModal.selectionStatus}
                  onChange={(e) =>
                    setPlayerModal((prev) =>
                      prev
                        ? {
                            ...prev,
                            selectionStatus: e.target.value as ConvocatoriaSelectionStatus,
                          }
                        : null
                    )
                  }
                  className={inputCls}
                >
                  <option value="convocado">🟢 Convocado</option>
                  <option value="suplente">🟡 Suplente</option>
                  <option value="pendiente">⚪ Pendiente de confirmación</option>
                  <option value="no_convocado">🔴 No convocado</option>
                </select>
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                  Rol táctico
                </label>
                <select
                  value={playerModal.tacticalRole}
                  onChange={(e) =>
                    setPlayerModal((prev) =>
                      prev
                        ? {
                            ...prev,
                            tacticalRole: e.target.value as 'titular' | 'suplente',
                          }
                        : null
                    )
                  }
                  className={inputCls}
                >
                  <option value="titular">Titular</option>
                  <option value="suplente">Suplente</option>
                </select>
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                  Confirmación (RSVP)
                </label>
                <select
                  value={playerModal.rsvpStatus}
                  onChange={(e) =>
                    setPlayerModal((prev) =>
                      prev
                        ? {
                            ...prev,
                            rsvpStatus: e.target.value as ConvocatoriaRsvpStatus,
                          }
                        : null
                    )
                  }
                  className={inputCls}
                >
                  <option value="pendiente">⏳ Pendiente</option>
                  <option value="confirmado">✅ Confirmado</option>
                  <option value="no_asiste">❌ No asistirá</option>
                </select>
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                  Asistencia real
                </label>
                <select
                  value={playerModal.attendanceOutcome}
                  onChange={(e) =>
                    setPlayerModal((prev) =>
                      prev
                        ? {
                            ...prev,
                            attendanceOutcome: e.target.value as ConvocatoriaAttendanceOutcome,
                          }
                        : null
                    )
                  }
                  className={inputCls}
                >
                  <option value="pendiente">Pendiente</option>
                  <option value="asistio">Asistió</option>
                  <option value="no_asistio">No asistió</option>
                </select>
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                  Minutos jugados
                </label>
                <input
                  type="number"
                  min={0}
                  max={150}
                  value={playerModal.minutesPlayed}
                  onChange={(e) =>
                    setPlayerModal((prev) =>
                      prev ? { ...prev, minutesPlayed: Number(e.target.value) || 0 } : null
                    )
                  }
                  className={`${inputCls} tabular-nums`}
                />
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                  Motivo si no asiste
                </label>
                <input
                  type="text"
                  value={playerModal.declineReason}
                  onChange={(e) =>
                    setPlayerModal((prev) =>
                      prev ? { ...prev, declineReason: e.target.value } : null
                    )
                  }
                  placeholder="Opcional..."
                  className={inputCls}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                  Observación del DT
                </label>
                <input
                  type="text"
                  value={playerModal.dtObservation}
                  onChange={(e) =>
                    setPlayerModal((prev) =>
                      prev ? { ...prev, dtObservation: e.target.value } : null
                    )
                  }
                  placeholder="Rendimiento, disciplina o nota técnica..."
                  className={inputCls}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPlayerModal(null)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-500 cursor-pointer"
              >
                {playerModal.mode === 'add' ? 'Agregar jugador' : 'Guardar cambios'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: AGREGAR REGISTRO HISTÓRICO AL JUGADOR */}
      {historyAddOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveHistoryAdd}
            className={`w-full max-w-lg rounded-2xl border p-5 space-y-4 max-h-[90vh] overflow-y-auto ${surfaceCls}`}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-extrabold">
                  Agregar registro al historial · {historyTarget.fullName}
                </h3>
                <p className={`text-xs ${mutedTextCls}`}>
                  Asociá al jugador a una convocatoria existente o cargá un partido histórico.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryAddOpen(false)}
                className="text-xs font-bold text-slate-400 hover:text-rose-500 cursor-pointer"
              >
                Cerrar
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                  Convocatoria destino
                </label>
                <select
                  value={histTargetConvId}
                  onChange={(e) => setHistTargetConvId(e.target.value)}
                  className={inputCls}
                >
                  <option value="__new__">+ Crear nuevo registro histórico</option>
                  {convocatorias.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} ({c.dateLabel || c.dateISO})
                    </option>
                  ))}
                </select>
              </div>

              {histTargetConvId === '__new__' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                      Título / Fecha
                    </label>
                    <input
                      type="text"
                      required
                      value={histTitle}
                      onChange={(e) => setHistTitle(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                      Rival
                    </label>
                    <input
                      type="text"
                      value={histOpponent}
                      onChange={(e) => setHistOpponent(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                      Fecha
                    </label>
                    <input
                      type="date"
                      required
                      value={histDateISO}
                      style={{ colorScheme: isDark ? 'dark' : 'light' }}
                      onChange={(e) => setHistDateISO(e.target.value)}
                      className={`${inputCls} tabular-nums`}
                    />
                  </div>
                  <div>
                    <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                      Resultado
                    </label>
                    <input
                      type="text"
                      value={histResult}
                      onChange={(e) => setHistResult(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                    Rol
                  </label>
                  <select
                    value={histRole}
                    onChange={(e) => setHistRole(e.target.value as 'titular' | 'suplente')}
                    className={inputCls}
                  >
                    <option value="titular">Titular</option>
                    <option value="suplente">Suplente</option>
                  </select>
                </div>
                <div>
                  <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                    Asistencia
                  </label>
                  <select
                    value={histAttendance}
                    onChange={(e) =>
                      setHistAttendance(e.target.value as ConvocatoriaAttendanceOutcome)
                    }
                    className={inputCls}
                  >
                    <option value="asistio">Asistió</option>
                    <option value="no_asistio">No asistió</option>
                    <option value="pendiente">Pendiente</option>
                  </select>
                </div>
                <div>
                  <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                    Minutos
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={150}
                    value={histMinutes}
                    onChange={(e) => setHistMinutes(Number(e.target.value) || 0)}
                    className={`${inputCls} tabular-nums`}
                  />
                </div>
              </div>

              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedTextCls}`}>
                  Observación del DT
                </label>
                <input
                  type="text"
                  value={histObservation}
                  onChange={(e) => setHistObservation(e.target.value)}
                  placeholder="Desempeño en partido..."
                  className={inputCls}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setHistoryAddOpen(false)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-500 cursor-pointer"
              >
                Guardar registro
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: REEMPLAZO RÁPIDO */}
      {replacingPlayer && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-xl rounded-2xl border p-5 space-y-4 max-h-[85vh] overflow-y-auto ${surfaceCls}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-extrabold">
                  Reemplazo rápido para #{replacingPlayer.dorsal} {replacingPlayer.name}
                </h3>
                <p className={`text-xs mt-0.5 ${mutedTextCls}`}>
                  Motivo: {replacingPlayer.declineReason || 'No podrá asistir'} · Seleccioná al jugador que ocupa su lugar.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReplacingPlayer(null)}
                className="text-xs font-bold text-slate-400 hover:text-rose-500 cursor-pointer"
              >
                Cerrar
              </button>
            </div>

            <div className="relative">
              <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={replacementSearch}
                onChange={(e) => setReplacementSearch(e.target.value)}
                placeholder="Filtrar jugador disponible..."
                className={`${inputCls} pl-8`}
              />
            </div>

            <div className="space-y-2 max-h-80 overflow-y-auto">
              {replacementCandidates.map((cand) => (
                <div
                  key={cand.personId}
                  className={`rounded-xl border p-3 flex items-center justify-between gap-3 ${
                    isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">
                      #{cand.dorsal} {cand.name} · {cand.position} · Índice {cand.score}
                    </p>
                    <p
                      className={`text-[11px] truncate ${
                        cand.eligible ? mutedTextCls : 'text-rose-500 font-semibold'
                      }`}
                    >
                      {cand.statusText}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleExecuteReplacement(cand)}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-500 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <UserCheck className="h-3.5 w-3.5 inline mr-1" />
                    Convocar
                  </button>
                </div>
              ))}
              {replacementCandidates.length === 0 && (
                <p className={`text-xs text-center py-6 ${mutedTextCls}`}>
                  No quedan jugadores disponibles fuera de la lista para este filtro.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: 🤖 SUGERIR PLANTEL */}
      {showSuggestModal && squadSuggestion && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-4xl rounded-2xl border p-5 space-y-4 max-h-[90vh] overflow-y-auto ${surfaceCls}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-extrabold flex items-center gap-2">
                  <Bot className="h-5 w-5 text-emerald-500" />
                  Sugerencia automática de plantel
                </h3>
                <p className={`text-xs mt-0.5 ${mutedTextCls}`}>
                  Analiza asistencia, evaluaciones físico-técnicas, rendimiento en partidos, disponibilidad médica/wellness y objetivos. Podés agregar, editar o quitar jugadores antes de aplicar.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowSuggestModal(false);
                  setSuggestionOverrides({});
                }}
                className="text-xs font-bold text-slate-400 hover:text-rose-500 cursor-pointer"
              >
                Cerrar
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'equilibrado', label: 'Balance integral' },
                    { id: 'rendimiento', label: 'Máximo rendimiento' },
                    { id: 'asistencia', label: 'Prioridad asistencia' },
                    { id: 'desarrollo', label: 'Rotación y desarrollo' },
                  ] as const
                ).map((obj) => (
                  <button
                    key={obj.id}
                    type="button"
                    onClick={() => setSuggestObjective(obj.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      suggestObjective === obj.id
                        ? 'bg-emerald-600 border-emerald-500 text-white'
                        : isDark
                        ? 'bg-slate-950 border-slate-800 text-slate-300'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    {obj.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <select
                  aria-label="Agregar jugador a propuesta"
                  value={suggestionAddPersonId}
                  onChange={(e) => setSuggestionAddPersonId(e.target.value)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs ${
                    isDark
                      ? 'bg-slate-950 border-slate-800 text-slate-200'
                      : 'bg-slate-50 border-slate-300 text-slate-800'
                  }`}
                >
                  <option value="">Incluir jugador como convocado...</option>
                  {squadSuggestion.candidates.map((c) => (
                    <option key={c.person.id} value={c.person.id}>
                      #{c.dorsal} {c.person.fullName}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    if (!suggestionAddPersonId) return;
                    setSuggestionOverrides((prev) => ({
                      ...prev,
                      [suggestionAddPersonId]: 'convocado',
                    }));
                    setSuggestionAddPersonId('');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Agregar
                </button>
              </div>
            </div>

            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                isDark ? 'bg-slate-950 border-slate-800 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-900'
              }`}
            >
              {squadSuggestion.summaryText}
            </div>

            <div className="overflow-x-auto max-h-80 overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr
                    className={`border-b text-[11px] font-bold uppercase tracking-wider ${
                      isDark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'
                    }`}
                  >
                    <th className="py-2 px-2">Jugador</th>
                    <th className="py-2 px-2">Propuesta (Editar)</th>
                    <th className="py-2 px-2">Asist.</th>
                    <th className="py-2 px-2">Eval.</th>
                    <th className="py-2 px-2">Rend.</th>
                    <th className="py-2 px-2">Disp.</th>
                    <th className="py-2 px-2">Score</th>
                    <th className="py-2 px-2 text-right">Quitar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/30 text-xs tabular-nums">
                  {squadSuggestion.candidates
                    .filter((c) => suggestionOverrides[c.person.id] !== 'removed')
                    .map((c) => {
                      const override = suggestionOverrides[c.person.id];
                      const effectiveSel =
                        override && override !== 'removed' ? override : c.recommendedSelection;
                      return (
                        <tr key={c.person.id}>
                          <td className="py-2 px-2">
                            <p className="font-bold">
                              #{c.dorsal} {c.person.fullName} · {c.position}
                            </p>
                            <p className={`text-[11px] ${c.eligible ? mutedTextCls : 'text-rose-500 font-semibold'}`}>
                              {!c.eligible && <ShieldAlert className="h-3 w-3 inline mr-1" />}
                              {c.reasons.slice(0, 2).join(' · ') || 'Apto para citación'}
                            </p>
                          </td>
                          <td className="py-2 px-2">
                            <select
                              aria-label={`Editar propuesta ${c.person.fullName}`}
                              value={effectiveSel}
                              onChange={(e) =>
                                setSuggestionOverrides((prev) => ({
                                  ...prev,
                                  [c.person.id]: e.target.value as ConvocatoriaSelectionStatus,
                                }))
                              }
                              className={`rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                                isDark
                                  ? 'bg-slate-950 border-slate-800 text-slate-100'
                                  : 'bg-white border-slate-300 text-slate-800'
                              }`}
                            >
                              <option value="convocado">🟢 Convocado</option>
                              <option value="suplente">🟡 Suplente</option>
                              <option value="pendiente">⚪ Pendiente</option>
                              <option value="no_convocado">🔴 No conv.</option>
                            </select>
                          </td>
                          <td className="py-2 px-2 font-mono">{c.breakdown.attendanceScore}</td>
                          <td className="py-2 px-2 font-mono">{c.breakdown.evaluationScore}</td>
                          <td className="py-2 px-2 font-mono">{c.breakdown.performanceScore}</td>
                          <td className="py-2 px-2 font-mono">{c.breakdown.availabilityScore}</td>
                          <td className="py-2 px-2 font-mono font-extrabold text-emerald-500">
                            {c.totalScore}
                          </td>
                          <td className="py-2 px-2 text-right">
                            <button
                              type="button"
                              aria-label={`Eliminar ${c.person.fullName} de propuesta`}
                              onClick={() =>
                                setSuggestionOverrides((prev) => ({
                                  ...prev,
                                  [c.person.id]: 'removed',
                                }))
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 px-2 py-1 text-[11px] font-semibold text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                              Eliminar
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowSuggestModal(false);
                  setSuggestionOverrides({});
                }}
                className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleApplySuggestion}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-500 cursor-pointer"
              >
                Aplicar lista sugerida
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
