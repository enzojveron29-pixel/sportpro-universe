import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Download,
  Droplets,
  GraduationCap,
  LifeBuoy,
  MessageCircle,
  Music,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Swords,
  Thermometer,
  Timer,
  Trash2,
  Trophy,
  Waves,
} from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import { buildDomainWaLink, exportDomainCsv, useScopedState } from './domainUtils';

/* ============================================================================
   1. ACADEMIA: Seguimiento Escolar & Boletines (Matriz de Materias + Carga)
   ============================================================================ */
interface SchoolReport {
  id: string;
  student: string;
  division: string;
  school: string;
  avgGrade: number;
  weeklyTrainings: number;
  tutorSigned: boolean;
  subjects: { mat: number; len: number; cie: number; ing: number };
  note: string;
}

export const AcademiaNivelesEducativosView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { activeInstitution, theme, addNotification } = useSportPro();
  const isDark = theme === 'dark';
  const [reports, setReports] = useScopedState<SchoolReport[]>(`sp_v2_acad_esc_${scopeKey}`, []);
  const [selectedId, setSelectedId] = useState<string>('');
  const [showAdd, setShowAdd] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftDiv, setDraftDiv] = useState('Sub-16');
  const [draftSchool, setDraftSchool] = useState('');
  const [draftAvg, setDraftAvg] = useState(0);

  const selected = reports.find((r) => r.id === selectedId) ?? reports[0];
  const cardCls = isDark ? 'bg-slate-900/90 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputCls = isDark ? 'rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 w-full' : 'rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 w-full';

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftName.trim()) return;
    const avg = Math.min(10, Math.max(1, Number(draftAvg) || 7));
    const item: SchoolReport = {
      id: `sc_${Date.now()}`,
      student: draftName.trim(),
      division: draftDiv,
      school: draftSchool.trim() || 'Institución Educativa',
      avgGrade: avg,
      weeklyTrainings: 4,
      tutorSigned: false,
      subjects: { mat: avg, len: avg, cie: avg, ing: avg },
      note: avg < 7 ? 'Seguimiento pedagógico activo.' : 'Rendimiento escolar equilibrado.',
    };
    setReports((p) => [item, ...p]);
    setSelectedId(item.id);
    setDraftName('');
    setDraftSchool('');
    setShowAdd(false);
    addNotification({ title: 'Boletín escolar cargado', body: `${item.student} · Promedio ${avg}`, level: 'info', moduleId: 'academia_niveles_educativos' });
  };

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <p className={`text-xs ${mutedCls}`}>Área Académica · {activeInstitution.name}</p>
            <h2 className="font-display text-lg font-bold">Seguimiento Escolar & Equilibrio Deportivo</h2>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setShowAdd((v) => !v)} className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0">
            <Plus className="w-3.5 h-3.5" /> Nuevo Boletín
          </button>
          <button type="button" onClick={() => exportDomainCsv('boletines_escolares.csv', [['Alumno', 'División', 'Colegio', 'Promedio', 'Firma Tutor'], ...reports.map((r) => [r.student, r.division, r.school, r.avgGrade, r.tutorSigned ? 'Firmado' : 'Pendiente'])])} className="px-3 py-2 rounded-xl border border-slate-500/30 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0">
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
        </div>
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className={`rounded-2xl border p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end ${cardCls}`}>
          <div>
            <label className={`text-[11px] block mb-1 ${mutedCls}`}>Deportista</label>
            <input required value={draftName} onChange={(e) => setDraftName(e.target.value)} placeholder="Nombre completo" className={inputCls} />
          </div>
          <div>
            <label className={`text-[11px] block mb-1 ${mutedCls}`}>Colegio</label>
            <input value={draftSchool} onChange={(e) => setDraftSchool(e.target.value)} placeholder="Nombre de escuela" className={inputCls} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={`text-[11px] block mb-1 ${mutedCls}`}>División</label>
              <select value={draftDiv} onChange={(e) => setDraftDiv(e.target.value)} className={inputCls}>
                <option>Sub-14</option><option>Sub-15</option><option>Sub-16</option><option>Sub-17</option><option>Sub-19</option>
              </select>
            </div>
            <div>
              <label className={`text-[11px] block mb-1 ${mutedCls}`}>Promedio</label>
              <input type="number" step="0.1" min={1} max={10} value={draftAvg} onChange={(e) => setDraftAvg(Number(e.target.value))} className={`${inputCls} tabular-nums`} />
            </div>
          </div>
          <button type="submit" className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer">Guardar Boletín</button>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className={`lg:col-span-5 rounded-2xl border overflow-hidden ${cardCls}`}>
          <div className="px-4 py-3 border-b border-slate-500/20 flex items-center justify-between">
            <span className="text-xs font-bold">Legajos Juveniles ({reports.length})</span>
            <span className={`text-[11px] tabular-nums ${mutedCls}`}>Promedio sede: {(reports.reduce((s, r) => s + r.avgGrade, 0) / Math.max(1, reports.length)).toFixed(1)}</span>
          </div>
          <div className="divide-y divide-slate-500/15">
            {reports.map((r) => {
              const active = r.id === selected?.id;
              return (
                <button key={r.id} type="button" onClick={() => setSelectedId(r.id)} className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition-colors cursor-pointer ${active ? (isDark ? 'bg-amber-500/10' : 'bg-amber-50') : ''}`}>
                  <div className="min-w-0">
                    <p className="text-sm font-bold truncate">{r.student}</p>
                    <p className={`text-[11px] truncate ${mutedCls}`}>{r.division} · {r.school}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className={`font-mono text-sm font-bold tabular-nums ${r.avgGrade >= 7 ? 'text-emerald-500' : 'text-rose-500'}`}>{r.avgGrade.toFixed(1)}</span>
                    <p className={`text-[10px] ${mutedCls}`}>{r.tutorSigned ? 'Tutor OK' : 'Sin firma'}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {selected && (
          <div className={`lg:col-span-7 rounded-2xl border p-5 space-y-5 ${cardCls}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-amber-500">{selected.division} · {selected.school}</p>
                <h3 className="font-display text-xl font-bold">{selected.student}</h3>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setReports((p) => p.map((x) => (x.id === selected.id ? { ...x, tutorSigned: !x.tutorSigned } : x)))} className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${selected.tutorSigned ? 'bg-emerald-600/15 text-emerald-500 border border-emerald-500/30' : 'bg-amber-600 text-white'}`}>
                  {selected.tutorSigned ? 'Firma Tutor Verificada' : 'Registrar Firma Tutor'}
                </button>
                <button type="button" onClick={() => setReports((p) => p.filter((x) => x.id !== selected.id))} className="p-2 rounded-lg border border-rose-500/30 text-rose-500 cursor-pointer" title="Eliminar"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                ['Matemática', selected.subjects.mat],
                ['Lengua', selected.subjects.len],
                ['Ciencias', selected.subjects.cie],
                ['Inglés', selected.subjects.ing],
              ].map(([subj, score]) => (
                <div key={String(subj)} className={`rounded-xl border p-3 ${isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50'}`}>
                  <p className={`text-[11px] ${mutedCls}`}>{subj}</p>
                  <p className={`text-lg font-mono font-bold tabular-nums ${Number(score) >= 7 ? 'text-emerald-500' : 'text-amber-500'}`}>{Number(score).toFixed(1)}</p>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold">Carga Semanal Autorizada ({selected.weeklyTrainings} sesiones)</span>
                <span className={selected.avgGrade < 7 ? 'text-amber-500 font-semibold' : 'text-emerald-500 font-semibold'}>
                  {selected.avgGrade < 7 ? 'Sugerido: Máx 3 estímulos + Tutoría' : 'Carga deportiva completa habilitada'}
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={6}
                value={selected.weeklyTrainings}
                onChange={(e) => setReports((p) => p.map((x) => (x.id === selected.id ? { ...x, weeklyTrainings: Number(e.target.value) } : x)))}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>

            <div className={`rounded-xl p-3.5 text-xs flex items-center justify-between gap-3 ${isDark ? 'bg-slate-950 border border-slate-800' : 'bg-slate-50 border border-slate-200'}`}>
              <span>{selected.note}</span>
              <a href={buildDomainWaLink(`*${activeInstitution.name} · Seguimiento Escolar*\nAlumno: ${selected.student}\nPromedio: ${selected.avgGrade.toFixed(1)} · ${selected.note}`)} target="_blank" rel="noopener noreferrer" className="text-emerald-500 font-semibold inline-flex items-center gap-1 shrink-0">
                <MessageCircle className="w-3.5 h-3.5" /> Familia
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
   2. ACADEMIA: Certificaciones & Licencias Docentes (Radar de Vencimientos)
   ============================================================================ */
interface CoachCert {
  id: string;
  coach: string;
  credential: string;
  category: 'Técnica' | 'RCP & DEA' | 'Seguridad Infantil';
  daysLeft: number;
  hoursCompleted: number;
}

export const AcademiaCertificacionesDocentesView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { activeInstitution, theme } = useSportPro();
  const isDark = theme === 'dark';
  const [certs, setCerts] = useScopedState<CoachCert[]>(`sp_v2_certs_${scopeKey}`, []);
  const [catFilter, setCatFilter] = useState<'Todas' | CoachCert['category']>('Todas');
  const [coachIn, setCoachIn] = useState('');
  const [credIn, setCredIn] = useState('');
  const [catIn, setCatIn] = useState<CoachCert['category']>('Técnica');

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputCls = isDark ? 'rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100' : 'rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900';

  const visible = useMemo(() => certs.filter((c) => catFilter === 'Todas' || c.category === catFilter), [certs, catFilter]);

  const addCert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!coachIn.trim() || !credIn.trim()) return;
    setCerts((p) => [{ id: `c_${Date.now()}`, coach: coachIn.trim(), credential: credIn.trim(), category: catIn, daysLeft: 365, hoursCompleted: 20 }, ...p]);
    setCoachIn('');
    setCredIn('');
  };

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Award className="w-7 h-7 text-violet-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Bóveda de Licencias & Capacitación Docente</h2>
            <p className={`text-xs ${mutedCls}`}>{activeInstitution.name} · Radar de vencimientos obligatorios y horas cátedra</p>
          </div>
        </div>
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-500/10">
          {(['Todas', 'Técnica', 'RCP & DEA', 'Seguridad Infantil'] as const).map((tab) => (
            <button key={tab} type="button" onClick={() => setCatFilter(tab)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${catFilter === tab ? 'bg-violet-600 text-white' : mutedCls}`}>
              {tab}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={addCert} className={`rounded-2xl border p-3.5 flex flex-wrap items-center gap-2.5 ${cardCls}`}>
        <input required value={coachIn} onChange={(e) => setCoachIn(e.target.value)} placeholder="Profesor o DT" className={`${inputCls} flex-1 min-w-[160px]`} />
        <input required value={credIn} onChange={(e) => setCredIn(e.target.value)} placeholder="Licencia / Curso (Ej: ATFA A, RCP)" className={`${inputCls} flex-1 min-w-[180px]`} />
        <select value={catIn} onChange={(e) => setCatIn(e.target.value as CoachCert['category'])} className={inputCls}>
          <option value="Técnica">Técnica</option><option value="RCP & DEA">RCP & DEA</option><option value="Seguridad Infantil">Seguridad Infantil</option>
        </select>
        <button type="submit" className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0">
          <Plus className="w-3.5 h-3.5" /> Registrar Licencia
        </button>
      </form>

      <div className={`rounded-2xl border overflow-hidden ${cardCls}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className={isDark ? 'bg-slate-950 text-slate-400' : 'bg-slate-50 text-slate-500'}>
              <tr>
                <th className="px-4 py-3 font-semibold">Docente / Staff</th>
                <th className="px-4 py-3 font-semibold">Habilitación</th>
                <th className="px-4 py-3 font-semibold">Vigencia Restante</th>
                <th className="px-4 py-3 font-semibold text-right">Horas</th>
                <th className="px-4 py-3 font-semibold text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-500/15">
              {visible.map((c) => {
                const urgent = c.daysLeft <= 30;
                const pct = Math.min(100, Math.round((c.daysLeft / 365) * 100));
                return (
                  <tr key={c.id} className={isDark ? 'hover:bg-slate-800/40' : 'hover:bg-slate-50'}>
                    <td className="px-4 py-3 font-bold">{c.coach}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{c.credential}</p>
                      <span className={`text-[10px] ${mutedCls}`}>{c.category}</span>
                    </td>
                    <td className="px-4 py-3 w-52">
                      <div className="flex items-center justify-between text-[11px] mb-1 tabular-nums">
                        <span className={urgent ? 'text-rose-500 font-bold' : 'text-emerald-500 font-semibold'}>
                          {c.daysLeft} días
                        </span>
                        <span className={mutedCls}>{urgent ? 'Renovar urgente' : 'Vigente'}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-500/20 overflow-hidden">
                        <div className={`h-full rounded-full ${urgent ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{ width: `${pct}%` }} />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{c.hoursCompleted} hs</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button type="button" onClick={() => setCerts((p) => p.map((x) => (x.id === c.id ? { ...x, daysLeft: x.daysLeft + 365 } : x)))} className="px-2.5 py-1 rounded-md bg-emerald-600/15 text-emerald-500 font-semibold cursor-pointer">+1 Año</button>
                        <button type="button" onClick={() => setCerts((p) => p.filter((x) => x.id !== c.id))} className="p-1.5 rounded-md text-rose-500 hover:bg-rose-500/10 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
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
  );
};

/* ============================================================================
   3. ACUÁTICOS: Escuela de Natación & Carriles (Plano Interactivo de 6 Andariveles)
   ============================================================================ */
interface PoolLane {
  lane: number;
  level: string;
  coach: string;
  pace: string;
  swimmers: number;
  maxSwimmers: number;
}

export const AcuaticoEscuelaCarrilesView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { activeInstitution, theme } = useSportPro();
  const isDark = theme === 'dark';
  const [lanes, setLanes] = useScopedState<PoolLane[]>(`sp_v2_pool_lanes_${scopeKey}`, []);
  const [selectedLane, setSelectedLane] = useState(0);

  const activeLane = lanes.find((l) => l.lane === selectedLane) ?? lanes[0];
  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';
  const totalInWater = lanes.reduce((s, l) => s + l.swimmers, 0);

  const adjustSwimmer = (laneNum: number, delta: number) => {
    setLanes((p) =>
      p.map((l) =>
        l.lane === laneNum ? { ...l, swimmers: Math.max(0, Math.min(l.maxSwimmers, l.swimmers + delta)) } : l
      )
    );
  };

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Waves className="w-7 h-7 text-cyan-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Mapa de Piscina 25m · 6 Andariveles en Tiempo Real</h2>
            <p className={`text-xs ${mutedCls}`}>{activeInstitution.name} · {totalInWater} nadadores en agua ahora</p>
          </div>
        </div>
        <button type="button" onClick={() => exportDomainCsv('andariveles_natatorio.csv', [['Andarivel', 'Nivel', 'Docente', 'Ritmo', 'Nadadores', 'Cupo'], ...lanes.map((l) => [l.lane, l.level, l.coach, l.pace, l.swimmers, l.maxSwimmers])])} className="px-3.5 py-2 rounded-xl border border-cyan-500/40 text-cyan-500 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
          <Download className="w-3.5 h-3.5" /> Exportar Grilla
        </button>
      </div>

      {/* Visual Swimming Pool Lane Deck */}
      <div className={`rounded-2xl border p-4 space-y-2.5 ${isDark ? 'bg-cyan-950/20 border-cyan-900/50' : 'bg-cyan-50/70 border-cyan-200'}`}>
        <div className="flex items-center justify-between text-[11px] font-mono text-cyan-500 px-1">
          <span>CABECERA PARTIDA (0m)</span>
          <span>ANDARIVELES NATATORIO CLIMATIZADO</span>
          <span>VIRAJE (25m)</span>
        </div>
        {lanes.map((l) => {
          const pct = Math.round((l.swimmers / l.maxSwimmers) * 100);
          const isSel = l.lane === selectedLane;
          return (
            <div
              key={l.lane}
              onClick={() => setSelectedLane(l.lane)}
              className={`rounded-xl border p-3 flex flex-wrap items-center justify-between gap-3 cursor-pointer transition-colors ${
                isSel
                  ? isDark
                    ? 'bg-cyan-900/45 border-cyan-400'
                    : 'bg-white border-cyan-500 shadow-sm'
                  : isDark
                  ? 'bg-slate-900/80 border-cyan-800/40 hover:border-cyan-500/50'
                  : 'bg-white/80 border-cyan-200 hover:border-cyan-400'
              }`}
            >
              <div className="flex items-center gap-3 min-w-[210px]">
                <span className="w-8 h-8 rounded-lg bg-cyan-600 text-white font-mono font-bold text-sm flex items-center justify-center tabular-nums">
                  #{l.lane}
                </span>
                <div>
                  <p className="text-xs font-bold">{l.level}</p>
                  <p className={`text-[11px] ${mutedCls}`}>{l.coach} · Ritmo {l.pace}</p>
                </div>
              </div>

              <div className="flex-1 min-w-[140px] max-w-xs">
                <div className="flex justify-between text-[11px] font-mono tabular-nums mb-1">
                  <span>Ocupación</span>
                  <span>{l.swimmers}/{l.maxSwimmers} ({pct}%)</span>
                </div>
                <div className="h-2 rounded-full bg-cyan-500/15 overflow-hidden">
                  <div className={`h-full rounded-full ${pct >= 90 ? 'bg-amber-500' : 'bg-cyan-500'}`} style={{ width: `${pct}%` }} />
                </div>
              </div>

              <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                <button type="button" onClick={() => adjustSwimmer(l.lane, -1)} className="w-7 h-7 rounded-lg border border-slate-500/30 text-xs font-bold cursor-pointer">-</button>
                <button type="button" onClick={() => adjustSwimmer(l.lane, +1)} className="w-7 h-7 rounded-lg bg-cyan-600 text-white text-xs font-bold cursor-pointer">+</button>
              </div>
            </div>
          );
        })}
      </div>

      {activeLane && (
        <div className={`rounded-2xl border p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 ${cardCls}`}>
          <div>
            <label className={`text-[11px] block mb-1 ${mutedCls}`}>Editar Nivel — Andarivel #{activeLane.lane}</label>
            <input value={activeLane.level} onChange={(e) => setLanes((p) => p.map((x) => (x.lane === activeLane.lane ? { ...x, level: e.target.value } : x)))} className={`w-full rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
          </div>
          <div>
            <label className={`text-[11px] block mb-1 ${mutedCls}`}>Profesor a Cargo</label>
            <input value={activeLane.coach} onChange={(e) => setLanes((p) => p.map((x) => (x.lane === activeLane.lane ? { ...x, coach: e.target.value } : x)))} className={`w-full rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
          </div>
          <div>
            <label className={`text-[11px] block mb-1 ${mutedCls}`}>Ritmo Referencia (sec/100m)</label>
            <input value={activeLane.pace} onChange={(e) => setLanes((p) => p.map((x) => (x.lane === activeLane.lane ? { ...x, pace: e.target.value } : x)))} className={`w-full rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
          </div>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
   4. ACUÁTICOS: Guardavidas & Calidad de Agua (Consola Instrumento pH / Cl / °C)
   ============================================================================ */
interface WaterLog {
  id: string;
  time: string;
  ph: number;
  chlorine: number;
  tempC: number;
  guardOnDuty: string;
  deaReady: boolean;
}

export const AcuaticoSeguridadAguaView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { activeInstitution, theme, addNotification } = useSportPro();
  const isDark = theme === 'dark';
  const [ph, setPh] = useState(7.4);
  const [chlorine, setChlorine] = useState(2.1);
  const [tempC, setTempC] = useState(27.5);
  const [guardName, setGuardName] = useState('');
  const [logs, setLogs] = useScopedState<WaterLog[]>(`sp_v2_water_chem_${scopeKey}`, []);

  const phOk = ph >= 7.2 && ph <= 7.6;
  const clOk = chlorine >= 1.5 && chlorine <= 3.0;
  const tempOk = tempC >= 25 && tempC <= 29;
  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  const recordSample = () => {
    const now = new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }) + ' hs';
    setLogs((p) => [{ id: `wl_${Date.now()}`, time: now, ph, chlorine, tempC, guardOnDuty: guardName, deaReady: true }, ...p]);
    addNotification({ title: 'Muestra química asentada', body: `pH ${ph} · Cl ${chlorine} ppm · ${tempC}°C`, level: phOk && clOk ? 'info' : 'warning', moduleId: 'acuatico_seguridad_agua' });
  };

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <LifeBuoy className="w-7 h-7 text-rose-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Laboratorio de Agua & Guardia de Guardavidas</h2>
            <p className={`text-xs ${mutedCls}`}>{activeInstitution.name} · Instrumentos pH / Cloro / Temperatura y cobertura de torre</p>
          </div>
        </div>
        <button type="button" onClick={recordSample} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0">
          Registrar Medición Ahora
        </button>
      </div>

      {/* Interactive Digital Water Instruments */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className={`rounded-2xl border p-4 space-y-2 ${cardCls}`}>
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold flex items-center gap-1.5"><Droplets className="w-4 h-4 text-cyan-500" /> Nivel pH</span>
            <span className={phOk ? 'text-emerald-500 font-bold' : 'text-rose-500 font-bold'}>{phOk ? 'Óptimo (7.2–7.6)' : 'Fuera de rango'}</span>
          </div>
          <p className="font-mono text-3xl font-bold tabular-nums">{ph.toFixed(1)}</p>
          <input type="range" min={6.5} max={8.2} step={0.1} value={ph} onChange={(e) => setPh(Number(e.target.value))} className="w-full accent-cyan-500 cursor-pointer" />
        </div>

        <div className={`rounded-2xl border p-4 space-y-2 ${cardCls}`}>
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-emerald-500" /> Cloro Libre</span>
            <span className={clOk ? 'text-emerald-500 font-bold' : 'text-rose-500 font-bold'}>{clOk ? 'Seguro (1.5–3.0)' : 'Ajustar dosificador'}</span>
          </div>
          <p className="font-mono text-3xl font-bold tabular-nums">{chlorine.toFixed(1)} <span className="text-sm font-normal">ppm</span></p>
          <input type="range" min={0.5} max={4.5} step={0.1} value={chlorine} onChange={(e) => setChlorine(Number(e.target.value))} className="w-full accent-emerald-500 cursor-pointer" />
        </div>

        <div className={`rounded-2xl border p-4 space-y-2 ${cardCls}`}>
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold flex items-center gap-1.5"><Thermometer className="w-4 h-4 text-amber-500" /> Temperatura Agua</span>
            <span className={tempOk ? 'text-emerald-500 font-bold' : 'text-amber-500 font-bold'}>{tempOk ? 'Confort (25–29°C)' : 'Revisar caldera'}</span>
          </div>
          <p className="font-mono text-3xl font-bold tabular-nums">{tempC.toFixed(1)}°C</p>
          <input type="range" min={20} max={33} step={0.5} value={tempC} onChange={(e) => setTempC(Number(e.target.value))} className="w-full accent-amber-500 cursor-pointer" />
        </div>
      </div>

      <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm font-bold">Bitácora Química & Guardavidas en Torre</h3>
          <input value={guardName} onChange={(e) => setGuardName(e.target.value)} className={`rounded-lg border px-3 py-1.5 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
        </div>
        <div className="divide-y divide-slate-500/15">
          {logs.map((l) => (
            <div key={l.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-3">
                <span className="font-mono font-bold text-cyan-500 tabular-nums">{l.time}</span>
                <span className="font-semibold">{l.guardOnDuty}</span>
                <span className="text-emerald-500 font-medium">DEA + Guardavidas Activo</span>
              </div>
              <div className="flex items-center gap-4 font-mono tabular-nums">
                <span>pH {l.ph}</span>
                <span>Cl {l.chlorine} ppm</span>
                <span>{l.tempC}°C</span>
                <button type="button" onClick={() => setLogs((p) => p.filter((x) => x.id !== l.id))} className="text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   5. ACUÁTICOS: Torneos Acuáticos (Series & Siembra por Carril Centro)
   ============================================================================ */
interface SwimHeatEntry {
  id: string;
  event: string;
  lane: number;
  swimmer: string;
  club: string;
  seedTime: string;
  finalMark: string;
}

export const AcuaticoTorneosAguasView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { activeInstitution, theme } = useSportPro();
  const isDark = theme === 'dark';
  const [eventFilter, setEventFilter] = useState('100m Libre Varones');
  const [entries, setEntries] = useScopedState<SwimHeatEntry[]>(`sp_v2_swim_heats_${scopeKey}`, []);
  const [swimmerIn, setSwimmerIn] = useState('');
  const [laneIn, setLaneIn] = useState(1);
  const [markIn, setMarkIn] = useState('');

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';
  const filtered = entries.filter((e) => e.event === eventFilter).sort((a, b) => a.finalMark.localeCompare(b.finalMark));

  const addEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!swimmerIn.trim()) return;
    setEntries((p) => [...p, { id: `sh_${Date.now()}`, event: eventFilter, lane: laneIn, swimmer: swimmerIn.trim(), club: activeInstitution.name, seedTime: markIn, finalMark: markIn }]);
    setSwimmerIn('');
  };

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Trophy className="w-7 h-7 text-amber-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Mesa de Cronometraje Acuático & Podios</h2>
            <p className={`text-xs ${mutedCls}`}>Siembra por andariveles centrales (4-5-3-6) y registro oficial de marcas</p>
          </div>
        </div>
        <select value={eventFilter} onChange={(e) => setEventFilter(e.target.value)} className={`rounded-xl border px-3 py-2 text-xs font-semibold ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`}>
          <option>100m Libre Varones</option>
          <option>50m Mariposa Damas</option>
          <option>Posta 4x50m Combinado</option>
        </select>
      </div>

      {filtered.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {filtered.slice(0, 3).map((podium, i) => (
            <div key={podium.id} className={`rounded-2xl border p-4 flex items-center justify-between ${cardCls}`}>
              <div>
                <p className="text-[11px] font-mono text-amber-500 font-bold">{i === 0 ? 'ORO · 1° PUESTO' : i === 1 ? 'PLATA · 2° PUESTO' : 'BRONCE · 3° PUESTO'}</p>
                <p className="font-display text-sm font-bold mt-0.5">{podium.swimmer}</p>
                <p className={`text-[11px] ${mutedCls}`}>{podium.club} · Carril {podium.lane}</p>
              </div>
              <span className="font-mono text-xl font-bold tabular-nums text-cyan-500">{podium.finalMark}</span>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={addEntry} className={`rounded-2xl border p-3.5 flex flex-wrap gap-2 items-center ${cardCls}`}>
        <input required value={swimmerIn} onChange={(e) => setSwimmerIn(e.target.value)} placeholder="Nadador/a" className={`rounded-lg border px-3 py-2 text-xs flex-1 min-w-[160px] ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
        <input type="number" min={1} max={8} value={laneIn} onChange={(e) => setLaneIn(Number(e.target.value))} className={`rounded-lg border px-3 py-2 text-xs w-20 tabular-nums ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} title="Carril" />
        <input value={markIn} onChange={(e) => setMarkIn(e.target.value)} placeholder="0:54.10" className={`rounded-lg border px-3 py-2 text-xs w-28 font-mono ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
        <button type="submit" className="px-4 py-2 rounded-lg bg-cyan-600 text-white text-xs font-bold cursor-pointer">Cargar Marca</button>
      </form>

      <div className={`rounded-2xl border divide-y divide-slate-500/15 ${cardCls}`}>
        {filtered.map((row, idx) => (
          <div key={row.id} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <span className="font-mono font-bold w-6 text-center tabular-nums">{idx + 1}°</span>
              <span className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-500 font-mono font-bold">C{row.lane}</span>
              <div>
                <p className="font-bold">{row.swimmer}</p>
                <p className={`text-[11px] ${mutedCls}`}>{row.club} · Previa {row.seedTime}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <input value={row.finalMark} onChange={(e) => setEntries((p) => p.map((x) => (x.id === row.id ? { ...x, finalMark: e.target.value } : x)))} className={`w-24 rounded-lg border px-2 py-1 text-right font-mono font-bold tabular-nums ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`} />
              <button type="button" onClick={() => setEntries((p) => p.filter((x) => x.id !== row.id))} className="text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   6. COMBATE: Grados, Cinturones & Examen (Escalera de Cinturones por Color)
   ============================================================================ */
interface BeltCandidate {
  id: string;
  athlete: string;
  discipline: string;
  currentBelt: string;
  nextBelt: string;
  kataScore: number;
  promoted: boolean;
}

const BELT_COLORS: Record<string, string> = {
  Blanco: 'bg-slate-100 text-slate-900 border-slate-300',
  Amarillo: 'bg-yellow-400 text-slate-950 border-yellow-500',
  Verde: 'bg-emerald-600 text-white border-emerald-700',
  Azul: 'bg-blue-600 text-white border-blue-700',
  Marrón: 'bg-amber-800 text-white border-amber-900',
  Negro: 'bg-slate-950 text-amber-400 border-amber-500',
};

export const CombateGradosTatamiView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { activeInstitution, theme, addNotification } = useSportPro();
  const isDark = theme === 'dark';
  const [candidates, setCandidates] = useScopedState<BeltCandidate[]>(`sp_v2_belts_${scopeKey}`, []);
  const [athleteIn, setAthleteIn] = useState('');
  const [currBeltIn, setCurrBeltIn] = useState('Blanco');
  const [nextBeltIn, setNextBeltIn] = useState('Amarillo');

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  const promote = (id: string) => {
    setCandidates((p) => p.map((c) => (c.id === id ? { ...c, promoted: !c.promoted } : c)));
    addNotification({ title: 'Acta de graduación actualizada', body: 'Estado de cinturón guardado en padrón marcial.', level: 'info', moduleId: 'combate_grados_tatami' });
  };

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 space-y-4 ${cardCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Swords className="w-7 h-7 text-rose-500" />
            <div>
              <h2 className="font-display text-lg font-bold">Escalera de Cinturones & Mesa de Examen</h2>
              <p className={`text-xs ${mutedCls}`}>{activeInstitution.name} · Progresión oficial de grados kyū / dan y tatamis</p>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {Object.entries(BELT_COLORS).map(([belt, cls]) => (
            <div key={belt} className={`rounded-xl border px-3 py-2 text-center text-xs font-bold ${cls}`}>
              {belt}
            </div>
          ))}
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!athleteIn.trim()) return;
          setCandidates((p) => [{ id: `bc_${Date.now()}`, athlete: athleteIn.trim(), discipline: 'Judo / Karate', currentBelt: currBeltIn, nextBelt: nextBeltIn, kataScore: 85, promoted: false }, ...p]);
          setAthleteIn('');
        }}
        className={`rounded-2xl border p-3.5 flex flex-wrap gap-2 items-center ${cardCls}`}
      >
        <input required value={athleteIn} onChange={(e) => setAthleteIn(e.target.value)} placeholder="Nombre del practicante" className={`rounded-lg border px-3 py-2 text-xs flex-1 min-w-[160px] ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
        <select value={currBeltIn} onChange={(e) => setCurrBeltIn(e.target.value)} className={`rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`}>
          {Object.keys(BELT_COLORS).map((b) => <option key={b}>{b}</option>)}
        </select>
        <span className="text-xs font-bold">→</span>
        <select value={nextBeltIn} onChange={(e) => setNextBeltIn(e.target.value)} className={`rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`}>
          {Object.keys(BELT_COLORS).map((b) => <option key={b}>{b}</option>)}
        </select>
        <button type="submit" className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer">Sumar a Mesa</button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {candidates.map((c) => (
          <div key={c.id} className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className={`text-[11px] font-semibold ${mutedCls}`}>{c.discipline}</p>
                <h3 className="font-display text-sm font-bold">{c.athlete}</h3>
              </div>
              <button type="button" onClick={() => setCandidates((p) => p.filter((x) => x.id !== c.id))} className="text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
            <div className="flex items-center gap-2 text-[11px] font-bold">
              <span className={`px-2.5 py-1 rounded-lg border ${BELT_COLORS[c.currentBelt] || ''}`}>{c.currentBelt}</span>
              <span>→</span>
              <span className={`px-2.5 py-1 rounded-lg border ${BELT_COLORS[c.nextBelt] || ''}`}>{c.nextBelt}</span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-500/15 text-xs">
              <span className="font-mono tabular-nums">Kata / Técnica: <strong>{c.kataScore}/100</strong></span>
              <button type="button" onClick={() => promote(c.id)} className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${c.promoted ? 'bg-emerald-600 text-white' : 'border border-emerald-500/40 text-emerald-500'}`}>
                {c.promoted ? 'Promovido' : 'Aprobar Grado'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   7. COMBATE: Sparring Seguro & Pesaje (Báscula Oficial kg + Protecciones)
   ============================================================================ */
interface WeighBout {
  id: string;
  weightClass: string;
  limitKg: number;
  fighterA: string;
  weightAKg: number;
  fighterB: string;
  weightBKg: number;
  gearChecked: boolean;
}

export const CombateSparringPesajeView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [bouts, setBouts] = useScopedState<WeighBout[]>(`sp_v2_weigh_${scopeKey}`, []);
  const [fA, setFA] = useState('');
  const [fB, setFB] = useState('');
  const [limitKg, setLimitKg] = useState(68);

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div>
          <h2 className="font-display text-lg font-bold">Báscula Oficial de Pesaje & Cruces de Sparring</h2>
          <p className={`text-xs ${mutedCls}`}>Control estricto de categoría en kilogramos y verificación obligatoria de cabezal + bucal</p>
        </div>
        <button type="button" onClick={() => exportDomainCsv('pesaje_sparring.csv', [['Categoría', 'Límite kg', 'Púgil A', 'Peso A', 'Púgil B', 'Peso B', 'Protecciones'], ...bouts.map((b) => [b.weightClass, b.limitKg, b.fighterA, b.weightAKg, b.fighterB, b.weightBKg, b.gearChecked ? 'OK' : 'Pendiente'])])} className="px-3.5 py-2 rounded-xl border border-slate-500/30 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
          <Download className="w-3.5 h-3.5" /> Acta CSV
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!fA.trim() || !fB.trim()) return;
          setBouts((p) => [{ id: `wb_${Date.now()}`, weightClass: `-${limitKg} kg`, limitKg, fighterA: fA.trim(), weightAKg: limitKg - 0.5, fighterB: fB.trim(), weightBKg: limitKg - 0.3, gearChecked: true }, ...p]);
          setFA('');
          setFB('');
        }}
        className={`rounded-2xl border p-3.5 flex flex-wrap gap-2.5 items-center ${cardCls}`}
      >
        <input required value={fA} onChange={(e) => setFA(e.target.value)} placeholder="Esquina Roja" className={`rounded-lg border px-3 py-2 text-xs flex-1 min-w-[140px] ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
        <span className="text-xs font-bold text-rose-500">VS</span>
        <input required value={fB} onChange={(e) => setFB(e.target.value)} placeholder="Esquina Azul" className={`rounded-lg border px-3 py-2 text-xs flex-1 min-w-[140px] ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
        <input type="number" value={limitKg} onChange={(e) => setLimitKg(Number(e.target.value))} className={`rounded-lg border px-3 py-2 text-xs w-24 tabular-nums ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} title="Límite kg" />
        <button type="submit" className="px-4 py-2 rounded-lg bg-amber-600 text-white text-xs font-bold cursor-pointer">Armar Cruce</button>
      </form>

      <div className="space-y-3">
        {bouts.map((b) => {
          const okA = b.weightAKg <= b.limitKg;
          const okB = b.weightBKg <= b.limitKg;
          return (
            <div key={b.id} className={`rounded-2xl border p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center ${cardCls}`}>
              <div className="lg:col-span-4 flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-mono text-rose-500 font-bold">ESQUINA ROJA · {b.weightClass}</p>
                  <p className="font-display text-sm font-bold">{b.fighterA}</p>
                </div>
                <div className="text-right">
                  <input type="number" step="0.1" value={b.weightAKg} onChange={(e) => setBouts((p) => p.map((x) => (x.id === b.id ? { ...x, weightAKg: Number(e.target.value) } : x)))} className={`w-20 rounded-lg border px-2 py-1 text-right font-mono font-bold tabular-nums text-xs ${okA ? 'text-emerald-500 border-emerald-500/40' : 'text-rose-500 border-rose-500'}`} />
                  <p className={`text-[10px] ${mutedCls}`}>{okA ? 'En Peso' : '+Excedido'}</p>
                </div>
              </div>

              <div className="lg:col-span-4 flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-mono text-blue-500 font-bold">ESQUINA AZUL · Lím {b.limitKg} kg</p>
                  <p className="font-display text-sm font-bold">{b.fighterB}</p>
                </div>
                <div className="text-right">
                  <input type="number" step="0.1" value={b.weightBKg} onChange={(e) => setBouts((p) => p.map((x) => (x.id === b.id ? { ...x, weightBKg: Number(e.target.value) } : x)))} className={`w-20 rounded-lg border px-2 py-1 text-right font-mono font-bold tabular-nums text-xs ${okB ? 'text-emerald-500 border-emerald-500/40' : 'text-rose-500 border-rose-500'}`} />
                  <p className={`text-[10px] ${mutedCls}`}>{okB ? 'En Peso' : '+Excedido'}</p>
                </div>
              </div>

              <div className="lg:col-span-4 flex items-center justify-end gap-2">
                <button type="button" onClick={() => setBouts((p) => p.map((x) => (x.id === b.id ? { ...x, gearChecked: !x.gearChecked } : x)))} className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${b.gearChecked ? 'bg-emerald-600/15 text-emerald-500 border border-emerald-500/30' : 'bg-rose-600 text-white'}`}>
                  {b.gearChecked ? 'Protecciones Verificadas' : 'Falta Cabezal/Bucal'}
                </button>
                <button type="button" onClick={() => setBouts((p) => p.filter((x) => x.id !== b.id))} className="p-2 text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ============================================================================
   8. ARTE: Talleres Artísticos & Salas Acústicas (Grilla Horaria por Sala)
   ============================================================================ */
interface RehearsalBlock {
  id: string;
  room: 'Sala Espejos' | 'Estudio Acústico B' | 'Auditorio';
  timeSlot: string;
  groupName: string;
  repertoire: string;
  teacher: string;
}

export const ArteTalleresEnsayosView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [roomFilter, setRoomFilter] = useState<'Todas' | RehearsalBlock['room']>('Todas');
  const [blocks, setBlocks] = useScopedState<RehearsalBlock[]>(`sp_v2_art_rooms_${scopeKey}`, []);
  const [groupIn, setGroupIn] = useState('');
  const [slotIn, setSlotIn] = useState('');
  const [roomIn, setRoomIn] = useState<RehearsalBlock['room']>('Sala Espejos');

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';
  const rooms: Array<RehearsalBlock['room']> = ['Sala Espejos', 'Estudio Acústico B', 'Auditorio'];

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Music className="w-7 h-7 text-fuchsia-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Cronograma de Salas Acústicas & Talleres Culturales</h2>
            <p className={`text-xs ${mutedCls}`}>Disponibilidad sin solapamiento por sala insonorizada y repertorio activo</p>
          </div>
        </div>
        <div className="flex gap-1.5">
          {(['Todas', ...rooms] as const).map((r) => (
            <button key={r} type="button" onClick={() => setRoomFilter(r)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${roomFilter === r ? 'bg-fuchsia-600 text-white' : mutedCls}`}>{r}</button>
          ))}
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!groupIn.trim()) return;
          setBlocks((p) => [{ id: `ar_${Date.now()}`, room: roomIn, timeSlot: slotIn, groupName: groupIn.trim(), repertoire: 'Repertorio Temporada', teacher: 'Docente Arte' }, ...p]);
          setGroupIn('');
        }}
        className={`rounded-2xl border p-3.5 flex flex-wrap gap-2 items-center ${cardCls}`}
      >
        <select value={roomIn} onChange={(e) => setRoomIn(e.target.value as RehearsalBlock['room'])} className={`rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`}>
          {rooms.map((r) => <option key={r}>{r}</option>)}
        </select>
        <input value={slotIn} onChange={(e) => setSlotIn(e.target.value)} className={`rounded-lg border px-3 py-2 text-xs w-36 ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
        <input required value={groupIn} onChange={(e) => setGroupIn(e.target.value)} placeholder="Taller o elenco a ensayar" className={`rounded-lg border px-3 py-2 text-xs flex-1 min-w-[180px] ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
        <button type="submit" className="px-4 py-2 rounded-lg bg-fuchsia-600 text-white text-xs font-bold cursor-pointer">Reservar Sala</button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {rooms.filter((r) => roomFilter === 'Todas' || roomFilter === r).map((room) => (
          <div key={room} className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
            <div className="flex items-center justify-between border-b border-slate-500/20 pb-2">
              <h3 className="font-display text-sm font-bold">{room}</h3>
              <span className="text-[11px] font-mono text-fuchsia-500">{blocks.filter((b) => b.room === room).length} turnos</span>
            </div>
            <div className="space-y-2.5">
              {blocks.filter((b) => b.room === room).map((b) => (
                <div key={b.id} className={`rounded-xl border p-3 space-y-1 ${isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono font-bold text-fuchsia-500 tabular-nums">{b.timeSlot}</span>
                    <button type="button" onClick={() => setBlocks((p) => p.filter((x) => x.id !== b.id))} className="text-rose-500 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                  </div>
                  <p className="text-xs font-bold">{b.groupName}</p>
                  <p className={`text-[11px] ${mutedCls}`}>{b.repertoire} · {b.teacher}</p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   9. ARTE: Muestras, Vestuario & Jurados (Guión de Escena + Rúbrica 3 Criterios)
   ============================================================================ */
interface StageCue {
  id: string;
  cueNumber: number;
  actTitle: string;
  wardrobeOk: boolean;
  techOk: boolean;
  techScore: number;
  expressionScore: number;
  stagingScore: number;
}

export const ArteMuestrasJuradosView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [cues, setCues] = useScopedState<StageCue[]>(`sp_v2_stage_cues_${scopeKey}`, []);
  const [actIn, setActIn] = useState('');

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  const updateScore = (id: string, field: 'techScore' | 'expressionScore' | 'stagingScore', val: number) => {
    setCues((p) => p.map((c) => (c.id === id ? { ...c, [field]: val } : c)));
  };

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Sparkles className="w-7 h-7 text-amber-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Guión de Gala, Vestuario & Rúbrica de Jurado</h2>
            <p className={`text-xs ${mutedCls}`}>Orden correlativo de escena, chequeo técnico de luces/vestuario y puntaje 3 criterios</p>
          </div>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!actIn.trim()) return;
            setCues((p) => [...p, { id: `scu_${Date.now()}`, cueNumber: p.length + 1, actTitle: actIn.trim(), wardrobeOk: false, techOk: false, techScore: 8, expressionScore: 8, stagingScore: 8 }]);
            setActIn('');
          }}
          className="flex gap-2"
        >
          <input required value={actIn} onChange={(e) => setActIn(e.target.value)} placeholder="Nuevo cuadro escénico..." className={`rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
          <button type="submit" className="px-3.5 py-2 rounded-lg bg-amber-600 text-white text-xs font-bold cursor-pointer">+ Cuadro</button>
        </form>
      </div>

      <div className="space-y-3">
        {cues.map((c) => {
          const total = ((c.techScore + c.expressionScore + c.stagingScore) / 3).toFixed(1);
          return (
            <div key={c.id} className={`rounded-2xl border p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center ${cardCls}`}>
              <div className="lg:col-span-4 flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-500 font-mono font-bold text-sm flex items-center justify-center shrink-0">
                  #{c.cueNumber}
                </span>
                <div>
                  <h3 className="font-display text-sm font-bold">{c.actTitle}</h3>
                  <div className="flex gap-2 mt-1">
                    <button type="button" onClick={() => setCues((p) => p.map((x) => (x.id === c.id ? { ...x, wardrobeOk: !x.wardrobeOk } : x)))} className={`text-[11px] font-semibold cursor-pointer ${c.wardrobeOk ? 'text-emerald-500' : 'text-amber-500'}`}>
                      {c.wardrobeOk ? 'Vestuario Listo' : 'Falta Vestuario'}
                    </button>
                    <span className={mutedCls}>·</span>
                    <button type="button" onClick={() => setCues((p) => p.map((x) => (x.id === c.id ? { ...x, techOk: !x.techOk } : x)))} className={`text-[11px] font-semibold cursor-pointer ${c.techOk ? 'text-emerald-500' : 'text-amber-500'}`}>
                      {c.techOk ? 'Luces/Sonido OK' : 'Prueba Técnica'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 grid grid-cols-3 gap-3 text-xs">
                {[
                  ['Técnica', 'techScore', c.techScore],
                  ['Expresión', 'expressionScore', c.expressionScore],
                  ['Puesta', 'stagingScore', c.stagingScore],
                ].map(([lbl, key, val]) => (
                  <div key={String(key)}>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className={mutedCls}>{lbl}</span>
                      <span className="font-mono font-bold tabular-nums">{val}/10</span>
                    </div>
                    <input type="range" min={1} max={10} value={Number(val)} onChange={(e) => updateScore(c.id, key as 'techScore' | 'expressionScore' | 'stagingScore', Number(e.target.value))} className="w-full accent-amber-500 cursor-pointer" />
                  </div>
                ))}
              </div>

              <div className="lg:col-span-2 flex items-center justify-end gap-3">
                <div className="text-right">
                  <p className={`text-[10px] ${mutedCls}`}>Jurado</p>
                  <p className="font-mono text-lg font-bold text-amber-500 tabular-nums">{total}</p>
                </div>
                <button type="button" onClick={() => setCues((p) => p.filter((x) => x.id !== c.id))} className="text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
