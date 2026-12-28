import React, { useMemo, useState } from 'react';
import {
  Award,
  Building2,
  FileCheck2,
  FolderKanban,
  Plus,
  Printer,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AdminExpedienteRecord,
  AssemblyMinuteRecord,
  CompliancePolicyRecord,
  FinanzasStoreState,
  ScholarshipRecord,
  SuiteExtraRecord,
  formatCurrencyARS,
} from '../../../lib/finanzasUtils';
import { useSportPro } from '../../../context/SportProContext';
import { NeonKpiCard } from '../shared/NeonArenaCard';

interface FinanzasGovernanceTabProps {
  moduleId:
    | 'suite_institucional'
    | 'becas_beneficios'
    | 'asambleas_actas'
    | 'seguros_cumplimiento'
    | 'gestion_administrativa';
  store: FinanzasStoreState;
  onChangeScholarships: (next: ScholarshipRecord[]) => void;
  onChangeAssemblies: (next: AssemblyMinuteRecord[]) => void;
  onChangePolicies: (next: CompliancePolicyRecord[]) => void;
  onChangeExpedientes: (next: AdminExpedienteRecord[]) => void;
  onChangeSuiteExtras: (next: SuiteExtraRecord[]) => void;
  onSyncItem: (title: string, subtitle: string, status: string, metricValue?: string) => void;
  onAudit: (action: string, details: string) => void;
  onToast: (msg: string) => void;
  isDark: boolean;
}

const SUITE_PILLARS = [
  'Resumen Ejecutivo',
  'Becas y Beneficios',
  'Asambleas y Actas',
  'Seguros y Cumplimiento',
  'Convenios y Alianzas',
  'Voluntarios y Subcomisiones',
  'Flota y Transporte',
  'Obras y Mantenimiento',
] as const;

export const FinanzasGovernanceTab: React.FC<FinanzasGovernanceTabProps> = ({
  moduleId,
  store,
  onChangeScholarships,
  onChangeAssemblies,
  onChangePolicies,
  onChangeExpedientes,
  onChangeSuiteExtras,
  onSyncItem,
  onAudit,
  onToast,
  isDark,
}) => {
  const { activeInstitution, navigateTo } = useSportPro();
  const cur = activeInstitution.currency || 'ARS$';

  const initialTab =
    moduleId === 'becas_beneficios'
      ? 'Becas y Beneficios'
      : moduleId === 'asambleas_actas'
      ? 'Asambleas y Actas'
      : moduleId === 'seguros_cumplimiento'
      ? 'Seguros y Cumplimiento'
      : 'Resumen Ejecutivo';

  const [suiteTab, setSuiteTab] = useState<(typeof SUITE_PILLARS)[number]>(initialTab);

  // Becas form
  const [becaName, setBecaName] = useState('');
  const [becaReason, setBecaReason] = useState('Grupo Familiar (Hermanos)');
  const [becaType, setBecaType] = useState<'Porcentaje %' | 'Monto Fijo ARS$'>('Porcentaje %');
  const [becaVal, setBecaVal] = useState('35');
  const [becaBase, setBecaBase] = useState('45000');

  // Asambleas form
  const [asmTopic, setAsmTopic] = useState('');
  const [asmQuorum, setAsmQuorum] = useState('15/18 miembros');
  const [asmFor, setAsmFor] = useState(12);
  const [asmAgainst, setAsmAgainst] = useState(1);
  const [asmAbst, setAsmAbst] = useState(2);
  const [asmSummary, setAsmSummary] = useState('');
  const [printActa, setPrintActa] = useState<AssemblyMinuteRecord | null>(null);

  // Seguros form
  const [polNum, setPolNum] = useState('');
  const [polTitle, setPolTitle] = useState('');
  const [polProvider, setPolProvider] = useState('Prevención ART');
  const [polScope, setPolScope] = useState('Plantel y Sede Central');
  const [polExp, setPolExp] = useState('2027-06-30');

  // Expedientes form
  const [expSubj, setExpSubj] = useState('');
  const [expOrig, setExpOrig] = useState('Comisión de Fútbol');
  const [expDest, setExpDest] = useState('Comisión Directiva');
  const [expPrio, setExpPrio] = useState<'Normal' | 'Urgente' | 'Crítico'>('Normal');

  // Suite Extras form (Convenios, Voluntarios, Flota, Obras)
  const [extTitle, setExtTitle] = useState('');
  const [extDetail, setExtDetail] = useState('');
  const [extMetric, setExtMetric] = useState('');

  const surface = isDark ? 'sp-neon-card text-slate-100' : 'sp-neon-card text-slate-900';
  const inputCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-100 placeholder:text-slate-500'
    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400';
  const chartTooltipStyle = {
    backgroundColor: isDark ? '#121722' : '#ffffff',
    borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0',
    borderRadius: '12px',
    fontSize: '12px',
  };

  const execSummaryChart = useMemo(() => {
    const cuotas = store.ledger.filter((l) => l.category === 'Cuotas Sociales').reduce((a, b) => a + b.amount, 0);
    const sponsors = store.sponsors.reduce((a, b) => a + b.monthlyValue, 0);
    const pos = store.posSales.reduce((a, b) => a + b.total, 0);
    const egresos = store.ledger.filter((l) => l.type === 'Egreso').reduce((a, b) => a + b.amount, 0);
    return [
      { Pilar: 'Cuotas', Monto: cuotas },
      { Pilar: 'Sponsors', Monto: sponsors },
      { Pilar: 'POS/Tienda', Monto: pos },
      { Pilar: 'Egresos', Monto: egresos },
    ];
  }, [store]);

  if (moduleId === 'gestion_administrativa') {
    const handleAddExp = (e: React.FormEvent) => {
      e.preventDefault();
      if (!expSubj.trim()) return;
      const code = `EXP-${415 + store.expedientes.length}`;
      const rec: AdminExpedienteRecord = {
        id: `exp_${Date.now()}`,
        code,
        dateISO: new Date().toISOString().slice(0, 10),
        subject: expSubj.trim(),
        originArea: expOrig.trim() || 'Mesa de Entradas',
        assignedArea: expDest.trim() || 'Administración',
        priority: expPrio,
        status: 'Ingresado',
      };
      onChangeExpedientes([rec, ...store.expedientes]);
      onSyncItem(`${rec.code} · ${rec.subject}`, `${rec.originArea} → ${rec.assignedArea}`, rec.status, rec.priority);
      onAudit('Alta Expediente', `${rec.code} · ${rec.subject}`);
      setExpSubj('');
      onToast(`Expediente ${rec.code} ingresado.`);
    };

    const rotateExp = (exp: AdminExpedienteRecord) => {
      const next =
        exp.status === 'Ingresado'
          ? 'En Revisión'
          : exp.status === 'En Revisión'
          ? 'Resuelto'
          : 'Ingresado';
      onChangeExpedientes(
        store.expedientes.map((x) => (x.id === exp.id ? { ...x, status: next } : x))
      );
      onAudit('Pase Expediente', `${exp.code} → ${next}`);
    };

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <NeonKpiCard
            label="Expedientes Activos"
            value={store.expedientes.length}
            accentColor="#3B7DDD"
            visualKey="administración gestión"
            indexSeed={0}
            helpId="finanzas.kpi_expedientes"
            icon={<FolderKanban className="w-3.5 h-3.5" />}
          />
          <NeonKpiCard
            label="Prioridad Urgente/Crítica"
            value={store.expedientes.filter((e) => e.priority !== 'Normal' && e.status !== 'Resuelto').length}
            accentColor="#C83246"
            visualKey="alerta disciplina"
            indexSeed={1}
            helpId="finanzas.kpi_urgentes"
            icon={<ShieldAlert className="w-3.5 h-3.5" />}
          />
          <NeonKpiCard
            label="En Revisión"
            value={store.expedientes.filter((e) => e.status === 'En Revisión').length}
            accentColor="#C96846"
            visualKey="prensa acta"
            indexSeed={2}
            helpId="finanzas.kpi_revision"
            icon={<FileCheck2 className="w-3.5 h-3.5" />}
          />
          <NeonKpiCard
            label="Resueltos"
            value={store.expedientes.filter((e) => e.status === 'Resuelto').length}
            accentColor="#2E8B6D"
            visualKey="cumplimiento trofeo"
            indexSeed={3}
            helpId="finanzas.kpi_resueltos"
            icon={<ShieldCheck className="w-3.5 h-3.5" />}
          />
        </div>

        <div style={{ '--neon-accent': '#C83246' } as React.CSSProperties} className={`p-5 ${surface} space-y-4 text-xs`}>
          <h3 className="font-display text-sm font-semibold flex items-center gap-2">
            <FolderKanban className="w-4 h-4 text-rose-500" />
            <span>Mesa de Entradas, Expedientes y Trámites Societarios</span>
          </h3>

          <form onSubmit={handleAddExp} className="grid grid-cols-1 sm:grid-cols-5 gap-2">
            <input
              type="text"
              required
              value={expSubj}
              onChange={(e) => setExpSubj(e.target.value)}
              placeholder="Asunto o trámite administrativo *"
              className={`sm:col-span-2 px-3 py-2 rounded-lg border ${inputCls}`}
            />
            <input
              type="text"
              value={expOrig}
              onChange={(e) => setExpOrig(e.target.value)}
              placeholder="Origen"
              className={`px-3 py-2 rounded-lg border ${inputCls}`}
            />
            <input
              type="text"
              value={expDest}
              onChange={(e) => setExpDest(e.target.value)}
              placeholder="Derivar a"
              className={`px-3 py-2 rounded-lg border ${inputCls}`}
            />
            <div className="flex gap-1.5">
              <select
                value={expPrio}
                onChange={(e) => setExpPrio(e.target.value as 'Normal' | 'Urgente' | 'Crítico')}
                className={`flex-1 px-2 py-2 rounded-lg border ${inputCls}`}
              >
                <option value="Normal">Normal</option>
                <option value="Urgente">Urgente</option>
                <option value="Crítico">Crítico</option>
              </select>
              <button type="submit" className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer transition-colors">
                Ingresar
              </button>
            </div>
          </form>

          <div className="space-y-2.5">
            {store.expedientes.map((exp) => (
              <div key={exp.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 text-[11px] text-slate-500">
                    <span className="font-mono font-bold text-rose-500">{exp.code}</span>
                    <span aria-hidden="true">·</span>
                    <span>{exp.dateISO}</span>
                    <span aria-hidden="true">·</span>
                    <span>{exp.originArea} → {exp.assignedArea}</span>
                  </div>
                  <p className="font-semibold text-sm mt-0.5">{exp.subject}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-[11px] font-semibold ${exp.priority === 'Normal' ? 'text-slate-500' : 'text-rose-500'}`}>
                    {exp.priority}
                  </span>
                  <button
                    type="button"
                    onClick={() => rotateExp(exp)}
                    className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-semibold cursor-pointer ${
                      exp.status === 'Resuelto'
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : exp.status === 'En Revisión'
                        ? 'bg-amber-500/15 text-amber-400'
                        : 'bg-sky-500/15 text-sky-400'
                    }`}
                  >
                    {exp.status}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Suite Institucional Plus + Becas + Asambleas + Seguros
  const activeTab =
    moduleId === 'becas_beneficios'
      ? 'Becas y Beneficios'
      : moduleId === 'asambleas_actas'
      ? 'Asambleas y Actas'
      : moduleId === 'seguros_cumplimiento'
      ? 'Seguros y Cumplimiento'
      : suiteTab;

  const handleAddBeca = (e: React.FormEvent) => {
    e.preventDefault();
    if (!becaName.trim()) return;
    const rec: ScholarshipRecord = {
      id: `bec_${Date.now()}`,
      beneficiary: becaName.trim(),
      reason: becaReason,
      discountType: becaType,
      value: Math.max(1, Number(becaVal) || 20),
      baseFee: Math.max(1000, Number(becaBase) || 35000),
      validUntilISO: new Date(Date.now() + 180 * 86400000).toISOString().slice(0, 10),
      status: 'Activa',
    };
    onChangeScholarships([rec, ...store.scholarships]);
    onSyncItem(
      `Beca ${rec.beneficiary} — ${rec.reason}`,
      `${rec.discountType} (${rec.value})`,
      'Activa',
      rec.discountType === 'Porcentaje %' ? `-${rec.value}%` : `-${formatCurrencyARS(rec.value, cur)}`
    );
    onAudit('Otorgamiento Beca', `${rec.beneficiary} · ${rec.reason}`);
    setBecaName('');
    onToast(`Beca asignada a ${rec.beneficiary}.`);
  };

  const handleCreateAssembly = (e: React.FormEvent) => {
    e.preventDefault();
    if (!asmTopic.trim()) return;
    const rec: AssemblyMinuteRecord = {
      id: `asm_${Date.now()}`,
      code: `ACTA-CD-${119 + store.assemblies.length}`,
      dateISO: new Date().toISOString().slice(0, 10),
      topic: asmTopic.trim(),
      quorum: asmQuorum.trim() || 'Quórum legal',
      votesFor: asmFor,
      votesAgainst: asmAgainst,
      abstentions: asmAbst,
      status: asmFor >= asmAgainst ? 'Aprobada' : 'Rechazada',
      summary: asmSummary.trim() || 'Resolución asentada por Comisión Directiva.',
    };
    onChangeAssemblies([rec, ...store.assemblies]);
    onSyncItem(
      `${rec.code} · ${rec.topic}`,
      `Quórum ${rec.quorum} · ${rec.votesFor}/${rec.votesAgainst}/${rec.abstentions}`,
      rec.status,
      `${rec.votesFor}-${rec.votesAgainst}`
    );
    onAudit('Acta Asamblea', `${rec.code} · ${rec.topic} (${rec.status})`);
    setAsmTopic('');
    setAsmSummary('');
    setPrintActa(rec);
    onToast(`Acta ${rec.code} registrada.`);
  };

  const handleAddPolicy = (e: React.FormEvent) => {
    e.preventDefault();
    if (!polTitle.trim()) return;
    const rec: CompliancePolicyRecord = {
      id: `pol_${Date.now()}`,
      policyNumber: polNum.trim() || `POL-${Math.floor(10000 + Math.random() * 89999)}`,
      title: polTitle.trim(),
      provider: polProvider.trim() || 'Aseguradora',
      scope: polScope.trim() || 'Institucional',
      expiryISO: polExp,
      status: 'Vigente',
    };
    onChangePolicies([rec, ...store.policies]);
    onSyncItem(`${rec.policyNumber} · ${rec.title}`, `${rec.provider} · Vence ${rec.expiryISO}`, 'Vigente', rec.expiryISO);
    onAudit('Alta Póliza / Habilitación', `${rec.policyNumber} · ${rec.title}`);
    setPolTitle('');
    setPolNum('');
    onToast(`Póliza ${rec.policyNumber} registrada.`);
  };

  const handleAddSuiteExtra = (e: React.FormEvent) => {
    e.preventDefault();
    if (!extTitle.trim()) return;
    const pillar = activeTab as SuiteExtraRecord['pillar'];
    const rec: SuiteExtraRecord = {
      id: `ext_${Date.now()}`,
      pillar,
      title: extTitle.trim(),
      detail: extDetail.trim() || 'Gestión operativa registrada',
      metric: extMetric.trim() || 'Activo',
      status: 'Activo',
    };
    onChangeSuiteExtras([rec, ...store.suiteExtras]);
    onSyncItem(`${pillar}: ${rec.title}`, rec.detail, 'Activo', rec.metric);
    onAudit(`Registro ${pillar}`, rec.title);
    setExtTitle('');
    setExtDetail('');
    setExtMetric('');
    onToast(`Registro agregado en ${pillar}.`);
  };

  return (
    <div className="space-y-4">
      {moduleId === 'suite_institucional' && (
        <div style={{ '--neon-accent': '#C83246' } as React.CSSProperties} className={`p-2 ${surface} flex flex-wrap gap-1.5`}>
          {SUITE_PILLARS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setSuiteTab(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                activeTab === tab
                  ? 'bg-rose-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      )}

      {activeTab === 'Resumen Ejecutivo' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div style={{ '--neon-accent': '#C83246' } as React.CSSProperties} className={`lg:col-span-2 p-5 ${surface} space-y-4`}>
            <h3 className="font-display text-sm font-semibold flex items-center gap-2">
              <Building2 className="w-4 h-4 text-rose-500" />
              <span>Tablero Ejecutivo Institucional ({cur})</span>
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={execSummaryChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0'} />
                  <XAxis dataKey="Pilar" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={chartTooltipStyle} />
                  <Bar dataKey="Monto" fill="#C83246" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`p-5 ${surface} space-y-3 text-xs`}>
            <h3 className="font-display text-sm font-semibold">Accesos Directos de Gobernanza</h3>
            <div className="space-y-2">
              {[
                { label: 'Becas Activas', val: `${store.scholarships.filter((b) => b.status === 'Activa').length} vigentes`, mod: 'becas_beneficios' },
                { label: 'Actas Comisión Directiva', val: `${store.assemblies.length} registradas`, mod: 'asambleas_actas' },
                { label: 'Pólizas por Vencer', val: `${store.policies.filter((p) => p.status !== 'Vigente').length} alertas`, mod: 'seguros_cumplimiento' },
                { label: 'Expedientes Abiertos', val: `${store.expedientes.filter((e) => e.status !== 'Resuelto').length} en curso`, mod: 'gestion_administrativa' },
              ].map((item) => (
                <button
                  key={item.mod}
                  type="button"
                  onClick={() => navigateTo(item.mod)}
                  className="w-full p-3 rounded-xl border border-slate-200/80 dark:border-white/[0.08] hover:border-rose-500/40 flex items-center justify-between cursor-pointer text-left transition-colors"
                >
                  <span className="font-semibold">{item.label}</span>
                  <span className="font-mono text-rose-500 font-semibold">{item.val}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'Becas y Beneficios' && (
        <div style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties} className={`p-5 ${surface} space-y-4 text-xs`}>
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Award className="w-4 h-4 text-rose-500" />
            <span>Becas Deportivas, Hermanos y Beneficios</span>
          </h3>

          <form onSubmit={handleAddBeca} className="grid grid-cols-1 sm:grid-cols-6 gap-2">
            <input
              type="text"
              required
              value={becaName}
              onChange={(e) => setBecaName(e.target.value)}
              placeholder="Socio / Grupo Familiar *"
              className={`sm:col-span-2 px-3 py-2 rounded-lg border ${inputCls}`}
            />
            <select
              value={becaReason}
              onChange={(e) => setBecaReason(e.target.value)}
              className={`px-3 py-2 rounded-lg border ${inputCls}`}
            >
              <option>Grupo Familiar (Hermanos)</option>
              <option>Beca Mérito Deportivo</option>
              <option>Beca Social Institucional</option>
            </select>
            <select
              value={becaType}
              onChange={(e) => setBecaType(e.target.value as 'Porcentaje %' | 'Monto Fijo ARS$')}
              className={`px-3 py-2 rounded-lg border ${inputCls}`}
            >
              <option value="Porcentaje %">Porcentaje %</option>
              <option value="Monto Fijo ARS$">Monto Fijo ARS$</option>
            </select>
            <div className="flex gap-1.5">
              <input
                type="number"
                value={becaVal}
                onChange={(e) => setBecaVal(e.target.value)}
                title="Descuento"
                className={`w-1/2 px-2 py-2 rounded-lg border font-mono ${inputCls}`}
              />
              <input
                type="number"
                value={becaBase}
                onChange={(e) => setBecaBase(e.target.value)}
                title="Cuota Base"
                className={`w-1/2 px-2 py-2 rounded-lg border font-mono ${inputCls}`}
              />
            </div>
            <button type="submit" className="px-3 py-2 rounded-lg bg-rose-500 text-white font-semibold cursor-pointer">
              Otorgar Beca
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {store.scholarships.map((b) => {
              const saving =
                b.discountType === 'Porcentaje %' ? Math.round((b.baseFee * b.value) / 100) : b.value;
              const finalFee = Math.max(0, b.baseFee - saving);
              return (
                <div
                  key={b.id}
                  style={{ '--neon-accent': b.status === 'Activa' ? '#2E8B6D' : '#C96846' } as React.CSSProperties}
                  className="sp-neon-card p-3.5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-sm">{b.beneficiary}</p>
                      <p className="text-slate-500">{b.reason} · Vence {b.validUntilISO}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeScholarships(
                          store.scholarships.map((x) =>
                            x.id === b.id ? { ...x, status: x.status === 'Activa' ? 'Suspendida' : 'Activa' } : x
                          )
                        )
                      }
                      className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                        b.status === 'Activa' ? 'bg-emerald-500/15 text-emerald-500' : 'bg-slate-200 dark:bg-white/10 text-slate-500'
                      }`}
                    >
                      {b.status}
                    </button>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-white/10 font-mono tabular-nums">
                    <span className="text-rose-500 font-bold">
                      {b.discountType === 'Porcentaje %' ? `-${b.value}%` : `-${formatCurrencyARS(b.value, cur)}`}
                    </span>
                    <span className="text-slate-500">
                      Cuota final: <strong className="text-emerald-500">{formatCurrencyARS(finalFee, cur)}</strong>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'Asambleas y Actas' && (
        <div style={{ '--neon-accent': '#735EC2' } as React.CSSProperties} className={`p-5 ${surface} space-y-4 text-xs`}>
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Users className="w-4 h-4 text-rose-500" />
            <span>Comisión Directiva, Mociones & Libro de Actas</span>
          </h3>

          <form onSubmit={handleCreateAssembly} className="space-y-3 p-3.5 rounded-xl border border-slate-200 dark:border-white/10">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                required
                value={asmTopic}
                onChange={(e) => setAsmTopic(e.target.value)}
                placeholder="Moción / Orden del día *"
                className={`sm:col-span-2 px-3 py-2 rounded-lg border ${inputCls}`}
              />
              <input
                type="text"
                value={asmQuorum}
                onChange={(e) => setAsmQuorum(e.target.value)}
                placeholder="Quórum presente"
                className={`px-3 py-2 rounded-lg border font-mono ${inputCls}`}
              />
            </div>
            <input
              type="text"
              value={asmSummary}
              onChange={(e) => setAsmSummary(e.target.value)}
              placeholder="Síntesis / fundamento de la resolución..."
              className={`w-full px-3 py-2 rounded-lg border ${inputCls}`}
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => setAsmFor((v) => v + 1)} className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-500 font-mono font-semibold cursor-pointer">
                  + A Favor ({asmFor})
                </button>
                <button type="button" onClick={() => setAsmAgainst((v) => v + 1)} className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 text-rose-500 font-mono font-semibold cursor-pointer">
                  + En Contra ({asmAgainst})
                </button>
                <button type="button" onClick={() => setAsmAbst((v) => v + 1)} className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 font-mono font-semibold cursor-pointer">
                  + Abstención ({asmAbst})
                </button>
              </div>
              <button type="submit" className="px-4 py-2 rounded-lg bg-rose-500 text-white font-semibold cursor-pointer">
                Emitir Acta Oficial
              </button>
            </div>
          </form>

          <div className="space-y-2.5">
            {store.assemblies.map((a) => (
              <div key={a.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 text-[11px] text-slate-500">
                    <span className="font-mono font-bold text-rose-500">{a.code}</span>
                    <span aria-hidden="true">·</span>
                    <span>{a.dateISO}</span>
                    <span aria-hidden="true">·</span>
                    <span>Quórum {a.quorum}</span>
                  </div>
                  <p className="font-bold text-sm mt-0.5">{a.topic}</p>
                  <p className="text-slate-500 mt-0.5">{a.summary}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-emerald-500 font-bold">
                    {a.votesFor}F / {a.votesAgainst}C / {a.abstentions}A
                  </span>
                  <button
                    type="button"
                    onClick={() => setPrintActa(a)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Acta PDF</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'Seguros y Cumplimiento' && (
        <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`p-5 ${surface} space-y-4 text-xs`}>
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-rose-500" />
            <span>Pólizas ART, Seguros & Habilitaciones Municipales</span>
          </h3>

          <form onSubmit={handleAddPolicy} className="grid grid-cols-1 sm:grid-cols-6 gap-2">
            <input
              type="text"
              required
              value={polTitle}
              onChange={(e) => setPolTitle(e.target.value)}
              placeholder="Cobertura o habilitación *"
              className={`sm:col-span-2 px-3 py-2 rounded-lg border ${inputCls}`}
            />
            <input
              type="text"
              value={polNum}
              onChange={(e) => setPolNum(e.target.value)}
              placeholder="N° Póliza / Exp."
              className={`px-3 py-2 rounded-lg border font-mono ${inputCls}`}
            />
            <input
              type="text"
              value={polProvider}
              onChange={(e) => setPolProvider(e.target.value)}
              placeholder="Aseguradora / Organismo"
              className={`px-3 py-2 rounded-lg border ${inputCls}`}
            />
            <input
              type="date"
              value={polExp}
              onChange={(e) => setPolExp(e.target.value)}
              className={`px-3 py-2 rounded-lg border font-mono ${inputCls}`}
            />
            <button type="submit" className="px-3 py-2 rounded-lg bg-rose-500 text-white font-semibold cursor-pointer">
              Registrar
            </button>
            <input
              type="text"
              value={polScope}
              onChange={(e) => setPolScope(e.target.value)}
              placeholder="Alcance (ej. Estadio / Plantel / Piscina)"
              className={`sm:col-span-6 px-3 py-2 rounded-lg border ${inputCls}`}
            />
          </form>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {store.policies.map((p) => (
              <div
                key={p.id}
                style={{ '--neon-accent': p.status === 'Vigente' ? '#2E8B6D' : '#C96846' } as React.CSSProperties}
                className="sp-neon-card p-3.5 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-mono font-bold text-rose-500">{p.policyNumber}</span>
                  <span className={`font-semibold flex items-center gap-1 ${p.status === 'Vigente' ? 'text-emerald-500' : 'text-amber-400'}`}>
                    {p.status === 'Vigente' ? <ShieldCheck className="w-3.5 h-3.5" /> : <ShieldAlert className="w-3.5 h-3.5" />}
                    {p.status}
                  </span>
                </div>
                <p className="font-bold text-sm">{p.title}</p>
                <p className="text-slate-500">{p.provider} · {p.scope}</p>
                <div className="flex items-center justify-between pt-1 border-t border-slate-200 dark:border-white/10">
                  <span className="font-mono text-slate-500">Vence {p.expiryISO}</span>
                  <button
                    type="button"
                    onClick={() =>
                      onChangePolicies(
                        store.policies.map((x) =>
                          x.id === p.id
                            ? { ...x, status: x.status === 'Vigente' ? 'Por Vencer' : x.status === 'Por Vencer' ? 'Vencido' : 'Vigente' }
                            : x
                        )
                      )
                    }
                    className="text-[11px] font-semibold text-rose-500 cursor-pointer"
                  >
                    Rotar Estado
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {(activeTab === 'Convenios y Alianzas' ||
        activeTab === 'Voluntarios y Subcomisiones' ||
        activeTab === 'Flota y Transporte' ||
        activeTab === 'Obras y Mantenimiento') && (
        <div style={{ '--neon-accent': '#C83246' } as React.CSSProperties} className={`p-5 ${surface} space-y-4 text-xs`}>
          <h3 className="text-sm font-semibold">{activeTab}</h3>

          <form onSubmit={handleAddSuiteExtra} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input
              type="text"
              required
              value={extTitle}
              onChange={(e) => setExtTitle(e.target.value)}
              placeholder={`Nuevo registro en ${activeTab} *`}
              className={`px-3 py-2 rounded-lg border ${inputCls}`}
            />
            <input
              type="text"
              value={extDetail}
              onChange={(e) => setExtDetail(e.target.value)}
              placeholder="Detalle / Responsable / Vehículo"
              className={`px-3 py-2 rounded-lg border ${inputCls}`}
            />
            <input
              type="text"
              value={extMetric}
              onChange={(e) => setExtMetric(e.target.value)}
              placeholder="ARS$ / Km / Avance %"
              className={`px-3 py-2 rounded-lg border font-mono ${inputCls}`}
            />
            <button type="submit" className="px-3 py-2 rounded-lg bg-rose-500 text-white font-semibold flex items-center justify-center gap-1 cursor-pointer">
              <Plus className="w-3.5 h-3.5" />
              <span>Agregar</span>
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {store.suiteExtras
              .filter((e) => e.pillar === activeTab)
              .map((ex) => (
                <div
                  key={ex.id}
                  style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
                  className="sp-neon-card p-3.5 flex items-center justify-between gap-2"
                >
                  <div>
                    <p className="font-bold text-sm">{ex.title}</p>
                    <p className="text-slate-500 mt-0.5">{ex.detail}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono font-bold text-rose-500">{ex.metric}</p>
                    <span className="text-[11px] text-emerald-500 font-semibold">{ex.status}</span>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Modal Acta Oficial Imprimible */}
      {printActa && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white text-slate-900 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <p className="text-[11px] font-mono uppercase text-slate-500">
                  {activeInstitution.name} · Comisión Directiva
                </p>
                <h3 className="text-lg font-bold">Acta Oficial {printActa.code}</h3>
              </div>
              <div className="flex items-center gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-lg bg-rose-500 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Imprimir PDF</span>
                </button>
                <button type="button" onClick={() => setPrintActa(null)} className="p-1.5 rounded-lg border border-slate-200 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="space-y-2 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
              <p><strong>Fecha:</strong> {printActa.dateISO} · <strong>Quórum:</strong> {printActa.quorum}</p>
              <p><strong>Moción Tratada:</strong> {printActa.topic}</p>
              <p><strong>Resolución:</strong> {printActa.summary}</p>
              <p className="font-mono font-bold pt-2 border-t border-slate-200">
                Resultado: {printActa.status} ({printActa.votesFor} a favor · {printActa.votesAgainst} en contra · {printActa.abstentions} abst.)
              </p>
            </div>
            <div className="pt-4 border-t border-slate-200 grid grid-cols-2 gap-6 text-[11px] text-slate-500">
              <div className="border-t border-slate-300 pt-1 text-center">Presidencia</div>
              <div className="border-t border-slate-300 pt-1 text-center">Secretaría General</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
