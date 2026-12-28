import React, { useState } from 'react';
import {
  BookOpen,
  Boxes,
  Building2,
  ClipboardList,
  Clock,
  Download,
  Droplets,
  Flame,
  Lock,
  Mic,
  NotebookPen,
  Plus,
  Repeat,
  ShieldCheck,
  Star,
  Trash2,
  UserCheck,
  Users,
  Workflow,
  Wrench,
} from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import { exportDomainCsv, formatARS, useScopedState } from './domainUtils';

/* ============================================================================
   1. INFRAESTRUCTURA: Obras Civiles & Presupuestos ARS$ (Barras de Avance)
   ============================================================================ */
interface CivilProject {
  id: string;
  project: string;
  phase: 'Proyecto' | 'Licitación' | 'Ejecución' | 'Habilitado';
  progressPct: number;
  budgetArs: number;
  spentArs: number;
}

export const InfraObrasProyectosView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [projects, setProjects] = useScopedState<CivilProject[]>(`sp_v2_infra_obras_${scopeKey}`, []);
  const [nameIn, setNameIn] = useState('');

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Building2 className="w-7 h-7 text-amber-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Tablero de Obras Civiles, Habilitaciones & Ejecución ARS$</h2>
            <p className="text-xs text-slate-400">Avance físico por etapa de obra y control presupuestario en pesos</p>
          </div>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!nameIn.trim()) return;
            setProjects((p) => [{ id: `ob_${Date.now()}`, project: nameIn.trim(), phase: 'Proyecto', progressPct: 15, budgetArs: 4000000, spentArs: 600000 }, ...p]);
            setNameIn('');
          }}
          className="flex gap-2"
        >
          <input required value={nameIn} onChange={(e) => setNameIn(e.target.value)} placeholder="Nueva obra o reforma..." className={`rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
          <button type="submit" className="px-3.5 py-2 rounded-lg bg-amber-600 text-white text-xs font-bold cursor-pointer">+ Obra</button>
        </form>
      </div>

      <div className="space-y-4">
        {projects.map((pr) => (
          <div key={pr.id} className={`rounded-2xl border p-5 space-y-3 ${cardCls}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-amber-500 uppercase">{pr.phase}</span>
                <h3 className="font-display text-base font-bold">{pr.project}</h3>
              </div>
              <span className="font-mono text-sm font-bold tabular-nums">{formatARS(pr.spentArs)} / {formatARS(pr.budgetArs)}</span>
            </div>
            <input type="range" min={0} max={100} value={pr.progressPct} onChange={(e) => setProjects((p) => p.map((x) => (x.id === pr.id ? { ...x, progressPct: Number(e.target.value) } : x)))} className="w-full accent-amber-500 cursor-pointer" />
            <div className="flex justify-between text-xs font-mono tabular-nums text-slate-400">
              <span>Avance certificado: <strong className="text-emerald-500">{pr.progressPct}%</strong></span>
              <button type="button" onClick={() => setProjects((p) => p.filter((x) => x.id !== pr.id))} className="text-rose-500 cursor-pointer">Eliminar</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   2. INFRAESTRUCTURA: Energía, Riego & Calderas (Interruptores de Predio)
   ============================================================================ */
interface UtilityZone {
  id: string;
  label: string;
  active: boolean;
  consumption: string;
}

export const InfraEnergiaClimatizacionView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [boilerTarget, setBoilerTarget] = useState(24);
  const [zones, setZones] = useScopedState<UtilityZone[]>(`sp_v2_infra_utils_${scopeKey}`, []);

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Flame className="w-7 h-7 text-cyan-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Consola de Energía, Calderas & Riego Automatizado</h2>
            <p className="text-xs text-slate-400">Encendido sectorizado de tableros e impulsión de agua</p>
          </div>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <span>Caldera Pileta:</span>
          <strong className="font-mono text-lg text-cyan-500 tabular-nums">{boilerTarget}°C</strong>
          <input type="range" min={24} max={32} value={boilerTarget} onChange={(e) => setBoilerTarget(Number(e.target.value))} className="accent-cyan-500 cursor-pointer" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {zones.map((z) => (
          <div key={z.id} className={`rounded-2xl border p-4 flex items-center justify-between gap-3 ${cardCls}`}>
            <div>
              <h3 className="font-display text-sm font-bold">{z.label}</h3>
              <p className="font-mono text-xs text-slate-400 mt-0.5 tabular-nums">Consumo actual: {z.consumption}</p>
            </div>
            <button type="button" onClick={() => setZones((p) => p.map((x) => (x.id === z.id ? { ...x, active: !x.active } : x)))} className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${z.active ? 'bg-emerald-600 text-white' : 'bg-slate-500/20 text-slate-400'}`}>
              {z.active ? 'ENCENDIDO' : 'APAGADO'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   3. INFRAESTRUCTURA: Garita de Portón, Rondas & CCTV
   ============================================================================ */
interface PatrolCheckpoint {
  id: string;
  sector: string;
  cameraStatus: 'Grabando HD' | 'Revisar Enlace';
  lastPatrol: string;
  guardNote: string;
}

export const InfraControlAccesosCctvView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [checks, setChecks] = useScopedState<PatrolCheckpoint[]>(`sp_v2_cctv_patrol_${scopeKey}`, []);

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  const stampPatrol = (id: string) => {
    const now = new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }) + ' hs';
    setChecks((p) => p.map((c) => (c.id === id ? { ...c, lastPatrol: now } : c)));
  };

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex items-center justify-between ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Lock className="w-7 h-7 text-rose-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Garita de Portón, Rondas de Vigilancia & Matriz CCTV</h2>
            <p className="text-xs text-slate-400">Fichado de recorridas nocturnas y estado de nodos NVR</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {checks.map((ch) => (
          <div key={ch.id} className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
            <div className="flex justify-between items-center text-xs">
              <span className={`font-bold ${ch.cameraStatus === 'Grabando HD' ? 'text-emerald-500' : 'text-amber-500'}`}>{ch.cameraStatus}</span>
              <span className="font-mono tabular-nums text-slate-400">{ch.lastPatrol}</span>
            </div>
            <h3 className="font-display text-sm font-bold">{ch.sector}</h3>
            <p className="text-xs text-slate-400">{ch.guardNote}</p>
            <button type="button" onClick={() => stampPatrol(ch.id)} className="w-full py-2 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer">
              Fichar Ronda Ahora
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   4. DT: XI Titular & Esquemas (Cancha Táctica SVG Interactiva)
   ============================================================================ */
type FormationKey = '4-3-3' | '4-4-2' | '3-5-2';
const FORMATION_COORDS: Record<FormationKey, Array<{ num: number; x: number; y: number; defaultName: string }>> = {
  '4-3-3': [
    { num: 1, x: 50, y: 88, defaultName: 'ARQ' },
    { num: 4, x: 82, y: 70, defaultName: 'LD' },
    { num: 2, x: 62, y: 72, defaultName: 'DFC' },
    { num: 6, x: 38, y: 72, defaultName: 'DFC' },
    { num: 3, x: 18, y: 70, defaultName: 'LI' },
    { num: 5, x: 50, y: 53, defaultName: 'MC' },
    { num: 8, x: 70, y: 46, defaultName: 'MI' },
    { num: 10, x: 30, y: 46, defaultName: 'MP' },
    { num: 7, x: 80, y: 24, defaultName: 'ED' },
    { num: 9, x: 50, y: 18, defaultName: 'DC' },
    { num: 11, x: 20, y: 24, defaultName: 'EI' },
  ],
  '4-4-2': [
    { num: 1, x: 50, y: 88, defaultName: 'ARQ' },
    { num: 4, x: 82, y: 70, defaultName: 'LD' },
    { num: 2, x: 62, y: 72, defaultName: 'DFC' },
    { num: 6, x: 38, y: 72, defaultName: 'DFC' },
    { num: 3, x: 18, y: 70, defaultName: 'LI' },
    { num: 8, x: 80, y: 48, defaultName: 'MD' },
    { num: 5, x: 60, y: 50, defaultName: 'MC' },
    { num: 10, x: 40, y: 50, defaultName: 'MC' },
    { num: 11, x: 20, y: 48, defaultName: 'MI' },
    { num: 9, x: 60, y: 22, defaultName: 'DC' },
    { num: 7, x: 40, y: 22, defaultName: 'DC' },
  ],
  '3-5-2': [
    { num: 1, x: 50, y: 88, defaultName: 'ARQ' },
    { num: 2, x: 72, y: 72, defaultName: 'DFC' },
    { num: 6, x: 50, y: 74, defaultName: 'DFC' },
    { num: 3, x: 28, y: 72, defaultName: 'DFC' },
    { num: 4, x: 85, y: 50, defaultName: 'CAD' },
    { num: 5, x: 62, y: 52, defaultName: 'MC' },
    { num: 10, x: 50, y: 40, defaultName: 'MP' },
    { num: 8, x: 38, y: 52, defaultName: 'MC' },
    { num: 11, x: 15, y: 50, defaultName: 'CAI' },
    { num: 9, x: 60, y: 20, defaultName: 'DC' },
    { num: 7, x: 40, y: 20, defaultName: 'DC' },
  ],
};

export const DtPizarraConvocatoriaTitularesView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [formation, setFormation] = useScopedState<FormationKey>(`sp_v2_dt_form_${scopeKey}`, '4-3-3');
  const [names, setNames] = useScopedState<Record<number, string>>(`sp_v2_dt_xi_${scopeKey}`, {});
  const [selectedNum, setSelectedNum] = useState<number>(9);

  const coords = FORMATION_COORDS[formation];
  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <ClipboardList className="w-7 h-7 text-emerald-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Pizarra Táctica XI Titular & Esquemas de Partido</h2>
            <p className="text-xs text-slate-400">Hacé clic en cualquier dorsal en cancha para asignar titular y cambiar dibujo táctico</p>
          </div>
        </div>
        <div className="flex gap-1.5">
          {(['4-3-3', '4-4-2', '3-5-2'] as const).map((f) => (
            <button key={f} type="button" onClick={() => setFormation(f)} className={`px-3.5 py-2 rounded-xl font-mono text-xs font-bold cursor-pointer ${formation === f ? 'bg-emerald-600 text-white' : 'border border-slate-500/30'}`}>
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className={`lg:col-span-7 rounded-2xl border p-4 ${cardCls}`}>
          <div className="relative w-full aspect-[4/3] rounded-xl bg-gradient-to-b from-emerald-900 to-emerald-950 border border-emerald-500/40 overflow-hidden">
            {/* Pitch Lines */}
            <div className="absolute inset-4 border border-white/30 rounded pointer-events-none" />
            <div className="absolute left-4 right-4 top-1/2 border-t border-white/30 pointer-events-none" />
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 rounded-full border border-white/30 pointer-events-none" />
            {coords.map((p) => {
              const display = names[p.num] || p.defaultName;
              const isSel = selectedNum === p.num;
              return (
                <button
                  key={p.num}
                  type="button"
                  onClick={() => setSelectedNum(p.num)}
                  style={{ left: `${p.x}%`, top: `${p.y}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-0.5 cursor-pointer group`}
                >
                  <span className={`w-8 h-8 rounded-full font-mono text-xs font-bold flex items-center justify-center shadow ${isSel ? 'bg-rose-600 text-white ring-2 ring-white' : 'bg-white text-slate-950'}`}>
                    {p.num}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-black/70 text-[10px] font-semibold text-white whitespace-nowrap max-w-[100px] truncate">
                    {display}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className={`lg:col-span-5 rounded-2xl border p-4 space-y-3 ${cardCls}`}>
          <h3 className="font-display text-sm font-bold">Asignar Titular — Dorsal #{selectedNum}</h3>
          <input
            value={names[selectedNum] ?? coords.find((c) => c.num === selectedNum)?.defaultName ?? ''}
            onChange={(e) => setNames((p) => ({ ...p, [selectedNum]: e.target.value }))}
            className={`w-full rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`}
          />
          <div className="divide-y divide-slate-500/15 max-h-64 overflow-y-auto text-xs">
            {coords.map((c) => (
              <button key={c.num} type="button" onClick={() => setSelectedNum(c.num)} className={`w-full text-left py-2 flex items-center justify-between cursor-pointer ${selectedNum === c.num ? 'text-emerald-500 font-bold' : ''}`}>
                <span>#{c.num} · {names[c.num] || c.defaultName}</span>
                <span className="text-[10px] text-slate-400">Editar</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   5. DT: Charlas de Vestuario (Teleprompter en 3 Momentos)
   ============================================================================ */
interface BriefingSlide {
  id: string;
  moment: 'Previa 00\'' | 'Entretiempo 45\'' | 'Cierre Post-Partido';
  headline: string;
  keyPoints: string[];
}

export const DtCharlasVestuarioObjetivosView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [slides, setSlides] = useScopedState<BriefingSlide[]>(`sp_v2_dt_talks_${scopeKey}`, []);
  const [activeIdx, setActiveIdx] = useState(0);
  const [newPoint, setNewPoint] = useState('');

  const active = slides[activeIdx] ?? slides[0];
  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Mic className="w-7 h-7 text-rose-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Guión de Vestuario & Teleprompter de Partido</h2>
            <p className="text-xs text-slate-400">Diapositivas limpias de lectura rápida para vestuario en los 3 momentos clave</p>
          </div>
        </div>
        <div className="flex gap-2">
          {slides.map((s, idx) => (
            <button key={s.id} type="button" onClick={() => setActiveIdx(idx)} className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${activeIdx === idx ? 'bg-rose-600 text-white' : 'border border-slate-500/30'}`}>
              {s.moment}
            </button>
          ))}
        </div>
      </div>

      {active && (
        <div className={`rounded-2xl border p-6 space-y-5 ${cardCls}`}>
          <div>
            <p className="font-mono text-xs text-rose-500 font-bold uppercase">{active.moment}</p>
            <input
              value={active.headline}
              onChange={(e) => setSlides((p) => p.map((s, i) => (i === activeIdx ? { ...s, headline: e.target.value } : s)))}
              className="w-full bg-transparent font-display text-2xl font-bold outline-none border-b border-transparent focus:border-rose-500 pb-1"
            />
          </div>
          <ul className="space-y-2.5">
            {active.keyPoints.map((pt, i) => (
              <li key={i} className={`rounded-xl border p-3.5 text-sm font-medium flex items-center justify-between gap-3 ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <span>{i + 1}. {pt}</span>
                <button type="button" onClick={() => setSlides((p) => p.map((s, idx) => (idx === activeIdx ? { ...s, keyPoints: s.keyPoints.filter((_, k) => k !== i) } : s)))} className="text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </li>
            ))}
          </ul>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newPoint.trim()) return;
              setSlides((p) => p.map((s, idx) => (idx === activeIdx ? { ...s, keyPoints: [...s.keyPoints, newPoint.trim()] } : s)));
              setNewPoint('');
            }}
            className="flex gap-2"
          >
            <input value={newPoint} onChange={(e) => setNewPoint(e.target.value)} placeholder="Agregar consigna táctica corta..." className={`flex-1 rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
            <button type="submit" className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer">+ Consigna</button>
          </form>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
   6. DT: Mesa del Cuerpo Técnico & Estaciones Simultáneas
   ============================================================================ */
interface StationSlot {
  station: string;
  roleOwner: string;
  task: string;
  minutes: number;
  zone: string;
}

export const DtReunionesStaffMicrociclosView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [stations, setStations] = useScopedState<StationSlot[]>(`sp_v2_dt_stations_${scopeKey}`, []);

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex items-center justify-between ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Workflow className="w-7 h-7 text-sky-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Mesa del Cuerpo Técnico & Rotación de 4 Estaciones</h2>
            <p className="text-xs text-slate-400">Coordinación simultánea entre DT, Ayudante de Campo, PF y Entrenador de Arqueros</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {stations.map((st, idx) => (
          <div key={st.station} className={`rounded-2xl border p-4 space-y-2.5 ${cardCls}`}>
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-sky-500">{st.station}</span>
              <span className="font-mono text-xs font-bold tabular-nums">{st.minutes} min · {st.zone}</span>
            </div>
            <p className="text-xs font-semibold text-emerald-500">{st.roleOwner}</p>
            <input
              value={st.task}
              onChange={(e) => setStations((p) => p.map((x, i) => (i === idx ? { ...x, task: e.target.value } : x)))}
              className={`w-full rounded-lg border px-3 py-2 text-xs font-medium ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
            />
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   7. DT: Ventanas de Cambio & Plan B (Escenarios Condicionales)
   ============================================================================ */
interface SubScenario {
  id: string;
  trigger: string;
  windowMin: string;
  playerOut: string;
  playerIn: string;
  tacticalSwitch: string;
  executed: boolean;
}

export const DtEstrategiaCambiosRivalesView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [scenarios, setScenarios] = useScopedState<SubScenario[]>(`sp_v2_dt_subs_${scopeKey}`, []);

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex items-center justify-between ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Repeat className="w-7 h-7 text-amber-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Playbook de Ventanas de Cambio & Plan B en Banco</h2>
            <p className="text-xs text-slate-400">Decisiones pre-acordadas con el staff según resultado y tarjetas</p>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {scenarios.map((sc) => (
          <div key={sc.id} className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
            <div className="space-y-1">
              <span className="font-mono text-xs font-bold text-amber-500">{sc.windowMin} · {sc.trigger}</span>
              <div className="flex items-center gap-2 text-sm font-bold">
                <span className="text-rose-500">Sale {sc.playerOut}</span>
                <span>→</span>
                <span className="text-emerald-500">Entra {sc.playerIn}</span>
              </div>
              <p className="text-xs text-slate-400">{sc.tacticalSwitch}</p>
            </div>
            <button type="button" onClick={() => setScenarios((p) => p.map((x) => (x.id === sc.id ? { ...x, executed: !x.executed } : x)))} className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${sc.executed ? 'bg-emerald-600 text-white' : 'border border-amber-500/40 text-amber-500'}`}>
              {sc.executed ? 'Cambio Ejecutado' : 'Marcar en Banco'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   8. PROFESORES: Diario de Clases & Continuidad Docente (Timeline Handoff)
   ============================================================================ */
interface ClassDiaryEntry {
  id: string;
  dateLabel: string;
  group: string;
  teacher: string;
  topicCovered: string;
  nextClassHandoff: string;
  attendance: number;
}

export const ProfDiarioClasesGruposView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [entries, setEntries] = useScopedState<ClassDiaryEntry[]>(`sp_v2_prof_diary_${scopeKey}`, []);
  const [topicIn, setTopicIn] = useState('');
  const [handoffIn, setHandoffIn] = useState('');

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex items-center justify-between ${cardCls}`}>
        <div className="flex items-center gap-3">
          <BookOpen className="w-7 h-7 text-emerald-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Bitácora de Clases & Continuidad entre Profesores</h2>
            <p className="text-xs text-slate-400">Qué se dictó hoy y qué debe continuar el docente del próximo turno</p>
          </div>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!topicIn.trim()) return;
          setEntries((p) => [{ id: `pd_${Date.now()}`, dateLabel: 'Hoy · Turno Actual', group: 'Comisión Activa', teacher: 'Docente de Turno', topicCovered: topicIn.trim(), nextClassHandoff: handoffIn.trim() || 'Continuar progresión técnica.', attendance: 18 }, ...p]);
          setTopicIn('');
          setHandoffIn('');
        }}
        className={`rounded-2xl border p-4 grid grid-cols-1 md:grid-cols-3 gap-2.5 ${cardCls}`}
      >
        <input required value={topicIn} onChange={(e) => setTopicIn(e.target.value)} placeholder="Contenido trabajado en clase hoy..." className={`rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
        <input value={handoffIn} onChange={(e) => setHandoffIn(e.target.value)} placeholder="Pase al próximo profe (qué retomar)..." className={`rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
        <button type="submit" className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer">Asentar Clase en Diario</button>
      </form>

      <div className="space-y-3">
        {entries.map((en) => (
          <div key={en.id} className={`rounded-2xl border p-4 space-y-2 ${cardCls}`}>
            <div className="flex justify-between text-xs">
              <span className="font-mono font-bold text-emerald-500">{en.dateLabel} · {en.group}</span>
              <span className="font-mono tabular-nums text-slate-400">{en.attendance} presentes · {en.teacher}</span>
            </div>
            <p className="text-sm font-bold">{en.topicCovered}</p>
            <p className={`text-xs p-2.5 rounded-lg ${isDark ? 'bg-slate-950 text-amber-300' : 'bg-amber-50 text-amber-900'}`}>
              <strong>Pase próximo turno:</strong> {en.nextClassHandoff}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   9. PROFESORES: Rúbricas Técnicas Escala 1–5 & Pases de Nivel
   ============================================================================ */
interface SkillRubricStudent {
  id: string;
  student: string;
  control: number;
  pass: number;
  posture: number;
  attitude: number;
  promoted: boolean;
}

export const ProfRubricasHabilidadesTecnicasView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [students, setStudents] = useScopedState<SkillRubricStudent[]>(`sp_v2_rubrics_${scopeKey}`, []);
  const [nameIn, setNameIn] = useState('');

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  const setSkill = (id: string, key: 'control' | 'pass' | 'posture' | 'attitude', val: number) => {
    setStudents((p) => p.map((s) => (s.id === id ? { ...s, [key]: val } : s)));
  };

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Star className="w-7 h-7 text-amber-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Rúbrica Técnica 1–5 & Acta de Promoción de Nivel</h2>
            <p className="text-xs text-slate-400">Calificación interactiva por fundamento para evaluar pases de categoría</p>
          </div>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!nameIn.trim()) return;
            setStudents((p) => [{ id: `sr_${Date.now()}`, student: nameIn.trim(), control: 3, pass: 3, posture: 3, attitude: 4, promoted: false }, ...p]);
            setNameIn('');
          }}
          className="flex gap-2"
        >
          <input required value={nameIn} onChange={(e) => setNameIn(e.target.value)} placeholder="Alumno a evaluar..." className={`rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
          <button type="submit" className="px-3.5 py-2 rounded-lg bg-amber-600 text-white text-xs font-bold cursor-pointer">+ Evaluar</button>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {students.map((st) => {
          const avg = ((st.control + st.pass + st.posture + st.attitude) / 4).toFixed(2);
          return (
            <div key={st.id} className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold">{st.student}</h3>
                <span className="font-mono text-sm font-bold text-amber-500 tabular-nums">Prom. {avg} / 5</span>
              </div>
              <div className="space-y-2 text-xs">
                {[
                  ['Control', 'control', st.control],
                  ['Pase y Perfil', 'pass', st.pass],
                  ['Postura Corporal', 'posture', st.posture],
                  ['Actitud', 'attitude', st.attitude],
                ].map(([label, key, val]) => (
                  <div key={String(key)} className="flex items-center justify-between">
                    <span className="text-slate-400">{label}</span>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button key={n} type="button" onClick={() => setSkill(st.id, key as 'control' | 'pass' | 'posture' | 'attitude', n)} className={`w-7 h-7 rounded-lg font-mono font-bold cursor-pointer ${Number(val) >= n ? 'bg-amber-500 text-slate-950' : 'border border-slate-500/30 text-slate-400'}`}>
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <button type="button" onClick={() => setStudents((p) => p.map((x) => (x.id === st.id ? { ...x, promoted: !x.promoted } : x)))} className={`w-full py-2 rounded-lg text-xs font-bold cursor-pointer ${st.promoted ? 'bg-emerald-600 text-white' : 'border border-emerald-500/40 text-emerald-500'}`}>
                {st.promoted ? 'Promovido de Nivel' : 'Aprobar Pase de Nivel'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ============================================================================
   10. PROFESORES: Agenda, Suplencias & Liquidación Horas Cátedra ARS$
   ============================================================================ */
interface SubExchange {
  id: string;
  shiftLabel: string;
  group: string;
  requestedBy: string;
  takenBy: string;
  hours: number;
  rateArs: number;
}

export const ProfDisponibilidadSuplenciasHorasView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [subs, setSubs] = useScopedState<SubExchange[]>(`sp_v2_prof_subs_${scopeKey}`, []);

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';
  const totalArs = subs.reduce((s, x) => s + x.hours * x.rateArs, 0);

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Clock className="w-7 h-7 text-sky-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Bolsa de Suplencias Docentes & Liquidación ARS$</h2>
            <p className="text-xs text-slate-400">Tomá turnos vacantes en 1 clic con cálculo automático de honorarios por hora cátedra</p>
          </div>
        </div>
        <span className="font-mono text-sm font-bold text-emerald-500 tabular-nums">Total Suplencias: {formatARS(totalArs)}</span>
      </div>

      <div className="space-y-3">
        {subs.map((sb) => (
          <div key={sb.id} className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${cardCls}`}>
            <div>
              <p className="font-mono text-xs text-sky-500 font-bold">{sb.shiftLabel} · {sb.hours} hs cátedra</p>
              <h3 className="font-display text-sm font-bold">{sb.group} (Titular: {sb.requestedBy})</h3>
              <p className="text-xs text-slate-400 font-mono tabular-nums">Liquidación: {formatARS(sb.hours * sb.rateArs)}</p>
            </div>
            <button type="button" onClick={() => setSubs((p) => p.map((x) => (x.id === sb.id ? { ...x, takenBy: x.takenBy ? '' : 'Tomada por Mí' } : x)))} className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${sb.takenBy ? 'bg-emerald-600/15 text-emerald-500' : 'bg-sky-600 text-white'}`}>
              {sb.takenBy ? `Cubierta: ${sb.takenBy}` : 'Tomar Suplencia'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   11. TALLER DT: Constructor de Drills & Espacios Reducidos
   ============================================================================ */
interface DrillTask {
  id: string;
  name: string;
  dimensions: string;
  playersSetup: string;
  workRest: string;
  rule: string;
}

export const DtBancoDrillsTareasView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [drills, setDrills] = useScopedState<DrillTask[]>(`sp_v2_dt_drills_${scopeKey}`, []);
  const [nameIn, setNameIn] = useState('');

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <NotebookPen className="w-7 h-7 text-rose-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Constructor de Tareas, Rondos & Espacios Reducidos</h2>
            <p className="text-xs text-slate-400">Dimensiones exactas en metros, carga trabajo:pausa y reglas de provocación</p>
          </div>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!nameIn.trim()) return;
            setDrills((p) => [{ id: `dr_${Date.now()}`, name: nameIn.trim(), dimensions: '30 x 24 m', playersSetup: '7v7 + Comodín', workRest: '4 x 4\' / 2\'', rule: 'Objetivo progresión en 3er carril.' }, ...p]);
            setNameIn('');
          }}
          className="flex gap-2"
        >
          <input required value={nameIn} onChange={(e) => setNameIn(e.target.value)} placeholder="Nuevo drill o tarea..." className={`rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
          <button type="submit" className="px-3.5 py-2 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer">+ Tarea</button>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {drills.map((dr) => (
          <div key={dr.id} className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
            <div className="flex items-start justify-between">
              <h3 className="font-display text-base font-bold">{dr.name}</h3>
              <button type="button" onClick={() => setDrills((p) => p.filter((x) => x.id !== dr.id))} className="text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
            <div className="rounded-xl bg-emerald-950/80 border border-emerald-500/30 p-3 flex items-center justify-between text-xs text-emerald-200 font-mono">
              <span>{dr.dimensions}</span>
              <span>{dr.playersSetup}</span>
              <span>{dr.workRest}</span>
            </div>
            <p className="text-xs text-slate-400"><strong>Regla de provocación:</strong> {dr.rule}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   12. TALLER DT: Plan de Desarrollo Individual (IDP 8 Semanas)
   ============================================================================ */
interface IdpPlan {
  id: string;
  player: string;
  position: string;
  goal: string;
  weekProgress: number;
  nextTutoring: string;
}

export const DtSeguimientoIndividualIdpView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [plans, setPlans] = useScopedState<IdpPlan[]>(`sp_v2_dt_idp_${scopeKey}`, []);

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex items-center justify-between ${cardCls}`}>
        <div className="flex items-center gap-3">
          <UserCheck className="w-7 h-7 text-violet-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Planes de Desarrollo Individual (IDP) & Tutorías 1-a-1</h2>
            <p className="text-xs text-slate-400">Ciclos personalizados de 8 semanas con metas técnicas por jugador</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {plans.map((pl) => (
          <div key={pl.id} className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
            <div className="flex justify-between items-center">
              <span className="font-mono text-xs font-bold text-violet-500">{pl.position}</span>
              <span className="text-xs text-slate-400">Tutoría: {pl.nextTutoring}</span>
            </div>
            <h3 className="font-display text-base font-bold">{pl.player}</h3>
            <p className="text-xs text-slate-300">{pl.goal}</p>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-400">Cumplimiento ciclo 8 semanas</span>
                <span className="font-mono font-bold text-violet-500 tabular-nums">{pl.weekProgress}%</span>
              </div>
              <input type="range" min={0} max={100} value={pl.weekProgress} onChange={(e) => setPlans((p) => p.map((x) => (x.id === pl.id ? { ...x, weekProgress: Number(e.target.value) } : x)))} className="w-full accent-violet-500 cursor-pointer" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   13. PROFESORES: Reserva de Sectores de Cancha & Kits (Plano 4 Cuadrantes)
   ============================================================================ */
interface FieldQuadrant {
  sector: string;
  reservedBy: string;
  cones: number;
  bibs: number;
  balls: number;
  occupied: boolean;
}

export const ProfGuardiaMaterialCampoView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [sectors, setSectors] = useScopedState<FieldQuadrant[]>(`sp_v2_field_quads_${scopeKey}`, []);

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex items-center justify-between ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Boxes className="w-7 h-7 text-emerald-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Mapa de Medias Canchas, Cuadrantes & Kits de Entrenamiento</h2>
            <p className="text-xs text-slate-400">Asignación sin choques de espacio junto a conos, pecheras y pelotas por docente</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {sectors.map((sec) => (
          <div key={sec.sector} className={`rounded-2xl border p-4 space-y-3 ${sec.occupied ? 'border-amber-500/40 bg-amber-500/5' : 'border-emerald-500/40 bg-emerald-500/5'} ${cardCls}`}>
            <div className="flex justify-between items-center">
              <span className="font-display text-sm font-bold">{sec.sector}</span>
              <button type="button" onClick={() => setSectors((p) => p.map((x) => (x.sector === sec.sector ? { ...x, occupied: !x.occupied } : x)))} className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${sec.occupied ? 'bg-amber-600 text-white' : 'bg-emerald-600 text-white'}`}>
                {sec.occupied ? 'Liberar Sector' : 'Reservar Sector'}
              </button>
            </div>
            <input value={sec.reservedBy} onChange={(e) => setSectors((p) => p.map((x) => (x.sector === sec.sector ? { ...x, reservedBy: e.target.value } : x)))} className={`w-full rounded-lg border px-3 py-1.5 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
            <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs tabular-nums">
              <div className="p-2 rounded-lg bg-slate-500/10">Conos: <strong>{sec.cones}</strong></div>
              <div className="p-2 rounded-lg bg-slate-500/10">Pecheras: <strong>{sec.bibs}</strong></div>
              <div className="p-2 rounded-lg bg-slate-500/10">Pelotas: <strong>{sec.balls}</strong></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
