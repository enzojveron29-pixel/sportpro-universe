import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  FileText,
  Image as ImageIcon,
  Link2,
  Mail,
  Plus,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import { ALL_ROLES } from '../../../data/catalog';
import { getAx02RoleProfile, inferDefaultAx02RoleForBaseRole } from '../../../data/athlonixRoleCatalog';
import { formatMembershipRemaining } from '../../../lib/membershipUtils';
import { isActivityRegistrationApprover } from '../../../lib/roleCapabilityMatrix';
import {
  fetchServerRegistrations,
  reviewServerRegistration,
  type ServerRegistrationItem,
} from '../../../lib/registrationClient';
import { ReceiptPreviewModal, type ReceiptPreviewTarget } from '../../ReceiptPreviewModal';
import { SportProRole } from '../../../types/sportpro';
import {
  CentralPersonProfileKind,
  CentralPersonRecord,
  JoinRequestRecord,
  PersonInvitationRecord,
  PersonPrivateDossier,
  findDuplicatePerson,
  isStaffRosterRole,
} from '../../../lib/personasFirestore';

interface RequestsAndInvitesPanelProps {
  persons: CentralPersonRecord[];
  dossiers: Record<string, PersonPrivateDossier>;
  joinRequests: JoinRequestRecord[];
  invitations: PersonInvitationRecord[];
  availableCategories: string[];
  availableDisciplines: string[];
  onApproveJoinRequest: (
    requestId: string
  ) => Promise<{ linkedPerson?: CentralPersonRecord; mergedExisting?: boolean }>;
  onRejectJoinRequest: (requestId: string) => Promise<unknown>;
  onSubmitJoinRequest: (draft: {
    fullName: string;
    dni: string;
    email?: string;
    phone?: string;
    requestedRole: SportProRole;
    ax02RoleCode?: string;
    ax02RoleTitle?: string;
    professionalLicense?: string;
    expiresAtISO?: string;
    sedeName?: string;
    profileKind: CentralPersonProfileKind;
    discipline: string;
    categoryName: string;
    isMinor: boolean;
    guardianName?: string;
    guardianPhone?: string;
    note: string;
  }) => Promise<JoinRequestRecord>;
  onCreateInvitation: (draft: {
    inviteeName: string;
    email: string;
    targetRole: SportProRole;
    ax02RoleCode?: string;
    ax02RoleTitle?: string;
    profileKind: CentralPersonProfileKind;
    discipline: string;
    categoryName: string;
    personId?: string;
    note?: string;
  }) => Promise<PersonInvitationRecord>;
  onUpdateInvitationStatus: (
    inviteId: string,
    status: PersonInvitationRecord['status'],
    acceptedByUid?: string
  ) => Promise<void>;
  onToast: (msg: string) => void;
}

const PROFILE_KIND_OPTIONS: CentralPersonProfileKind[] = [
  'Deportista',
  'Socio Gym',
  'Cuerpo Técnico',
  'Staff Salud',
  'Directivo / Admin',
  'Padre/Tutor',
];

export const RequestsAndInvitesPanel: React.FC<RequestsAndInvitesPanelProps> = ({
  persons,
  dossiers,
  joinRequests,
  invitations,
  availableCategories,
  availableDisciplines,
  onApproveJoinRequest,
  onRejectJoinRequest,
  onSubmitJoinRequest,
  onCreateInvitation,
  onUpdateInvitationStatus,
  onToast,
}) => {
  const {
    user,
    effectiveRole,
    simulatedRole,
    activeMembership,
    activeInstitution,
    activeOrgProfile,
    theme,
    addNotification,
    logAudit,
    refreshPendingRegistrationsCount,
  } = useSportPro();
  const isDark = theme === 'dark';
  const isStaff = isStaffRosterRole(effectiveRole);
  const canReviewRegistrations = isActivityRegistrationApprover(effectiveRole, simulatedRole ? undefined : activeMembership?.ax02RoleCode);

  const [serverRegs, setServerRegs] = useState<ServerRegistrationItem[]>([]);
  const registrationLoadRef = useRef(0);
  const [syncError, setSyncError] = useState('');
  const [statusFilter, setStatusFilter] = useState('Todas');
  const [institutionFilter, setInstitutionFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [searchFilter, setSearchFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const filteredServerRegs = useMemo(() => serverRegs.filter((r) =>
    (statusFilter === 'Todas' || r.status === statusFilter) &&
    (!institutionFilter || r.institutionId === institutionFilter) &&
    (!dateFilter || r.createdAtISO.slice(0, 10) === dateFilter) &&
    (!typeFilter || r.institutionMode === typeFilter) &&
    (!searchFilter || `${r.fullName} ${r.email} ${r.dni} ${r.role}`.toLowerCase().includes(searchFilter.toLowerCase()))
  ), [serverRegs, statusFilter, institutionFilter, dateFilter, searchFilter, typeFilter]);
  const [previewTarget, setPreviewTarget] = useState<ReceiptPreviewTarget | null>(null);
  const [busyRegId, setBusyRegId] = useState<string | null>(null);

  const loadServerRegs = useCallback(async () => {
    const request = ++registrationLoadRef.current;
    if (!canReviewRegistrations) { setServerRegs([]); return; }
    try {
      const list = await fetchServerRegistrations(effectiveRole === 'Superadmin' ? undefined : activeInstitution.id);
      if (request !== registrationLoadRef.current) return;
      setServerRegs(list);
      setSyncError('');
    } catch (error) {
      if (request !== registrationLoadRef.current) return;
      setSyncError(error instanceof Error ? error.message : 'No se pudieron sincronizar las solicitudes.');
    }
  }, [canReviewRegistrations, effectiveRole, activeInstitution.id]);

  useEffect(() => {
    setServerRegs([]);
    void loadServerRegs();
  }, [loadServerRegs]);

  useEffect(() => {
    const onUpdate = () => void loadServerRegs();
    window.addEventListener('sportpro-registrations-updated', onUpdate);
    return () => window.removeEventListener('sportpro-registrations-updated', onUpdate);
  }, [loadServerRegs]);

  // Join Request Form state
  const [reqName, setReqName] = useState('');
  const [reqDni, setReqDni] = useState('');
  const [reqEmail, setReqEmail] = useState('');
  const [reqRole, setReqRole] = useState<SportProRole>(activeOrgProfile.adaptedRoles.at(-1)?.baseRole || 'Atleta/Deportista');
  const [reqAx02RoleCode, setReqAx02RoleCode] = useState<string>(
    activeOrgProfile.adaptedRoles.at(-1)?.ax02Code ||
      inferDefaultAx02RoleForBaseRole(
        activeOrgProfile.adaptedRoles.at(-1)?.baseRole || 'Atleta/Deportista',
        activeOrgProfile.sectorId
      ).code
  );
  const [reqKind, setReqKind] = useState<CentralPersonProfileKind>('Deportista');
  const [reqDiscipline, setReqDiscipline] = useState(availableDisciplines[0] || activeOrgProfile.defaultDisciplinesOrServices[0] || 'General');
  const [reqCategory, setReqCategory] = useState(availableCategories[0] || activeOrgProfile.defaultCategories[0] || 'General');
  const [reqIsMinor, setReqIsMinor] = useState(activeOrgProfile.minorProtectionDefault === 'primary_minor_scope');
  const [reqGuardianName, setReqGuardianName] = useState('');
  const [reqGuardianPhone, setReqGuardianPhone] = useState('');
  const [reqNote, setReqNote] = useState('');

  // Invitation Form state
  const [invName, setInvName] = useState('');
  const [invEmail, setInvEmail] = useState('');
  const [invRole, setInvRole] = useState<SportProRole>('Atleta/Deportista');
  const [invAx02RoleCode, setInvAx02RoleCode] = useState<string>(
    inferDefaultAx02RoleForBaseRole('Atleta/Deportista', activeOrgProfile.sectorId).code
  );
  const [invKind, setInvKind] = useState<CentralPersonProfileKind>('Deportista');
  const [invDiscipline, setInvDiscipline] = useState(availableDisciplines[0] || 'Fútbol');
  const [invCategory, setInvCategory] = useState(availableCategories[0] || 'Sub-20 / Reserva');
  const [invPersonId, setInvPersonId] = useState('');
  const [invNote, setInvNote] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const pendingCount = useMemo(
    () =>
      serverRegs.filter((r) => ['Pendiente', 'En revisión', 'Requiere corrección'].includes(r.status)).length +
      joinRequests.filter((r) => r.status === 'Pendiente').length,
    [serverRegs, joinRequests]
  );

  const activeInvitesCount = useMemo(
    () => invitations.filter((i) => i.status === 'pending').length,
    [invitations]
  );

  const handleReviewServerReg = async (
    reg: ServerRegistrationItem,
    decision: 'Aprobado' | 'Rechazado' | 'En revisión' | 'Requiere corrección'
  ) => {
    if (busyRegId) return;
    setBusyRegId(reg.id);
    try {
      const note = decision === 'Rechazado' || decision === 'Requiere corrección'
        ? window.prompt('Indicá el motivo para el solicitante:')?.trim() : undefined;
      if ((decision === 'Rechazado' || decision === 'Requiere corrección') && !note) return;
      const updated = await reviewServerRegistration(reg.id, decision, note);
      setServerRegs((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      await refreshPendingRegistrationsCount();
      if (decision === 'Aprobado') {
        addNotification({
          title: `Alta aprobada: ${updated.fullName}`,
          body: `${updated.membershipPlanName} (${updated.membershipDurationLabel}) activada.`,
          level: 'info',
          moduleId: 'aprobacion_usuarios',
        });
        logAudit(
          'Aprobación de Usuario y Membresía',
          'aprobacion_usuarios',
          `${updated.fullName} aprobado (${updated.membershipPlanName}).`
        );
        onToast(`${updated.fullName} aprobado. Comenzó a correr su membresía (${updated.membershipDurationLabel}).`);
      } else if (decision === 'Rechazado') {
        logAudit('Rechazo de Solicitud', 'aprobacion_usuarios', `Solicitud de ${updated.fullName} rechazada.`);
        onToast(`Solicitud de ${updated.fullName} rechazada.`);
      } else onToast(`Solicitud marcada: ${decision}.`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'No se pudo procesar la revisión.');
    } finally {
      setBusyRegId(null);
    }
  };

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqName.trim() || !reqDni.trim()) {
      onToast('Completá nombre y DNI para registrar la solicitud.');
      return;
    }
    if (reqIsMinor && (!reqGuardianName.trim() || !reqGuardianPhone.trim())) {
      onToast('Para solicitudes de menores es obligatorio informar responsable legal y teléfono.');
      return;
    }
    const ax02Prof = reqAx02RoleCode ? getAx02RoleProfile(reqAx02RoleCode) : null;
    const created = await onSubmitJoinRequest({
      fullName: reqName.trim(),
      dni: reqDni.trim(),
      email: reqEmail.trim() || undefined,
      requestedRole: reqRole,
      ax02RoleCode: reqAx02RoleCode || undefined,
      ax02RoleTitle: ax02Prof?.title,
      profileKind: reqKind,
      discipline: reqDiscipline,
      categoryName: reqCategory,
      isMinor: reqIsMinor,
      guardianName: reqIsMinor ? reqGuardianName.trim() : undefined,
      guardianPhone: reqIsMinor ? reqGuardianPhone.trim() : undefined,
      note: reqNote.trim() || `Solicitud de ingreso (${reqAx02RoleCode || reqRole})`,
    });
    logAudit(
      'Solicitud de Ingreso Registrada',
      'aprobacion_usuarios',
      `Solicitud ${created.id} para ${created.fullName} (${created.ax02RoleCode || created.requestedRole})`
    );
    setReqName('');
    setReqDni('');
    setReqEmail('');
    setReqNote('');
    setReqGuardianName('');
    setReqGuardianPhone('');
    onToast('Solicitud registrada en Firestore para revisión.');
  };

  const handleApprove = async (req: JoinRequestRecord) => {
    const res = await onApproveJoinRequest(req.id);
    addNotification({
      title: res.mergedExisting
        ? `Unificado con ${res.linkedPerson?.fullName}`
        : `Alta aprobada: ${req.fullName}`,
      body: res.mergedExisting
        ? 'Solicitud aprobada y vinculada al legajo central existente sin duplicados.'
        : `${req.requestedRole} · ${req.categoryName}`,
      level: 'info',
      moduleId: 'aprobacion_usuarios',
    });
    logAudit(
      'Aprobación de Usuario',
      'aprobacion_usuarios',
      `${req.fullName} aprobado como ${req.requestedRole} · ${res.mergedExisting ? 'Vinculado a persona existente' : 'Nueva persona creada'}`
    );
    onToast(
      res.mergedExisting
        ? 'Persona existente actualizada sin crear duplicados.'
        : 'Persona incorporada al Padrón Central.'
    );
  };

  const handleReject = async (req: JoinRequestRecord) => {
    await onRejectJoinRequest(req.id);
    logAudit('Rechazo de Solicitud', 'aprobacion_usuarios', `Solicitud de ${req.fullName} rechazada.`);
    onToast('Solicitud marcada como rechazada.');
  };

  const handleCreateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invName.trim() || !invEmail.trim()) {
      onToast('Ingresá nombre y email del destinatario.');
      return;
    }
    const invAx02 = invAx02RoleCode ? getAx02RoleProfile(invAx02RoleCode) : null;
    const inv = await onCreateInvitation({
      inviteeName: invName.trim(),
      email: invEmail.trim(),
      targetRole: invRole,
      ax02RoleCode: invAx02RoleCode || undefined,
      ax02RoleTitle: invAx02?.title,
      profileKind: invKind,
      discipline: invDiscipline,
      categoryName: invCategory,
      personId: invPersonId || undefined,
      note: invNote.trim() || undefined,
    });
    logAudit(
      'Invitación por Rol Emitida',
      'personas',
      `Código ${inv.inviteCode} enviado a ${inv.inviteeName} (${inv.ax02RoleCode || inv.targetRole})`
    );
    setInvName('');
    setInvEmail('');
    setInvPersonId('');
    setInvNote('');
    onToast(`Invitación ${inv.inviteCode} creada y guardada.`);
  };

  const handleCopyInvite = (inv: PersonInvitationRecord) => {
    const link = `${window.location.origin}/?inst=${activeInstitution.code}&invite=${inv.inviteCode}`;
    navigator.clipboard?.writeText(link).catch(() => undefined);
    setCopiedId(inv.id);
    setTimeout(() => setCopiedId(null), 1800);
    onToast(`Enlace de invitación ${inv.inviteCode} copiado.`);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
      {/* Left: Join Requests Queue (Aprobación de Usuarios) */}
      <div
        className={`p-5 rounded-2xl border space-y-4 ${
          isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-display font-bold flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-emerald-400" />
              <span>Solicitudes de Registro & Aprobaciones</span>
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Detección automática de duplicados contra el Padrón Central antes de aprobar.
            </p>
          </div>
          <span className="font-mono text-xs font-semibold text-amber-400 tabular-nums">
            {pendingCount} pendientes
          </span>
        </div>

        {/* New Join Request Form */}
        <form
          onSubmit={handleCreateRequest}
          className={`p-3.5 rounded-xl border space-y-2.5 text-xs ${
            isDark ? 'bg-[#0B0E14] border-white/[0.06]' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <p className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
            <Plus className="w-3.5 h-3.5 text-rose-500" />
            <span>Nueva Solicitud de Alta / Vinculación</span>
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              value={reqName}
              onChange={(e) => setReqName(e.target.value)}
              placeholder="Nombre completo *"
              className={`px-2.5 py-1.5 rounded-lg border outline-none ${
                isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-300'
              }`}
            />
            <input
              type="text"
              value={reqDni}
              onChange={(e) => setReqDni(e.target.value)}
              placeholder="DNI *"
              className={`px-2.5 py-1.5 rounded-lg border font-mono outline-none ${
                isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-300'
              }`}
            />
            <input
              type="email"
              value={reqEmail}
              onChange={(e) => setReqEmail(e.target.value)}
              placeholder="Email"
              className={`px-2.5 py-1.5 rounded-lg border outline-none ${
                isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-300'
              }`}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select
              value={
                activeOrgProfile.adaptedRoles.some(
                  (r) => (r.ax02Code || '') === reqAx02RoleCode && r.baseRole === reqRole
                )
                  ? `${reqRole}::${reqAx02RoleCode}`
                  : `${reqRole}::STD`
              }
              onChange={(e) => {
                const [roleVal, codeVal] = e.target.value.split('::');
                const nextRole = roleVal as SportProRole;
                setReqRole(nextRole);
                setReqAx02RoleCode(
                  codeVal && codeVal !== 'STD'
                    ? codeVal
                    : inferDefaultAx02RoleForBaseRole(nextRole, activeOrgProfile.sectorId).code
                );
              }}
              className={`px-2.5 py-1.5 rounded-lg border outline-none ${
                isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-300'
              }`}
            >
              {activeOrgProfile.adaptedRoles.map((r) => (
                <option key={`req-${r.ax02Code || r.baseRole}-${r.displayLabel}`} value={`${r.baseRole}::${r.ax02Code || ''}`}>
                  {r.displayLabel} ({r.baseRole})
                </option>
              ))}
              {ALL_ROLES.filter((r) => r !== 'Superadmin').map((r) => (
                <option key={r} value={`${r}::STD`}>
                  Estándar · {r}
                </option>
              ))}
            </select>
            <select
              value={reqKind}
              onChange={(e) => setReqKind(e.target.value as CentralPersonProfileKind)}
              className={`px-2.5 py-1.5 rounded-lg border outline-none ${
                isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-300'
              }`}
            >
              {PROFILE_KIND_OPTIONS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
            <select
              value={reqCategory}
              onChange={(e) => setReqCategory(e.target.value)}
              className={`px-2.5 py-1.5 rounded-lg border outline-none ${
                isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-300'
              }`}
            >
              {availableCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-[11px] cursor-pointer">
              <input
                type="checkbox"
                checked={reqIsMinor}
                onChange={(e) => setReqIsMinor(e.target.checked)}
                className="accent-rose-500"
              />
              <span>Es menor de 18 años (requiere responsable legal)</span>
            </label>
            <select
              value={reqDiscipline}
              onChange={(e) => setReqDiscipline(e.target.value)}
              className={`px-2.5 py-1 rounded-lg border text-[11px] outline-none ${
                isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-300'
              }`}
            >
              {availableDisciplines.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          {reqIsMinor && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={reqGuardianName}
                onChange={(e) => setReqGuardianName(e.target.value)}
                placeholder="Nombre del Padre/Madre/Tutor"
                className={`px-2.5 py-1.5 rounded-lg border outline-none ${
                  isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-300'
                }`}
              />
              <input
                type="text"
                value={reqGuardianPhone}
                onChange={(e) => setReqGuardianPhone(e.target.value)}
                placeholder="Teléfono del Responsable"
                className={`px-2.5 py-1.5 rounded-lg border outline-none ${
                  isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-300'
                }`}
              />
            </div>
          )}
          <div className="flex gap-2">
            <input
              type="text"
              value={reqNote}
              onChange={(e) => setReqNote(e.target.value)}
              placeholder="Observación o referencia de pase/categoría..."
              className={`flex-1 px-2.5 py-1.5 rounded-lg border outline-none ${
                isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-300'
              }`}
            />
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-600 text-white font-semibold cursor-pointer shrink-0"
            >
              Enviar Solicitud
            </button>
          </div>
        </form>

        {/* Requests List */}
        <div className="flex flex-wrap gap-2 text-xs pb-2">
          <input aria-label="Buscar solicitud" placeholder="Nombre, correo, DNI o rol" value={searchFilter} onChange={e => setSearchFilter(e.target.value)} className="rounded-lg border px-2 py-1" />
          <select aria-label="Estado" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="rounded-lg border px-2 py-1">
            {['Todas', 'Pendiente', 'En revisión', 'Requiere corrección', 'Aprobado', 'Rechazado'].map(s => <option key={s}>{s}</option>)}
          </select>
          {effectiveRole === 'Superadmin' && <select aria-label="Institución" value={institutionFilter} onChange={e => setInstitutionFilter(e.target.value)} className="rounded-lg border px-2 py-1">
            <option value="">Todas las instituciones</option>
            {[...new Map(serverRegs.map(r => [r.institutionId, r.institutionName || r.institutionId])).entries()].map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>}
          <input aria-label="Fecha de registro" type="date" value={dateFilter} onChange={e => setDateFilter(e.target.value)} className="rounded-lg border px-2 py-1" />
          <select aria-label="Tipo de registro" value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="rounded-lg border px-2 py-1">
            <option value="">Todos los tipos</option><option value="join">Unirse</option><option value="create">Crear institución</option>
          </select>
        </div>
        <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
          {syncError && <p role="alert" className="text-sm text-amber-500">{syncError}</p>}
          {filteredServerRegs.map((reg) => {
            const isBusy = busyRegId === reg.id;
            const remaining =
              reg.status === 'Aprobado' && reg.membershipExpiresAtISO
                ? formatMembershipRemaining(reg.membershipExpiresAtISO)
                : null;
            return (
              <div
                key={reg.id}
                className={`p-3.5 rounded-xl border space-y-2 text-xs ${
                  isDark
                    ? 'bg-[#0B0E14] border-sky-500/25'
                    : 'bg-slate-50 border-sky-200'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold">{reg.fullName}</span>
                      <span className="text-slate-400">·</span>
                      <span className="font-mono text-rose-400">DNI {reg.dni}</span>
                      <span className="text-slate-400">·</span>
                      <span className="font-mono text-[10px] text-slate-400">{reg.officialId}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {reg.roleLabel || reg.role} · {reg.email}
                      {reg.disciplines?.length ? ` · ${reg.disciplines.join(', ')}` : ''}
                      {reg.assignedProfessorName ? ` · Prof. a cargo: ${reg.assignedProfessorName}` : ''}
                    </p>
                  </div>
                  <span
                    className={`font-mono text-[11px] font-semibold ${
                      reg.status === 'Aprobado'
                        ? 'text-emerald-400'
                        : reg.status === 'Rechazado'
                        ? 'text-rose-400'
                        : 'text-amber-400'
                    }`}
                  >
                    {reg.status}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg bg-slate-900/50 border border-white/[0.06]">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="font-semibold text-emerald-400">{reg.membershipPlanName}</span>
                    <span className="text-slate-400">·</span>
                    <span className="font-mono">{reg.membershipDurationLabel}</span>
                    {remaining && remaining.valid && (
                      <span className="inline-flex items-center gap-1 font-mono text-sky-400 ml-1">
                        <Clock className="w-3 h-3" />
                        <span>{remaining.compactLabel}</span>
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewTarget({
                        fullName: reg.fullName,
                        receiptUrl: reg.receiptUrl,
                        receiptName: reg.receiptName,
                        receiptKind: reg.receiptKind,
                        membershipPlanName: reg.membershipPlanName,
                        membershipDurationLabel: reg.membershipDurationLabel,
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-sky-300 font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    {reg.receiptKind === 'image' ? (
                      <ImageIcon className="w-3.5 h-3.5" />
                    ) : (
                      <FileText className="w-3.5 h-3.5" />
                    )}
                    <Eye className="w-3 h-3" />
                    <span>Ver Comprobante</span>
                  </button>
                </div>

                {['Pendiente', 'En revisión', 'Requiere corrección'].includes(reg.status) && canReviewRegistrations && (
                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    <button type="button" disabled={isBusy} onClick={() => void handleReviewServerReg(reg, 'En revisión')} className="px-2.5 py-1 rounded-lg bg-slate-500/15 font-semibold">En revisión</button>
                    <button type="button" disabled={isBusy} onClick={() => void handleReviewServerReg(reg, 'Requiere corrección')} className="px-2.5 py-1 rounded-lg bg-amber-500/15 font-semibold">Pedir corrección</button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleReviewServerReg(reg, 'Rechazado')}
                      className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Rechazar</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleReviewServerReg(reg, 'Aprobado')}
                      className="px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{isBusy ? 'Procesando...' : 'Aprobar y Activar'}</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          {serverRegs.length === 0 && joinRequests.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6">
              No hay solicitudes registradas en esta institución.
            </p>
          ) : (
            joinRequests.map((req) => {
              const dup = findDuplicatePerson(persons, dossiers, {
                dni: req.dni,
                email: req.email,
                fullName: req.fullName,
                categoryName: req.categoryName,
              });
              return (
                <div
                  key={req.id}
                  className={`p-3.5 rounded-xl border space-y-2 text-xs ${
                    isDark ? 'bg-[#0B0E14] border-white/[0.06]' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold">{req.fullName}</span>
                        <span className="text-slate-400">·</span>
                        <span className="font-mono text-rose-400">DNI {req.dni}</span>
                        {req.isMinor && (
                          <span className="text-[10px] font-mono text-amber-400 flex items-center gap-0.5">
                            · <ShieldAlert className="w-3 h-3" /> Menor
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {req.ax02RoleCode ? `${req.ax02RoleCode} (${req.ax02RoleTitle || req.requestedRole})` : req.requestedRole} · {req.discipline} · {req.categoryName}
                      </p>
                      <p className="text-[11px] text-slate-300 mt-1">{req.note}</p>
                    </div>
                    <span
                      className={`font-mono text-[11px] font-semibold ${
                        req.status === 'Aprobado'
                          ? 'text-emerald-400'
                          : req.status === 'Rechazado'
                          ? 'text-rose-400'
                          : 'text-amber-400'
                      }`}
                    >
                      {req.status}
                    </span>
                  </div>

                  {dup && req.status === 'Pendiente' && (
                    <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-300 flex items-center gap-2">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Coincidencia central con <strong>{dup.person.fullName}</strong> ({dup.person.legajoCode}). Al aprobar se actualizará sin duplicar.
                      </span>
                    </div>
                  )}

                  {req.status === 'Pendiente' && isStaff && (
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => void handleReject(req)}
                        className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Rechazar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleApprove(req)}
                        className="px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{dup ? 'Aprobar y Unificar' : 'Aprobar Alta'}</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Right: Role-Scoped Invitations */}
      <div
        className={`p-5 rounded-2xl border space-y-4 ${
          isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-display font-bold flex items-center gap-2">
              <Mail className="w-4 h-4 text-sky-400" />
              <span>Invitaciones por Rol & Enlaces Seguros</span>
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Emite invitaciones con código único y rol asignado para {activeInstitution.name}.
            </p>
          </div>
          <span className="font-mono text-xs font-semibold text-sky-400 tabular-nums">
            {activeInvitesCount} activas
          </span>
        </div>

        {isStaff ? (
          <form
            onSubmit={handleCreateInvite}
            className={`p-3.5 rounded-xl border space-y-2.5 text-xs ${
              isDark ? 'bg-[#0B0E14] border-white/[0.06]' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <p className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
              <UserPlus className="w-3.5 h-3.5 text-sky-400" />
              <span>Emitir Invitación Institucional</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={invName}
                onChange={(e) => setInvName(e.target.value)}
                placeholder="Nombre del invitado *"
                className={`px-2.5 py-1.5 rounded-lg border outline-none ${
                  isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-300'
                }`}
              />
              <input
                type="email"
                value={invEmail}
                onChange={(e) => setInvEmail(e.target.value)}
                placeholder="Email institucional / personal *"
                className={`px-2.5 py-1.5 rounded-lg border outline-none ${
                  isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-300'
                }`}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={
                  activeOrgProfile.adaptedRoles.some(
                    (r) => (r.ax02Code || '') === invAx02RoleCode && r.baseRole === invRole
                  )
                    ? `${invRole}::${invAx02RoleCode}`
                    : `${invRole}::STD`
                }
                onChange={(e) => {
                  const [roleVal, codeVal] = e.target.value.split('::');
                  const nextRole = roleVal as SportProRole;
                  setInvRole(nextRole);
                  setInvAx02RoleCode(
                    codeVal && codeVal !== 'STD'
                      ? codeVal
                      : inferDefaultAx02RoleForBaseRole(nextRole, activeOrgProfile.sectorId).code
                  );
                }}
                className={`px-2.5 py-1.5 rounded-lg border outline-none ${
                  isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-300'
                }`}
              >
                {activeOrgProfile.adaptedRoles.map((r) => (
                  <option key={`inv-${r.ax02Code || r.baseRole}-${r.displayLabel}`} value={`${r.baseRole}::${r.ax02Code || ''}`}>
                    {r.displayLabel} ({r.baseRole})
                  </option>
                ))}
                {ALL_ROLES.filter((r) => r !== 'Superadmin').map((r) => (
                  <option key={r} value={`${r}::STD`}>
                    Estándar · {r}
                  </option>
                ))}
              </select>
              <select
                value={invKind}
                onChange={(e) => setInvKind(e.target.value as CentralPersonProfileKind)}
                className={`px-2.5 py-1.5 rounded-lg border outline-none ${
                  isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-300'
                }`}
              >
                {PROFILE_KIND_OPTIONS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
              <select
                value={invCategory}
                onChange={(e) => setInvCategory(e.target.value)}
                className={`px-2.5 py-1.5 rounded-lg border outline-none ${
                  isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-300'
                }`}
              >
                {availableCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                value={invPersonId}
                onChange={(e) => setInvPersonId(e.target.value)}
                className={`px-2.5 py-1.5 rounded-lg border outline-none ${
                  isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-300'
                }`}
              >
                <option value="">Nueva persona (crear al aceptar)</option>
                {persons.map((p) => (
                  <option key={p.id} value={p.id}>
                    Vincular a {p.fullName} ({p.legajoCode})
                  </option>
                ))}
              </select>
              <select
                value={invDiscipline}
                onChange={(e) => setInvDiscipline(e.target.value)}
                className={`px-2.5 py-1.5 rounded-lg border outline-none ${
                  isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-300'
                }`}
              >
                {availableDisciplines.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={invNote}
                onChange={(e) => setInvNote(e.target.value)}
                placeholder="Mensaje opcional para la invitación..."
                className={`flex-1 px-2.5 py-1.5 rounded-lg border outline-none ${
                  isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-300'
                }`}
              />
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold cursor-pointer shrink-0"
              >
                Generar Invitación
              </button>
            </div>
          </form>
        ) : (
          <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-[11px] text-amber-300 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              Solo Staff autorizado o Dirección puede generar nuevas invitaciones institucionales.
            </span>
          </div>
        )}

        {/* Invitations List */}
        <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
          {invitations.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6">
              Aún no se emitieron invitaciones en esta institución.
            </p>
          ) : (
            invitations.map((inv) => (
              <div
                key={inv.id}
                className={`p-3.5 rounded-xl border space-y-2 text-xs ${
                  isDark ? 'bg-[#0B0E14] border-white/[0.06]' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono font-bold text-sky-400">{inv.inviteCode}</span>
                      <span className="text-slate-400">·</span>
                      <span className="font-semibold">{inv.inviteeName}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {inv.email} · {inv.ax02RoleCode ? `${inv.ax02RoleCode} (${inv.ax02RoleTitle || inv.targetRole})` : inv.targetRole} · {inv.categoryName} · Expira {inv.expiresAtISO}
                    </p>
                  </div>
                  <span
                    className={`font-mono text-[11px] font-semibold ${
                      inv.status === 'accepted'
                        ? 'text-emerald-400'
                        : inv.status === 'revoked'
                        ? 'text-rose-400'
                        : 'text-sky-400'
                    }`}
                  >
                    {inv.status === 'pending'
                      ? 'Pendiente'
                      : inv.status === 'accepted'
                      ? 'Aceptada'
                      : 'Revocada'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2">
                  {inv.status === 'pending' && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleCopyInvite(inv)}
                        className="px-2.5 py-1 rounded-lg border border-sky-500/30 bg-sky-500/10 text-sky-400 font-medium flex items-center gap-1 cursor-pointer"
                      >
                        {copiedId === inv.id ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedId === inv.id ? 'Copiado' : 'Copiar Enlace'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void onUpdateInvitationStatus(inv.id, 'accepted', user?.uid || 'member')
                        }
                        className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Link2 className="w-3.5 h-3.5" />
                        <span>Canjear</span>
                      </button>
                      {isStaff && (
                        <button
                          type="button"
                          onClick={() => void onUpdateInvitationStatus(inv.id, 'revoked')}
                          className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-400 font-semibold cursor-pointer"
                        >
                          Revocar
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
      <ReceiptPreviewModal
        target={previewTarget}
        onClose={() => setPreviewTarget(null)}
        isDark={isDark}
      />
    </div>
  );
};
