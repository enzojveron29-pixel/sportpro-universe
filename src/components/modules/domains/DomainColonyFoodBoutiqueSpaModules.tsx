import React, { useMemo, useState } from 'react';
import {
  Apple,
  CheckCircle2,
  Compass,
  Download,
  Flame,
  Flower2,
  Heart,
  Landmark,
  Lock,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Tent,
  Thermometer,
  Trash2,
  Users,
  Utensils,
} from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import { exportDomainCsv, formatARS, useScopedState } from './domainUtils';

/* ============================================================================
   1. COLONIAS: Grupos por Edad, Ratios & Retiro Autorizado (Portón de Retiro)
   ============================================================================ */
interface ColonyPod {
  id: string;
  podName: string;
  ageGroup: string;
  kidsCount: number;
  leadersCount: number;
  maxRatio: number;
  authorizedGuardian: string;
  guardianDni: string;
  pickedUp: boolean;
}

export const ColoniasGruposTurnosView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [pods, setPods] = useScopedState<ColonyPod[]>(`sp_v2_col_pods_${scopeKey}`, []);
  const [podIn, setPodIn] = useState('');
  const [guardIn, setGuardIn] = useState('');
  const [dniIn, setDniIn] = useState('');

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Users className="w-7 h-7 text-emerald-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Control de Burbujas por Edad, Ratios & Retiro Seguro</h2>
            <p className={`text-xs ${mutedCls}`}>Verificación de relación niños/líder y control de DNI en portón de salida</p>
          </div>
        </div>
        <button type="button" onClick={() => exportDomainCsv('colonias_retiros.csv', [['Grupo', 'Edad', 'Niños', 'Líderes', 'Tutor Autorizado', 'DNI', 'Retiro'], ...pods.map((p) => [p.podName, p.ageGroup, p.kidsCount, p.leadersCount, p.authorizedGuardian, p.guardianDni, p.pickedUp ? 'Retirado' : 'En Colonia'])])} className="px-3.5 py-2 rounded-xl border border-slate-500/30 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
          <Download className="w-3.5 h-3.5" /> Planilla Retiros
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!podIn.trim()) return;
          setPods((p) => [{ id: `cp_${Date.now()}`, podName: podIn.trim(), ageGroup: '6–8 años', kidsCount: 12, leadersCount: 2, maxRatio: 8, authorizedGuardian: guardIn.trim() || 'Tutor Declarado', guardianDni: dniIn.trim() || '30.000.000', pickedUp: false }, ...p]);
          setPodIn('');
          setGuardIn('');
          setDniIn('');
        }}
        className={`rounded-2xl border p-3.5 grid grid-cols-1 sm:grid-cols-4 gap-2.5 ${cardCls}`}
      >
        <input required value={podIn} onChange={(e) => setPodIn(e.target.value)} placeholder="Nombre de burbuja / grupo" className={`rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
        <input value={guardIn} onChange={(e) => setGuardIn(e.target.value)} placeholder="Persona autorizada a retirar" className={`rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
        <input value={dniIn} onChange={(e) => setDniIn(e.target.value)} placeholder="DNI autorizado" className={`rounded-lg border px-3 py-2 text-xs font-mono ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
        <button type="submit" className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer">+ Sumar Burbuja</button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {pods.map((pod) => {
          const ratioActual = (pod.kidsCount / Math.max(1, pod.leadersCount)).toFixed(1);
          const ratioOk = Number(ratioActual) <= pod.maxRatio;
          return (
            <div key={pod.id} className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
              <div className="flex items-start justify-between">
                <div>
                  <span className={`text-[11px] font-semibold ${ratioOk ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {pod.ageGroup} · Ratio {ratioActual}:1 (máx {pod.maxRatio}:1)
                  </span>
                  <h3 className="font-display text-base font-bold">{pod.podName}</h3>
                </div>
                <button type="button" onClick={() => setPods((p) => p.filter((x) => x.id !== pod.id))} className="text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
              <div className={`rounded-xl p-3 text-xs space-y-1 ${isDark ? 'bg-slate-950/70' : 'bg-slate-50'}`}>
                <p className={`text-[11px] ${mutedCls}`}>Retiro Autorizado</p>
                <p className="font-semibold">{pod.authorizedGuardian}</p>
                <p className="font-mono text-[11px] tabular-nums">DNI {pod.guardianDni}</p>
              </div>
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-1.5 text-xs">
                  <button type="button" onClick={() => setPods((p) => p.map((x) => (x.id === pod.id ? { ...x, leadersCount: x.leadersCount + 1 } : x)))} className="px-2 py-1 rounded border border-slate-500/30 text-[11px] cursor-pointer">+1 Líder</button>
                </div>
                <button type="button" onClick={() => setPods((p) => p.map((x) => (x.id === pod.id ? { ...x, pickedUp: !x.pickedUp } : x)))} className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${pod.pickedUp ? 'bg-slate-500/20 text-slate-400' : 'bg-emerald-600 text-white'}`}>
                  {pod.pickedUp ? 'Retiro Confirmado' : 'Validar Retiro Portón'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ============================================================================
   2. COLONIAS: Campamentos & Senderismo (Stepper de Checkpoints + Clima)
   ============================================================================ */
interface ExpeditionRoute {
  id: string;
  trailName: string;
  distanceKm: number;
  radioChannel: string;
  currentStep: number;
  steps: string[];
  contingencyActive: boolean;
}

export const ColoniasCampamentosRutasView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [routes, setRoutes] = useScopedState<ExpeditionRoute[]>(`sp_v2_camp_routes_${scopeKey}`, []);
  const [trailIn, setTrailIn] = useState('');

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Compass className="w-7 h-7 text-amber-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Rastreador de Checkpoints, Senderos & Contingencia Climática</h2>
            <p className={`text-xs ${mutedCls}`}>Avance por postas de expedición, frecuencia de radio y protocolo de refugio</p>
          </div>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!trailIn.trim()) return;
            setRoutes((p) => [{ id: `cr_${Date.now()}`, trailName: trailIn.trim(), distanceKm: 5, radioChannel: 'VHF Ch 02', currentStep: 0, steps: ['Salida', 'Posta 1', 'Refugio', 'Retorno'], contingencyActive: false }, ...p]);
            setTrailIn('');
          }}
          className="flex gap-2"
        >
          <input required value={trailIn} onChange={(e) => setTrailIn(e.target.value)} placeholder="Nueva salida o sendero..." className={`rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
          <button type="submit" className="px-3.5 py-2 rounded-lg bg-amber-600 text-white text-xs font-bold cursor-pointer">+ Expedición</button>
        </form>
      </div>

      <div className="space-y-4">
        {routes.map((rt) => (
          <div key={rt.id} className={`rounded-2xl border p-5 space-y-4 ${cardCls}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className={`text-xs font-mono ${mutedCls}`}>{rt.distanceKm} km · Radio {rt.radioChannel}</p>
                <h3 className="font-display text-base font-bold">{rt.trailName}</h3>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setRoutes((p) => p.map((x) => (x.id === rt.id ? { ...x, contingencyActive: !x.contingencyActive } : x)))} className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${rt.contingencyActive ? 'bg-rose-600 text-white' : 'border border-amber-500/40 text-amber-500'}`}>
                  {rt.contingencyActive ? 'Contingencia Tormenta Activa' : 'Activar Plan B Refugio'}
                </button>
                <button type="button" onClick={() => setRoutes((p) => p.filter((x) => x.id !== rt.id))} className="text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {rt.steps.map((st, idx) => {
                const done = idx <= rt.currentStep;
                return (
                  <button key={st} type="button" onClick={() => setRoutes((p) => p.map((x) => (x.id === rt.id ? { ...x, currentStep: idx } : x)))} className={`rounded-xl border p-3 text-left cursor-pointer transition-colors ${done ? 'bg-emerald-600/15 border-emerald-500/50 text-emerald-500' : isDark ? 'bg-slate-950 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-500'}`}>
                    <p className="text-[10px] font-mono">POSTA {idx + 1}</p>
                    <p className="text-xs font-bold mt-0.5">{st}</p>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   3. COMEDORES: Menús Cíclicos & Alergias (Matriz Semanal + Escudos Alérgenos)
   ============================================================================ */
interface DailyMenuTray {
  id: string;
  day: string;
  mainDish: string;
  kcal: number;
  allergensFree: string[];
  specialCount: number;
  verifiedByNutri: boolean;
}

export const ComedorMenusAlergiasView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [trays, setTrays] = useScopedState<DailyMenuTray[]>(`sp_v2_menus_${scopeKey}`, []);
  const [dayIn, setDayIn] = useState('Jueves');
  const [dishIn, setDishIn] = useState('');

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Apple className="w-7 h-7 text-emerald-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Planificador Nutricional Semanal & Matriz de Alergias</h2>
            <p className={`text-xs ${mutedCls}`}>Bandejas diarias diferenciadas para celiaquía, intolerancias y aporte calórico deportivo</p>
          </div>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!dishIn.trim()) return;
            setTrays((p) => [...p, { id: `mn_${Date.now()}`, day: dayIn, mainDish: dishIn.trim(), kcal: 710, allergensFree: ['Sin TACC'], specialCount: 4, verifiedByNutri: false }]);
            setDishIn('');
          }}
          className="flex flex-wrap gap-2"
        >
          <select value={dayIn} onChange={(e) => setDayIn(e.target.value)} className={`rounded-lg border px-2.5 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`}>
            <option>Lunes</option><option>Martes</option><option>Miércoles</option><option>Jueves</option><option>Viernes</option><option>Sábado</option>
          </select>
          <input required value={dishIn} onChange={(e) => setDishIn(e.target.value)} placeholder="Menú del día..." className={`rounded-lg border px-3 py-2 text-xs min-w-[180px] ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
          <button type="submit" className="px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer">+ Menú</button>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {trays.map((t) => (
          <div key={t.id} className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-emerald-500 uppercase">{t.day}</span>
              <span className="font-mono text-xs tabular-nums font-semibold">{t.kcal} kcal</span>
            </div>
            <h3 className="font-display text-sm font-bold leading-snug">{t.mainDish}</h3>
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              {t.allergensFree.map((al) => (
                <span key={al} className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-500 font-semibold">{al}</span>
              ))}
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-500/15 text-xs">
              <span className={mutedCls}>{t.specialCount} viandas especiales</span>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setTrays((p) => p.map((x) => (x.id === t.id ? { ...x, verifiedByNutri: !x.verifiedByNutri } : x)))} className={`font-semibold cursor-pointer ${t.verifiedByNutri ? 'text-emerald-500' : 'text-amber-500'}`}>
                  {t.verifiedByNutri ? 'Avalado Nutricionista' : 'Pendiente Aval'}
                </button>
                <button type="button" onClick={() => setTrays((p) => p.filter((x) => x.id !== t.id))} className="text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   4. COMEDORES: Cocina HACCP & Viandas (Termómetros Digitales + Pack Viaje)
   ============================================================================ */
interface HaccpCheckpoint {
  id: string;
  station: string;
  mode: 'frío' | 'caliente';
  tempC: number;
  viandasPacked: number;
  squad: string;
}

export const ComedorCocinaViandasView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [checks, setChecks] = useScopedState<HaccpCheckpoint[]>(`sp_v2_haccp_${scopeKey}`, []);
  const [stationIn, setStationIn] = useState('');

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Thermometer className="w-7 h-7 text-rose-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Monitor Térmico HACCP & Despacho de Viandas</h2>
            <p className={`text-xs ${mutedCls}`}>Cadena de frío (≤4.5°C) y cocción segura (≥65°C) en tiempo real para delegaciones</p>
          </div>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!stationIn.trim()) return;
            setChecks((p) => [{ id: `hc_${Date.now()}`, station: stationIn.trim(), mode: 'frío', tempC: 3.5, viandasPacked: 24, squad: 'Plantel Delegación' }, ...p]);
            setStationIn('');
          }}
          className="flex gap-2"
        >
          <input required value={stationIn} onChange={(e) => setStationIn(e.target.value)} placeholder="Nuevo punto de control..." className={`rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
          <button type="submit" className="px-3.5 py-2 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer">+ Sonda</button>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {checks.map((ch) => {
          const safe = ch.mode === 'frío' ? ch.tempC <= 4.5 : ch.tempC >= 65;
          return (
            <div key={ch.id} className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
              <div className="flex items-start justify-between">
                <div>
                  <span className={`text-[11px] font-bold uppercase ${safe ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {safe ? 'Zona Segura HACCP' : 'Alerta Térmica'} · {ch.mode}
                  </span>
                  <h3 className="font-display text-sm font-bold">{ch.station}</h3>
                </div>
                <button type="button" onClick={() => setChecks((p) => p.filter((x) => x.id !== ch.id))} className="text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
              <div className="flex items-center justify-between">
                <span className={`font-mono text-2xl font-bold tabular-nums ${safe ? 'text-emerald-500' : 'text-rose-500'}`}>{ch.tempC.toFixed(1)}°C</span>
                <div className="flex gap-1">
                  <button type="button" onClick={() => setChecks((p) => p.map((x) => (x.id === ch.id ? { ...x, tempC: Number((x.tempC - 0.5).toFixed(1)) } : x)))} className="px-2.5 py-1 rounded border border-slate-500/30 text-xs cursor-pointer">-0.5°</button>
                  <button type="button" onClick={() => setChecks((p) => p.map((x) => (x.id === ch.id ? { ...x, tempC: Number((x.tempC + 0.5).toFixed(1)) } : x)))} className="px-2.5 py-1 rounded border border-slate-500/30 text-xs cursor-pointer">+0.5°</button>
                </div>
              </div>
              <p className={`text-xs ${mutedCls} pt-2 border-t border-slate-500/15`}>
                Viandas selladas: <strong className="font-mono tabular-nums">{ch.viandasPacked}</strong> · {ch.squad}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ============================================================================
   5. BOUTIQUE FITNESS: Camas Reformer & Bicis (Plano Interactivo 12 Puestos)
   ============================================================================ */
interface StudioSpot {
  spotNumber: number;
  type: 'Reformer' | 'Spinning';
  memberName: string;
  creditsLeft: number;
  state: 'Ocupado' | 'Libre' | 'Mantenimiento';
}

export const BoutiqueClasesCamasView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [spots, setSpots] = useScopedState<StudioSpot[]>(`sp_v2_boutique_map_${scopeKey}`, []);
  const [selectedNum, setSelectedNum] = useState(0);
  const activeSpot = spots.find((s) => s.spotNumber === selectedNum) ?? spots[0];

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Flower2 className="w-7 h-7 text-pink-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Plano Interactivo de Camas Reformer & Bicis</h2>
            <p className={`text-xs ${mutedCls}`}>Seleccioná un puesto exacto en sala para asignar alumna o descontar crédito de pack</p>
          </div>
        </div>
        <div className="flex gap-3 text-xs font-mono tabular-nums">
          <span className="text-emerald-500 font-bold">{spots.filter((s) => s.state === 'Libre').length} Libres</span>
          <span className="text-pink-500 font-bold">{spots.filter((s) => s.state === 'Ocupado').length} Reservados</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className={`lg:col-span-8 rounded-2xl border p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 ${cardCls}`}>
          {spots.map((sp) => {
            const isSel = sp.spotNumber === selectedNum;
            const badgeCls = sp.state === 'Ocupado' ? 'border-pink-500/40 bg-pink-500/10' : sp.state === 'Libre' ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-amber-500/40 bg-amber-500/10';
            return (
              <button key={sp.spotNumber} type="button" onClick={() => setSelectedNum(sp.spotNumber)} className={`rounded-xl border p-3 text-left cursor-pointer transition ${badgeCls} ${isSel ? 'ring-2 ring-pink-500' : ''}`}>
                <div className="flex justify-between text-[11px] font-mono font-bold">
                  <span>#{String(sp.spotNumber).padStart(2, '0')}</span>
                  <span>{sp.type}</span>
                </div>
                <p className="text-xs font-bold mt-1 truncate">{sp.memberName || 'Disponible'}</p>
                <p className={`text-[10px] ${mutedCls}`}>{sp.state === 'Ocupado' ? `${sp.creditsLeft} créd.` : sp.state}</p>
              </button>
            );
          })}
        </div>

        {activeSpot && (
          <div className={`lg:col-span-4 rounded-2xl border p-4 space-y-3 ${cardCls}`}>
            <h3 className="font-display text-sm font-bold">Puesto #{String(activeSpot.spotNumber).padStart(2, '0')} · {activeSpot.type}</h3>
            <div>
              <label className={`text-[11px] block mb-1 ${mutedCls}`}>Alumna / Socio</label>
              <input value={activeSpot.memberName} onChange={(e) => setSpots((p) => p.map((x) => (x.spotNumber === activeSpot.spotNumber ? { ...x, memberName: e.target.value, state: e.target.value ? 'Ocupado' : 'Libre' } : x)))} placeholder="Nombre completo" className={`w-full rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
            </div>
            <div className="flex gap-2">
              {(['Libre', 'Ocupado', 'Mantenimiento'] as const).map((st) => (
                <button key={st} type="button" onClick={() => setSpots((p) => p.map((x) => (x.spotNumber === activeSpot.spotNumber ? { ...x, state: st } : x)))} className={`flex-1 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${activeSpot.state === st ? 'bg-pink-600 text-white' : 'border border-slate-500/30'}`}>
                  {st}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setSpots((p) => p.map((x) => (x.spotNumber === activeSpot.spotNumber ? { ...x, creditsLeft: Math.max(0, x.creditsLeft - 1) } : x)))} className="w-full py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer">
              Registrar Presente (-1 Crédito Pack)
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
   6. BOUTIQUE FITNESS: Programas Especiales (Pre/Postnatal, Senior & Rehab)
   ============================================================================ */
interface SpecialTrack {
  id: string;
  program: string;
  population: 'Pre/Postnatal' | 'Adulto Mayor +65' | 'Rehab Post-Quirúrgica';
  rpeCap: number;
  medicalCleared: boolean;
  precaution: string;
}

export const BoutiqueProgramasEspecialesView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [tracks, setTracks] = useScopedState<SpecialTrack[]>(`sp_v2_boutique_esp_${scopeKey}`, []);
  const [progIn, setProgIn] = useState('');

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Heart className="w-7 h-7 text-emerald-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Programas Adaptados: Pre/Postnatal, Senior & Rehab</h2>
            <p className={`text-xs ${mutedCls}`}>Topes de intensidad RPE 1–10, contraindicaciones y validación de apto médico</p>
          </div>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!progIn.trim()) return;
            setTracks((p) => [{ id: `bt_${Date.now()}`, program: progIn.trim(), population: 'Rehab Post-Quirúrgica', rpeCap: 6, medicalCleared: false, precaution: 'Progresión sin impacto articular.' }, ...p]);
            setProgIn('');
          }}
          className="flex gap-2"
        >
          <input required value={progIn} onChange={(e) => setProgIn(e.target.value)} placeholder="Nuevo grupo especial..." className={`rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
          <button type="submit" className="px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer">+ Cohorte</button>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {tracks.map((tr) => (
          <div key={tr.id} className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-emerald-500">{tr.population}</p>
                <h3 className="font-display text-base font-bold">{tr.program}</h3>
              </div>
              <button type="button" onClick={() => setTracks((p) => p.map((x) => (x.id === tr.id ? { ...x, medicalCleared: !x.medicalCleared } : x)))} className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${tr.medicalCleared ? 'bg-emerald-600/15 text-emerald-500' : 'bg-rose-600 text-white'}`}>
                {tr.medicalCleared ? 'Apto Obstétrico/Médico OK' : 'Falta Apto'}
              </button>
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className={mutedCls}>Techo de Esfuerzo Seguro (RPE)</span>
                <span className="font-mono font-bold tabular-nums">{tr.rpeCap} / 10</span>
              </div>
              <input type="range" min={3} max={9} value={tr.rpeCap} onChange={(e) => setTracks((p) => p.map((x) => (x.id === tr.id ? { ...x, rpeCap: Number(e.target.value) } : x)))} className="w-full accent-emerald-500 cursor-pointer" />
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-500/15 text-xs">
              <span className={mutedCls}>{tr.precaution}</span>
              <button type="button" onClick={() => setTracks((p) => p.filter((x) => x.id !== tr.id))} className="text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   7. BIENESTAR & SPA: Cabinas & Crioterapia (Consola de Cabinas + Duración)
   ============================================================================ */
interface SpaCabin {
  id: string;
  cabinName: string;
  therapy: string;
  tempLabel: string;
  athlete: string;
  minutes: number;
  occupied: boolean;
}

export const BienestarCabinasTerapiasView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [cabins, setCabins] = useScopedState<SpaCabin[]>(`sp_v2_spa_cabins_${scopeKey}`, []);

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex items-center justify-between ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Flame className="w-7 h-7 text-cyan-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Consola de Cabinas Spa, Masoterapia & Crioterapia</h2>
            <p className={`text-xs ${mutedCls}`}>Estado de cabinas térmicas, duración de protocolos y rotación rápida de plantel</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {cabins.map((cb) => (
          <div key={cb.id} className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
            <div className="flex items-center justify-between">
              <span className={`text-xs font-bold ${cb.occupied ? 'text-amber-500' : 'text-emerald-500'}`}>
                {cb.occupied ? 'En Sesión' : 'Cabina Libre'}
              </span>
              <span className="font-mono text-xs text-cyan-500 font-bold">{cb.tempLabel}</span>
            </div>
            <h3 className="font-display text-base font-bold">{cb.cabinName}</h3>
            <p className={`text-xs ${mutedCls}`}>{cb.therapy}</p>
            <input value={cb.athlete} onChange={(e) => setCabins((p) => p.map((x) => (x.id === cb.id ? { ...x, athlete: e.target.value } : x)))} className={`w-full rounded-lg border px-3 py-1.5 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`} />
            <div className="flex items-center justify-between pt-2">
              <div className="flex gap-1">
                {[12, 30, 45].map((m) => (
                  <button key={m} type="button" onClick={() => setCabins((p) => p.map((x) => (x.id === cb.id ? { ...x, minutes: m } : x)))} className={`px-2 py-1 rounded text-[11px] font-mono cursor-pointer ${cb.minutes === m ? 'bg-cyan-600 text-white' : 'border border-slate-500/30'}`}>
                    {m}&apos;
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => setCabins((p) => p.map((x) => (x.id === cb.id ? { ...x, occupied: !x.occupied } : x)))} className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${cb.occupied ? 'bg-slate-500/20' : 'bg-cyan-600 text-white'}`}>
                {cb.occupied ? 'Liberar' : 'Iniciar Turno'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   8. BIENESTAR: Empresas Convenio & Pausas Activas (Ledger B2B Corporativo)
   ============================================================================ */
interface CorpDeal {
  id: string;
  company: string;
  employees: number;
  sessionsPerWeek: number;
  monthlyArs: number;
  paid: boolean;
}

export const BienestarCorporativoPausasView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [deals, setDeals] = useScopedState<CorpDeal[]>(`sp_v2_corp_deals_${scopeKey}`, []);
  const [compIn, setCompIn] = useState('');
  const [empIn, setEmpIn] = useState(50);

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';
  const totalRevenue = deals.reduce((s, d) => s + d.monthlyArs, 0);

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div>
          <h2 className="font-display text-lg font-bold">Convenios Corporativos, Pausas Activas & Facturación B2B</h2>
          <p className="text-xs text-emerald-500 font-mono font-bold mt-0.5 tabular-nums">Ingresos Mensuales Pactados: {formatARS(totalRevenue)}</p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!compIn.trim()) return;
            setDeals((p) => [{ id: `cd_${Date.now()}`, company: compIn.trim(), employees: empIn, sessionsPerWeek: 2, monthlyArs: empIn * 7000, paid: false }, ...p]);
            setCompIn('');
          }}
          className="flex gap-2"
        >
          <input required value={compIn} onChange={(e) => setCompIn(e.target.value)} placeholder="Empresa convenio..." className={`rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
          <input type="number" min={10} value={empIn} onChange={(e) => setEmpIn(Number(e.target.value))} className={`w-20 rounded-lg border px-2 py-2 text-xs tabular-nums ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} title="Colaboradores" />
          <button type="submit" className="px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer">+ Empresa</button>
        </form>
      </div>

      <div className={`rounded-2xl border overflow-hidden ${cardCls}`}>
        <table className="w-full text-left text-xs">
          <thead className={isDark ? 'bg-slate-950 text-slate-400' : 'bg-slate-50 text-slate-500'}>
            <tr>
              <th className="px-4 py-3">Empresa Convenio</th>
              <th className="px-4 py-3 text-right">Nómina</th>
              <th className="px-4 py-3 text-right">Pausas/Sem</th>
              <th className="px-4 py-3 text-right">Canon ARS$</th>
              <th className="px-4 py-3 text-right">Facturación</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-500/15">
            {deals.map((d) => (
              <tr key={d.id}>
                <td className="px-4 py-3 font-bold">{d.company}</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">{d.employees} pers.</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">{d.sessionsPerWeek}x</td>
                <td className="px-4 py-3 text-right font-mono font-bold tabular-nums">{formatARS(d.monthlyArs)}</td>
                <td className="px-4 py-3 text-right">
                  <button type="button" onClick={() => setDeals((p) => p.map((x) => (x.id === d.id ? { ...x, paid: !x.paid } : x)))} className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${d.paid ? 'bg-emerald-600/15 text-emerald-500' : 'bg-amber-600 text-white'}`}>
                    {d.paid ? 'Cobrado' : 'Pendiente Pago'}
                  </button>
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
   9. SECTOR PÚBLICO: Polideportivos & Cupos Sociales (Distribución Barrial)
   ============================================================================ */
interface WardProgram {
  id: string;
  ward: string;
  programName: string;
  freeSlotsUsed: number;
  freeSlotsTotal: number;
  waitlist: number;
}

export const PublicoPolideportivosProgramasView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [wards, setWards] = useScopedState<WardProgram[]>(`sp_v2_pub_wards_${scopeKey}`, []);

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Landmark className="w-7 h-7 text-sky-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Polideportivos Municipales & Cupos Sociales 100% Gratuitos</h2>
            <p className={`text-xs ${mutedCls}`}>Cobertura territorial por distrito y absorción de lista de espera vecinal</p>
          </div>
        </div>
        <span className="font-mono text-sm font-bold text-sky-500 tabular-nums">
          {wards.reduce((s, w) => s + w.freeSlotsUsed, 0)} Becados Activos
        </span>
      </div>

      <div className="space-y-3">
        {wards.map((w) => {
          const pct = Math.round((w.freeSlotsUsed / w.freeSlotsTotal) * 100);
          return (
            <div key={w.id} className={`rounded-2xl border p-4 space-y-2.5 ${cardCls}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold text-sky-500">{w.ward}</span>
                  <h3 className="font-display text-sm font-bold">{w.programName}</h3>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className={mutedCls}>Espera: <strong className="font-mono">{w.waitlist}</strong></span>
                  <button type="button" onClick={() => setWards((p) => p.map((x) => (x.id === w.id && x.waitlist > 0 ? { ...x, freeSlotsUsed: Math.min(x.freeSlotsTotal, x.freeSlotsUsed + 1), waitlist: x.waitlist - 1 } : x)))} className="px-3 py-1.5 rounded-lg bg-sky-600 text-white font-bold cursor-pointer">
                    Admitir +1 Vecino
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex-1 h-2.5 rounded-full bg-slate-500/20 overflow-hidden">
                  <div className="h-full bg-sky-500 rounded-full" style={{ width: `${pct}%` }} />
                </div>
                <span className="font-mono text-xs font-bold tabular-nums">{w.freeSlotsUsed}/{w.freeSlotsTotal} ({pct}%)</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ============================================================================
   10. SECTOR PÚBLICO: Subsidios & Rendición Transparente ARS$
   ============================================================================ */
interface PublicGrant {
  id: string;
  grantCode: string;
  concept: string;
  receivedArs: number;
  accountedArs: number;
  audited: boolean;
}

export const PublicoSubsidiosTransparenciaView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [grants, setGrants] = useScopedState<PublicGrant[]>(`sp_v2_grants_${scopeKey}`, []);
  const [codeIn, setCodeIn] = useState('');
  const [conceptIn, setConceptIn] = useState('');

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-7 h-7 text-emerald-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Portal de Transparencia & Rendición de Subsidios ARS$</h2>
            <p className="text-xs text-slate-400">Control peso a peso de fondos recibidos vs. facturas rendidas ante tribunal de cuentas</p>
          </div>
        </div>
        <button type="button" onClick={() => exportDomainCsv('rendicion_subsidios_ars.csv', [['Expediente', 'Objeto', 'Recibido ARS', 'Rendido ARS', 'Estado'], ...grants.map((g) => [g.grantCode, g.concept, g.receivedArs, g.accountedArs, g.audited ? 'Aprobado' : 'En Rendición'])])} className="px-3.5 py-2 rounded-xl border border-emerald-500/40 text-emerald-500 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
          <Download className="w-3.5 h-3.5" /> Balance Público
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!conceptIn.trim()) return;
          setGrants((p) => [{ id: `gr_${Date.now()}`, grantCode: codeIn.trim() || 'EXP-2026-NEW', concept: conceptIn.trim(), receivedArs: 1000000, accountedArs: 0, audited: false }, ...p]);
          setCodeIn('');
          setConceptIn('');
        }}
        className={`rounded-2xl border p-3.5 flex flex-wrap gap-2 items-center ${cardCls}`}
      >
        <input value={codeIn} onChange={(e) => setCodeIn(e.target.value)} placeholder="N° Expediente" className={`w-36 rounded-lg border px-3 py-2 text-xs font-mono ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
        <input required value={conceptIn} onChange={(e) => setConceptIn(e.target.value)} placeholder="Objeto del convenio o subsidio" className={`flex-1 min-w-[200px] rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
        <button type="submit" className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer">+ Alta Convenio</button>
      </form>

      <div className="space-y-3">
        {grants.map((g) => {
          const pct = Math.min(100, Math.round((g.accountedArs / Math.max(1, g.receivedArs)) * 100));
          return (
            <div key={g.id} className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-xs text-emerald-500 font-bold">{g.grantCode}</span>
                  <h3 className="font-display text-sm font-bold">{g.concept}</h3>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => setGrants((p) => p.map((x) => (x.id === g.id ? { ...x, accountedArs: x.receivedArs, audited: true } : x)))} className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${g.audited ? 'bg-emerald-600/15 text-emerald-500' : 'bg-amber-600 text-white'}`}>
                    {g.audited ? 'Rendido 100% · OK' : 'Completar Rendición'}
                  </button>
                  <button type="button" onClick={() => setGrants((p) => p.filter((x) => x.id !== g.id))} className="text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs font-mono tabular-nums">
                <div>Recibido: <strong>{formatARS(g.receivedArs)}</strong></div>
                <div>Rendido: <strong className="text-emerald-500">{formatARS(g.accountedArs)}</strong></div>
                <div className="text-right font-bold">{pct}% ejecutado</div>
              </div>
              <div className="h-2 rounded-full bg-slate-500/20 overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
