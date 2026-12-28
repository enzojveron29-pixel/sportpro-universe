import { setCloudLocalItem } from '../../lib/cloudLocalWrite';
import React, { useEffect, useMemo, useState } from 'react';
import { BulkImportButton } from '../bulkImport/BulkImportButton';
import { createPortal, flushSync } from 'react-dom';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CalendarCheck,
  CalendarPlus,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  FileText,
  Filter,
  History,
  LogOut,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Trash2,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CrimsonSectionBanner, NeonKpiCard } from './shared/NeonArenaCard';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { Stage8CapabilityWorkbench } from './shared/Stage8CapabilityWorkbench';
import { Stage13CapabilityWorkbench } from './shared/Stage13CapabilityWorkbench';
import { Stage15CapabilityWorkbench } from './shared/Stage15CapabilityWorkbench';
import { Stage20CapabilityWorkbench } from './shared/Stage20CapabilityWorkbench';
import { useSportPro } from '../../context/SportProContext';
import { playResponderPing } from '../../lib/audio';
import {
  AttendanceCellRecord,
  AttendanceMark,
  AttendanceMethod,
  AttendancePlayer,
  ManualSessionInput,
  MonthSheetConfig,
  ResolvedSession,
  SPANISH_MONTHS,
  WEEKDAYS_UI,
  computePlayerMonthlyStats,
  formatMonthKey,
  getTodayLocalISO,
  resolveMonthSessions,
} from '../../lib/attendanceCalendar';
import {
  exportAttendanceCSV,
  exportAttendanceDOCX,
  exportAttendancePDF,
  exportAttendanceXLSX,
} from '../../lib/attendanceExporters';
import { AttendanceSheetDocument } from './AttendanceSheetDocument';
import { MediaAttachment, saveEntityMedia } from '../../lib/mediaUtils';
import { MediaAttachmentGallery } from '../MediaAttachmentUploader';
import {
  AddManualDateModal,
  AddPlayerModal,
  AttendanceConfirmModal,
  ExportSheetModal,
  PrintPreviewModal,
} from './AttendanceModals';

import {
  ATTENDANCE_UPDATED_EVENT,
  AttendanceAuditEntry,
  StoredAttendanceSystem,
  createInitialAttendanceSystem,
  getAttendanceStorageKey,
  nowTimeHHMM,
  reconcileServerAttendanceRecordsLocal,
} from '../../lib/attendanceQuickSync';
import {
  fetchInstitutionMembers,
  fetchServerAttendance,
} from '../../lib/registrationClient';

type MainTab = 'planilla' | 'envivo' | 'configuracion' | 'estadisticas' | 'historial';
type BrushMode = 'cycle' | 'P' | 'A' | 'T' | 'J' | 'clear';
type PlayerSortMode = 'az' | 'za' | 'category';

function computeDurationMinutes(inTime?: string, outTime?: string): string | null {
  if (!inTime || !outTime) return null;
  const [ih, im] = inTime.split(':').map(Number);
  const [oh, om] = outTime.split(':').map(Number);
  if (Number.isNaN(ih) || Number.isNaN(im) || Number.isNaN(oh) || Number.isNaN(om)) return null;
  const diff = oh * 60 + om - (ih * 60 + im);
  if (diff <= 0) return '1 min';
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  return h > 0 ? `${h}h ${m}m` : `${m} min`;
}

export const AttendanceModule: React.FC = () => {
  const {
    activeInstitution,
    user,
    theme,
    setQrScannerOpen,
    openSmartQR,
    createModuleItem,
    updateModuleItemStatus,
    softDeleteModuleItem,
    moduleItems,
    addNotification,
    logAudit,
    offlineSimulated,
  } = useSportPro();

  const isDark = theme === 'dark';
  const storageKey = getAttendanceStorageKey(activeInstitution.id);

  const [system, setSystem] = useState<StoredAttendanceSystem>(() => {
    try {
      const raw = localStorage.getItem(getAttendanceStorageKey(activeInstitution.id));
      if (raw) {
        const parsed = JSON.parse(raw) as StoredAttendanceSystem;
        if (parsed.players && parsed.monthConfigs) return parsed;
      }
    } catch {
      // Fallback
    }
    return createInitialAttendanceSystem(activeInstitution.id, user?.displayName);
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as StoredAttendanceSystem;
        if (parsed.players && parsed.monthConfigs) {
          setSystem(parsed);
          return;
        }
      }
    } catch {
      // Fallback
    }
    setSystem(createInitialAttendanceSystem(activeInstitution.id, user?.displayName));
  }, [storageKey, activeInstitution.id, user?.displayName]);

  useEffect(() => {
    const onExternalUpdate = (ev: Event) => {
      const detail = (ev as CustomEvent<{ institutionId?: string }>).detail;
      if (detail?.institutionId && detail.institutionId !== activeInstitution.id) return;
      try {
        const raw = localStorage.getItem(storageKey);
        if (raw) {
          const parsed = JSON.parse(raw) as StoredAttendanceSystem;
          if (parsed.players && parsed.monthConfigs) {
            setSystem(parsed);
          }
        }
      } catch {
        // ignore
      }
    };
    window.addEventListener(ATTENDANCE_UPDATED_EVENT, onExternalUpdate);
    return () => window.removeEventListener(ATTENDANCE_UPDATED_EVENT, onExternalUpdate);
  }, [storageKey, activeInstitution.id]);

  useEffect(() => {
    try {
      setCloudLocalItem(storageKey, JSON.stringify(system));
    } catch {
      // Ignore quota
    }
  }, [storageKey, system]);

  useEffect(() => {
    if (!user || !activeInstitution.id) return;
    let active = true;

    const syncFromServer = async () => {
      try {
        const [records, roster] = await Promise.all([
          fetchServerAttendance(activeInstitution.id),
          fetchInstitutionMembers(activeInstitution.id),
        ]);
        if (!active) return;
        if (records.length > 0) {
          reconcileServerAttendanceRecordsLocal(activeInstitution.id, records);
        }
        const profNames = roster.professors.map((p) => p.fullName).filter(Boolean);
        if (profNames.length > 0) {
          setSystem((prev) => {
            const merged = Array.from(new Set([...prev.professors, ...profNames]));
            if (merged.length === prev.professors.length) return prev;
            return {
              ...prev,
              professors: merged,
              selectedProfessor: prev.selectedProfessor || merged[0] || '',
            };
          });
        }
      } catch {
        // Non-blocking background sync
      }
    };

    void syncFromServer();
    const onRefresh = () => {
      void syncFromServer();
    };
    window.addEventListener('sportpro-tv-attendance-updated', onRefresh);
    window.addEventListener('sportpro-registrations-updated', onRefresh);
    return () => {
      active = false;
      window.removeEventListener('sportpro-tv-attendance-updated', onRefresh);
      window.removeEventListener('sportpro-registrations-updated', onRefresh);
    };
  }, [user?.uid, activeInstitution.id]);

  const [activeTab, setActiveTab] = useState<MainTab>('planilla');
  const [brushMode, setBrushMode] = useState<BrushMode>('cycle');
  const [playerSearch, setPlayerSearch] = useState('');
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [inspectedPlayerId, setInspectedPlayerId] = useState<string | null>(null);
  const [selectedPlayerIds, setSelectedPlayerIds] = useState<string[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Quick manual additions (professors, categories, teams)
  const [newProfessorInput, setNewProfessorInput] = useState('');
  const [addingProfInline, setAddingProfInline] = useState(false);
  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [addingCatInline, setAddingCatInline] = useState(false);
  const [newTeamInput, setNewTeamInput] = useState('');

  // Modals
  const [manualDateModalOpen, setManualDateModalOpen] = useState(false);
  const [editingManualSession, setEditingManualSession] = useState<ManualSessionInput | null>(null);
  const [addPlayerModalOpen, setAddPlayerModalOpen] = useState(false);
  const [printPreviewOpen, setPrintPreviewOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportModalFormat, setExportModalFormat] = useState<'pdf' | 'docx' | 'xlsx'>('pdf');
  const [exportBusy, setExportBusy] = useState(false);
  const [confirmModal, setConfirmModal] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);

  // Inspector justification / note draft
  const [justifReasonDraft, setJustifReasonDraft] = useState('Sin novedad');
  const [justifNoteDraft, setJustifNoteDraft] = useState('');

  // Live QR & Kiosk state
  const [quickScanInput, setQuickScanInput] = useState('');
  const [quickMethod, setQuickMethod] = useState<AttendanceMethod>('QR Carnet');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [kioskCode, setKioskCode] = useState('');
  const [kioskMode, setKioskMode] = useState<'in' | 'out'>('in');
  const [kioskBanner, setKioskBanner] = useState<{
    ok: boolean;
    title: string;
    detail: string;
    clearance: string;
  } | null>(null);

  // History search
  const [historySearch, setHistorySearch] = useState('');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 3500);
  };

  const monthKey = formatMonthKey(system.selectedYear, system.selectedMonth);
  const todayISO = getTodayLocalISO();

  // Current month config (isolated per YYYY-MM)
  const activeMonthConfig: MonthSheetConfig = useMemo(() => {
    return (
      system.monthConfigs[monthKey] ?? {
        monthKey,
        trainingWeekdays: system.defaultTrainingWeekdays,
        manualSessions: [],
        excludedSessionKeys: [],
        sessionOverrides: {},
      }
    );
  }, [system.monthConfigs, monthKey, system.defaultTrainingWeekdays]);

  const monthMatrix = useMemo(
    () => system.attendanceMatrix[monthKey] ?? {},
    [system.attendanceMatrix, monthKey]
  );

  // Resolved chronological sessions for active month
  const sessions: ResolvedSession[] = useMemo(
    () =>
      resolveMonthSessions(
        system.selectedYear,
        system.selectedMonth,
        activeMonthConfig,
        system.defaultTimeSlot
      ),
    [system.selectedYear, system.selectedMonth, activeMonthConfig, system.defaultTimeSlot]
  );

  // Focused session for column bar & live kiosk
  const activeSession = useMemo(() => {
    if (selectedSessionId) {
      const found = sessions.find((s) => s.id === selectedSessionId);
      if (found) return found;
    }
    const todayMatch = sessions.find((s) => s.dateISO === todayISO);
    return todayMatch ?? sessions[0] ?? null;
  }, [sessions, selectedSessionId, todayISO]);

  // Filtered & sorted active players for the sheet
  const sheetPlayers = useMemo(() => {
    const q = playerSearch.trim().toLowerCase();
    const filtered = system.players.filter((p) => {
      if (!p.activeOnSheet) return false;
      if (system.selectedCategory !== 'Todas las Categorías' && p.category !== system.selectedCategory) {
        return false;
      }
      if (system.selectedTeam !== 'Todos los Equipos' && p.team !== system.selectedTeam) {
        return false;
      }
      if (!q) return true;
      return (
        p.fullName.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.dni.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });

    return [...filtered].sort((a, b) => {
      if (system.playerSort === 'za') return b.fullName.localeCompare(a.fullName, 'es');
      if (system.playerSort === 'category') {
        const cCmp = a.category.localeCompare(b.category, 'es');
        return cCmp !== 0 ? cCmp : a.fullName.localeCompare(b.fullName, 'es');
      }
      return a.fullName.localeCompare(b.fullName, 'es');
    });
  }, [
    system.players,
    system.selectedCategory,
    system.selectedTeam,
    system.playerSort,
    playerSearch,
  ]);

  const hiddenPlayers = useMemo(
    () => system.players.filter((p) => !p.activeOnSheet),
    [system.players]
  );

  const inspectedPlayer = useMemo(
    () =>
      sheetPlayers.find((p) => p.id === inspectedPlayerId) ??
      sheetPlayers[0] ??
      null,
    [sheetPlayers, inspectedPlayerId]
  );

  useEffect(() => {
    if (inspectedPlayer && activeSession) {
      const cell = monthMatrix[activeSession.id]?.[inspectedPlayer.id];
      setJustifReasonDraft(cell?.justificationReason || 'Sin novedad');
      setJustifNoteDraft(cell?.note || '');
    }
  }, [inspectedPlayer?.id, activeSession?.id]);

  // Helper to update current month config safely
  const updateActiveMonthConfig = (updater: (prev: MonthSheetConfig) => MonthSheetConfig) => {
    setSystem((prev) => {
      const current = prev.monthConfigs[monthKey] ?? {
        monthKey,
        trainingWeekdays: prev.defaultTrainingWeekdays,
        manualSessions: [],
        excludedSessionKeys: [],
        sessionOverrides: {},
      };
      return {
        ...prev,
        monthConfigs: {
          ...prev.monthConfigs,
          [monthKey]: updater(current),
        },
      };
    });
  };

  // Switch month cleanly (preserving all other months)
  const changeMonth = (delta: number) => {
    setSystem((prev) => {
      let m = prev.selectedMonth + delta;
      let y = prev.selectedYear;
      if (m < 1) {
        m = 12;
        y -= 1;
      } else if (m > 12) {
        m = 1;
        y += 1;
      }
      return { ...prev, selectedYear: y, selectedMonth: m };
    });
    setSelectedSessionId(null);
  };

  // Toggle habitual weekday with safety check if existing marks would be hidden
  const handleToggleWeekday = (weekday: number) => {
    const currentlyActive = activeMonthConfig.trainingWeekdays.includes(weekday);
    const nextWeekdays = currentlyActive
      ? activeMonthConfig.trainingWeekdays.filter((d) => d !== weekday)
      : [...activeMonthConfig.trainingWeekdays, weekday];

    if (currentlyActive) {
      const sessionsToHide = sessions.filter((ses) => {
        if (ses.isManual) return false;
        const [yy, mm, dd] = ses.dateISO.split('-').map(Number);
        const dow = new Date(yy, mm - 1, dd, 12, 0, 0).getDay();
        if (dow !== weekday) return false;
        const marks = monthMatrix[ses.id];
        return marks && Object.values(marks).some((c) => Boolean(c.mark));
      });

      if (sessionsToHide.length > 0) {
        setConfirmModal({
          title: 'Cambiar días habituales con asistencias cargadas',
          description: `Hay ${sessionsToHide.length} fecha(s) de este día con asistencias registradas en ${SPANISH_MONTHS[system.selectedMonth - 1]} ${system.selectedYear}. Tus registros NO se borrarán, pero esas columnas dejarán de mostrarse en la planilla salvo que vuelvas a activar el día.`,
          confirmLabel: 'Confirmar cambio de días',
          onConfirm: () => {
            updateActiveMonthConfig((cfg) => ({ ...cfg, trainingWeekdays: nextWeekdays }));
            setSystem((prev) => ({ ...prev, defaultTrainingWeekdays: nextWeekdays }));
            showToast('Días habituales actualizados (registros históricos conservados).');
          },
        });
        return;
      }
    }

    updateActiveMonthConfig((cfg) => ({ ...cfg, trainingWeekdays: nextWeekdays }));
    setSystem((prev) => ({ ...prev, defaultTrainingWeekdays: nextWeekdays }));
  };

  // Save manual date (create or edit)
  const handleSaveManualDate = (input: ManualSessionInput & { mediaAttachments?: MediaAttachment[] }) => {
    const { mediaAttachments, ...cleanInput } = input;
    if (mediaAttachments && mediaAttachments.length > 0) {
      saveEntityMedia(cleanInput.id, mediaAttachments);
    }
    updateActiveMonthConfig((cfg) => {
      const existsIdx = cfg.manualSessions.findIndex((m) => m.id === cleanInput.id);
      const nextManuals =
        existsIdx >= 0
          ? cfg.manualSessions.map((m) => (m.id === cleanInput.id ? cleanInput : m))
          : [...cfg.manualSessions, cleanInput];
      return {
        ...cfg,
        manualSessions: nextManuals,
        excludedSessionKeys: cfg.excludedSessionKeys.filter((k) => k !== cleanInput.id && k !== cleanInput.dateISO),
      };
    });
    showToast(`Fecha ${cleanInput.dateISO} guardada en la planilla.`);
  };

  // Duplicate session on same date as distinct activity
  const handleDuplicateSession = (ses: ResolvedSession) => {
    const dup: ManualSessionInput = {
      id: `man_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      dateISO: ses.dateISO,
      timeSlot: '20:00 - 21:30',
      activityType: `${ses.activityType} (Turno 2)`,
      notes: ses.notes ? `${ses.notes} · Duplicado` : 'Sesión duplicada',
      isHoliday: false,
      allowOutOfMonth: true,
    };
    updateActiveMonthConfig((cfg) => ({
      ...cfg,
      manualSessions: [...cfg.manualSessions, dup],
    }));
    setSelectedSessionId(dup.id);
    showToast(`Sesión duplicada el ${ses.ddmm} (Turno 2).`);
  };

  // Toggle holiday / no training
  const handleToggleHolidaySession = (ses: ResolvedSession) => {
    updateActiveMonthConfig((cfg) => {
      const currentOv = cfg.sessionOverrides[ses.id] ?? {};
      const nextHoliday = !ses.isHoliday;
      return {
        ...cfg,
        sessionOverrides: {
          ...cfg.sessionOverrides,
          [ses.id]: {
            ...currentOv,
            isHoliday: nextHoliday,
            activityType: nextHoliday ? 'Feriado / Sin Entrenamiento' : 'Entrenamiento Programado',
          },
        },
      };
    });
    showToast(ses.isHoliday ? `Sesión ${ses.ddmm} reactivada.` : `Fecha ${ses.ddmm} marcada como Feriado / Sin entrenamiento.`);
  };

  // Exclude / Delete session with confirmation if marks exist
  const handleRemoveSession = (ses: ResolvedSession) => {
    const marks = monthMatrix[ses.id];
    const hasMarks = marks && Object.values(marks).some((c) => Boolean(c.mark));

    const execute = () => {
      updateActiveMonthConfig((cfg) => ({
        ...cfg,
        manualSessions: ses.isManual
          ? cfg.manualSessions.filter((m) => m.id !== ses.id)
          : cfg.manualSessions,
        excludedSessionKeys: ses.isManual
          ? cfg.excludedSessionKeys
          : Array.from(new Set([...cfg.excludedSessionKeys, ses.id])),
      }));
      if (selectedSessionId === ses.id) setSelectedSessionId(null);
      showToast(`Fecha ${ses.ddmm} quitada de la planilla.`);
    };

    if (hasMarks) {
      setConfirmModal({
        title: `Quitar sesión ${ses.fullDateLabel}`,
        description:
          'Esta fecha ya tiene asistencias registradas. Quitarla ocultará la columna de la planilla actual (puedes restaurarla luego desde Configuración si la necesitas).',
        confirmLabel: 'Quitar Fecha',
        onConfirm: execute,
      });
    } else {
      execute();
    }
  };

  // Record / update single attendance cell
  const setCellMark = (
    ses: ResolvedSession,
    player: AttendancePlayer,
    mark: AttendanceMark,
    opts?: {
      method?: AttendanceCellRecord['method'];
      checkInTime?: string;
      checkOutTime?: string;
      justificationReason?: string;
      note?: string;
    }
  ) => {
    if (ses.isHoliday) {
      showToast('Esta fecha está marcada como Feriado / Sin entrenamiento.');
      return;
    }

    const now = nowTimeHHMM();
    const actor = user?.displayName || system.selectedProfessor || 'Staff';
    const method = opts?.method || 'Planilla';

    if (soundEnabled && (mark === 'P' || mark === 'T')) {
      playResponderPing();
    }

    setSystem((prev) => {
      const prevMonth = prev.attendanceMatrix[monthKey] ?? {};
      const prevSes = prevMonth[ses.id] ?? {};
      const prevCell = prevSes[player.id];

      const nextCell: AttendanceCellRecord = {
        mark,
        checkInTime:
          opts?.checkInTime ??
          (mark === 'P' || mark === 'T' ? prevCell?.checkInTime || now : undefined),
        checkOutTime: opts?.checkOutTime ?? prevCell?.checkOutTime,
        method,
        justificationReason: opts?.justificationReason ?? prevCell?.justificationReason,
        note: opts?.note ?? prevCell?.note,
        updatedBy: actor,
        updatedAt: `${todayISO} ${now}`,
      };

      const logEntry: AttendanceAuditEntry = {
        id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        timestamp: `${todayISO} ${now}`,
        monthKey,
        sessionLabel: `${ses.shortDay} ${ses.ddmm}`,
        playerName: player.fullName,
        playerCode: player.code,
        detail: mark ? `Marcado como ${mark}` : 'Registro limpiado',
        method,
        actor,
      };

      return {
        ...prev,
        attendanceMatrix: {
          ...prev.attendanceMatrix,
          [monthKey]: {
            ...prevMonth,
            [ses.id]: {
              ...prevSes,
              [player.id]: nextCell,
            },
          },
        },
        auditEntries: [logEntry, ...prev.auditEntries].slice(0, 150),
      };
    });
  };

  // Handle cell click respecting brushMode
  const handleCellClick = (ses: ResolvedSession, player: AttendancePlayer) => {
    const currentMark = monthMatrix[ses.id]?.[player.id]?.mark || '';
    let nextMark: AttendanceMark = '';

    if (brushMode === 'clear') nextMark = '';
    else if (brushMode === 'P' || brushMode === 'A' || brushMode === 'T' || brushMode === 'J') {
      nextMark = currentMark === brushMode ? '' : brushMode;
    } else {
      const order: AttendanceMark[] = ['', 'P', 'T', 'A', 'J'];
      const idx = order.indexOf(currentMark);
      nextMark = order[(idx + 1) % order.length];
    }

    setCellMark(ses, player, nextMark);
    setSelectedSessionId(ses.id);
    setInspectedPlayerId(player.id);
  };

  // Mark all visible players in a session
  const handleMarkAllInSession = (ses: ResolvedSession, mark: 'P' | 'A') => {
    if (ses.isHoliday) {
      showToast('No puedes marcar asistencia en un feriado.');
      return;
    }

    const execute = () => {
      const now = nowTimeHHMM();
      const actor = user?.displayName || system.selectedProfessor;
      if (soundEnabled && mark === 'P') playResponderPing();

      setSystem((prev) => {
        const prevMonth = prev.attendanceMatrix[monthKey] ?? {};
        const prevSes = { ...(prevMonth[ses.id] ?? {}) };
        sheetPlayers.forEach((pl) => {
          prevSes[pl.id] = {
            ...(prevSes[pl.id] ?? {}),
            mark,
            checkInTime: mark === 'P' ? prevSes[pl.id]?.checkInTime || now : undefined,
            method: 'Manual Staff',
            updatedBy: actor,
            updatedAt: `${todayISO} ${now}`,
          };
        });
        const logEntry: AttendanceAuditEntry = {
          id: `aud_bulk_${Date.now()}`,
          timestamp: `${todayISO} ${now}`,
          monthKey,
          sessionLabel: `${ses.shortDay} ${ses.ddmm}`,
          playerName: `${sheetPlayers.length} jugadores`,
          playerCode: 'LOTE',
          detail: `Todos marcados como ${mark === 'P' ? 'Presente (P)' : 'Ausente (A)'}`,
          method: 'Acción Masiva',
          actor,
        };
        return {
          ...prev,
          attendanceMatrix: {
            ...prev.attendanceMatrix,
            [monthKey]: {
              ...prevMonth,
              [ses.id]: prevSes,
            },
          },
          auditEntries: [logEntry, ...prev.auditEntries].slice(0, 150),
        };
      });
      showToast(
        `${sheetPlayers.length} jugadores marcados como ${mark === 'P' ? 'Presente (P)' : 'Ausente (A)'} el ${ses.ddmm}.`
      );
    };

    if (mark === 'A') {
      setConfirmModal({
        title: `Confirmar "Todos Ausentes" (${ses.fullDateLabel})`,
        description: `Se marcarán como Ausentes (A) los ${sheetPlayers.length} jugadores visibles en ${ses.fullDateLabel}. Esta acción sobrescribe los estados de esta columna.`,
        confirmLabel: 'Confirmar Todos Ausentes',
        onConfirm: execute,
      });
    } else {
      execute();
    }
  };

  // Close session & optionally apply autoAbsentOnClose rule + archive Act in moduleItems
  const handleCloseAndArchiveSession = async (ses: ResolvedSession) => {
    const now = nowTimeHHMM();
    const actor = user?.displayName || system.selectedProfessor;

    let presentCount = 0;
    let lateCount = 0;
    let absentCount = 0;
    let justifiedCount = 0;

    const currentSesMap = { ...(monthMatrix[ses.id] ?? {}) };
    sheetPlayers.forEach((pl) => {
      const m = currentSesMap[pl.id]?.mark || '';
      if (!m && system.autoAbsentOnClose) {
        currentSesMap[pl.id] = {
          mark: 'A',
          method: 'Manual Staff',
          updatedBy: actor,
          updatedAt: `${todayISO} ${now}`,
        };
        absentCount += 1;
      } else if (m === 'P') presentCount += 1;
      else if (m === 'T') lateCount += 1;
      else if (m === 'A') absentCount += 1;
      else if (m === 'J') justifiedCount += 1;
    });

    const totalMarked = presentCount + lateCount + absentCount;
    const rate = totalMarked > 0 ? Math.round(((presentCount + lateCount) / totalMarked) * 100) : 100;

    setSystem((prev) => ({
      ...prev,
      attendanceMatrix: {
        ...prev.attendanceMatrix,
        [monthKey]: {
          ...(prev.attendanceMatrix[monthKey] ?? {}),
          [ses.id]: currentSesMap,
        },
      },
      monthConfigs: {
        ...prev.monthConfigs,
        [monthKey]: {
          ...activeMonthConfig,
          sessionOverrides: {
            ...activeMonthConfig.sessionOverrides,
            [ses.id]: {
              ...(activeMonthConfig.sessionOverrides[ses.id] ?? {}),
              closed: true,
              closedAt: now,
            },
          },
        },
      },
    }));

    await createModuleItem({
      moduleId: 'asistencia',
      areaId: 'area_operacion',
      title: `Acta ${ses.fullDateLabel} · ${system.selectedCategory}`,
      subtitle: `Prof. ${system.selectedProfessor} · ${presentCount} P, ${lateCount} T, ${absentCount} A, ${justifiedCount} J`,
      category: system.selectedCategory,
      status: 'Completado',
      metricValue: `${rate}% (${presentCount + lateCount}/${sheetPlayers.length})`,
      dateStr: `${ses.dateISO} ${now}`,
    });

    logAudit(
      'Cierre Acta Mensual Asistencia',
      'asistencia',
      `Acta guardada para ${ses.fullDateLabel} (${rate}% presentismo).`
    );
    showToast(`Acta oficial guardada para ${ses.ddmm}${offlineSimulated ? ' (cola offline)' : ''}.`);
  };

  // Manual Professor Creation
  const handleAddProfessor = () => {
    const clean = newProfessorInput.trim();
    if (!clean) return;
    setSystem((prev) => ({
      ...prev,
      professors: Array.from(new Set([clean, ...prev.professors])),
      selectedProfessor: clean,
    }));
    setNewProfessorInput('');
    setAddingProfInline(false);
    showToast(`Profesor "${clean}" agregado y asignado a la planilla.`);
  };

  // Manual Category Creation
  const handleAddCategory = () => {
    const clean = newCategoryInput.trim();
    if (!clean) return;
    setSystem((prev) => ({
      ...prev,
      categories: Array.from(new Set([...prev.categories, clean])),
      selectedCategory: clean,
    }));
    setNewCategoryInput('');
    setAddingCatInline(false);
    showToast(`Categoría "${clean}" agregada y seleccionada.`);
  };

  // Manual Team Creation
  const handleAddTeam = () => {
    const clean = newTeamInput.trim();
    if (!clean) return;
    setSystem((prev) => ({
      ...prev,
      teams: Array.from(new Set([...prev.teams, clean])),
      selectedTeam: clean,
    }));
    setNewTeamInput('');
    showToast(`Equipo "${clean}" creado y seleccionado.`);
  };

  // Add new player directly
  const handleAddPlayer = (input: {
    firstName: string;
    lastName: string;
    dni: string;
    code: string;
    category: string;
    team: string;
    position: string;
    mediaAttachments?: MediaAttachment[];
  }) => {
    const newId = `pl_man_${Date.now()}`;
    if (input.mediaAttachments && input.mediaAttachments.length > 0) {
      saveEntityMedia(newId, input.mediaAttachments);
    }
    const newPlayer: AttendancePlayer = {
      id: newId,
      code: input.code,
      dni: input.dni,
      lastName: input.lastName.toUpperCase(),
      firstName: input.firstName.toUpperCase(),
      fullName: `${input.lastName.toUpperCase()} ${input.firstName.toUpperCase()}`,
      category: input.category,
      team: input.team,
      position: input.position,
      medicalStatus: 'Vigente',
      feeStatus: 'Al día',
      activeOnSheet: true,
      source: 'manual',
    };
    setSystem((prev) => ({
      ...prev,
      categories: Array.from(new Set([...prev.categories, input.category])),
      teams: Array.from(new Set([...prev.teams, input.team])),
      players: [newPlayer, ...prev.players],
    }));
    setInspectedPlayerId(newPlayer.id);
    showToast(`Jugador ${newPlayer.fullName} incorporado a la planilla.`);
  };

  // Sync real players from SportPro moduleItems ("personas")
  const handleSyncFromPersonas = () => {
    const personasItems = moduleItems.filter(
      (i) =>
        !i.deleted &&
        i.institutionId === activeInstitution.id &&
        (i.moduleId === 'personas' || i.areaId === 'area_personas')
    );

    const existingNames = new Set(system.players.map((p) => p.fullName.toLowerCase()));
    const added: AttendancePlayer[] = [];

    personasItems.forEach((item, idx) => {
      const rawName = item.title.split('—')[0].split('(')[0].trim();
      if (!rawName || existingNames.has(rawName.toLowerCase())) return;

      const parts = rawName.split(/\s+/);
      const firstName = parts[0] || rawName;
      const lastName = parts.slice(1).join(' ') || parts[0];
      const fullUpper = `${lastName} ${firstName}`.toUpperCase();
      if (existingNames.has(fullUpper.toLowerCase())) return;

      existingNames.add(rawName.toLowerCase());
      existingNames.add(fullUpper.toLowerCase());

      added.push({
        id: `pl_sync_${item.id}`,
        code: `USR-${1700 + idx}`,
        dni: 'Padrón 360°',
        lastName: lastName.toUpperCase(),
        firstName: firstName.toUpperCase(),
        fullName: fullUpper,
        category: item.category || 'Primera',
        team: 'Padrón Club',
        position: item.subtitle || 'Deportista SportPro',
        medicalStatus: item.status === 'Lesionado' ? 'Observado' : 'Vigente',
        feeStatus: 'Al día',
        activeOnSheet: true,
        source: 'personas',
      });
    });

    if (added.length === 0) {
      showToast('Los jugadores del padrón Personas ya están vinculados.');
      return;
    }

    setSystem((prev) => ({
      ...prev,
      categories: Array.from(new Set([...prev.categories, ...added.map((a) => a.category)])),
      players: [...added, ...prev.players],
    }));
    showToast(`${added.length} jugador(es) sincronizados desde Personas 360°.`);
  };

  // Quick Scan / Live Check-in
  const handleQuickScanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession) {
      showToast('No hay ninguna sesión programada en este mes. Agrega una fecha primero.');
      return;
    }
    const q = quickScanInput.trim().toLowerCase();
    if (!q) return;

    const match = system.players.find(
      (p) =>
        p.code.toLowerCase() === q ||
        p.dni.toLowerCase() === q ||
        p.fullName.toLowerCase().includes(q)
    );

    if (match) {
      if (!match.activeOnSheet) {
        setSystem((prev) => ({
          ...prev,
          players: prev.players.map((p) => (p.id === match.id ? { ...p, activeOnSheet: true } : p)),
        }));
      }
      setCellMark(activeSession, match, 'P', { method: quickMethod, checkInTime: nowTimeHHMM() });
      setInspectedPlayerId(match.id);
      setQuickScanInput('');
      showToast(`Presente confirmado: ${match.fullName} (${match.code}) vía ${quickMethod}.`);
      return;
    }

    // Create walk-in / guest pass automatically
    const codeGen = quickScanInput.toUpperCase().startsWith('USR-')
      ? quickScanInput.trim().toUpperCase()
      : `INV-${Math.floor(100 + Math.random() * 899)}`;
    const guestPlayer: AttendancePlayer = {
      id: `pl_walkin_${Date.now()}`,
      code: codeGen,
      dni: /^\d{7,9}$/.test(quickScanInput.trim()) ? quickScanInput.trim() : 'Pase Diario',
      lastName: quickScanInput.trim().toUpperCase(),
      firstName: '',
      fullName: quickScanInput.trim().toUpperCase(),
      category: system.selectedCategory === 'Todas las Categorías' ? 'Primera' : system.selectedCategory,
      team: 'Pase Diario',
      position: 'Ingreso QR / Recepción',
      medicalStatus: 'Vigente',
      feeStatus: 'Al día',
      activeOnSheet: true,
      source: 'manual',
    };
    setSystem((prev) => ({ ...prev, players: [guestPlayer, ...prev.players] }));
    setCellMark(activeSession, guestPlayer, 'P', { method: quickMethod, checkInTime: nowTimeHHMM() });
    setInspectedPlayerId(guestPlayer.id);
    setQuickScanInput('');
    showToast(`Ingreso registrado como Presente: ${guestPlayer.fullName}.`);
  };

  // Kiosk Self Check-in
  const handleKioskSubmit = (e: React.FormEvent, overrideCode?: string) => {
    e.preventDefault();
    if (!activeSession) return;
    const q = (overrideCode ?? kioskCode).trim().toLowerCase();
    if (!q) return;

    const match = sheetPlayers.find(
      (p) => p.code.toLowerCase() === q || p.dni.toLowerCase() === q || p.fullName.toLowerCase().includes(q)
    );

    if (!match) {
      setKioskBanner({
        ok: false,
        title: 'Credencial no encontrada en la categoría actual',
        detail: `No se halló "${overrideCode ?? kioskCode}". Verifica tu código USR o cambia el filtro de categoría.`,
        clearance: 'Solicitar validación en recepción',
      });
      return;
    }

    const now = nowTimeHHMM();
    if (soundEnabled) playResponderPing();

    if (kioskMode === 'in') {
      setCellMark(activeSession, match, 'P', { method: 'Auto Kiosko', checkInTime: now });
      setKioskBanner({
        ok: true,
        title: `Bienvenido/a, ${match.fullName}`,
        detail: `Ingreso validado a las ${now} hs · ${match.category} · Sesión ${activeSession.ddmm}`,
        clearance: `Apto médico: ${match.medicalStatus} · Cuota: ${match.feeStatus}`,
      });
    } else {
      const existingCell = monthMatrix[activeSession.id]?.[match.id];
      setCellMark(activeSession, match, existingCell?.mark || 'P', {
        method: 'Auto Kiosko',
        checkOutTime: now,
      });
      setKioskBanner({
        ok: true,
        title: `Salida registrada, ${match.fullName}`,
        detail: `Check-out ${now} hs · Estadía: ${computeDurationMinutes(existingCell?.checkInTime, now) || 'Turno completo'}`,
        clearance: `Hasta el próximo entrenamiento · ${activeInstitution.name}`,
      });
    }
    setKioskCode('');
  };

  // Save Inspector Observation / Justification
  const handleSaveInspectorObservation = () => {
    if (!inspectedPlayer || !activeSession) return;
    const currentMark = monthMatrix[activeSession.id]?.[inspectedPlayer.id]?.mark || '';
    const nextMark: AttendanceMark =
      justifReasonDraft !== 'Sin novedad' && (!currentMark || currentMark === 'A')
        ? 'J'
        : currentMark;

    setCellMark(activeSession, inspectedPlayer, nextMark, {
      method: 'Manual Staff',
      justificationReason: justifReasonDraft,
      note: justifNoteDraft.trim() || undefined,
    });
    showToast(`Observación guardada para ${inspectedPlayer.fullName} (${activeSession.ddmm}).`);
  };

  // Monthly global KPIs (excluding future dates & holidays!)
  const monthlySummary = useMemo(() => {
    let totalPresent = 0;
    let totalAbsent = 0;
    let totalLate = 0;
    let totalJustified = 0;
    let sumRate = 0;

    const perPlayer = sheetPlayers.map((pl) => {
      const st = computePlayerMonthlyStats(pl.id, sessions, monthMatrix, todayISO);
      totalPresent += st.present;
      totalAbsent += st.absent;
      totalLate += st.late;
      totalJustified += st.justified;
      sumRate += st.ratePct;
      return { player: pl, stats: st };
    });

    const avgRate = sheetPlayers.length > 0 ? Math.round(sumRate / sheetPlayers.length) : 100;
    const scheduledCount = sessions.filter((s) => !s.isHoliday).length;

    const riskPlayers = perPlayer.filter(
      ({ player, stats }) =>
        stats.absent >= 2 || stats.ratePct < 75 || player.medicalStatus !== 'Vigente' || player.feeStatus === 'Mora'
    );

    return {
      scheduledCount,
      totalPresent,
      totalAbsent,
      totalLate,
      totalJustified,
      avgRate,
      perPlayer,
      riskPlayers,
    };
  }, [sheetPlayers, sessions, monthMatrix, todayISO]);

  // Chart datasets
  const sessionTrendChart = useMemo(() => {
    return sessions
      .filter((s) => !s.isHoliday)
      .map((ses) => {
        let p = 0;
        let t = 0;
        let a = 0;
        sheetPlayers.forEach((pl) => {
          const m = monthMatrix[ses.id]?.[pl.id]?.mark;
          if (m === 'P') p += 1;
          else if (m === 'T') t += 1;
          else if (m === 'A') a += 1;
        });
        const denom = p + t + a;
        return {
          fecha: ses.ddmm,
          presentes: p + t,
          ausentes: a,
          porcentaje: denom > 0 ? Math.round(((p + t) / denom) * 100) : 0,
        };
      });
  }, [sessions, sheetPlayers, monthMatrix]);

  const categoryChartData = useMemo(() => {
    const map = new Map<string, { sumRate: number; count: number }>();
    monthlySummary.perPlayer.forEach(({ player, stats }) => {
      const curr = map.get(player.category) ?? { sumRate: 0, count: 0 };
      curr.sumRate += stats.ratePct;
      curr.count += 1;
      map.set(player.category, curr);
    });
    return Array.from(map.entries()).map(([categoria, v]) => ({
      categoria,
      asistencia: Math.round(v.sumRate / Math.max(1, v.count)),
      jugadores: v.count,
    }));
  }, [monthlySummary.perPlayer]);

  // Trigger clean white document print synchronously within the user click gesture
  const triggerCleanPrint = () => {
    flushSync(() => {
      setPrintPreviewOpen(false);
    });
    document.body.classList.add('sp-print-sheet-active');
    const cleanup = () => {
      document.body.classList.remove('sp-print-sheet-active');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    try {
      window.focus();
      window.print();
    } catch {
      cleanup();
    }
    window.setTimeout(cleanup, 60000);
  };

  const defaultFileName = `Planilla_Asistencia_${activeInstitution.code}_${SPANISH_MONTHS[system.selectedMonth - 1]}_${system.selectedYear}`;

  // Execute PDF / DOCX / XLSX export
  const handleExecuteExport = async (opts: {
    format: 'pdf' | 'docx' | 'xlsx';
    fileNameBase: string;
    category: string;
    sessionIds: string[];
    orientation: 'landscape' | 'portrait';
    includeStatsColumns: boolean;
  }) => {
    setExportBusy(true);
    try {
      const exportPlayers = system.players
        .filter((p) => {
          if (!p.activeOnSheet) return false;
          if (opts.category !== 'Todas las Categorías' && p.category !== opts.category) return false;
          return true;
        })
        .sort((a, b) => a.fullName.localeCompare(b.fullName, 'es'));

      const exportSessions = sessions.filter((s) => opts.sessionIds.includes(s.id));

      const payload = {
        institutionName: activeInstitution.name,
        institutionInitials: activeInstitution.crestInitials,
        institutionPrimaryColor: activeInstitution.primaryColor,
        institutionLogoUrl: activeInstitution.logoUrl,
        month: system.selectedMonth,
        year: system.selectedYear,
        categoryLabel: opts.category,
        professorName: system.selectedProfessor,
        teamOrActivity:
          system.selectedTeam !== 'Todos los Equipos' ? system.selectedTeam : undefined,
        orientation: opts.orientation,
        includeStatsColumns: opts.includeStatsColumns,
        fileNameBase: opts.fileNameBase,
        players: exportPlayers,
        sessions: exportSessions,
        monthMatrix,
        referenceTodayISO: todayISO,
      };

      if (opts.format === 'pdf') await exportAttendancePDF(payload);
      else if (opts.format === 'docx') await exportAttendanceDOCX(payload);
      else await exportAttendanceXLSX(payload);

      logAudit(
        `Exportación ${opts.format.toUpperCase()}`,
        'asistencia',
        `Planilla ${SPANISH_MONTHS[system.selectedMonth - 1]} ${system.selectedYear} (${opts.category}) exportada.`
      );
      setExportModalOpen(false);
      showToast(`Archivo ${opts.fileNameBase}.${opts.format} generado y descargado.`);
    } catch (err) {
      showToast(
        `Error al exportar ${opts.format.toUpperCase()}: ${err instanceof Error ? err.message : 'Intente nuevamente'}`
      );
    } finally {
      setExportBusy(false);
    }
  };

  const savedActs = useMemo(
    () =>
      moduleItems.filter(
        (i) => !i.deleted && i.institutionId === activeInstitution.id && i.moduleId === 'asistencia'
      ),
    [moduleItems, activeInstitution.id]
  );

  const cardSurface = isDark
    ? 'sp-neon-card text-slate-100'
    : 'sp-neon-card text-slate-900';
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputSurface = isDark
    ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100 placeholder:text-slate-500 focus:border-rose-500 outline-none'
    : 'bg-slate-50/90 border-slate-200/90 text-slate-900 placeholder:text-slate-400 focus:border-rose-500 outline-none';

  const getCellBadgeStyle = (mark: AttendanceMark, isHoliday: boolean) => {
    if (isHoliday) {
      return isDark
        ? 'bg-slate-800/70 text-slate-500'
        : 'bg-slate-100 text-slate-400';
    }
    switch (mark) {
      case 'P':
        return 'bg-[#d1fae5] text-[#15803d] font-bold border-[#a7f3d0]';
      case 'A':
        return 'bg-[#fecaca] text-[#b91c1c] font-bold border-[#fca5a5]';
      case 'T':
        return 'bg-[#fef3c7] text-[#b45309] font-bold border-[#fde68a]';
      case 'J':
        return 'bg-[#dbeafe] text-[#1d4ed8] font-bold border-[#bfdbfe]';
      default:
        return isDark
          ? 'bg-[#0B0E14] text-slate-500 hover:bg-white/[0.05]'
          : 'bg-white text-slate-400 hover:bg-slate-50';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <CrimsonSectionBanner
        className="no-print"
        title="Gestor de Asistencia 2.0 & Planillas Mensuales"
        subtitle={`03. Operación Diaria · ${activeInstitution.name} · ${SPANISH_MONTHS[system.selectedMonth - 1]} ${system.selectedYear}`}
        icon={<CalendarCheck className="w-5 h-5" />}
        helpId="asistencia"
        rightSlot={
          <>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setEditingManualSession(null);
                  setManualDateModalOpen(true);
                }}
                data-help-id="asistencia.planilla"
                className="px-3.5 py-1.5 rounded-xl bg-white text-[#820718] hover:bg-rose-50 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors shadow-sm"
              >
                <CalendarPlus className="w-3.5 h-3.5" />
                <span>Agregar Fecha</span>
              </button>
              <HelpInfoButton helpId="asistencia.planilla" label="Planilla Mensual" size="xs" />
            </div>

            <BulkImportButton moduleId="asistencias" variant="banner" />

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPrintPreviewOpen(true)}
                className="px-3 py-1.5 rounded-xl border border-white/20 bg-black/35 hover:bg-black/50 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Printer className="w-3.5 h-3.5 text-rose-300" />
                <span>Imprimir</span>
              </button>
              <HelpInfoButton helpId="asistencia.btn_imprimir" label="Imprimir Planilla" size="xs" />
            </div>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setExportModalFormat('pdf');
                  setExportModalOpen(true);
                }}
                className="px-3 py-1.5 rounded-xl border border-white/20 bg-black/35 hover:bg-black/50 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-rose-300" />
                <span>PDF</span>
              </button>
              <HelpInfoButton helpId="asistencia.btn_pdf" label="Exportar PDF" size="xs" />
            </div>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setExportModalFormat('docx');
                  setExportModalOpen(true);
                }}
                className="px-3 py-1.5 rounded-xl border border-white/20 bg-black/35 hover:bg-black/50 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <FileText className="w-3.5 h-3.5 text-sky-300" />
                <span>Word</span>
              </button>
              <HelpInfoButton helpId="asistencia.btn_word" label="Exportar Word" size="xs" />
            </div>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setExportModalFormat('xlsx');
                  setExportModalOpen(true);
                }}
                data-help-id="asistencia.exportar"
                className="px-3 py-1.5 rounded-xl border border-white/20 bg-black/35 hover:bg-black/50 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-300" />
                <span>Excel</span>
              </button>
              <HelpInfoButton helpId="asistencia.exportar" label="Exportar Asistencia" size="xs" />
            </div>
          </>
        }
      />

      {/* Inline Toast Feedback */}
      {toastMsg && (
        <div
          role="status"
          className={`px-4 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between gap-3 no-print ${
            isDark
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toastMsg}</span>
          </span>
          <button type="button" onClick={() => setToastMsg(null)} className="cursor-pointer opacity-70 hover:opacity-100">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 4-Column Neon KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 no-print">
        <NeonKpiCard
          label={`Presentismo Mensual (${SPANISH_MONTHS[system.selectedMonth - 1]})`}
          value={`${monthlySummary.avgRate}%`}
          secondaryValue={`${sheetPlayers.length} participantes`}
          subtitle={`${monthlySummary.totalPresent} P · ${monthlySummary.totalLate} T · ${monthlySummary.totalAbsent} A · ${monthlySummary.totalJustified} J`}
          accentColor="#2E8B6D"
          visualKey="asistencia presentismo"
          indexSeed={0}
          helpId="asistencia.kpi_presentismo"
          icon={<UserCheck className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Sesiones del Mes"
          value={monthlySummary.scheduledCount}
          secondaryValue={`${activeMonthConfig.manualSessions.length} manuales`}
          subtitle={`Días habituales: ${activeMonthConfig.trainingWeekdays.map((d) => WEEKDAYS_UI.find((w) => w.day === d)?.short).filter(Boolean).join(', ') || 'Ninguno'}`}
          accentColor="#3B7DDD"
          visualKey="sesiones entrenamiento"
          indexSeed={1}
          helpId="asistencia.kpi_sesiones"
          icon={<CalendarCheck className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Categoría & Profesor"
          value={system.selectedCategory}
          valueClassName="text-lg sm:text-xl leading-tight"
          subtitle={`Profesor: ${system.selectedProfessor}`}
          accentColor="#735EC2"
          visualKey="planificacion campo"
          indexSeed={2}
          helpId="asistencia.kpi_categoria"
          icon={<Users className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Alertas & Seguimiento"
          value={monthlySummary.riskPlayers.length}
          secondaryValue="Ver detalle"
          subtitle="2+ ausencias, <75% o apto observado"
          subtitleAccent={monthlySummary.riskPlayers.length > 0}
          accentColor={monthlySummary.riskPlayers.length > 0 ? '#C83246' : '#2E8B6D'}
          visualKey="alerta apto medico"
          indexSeed={3}
          helpId="asistencia.kpi_alertas"
          icon={<AlertTriangle className="w-4 h-4" />}
          onClick={() => setActiveTab('estadisticas')}
        />
      </div>

      {/* Main Segmented Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-2">
          <div
            className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-xl border ${
              isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-100 border-slate-200/80'
            }`}
          >
            {(
              [
                { id: 'planilla', label: 'Planilla Mensual', icon: CalendarCheck },
                { id: 'envivo', label: 'Control en Vivo & Kiosko QR', icon: QrCode },
                { id: 'configuracion', label: 'Configuración & Vista Previa', icon: Settings2 },
                { id: 'estadisticas', label: 'Estadísticas & Riesgos', icon: BarChart3 },
                { id: 'historial', label: 'Historial & Actas', icon: History },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <div key={tab.id} className="inline-flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active
                        ? isDark
                          ? 'bg-[#182032] text-white border border-white/[0.08]'
                          : 'bg-white text-slate-900 shadow-xs'
                        : isDark
                        ? 'text-slate-400 hover:text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${active ? 'text-rose-500' : ''}`} />
                    <span>{tab.label}</span>
                  </button>
                  <HelpInfoButton helpId={`asistencia.tab_${tab.id}`} label={tab.label} size="xs" />
                </div>
              );
            })}
          </div>
          <HelpInfoButton helpId="asistencia.reportes" label="Estadísticas y Alertas" size="xs" />
        </div>

        {/* Month & Year Navigator (Always Accessible) */}
        <div className="flex items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => changeMonth(-1)}
            title="Mes anterior"
            className={`px-2.5 py-2 rounded-xl border cursor-pointer inline-flex items-center gap-1 transition-colors ${
              isDark ? 'border-white/[0.10] bg-[#0B0E14] hover:bg-white/[0.05]' : 'border-slate-200/90 bg-white hover:bg-slate-50'
            }`}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Anterior</span>
          </button>

          <select
            value={system.selectedMonth}
            onChange={(e) =>
              setSystem((prev) => ({ ...prev, selectedMonth: Number(e.target.value) }))
            }
            aria-label="Seleccionar mes"
            className={`px-3 py-2 rounded-xl border font-semibold ${inputSurface}`}
          >
            {SPANISH_MONTHS.map((m, idx) => (
              <option key={m} value={idx + 1}>
                {m}
              </option>
            ))}
          </select>

          <input
            type="number"
            min={2020}
            max={2040}
            value={system.selectedYear}
            onChange={(e) => {
              const y = Number(e.target.value);
              if (y >= 2000 && y <= 2100) {
                setSystem((prev) => ({ ...prev, selectedYear: y }));
              }
            }}
            aria-label="Seleccionar año"
            className={`w-20 px-2.5 py-2 rounded-xl border font-mono font-semibold text-center ${inputSurface}`}
          />

          <button
            type="button"
            onClick={() => changeMonth(1)}
            title="Mes siguiente"
            className={`px-2.5 py-2 rounded-xl border cursor-pointer inline-flex items-center gap-1 transition-colors ${
              isDark ? 'border-white/[0.10] bg-[#0B0E14] hover:bg-white/[0.05]' : 'border-slate-200/90 bg-white hover:bg-slate-50'
            }`}
          >
            <span className="hidden sm:inline">Siguiente</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* TAB 1: PLANILLA MENSUAL */}
      {activeTab === 'planilla' && (
        <div className="space-y-4 no-print">
          {/* Control Strip: Category, Professor (with manual add), Team, Training Days, Player Tools */}
          <div className={`p-4 space-y-4 text-xs ${cardSurface}`}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Category Selector + Manual Add */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className={`font-medium ${mutedText}`}>Categoría</label>
                  <button
                    type="button"
                    onClick={() => setAddingCatInline((v) => !v)}
                    className="text-[11px] font-semibold text-rose-500 cursor-pointer hover:underline"
                  >
                    {addingCatInline ? 'Cancelar' : '+ Nueva categoría'}
                  </button>
                </div>
                {addingCatInline ? (
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={newCategoryInput}
                      onChange={(e) => setNewCategoryInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddCategory())}
                      placeholder="Nombre categoría (ej: Sub-15)"
                      className={`flex-1 px-3 py-2 rounded-xl border ${inputSurface}`}
                    />
                    <button
                      type="button"
                      onClick={handleAddCategory}
                      className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer transition-colors"
                    >
                      Agregar
                    </button>
                  </div>
                ) : (
                  <select
                    value={system.selectedCategory}
                    onChange={(e) =>
                      setSystem((prev) => ({ ...prev, selectedCategory: e.target.value }))
                    }
                    className={`w-full px-3 py-2 rounded-xl border font-medium ${inputSurface}`}
                  >
                    {system.categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Professor Selector + Manual Add */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className={`font-medium ${mutedText}`}>Profesor Responsable</label>
                  <button
                    type="button"
                    onClick={() => setAddingProfInline((v) => !v)}
                    className="text-[11px] font-semibold text-rose-500 cursor-pointer hover:underline"
                  >
                    {addingProfInline ? 'Cancelar' : '+ Agregar profesor'}
                  </button>
                </div>
                {addingProfInline ? (
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={newProfessorInput}
                      onChange={(e) => setNewProfessorInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddProfessor())}
                      placeholder="Nombre completo del profesor..."
                      className={`flex-1 px-3 py-2 rounded-xl border ${inputSurface}`}
                    />
                    <button
                      type="button"
                      onClick={handleAddProfessor}
                      className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer transition-colors"
                    >
                      Guardar
                    </button>
                  </div>
                ) : (
                  <select
                    value={system.selectedProfessor}
                    onChange={(e) =>
                      setSystem((prev) => ({ ...prev, selectedProfessor: e.target.value }))
                    }
                    className={`w-full px-3 py-2 rounded-xl border font-medium ${inputSurface}`}
                  >
                    {system.professors.map((prof) => (
                      <option key={prof} value={prof}>
                        {prof}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Team / Activity + Search */}
              <div className="space-y-1.5">
                <label className={`block font-medium ${mutedText}`}>Equipo / Grupo</label>
                <select
                  value={system.selectedTeam}
                  onChange={(e) =>
                    setSystem((prev) => ({ ...prev, selectedTeam: e.target.value }))
                  }
                  className={`w-full px-3 py-2 rounded-xl border font-medium ${inputSurface}`}
                >
                  {system.teams.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Weekdays Configurator Bar + Player & Brush Controls */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-3 border-t border-slate-200/80 dark:border-white/[0.08]">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`font-semibold ${mutedText}`}>Días habituales:</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {WEEKDAYS_UI.map((w) => {
                    const checked = activeMonthConfig.trainingWeekdays.includes(w.day);
                    return (
                      <label
                        key={w.day}
                        className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer select-none transition-colors ${
                          checked
                            ? 'bg-rose-500/15 border-rose-500/50 text-rose-500 font-semibold'
                            : isDark
                            ? 'bg-[#0B0E14] border-white/[0.08] text-slate-400 hover:text-white'
                            : 'bg-slate-50 border-slate-200/80 text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleWeekday(w.day)}
                          className="accent-rose-600 cursor-pointer"
                        />
                        <span>{w.short}</span>
                      </label>
                    );
                  })}
                </div>
                <span className={`font-mono tabular-nums ${mutedText}`}>
                  ({sessions.length} fechas en {SPANISH_MONTHS[system.selectedMonth - 1]})
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={playerSearch}
                    onChange={(e) => setPlayerSearch(e.target.value)}
                    placeholder="Buscar jugador..."
                    className={`pl-8 pr-3 py-1.5 rounded-xl border w-44 ${inputSurface}`}
                  />
                </div>

                <select
                  value={system.playerSort}
                  onChange={(e) =>
                    setSystem((prev) => ({ ...prev, playerSort: e.target.value as PlayerSortMode }))
                  }
                  aria-label="Orden de jugadores"
                  className={`px-2.5 py-1.5 rounded-xl border ${inputSurface}`}
                >
                  <option value="az">Orden A-Z</option>
                  <option value="za">Orden Z-A</option>
                  <option value="category">Por Categoría</option>
                </select>

                <button
                  type="button"
                  onClick={handleSyncFromPersonas}
                  className={`px-2.5 py-1.5 rounded-xl border font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    isDark ? 'border-white/[0.10] hover:bg-white/[0.05]' : 'border-slate-200/90 hover:bg-slate-50'
                  }`}
                >
                  <RefreshCw className="w-3.5 h-3.5 text-sky-500" />
                  <span>Sincronizar Personas</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAddPlayerModalOpen(true)}
                  className="px-3 py-1.5 rounded-xl bg-rose-500/15 text-rose-500 font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer hover:bg-rose-500/20 transition-colors"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Agregar Jugador</span>
                </button>
              </div>
            </div>

            {/* Quick Marking Brush Mode + Session Bulk Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200/80 dark:border-white/[0.08]">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className={`font-semibold mr-1 ${mutedText}`}>Modo clic rápido:</span>
                {(
                  [
                    { id: 'cycle', label: 'Ciclo (P/T/A/J)' },
                    { id: 'P', label: 'P · Presente' },
                    { id: 'A', label: 'A · Ausente' },
                    { id: 'T', label: 'T · Tarde' },
                    { id: 'J', label: 'J · Justificado' },
                    { id: 'clear', label: 'Borrar' },
                  ] as const
                ).map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBrushMode(b.id)}
                    className={`px-2.5 py-1 rounded-lg font-medium whitespace-nowrap cursor-pointer transition-colors ${
                      brushMode === b.id
                        ? 'bg-rose-600 text-white font-semibold'
                        : isDark
                        ? 'bg-[#0B0E14] text-slate-400 hover:text-white'
                        : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>

              {activeSession && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`font-mono ${mutedText}`}>
                    Sesión {activeSession.shortDay} {activeSession.ddmm}:
                  </span>
                  <button
                    type="button"
                    onClick={() => handleMarkAllInSession(activeSession, 'P')}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 font-semibold cursor-pointer"
                  >
                    Todos P
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMarkAllInSession(activeSession, 'A')}
                    className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer transition-colors"
                  >
                    Todos A
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleHolidaySession(activeSession)}
                    className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                      isDark ? 'border-white/[0.10] hover:bg-white/[0.05]' : 'border-slate-200/90 hover:bg-slate-50'
                    }`}
                  >
                    {activeSession.isHoliday ? 'Reactivar' : 'Feriado'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicateSession(activeSession)}
                    title="Duplicar sesión en el mismo día"
                    className={`px-2 py-1 rounded-lg border cursor-pointer ${
                      isDark ? 'border-white/[0.10] hover:bg-white/[0.05]' : 'border-slate-200/90 hover:bg-slate-50'
                    }`}
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveSession(activeSession)}
                    title="Quitar fecha de esta planilla"
                    className={`px-2 py-1 rounded-lg border text-rose-500 cursor-pointer ${
                      isDark ? 'border-white/[0.10] hover:bg-white/[0.05]' : 'border-slate-200/90 hover:bg-slate-50'
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCloseAndArchiveSession(activeSession)}
                    className="px-2.5 py-1 rounded-lg bg-sky-500 text-slate-950 font-semibold cursor-pointer"
                  >
                    Guardar Acta
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Interactive Monthly Attendance Matrix Grid */}
          <div className={`overflow-hidden ${cardSurface}`}>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-[#0B0E14] text-white">
                    <th className="sticky left-0 z-20 bg-[#0B0E14] border-b border-r border-white/[0.08] py-2.5 px-2.5 text-center font-mono w-10">
                      N°
                    </th>
                    <th className="sticky left-10 z-20 bg-[#0B0E14] border-b border-r border-white/[0.08] py-2.5 px-3 text-left font-semibold min-w-[210px]">
                      APELLIDOS Y NOMBRES
                    </th>
                    {sessions.map((ses) => {
                      const isSel = activeSession?.id === ses.id;
                      return (
                        <th
                          key={ses.id}
                          onClick={() => setSelectedSessionId(ses.id)}
                          title={`${ses.fullDateLabel} · ${ses.activityType}${ses.notes ? ` · ${ses.notes}` : ''} (clic para seleccionar sesión)`}
                          className={`border-b border-r border-white/[0.08] py-2 px-1.5 text-center min-w-[54px] cursor-pointer select-none transition-colors ${
                            isSel ? 'bg-rose-600 text-white' : ses.isHoliday ? 'bg-slate-800 text-slate-400' : 'hover:bg-[#182032]'
                          }`}
                        >
                          <div className="font-semibold leading-none">{ses.shortDay}</div>
                          <div className="font-mono tabular-nums text-[11px] mt-0.5">{ses.ddmm}</div>
                          {ses.isManual && (
                            <div className="text-[9px] opacity-85 font-normal mt-0.5">Manual</div>
                          )}
                          {ses.isHoliday && (
                            <div className="text-[9px] text-amber-300 font-normal mt-0.5">Feriado</div>
                          )}
                        </th>
                      );
                    })}
                    <th className="border-b border-r border-slate-700 py-2 px-2 text-center font-mono w-10">P</th>
                    <th className="border-b border-r border-slate-700 py-2 px-2 text-center font-mono w-10">A</th>
                    <th className="border-b border-r border-slate-700 py-2 px-2 text-center font-mono w-10">T</th>
                    <th className="border-b border-r border-slate-700 py-2 px-2 text-center font-mono w-10">J</th>
                    <th className="border-b border-slate-700 py-2 px-2.5 text-center font-mono w-14">%</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-200/80 dark:divide-white/[0.06]">
                  {sheetPlayers.length === 0 ? (
                    <tr>
                      <td colSpan={7 + sessions.length} className="p-8 text-center">
                        <p className={mutedText}>
                          No hay jugadores visibles para la categoría "{system.selectedCategory}" o el filtro aplicado.
                        </p>
                        <button
                          type="button"
                          onClick={() => setAddPlayerModalOpen(true)}
                          className="mt-3 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer transition-colors"
                        >
                          Agregar Jugador a {system.selectedCategory}
                        </button>
                      </td>
                    </tr>
                  ) : (
                    sheetPlayers.map((player, idx) => {
                      const stats = computePlayerMonthlyStats(
                        player.id,
                        sessions,
                        monthMatrix,
                        todayISO
                      );
                      const isInspected = inspectedPlayer?.id === player.id;

                      return (
                        <tr
                          key={player.id}
                          onClick={() => setInspectedPlayerId(player.id)}
                          className={`transition-colors ${
                            isInspected
                              ? isDark
                                ? 'bg-white/[0.04]'
                                : 'bg-slate-50'
                              : isDark
                              ? 'hover:bg-white/[0.02]'
                              : 'hover:bg-slate-50/70'
                          }`}
                        >
                          <td
                            className={`sticky left-0 z-10 border-r border-slate-200/80 dark:border-white/[0.08] py-2 px-2 text-center font-mono tabular-nums ${
                              isDark ? 'bg-[#121722]' : 'bg-white'
                            }`}
                          >
                            {idx + 1}
                          </td>

                          <td
                            className={`sticky left-10 z-10 border-r border-slate-200/80 dark:border-white/[0.08] py-2 px-3 ${
                              isDark ? 'bg-[#121722]' : 'bg-white'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <p className="font-semibold uppercase truncate">{player.fullName}</p>
                                <p className={`text-[11px] truncate ${mutedText}`}>
                                  {player.code} · {player.category}
                                </p>
                              </div>
                            </div>
                          </td>

                          {sessions.map((ses) => {
                            const cell = monthMatrix[ses.id]?.[player.id];
                            const mark = cell?.mark || '';
                            const isFuture = ses.dateISO > todayISO;

                            return (
                              <td
                                key={ses.id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleCellClick(ses, player);
                                }}
                                title={
                                  ses.isHoliday
                                    ? 'Feriado / Sin entrenamiento'
                                    : `${player.fullName} · ${ses.fullDateLabel}${
                                        cell?.updatedBy ? ` · Editado por ${cell.updatedBy}` : ''
                                      }${isFuture ? ' (Fecha futura)' : ''}`
                                }
                                className={`border-r border-slate-200/80 dark:border-white/[0.08] p-1 text-center cursor-pointer select-none font-mono tabular-nums ${getCellBadgeStyle(
                                  mark,
                                  ses.isHoliday
                                )}`}
                              >
                                <div className="h-7 flex items-center justify-center rounded">
                                  {ses.isHoliday ? '—' : mark || (isFuture ? '·' : '')}
                                </div>
                              </td>
                            );
                          })}

                          <td className="border-r border-slate-200/80 dark:border-white/[0.08] py-2 px-2 text-center font-mono tabular-nums text-emerald-500 font-semibold">
                            {stats.present}
                          </td>
                          <td className="border-r border-slate-200/80 dark:border-white/[0.08] py-2 px-2 text-center font-mono tabular-nums text-rose-500 font-semibold">
                            {stats.absent}
                          </td>
                          <td className="border-r border-slate-200/80 dark:border-white/[0.08] py-2 px-2 text-center font-mono tabular-nums text-amber-500 font-semibold">
                            {stats.late}
                          </td>
                          <td className="border-r border-slate-200/80 dark:border-white/[0.08] py-2 px-2 text-center font-mono tabular-nums text-sky-500 font-semibold">
                            {stats.justified}
                          </td>
                          <td className="py-2 px-2.5 text-center font-mono tabular-nums font-bold">
                            {stats.ratePct}%
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Player Inspector 360° & Quick Observation Panel */}
          {inspectedPlayer && activeSession && (
            <div className={`p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs ${cardSurface}`}>
              <div className="lg:col-span-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className={`font-mono ${mutedText}`}>
                      Inspector Jugador · {inspectedPlayer.code} · DNI {inspectedPlayer.dni}
                    </p>
                    <h3 className="text-base font-display font-bold uppercase mt-0.5">
                      {inspectedPlayer.fullName}
                    </h3>
                    <p className={mutedText}>
                      {inspectedPlayer.category} · {inspectedPlayer.team} · {inspectedPlayer.position}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        openSmartQR({
                          code: inspectedPlayer.code,
                          type: 'attendance',
                          institutionId: activeInstitution.id,
                          targetId: inspectedPlayer.code,
                          title: inspectedPlayer.fullName,
                          subtitle: `${activeInstitution.name} · ${inspectedPlayer.category}`,
                          metadata: {
                            Apto: inspectedPlayer.medicalStatus,
                            Cuota: inspectedPlayer.feeStatus,
                            Equipo: inspectedPlayer.team,
                          },
                        })
                      }
                      className={`p-2 rounded-xl border cursor-pointer ${
                        isDark ? 'border-white/[0.10] hover:bg-white/[0.05]' : 'border-slate-200/90 hover:bg-slate-50'
                      }`}
                      title="Abrir Carnet SmartQR"
                    >
                      <QrCode className="w-4 h-4 text-rose-500" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSystem((prev) => ({
                          ...prev,
                          players: prev.players.map((p) =>
                            p.id === inspectedPlayer.id ? { ...p, activeOnSheet: false } : p
                          ),
                        }));
                        showToast(
                          `${inspectedPlayer.fullName} quitado de la planilla (conservado en la base de datos).`
                        );
                      }}
                      title="Quitar de la planilla sin borrar de la base de datos"
                      className={`p-2 rounded-xl border text-rose-500 cursor-pointer ${
                        isDark ? 'border-white/[0.10] hover:bg-white/[0.05]' : 'border-slate-200/90 hover:bg-slate-50'
                      }`}
                    >
                      <UserMinus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {(() => {
                  const st = computePlayerMonthlyStats(
                    inspectedPlayer.id,
                    sessions,
                    monthMatrix,
                    todayISO
                  );
                  const cell = monthMatrix[activeSession.id]?.[inspectedPlayer.id];
                  return (
                    <div className="space-y-2">
                      <div className="grid grid-cols-5 gap-2">
                        <div className={`p-2 rounded-xl border text-center ${isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50/90 border-slate-200/80'}`}>
                          <p className={mutedText}>Prog.</p>
                          <p className="font-mono font-bold text-sm tabular-nums">{st.scheduledSessions}</p>
                        </div>
                        <div className={`p-2 rounded-xl border text-center ${isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50/90 border-slate-200/80'}`}>
                          <p className={mutedText}>Pres.</p>
                          <p className="font-mono font-bold text-sm tabular-nums text-emerald-500">{st.present}</p>
                        </div>
                        <div className={`p-2 rounded-xl border text-center ${isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50/90 border-slate-200/80'}`}>
                          <p className={mutedText}>Aus.</p>
                          <p className="font-mono font-bold text-sm tabular-nums text-rose-500">{st.absent}</p>
                        </div>
                        <div className={`p-2 rounded-xl border text-center ${isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50/90 border-slate-200/80'}`}>
                          <p className={mutedText}>Tarde</p>
                          <p className="font-mono font-bold text-sm tabular-nums text-amber-500">{st.late}</p>
                        </div>
                        <div className={`p-2 rounded-xl border text-center ${isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50/90 border-slate-200/80'}`}>
                          <p className={mutedText}>Asist.</p>
                          <p className="font-mono font-bold text-sm tabular-nums">{st.ratePct}%</p>
                        </div>
                      </div>
                      <p className={mutedText}>
                        Sesión {activeSession.shortDay} {activeSession.ddmm}:{' '}
                        {cell?.updatedBy
                          ? `Última edición por ${cell.updatedBy} (${cell.updatedAt}) · ${cell.method || 'Planilla'}`
                          : 'Sin registro marcado aún en esta fecha'}
                      </p>
                      <MediaAttachmentGallery entityId={inspectedPlayer.id} compact />
                      <MediaAttachmentGallery entityId={activeSession.id} compact />
                    </div>
                  );
                })()}
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3 border-t lg:border-t-0 lg:border-l border-slate-200/80 dark:border-white/[0.08] pt-3 lg:pt-0 lg:pl-5">
                <div className="space-y-2">
                  <label className="block font-semibold">
                    Justificación / Estado en {activeSession.shortDay} {activeSession.ddmm}
                  </label>
                  <select
                    value={justifReasonDraft}
                    onChange={(e) => setJustifReasonDraft(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border ${inputSurface}`}
                  >
                    <option value="Sin novedad">Sin novedad</option>
                    <option value="Lesión / Kinesiología">Lesión / Kinesiología</option>
                    <option value="Viaje / Competencia">Viaje / Competencia</option>
                    <option value="Examen / Estudio">Examen / Estudio</option>
                    <option value="Control Médico">Control Médico</option>
                    <option value="Motivo Familiar">Motivo Familiar</option>
                  </select>
                  <textarea
                    rows={2}
                    value={justifNoteDraft}
                    onChange={(e) => setJustifNoteDraft(e.target.value)}
                    placeholder="Observación para la planilla o cuerpo técnico..."
                    className={`w-full px-3 py-2 rounded-xl border resize-none ${inputSurface}`}
                  />
                </div>

                <div className="flex flex-col justify-between gap-2">
                  <div className="space-y-2">
                    <p className="font-semibold">Marcar estado directo en {activeSession.ddmm}</p>
                    <div className="grid grid-cols-4 gap-1.5">
                      {(['P', 'T', 'A', 'J'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setCellMark(activeSession, inspectedPlayer, m)}
                          className={`py-2 rounded-xl border font-mono font-bold cursor-pointer ${getCellBadgeStyle(
                            m,
                            false
                          )}`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleSaveInspectorObservation}
                      className="flex-1 py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer transition-colors"
                    >
                      Guardar Observación
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        addNotification({
                          title: `Seguimiento Asistencia: ${inspectedPlayer.fullName}`,
                          body: `Categoría ${inspectedPlayer.category} · Sesión ${activeSession.fullDateLabel} · Apto ${inspectedPlayer.medicalStatus}.`,
                          level: 'warning',
                          category: 'Rendimiento & GPS',
                          moduleId: 'asistencia',
                          assignee: system.selectedProfessor,
                          source: 'Gestor de Asistencia',
                        });
                        showToast(`Aviso enviado al Centro de Alertas por ${inspectedPlayer.fullName}.`);
                      }}
                      className={`py-2 px-3 rounded-xl border font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                        isDark ? 'border-white/[0.10] hover:bg-white/[0.05]' : 'border-slate-200/90 hover:bg-slate-50'
                      }`}
                    >
                      <Send className="w-3.5 h-3.5 text-amber-500" />
                      <span>Alertar</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: CONTROL EN VIVO & KIOSKO QR (Preserves v1 live tools) */}
      {activeTab === 'envivo' && (
        <div className="space-y-5 no-print">
          <div className={`p-4 rounded-2xl border space-y-3 text-xs ${cardSurface}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <UserCheck className="w-4 h-4 text-rose-500" />
                <span className="font-semibold text-sm font-display">
                  Control en Vivo — {activeSession ? activeSession.fullDateLabel : 'Sin sesión en el mes'}
                </span>
                {activeSession && (
                  <span className="font-mono text-sky-500">{activeSession.timeSlot}</span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSoundEnabled((v) => !v)}
                  className={`px-3 py-1.5 rounded-xl border inline-flex items-center gap-1.5 cursor-pointer ${
                    isDark ? 'border-white/[0.10]' : 'border-slate-200/90'
                  }`}
                >
                  {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-emerald-500" /> : <VolumeX className="w-3.5 h-3.5" />}
                  <span>{soundEnabled ? 'Audio Activo' : 'Silenciado'}</span>
                </button>
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setQrScannerOpen(true)}
                    data-help-id="asistencia.escaner_qr"
                    className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Abrir Cámara QR</span>
                  </button>
                  <HelpInfoButton helpId="asistencia.escaner_qr" label="Escáner QR Asistencia" size="xs" />
                </div>
              </div>
            </div>

            <form onSubmit={handleQuickScanSubmit} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={quickScanInput}
                onChange={(e) => setQuickScanInput(e.target.value)}
                placeholder="Escanear código USR-1042, DNI o nombre para registrar Presente en vivo..."
                className={`flex-1 px-3 py-2.5 rounded-xl border font-mono ${inputSurface}`}
              />
              <select
                value={quickMethod}
                onChange={(e) => setQuickMethod(e.target.value as AttendanceMethod)}
                className={`px-3 py-2.5 rounded-xl border ${inputSurface}`}
              >
                <option value="QR Carnet">QR Carnet</option>
                <option value="QR Pantalla TV">QR Pantalla TV</option>
                <option value="QR Móvil">QR Móvil</option>
                <option value="Molinete">Molinete</option>
                <option value="Manual Staff">Manual Staff</option>
                <option value="Auto Kiosko">Auto Kiosko</option>
                <option value="Kiosko">Kiosko</option>
              </select>
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold whitespace-nowrap cursor-pointer"
              >
                Marcar Presente
              </button>
            </form>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Kiosk Station */}
            <div className={`lg:col-span-7 p-6 rounded-2xl border space-y-5 ${cardSurface}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className={`text-xs font-mono ${mutedText}`}>KIOSKO AUTOCHECK-IN · {activeInstitution.code}</p>
                  <h2 className="text-xl font-display font-bold mt-0.5">Terminal de Recepción / Vestuario</h2>
                </div>
                <div className={`inline-flex p-1 rounded-xl border text-xs ${isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-100 border-slate-200/80'}`}>
                  <button
                    type="button"
                    onClick={() => setKioskMode('in')}
                    className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer ${
                      kioskMode === 'in' ? 'bg-emerald-500 text-slate-950 font-semibold' : mutedText
                    }`}
                  >
                    Ingreso
                  </button>
                  <button
                    type="button"
                    onClick={() => setKioskMode('out')}
                    className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer ${
                      kioskMode === 'out' ? 'bg-sky-500 text-slate-950 font-semibold' : mutedText
                    }`}
                  >
                    Salida
                  </button>
                </div>
              </div>

              <form onSubmit={(e) => handleKioskSubmit(e)} className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={kioskCode}
                  onChange={(e) => setKioskCode(e.target.value)}
                  placeholder="Ingresa USR-..., DNI o Apellido..."
                  className={`flex-1 px-4 py-3 rounded-xl border text-sm font-mono ${inputSurface}`}
                />
                <button
                  type="submit"
                  className="px-6 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  {kioskMode === 'in' ? 'Registrar Ingreso' : 'Registrar Salida'}
                </button>
              </form>

              {kioskBanner && (
                <div
                  className={`p-4 rounded-xl border space-y-1 text-xs ${
                    kioskBanner.ok
                      ? isDark
                        ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : isDark
                      ? 'bg-rose-500/10 border-rose-500/40 text-rose-200'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}
                >
                  <p className="text-base font-display font-bold">{kioskBanner.title}</p>
                  <p>{kioskBanner.detail}</p>
                  <p className="font-mono opacity-85">{kioskBanner.clearance}</p>
                </div>
              )}

              <div className="space-y-2 pt-2 border-t border-slate-200/80 dark:border-white/[0.08]">
                <p className={`text-xs ${mutedText}`}>Acceso táctil rápido (tocar para registrar en sesión activa):</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {sheetPlayers.slice(0, 6).map((pl) => {
                    const mark = activeSession ? monthMatrix[activeSession.id]?.[pl.id]?.mark || '' : '';
                    return (
                      <button
                        key={pl.id}
                        type="button"
                        onClick={(e) => handleKioskSubmit(e, pl.code)}
                        className={`p-3 rounded-xl border text-left text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                          isDark ? 'bg-[#0B0E14] border-white/[0.08] hover:border-rose-500/50' : 'bg-slate-50/90 border-slate-200/80 hover:border-rose-500/50'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="font-semibold truncate">{pl.fullName}</p>
                          <p className={`font-mono ${mutedText}`}>{pl.code} · {pl.category}</p>
                        </div>
                        <span className="font-mono font-bold text-rose-500">{mark || 'Pend.'}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Dynamic Session QR & Live Check-out List */}
            <div className={`lg:col-span-5 p-6 rounded-2xl border flex flex-col items-center justify-between text-center gap-4 ${cardSurface}`}>
              <div className="space-y-1">
                <p className="text-xs font-mono text-rose-500">CHECK-IN MÓVIL POR QR</p>
                <h3 className="text-base font-display font-bold">
                  {activeSession ? activeSession.fullDateLabel : 'Selecciona una sesión'}
                </h3>
                <p className={`text-xs ${mutedText}`}>
                  {system.selectedCategory} · Prof. {system.selectedProfessor}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-slate-200">
                <QRCodeSVG
                  value={
                    typeof window !== 'undefined'
                      ? `${window.location.origin}/?qr_asistencia=1&inst=${encodeURIComponent(activeInstitution.id)}&code=${encodeURIComponent(activeInstitution.code)}`
                      : `/?qr_asistencia=1&inst=${activeInstitution.id}&code=${activeInstitution.code}`
                  }
                  size={176}
                  bgColor="#ffffff"
                  fgColor="#0f172a"
                  level="M"
                />
              </div>

              <button
                type="button"
                onClick={() =>
                  window.dispatchEvent(
                    new CustomEvent('sportpro-open-qr-attendance', {
                      detail: {
                        institutionId: activeInstitution.id,
                        code: activeInstitution.code,
                      },
                    })
                  )
                }
                className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <QrCode className="w-4 h-4" />
                <span>Abrir Portal Check-in QR</span>
              </button>

              {activeSession && (
                <div className="w-full space-y-2 text-left text-xs">
                  <p className={`font-semibold ${mutedText}`}>En sede ahora (Check-out rápido):</p>
                  <div className="max-h-36 overflow-y-auto space-y-1.5">
                    {sheetPlayers
                      .filter((pl) => {
                        const c = monthMatrix[activeSession.id]?.[pl.id];
                        return (c?.mark === 'P' || c?.mark === 'T') && !c?.checkOutTime;
                      })
                      .slice(0, 5)
                      .map((pl) => (
                        <div
                          key={pl.id}
                          className={`px-3 py-2 rounded-xl border flex items-center justify-between ${
                            isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50/90 border-slate-200/80'
                          }`}
                        >
                          <span className="truncate font-medium">{pl.fullName}</span>
                          <button
                            type="button"
                            onClick={() => {
                              const now = nowTimeHHMM();
                              setCellMark(activeSession, pl, monthMatrix[activeSession.id]?.[pl.id]?.mark || 'P', {
                                checkOutTime: now,
                              });
                              showToast(`Salida registrada para ${pl.fullName} (${now}).`);
                            }}
                            className="text-rose-500 font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                          >
                            <LogOut className="w-3 h-3" />
                            <span>Salida</span>
                          </button>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CONFIGURACIÓN & VISTA PREVIA EN VIVO */}
      {activeTab === 'configuracion' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start no-print">
          {/* Configuration Form */}
          <div className={`xl:col-span-5 p-5 rounded-2xl border space-y-5 text-xs ${cardSurface}`}>
            <div>
              <h2 className="text-base font-display font-bold flex items-center gap-2">
                <Sliders className="w-4 h-4 text-rose-500" />
                <span>Panel de Configuración de Planilla</span>
              </h2>
              <p className={`mt-0.5 ${mutedText}`}>
                La vista previa de la derecha se actualiza automáticamente con cada cambio.
              </p>
            </div>

            {/* Period & Actors */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={`block mb-1 ${mutedText}`}>Mes</label>
                <select
                  value={system.selectedMonth}
                  onChange={(e) => setSystem((p) => ({ ...p, selectedMonth: Number(e.target.value) }))}
                  className={`w-full px-3 py-2 rounded-xl border ${inputSurface}`}
                >
                  {SPANISH_MONTHS.map((m, i) => (
                    <option key={m} value={i + 1}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Año</label>
                <input
                  type="number"
                  min={2020}
                  max={2040}
                  value={system.selectedYear}
                  onChange={(e) => setSystem((p) => ({ ...p, selectedYear: Number(e.target.value) || 2026 }))}
                  className={`w-full px-3 py-2 rounded-xl border font-mono ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Categoría</label>
                <select
                  value={system.selectedCategory}
                  onChange={(e) => setSystem((p) => ({ ...p, selectedCategory: e.target.value }))}
                  className={`w-full px-3 py-2 rounded-xl border ${inputSurface}`}
                >
                  {system.categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Profesor Responsable</label>
                <select
                  value={system.selectedProfessor}
                  onChange={(e) => setSystem((p) => ({ ...p, selectedProfessor: e.target.value }))}
                  className={`w-full px-3 py-2 rounded-xl border ${inputSurface}`}
                >
                  {system.professors.map((prof) => (
                    <option key={prof} value={prof}>
                      {prof}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Manual Professors & Teams Quick Add */}
            <div className="space-y-2.5 pt-2 border-t border-slate-200/80 dark:border-white/[0.08]">
              <p className="font-semibold">Agregar Profesor, Categoría o Equipo Manualmente</p>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={newProfessorInput}
                  onChange={(e) => setNewProfessorInput(e.target.value)}
                  placeholder="Agregar nombre de profesor..."
                  className={`flex-1 px-3 py-2 rounded-xl border ${inputSurface}`}
                />
                <button
                  type="button"
                  onClick={handleAddProfessor}
                  className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer transition-colors"
                >
                  + Profesor
                </button>
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={newCategoryInput}
                  onChange={(e) => setNewCategoryInput(e.target.value)}
                  placeholder="Agregar categoría..."
                  className={`flex-1 px-3 py-2 rounded-xl border ${inputSurface}`}
                />
                <button
                  type="button"
                  onClick={handleAddCategory}
                  className="px-3 py-2 rounded-xl border border-slate-200/90 dark:border-white/[0.10] font-semibold cursor-pointer"
                >
                  + Categoría
                </button>
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={newTeamInput}
                  onChange={(e) => setNewTeamInput(e.target.value)}
                  placeholder="Agregar equipo / actividad..."
                  className={`flex-1 px-3 py-2 rounded-xl border ${inputSurface}`}
                />
                <button
                  type="button"
                  onClick={handleAddTeam}
                  className="px-3 py-2 rounded-xl border border-slate-200/90 dark:border-white/[0.10] font-semibold cursor-pointer"
                >
                  + Equipo
                </button>
              </div>
            </div>

            {/* Print & Rules */}
            <div className="space-y-2.5 pt-2 border-t border-slate-200/80 dark:border-white/[0.08]">
              <p className="font-semibold">Formato de Impresión & Reglas</p>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={`block mb-1 ${mutedText}`}>Orientación A4</label>
                  <select
                    value={system.printOrientation}
                    onChange={(e) =>
                      setSystem((p) => ({
                        ...p,
                        printOrientation: e.target.value as 'landscape' | 'portrait',
                      }))
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${inputSurface}`}
                  >
                    <option value="landscape">Horizontal (A4)</option>
                    <option value="portrait">Vertical (A4)</option>
                  </select>
                </div>
                <div>
                  <label className={`block mb-1 ${mutedText}`}>Horario predeterminado</label>
                  <input
                    type="text"
                    value={system.defaultTimeSlot}
                    onChange={(e) => setSystem((p) => ({ ...p, defaultTimeSlot: e.target.value }))}
                    className={`w-full px-3 py-2 rounded-xl border font-mono ${inputSurface}`}
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={system.includeStatsColumns}
                  onChange={(e) => setSystem((p) => ({ ...p, includeStatsColumns: e.target.checked }))}
                  className="accent-rose-600"
                />
                <span>Incluir columnas de resumen (P, A, T, J, %) al imprimir</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={system.autoAbsentOnClose}
                  onChange={(e) => setSystem((p) => ({ ...p, autoAbsentOnClose: e.target.checked }))}
                  className="accent-rose-600"
                />
                <span>Marcar sin registro como Ausente (A) al cerrar acta de sesión</span>
              </label>
            </div>

            {/* Generated & Manual Dates Manager */}
            <div className="space-y-2.5 pt-2 border-t border-slate-200/80 dark:border-white/[0.08]">
              <div className="flex items-center justify-between">
                <p className="font-semibold">Fechas Programadas & Manuales ({sessions.length})</p>
                <button
                  type="button"
                  onClick={() => {
                    setEditingManualSession(null);
                    setManualDateModalOpen(true);
                  }}
                  className="text-rose-500 font-semibold cursor-pointer"
                >
                  + Agregar Fecha
                </button>
              </div>

              <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                {sessions.map((ses) => (
                  <div
                    key={ses.id}
                    className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                      isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50/90 border-slate-200/80'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-semibold truncate">
                        {ses.fullDateLabel}{' '}
                        <span className="font-mono text-rose-500">
                          {ses.isHoliday ? 'FERIADO' : ses.isManual ? 'MANUAL' : 'AUTO'}
                        </span>
                      </p>
                      <p className={`truncate ${mutedText}`}>
                        {ses.timeSlot} · {ses.activityType}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {ses.isManual && (
                        <button
                          type="button"
                          onClick={() => {
                            const found = activeMonthConfig.manualSessions.find((m) => m.id === ses.id);
                            if (found) {
                              setEditingManualSession(found);
                              setManualDateModalOpen(true);
                            }
                          }}
                          title="Editar fecha manual"
                          className="p-1.5 rounded-lg border border-slate-200/90 dark:border-white/[0.10] cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleToggleHolidaySession(ses)}
                        title="Alternar Feriado / Activo"
                        className="p-1.5 rounded-lg border border-slate-200/90 dark:border-white/[0.10] cursor-pointer"
                      >
                        <CheckSquare className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveSession(ses)}
                        title="Excluir o eliminar fecha"
                        className="p-1.5 rounded-lg border border-slate-200/90 dark:border-white/[0.10] text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {activeMonthConfig.excludedSessionKeys.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    updateActiveMonthConfig((cfg) => ({ ...cfg, excludedSessionKeys: [] }));
                    showToast('Fechas excluidas restauradas en este mes.');
                  }}
                  className="text-sky-500 font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Restaurar {activeMonthConfig.excludedSessionKeys.length} fecha(s) excluidas</span>
                </button>
              )}

              {hiddenPlayers.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSystem((p) => ({
                      ...p,
                      players: p.players.map((pl) => ({ ...pl, activeOnSheet: true })),
                    }));
                    showToast('Todos los jugadores fueron restaurados a la planilla.');
                  }}
                  className="block text-emerald-500 font-semibold cursor-pointer"
                >
                  + Restaurar {hiddenPlayers.length} jugador(es) quitados de la planilla
                </button>
              )}
            </div>
          </div>

          {/* Live Print Document Preview */}
          <div className="xl:col-span-7 space-y-3">
            <div className={`p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-2 text-xs ${cardSurface}`}>
              <span className="font-semibold flex items-center gap-2">
                <Eye className="w-4 h-4 text-rose-500" />
                <span>Vista Previa en Vivo del Documento Impreso</span>
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setPrintPreviewOpen(true)}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer transition-colors"
                >
                  Pantalla Completa & Imprimir
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-300 dark:border-white/[0.10] overflow-auto bg-slate-200 dark:bg-[#0B0E14] p-3">
              <AttendanceSheetDocument
                institutionName={activeInstitution.name}
                institutionInitials={activeInstitution.crestInitials}
                institutionPrimaryColor={activeInstitution.primaryColor}
                institutionLogoUrl={activeInstitution.logoUrl}
                month={system.selectedMonth}
                year={system.selectedYear}
                categoryLabel={system.selectedCategory}
                professorName={system.selectedProfessor}
                teamOrActivity={
                  system.selectedTeam !== 'Todos los Equipos' ? system.selectedTeam : undefined
                }
                includeStatsColumns={system.includeStatsColumns}
                players={sheetPlayers}
                sessions={sessions}
                monthMatrix={monthMatrix}
                referenceTodayISO={todayISO}
                compact
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: ESTADÍSTICAS & RIESGOS */}
      {activeTab === 'estadisticas' && (
        <div className="space-y-5 no-print">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties} className={`p-5 space-y-3 ${cardSurface}`}>
              <div>
                <h3 className="text-sm font-display font-bold flex items-center gap-2">
                  <Activity className="w-4 h-4 text-rose-500" />
                  <span>Asistencia por Jornada — {SPANISH_MONTHS[system.selectedMonth - 1]} {system.selectedYear}</span>
                </h3>
                <p className={`text-xs mt-0.5 ${mutedText}`}>
                  Solo incluye fechas con registros cargados; excluye feriados y fechas futuras.
                </p>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={sessionTrendChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e2e8f0'} opacity={0.45} />
                    <XAxis dataKey="fecha" stroke="#94a3b8" fontSize={11} />
                    <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={11} unit="%" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? '#121722' : '#ffffff',
                        borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0',
                        fontSize: '12px',
                        borderRadius: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="porcentaje"
                      name="% Asistencia"
                      stroke="#2E8B6D"
                      fill="#2E8B6D"
                      fillOpacity={0.2}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div style={{ '--neon-accent': '#C83246' } as React.CSSProperties} className={`p-5 space-y-3 ${cardSurface}`}>
              <div>
                <h3 className="text-sm font-display font-bold flex items-center gap-2">
                  <Users className="w-4 h-4 text-rose-500" />
                  <span>Presentismo Promedio por Categoría</span>
                </h3>
                <p className={`text-xs mt-0.5 ${mutedText}`}>Comparativa en tiempo real según planilla mensual</p>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e2e8f0'} opacity={0.45} />
                    <XAxis dataKey="categoria" stroke="#94a3b8" fontSize={11} />
                    <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={11} unit="%" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? '#121722' : '#ffffff',
                        borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0',
                        fontSize: '12px',
                        borderRadius: '12px',
                      }}
                    />
                    <Bar dataKey="asistencia" name="% Asistencia" fill="#C83246" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Individual Statistics Breakdown Table */}
          <div className={`overflow-hidden ${cardSurface}`}>
            <div className="p-4 border-b border-slate-200/80 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-display font-bold">Estadísticas Individuales de {SPANISH_MONTHS[system.selectedMonth - 1]} {system.selectedYear}</h3>
              <button
                type="button"
                onClick={() =>
                  exportAttendanceCSV({
                    institutionName: activeInstitution.name,
                    institutionInitials: activeInstitution.crestInitials,
                    institutionPrimaryColor: activeInstitution.primaryColor,
                    institutionLogoUrl: activeInstitution.logoUrl,
                    month: system.selectedMonth,
                    year: system.selectedYear,
                    categoryLabel: system.selectedCategory,
                    professorName: system.selectedProfessor,
                    orientation: system.printOrientation,
                    includeStatsColumns: true,
                    fileNameBase: defaultFileName,
                    players: sheetPlayers,
                    sessions,
                    monthMatrix,
                    referenceTodayISO: todayISO,
                  })
                }
                className="px-3 py-1.5 rounded-xl border border-slate-200/90 dark:border-white/[0.10] text-xs font-medium cursor-pointer"
              >
                Descargar CSV Estadístico
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className={isDark ? 'bg-[#0B0E14] text-slate-300' : 'bg-slate-100 text-slate-700'}>
                    <th className="py-2.5 px-3 text-center">N°</th>
                    <th className="py-2.5 px-3 text-left">Jugador</th>
                    <th className="py-2.5 px-3 text-left">Categoría</th>
                    <th className="py-2.5 px-3 text-center">Programados</th>
                    <th className="py-2.5 px-3 text-center">Presentes</th>
                    <th className="py-2.5 px-3 text-center">Ausentes</th>
                    <th className="py-2.5 px-3 text-center">Tardanzas</th>
                    <th className="py-2.5 px-3 text-center">Justificadas</th>
                    <th className="py-2.5 px-3 text-center">% Asistencia</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 dark:divide-white/[0.06]">
                  {monthlySummary.perPlayer.map(({ player, stats }, i) => (
                    <tr key={player.id}>
                      <td className="py-2 px-3 text-center font-mono tabular-nums">{i + 1}</td>
                      <td className="py-2 px-3 font-semibold uppercase">{player.fullName}</td>
                      <td className={`py-2 px-3 ${mutedText}`}>{player.category}</td>
                      <td className="py-2 px-3 text-center font-mono tabular-nums">{stats.scheduledSessions}</td>
                      <td className="py-2 px-3 text-center font-mono tabular-nums text-emerald-500 font-semibold">{stats.present}</td>
                      <td className="py-2 px-3 text-center font-mono tabular-nums text-rose-500 font-semibold">{stats.absent}</td>
                      <td className="py-2 px-3 text-center font-mono tabular-nums text-amber-500 font-semibold">{stats.late}</td>
                      <td className="py-2 px-3 text-center font-mono tabular-nums text-sky-500 font-semibold">{stats.justified}</td>
                      <td className="py-2 px-3 text-center font-mono tabular-nums font-bold">{stats.ratePct}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Risk Radar */}
          <div style={{ '--neon-accent': '#C96846' } as React.CSSProperties} className={`overflow-hidden ${cardSurface}`}>
            <div className="p-4 border-b border-slate-200/80 dark:border-white/[0.08] flex items-center justify-between">
              <h3 className="text-sm font-display font-bold flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-500" />
                <span>Radar de Ausencias & Seguimiento Preventivo</span>
              </h3>
              <span className="font-mono text-xs text-rose-500 font-semibold">
                {monthlySummary.riskPlayers.length} alertas
              </span>
            </div>
            {monthlySummary.riskPlayers.length === 0 ? (
              <div className={`p-6 text-center text-xs ${mutedText}`}>
                Sin casos críticos en la selección actual.
              </div>
            ) : (
              <div className="divide-y divide-slate-200/80 dark:divide-white/[0.06]">
                {monthlySummary.riskPlayers.map(({ player, stats }) => (
                  <div key={player.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-semibold uppercase">
                        {player.fullName} <span className="font-mono text-rose-500">{player.code}</span>
                      </p>
                      <p className={mutedText}>
                        {player.category} · Asistencia {stats.ratePct}% ({stats.absent} ausencias) · Apto: {player.medicalStatus} · Cuota: {player.feeStatus}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        addNotification({
                          title: `Alerta de Presentismo: ${player.fullName}`,
                          body: `Registra ${stats.absent} ausencias en ${SPANISH_MONTHS[system.selectedMonth - 1]} (${stats.ratePct}% asistencia).`,
                          level: stats.absent >= 3 ? 'critical' : 'warning',
                          category: 'Rendimiento & GPS',
                          moduleId: 'asistencia',
                          assignee: system.selectedProfessor,
                          source: 'Gestor de Asistencia 2.0',
                        });
                        showToast(`Alerta emitida por ${player.fullName}.`);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Emitir Alerta</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Stage8CapabilityWorkbench
            lockedCapabilityCodes={['AX-08-081', 'AX-08-082', 'AX-08-085']}
            showAuditMatrix={false}
            compactMode={true}
            title="Regla de Inactividad, Caída Progresiva de Asistencia y Primeros 30 Días"
            subtitle="Alertas determinísticas por días sin ingreso, variación de frecuencia semanal y acompañamiento inicial de nuevos socios."
          />
          <Stage13CapabilityWorkbench
            lockedCapabilityCodes={['AX-13-039', 'AX-13-063', 'AX-13-069']}
            showAuditMatrix={false}
            compactMode={true}
            title="Asistencia por Ensayo, Llamados a Escena y Seguridad Escénica"
            subtitle="Control de asistencia específica de ensayos, confirmaciones de citación y verificación de seguridad escénica."
          />
          <Stage15CapabilityWorkbench
            lockedCapabilityCodes={['AX-15-007']}
            showAuditMatrix={false}
            compactMode={true}
            title="Asistencia Mínima en Tatami para Graduación de Cinturón"
            subtitle="Cómputo de clases asistidas respecto del umbral mínimo requerido por grado marcial."
          />
          <Stage20CapabilityWorkbench
            defaultCategoryIds={['20.3']}
            lockedCapabilityCodes={[
              'AX-20-023', 'AX-20-024', 'AX-20-025', 'AX-20-026',
              'AX-20-027', 'AX-20-028', 'AX-20-029', 'AX-20-030',
            ]}
            showAuditMatrix={false}
            compactMode={true}
            title="Listas por Salida, Entrega/Retiro Seguro, Relevos y Cierre de Jornada de Colonia"
            subtitle="Control de asistencia en excursión, cambios de grupo, autorizados de retiro, punto de encuentro y conciliación final sin pendientes."
          />
        </div>
      )}

      {/* TAB 5: HISTORIAL & ACTAS */}
      {activeTab === 'historial' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch no-print">
          <div className={`lg:col-span-7 overflow-hidden ${cardSurface}`}>
            <div className="p-4 border-b border-slate-200/80 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-display font-bold flex items-center gap-2">
                <Clock className="w-4 h-4 text-rose-500" />
                <span>Historial de Modificaciones & Auditoría</span>
              </h3>
              <div className="relative w-56">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Filtrar jugador o responsable..."
                  className={`w-full pl-8 pr-3 py-1.5 rounded-xl border text-xs ${inputSurface}`}
                />
              </div>
            </div>
            <div className="divide-y divide-slate-200/80 dark:divide-white/[0.06] max-h-[500px] overflow-y-auto">
              {system.auditEntries
                .filter((a) => {
                  const q = historySearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    a.playerName.toLowerCase().includes(q) ||
                    a.actor.toLowerCase().includes(q) ||
                    a.detail.toLowerCase().includes(q)
                  );
                })
                .map((entry) => (
                  <div key={entry.id} className="p-3.5 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-semibold">
                        {entry.playerName}{' '}
                        <span className="font-mono text-rose-500">{entry.playerCode}</span>
                      </p>
                      <p className={mutedText}>
                        {entry.sessionLabel} · {entry.detail} · {entry.method} · Por {entry.actor}
                      </p>
                    </div>
                    <span className={`font-mono tabular-nums text-[11px] shrink-0 ${mutedText}`}>
                      {entry.timestamp}
                    </span>
                  </div>
                ))}
            </div>
          </div>

          <div className={`lg:col-span-5 overflow-hidden flex flex-col ${cardSurface}`}>
            <div className="p-4 border-b border-slate-200/80 dark:border-white/[0.08] flex items-center justify-between">
              <h3 className="text-sm font-display font-bold flex items-center gap-2">
                <CalendarCheck className="w-4 h-4 text-emerald-500" />
                <span>Actas Guardadas ({savedActs.length})</span>
              </h3>
              {activeSession && (
                <button
                  type="button"
                  onClick={() => void handleCloseAndArchiveSession(activeSession)}
                  className="text-xs font-semibold text-rose-500 cursor-pointer"
                >
                  + Guardar Acta Hoy
                </button>
              )}
            </div>

            {savedActs.length === 0 ? (
              <div className={`p-8 text-center text-xs my-auto ${mutedText}`}>
                Aún no hay actas cerradas. Puedes guardar un acta desde la barra de sesión en la Planilla Mensual.
              </div>
            ) : (
              <div className="divide-y divide-slate-200/80 dark:divide-white/[0.06] flex-1">
                {savedActs.map((act) => (
                  <div key={act.id} className="p-4 flex items-start justify-between gap-3 text-xs">
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-semibold">{act.title}</p>
                      <p className={mutedText}>{act.subtitle}</p>
                      <p className={`font-mono ${mutedText}`}>
                        {act.dateStr || act.createdAt.slice(0, 16).replace('T', ' ')} · {act.status}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {act.metricValue && (
                        <span className="font-mono font-bold text-rose-500 tabular-nums mr-1">
                          {act.metricValue}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          void updateModuleItemStatus(
                            act.id,
                            act.status === 'Completado' ? 'Validado Dirección' : 'Completado'
                          )
                        }
                        title="Validar acta"
                        className="p-1.5 rounded-lg border border-slate-200/90 dark:border-white/[0.10] text-emerald-500 cursor-pointer"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void softDeleteModuleItem(act.id)}
                        title="Enviar a papelera"
                        className="p-1.5 rounded-lg border border-slate-200/90 dark:border-white/[0.10] text-rose-500 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modals */}
      <AddManualDateModal
        open={manualDateModalOpen}
        isDark={isDark}
        defaultYear={system.selectedYear}
        defaultMonth={system.selectedMonth}
        editingSession={editingManualSession}
        onClose={() => {
          setManualDateModalOpen(false);
          setEditingManualSession(null);
        }}
        onSave={handleSaveManualDate}
      />

      <AddPlayerModal
        open={addPlayerModalOpen}
        isDark={isDark}
        categories={system.categories}
        teams={system.teams}
        defaultCategory={system.selectedCategory}
        onClose={() => setAddPlayerModalOpen(false)}
        onAdd={handleAddPlayer}
      />

      <AttendanceConfirmModal
        request={confirmModal}
        isDark={isDark}
        onClose={() => setConfirmModal(null)}
      />

      <PrintPreviewModal
        open={printPreviewOpen}
        isDark={isDark}
        institutionName={activeInstitution.name}
        institutionInitials={activeInstitution.crestInitials}
        institutionPrimaryColor={activeInstitution.primaryColor}
        institutionLogoUrl={activeInstitution.logoUrl}
        month={system.selectedMonth}
        year={system.selectedYear}
        categoryLabel={system.selectedCategory}
        professorName={system.selectedProfessor}
        teamOrActivity={
          system.selectedTeam !== 'Todos los Equipos' ? system.selectedTeam : undefined
        }
        orientation={system.printOrientation}
        onChangeOrientation={(o) => setSystem((p) => ({ ...p, printOrientation: o }))}
        includeStatsColumns={system.includeStatsColumns}
        onChangeIncludeStats={(v) => setSystem((p) => ({ ...p, includeStatsColumns: v }))}
        players={sheetPlayers}
        sessions={sessions}
        monthMatrix={monthMatrix}
        referenceTodayISO={todayISO}
        onClose={() => setPrintPreviewOpen(false)}
        onTriggerPrint={triggerCleanPrint}
        onQuickExportPDF={() =>
          void handleExecuteExport({
            format: 'pdf',
            fileNameBase: defaultFileName,
            category: system.selectedCategory,
            sessionIds: sessions.map((s) => s.id),
            orientation: system.printOrientation,
            includeStatsColumns: system.includeStatsColumns,
          })
        }
      />

      <ExportSheetModal
        open={exportModalOpen}
        isDark={isDark}
        initialFormat={exportModalFormat}
        defaultFileName={defaultFileName}
        categories={system.categories}
        selectedCategory={system.selectedCategory}
        sessions={sessions}
        orientation={system.printOrientation}
        includeStatsColumns={system.includeStatsColumns}
        busy={exportBusy}
        onClose={() => setExportModalOpen(false)}
        onExecuteExport={(opts) => void handleExecuteExport(opts)}
      />

      {/* Dedicated White A4 Print Portal (Hidden on Screen, Exclusively Visible During @media print) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div id="sportpro-attendance-print-root" className="hidden print:block">
            <style>{`@page { size: A4 ${system.printOrientation}; margin: 8mm; }`}</style>
            <AttendanceSheetDocument
              institutionName={activeInstitution.name}
              institutionInitials={activeInstitution.crestInitials}
              institutionPrimaryColor={activeInstitution.primaryColor}
              institutionLogoUrl={activeInstitution.logoUrl}
              month={system.selectedMonth}
              year={system.selectedYear}
              categoryLabel={system.selectedCategory}
              professorName={system.selectedProfessor}
              teamOrActivity={
                system.selectedTeam !== 'Todos los Equipos' ? system.selectedTeam : undefined
              }
              includeStatsColumns={system.includeStatsColumns}
              players={sheetPlayers}
              sessions={sessions}
              monthMatrix={monthMatrix}
              referenceTodayISO={todayISO}
            />
          </div>,
          document.body
        )}
    </div>
  );
};
