import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  Check,
  CheckCircle2,
  CreditCard,
  Download,
  FileCheck2,
  HeartPulse,
  MessageCircle,
  Pause,
  Pencil,
  Play,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Timer,
  Trash2,
  Wind,
  X,
} from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import { useCentralPersonasRegistry } from '../../../lib/personasFirestore';
import { useUnifiedCategoryRegistry } from '../../../lib/unifiedCategorySync';
import { buildDomainWaLink, exportDomainCsv, formatARS, useScopedState } from './domainUtils';

/* ============================================================================
   1. Autorizaciones de Menores & Salidas (Gatekeeper Code Verifier + Boarding Manifest)
   ============================================================================ */
type AuthStatus = 'Autorizado' | 'Pendiente' | 'Rechazado';
type AuthType = 'Viaje / Gira' | 'Torneo fuera de sede' | 'Traslado en combi' | 'Uso de imagen' | 'Salida médica';

interface TravelAuth {
  id: string;
  athlete: string;
  category: string;
  authType: AuthType;
  destination: string;
  guardian: string;
  guardianDni: string;
  phone: string;
  status: AuthStatus;
  dailyNonce?: number;
}

const DAILY_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function fnv1aHash(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function buildDailyCodes(records: TravelAuth[], instId: string, dateISO: string): Record<string, string> {
  const used = new Set<string>();
  const map: Record<string, string> = {};
  const mmdd = dateISO.slice(5, 7) + dateISO.slice(8, 10);
  for (const rec of records) {
    let attempt = 0;
    let code = '';
    while (!code) {
      const seed = `${instId}|${rec.id}|${rec.athlete.trim().toLowerCase()}|${dateISO}|${rec.dailyNonce || 0}|${attempt}`;
      let h = fnv1aHash(seed);
      let suffix = '';
      for (let i = 0; i < 4; i += 1) {
        suffix += DAILY_CODE_ALPHABET[h % DAILY_CODE_ALPHABET.length];
        h = (Math.floor(h / DAILY_CODE_ALPHABET.length) ^ fnv1aHash(`${seed}_${i}`)) >>> 0;
      }
      const candidate = `AUT-${mmdd}-${suffix}`;
      if (!used.has(candidate)) {
        used.add(candidate);
        code = candidate;
      } else {
        attempt += 1;
      }
    }
    map[rec.id] = code;
  }
  return map;
}

export const AutorizacionesViajesView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { activeInstitution, user, effectiveRole, moduleItems, theme, addNotification } = useSportPro();
  const isDark = theme === 'dark';
  const todayISO = new Date().toISOString().slice(0, 10);
  const { persons } = useCentralPersonasRegistry(activeInstitution.id, user, effectiveRole, moduleItems);
  const { categories } = useUnifiedCategoryRegistry(activeInstitution.id);

  const [auths, setAuths] = useScopedState<TravelAuth[]>(`sp_v2_auth_viajes_${scopeKey}`, []);

  const dailyCodes = useMemo(
    () => buildDailyCodes(auths, activeInstitution.id, todayISO),
    [auths, activeInstitution.id, todayISO]
  );

  const [codeQuery, setCodeQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Todos' | AuthStatus>('Todos');
  const [showDrawer, setShowDrawer] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [athlete, setAthlete] = useState('');
  const [category, setCategory] = useState('');
  const [authType, setAuthType] = useState<AuthType>('Viaje / Gira');
  const [destination, setDestination] = useState('');
  const [guardian, setGuardian] = useState('');
  const [guardianDni, setGuardianDni] = useState('');

  const matchedPass = useMemo(() => {
    const q = codeQuery.trim().toLowerCase();
    if (!q) return null;
    return auths.find(
      (a) =>
        (dailyCodes[a.id] || '').toLowerCase() === q ||
        a.athlete.toLowerCase().includes(q)
    ) ?? null;
  }, [auths, codeQuery, dailyCodes]);

  const filtered = useMemo(
    () =>
      auths.filter((a) => {
        if (statusFilter !== 'Todos' && a.status !== statusFilter) return false;
        const q = codeQuery.trim().toLowerCase();
        if (!q) return true;
        return (
          a.athlete.toLowerCase().includes(q) ||
          a.destination.toLowerCase().includes(q) ||
          a.guardian.toLowerCase().includes(q) ||
          (dailyCodes[a.id] || '').toLowerCase().includes(q)
        );
      }),
    [auths, statusFilter, codeQuery, dailyCodes]
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!athlete.trim() || !guardian.trim()) return;
    if (editingId) {
      setAuths((p) =>
        p.map((x) =>
          x.id === editingId
            ? { ...x, athlete: athlete.trim(), category, authType, destination, guardian: guardian.trim(), guardianDni }
            : x
        )
      );
      addNotification({ title: 'Permiso actualizado', body: athlete.trim(), level: 'info', moduleId: 'autorizaciones_viajes' });
    } else {
      setAuths((p) => [
        {
          id: `au-${Date.now()}`,
          athlete: athlete.trim(),
          category,
          authType,
          destination,
          guardian: guardian.trim(),
          guardianDni,
          phone: '',
          status: 'Pendiente',
        },
        ...p,
      ]);
      addNotification({ title: 'Nuevo permiso emitido', body: `${athlete.trim()} · ${destination}`, level: 'info', moduleId: 'autorizaciones_viajes' });
    }
    setEditingId(null);
    setAthlete('');
    setGuardian('');
    setGuardianDni('');
    setShowDrawer(false);
  };

  const cardCls = isDark
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900 shadow-sm';
  const inputCls = isDark
    ? 'bg-slate-950 border-slate-700 text-white placeholder-slate-500'
    : 'bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  const authCount = auths.filter((a) => a.status === 'Autorizado').length;
  const pendCount = auths.filter((a) => a.status === 'Pendiente').length;

  return (
    <div className="space-y-5">
      {/* Gatekeeper Boarding Scanner Bar */}
      <div className={`rounded-2xl border p-5 space-y-4 ${cardCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-500">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold">Cabina de Embarque & Códigos Diarios ({todayISO})</h2>
              <p className={`text-xs ${mutedCls}`}>
                {activeInstitution.name} · {authCount} habilitados para abordar · {pendCount} esperando firma de tutor
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                exportDomainCsv(`autorizaciones_${todayISO}.csv`, [
                  ['Código Diario', 'Deportista', 'Categoría', 'Tipo', 'Destino', 'Tutor', 'DNI', 'Estado'],
                  ...auths.map((a) => [dailyCodes[a.id] || '', a.athlete, a.category, a.authType, a.destination, a.guardian, a.guardianDni, a.status]),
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
                setShowDrawer((s) => !s);
              }}
              className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              {showDrawer ? 'Cerrar Formulario' : '+ Emitir Pase'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
          <div className="lg:col-span-5 relative">
            <Search className="w-4 h-4 text-sky-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={codeQuery}
              onChange={(e) => setCodeQuery(e.target.value)}
              placeholder="Escanear código (ej: AUT-...) o buscar menor..."
              className={`w-full rounded-xl border pl-10 pr-4 py-2.5 text-xs font-mono ${inputCls}`}
            />
          </div>
          <div className="lg:col-span-7 flex flex-wrap items-center justify-between gap-2">
            {matchedPass ? (
              <div
                className={`w-full rounded-xl border px-4 py-2.5 flex items-center justify-between gap-3 ${
                  matchedPass.status === 'Autorizado'
                    ? 'bg-emerald-500/10 border-emerald-500/40'
                    : 'bg-amber-500/10 border-amber-500/40'
                }`}
              >
                <div>
                  <p className="text-xs font-bold">
                    {dailyCodes[matchedPass.id]} · {matchedPass.athlete} ({matchedPass.category})
                  </p>
                  <p className={`text-[11px] ${mutedCls}`}>
                    Tutor: {matchedPass.guardian} · DNI {matchedPass.guardianDni || '—'}
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-lg text-[11px] font-black whitespace-nowrap shrink-0 ${
                    matchedPass.status === 'Autorizado' ? 'bg-emerald-600 text-white' : 'bg-amber-600 text-white'
                  }`}
                >
                  {matchedPass.status === 'Autorizado' ? 'EMBARQUE HABILITADO' : matchedPass.status.toUpperCase()}
                </span>
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {(['Todos', 'Autorizado', 'Pendiente', 'Rechazado'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      statusFilter === st
                        ? 'bg-sky-600 text-white'
                        : isDark
                        ? 'border border-slate-700 text-slate-300'
                        : 'border border-slate-300 text-slate-600'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {showDrawer && (
        <form onSubmit={handleSave} className={`rounded-2xl border p-4 grid grid-cols-1 md:grid-cols-6 gap-2.5 items-end ${cardCls}`}>
          {persons.length > 0 && (
            <div className="md:col-span-2">
              <label className={`text-[11px] block mb-1 ${mutedCls}`}>Autocompletar Deportista</label>
              <select
                value=""
                onChange={(e) => {
                  const p = persons.find((x) => x.id === e.target.value);
                  if (p) {
                    setAthlete(p.fullName);
                    if (p.primaryDiscipline) setCategory(p.primaryDiscipline);
                  }
                }}
                className={`w-full rounded-lg border px-2.5 py-2 text-xs ${inputCls}`}
              >
                <option value="">Elegir del padrón...</option>
                {persons.slice(0, 25).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className={`text-[11px] block mb-1 ${mutedCls}`}>Deportista Menor</label>
            <input required value={athlete} onChange={(e) => setAthlete(e.target.value)} placeholder="Nombre completo" className={`w-full rounded-lg border px-3 py-2 text-xs ${inputCls}`} />
          </div>
          <div>
            <label className={`text-[11px] block mb-1 ${mutedCls}`}>Categoría / Destino</label>
            <div className="flex gap-1.5">
              <select value={category} onChange={(e) => setCategory(e.target.value)} className={`w-1/2 rounded-lg border px-2 py-2 text-xs ${inputCls}`}>
                <option value="Sub-17">Sub-17</option>
                <option value="Sub-15 Fem">Sub-15 Fem</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>
              <input value={destination} onChange={(e) => setDestination(e.target.value)} className={`w-1/2 rounded-lg border px-2 py-2 text-xs ${inputCls}`} />
            </div>
          </div>
          <div>
            <label className={`text-[11px] block mb-1 ${mutedCls}`}>Tutor & DNI</label>
            <div className="flex gap-1.5">
              <input required value={guardian} onChange={(e) => setGuardian(e.target.value)} placeholder="Tutor" className={`w-3/5 rounded-lg border px-2.5 py-2 text-xs ${inputCls}`} />
              <input value={guardianDni} onChange={(e) => setGuardianDni(e.target.value)} placeholder="DNI" className={`w-2/5 rounded-lg border px-2 py-2 text-xs font-mono ${inputCls}`} />
            </div>
          </div>
          <button type="submit" className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer">
            {editingId ? 'Guardar' : 'Generar Código'}
          </button>
        </form>
      )}

      {/* Boarding Ledger Table */}
      <div className={`rounded-2xl border overflow-x-auto ${cardCls}`}>
        <table className="w-full text-xs text-left">
          <thead className={isDark ? 'bg-slate-950/70 text-slate-400' : 'bg-slate-50 text-slate-600'}>
            <tr>
              <th className="py-3 px-4 font-semibold">Código Hoy</th>
              <th className="py-3 px-4 font-semibold">Deportista & Categoría</th>
              <th className="py-3 px-4 font-semibold">Gira / Destino</th>
              <th className="py-3 px-4 font-semibold">Adulto Responsable</th>
              <th className="py-3 px-4 font-semibold text-right">Firma / Validación</th>
            </tr>
          </thead>
          <tbody className={`divide-y ${isDark ? 'divide-slate-800/60' : 'divide-slate-200/80'}`}>
            {filtered.map((a) => {
              const code = dailyCodes[a.id];
              return (
                <tr key={a.id} className={isDark ? 'hover:bg-slate-800/30' : 'hover:bg-slate-50'}>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-bold text-sky-500 tabular-nums">{code}</span>
                      <button
                        type="button"
                        onClick={() => setAuths((p) => p.map((x) => (x.id === a.id ? { ...x, dailyNonce: (x.dailyNonce || 0) + 1 } : x)))}
                        title="Regenerar código diario"
                        className={`p-1 rounded hover:bg-sky-500/10 cursor-pointer ${mutedCls}`}
                      >
                        <RefreshCw className="w-3 h-3" />
                      </button>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-bold">{a.athlete}</p>
                    <p className={`text-[11px] ${mutedCls}`}>{a.category} · {a.authType}</p>
                  </td>
                  <td className="py-3 px-4">{a.destination}</td>
                  <td className="py-3 px-4">
                    <p>{a.guardian}</p>
                    <p className={`text-[11px] font-mono ${mutedCls}`}>DNI {a.guardianDni || '—'}</p>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1.5">
                      {(['Autorizado', 'Pendiente', 'Rechazado'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setAuths((p) => p.map((x) => (x.id === a.id ? { ...x, status: st } : x)))}
                          className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer ${
                            a.status === st
                              ? st === 'Autorizado'
                                ? 'bg-emerald-600 text-white'
                                : st === 'Pendiente'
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
                      <a
                        href={buildDomainWaLink(`Permiso Salida ${activeInstitution.name}: ${a.athlete} (${code}) · Destino: ${a.destination} · Estado: ${a.status}`)}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded border border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/10"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(a.id);
                          setAthlete(a.athlete);
                          setCategory(a.category);
                          setAuthType(a.authType);
                          setDestination(a.destination);
                          setGuardian(a.guardian);
                          setGuardianDni(a.guardianDni);
                          setShowDrawer(true);
                        }}
                        className="p-1.5 rounded border border-sky-500/30 text-sky-500 hover:bg-sky-500/10 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setAuths((p) => p.filter((x) => x.id !== a.id))}
                        className="p-1.5 rounded border border-rose-500/30 text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ============================================================================
   2. Control de Carga Interna (Split 4/8 Vertical RPE Dial + ACWR Load Bars)
   ============================================================================ */
interface RpeEntry {
  id: string;
  athlete: string;
  division: string;
  rpe: number;
  minutes: number;
  chronicAvgUa: number;
}

export const PizarraCargasRpeView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme, activeInstitution } = useSportPro();
  const isDark = theme === 'dark';
  const [entries, setEntries] = useScopedState<RpeEntry[]>(`sp_v2_srpe_${scopeKey}`, []);

  const [athlete, setAthlete] = useState('');
  const [division, setDivision] = useState('');
  const [rpePick, setRpePick] = useState(5);
  const [minutesPick, setMinutesPick] = useState(60);

  const previewUa = rpePick * minutesPick;
  const previewAcwr = +(previewUa / 460).toFixed(2);

  const addEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!athlete.trim()) return;
    setEntries((p) => [{ id: `r-${Date.now()}`, athlete: athlete.trim(), division, rpe: rpePick, minutes: minutesPick, chronicAvgUa: 460 }, ...p]);
    setAthlete('');
  };

  const cardCls = isDark
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900 shadow-sm';
  const inputCls = isDark
    ? 'bg-slate-950 border-slate-700 text-white'
    : 'bg-slate-50 border-slate-300 text-slate-900';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left 4 cols: Interactive Borg/Foster Dial Pad */}
      <form onSubmit={addEntry} className={`lg:col-span-4 rounded-2xl border p-5 space-y-4 ${cardCls}`}>
        <div className="flex items-center gap-2.5">
          <Activity className="w-6 h-6 text-rose-500" />
          <div>
            <h2 className="font-display text-base font-bold">Selector sRPE Foster</h2>
            <p className={`text-[11px] ${mutedCls}`}>{activeInstitution.name} · Carga aguda/crónica</p>
          </div>
        </div>

        <div className={`rounded-xl border p-3.5 flex items-center justify-between ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
          <div>
            <p className={`text-[10px] uppercase font-bold ${mutedCls}`}>Carga Est.</p>
            <p className="font-mono font-black text-xl tabular-nums text-sky-500">{previewUa} UA</p>
          </div>
          <div className="text-right">
            <p className={`text-[10px] uppercase font-bold ${mutedCls}`}>ACWR</p>
            <p className={`font-mono font-black text-xl tabular-nums ${previewAcwr > 1.5 ? 'text-rose-500' : previewAcwr >= 0.8 ? 'text-emerald-500' : 'text-amber-500'}`}>
              {previewAcwr}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <input required value={athlete} onChange={(e) => setAthlete(e.target.value)} placeholder="Deportista..." className={`rounded-xl border px-3 py-2 text-xs ${inputCls}`} />
          <input value={division} onChange={(e) => setDivision(e.target.value)} placeholder="División..." className={`rounded-xl border px-3 py-2 text-xs ${inputCls}`} />
        </div>

        <div>
          <label className={`text-[11px] font-semibold block mb-1.5 ${mutedCls}`}>Esfuerzo Percibido (1 a 10)</label>
          <div className="grid grid-cols-5 gap-1.5">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setRpePick(val)}
                className={`py-2 rounded-lg font-mono text-xs font-bold cursor-pointer ${
                  rpePick === val
                    ? val >= 8
                      ? 'bg-rose-600 text-white'
                      : val >= 5
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-emerald-600 text-white'
                    : isDark
                    ? 'border border-slate-700 text-slate-400 hover:bg-slate-800'
                    : 'border border-slate-300 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {val}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className={mutedCls}>Duración Sesión</span>
            <strong className="font-mono tabular-nums">{minutesPick} min</strong>
          </div>
          <input type="range" min={20} max={130} step={5} value={minutesPick} onChange={(e) => setMinutesPick(Number(e.target.value))} className="w-full accent-rose-500 cursor-pointer" />
        </div>

        <button type="submit" className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer">
          + Registrar Carga sRPE
        </button>
      </form>

      {/* Right 8 cols: Athlete ACWR Telemetry Strip */}
      <div className="lg:col-span-8 space-y-3">
        <div className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${cardCls}`}>
          <div>
            <h3 className="font-display text-sm font-bold">Mapa Fisiológico del Plantel ({entries.length} registros)</h3>
            <p className={`text-xs ${mutedCls}`}>Zona óptima ACWR: 0.80 – 1.30 · Riesgo sobrecarga &gt; 1.50</p>
          </div>
          <button
            type="button"
            onClick={() =>
              exportDomainCsv('cargas_srpe.csv', [
                ['Deportista', 'División', 'RPE', 'Minutos', 'UA', 'ACWR'],
                ...entries.map((x) => [x.athlete, x.division, x.rpe, x.minutes, x.rpe * x.minutes, +(x.rpe * x.minutes / Math.max(1, x.chronicAvgUa)).toFixed(2)]),
              ])
            }
            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 ${
              isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
        </div>

        {entries.map((entry) => {
          const ua = entry.rpe * entry.minutes;
          const acwr = +(ua / Math.max(1, entry.chronicAvgUa)).toFixed(2);
          const barPct = Math.min(100, Math.round((ua / 1000) * 100));
          const zoneLabel = acwr > 1.5 ? 'Riesgo Sobrecarga' : acwr >= 0.8 ? 'Zona Óptima' : 'Subcarga';
          const barColor = acwr > 1.5 ? 'bg-rose-500' : acwr >= 0.8 ? 'bg-emerald-500' : 'bg-amber-500';
          const textColor = acwr > 1.5 ? 'text-rose-500' : acwr >= 0.8 ? 'text-emerald-500' : 'text-amber-500';

          return (
            <div key={entry.id} className={`rounded-2xl border p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center ${cardCls}`}>
              <div className="md:col-span-3">
                <p className="font-bold text-sm">{entry.athlete}</p>
                <p className={`text-[11px] ${mutedCls}`}>{entry.division} · RPE {entry.rpe} × {entry.minutes}&apos;</p>
              </div>
              <div className="md:col-span-5 space-y-1.5">
                <div className="flex justify-between text-[11px] font-mono tabular-nums">
                  <span className="font-bold">{ua} UA</span>
                  <span className={`font-bold ${textColor}`}>ACWR {acwr} · {zoneLabel}</span>
                </div>
                <div className={`h-2.5 rounded-full overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}>
                  <div className={`h-full ${barColor}`} style={{ width: `${barPct}%` }} />
                </div>
              </div>
              <div className="md:col-span-4 flex items-center justify-end gap-2">
                <button type="button" onClick={() => setEntries((p) => p.map((x) => (x.id === entry.id ? { ...x, rpe: Math.max(1, x.rpe - 1) } : x)))} className={`px-2.5 py-1 rounded border text-xs font-mono cursor-pointer ${isDark ? 'border-slate-700' : 'border-slate-300'}`}>-RPE</button>
                <button type="button" onClick={() => setEntries((p) => p.map((x) => (x.id === entry.id ? { ...x, rpe: Math.min(10, x.rpe + 1) } : x)))} className={`px-2.5 py-1 rounded border text-xs font-mono cursor-pointer ${isDark ? 'border-slate-700' : 'border-slate-300'}`}>+RPE</button>
                <button type="button" onClick={() => setEntries((p) => p.filter((x) => x.id !== entry.id))} className="text-rose-500 p-1 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ============================================================================
   3. Planillero en Vivo & Minuto a Minuto (Broadcast Scoreboard Console)
   ============================================================================ */
interface MatchEventLog {
  id: string;
  minute: number;
  team: 'Local' | 'Visitante';
  kind: 'Gol' | 'Amarilla' | 'Roja' | 'Cambio';
  player: string;
}

export const PlanilleroVivoActasView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { activeInstitution, theme } = useSportPro();
  const isDark = theme === 'dark';
  const [homeTeam, setHomeTeam] = useScopedState<string>(`sp_v2_live_home_${scopeKey}`, '');
  const [awayTeam, setAwayTeam] = useScopedState<string>(`sp_v2_live_away_${scopeKey}`, '');
  const [homeScore, setHomeScore] = useScopedState<number>(`sp_v2_live_hs_${scopeKey}`, 0);
  const [awayScore, setAwayScore] = useScopedState<number>(`sp_v2_live_as_${scopeKey}`, 0);
  const [seconds, setSeconds] = useScopedState<number>(`sp_v2_live_sec_${scopeKey}`, 0);
  const [running, setRunning] = useState(false);
  const [period, setPeriod] = useScopedState<string>(`sp_v2_live_per_${scopeKey}`, '1° Tiempo');
  const [events, setEvents] = useScopedState<MatchEventLog[]>(`sp_v2_live_ev_${scopeKey}`, []);
  const [playerInput, setPlayerInput] = useState('');

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [running, setSeconds]);

  const mins = Math.floor(seconds / 60);
  const remSecs = String(seconds % 60).padStart(2, '0');

  const logEvent = (team: 'Local' | 'Visitante', kind: MatchEventLog['kind']) => {
    const label = playerInput.trim() || (kind === 'Cambio' ? 'Sustitución táctica' : `Jugador ${team}`);
    if (kind === 'Gol') {
      if (team === 'Local') setHomeScore((v) => v + 1);
      else setAwayScore((v) => v + 1);
    }
    setEvents((p) => [{ id: `ev-${Date.now()}`, minute: Math.max(1, mins), team, kind, player: label }, ...p]);
    setPlayerInput('');
  };

  const cardCls = isDark
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900 shadow-sm';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-6 space-y-5 ${cardCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Timer className="w-5 h-5 text-emerald-500" />
            <span className={`text-xs font-bold uppercase tracking-wider ${mutedCls}`}>Planillero Oficial en Vivo</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(['1° Tiempo', 'Entretiempo', '2° Tiempo', 'Finalizado'] as const).map((per) => (
              <button
                key={per}
                type="button"
                onClick={() => setPeriod(per)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                  period === per ? 'bg-emerald-600 text-white' : isDark ? 'border border-slate-700 text-slate-400' : 'border border-slate-300 text-slate-600'
                }`}
              >
                {per}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-4 text-center py-2">
          <div className="space-y-1">
            <input value={homeTeam} onChange={(e) => setHomeTeam(e.target.value)} className="text-center font-display font-bold text-lg bg-transparent outline-none w-full" />
            <p className="font-mono text-5xl font-black tabular-nums text-emerald-500">{homeScore}</p>
          </div>

          <div className="space-y-3">
            <p className="font-mono text-3xl font-black tabular-nums tracking-tight">
              {String(mins).padStart(2, '0')}:{remSecs}
            </p>
            <div className="flex justify-center gap-2">
              <button type="button" onClick={() => setRunning((r) => !r)} className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1.5 ${running ? 'bg-amber-600 text-white' : 'bg-emerald-600 text-white'}`}>
                {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {running ? 'Pausar' : 'Iniciar'}
              </button>
              <button type="button" onClick={() => { setRunning(false); setSeconds(0); }} className={`px-3 py-2 rounded-xl border text-xs cursor-pointer ${isDark ? 'border-slate-700' : 'border-slate-300'}`}>
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <input value={awayTeam} onChange={(e) => setAwayTeam(e.target.value)} className="text-center font-display font-bold text-lg bg-transparent outline-none w-full" />
            <p className="font-mono text-5xl font-black tabular-nums text-rose-500">{awayScore}</p>
          </div>
        </div>

        <div className={`pt-4 border-t space-y-3 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
          <div className="flex flex-wrap gap-2 items-center">
            <input
              value={playerInput}
              onChange={(e) => setPlayerInput(e.target.value)}
              placeholder="Jugador + Dorsal (ej: Valenzuela #9)..."
              className={`flex-1 min-w-[200px] rounded-xl border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'}`}
            />
            <a
              href={buildDomainWaLink(`ACTA ${period} (${mins}'): ${homeTeam} ${homeScore} - ${awayScore} ${awayTeam}.`)}
              target="_blank"
              rel="noreferrer"
              className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <MessageCircle className="w-3.5 h-3.5" /> Parte WhatsApp
            </a>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={() => logEvent('Local', 'Gol')} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer">+ Gol Local</button>
              <button type="button" onClick={() => logEvent('Local', 'Amarilla')} className="px-3 py-1.5 rounded-lg bg-amber-500/20 text-amber-500 text-xs font-bold cursor-pointer">Amarilla L</button>
              <button type="button" onClick={() => logEvent('Local', 'Roja')} className="px-3 py-1.5 rounded-lg bg-rose-500/20 text-rose-500 text-xs font-bold cursor-pointer">Roja L</button>
              <button type="button" onClick={() => logEvent('Local', 'Cambio')} className={`px-3 py-1.5 rounded-lg border text-xs cursor-pointer ${isDark ? 'border-slate-700' : 'border-slate-300'}`}>Cambio L</button>
            </div>
            <div className="flex flex-wrap sm:justify-end gap-1.5">
              <button type="button" onClick={() => logEvent('Visitante', 'Gol')} className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer">+ Gol Visita</button>
              <button type="button" onClick={() => logEvent('Visitante', 'Amarilla')} className="px-3 py-1.5 rounded-lg bg-amber-500/20 text-amber-500 text-xs font-bold cursor-pointer">Amarilla V</button>
              <button type="button" onClick={() => logEvent('Visitante', 'Roja')} className="px-3 py-1.5 rounded-lg bg-rose-500/20 text-rose-500 text-xs font-bold cursor-pointer">Roja V</button>
              <button type="button" onClick={() => logEvent('Visitante', 'Cambio')} className={`px-3 py-1.5 rounded-lg border text-xs cursor-pointer ${isDark ? 'border-slate-700' : 'border-slate-300'}`}>Cambio V</button>
            </div>
          </div>
        </div>
      </div>

      <div className={`rounded-2xl border p-4 divide-y ${isDark ? 'divide-slate-800/60' : 'divide-slate-200/80'} ${cardCls}`}>
        {events.map((ev) => (
          <div key={ev.id} className="py-2.5 flex items-center justify-between text-xs">
            <div className="flex items-center gap-3">
              <span className="font-mono font-bold text-amber-500 w-9 tabular-nums">{ev.minute}&apos;</span>
              <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                ev.kind === 'Gol' ? 'bg-emerald-500/20 text-emerald-500' : ev.kind === 'Amarilla' ? 'bg-amber-500/20 text-amber-500' : ev.kind === 'Roja' ? 'bg-rose-500/20 text-rose-500' : isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-700'
              }`}>
                {ev.kind}
              </span>
              <span className="font-semibold">{ev.player}</span>
              <span className={mutedCls}>({ev.team})</span>
            </div>
            <button type="button" onClick={() => setEvents((p) => p.filter((x) => x.id !== ev.id))} className="text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   4. Banco de Tests Físicos & Baremo Percentil Élite (Protocol Benchmarker)
   ============================================================================ */
interface PhysicalTestRecord {
  id: string;
  athlete: string;
  protocol: 'CMJ Salto (cm)' | 'Sprint 30m (seg)' | 'Yo-Yo IR1 (m)' | '1RM Sentadilla (kg)';
  value: number;
  eliteRef: number;
  lowerIsBetter?: boolean;
}

const PROTOCOL_DEFAULTS: Record<PhysicalTestRecord['protocol'], { eliteRef: number; lowerIsBetter?: boolean; min: number; max: number; step: number }> = {
  'CMJ Salto (cm)': { eliteRef: 48, min: 20, max: 65, step: 0.5 },
  'Sprint 30m (seg)': { eliteRef: 3.9, lowerIsBetter: true, min: 3.5, max: 5.5, step: 0.05 },
  'Yo-Yo IR1 (m)': { eliteRef: 2200, min: 400, max: 3000, step: 40 },
  '1RM Sentadilla (kg)': { eliteRef: 160, min: 40, max: 220, step: 2.5 },
};

export const BancoPruebasFisicasView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [tests, setTests] = useScopedState<PhysicalTestRecord[]>(`sp_v2_tests_${scopeKey}`, []);

  const [activeProtocol, setActiveProtocol] = useState<PhysicalTestRecord['protocol']>('CMJ Salto (cm)');
  const [athlete, setAthlete] = useState('');
  const [testVal, setTestVal] = useState(44);

  const spec = PROTOCOL_DEFAULTS[activeProtocol];
  const liveRatio = spec.lowerIsBetter ? spec.eliteRef / Math.max(0.1, testVal) : testVal / spec.eliteRef;
  const livePct = Math.min(115, Math.round(liveRatio * 100));
  const tier = livePct >= 92 ? 'Élite' : livePct >= 78 ? 'Competitivo' : 'Desarrollo';

  const saveTest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!athlete.trim()) return;
    setTests((p) => [{ id: `t-${Date.now()}`, athlete: athlete.trim(), protocol: activeProtocol, value: testVal, eliteRef: spec.eliteRef, lowerIsBetter: spec.lowerIsBetter }, ...p]);
    setAthlete('');
  };

  const cardCls = isDark
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900 shadow-sm';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 space-y-4 ${cardCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Award className="w-7 h-7 text-indigo-500" />
            <div>
              <h2 className="font-display text-lg font-bold">Estación de Baremos Físicos & Percentil Élite</h2>
              <p className={`text-xs ${mutedCls}`}>Seleccioná batería física para calcular el grado respecto al parámetro de referencia</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(PROTOCOL_DEFAULTS) as Array<PhysicalTestRecord['protocol']>).map((proto) => (
              <button
                key={proto}
                type="button"
                onClick={() => {
                  setActiveProtocol(proto);
                  setTestVal(PROTOCOL_DEFAULTS[proto].eliteRef);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  activeProtocol === proto ? 'bg-indigo-600 text-white' : isDark ? 'border border-slate-700 text-slate-400' : 'border border-slate-300 text-slate-600'
                }`}
              >
                {proto}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={saveTest} className={`grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-3 border-t ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
          <div className="md:col-span-4">
            <label className={`text-[11px] block mb-1 ${mutedCls}`}>Atleta Evaluado</label>
            <input required value={athlete} onChange={(e) => setAthlete(e.target.value)} placeholder="Nombre completo..." className={`w-full rounded-xl border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
          </div>
          <div className="md:col-span-4">
            <label className={`text-[11px] block mb-1 ${mutedCls}`}>Marca Obtenida: <strong className="font-mono text-indigo-500">{testVal}</strong> (Ref. Élite: {spec.eliteRef})</label>
            <input type="range" min={spec.min} max={spec.max} step={spec.step} value={testVal} onChange={(e) => setTestVal(Number(e.target.value))} className="w-full accent-indigo-500 cursor-pointer" />
          </div>
          <div className="md:col-span-2 text-center">
            <p className={`text-[10px] uppercase ${mutedCls}`}>Percentil</p>
            <p className="font-mono font-bold text-sm text-emerald-500 tabular-nums">{livePct}% · {tier}</p>
          </div>
          <div className="md:col-span-2">
            <button type="submit" className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer">
              + Guardar Test
            </button>
          </div>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {tests.map((t) => {
          const ratio = t.lowerIsBetter ? t.eliteRef / Math.max(0.1, t.value) : t.value / t.eliteRef;
          const pct = Math.min(100, Math.round(ratio * 100));
          return (
            <div key={t.id} className={`rounded-2xl border p-4 space-y-2.5 ${cardCls}`}>
              <div className="flex justify-between items-center">
                <div>
                  <p className="font-bold text-sm">{t.athlete}</p>
                  <p className={`text-[11px] ${mutedCls}`}>{t.protocol}</p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="font-mono font-bold text-base tabular-nums text-indigo-500">{t.value}</p>
                    <p className={`text-[10px] font-mono ${mutedCls}`}>Meta {t.eliteRef}</p>
                  </div>
                  <button type="button" onClick={() => setTests((p) => p.filter((x) => x.id !== t.id))} className="text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
              <div className={`h-2 rounded-full overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}>
                <div className={`h-full ${pct >= 90 ? 'bg-emerald-500' : pct >= 75 ? 'bg-indigo-500' : 'bg-amber-500'}`} style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ============================================================================
   5. Vestuarios, Higiene & Botiquín DEA (Dual Side-by-Side Facility Desk)
   ============================================================================ */
interface LockerRoom {
  id: string;
  name: string;
  clean: boolean;
  keysDeliveredTo: string;
  ventilationOk: boolean;
}

interface FirstAidItem {
  id: string;
  name: string;
  qty: number;
  minQty: number;
  expiry: string;
}

export const ControlVestuariosBotiquinView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [rooms, setRooms] = useScopedState<LockerRoom[]>(`sp_v2_vestuarios_${scopeKey}`, []);
  const [kits, setKits] = useScopedState<FirstAidItem[]>(`sp_v2_botiquin_${scopeKey}`, []);

  const cardCls = isDark
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900 shadow-sm';
  const innerCls = isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-3 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <HeartPulse className="w-7 h-7 text-rose-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Inspección Dual: Vestuarios Sanitarios & Inventario DEA / Botiquín</h2>
            <p className={`text-xs ${mutedCls}`}>Entrega de llaves e higiene por vestuario y reposición crítica de botiquín en campo</p>
          </div>
        </div>
        <span className="font-mono text-xs font-bold text-emerald-500 tabular-nums">
          {rooms.filter((r) => r.clean).length}/{rooms.length} Vestuarios Desinfectados
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
          <h3 className="text-sm font-bold flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-sky-500" /> Estado de Vestuarios & Llaves
          </h3>
          {rooms.map((r) => (
            <div key={r.id} className={`rounded-xl border p-3.5 flex flex-wrap items-center justify-between gap-3 ${innerCls}`}>
              <div>
                <p className="font-bold text-xs">{r.name}</p>
                <p className={`text-[11px] mt-0.5 ${mutedCls}`}>{r.keysDeliveredTo}</p>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setRooms((p) => p.map((x) => (x.id === r.id ? { ...x, ventilationOk: !x.ventilationOk } : x)))}
                  className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1 ${
                    r.ventilationOk ? 'bg-sky-500/15 text-sky-500' : 'bg-slate-500/15 text-slate-400'
                  }`}
                >
                  <Wind className="w-3 h-3" /> {r.ventilationOk ? 'Aire OK' : 'Ventilar'}
                </button>
                <button
                  type="button"
                  onClick={() => setRooms((p) => p.map((x) => (x.id === r.id ? { ...x, clean: !x.clean } : x)))}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                    r.clean ? 'bg-emerald-500/20 text-emerald-500' : 'bg-amber-500/20 text-amber-500'
                  }`}
                >
                  {r.clean ? 'Desinfección OK' : 'Pendiente Limpieza'}
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
          <h3 className="text-sm font-bold flex items-center gap-2">
            <HeartPulse className="w-4 h-4 text-rose-500" /> Insumos Botiquín & DEA
          </h3>
          {kits.map((k) => {
            const low = k.qty < k.minQty;
            return (
              <div key={k.id} className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 ${innerCls}`}>
                <div>
                  <p className="font-bold text-xs">{k.name}</p>
                  <p className={`text-[11px] font-mono ${low ? 'text-rose-500 font-bold' : mutedCls}`}>
                    Vence {k.expiry} · Mínimo {k.minQty} {low ? '· REPONER' : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => setKits((p) => p.map((x) => (x.id === k.id ? { ...x, qty: Math.max(0, x.qty - 1) } : x)))} className={`w-7 h-7 rounded border font-bold cursor-pointer ${isDark ? 'border-slate-700' : 'border-slate-300'}`}>-</button>
                  <span className="font-mono font-bold text-sm tabular-nums w-6 text-center">{k.qty}</span>
                  <button type="button" onClick={() => setKits((p) => p.map((x) => (x.id === k.id ? { ...x, qty: x.qty + 1 } : x)))} className="w-7 h-7 rounded bg-emerald-600 text-white font-bold cursor-pointer">+</button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   6. Cuotas, Planes & Cobros (Split Treasury Desk + Live Receipt Stub)
   ============================================================================ */
interface FeeLedgerRow {
  id: string;
  member: string;
  planName: string;
  amount: number;
  dueDate: string;
  paid: boolean;
}

export const CuotasPlanesCobrosView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { activeInstitution, theme } = useSportPro();
  const isDark = theme === 'dark';
  const [rows, setRows] = useScopedState<FeeLedgerRow[]>(`sp_v2_cuotas_${scopeKey}`, []);
  const [receiptRow, setReceiptRow] = useState<FeeLedgerRow | null>(null);
  const [memberIn, setMemberIn] = useState('');
  const [planIn, setPlanIn] = useState('');
  const [amountIn, setAmountIn] = useState(0);

  const collected = rows.filter((r) => r.paid).reduce((a, b) => a + b.amount, 0);
  const expected = rows.reduce((a, b) => a + b.amount, 0);
  const pct = Math.round((collected / Math.max(1, expected)) * 100);

  const cardCls = isDark
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900 shadow-sm';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  const addCharge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberIn.trim()) return;
    const item: FeeLedgerRow = {
      id: `c-${Date.now()}`,
      member: memberIn.trim(),
      planName: planIn || 'Cuota',
      amount: amountIn,
      dueDate: new Date().toLocaleDateString('es-AR'),
      paid: false,
    };
    setRows((p) => [item, ...p]);
    setReceiptRow(item);
    setMemberIn('');
  };

  return (
    <div className="space-y-5">
      {/* Fee Tier Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {[
          { name: 'Escuela Infantil', price: 29000, desc: '2 estímulos semanales + seguro' },
          { name: 'Competitivo Federado', price: 38000, desc: '3–4 entrenamientos + liga oficial' },
          { name: 'Socio Pleno + Smart Gym', price: 46000, desc: 'Acceso total predio + gimnasio' },
        ].map((tier) => (
          <button
            key={tier.name}
            type="button"
            onClick={() => {
              setPlanIn(tier.name);
              setAmountIn(tier.price);
            }}
            className={`text-left rounded-2xl border p-4 flex items-center justify-between cursor-pointer transition ${
              planIn === tier.name ? 'border-emerald-500 ring-1 ring-emerald-500/40' : ''
            } ${cardCls}`}
          >
            <div>
              <p className="font-bold text-sm">{tier.name}</p>
              <p className={`text-[11px] ${mutedCls}`}>{tier.desc}</p>
            </div>
            <span className="font-mono font-bold text-sm text-emerald-500 tabular-nums">{formatARS(tier.price)}</span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left 8 cols: Payer Ledger */}
        <div className="lg:col-span-8 space-y-4">
          <form onSubmit={addCharge} className={`rounded-2xl border p-3.5 flex flex-wrap gap-2 items-center ${cardCls}`}>
            <CreditCard className="w-4 h-4 text-emerald-500 shrink-0" />
            <input required value={memberIn} onChange={(e) => setMemberIn(e.target.value)} placeholder="Socio / Deportista..." className={`flex-1 min-w-[160px] rounded-lg border px-3 py-1.5 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`} />
            <input type="number" value={amountIn} onChange={(e) => setAmountIn(Number(e.target.value))} className={`w-28 rounded-lg border px-3 py-1.5 text-xs font-mono tabular-nums ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`} />
            <button type="submit" className="px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer">+ Emitir Cuota</button>
          </form>

          <div className={`rounded-2xl border overflow-x-auto ${cardCls}`}>
            <table className="w-full text-xs text-left">
              <thead className={isDark ? 'bg-slate-950/70 text-slate-400' : 'bg-slate-50 text-slate-600'}>
                <tr>
                  <th className="py-3 px-4 font-semibold">Socio / Plan</th>
                  <th className="py-3 px-4 font-semibold">Vence</th>
                  <th className="py-3 px-4 font-semibold text-right">Arancel</th>
                  <th className="py-3 px-4 font-semibold text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-slate-800/60' : 'divide-slate-200/80'}`}>
                {rows.map((r) => (
                  <tr key={r.id} onClick={() => setReceiptRow(r)} className={`cursor-pointer ${receiptRow?.id === r.id ? (isDark ? 'bg-emerald-500/10' : 'bg-emerald-50') : ''}`}>
                    <td className="py-3 px-4">
                      <p className="font-bold">{r.member}</p>
                      <p className={`text-[11px] ${mutedCls}`}>{r.planName}</p>
                    </td>
                    <td className={`py-3 px-4 font-mono ${mutedCls}`}>{r.dueDate}</td>
                    <td className="py-3 px-4 text-right font-mono font-bold tabular-nums">{formatARS(r.amount)}</td>
                    <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setRows((p) => p.map((x) => (x.id === r.id ? { ...x, paid: !x.paid } : x)))}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                            r.paid ? 'bg-emerald-500/20 text-emerald-500' : 'bg-amber-600 text-white'
                          }`}
                        >
                          {r.paid ? 'Cobrada' : 'Cobrar'}
                        </button>
                        {!r.paid && (
                          <a
                            href={buildDomainWaLink(`Hola ${r.member}, recordatorio de cuota "${r.planName}" (${formatARS(r.amount)}) en ${activeInstitution.name}.`)}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 rounded-lg border border-emerald-500/30 text-emerald-500"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right 4 cols: Treasury Progress & Live Receipt Stub */}
        <div className={`lg:col-span-4 rounded-2xl border p-5 space-y-4 ${cardCls}`}>
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className={mutedCls}>Cobranza del Mes</span>
              <strong className="font-mono text-emerald-500 tabular-nums">{pct}%</strong>
            </div>
            <div className={`h-2.5 rounded-full overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}>
              <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
            </div>
            <p className="font-mono text-xs font-bold mt-2 tabular-nums">
              {formatARS(collected)} <span className={mutedCls}>/ {formatARS(expected)}</span>
            </p>
          </div>

          {receiptRow && (
            <div className={`rounded-xl border p-4 space-y-2.5 ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-wider font-bold text-emerald-500">Comprobante Oficial</span>
                <span className="font-mono text-[10px] text-slate-400">#{receiptRow.id.toUpperCase()}</span>
              </div>
              <p className="font-bold text-sm">{receiptRow.member}</p>
              <p className={`text-xs ${mutedCls}`}>{receiptRow.planName} · Vto {receiptRow.dueDate}</p>
              <div className="pt-2 border-t border-slate-500/20 flex justify-between items-center font-mono">
                <span className="text-xs font-bold">{formatARS(receiptRow.amount)}</span>
                <span className={`text-[11px] font-bold ${receiptRow.paid ? 'text-emerald-500' : 'text-amber-500'}`}>
                  {receiptRow.paid ? 'ABONADO' : 'PENDIENTE'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="w-full py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" /> Imprimir Recibo
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
