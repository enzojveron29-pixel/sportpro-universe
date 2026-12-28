import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Award,
  CheckCircle2,
  Download,
  Eye,
  FileSpreadsheet,
  KeyRound,
  Layers,
  Plus,
  Search,
  Shield,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import { ALL_ROLES, SYSTEM_AREAS, SYSTEM_MODULES } from '../../../data/catalog';
import {
  ATHLONIX_ROLE_CATEGORIES,
  getAx02RoleProfile,
  type Ax02RoleCategoryId,
} from '../../../data/athlonixRoleCatalog';
import { getActivityCapabilityProfile } from '../../../lib/roleCapabilityMatrix';
import {
  STAFF_CONTRACT_TYPES,
  STAFF_DEPARTMENTS,
  type LeaveRequestRecord,
  type StaffContractType,
  type StaffDepartment,
  type StaffMemberRecord,
} from '../../../lib/hrUtils';
import {
  exportInstitutionalExcel,
  exportInstitutionalTableCSV,
  exportInstitutionalTablePDF,
} from '../../../lib/institutionalAdminPure';
import type { CentralPersonProfileKind } from '../../../lib/personasFirestore';
import type { SportProRole } from '../../../types/sportpro';
import type {
  AdminModuleKey,
  CustomAdminRoleRecord,
  PermissionAuditEntry,
  RoleDelegationRecord,
  StaffEvaluationRecord,
} from '../../../types/institutionalAdmin';
import type { AdminSharedProps } from './adminViewProps';

export const GroupPersonasViews: React.FC<
  AdminSharedProps & {
    moduleKey: Extract<
      AdminModuleKey,
      'm05_miembros' | 'm06_roles_permisos' | 'm07_rrhh' | 'm08_disciplinas_categorias'
    >;
  }
> = ({
  moduleKey,
  isDark,
  selectedSede,
  bundle,
  identity,
  saveRecord,
  removeRecord,
  hr,
  updateHR,
  instalaciones,
  registry,
  categoryRegistry,
  onSelectTool,
  cardCls,
  subCardCls,
  inputCls,
  btnPrimaryCls,
  btnSecondaryCls,
  textPrimary,
  textMuted,
}) => {
  const {
    activeInstitution,
    user,
    effectiveRole,
    simulatedRole,
    setSimulatedRole,
    simulatedAx02Code,
    setSimulatedAx02Code,
    canSwitchRole,
    roleCustomModules,
    toggleRoleModuleAccess,
    toggleAx02ModuleAccess,
    setRoleModulesList,
    resetRoleModulesOverride,
    platformRoleProfiles,
    updatePlatformRoleProfile,
    logAudit,
    addNotification,
    requestDoubleConfirm,
    navigateTo,
  } = useSportPro();

  // M05 Members state
  const [memberSearch, setMemberSearch] = useState('');
  const [memberFilterStatus, setMemberFilterStatus] = useState<string>('Todos');
  const [newMember, setNewMember] = useState({
    fullName: '',
    dni: '',
    email: '',
    phone: '',
    birthDateISO: '2004-01-15',
    profileKind: 'Deportista' as CentralPersonProfileKind,
    primaryDiscipline: categoryRegistry.disciplines[0]?.name || 'General',
    categoryName: categoryRegistry.categories[0]?.name || 'General',
    sedeName: activeInstitution.branches?.[0]?.name || 'Sede Central',
    guardianName: '',
    emergencyPhone: '',
  });

  // M06 Roles & Permissions state
  const [roleTab, setRoleTab] = useState<'catalogo' | 'roles' | 'delegaciones' | 'simulador' | 'historial'>('catalogo');
  const [selectedAx02Code, setSelectedAx02Code] = useState<string>(() => platformRoleProfiles[0]?.code || 'AX-02-001');
  const [ax02Search, setAx02Search] = useState('');
  const [ax02CatFilter, setAx02CatFilter] = useState<'all' | Ax02RoleCategoryId>('all');
  const [ax02ModSearch, setAx02ModSearch] = useState('');
  const [roleForm, setRoleForm] = useState({
    name: '',
    description: '',
    equivalentBaseRole: 'Administrador' as SportProRole,
    ax02RoleCode: '',
    isSecondaryAdmin: true,
    assignedUsersText: '',
    read: true,
    edit: true,
    approve: false,
    delete: false,
    areas: ['Gobierno Institucional', 'Gestión de Personas'],
    branches: ['Todas las Sedes'],
    disciplines: ['Todas las Disciplinas'],
  });
  const [delegForm, setDelegForm] = useState({
    delegateName: '',
    delegateEmail: '',
    delegatedRole: 'Coordinador administrativo',
    scopeArea: 'Operaciones Institucionales',
    scopeBranch: 'Sede Central',
    startDateISO: new Date().toISOString().slice(0, 10),
    endDateISO: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    reason: '',
  });

  // M07 HR state
  const [hrTab, setHrTab] = useState<'personal' | 'licencias' | 'evaluaciones'>('personal');
  const [staffForm, setStaffForm] = useState({
    fullName: '',
    dni: '',
    roleTitle: 'Entrenador / Profesor',
    department: 'Cuerpo Técnico' as StaffDepartment,
    contractType: 'Monotributo / Honorarios' as StaffContractType,
    fixedMonthlyARS: 650000,
    email: '',
    phone: '',
    assignedCategories: 'General',
  });
  const [evalForm, setEvalForm] = useState({
    staffName: hr.staff[0]?.fullName || '',
    department: 'Cuerpo Técnico',
    periodLabel: `${new Date().getFullYear()} · Semestre 1`,
    overallScore: 9,
    attendanceScore: 95,
    objectivesScore: 90,
    strengths: '',
    improvementPlan: '',
  });

  // M08 Disciplines & Categories state
  const [discTab, setDiscTab] = useState<'disciplinas' | 'categorias' | 'historial'>('disciplinas');
  const [discForm, setDiscForm] = useState({
    name: '',
    code: '',
    coordinator: '',
    modality: 'Formativo' as const,
    mainVenue: activeInstitution.branches?.[0]?.name || 'Sede Central',
    defaultMonthlyFeeARS: 35000,
  });
  const [catForm, setCatForm] = useState({
    disciplineId: categoryRegistry.disciplines[0]?.id || '',
    name: '',
    code: '',
    capacity: 25,
    coachName: '',
    trainingVenue: instalaciones.spaces[0]?.name || 'Sede Central',
    scheduleSummary: 'Mar y Jue 18:00',
    minAge: 10,
    maxAge: 18,
  });

  // ============================================================================
  // M05: USUARIOS Y MIEMBROS
  // ============================================================================
  if (moduleKey === 'm05_miembros') {
    const sedeLow = selectedSede === 'Todas las Sedes' ? '' : selectedSede.toLowerCase();
    const filtered = registry.persons.filter((p) => {
      if (sedeLow && !(p.sedeName || 'Sede Central').toLowerCase().includes(sedeLow)) return false;
      if (memberFilterStatus !== 'Todos' && p.status !== memberFilterStatus) return false;
      if (!memberSearch.trim()) return true;
      const q = memberSearch.trim().toLowerCase();
      const dos = registry.dossiers[p.id];
      return (
        p.fullName.toLowerCase().includes(q) ||
        p.legajoCode.toLowerCase().includes(q) ||
        p.primaryDiscipline.toLowerCase().includes(q) ||
        (dos?.dni || '').toLowerCase().includes(q) ||
        (dos?.email || '').toLowerCase().includes(q)
      );
    });

    // Duplicate detection by normalized name or DNI
    const nameMap = new Map<string, string[]>();
    for (const p of registry.persons) {
      const k = p.fullName.trim().toLowerCase();
      const arr = nameMap.get(k) || [];
      arr.push(p.legajoCode);
      nameMap.set(k, arr);
    }
    const duplicates = Array.from(nameMap.entries()).filter(([, codes]) => codes.length > 1);

    const handleCreatePerson = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!newMember.fullName.trim() || !newMember.dni.trim()) return;
      const res = await registry.upsertCentralPerson({
        fullName: newMember.fullName.trim(),
        profileKind: newMember.profileKind,
        roleTag:
          newMember.profileKind === 'Cuerpo Técnico' ||
          newMember.profileKind === 'Staff Salud' ||
          newMember.profileKind === 'Directivo / Admin'
            ? 'Profesor'
            : 'Atleta/Deportista',
        sedeName: newMember.sedeName,
        primaryDiscipline: newMember.primaryDiscipline,
        categoryName: newMember.categoryName,
        status: 'Habilitado',
        medicalBadge: 'Pendiente',
        feeStatus: 'Al día',
        dni: newMember.dni.trim(),
        birthDateISO: newMember.birthDateISO,
        phone: newMember.phone.trim() || '-',
        email: newMember.email.trim() || `${newMember.dni.trim()}@club.local`,
        guardianName: newMember.guardianName.trim() || undefined,
        emergencyPhone: newMember.emergencyPhone.trim() || undefined,
      });
      if (res.status === 'duplicate_blocked') {
        addNotification({ title: 'Duplicado Detectado', body: res.duplicateReason || 'Registro duplicado detectado', level: 'warning', moduleId: 'administracion_institucional' });
        return;
      }
      logAudit('Alta de Socio/Usuario', 'Usuarios y Miembros', `Registró a ${res.person.fullName} (${res.person.legajoCode})`);
      addNotification({ title: 'Miembro Incorporado', body: `Miembro "${res.person.fullName}" incorporado (${res.person.legajoCode})`, level: 'info', moduleId: 'administracion_institucional' });
      setNewMember((p) => ({ ...p, fullName: '', dni: '', email: '', phone: '', guardianName: '', emergencyPhone: '' }));
    };

    const togglePersonStatus = async (personId: string) => {
      const target = registry.persons.find((p) => p.id === personId);
      if (!target) return;
      const dos = registry.dossiers[personId];
      const nextStatus = target.status === 'Habilitado' ? 'Suspendido' : 'Habilitado';
      await registry.upsertCentralPerson({
        personId: target.id,
        fullName: target.fullName,
        profileKind: target.profileKind,
        roleTag: target.roleTag,
        sedeName: target.sedeName,
        primaryDiscipline: target.primaryDiscipline,
        categoryName: target.categoryName,
        status: nextStatus,
        dni: dos?.dni || 'N/D',
        birthDateISO: dos?.birthDateISO || '2000-01-01',
        phone: dos?.phone || '-',
        email: dos?.email || 'sin-email@local',
        allowUpdateExisting: true,
      });
      logAudit('Cambio Estado Miembro', 'Usuarios y Miembros', `${target.fullName} → ${nextStatus}`);
      addNotification({ title: 'Estado Actualizado', body: `${target.fullName} ahora está ${nextStatus}`, level: 'info', moduleId: 'administracion_institucional' });
    };

    return (
      <div className="space-y-4">
        <div className={cardCls}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className={`text-base font-bold ${textPrimary}`}>
                5. Padrón Institucional de Usuarios y Miembros ({filtered.length})
              </h3>
              <p className={`text-xs ${textMuted}`}>
                Alta, baja, legajo digital, DNI, número de socio, familiares/emergencia, exportación y control de duplicados.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => onSelectTool('expediente_360')} className={btnSecondaryCls}>
                <UserCheck className="w-3.5 h-3.5" />
                <span>Expediente 360°</span>
              </button>
              <button type="button" onClick={() => navigateTo('personas')} className={btnSecondaryCls}>
                <span>Abrir Padrón Completo</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  exportInstitutionalTableCSV(
                    'padron_institucional',
                    ['Legajo', 'Nombre', 'Tipo', 'Sede', 'Disciplina', 'Categoría', 'Apto Médico', 'Cuota', 'Estado'],
                    filtered.map((p) => [p.legajoCode, p.fullName, p.profileKind, p.sedeName || 'Sede Central', p.primaryDiscipline, p.categoryName, p.medicalBadge, p.feeStatus, p.status])
                  )
                }
                className={btnSecondaryCls}
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  void exportInstitutionalExcel({
                    institutionName: identity.legalName || activeInstitution.name,
                    sheetTitle: 'Padrón de Miembros',
                    headers: ['Legajo', 'Nombre', 'Tipo', 'Sede', 'Disciplina', 'Categoría', 'Estado'],
                    rows: filtered.map((p) => [p.legajoCode, p.fullName, p.profileKind, p.sedeName || 'Sede Central', p.primaryDiscipline, p.categoryName, p.status]),
                    filenamePrefix: 'padron_institucional',
                  })
                }
                className={btnSecondaryCls}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Excel</span>
              </button>
            </div>
          </div>

          {duplicates.length > 0 && (
            <div className="mb-4 p-3 rounded-xl border border-amber-500/40 bg-amber-500/10 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-amber-500">Detección de posibles duplicados ({duplicates.length})</p>
                <p className={textMuted}>
                  {duplicates.map(([n, codes]) => `${n} (${codes.join(', ')})`).join(' · ')}
                </p>
              </div>
            </div>
          )}

          <form onSubmit={(e) => void handleCreatePerson(e)} className={`${subCardCls} grid grid-cols-1 md:grid-cols-6 gap-2.5 mb-4 items-end`}>
            <div className="md:col-span-2">
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Nombre y Apellido</label>
              <input
                className={inputCls}
                value={newMember.fullName}
                onChange={(e) => setNewMember((p) => ({ ...p, fullName: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>DNI / Documento</label>
              <input
                className={inputCls}
                value={newMember.dni}
                onChange={(e) => setNewMember((p) => ({ ...p, dni: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Perfil</label>
              <select
                className={inputCls}
                value={newMember.profileKind}
                onChange={(e) => setNewMember((p) => ({ ...p, profileKind: e.target.value as CentralPersonProfileKind }))}
              >
                <option value="Deportista">Deportista / Socio</option>
                <option value="Alumno">Alumno</option>
                <option value="Cliente">Cliente / Abonado</option>
                <option value="Staff">Personal / Staff</option>
                <option value="Directivo">Directivo</option>
                <option value="Familiar / Tutor">Familiar / Tutor</option>
              </select>
            </div>
            <div>
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Teléfono Emergencia</label>
              <input
                className={inputCls}
                value={newMember.emergencyPhone}
                onChange={(e) => setNewMember((p) => ({ ...p, emergencyPhone: e.target.value }))}
              />
            </div>
            <button type="submit" className={btnPrimaryCls}>
              <UserPlus className="w-3.5 h-3.5" />
              <span>Alta Rápida</span>
            </button>
          </form>

          <div className="flex flex-wrap gap-2 mb-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${textMuted}`} />
              <input
                className={`${inputCls} pl-8`}
                placeholder="Buscar por nombre, legajo, DNI o disciplina..."
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
              />
            </div>
            <select
              className={`${inputCls} w-44`}
              value={memberFilterStatus}
              onChange={(e) => setMemberFilterStatus(e.target.value)}
            >
              <option value="Todos">Todos los estados</option>
              <option value="Habilitado">Habilitado</option>
              <option value="Observado">Observado</option>
              <option value="Suspendido">Suspendido</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className={`border-b text-left ${isDark ? 'border-white/10 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                  <th className="py-2 pr-3 font-semibold">Socio / Legajo</th>
                  <th className="py-2 pr-3 font-semibold">Nombre</th>
                  <th className="py-2 pr-3 font-semibold">Tipo</th>
                  <th className="py-2 pr-3 font-semibold">Sede / Disciplina</th>
                  <th className="py-2 pr-3 font-semibold">Apto</th>
                  <th className="py-2 pr-3 font-semibold">Cuota</th>
                  <th className="py-2 pr-3 font-semibold">Estado</th>
                  <th className="py-2 text-right font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-white/10' : 'divide-slate-200'}`}>
                {filtered.map((p) => (
                  <tr key={p.id}>
                    <td className={`py-2 pr-3 font-mono ${textMuted}`}>{p.legajoCode}</td>
                    <td className={`py-2 pr-3 font-semibold ${textPrimary}`}>{p.fullName}</td>
                    <td className={`py-2 pr-3 ${textMuted}`}>{p.profileKind}</td>
                    <td className={`py-2 pr-3 ${textMuted}`}>
                      {p.sedeName || 'Sede Central'} · {p.primaryDiscipline} ({p.categoryName})
                    </td>
                    <td className={`py-2 pr-3 font-semibold ${p.medicalBadge === 'Vigente' ? 'text-emerald-500' : 'text-amber-500'}`}>
                      {p.medicalBadge}
                    </td>
                    <td className={`py-2 pr-3 font-semibold ${p.feeStatus === 'Al día' ? 'text-emerald-500' : 'text-red-400'}`}>
                      {p.feeStatus}
                    </td>
                    <td className={`py-2 pr-3 font-bold ${p.status === 'Habilitado' ? 'text-emerald-500' : 'text-red-400'}`}>
                      {p.status}
                    </td>
                    <td className="py-2 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => void togglePersonStatus(p.id)}
                        className="text-[#3B7DDD] hover:underline font-semibold"
                      >
                        {p.status === 'Habilitado' ? 'Suspender' : 'Habilitar'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectTool('expediente_360')}
                        className="text-[#C83246] hover:underline font-semibold"
                      >
                        Ficha 360°
                      </button>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} className={`py-6 text-center ${textMuted}`}>
                      Sin usuarios que coincidan con el filtro actual.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // M06: ROLES Y PERMISOS GRANULARES + SIMULADOR + DELEGACIÓN
  // ============================================================================
  if (moduleKey === 'm06_roles_permisos') {
    const logPermissionAudit = async (target: string, action: string, scope: string, detail: string) => {
      const entry: PermissionAuditEntry = {
        id: `pa_${Date.now()}`,
        institutionId: activeInstitution.id,
        actor: user?.displayName || effectiveRole,
        target,
        action,
        scope,
        detail,
        createdAtISO: new Date().toISOString(),
      };
      await saveRecord('permission_audit', `${action}: ${target}`, 'Registrado', entry, (prev) => ({
        ...prev,
        permissionAudits: [entry, ...prev.permissionAudits],
      }));
    };

    const handleCreateCustomRole = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!roleForm.name.trim()) return;
      const targetModules =
        (roleForm.ax02RoleCode
          ? roleCustomModules[roleForm.ax02RoleCode] ??
            Array.from(
              getActivityCapabilityProfile({
                baseRole: roleForm.equivalentBaseRole,
                ax02RoleCode: roleForm.ax02RoleCode,
              }).allowedModuleIds
            )
          : roleCustomModules[roleForm.equivalentBaseRole]) || [];
      const item: CustomAdminRoleRecord = {
        id: `crole_${Date.now()}`,
        institutionId: activeInstitution.id,
        name: roleForm.name.trim(),
        description: roleForm.description.trim(),
        equivalentBaseRole: roleForm.equivalentBaseRole,
        ...(roleForm.ax02RoleCode ? { ax02RoleCode: roleForm.ax02RoleCode } : {}),
        isSecondaryAdmin: roleForm.isSecondaryAdmin,
        assignedUsers: roleForm.assignedUsersText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        matrix: {
          read: roleForm.read,
          edit: roleForm.edit,
          approve: roleForm.approve,
          delete: roleForm.delete,
          areas: roleForm.areas,
          modules: targetModules,
          branches: roleForm.branches,
          disciplines: roleForm.disciplines,
        },
        active: true,
        updatedAtISO: new Date().toISOString(),
      };
      await saveRecord('custom_role', item.name, 'Activo', item, (prev) => ({
        ...prev,
        customRoles: [item, ...prev.customRoles],
      }));
      await logPermissionAudit(
        item.name,
        'Creó Rol Personalizado',
        item.matrix.branches.join(', '),
        `Base ${item.equivalentBaseRole}${item.ax02RoleCode ? ` (${item.ax02RoleCode})` : ''} · Lectura:${item.matrix.read} Edición:${item.matrix.edit} Aprobación:${item.matrix.approve}`
      );
      addNotification({ title: 'Rol Personalizado', body: `Rol "${item.name}" creado`, level: 'info', moduleId: 'administracion_institucional' });
      setRoleForm((p) => ({ ...p, name: '', description: '', assignedUsersText: '', ax02RoleCode: '' }));
    };

    const handleCreateDelegation = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!delegForm.delegateName.trim()) return;
      const item: RoleDelegationRecord = {
        id: `del_${Date.now()}`,
        institutionId: activeInstitution.id,
        delegatorName: user?.displayName || effectiveRole,
        delegateName: delegForm.delegateName.trim(),
        delegateEmail: delegForm.delegateEmail.trim(),
        delegatedRole: delegForm.delegatedRole,
        scopeArea: delegForm.scopeArea,
        scopeBranch: delegForm.scopeBranch,
        startDateISO: delegForm.startDateISO,
        endDateISO: delegForm.endDateISO,
        reason: delegForm.reason.trim(),
        status: 'Activa',
        updatedAtISO: new Date().toISOString(),
      };
      await saveRecord('role_delegation', `${item.delegateName} (${item.delegatedRole})`, item.status, item, (prev) => ({
        ...prev,
        delegations: [item, ...prev.delegations],
      }));
      await logPermissionAudit(item.delegateName, 'Delegó Responsabilidad', item.scopeBranch, `${item.delegatedRole} (${item.startDateISO} → ${item.endDateISO})`);
      addNotification({ title: 'Delegación Registrada', body: `Responsabilidad delegada a ${item.delegateName}`, level: 'info', moduleId: 'administracion_institucional' });
      setDelegForm((p) => ({ ...p, delegateName: '', delegateEmail: '', reason: '' }));
    };

    const toggleAreaOnForm = (areaName: string) => {
      setRoleForm((p) => ({
        ...p,
        areas: p.areas.includes(areaName)
          ? p.areas.filter((a) => a !== areaName)
          : [...p.areas, areaName],
      }));
    };

    const selectedAx02 =
      platformRoleProfiles.find((p) => p.code === selectedAx02Code) ||
      getAx02RoleProfile(selectedAx02Code) ||
      platformRoleProfiles[0];

    const selectedAx02Capability = selectedAx02
      ? getActivityCapabilityProfile({
          baseRole: selectedAx02.baseRole,
          ax02RoleCode: selectedAx02.code,
        })
      : null;

    const selectedAx02Allowed = selectedAx02
      ? roleCustomModules[selectedAx02.code] ??
        Array.from(selectedAx02Capability?.allowedModuleIds ?? [])
      : [];

    const filteredAx02List = platformRoleProfiles.filter((r) => {
      if (ax02CatFilter !== 'all' && r.categoryId !== ax02CatFilter) return false;
      const q = ax02Search.trim().toLowerCase();
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.categoryName.toLowerCase().includes(q) ||
        r.baseRole.toLowerCase().includes(q) ||
        r.code.toLowerCase().includes(q)
      );
    });

    const filteredAx02Mods = SYSTEM_MODULES.filter((m) => {
      const q = ax02ModSearch.trim().toLowerCase();
      if (!q) return true;
      return m.title.toLowerCase().includes(q) || m.shortTitle.toLowerCase().includes(q);
    });

    return (
      <div className="space-y-4">
        <div className={cardCls}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className={`text-base font-bold ${textPrimary}`}>
                6. Roles Específicos ({platformRoleProfiles.length}), Permisos Granulares y Matriz RBAC
              </h3>
              <p className={`text-xs ${textMuted}`}>
                Configura permisos de acceso por módulo para los {platformRoleProfiles.length} roles específicos, crea roles personalizados, delega firmas y simula cualquier rol.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'catalogo', label: `Catálogo RBAC (${platformRoleProfiles.length} Roles)` },
                  { id: 'roles', label: 'Roles Personalizados' },
                  { id: 'delegaciones', label: 'Delegaciones' },
                  { id: 'simulador', label: 'Simulador' },
                  { id: 'historial', label: 'Historial' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setRoleTab(t.id)}
                  className={roleTab === t.id ? btnPrimaryCls : btnSecondaryCls}
                >
                  <span>{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          {roleTab === 'catalogo' && selectedAx02 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className={`lg:col-span-5 ${subCardCls} space-y-2.5`}>
                  <div className="flex items-center justify-between gap-2">
                    <p className={`text-xs font-bold ${textPrimary}`}>
                      Todos los Roles Específicos ({filteredAx02List.length}/{platformRoleProfiles.length})
                    </p>
                    <select
                      className={`${inputCls} w-44`}
                      value={ax02CatFilter}
                      onChange={(e) => setAx02CatFilter(e.target.value as 'all' | Ax02RoleCategoryId)}
                    >
                      <option value="all">Todas las categorías (10)</option>
                      {ATHLONIX_ROLE_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.id} · {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="relative">
                    <Search className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${textMuted}`} />
                    <input
                      className={`${inputCls} pl-8`}
                      placeholder="Buscar rol (ej: Pilates, Kinesiólogo, Propietario)..."
                      value={ax02Search}
                      onChange={(e) => setAx02Search(e.target.value)}
                    />
                  </div>
                  <div className="max-h-[420px] overflow-y-auto space-y-1.5 pr-1">
                    {filteredAx02List.map((r) => {
                      const selected = r.code === selectedAx02.code;
                      const isEdited = Boolean(roleCustomModules[r.code]);
                      return (
                        <button
                          key={r.code}
                          type="button"
                          onClick={() => setSelectedAx02Code(r.code)}
                          className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition ${
                            selected
                              ? 'bg-[#C83246]/15 border-[#C83246] font-semibold'
                              : isDark
                              ? 'border-white/10 hover:bg-white/[0.04]'
                              : 'border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className={`truncate ${textPrimary}`}>{r.title}</span>
                            <span className={`text-[10px] font-mono shrink-0 ${r.active ? 'text-emerald-500' : 'text-slate-400'}`}>
                              {r.active ? 'Activo' : 'Inactivo'}{isEdited ? ' · Editado' : ''}
                            </span>
                          </div>
                          <p className={`text-[10px] truncate ${textMuted}`}>
                            {r.categoryName} · Base: {r.baseRole}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className={`lg:col-span-7 ${subCardCls} space-y-3`}>
                  <div className="flex flex-wrap items-start justify-between gap-2 pb-2 border-b border-white/10">
                    <div>
                      <span className="text-[11px] font-mono font-bold text-[#3B7DDD]">
                        {selectedAx02.code} · {selectedAx02.categoryName} · Base: {selectedAx02.baseRole}
                      </span>
                      <h4 className={`text-sm font-bold ${textPrimary}`}>{selectedAx02.title}</h4>
                      <p className={`text-xs ${textMuted}`}>{selectedAx02.description}</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => void updatePlatformRoleProfile(selectedAx02.code, { active: !selectedAx02.active })}
                        className={btnSecondaryCls}
                      >
                        {selectedAx02.active ? 'Desactivar' : 'Activar'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSimulatedAx02Code(selectedAx02.code);
                          void logPermissionAudit(selectedAx02.title, 'Simuló Rol Específico', selectedAx02.code, `Base ${selectedAx02.baseRole}`);
                          addNotification({ title: 'Simulador RBAC', body: `Simulando vista como ${selectedAx02.title}`, level: 'info', moduleId: 'administracion_institucional' });
                        }}
                        className={btnSecondaryCls}
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Simular</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRoleForm((p) => ({
                            ...p,
                            name: `${selectedAx02.title} Personalizado`,
                            equivalentBaseRole: selectedAx02.baseRole,
                            ax02RoleCode: selectedAx02.code,
                            description: selectedAx02.description,
                          }));
                          setRoleTab('roles');
                        }}
                        className={btnPrimaryCls}
                      >
                        Usar en Rol Personalizado
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className={textMuted}>
                      <strong className={textPrimary}>{selectedAx02Allowed.length}</strong> de {SYSTEM_MODULES.length} módulos habilitados
                      {roleCustomModules[selectedAx02.code] ? ' (Personalizado)' : ' (Perfil por defecto)'}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setRoleModulesList(selectedAx02.code, SYSTEM_MODULES.map((m) => m.id));
                          void logPermissionAudit(selectedAx02.title, 'Habilitó Todos los Módulos', selectedAx02.code, 'Acceso completo');
                        }}
                        className="px-2 py-1 rounded border border-emerald-500/40 text-emerald-500 text-[11px] font-semibold"
                      >
                        Habilitar Todos
                      </button>
                      {roleCustomModules[selectedAx02.code] && (
                        <button
                          type="button"
                          onClick={() => {
                            resetRoleModulesOverride(selectedAx02.code);
                            void logPermissionAudit(selectedAx02.title, 'Restauró Permisos Default', selectedAx02.code, 'Matriz restaurada');
                          }}
                          className="px-2 py-1 rounded border border-amber-500/40 text-amber-500 text-[11px] font-semibold"
                        >
                          Restaurar Default
                        </button>
                      )}
                      {effectiveRole === 'Superadmin' && (
                        <button
                          type="button"
                          onClick={() => navigateTo('superadmin_rbac')}
                          className="px-2 py-1 rounded border border-[#3B7DDD]/40 text-[#3B7DDD] text-[11px] font-semibold"
                        >
                          Abrir Matriz Global RBAC
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="relative">
                    <Search className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${textMuted}`} />
                    <input
                      className={`${inputCls} pl-8`}
                      placeholder="Filtrar módulo para otorgar o quitar permiso..."
                      value={ax02ModSearch}
                      onChange={(e) => setAx02ModSearch(e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[300px] overflow-y-auto pr-1">
                    {filteredAx02Mods.map((m) => {
                      const enabled = selectedAx02Allowed.includes(m.id);
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            toggleAx02ModuleAccess(selectedAx02.code, m.id);
                            void logPermissionAudit(
                              selectedAx02.title,
                              enabled ? 'Revocó Módulo' : 'Habilitó Módulo',
                              selectedAx02.code,
                              m.title
                            );
                          }}
                          className={`px-2.5 py-2 rounded-lg border text-xs flex items-center justify-between gap-2 text-left transition ${
                            enabled
                              ? 'border-emerald-500/45 bg-emerald-500/10 font-semibold text-emerald-400'
                              : isDark
                              ? 'border-white/10 text-slate-400 hover:bg-white/[0.04]'
                              : 'border-slate-200 text-slate-500 hover:bg-slate-100'
                          }`}
                        >
                          <span className="truncate">{m.title}</span>
                          <span className="font-mono text-[10px] shrink-0">{enabled ? 'ON' : 'OFF'}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {roleTab === 'roles' && (
            <div className="space-y-4">
              <form onSubmit={(e) => void handleCreateCustomRole(e)} className={`${subCardCls} space-y-3`}>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
                  <div>
                    <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Nombre del Rol</label>
                    <input
                      className={inputCls}
                      placeholder="Ej: Admin Sede Norte"
                      value={roleForm.name}
                      onChange={(e) => setRoleForm((p) => ({ ...p, name: e.target.value }))}
                      required
                    />
                  </div>
                  <div>
                    <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Plantilla / Rol Específico (100+)</label>
                    <select
                      className={inputCls}
                      value={roleForm.ax02RoleCode ? `ax02:${roleForm.ax02RoleCode}` : `base:${roleForm.equivalentBaseRole}`}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val.startsWith('ax02:')) {
                          const code = val.slice(5);
                          const prof = getAx02RoleProfile(code);
                          if (prof) {
                            setRoleForm((p) => ({
                              ...p,
                              ax02RoleCode: code,
                              equivalentBaseRole: prof.baseRole,
                              name: p.name || prof.title,
                            }));
                          }
                        } else {
                          const base = val.slice(5) as SportProRole;
                          setRoleForm((p) => ({ ...p, ax02RoleCode: '', equivalentBaseRole: base }));
                        }
                      }}
                    >
                      <optgroup label="Roles Base del Sistema">
                        {ALL_ROLES.map((r) => (
                          <option key={`base_${r}`} value={`base:${r}`}>{r}</option>
                        ))}
                      </optgroup>
                      {ATHLONIX_ROLE_CATEGORIES.map((cat) => (
                        <optgroup key={cat.id} label={`${cat.id} · ${cat.name}`}>
                          {platformRoleProfiles
                            .filter((p) => p.categoryId === cat.id)
                            .map((p) => (
                              <option key={p.code} value={`ax02:${p.code}`}>
                                {p.title} ({p.baseRole})
                              </option>
                            ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Usuarios Asignados (sep. coma)</label>
                    <input
                      className={inputCls}
                      placeholder="Ana Pérez, Juan Gómez"
                      value={roleForm.assignedUsersText}
                      onChange={(e) => setRoleForm((p) => ({ ...p, assignedUsersText: e.target.value }))}
                    />
                  </div>
                  <div className="flex items-end">
                    <label className={`flex items-center gap-2 text-xs pb-2 ${textPrimary}`}>
                      <input
                        type="checkbox"
                        checked={roleForm.isSecondaryAdmin}
                        onChange={(e) => setRoleForm((p) => ({ ...p, isSecondaryAdmin: e.target.checked }))}
                      />
                      <span>Administrador Secundario</span>
                    </label>
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 pt-1 text-xs">
                  <label className={`flex items-center gap-1.5 ${textPrimary}`}>
                    <input type="checkbox" checked={roleForm.read} onChange={(e) => setRoleForm((p) => ({ ...p, read: e.target.checked }))} />
                    <span>Lectura</span>
                  </label>
                  <label className={`flex items-center gap-1.5 ${textPrimary}`}>
                    <input type="checkbox" checked={roleForm.edit} onChange={(e) => setRoleForm((p) => ({ ...p, edit: e.target.checked }))} />
                    <span>Edición</span>
                  </label>
                  <label className={`flex items-center gap-1.5 ${textPrimary}`}>
                    <input type="checkbox" checked={roleForm.approve} onChange={(e) => setRoleForm((p) => ({ ...p, approve: e.target.checked }))} />
                    <span>Aprobación Ejecutiva</span>
                  </label>
                  <label className={`flex items-center gap-1.5 ${textPrimary}`}>
                    <input type="checkbox" checked={roleForm.delete} onChange={(e) => setRoleForm((p) => ({ ...p, delete: e.target.checked }))} />
                    <span>Eliminación</span>
                  </label>
                </div>

                <div>
                  <p className={`text-xs font-semibold mb-1.5 ${textMuted}`}>Áreas habilitadas en la matriz:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {SYSTEM_AREAS.slice(1, 13).map((ar) => {
                      const active = roleForm.areas.includes(ar.name);
                      return (
                        <button
                          key={ar.id}
                          type="button"
                          onClick={() => toggleAreaOnForm(ar.name)}
                          className={`px-2 py-1 rounded text-[11px] border ${
                            active
                              ? 'bg-[#C83246]/15 border-[#C83246]/60 text-[#C83246] font-semibold'
                              : isDark
                              ? 'border-white/10 text-slate-300'
                              : 'border-slate-300 text-slate-700'
                          }`}
                        >
                          {ar.shortName}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => navigateTo('gobernanza_historial_config')} className={btnSecondaryCls}>
                    Matriz Global RBAC
                  </button>
                  <button type="submit" className={btnPrimaryCls}>
                    <Shield className="w-3.5 h-3.5" />
                    <span>Crear Rol Personalizado</span>
                  </button>
                </div>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {bundle.customRoles.map((cr) => (
                  <div key={cr.id} className={subCardCls}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-bold text-[#3B7DDD]">
                          {cr.isSecondaryAdmin ? 'Admin Secundario' : 'Rol Operativo'} · Base: {cr.equivalentBaseRole}
                        </span>
                        <h4 className={`text-sm font-bold ${textPrimary}`}>{cr.name}</h4>
                        <p className={`text-xs mt-0.5 ${textMuted}`}>
                          Permisos: {cr.matrix.read ? 'Lectura ' : ''}{cr.matrix.edit ? '· Edición ' : ''}{cr.matrix.approve ? '· Aprobación ' : ''}{cr.matrix.delete ? '· Baja' : ''}
                        </p>
                        {cr.assignedUsers.length > 0 && (
                          <p className={`text-[11px] mt-1 ${textMuted}`}>
                            Asignados: {cr.assignedUsers.join(', ')}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => void removeRecord(cr.id, (prev) => ({
                          ...prev,
                          customRoles: prev.customRoles.filter((x) => x.id !== cr.id),
                        }))}
                        className="text-red-400 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {roleTab === 'delegaciones' && (
            <div className="space-y-4">
              <form onSubmit={(e) => void handleCreateDelegation(e)} className={`${subCardCls} grid grid-cols-1 md:grid-cols-5 gap-2.5 items-end`}>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Delegado</label>
                  <input
                    className={inputCls}
                    value={delegForm.delegateName}
                    onChange={(e) => setDelegForm((p) => ({ ...p, delegateName: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Rol / Función Delegada</label>
                  <input
                    className={inputCls}
                    value={delegForm.delegatedRole}
                    onChange={(e) => setDelegForm((p) => ({ ...p, delegatedRole: e.target.value }))}
                  />
                </div>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Desde</label>
                  <input
                    type="date"
                    className={inputCls}
                    value={delegForm.startDateISO}
                    onChange={(e) => setDelegForm((p) => ({ ...p, startDateISO: e.target.value }))}
                  />
                </div>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Hasta</label>
                  <input
                    type="date"
                    className={inputCls}
                    value={delegForm.endDateISO}
                    onChange={(e) => setDelegForm((p) => ({ ...p, endDateISO: e.target.value }))}
                  />
                </div>
                <button type="submit" className={btnPrimaryCls}>Delegar Firma/Rol</button>
              </form>
              <div className="space-y-2">
                {bundle.delegations.map((d) => (
                  <div key={d.id} className={`${subCardCls} flex flex-wrap items-center justify-between gap-2 text-xs`}>
                    <div>
                      <p className={`font-bold ${textPrimary}`}>{d.delegateName} → {d.delegatedRole}</p>
                      <p className={textMuted}>
                        Delegó: {d.delegatorName} · Vigencia: {d.startDateISO} al {d.endDateISO} · {d.scopeBranch}
                      </p>
                    </div>
                    <span className="font-bold text-emerald-500">{d.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {roleTab === 'simulador' && (
            <div className={`${subCardCls} space-y-4`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className={`text-sm font-bold flex items-center gap-2 ${textPrimary}`}>
                    <Eye className="w-4 h-4 text-[#C83246]" />
                    <span>Simulador Real de Rol Activo (Base + {platformRoleProfiles.length} Roles Específicos)</span>
                  </h4>
                  <p className={`text-xs mt-0.5 ${textMuted}`}>
                    Rol efectivo actual: <strong>{simulatedAx02Code ? getAx02RoleProfile(simulatedAx02Code)?.title || effectiveRole : effectiveRole}</strong>{' '}
                    {simulatedRole ? '(Simulación activa)' : '(Rol nativo)'}.
                  </p>
                </div>
                {simulatedRole && (
                  <button
                    type="button"
                    onClick={() => {
                      setSimulatedRole(null);
                      addNotification({ title: 'Simulación de Rol', body: 'Simulación desactivada. Volviste a tu rol original.', level: 'info', moduleId: 'administracion_institucional' });
                    }}
                    className={btnPrimaryCls}
                  >
                    Restaurar Mi Rol Real
                  </button>
                )}
              </div>
              {canSwitchRole ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2">
                    {ALL_ROLES.map((role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => {
                          setSimulatedRole(role);
                          void logPermissionAudit(role, 'Simuló Rol', 'Plataforma', `Activó vista previa como ${role}`);
                          addNotification({ title: 'Simulador de Roles', body: `Simulando vista como ${role}`, level: 'info', moduleId: 'administracion_institucional' });
                        }}
                        className={`p-2.5 rounded-lg border text-xs text-left transition ${
                          effectiveRole === role && !simulatedAx02Code
                            ? 'bg-[#C83246]/15 border-[#C83246] text-[#C83246] font-bold'
                            : isDark
                            ? 'border-white/10 text-slate-300 hover:bg-white/[0.04]'
                            : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <KeyRound className="w-3.5 h-3.5 mb-1" />
                        <p className="truncate">{role}</p>
                      </button>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-white/10 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className={`text-xs font-bold ${textPrimary}`}>
                        Simular cualquiera de los {platformRoleProfiles.length} Roles Específicos:
                      </p>
                      <input
                        className={`${inputCls} w-64`}
                        placeholder="Filtrar rol específico..."
                        value={ax02Search}
                        onChange={(e) => setAx02Search(e.target.value)}
                      />
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-1.5 max-h-64 overflow-y-auto pr-1">
                      {platformRoleProfiles
                        .filter((r) => {
                          const q = ax02Search.trim().toLowerCase();
                          return !q || r.title.toLowerCase().includes(q) || r.categoryName.toLowerCase().includes(q);
                        })
                        .map((r) => (
                          <button
                            key={r.code}
                            type="button"
                            onClick={() => {
                              setSimulatedAx02Code(r.code);
                              void logPermissionAudit(r.title, 'Simuló Rol Específico', r.code, `Base ${r.baseRole}`);
                              addNotification({ title: 'Simulador RBAC', body: `Simulando vista como ${r.title}`, level: 'info', moduleId: 'administracion_institucional' });
                            }}
                            className={`px-2.5 py-2 rounded-lg border text-xs text-left transition ${
                              simulatedAx02Code === r.code
                                ? 'bg-[#C83246]/15 border-[#C83246] text-[#C83246] font-bold'
                                : isDark
                                ? 'border-white/10 text-slate-300 hover:bg-white/[0.04]'
                                : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            <p className="truncate font-semibold">{r.title}</p>
                            <p className={`text-[10px] truncate ${textMuted}`}>{r.categoryName}</p>
                          </button>
                        ))}
                    </div>
                  </div>
                </div>
              ) : (
                <p className={`text-xs ${textMuted}`}>
                  La simulación de roles requiere permisos de Presidencia, Administración o Superadmin.
                </p>
              )}
              <div className="mt-4 pt-3 border-t border-white/10">
                <p className={`text-xs font-bold mb-2 ${textPrimary}`}>
                  Acceso rápido a módulo Administración Institucional por Rol ({effectiveRole}):
                </p>
                <button
                  type="button"
                  onClick={() => toggleRoleModuleAccess(effectiveRole, 'administracion_institucional')}
                  className={btnSecondaryCls}
                >
                  Alternar permiso de "administracion_institucional" para {effectiveRole}
                </button>
              </div>
            </div>
          )}

          {roleTab === 'historial' && (
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {bundle.permissionAudits.length === 0 ? (
                <p className={`text-xs py-6 text-center ${textMuted}`}>Sin cambios de permisos registrados aún.</p>
              ) : (
                bundle.permissionAudits.map((pa) => (
                  <div key={pa.id} className={`${subCardCls} text-xs flex items-center justify-between gap-2`}>
                    <div>
                      <p className={`font-bold ${textPrimary}`}>{pa.action} · {pa.target}</p>
                      <p className={textMuted}>{pa.actor} ({pa.scope}): {pa.detail}</p>
                    </div>
                    <span className={`text-[11px] tabular-nums ${textMuted}`}>{pa.createdAtISO.slice(0, 16).replace('T', ' ')}</span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ============================================================================
  // M07: RECURSOS HUMANOS + LICENCIAS + EVALUACIÓN DEL PERSONAL
  // ============================================================================
  if (moduleKey === 'm07_rrhh') {
    const handleAddStaff = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!staffForm.fullName.trim()) return;
      const item: StaffMemberRecord = {
        id: `hr_${Date.now()}`,
        legajoCode: `EMP-${String(hr.staff.length + 1).padStart(3, '0')}`,
        fullName: staffForm.fullName.trim(),
        dni: staffForm.dni.trim() || 'S/D',
        cuil: '',
        roleTitle: staffForm.roleTitle.trim(),
        department: staffForm.department,
        contractType: staffForm.contractType,
        status: 'Activo',
        hourlyRateARS: 0,
        fixedMonthlyARS: Number(staffForm.fixedMonthlyARS) || 0,
        weeklyTargetHours: 24,
        loggedHoursMonth: 0,
        bankAlias: '',
        phone: staffForm.phone.trim(),
        email: staffForm.email.trim(),
        hireDateISO: new Date().toISOString().slice(0, 10),
        assignedCategories: staffForm.assignedCategories.trim() || 'General',
        certifications: [],
        updatedAtISO: new Date().toISOString(),
      };
      updateHR((prev) => ({ ...prev, staff: [item, ...prev.staff] }));
      logAudit('Alta RRHH', 'Recursos Humanos', `Incorporó a ${item.fullName} (${item.roleTitle})`);
      addNotification({ title: 'Alta RRHH', body: `Colaborador "${item.fullName}" incorporado al plantel`, level: 'info', moduleId: 'administracion_institucional' });
      setStaffForm((p) => ({ ...p, fullName: '', dni: '', email: '', phone: '' }));
    };

    const handleLeaveDecision = (leave: LeaveRequestRecord, nextStatus: 'Aprobada' | 'Rechazada') => {
      updateHR((prev) => ({
        ...prev,
        leaves: prev.leaves.map((l) => (l.id === leave.id ? { ...l, status: nextStatus } : l)),
      }));
      logAudit('Licencia RRHH', 'Recursos Humanos', `${leave.staffName} (${leave.leaveType}) → ${nextStatus}`);
      addNotification({ title: 'Licencia RRHH', body: `Licencia de ${leave.staffName}: ${nextStatus}`, level: 'info', moduleId: 'administracion_institucional' });
    };

    const handleAddEvaluation = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!evalForm.staffName.trim()) return;
      const item: StaffEvaluationRecord = {
        id: `eval_${Date.now()}`,
        institutionId: activeInstitution.id,
        staffName: evalForm.staffName.trim(),
        department: evalForm.department,
        evaluatorName: user?.displayName || 'Dirección',
        periodLabel: evalForm.periodLabel,
        overallScore: Number(evalForm.overallScore) || 8,
        attendanceScore: Number(evalForm.attendanceScore) || 90,
        objectivesScore: Number(evalForm.objectivesScore) || 85,
        strengths: evalForm.strengths.trim(),
        improvementPlan: evalForm.improvementPlan.trim(),
        status: 'Completada',
        updatedAtISO: new Date().toISOString(),
      };
      await saveRecord('staff_evaluation', `Evaluación ${item.staffName} (${item.periodLabel})`, item.status, item, (prev) => ({
        ...prev,
        staffEvaluations: [item, ...prev.staffEvaluations],
      }));
      logAudit('Evaluación de Personal', 'Recursos Humanos', `Evaluó a ${item.staffName}: ${item.overallScore}/10`);
      addNotification({ title: 'Evaluación Guardada', body: `Evaluación de ${item.staffName} guardada`, level: 'info', moduleId: 'administracion_institucional' });
      setEvalForm((p) => ({ ...p, strengths: '', improvementPlan: '' }));
    };

    return (
      <div className="space-y-4">
        <div className={cardCls}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className={`text-base font-bold ${textPrimary}`}>
                7. Recursos Humanos, Contratos, Licencias y Evaluaciones
              </h3>
              <p className={`text-xs ${textMuted}`}>
                Entrenadores, profesores, cuerpo médico, administrativos, contratos, remuneraciones, vacaciones y evaluaciones de desempeño.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setHrTab('personal')} className={hrTab === 'personal' ? btnPrimaryCls : btnSecondaryCls}>
                Personal ({hr.staff.length})
              </button>
              <button type="button" onClick={() => setHrTab('licencias')} className={hrTab === 'licencias' ? btnPrimaryCls : btnSecondaryCls}>
                Licencias ({hr.leaves.length})
              </button>
              <button type="button" onClick={() => setHrTab('evaluaciones')} className={hrTab === 'evaluaciones' ? btnPrimaryCls : btnSecondaryCls}>
                Evaluaciones ({bundle.staffEvaluations.length})
              </button>
              <button type="button" onClick={() => navigateTo('recursos_humanos')} className={btnSecondaryCls}>
                <span>RRHH Completo</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {hrTab === 'personal' && (
            <div className="space-y-4">
              <form onSubmit={(e) => void handleAddStaff(e)} className={`${subCardCls} grid grid-cols-1 md:grid-cols-6 gap-2.5 items-end`}>
                <div className="md:col-span-2">
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Nombre Completo</label>
                  <input className={inputCls} value={staffForm.fullName} onChange={(e) => setStaffForm((p) => ({ ...p, fullName: e.target.value }))} required />
                </div>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Cargo</label>
                  <input className={inputCls} value={staffForm.roleTitle} onChange={(e) => setStaffForm((p) => ({ ...p, roleTitle: e.target.value }))} />
                </div>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Área</label>
                  <select className={inputCls} value={staffForm.department} onChange={(e) => setStaffForm((p) => ({ ...p, department: e.target.value as StaffDepartment }))}>
                    {STAFF_DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Remuneración ({activeInstitution.currency})</label>
                  <input type="number" className={inputCls} value={staffForm.fixedMonthlyARS} onChange={(e) => setStaffForm((p) => ({ ...p, fixedMonthlyARS: Number(e.target.value) }))} />
                </div>
                <button type="submit" className={btnPrimaryCls}>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Incorporar</span>
                </button>
              </form>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className={`border-b text-left ${isDark ? 'border-white/10 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                      <th className="py-2 pr-3 font-semibold">Legajo</th>
                      <th className="py-2 pr-3 font-semibold">Colaborador</th>
                      <th className="py-2 pr-3 font-semibold">Cargo / Área</th>
                      <th className="py-2 pr-3 font-semibold">Contrato</th>
                      <th className="py-2 pr-3 font-semibold text-right">Base Mensual</th>
                      <th className="py-2 font-semibold">Estado</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDark ? 'divide-white/10' : 'divide-slate-200'}`}>
                    {hr.staff.map((st) => (
                      <tr key={st.id}>
                        <td className={`py-2 pr-3 font-mono ${textMuted}`}>{st.legajoCode}</td>
                        <td className={`py-2 pr-3 font-semibold ${textPrimary}`}>{st.fullName}</td>
                        <td className={`py-2 pr-3 ${textMuted}`}>{st.roleTitle} · {st.department}</td>
                        <td className={`py-2 pr-3 ${textMuted}`}>{st.contractType}</td>
                        <td className={`py-2 pr-3 text-right tabular-nums ${textPrimary}`}>
                          {activeInstitution.currency} {st.fixedMonthlyARS.toLocaleString('es-AR')}
                        </td>
                        <td className="py-2 font-bold text-emerald-500">{st.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {hrTab === 'licencias' && (
            <div className="space-y-2">
              {hr.leaves.length === 0 ? (
                <p className={`text-xs py-6 text-center ${textMuted}`}>No hay solicitudes de licencias o vacaciones registradas.</p>
              ) : (
                hr.leaves.map((lv) => (
                  <div key={lv.id} className={`${subCardCls} flex flex-wrap items-center justify-between gap-2 text-xs`}>
                    <div>
                      <p className={`font-bold ${textPrimary}`}>{lv.staffName} · {lv.leaveType}</p>
                      <p className={textMuted}>{lv.startDateISO} al {lv.endDateISO} · Reemplazo: {lv.replacementName || 'Sin asignar'}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`font-bold ${lv.status === 'Aprobada' ? 'text-emerald-500' : lv.status === 'Pendiente' ? 'text-amber-500' : 'text-red-400'}`}>
                        {lv.status}
                      </span>
                      {lv.status === 'Pendiente' && (
                        <>
                          <button type="button" onClick={() => handleLeaveDecision(lv, 'Aprobada')} className={btnPrimaryCls}>Aprobar</button>
                          <button type="button" onClick={() => handleLeaveDecision(lv, 'Rechazada')} className={btnSecondaryCls}>Rechazar</button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {hrTab === 'evaluaciones' && (
            <div className="space-y-4">
              <form onSubmit={(e) => void handleAddEvaluation(e)} className={`${subCardCls} grid grid-cols-1 md:grid-cols-5 gap-2.5 items-end`}>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Colaborador</label>
                  <input
                    className={inputCls}
                    list="hr-staff-list"
                    value={evalForm.staffName}
                    onChange={(e) => setEvalForm((p) => ({ ...p, staffName: e.target.value }))}
                    required
                  />
                  <datalist id="hr-staff-list">
                    {hr.staff.map((s) => <option key={s.id} value={s.fullName} />)}
                  </datalist>
                </div>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Período</label>
                  <input className={inputCls} value={evalForm.periodLabel} onChange={(e) => setEvalForm((p) => ({ ...p, periodLabel: e.target.value }))} />
                </div>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Nota Global (1-10)</label>
                  <input type="number" min={1} max={10} className={inputCls} value={evalForm.overallScore} onChange={(e) => setEvalForm((p) => ({ ...p, overallScore: Number(e.target.value) }))} />
                </div>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Fortalezas / Plan</label>
                  <input className={inputCls} placeholder="Observación breve" value={evalForm.strengths} onChange={(e) => setEvalForm((p) => ({ ...p, strengths: e.target.value }))} />
                </div>
                <button type="submit" className={btnPrimaryCls}>
                  <Award className="w-3.5 h-3.5" />
                  <span>Guardar Evaluación</span>
                </button>
              </form>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {bundle.staffEvaluations.map((ev) => (
                  <div key={ev.id} className={subCardCls}>
                    <div className="flex items-center justify-between">
                      <p className={`text-sm font-bold ${textPrimary}`}>{ev.staffName}</p>
                      <span className="text-sm font-bold tabular-nums text-[#C83246]">{ev.overallScore}/10</span>
                    </div>
                    <p className={`text-xs mt-1 ${textMuted}`}>
                      {ev.periodLabel} · Evaluó: {ev.evaluatorName} · Asistencia {ev.attendanceScore}%
                    </p>
                    {ev.strengths && <p className={`text-xs mt-1 ${textPrimary}`}>{ev.strengths}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ============================================================================
  // M08: DISCIPLINAS Y CATEGORÍAS
  // ============================================================================
  const handleCreateDiscipline = (e: React.FormEvent) => {
    e.preventDefault();
    if (!discForm.name.trim()) return;
    categoryRegistry.upsertDiscipline({
      id: `disc_${Date.now()}`,
      name: discForm.name.trim(),
      code: discForm.code.trim() || discForm.name.slice(0, 3).toUpperCase(),
      coordinator: discForm.coordinator.trim() || 'Coordinación Deportiva',
      modality: discForm.modality,
      mainVenue: discForm.mainVenue,
      defaultMonthlyFeeARS: Number(discForm.defaultMonthlyFeeARS) || 0,
      active: true,
      description: `Disciplina institucional ${discForm.name.trim()}`,
      createdAtISO: new Date().toISOString(),
    });
    logAudit('Alta de Disciplina', 'Disciplinas y Categorías', `Creó disciplina ${discForm.name.trim()}`);
    addNotification({ title: 'Disciplina Creada', body: `Disciplina "${discForm.name.trim()}" creada`, level: 'info', moduleId: 'administracion_institucional' });
    setDiscForm((p) => ({ ...p, name: '', code: '', coordinator: '' }));
  };

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const targetDiscId = catForm.disciplineId || categoryRegistry.disciplines[0]?.id;
    if (!targetDiscId || !catForm.name.trim()) return;
    const disc = categoryRegistry.getDisciplineById(targetDiscId);
    const nowISO = new Date().toISOString();
    categoryRegistry.upsertCategory(
      {
        id: `cat_${Date.now()}`,
        disciplineId: targetDiscId,
        name: catForm.name.trim(),
        code: catForm.code.trim() || catForm.name.slice(0, 4).toUpperCase(),
        level: 'Formativo',
        gender: 'Mixto',
        minAge: Number(catForm.minAge) || 6,
        maxAge: Number(catForm.maxAge) || 99,
        headCoach: catForm.coachName.trim() || 'A designar',
        fitnessCoach: 'A designar',
        venue: catForm.trainingVenue,
        days: ['Lun', 'Mié', 'Vie'],
        timeRange: catForm.scheduleSummary || '18:00 - 19:30',
        capacity: Number(catForm.capacity) || 25,
        enrolledOffset: 0,
        monthlyFeeARS: disc?.defaultMonthlyFeeARS || 0,
        status: 'Abierta',
        objectives: 'Plan formativo y competitivo anual.',
        waitlist: [],
        createdAtISO: nowISO,
        updatedAtISO: nowISO,
      },
      user?.displayName || 'Administración',
      'creada'
    );
    logAudit('Alta de Categoría', 'Disciplinas y Categorías', `Creó categoría ${catForm.name.trim()} (cupo ${catForm.capacity})`);
    addNotification({ title: 'Categoría Creada', body: `Categoría "${catForm.name.trim()}" creada`, level: 'info', moduleId: 'administracion_institucional' });
    setCatForm((p) => ({ ...p, name: '', code: '', coachName: '' }));
  };

  return (
    <div className="space-y-4">
      <div className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className={`text-base font-bold ${textPrimary}`}>
              8. Disciplinas, Categorías, Cupos y Asignación de Instalaciones
            </h3>
            <p className={`text-xs ${textMuted}`}>
              Disciplinas, categorías por edad/nivel, planteles, cupos, responsables, sedes/canchas e historial completo.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setDiscTab('disciplinas')} className={discTab === 'disciplinas' ? btnPrimaryCls : btnSecondaryCls}>
              Disciplinas ({categoryRegistry.disciplines.length})
            </button>
            <button type="button" onClick={() => setDiscTab('categorias')} className={discTab === 'categorias' ? btnPrimaryCls : btnSecondaryCls}>
              Categorías ({categoryRegistry.categories.length})
            </button>
            <button type="button" onClick={() => setDiscTab('historial')} className={discTab === 'historial' ? btnPrimaryCls : btnSecondaryCls}>
              Historial
            </button>
            <button type="button" onClick={() => navigateTo('categorias')} className={btnSecondaryCls}>
              <span>Gestor Pro</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {discTab === 'disciplinas' && (
          <div className="space-y-4">
            <form onSubmit={handleCreateDiscipline} className={`${subCardCls} grid grid-cols-1 md:grid-cols-6 gap-2.5 items-end`}>
              <div className="md:col-span-2">
                <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Disciplina / Actividad</label>
                <input className={inputCls} placeholder="Ej: Natación / Fútbol / Pilates" value={discForm.name} onChange={(e) => setDiscForm((p) => ({ ...p, name: e.target.value }))} required />
              </div>
              <div>
                <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Coordinador</label>
                <input className={inputCls} value={discForm.coordinator} onChange={(e) => setDiscForm((p) => ({ ...p, coordinator: e.target.value }))} />
              </div>
              <div>
                <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Sede / Instalación</label>
                <input className={inputCls} value={discForm.mainVenue} onChange={(e) => setDiscForm((p) => ({ ...p, mainVenue: e.target.value }))} />
              </div>
              <div>
                <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Arancel Base</label>
                <input type="number" className={inputCls} value={discForm.defaultMonthlyFeeARS} onChange={(e) => setDiscForm((p) => ({ ...p, defaultMonthlyFeeARS: Number(e.target.value) }))} />
              </div>
              <button type="submit" className={btnPrimaryCls}>
                <Layers className="w-3.5 h-3.5" />
                <span>Crear Disciplina</span>
              </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {categoryRegistry.disciplines.map((d) => (
                <div key={d.id} className={subCardCls}>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono font-bold text-[#C83246]">{d.code} · {d.modality}</span>
                    <span className="text-xs font-bold text-emerald-500">{d.active ? 'Activa' : 'Inactiva'}</span>
                  </div>
                  <h4 className={`text-sm font-bold mt-1 ${textPrimary}`}>{d.name}</h4>
                  <p className={`text-xs mt-1 ${textMuted}`}>
                    Coord.: {d.coordinator} · Sede: {d.mainVenue} · Cuota ref.: {activeInstitution.currency} {d.defaultMonthlyFeeARS.toLocaleString('es-AR')}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {discTab === 'categorias' && (
          <div className="space-y-4">
            <form onSubmit={handleCreateCategory} className={`${subCardCls} grid grid-cols-1 md:grid-cols-6 gap-2.5 items-end`}>
              <div>
                <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Disciplina</label>
                <select className={inputCls} value={catForm.disciplineId || categoryRegistry.disciplines[0]?.id || ''} onChange={(e) => setCatForm((p) => ({ ...p, disciplineId: e.target.value }))}>
                  {categoryRegistry.disciplines.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div>
                <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Categoría / Plantel</label>
                <input className={inputCls} placeholder="Ej: Sub-15 Competitiva" value={catForm.name} onChange={(e) => setCatForm((p) => ({ ...p, name: e.target.value }))} required />
              </div>
              <div>
                <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Cupo Máx.</label>
                <input type="number" className={inputCls} value={catForm.capacity} onChange={(e) => setCatForm((p) => ({ ...p, capacity: Number(e.target.value) }))} />
              </div>
              <div>
                <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Profesor Responsable</label>
                <input className={inputCls} value={catForm.coachName} onChange={(e) => setCatForm((p) => ({ ...p, coachName: e.target.value }))} />
              </div>
              <div>
                <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Instalación Asignada</label>
                <input className={inputCls} value={catForm.trainingVenue} onChange={(e) => setCatForm((p) => ({ ...p, trainingVenue: e.target.value }))} />
              </div>
              <button type="submit" className={btnPrimaryCls}>Crear Categoría</button>
            </form>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className={`border-b text-left ${isDark ? 'border-white/10 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                    <th className="py-2 pr-3 font-semibold">Categoría</th>
                    <th className="py-2 pr-3 font-semibold">Disciplina</th>
                    <th className="py-2 pr-3 font-semibold">Responsable</th>
                    <th className="py-2 pr-3 font-semibold">Instalación</th>
                    <th className="py-2 pr-3 font-semibold text-right">Cupo</th>
                    <th className="py-2 font-semibold">Estado</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${isDark ? 'divide-white/10' : 'divide-slate-200'}`}>
                  {categoryRegistry.categories.map((cat) => {
                    const disc = categoryRegistry.getDisciplineById(cat.disciplineId);
                    return (
                      <tr key={cat.id}>
                        <td className={`py-2 pr-3 font-semibold ${textPrimary}`}>{cat.name}</td>
                        <td className={`py-2 pr-3 ${textMuted}`}>{disc?.name || 'General'}</td>
                        <td className={`py-2 pr-3 ${textMuted}`}>{cat.headCoach || 'Sin asignar'}</td>
                        <td className={`py-2 pr-3 ${textMuted}`}>{cat.venue || 'A confirmar'}</td>
                        <td className={`py-2 pr-3 text-right tabular-nums ${textPrimary}`}>{cat.capacity}</td>
                        <td className="py-2 font-bold text-emerald-500">{cat.status}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {discTab === 'historial' && (
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {categoryRegistry.allCategories.flatMap((c) =>
              (c.history || []).map((h) => ({ ...h, catName: c.name }))
            ).slice(0, 25).map((h) => (
              <div key={h.id} className={`${subCardCls} text-xs flex items-center justify-between gap-2`}>
                <div>
                  <span className="font-bold text-[#C83246]">{h.catName}</span>
                  <p className={textPrimary}>{h.summary}</p>
                </div>
                <span className={`tabular-nums ${textMuted}`}>{h.createdAtISO.slice(0, 10)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
