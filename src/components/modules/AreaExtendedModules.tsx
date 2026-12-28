import { setCloudLocalItem } from '../../lib/cloudLocalWrite';
import React, { useEffect, useMemo, useState } from 'react';
import { BulkImportButton } from '../bulkImport/BulkImportButton';
import { resolveBulkImportModuleForAppModule } from '../../lib/bulkImport/moduleSchemas';
import {
  AlertTriangle,
  Award,
  Banknote,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  HeartHandshake,
  IdCard,
  ListChecks,
  MessageCircle,
  Plus,
  Printer,
  Radar,
  RotateCcw,
  ShoppingBag,
  Trash2,
  TrendingUp,
  Users,
  Wrench,
} from 'lucide-react';
import { useSportPro } from '../../context/SportProContext';
import { useCentralPersonasRegistry } from '../../lib/personasFirestore';
import { CrimsonSectionBanner } from './shared/NeonArenaCard';

export const AREA_EXTENDED_MODULE_IDS = [
  'checklists_operativos',
  'voluntarios_staff',
  'marcas_personales',
  'mantenimiento_preventivo',
  'viaticos_rendiciones',
  'bolsa_equipamiento',
  'radar_retencion',
  'generador_credenciales',
] as const;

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

function parsePositiveNumber(raw: string, fallback = 0): number {
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

/* ============================================================================
   1. Checklists Operativos & Apertura (checklists_operativos)
   Diseño único: SVG Circular Readiness Ring + Runbook 3 Columnas por Turno
   ============================================================================ */
type ShiftPeriod = 'Mañana' | 'Tarde' | 'Noche';

interface ChecklistItem {
  id: string;
  title: string;
  zone: string;
  shift: ShiftPeriod;
  critical: boolean;
  checked: boolean;
  checkedBy?: string;
  checkedAt?: string;
}

const DEFAULT_CHECKLISTS: ChecklistItem[] = [];

const ChecklistsOperativosView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { activeInstitution, user, theme } = useSportPro();
  const isDark = theme === 'dark';
  const storageKey = `sp_checklists_v1_${scopeKey}`;
  const [items, setItems] = useState<ChecklistItem[]>(() => readLocal(storageKey, DEFAULT_CHECKLISTS));
  const [showAdd, setShowAdd] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newZone, setNewZone] = useState('Cancha Principal');
  const [newShift, setNewShift] = useState<ShiftPeriod>('Mañana');
  const [newCritical, setNewCritical] = useState(false);

  useEffect(() => {
    writeLocal(storageKey, items);
  }, [storageKey, items]);

  const completedCount = items.filter((i) => i.checked).length;
  const pct = items.length ? Math.round((completedCount / items.length) * 100) : 0;
  const criticalPending = items.filter((i) => i.critical && !i.checked).length;

  const toggleItem = (id: string) => {
    const nowLabel = new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }) + ' hs';
    const actor = user?.displayName || 'Operador';
    setItems((prev) =>
      prev.map((it) =>
        it.id === id
          ? {
              ...it,
              checked: !it.checked,
              checkedBy: !it.checked ? actor : undefined,
              checkedAt: !it.checked ? nowLabel : undefined,
            }
          : it
      )
    );
  };

  const addItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setItems((prev) => [
      {
        id: `chk_${Date.now()}`,
        title: newTitle.trim(),
        zone: newZone.trim() || 'Sede Central',
        shift: newShift,
        critical: newCritical,
        checked: false,
      },
      ...prev,
    ]);
    setNewTitle('');
    setShowAdd(false);
  };

  const resetAll = () => {
    setItems((prev) => prev.map((it) => ({ ...it, checked: false, checkedBy: undefined, checkedAt: undefined })));
  };

  const cardCls = 'sp-modern-shell text-[var(--sp-text)]';
  const subCls = isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputCls = isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900';
  const radius = 26;
  const circ = 2 * Math.PI * radius;

  return (
    <div className="space-y-4">
      {/* Top SVG Readiness Gauge Bar */}
      <div className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-4">
          <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
            <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
              <circle cx="32" cy="32" r={radius} strokeWidth="6" fill="none" className={isDark ? 'stroke-slate-800' : 'stroke-slate-200'} />
              <circle
                cx="32"
                cy="32"
                r={radius}
                strokeWidth="6"
                fill="none"
                strokeLinecap="round"
                stroke={criticalPending > 0 ? '#f43f5e' : '#10b981'}
                strokeDasharray={circ}
                strokeDashoffset={circ - (pct / 100) * circ}
              />
            </svg>
            <span className="absolute font-mono text-xs font-extrabold tabular-nums">{pct}%</span>
          </div>
          <div>
            <h2 className="font-display text-lg font-bold">Runbook de Apertura & Cierre</h2>
            <p className={`text-xs ${mutedCls} tabular-nums`}>
              {activeInstitution.name} · {completedCount}/{items.length} verificados ·{' '}
              <span className={criticalPending > 0 ? 'text-rose-500 font-bold' : 'text-emerald-500 font-bold'}>
                {criticalPending > 0 ? `${criticalPending} críticos pendientes` : 'Seguridad 100% verificada'}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={resetAll}
            className={`px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-50'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reiniciar Turnos
          </button>
          <button
            type="button"
            onClick={() =>
              exportCsvFile('checklists_operativos.csv', [
                ['Tarea', 'Zona', 'Turno', 'Crítico', 'Estado', 'Responsable', 'Hora'],
                ...items.map((i) => [
                  i.title,
                  i.zone,
                  i.shift,
                  i.critical ? 'Sí' : 'No',
                  i.checked ? 'Completado' : 'Pendiente',
                  i.checkedBy || '-',
                  i.checkedAt || '-',
                ]),
              ])
            }
            className={`px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> {showAdd ? 'Cerrar' : 'Nuevo Control'}
          </button>
        </div>
      </div>

      {showAdd && (
        <form onSubmit={addItem} className={`rounded-2xl border p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end text-xs ${cardCls}`}>
          <div className="md:col-span-5">
            <label className={`block mb-1 font-semibold ${mutedCls}`}>Control operativo</label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Ej: Controlar presión de pelotas..."
              className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
            />
          </div>
          <div className="md:col-span-3">
            <label className={`block mb-1 font-semibold ${mutedCls}`}>Sector</label>
            <input
              type="text"
              value={newZone}
              onChange={(e) => setNewZone(e.target.value)}
              className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
            />
          </div>
          <div className="md:col-span-2">
            <label className={`block mb-1 font-semibold ${mutedCls}`}>Turno</label>
            <select
              value={newShift}
              onChange={(e) => setNewShift(e.target.value as ShiftPeriod)}
              className={`w-full px-2.5 py-2 rounded-xl border ${inputCls}`}
            >
              <option value="Mañana">Mañana</option>
              <option value="Tarde">Tarde</option>
              <option value="Noche">Noche</option>
            </select>
          </div>
          <div className="md:col-span-2 flex items-center gap-2">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={newCritical} onChange={(e) => setNewCritical(e.target.checked)} className="accent-rose-600" />
              Crítico
            </label>
            <button type="submit" className="flex-1 py-2 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer">
              Sumar
            </button>
          </div>
        </form>
      )}

      {/* 3-Shift Runbook Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {(['Mañana', 'Tarde', 'Noche'] as ShiftPeriod[]).map((shift) => {
          const shiftItems = items.filter((i) => i.shift === shift);
          const done = shiftItems.filter((i) => i.checked).length;
          return (
            <div key={shift} className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ClipboardCheck className="w-4 h-4 text-emerald-500" />
                  <h3 className="font-display text-sm font-bold">Turno {shift}</h3>
                </div>
                <span className="font-mono text-xs font-bold text-emerald-500 tabular-nums">
                  {done}/{shiftItems.length}
                </span>
              </div>

              <div className="space-y-2">
                {shiftItems.map((item) => (
                  <div key={item.id} className={`rounded-xl border p-3 flex items-start justify-between gap-2 text-xs ${subCls}`}>
                    <button
                      type="button"
                      onClick={() => toggleItem(item.id)}
                      className="flex items-start gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <span
                        className={`mt-0.5 h-5 w-5 rounded-md border flex items-center justify-center shrink-0 transition ${
                          item.checked
                            ? 'bg-emerald-600 border-emerald-500 text-white'
                            : isDark
                            ? 'border-slate-700'
                            : 'border-slate-300'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className={`font-semibold leading-snug ${item.checked ? 'line-through opacity-60' : ''}`}>
                          {item.title}
                        </p>
                        <p className={`text-[10px] mt-1 ${mutedCls}`}>
                          {item.zone}
                          {item.critical && <span className="ml-1.5 text-rose-500 font-bold">· CRÍTICO</span>}
                        </p>
                        {item.checked && item.checkedBy && (
                          <p className="text-[10px] text-emerald-500 mt-0.5">
                            ✓ {item.checkedBy} ({item.checkedAt})
                          </p>
                        )}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
                      aria-label="Eliminar ítem"
                      className="p-1 rounded text-rose-500 hover:bg-rose-500/10 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ============================================================================
   2. Voluntarios & Staff de Jornada (voluntarios_staff)
   Diseño único: Matriz de Cobertura por Estación + Nómina Operativa Compacta
   ============================================================================ */
type VolunteerStation =
  | 'Accesos y QR'
  | 'Mesa de Control'
  | 'Hidratación'
  | 'Logística'
  | 'Primeros Auxilios';

type VolunteerStatus = 'Asignado' | 'Presente' | 'Turno Cerrado';

interface VolunteerShift {
  id: string;
  name: string;
  station: VolunteerStation;
  shiftTime: string;
  phone: string;
  status: VolunteerStatus;
}

const STATIONS: VolunteerStation[] = [
  'Accesos y QR',
  'Mesa de Control',
  'Hidratación',
  'Logística',
  'Primeros Auxilios',
];

const DEFAULT_VOLUNTEERS: VolunteerShift[] = [];

const VoluntariosStaffView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { activeInstitution, theme } = useSportPro();
  const isDark = theme === 'dark';
  const storageKey = `sp_volunteers_v1_${scopeKey}`;
  const [volunteers, setVolunteers] = useState<VolunteerShift[]>(() =>
    readLocal(storageKey, DEFAULT_VOLUNTEERS)
  );
  const [stationFilter, setStationFilter] = useState<'Todas' | VolunteerStation>('Todas');
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [station, setStation] = useState<VolunteerStation>('Accesos y QR');
  const [shiftTime, setShiftTime] = useState('09:00 - 13:00');
  const [phone, setPhone] = useState('');

  useEffect(() => {
    writeLocal(storageKey, volunteers);
  }, [storageKey, volunteers]);

  const filtered = useMemo(
    () => (stationFilter === 'Todas' ? volunteers : volunteers.filter((v) => v.station === stationFilter)),
    [volunteers, stationFilter]
  );

  const addVolunteer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setVolunteers((prev) => [
      {
        id: `vol_${Date.now()}`,
        name: name.trim(),
        station,
        shiftTime: shiftTime.trim() || '09:00 - 13:00',
        phone: phone.trim() || 'Sin teléfono',
        status: 'Asignado',
      },
      ...prev,
    ]);
    setName('');
    setPhone('');
    setShowAdd(false);
  };

  const cycleStatus = (id: string) => {
    const order: VolunteerStatus[] = ['Asignado', 'Presente', 'Turno Cerrado'];
    setVolunteers((prev) =>
      prev.map((v) => {
        if (v.id !== id) return v;
        const next = order[(order.indexOf(v.status) + 1) % order.length];
        return { ...v, status: next };
      })
    );
  };

  const cardCls = 'sp-modern-shell text-[var(--sp-text)]';
  const subCls = isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputCls = isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900';

  return (
    <div className="space-y-4">
      {/* Header + 5-Station Coverage Matrix */}
      <div className={`rounded-2xl border p-4 space-y-4 ${cardCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-500">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold">Cobertura de Voluntarios & Staff</h2>
              <p className={`text-xs ${mutedCls} tabular-nums`}>
                {activeInstitution.name} · {volunteers.filter((v) => v.status === 'Presente').length} presentes de {volunteers.length} asignados
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                exportCsvFile('voluntarios_jornada.csv', [
                  ['Nombre', 'Puesto', 'Horario', 'Teléfono', 'Estado'],
                  ...filtered.map((v) => [v.name, v.station, v.shiftTime, v.phone, v.status]),
                ])
              }
              className={`px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-50'
              }`}
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> {showAdd ? 'Cerrar' : 'Alta Voluntario'}
            </button>
          </div>
        </div>

        {/* 5-Station Interactive Coverage Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          <button
            type="button"
            onClick={() => setStationFilter('Todas')}
            className={`p-2.5 rounded-xl border text-left cursor-pointer ${
              stationFilter === 'Todas' ? 'bg-sky-600 text-white border-sky-600' : subCls
            }`}
          >
            <span className="text-[10px] font-mono uppercase block opacity-80">Vista</span>
            <span className="text-xs font-bold block">Todas ({volunteers.length})</span>
          </button>
          {STATIONS.map((st) => {
            const count = volunteers.filter((v) => v.station === st).length;
            const present = volunteers.filter((v) => v.station === st && v.status === 'Presente').length;
            const active = stationFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStationFilter(st)}
                className={`p-2.5 rounded-xl border text-left cursor-pointer ${
                  active ? 'bg-sky-600 text-white border-sky-600' : subCls
                }`}
              >
                <span className="text-[10px] font-mono uppercase block opacity-80 truncate">{st}</span>
                <span className="text-xs font-bold tabular-nums block">
                  {present}/{count} presentes
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {showAdd && (
        <form onSubmit={addVolunteer} className={`rounded-2xl border p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end text-xs ${cardCls}`}>
          <div className="md:col-span-4">
            <label className={`block mb-1 font-semibold ${mutedCls}`}>Voluntario</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nombre y apellido"
              className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
            />
          </div>
          <div className="md:col-span-3">
            <label className={`block mb-1 font-semibold ${mutedCls}`}>Estación</label>
            <select
              value={station}
              onChange={(e) => setStation(e.target.value as VolunteerStation)}
              className={`w-full px-2.5 py-2 rounded-xl border ${inputCls}`}
            >
              {STATIONS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className={`block mb-1 font-semibold ${mutedCls}`}>Franja</label>
            <input
              type="text"
              value={shiftTime}
              onChange={(e) => setShiftTime(e.target.value)}
              className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
            />
          </div>
          <div className="md:col-span-2">
            <label className={`block mb-1 font-semibold ${mutedCls}`}>Teléfono</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+54 9..."
              className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
            />
          </div>
          <div className="md:col-span-1">
            <button type="submit" className="w-full py-2 rounded-xl bg-sky-600 text-white font-bold cursor-pointer">
              Alta
            </button>
          </div>
        </form>
      )}

      {/* Structured Shift Roster Table */}
      <div className={`rounded-2xl border overflow-hidden ${cardCls}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className={`border-b uppercase text-[10px] ${isDark ? 'border-slate-800 bg-slate-950/50' : 'border-slate-200 bg-slate-50'} ${mutedCls}`}>
                <th className="py-3 px-4">Colaborador</th>
                <th className="py-3 px-4">Puesto Asignado</th>
                <th className="py-3 px-4">Franja Horaria</th>
                <th className="py-3 px-4">Contacto</th>
                <th className="py-3 px-4 text-right">Acreditación</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-200'}`}>
              {filtered.map((v) => (
                <tr key={v.id}>
                  <td className="py-3 px-4 font-bold">{v.name}</td>
                  <td className="py-3 px-4">{v.station}</td>
                  <td className={`py-3 px-4 font-mono tabular-nums ${mutedCls}`}>{v.shiftTime}</td>
                  <td className={`py-3 px-4 font-mono tabular-nums ${mutedCls}`}>{v.phone}</td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => cycleStatus(v.id)}
                        className={`px-2.5 py-1 rounded-lg font-semibold border cursor-pointer whitespace-nowrap ${
                          v.status === 'Presente'
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500'
                            : v.status === 'Turno Cerrado'
                            ? 'bg-slate-500/15 border-slate-500/40 text-slate-400'
                            : 'bg-sky-500/15 border-sky-500/40 text-sky-500'
                        }`}
                      >
                        {v.status}
                      </button>
                      <button
                        type="button"
                        onClick={() => setVolunteers((prev) => prev.filter((item) => item.id !== v.id))}
                        aria-label="Quitar voluntario"
                        className="p-1.5 rounded text-rose-500 hover:bg-rose-500/10 cursor-pointer"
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
      </div>
    </div>
  );
};

/* ============================================================================
   3. Marcas Personales & Récords PRs (marcas_personales)
   Diseño único: Podio de Mejoras + Leaderboard Comparativo de PRs
   ============================================================================ */
type PrCategory = 'Fuerza' | 'Velocidad' | 'Salto' | 'Resistencia';

interface PersonalRecordEntry {
  id: string;
  athlete: string;
  exercise: string;
  category: PrCategory;
  mark: number;
  unit: 'kg' | 's' | 'cm' | 'm' | 'reps';
  dateISO: string;
}

const DEFAULT_PRS: PersonalRecordEntry[] = [];

const MarcasPersonalesView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { activeInstitution, user, effectiveRole, moduleItems, theme } = useSportPro();
  const isDark = theme === 'dark';
  const { persons } = useCentralPersonasRegistry(activeInstitution.id, user, effectiveRole, moduleItems);
  const storageKey = `sp_prs_v1_${scopeKey}`;
  const [records, setRecords] = useState<PersonalRecordEntry[]>(() => readLocal(storageKey, DEFAULT_PRS));
  const [catFilter, setCatFilter] = useState<'Todas' | PrCategory>('Todas');
  const [showAdd, setShowAdd] = useState(false);

  const [athlete, setAthlete] = useState(user?.displayName || '');
  const [exercise, setExercise] = useState('');
  const [category, setCategory] = useState<PrCategory>('Fuerza');
  const [markRaw, setMarkRaw] = useState('');
  const [unit, setUnit] = useState<PersonalRecordEntry['unit']>('kg');

  useEffect(() => {
    writeLocal(storageKey, records);
  }, [storageKey, records]);

  const athleteSuggestions = useMemo(() => {
    const names = new Set<string>(persons.slice(0, 20).map((p) => p.fullName));
    if (user?.displayName) names.add(user.displayName);
    records.forEach((r) => names.add(r.athlete));
    return Array.from(names);
  }, [persons, user?.displayName, records]);

  const filtered = useMemo(
    () => (catFilter === 'Todas' ? records : records.filter((r) => r.category === catFilter)),
    [records, catFilter]
  );

  const deltaById = useMemo(() => {
    const map: Record<string, string | null> = {};
    const grouped = new Map<string, PersonalRecordEntry[]>();
    records.forEach((r) => {
      const k = `${r.athlete.toLowerCase()}__${r.exercise.toLowerCase()}`;
      const list = grouped.get(k) || [];
      list.push(r);
      grouped.set(k, list);
    });
    grouped.forEach((list) => {
      const sorted = [...list].sort((a, b) => a.dateISO.localeCompare(b.dateISO));
      sorted.forEach((entry, idx) => {
        if (idx === 0) {
          map[entry.id] = null;
        } else {
          const prev = sorted[idx - 1];
          const diff = entry.mark - prev.mark;
          const sign = diff > 0 ? '+' : '';
          map[entry.id] = `${sign}${Number(diff.toFixed(2))} ${entry.unit}`;
        }
      });
    });
    return map;
  }, [records]);

  const podiumHighlights = useMemo(
    () => records.filter((r) => Boolean(deltaById[r.id])).slice(0, 3),
    [records, deltaById]
  );

  const addRecord = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parsePositiveNumber(markRaw, 0);
    if (!athlete.trim() || !exercise.trim() || val <= 0) return;
    setRecords((prev) => [
      {
        id: `pr_${Date.now()}`,
        athlete: athlete.trim(),
        exercise: exercise.trim(),
        category,
        mark: val,
        unit,
        dateISO: new Date().toISOString().slice(0, 10),
      },
      ...prev,
    ]);
    setShowAdd(false);
  };

  const cardCls = 'sp-modern-shell text-[var(--sp-text)]';
  const subCls = isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputCls = isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900';

  return (
    <div className="space-y-4">
      {/* Top Podium Showcase + Controls */}
      <div className={`rounded-2xl border p-4 space-y-4 ${cardCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold">Muro de Récords & PRs</h2>
              <p className={`text-xs ${mutedCls} tabular-nums`}>
                {activeInstitution.name} · {records.length} marcas registradas · {athleteSuggestions.length} deportistas
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                exportCsvFile('marcas_personales.csv', [
                  ['Deportista', 'Prueba', 'Categoría', 'Marca', 'Unidad', 'Fecha', 'Delta'],
                  ...filtered.map((r) => [r.athlete, r.exercise, r.category, r.mark, r.unit, r.dateISO, deltaById[r.id] || 'Base']),
                ])
              }
              className={`px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-50'
              }`}
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
            <button
              type="button"
              onClick={() => setShowAdd((s) => !s)}
              className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> {showAdd ? 'Cerrar' : 'Registrar PR'}
            </button>
          </div>
        </div>

        {/* Top PR Improvements Podium */}
        {podiumHighlights.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {podiumHighlights.map((item, idx) => (
              <div key={item.id} className={`rounded-xl border p-3 flex items-center justify-between gap-2 ${subCls}`}>
                <div className="min-w-0">
                  <p className="text-[10px] font-mono font-bold uppercase text-amber-500">
                    #{idx + 1} Mejora Reciente · {item.category}
                  </p>
                  <p className="font-bold text-xs truncate">{item.athlete}</p>
                  <p className={`text-[11px] truncate ${mutedCls}`}>{item.exercise}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono text-base font-extrabold tabular-nums">
                    {item.mark} {item.unit}
                  </p>
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-500 tabular-nums">
                    <TrendingUp className="w-3 h-3" /> {deltaById[item.id]}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showAdd && (
        <form onSubmit={addRecord} className={`rounded-2xl border p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end text-xs ${cardCls}`}>
          <div className="md:col-span-3">
            <label className={`block mb-1 font-semibold ${mutedCls}`}>Deportista</label>
            <input list="pr-athlete-list" value={athlete} onChange={(e) => setAthlete(e.target.value)} className={`w-full px-3 py-2 rounded-xl border ${inputCls}`} />
            <datalist id="pr-athlete-list">
              {athleteSuggestions.map((n) => (
                <option key={n} value={n} />
              ))}
            </datalist>
          </div>
          <div className="md:col-span-3">
            <label className={`block mb-1 font-semibold ${mutedCls}`}>Prueba</label>
            <input type="text" value={exercise} onChange={(e) => setExercise(e.target.value)} className={`w-full px-3 py-2 rounded-xl border ${inputCls}`} />
          </div>
          <div className="md:col-span-2">
            <label className={`block mb-1 font-semibold ${mutedCls}`}>Categoría</label>
            <select value={category} onChange={(e) => setCategory(e.target.value as PrCategory)} className={`w-full px-2.5 py-2 rounded-xl border ${inputCls}`}>
              <option value="Fuerza">Fuerza</option>
              <option value="Velocidad">Velocidad</option>
              <option value="Salto">Salto</option>
              <option value="Resistencia">Resistencia</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className={`block mb-1 font-semibold ${mutedCls}`}>Marca</label>
            <input type="number" step="0.01" min="0.01" value={markRaw} onChange={(e) => setMarkRaw(e.target.value)} className={`w-full px-3 py-2 rounded-xl border font-mono tabular-nums ${inputCls}`} />
          </div>
          <div className="md:col-span-1">
            <label className={`block mb-1 font-semibold ${mutedCls}`}>Unidad</label>
            <select value={unit} onChange={(e) => setUnit(e.target.value as PersonalRecordEntry['unit'])} className={`w-full px-2 py-2 rounded-xl border ${inputCls}`}>
              <option value="kg">kg</option>
              <option value="s">s</option>
              <option value="cm">cm</option>
              <option value="m">m</option>
              <option value="reps">reps</option>
            </select>
          </div>
          <div className="md:col-span-1">
            <button type="submit" className="w-full py-2 rounded-xl bg-amber-600 text-white font-bold cursor-pointer">
              Guardar
            </button>
          </div>
        </form>
      )}

      {/* Category Filter Ribbon + Comparative Table */}
      <div className="flex flex-wrap gap-2">
        {(['Todas', 'Fuerza', 'Velocidad', 'Salto', 'Resistencia'] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCatFilter(cat)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer whitespace-nowrap ${
              catFilter === cat
                ? 'bg-amber-600 text-white border-amber-600'
                : isDark
                ? 'border-slate-700 text-slate-300'
                : 'border-slate-300 text-slate-600'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className={`rounded-2xl border overflow-hidden ${cardCls}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className={`border-b uppercase text-[10px] ${isDark ? 'border-slate-800 bg-slate-950/50' : 'border-slate-200 bg-slate-50'} ${mutedCls}`}>
                <th className="py-3 px-4">Deportista</th>
                <th className="py-3 px-4">Prueba</th>
                <th className="py-3 px-4">Categoría</th>
                <th className="py-3 px-4">Marca</th>
                <th className="py-3 px-4">Evolución</th>
                <th className="py-3 px-4">Fecha</th>
                <th className="py-3 px-4 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-200'}`}>
              {filtered.map((r) => {
                const delta = deltaById[r.id];
                const isTimeImproved = r.unit === 's' && delta?.startsWith('-');
                const isScoreImproved = r.unit !== 's' && delta?.startsWith('+');
                const goodDelta = isTimeImproved || isScoreImproved;
                return (
                  <tr key={r.id}>
                    <td className="py-3 px-4 font-semibold">{r.athlete}</td>
                    <td className={`py-3 px-4 ${mutedCls}`}>{r.exercise}</td>
                    <td className="py-3 px-4">{r.category}</td>
                    <td className="py-3 px-4 font-mono font-bold tabular-nums">{r.mark} {r.unit}</td>
                    <td className="py-3 px-4 tabular-nums">
                      {delta ? (
                        <span className={`px-2 py-0.5 rounded-md font-semibold ${goodDelta ? 'bg-emerald-500/15 text-emerald-500' : 'bg-amber-500/15 text-amber-500'}`}>
                          {delta}
                        </span>
                      ) : (
                        <span className={mutedCls}>Marca base</span>
                      )}
                    </td>
                    <td className={`py-3 px-4 font-mono tabular-nums ${mutedCls}`}>{r.dateISO}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setRecords((prev) => prev.filter((item) => item.id !== r.id))}
                        aria-label="Eliminar marca"
                        className="p-1.5 rounded text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   4. Convocatorias, Citaciones & Dorsales (convocatorias_citaciones)
   (Conservado para compatibilidad interna si algún bloque lo referencia)
   ============================================================================ */
type CallupStatus = 'Confirmado' | 'Pendiente' | 'Baja';

interface CallupPlayer {
  id: string;
  name: string;
  dorsal: number;
  position: string;
  status: CallupStatus;
}

interface CallupMeta {
  matchTitle: string;
  dateTime: string;
  venue: string;
  meetingPoint: string;
}

const DEFAULT_CALLUP_PLAYERS: CallupPlayer[] = [];

export const ConvocatoriasCitacionesView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { activeInstitution, user, effectiveRole, moduleItems } = useSportPro();
  const { persons } = useCentralPersonasRegistry(activeInstitution.id, user, effectiveRole, moduleItems);
  const storageKey = `sp_convocatorias_v1_${scopeKey}`;
  const [meta, setMeta] = useState<CallupMeta>(() =>
    readLocal(`${storageKey}_meta`, {
      matchTitle: '',
      dateTime: '',
      venue: '',
      meetingPoint: '',
    })
  );
  const [players, setPlayers] = useState<CallupPlayer[]>(() =>
    readLocal(`${storageKey}_players`, DEFAULT_CALLUP_PLAYERS)
  );
  const [playerName, setPlayerName] = useState('');
  const [dorsalRaw, setDorsalRaw] = useState('14');
  const [position, setPosition] = useState('Titular');
  const [copiedNotice, setCopiedNotice] = useState(false);

  useEffect(() => {
    writeLocal(`${storageKey}_meta`, meta);
  }, [storageKey, meta]);

  useEffect(() => {
    writeLocal(`${storageKey}_players`, players);
  }, [storageKey, players]);

  const addPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerName.trim()) return;
    const dorsal = Math.max(1, Math.round(parsePositiveNumber(dorsalRaw, 1)));
    setPlayers((prev) => [
      ...prev,
      { id: `cp_${Date.now()}`, name: playerName.trim(), dorsal, position: position.trim() || 'Citado', status: 'Pendiente' },
    ]);
    setPlayerName('');
    setDorsalRaw(String(dorsal + 1));
  };

  const cycleStatus = (id: string) => {
    const order: CallupStatus[] = ['Confirmado', 'Pendiente', 'Baja'];
    setPlayers((prev) =>
      prev.map((p) => (p.id === id ? { ...p, status: order[(order.indexOf(p.status) + 1) % order.length] } : p))
    );
  };

  const copySummary = async () => {
    const lines = [
      `CITACIÓN OFICIAL - ${activeInstitution.name}`,
      meta.matchTitle,
      `Horario: ${meta.dateTime}`,
      `Sede: ${meta.venue} (${meta.meetingPoint})`,
      '',
      ...players.slice().sort((a, b) => a.dorsal - b.dorsal).map((p) => `#${p.dorsal} ${p.name} (${p.position}) - [${p.status}]`),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 2400);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-5">
      <CrimsonSectionBanner
        title="Convocatorias, Citaciones & Dorsales"
        subtitle={`${activeInstitution.name} · Nómina oficial de partido, dorsales y confirmación`}
        icon={<ListChecks className="w-5 h-5" />}
        helpId="convocatorias_citaciones"
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <BulkImportButton
              moduleId="equipos_convocatorias"
              alternateModuleIds={['equipos_convocatorias', 'partidos']}
              variant="banner"
            />
            <button
              type="button"
              onClick={() => void copySummary()}
              className="px-3 py-1.5 rounded-xl bg-black/35 border border-white/25 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              {copiedNotice ? 'Citación copiada' : 'Copiar WhatsApp'}
            </button>
          </div>
        }
      />

      <div className="sp-card p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
        <input type="text" value={meta.matchTitle} onChange={(e) => setMeta({ ...meta, matchTitle: e.target.value })} className="sp-input text-xs" />
        <input type="text" value={meta.dateTime} onChange={(e) => setMeta({ ...meta, dateTime: e.target.value })} className="sp-input text-xs" />
      </div>

      <form onSubmit={addPlayer} className="sp-card p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
        <div className="md:col-span-5">
          <input list="callup-persons-list" value={playerName} onChange={(e) => setPlayerName(e.target.value)} placeholder="Deportista" className="sp-input text-xs" />
          <datalist id="callup-persons-list">
            {persons.slice(0, 25).map((p) => <option key={p.id} value={p.fullName} />)}
          </datalist>
        </div>
        <div className="md:col-span-2">
          <input type="number" min="1" max="99" value={dorsalRaw} onChange={(e) => setDorsalRaw(e.target.value)} className="sp-input text-xs tabular-nums" />
        </div>
        <div className="md:col-span-3">
          <input type="text" value={position} onChange={(e) => setPosition(e.target.value)} className="sp-input text-xs" />
        </div>
        <div className="md:col-span-2">
          <button type="submit" className="w-full px-3 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer">Citar</button>
        </div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {players.slice().sort((a, b) => a.dorsal - b.dorsal).map((p) => (
          <div key={p.id} className="sp-card p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="h-9 w-9 rounded-xl bg-rose-600/15 border border-rose-500/30 text-rose-400 font-display font-extrabold text-sm flex items-center justify-center tabular-nums shrink-0">
                {p.dorsal}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold truncate">{p.name}</p>
                <p className="text-xs text-[var(--sp-text-muted)] truncate">{p.position}</p>
              </div>
            </div>
            <button type="button" onClick={() => cycleStatus(p.id)} className="px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer">
              {p.status}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   5. Mantenimiento Preventivo & Órdenes (mantenimiento_preventivo)
   Diseño único: Kanban Técnico de 3 Columnas (Abierta / En Curso / Resuelta)
   ============================================================================ */
type MaintenancePriority = 'Crítica' | 'Alta' | 'Normal';
type MaintenanceStatus = 'Abierta' | 'En Curso' | 'Resuelta';

interface WorkOrder {
  id: string;
  asset: string;
  issue: string;
  priority: MaintenancePriority;
  status: MaintenanceStatus;
  estimatedCostARS: number;
  createdDate: string;
}

const DEFAULT_ORDERS: WorkOrder[] = [];

const MantenimientoPreventivoView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { activeInstitution, theme } = useSportPro();
  const isDark = theme === 'dark';
  const storageKey = `sp_maintenance_v1_${scopeKey}`;
  const [orders, setOrders] = useState<WorkOrder[]>(() => readLocal(storageKey, DEFAULT_ORDERS));
  const [priorityFilter, setPriorityFilter] = useState<'Todas' | MaintenancePriority>('Todas');
  const [showAdd, setShowAdd] = useState(false);

  const [asset, setAsset] = useState('');
  const [issue, setIssue] = useState('');
  const [priority, setPriority] = useState<MaintenancePriority>('Alta');
  const [costRaw, setCostRaw] = useState('45000');

  useEffect(() => {
    writeLocal(storageKey, orders);
  }, [storageKey, orders]);

  const filtered = useMemo(
    () => (priorityFilter === 'Todas' ? orders : orders.filter((o) => o.priority === priorityFilter)),
    [orders, priorityFilter]
  );

  const addOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!asset.trim() || !issue.trim()) return;
    setOrders((prev) => [
      {
        id: `wo_${Date.now()}`,
        asset: asset.trim(),
        issue: issue.trim(),
        priority,
        status: 'Abierta',
        estimatedCostARS: Math.round(parsePositiveNumber(costRaw, 0)),
        createdDate: new Date().toISOString().slice(0, 10),
      },
      ...prev,
    ]);
    setAsset('');
    setIssue('');
    setShowAdd(false);
  };

  const advanceStatus = (id: string) => {
    const order: MaintenanceStatus[] = ['Abierta', 'En Curso', 'Resuelta'];
    setOrders((prev) =>
      prev.map((o) =>
        o.id === id ? { ...o, status: order[(order.indexOf(o.status) + 1) % order.length] } : o
      )
    );
  };

  const cardCls = 'sp-modern-shell text-[var(--sp-text)]';
  const subCls = isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputCls = isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900';
  const pendingBudget = orders.filter((o) => o.status !== 'Resuelta').reduce((acc, o) => acc + o.estimatedCostARS, 0);

  return (
    <div className="space-y-4">
      <div className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500">
            <Wrench className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold">Tablero Kanban de Mantenimiento</h2>
            <p className={`text-xs ${mutedCls} tabular-nums`}>
              {activeInstitution.name} · Presupuesto abierto: ARS$ {pendingBudget.toLocaleString('es-AR')}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(['Todas', 'Crítica', 'Alta', 'Normal'] as const).map((pr) => (
            <button
              key={pr}
              type="button"
              onClick={() => setPriorityFilter(pr)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                priorityFilter === pr
                  ? 'bg-amber-600 text-white border-amber-600'
                  : isDark
                  ? 'border-slate-700 text-slate-300'
                  : 'border-slate-300 text-slate-600'
              }`}
            >
              {pr}
            </button>
          ))}
          <button
            type="button"
            onClick={() =>
              exportCsvFile('ordenes_mantenimiento.csv', [
                ['Equipo / Zona', 'Detalle', 'Prioridad', 'Estado', 'Costo ARS', 'Fecha'],
                ...filtered.map((o) => [o.asset, o.issue, o.priority, o.status, o.estimatedCostARS, o.createdDate]),
              ])
            }
            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
              isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> {showAdd ? 'Cerrar' : 'Nueva Orden'}
          </button>
        </div>
      </div>

      {showAdd && (
        <form onSubmit={addOrder} className={`rounded-2xl border p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end text-xs ${cardCls}`}>
          <div className="md:col-span-3">
            <label className={`block mb-1 font-semibold ${mutedCls}`}>Sector o máquina</label>
            <input type="text" required value={asset} onChange={(e) => setAsset(e.target.value)} placeholder="Cancha Auxiliar 2" className={`w-full px-3 py-2 rounded-xl border ${inputCls}`} />
          </div>
          <div className="md:col-span-4">
            <label className={`block mb-1 font-semibold ${mutedCls}`}>Trabajo requerido</label>
            <input type="text" required value={issue} onChange={(e) => setIssue(e.target.value)} placeholder="Descripción técnica" className={`w-full px-3 py-2 rounded-xl border ${inputCls}`} />
          </div>
          <div className="md:col-span-2">
            <label className={`block mb-1 font-semibold ${mutedCls}`}>Prioridad</label>
            <select value={priority} onChange={(e) => setPriority(e.target.value as MaintenancePriority)} className={`w-full px-2.5 py-2 rounded-xl border ${inputCls}`}>
              <option value="Crítica">Crítica</option>
              <option value="Alta">Alta</option>
              <option value="Normal">Normal</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className={`block mb-1 font-semibold ${mutedCls}`}>Costo Est. ARS$</label>
            <input type="number" min="0" value={costRaw} onChange={(e) => setCostRaw(e.target.value)} className={`w-full px-3 py-2 rounded-xl border font-mono tabular-nums ${inputCls}`} />
          </div>
          <div className="md:col-span-1">
            <button type="submit" className="w-full py-2 rounded-xl bg-amber-600 text-white font-bold cursor-pointer">
              Crear
            </button>
          </div>
        </form>
      )}

      {/* 3-Column Kanban */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {(['Abierta', 'En Curso', 'Resuelta'] as MaintenanceStatus[]).map((colStatus) => {
          const colItems = filtered.filter((o) => o.status === colStatus);
          const colBudget = colItems.reduce((a, b) => a + b.estimatedCostARS, 0);
          return (
            <div key={colStatus} className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold">{colStatus} ({colItems.length})</h3>
                <span className={`font-mono text-[11px] font-bold tabular-nums ${mutedCls}`}>
                  ARS$ {colBudget.toLocaleString('es-AR')}
                </span>
              </div>

              <div className="space-y-2.5">
                {colItems.map((o) => (
                  <div
                    key={o.id}
                    className={`rounded-xl border border-l-4 p-3 space-y-2 text-xs ${subCls} ${
                      o.priority === 'Crítica'
                        ? 'border-l-rose-500'
                        : o.priority === 'Alta'
                        ? 'border-l-amber-500'
                        : 'border-l-sky-500'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-bold">{o.asset}</p>
                      <button
                        type="button"
                        onClick={() => setOrders((prev) => prev.filter((item) => item.id !== o.id))}
                        aria-label="Eliminar orden"
                        className="p-1 rounded text-rose-500 hover:bg-rose-500/10 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className={mutedCls}>{o.issue}</p>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="font-mono font-bold tabular-nums">
                        ARS$ {o.estimatedCostARS.toLocaleString('es-AR')}
                      </span>
                      <button
                        type="button"
                        onClick={() => advanceStatus(o.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                          isDark ? 'border-slate-700 hover:border-amber-500' : 'border-slate-300 hover:border-amber-500'
                        }`}
                      >
                        Avanzar Fase →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ============================================================================
   6. Viáticos, Fondo Común & Rendiciones (viaticos_rendiciones)
   Diseño único: Split Sobre de Gira (Fondo & Quemado) + Cartilla de Aprobación
   ============================================================================ */
type ExpenseCategory = 'Transporte' | 'Alojamiento' | 'Alimentación' | 'Inscripción' | 'Otros';
type ExpenseStatus = 'Aprobado' | 'Reembolsado' | 'Pendiente' | 'Rechazado';

interface ExpenseReceipt {
  id: string;
  concept: string;
  category: ExpenseCategory;
  responsible: string;
  amountARS: number;
  status: ExpenseStatus;
  dateISO: string;
}

const DEFAULT_RECEIPTS: ExpenseReceipt[] = [];

const ViaticosRendicionesView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { activeInstitution, user, theme } = useSportPro();
  const isDark = theme === 'dark';
  const storageKey = `sp_viaticos_v1_${scopeKey}`;
  const [fundRaw, setFundRaw] = useState<string>(() => readLocal(`${storageKey}_fund`, '0'));
  const [receipts, setReceipts] = useState<ExpenseReceipt[]>(() => readLocal(`${storageKey}_receipts`, DEFAULT_RECEIPTS));
  const [concept, setConcept] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Transporte');
  const [responsible, setResponsible] = useState(user?.displayName || '');
  const [amountRaw, setAmountRaw] = useState('0');

  useEffect(() => {
    writeLocal(`${storageKey}_fund`, fundRaw);
  }, [storageKey, fundRaw]);

  useEffect(() => {
    writeLocal(`${storageKey}_receipts`, receipts);
  }, [storageKey, receipts]);

  const fundARS = Math.round(parsePositiveNumber(fundRaw, 0));
  const committedARS = receipts.filter((r) => r.status !== 'Rechazado').reduce((acc, r) => acc + r.amountARS, 0);
  const remainingARS = fundARS - committedARS;
  const burnPct = fundARS > 0 ? Math.min(100, Math.round((committedARS / fundARS) * 100)) : 0;

  const addReceipt = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Math.round(parsePositiveNumber(amountRaw, 0));
    if (!concept.trim() || amount <= 0) return;
    setReceipts((prev) => [
      {
        id: `ex_${Date.now()}`,
        concept: concept.trim(),
        category,
        responsible: responsible.trim() || 'Staff',
        amountARS: amount,
        status: 'Pendiente',
        dateISO: new Date().toISOString().slice(0, 10),
      },
      ...prev,
    ]);
    setConcept('');
  };

  const setStatus = (id: string, status: ExpenseStatus) => {
    setReceipts((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
  };

  const cardCls = 'sp-modern-shell text-[var(--sp-text)]';
  const subCls = isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputCls = isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left 4: Trip Cash Envelope & Budget Burn */}
      <div className="lg:col-span-4 space-y-4">
        <div className={`rounded-2xl border p-5 space-y-4 ${cardCls}`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-500">
              <Banknote className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold">Sobre de Viáticos & Gira</h2>
              <p className={`text-xs ${mutedCls}`}>{activeInstitution.name}</p>
            </div>
          </div>

          <div className={`rounded-xl border p-3.5 space-y-2 ${subCls}`}>
            <div className="flex justify-between items-baseline">
              <span className={`text-xs ${mutedCls}`}>Saldo Disponible</span>
              <span className={`font-mono text-xl font-extrabold tabular-nums ${remainingARS >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                ARS$ {remainingARS.toLocaleString('es-AR')}
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-500/20 overflow-hidden">
              <div
                className={`h-full transition-all ${burnPct > 90 ? 'bg-rose-500' : 'bg-emerald-500'}`}
                style={{ width: `${burnPct}%` }}
              />
            </div>
            <div className={`flex justify-between text-[11px] font-mono tabular-nums ${mutedCls}`}>
              <span>Rendido: ${committedARS.toLocaleString('es-AR')}</span>
              <span>{burnPct}% usado</span>
            </div>
          </div>

          <div className="text-xs space-y-1">
            <label className={`block font-semibold ${mutedCls}`}>Fondo Asignado Base (ARS$)</label>
            <input
              type="number"
              min="0"
              value={fundRaw}
              onChange={(e) => setFundRaw(e.target.value)}
              className={`w-full px-3 py-2 rounded-xl border font-mono font-bold tabular-nums ${inputCls}`}
            />
          </div>

          <button
            type="button"
            onClick={() =>
              exportCsvFile('rendicion_viaticos.csv', [
                ['Concepto', 'Categoría', 'Responsable', 'Monto ARS', 'Estado', 'Fecha'],
                ...receipts.map((r) => [r.concept, r.category, r.responsible, r.amountARS, r.status, r.dateISO]),
              ])
            }
            className={`w-full py-2 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
              isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Download className="w-3.5 h-3.5" /> Exportar Rendición CSV
          </button>
        </div>

        {/* Add Receipt */}
        <form onSubmit={addReceipt} className={`rounded-2xl border p-4 space-y-2.5 text-xs ${cardCls}`}>
          <h3 className="font-display text-sm font-bold">Cargar Comprobante</h3>
          <input
            type="text"
            required
            value={concept}
            onChange={(e) => setConcept(e.target.value)}
            placeholder="Concepto del ticket o factura"
            className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
          />
          <div className="grid grid-cols-2 gap-2">
            <select value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)} className={`px-2.5 py-2 rounded-xl border ${inputCls}`}>
              <option value="Transporte">Transporte</option>
              <option value="Alojamiento">Alojamiento</option>
              <option value="Alimentación">Alimentación</option>
              <option value="Inscripción">Inscripción</option>
              <option value="Otros">Otros</option>
            </select>
            <input type="number" min="1" value={amountRaw} onChange={(e) => setAmountRaw(e.target.value)} className={`px-3 py-2 rounded-xl border font-mono tabular-nums ${inputCls}`} />
          </div>
          <input type="text" value={responsible} onChange={(e) => setResponsible(e.target.value)} placeholder="Responsable" className={`w-full px-3 py-2 rounded-xl border ${inputCls}`} />
          <button type="submit" className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer">
            Registrar Ticket
          </button>
        </form>
      </div>

      {/* Right 8: Approval Passbook */}
      <div className={`lg:col-span-8 rounded-2xl border p-5 space-y-3 text-xs ${cardCls}`}>
        <h3 className="font-display text-sm font-bold">Rendiciones & Sellos de Aprobación ({receipts.length})</h3>
        <div className="space-y-2.5">
          {receipts.map((r) => (
            <div key={r.id} className={`rounded-xl border p-3.5 flex flex-wrap items-center justify-between gap-3 ${subCls}`}>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold">{r.concept}</p>
                <p className={`${mutedCls} mt-0.5`}>
                  {r.category} · {r.responsible} · <span className="font-mono tabular-nums">{r.dateISO}</span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <span className="text-sm font-mono font-extrabold tabular-nums mr-2">
                  ARS$ {r.amountARS.toLocaleString('es-AR')}
                </span>
                {(['Pendiente', 'Aprobado', 'Reembolsado', 'Rechazado'] as ExpenseStatus[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatus(r.id, st)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                      r.status === st
                        ? st === 'Reembolsado' || st === 'Aprobado'
                          ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-500'
                          : st === 'Rechazado'
                          ? 'bg-rose-500/20 border-rose-500/50 text-rose-500'
                          : 'bg-amber-500/20 border-amber-500/50 text-amber-500'
                        : isDark
                        ? 'border-slate-700 text-slate-400'
                        : 'border-slate-300 text-slate-500'
                    }`}
                  >
                    {st}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setReceipts((prev) => prev.filter((item) => item.id !== r.id))}
                  aria-label="Eliminar comprobante"
                  className="p-1.5 rounded text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   7. Bolsa de Equipamiento & Trueque (bolsa_equipamiento)
   Diseño único: Vitrina Marketplace con Filtros por Modalidad y Categoría
   ============================================================================ */
type GearCategory =
  | 'Botines y Calzado'
  | 'Indumentaria'
  | 'Raquetas y Paletas'
  | 'Protecciones'
  | 'Accesorios';
type GearMode = 'Venta' | 'Trueque' | 'Donación';

interface GearListing {
  id: string;
  title: string;
  category: GearCategory;
  mode: GearMode;
  condition: string;
  priceOrTrade: string;
  owner: string;
  reserved: boolean;
}

const DEFAULT_GEAR: GearListing[] = [];

const BolsaEquipamientoView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { activeInstitution, user, theme } = useSportPro();
  const isDark = theme === 'dark';
  const storageKey = `sp_gear_v1_${scopeKey}`;
  const [listings, setListings] = useState<GearListing[]>(() => readLocal(storageKey, DEFAULT_GEAR));
  const [catFilter, setCatFilter] = useState<'Todas' | GearCategory>('Todas');
  const [modeFilter, setModeFilter] = useState<'Todas' | GearMode>('Todas');
  const [showPublish, setShowPublish] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<GearCategory>('Botines y Calzado');
  const [mode, setMode] = useState<GearMode>('Venta');
  const [condition, setCondition] = useState('Excelente estado');
  const [priceOrTrade, setPriceOrTrade] = useState('ARS$ 35.000');

  useEffect(() => {
    writeLocal(storageKey, listings);
  }, [storageKey, listings]);

  const filtered = useMemo(
    () =>
      listings.filter(
        (l) =>
          (catFilter === 'Todas' || l.category === catFilter) &&
          (modeFilter === 'Todas' || l.mode === modeFilter)
      ),
    [listings, catFilter, modeFilter]
  );

  const addListing = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setListings((prev) => [
      {
        id: `gr_${Date.now()}`,
        title: title.trim(),
        category,
        mode,
        condition: condition.trim() || 'Buen estado',
        priceOrTrade: priceOrTrade.trim() || (mode === 'Donación' ? 'Sin cargo' : 'A convenir'),
        owner: user?.displayName || 'Socio Verificado',
        reserved: false,
      },
      ...prev,
    ]);
    setTitle('');
    setShowPublish(false);
  };

  const cardCls = 'sp-modern-shell text-[var(--sp-text)]';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputCls = isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900';

  return (
    <div className="space-y-4">
      {/* Marketplace Top Shelf */}
      <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-500">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold">Vitrina Circular de Equipamiento</h2>
              <p className={`text-xs ${mutedCls} tabular-nums`}>
                {activeInstitution.name} · {listings.filter((l) => !l.reserved).length} disponibles · {listings.filter((l) => l.reserved).length} reservados
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowPublish((v) => !v)}
            className="px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> {showPublish ? 'Cerrar' : 'Publicar Artículo'}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap gap-1.5">
            {(['Todas', 'Venta', 'Trueque', 'Donación'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setModeFilter(m)}
                className={`px-3 py-1 rounded-lg border font-semibold cursor-pointer ${
                  modeFilter === m
                    ? 'bg-cyan-600 text-white border-cyan-600'
                    : isDark
                    ? 'border-slate-700 text-slate-300'
                    : 'border-slate-300 text-slate-600'
                }`}
              >
                {m === 'Todas' ? 'Todas las modalidades' : m}
              </button>
            ))}
          </div>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value as 'Todas' | GearCategory)}
            className={`px-3 py-1.5 rounded-lg border font-semibold ${inputCls}`}
          >
            <option value="Todas">Todas las categorías</option>
            <option value="Botines y Calzado">Botines y Calzado</option>
            <option value="Indumentaria">Indumentaria</option>
            <option value="Raquetas y Paletas">Raquetas y Paletas</option>
            <option value="Protecciones">Protecciones</option>
            <option value="Accesorios">Accesorios</option>
          </select>
        </div>
      </div>

      {showPublish && (
        <form onSubmit={addListing} className={`rounded-2xl border p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end text-xs ${cardCls}`}>
          <div className="md:col-span-4">
            <label className={`block mb-1 font-semibold ${mutedCls}`}>Artículo deportivo</label>
            <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Canilleras fibra de carbono Talle M" className={`w-full px-3 py-2 rounded-xl border ${inputCls}`} />
          </div>
          <div className="md:col-span-2">
            <label className={`block mb-1 font-semibold ${mutedCls}`}>Categoría</label>
            <select value={category} onChange={(e) => setCategory(e.target.value as GearCategory)} className={`w-full px-2.5 py-2 rounded-xl border ${inputCls}`}>
              <option value="Botines y Calzado">Botines y Calzado</option>
              <option value="Indumentaria">Indumentaria</option>
              <option value="Raquetas y Paletas">Raquetas y Paletas</option>
              <option value="Protecciones">Protecciones</option>
              <option value="Accesorios">Accesorios</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className={`block mb-1 font-semibold ${mutedCls}`}>Modalidad</label>
            <select value={mode} onChange={(e) => setMode(e.target.value as GearMode)} className={`w-full px-2.5 py-2 rounded-xl border ${inputCls}`}>
              <option value="Venta">Venta</option>
              <option value="Trueque">Trueque</option>
              <option value="Donación">Donación</option>
            </select>
          </div>
          <div className="md:col-span-3">
            <label className={`block mb-1 font-semibold ${mutedCls}`}>Valor / Condición</label>
            <input type="text" value={priceOrTrade} onChange={(e) => setPriceOrTrade(e.target.value)} className={`w-full px-3 py-2 rounded-xl border ${inputCls}`} />
          </div>
          <div className="md:col-span-1">
            <button type="submit" className="w-full py-2 rounded-xl bg-cyan-600 text-white font-bold cursor-pointer">
              Subir
            </button>
          </div>
        </form>
      )}

      {/* Marketplace Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((item) => (
          <div key={item.id} className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${cardCls}`}>
            <div>
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span
                  className={`px-2 py-0.5 rounded font-bold ${
                    item.mode === 'Donación'
                      ? 'bg-emerald-500/15 text-emerald-500'
                      : item.mode === 'Trueque'
                      ? 'bg-amber-500/15 text-amber-500'
                      : 'bg-sky-500/15 text-sky-500'
                  }`}
                >
                  {item.mode}
                </span>
                <span className={mutedCls}>{item.category}</span>
              </div>
              <h4 className="mt-2.5 text-sm font-bold leading-snug">{item.title}</h4>
              <p className={`text-xs mt-1 ${mutedCls}`}>{item.condition}</p>
              <p className="text-sm font-mono font-extrabold text-emerald-500 mt-2">{item.priceOrTrade}</p>
              <p className={`text-[11px] mt-1 ${mutedCls}`}>Publica: {item.owner}</p>
            </div>
            <div className={`flex items-center justify-between gap-2 pt-3 border-t ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
              <button
                type="button"
                onClick={() =>
                  setListings((prev) =>
                    prev.map((l) => (l.id === item.id ? { ...l, reserved: !l.reserved } : l))
                  )
                }
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                  item.reserved
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-500'
                    : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500'
                }`}
              >
                {item.reserved ? 'Reservado ✓' : 'Reservar'}
              </button>
              <button
                type="button"
                onClick={() => setListings((prev) => prev.filter((l) => l.id !== item.id))}
                aria-label="Eliminar publicación"
                className="p-1.5 rounded text-rose-500 hover:bg-rose-500/10 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   8. Radar de Asistencia & Retención (radar_retencion)
   Diseño único: Master-Detail Radar (Segmentos de Riesgo + Estudio WhatsApp)
   ============================================================================ */
type OutreachStatus = 'Sin contactar' | 'WhatsApp enviado' | 'Llamado realizado' | 'Plan / Beca ofrecida';

interface RetentionRow {
  id: string;
  name: string;
  discipline: string;
  daysInactive: number;
  attendancePct: number;
}

const FALLBACK_RETENTION: RetentionRow[] = [];

const RadarRetencionView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { activeInstitution, user, effectiveRole, moduleItems, theme } = useSportPro();
  const isDark = theme === 'dark';
  const { persons } = useCentralPersonasRegistry(activeInstitution.id, user, effectiveRole, moduleItems);
  const storageKey = `sp_retention_v1_${scopeKey}`;
  const [thresholdDays, setThresholdDays] = useState<number>(() => readLocal(`${storageKey}_threshold`, 14));
  const [outreachMap, setOutreachMap] = useState<Record<string, OutreachStatus>>(() => readLocal(`${storageKey}_outreach`, {}));
  const [riskFilter, setRiskFilter] = useState<'Todos' | 'Alto' | 'Medio' | 'Estable'>('Todos');
  const [selectedId, setSelectedId] = useState<string>('');
  const [copiedId, setCopiedId] = useState(false);

  useEffect(() => {
    writeLocal(`${storageKey}_threshold`, thresholdDays);
  }, [storageKey, thresholdDays]);

  useEffect(() => {
    writeLocal(`${storageKey}_outreach`, outreachMap);
  }, [storageKey, outreachMap]);

  const rosterRows = useMemo<RetentionRow[]>(() => {
    if (persons.length === 0) return FALLBACK_RETENTION;
    return persons.slice(0, 18).map((p) => ({
      id: p.id,
      name: p.fullName,
      discipline: p.primaryDiscipline || p.profileKind,
      daysInactive: 0,
      attendancePct: 0,
    }));
  }, [persons]);

  const enriched = useMemo(
    () =>
      rosterRows.map((row) => {
        const risk: 'Alto' | 'Medio' | 'Estable' =
          row.daysInactive >= thresholdDays
            ? 'Alto'
            : row.daysInactive >= Math.max(5, Math.round(thresholdDays * 0.55))
            ? 'Medio'
            : 'Estable';
        return {
          ...row,
          risk,
          outreach: outreachMap[row.id] || 'Sin contactar',
        };
      }),
    [rosterRows, thresholdDays, outreachMap]
  );

  const visible = useMemo(
    () => (riskFilter === 'Todos' ? enriched : enriched.filter((r) => r.risk === riskFilter)),
    [enriched, riskFilter]
  );

  const activeRow = visible.find((r) => r.id === selectedId) || visible[0];

  const setOutreach = (id: string, status: OutreachStatus) => {
    setOutreachMap((prev) => ({ ...prev, [id]: status }));
  };

  const cardCls = 'sp-modern-shell text-[var(--sp-text)]';
  const subCls = isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  const scriptText = activeRow
    ? `Hola ${activeRow.name.split(' ')[0]}, ¿cómo estás? Te escribimos desde ${activeInstitution.name} (${activeRow.discipline}) porque notamos que hace ${activeRow.daysInactive} días no nos vemos en sede. ¿Querés coordinar un turno de recuperación o ajustar tus horarios esta semana?`
    : '';

  return (
    <div className="space-y-4">
      {/* Top Sensitivity Radar Controls */}
      <div className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-500">
            <Radar className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold">Radar de Retención & Seguimiento</h2>
            <p className={`text-xs ${mutedCls} tabular-nums`}>
              Umbral crítico: {thresholdDays} días · {enriched.filter((r) => r.risk === 'Alto').length} en riesgo alto
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs">
            <span className={mutedCls}>Sensibilidad:</span>
            <input
              type="range"
              min={5}
              max={30}
              value={thresholdDays}
              onChange={(e) => setThresholdDays(Number(e.target.value))}
              className="w-32 accent-rose-600 cursor-pointer"
            />
            <span className="font-mono font-bold text-rose-500 tabular-nums">{thresholdDays}d</span>
          </div>
          <button
            type="button"
            onClick={() =>
              exportCsvFile('radar_retencion.csv', [
                ['Socio/Deportista', 'Disciplina', 'Días sin asistir', 'Asistencia %', 'Riesgo', 'Acción'],
                ...visible.map((r) => [r.name, r.discipline, r.daysInactive, r.attendancePct, r.risk, r.outreach]),
              ])
            }
            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
        </div>
      </div>

      {/* Master-Detail Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 7: Risk List */}
        <div className={`lg:col-span-7 rounded-2xl border p-4 space-y-3 text-xs ${cardCls}`}>
          <div className="flex flex-wrap gap-1.5">
            {(['Todos', 'Alto', 'Medio', 'Estable'] as const).map((rk) => (
              <button
                key={rk}
                type="button"
                onClick={() => setRiskFilter(rk)}
                className={`px-3 py-1.5 rounded-xl font-semibold border cursor-pointer ${
                  riskFilter === rk
                    ? 'bg-rose-600 text-white border-rose-600'
                    : isDark
                    ? 'border-slate-700 text-slate-300'
                    : 'border-slate-300 text-slate-600'
                }`}
              >
                {rk === 'Todos' ? `Todos (${enriched.length})` : `Riesgo ${rk}`}
              </button>
            ))}
          </div>

          <div className="space-y-2 max-h-[430px] overflow-y-auto pr-1">
            {visible.map((row) => {
              const selected = activeRow?.id === row.id;
              return (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => setSelectedId(row.id)}
                  className={`w-full text-left rounded-xl border p-3 flex items-center justify-between gap-3 cursor-pointer transition ${
                    selected ? 'border-rose-500 bg-rose-500/10' : subCls
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm truncate">{row.name}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          row.risk === 'Alto'
                            ? 'bg-rose-500/15 text-rose-500'
                            : row.risk === 'Medio'
                            ? 'bg-amber-500/15 text-amber-500'
                            : 'bg-emerald-500/15 text-emerald-500'
                        }`}
                      >
                        {row.risk}
                      </span>
                    </div>
                    <p className={`text-[11px] mt-0.5 tabular-nums ${mutedCls}`}>
                      {row.discipline} · {row.daysInactive}d ausente · {row.attendancePct}% asist.
                    </p>
                  </div>
                  <span className={`font-mono text-[11px] font-semibold shrink-0 ${mutedCls}`}>{row.outreach}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right 5: Outreach Action Desk */}
        <div className={`lg:col-span-5 rounded-2xl border p-5 space-y-4 text-xs ${cardCls}`}>
          {activeRow ? (
            <>
              <div>
                <p className="text-[10px] font-mono uppercase font-bold text-rose-500">Mesa de Contacto Personalizado</p>
                <h3 className="font-display text-base font-bold mt-0.5">{activeRow.name}</h3>
                <p className={`${mutedCls} tabular-nums`}>
                  {activeRow.discipline} · {activeRow.daysInactive} días sin asistir ({activeRow.attendancePct}% mes)
                </p>
              </div>

              <div className="space-y-1.5">
                <p className={`font-semibold ${mutedCls}`}>Estado de Gestión:</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['Sin contactar', 'WhatsApp enviado', 'Llamado realizado', 'Plan / Beca ofrecida'] as OutreachStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setOutreach(activeRow.id, st)}
                      className={`px-2.5 py-2 rounded-xl border font-semibold text-[11px] cursor-pointer text-left ${
                        activeRow.outreach === st
                          ? 'bg-rose-600 text-white border-rose-600'
                          : isDark
                          ? 'border-slate-700 hover:bg-slate-800'
                          : 'border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className={`rounded-xl border p-3.5 space-y-2 ${subCls}`}>
                <p className="font-bold flex items-center gap-1.5">
                  <MessageCircle className="w-3.5 h-3.5 text-emerald-500" />
                  Guión Sugerido de Retención
                </p>
                <p className={`leading-relaxed ${mutedCls}`}>{scriptText}</p>
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(scriptText);
                        setCopiedId(true);
                        setTimeout(() => setCopiedId(false), 2000);
                      } catch {
                        // ignore
                      }
                    }}
                    className={`flex-1 py-2 rounded-xl border font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    <Copy className="w-3.5 h-3.5" /> {copiedId ? 'Copiado' : 'Copiar Guión'}
                  </button>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(scriptText)}`}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => setOutreach(activeRow.id, 'WhatsApp enviado')}
                    className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                  </a>
                </div>
              </div>
            </>
          ) : (
            <p className={`py-10 text-center ${mutedCls}`}>Seleccioná un socio del radar para ver acciones.</p>
          )}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   9. Generador de Credenciales & Diplomas (generador_credenciales)
   Diseño único: Estudio PVC / Diploma Print Preview
   ============================================================================ */
type CredentialFormat = 'Carnet Socio QR' | 'Pase Torneo' | 'Diploma Oficial';

const GeneradorCredencialesView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { activeInstitution, user, effectiveRole, moduleItems, theme } = useSportPro();
  const isDark = theme === 'dark';
  const { persons } = useCentralPersonasRegistry(activeInstitution.id, user, effectiveRole, moduleItems);
  const storageKey = `sp_credenciales_v1_${scopeKey}`;
  const [format, setFormat] = useState<CredentialFormat>(() => readLocal(`${storageKey}_fmt`, 'Carnet Socio QR'));
  const [holderName, setHolderName] = useState(user?.displayName || '');
  const [holderRole, setHolderRole] = useState('');
  const [discipline, setDiscipline] = useState('');
  const [code, setCode] = useState('');
  const [note, setNote] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    writeLocal(`${storageKey}_fmt`, format);
  }, [storageKey, format]);

  const applyPerson = (personId: string) => {
    const found = persons.find((p) => p.id === personId);
    if (!found) return;
    setHolderName(found.fullName);
    setHolderRole(found.profileKind);
    setDiscipline(found.primaryDiscipline || 'General');
    setCode(found.legajoCode || `SP-${found.id.slice(0, 6).toUpperCase()}`);
  };

  const qrCells = useMemo(() => {
    const seed = code + holderName;
    const cells: boolean[] = [];
    for (let i = 0; i < 25; i++) {
      const char = seed.charCodeAt(i % Math.max(1, seed.length)) || 65;
      cells.push(((char + i * 7) % 3) !== 0);
    }
    return cells;
  }, [code, holderName]);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(`${activeInstitution.crestInitials || activeInstitution.code || activeInstitution.name} · ${holderName} · ${code}`);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // ignore
    }
  };

  const cardCls = 'sp-modern-shell text-[var(--sp-text)]';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputCls = isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900';

  return (
    <div className="space-y-4">
      <div className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-500">
            <IdCard className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold">Estudio de Credenciales & Diplomas</h2>
            <p className={`text-xs ${mutedCls}`}>{activeInstitution.name} · Emisión de carnets QR y diplomas oficiales</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" /> Imprimir / PDF
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className={`lg:col-span-6 rounded-2xl border p-5 space-y-4 text-xs ${cardCls}`}>
          <div>
            <label className={`block text-[11px] font-bold uppercase mb-1.5 ${mutedCls}`}>Formato de emisión</label>
            <div className="flex flex-wrap gap-2">
              {(['Carnet Socio QR', 'Pase Torneo', 'Diploma Oficial'] as CredentialFormat[]).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setFormat(fmt)}
                  className={`px-3 py-1.5 rounded-xl font-semibold border cursor-pointer whitespace-nowrap ${
                    format === fmt
                      ? 'bg-rose-600 text-white border-rose-500'
                      : isDark
                      ? 'border-slate-700 text-slate-300'
                      : 'border-slate-300 text-slate-700'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>

          {persons.length > 0 && (
            <div>
              <label className={`block text-[11px] font-bold uppercase mb-1 ${mutedCls}`}>Cargar desde Padrón Central</label>
              <select defaultValue="" onChange={(e) => applyPerson(e.target.value)} className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}>
                <option value="" disabled>Elegir socio o deportista...</option>
                {persons.slice(0, 30).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName} — {p.primaryDiscipline || p.profileKind}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={`block text-[11px] font-bold uppercase mb-1 ${mutedCls}`}>Nombre completo</label>
              <input type="text" value={holderName} onChange={(e) => setHolderName(e.target.value)} className={`w-full px-3 py-2 rounded-xl border ${inputCls}`} />
            </div>
            <div>
              <label className={`block text-[11px] font-bold uppercase mb-1 ${mutedCls}`}>Rol / Categoría</label>
              <input type="text" value={holderRole} onChange={(e) => setHolderRole(e.target.value)} className={`w-full px-3 py-2 rounded-xl border ${inputCls}`} />
            </div>
            <div>
              <label className={`block text-[11px] font-bold uppercase mb-1 ${mutedCls}`}>Disciplina / Área</label>
              <input type="text" value={discipline} onChange={(e) => setDiscipline(e.target.value)} className={`w-full px-3 py-2 rounded-xl border ${inputCls}`} />
            </div>
            <div>
              <label className={`block text-[11px] font-bold uppercase mb-1 ${mutedCls}`}>Código / Legajo</label>
              <input type="text" value={code} onChange={(e) => setCode(e.target.value)} className={`w-full px-3 py-2 rounded-xl border font-mono tabular-nums ${inputCls}`} />
            </div>
          </div>

          <div>
            <label className={`block text-[11px] font-bold uppercase mb-1 ${mutedCls}`}>Leyenda o reconocimiento</label>
            <input type="text" value={note} onChange={(e) => setNote(e.target.value)} className={`w-full px-3 py-2 rounded-xl border ${inputCls}`} />
          </div>

          <button
            type="button"
            onClick={() => void copyCode()}
            className={`px-3 py-2 rounded-xl border font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Copy className="w-3.5 h-3.5" />
            {copiedCode ? 'Identificador copiado' : 'Copiar código verificador'}
          </button>
        </div>

        <div className={`lg:col-span-6 rounded-2xl border p-5 space-y-3 ${cardCls}`}>
          <p className={`text-[11px] font-bold uppercase tracking-wider ${mutedCls}`}>
            Vista Previa Lista para Impresión
          </p>

          <div
            className="rounded-2xl border p-6 shadow-xl relative overflow-hidden"
            style={{
              borderColor: 'var(--sp-accent)',
              background:
                format === 'Diploma Oficial'
                  ? 'linear-gradient(145deg, rgba(20, 26, 40, 0.96) 0%, rgba(30, 38, 56, 0.95) 100%)'
                  : 'linear-gradient(135deg, rgba(14, 18, 30, 0.98) 0%, rgba(28, 32, 48, 0.96) 100%)',
            }}
          >
            <div className="absolute top-0 left-0 right-0 h-1.5" style={{ backgroundColor: 'var(--sp-accent)' }} />
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-rose-300">
                  {activeInstitution.name}
                </p>
                <h4 className="font-display text-lg font-extrabold text-white mt-0.5">{format}</h4>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/20 text-[11px] font-bold text-white tabular-nums">
                {code}
              </span>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-xs uppercase tracking-wider text-slate-400">{holderRole}</p>
                <p className="font-display text-2xl font-extrabold text-white mt-0.5 break-words">
                  {holderName || 'Titular'}
                </p>
                <p className="text-xs font-semibold text-rose-200 mt-1">{discipline}</p>
                <p className="text-[11px] text-slate-300 mt-3">{note}</p>
              </div>

              <div className="bg-white p-2.5 rounded-xl shrink-0">
                <svg width="72" height="72" viewBox="0 0 25 25" aria-label="Código QR de credencial">
                  {qrCells.map((filled, idx) => {
                    const x = (idx % 5) * 5;
                    const y = Math.floor(idx / 5) * 5;
                    return filled ? <rect key={idx} x={x} y={y} width="4.2" height="4.2" rx="0.6" fill="#0F172A" /> : null;
                  })}
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   Router Principal de Módulos Extendidos por Área
   ============================================================================ */
export const AreaExtendedModules: React.FC<{ moduleId: string }> = ({ moduleId }) => {
  const { activeInstitution, user } = useSportPro();
  const scopeKey = `${activeInstitution.id}_${user?.uid || 'guest'}`;

  return (
    <div key={`${moduleId}_${scopeKey}`} className="space-y-4">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <BulkImportButton
          moduleId={resolveBulkImportModuleForAppModule(moduleId)}
          operationalSubmoduleId={moduleId}
          variant="light"
        />
      </div>
      {moduleId === 'checklists_operativos' && <ChecklistsOperativosView scopeKey={scopeKey} />}
      {moduleId === 'voluntarios_staff' && <VoluntariosStaffView scopeKey={scopeKey} />}
      {moduleId === 'marcas_personales' && <MarcasPersonalesView scopeKey={scopeKey} />}
      {moduleId === 'mantenimiento_preventivo' && <MantenimientoPreventivoView scopeKey={scopeKey} />}
      {moduleId === 'viaticos_rendiciones' && <ViaticosRendicionesView scopeKey={scopeKey} />}
      {moduleId === 'bolsa_equipamiento' && <BolsaEquipamientoView scopeKey={scopeKey} />}
      {moduleId === 'radar_retencion' && <RadarRetencionView scopeKey={scopeKey} />}
      {moduleId === 'generador_credenciales' && <GeneradorCredencialesView scopeKey={scopeKey} />}
    </div>
  );
};
