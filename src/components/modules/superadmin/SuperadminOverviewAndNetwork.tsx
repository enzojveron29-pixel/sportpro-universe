import React, { useMemo, useState } from 'react';
import { BulkImportButton } from '../../bulkImport/BulkImportButton';
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Globe,
  History,
  Layers,
  Plus,
  Search,
  Shield,
  Sliders,
  UserCheck,
  UserPlus,
  Users,
  XCircle,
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
import { ROLE_GROUPS, SYSTEM_MODULES, UNIVERSAL_GESTIONES } from '../../../data/catalog';
import {
  ATHLONIX_SECTORS,
  AthlonixSectorId,
  inferOrgProfileFromInstitution,
} from '../../../data/athlonixOrgCatalog';
import { getAx02RoleProfile } from '../../../data/athlonixRoleCatalog';
import { evaluateAx02RoleAssignmentPure } from '../../../lib/athlonixValidation';
import { useSportPro } from '../../../context/SportProContext';
import { Institution, InstitutionBranch, SportProRole } from '../../../types/sportpro';
import { MediaAttachment, saveEntityMedia } from '../../../lib/mediaUtils';
import { MediaAttachmentGallery, MediaAttachmentUploader } from '../../MediaAttachmentUploader';
import {
  fetchInstitutionMembers,
  type InstitutionMemberItem,
  type InstitutionProfessorOption,
} from '../../../lib/registrationClient';
import { NeonKpiCard } from '../shared/NeonArenaCard';
import { BulkOnboardingPanel } from './BulkOnboardingPanel';
import { PlatformUserRow, SectorTemplate } from './types';

interface OverviewAndNetworkProps {
  section: string;
  platformUsers: PlatformUserRow[];
  setPlatformUsers: React.Dispatch<React.SetStateAction<PlatformUserRow[]>>;
  sectorTemplates: SectorTemplate[];
  setSectorTemplates: React.Dispatch<React.SetStateAction<SectorTemplate[]>>;
  onNavigateSection: (secId: string) => void;
}

export const SuperadminOverviewAndNetwork: React.FC<OverviewAndNetworkProps> = ({
  section,
  platformUsers,
  setPlatformUsers,
  sectorTemplates: _sectorTemplates,
  setSectorTemplates: _setSectorTemplates,
  onNavigateSection,
}) => {
  const {
    institutions,
    activeInstitution,
    platformOrgProfiles,
    platformRoleProfiles,
    updatePlatformOrgProfile,
    addBranchToInstitution,
    linkMembershipToInstitution,
    switchInstitution,
    addInstitution,
    updateInstitutionById,
    auditLogs,
    disabledModuleIds,
    setSimulatedRole,
    requestDoubleConfirm,
    logAudit,
    navigateTo,
    theme,
  } = useSportPro();

  const isDark = theme === 'dark';

  // Institutions state
  const [showNewInstForm, setShowNewInstForm] = useState(false);
  const [instSearch, setInstSearch] = useState('');
  const [instStatusFilter, setInstStatusFilter] = useState<string>('all');
  const [newInstName, setNewInstName] = useState('');
  const [newInstSectorId, setNewInstSectorId] = useState<AthlonixSectorId>('1.1');
  const [newInstOrgProfileId, setNewInstOrgProfileId] = useState('AX-01-001');
  const [newInstBranchName, setNewInstBranchName] = useState('Sede Central');
  const [newInstPlan, setNewInstPlan] = useState<Institution['plan']>('Pro Club');
  const [newInstMedia, setNewInstMedia] = useState<MediaAttachment[]>([]);
  const [branchInputs, setBranchInputs] = useState<Record<string, string>>({});
  const [expandedRosterInstId, setExpandedRosterInstId] = useState<string | null>(null);
  const [rosterLoadingId, setRosterLoadingId] = useState<string | null>(null);
  const [instRosters, setInstRosters] = useState<
    Record<string, { members: InstitutionMemberItem[]; professors: InstitutionProfessorOption[] }>
  >({});

  const toggleInstitutionRoster = async (instId: string) => {
    if (expandedRosterInstId === instId) {
      setExpandedRosterInstId(null);
      return;
    }
    setExpandedRosterInstId(instId);
    setRosterLoadingId(instId);
    try {
      const data = await fetchInstitutionMembers(instId);
      setInstRosters((prev) => ({ ...prev, [instId]: data }));
    } finally {
      setRosterLoadingId(null);
    }
  };

  // Org Profile explorer filters & inline edit state
  const [catalogSectorFilter, setCatalogSectorFilter] = useState<'all' | AthlonixSectorId>('all');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null);
  const [editProfileTitle, setEditProfileTitle] = useState('');
  const [editProfileNotes, setEditProfileNotes] = useState('');

  // Platform users & multi-membership state
  const [userFilter, setUserFilter] = useState('');
  const [userStatusFilter, setUserStatusFilter] = useState<'all' | 'Activo' | 'Suspendido'>('all');
  const [showNewUserForm, setShowNewUserForm] = useState(false);
  const [showBulkPanel, setShowBulkPanel] = useState(true);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState<SportProRole>('Administrador');
  const [newUserInstId, setNewUserInstId] = useState(activeInstitution.id);
  const [linkUserUid, setLinkUserUid] = useState(platformUsers[0]?.uid || '');
  const [linkInstId, setLinkInstId] = useState(activeInstitution.id);
  const [linkRole, setLinkRole] = useState<SportProRole>('Fisioterapeuta');
  const [linkAx02RoleCode, setLinkAx02RoleCode] = useState('AX-02-041');
  const [linkLicense, setLinkLicense] = useState('');
  const [linkExpiresAtISO, setLinkExpiresAtISO] = useState('');
  const [linkSedeName, setLinkSedeName] = useState('Sede Principal');
  const [linkError, setLinkError] = useState<string | null>(null);

  const networkMetrics = useMemo(
    () =>
      institutions.map((i, idx) => ({
        name: i.crestInitials,
        fullName: i.name,
        socios: 240 + idx * 145,
        ingresosK: 420 + idx * 210,
      })),
    [institutions]
  );

  const selectedOrgProfileForNewInst = useMemo(
    () => platformOrgProfiles.find((p) => p.id === newInstOrgProfileId) || platformOrgProfiles[0],
    [platformOrgProfiles, newInstOrgProfileId]
  );

  const filteredCatalogProfiles = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return platformOrgProfiles.filter((p) => {
      if (catalogSectorFilter !== 'all' && p.sectorId !== catalogSectorFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.sectorName.toLowerCase().includes(q)
      );
    });
  }, [platformOrgProfiles, catalogSectorFilter, catalogSearch]);

  const filteredInstitutions = useMemo(() => {
    const q = instSearch.trim().toLowerCase();
    return institutions.filter((inst) => {
      if (instStatusFilter !== 'all' && inst.feeStatus !== instStatusFilter) return false;
      if (!q) return true;
      return (
        inst.name.toLowerCase().includes(q) ||
        inst.code.toLowerCase().includes(q) ||
        inst.rubro.toLowerCase().includes(q) ||
        (inst.orgProfileId || '').toLowerCase().includes(q)
      );
    });
  }, [institutions, instSearch, instStatusFilter]);

  const filteredUsers = useMemo(() => {
    const q = userFilter.trim().toLowerCase();
    return platformUsers.filter((u) => {
      if (userStatusFilter !== 'all' && u.status !== userStatusFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.officialId.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q) ||
        (u.disciplines || []).join(' ').toLowerCase().includes(q) ||
        (u.assignedProfessorName || '').toLowerCase().includes(q)
      );
    });
  }, [platformUsers, userFilter, userStatusFilter]);

  const handleCreateInstitution = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newInstName.trim()) return;
    const profile = selectedOrgProfileForNewInst;
    const instId = `inst_${Date.now()}`;
    const code = `${newInstName.trim().slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`;
    const initialBranch: InstitutionBranch = {
      id: `${instId}_br_1`,
      name: newInstBranchName.trim() || `${profile.branchTerm} Principal`,
      code: `${code.slice(0, 3)}-01`,
      isPrimary: true,
      active: true,
    };
    const inst: Institution = {
      id: instId,
      name: newInstName.trim(),
      code,
      rubro: `${profile.sectorName} — ${profile.title}`,
      orgProfileId: profile.id,
      sectorCode: profile.sectorId,
      orgProfileTitle: profile.title,
      branches: [initialBranch],
      enabledServices: profile.defaultDisciplinesOrServices,
      minorGuardianRequired: profile.minorProtectionDefault !== 'optional',
      clinicalPrivacyEnabled: profile.clinicalScope !== 'none',
      primaryColor: '#C83246',
      secondaryColor: '#3B7DDD',
      crestInitials: newInstName.trim().slice(0, 3).toUpperCase(),
      plan: newInstPlan,
      feeStatus: 'Vigente',
      currency: 'ARS$',
      ownerId: 'usr_super',
    };
    if (newInstMedia.length > 0) {
      saveEntityMedia(inst.id, newInstMedia);
    }
    addInstitution(inst);
    logAudit(
      'Alta de Institución',
      'superadmin',
      `Institución ${inst.name} (${inst.code}) creada bajo perfil ${profile.title}.`
    );
    setNewInstName('');
    setNewInstMedia([]);
    setShowNewInstForm(false);
  };

  const handleAddBranchQuick = async (instId: string) => {
    const label = (branchInputs[instId] || '').trim();
    if (!label) return;
    await addBranchToInstitution(instId, {
      id: `${instId}_br_${Date.now()}`,
      name: label,
      code: `BR-${Math.floor(10 + Math.random() * 89)}`,
      isPrimary: false,
      active: true,
    });
    setBranchInputs((prev) => ({ ...prev, [instId]: '' }));
    logAudit('Alta de Sede/Sucursal', 'superadmin', `Sede "${label}" agregada a ${instId}.`);
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim() || !newUserEmail.trim()) return;
    const nextNum = 1050 + platformUsers.length * 7;
    const targetInstId = newUserInstId || activeInstitution.id;
    const created: PlatformUserRow = {
      uid: `usr_${Date.now()}`,
      officialId: `USR-${nextNum}`,
      name: newUserName.trim(),
      email: newUserEmail.trim().toLowerCase(),
      role: newUserRole,
      instId: targetInstId,
      memberships: [{ institutionId: targetInstId, role: newUserRole }],
      status: 'Activo',
    };
    setPlatformUsers((prev) => [created, ...prev]);
    void linkMembershipToInstitution({
      institutionId: targetInstId,
      userId: created.uid,
      role: newUserRole,
      status: 'active',
    });
    logAudit('Alta de Cuenta Plataforma', 'superadmin', `${created.name} (${created.role}) registrado.`);
    setNewUserName('');
    setNewUserEmail('');
    setShowNewUserForm(false);
  };

  const handleAssignMultiMembership = async (e: React.FormEvent) => {
    e.preventDefault();
    setLinkError(null);
    const targetUser = platformUsers.find((u) => u.uid === linkUserUid);
    const targetInst = institutions.find((i) => i.id === linkInstId);
    if (!targetUser || !targetInst) return;
    const targetProfile =
      platformOrgProfiles.find((p) => p.id === targetInst.orgProfileId) ||
      inferOrgProfileFromInstitution(targetInst);
    const check = evaluateAx02RoleAssignmentPure({
      ax02RoleCode: linkAx02RoleCode,
      baseRole: linkRole,
      orgProfile: targetProfile,
      professionalLicense: linkLicense.trim() || undefined,
      expiresAtISO: linkExpiresAtISO.trim() || undefined,
    });
    if (!check.valid) {
      setLinkError(check.errors[0] || 'Revisá los requisitos del rol institucional.');
      return;
    }
    const ax02Prof = getAx02RoleProfile(linkAx02RoleCode);
    await linkMembershipToInstitution(
      {
        institutionId: targetInst.id,
        userId: targetUser.uid,
        role: linkRole,
        roleLabel: ax02Prof?.title,
        ax02RoleCode: linkAx02RoleCode || undefined,
        ax02RoleTitle: ax02Prof?.title,
        scopeLevel: ax02Prof?.scopeLevel,
        professionalLicense: linkLicense.trim() || undefined,
        expiresAtISO: linkExpiresAtISO.trim() || undefined,
        orgProfileId: targetProfile.id,
        sedeName: linkSedeName.trim() || undefined,
        status: 'active',
      },
      targetInst
    );
    setPlatformUsers((prev) =>
      prev.map((u) => {
        if (u.uid !== targetUser.uid) return u;
        const current = u.memberships || [{ institutionId: u.instId, role: u.role }];
        const nextList = [
          ...current.filter((m) => m.institutionId !== targetInst.id),
          {
            institutionId: targetInst.id,
            role: linkRole,
            ax02RoleCode: linkAx02RoleCode || undefined,
            professionalLicense: linkLicense.trim() || undefined,
            expiresAtISO: linkExpiresAtISO.trim() || undefined,
            sedeName: linkSedeName.trim() || undefined,
          },
        ];
        return { ...u, memberships: nextList };
      })
    );
    logAudit(
      'Membresía Multi-Institución Asignada',
      'superadmin_users',
      `${targetUser.name} vinculado a ${targetInst.name} con rol ${ax02Prof?.title || linkRole}`
    );
  };

  const surfacePanel = isDark
    ? 'bg-[#0E131D] border border-white/[0.08] text-slate-100'
    : 'bg-white border border-slate-200/90 text-slate-900 shadow-xs';

  const inputClass = isDark
    ? 'px-3 py-2 rounded-lg bg-[#090C12] border border-white/[0.1] text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-rose-500'
    : 'px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-rose-500';

  if (section === 'global_dash') {
    const suspendedInsts = institutions.filter((i) => i.feeStatus === 'Suspendida').length;
    const activeModulesCount = SYSTEM_MODULES.length - disabledModuleIds.length;

    return (
      <div className="space-y-6">
        {/* Top 4 KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <NeonKpiCard
            label="Instituciones Activas"
            value={institutions.length}
            subtitle={`${institutions.length - suspendedInsts} operativas · ${suspendedInsts} suspendidas`}
            subtitleAccent
            accentColor="#C83246"
            visualKey="campus sede"
            indexSeed={0}
            helpId="superadmin.kpi_instituciones"
            icon={<Building2 className="w-3.5 h-3.5" />}
            onClick={() => navigateTo('superadmin_insts')}
          />
          <NeonKpiCard
            label="Cuentas Plataforma"
            value={platformUsers.length}
            subtitle={`${platformUsers.filter((u) => u.status === 'Activo').length} activas en directorio`}
            subtitleAccent
            accentColor="#3B7DDD"
            visualKey="matchday celebración"
            indexSeed={1}
            helpId="superadmin.kpi_cuentas"
            icon={<Users className="w-3.5 h-3.5" />}
            onClick={() => navigateTo('superadmin_users')}
          />
          <NeonKpiCard
            label="Módulos Habilitados"
            value={`${activeModulesCount}/${SYSTEM_MODULES.length}`}
            subtitle={`${disabledModuleIds.length} desactivados globalmente`}
            subtitleAccent
            accentColor="#2E8B6D"
            visualKey="trofeo copa"
            indexSeed={2}
            helpId="superadmin.kpi_modulos"
            icon={<Globe className="w-3.5 h-3.5" />}
            onClick={() => navigateTo('superadmin_sys_mods')}
          />
          <NeonKpiCard
            label="Tipos de Institución Activos"
            value={`${platformOrgProfiles.filter((p) => p.active).length}/${platformOrgProfiles.length}`}
            subtitle={`${ATHLONIX_SECTORS.length} sectores · ${UNIVERSAL_GESTIONES.length} gestiones`}
            subtitleAccent
            accentColor="#735EC2"
            visualKey="táctica pizarra"
            indexSeed={3}
            helpId="superadmin.kpi_tipos"
            icon={<Sliders className="w-3.5 h-3.5" />}
            onClick={() => onNavigateSection('inst_types')}
          />
        </div>

        {/* 2-Column Executive Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Multi-site Capacity & Revenue Chart */}
          <div className={`lg:col-span-7 rounded-2xl p-5 flex flex-col justify-between ${surfacePanel}`}>
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/70 dark:border-white/[0.07]">
              <div>
                <h3 className="font-display text-sm font-bold">Desempeño por Sede Registrada</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Comparativa de socios activos e ingresos proyectados (miles ARS$)
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateSection('reports')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-rose-500 hover:text-rose-400 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Ver analítica</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="h-56 pt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={networkMetrics} barGap={6}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#64748b" opacity={0.18} vertical={false} />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#0B0E14' : '#ffffff',
                      borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0',
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: isDark ? '#f1f5f9' : '#0f172a',
                    }}
                  />
                  <Bar dataKey="socios" fill="#C83246" radius={[5, 5, 0, 0]} name="Socios Activos" />
                  <Bar dataKey="ingresosK" fill="#3B7DDD" radius={[5, 5, 0, 0]} name="Ingresos (k ARS$)" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Quick Seat Switcher Strip */}
            <div className="pt-4 mt-2 border-t border-slate-200/70 dark:border-white/[0.07] space-y-2">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Cambio rápido de sede activa
              </p>
              <div className="divide-y divide-slate-100 dark:divide-white/[0.05]">
                {institutions.slice(0, 4).map((inst) => {
                  const isActive = inst.id === activeInstitution.id;
                  return (
                    <div
                      key={inst.id}
                      className="py-2 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0 flex items-center gap-2.5">
                        <span
                          className="w-7 h-7 rounded-lg flex items-center justify-center font-mono text-[10px] font-bold text-white shrink-0"
                          style={{ backgroundColor: inst.primaryColor }}
                        >
                          {inst.crestInitials}
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold truncate">{inst.name}</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {inst.code} · {inst.plan} · {inst.feeStatus}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => switchInstitution(inst.id)}
                        disabled={isActive}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                          isActive
                            ? 'bg-emerald-500/15 text-emerald-500 cursor-default'
                            : 'bg-slate-100 dark:bg-white/[0.06] hover:bg-rose-600 hover:text-white cursor-pointer'
                        }`}
                      >
                        {isActive ? 'Sede Activa' : 'Activar'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Recent Governance Activity + Shortcuts */}
          <div className={`lg:col-span-5 rounded-2xl p-5 flex flex-col justify-between ${surfacePanel}`}>
            <div>
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-200/70 dark:border-white/[0.07]">
                <div>
                  <h3 className="font-display text-sm font-bold">Actividad de Gobernanza</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Últimos eventos registrados en la red
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateSection('audit')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-rose-500 hover:text-rose-400 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <History className="w-3.5 h-3.5" />
                  <span>Historial</span>
                </button>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-white/[0.05] mt-2">
                {auditLogs.slice(0, 5).map((log) => (
                  <div key={log.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{log.action}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                        {log.actorName} · {log.details}
                      </p>
                    </div>
                    <span className="font-mono text-[11px] tabular-nums text-slate-400 shrink-0">
                      {log.createdAt.slice(11, 16) || log.createdAt.slice(0, 10)}
                    </span>
                  </div>
                ))}
                {auditLogs.length === 0 && (
                  <p className="py-8 text-center text-xs text-slate-500">
                    Sin registros recientes en auditoría.
                  </p>
                )}
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-slate-200/70 dark:border-white/[0.07] space-y-2.5">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Accesos directos de administración
              </p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'insts', label: 'Alta de Sede', icon: <Building2 className="w-3.5 h-3.5 text-rose-500" /> },
                  { id: 'rbac', label: 'Matriz RBAC', icon: <Shield className="w-3.5 h-3.5 text-sky-400" /> },
                  { id: 'plans', label: 'Planes ARS$', icon: <Layers className="w-3.5 h-3.5 text-amber-400" /> },
                  { id: 'params', label: 'Parámetros', icon: <Sliders className="w-3.5 h-3.5 text-emerald-400" /> },
                ].map((shortcut) => (
                  <button
                    key={shortcut.id}
                    type="button"
                    onClick={() => onNavigateSection(shortcut.id)}
                    className={`px-3 py-2.5 rounded-xl border text-xs font-medium flex items-center gap-2 cursor-pointer transition-colors ${
                      isDark
                        ? 'bg-[#090C12] border-white/[0.07] hover:border-rose-500/45 text-slate-200'
                        : 'bg-slate-50 border-slate-200 hover:border-rose-300 text-slate-800'
                    }`}
                  >
                    {shortcut.icon}
                    <span className="truncate">{shortcut.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (section === 'insts') {
    return (
      <div className={`rounded-2xl p-5 space-y-5 ${surfacePanel}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/70 dark:border-white/[0.07]">
          <div>
            <h3 className="font-display text-base font-bold">Instituciones Registradas</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {institutions.length} sedes en red · Gestiona planes, estado operativo y activación de contexto
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={instSearch}
                onChange={(e) => setInstSearch(e.target.value)}
                placeholder="Buscar sede o código..."
                className={`${inputClass} pl-8 w-52`}
              />
            </div>
            <select
              value={instStatusFilter}
              onChange={(e) => setInstStatusFilter(e.target.value)}
              className={inputClass}
            >
              <option value="all">Todos los estados</option>
              <option value="Vigente">Vigente</option>
              <option value="Proxima a vencer">Próxima a vencer</option>
              <option value="Vence hoy">Vence hoy</option>
              <option value="Vitalicia">Vitalicia</option>
              <option value="Suspendida">Suspendida</option>
            </select>
            <BulkImportButton
              moduleId="sedes_sucursales"
              alternateModuleIds={['sedes_sucursales', 'padron_central']}
              variant="light"
            />
            <button
              type="button"
              onClick={() => setShowNewInstForm((v) => !v)}
              className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showNewInstForm ? 'Ocultar formulario' : 'Nueva Institución'}</span>
            </button>
          </div>
        </div>

        {showNewInstForm && (
          <form
            onSubmit={handleCreateInstitution}
            className={`p-4 rounded-xl border space-y-3 ${
              isDark ? 'bg-[#090C12] border-white/[0.08]' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <p className="text-xs font-semibold">
              Registrar nueva organización
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                required
                value={newInstName}
                onChange={(e) => setNewInstName(e.target.value)}
                placeholder="Nombre de la organización / institución..."
                className={inputClass}
              />
              <select
                value={newInstSectorId}
                onChange={(e) => {
                  const sec = e.target.value as AthlonixSectorId;
                  setNewInstSectorId(sec);
                  const first = platformOrgProfiles.find((p) => p.sectorId === sec);
                  if (first) {
                    setNewInstOrgProfileId(first.id);
                    setNewInstPlan(first.planSuggested);
                  }
                }}
                className={inputClass}
              >
                {ATHLONIX_SECTORS.map((sec) => (
                  <option key={sec.id} value={sec.id}>
                    {sec.name}
                  </option>
                ))}
              </select>
              <select
                value={newInstOrgProfileId}
                onChange={(e) => {
                  const id = e.target.value;
                  setNewInstOrgProfileId(id);
                  const prof = platformOrgProfiles.find((p) => p.id === id);
                  if (prof) {
                    setNewInstSectorId(prof.sectorId);
                    setNewInstPlan(prof.planSuggested);
                  }
                }}
                className={inputClass}
              >
                {platformOrgProfiles
                  .filter((p) => p.sectorId === newInstSectorId && p.active)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                value={newInstBranchName}
                onChange={(e) => setNewInstBranchName(e.target.value)}
                placeholder={`Nombre de ${selectedOrgProfileForNewInst.branchTerm} inicial...`}
                className={inputClass}
              />
              <select
                value={newInstPlan}
                onChange={(e) => setNewInstPlan(e.target.value as Institution['plan'])}
                className={inputClass}
              >
                <option value="Pro Club">Pro Club</option>
                <option value="Smart Gym">Smart Gym</option>
                <option value="Academia Elite">Academia Elite</option>
                <option value="Universe Enterprise">Universe Enterprise</option>
              </select>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Guardar Organización</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-400">
              {selectedOrgProfileForNewInst.title}: {selectedOrgProfileForNewInst.description} · Ámbito clínico: {selectedOrgProfileForNewInst.clinicalScope} · Menores: {selectedOrgProfileForNewInst.minorProtectionDefault}
            </p>
            <MediaAttachmentUploader
              compact
              isDark={isDark}
              label="Adjuntar escudo o fotografía institucional"
              attachments={newInstMedia}
              onChange={setNewInstMedia}
            />
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-slate-200/80 dark:border-white/[0.08] text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-4 font-semibold">Institución & Tipo de Organización</th>
                <th className="py-2.5 pr-4 font-semibold">Código & Sedes</th>
                <th className="py-2.5 pr-4 font-semibold">Plan</th>
                <th className="py-2.5 pr-4 font-semibold">Estado</th>
                <th className="py-2.5 text-right font-semibold">Operaciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
              {filteredInstitutions.map((inst) => {
                const isActive = inst.id === activeInstitution.id;
                const isSuspended = inst.feeStatus === 'Suspendida';
                const inferredProfile = inferOrgProfileFromInstitution(inst);
                const branchesCount = inst.branches?.length || 1;
                const isRosterOpen = expandedRosterInstId === inst.id;
                const rosterData = instRosters[inst.id];
                return (
                  <React.Fragment key={inst.id}>
                    <tr className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors">
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-8 h-8 rounded-lg flex items-center justify-center font-mono text-[10px] font-bold text-white shrink-0"
                            style={{ backgroundColor: inst.primaryColor }}
                          >
                            {inst.crestInitials}
                          </span>
                          <div className="min-w-0">
                            <p className="font-semibold text-sm truncate">
                              {inst.name}{' '}
                              {isActive && (
                                <span className="text-[11px] font-mono text-emerald-500 font-semibold">
                                  · En uso
                                </span>
                              )}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {inferredProfile.title}
                            </p>
                            <MediaAttachmentGallery entityId={inst.id} compact />
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pr-4">
                        <p className="font-mono tabular-nums text-slate-500 dark:text-slate-300">{inst.code}</p>
                        <p className="text-[10px] text-slate-400">
                          {branchesCount} {inferredProfile.branchTerm.toLowerCase()}(s)
                        </p>
                        <div className="flex items-center gap-1 mt-1">
                          <input
                            type="text"
                            value={branchInputs[inst.id] || ''}
                            onChange={(e) =>
                              setBranchInputs((prev) => ({ ...prev, [inst.id]: e.target.value }))
                            }
                            placeholder={`+ ${inferredProfile.branchTerm}`}
                            className={`${inputClass} py-1 px-2 w-28 text-[10px]`}
                          />
                          <button
                            type="button"
                            onClick={() => void handleAddBranchQuick(inst.id)}
                            className="px-2 py-1 rounded-md bg-sky-500/15 text-sky-500 text-[10px] font-semibold cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td className="py-3 pr-4">
                        <select
                          value={inst.plan}
                          onChange={(e) =>
                            updateInstitutionById(inst.id, { plan: e.target.value as Institution['plan'] })
                          }
                          className={inputClass}
                        >
                          <option value="Pro Club">Pro Club</option>
                          <option value="Smart Gym">Smart Gym</option>
                          <option value="Academia Elite">Academia Elite</option>
                          <option value="Universe Enterprise">Universe Enterprise</option>
                        </select>
                      </td>
                      <td className="py-3 pr-4">
                        <div className="inline-flex items-center gap-1.5">
                          {isSuspended ? (
                            <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          )}
                          <select
                            value={inst.feeStatus}
                            onChange={(e) =>
                              updateInstitutionById(inst.id, {
                                feeStatus: e.target.value as Institution['feeStatus'],
                              })
                            }
                            className={inputClass}
                          >
                            <option value="Vigente">Vigente</option>
                            <option value="Proxima a vencer">Próxima a vencer</option>
                            <option value="Vence hoy">Vence hoy</option>
                            <option value="Vitalicia">Vitalicia</option>
                            <option value="Suspendida">Suspendida</option>
                          </select>
                        </div>
                      </td>
                      <td className="py-3 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() => void toggleInstitutionRoster(inst.id)}
                          className="px-3 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-600 dark:text-sky-400 font-semibold cursor-pointer transition-colors"
                        >
                          {isRosterOpen ? 'Ocultar Usuarios' : 'Usuarios y Prof.'}
                        </button>
                        <button
                          type="button"
                          onClick={() => switchInstitution(inst.id)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-600 dark:text-emerald-400 font-semibold cursor-pointer transition-colors"
                        >
                          Activar Sede
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            requestDoubleConfirm({
                              title: `${isSuspended ? 'Reactivar' : 'Suspender'} ${inst.name}`,
                              description:
                                'Esta acción modifica el estado operativo de acceso para toda la institución.',
                              confirmLabel: isSuspended ? 'Reactivar' : 'Suspender',
                              onConfirm: () =>
                                updateInstitutionById(inst.id, {
                                  feeStatus: isSuspended ? 'Vigente' : 'Suspendida',
                                }),
                            })
                          }
                          className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-600 dark:text-rose-400 font-semibold cursor-pointer transition-colors"
                        >
                          {isSuspended ? 'Reactivar' : 'Suspender'}
                        </button>
                      </td>
                    </tr>
                    {isRosterOpen && (
                      <tr>
                        <td
                          colSpan={5}
                          className={`p-4 ${
                            isDark ? 'bg-[#090C12]' : 'bg-slate-50'
                          }`}
                        >
                          {rosterLoadingId === inst.id ? (
                            <p className="text-xs text-slate-400">Cargando usuarios y profesores de {inst.name}...</p>
                          ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                              <div className="space-y-1.5">
                                <p className="font-semibold text-sky-400">
                                  Profesores / Entrenadores ({rosterData?.professors.length || 0})
                                </p>
                                {(rosterData?.professors || []).length === 0 ? (
                                  <p className="text-[11px] text-slate-400">Sin profesores registrados aún.</p>
                                ) : (
                                  <div className="space-y-1">
                                    {(rosterData?.professors || []).map((prof) => {
                                      const assignedCount = (rosterData?.members || []).filter(
                                        (m) => m.assignedProfessorId === prof.id
                                      ).length;
                                      return (
                                        <div
                                          key={prof.id}
                                          className={`p-2 rounded-lg border flex items-center justify-between gap-2 ${
                                            isDark ? 'bg-[#0E131D] border-white/[0.06]' : 'bg-white border-slate-200'
                                          }`}
                                        >
                                          <div className="min-w-0">
                                            <p className="font-semibold truncate">{prof.fullName}</p>
                                            <p className="text-[10px] text-slate-400 truncate">
                                              {prof.roleLabel || prof.role} · {prof.disciplines.join(', ')}
                                            </p>
                                          </div>
                                          <span className="font-mono text-[10px] text-emerald-400 shrink-0">
                                            {assignedCount} a cargo
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                              <div className="space-y-1.5">
                                <p className="font-semibold text-emerald-400">
                                  Usuarios Aprobados en {inst.name} ({rosterData?.members.length || 0})
                                </p>
                                {(rosterData?.members || []).length === 0 ? (
                                  <p className="text-[11px] text-slate-400">Sin usuarios aprobados aún.</p>
                                ) : (
                                  <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
                                    {(rosterData?.members || []).map((mem) => (
                                      <div
                                        key={mem.id}
                                        className={`p-2 rounded-lg border flex items-center justify-between gap-2 ${
                                          isDark ? 'bg-[#0E131D] border-white/[0.06]' : 'bg-white border-slate-200'
                                        }`}
                                      >
                                        <div className="min-w-0">
                                          <p className="font-semibold truncate">
                                            {mem.fullName}{' '}
                                            <span className="font-mono text-[10px] text-rose-400">
                                              {mem.officialId}
                                            </span>
                                          </p>
                                          <p className="text-[10px] text-slate-400 truncate">
                                            {mem.roleLabel || mem.role}
                                            {mem.disciplines?.length ? ` · ${mem.disciplines.join(', ')}` : ''}
                                            {mem.assignedProfessorName ? ` · Prof: ${mem.assignedProfessorName}` : ''}
                                          </p>
                                        </div>
                                        <span className="font-mono text-[10px] text-slate-400 shrink-0">
                                          {mem.membershipPlanName || 'Activo'}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
              {filteredInstitutions.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    No hay instituciones que coincidan con el filtro aplicado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (section === 'inst_types') {
    return (
      <div className={`rounded-2xl p-5 space-y-5 ${surfacePanel}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/70 dark:border-white/[0.07]">
          <div>
            <h3 className="font-display text-base font-bold">
              Catálogo Maestro — {platformOrgProfiles.length} Tipos de Organización
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {ATHLONIX_SECTORS.length} sectores · {platformOrgProfiles.length} modelos configurables
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                placeholder="Buscar tipo de institución o actividad..."
                className={`${inputClass} pl-8 w-56`}
              />
            </div>
            <select
              value={catalogSectorFilter}
              onChange={(e) => setCatalogSectorFilter(e.target.value as 'all' | AthlonixSectorId)}
              className={inputClass}
            >
              <option value="all">Todos los sectores ({ATHLONIX_SECTORS.length})</option>
              {ATHLONIX_SECTORS.map((sec) => (
                <option key={sec.id} value={sec.id}>
                  {sec.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 max-h-[68vh] overflow-y-auto pr-1">
          {filteredCatalogProfiles.map((prof) => {
            const isEditing = editingProfileId === prof.id;
            return (
              <div
                key={prof.id}
                className={`p-4 rounded-xl border space-y-2.5 transition-colors ${
                  isDark ? 'bg-[#090C12] border-white/[0.08]' : 'bg-slate-50/70 border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                      <span className="text-rose-500 font-semibold">{prof.sectorName}</span>
                    </div>
                    {isEditing ? (
                      <div className="space-y-1.5 mt-1.5">
                        <input
                          type="text"
                          value={editProfileTitle}
                          onChange={(e) => setEditProfileTitle(e.target.value)}
                          className={`${inputClass} w-full font-semibold`}
                        />
                        <input
                          type="text"
                          value={editProfileNotes}
                          onChange={(e) => setEditProfileNotes(e.target.value)}
                          placeholder="Notas de personalización..."
                          className={`${inputClass} w-full text-[11px]`}
                        />
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              void updatePlatformOrgProfile(prof.id, {
                                title: editProfileTitle.trim() || prof.title,
                                notes: editProfileNotes,
                              });
                              setEditingProfileId(null);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold cursor-pointer"
                          >
                            Guardar
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingProfileId(null)}
                            className="px-2.5 py-1 rounded-lg border border-white/[0.1] text-[11px] cursor-pointer"
                          >
                            Cancelar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="font-display font-bold text-sm mt-0.5">{prof.title}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void updatePlatformOrgProfile(prof.id, { active: !prof.active })
                    }
                    className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      prof.active
                        ? 'bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25'
                        : 'bg-slate-200 dark:bg-white/[0.07] text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {prof.active ? 'Activo' : 'Pausado'}
                  </button>
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400">{prof.description}</p>
                {prof.notes && (
                  <p className="text-[10px] text-amber-400">{prof.notes}</p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/60 dark:border-white/[0.06] text-[10px] text-slate-400">
                  <span>
                    {prof.branchTerm} · Clínico: {prof.clinicalScope} · Menores: {prof.minorProtectionDefault}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProfileId(prof.id);
                        setEditProfileTitle(prof.title);
                        setEditProfileNotes(prof.notes || '');
                      }}
                      className="text-sky-400 hover:text-sky-300 font-semibold cursor-pointer"
                    >
                      Editar etiqueta
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNewInstSectorId(prof.sectorId);
                        setNewInstOrgProfileId(prof.id);
                        setNewInstPlan(prof.planSuggested);
                        setNewInstBranchName(`${prof.branchTerm} Central`);
                        setShowNewInstForm(true);
                        onNavigateSection('insts');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-500 font-semibold cursor-pointer"
                    >
                      Crear Institución
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (section === 'admins') {
    return (
      <div className={`rounded-2xl p-5 space-y-5 ${surfacePanel}`}>
        <div className="pb-4 border-b border-slate-200/70 dark:border-white/[0.07]">
          <h3 className="font-display text-base font-bold">Administradores de Sede</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Asigna o reasigna al responsable operativo de cada institución en la red
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-slate-200/80 dark:border-white/[0.08] text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-4 font-semibold">Sede</th>
                <th className="py-2.5 pr-4 font-semibold">Responsable Actual</th>
                <th className="py-2.5 pr-4 font-semibold">Contacto</th>
                <th className="py-2.5 text-right font-semibold">Reasignar Administrador</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
              {institutions.map((inst) => {
                const admin = platformUsers.find(
                  (u) =>
                    u.instId === inst.id &&
                    ['Superadmin', 'Administrador', 'Dueño de Gimnasio'].includes(u.role)
                );
                return (
                  <tr key={inst.id}>
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-sm">{inst.name}</p>
                      <p className="font-mono text-[11px] text-rose-500">{inst.code}</p>
                    </td>
                    <td className="py-3 pr-4">
                      {admin ? (
                        <div>
                          <p className="font-semibold">{admin.name}</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">{admin.role}</p>
                        </div>
                      ) : (
                        <span className="text-amber-500 font-medium">Sin responsable asignado</span>
                      )}
                    </td>
                    <td className="py-3 pr-4 text-slate-500 dark:text-slate-400">
                      {admin ? admin.email : '—'}
                    </td>
                    <td className="py-3 text-right">
                      <select
                        value={admin?.uid ?? ''}
                        onChange={(e) => {
                          const targetUid = e.target.value;
                          setPlatformUsers((prev) =>
                            prev.map((u) => (u.uid === targetUid ? { ...u, instId: inst.id } : u))
                          );
                          logAudit(
                            'Asignación Admin Sede',
                            'superadmin',
                            `Responsable asignado a ${inst.name}`
                          );
                        }}
                        className={inputClass}
                      >
                        <option value="" disabled>
                          Seleccionar responsable...
                        </option>
                        {platformUsers.map((u) => (
                          <option key={u.uid} value={u.uid}>
                            {u.name} ({u.role})
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // users_dir
  return (
    <div className={`rounded-2xl p-5 space-y-5 ${surfacePanel}`}>
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/70 dark:border-white/[0.07]">
        <div>
          <h3 className="font-display text-base font-bold">Usuarios de Plataforma</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {platformUsers.length} cuentas registradas · Simulación de roles y control de acceso
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={userFilter}
              onChange={(e) => setUserFilter(e.target.value)}
              placeholder="Buscar nombre, USR o correo..."
              className={`${inputClass} pl-8 w-56`}
            />
          </div>

          <div
            className={`inline-flex items-center p-0.5 rounded-lg border text-xs ${
              isDark ? 'bg-[#090C12] border-white/[0.08]' : 'bg-slate-100 border-slate-200'
            }`}
          >
            {(['all', 'Activo', 'Suspendido'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setUserStatusFilter(st)}
                className={`px-2.5 py-1 rounded-md font-medium cursor-pointer transition-colors ${
                  userStatusFilter === st
                    ? 'bg-rose-600 text-white'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {st === 'all' ? 'Todos' : st === 'Activo' ? 'Activos' : 'Suspendidos'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowBulkPanel((v) => !v)}
            className="px-3.5 py-2 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-600 dark:text-sky-400 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            {showBulkPanel ? 'Ocultar Alta Masiva' : 'Alta Masiva CSV/JSON'}
          </button>

          <button
            type="button"
            onClick={() => setShowNewUserForm((v) => !v)}
            className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>{showNewUserForm ? 'Cancelar' : 'Nuevo Usuario'}</span>
          </button>
        </div>
      </div>

      {/* Multi-Institution & Multi-Role Linking Form */}
      <form
        onSubmit={(e) => void handleAssignMultiMembership(e)}
        className={`p-3.5 rounded-xl border space-y-2 ${
          isDark ? 'bg-[#090C12] border-white/[0.08]' : 'bg-slate-50 border-slate-200'
        }`}
      >
        <div className="grid grid-cols-1 sm:grid-cols-6 gap-2 items-end">
          <div>
            <label className="block text-[10px] text-slate-400 mb-1">Usuario (Membresía Múltiple)</label>
            <select
              value={linkUserUid}
              onChange={(e) => setLinkUserUid(e.target.value)}
              className={`${inputClass} w-full`}
            >
              {platformUsers.map((u) => (
                <option key={u.uid} value={u.uid}>
                  {u.name} ({u.officialId})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] text-slate-400 mb-1">Institución</label>
            <select
              value={linkInstId}
              onChange={(e) => setLinkInstId(e.target.value)}
              className={`${inputClass} w-full`}
            >
              {institutions.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name} ({i.code})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] text-slate-400 mb-1">Rol Específico</label>
            <select
              value={linkAx02RoleCode}
              onChange={(e) => {
                const code = e.target.value;
                setLinkAx02RoleCode(code);
                const prof = getAx02RoleProfile(code);
                if (prof) setLinkRole(prof.baseRole);
              }}
              className={`${inputClass} w-full`}
            >
              {platformRoleProfiles.filter((r) => r.active).map((r) => (
                <option key={r.code} value={r.code}>
                  {r.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] text-slate-400 mb-1">Sede / Matrícula</label>
            <input
              type="text"
              value={linkSedeName}
              onChange={(e) => setLinkSedeName(e.target.value)}
              placeholder="Sede Principal"
              className={`${inputClass} w-full`}
            />
          </div>
          <div>
            <label className="block text-[10px] text-slate-400 mb-1">Matrícula / Expira</label>
            <div className="flex gap-1">
              <input
                type="text"
                value={linkLicense}
                onChange={(e) => setLinkLicense(e.target.value)}
                placeholder="MN/MP"
                className={`${inputClass} w-1/2 font-mono`}
              />
              <input
                type="date"
                value={linkExpiresAtISO}
                onChange={(e) => setLinkExpiresAtISO(e.target.value)}
                title="Fecha de expiración (si rol temporal)"
                className={`${inputClass} w-1/2 font-mono`}
              />
            </div>
          </div>
          <button
            type="submit"
            className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            Vincular Membresía
          </button>
        </div>
        {linkError && <p className="text-[11px] text-rose-400 font-medium">{linkError}</p>}
      </form>

      {showBulkPanel && <BulkOnboardingPanel isDark={isDark} />}

      {showNewUserForm && (
        <form
          onSubmit={handleCreateUser}
          className={`p-4 rounded-xl border grid grid-cols-1 sm:grid-cols-5 gap-2.5 ${
            isDark ? 'bg-[#090C12] border-white/[0.08]' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <input
            type="text"
            required
            value={newUserName}
            onChange={(e) => setNewUserName(e.target.value)}
            placeholder="Nombre completo"
            className={inputClass}
          />
          <input
            type="email"
            required
            value={newUserEmail}
            onChange={(e) => setNewUserEmail(e.target.value)}
            placeholder="correo@club.com"
            className={inputClass}
          />
          <select
            value={newUserRole}
            onChange={(e) => setNewUserRole(e.target.value as SportProRole)}
            className={inputClass}
          >
            {ROLE_GROUPS.map((g) => (
              <optgroup key={g.group} label={g.group}>
                {g.roles.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <select
            value={newUserInstId}
            onChange={(e) => setNewUserInstId(e.target.value)}
            className={inputClass}
          >
            {institutions.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            Registrar Cuenta
          </button>
        </form>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead>
            <tr className="border-b border-slate-200/80 dark:border-white/[0.08] text-slate-500 dark:text-slate-400">
              <th className="py-2.5 pr-4 font-semibold">Usuario</th>
              <th className="py-2.5 pr-4 font-semibold">Identificador</th>
              <th className="py-2.5 pr-4 font-semibold">Membresías & Roles por Sede</th>
              <th className="py-2.5 pr-4 font-semibold">Estado</th>
              <th className="py-2.5 text-right font-semibold">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
            {filteredUsers.map((u) => {
              const instName = institutions.find((i) => i.id === u.instId)?.name ?? 'Sede Global';
              const extraMemberships = u.memberships || [{ institutionId: u.instId, role: u.role }];
              return (
                <tr key={u.uid} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors">
                  <td className="py-3 pr-4">
                    <p className="font-semibold text-sm">{u.name}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{u.email}</p>
                  </td>
                  <td className="py-3 pr-4 font-mono tabular-nums text-rose-500 font-semibold">
                    {u.officialId}
                  </td>
                  <td className="py-3 pr-4">
                    <p className="font-medium">
                      {u.role} · {instName}
                      {u.disciplines?.length ? ` · ${u.disciplines.join(', ')}` : ''}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      {extraMemberships
                        .map((m) => {
                          const label = institutions.find((i) => i.id === m.institutionId)?.code || m.institutionId;
                          const roleTitle = m.ax02RoleCode ? getAx02RoleProfile(m.ax02RoleCode)?.title : undefined;
                          return `${label}: ${roleTitle || m.role}${m.sedeName ? ` (${m.sedeName})` : ''}`;
                        })
                        .join(' · ')}
                      {u.assignedProfessorName ? ` · Prof. a cargo: ${u.assignedProfessorName}` : ''}
                    </p>
                  </td>
                  <td className="py-3 pr-4">
                    <span
                      className={`inline-flex items-center gap-1.5 font-medium ${
                        u.status === 'Activo' ? 'text-emerald-500' : 'text-rose-500'
                      }`}
                    >
                      {u.status === 'Activo' ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5" />
                      )}
                      <span>{u.status}</span>
                    </span>
                  </td>
                  <td className="py-3 text-right whitespace-nowrap space-x-2">
                    <button
                      type="button"
                      onClick={() => setSimulatedRole(u.role)}
                      className="px-3 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-600 dark:text-sky-400 font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Simular Rol</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPlatformUsers((prev) =>
                          prev.map((x) =>
                            x.uid === u.uid
                              ? { ...x, status: x.status === 'Activo' ? 'Suspendido' : 'Activo' }
                              : x
                          )
                        )
                      }
                      className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer transition-colors ${
                        u.status === 'Activo'
                          ? 'bg-rose-500/15 text-rose-500 hover:bg-rose-500/25'
                          : 'bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25'
                      }`}
                    >
                      {u.status === 'Activo' ? 'Suspender' : 'Activar'}
                    </button>
                  </td>
                </tr>
              );
            })}
            {filteredUsers.length === 0 && (
              <tr>
                <td colSpan={5} className="py-10 text-center text-slate-500">
                  No se encontraron usuarios con esos criterios.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
