import { setCloudLocalItem } from '../../lib/cloudLocalWrite';
import React, { useEffect, useMemo, useState } from 'react';
import {
  BatteryCharging,
  BedDouble,
  BookOpen,
  Bus,
  Check,
  CheckCircle2,
  ClipboardList,
  Download,
  Gamepad2,
  GraduationCap,
  Hotel,
  Leaf,
  Luggage,
  MessageCircle,
  Pencil,
  Plus,
  Radio,
  Recycle,
  Satellite,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sprout,
  Swords,
  Trash2,
  Trophy,
  Wrench,
  X,
} from 'lucide-react';
import { useSportPro } from '../../context/SportProContext';
import { useCentralPersonasRegistry } from '../../lib/personasFirestore';
import { useUnifiedCategoryRegistry } from '../../lib/unifiedCategorySync';
import { ClockTimeInput } from './shared/ClockTimeInput';

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(key: string, value: unknown): void {
  try {
    setCloudLocalItem(key, JSON.stringify(value));
  } catch {
    // Non-blocking storage limit
  }
}

function exportCsvFile(filename: string, rows: Array<Array<string | number>>) {
  const csv = rows
    .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function formatARS(amount: number): string {
  return `ARS$ ${Math.round(amount).toLocaleString('es-AR')}`;
}

function buildWaLink(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/* ============================================================================
   1. Escuelas Formativas & Niveles (Weekly Timetable Matrix & Vacancy Board)
   ============================================================================ */
type AcademyLevel = 'Iniciación' | 'Desarrollo' | 'Avanzado' | 'Pre-Competitivo';

interface AcademyGroupRecord {
  id: string;
  groupName: string;
  category: string;
  level: AcademyLevel;
  coachName: string;
  scheduleDays: string;
  startTime: string;
  enrolled: number;
  capacity: number;
}

export const AcademiaEscuelasView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { activeInstitution, theme, addNotification } = useSportPro();
  const isDark = theme === 'dark';
  const { categories } = useUnifiedCategoryRegistry(activeInstitution.id);
  const storageKey = `sp_academia_escuelas_v1_${scopeKey}`;
  const defaultCat = categories[0]?.name || 'Infantil / Sub-12';

  const [groups, setGroups] = useState<AcademyGroupRecord[]>(() =>
    readLocal<AcademyGroupRecord[]>(storageKey, [])
  );

  useEffect(() => {
    writeLocal(storageKey, groups);
  }, [storageKey, groups]);

  const [levelFilter, setLevelFilter] = useState<'Todos' | AcademyLevel>('Todos');
  const [search, setSearch] = useState('');
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [groupName, setGroupName] = useState('');
  const [category, setCategory] = useState(defaultCat);
  const [level, setLevel] = useState<AcademyLevel>('Iniciación');
  const [coachName, setCoachName] = useState('');
  const [scheduleDays, setScheduleDays] = useState('Mar & Jue');
  const [startTime, setStartTime] = useState('17:30');
  const [enrolled, setEnrolled] = useState(14);
  const [capacity, setCapacity] = useState(20);

  const cardCls = isDark
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900 shadow-sm';
  const inputCls = isDark
    ? 'w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 outline-none focus:border-indigo-500'
    : 'w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return groups.filter((g) => {
      if (levelFilter !== 'Todos' && g.level !== levelFilter) return false;
      if (!q) return true;
      return (
        g.groupName.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.coachName.toLowerCase().includes(q)
      );
    });
  }, [groups, levelFilter, search]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) return;
    const item: AcademyGroupRecord = {
      id: editingId || `aca_${Date.now()}`,
      groupName: groupName.trim(),
      category: category.trim() || 'General',
      level,
      coachName: coachName.trim() || 'Docente asignado',
      scheduleDays: scheduleDays.trim() || 'A confirmar',
      startTime,
      enrolled: Math.max(0, Number(enrolled)),
      capacity: Math.max(1, Number(capacity)),
    };
    if (editingId) {
      setGroups((prev) => prev.map((g) => (g.id === editingId ? item : g)));
      addNotification({ title: 'Comisión actualizada', body: `${item.groupName} · ${item.level}`, level: 'info', moduleId: 'academia_escuelas_formativas' });
    } else {
      setGroups((prev) => [item, ...prev]);
      addNotification({ title: 'Comisión agregada', body: `${item.groupName} · ${item.category}`, level: 'info', moduleId: 'academia_escuelas_formativas' });
    }
    setEditingId(null);
    setGroupName('');
    setCoachName('');
    setComposerOpen(false);
  };

  const levelStages: AcademyLevel[] = ['Iniciación', 'Desarrollo', 'Avanzado', 'Pre-Competitivo'];

  return (
    <div className="space-y-5">
      {/* Compact Academic Header + Level Filter Ribbon */}
      <div className={`rounded-2xl border p-5 space-y-4 ${cardCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-500">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold">Grilla Semanal de Escuelas Formativas</h2>
              <p className={`text-xs ${mutedCls}`}>
                {activeInstitution.name} · {groups.reduce((s, g) => s + g.enrolled, 0)}/{groups.reduce((s, g) => s + g.capacity, 0)} alumnos activos en {groups.length} comisiones
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                exportCsvFile('escuelas_formativas.csv', [
                  ['Comisión', 'Categoría', 'Nivel', 'Docente', 'Días', 'Hora', 'Inscriptos', 'Cupo'],
                  ...groups.map((g) => [g.groupName, g.category, g.level, g.coachName, g.scheduleDays, g.startTime, g.enrolled, g.capacity]),
                ])
              }
              className={`px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 ${
                isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-50'
              }`}
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setComposerOpen((o) => !o);
              }}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              {composerOpen ? 'Ocultar Alta' : '+ Nueva Comisión'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(['Todos', ...levelStages] as const).map((lv) => (
              <button
                key={lv}
                type="button"
                onClick={() => setLevelFilter(lv)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  levelFilter === lv
                    ? 'bg-indigo-600 text-white'
                    : isDark
                    ? 'border border-slate-700 text-slate-400'
                    : 'border border-slate-300 text-slate-600'
                }`}
              >
                {lv}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar profe o turno..."
              className={`w-full rounded-xl border pl-8 pr-3 py-1.5 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
            />
          </div>
        </div>
      </div>

      {composerOpen && (
        <form onSubmit={handleSave} className={`rounded-2xl border p-4 grid grid-cols-1 md:grid-cols-6 gap-3 items-end ${cardCls}`}>
          <div className="md:col-span-2">
            <label className={`text-[11px] block mb-1 ${mutedCls}`}>Comisión / Grupo</label>
            <input required value={groupName} onChange={(e) => setGroupName(e.target.value)} placeholder="Ej: Semillero Mixto A" className={inputCls} />
          </div>
          <div>
            <label className={`text-[11px] block mb-1 ${mutedCls}`}>Categoría</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls}>
              <option value="Infantil / Sub-12">Infantil / Sub-12</option>
              {categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className={`text-[11px] block mb-1 ${mutedCls}`}>Nivel & Hora</label>
            <div className="flex gap-1.5">
              <select value={level} onChange={(e) => setLevel(e.target.value as AcademyLevel)} className={inputCls}>
                {levelStages.map((lv) => <option key={lv} value={lv}>{lv}</option>)}
              </select>
              <ClockTimeInput value={startTime} onChange={setStartTime} isDark={isDark} inputClassName="w-24 shrink-0" />
            </div>
          </div>
          <div>
            <label className={`text-[11px] block mb-1 ${mutedCls}`}>Docente & Días</label>
            <div className="flex gap-1.5">
              <input value={coachName} onChange={(e) => setCoachName(e.target.value)} placeholder="Profe..." className={inputCls} />
              <input value={scheduleDays} onChange={(e) => setScheduleDays(e.target.value)} placeholder="Mar & Jue" className={inputCls} />
            </div>
          </div>
          <div className="flex gap-1.5 items-center">
            <input type="number" min={0} value={enrolled} onChange={(e) => setEnrolled(Number(e.target.value))} title="Inscriptos" className={`${inputCls} tabular-nums`} />
            <input type="number" min={1} value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} title="Cupo" className={`${inputCls} tabular-nums`} />
            <button type="submit" className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer shrink-0">
              {editingId ? 'OK' : 'Crear'}
            </button>
          </div>
        </form>
      )}

      {/* Timetable Cards Grouped by Level Progression Columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((g) => {
          const pct = Math.min(100, Math.round((g.enrolled / Math.max(1, g.capacity)) * 100));
          const full = g.enrolled >= g.capacity;
          return (
            <div key={g.id} className={`rounded-2xl border p-4 flex flex-col justify-between space-y-3 ${cardCls}`}>
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-indigo-500">{g.scheduleDays} · {g.startTime} hs</span>
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${full ? 'bg-amber-500/15 text-amber-500' : 'bg-emerald-500/15 text-emerald-500'}`}>
                    {full ? 'Cupo Completo' : `${g.capacity - g.enrolled} vacantes`}
                  </span>
                </div>
                <h3 className="font-display text-base font-bold">{g.groupName}</h3>
                <p className={`text-xs ${mutedCls}`}>{g.level} · {g.category} · {g.coachName}</p>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-500/15">
                <div className="flex justify-between text-xs font-mono tabular-nums">
                  <span>Ocupación</span>
                  <strong>{g.enrolled}/{g.capacity} ({pct}%)</strong>
                </div>
                <div className={`h-2 rounded-full overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}>
                  <div className={`h-full ${full ? 'bg-amber-500' : 'bg-indigo-500'}`} style={{ width: `${pct}%` }} />
                </div>
                <div className="flex items-center justify-between pt-1">
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => setGroups((p) => p.map((x) => (x.id === g.id ? { ...x, enrolled: Math.max(0, x.enrolled - 1) } : x)))}
                      className={`px-2 py-1 rounded border text-xs font-bold cursor-pointer ${isDark ? 'border-slate-700' : 'border-slate-300'}`}
                    >
                      -1
                    </button>
                    <button
                      type="button"
                      onClick={() => setGroups((p) => p.map((x) => (x.id === g.id ? { ...x, enrolled: Math.min(x.capacity, x.enrolled + 1) } : x)))}
                      className="px-2 py-1 rounded bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                    >
                      +1 Alumno
                    </button>
                  </div>
                  <div className="flex gap-1">
                    <a
                      href={buildWaLink(`🏫 ${activeInstitution.name} · Comisión "${g.groupName}" (${g.level}): ${g.scheduleDays} ${g.startTime}hs con ${g.coachName}.`)}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 rounded border border-emerald-500/30 text-emerald-500"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(g.id);
                        setGroupName(g.groupName);
                        setCategory(g.category);
                        setLevel(g.level);
                        setCoachName(g.coachName);
                        setScheduleDays(g.scheduleDays);
                        setStartTime(g.startTime);
                        setEnrolled(g.enrolled);
                        setCapacity(g.capacity);
                        setComposerOpen(true);
                      }}
                      className="p-1.5 rounded border border-sky-500/30 text-sky-500 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setGroups((p) => p.filter((x) => x.id !== g.id))}
                      className="p-1.5 rounded border border-rose-500/30 text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ============================================================================
   2. Boletines de Progreso & Seguimiento Escolar (Master-Detail Transcript Studio)
   ============================================================================ */
interface StudentReportRecord {
  id: string;
  studentName: string;
  category: string;
  term: string;
  techScore: number;
  valuesScore: number;
  schoolStatus: 'Al día' | 'Acompañar estudio' | 'Sobresaliente';
  teacherNote: string;
}

export const AcademiaBoletinesView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { activeInstitution, user, effectiveRole, moduleItems, theme, addNotification } = useSportPro();
  const isDark = theme === 'dark';
  const { persons } = useCentralPersonasRegistry(activeInstitution.id, user, effectiveRole, moduleItems);
  const { categories } = useUnifiedCategoryRegistry(activeInstitution.id);
  const storageKey = `sp_academia_boletines_v1_${scopeKey}`;
  const defaultCat = categories[0]?.name || 'Sub-14';

  const [reports, setReports] = useState<StudentReportRecord[]>(() =>
    readLocal<StudentReportRecord[]>(storageKey, [])
  );

  useEffect(() => {
    writeLocal(storageKey, reports);
  }, [storageKey, reports]);

  const [selectedId, setSelectedId] = useState<string>(() => reports[0]?.id || '');
  const [addingNew, setAddingNew] = useState(false);
  const [studentName, setStudentName] = useState(persons[0]?.fullName || '');
  const [category, setCategory] = useState(defaultCat);
  const [term, setTerm] = useState('2° Cuatrimestre 2026');
  const [techScore, setTechScore] = useState(8);
  const [valuesScore, setValuesScore] = useState(9);
  const [schoolStatus, setSchoolStatus] = useState<StudentReportRecord['schoolStatus']>('Al día');
  const [teacherNote, setTeacherNote] = useState('');

  const selected = reports.find((r) => r.id === selectedId) ?? reports[0] ?? null;

  const cardCls = isDark
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900 shadow-sm';
  const inputCls = isDark
    ? 'w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 outline-none focus:border-emerald-500'
    : 'w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-emerald-500';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim()) return;
    const item: StudentReportRecord = {
      id: `bol_${Date.now()}`,
      studentName: studentName.trim(),
      category: category.trim() || 'General',
      term: term.trim() || 'Período actual',
      techScore: Math.min(10, Math.max(1, Number(techScore))),
      valuesScore: Math.min(10, Math.max(1, Number(valuesScore))),
      schoolStatus,
      teacherNote: teacherNote.trim(),
    };
    setReports((p) => [item, ...p]);
    setSelectedId(item.id);
    setAddingNew(false);
    setTeacherNote('');
    addNotification({ title: 'Boletín emitido', body: `${item.studentName} · ${item.schoolStatus}`, level: 'info', moduleId: 'academia_boletines_progreso' });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left 4 cols: Student Transcript Roster */}
      <div className={`lg:col-span-4 rounded-2xl border p-4 space-y-3 ${cardCls}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-emerald-500" />
            <h2 className="font-display text-sm font-bold">Legajos de Boletines</h2>
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() =>
                exportCsvFile('boletines_academia.csv', [
                  ['Alumno', 'Categoría', 'Período', 'Técnica', 'Valores', 'Escolaridad', 'Observación'],
                  ...reports.map((r) => [r.studentName, r.category, r.term, r.techScore, r.valuesScore, r.schoolStatus, r.teacherNote]),
                ])
              }
              className={`p-1.5 rounded-lg border cursor-pointer ${isDark ? 'border-slate-700' : 'border-slate-300'}`}
              title="CSV"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setAddingNew((s) => !s)}
              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
            >
              + Nuevo
            </button>
          </div>
        </div>

        <div className="space-y-2">
          {reports.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                setAddingNew(false);
                setSelectedId(r.id);
              }}
              className={`w-full text-left rounded-xl border p-3 cursor-pointer transition ${
                !addingNew && selected?.id === r.id
                  ? 'border-emerald-500 bg-emerald-500/10'
                  : isDark
                  ? 'border-slate-800 hover:bg-slate-800/40'
                  : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="font-bold text-xs">{r.studentName}</p>
                <span className="font-mono text-xs font-bold text-emerald-500 tabular-nums">
                  {((r.techScore + r.valuesScore) / 2).toFixed(1)}/10
                </span>
              </div>
              <p className={`text-[11px] mt-0.5 ${mutedCls}`}>
                {r.category} · {r.schoolStatus}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Right 8 cols: Interactive Report Card / Transcript Sheet */}
      <div className={`lg:col-span-8 rounded-2xl border p-6 space-y-5 ${cardCls}`}>
        {addingNew ? (
          <form onSubmit={handleCreate} className="space-y-4">
            <h3 className="font-display text-base font-bold">Emitir Nuevo Boletín Formativo</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={`text-[11px] block mb-1 ${mutedCls}`}>Deportista</label>
                <input required value={studentName} onChange={(e) => setStudentName(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={`text-[11px] block mb-1 ${mutedCls}`}>Categoría & Período</label>
                <div className="flex gap-1.5">
                  <input value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls} />
                  <input value={term} onChange={(e) => setTerm(e.target.value)} className={inputCls} />
                </div>
              </div>
              <div>
                <label className={`text-[11px] block mb-1 ${mutedCls}`}>Técnica ({techScore}/10)</label>
                <input type="range" min={1} max={10} value={techScore} onChange={(e) => setTechScore(Number(e.target.value))} className="w-full accent-emerald-500 cursor-pointer" />
              </div>
              <div>
                <label className={`text-[11px] block mb-1 ${mutedCls}`}>Valores ({valuesScore}/10)</label>
                <input type="range" min={1} max={10} value={valuesScore} onChange={(e) => setValuesScore(Number(e.target.value))} className="w-full accent-sky-500 cursor-pointer" />
              </div>
            </div>
            <div>
              <label className={`text-[11px] block mb-1 ${mutedCls}`}>Escolaridad</label>
              <select value={schoolStatus} onChange={(e) => setSchoolStatus(e.target.value as StudentReportRecord['schoolStatus'])} className={inputCls}>
                <option value="Sobresaliente">Sobresaliente</option>
                <option value="Al día">Al día</option>
                <option value="Acompañar estudio">Acompañar estudio</option>
              </select>
            </div>
            <textarea rows={2} value={teacherNote} onChange={(e) => setTeacherNote(e.target.value)} placeholder="Devolución pedagógica para la familia..." className={inputCls} />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setAddingNew(false)} className={`px-3.5 py-2 rounded-xl border text-xs cursor-pointer ${isDark ? 'border-slate-700' : 'border-slate-300'}`}>Cancelar</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer">Guardar Boletín</button>
            </div>
          </form>
        ) : selected ? (
          <>
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-500/15 pb-4">
              <div>
                <span className="text-[11px] font-mono font-bold uppercase text-emerald-500">Boletín Oficial · {selected.term}</span>
                <h3 className="font-display text-xl font-bold mt-0.5">{selected.studentName}</h3>
                <p className={`text-xs ${mutedCls}`}>{selected.category} · {activeInstitution.name}</p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={buildWaLink(`📘 Boletín ${activeInstitution.name} — ${selected.studentName} (${selected.term}): Técnica ${selected.techScore}/10 · Valores ${selected.valuesScore}/10 · Escolaridad: ${selected.schoolStatus}. "${selected.teacherNote}"`)}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> Enviar a Familia
                </a>
                <button
                  type="button"
                  onClick={() => {
                    const remaining = reports.filter((x) => x.id !== selected.id);
                    setReports(remaining);
                    setSelectedId(remaining[0]?.id || '');
                  }}
                  className="p-2 rounded-xl border border-rose-500/30 text-rose-500 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className={mutedCls}>Desempeño Técnico / Táctico</span>
                  <strong className="font-mono text-emerald-500 tabular-nums">{selected.techScore}/10</strong>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={selected.techScore}
                  onChange={(e) => setReports((p) => p.map((x) => (x.id === selected.id ? { ...x, techScore: Number(e.target.value) } : x)))}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className={mutedCls}>Valores, Respeto & Compañerismo</span>
                  <strong className="font-mono text-sky-500 tabular-nums">{selected.valuesScore}/10</strong>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={selected.valuesScore}
                  onChange={(e) => setReports((p) => p.map((x) => (x.id === selected.id ? { ...x, valuesScore: Number(e.target.value) } : x)))}
                  className="w-full accent-sky-500 cursor-pointer"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className={`text-xs ${mutedCls}`}>Seguimiento Escolar:</span>
              {(['Sobresaliente', 'Al día', 'Acompañar estudio'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setReports((p) => p.map((x) => (x.id === selected.id ? { ...x, schoolStatus: st } : x)))}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    selected.schoolStatus === st ? 'bg-emerald-600 text-white' : isDark ? 'border border-slate-700 text-slate-400' : 'border border-slate-300 text-slate-600'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div>
              <label className={`text-[11px] font-semibold block mb-1 ${mutedCls}`}>Devolución Pedagógica Editable</label>
              <textarea
                rows={3}
                value={selected.teacherNote}
                onChange={(e) => setReports((p) => p.map((x) => (x.id === selected.id ? { ...x, teacherNote: e.target.value } : x)))}
                className={inputCls}
              />
            </div>
          </>
        ) : (
          <p className={`text-xs ${mutedCls}`}>Creá el primer boletín para visualizar el legajo.</p>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
   3. Flota, Micros & Traslados (Dispatch Bay Dock + VTV Semaphore)
   ============================================================================ */
interface FleetTripRecord {
  id: string;
  unitName: string;
  plate: string;
  driverName: string;
  category: string;
  destination: string;
  departureTime: string;
  vtvValidUntil: string;
  costARS: number;
  status: 'En regla' | 'VTV próxima' | 'En ruta';
}

export const LogisticaFlotaView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { activeInstitution, theme, addNotification } = useSportPro();
  const isDark = theme === 'dark';
  const { categories } = useUnifiedCategoryRegistry(activeInstitution.id);
  const storageKey = `sp_logistica_flota_v1_${scopeKey}`;
  const defaultCat = categories[0]?.name || 'Sub-17';

  const [trips, setTrips] = useState<FleetTripRecord[]>(() =>
    readLocal<FleetTripRecord[]>(storageKey, [])
  );

  useEffect(() => {
    writeLocal(storageKey, trips);
  }, [storageKey, trips]);

  const [showAdd, setShowAdd] = useState(false);
  const [unitName, setUnitName] = useState('');
  const [plate, setPlate] = useState('');
  const [driverName, setDriverName] = useState('');
  const [category, setCategory] = useState(defaultCat);
  const [destination, setDestination] = useState('');
  const [departureTime, setDepartureTime] = useState('08:00');
  const [costARS, setCostARS] = useState(120000);

  const cardCls = isDark
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900 shadow-sm';
  const inputCls = isDark
    ? 'w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 outline-none focus:border-amber-500'
    : 'w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-amber-500';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!unitName.trim()) return;
    const item: FleetTripRecord = {
      id: `flt_${Date.now()}`,
      unitName: unitName.trim(),
      plate: plate.trim().toUpperCase() || 'SIN PATENTE',
      driverName: driverName.trim() || 'Chofer asignado',
      category,
      destination: destination.trim() || 'A confirmar',
      departureTime,
      vtvValidUntil: '2026-12-30',
      costARS: Math.max(0, Number(costARS)),
      status: 'En regla',
    };
    setTrips((p) => [item, ...p]);
    addNotification({ title: 'Traslado despachado', body: `${item.unitName} · ${item.destination}`, level: 'info', moduleId: 'logistica_flota_traslados' });
    setUnitName('');
    setPlate('');
    setDestination('');
    setShowAdd(false);
  };

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500">
            <Bus className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold">Dársena de Despacho, Flota & VTV</h2>
            <p className={`text-xs ${mutedCls}`}>
              Presupuesto total fletes: <strong className="font-mono text-amber-500 tabular-nums">{formatARS(trips.reduce((s, t) => s + t.costARS, 0))}</strong> · {trips.filter((t) => t.status === 'En ruta').length} en viaje
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() =>
              exportCsvFile('flota_traslados.csv', [
                ['Unidad', 'Dominio', 'Chofer', 'Delegación', 'Destino', 'Salida', 'VTV', 'Costo ARS', 'Estado'],
                ...trips.map((t) => [t.unitName, t.plate, t.driverName, t.category, t.destination, t.departureTime, t.vtvValidUntil, t.costARS, t.status]),
              ])
            }
            className={`px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 ${isDark ? 'border-slate-700' : 'border-slate-300'}`}
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button type="button" onClick={() => setShowAdd((s) => !s)} className="px-3.5 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold cursor-pointer">
            {showAdd ? 'Cerrar' : '+ Despachar Unidad'}
          </button>
        </div>
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className={`rounded-2xl border p-4 grid grid-cols-1 md:grid-cols-6 gap-2.5 items-end ${cardCls}`}>
          <div className="md:col-span-2">
            <label className={`text-[11px] block mb-1 ${mutedCls}`}>Unidad / Capacidad</label>
            <input required value={unitName} onChange={(e) => setUnitName(e.target.value)} placeholder="Ej: Micro 45 Asientos" className={inputCls} />
          </div>
          <div>
            <label className={`text-[11px] block mb-1 ${mutedCls}`}>Patente & Chofer</label>
            <div className="flex gap-1.5">
              <input value={plate} onChange={(e) => setPlate(e.target.value)} placeholder="AG-112-AB" className={`${inputCls} font-mono uppercase`} />
              <input value={driverName} onChange={(e) => setDriverName(e.target.value)} placeholder="Chofer" className={inputCls} />
            </div>
          </div>
          <div>
            <label className={`text-[11px] block mb-1 ${mutedCls}`}>Destino & Categoría</label>
            <div className="flex gap-1.5">
              <input value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="Destino" className={inputCls} />
              <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls}>
                <option value={defaultCat}>{defaultCat}</option>
                {categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className={`text-[11px] block mb-1 ${mutedCls}`}>Salida & Costo ARS</label>
            <div className="flex gap-1.5">
              <ClockTimeInput value={departureTime} onChange={setDepartureTime} isDark={isDark} inputClassName="w-24 shrink-0" />
              <input type="number" value={costARS} onChange={(e) => setCostARS(Number(e.target.value))} className={`${inputCls} tabular-nums`} />
            </div>
          </div>
          <button type="submit" className="py-2 rounded-xl bg-amber-600 text-white text-xs font-bold cursor-pointer">Confirmar</button>
        </form>
      )}

      {/* Dispatch Bay Strips */}
      <div className="space-y-3">
        {trips.map((t) => (
          <div key={t.id} className={`rounded-2xl border p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center ${cardCls}`}>
            <div className="lg:col-span-4 space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-slate-800 text-amber-400 font-mono text-[11px] font-bold">{t.plate}</span>
                <span className="font-mono text-xs font-bold text-sky-500">{t.departureTime} hs</span>
              </div>
              <h3 className="font-display text-sm font-bold">{t.unitName}</h3>
              <p className={`text-xs ${mutedCls}`}>{t.driverName} · VTV {t.vtvValidUntil}</p>
            </div>

            <div className="lg:col-span-4 space-y-1">
              <p className="text-xs font-bold">{t.category} → {t.destination}</p>
              <p className="font-mono text-xs font-bold text-emerald-500 tabular-nums">{formatARS(t.costARS)}</p>
            </div>

            <div className="lg:col-span-4 flex flex-wrap items-center justify-end gap-1.5">
              {(['En regla', 'VTV próxima', 'En ruta'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setTrips((p) => p.map((x) => (x.id === t.id ? { ...x, status: st } : x)))}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                    t.status === st
                      ? st === 'En ruta'
                        ? 'bg-sky-600 text-white'
                        : st === 'VTV próxima'
                        ? 'bg-amber-600 text-white'
                        : 'bg-emerald-600 text-white'
                      : isDark
                      ? 'border border-slate-700 text-slate-400'
                      : 'border border-slate-300 text-slate-500'
                  }`}
                >
                  {st}
                </button>
              ))}
              <a
                href={buildWaLink(`🚌 ${activeInstitution.name} · ${t.unitName} (${t.plate}) sale ${t.departureTime}hs hacia ${t.destination}. Chofer: ${t.driverName}.`)}
                target="_blank"
                rel="noreferrer"
                className="p-1.5 rounded-lg border border-emerald-500/30 text-emerald-500"
              >
                <MessageCircle className="w-3.5 h-3.5" />
              </a>
              <button type="button" onClick={() => setTrips((p) => p.filter((x) => x.id !== t.id))} className="p-1.5 rounded-lg border border-rose-500/30 text-rose-500 cursor-pointer">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   4. Hotelería, Viáticos & Utilería (Split Rooming Floorplan + Trunk Manifest)
   ============================================================================ */
interface LodgingGearRecord {
  id: string;
  hotelName: string;
  category: string;
  roomsSummary: string;
  mealPlan: 'Pensión completa' | 'Media pensión' | 'Desayuno';
  gearStatus: 'Completo' | 'Pendiente armado' | 'En tránsito';
  responsible: string;
  checkInTime: string;
}

export const LogisticaHospedajesView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { activeInstitution, theme, addNotification } = useSportPro();
  const isDark = theme === 'dark';
  const storageKey = `sp_logistica_hospedajes_v1_${scopeKey}`;

  const [lodgings, setLodgings] = useState<LodgingGearRecord[]>(() =>
    readLocal<LodgingGearRecord[]>(storageKey, [])
  );
  const [trunkChecks, setTrunkChecks] = useState<Array<{ id: string; item: string; weightKg: number; loaded: boolean }>>([]);

  useEffect(() => {
    writeLocal(storageKey, lodgings);
  }, [storageKey, lodgings]);

  const [hotelIn, setHotelIn] = useState('');
  const [roomsIn, setRoomsIn] = useState('4 hab. dobles');

  const cardCls = isDark
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900 shadow-sm';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  const handleAddHotel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hotelIn.trim()) return;
    const item: LodgingGearRecord = {
      id: `hos_${Date.now()}`,
      hotelName: hotelIn.trim(),
      category: 'Delegación Oficial',
      roomsSummary: roomsIn,
      mealPlan: 'Pensión completa',
      gearStatus: 'Pendiente armado',
      responsible: 'Logística Delegación',
      checkInTime: '13:00',
    };
    setLodgings((p) => [item, ...p]);
    setHotelIn('');
    addNotification({ title: 'Hospedaje agregado', body: item.hotelName, level: 'info', moduleId: 'logistica_hospedajes_utileria' });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left 7 cols: Hotel Rooming Allocator */}
      <div className="lg:col-span-7 space-y-4">
        <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-3 ${cardCls}`}>
          <div className="flex items-center gap-3">
            <Hotel className="w-6 h-6 text-sky-500" />
            <div>
              <h2 className="font-display text-base font-bold">Rooming Hotelero & Check-In Delegaciones</h2>
              <p className={`text-xs ${mutedCls}`}>{activeInstitution.name} · Habitaciones, régimen alimentario y utilería</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              exportCsvFile('hospedajes_utileria.csv', [
                ['Hotel', 'Delegación', 'Habitaciones', 'Comidas', 'Utilería', 'Responsable', 'Check-in'],
                ...lodgings.map((l) => [l.hotelName, l.category, l.roomsSummary, l.mealPlan, l.gearStatus, l.responsible, l.checkInTime]),
              ])
            }
            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 ${isDark ? 'border-slate-700' : 'border-slate-300'}`}
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
        </div>

        <form onSubmit={handleAddHotel} className={`rounded-2xl border p-3.5 flex flex-wrap gap-2 items-center ${cardCls}`}>
          <input required value={hotelIn} onChange={(e) => setHotelIn(e.target.value)} placeholder="Nuevo hotel / concentración..." className={`flex-1 min-w-[160px] rounded-xl border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`} />
          <input value={roomsIn} onChange={(e) => setRoomsIn(e.target.value)} placeholder="Habitaciones..." className={`w-36 rounded-xl border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`} />
          <button type="submit" className="px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold cursor-pointer">+ Concentración</button>
        </form>

        <div className="space-y-3">
          {lodgings.map((l) => (
            <div key={l.id} className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 text-xs font-mono text-sky-500 font-bold">
                    <BedDouble className="w-3.5 h-3.5" /> {l.category} · Check-in {l.checkInTime} hs
                  </div>
                  <h3 className="font-display text-sm font-bold mt-0.5">{l.hotelName}</h3>
                  <p className={`text-xs ${mutedCls}`}>{l.roomsSummary} · {l.mealPlan} · {l.responsible}</p>
                </div>
                <button type="button" onClick={() => setLodgings((p) => p.filter((x) => x.id !== l.id))} className="text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-500/15">
                <div className="flex gap-1.5">
                  {(['Completo', 'En tránsito', 'Pendiente armado'] as const).map((gs) => (
                    <button
                      key={gs}
                      type="button"
                      onClick={() => setLodgings((p) => p.map((x) => (x.id === l.id ? { ...x, gearStatus: gs } : x)))}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                        l.gearStatus === gs
                          ? gs === 'Completo'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-amber-600 text-white'
                          : isDark
                          ? 'border border-slate-700 text-slate-400'
                          : 'border border-slate-300 text-slate-600'
                      }`}
                    >
                      {gs}
                    </button>
                  ))}
                </div>
                <a href={buildWaLink(`🏨 ${activeInstitution.name} · ${l.hotelName} (${l.roomsSummary}) · Utilería: ${l.gearStatus}`)} target="_blank" rel="noreferrer" className="text-emerald-500 text-xs font-semibold inline-flex items-center gap-1">
                  <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right 5 cols: Kit Trunks Weight & Loading Checklist */}
      <div className={`lg:col-span-5 rounded-2xl border p-5 space-y-4 ${cardCls}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Luggage className="w-5 h-5 text-amber-500" />
            <h3 className="font-display text-sm font-bold">Manifiesto de Baúles & Carga</h3>
          </div>
          <span className="font-mono text-xs font-bold text-amber-500 tabular-nums">
            {trunkChecks.filter((x) => x.loaded).reduce((s, x) => s + x.weightKg, 0)} / {trunkChecks.reduce((s, x) => s + x.weightKg, 0)} kg
          </span>
        </div>

        <div className="space-y-2.5">
          {trunkChecks.map((tk) => (
            <button
              key={tk.id}
              type="button"
              onClick={() => setTrunkChecks((p) => p.map((x) => (x.id === tk.id ? { ...x, loaded: !x.loaded } : x)))}
              className={`w-full text-left rounded-xl border p-3 flex items-center justify-between gap-2 cursor-pointer transition ${
                tk.loaded
                  ? 'border-emerald-500/40 bg-emerald-500/10'
                  : isDark
                  ? 'border-slate-800 bg-slate-950/60'
                  : 'border-slate-200 bg-slate-50'
              }`}
            >
              <div>
                <p className="text-xs font-bold">{tk.item}</p>
                <p className={`text-[11px] font-mono ${mutedCls}`}>{tk.weightKg} kg</p>
              </div>
              <span className={`px-2 py-1 rounded text-[11px] font-bold ${tk.loaded ? 'bg-emerald-600 text-white' : 'bg-amber-600/20 text-amber-500'}`}>
                {tk.loaded ? 'Cargado' : 'Pendiente'}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   5. Esports, Rosters & Scrims (Scrim Lobby Console + Starting 5 ELO)
   ============================================================================ */
interface EsportsRosterRecord {
  id: string;
  gameTitle: string;
  playerTag: string;
  roleInGame: string;
  eloPoints: number;
  nextScrimOpponent: string;
  scrimTime: string;
  lastResult: string;
}

export const EsportsRostersView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { activeInstitution, theme, addNotification } = useSportPro();
  const isDark = theme === 'dark';
  const storageKey = `sp_esports_rosters_v1_${scopeKey}`;

  const [players, setPlayers] = useState<EsportsRosterRecord[]>(() =>
    readLocal<EsportsRosterRecord[]>(storageKey, [])
  );

  useEffect(() => {
    writeLocal(storageKey, players);
  }, [storageKey, players]);

  const [lobbyCode, setLobbyCode] = useState('SCRIM-CAV-884');
  const [tagIn, setTagIn] = useState('');
  const [roleIn, setRoleIn] = useState('IGL / Capitán');
  const [gameIn, setGameIn] = useState('Valorant');
  const [eloIn, setEloIn] = useState(2000);

  const cardCls = isDark
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900 shadow-sm';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tagIn.trim()) return;
    const item: EsportsRosterRecord = {
      id: `esp_${Date.now()}`,
      gameTitle: gameIn,
      playerTag: tagIn.trim(),
      roleInGame: roleIn,
      eloPoints: eloIn,
      nextScrimOpponent: 'Rival por confirmar',
      scrimTime: '21:00',
      lastResult: 'Pendiente',
    };
    setPlayers((p) => [item, ...p]);
    setTagIn('');
    addNotification({ title: 'Jugador incorporado', body: `${item.playerTag} · ${item.gameTitle}`, level: 'info', moduleId: 'esports_rosters_scrims' });
  };

  return (
    <div className="space-y-5">
      {/* Match Lobby Bar */}
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-violet-500">
            <Gamepad2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold">Lobby de Scrims, Roster Activo & Ranking ELO</h2>
            <p className={`text-xs ${mutedCls}`}>
              {activeInstitution.name} · Promedio equipo: <strong className="font-mono text-violet-500">{players.length ? Math.round(players.reduce((s, p) => s + p.eloPoints, 0) / players.length) : 0} MMR</strong>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className={`px-3 py-1.5 rounded-xl border font-mono text-xs flex items-center gap-2 ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`}>
            <Swords className="w-3.5 h-3.5 text-violet-500" />
            <input value={lobbyCode} onChange={(e) => setLobbyCode(e.target.value)} className="bg-transparent outline-none w-28 font-bold" />
          </div>
          <button
            type="button"
            onClick={() =>
              exportCsvFile('esports_rosters.csv', [
                ['Título', 'Tag', 'Rol', 'ELO', 'Rival Scrim', 'Hora', 'Último'],
                ...players.map((p) => [p.gameTitle, p.playerTag, p.roleInGame, p.eloPoints, p.nextScrimOpponent, p.scrimTime, p.lastResult]),
              ])
            }
            className={`px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 ${isDark ? 'border-slate-700' : 'border-slate-300'}`}
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
        </div>
      </div>

      <form onSubmit={handleAdd} className={`rounded-2xl border p-3.5 flex flex-wrap gap-2 items-center ${cardCls}`}>
        <select value={gameIn} onChange={(e) => setGameIn(e.target.value)} className={`rounded-xl border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`}>
          <option>EA FC Clubes Pro</option>
          <option>Valorant</option>
          <option>League of Legends</option>
          <option>Rocket League</option>
        </select>
        <input required value={tagIn} onChange={(e) => setTagIn(e.target.value)} placeholder="GamerTag / Nick..." className={`flex-1 min-w-[140px] rounded-xl border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`} />
        <input value={roleIn} onChange={(e) => setRoleIn(e.target.value)} placeholder="Rol táctico" className={`w-36 rounded-xl border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`} />
        <input type="number" value={eloIn} onChange={(e) => setEloIn(Number(e.target.value))} className={`w-24 rounded-xl border px-3 py-2 text-xs font-mono tabular-nums ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`} />
        <button type="submit" className="px-4 py-2 rounded-xl bg-violet-600 text-white text-xs font-bold cursor-pointer">+ Sumar al Roster</button>
      </form>

      {/* Roster Lineup Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {players.map((p) => (
          <div key={p.id} className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
            <div className="flex items-start justify-between">
              <div>
                <span className="font-mono text-[11px] font-bold text-violet-500 uppercase">{p.gameTitle} · {p.roleInGame}</span>
                <h3 className="font-display text-base font-bold mt-0.5">{p.playerTag}</h3>
              </div>
              <div className="text-right">
                <p className="font-mono text-lg font-black text-violet-500 tabular-nums">{p.eloPoints}</p>
                <p className={`text-[10px] uppercase ${mutedCls}`}>ELO / MMR</p>
              </div>
            </div>
            <div className={`rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs ${isDark ? 'bg-slate-950' : 'bg-slate-50'}`}>
              <span>Scrim: <strong>{p.nextScrimOpponent}</strong> ({p.scrimTime} hs)</span>
              <span className="font-semibold text-emerald-500">{p.lastResult}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex gap-1.5">
                <button type="button" onClick={() => setPlayers((prev) => prev.map((x) => (x.id === p.id ? { ...x, eloPoints: x.eloPoints + 25 } : x)))} className="px-2.5 py-1 rounded bg-emerald-600/15 text-emerald-500 text-xs font-bold cursor-pointer">+25 ELO</button>
                <button type="button" onClick={() => setPlayers((prev) => prev.map((x) => (x.id === p.id ? { ...x, eloPoints: Math.max(0, x.eloPoints - 20) } : x)))} className="px-2.5 py-1 rounded bg-rose-500/15 text-rose-500 text-xs font-bold cursor-pointer">-20 ELO</button>
              </div>
              <div className="flex gap-1.5">
                <a href={buildWaLink(`🎮 ${activeInstitution.name} Esports: ${p.playerTag} (${p.gameTitle}) · Scrim vs ${p.nextScrimOpponent} ${p.scrimTime}hs · Lobby ${lobbyCode}.`)} target="_blank" rel="noreferrer" className="p-1.5 rounded border border-emerald-500/30 text-emerald-500">
                  <MessageCircle className="w-3.5 h-3.5" />
                </a>
                <button type="button" onClick={() => setPlayers((prev) => prev.filter((x) => x.id !== p.id))} className="p-1.5 rounded border border-rose-500/30 text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   6. Wearables, Chalecos GPS & Sensores IoT (Hardware Telemetry Rack)
   ============================================================================ */
interface SensorDeviceRecord {
  id: string;
  deviceCode: string;
  deviceType: 'Chaleco GPS' | 'Banda FC' | 'Cámara Táctica' | 'Sensor de Salto';
  assignedTo: string;
  category: string;
  batteryPct: number;
  calibrationStatus: 'Calibrado' | 'Recalibrar' | 'En carga';
}

export const InnovacionSensoresView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { activeInstitution, user, effectiveRole, moduleItems, theme, addNotification } = useSportPro();
  const isDark = theme === 'dark';
  const { persons } = useCentralPersonasRegistry(activeInstitution.id, user, effectiveRole, moduleItems);
  const { categories } = useUnifiedCategoryRegistry(activeInstitution.id);
  const storageKey = `sp_innovacion_sensores_v1_${scopeKey}`;
  const defaultCat = categories[0]?.name || 'Primera División';

  const [devices, setDevices] = useState<SensorDeviceRecord[]>(() =>
    readLocal<SensorDeviceRecord[]>(storageKey, [])
  );

  useEffect(() => {
    writeLocal(storageKey, devices);
  }, [storageKey, devices]);

  const [deviceCode, setDeviceCode] = useState('');
  const [deviceType, setDeviceType] = useState<SensorDeviceRecord['deviceType']>('Chaleco GPS');
  const [assignedTo, setAssignedTo] = useState(persons[0]?.fullName || '');

  const cardCls = isDark
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900 shadow-sm';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  const addDevice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deviceCode.trim()) return;
    const item: SensorDeviceRecord = {
      id: `iot_${Date.now()}`,
      deviceCode: deviceCode.trim().toUpperCase(),
      deviceType,
      assignedTo: assignedTo.trim() || 'Disponible',
      category: defaultCat,
      batteryPct: 100,
      calibrationStatus: 'Calibrado',
    };
    setDevices((p) => [item, ...p]);
    setDeviceCode('');
    addNotification({ title: 'Sensor IoT vinculado', body: item.deviceCode, level: 'info', moduleId: 'innovacion_sensores_iot' });
  };

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-500">
            <Satellite className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold">Rack de Hardware Biométrico & Telemetría IoT</h2>
            <p className={`text-xs ${mutedCls}`}>
              {devices.filter((d) => d.batteryPct < 30).length} alertas de batería baja · {devices.filter((d) => d.calibrationStatus === 'Calibrado').length} calibrados
            </p>
          </div>
        </div>
        <form onSubmit={addDevice} className="flex flex-wrap gap-2 items-center">
          <input required value={deviceCode} onChange={(e) => setDeviceCode(e.target.value)} placeholder="POD-015..." className={`w-28 rounded-xl border px-3 py-2 text-xs font-mono uppercase ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`} />
          <select value={deviceType} onChange={(e) => setDeviceType(e.target.value as SensorDeviceRecord['deviceType'])} className={`rounded-xl border px-2.5 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`}>
            <option>Chaleco GPS</option>
            <option>Banda FC</option>
            <option>Cámara Táctica</option>
            <option>Sensor de Salto</option>
          </select>
          <input value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)} placeholder="Jugador..." className={`w-36 rounded-xl border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`} />
          <button type="submit" className="px-3.5 py-2 rounded-xl bg-cyan-600 text-white text-xs font-bold cursor-pointer">+ Pod</button>
          <button
            type="button"
            onClick={() =>
              exportCsvFile('sensores_iot.csv', [
                ['Código', 'Tipo', 'Deportista', 'Categoría', 'Batería %', 'Estado'],
                ...devices.map((d) => [d.deviceCode, d.deviceType, d.assignedTo, d.category, d.batteryPct, d.calibrationStatus]),
              ])
            }
            className={`p-2 rounded-xl border cursor-pointer ${isDark ? 'border-slate-700' : 'border-slate-300'}`}
            title="CSV"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>

      {/* Hardware Pod Tile Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {devices.map((d) => {
          const lowBat = d.batteryPct < 30;
          return (
            <div key={d.id} className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-cyan-500 flex items-center gap-1.5">
                  <Radio className="w-3.5 h-3.5" /> {d.deviceCode}
                </span>
                <span className={`font-mono text-xs font-bold tabular-nums flex items-center gap-1 ${lowBat ? 'text-rose-500' : 'text-emerald-500'}`}>
                  <BatteryCharging className="w-3.5 h-3.5" /> {d.batteryPct}%
                </span>
              </div>

              <div>
                <p className={`text-[11px] uppercase font-semibold ${mutedCls}`}>{d.deviceType}</p>
                <input
                  value={d.assignedTo}
                  onChange={(e) => setDevices((p) => p.map((x) => (x.id === d.id ? { ...x, assignedTo: e.target.value } : x)))}
                  className={`mt-1 w-full rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}
                />
              </div>

              <div className={`h-2 rounded-full overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}>
                <div className={`h-full ${lowBat ? 'bg-rose-500' : 'bg-cyan-500'}`} style={{ width: `${d.batteryPct}%` }} />
              </div>

              <div className="flex items-center justify-between pt-1">
                <div className="flex gap-1">
                  {(['Calibrado', 'En carga', 'Recalibrar'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setDevices((p) => p.map((x) => (x.id === d.id ? { ...x, calibrationStatus: st, batteryPct: st === 'Calibrado' && x.batteryPct < 50 ? 100 : x.batteryPct } : x)))}
                      className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                        d.calibrationStatus === st ? 'bg-cyan-600 text-white' : isDark ? 'border border-slate-700 text-slate-400' : 'border border-slate-300 text-slate-500'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
                <button type="button" onClick={() => setDevices((p) => p.filter((x) => x.id !== d.id))} className="text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ============================================================================
   7. Legales, Salvaguarda & Ética (Compliance Audit Matrix & Urgency Rail)
   ============================================================================ */
interface ComplianceDocRecord {
  id: string;
  staffName: string;
  roleTitle: string;
  docType: 'Antecedentes Penales' | 'Protocolo Salvaguarda Infantil' | 'Código de Ética' | 'Seguro Responsabilidad Civil';
  expiresOn: string;
  status: 'Vigente' | 'Por vencer' | 'Pendiente';
}

export const LegalesCumplimientoView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { activeInstitution, theme, addNotification } = useSportPro();
  const isDark = theme === 'dark';
  const storageKey = `sp_legales_salvaguarda_v1_${scopeKey}`;

  const [docs, setDocs] = useState<ComplianceDocRecord[]>(() =>
    readLocal<ComplianceDocRecord[]>(storageKey, [])
  );

  useEffect(() => {
    writeLocal(storageKey, docs);
  }, [storageKey, docs]);

  const [staffIn, setStaffIn] = useState('');
  const [roleIn, setRoleIn] = useState('Entrenador / Docente');
  const [docType, setDocType] = useState<ComplianceDocRecord['docType']>('Protocolo Salvaguarda Infantil');
  const [expiresOn, setExpiresOn] = useState('2027-06-30');

  const cardCls = isDark
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900 shadow-sm';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  const addDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffIn.trim()) return;
    const item: ComplianceDocRecord = {
      id: `leg_${Date.now()}`,
      staffName: staffIn.trim(),
      roleTitle: roleIn,
      docType,
      expiresOn,
      status: 'Vigente',
    };
    setDocs((p) => [item, ...p]);
    setStaffIn('');
    addNotification({ title: 'Legajo legal agregado', body: `${item.staffName} · ${item.docType}`, level: 'info', moduleId: 'legales_cumplimiento_etica' });
  };

  return (
    <div className="space-y-5">
      {/* Audit Urgency Banner */}
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Scale className="w-7 h-7 text-amber-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Matriz de Cumplimiento Legal & Protección de Menores</h2>
            <p className={`text-xs ${mutedCls}`}>
              {activeInstitution.name} · {docs.filter((d) => d.status === 'Vigente').length} vigentes · {docs.filter((d) => d.status !== 'Vigente').length} requieren renovación o firma
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() =>
            exportCsvFile('auditoria_legal.csv', [
              ['Personal', 'Cargo', 'Documento', 'Vencimiento', 'Estado'],
              ...docs.map((d) => [d.staffName, d.roleTitle, d.docType, d.expiresOn, d.status]),
            ])
          }
          className={`px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 ${isDark ? 'border-slate-700' : 'border-slate-300'}`}
        >
          <Download className="w-3.5 h-3.5" /> Matriz CSV
        </button>
      </div>

      {/* Inline Compliance Row Adder */}
      <form onSubmit={addDoc} className={`rounded-2xl border p-3.5 grid grid-cols-1 md:grid-cols-5 gap-2.5 items-center ${cardCls}`}>
        <input required value={staffIn} onChange={(e) => setStaffIn(e.target.value)} placeholder="Staff / Voluntario..." className={`rounded-xl border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`} />
        <input value={roleIn} onChange={(e) => setRoleIn(e.target.value)} placeholder="Cargo..." className={`rounded-xl border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`} />
        <select value={docType} onChange={(e) => setDocType(e.target.value as ComplianceDocRecord['docType'])} className={`rounded-xl border px-2.5 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`}>
          <option>Protocolo Salvaguarda Infantil</option>
          <option>Antecedentes Penales</option>
          <option>Código de Ética</option>
          <option>Seguro Responsabilidad Civil</option>
        </select>
        <input type="date" value={expiresOn} onChange={(e) => setExpiresOn(e.target.value)} className={`rounded-xl border px-3 py-2 text-xs font-mono ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`} />
        <button type="submit" className="py-2 rounded-xl bg-amber-600 text-white text-xs font-bold cursor-pointer">+ Registrar Legajo</button>
      </form>

      {/* Audit Matrix Table */}
      <div className={`rounded-2xl border overflow-x-auto ${cardCls}`}>
        <table className="w-full text-xs text-left">
          <thead className={isDark ? 'bg-slate-950/70 text-slate-400' : 'bg-slate-50 text-slate-600'}>
            <tr>
              <th className="py-3 px-4 font-semibold">Integrante</th>
              <th className="py-3 px-4 font-semibold">Requisito Normativo</th>
              <th className="py-3 px-4 font-semibold">Vencimiento</th>
              <th className="py-3 px-4 font-semibold text-right">Dictamen</th>
            </tr>
          </thead>
          <tbody className={`divide-y ${isDark ? 'divide-slate-800/60' : 'divide-slate-200/80'}`}>
            {docs.map((d) => (
              <tr key={d.id}>
                <td className="py-3 px-4">
                  <p className="font-bold">{d.staffName}</p>
                  <p className={`text-[11px] ${mutedCls}`}>{d.roleTitle}</p>
                </td>
                <td className="py-3 px-4 font-medium">{d.docType}</td>
                <td className="py-3 px-4 font-mono tabular-nums">{d.expiresOn}</td>
                <td className="py-3 px-4">
                  <div className="flex items-center justify-end gap-1.5">
                    {(['Vigente', 'Por vencer', 'Pendiente'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setDocs((p) => p.map((x) => (x.id === d.id ? { ...x, status: st } : x)))}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                          d.status === st
                            ? st === 'Vigente'
                              ? 'bg-emerald-600 text-white'
                              : st === 'Por vencer'
                              ? 'bg-amber-600 text-white'
                              : 'bg-rose-600 text-white'
                            : isDark
                            ? 'border border-slate-700 text-slate-400'
                            : 'border border-slate-300 text-slate-500'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                    <button type="button" onClick={() => setDocs((p) => p.filter((x) => x.id !== d.id))} className="text-rose-500 p-1 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ============================================================================
   8. Club Verde & Impacto Social (Eco-Impact Meters + 3-Col Action Kanban)
   ============================================================================ */
interface GreenInitiativeRecord {
  id: string;
  initiativeTitle: string;
  axis: 'Reciclaje & Plásticos' | 'Ahorro Energético' | 'Cuidado Hídrico' | 'Jornada Solidaria';
  category: string;
  metricLabel: string;
  metricValue: number;
  status: 'Activa' | 'Completada' | 'Planificada';
}

export const SostenibilidadClubVerdeView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { activeInstitution, theme, addNotification } = useSportPro();
  const isDark = theme === 'dark';
  const storageKey = `sp_club_verde_v1_${scopeKey}`;

  const [initiatives, setInitiatives] = useState<GreenInitiativeRecord[]>(() =>
    readLocal<GreenInitiativeRecord[]>(storageKey, [])
  );

  useEffect(() => {
    writeLocal(storageKey, initiatives);
  }, [storageKey, initiatives]);

  const [titleIn, setTitleIn] = useState('');
  const [axisIn, setAxisIn] = useState<GreenInitiativeRecord['axis']>('Reciclaje & Plásticos');
  const [valIn, setValIn] = useState(100);

  const cardCls = isDark
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900 shadow-sm';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  const stages: Array<GreenInitiativeRecord['status']> = ['Planificada', 'Activa', 'Completada'];

  const addInit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleIn.trim()) return;
    const item: GreenInitiativeRecord = {
      id: `vrd_${Date.now()}`,
      initiativeTitle: titleIn.trim(),
      axis: axisIn,
      category: 'Club',
      metricLabel: axisIn === 'Ahorro Energético' ? 'kWh' : axisIn === 'Cuidado Hídrico' ? 'litros' : 'unidades',
      metricValue: valIn,
      status: 'Planificada',
    };
    setInitiatives((p) => [item, ...p]);
    setTitleIn('');
    addNotification({ title: 'Iniciativa verde sumada', body: item.initiativeTitle, level: 'info', moduleId: 'sostenibilidad_club_verde' });
  };

  return (
    <div className="space-y-5">
      {/* Eco Header + Axis Breakdown */}
      <div className={`rounded-2xl border p-5 space-y-4 ${cardCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-500">
              <Sprout className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold">Tablero Club Verde, Reciclaje & Impacto Social</h2>
              <p className={`text-xs ${mutedCls}`}>{activeInstitution.name} · Seguimiento ambiental por ejes y avance de campañas</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              exportCsvFile('club_verde_impacto.csv', [
                ['Iniciativa', 'Eje', 'Impacto', 'Unidad', 'Estado'],
                ...initiatives.map((i) => [i.initiativeTitle, i.axis, i.metricValue, i.metricLabel, i.status]),
              ])
            }
            className={`px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 ${isDark ? 'border-slate-700' : 'border-slate-300'}`}
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
        </div>

        <form onSubmit={addInit} className="flex flex-wrap gap-2 items-center">
          <input required value={titleIn} onChange={(e) => setTitleIn(e.target.value)} placeholder="Nueva campaña ecológica o solidaria..." className={`flex-1 min-w-[200px] rounded-xl border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`} />
          <select value={axisIn} onChange={(e) => setAxisIn(e.target.value as GreenInitiativeRecord['axis'])} className={`rounded-xl border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`}>
            <option>Reciclaje & Plásticos</option>
            <option>Ahorro Energético</option>
            <option>Cuidado Hídrico</option>
            <option>Jornada Solidaria</option>
          </select>
          <input type="number" min={0} value={valIn} onChange={(e) => setValIn(Number(e.target.value))} className={`w-24 rounded-xl border px-3 py-2 text-xs font-mono tabular-nums ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`} />
          <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer">+ Proponer</button>
        </form>
      </div>

      {/* 3-Column Eco Kanban */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {stages.map((st) => (
          <div key={st} className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
            <div className="flex items-center justify-between border-b border-slate-500/20 pb-2">
              <span className="font-display text-sm font-bold flex items-center gap-1.5">
                {st === 'Completada' ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : st === 'Activa' ? <Recycle className="w-4 h-4 text-sky-500" /> : <Leaf className="w-4 h-4 text-amber-500" />}
                {st}
              </span>
              <span className="font-mono text-xs font-bold text-emerald-500">{initiatives.filter((i) => i.status === st).length}</span>
            </div>

            <div className="space-y-2.5">
              {initiatives.filter((i) => i.status === st).map((i) => (
                <div key={i.id} className={`rounded-xl border p-3.5 space-y-2 ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-bold text-emerald-500">{i.axis}</p>
                      <p className="text-xs font-bold mt-0.5">{i.initiativeTitle}</p>
                    </div>
                    <button type="button" onClick={() => setInitiatives((p) => p.filter((x) => x.id !== i.id))} className="text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                  <p className="font-mono text-sm font-black tabular-nums">
                    {i.metricValue} <span className={`text-[11px] font-normal ${mutedCls}`}>{i.metricLabel}</span>
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    {st !== 'Completada' ? (
                      <button
                        type="button"
                        onClick={() => setInitiatives((p) => p.map((x) => (x.id === i.id ? { ...x, status: st === 'Planificada' ? 'Activa' : 'Completada' } : x)))}
                        className="px-2.5 py-1 rounded bg-emerald-600/15 text-emerald-500 text-[11px] font-bold cursor-pointer"
                      >
                        Avanzar →
                      </button>
                    ) : (
                      <span className="text-[11px] font-bold text-emerald-500">Logro Verificado</span>
                    )}
                    <a
                      href={buildWaLink(`🌱 ${activeInstitution.name} · Club Verde: "${i.initiativeTitle}" (${i.metricValue} ${i.metricLabel}). ¡Sumate!`)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-emerald-500 text-xs"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
