import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Search,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { ResizableModal } from '../shared/ResizableModal';
import { useSportPro } from '../../context/SportProContext';
import { AttendanceMark } from '../../lib/attendanceCalendar';
import {
  ATTENDANCE_UPDATED_EVENT,
  QuickAttendanceResult,
  getTodayAttendanceStatusIndex,
  recordQuickAttendanceLocal,
} from '../../lib/attendanceQuickSync';
import { playResponderPing } from '../../lib/audio';
import {
  CentralPersonRecord,
  isStaffRosterRole,
  useCentralPersonasRegistry,
} from '../../lib/personasFirestore';
import { useUnifiedCategoryRegistry } from '../../lib/unifiedCategorySync';

interface QuickAttendanceModalProps {
  open: boolean;
  onClose: () => void;
  onRecorded?: (result: QuickAttendanceResult) => void;
}

interface SelectableAttendee {
  id: string;
  person?: CentralPersonRecord;
  fullName: string;
  code: string;
  dni: string;
  discipline: string;
  category: string;
  roleLabel: string;
  medicalBadge: string;
  feeStatus: string;
}

const MARK_OPTIONS: Array<{
  id: AttendanceMark;
  label: string;
  short: string;
  activeClass: string;
}> = [
  {
    id: 'P',
    label: 'Presente',
    short: 'P',
    activeClass: 'bg-emerald-500 text-white border-emerald-400 shadow-sm shadow-emerald-500/30',
  },
  {
    id: 'T',
    label: 'Tardanza',
    short: 'T',
    activeClass: 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm shadow-amber-500/30',
  },
  {
    id: 'J',
    label: 'Justificado',
    short: 'J',
    activeClass: 'bg-sky-500 text-slate-950 border-sky-400 shadow-sm shadow-sky-500/30',
  },
  {
    id: 'A',
    label: 'Ausente',
    short: 'A',
    activeClass: 'bg-rose-500 text-white border-rose-400 shadow-sm shadow-rose-500/30',
  },
];

export const QuickAttendanceModal: React.FC<QuickAttendanceModalProps> = ({
  open,
  onClose,
  onRecorded,
}) => {
  const {
    activeInstitution,
    user,
    effectiveRole,
    theme,
    createModuleItem,
    logAudit,
    navigateTo,
    addNotification,
  } = useSportPro();

  const isDark = theme === 'dark';
  const isStaff = isStaffRosterRole(effectiveRole);
  const taxonomy = useUnifiedCategoryRegistry(activeInstitution.id);
  const registry = useCentralPersonasRegistry(activeInstitution.id, user, effectiveRole);

  const [selectedSport, setSelectedSport] = useState<string>('Todos');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMark, setSelectedMark] = useState<AttendanceMark>('P');
  const [autoRegisterOnPick, setAutoRegisterOnPick] = useState(false);
  const [stagedMarks, setStagedMarks] = useState<Record<string, AttendanceMark>>({});
  const [noteDraft, setNoteDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [lastResult, setLastResult] = useState<QuickAttendanceResult | null>(null);
  const [batchSummary, setBatchSummary] = useState<string>('');
  const [selectionHint, setSelectionHint] = useState<string>('');
  const [sessionRecent, setSessionRecent] = useState<QuickAttendanceResult[]>([]);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const onUpdated = () => setRevision((r) => r + 1);
    window.addEventListener(ATTENDANCE_UPDATED_EVENT, onUpdated);
    return () => window.removeEventListener(ATTENDANCE_UPDATED_EVENT, onUpdated);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const attendanceIndex = useMemo(() => {
    void revision;
    return getTodayAttendanceStatusIndex(activeInstitution.id, user?.displayName);
  }, [activeInstitution.id, user?.displayName, open, revision]);

  // Unified list of attendees (Central Registry + any sheet-only players), strictly RBAC-scoped
  const allAttendees = useMemo<SelectableAttendee[]>(() => {
    const uid = user?.uid;
    const displayNameLower = user?.displayName?.trim().toLowerCase() || '';

    const visiblePersons = isStaff
      ? registry.persons
      : registry.persons.filter(
          (p) =>
            (uid && (p.linkedUserId === uid || p.guardianUids.includes(uid))) ||
            (displayNameLower && p.fullName.toLowerCase() === displayNameLower)
        );

    const list: SelectableAttendee[] = visiblePersons.map((p) => ({
      id: p.id,
      person: p,
      fullName: p.fullName,
      code: p.legajoCode,
      dni: '',
      discipline: p.primaryDiscipline || taxonomy.disciplines[0]?.name || 'Multideporte',
      category: p.categoryName || 'General',
      roleLabel: `${p.profileKind} · ${p.positionOrSpecialty || p.squadRole}`,
      medicalBadge: p.medicalBadge,
      feeStatus: p.feeStatus,
    }));

    const seenKeys = new Set(
      list.flatMap((a) => [a.code.toLowerCase(), a.fullName.trim().toLowerCase()])
    );

    // Include players from AttendanceModule that might not yet be in CentralRegistry (only for staff, or self)
    for (const pl of attendanceIndex.players) {
      if (!pl.activeOnSheet) continue;
      if (
        !isStaff &&
        displayNameLower &&
        !pl.fullName.toLowerCase().includes(displayNameLower)
      ) {
        continue;
      }
      if (!isStaff && !displayNameLower) continue;

      if (
        seenKeys.has(pl.code.toLowerCase()) ||
        seenKeys.has(pl.fullName.trim().toLowerCase())
      ) {
        continue;
      }
      // Infer discipline from matching category in unified taxonomy
      const matchedCat = taxonomy.categories.find(
        (c) => c.name.toLowerCase() === pl.category.toLowerCase()
      );
      const matchedDisc = matchedCat
        ? taxonomy.disciplines.find((d) => d.id === matchedCat.disciplineId)?.name
        : undefined;
      list.push({
        id: `att_${pl.id}`,
        fullName: pl.fullName,
        code: pl.code,
        dni: pl.dni,
        discipline: matchedDisc || taxonomy.disciplines[0]?.name || 'Fútbol',
        category: pl.category || 'Primera',
        roleLabel: pl.position || 'Plantel Activo',
        medicalBadge: pl.medicalStatus,
        feeStatus: pl.feeStatus,
      });
    }

    // Fallback for non-staff user if not matched in registry yet
    if (!isStaff && list.length === 0 && user) {
      list.push({
        id: `self_${user.uid}`,
        fullName: user.displayName || 'Mi Usuario',
        code: user.officialId || `USR-${user.uid.slice(-4).toUpperCase()}`,
        dni: '',
        discipline: taxonomy.disciplines[0]?.name || 'Multideporte',
        category: taxonomy.categories[0]?.name || 'General',
        roleLabel: effectiveRole,
        medicalBadge: 'Vigente',
        feeStatus: 'Al día',
      });
    }

    return list.sort((a, b) => a.fullName.localeCompare(b.fullName));
  }, [
    isStaff,
    registry.persons,
    attendanceIndex.players,
    taxonomy.categories,
    taxonomy.disciplines,
    user,
    effectiveRole,
  ]);

  // Step 1: Sports options
  const sportOptions = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of taxonomy.disciplines) {
      map.set(d.name, 0);
    }
    for (const a of allAttendees) {
      map.set(a.discipline, (map.get(a.discipline) || 0) + 1);
    }
    if (map.size === 0) {
      map.set('Fútbol', 0);
    }
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }, [taxonomy.disciplines, allAttendees]);

  // Auto-initialize sport on open (default to 'Todos' so every category is visible immediately)
  useEffect(() => {
    if (!open) return;
    if (!selectedSport || (selectedSport !== 'Todos' && !sportOptions.some((s) => s.name === selectedSport))) {
      setSelectedSport('Todos');
    }
  }, [open, sportOptions, selectedSport]);

  // Step 2: Category options filtered by selectedSport (sorted with populated categories first)
  const categoryOptions = useMemo(() => {
    const sportObj =
      selectedSport && selectedSport !== 'Todos'
        ? taxonomy.disciplines.find((d) => d.name.toLowerCase() === selectedSport.toLowerCase())
        : undefined;
    const counts = new Map<string, number>();

    if (sportObj) {
      taxonomy.categories
        .filter((c) => c.disciplineId === sportObj.id)
        .forEach((c) => counts.set(c.name, 0));
    } else {
      taxonomy.categories.forEach((c) => counts.set(c.name, 0));
    }

    allAttendees
      .filter(
        (a) =>
          !selectedSport ||
          selectedSport === 'Todos' ||
          a.discipline.toLowerCase() === selectedSport.toLowerCase()
      )
      .forEach((a) => {
        counts.set(a.category, (counts.get(a.category) || 0) + 1);
      });

    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [taxonomy.disciplines, taxonomy.categories, allAttendees, selectedSport]);

  // Auto-select valid category when sport changes or modal opens
  useEffect(() => {
    if (!open) return;
    if (
      !selectedCategory ||
      (selectedCategory !== 'Todas' &&
        !categoryOptions.some((c) => c.name === selectedCategory))
    ) {
      const firstWithMembers = categoryOptions.find((c) => c.count > 0) || categoryOptions[0];
      setSelectedCategory(firstWithMembers ? firstWithMembers.name : 'Todas');
    }
  }, [open, selectedSport, categoryOptions, selectedCategory]);

  // Step 3: Filtered users matching sport + category + search
  const filteredAttendees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allAttendees.filter((a) => {
      if (
        selectedSport &&
        selectedSport !== 'Todos' &&
        a.discipline.toLowerCase() !== selectedSport.toLowerCase()
      ) {
        return false;
      }
      if (
        selectedCategory &&
        selectedCategory !== 'Todas' &&
        a.category.toLowerCase() !== selectedCategory.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return (
        a.fullName.toLowerCase().includes(q) ||
        a.code.toLowerCase().includes(q) ||
        a.dni.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
      );
    });
  }, [allAttendees, selectedSport, selectedCategory, searchQuery]);

  const executeRegistration = async (
    attendee: SelectableAttendee,
    overrideMark?: AttendanceMark
  ) => {
    if (busy) return;
    const markToApply = overrideMark || selectedMark;
    setBusy(true);
    setBatchSummary('');
    try {
      const actorName = user?.displayName || effectiveRole || 'Staff';
      const result = recordQuickAttendanceLocal({
        institutionId: activeInstitution.id,
        fullName: attendee.fullName,
        code: attendee.code,
        dni: attendee.dni,
        sportName: selectedSport && selectedSport !== 'Todos' ? selectedSport : attendee.discipline,
        categoryName:
          selectedCategory && selectedCategory !== 'Todas' ? selectedCategory : attendee.category,
        positionOrRole: attendee.roleLabel,
        medicalBadge: attendee.medicalBadge,
        feeStatus: attendee.feeStatus,
        mark: markToApply,
        note: noteDraft.trim() || undefined,
        actorName,
      });

      playResponderPing();
      setLastResult(result);
      setSessionRecent((prev) => [result, ...prev.filter((r) => r.player.code !== result.player.code)].slice(0, 8));
      setRevision((r) => r + 1);
      setStagedMarks((prev) => {
        if (!(attendee.id in prev)) return prev;
        const next = { ...prev };
        delete next[attendee.id];
        return next;
      });
      setSelectionHint('');
      setNoteDraft('');
      onRecorded?.(result);

      const markWord =
        markToApply === 'P'
          ? 'Presente'
          : markToApply === 'T'
          ? 'Tardanza'
          : markToApply === 'J'
          ? 'Justificado'
          : 'Ausente';

      // Persist attendance record to Firestore (module_items)
      await createModuleItem({
        moduleId: 'asistencia',
        areaId: 'area_operacion',
        title: `Asistencia ${markWord} · ${attendee.fullName}`.slice(0, 180),
        subtitle: `${attendee.discipline} · ${attendee.category} · Registrado por ${actorName}`.slice(0, 240),
        category: (selectedCategory && selectedCategory !== 'Todas'
          ? selectedCategory
          : attendee.category
        ).slice(0, 80),
        status: markWord,
        metricValue: `${result.checkInTime} hs · ${attendee.code}`.slice(0, 64),
        dateStr: `${result.todayISO} ${result.checkInTime}`.slice(0, 40),
      });

      if (isStaff) {
        logAudit(
          'Asistencia Rápida Centro Rápido',
          'asistencia',
          `${markWord} registrado para ${attendee.fullName} (${attendee.code}) en ${attendee.discipline} / ${attendee.category}.`
        );
      }

      addNotification({
        title: `Asistencia ${markWord}: ${attendee.fullName}`,
        body: `${attendee.discipline} · ${attendee.category} · ${result.checkInTime} hs`,
        level: 'info',
        moduleId: 'asistencia',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleMarkCategoryAllPresent = async () => {
    if (busy || filteredAttendees.length === 0 || !isStaff) return;
    if (!autoRegisterOnPick) {
      setSelectionHint('');
      setStagedMarks((prev) => {
        const next = { ...prev };
        for (const attendee of filteredAttendees.slice(0, 60)) {
          next[attendee.id] = selectedMark;
        }
        return next;
      });
      return;
    }
    setBusy(true);
    try {
      const actorName = user?.displayName || effectiveRole || 'Staff';
      const targetList = filteredAttendees.slice(0, 60);
      let lastRes: QuickAttendanceResult | null = null;
      const recordedBatch: QuickAttendanceResult[] = [];
      for (const attendee of targetList) {
        const res = recordQuickAttendanceLocal({
          institutionId: activeInstitution.id,
          fullName: attendee.fullName,
          code: attendee.code,
          dni: attendee.dni,
          sportName: selectedSport && selectedSport !== 'Todos' ? selectedSport : attendee.discipline,
          categoryName:
            selectedCategory && selectedCategory !== 'Todas' ? selectedCategory : attendee.category,
          positionOrRole: attendee.roleLabel,
          medicalBadge: attendee.medicalBadge,
          feeStatus: attendee.feeStatus,
          mark: selectedMark,
          actorName,
        });
        lastRes = res;
        recordedBatch.push(res);
      }

      if (lastRes) {
        playResponderPing();
        setLastResult(lastRes);
        setSessionRecent((prev) => {
          const codes = new Set(recordedBatch.map((r) => r.player.code));
          return [...recordedBatch.slice(0, 8), ...prev.filter((p) => !codes.has(p.player.code))].slice(0, 8);
        });
        setRevision((r) => r + 1);
        onRecorded?.(lastRes);

        const markWord =
          selectedMark === 'P'
            ? 'Presente'
            : selectedMark === 'T'
            ? 'Tardanza'
            : selectedMark === 'J'
            ? 'Justificado'
            : 'Ausente';
        const catLabel = selectedCategory && selectedCategory !== 'Todas' ? selectedCategory : 'Categoría';

        await createModuleItem({
          moduleId: 'asistencia',
          areaId: 'area_operacion',
          title: `Asistencia Grupal (${targetList.length}) · ${catLabel}`.slice(0, 180),
          subtitle: `Marcación masiva ${markWord} · Registrado por ${actorName}`.slice(0, 240),
          category: catLabel.slice(0, 80),
          status: markWord,
          metricValue: `${targetList.length} jugadores · ${lastRes.checkInTime} hs`.slice(0, 64),
          dateStr: `${lastRes.todayISO} ${lastRes.checkInTime}`.slice(0, 40),
        });

        logAudit(
          'Asistencia Masiva por Categoría',
          'asistencia',
          `${targetList.length} jugadores marcados como ${markWord} en ${catLabel}.`
        );
        addNotification({
          title: `Asistencia grupal (${catLabel})`,
          body: `${targetList.length} integrantes marcados como ${markWord} y sincronizados a la planilla.`,
          level: 'info',
          moduleId: 'asistencia',
        });
        setBatchSummary(`${targetList.length} integrantes de ${catLabel} marcados como ${markWord}.`);
      }
    } finally {
      setBusy(false);
    }
  };

  const stagedEntries = useMemo(() => {
    const attendeeById = new Map(allAttendees.map((a) => [a.id, a]));
    return Object.entries(stagedMarks)
      .map(([id, mark]) => {
        const attendee = attendeeById.get(id);
        return attendee ? { attendee, mark } : null;
      })
      .filter((item): item is { attendee: SelectableAttendee; mark: AttendanceMark } => item !== null);
  }, [stagedMarks, allAttendees]);

  const handleAttendeeClick = (attendee: SelectableAttendee) => {
    setSelectionHint('');
    if (autoRegisterOnPick) {
      void executeRegistration(attendee);
      return;
    }
    setStagedMarks((prev) => {
      const next = { ...prev };
      if (next[attendee.id]) {
        delete next[attendee.id];
      } else {
        next[attendee.id] = selectedMark;
      }
      return next;
    });
  };

  const handleAttendeeMarkAction = (attendee: SelectableAttendee, mark: AttendanceMark) => {
    setSelectionHint('');
    if (autoRegisterOnPick) {
      void executeRegistration(attendee, mark);
      return;
    }
    setStagedMarks((prev) => {
      const next = { ...prev };
      if (next[attendee.id] === mark) {
        delete next[attendee.id];
      } else {
        next[attendee.id] = mark;
      }
      return next;
    });
  };

  const handleConfirmStagedAttendances = async () => {
    if (busy) return;
    if (stagedEntries.length === 0) {
      if (sessionRecent.length > 0) {
        onClose();
        return;
      }
      setSelectionHint('Selecciona uno o más integrantes (o marca P / T / J / A) antes de confirmar.');
      return;
    }

    if (stagedEntries.length === 1) {
      const only = stagedEntries[0];
      await executeRegistration(only.attendee, only.mark);
      return;
    }

    setBusy(true);
    setBatchSummary('');
    setSelectionHint('');
    try {
      const actorName = user?.displayName || effectiveRole || 'Staff';
      let lastRes: QuickAttendanceResult | null = null;
      const recordedBatch: QuickAttendanceResult[] = [];
      const noteText = noteDraft.trim() || undefined;

      for (const { attendee, mark } of stagedEntries) {
        const res = recordQuickAttendanceLocal({
          institutionId: activeInstitution.id,
          fullName: attendee.fullName,
          code: attendee.code,
          dni: attendee.dni,
          sportName: selectedSport && selectedSport !== 'Todos' ? selectedSport : attendee.discipline,
          categoryName:
            selectedCategory && selectedCategory !== 'Todas' ? selectedCategory : attendee.category,
          positionOrRole: attendee.roleLabel,
          medicalBadge: attendee.medicalBadge,
          feeStatus: attendee.feeStatus,
          mark,
          note: noteText,
          actorName,
        });
        lastRes = res;
        recordedBatch.push(res);
      }

      if (lastRes) {
        playResponderPing();
        setLastResult(lastRes);
        setSessionRecent((prev) => {
          const codes = new Set(recordedBatch.map((r) => r.player.code));
          return [...recordedBatch.slice(0, 8), ...prev.filter((p) => !codes.has(p.player.code))].slice(0, 8);
        });
        setRevision((r) => r + 1);
        setStagedMarks({});
        setNoteDraft('');
        onRecorded?.(lastRes);

        const catLabel = selectedCategory && selectedCategory !== 'Todas' ? selectedCategory : 'Varias categorías';
        await createModuleItem({
          moduleId: 'asistencia',
          areaId: 'area_operacion',
          title: `Asistencias Confirmadas (${recordedBatch.length}) · ${catLabel}`.slice(0, 180),
          subtitle: `Confirmación rápida · Registrado por ${actorName}`.slice(0, 240),
          category: catLabel.slice(0, 80),
          status: 'Confirmada',
          metricValue: `${recordedBatch.length} integrantes · ${lastRes.checkInTime} hs`.slice(0, 64),
          dateStr: `${lastRes.todayISO} ${lastRes.checkInTime}`.slice(0, 40),
        });

        if (isStaff) {
          logAudit(
            'Confirmación Rápida de Asistencias',
            'asistencia',
            `${recordedBatch.length} asistencias confirmadas en ${catLabel}.`
          );
        }
        addNotification({
          title: `Asistencias confirmadas (${recordedBatch.length})`,
          body: `${catLabel} · Sincronizadas con planilla de Asistencia y Firestore.`,
          level: 'info',
          moduleId: 'asistencia',
        });
        setBatchSummary(`${recordedBatch.length} asistencias confirmadas y sincronizadas (${catLabel}).`);
      }
    } finally {
      setBusy(false);
    }
  };

  if (!open) return null;

  const modalContent = (
    <ResizableModal
      isOpen={open}
      title="Registro Rápido de Asistencia"
      subtitle={`${activeInstitution.name} · ${attendanceIndex.todayISO}${!isStaff ? ' · Modo Autogestión' : ''}`}
      icon={<UserCheck className="w-5 h-5" />}
      isDark={isDark}
      onClose={onClose}
      initialSize="large"
      footer={
        <>
          <span className="text-slate-400 text-xs">
            {stagedEntries.length > 0
              ? `${stagedEntries.length} asistencia${stagedEntries.length === 1 ? '' : 's'} lista${stagedEntries.length === 1 ? '' : 's'} para guardar en la planilla del día.`
              : 'Cada registro actualiza automáticamente la planilla de Asistencia del día y el historial institucional.'}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onClose();
                navigateTo('asistencia');
              }}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                isDark
                  ? 'border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.09] text-slate-200'
                  : 'border-slate-200 bg-white hover:bg-slate-100 text-slate-700'
              }`}
            >
              <span>Abrir Planilla Completa</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className={`px-3.5 py-2 rounded-xl border font-semibold cursor-pointer transition-colors text-xs ${
                isDark
                  ? 'border-white/[0.1] bg-[#141A26] hover:bg-white/[0.08] text-slate-300'
                  : 'border-slate-200 bg-white hover:bg-slate-100 text-slate-700'
              }`}
            >
              Cerrar
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleConfirmStagedAttendances()}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold flex items-center gap-1.5 cursor-pointer shadow-sm shadow-emerald-500/25 transition-colors text-xs"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {busy
                  ? 'Confirmando...'
                  : stagedEntries.length > 0
                  ? `Confirmar Asistencias (${stagedEntries.length})`
                  : 'Confirmar Asistencias'}
              </span>
            </button>
          </div>
        </>
      }
    >
      <div className="space-y-5">



          {/* Instant Confirmation Banner */}
          {lastResult && (
            <div className="p-3.5 rounded-xl bg-emerald-500/12 border border-emerald-500/40 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <div className="min-w-0 text-xs">
                  <p className="font-semibold text-emerald-300">
                    Asistencia registrada automáticamente: {lastResult.player.fullName}
                  </p>
                  <p className="text-emerald-200/80 font-mono text-[11px] tabular-nums">
                    Estado {lastResult.cell.mark} · {lastResult.checkInTime} hs · {lastResult.player.category} · {lastResult.sessionLabel}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigateTo('asistencia');
                }}
                className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer shrink-0 whitespace-nowrap"
              >
                Ver en Planilla
              </button>
            </div>
          )}

          {/* STEP 1 & STEP 2: DEPORTE / DISCIPLINA Y CATEGORÍA (LISTAS DESPLEGABLES) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <section className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="qa-sport-select"
                  className="text-xs font-display font-bold tracking-wide uppercase flex items-center gap-2 text-rose-400"
                >
                  <span className="w-5 h-5 rounded-md bg-rose-500 text-white font-mono text-[11px] flex items-center justify-center">
                    1
                  </span>
                  <span>Seleccionar Deporte / Disciplina</span>
                </label>
                <span className="text-[11px] text-slate-400 font-mono tabular-nums">
                  {sportOptions.length}
                </span>
              </div>
              <div className="relative">
                <select
                  id="qa-sport-select"
                  value={selectedSport}
                  onChange={(e) => {
                    setSelectedSport(e.target.value);
                  }}
                  className={`w-full appearance-none pl-3.5 pr-9 py-2.5 rounded-xl border text-xs font-semibold outline-none cursor-pointer transition-colors ${
                    isDark
                      ? 'bg-[#141A26] border-white/[0.1] text-white focus:border-rose-500/60'
                      : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-rose-500'
                  }`}
                >
                  <option value="Todos">Todos los deportes ({allAttendees.length})</option>
                  {sportOptions.map((sp) => (
                    <option key={sp.name} value={sp.name}>
                      {sp.name} ({sp.count})
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
              </div>
            </section>

            <section className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="qa-category-select"
                  className="text-xs font-display font-bold tracking-wide uppercase flex items-center gap-2 text-sky-400"
                >
                  <span className="w-5 h-5 rounded-md bg-sky-500 text-slate-950 font-mono text-[11px] font-bold flex items-center justify-center">
                    2
                  </span>
                  <span>Seleccionar Categoría</span>
                </label>
                <span className="text-[11px] text-slate-400 font-mono tabular-nums">
                  {categoryOptions.length}
                </span>
              </div>
              <div className="relative">
                <select
                  id="qa-category-select"
                  value={selectedCategory}
                  onChange={(e) => {
                    setSelectedCategory(e.target.value);
                  }}
                  className={`w-full appearance-none pl-3.5 pr-9 py-2.5 rounded-xl border text-xs font-semibold outline-none cursor-pointer transition-colors ${
                    isDark
                      ? 'bg-[#141A26] border-white/[0.1] text-white focus:border-sky-500/60'
                      : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-sky-500'
                  }`}
                >
                  {categoryOptions.map((cat) => (
                    <option key={cat.name} value={cat.name}>
                      {cat.name} ({cat.count})
                    </option>
                  ))}
                  <option value="Todas">
                    Todas las categorías (
                    {categoryOptions.reduce((sum, c) => sum + c.count, 0)})
                  </option>
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
              </div>
            </section>
          </div>

          {/* STEP 3: USUARIO Y CONFIRMACIÓN DE ASISTENCIAS */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-display font-bold tracking-wide uppercase flex items-center gap-2 text-emerald-400">
                <span className="w-5 h-5 rounded-md bg-emerald-500 text-slate-950 font-mono text-[11px] font-bold flex items-center justify-center">
                  3
                </span>
                <span>
                  Seleccionar Usuario ({filteredAttendees.length})
                </span>
              </h3>

              <div className="flex flex-wrap items-center gap-2">
                {isStaff && filteredAttendees.length > 0 && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleMarkCategoryAllPresent()}
                    className="px-3 py-1 rounded-xl border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Marcar Categoría ({selectedMark})</span>
                  </button>
                )}

                {stagedEntries.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setStagedMarks({})}
                    className={`px-2.5 py-1 rounded-xl border text-[11px] font-medium cursor-pointer transition-colors ${
                      isDark
                        ? 'border-white/[0.1] bg-[#141A26] text-slate-300 hover:text-white'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    Limpiar ({stagedEntries.length})
                  </button>
                )}

                {/* Auto-register mode toggle */}
                <button
                  type="button"
                  onClick={() => {
                    setAutoRegisterOnPick((v) => !v);
                    setStagedMarks({});
                    setSelectionHint('');
                  }}
                  className={`px-3 py-1 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                    autoRegisterOnPick
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                      : isDark
                      ? 'border-white/[0.1] bg-[#141A26] text-slate-300'
                      : 'border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {autoRegisterOnPick
                      ? '1-Clic automático: ACTIVADO'
                      : 'Selección + Confirmar'}
                  </span>
                </button>
              </div>
            </div>

            {batchSummary && (
              <div className="p-2.5 rounded-xl bg-emerald-500/12 border border-emerald-500/35 text-xs text-emerald-300 font-medium">
                {batchSummary}
              </div>
            )}

            {selectionHint && (
              <div className="p-2.5 rounded-xl bg-amber-500/12 border border-amber-500/35 text-xs text-amber-300 font-medium">
                {selectionHint}
              </div>
            )}

            {/* Search + Mark Status Bar */}
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar alumno o jugador por nombre, legajo o DNI..."
                  className={`w-full pl-9 pr-3 py-2 rounded-xl border text-xs outline-none transition-colors ${
                    isDark
                      ? 'bg-[#0B0E14] border-white/[0.1] text-white placeholder:text-slate-500 focus:border-emerald-500/50'
                      : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-emerald-500'
                  }`}
                />
              </div>

              <div className={`flex items-center gap-1 p-1 rounded-xl border ${isDark ? 'border-white/[0.08] bg-black/20' : 'border-slate-200 bg-slate-100'}`}>
                {MARK_OPTIONS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMark(m.id)}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-all whitespace-nowrap ${
                      selectedMark === m.id
                        ? m.activeClass
                        : 'border-transparent text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {m.label} ({m.short})
                  </button>
                ))}
              </div>
            </div>

            {/* User Roster Grid */}
            {filteredAttendees.length === 0 ? (
              <div
                className={`p-6 rounded-2xl border text-center space-y-2 ${
                  isDark ? 'bg-[#0B0E14] border-white/[0.07]' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <Users className="w-6 h-6 mx-auto text-slate-500" />
                <p className="text-xs font-semibold">
                  No hay jugadores ni alumnos en {selectedSport || 'esta disciplina'} / {selectedCategory || 'esta categoría'}.
                </p>
                <p className="text-[11px] text-slate-400">
                  Probá seleccionar &quot;Todas las categorías&quot; o verificá el padrón de Personas y Plantel.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
                {filteredAttendees.map((att) => {
                  const todayCell =
                    attendanceIndex.byCode[att.code.toLowerCase()] ||
                    attendanceIndex.byName[att.fullName.trim().toLowerCase()];
                  const stagedMark = stagedMarks[att.id];

                  return (
                    <div
                      key={att.id}
                      onClick={() => handleAttendeeClick(att)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleAttendeeClick(att);
                        }
                      }}
                      className={`group text-left p-3 rounded-xl border flex items-center justify-between gap-2.5 transition-all cursor-pointer ${
                        stagedMark
                          ? 'border-emerald-400 bg-emerald-500/15 ring-1 ring-emerald-400/40'
                          : todayCell?.mark
                          ? isDark
                            ? 'bg-emerald-950/25 border-emerald-500/35 hover:border-emerald-400'
                            : 'bg-emerald-50/70 border-emerald-200 hover:border-emerald-400'
                          : isDark
                          ? 'bg-[#141A26] border-white/[0.07] hover:border-emerald-500/50 hover:bg-[#192131]'
                          : 'bg-white border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/30'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-display font-bold text-sm truncate">
                            {att.fullName}
                          </span>
                          <span className="font-mono text-[10px] text-slate-400 shrink-0 tabular-nums">
                            {att.code}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">
                          {att.discipline} · {att.category} · Apto: {att.medicalBadge}
                        </p>
                      </div>

                      <div className="shrink-0 flex flex-col items-end gap-1.5">
                        {stagedMark ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-amber-400 tabular-nums">
                            <span>Por confirmar: {stagedMark}</span>
                          </span>
                        ) : (
                          todayCell?.mark && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-emerald-400 tabular-nums">
                              <Check className="w-3 h-3" />
                              <span>
                                {todayCell.mark} {todayCell.checkInTime ? `· ${todayCell.checkInTime}` : ''}
                              </span>
                            </span>
                          )
                        )}
                        <div className="flex items-center gap-1">
                          {MARK_OPTIONS.map((m) => {
                            const isCurrent = stagedMark ? stagedMark === m.id : todayCell?.mark === m.id;
                            return (
                              <button
                                key={m.id}
                                type="button"
                                disabled={busy}
                                title={`Marcar ${m.label}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleAttendeeMarkAction(att, m.id);
                                }}
                                className={`w-6 h-6 rounded-md border text-[10px] font-mono font-bold flex items-center justify-center cursor-pointer transition-colors ${
                                  isCurrent
                                    ? m.activeClass
                                    : isDark
                                    ? 'bg-[#0B0E14] border-white/[0.1] text-slate-300 hover:border-emerald-400 hover:text-white'
                                    : 'bg-slate-50 border-slate-300 text-slate-700 hover:border-emerald-500'
                                }`}
                              >
                                {m.short}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Staged summary + optional observation */}
            {!autoRegisterOnPick && stagedEntries.length > 0 && (
              <div
                className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center gap-2.5 ${
                  isDark
                    ? 'bg-[#0B0E14] border-emerald-500/35'
                    : 'bg-emerald-50/70 border-emerald-300'
                }`}
              >
                <div className="flex-1 min-w-0 space-y-1">
                  <p className="text-xs font-semibold">
                    {stagedEntries.length === 1 ? (
                      <>
                        Listo para confirmar: <span className="text-emerald-400">{stagedEntries[0].attendee.fullName}</span> ({stagedEntries[0].mark})
                      </>
                    ) : (
                      <>
                        <span className="text-emerald-400">{stagedEntries.length} asistencias</span> seleccionadas para confirmar
                      </>
                    )}
                  </p>
                  <input
                    type="text"
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Observación o turno opcional (ej: Llegó con apto actualizado)..."
                    className={`w-full px-3 py-1.5 rounded-lg border text-xs outline-none ${
                      isDark
                        ? 'bg-[#141A26] border-white/[0.1] text-white'
                        : 'bg-white border-slate-200 text-slate-900'
                    }`}
                  />
                </div>
              </div>
            )}
          </section>

          {/* Session Check-ins Summary */}
          {sessionRecent.length > 0 && (
            <div
              className={`p-3.5 rounded-xl border space-y-2 ${
                isDark ? 'bg-[#0B0E14] border-white/[0.07]' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-emerald-400" />
                  <span>REGISTRADOS EN ESTA SESIÓN ({sessionRecent.length})</span>
                </span>
                <span className="flex items-center gap-1 text-emerald-400">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Sincronizado con Asistencia &amp; Firestore</span>
                </span>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                {sessionRecent.map((item) => (
                  <div key={item.player.id} className="flex items-center gap-1.5 text-slate-300">
                    <span className="font-mono font-bold text-emerald-400">{item.cell.mark}</span>
                    <span className="font-medium">{item.player.fullName}</span>
                    <span className="text-slate-500">·</span>
                    <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                      {item.checkInTime} hs
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
      </div>
    </ResizableModal>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
