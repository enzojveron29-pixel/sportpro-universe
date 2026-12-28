import React, { useEffect, useState } from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  Clock,
  Mic,
  MicOff,
  PhoneOff,
  ShieldAlert,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  Activity,
  UserCheck,
  X,
} from 'lucide-react';
import { EMERGENCY_PROTOCOLS } from '../data/catalog';
import { useSportPro } from '../context/SportProContext';
import { useUltraEditor } from '../context/UltraEditorContext';
import {
  OFFICIAL_EMERGENCY_NUMBERS,
  formatDrillDuration,
  getEmergencyImmediateAction,
} from '../lib/emergencyUtils';
import { formatMembershipRemaining } from '../lib/membershipUtils';

export const GlobalEmergencyAlertModal: React.FC = () => {
  const {
    activeInstitution,
    activeEmergencyAlert,
    sirenMuted,
    toggleSirenMute,
    cprMetronomeActive,
    toggleCprMetronome,
    respondToEmergency,
    responderBanner,
  } = useSportPro();
  const { liveBundle } = useUltraEditor();

  const ultraEmergencyContacts = liveBundle.contacts.filter(
    (c) =>
      c.visible &&
      c.phone &&
      (c.institutionIds.includes('*') || c.institutionIds.includes(activeInstitution.id)) &&
      ['emergencia', 'policia', 'bomberos', 'ambulancia', 'hospital', 'centro_medico'].includes(c.category)
  );

  const [etaMinutes, setEtaMinutes] = useState(2);
  const [quickNote, setQuickNote] = useState('');
  const [checkedSteps, setCheckedSteps] = useState<number[]>([]);
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    setCheckedSteps([]);
    setQuickNote('');
    setCurrentStepIdx(0);
    setElapsedSec(0);
  }, [activeEmergencyAlert?.id]);

  useEffect(() => {
    if (!activeEmergencyAlert) return;
    const t = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [activeEmergencyAlert?.id]);

  if (!activeEmergencyAlert) {
    return responderBanner ? (
      <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold shadow-xl">
        {responderBanner}
      </div>
    ) : null;
  }

  const protocol = EMERGENCY_PROTOCOLS[activeEmergencyAlert.type];
  const totalSteps = protocol.steps.length;
  const activeStepNumber = Math.min(currentStepIdx, Math.max(0, totalSteps - 1));

  const toggleStep = (idx: number) => {
    setCheckedSteps((prev) => (prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]));
  };

  const completeAndNextStep = () => {
    setCheckedSteps((prev) => (prev.includes(activeStepNumber) ? prev : [...prev, activeStepNumber]));
    if (activeStepNumber < totalSteps - 1) {
      setCurrentStepIdx(activeStepNumber + 1);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="w-full max-w-3xl rounded-2xl bg-[#121722] border border-rose-500/60 shadow-2xl overflow-hidden text-slate-100 my-auto">
        {/* Urgent Header */}
        <div className="bg-red-600 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <AlertOctagon className="w-7 h-7 text-white shrink-0" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-red-100">
                <span>ALERTA GLOBAL ACTIVA</span>
                <span aria-hidden="true">·</span>
                <span>SEVERIDAD {protocol.severity.toUpperCase()}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums font-bold">TIEMPO {formatDrillDuration(elapsedSec)}</span>
              </div>
              <h3 className="text-lg font-display font-bold text-white truncate">
                {activeEmergencyAlert.type} — {activeEmergencyAlert.location}
              </h3>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(activeEmergencyAlert.type === 'Paro cardíaco / RCP' ||
              activeEmergencyAlert.title.toLowerCase().includes('no respira')) && (
              <button
                type="button"
                onClick={toggleCprMetronome}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                  cprMetronomeActive ? 'bg-white text-red-700' : 'bg-red-800 text-white hover:bg-red-900'
                }`}
              >
                <Activity className="w-4 h-4" />
                <span>RCP 110 LPM {cprMetronomeActive ? 'Activo' : 'Iniciar'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={toggleSirenMute}
              className="px-3 py-1.5 rounded-lg bg-red-800 hover:bg-red-900 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              {sirenMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              <span>{sirenMuted ? 'Activar Alarma' : 'Silenciar'}</span>
            </button>
          </div>
        </div>

        {responderBanner && (
          <div className="px-5 py-2.5 bg-emerald-600 text-white text-xs font-semibold">
            {responderBanner}
          </div>
        )}

        <div className="p-5 space-y-4">
          {/* Reported Situation & Patient Details */}
          <div className="p-3.5 rounded-xl bg-[#0B0E14]/90 border border-white/[0.08] space-y-1.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 text-slate-400">
              <span>
                Reportó: <strong className="text-white">{activeEmergencyAlert.emitterName}</strong>
              </span>
              <span className="font-mono text-amber-300">Estado: {activeEmergencyAlert.status}</span>
            </div>
            <p className="text-sm font-medium text-white leading-snug">
              {activeEmergencyAlert.title}
            </p>
            <p className="text-xs font-semibold text-amber-300 pt-1">
              {getEmergencyImmediateAction(activeEmergencyAlert.type)}
            </p>
          </div>

          {/* All Emergency Numbers Quick Dial Strip */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold text-slate-400">
              Líneas de Emergencia Directas (tocar para llamar):
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
              {ultraEmergencyContacts.slice(0, 5).map((uc) => (
                <a
                  key={uc.id}
                  href={`tel:${uc.phone.replace(/[^0-9+]/g, '')}`}
                  className="px-2.5 py-1.5 rounded-lg border text-left transition-colors bg-rose-500/20 border-rose-400/50 hover:bg-rose-500/30 text-white"
                >
                  <p className="font-mono font-bold text-xs tabular-nums">{uc.phone}</p>
                  <p className="text-[10px] opacity-90 truncate">{uc.label}</p>
                </a>
              ))}
              {OFFICIAL_EMERGENCY_NUMBERS.map((item) => (
                <a
                  key={item.number}
                  href={`tel:${item.number.replace(/[^0-9+]/g, '')}`}
                  className={`px-2.5 py-1.5 rounded-lg border text-left transition-colors ${
                    item.priority === 'critical'
                      ? 'bg-red-500/15 border-red-500/40 hover:bg-red-500/25 text-red-100'
                      : item.priority === 'rescue'
                      ? 'bg-amber-500/10 border-amber-500/30 hover:bg-amber-500/20 text-amber-100'
                      : 'bg-slate-900 border-slate-700 hover:bg-slate-800 text-slate-200'
                  }`}
                >
                  <p className="font-mono font-bold text-xs tabular-nums">{item.number}</p>
                  <p className="text-[10px] opacity-80 truncate">{item.label.split('/')[0].trim()}</p>
                </a>
              ))}
            </div>
          </div>

          {/* Highlighted Active Step for the Person Assisting the Patient */}
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-400/50 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-amber-300">
                GUÍA PARA QUIEN ASISTE AL PACIENTE · PASO {activeStepNumber + 1} DE {totalSteps}
              </span>
              <span className="text-[11px] font-mono tabular-nums text-slate-300">
                {checkedSteps.length}/{totalSteps} completados
              </span>
            </div>
            <p className="text-base sm:text-lg font-semibold text-white leading-snug">
              {protocol.steps[activeStepNumber]}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={activeStepNumber === 0}
                  onClick={() => setCurrentStepIdx((i) => Math.max(0, i - 1))}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 disabled:opacity-40 cursor-pointer"
                >
                  Paso anterior
                </button>
                <button
                  type="button"
                  onClick={completeAndNextStep}
                  className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer"
                >
                  {activeStepNumber < totalSteps - 1
                    ? 'Paso completado → Siguiente'
                    : 'Marcar último paso hecho'}
                </button>
              </div>
            </div>
          </div>

          {/* Interactive Full Step-by-Step Checklist */}
          <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
            {protocol.steps.map((step, idx) => {
              const done = checkedSteps.includes(idx);
              const isCurrent = idx === activeStepNumber;
              return (
                <button
                  key={step}
                  type="button"
                  onClick={() => {
                    toggleStep(idx);
                    setCurrentStepIdx(idx);
                  }}
                  className={`w-full text-left p-2.5 rounded-lg border text-xs flex items-start gap-2.5 cursor-pointer transition-colors ${
                    done
                      ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200 line-through'
                      : isCurrent
                      ? 'bg-amber-500/10 border-amber-500/50 text-white'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      done ? 'text-emerald-400' : isCurrent ? 'text-amber-400' : 'text-slate-600'
                    }`}
                  />
                  <span>
                    <strong className="font-mono mr-1.5">{idx + 1}.</strong>
                    {step}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Responder Controls */}
          <div className="p-4 rounded-xl bg-[#0B0E14]/90 border border-white/[0.08] space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">ETA llegada (min)</label>
                <select
                  value={etaMinutes}
                  onChange={(e) => setEtaMinutes(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-xl bg-[#121722] border border-white/[0.09] text-xs text-white font-mono"
                >
                  {[1, 2, 3, 5, 8, 10, 15].map((m) => (
                    <option key={m} value={m}>{m} min</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] text-slate-400 mb-1">Nota rápida al emisor</label>
                <input
                  type="text"
                  value={quickNote}
                  onChange={(e) => setQuickNote(e.target.value)}
                  placeholder="Ej. Llevando DEA y botiquín desde recepción..."
                  className="w-full px-3 py-2 rounded-xl bg-[#121722] border border-white/[0.09] text-xs text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => void respondToEmergency('en_route', etaMinutes, quickNote)}
                className="py-2.5 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>En camino</span>
              </button>
              <button
                type="button"
                onClick={() => void respondToEmergency('acknowledged', undefined, quickNote)}
                className="py-2.5 px-3 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs cursor-pointer"
              >
                Confirmar lectura
              </button>
              <button
                type="button"
                onClick={() => void respondToEmergency('escalated', undefined, quickNote || 'Solicito refuerzos')}
                className="py-2.5 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs cursor-pointer"
              >
                Solicitar refuerzos
              </button>
              <button
                type="button"
                onClick={() => void respondToEmergency('resolved', undefined, quickNote || 'Incidente resuelto')}
                className="py-2.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-semibold text-xs cursor-pointer"
              >
                Se solucionó
              </button>
            </div>
          </div>

          {activeEmergencyAlert.responses.length > 0 && (
            <div className="text-xs space-y-1 max-h-24 overflow-y-auto">
              <p className="text-slate-400 font-semibold">Bitácora de respuesta en vivo:</p>
              {activeEmergencyAlert.responses.map((r, i) => (
                <p key={i} className="text-slate-300">
                  <span className="font-mono text-slate-500">{r.at.slice(11, 19)}</span> · <strong>{r.responderName}</strong> ({r.action}) {r.note ? `— ${r.note}` : ''}
                </p>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const PendingApprovalsPopupBanner: React.FC = () => {
  const {
    user,
    pendingApprovalAlert,
    pendingRegistrationsCount,
    dismissPendingApprovalAlert,
    setQuickApprovalsOpen,
  } = useSportPro();

  const totalCount = Math.max(pendingApprovalAlert?.count ?? 0, pendingRegistrationsCount);
  if (!user || !pendingApprovalAlert || totalCount <= 0) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-16 right-4 z-50 w-[min(92vw,390px)] rounded-2xl bg-white dark:bg-[#121722] border border-amber-500/40 shadow-2xl p-4 space-y-3 no-print"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
            <UserCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-600 dark:text-amber-400">
              Cuentas por aprobar y activar
            </p>
            <h4 className="text-sm font-display font-bold text-slate-900 dark:text-white leading-snug">
              <span className="tabular-nums">{totalCount}</span>{' '}
              {totalCount === 1
                ? 'persona esperando aprobación'
                : 'personas esperando aprobación'}
            </h4>
          </div>
        </div>
        <button
          type="button"
          onClick={dismissPendingApprovalAlert}
          aria-label="Cerrar aviso de aprobaciones pendientes"
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="rounded-xl bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.06] px-3 py-2.5 text-xs space-y-1">
        {pendingApprovalAlert.latestApplicantName ? (
          <p className="font-semibold text-slate-800 dark:text-slate-100 truncate">
            {pendingApprovalAlert.latestApplicantName}
            {pendingApprovalAlert.latestRoleLabel ? ` · ${pendingApprovalAlert.latestRoleLabel}` : ''}
          </p>
        ) : (
          <p className="font-semibold text-slate-800 dark:text-slate-100">
            Solicitudes listas para revisar y activar
          </p>
        )}
        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
          Sede: {pendingApprovalAlert.latestInstitutionName || pendingApprovalAlert.institutionName}
        </p>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            dismissPendingApprovalAlert();
            setQuickApprovalsOpen(true);
          }}
          className="flex-1 py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <UserCheck className="w-3.5 h-3.5" />
          <span>Aprobar y activar cuentas</span>
        </button>
        <button
          type="button"
          onClick={dismissPendingApprovalAlert}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-white/[0.09] text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.05] cursor-pointer"
        >
          Después
        </button>
      </div>
    </div>
  );
};

export const GlobalChatCallOverlay: React.FC = () => {
  const { callOverlay, endCall, toggleCallMute, toggleCallCamera } = useSportPro();
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (!callOverlay.active) {
      setElapsedSec(0);
      return;
    }
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [callOverlay.active]);

  if (!callOverlay.active) return null;

  const mins = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
  const secs = String(elapsedSec % 60).padStart(2, '0');

  return (
    <div className="fixed bottom-20 right-6 z-50 w-72 rounded-2xl bg-[#121722] border border-white/[0.1] shadow-2xl p-4 text-white space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] font-mono text-emerald-400">
            WebRTC {callOverlay.mode === 'video' ? 'Video' : 'Audio'} · {callOverlay.status === 'calling' ? 'Conectando...' : `${mins}:${secs}`}
          </p>
          <p className="text-sm font-semibold truncate">{callOverlay.peerName}</p>
        </div>
      </div>

      {callOverlay.mode === 'video' && !callOverlay.cameraOff && (
        <div className="h-28 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center text-xs text-slate-400">
          Flujo de Video Seguro WebRTC Activo
        </div>
      )}

      <div className="flex items-center justify-center gap-3 pt-1">
        <button
          type="button"
          onClick={toggleCallMute}
          className={`p-2.5 rounded-full cursor-pointer ${callOverlay.muted ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-white'}`}
        >
          {callOverlay.muted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>
        {callOverlay.mode === 'video' && (
          <button
            type="button"
            onClick={toggleCallCamera}
            className={`p-2.5 rounded-full cursor-pointer ${callOverlay.cameraOff ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-white'}`}
          >
            {callOverlay.cameraOff ? <VideoOff className="w-4 h-4" /> : <Video className="w-4 h-4" />}
          </button>
        )}
        <button
          type="button"
          onClick={endCall}
          className="p-2.5 rounded-full bg-red-600 hover:bg-red-500 text-white cursor-pointer"
        >
          <PhoneOff className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export const PostLoginFeeAlertModal: React.FC = () => {
  const { postLoginFeeAlertOpen, dismissPostLoginFeeAlert, user, activeInstitution, navigateTo } = useSportPro();
  if (!postLoginFeeAlertOpen || !user) return null;

  const statusTone =
    user.feeStatus === 'Vitalicia' || user.feeStatus === 'Vigente'
      ? 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10'
      : user.feeStatus === 'Proxima a vencer'
      ? 'text-amber-400 border-amber-500/40 bg-amber-500/10'
      : 'text-red-400 border-red-500/40 bg-red-500/10';

  const remaining = formatMembershipRemaining(user.membershipExpiresAtISO);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#121722] border border-slate-200/80 dark:border-white/[0.08] p-6 space-y-4 shadow-2xl">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-mono text-slate-400">RESUMEN OFICIAL DE MEMBRESÍA</p>
            <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white mt-0.5">
              Bienvenido, {user.displayName}
            </h3>
          </div>
          <ShieldAlert className="w-5 h-5 text-emerald-500" />
        </div>

        <div className={`p-4 rounded-xl border ${statusTone} space-y-1`}>
          <p className="text-xs font-semibold">
            Estado de Cuota / Plan: {user.membershipPlanName || user.feeStatus}
          </p>
          {remaining.valid && (
            <p className="text-xs font-mono font-bold">
              Tiempo restante: {remaining.fullLabel} ({remaining.compactLabel})
            </p>
          )}
          <p className="text-xs opacity-90">
            Sede activa: {activeInstitution.name} ({activeInstitution.plan})
          </p>
          <p className="text-[11px] font-mono opacity-80">ID Oficial: {user.officialId}</p>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              dismissPostLoginFeeAlert();
              navigateTo('finanzas');
            }}
            className="flex-1 py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            Ver Estado Financiero
          </button>
          <button
            type="button"
            onClick={dismissPostLoginFeeAlert}
            className="flex-1 py-2 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs cursor-pointer"
          >
            Ingresar al Panel
          </button>
        </div>
      </div>
    </div>
  );
};

export const CriticalActionDoubleConfirmModal: React.FC = () => {
  const { doubleConfirmRequest, closeDoubleConfirm } = useSportPro();
  const [confirmWord, setConfirmWord] = useState('');

  if (!doubleConfirmRequest) return null;

  const canProceed = confirmWord.trim().toUpperCase() === 'CONFIRMAR';

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#121722] border border-rose-500/40 p-6 space-y-4 shadow-2xl">
        <h3 className="text-base font-display font-bold text-rose-500">
          Doble Confirmación de Seguridad
        </h3>
        <p className="text-sm font-semibold text-slate-900 dark:text-white">{doubleConfirmRequest.title}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">{doubleConfirmRequest.description}</p>

        <div>
          <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
            Escribe <span className="font-mono font-bold text-rose-500">CONFIRMAR</span> para ejecutar:
          </label>
          <input
            type="text"
            value={confirmWord}
            onChange={(e) => setConfirmWord(e.target.value)}
            placeholder="CONFIRMAR"
            className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/[0.09] text-xs font-mono"
          />
        </div>

        <div className="flex gap-2 justify-end">
          <button
            type="button"
            onClick={() => {
              setConfirmWord('');
              closeDoubleConfirm();
            }}
            className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={!canProceed}
            onClick={() => {
              doubleConfirmRequest.onConfirm();
              setConfirmWord('');
              closeDoubleConfirm();
            }}
            className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
          >
            {doubleConfirmRequest.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
