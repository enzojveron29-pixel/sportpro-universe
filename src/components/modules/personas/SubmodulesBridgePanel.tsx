import React, { useState } from 'react';
import {
  ArrowRight,
  Binoculars,
  Briefcase,
  FileSignature,
  Lock,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import {
  CentralPersonRecord,
  isLeadershipRole,
  isStaffRosterRole,
} from '../../../lib/personasFirestore';
import { buildSeedHRStore, HRStoreState } from '../../../lib/hrUtils';
import { buildSeedScoutingStore, ScoutingStoreState } from '../../../lib/scoutingUtils';
import { buildSeedContractsStore, ContractsStoreState } from '../../../lib/contractsUtils';
import { buildSeedClearancesStore, ClearancesStoreState } from '../../../lib/clearancesUtils';
import { Stage11CapabilityWorkbench } from '../shared/Stage11CapabilityWorkbench';
import { Stage12CapabilityWorkbench } from '../shared/Stage12CapabilityWorkbench';

type BridgeSubTab = 'hr' | 'scouting' | 'contratos' | 'habilitaciones';

interface SubmodulesBridgePanelProps {
  persons: CentralPersonRecord[];
  onPromoteProspectToPadron: (prospect: {
    id: string;
    fullName: string;
    primaryPosition: string;
    targetCategory: string;
    discipline: string;
    contactPhone: string;
  }) => Promise<void>;
  onToast: (msg: string) => void;
}

function safeReadStore<T>(key: string, fallback: () => T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    // fallback
  }
  return fallback();
}

export const SubmodulesBridgePanel: React.FC<SubmodulesBridgePanelProps> = ({
  persons,
  onPromoteProspectToPadron,
  onToast,
}) => {
  const { activeInstitution, effectiveRole, theme, navigateTo } = useSportPro();
  const isDark = theme === 'dark';
  const [subTab, setSubTab] = useState<BridgeSubTab>('habilitaciones');

  const isLeadership = isLeadershipRole(effectiveRole);
  const isStaff = isStaffRosterRole(effectiveRole);

  const hrStore = safeReadStore<HRStoreState>(
    `sportpro_hr_v2_${activeInstitution.id}`,
    () => buildSeedHRStore(activeInstitution.id)
  );
  const scoutingStore = safeReadStore<ScoutingStoreState>(
    `sportpro_scouting_v2_${activeInstitution.id}`,
    () => buildSeedScoutingStore(activeInstitution.id)
  );
  const contractsStore = safeReadStore<ContractsStoreState>(
    `sportpro_contracts_v2_${activeInstitution.id}`,
    () => buildSeedContractsStore(activeInstitution.id)
  );
  const clearancesStore = safeReadStore<ClearancesStoreState>(
    `sportpro_clearances_v2_${activeInstitution.id}`,
    () => buildSeedClearancesStore(activeInstitution.id)
  );

  const findLinkedPerson = (name: string) => {
    const q = name.trim().toLowerCase();
    return persons.find(
      (p) =>
        p.fullName.toLowerCase() === q ||
        p.fullName.toLowerCase().includes(q) ||
        q.includes(p.fullName.toLowerCase())
    );
  };

  const openModule = (modId: string) => navigateTo(modId);

  return (
    <div
      className={`p-5 rounded-2xl border space-y-4 ${
        isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-200 shadow-sm'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-display font-bold">
            Submódulos Especializados Conectados al Padrón Central
          </h3>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Todos los registros vinculan su trazabilidad por <span className="font-mono">personId</span> e{' '}
            <span className="font-mono">institutionId</span> respetando permisos RBAC.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'habilitaciones', label: 'Habilitaciones & Pases', icon: ShieldCheck, mod: 'habilitaciones_pases' },
            { id: 'scouting', label: 'Scouting', icon: Binoculars, mod: 'scouting' },
            { id: 'contratos', label: 'Contratos & Fichajes', icon: FileSignature, mod: 'contratos_fichajes' },
            { id: 'hr', label: 'RRHH', icon: Briefcase, mod: 'recursos_humanos' },
          ].map((item) => {
            const Icon = item.icon;
            const active = subTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSubTab(item.id as BridgeSubTab)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border cursor-pointer transition-colors ${
                  active
                    ? 'bg-rose-500 text-white border-rose-500'
                    : isDark
                    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-300 hover:border-white/[0.2]'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Habilitaciones */}
      {subTab === 'habilitaciones' && (
        <div className="space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">
              {clearancesStore.clearances.length} habilitaciones · {clearancesStore.passes.length} pases interclubes
            </span>
            <button
              type="button"
              onClick={() => openModule('habilitaciones_pases')}
              className="px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-400 font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <span>Abrir Módulo Habilitaciones</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {clearancesStore.clearances.slice(0, 6).map((c) => {
              const linked = findLinkedPerson(c.personName);
              return (
                <div
                  key={c.id}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                    isDark ? 'bg-[#0B0E14] border-white/[0.06]' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{c.personName}</p>
                    <p className="text-[11px] text-slate-400 truncate">
                      {c.category} · {c.discipline} · Carnet {c.licenseNumber}
                      {linked ? ` · Padrón ${linked.legajoCode}` : ''}
                    </p>
                  </div>
                  <span
                    className={`font-mono text-[11px] font-semibold shrink-0 ${
                      c.status === 'Habilitado' ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  >
                    {c.status}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Scouting */}
      {subTab === 'scouting' && (
        <div className="space-y-3 text-xs">
          {!isStaff ? (
            <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-300 flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0" />
              <span>Scouting y visoría de prospectos es accesible solo para Cuerpo Técnico y Dirección.</span>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">
                  {scoutingStore.prospects.length} prospectos · {scoutingStore.tryouts.length} pruebas
                </span>
                <button
                  type="button"
                  onClick={() => openModule('scouting')}
                  className="px-3 py-1.5 rounded-lg bg-sky-500/15 text-sky-400 font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Abrir Módulo Scouting</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {scoutingStore.prospects.slice(0, 6).map((p) => {
                  const alreadyInPadron = Boolean(findLinkedPerson(p.fullName));
                  return (
                    <div
                      key={p.id}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                        isDark ? 'bg-[#0B0E14] border-white/[0.06]' : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{p.fullName}</p>
                        <p className="text-[11px] text-slate-400 truncate">
                          {p.primaryPosition} · {p.targetCategory} · {p.stage}
                        </p>
                      </div>
                      {alreadyInPadron ? (
                        <span className="font-mono text-[11px] text-emerald-400 shrink-0">
                          En Padrón
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={async () => {
                            await onPromoteProspectToPadron({
                              id: p.id,
                              fullName: p.fullName,
                              primaryPosition: p.primaryPosition,
                              targetCategory: p.targetCategory,
                              discipline: p.discipline,
                              contactPhone: p.tutorContact,
                            });
                            onToast(`${p.fullName} promovido al Padrón Central sin duplicados.`);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-rose-500 hover:bg-rose-600 text-white font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
                        >
                          <UserPlus className="w-3 h-3" />
                          <span>Incorporar</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* Contratos & Fichajes (Leadership Only) */}
      {subTab === 'contratos' && (
        <div className="space-y-3 text-xs">
          {!isLeadership ? (
            <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-300 flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0" />
              <span>
                Contratos, salarios y cláusulas de fichaje están restringidos por RBAC a Presidencia y Administración.
              </span>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">
                  {contractsStore.contracts.length} contratos activos · {contractsStore.transfers.length} operaciones
                </span>
                <button
                  type="button"
                  onClick={() => openModule('contratos_fichajes')}
                  className="px-3 py-1.5 rounded-lg bg-rose-500/15 text-rose-400 font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Abrir Contratos & Fichajes</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {contractsStore.contracts.slice(0, 6).map((c) => (
                  <div
                    key={c.id}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                      isDark ? 'bg-[#0B0E14] border-white/[0.06]' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{c.personName}</p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {c.contractType} · {c.discipline} · Vence {c.endDateISO}
                      </p>
                    </div>
                    <span className="font-mono text-[11px] font-semibold text-emerald-400 shrink-0">
                      {c.status}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* RRHH (Leadership Only) */}
      {subTab === 'hr' && (
        <div className="space-y-3 text-xs">
          {!isLeadership ? (
            <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-300 flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0" />
              <span>
                Legajos de RRHH, honorarios y liquidaciones están restringidos por RBAC a Dirección y Administración.
              </span>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">
                  {hrStore.staff.length} legajos de personal · {hrStore.payrolls.length} liquidaciones
                </span>
                <button
                  type="button"
                  onClick={() => openModule('recursos_humanos')}
                  className="px-3 py-1.5 rounded-lg bg-amber-500/15 text-amber-400 font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Abrir Módulo RRHH</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {hrStore.staff.slice(0, 6).map((s) => (
                  <div
                    key={s.id}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                      isDark ? 'bg-[#0B0E14] border-white/[0.06]' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{s.fullName}</p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {s.roleTitle} · {s.department} · {s.contractType}
                      </p>
                    </div>
                    <span className="font-mono text-[11px] font-semibold text-sky-400 shrink-0">
                      {s.status}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      <Stage11CapabilityWorkbench
        defaultCategoryIds={['11.4', '11.9']}
        showAuditMatrix={false}
        compactMode={true}
        title="Acompañamiento al Estudiante, Tutorías e Inclusión Educativa DUA"
        subtitle="Planes individuales no clínicos, revinculación, orientación vocacional, ajustes razonables y PPI reservados con consentimiento legal."
      />
      <Stage12CapabilityWorkbench
        defaultCategoryIds={['12.6']}
        showAuditMatrix={false}
        compactMode={true}
        title="Tutoría, Acompañamiento del Cursante y Alertas Tempranas de Deserción"
        subtitle="Tutorías iniciales, seguimiento de entregas, prevención de deserción, derivación reservada y orientación profesional."
      />
    </div>
  );
};
