import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  FileText,
  Image as ImageIcon,
  Link2,
  Mail,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import { useSportPro } from '../../context/SportProContext';
import { playResponderPing } from '../../lib/audio';
import { isActivityRegistrationApprover } from '../../lib/roleCapabilityMatrix';
import { formatMembershipRemaining } from '../../lib/membershipUtils';
import {
  fetchServerRegistrations,
  reviewServerRegistration,
  type ServerRegistrationItem,
} from '../../lib/registrationClient';
import { ReceiptPreviewModal, type ReceiptPreviewTarget } from '../ReceiptPreviewModal';
import {
  findDuplicatePerson,
  isStaffRosterRole,
  useCentralPersonasRegistry,
} from '../../lib/personasFirestore';

interface QuickUserApprovalsModalProps {
  open: boolean;
  onClose: () => void;
}

export const QuickUserApprovalsModal: React.FC<QuickUserApprovalsModalProps> = ({
  open,
  onClose,
}) => {
  const {
    activeInstitution,
    user,
    effectiveRole,
    simulatedRole,
    activeMembership,
    theme,
    moduleItems,
    addNotification,
    logAudit,
    navigateTo,
    refreshPendingRegistrationsCount,
  } = useSportPro();

  const isDark = theme === 'dark';
  const canReviewRegistrations = isActivityRegistrationApprover(effectiveRole, simulatedRole ? undefined : activeMembership?.ax02RoleCode);
  const isStaff =
    isActivityRegistrationApprover(
      effectiveRole,
      simulatedRole ? undefined : activeMembership?.ax02RoleCode
    ) || isStaffRosterRole(effectiveRole);
  const registry = useCentralPersonasRegistry(
    activeInstitution.id,
    user,
    effectiveRole,
    moduleItems
  );

  const [serverRegs, setServerRegs] = useState<ServerRegistrationItem[]>([]);
  const registrationLoadRef = useRef(0);
  const [previewTarget, setPreviewTarget] = useState<ReceiptPreviewTarget | null>(null);
  const [tab, setTab] = useState<'pendientes' | 'todas' | 'invitaciones'>('pendientes');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadServerRegs = useCallback(async () => {
    const request = ++registrationLoadRef.current;
    if (!open || !canReviewRegistrations) { setServerRegs([]); return; }
    try {
      const list = await fetchServerRegistrations(effectiveRole === 'Superadmin' ? undefined : activeInstitution.id);
      if (request !== registrationLoadRef.current) return;
      setServerRegs(list);
    } catch (error) {
      if (request !== registrationLoadRef.current) return;
      setFeedback(error instanceof Error ? error.message : 'No se pudieron sincronizar las solicitudes.');
    }
  }, [open, canReviewRegistrations, effectiveRole, activeInstitution.id]);

  useEffect(() => {
    setServerRegs([]);
    void loadServerRegs();
  }, [loadServerRegs]);

  useEffect(() => {
    if (!open) return;
    const onUpdate = () => void loadServerRegs();
    window.addEventListener('sportpro-registrations-updated', onUpdate);
    return () => window.removeEventListener('sportpro-registrations-updated', onUpdate);
  }, [open, loadServerRegs]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !previewTarget) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, previewTarget]);

  const pendingServerRegs = useMemo(
    () => serverRegs.filter((r) => ['Pendiente', 'En revisión', 'Requiere corrección'].includes(r.status)),
    [serverRegs]
  );

  const pendingRequests = useMemo(
    () => registry.joinRequests.filter((r) => r.status === 'Pendiente'),
    [registry.joinRequests]
  );

  const totalPendingCount = pendingServerRegs.length + pendingRequests.length;
  const totalAllCount = serverRegs.length + registry.joinRequests.length;

  const activeInvitations = useMemo(
    () => registry.invitations.filter((i) => i.status === 'pending'),
    [registry.invitations]
  );

  const filteredServerRegs = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base = tab === 'pendientes' ? pendingServerRegs : serverRegs;
    if (!q) return base;
    return base.filter(
      (r) =>
        r.fullName.toLowerCase().includes(q) ||
        r.dni.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.membershipPlanName.toLowerCase().includes(q) ||
        r.role.toLowerCase().includes(q)
    );
  }, [tab, pendingServerRegs, serverRegs, search]);

  const filteredRequests = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base = tab === 'pendientes' ? pendingRequests : registry.joinRequests;
    if (!q) return base;
    return base.filter(
      (r) =>
        r.fullName.toLowerCase().includes(q) ||
        r.dni.toLowerCase().includes(q) ||
        r.categoryName.toLowerCase().includes(q) ||
        r.requestedRole.toLowerCase().includes(q)
    );
  }, [tab, pendingRequests, registry.joinRequests, search]);

  const filteredInvitations = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return registry.invitations;
    return registry.invitations.filter(
      (i) =>
        i.inviteeName.toLowerCase().includes(q) ||
        i.email.toLowerCase().includes(q) ||
        i.inviteCode.toLowerCase().includes(q)
    );
  }, [registry.invitations, search]);

  const handleReviewServerReg = async (
    reg: ServerRegistrationItem,
    decision: 'Aprobado' | 'Rechazado' | 'En revisión' | 'Requiere corrección'
  ) => {
    if (busyId) return;
    setBusyId(reg.id);
    try {
      const note = decision === 'Rechazado' || decision === 'Requiere corrección'
        ? window.prompt('Indicá el motivo para el solicitante:')?.trim() : undefined;
      if ((decision === 'Rechazado' || decision === 'Requiere corrección') && !note) return;
      const updated = await reviewServerRegistration(reg.id, decision, note);
      setServerRegs((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      await refreshPendingRegistrationsCount();
      if (decision === 'Aprobado') {
        playResponderPing();
        addNotification({
          title: `Usuario aprobado: ${updated.fullName}`,
          body: `${updated.membershipPlanName} (${updated.membershipDurationLabel}) iniciada automáticamente.`,
          level: 'info',
          moduleId: 'aprobacion_usuarios',
        });
        logAudit(
          'Aprobación de Usuario y Membresía',
          'aprobacion_usuarios',
          `${updated.fullName} aprobado (${updated.membershipPlanName}, vence ${updated.membershipExpiresAtISO || ''}).`
        );
        setFeedback(
          `${updated.fullName} aprobado. Membresía ${updated.membershipPlanName} (${updated.membershipDurationLabel}) ya está corriendo.`
        );
      } else if (decision === 'Rechazado') {
        logAudit(
          'Rechazo de Registro',
          'aprobacion_usuarios',
          `Solicitud de ${updated.fullName} rechazada.`
        );
        setFeedback(`Solicitud de ${updated.fullName} marcada como rechazada.`);
      } else setFeedback(`Solicitud marcada: ${decision}.`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'No se pudo procesar la solicitud.');
    } finally {
      setBusyId(null);
    }
  };

  const handleApprove = async (reqId: string) => {
    const req = registry.joinRequests.find((r) => r.id === reqId);
    if (!req || busyId) return;
    setBusyId(reqId);
    try {
      const res = await registry.reviewJoinRequest(reqId, 'Aprobado');
      playResponderPing();
      addNotification({
        title: res.mergedExisting
          ? `Unificado con ${res.linkedPerson?.fullName}`
          : `Usuario aprobado: ${req.fullName}`,
        body: `${req.requestedRole} · ${req.categoryName}`,
        level: 'info',
        moduleId: 'aprobacion_usuarios',
      });
      logAudit(
        'Aprobación Rápida de Usuario',
        'aprobacion_usuarios',
        `${req.fullName} aprobado como ${req.requestedRole} desde Centro Rápido.`
      );
      setFeedback(
        res.mergedExisting
          ? `${req.fullName} aprobado y vinculado al legajo existente sin duplicados.`
          : `${req.fullName} aprobado e incorporado al Padrón Central.`
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (reqId: string) => {
    const req = registry.joinRequests.find((r) => r.id === reqId);
    if (!req || busyId) return;
    setBusyId(reqId);
    try {
      await registry.reviewJoinRequest(reqId, 'Rechazado');
      logAudit('Rechazo de Solicitud', 'aprobacion_usuarios', `Solicitud de ${req.fullName} rechazada.`);
      setFeedback(`Solicitud de ${req.fullName} marcada como rechazada.`);
    } finally {
      setBusyId(null);
    }
  };

  const handleCopyInvite = (id: string, code: string) => {
    const link = `${window.location.origin}/?inst=${activeInstitution.code}&invite=${code}`;
    navigator.clipboard?.writeText(link).catch(() => undefined);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  if (!open) return null;

  const modalContent = (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center p-3 sm:p-5 bg-slate-950/80"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Aprobación Rápida de Usuarios"
        className={`w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl border shadow-2xl overflow-hidden ${
          isDark
            ? 'bg-[#0F131C] border-white/[0.1] text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* Header */}
        <div
          className={`px-5 py-4 border-b flex items-center justify-between gap-3 ${
            isDark
              ? 'border-white/[0.08] bg-gradient-to-r from-[#161B28] via-[#121722] to-[#111927]'
              : 'border-slate-200 bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-500/35 text-sky-400 flex items-center justify-center shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-sky-400 tabular-nums">
                <span>{activeInstitution.name}</span>
                <span>·</span>
                <span>{totalPendingCount} solicitudes pendientes</span>
                <span>·</span>
                <span>{activeInvitations.length} invitaciones activas</span>
              </div>
              <h2 className="font-display text-base sm:text-lg font-extrabold tracking-tight truncate">
                Aprobación Rápida de Usuarios y Comprobantes
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onClose();
                navigateTo('aprobacion_usuarios');
              }}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                isDark
                  ? 'border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.09] text-slate-200'
                  : 'border-slate-200 bg-white hover:bg-slate-100 text-slate-700'
              }`}
            >
              <span>Gestión Completa</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar ventana de aprobaciones"
              className={`p-2 rounded-xl border cursor-pointer transition-colors ${
                isDark
                  ? 'border-white/[0.1] bg-white/[0.04] hover:bg-rose-500/20 hover:border-rose-500/40 text-slate-300'
                  : 'border-slate-200 bg-white hover:bg-slate-100 text-slate-600'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Controls */}
        <div className="px-5 pt-4 pb-3 border-b border-slate-200/80 dark:border-white/[0.07] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs">
              {(
                [
                  { id: 'pendientes', label: `Pendientes (${totalPendingCount})` },
                  { id: 'todas', label: `Todas (${totalAllCount})` },
                  { id: 'invitaciones', label: `Invitaciones (${registry.invitations.length})` },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`px-3 py-1.5 rounded-xl border font-semibold cursor-pointer transition-colors whitespace-nowrap tabular-nums ${
                    tab === t.id
                      ? 'bg-sky-500 text-slate-950 border-sky-400'
                      : isDark
                      ? 'bg-[#141A26] border-white/[0.08] text-slate-300 hover:text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por nombre, DNI, plan o rol..."
                className={`w-full pl-8 pr-3 py-1.5 rounded-xl border text-xs outline-none ${
                  isDark
                    ? 'bg-[#0B0E14] border-white/[0.1] text-white placeholder:text-slate-500'
                    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400'
                }`}
              />
            </div>
          </div>

          {feedback && (
            <div className="p-2.5 rounded-xl bg-emerald-500/12 border border-emerald-500/35 text-xs text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{feedback}</span>
            </div>
          )}

          {!isStaff && (
            <div className="p-2.5 rounded-xl bg-amber-500/12 border border-amber-500/35 text-xs text-amber-300 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Solo Staff directivo o administración puede aprobar o rechazar ingresos.</span>
            </div>
          )}
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {tab !== 'invitaciones' ? (
            filteredServerRegs.length === 0 && filteredRequests.length === 0 ? (
              <div className="py-10 text-center space-y-2 text-xs text-slate-400">
                <UserCheck className="w-7 h-7 mx-auto text-slate-500" />
                <p className="font-semibold text-slate-300">
                  {tab === 'pendientes'
                    ? 'No hay solicitudes pendientes de aprobación.'
                    : 'No se encontraron solicitudes con ese filtro.'}
                </p>
              </div>
            ) : (
              <>
                {filteredServerRegs.map((reg) => {
                  const isBusy = busyId === reg.id;
                  const remaining =
                    reg.status === 'Aprobado' && reg.membershipExpiresAtISO
                      ? formatMembershipRemaining(reg.membershipExpiresAtISO)
                      : null;

                  return (
                    <div
                      key={reg.id}
                      className={`p-4 rounded-xl border space-y-2.5 text-xs ${
                        isDark
                          ? 'bg-[#0B0E14] border-sky-500/25'
                          : 'bg-slate-50 border-sky-200'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display font-bold text-sm">{reg.fullName}</span>
                            <span className="font-mono text-[11px] text-rose-400 tabular-nums">
                              DNI {reg.dni}
                            </span>
                            <span className="font-mono text-[10px] text-slate-400">
                              {reg.officialId}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400">
                            {reg.roleLabel || reg.role} · {reg.email}
                            {reg.institutionName ? ` · ${reg.institutionName}` : ''}
                            {reg.disciplines?.length ? ` · ${reg.disciplines.join(', ')}` : ''}
                            {reg.assignedProfessorName ? ` · Prof. a cargo: ${reg.assignedProfessorName}` : ''}
                          </p>
                        </div>

                        <span
                          className={`font-mono text-[11px] font-bold shrink-0 ${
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

                      <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-900/60 border border-white/[0.07]">
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="font-semibold text-emerald-400">
                            {reg.membershipPlanName}
                          </span>
                          <span className="text-slate-400">·</span>
                          <span className="font-mono text-slate-200">
                            {reg.membershipDurationLabel}
                          </span>
                          <span className="text-slate-400">·</span>
                          <span className="font-mono text-slate-300">{reg.membershipPriceLabel}</span>
                          {remaining && remaining.valid && (
                            <span className="inline-flex items-center gap-1 font-mono text-sky-400 ml-1">
                              <Clock className="w-3 h-3" />
                              <span>{remaining.compactLabel} rest.</span>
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
                          className="px-2.5 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-sky-300 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          {reg.receiptKind === 'image' ? (
                            <ImageIcon className="w-3.5 h-3.5" />
                          ) : (
                            <FileText className="w-3.5 h-3.5" />
                          )}
                          <Eye className="w-3 h-3" />
                          <span className="truncate max-w-[140px]">Ver Comprobante</span>
                        </button>
                      </div>

                      {['Pendiente', 'En revisión', 'Requiere corrección'].includes(reg.status) && canReviewRegistrations && (
                        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                          <button type="button" disabled={isBusy} onClick={() => void handleReviewServerReg(reg, 'En revisión')} className="px-3 py-1.5 rounded-lg bg-slate-500/15 font-semibold">En revisión</button>
                          <button type="button" disabled={isBusy} onClick={() => void handleReviewServerReg(reg, 'Requiere corrección')} className="px-3 py-1.5 rounded-lg bg-amber-500/15 font-semibold">Pedir corrección</button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleReviewServerReg(reg, 'Rechazado')}
                            className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Rechazar</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleReviewServerReg(reg, 'Aprobado')}
                            className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>
                              {isBusy
                                ? 'Procesando...'
                                : `Aprobar e Iniciar (${reg.membershipDurationLabel})`}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}

                {filteredRequests.map((req) => {
                  const dup = findDuplicatePerson(registry.persons, registry.dossiers, {
                    dni: req.dni,
                    email: req.email,
                    fullName: req.fullName,
                    categoryName: req.categoryName,
                  });
                  const isBusy = busyId === req.id;

                  return (
                    <div
                      key={req.id}
                      className={`p-4 rounded-xl border space-y-2.5 text-xs ${
                        isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display font-bold text-sm">{req.fullName}</span>
                            <span className="font-mono text-[11px] text-rose-400 tabular-nums">
                              DNI {req.dni}
                            </span>
                            {req.isMinor && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-mono text-amber-400">
                                <ShieldAlert className="w-3.5 h-3.5" />
                                <span>Menor</span>
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400">
                            {req.ax02RoleCode
                              ? `${req.ax02RoleCode} (${req.ax02RoleTitle || req.requestedRole})`
                              : req.requestedRole}{' '}
                            · {req.discipline} · {req.categoryName}
                          </p>
                          {req.note && <p className="text-slate-300 pt-0.5">{req.note}</p>}
                        </div>

                        <span
                          className={`font-mono text-[11px] font-bold shrink-0 ${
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
                            Coincidencia detectada con <strong>{dup.person.fullName}</strong> ({dup.person.legajoCode}). Se unificará sin duplicar.
                          </span>
                        </div>
                      )}

                      {req.status === 'Pendiente' && isStaff && (
                        <div className="flex items-center justify-end gap-2 pt-1">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleReject(req.id)}
                            className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Rechazar</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleApprove(req.id)}
                            className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{isBusy ? 'Procesando...' : dup ? 'Aprobar y Unificar' : 'Aprobar Alta'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </>
            )
          ) : filteredInvitations.length === 0 ? (
            <div className="py-10 text-center space-y-2 text-xs text-slate-400">
              <Mail className="w-7 h-7 mx-auto text-slate-500" />
              <p>No hay invitaciones registradas.</p>
            </div>
          ) : (
            filteredInvitations.map((inv) => (
              <div
                key={inv.id}
                className={`p-4 rounded-xl border space-y-2 text-xs ${
                  isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-sky-400">{inv.inviteCode}</span>
                      <span className="font-bold">{inv.inviteeName}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {inv.email} · {inv.targetRole} · {inv.categoryName} · Vence {inv.expiresAtISO}
                    </p>
                  </div>
                  <span
                    className={`font-mono text-[11px] font-bold ${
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

                {inv.status === 'pending' && (
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyInvite(inv.id, inv.inviteCode)}
                      className="px-2.5 py-1 rounded-lg border border-sky-500/30 bg-sky-500/10 text-sky-400 font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{copiedId === inv.id ? 'Enlace Copiado' : 'Copiar Enlace'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void registry.updateInvitationStatus(inv.id, 'accepted', user?.uid || 'staff')
                      }
                      className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      <span>Canjear</span>
                    </button>
                    {isStaff && (
                      <button
                        type="button"
                        onClick={() => void registry.updateInvitationStatus(inv.id, 'revoked')}
                        className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-400 font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Revocar
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div
          className={`px-5 py-3 border-t flex items-center justify-between gap-3 text-xs ${
            isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200 bg-slate-50'
          }`}
        >
          <span className="text-slate-400">
            Para emitir nuevas invitaciones o cargar solicitudes detalladas, abrí el módulo completo.
          </span>
          <button
            type="button"
            onClick={() => {
              onClose();
              navigateTo('aprobacion_usuarios');
            }}
            className="px-4 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold cursor-pointer shrink-0 whitespace-nowrap"
          >
            Nueva Solicitud / Invitar
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? (
    <>
      {createPortal(modalContent, document.body)}
      <ReceiptPreviewModal
        target={previewTarget}
        onClose={() => setPreviewTarget(null)}
        isDark={isDark}
      />
    </>
  ) : (
    modalContent
  );
};
