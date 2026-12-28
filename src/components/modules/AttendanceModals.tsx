import React, { useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  Download,
  FileSpreadsheet,
  FileText,
  Printer,
  UserPlus,
  X,
} from 'lucide-react';
import {
  AttendanceCellRecord,
  AttendancePlayer,
  ManualSessionInput,
  ResolvedSession,
  SPANISH_MONTHS,
} from '../../lib/attendanceCalendar';
import { AttendanceSheetDocument } from './AttendanceSheetDocument';
import { MediaAttachment } from '../../lib/mediaUtils';
import { MediaAttachmentUploader } from '../MediaAttachmentUploader';

interface AddManualDateModalProps {
  open: boolean;
  isDark: boolean;
  defaultYear: number;
  defaultMonth: number;
  editingSession?: ManualSessionInput | null;
  onClose: () => void;
  onSave: (input: ManualSessionInput & { mediaAttachments?: MediaAttachment[] }) => void;
}

export const AddManualDateModal: React.FC<AddManualDateModalProps> = ({
  open,
  isDark,
  defaultYear,
  defaultMonth,
  editingSession,
  onClose,
  onSave,
}) => {
  const [day, setDay] = useState<number>(() =>
    editingSession ? Number(editingSession.dateISO.split('-')[2]) : 14
  );
  const [month, setMonth] = useState<number>(() =>
    editingSession ? Number(editingSession.dateISO.split('-')[1]) : defaultMonth
  );
  const [year, setYear] = useState<number>(() =>
    editingSession ? Number(editingSession.dateISO.split('-')[0]) : defaultYear
  );
  const [timeSlot, setTimeSlot] = useState(editingSession?.timeSlot || '18:00 - 19:30');
  const [activityType, setActivityType] = useState(
    editingSession?.activityType || 'Entrenamiento Extraordinario'
  );
  const [notes, setNotes] = useState(editingSession?.notes || '');
  const [isHoliday, setIsHoliday] = useState(Boolean(editingSession?.isHoliday));
  const [allowOutOfMonth, setAllowOutOfMonth] = useState(
    Boolean(editingSession?.allowOutOfMonth)
  );
  const [sessionMedia, setSessionMedia] = useState<MediaAttachment[]>([]);

  React.useEffect(() => {
    if (!open) return;
    setSessionMedia([]);
    if (editingSession) {
      const [y, m, d] = editingSession.dateISO.split('-').map(Number);
      setYear(y || defaultYear);
      setMonth(m || defaultMonth);
      setDay(d || 1);
      setTimeSlot(editingSession.timeSlot || '18:00 - 19:30');
      setActivityType(editingSession.activityType || 'Entrenamiento Extraordinario');
      setNotes(editingSession.notes || '');
      setIsHoliday(Boolean(editingSession.isHoliday));
      setAllowOutOfMonth(Boolean(editingSession.allowOutOfMonth));
    } else {
      setYear(defaultYear);
      setMonth(defaultMonth);
      setDay(14);
      setTimeSlot('18:00 - 19:30');
      setActivityType('Entrenamiento Extraordinario');
      setNotes('');
      setIsHoliday(false);
      setAllowOutOfMonth(false);
    }
  }, [open, editingSession, defaultYear, defaultMonth]);

  if (!open) return null;

  const maxDayInMonth = new Date(year, month, 0).getDate();
  const safeDay = Math.min(Math.max(1, day), maxDayInMonth);
  const dateISO = `${year}-${String(month).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;

  const inputCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100 focus:border-rose-500 outline-none'
    : 'bg-slate-50/90 border-slate-200/90 text-slate-900 focus:border-rose-500 outline-none';

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 no-print">
      <div
        className={`w-full max-w-lg rounded-2xl border p-5 space-y-4 ${
          isDark ? 'bg-[#121722] border-white/[0.10] text-slate-100 shadow-[var(--sp-card-shadow)]' : 'bg-white border-slate-200/80 text-slate-900 shadow-[var(--sp-card-shadow)]'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/[0.08] pb-3">
          <h3 className="text-base font-display font-bold flex items-center gap-2">
            <CalendarPlus className="w-4 h-4 text-rose-500" />
            <span>{editingSession ? 'Editar Fecha Manual' : 'Agregar Fecha Manual a la Planilla'}</span>
          </h3>
          <button type="button" onClick={onClose} className="p-1 opacity-70 hover:opacity-100 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSave({
              id: editingSession?.id || `man_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
              dateISO,
              timeSlot: timeSlot.trim() || '18:00 - 19:30',
              activityType: isHoliday ? 'Feriado / Sin Entrenamiento' : activityType.trim() || 'Sesión Adicional',
              notes: notes.trim(),
              isHoliday,
              allowOutOfMonth: allowOutOfMonth || month !== defaultMonth || year !== defaultYear,
              mediaAttachments: sessionMedia,
            });
            setSessionMedia([]);
            onClose();
          }}
          className="space-y-3 text-xs"
        >
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-slate-400 mb-1">Día (1-{maxDayInMonth})</label>
              <input
                type="number"
                min={1}
                max={maxDayInMonth}
                value={safeDay}
                onChange={(e) => setDay(Number(e.target.value))}
                className={`w-full px-3 py-2 rounded-lg border font-mono ${inputCls}`}
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Mes</label>
              <select
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
              >
                {SPANISH_MONTHS.map((m, idx) => (
                  <option key={m} value={idx + 1}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Año</label>
              <input
                type="number"
                min={2020}
                max={2040}
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className={`w-full px-3 py-2 rounded-lg border font-mono ${inputCls}`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-slate-400 mb-1">Horario opcional</label>
              <input
                type="text"
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                placeholder="18:00 - 19:30"
                className={`w-full px-3 py-2 rounded-lg border font-mono ${inputCls}`}
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Tipo de actividad</label>
              <select
                value={activityType}
                onChange={(e) => setActivityType(e.target.value)}
                className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
              >
                <option value="Entrenamiento Extraordinario">Entrenamiento Extraordinario</option>
                <option value="Sesión Doble Turno">Sesión Doble Turno</option>
                <option value="Partido Amistoso / Práctica">Partido Amistoso / Práctica</option>
                <option value="Evaluación Física / GPS">Evaluación Física / GPS</option>
                <option value="Recuperación / Kinesiología">Recuperación / Kinesiología</option>
                <option value="Feriado / Sin Entrenamiento">Feriado / Sin Entrenamiento</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-400 mb-1">Observaciones</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ej: Cancha auxiliar, citación 15 min antes, llevar hidratación..."
              className={`w-full px-3 py-2 rounded-lg border resize-none ${inputCls}`}
            />
          </div>

          <div className="flex flex-wrap gap-4 pt-1">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isHoliday}
                onChange={(e) => setIsHoliday(e.target.checked)}
                className="accent-rose-500"
              />
              <span>Marcar como Feriado / Día sin entrenamiento</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={allowOutOfMonth || month !== defaultMonth || year !== defaultYear}
                onChange={(e) => setAllowOutOfMonth(e.target.checked)}
                className="accent-rose-500"
              />
              <span>Incluir aunque esté fuera del mes visible</span>
            </label>
          </div>

          <MediaAttachmentUploader
            compact
            isDark={isDark}
            label="Adjuntar Foto, Video o GIF de la sesión"
            attachments={sessionMedia}
            onChange={setSessionMedia}
          />

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200/80 dark:border-white/[0.08]">
            <button
              type="button"
              onClick={onClose}
              className={`px-4 py-2 rounded-lg border font-medium cursor-pointer ${
                isDark ? 'border-white/[0.10] hover:bg-white/5' : 'border-slate-200/90 hover:bg-slate-50'
              }`}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
            >
              {editingSession ? 'Guardar Cambios' : 'Agregar Fecha'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface AddPlayerModalProps {
  open: boolean;
  isDark: boolean;
  categories: string[];
  teams: string[];
  defaultCategory: string;
  onClose: () => void;
  onAdd: (player: {
    firstName: string;
    lastName: string;
    dni: string;
    code: string;
    category: string;
    team: string;
    position: string;
    mediaAttachments?: MediaAttachment[];
  }) => void;
}

export const AddPlayerModal: React.FC<AddPlayerModalProps> = ({
  open,
  isDark,
  categories,
  teams,
  defaultCategory,
  onClose,
  onAdd,
}) => {
  const [lastName, setLastName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [dni, setDni] = useState('');
  const [code, setCode] = useState(`USR-${Math.floor(1500 + Math.random() * 8400)}`);
  const [category, setCategory] = useState(
    defaultCategory === 'Todas las Categorías' ? categories[1] || 'Primera' : defaultCategory
  );
  const [team, setTeam] = useState(teams[0] || 'Plantel Principal');
  const [position, setPosition] = useState('Jugador / Socio');
  const [playerMedia, setPlayerMedia] = useState<MediaAttachment[]>([]);

  React.useEffect(() => {
    if (open) {
      setCode(`USR-${Math.floor(1500 + Math.random() * 8400)}`);
      setCategory(defaultCategory === 'Todas las Categorías' ? categories[1] || 'Primera' : defaultCategory);
      setPlayerMedia([]);
    }
  }, [open, defaultCategory, categories]);

  if (!open) return null;

  const inputCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100 focus:border-rose-500 outline-none'
    : 'bg-slate-50/90 border-slate-200/90 text-slate-900 focus:border-rose-500 outline-none';

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 no-print">
      <div
        className={`w-full max-w-md rounded-2xl border p-5 space-y-4 ${
          isDark ? 'bg-[#121722] border-white/[0.10] text-slate-100 shadow-[var(--sp-card-shadow)]' : 'bg-white border-slate-200/80 text-slate-900 shadow-[var(--sp-card-shadow)]'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/[0.08] pb-3">
          <h3 className="text-base font-display font-bold flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-rose-500" />
            <span>Agregar Jugador a la Planilla</span>
          </h3>
          <button type="button" onClick={onClose} className="p-1 opacity-70 hover:opacity-100 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!lastName.trim() || !firstName.trim()) return;
            onAdd({
              lastName: lastName.trim(),
              firstName: firstName.trim(),
              dni: dni.trim() || 'Sin DNI',
              code: code.trim() || `USR-${Math.floor(1500 + Math.random() * 8400)}`,
              category,
              team,
              position: position.trim() || 'Jugador',
              mediaAttachments: playerMedia,
            });
            setLastName('');
            setFirstName('');
            setDni('');
            setPlayerMedia([]);
            onClose();
          }}
          className="space-y-3 text-xs"
        >
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-slate-400 mb-1">Apellidos</label>
              <input
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Ej: ALONSO"
                className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Nombres</label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Ej: FELIPE"
                className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-slate-400 mb-1">Código Oficial</label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className={`w-full px-3 py-2 rounded-lg border font-mono ${inputCls}`}
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">DNI</label>
              <input
                type="text"
                value={dni}
                onChange={(e) => setDni(e.target.value)}
                placeholder="Opcional"
                className={`w-full px-3 py-2 rounded-lg border font-mono ${inputCls}`}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-slate-400 mb-1">Categoría</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
              >
                {categories
                  .filter((c) => c !== 'Todas las Categorías')
                  .map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Equipo / Grupo</label>
              <select
                value={team}
                onChange={(e) => setTeam(e.target.value)}
                className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
              >
                {teams
                  .filter((t) => t !== 'Todos los Equipos')
                  .map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-400 mb-1">Posición / Rol</label>
            <input
              type="text"
              value={position}
              onChange={(e) => setPosition(e.target.value)}
              className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
            />
          </div>

          <MediaAttachmentUploader
            compact
            isDark={isDark}
            label="Foto de perfil, video o GIF del jugador"
            attachments={playerMedia}
            onChange={setPlayerMedia}
          />

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200/80 dark:border-white/[0.08]">
            <button
              type="button"
              onClick={onClose}
              className={`px-4 py-2 rounded-lg border font-medium cursor-pointer ${
                isDark ? 'border-white/[0.10] hover:bg-white/5' : 'border-slate-200/90 hover:bg-slate-50'
              }`}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
            >
              Agregar Jugador
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface ConfirmDialogModalProps {
  request: {
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null;
  isDark: boolean;
  onClose: () => void;
}

export const AttendanceConfirmModal: React.FC<ConfirmDialogModalProps> = ({
  request,
  isDark,
  onClose,
}) => {
  if (!request) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 no-print">
      <div
        className={`w-full max-w-md rounded-2xl border p-5 space-y-4 shadow-[var(--sp-card-shadow)] ${
          isDark ? 'bg-[#121722] border-rose-500/40 text-slate-100' : 'bg-white border-rose-200 text-slate-900'
        }`}
      >
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-rose-500/15 text-rose-500 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-display font-bold">{request.title}</h3>
            <p className="text-xs text-slate-400 leading-relaxed">{request.description}</p>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200/80 dark:border-white/[0.08] text-xs">
          <button
            type="button"
            onClick={onClose}
            className={`px-4 py-2 rounded-lg border font-medium cursor-pointer ${
              isDark ? 'border-white/[0.10] hover:bg-white/5' : 'border-slate-200/90 hover:bg-slate-50'
            }`}
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => {
              request.onConfirm();
              onClose();
            }}
            className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
          >
            {request.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

interface PrintPreviewModalProps {
  open: boolean;
  isDark: boolean;
  institutionName: string;
  institutionInitials: string;
  institutionPrimaryColor: string;
  institutionLogoUrl?: string;
  month: number;
  year: number;
  categoryLabel: string;
  professorName: string;
  teamOrActivity?: string;
  orientation: 'landscape' | 'portrait';
  onChangeOrientation: (o: 'landscape' | 'portrait') => void;
  includeStatsColumns: boolean;
  onChangeIncludeStats: (v: boolean) => void;
  players: AttendancePlayer[];
  sessions: ResolvedSession[];
  monthMatrix: Record<string, Record<string, AttendanceCellRecord>>;
  referenceTodayISO: string;
  onClose: () => void;
  onTriggerPrint: () => void;
  onQuickExportPDF: () => void;
}

export const PrintPreviewModal: React.FC<PrintPreviewModalProps> = ({
  open,
  isDark,
  institutionName,
  institutionInitials,
  institutionPrimaryColor,
  institutionLogoUrl,
  month,
  year,
  categoryLabel,
  professorName,
  teamOrActivity,
  orientation,
  onChangeOrientation,
  includeStatsColumns,
  onChangeIncludeStats,
  players,
  sessions,
  monthMatrix,
  referenceTodayISO,
  onClose,
  onTriggerPrint,
  onQuickExportPDF,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex flex-col p-3 sm:p-6 no-print">
      <div
        className={`w-full max-w-7xl mx-auto rounded-t-2xl border-x border-t p-4 flex flex-wrap items-center justify-between gap-3 ${
          isDark ? 'bg-[#121722] border-white/[0.10] text-slate-100 shadow-[var(--sp-card-shadow)]' : 'bg-white border-slate-200/80 text-slate-900 shadow-[var(--sp-card-shadow)]'
        }`}
      >
        <div>
          <h3 className="text-base font-display font-bold flex items-center gap-2">
            <Printer className="w-4 h-4 text-rose-500" />
            <span>Vista Previa de Impresión — Formato A4 {orientation === 'landscape' ? 'Horizontal' : 'Vertical'}</span>
          </h3>
          <p className="text-xs text-slate-400">
            Se ocultan menús y paneles oscuros. El encabezado de tabla se repite automáticamente si hay varias páginas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={orientation}
            onChange={(e) => onChangeOrientation(e.target.value as 'landscape' | 'portrait')}
            className={`px-3 py-2 rounded-lg border ${
              isDark ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100' : 'bg-slate-50/90 border-slate-200/90 text-slate-900'
            }`}
          >
            <option value="landscape">A4 Horizontal (Predeterminado)</option>
            <option value="portrait">A4 Vertical</option>
          </select>

          <label className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-200 dark:border-white/15 cursor-pointer">
            <input
              type="checkbox"
              checked={includeStatsColumns}
              onChange={(e) => onChangeIncludeStats(e.target.checked)}
              className="accent-rose-500"
            />
            <span>Columnas P/A/T/J/%</span>
          </label>

          <button
            type="button"
            onClick={onQuickExportPDF}
            className={`px-3.5 py-2 rounded-lg border font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              isDark ? 'border-white/[0.10] hover:bg-white/5' : 'border-slate-200/90 hover:bg-slate-50'
            }`}
          >
            <Download className="w-3.5 h-3.5 text-rose-500" />
            <span>Descargar PDF</span>
          </button>

          <button
            type="button"
            onClick={onTriggerPrint}
            className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Imprimir Ahora</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className={`p-2 rounded-lg border cursor-pointer ${
              isDark ? 'border-white/[0.10] hover:bg-white/5' : 'border-slate-200/90 hover:bg-slate-50'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        className={`w-full max-w-7xl mx-auto flex-1 overflow-auto rounded-b-2xl border p-4 sm:p-8 ${
          isDark ? 'bg-[#0B0E14] border-white/[0.10]' : 'bg-slate-200 border-slate-300'
        }`}
      >
        <div
          className={`mx-auto shadow-xl bg-white ${
            orientation === 'landscape' ? 'max-w-[1120px]' : 'max-w-[794px]'
          }`}
        >
          <AttendanceSheetDocument
            institutionName={institutionName}
            institutionInitials={institutionInitials}
            institutionPrimaryColor={institutionPrimaryColor}
            institutionLogoUrl={institutionLogoUrl}
            month={month}
            year={year}
            categoryLabel={categoryLabel}
            professorName={professorName}
            teamOrActivity={teamOrActivity}
            includeStatsColumns={includeStatsColumns}
            players={players}
            sessions={sessions}
            monthMatrix={monthMatrix}
            referenceTodayISO={referenceTodayISO}
          />
        </div>
      </div>
    </div>
  );
};

interface ExportModalProps {
  open: boolean;
  isDark: boolean;
  initialFormat: 'pdf' | 'docx' | 'xlsx';
  defaultFileName: string;
  categories: string[];
  selectedCategory: string;
  sessions: ResolvedSession[];
  orientation: 'landscape' | 'portrait';
  includeStatsColumns: boolean;
  busy: boolean;
  onClose: () => void;
  onExecuteExport: (opts: {
    format: 'pdf' | 'docx' | 'xlsx';
    fileNameBase: string;
    category: string;
    sessionIds: string[];
    orientation: 'landscape' | 'portrait';
    includeStatsColumns: boolean;
  }) => void;
}

export const ExportSheetModal: React.FC<ExportModalProps> = ({
  open,
  isDark,
  initialFormat,
  defaultFileName,
  categories,
  selectedCategory,
  sessions,
  orientation: defaultOrientation,
  includeStatsColumns: defaultStatsCols,
  busy,
  onClose,
  onExecuteExport,
}) => {
  const [format, setFormat] = useState<'pdf' | 'docx' | 'xlsx'>(initialFormat);
  const [fileNameBase, setFileNameBase] = useState(defaultFileName);
  const [category, setCategory] = useState(selectedCategory);
  const [scope, setScope] = useState<'all' | 'subset'>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>(() => sessions.map((s) => s.id));
  const [orientation, setOrientation] = useState<'landscape' | 'portrait'>(defaultOrientation);
  const [includeStatsColumns, setIncludeStatsColumns] = useState(defaultStatsCols);

  React.useEffect(() => {
    if (!open) return;
    setFormat(initialFormat);
    setFileNameBase(defaultFileName);
    setCategory(selectedCategory);
    setSelectedIds(sessions.map((s) => s.id));
    setScope('all');
    setOrientation(defaultOrientation);
    setIncludeStatsColumns(defaultStatsCols);
  }, [open, initialFormat, defaultFileName, selectedCategory, sessions, defaultOrientation, defaultStatsCols]);

  if (!open) return null;

  const inputCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100 focus:border-rose-500 outline-none'
    : 'bg-slate-50/90 border-slate-200/90 text-slate-900 focus:border-rose-500 outline-none';

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 no-print">
      <div
        className={`w-full max-w-xl rounded-2xl border p-5 space-y-4 ${
          isDark ? 'bg-[#121722] border-white/[0.10] text-slate-100 shadow-[var(--sp-card-shadow)]' : 'bg-white border-slate-200/80 text-slate-900 shadow-[var(--sp-card-shadow)]'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/[0.08] pb-3">
          <h3 className="text-base font-display font-bold flex items-center gap-2">
            {format === 'pdf' ? (
              <Download className="w-4 h-4 text-rose-500" />
            ) : format === 'docx' ? (
              <FileText className="w-4 h-4 text-sky-500" />
            ) : (
              <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
            )}
            <span>Exportar Planilla Profesional ({format.toUpperCase()})</span>
          </h3>
          <button type="button" onClick={onClose} className="p-1 opacity-70 hover:opacity-100 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-3 gap-2">
            {(['pdf', 'docx', 'xlsx'] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setFormat(fmt)}
                className={`py-2 px-3 rounded-lg border font-semibold uppercase cursor-pointer ${
                  format === fmt
                    ? 'bg-rose-600 border-rose-600 text-white'
                    : isDark
                    ? 'border-white/[0.10] text-slate-300'
                    : 'border-slate-200/90 text-slate-700'
                }`}
              >
                {fmt === 'pdf' ? 'PDF (.pdf)' : fmt === 'docx' ? 'Word (.docx)' : 'Excel (.xlsx)'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 mb-1">Nombre del archivo</label>
              <input
                type="text"
                value={fileNameBase}
                onChange={(e) => setFileNameBase(e.target.value)}
                className={`w-full px-3 py-2 rounded-lg border font-mono ${inputCls}`}
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Categoría a exportar</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 mb-1">Orientación de página</label>
              <select
                value={orientation}
                onChange={(e) => setOrientation(e.target.value as 'landscape' | 'portrait')}
                className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
              >
                <option value="landscape">A4 Horizontal (Recomendado)</option>
                <option value="portrait">A4 Vertical</option>
              </select>
            </div>
            <div className="flex items-end pb-1.5">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeStatsColumns}
                  onChange={(e) => setIncludeStatsColumns(e.target.checked)}
                  className="accent-rose-500"
                />
                <span>Incluir columnas de totales (P, A, T, J, %)</span>
              </label>
            </div>
          </div>

          <div className="space-y-2 pt-1 border-t border-slate-200/80 dark:border-white/[0.08]">
            <div className="flex items-center justify-between">
              <span className="font-semibold">Fechas incluidas</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setScope('all');
                    setSelectedIds(sessions.map((s) => s.id));
                  }}
                  className={`px-2.5 py-1 rounded-lg font-medium cursor-pointer ${
                    scope === 'all' ? 'bg-rose-600 text-white' : 'text-slate-400'
                  }`}
                >
                  Planilla Completa ({sessions.length})
                </button>
                <button
                  type="button"
                  onClick={() => setScope('subset')}
                  className={`px-2.5 py-1 rounded-lg font-medium cursor-pointer ${
                    scope === 'subset' ? 'bg-rose-600 text-white' : 'text-slate-400'
                  }`}
                >
                  Elegir Sesiones
                </button>
              </div>
            </div>

            {scope === 'subset' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-40 overflow-y-auto p-2 rounded-lg border border-slate-200 dark:border-white/10">
                {sessions.map((ses) => {
                  const checked = selectedIds.includes(ses.id);
                  return (
                    <label
                      key={ses.id}
                      className="inline-flex items-center gap-1.5 px-2 py-1 rounded hover:bg-white/5 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setSelectedIds((prev) =>
                            e.target.checked ? [...prev, ses.id] : prev.filter((id) => id !== ses.id)
                          )
                        }
                        className="accent-rose-500"
                      />
                      <span className="font-mono">{ses.shortDay} {ses.ddmm}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200/80 dark:border-white/[0.08] text-xs">
          <button
            type="button"
            onClick={onClose}
            className={`px-4 py-2 rounded-lg border font-medium cursor-pointer ${
              isDark ? 'border-white/[0.10] hover:bg-white/5' : 'border-slate-200/90 hover:bg-slate-50'
            }`}
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={busy || (scope === 'subset' && selectedIds.length === 0)}
            onClick={() =>
              onExecuteExport({
                format,
                fileNameBase: fileNameBase.trim() || defaultFileName,
                category,
                sessionIds: scope === 'all' ? sessions.map((s) => s.id) : selectedIds,
                orientation,
                includeStatsColumns,
              })
            }
            className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-semibold cursor-pointer"
          >
            {busy ? 'Generando documento...' : `Descargar ${format.toUpperCase()}`}
          </button>
        </div>
      </div>
    </div>
  );
};
