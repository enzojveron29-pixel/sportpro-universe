import React, { useEffect, useMemo, useState } from 'react';
import { Activity, AlertCircle, Calculator, CheckCircle2, ClipboardList, CloudUpload, Plus, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';
import { useSportPro } from '../../context/SportProContext';
import { auth } from '../../lib/firebase';
import type { ModuleItem } from '../../types/sportpro';

const inputClass = 'w-full rounded-lg border border-slate-400/40 bg-transparent px-3 py-2 text-sm';
const buttonClass = 'rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40';
const cardClass = 'sp-card p-4 space-y-3';

function useConnection() {
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const refresh = () => setOnline(navigator.onLine);
    window.addEventListener('online', refresh); window.addEventListener('offline', refresh);
    return () => { window.removeEventListener('online', refresh); window.removeEventListener('offline', refresh); };
  }, []);
  return online;
}

function ToolHeader({ title, description, icon }: { title: string; description: string; icon: React.ReactNode }) {
  return <header className={cardClass}>
    <div className="text-emerald-500 flex items-center gap-2 text-xs font-semibold">{icon} Herramientas operativas</div>
    <h1 className="text-2xl font-bold">{title}</h1><p className="text-sm opacity-75">{description}</p>
  </header>;
}

type PlanStep = { text: string; done: boolean };
type PlanData = { version: 1; deadline: string; steps: PlanStep[] };
const templates: Record<string, string[]> = {
  'Lluvia o cancha cerrada': ['Confirmar el cierre del espacio', 'Identificar un espacio alternativo', 'Informar a responsables y participantes', 'Actualizar las reservas'],
  'Corte de energía': ['Confirmar el alcance de la interrupción', 'Avisar al responsable de instalaciones', 'Reprogramar actividades afectadas', 'Registrar la recuperación del servicio'],
  'Evento reprogramado': ['Definir nueva fecha y espacio', 'Coordinar con el equipo organizador', 'Comunicar el cambio', 'Revisar reservas y recursos'],
};
function readPlan(item: ModuleItem): PlanData | null {
  try {
    const data = JSON.parse(item.metricValue || '') as PlanData;
    if (data.version !== 1 || !Array.isArray(data.steps)) return null;
    return { ...data, deadline: data.deadline || '', steps: data.steps.filter(s => typeof s.text === 'string').map(s => ({ text: s.text, done: !!s.done })) };
  } catch { return null; }
}

export function ContingencyModule() {
  const { activeInstitution, moduleItems, canEditContent, createModuleItem, updateModuleItem, updateModuleItemStatus, offlineSimulated } = useSportPro();
  const online = useConnection();
  const writable = canEditContent && online && !offlineSimulated;
  const plans = useMemo(() => moduleItems.filter(i => i.institutionId === activeInstitution.id && i.moduleId === 'planes_contingencia' && !i.deleted && readPlan(i)), [moduleItems, activeInstitution.id]);
  const [title, setTitle] = useState('');
  const [deadline, setDeadline] = useState('');
  const [steps, setSteps] = useState('');
  const [selected, setSelected] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const selectedPlan = plans.find(i => i.id === selected);
  const data = selectedPlan ? readPlan(selectedPlan) : null;
  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    const lines = steps.split('\n').map(s => s.trim()).filter(Boolean);
    if (!writable || !title.trim() || !lines.length || busy) return;
    setBusy(true);
    try {
      const payload: PlanData = { version: 1, deadline, steps: lines.map(text => ({ text, done: false })) };
      const id = await createModuleItem({ moduleId: 'planes_contingencia', areaId: 'area_operacion',
        title: title.trim(), status: 'Activo', metricValue: JSON.stringify(payload), category: 'Contingencia' });
      if (id) { setSelected(id); setTitle(''); setDeadline(''); setSteps(''); setMessage('Plan creado.'); }
    } finally { setBusy(false); }
  };
  const toggle = async (index: number) => {
    if (!writable || !selectedPlan || !data) return;
    const next = { ...data, steps: data.steps.map((s, i) => i === index ? { ...s, done: !s.done } : s) };
    await updateModuleItem(selectedPlan.id, { metricValue: JSON.stringify(next), status: next.steps.every(s => s.done) ? 'Completado' : 'Activo' });
  };
  return <section className="space-y-4 p-3 md:p-6">
    <ToolHeader title="Planes de Contingencia" description={activeInstitution.name + ' · Prepará y seguí los pasos para mantener las actividades organizadas.'} icon={<ClipboardList size={18} />} />
    {!writable && <p className="text-sm opacity-70">Para editar necesitás permiso de escritura y conexión activa.</p>}
    <div className="grid gap-4 lg:grid-cols-2">
      <div className={cardClass}>
        <h2 className="font-bold">Crear un plan</h2>
        <form onSubmit={create} className="space-y-3">
          <label className="block text-sm">Plantilla
            <select className={inputClass} defaultValue="" onChange={e => {
              const key = e.target.value; if (templates[key]) { setTitle(key); setSteps(templates[key].join('\n')); }
            }}><option value="">Elegir plantilla</option>{Object.keys(templates).map(k => <option key={k}>{k}</option>)}</select>
          </label>
          <label className="block text-sm">Nombre<input className={inputClass} value={title} onChange={e => setTitle(e.target.value)} required maxLength={140} /></label>
          <label className="block text-sm">Fecha objetivo<input type="date" className={inputClass} value={deadline} onChange={e => setDeadline(e.target.value)} /></label>
          <label className="block text-sm">Pasos, uno por línea<textarea className={inputClass} rows={5} value={steps} onChange={e => setSteps(e.target.value)} required /></label>
          <button disabled={!writable || busy} className={buttonClass}><Plus size={15} className="inline mr-1" /> Crear plan</button>
        </form>
      </div>
      <div className={cardClass}>
        <h2 className="font-bold">Planes de la institución</h2>
        {!plans.length && <p className="text-sm opacity-70">Todavía no hay planes.</p>}
        {plans.map(p => <button key={p.id} onClick={() => { setSelected(p.id); setMessage(''); }} className={'block w-full text-left border rounded-lg p-3 ' + (selected === p.id ? 'border-emerald-500' : 'border-slate-400/30')}>
          <strong className="text-sm">{p.title}</strong><div className="text-xs opacity-70">{p.status} · {readPlan(p)?.steps.filter(s => s.done).length}/{readPlan(p)?.steps.length} pasos</div>
        </button>)}
        {selectedPlan && data && <div className="border-t border-slate-400/30 pt-3 space-y-2">
          <h3 className="font-semibold">{selectedPlan.title}</h3>
          {data.deadline && <p className="text-xs opacity-70">Fecha objetivo: {data.deadline}</p>}
          {data.steps.map((s, i) => <label key={i} className="flex gap-2 items-start text-sm">
            <input type="checkbox" checked={s.done} disabled={!writable} onChange={() => void toggle(i)} /><span className={s.done ? 'line-through opacity-70' : ''}>{s.text}</span>
          </label>)}
          <button disabled={!writable} className="text-xs underline disabled:opacity-40" onClick={() => void updateModuleItemStatus(selectedPlan.id, selectedPlan.status === 'Archivado' ? 'Activo' : 'Archivado')}>
            {selectedPlan.status === 'Archivado' ? 'Reactivar plan' : 'Archivar plan'}
          </button>
        </div>}
        {message && <p role="status" className="text-sm text-emerald-500">{message}</p>}
      </div>
    </div>
  </section>;
}

type Scenario = {
  version: 1; guests: number; capacity: number; area: number; spacePerGuest: number;
  price: number; fixed: number; variable: number;
};
const scenarioFields: Array<[Exclude<keyof Scenario, 'version'>, string, string]> = [
  ['guests', 'Asistentes previstos', '1'], ['capacity', 'Capacidad máxima definida', '1'],
  ['area', 'Superficie disponible (m²)', '0.1'], ['spacePerGuest', 'Superficie prevista por persona (m²)', '0.1'],
  ['price', 'Ingreso por asistente', '0.01'], ['fixed', 'Costos fijos', '0.01'], ['variable', 'Costo por asistente', '0.01'],
];
const initialScenario: Scenario = { version: 1, guests: 100, capacity: 120, area: 240, spacePerGuest: 2, price: 0, fixed: 0, variable: 0 };
function readScenario(item: ModuleItem): Scenario | null {
  try {
    const s = JSON.parse(item.metricValue || '') as Scenario;
    return s.version === 1 && scenarioFields.every(([key]) => typeof s[key] === 'number' && Number.isFinite(s[key]) && s[key] >= 0) &&
      s.capacity > 0 && s.spacePerGuest > 0 ? s : null;
  } catch { return null; }
}
function calculate(s: Scenario) {
  const capacity = Math.max(0, Math.min(Math.floor(s.capacity), Math.floor(s.area / s.spacePerGuest)));
  const admitted = Math.min(Math.floor(s.guests), capacity);
  const revenue = admitted * s.price, cost = s.fixed + admitted * s.variable;
  const margin = s.price - s.variable;
  const breakEven = s.fixed === 0 ? 0 : margin > 0 ? Math.ceil(s.fixed / margin) : null;
  return { capacity, admitted, revenue, cost, balance: revenue - cost, breakEven };
}

export function CapacitySimulatorModule() {
  const { activeInstitution, moduleItems, canEditContent, createModuleItem, updateModuleItem, softDeleteModuleItem, offlineSimulated } = useSportPro();
  const online = useConnection();
  const writable = canEditContent && online && !offlineSimulated;
  const [values, setValues] = useState<Scenario>(initialScenario);
  const [title, setTitle] = useState('');
  const [editing, setEditing] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const scenarios = useMemo(() => moduleItems.filter(i => i.institutionId === activeInstitution.id && i.moduleId === 'simulador_aforo' && !i.deleted && readScenario(i)), [moduleItems, activeInstitution.id]);
  const result = calculate(values);
  const valid = scenarioFields.every(([key]) => Number.isFinite(values[key]) && values[key] >= 0) && values.capacity > 0 && values.spacePerGuest > 0;
  const money = (n: number) => {
    try { return new Intl.NumberFormat('es', { style: 'currency', currency: activeInstitution.currency || 'ARS' }).format(n); }
    catch { return n.toFixed(2); }
  };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!writable || !valid || !title.trim() || busy) return;
    setBusy(true);
    try {
      if (editing && scenarios.some(i => i.id === editing)) {
        await updateModuleItem(editing, { title: title.trim(), metricValue: JSON.stringify(values) });
      } else {
        const id = await createModuleItem({ moduleId: 'simulador_aforo', areaId: 'area_finanzas', title: title.trim(),
          status: 'Guardado', category: 'Escenario', metricValue: JSON.stringify(values) });
        if (!id) return;
      }
      setMessage('Escenario guardado.'); setEditing(''); setTitle('');
    } finally { setBusy(false); }
  };
  return <section className="space-y-4 p-3 md:p-6">
    <ToolHeader title="Simulador de Aforo y Presupuesto" description="Estimá la ocupación y el resultado económico de una actividad con tus propios valores." icon={<Calculator size={18} />} />
    <div className="grid gap-4 lg:grid-cols-2">
      <form onSubmit={save} className={cardClass}>
        <h2 className="font-bold">Datos del escenario</h2>
        <label className="block text-sm">Nombre<input className={inputClass} value={title} onChange={e => setTitle(e.target.value)} maxLength={140} /></label>
        {scenarioFields.map(([key, label, step]) => <label key={key} className="block text-sm">{label}
          <input type="number" min="0" step={step} className={inputClass} value={Number.isNaN(values[key]) ? '' : values[key]}
            onChange={e => setValues(v => ({ ...v, [key]: e.target.value === '' ? NaN : Number(e.target.value) }))} />
        </label>)}
        <button disabled={!writable || !valid || !title.trim() || busy} className={buttonClass}>{editing ? 'Guardar cambios' : 'Guardar escenario'}</button>
        {editing && <button type="button" className="text-sm underline ml-3" onClick={() => { setEditing(''); setTitle(''); }}>Guardar como nuevo</button>}
        {message && <p role="status" className="text-sm text-emerald-500">{message}</p>}
      </form>
      <div className={cardClass}>
        <h2 className="font-bold">Resultado estimado</h2>
        {!valid ? <p className="text-sm">Ingresá valores válidos y una capacidad y superficie por persona mayores que cero.</p> :
          <div className="grid grid-cols-2 gap-2">
            {[
              ['Capacidad estimada', result.capacity], ['Asistentes admitidos', result.admitted],
              ['Ingresos', money(result.revenue)], ['Costos', money(result.cost)],
              ['Balance', money(result.balance)], ['Punto de equilibrio', result.breakEven === null ? 'No alcanzable' : result.breakEven + ' personas'],
            ].map(([label, value]) => <div key={label} className="rounded-lg border border-slate-400/30 p-3">
              <div className="text-xs opacity-70">{label}</div><strong className="text-lg">{value}</strong>
            </div>)}
          </div>}
        {valid && result.admitted < values.guests && <p className="text-sm text-amber-500">La demanda supera la capacidad estimada por {Math.floor(values.guests) - result.admitted} personas.</p>}
        <p className="text-xs opacity-70">La capacidad se calcula con el menor valor entre el límite ingresado y la superficie disponible. Verificá el aforo autorizado del lugar.</p>
      </div>
    </div>
    <div className={cardClass}>
      <h2 className="font-bold">Comparar escenarios guardados</h2>
      {!scenarios.length && <p className="text-sm opacity-70">Guardá escenarios para compararlos acá.</p>}
      <div className="overflow-x-auto"><table className="w-full text-sm text-left">
        <thead><tr className="border-b border-slate-400/30"><th>Escenario</th><th>Asistentes</th><th>Balance</th><th>Acciones</th></tr></thead>
        <tbody>{scenarios.map(item => {
          const s = readScenario(item)!; const r = calculate(s);
          return <tr key={item.id} className="border-b border-slate-400/20"><td className="py-2 pr-3">{item.title}</td><td>{r.admitted}</td><td>{money(r.balance)}</td>
            <td className="space-x-3"><button className="underline" onClick={() => { setValues(s); setTitle(item.title); setEditing(item.id); setMessage(''); }}>Abrir</button>
              <button disabled={!writable} className="underline disabled:opacity-40" onClick={() => {
                if (window.confirm('¿Mover este escenario a la papelera?')) void softDeleteModuleItem(item.id);
              }}>Eliminar</button></td></tr>;
        })}</tbody>
      </table></div>
    </div>
  </section>;
}

export function SyncMonitorModule() {
  const online = useConnection();
  const { activeInstitution, offlineQueue, offlineSimulated, syncingOfflineQueue, syncOfflineQueue } = useSportPro();
  const [session, setSession] = useState<{ uid: string; verified: boolean } | null>(null);
  useEffect(() => onAuthStateChanged(auth, u => setSession(u ? { uid: u.uid, verified: u.emailVerified } : null)), []);
  const pending = offlineQueue.filter(a => a.payload?.institutionId === activeInstitution.id && a.payload?.createdBy === session?.uid);
  const ready = online && !!session?.verified && !syncingOfflineQueue;
  return <section className="space-y-4 p-3 md:p-6">
    <ToolHeader title="Monitor de Sincronización" description="Estado de conexión y operaciones pendientes de esta sesión." icon={<Activity size={18} />} />
    <div className="grid gap-3 sm:grid-cols-3">
      <div className={cardClass}>{online ? <Wifi className="text-emerald-500" /> : <WifiOff className="text-amber-500" />}
        <div className="text-xs opacity-70">Red del dispositivo</div><strong>{online ? 'En línea' : 'Sin conexión'}</strong></div>
      <div className={cardClass}><CheckCircle2 className={session?.verified ? 'text-emerald-500' : 'text-amber-500'} />
        <div className="text-xs opacity-70">Sesión en la nube</div><strong>{session?.verified ? 'Verificada' : 'Sin verificar'}</strong></div>
      <div className={cardClass}><CloudUpload className="text-emerald-500" />
        <div className="text-xs opacity-70">Pendientes propios</div><strong>{pending.length}</strong></div>
    </div>
    <div className={cardClass}>
      <h2 className="font-bold">Cola de envío</h2>
      {offlineSimulated && <p className="text-sm text-amber-500"><AlertCircle size={15} className="inline mr-1" />Modo sin conexión simulado activo.</p>}
      {!pending.length && <p className="text-sm opacity-70">No hay operaciones pendientes de esta sesión para esta institución.</p>}
      {pending.map(a => <div key={a.id} className="border-b border-slate-400/25 py-2 text-sm"><strong>{a.label}</strong><div className="text-xs opacity-70">{new Date(a.createdAt).toLocaleString('es')}</div></div>)}
      <button disabled={!ready || (!pending.length && !offlineSimulated)} onClick={syncOfflineQueue} className={buttonClass}>
        <RefreshCw size={15} className="inline mr-2" />{syncingOfflineQueue ? 'Sincronizando…' : 'Reintentar sincronización'}
      </button>
      <p className="text-xs opacity-70">La cola se mantiene durante la sesión. Los envíos fallidos permanecen pendientes para reintentar. La conexión de red indica disponibilidad del dispositivo.</p>
    </div>
  </section>;
}
