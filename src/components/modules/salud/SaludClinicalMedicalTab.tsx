import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  FileHeart,
  Minus,
  Plus,
  Printer,
  Search,
  ShieldCheck,
  Stethoscope,
  X,
} from 'lucide-react';
import { addDaysToISO, toLocalDateISO } from '../../../lib/calendarUtils';
import {
  AntidopingTueRecord,
  KineInjuryCase,
  RTP_PHASE_LABELS,
  SaludAthleteProfile,
  SaludStoreState,
  WADA_SUBSTANCE_CATALOG,
} from '../../../lib/saludUtils';
import { NeonKpiCard } from '../shared/NeonArenaCard';

interface Props {
  moduleId: 'ficha_medica' | 'kinesiologia_rtp' | 'antidopaje';
  store: SaludStoreState;
  selectedAthlete: SaludAthleteProfile;
  isDark: boolean;
  institutionName: string;
  lastSignatureDataUrl: string | null;
  canViewClinicalDetails?: boolean;
  onUpdateAthlete: (athleteId: string, patch: Partial<SaludAthleteProfile>) => void;
  onAddAthlete: (ath: SaludAthleteProfile) => void;
  onUpdateInjury: (injuryId: string, patch: Partial<KineInjuryCase>) => void;
  onAddInjury: (inj: KineInjuryCase) => void;
  onAddTue: (tue: AntidopingTueRecord) => void;
  onUpdateTueStatus: (tueId: string, status: AntidopingTueRecord['status']) => void;
}

export const SaludClinicalMedicalTab: React.FC<Props> = ({
  moduleId,
  store,
  selectedAthlete,
  isDark,
  institutionName,
  lastSignatureDataUrl,
  canViewClinicalDetails = true,
  onUpdateAthlete,
  onAddAthlete,
  onUpdateInjury,
  onAddInjury,
  onAddTue,
  onUpdateTueStatus,
}) => {
  const todayISO = toLocalDateISO(new Date());
  const surface = isDark
    ? 'sp-neon-card text-slate-100'
    : 'sp-neon-card text-slate-900';
  const inputCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-100 placeholder:text-slate-500'
    : 'bg-slate-50 border-slate-200/80 text-slate-900 placeholder:text-slate-400';

  // Ficha Médica states
  const [medSearch, setMedSearch] = useState('');
  const [medFilter, setMedFilter] = useState<'Todos' | SaludAthleteProfile['medicalStatus']>('Todos');
  const [printMedicalAth, setPrintMedicalAth] = useState<SaludAthleteProfile | null>(null);
  const [showNewMedForm, setShowNewMedForm] = useState(false);
  const [newAthName, setNewAthName] = useState('');
  const [newAthDni, setNewAthDni] = useState('');
  const [newAthCat, setNewAthCat] = useState('Primera');
  const [newAthBlood, setNewAthBlood] = useState('O+');

  // Kinesiología states
  const [selectedInjuryId, setSelectedInjuryId] = useState<string>(store.injuries[0]?.id || '');
  const [showNewInjuryForm, setShowNewInjuryForm] = useState(false);
  const [injTitle, setInjTitle] = useState('');
  const [injZone, setInjZone] = useState('Isquiotibial');
  const [injSeverity, setInjSeverity] = useState<KineInjuryCase['severity']>('Leve (Grado I)');
  const [injTherapist, setInjTherapist] = useState('Klgo. Facundo Méndez');
  const [injReturnDate, setInjReturnDate] = useState(addDaysToISO(todayISO, 14));

  // Antidopaje states
  const [wadaQuery, setWadaQuery] = useState('');
  const [tueMed, setTueMed] = useState('');
  const [tueCond, setTueCond] = useState('');
  const [tueCode, setTueCode] = useState('AUT-2027-020');
  const [tueValidUntil, setTueValidUntil] = useState(addDaysToISO(todayISO, 180));

  const filteredMedAthletes = useMemo(() => {
    const q = medSearch.trim().toLowerCase();
    return store.athletes.filter((a) => {
      if (medFilter !== 'Todos' && a.medicalStatus !== medFilter) return false;
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.dni.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
      );
    });
  }, [store.athletes, medSearch, medFilter]);

  const activeMedicalAth = useMemo(() => {
    return (
      filteredMedAthletes.find((a) => a.id === selectedAthlete.id) ||
      store.athletes.find((a) => a.id === selectedAthlete.id) ||
      store.athletes[0]
    );
  }, [filteredMedAthletes, store.athletes, selectedAthlete.id]);

  const selectedInjury = useMemo(() => {
    return store.injuries.find((i) => i.id === selectedInjuryId) || store.injuries[0] || null;
  }, [store.injuries, selectedInjuryId]);

  const filteredWada = useMemo(() => {
    const q = wadaQuery.trim().toLowerCase();
    if (!q) return WADA_SUBSTANCE_CATALOG;
    return WADA_SUBSTANCE_CATALOG.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.status.toLowerCase().includes(q)
    );
  }, [wadaQuery]);

  if (moduleId === 'ficha_medica') {
    const vigentes = store.athletes.filter((a) => a.medicalStatus === 'Vigente').length;
    const porVencer = store.athletes.filter((a) => a.medicalStatus === 'Por Vencer').length;
    const vencidos = store.athletes.filter((a) => a.medicalStatus === 'Vencido').length;
    const ecgCount = store.athletes.filter((a) => a.ecgDone).length;

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3.5">
          <NeonKpiCard
            label="Aptos Médicos Vigentes"
            value={`${vigentes}/${store.athletes.length}`}
            accentColor="#2E8B6D"
            visualKey="apto salud médico"
            indexSeed={0}
            helpId="ficha_medica.kpi_vigentes"
            icon={<ShieldCheck className="w-3.5 h-3.5" />}
          />
          <NeonKpiCard
            label="Por Vencer (<15 días)"
            value={porVencer}
            accentColor="#C96846"
            visualKey="alerta médico"
            indexSeed={1}
            helpId="ficha_medica.kpi_por_vencer"
            icon={<AlertTriangle className="w-3.5 h-3.5" />}
          />
          <NeonKpiCard
            label="Vencidos / Inhabilitados"
            value={vencidos}
            accentColor="#C83246"
            visualKey="lesión alerta"
            indexSeed={2}
            helpId="ficha_medica.kpi_vencidos"
            icon={<FileHeart className="w-3.5 h-3.5" />}
          />
          <NeonKpiCard
            label="ECG + Ergometría"
            value={`${ecgCount}/${store.athletes.length}`}
            accentColor="#3B7DDD"
            visualKey="telemetría ecg gym"
            indexSeed={3}
            helpId="ficha_medica.kpi_ecg"
            icon={<Stethoscope className="w-3.5 h-3.5" />}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className={`lg:col-span-5 p-4 ${surface} space-y-3`} style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}>
            <div className="flex items-center justify-between gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={medSearch}
                  onChange={(e) => setMedSearch(e.target.value)}
                  placeholder="Buscar deportista o DNI..."
                  className={`w-full pl-8 pr-3 py-2 rounded-xl border text-xs ${inputCls}`}
                />
              </div>
              <button
                type="button"
                onClick={() => setShowNewMedForm((v) => !v)}
                className="px-3 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Alta</span>
              </button>
            </div>

            {showNewMedForm && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newAthName.trim()) return;
                  onAddAthlete({
                    id: `ath_${Date.now()}`,
                    name: newAthName.trim(),
                    dni: newAthDni.trim() || 'S/D',
                    category: newAthCat,
                    discipline: selectedAthlete.discipline,
                    position: 'Deportista',
                    birthYear: 2006,
                    sex: 'M',
                    weightKg: 70,
                    heightCm: 175,
                    bloodType: newAthBlood,
                    allergies: 'Sin alergias reportadas',
                    medicalValidUntil: addDaysToISO(todayISO, 365),
                    medicalStatus: 'Vigente',
                    emergencyContact: 'Sin contacto cargado',
                    vaccinesUpToDate: true,
                    ecgDone: true,
                    insurance: 'Póliza Institucional',
                    notes: 'Ficha médica inicializada.',
                  });
                  setNewAthName('');
                  setNewAthDni('');
                  setShowNewMedForm(false);
                }}
                className="p-3 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50 dark:bg-[#0B0E14] space-y-2 text-xs"
              >
                <input
                  type="text"
                  required
                  value={newAthName}
                  onChange={(e) => setNewAthName(e.target.value)}
                  placeholder="Nombre y Apellido *"
                  className={`w-full px-2.5 py-1.5 rounded-lg border ${inputCls}`}
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={newAthDni}
                    onChange={(e) => setNewAthDni(e.target.value)}
                    placeholder="DNI"
                    className={`px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                  />
                  <input
                    type="text"
                    value={newAthCat}
                    onChange={(e) => setNewAthCat(e.target.value)}
                    placeholder="Categoría"
                    className={`px-2 py-1.5 rounded-lg border ${inputCls}`}
                  />
                  <input
                    type="text"
                    value={newAthBlood}
                    onChange={(e) => setNewAthBlood(e.target.value)}
                    placeholder="Grupo"
                    className={`px-2 py-1.5 rounded-lg border font-mono ${inputCls}`}
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-semibold cursor-pointer"
                >
                  Crear Ficha Médica
                </button>
              </form>
            )}

            <div className="flex flex-wrap gap-1.5 text-[11px]">
              {(['Todos', 'Vigente', 'Por Vencer', 'Vencido'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setMedFilter(st)}
                  className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                    medFilter === st
                      ? 'bg-emerald-500 text-slate-950'
                      : 'border border-slate-200 dark:border-white/10 text-slate-500'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
              {filteredMedAthletes.map((ath) => (
                <div
                  key={ath.id}
                  className={`p-3 rounded-xl border text-xs ${
                    activeMedicalAth?.id === ath.id
                      ? 'border-emerald-500 bg-emerald-500/10'
                      : 'border-slate-200 dark:border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-bold">{ath.name}</p>
                      <p className="text-[11px] text-slate-500 font-mono">
                        DNI {ath.dni} · {ath.category} · {ath.bloodType}
                      </p>
                    </div>
                    <span
                      className={`text-[11px] font-semibold ${
                        ath.medicalStatus === 'Vigente'
                          ? 'text-emerald-500'
                          : ath.medicalStatus === 'Por Vencer'
                          ? 'text-amber-500'
                          : 'text-rose-500'
                      }`}
                    >
                      {ath.medicalStatus}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={`lg:col-span-7 p-5 ${surface} space-y-4 text-xs`} style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}>
            {activeMedicalAth && (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-200 dark:border-white/10">
                  <div>
                    <h3 className="text-base font-bold flex items-center gap-2">
                      <FileHeart className="w-4 h-4 text-emerald-500" />
                      <span>Legajo Médico — {activeMedicalAth.name}</span>
                    </h3>
                    <p className="text-slate-500 font-mono mt-0.5">
                      DNI {activeMedicalAth.dni} · {activeMedicalAth.discipline} ({activeMedicalAth.category})
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPrintMedicalAth(activeMedicalAth)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Imprimir Apto Médico</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Estado Apto</label>
                    <select
                      value={activeMedicalAth.medicalStatus}
                      onChange={(e) =>
                        onUpdateAthlete(activeMedicalAth.id, {
                          medicalStatus: e.target.value as SaludAthleteProfile['medicalStatus'],
                        })
                      }
                      className={`w-full px-2.5 py-2 rounded-xl border font-semibold ${inputCls}`}
                    >
                      <option value="Vigente">Vigente</option>
                      <option value="Por Vencer">Por Vencer</option>
                      <option value="Vencido">Vencido</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Vencimiento</label>
                    <input
                      type="date"
                      value={activeMedicalAth.medicalValidUntil}
                      onChange={(e) =>
                        onUpdateAthlete(activeMedicalAth.id, { medicalValidUntil: e.target.value })
                      }
                      className={`w-full px-2.5 py-2 rounded-xl border font-mono ${inputCls}`}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Grupo Sanguíneo</label>
                    <input
                      type="text"
                      value={activeMedicalAth.bloodType}
                      onChange={(e) =>
                        onUpdateAthlete(activeMedicalAth.id, { bloodType: e.target.value })
                      }
                      className={`w-full px-2.5 py-2 rounded-xl border font-mono ${inputCls}`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Alergias / Antecedentes</label>
                    <input
                      type="text"
                      value={activeMedicalAth.allergies}
                      onChange={(e) =>
                        onUpdateAthlete(activeMedicalAth.id, { allergies: e.target.value })
                      }
                      className={`w-full px-2.5 py-2 rounded-xl border ${inputCls}`}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Cobertura / Obra Social</label>
                    <input
                      type="text"
                      value={activeMedicalAth.insurance}
                      onChange={(e) =>
                        onUpdateAthlete(activeMedicalAth.id, { insurance: e.target.value })
                      }
                      className={`w-full px-2.5 py-2 rounded-xl border ${inputCls}`}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Contacto de Emergencia</label>
                  <input
                    type="text"
                    value={activeMedicalAth.emergencyContact}
                    onChange={(e) =>
                      onUpdateAthlete(activeMedicalAth.id, { emergencyContact: e.target.value })
                    }
                    className={`w-full px-2.5 py-2 rounded-xl border ${inputCls}`}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="flex items-center gap-2 p-3 rounded-xl border border-slate-200 dark:border-white/10 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeMedicalAth.ecgDone}
                      onChange={() =>
                        onUpdateAthlete(activeMedicalAth.id, { ecgDone: !activeMedicalAth.ecgDone })
                      }
                      className="accent-emerald-500"
                    />
                    <span>ECG + Ergometría aprobados</span>
                  </label>
                  <label className="flex items-center gap-2 p-3 rounded-xl border border-slate-200 dark:border-white/10 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeMedicalAth.vaccinesUpToDate}
                      onChange={() =>
                        onUpdateAthlete(activeMedicalAth.id, {
                          vaccinesUpToDate: !activeMedicalAth.vaccinesUpToDate,
                        })
                      }
                      className="accent-emerald-500"
                    />
                    <span>Calendario de vacunación completo</span>
                  </label>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Observaciones Clínicas</label>
                  <textarea
                    rows={2}
                    value={activeMedicalAth.notes}
                    onChange={(e) => onUpdateAthlete(activeMedicalAth.id, { notes: e.target.value })}
                    className={`w-full p-2.5 rounded-xl border ${inputCls}`}
                  />
                </div>

                {lastSignatureDataUrl && (
                  <div className="pt-2 border-t border-slate-200 dark:border-white/10">
                    <span className="text-[11px] text-emerald-500 block mb-1">
                      Firma digital médica certificada:
                    </span>
                    <img
                      src={lastSignatureDataUrl}
                      alt="Firma digital médica"
                      className="h-14 rounded-lg bg-slate-950 border border-slate-700 p-1"
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {printMedicalAth && (
          <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
            <div className="w-full max-w-xl bg-white text-slate-900 rounded-2xl p-6 sm:p-8 space-y-4 shadow-2xl">
              <div className="flex items-start justify-between border-b border-slate-200 pb-4">
                <div>
                  <p className="text-[11px] font-mono uppercase text-slate-500">
                    {institutionName} · Departamento Médico
                  </p>
                  <h3 className="text-xl font-bold mt-1">Certificado de Apto Físico-Deportivo</h3>
                </div>
                <div className="flex items-center gap-2 print:hidden">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Imprimir</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrintMedicalAth(null)}
                    className="p-1.5 rounded-lg border border-slate-200 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="text-xs space-y-2 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <p><strong>Deportista:</strong> {printMedicalAth.name} (DNI {printMedicalAth.dni})</p>
                <p><strong>Categoría / Disciplina:</strong> {printMedicalAth.category} · {printMedicalAth.discipline}</p>
                <p><strong>Estado Médico:</strong> {printMedicalAth.medicalStatus} (Vigencia hasta {printMedicalAth.medicalValidUntil})</p>
                <p><strong>Grupo Sanguíneo / Alergias:</strong> {printMedicalAth.bloodType} · {printMedicalAth.allergies}</p>
                <p><strong>Estudios:</strong> ECG/Ergometría {printMedicalAth.ecgDone ? 'Aprobado' : 'Pendiente'} · Vacunas {printMedicalAth.vaccinesUpToDate ? 'Al día' : 'Pendiente'}</p>
              </div>
              <p className="text-xs text-slate-600">{printMedicalAth.notes}</p>
              {lastSignatureDataUrl && (
                <img src={lastSignatureDataUrl} alt="Firma médica" className="h-14 border border-slate-200 rounded p-1" />
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (moduleId === 'kinesiologia_rtp') {
    const activeCases = store.injuries.filter((i) => i.status !== 'Alta Deportiva').length;
    const fieldReadapt = store.injuries.filter((i) => i.status === 'Readaptación Campo').length;
    const totalSessions = store.injuries.reduce((s, i) => s + i.sessionsDone, 0);

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <NeonKpiCard
            label="Lesiones en Seguimiento"
            value={activeCases}
            accentColor="#C96846"
            visualKey="lesión médico"
            indexSeed={0}
            helpId="kinesiologia_rtp.kpi_lesiones"
            icon={<AlertTriangle className="w-3.5 h-3.5" />}
          />
          <NeonKpiCard
            label="En Readaptación de Campo"
            value={fieldReadapt}
            accentColor="#3B7DDD"
            visualKey="campo recuperación"
            indexSeed={1}
            helpId="kinesiologia_rtp.kpi_readaptacion"
            icon={<Stethoscope className="w-3.5 h-3.5" />}
          />
          <NeonKpiCard
            label="Sesiones Kinesiológicas"
            value={totalSessions}
            accentColor="#2E8B6D"
            visualKey="kine gym fuerza"
            indexSeed={2}
            helpId="kinesiologia_rtp.kpi_sesiones"
            icon={<ShieldCheck className="w-3.5 h-3.5" />}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className={`lg:col-span-5 p-4 ${surface} space-y-3`} style={{ '--neon-accent': '#C96846' } as React.CSSProperties}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Casos Clínicos & Return to Play</h3>
              <button
                type="button"
                onClick={() => setShowNewInjuryForm((v) => !v)}
                className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nueva Lesión</span>
              </button>
            </div>

            {showNewInjuryForm && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!injTitle.trim()) return;
                  const created: KineInjuryCase = {
                    id: `kin_${Date.now()}`,
                    athleteId: selectedAthlete.id,
                    athleteName: selectedAthlete.name,
                    injuryTitle: injTitle.trim(),
                    bodyZone: injZone,
                    severity: injSeverity,
                    injuryDateISO: todayISO,
                    estimatedReturnISO: injReturnDate,
                    rtpPhase: 1,
                    painVas: 5,
                    sessionsDone: 1,
                    clearanceCriteria: {
                      painFreePalpation: false,
                      fullRom: false,
                      strengthSymmetry90: false,
                      fieldSprintCleared: false,
                    },
                    therapist: injTherapist,
                    treatmentNotes: 'Ingreso a protocolo RTP Fase 1.',
                    status: 'En Rehabilitación',
                  };
                  onAddInjury(created);
                  setSelectedInjuryId(created.id);
                  setInjTitle('');
                  setShowNewInjuryForm(false);
                }}
                className="p-3 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50 dark:bg-[#0B0E14] space-y-2 text-xs"
              >
                <input
                  type="text"
                  required
                  value={injTitle}
                  onChange={(e) => setInjTitle(e.target.value)}
                  placeholder={`Diagnóstico (${selectedAthlete.name}) *`}
                  className={`w-full px-2.5 py-1.5 rounded-lg border ${inputCls}`}
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={injZone}
                    onChange={(e) => setInjZone(e.target.value)}
                    placeholder="Zona anatómica"
                    className={`px-2.5 py-1.5 rounded-lg border ${inputCls}`}
                  />
                  <select
                    value={injSeverity}
                    onChange={(e) => setInjSeverity(e.target.value as KineInjuryCase['severity'])}
                    className={`px-2 py-1.5 rounded-lg border ${inputCls}`}
                  >
                    <option value="Leve (Grado I)">Leve (Grado I)</option>
                    <option value="Moderada (Grado II)">Moderada (Grado II)</option>
                    <option value="Grave (Grado III)">Grave (Grado III)</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={injTherapist}
                    onChange={(e) => setInjTherapist(e.target.value)}
                    placeholder="Kinesiólogo"
                    className={`px-2.5 py-1.5 rounded-lg border ${inputCls}`}
                  />
                  <input
                    type="date"
                    value={injReturnDate}
                    onChange={(e) => setInjReturnDate(e.target.value)}
                    className={`px-2.5 py-1.5 rounded-lg border font-mono ${inputCls}`}
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-semibold cursor-pointer"
                >
                  Abrir Protocolo RTP
                </button>
              </form>
            )}

            <div className="space-y-2">
              {store.injuries.map((inj) => (
                <button
                  key={inj.id}
                  type="button"
                  onClick={() => setSelectedInjuryId(inj.id)}
                  className={`w-full text-left p-3.5 rounded-xl border transition cursor-pointer ${
                    selectedInjury?.id === inj.id
                      ? 'border-emerald-500 bg-emerald-500/10'
                      : 'border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/[0.02]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 text-xs">
                    <div>
                      <p className="font-bold">{inj.athleteName}</p>
                      <p className="text-[11px] text-slate-500">{inj.injuryTitle}</p>
                    </div>
                    <span className="font-mono text-[11px] font-bold text-emerald-500">
                      Fase {inj.rtpPhase}/5
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] font-mono text-slate-500">
                    <span>{inj.status}</span>
                    <span>Alta est: {inj.estimatedReturnISO}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className={`lg:col-span-7 p-5 ${surface} space-y-4 text-xs`} style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}>
            {selectedInjury ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-200 dark:border-white/10">
                  <div>
                    <h3 className="text-base font-bold flex items-center gap-2">
                      <Stethoscope className="w-4 h-4 text-emerald-500" />
                      <span>{selectedInjury.athleteName} — {selectedInjury.injuryTitle}</span>
                    </h3>
                    <p className="text-slate-500 mt-0.5 font-mono">
                      {selectedInjury.bodyZone} · {selectedInjury.severity} · {selectedInjury.therapist}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-500 font-semibold">
                    {selectedInjury.status}
                  </span>
                </div>

                {/* RTP Phase Stepper */}
                <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold">{RTP_PHASE_LABELS[selectedInjury.rtpPhase]}</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={selectedInjury.rtpPhase <= 1}
                        onClick={() => {
                          const next = Math.max(1, selectedInjury.rtpPhase - 1) as 1 | 2 | 3 | 4 | 5;
                          onUpdateInjury(selectedInjury.id, {
                            rtpPhase: next,
                            status: next >= 4 ? 'Readaptación Campo' : 'En Rehabilitación',
                          });
                        }}
                        className="px-2 py-1 rounded border border-slate-200 dark:border-white/10 disabled:opacity-40 cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={selectedInjury.rtpPhase >= 5}
                        onClick={() => {
                          const next = Math.min(5, selectedInjury.rtpPhase + 1) as 1 | 2 | 3 | 4 | 5;
                          onUpdateInjury(selectedInjury.id, {
                            rtpPhase: next,
                            status:
                              next === 5
                                ? 'Alta Deportiva'
                                : next === 4
                                ? 'Readaptación Campo'
                                : 'En Rehabilitación',
                          });
                        }}
                        className="px-2.5 py-1 rounded bg-emerald-500 text-slate-950 font-semibold disabled:opacity-40 cursor-pointer flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Avanzar Fase RTP</span>
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {([1, 2, 3, 4, 5] as const).map((p) => (
                      <div
                        key={p}
                        className={`h-2 rounded-full ${
                          p <= selectedInjury.rtpPhase
                            ? 'bg-emerald-500'
                            : 'bg-slate-200 dark:bg-white/10'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Pain VAS & Sessions */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 space-y-1.5">
                    <div className="flex justify-between">
                      <span className="font-semibold">Escala Dolor EVA (0–10)</span>
                      <span className="font-mono font-bold text-amber-500">{selectedInjury.painVas}/10</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={10}
                      value={selectedInjury.painVas}
                      onChange={(e) =>
                        onUpdateInjury(selectedInjury.id, { painVas: Number(e.target.value) })
                      }
                      className="w-full accent-emerald-500"
                    />
                  </div>
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 flex items-center justify-between">
                    <div>
                      <span className="text-slate-500 block">Sesiones Completadas</span>
                      <strong className="text-xl font-mono tabular-nums">{selectedInjury.sessionsDone}</strong>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateInjury(selectedInjury.id, {
                          sessionsDone: selectedInjury.sessionsDone + 1,
                        })
                      }
                      className="px-3 py-2 rounded-xl bg-emerald-500/15 text-emerald-500 font-semibold cursor-pointer"
                    >
                      +1 Sesión
                    </button>
                  </div>
                </div>

                {/* Clearance Criteria */}
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 space-y-2">
                  <span className="font-bold block">Criterios Objetivos de Alta Deportiva</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {[
                      { k: 'painFreePalpation' as const, label: 'Sin dolor a la palpación / carga' },
                      { k: 'fullRom' as const, label: 'Rango articular (ROM) completo' },
                      { k: 'strengthSymmetry90' as const, label: 'Simetría bilateral de fuerza >= 90%' },
                      { k: 'fieldSprintCleared' as const, label: 'Sprint y cambios de dirección al 100%' },
                    ].map((c) => (
                      <label
                        key={c.k}
                        className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 dark:border-white/10 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedInjury.clearanceCriteria[c.k]}
                          onChange={() =>
                            onUpdateInjury(selectedInjury.id, {
                              clearanceCriteria: {
                                ...selectedInjury.clearanceCriteria,
                                [c.k]: !selectedInjury.clearanceCriteria[c.k],
                              },
                            })
                          }
                          className="accent-emerald-500"
                        />
                        <span>{c.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {canViewClinicalDetails ? (
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">
                      Evolución Kinesiológica (Acceso Salud Autorizado)
                    </label>
                    <textarea
                      rows={2}
                      value={selectedInjury.treatmentNotes}
                      onChange={(e) =>
                        onUpdateInjury(selectedInjury.id, { treatmentNotes: e.target.value })
                      }
                      className={`w-full p-2.5 rounded-xl border ${inputCls}`}
                    />
                  </div>
                ) : (
                  <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-[11px] text-amber-400">
                    Confidencialidad Clínica: la evolución kinésica detallada está reservada al equipo de salud habilitado. Consultá las restricciones funcionales operativas en el panel inferior.
                  </div>
                )}
              </>
            ) : (
              <p className="text-slate-500">Sin lesiones registradas.</p>
            )}
          </div>
        </div>
      </div>
    );
  }

  // antidopaje
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* WADA Checker */}
        <div className={`lg:col-span-7 p-5 ${surface} space-y-3 text-xs`} style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span>Buscador Preventivo WADA / Clean Sport</span>
              </h3>
              <p className="text-slate-500 mt-0.5">
                Consulta rápida de principios activos, suplementos y requisitos de Autorización de Uso Terapéutico (AUT).
              </p>
            </div>
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={wadaQuery}
              onChange={(e) => setWadaQuery(e.target.value)}
              placeholder="Buscar medicamento, principio activo o suplemento (ej. salbutamol, ibuprofeno, creatina)..."
              className={`w-full pl-8 pr-3 py-2 rounded-xl border ${inputCls}`}
            />
          </div>
          <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
            {filteredWada.map((item) => (
              <div
                key={item.name}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 space-y-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold">{item.name}</span>
                  <span
                    className={`font-semibold text-[11px] ${
                      item.status === 'Permitido'
                        ? 'text-emerald-500'
                        : item.status === 'Umbral / Requiere AUT'
                        ? 'text-amber-500'
                        : 'text-rose-500'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  {item.category} · {item.guidance}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* AUT Registry */}
        <div className={`lg:col-span-5 p-5 ${surface} space-y-3 text-xs`} style={{ '--neon-accent': '#C96846' } as React.CSSProperties}>
          <h3 className="text-sm font-bold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            <span>Registro de Autorizaciones Terapéuticas (AUT)</span>
          </h3>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!tueMed.trim()) return;
              onAddTue({
                id: `tue_${Date.now()}`,
                athleteId: selectedAthlete.id,
                athleteName: selectedAthlete.name,
                substanceOrMed: tueMed.trim(),
                medicalCondition: tueCond.trim() || 'Indicación médica documentada',
                tueCode: tueCode.trim() || `AUT-${Date.now().toString().slice(-4)}`,
                validUntilISO: tueValidUntil,
                status: 'Aprobada (AUT Vigente)',
                notes: 'Cargado por cuerpo médico institucional.',
              });
              setTueMed('');
              setTueCond('');
            }}
            className="p-3.5 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50 dark:bg-[#0B0E14] space-y-2"
          >
            <p className="font-semibold text-slate-500">Nueva AUT para {selectedAthlete.name}</p>
            <input
              type="text"
              required
              value={tueMed}
              onChange={(e) => setTueMed(e.target.value)}
              placeholder="Medicación / Principio activo *"
              className={`w-full px-2.5 py-2 rounded-lg border ${inputCls}`}
            />
            <input
              type="text"
              value={tueCond}
              onChange={(e) => setTueCond(e.target.value)}
              placeholder="Diagnóstico / Justificación médica"
              className={`w-full px-2.5 py-2 rounded-lg border ${inputCls}`}
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={tueCode}
                onChange={(e) => setTueCode(e.target.value)}
                placeholder="Código AUT"
                className={`px-2.5 py-2 rounded-lg border font-mono ${inputCls}`}
              />
              <input
                type="date"
                value={tueValidUntil}
                onChange={(e) => setTueValidUntil(e.target.value)}
                className={`px-2.5 py-2 rounded-lg border font-mono ${inputCls}`}
              />
            </div>
            <button
              type="submit"
              className="w-full py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold cursor-pointer"
            >
              Registrar AUT
            </button>
          </form>

          <div className="space-y-2">
            {store.tueRecords.map((tue) => (
              <div
                key={tue.id}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-emerald-500">{tue.tueCode}</span>
                  <select
                    value={tue.status}
                    onChange={(e) =>
                      onUpdateTueStatus(tue.id, e.target.value as AntidopingTueRecord['status'])
                    }
                    className={`px-2 py-1 rounded border text-[11px] font-semibold ${inputCls}`}
                  >
                    <option value="Aprobada (AUT Vigente)">Aprobada (AUT Vigente)</option>
                    <option value="En Revisión">En Revisión</option>
                    <option value="Vencida">Vencida</option>
                  </select>
                </div>
                <p className="font-bold">
                  {tue.athleteName} — {tue.substanceOrMed}
                </p>
                <p className="text-[11px] text-slate-500">
                  {tue.medicalCondition} · Vigencia: {tue.validUntilISO}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
