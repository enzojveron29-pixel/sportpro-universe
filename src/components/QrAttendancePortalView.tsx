import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  LogIn,
  LogOut,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { useSportPro } from '../context/SportProContext';
import { playResponderPing } from '../lib/audio';
import {
  ATTENDANCE_UPDATED_EVENT,
  TV_SCHEDULE_UPDATED_EVENT,
  getCombinedTodayScheduleSlots,
  loadOrInitAttendanceSystem,
  recordQuickAttendanceLocal,
} from '../lib/attendanceQuickSync';
import {
  InstitutionLookupResult,
  ServerAttendanceRecord,
  fetchAttendanceContext,
  submitServerAttendanceCheckIn,
} from '../lib/registrationClient';

interface QrAttendancePortalViewProps {
  institutionId?: string;
  institutionCode?: string;
  onClose: () => void;
  onGoToRegister: () => void;
}

export const QrAttendancePortalView: React.FC<QrAttendancePortalViewProps> = ({
  institutionId,
  institutionCode,
  onClose,
  onGoToRegister,
}) => {
  const {
    user,
    effectiveRole,
    activeInstitution,
    institutions,
    loginWithRegisteredAccount,
    loginWithGoogle,
    logout,
    createModuleItem,
    addNotification,
    logAudit,
  } = useSportPro();

  const [ctxLoading, setCtxLoading] = useState(true);
  const [ctxFound, setCtxFound] = useState(false);
  const [targetInst, setTargetInst] = useState<InstitutionLookupResult | null>(null);

  // Login form state when user is not signed in
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Attendance form state
  const [fullName, setFullName] = useState('');
  const [dni, setDni] = useState('');
  const [discipline, setDiscipline] = useState('');
  const [customDiscipline, setCustomDiscipline] = useState('');
  const [professorSelection, setProfessorSelection] = useState('');
  const [turnSlot, setTurnSlot] = useState('Turno Actual / Horario Libre');
  const [sedeName, setSedeName] = useState('');
  const [mark, setMark] = useState<'P' | 'T'>('P');
  const [notes, setNotes] = useState('');
  const [submitBusy, setSubmitBusy] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedRecord, setConfirmedRecord] = useState<ServerAttendanceRecord | null>(null);

  const fallbackInst = useMemo(() => {
    const byId = institutionId ? institutions.find((i) => i.id === institutionId) : undefined;
    const byCode = institutionCode
      ? institutions.find((i) => i.code.toUpperCase() === institutionCode.toUpperCase())
      : undefined;
    return byId || byCode || activeInstitution;
  }, [institutionId, institutionCode, institutions, activeInstitution]);

  useEffect(() => {
    let active = true;
    setCtxLoading(true);
    fetchAttendanceContext(institutionId || fallbackInst?.id, institutionCode || fallbackInst?.code)
      .then((res) => {
        if (!active) return;
        setCtxFound(res.found);
        setTargetInst(res.institution);
      })
      .catch(() => {
        if (!active) return;
        setCtxFound(false);
        if (fallbackInst) {
          setTargetInst({
            id: fallbackInst.id,
            name: fallbackInst.name,
            code: fallbackInst.code,
            rubro: fallbackInst.rubro,
            primaryColor: fallbackInst.primaryColor,
            secondaryColor: fallbackInst.secondaryColor,
            crestInitials: fallbackInst.crestInitials,
            plan: fallbackInst.plan,
            feeStatus: fallbackInst.feeStatus,
            currency: fallbackInst.currency,
            ownerId: fallbackInst.ownerId,
            branches: fallbackInst.branches || [],
            enabledServices: fallbackInst.enabledServices || ['Musculación', 'Funcional', 'Entrenamiento'],
            professors: [],
            memberCount: 0,
            professorCount: 0,
          });
        }
      })
      .finally(() => {
        if (active) setCtxLoading(false);
      });
    return () => {
      active = false;
    };
  }, [institutionId, institutionCode, fallbackInst]);

  const resolvedInstId = targetInst?.id || institutionId || user?.activeInstitutionId || activeInstitution.id;
  const resolvedInstName = targetInst?.name || fallbackInst?.name || activeInstitution.name;
  const resolvedInstCode = targetInst?.code || institutionCode || fallbackInst?.code || 'SPORTPRO';

  const disciplineOptions = useMemo(() => {
    const set = new Set<string>();
    (targetInst?.enabledServices || []).forEach((s) => {
      if (s && s.trim()) set.add(s.trim());
    });
    if (user?.assignedDiscipline) set.add(user.assignedDiscipline);
    if (set.size === 0) {
      ['Musculación', 'Funcional', 'HIIT / Cross', 'Fútbol', 'Preparación Física'].forEach((d) =>
        set.add(d)
      );
    }
    return Array.from(set);
  }, [targetInst?.enabledServices, user?.assignedDiscipline]);

  const professorOptions = useMemo(() => {
    const list: Array<{ key: string; id?: string; fullName: string; subtitle: string }> = [];
    const seen = new Set<string>();

    (targetInst?.professors || []).forEach((p) => {
      const k = p.fullName.trim().toLowerCase();
      if (!k || seen.has(k)) return;
      seen.add(k);
      list.push({
        key: `srv:${p.id}`,
        id: p.id,
        fullName: p.fullName,
        subtitle: p.disciplines?.length ? p.disciplines.join(', ') : p.roleLabel || p.role,
      });
    });

    if (resolvedInstId) {
      const localAtt = loadOrInitAttendanceSystem(resolvedInstId);
      localAtt.professors.forEach((name) => {
        const clean = name.trim();
        const k = clean.toLowerCase();
        if (!clean || seen.has(k)) return;
        seen.add(k);
        list.push({
          key: `loc:${clean}`,
          fullName: clean,
          subtitle: 'Profesor de Planilla',
        });
      });
    }

    if (user?.assignedProfessorName) {
      const clean = user.assignedProfessorName.trim();
      const k = clean.toLowerCase();
      if (clean && !seen.has(k)) {
        seen.add(k);
        list.push({
          key: user.assignedProfessorId ? `srv:${user.assignedProfessorId}` : `loc:${clean}`,
          id: user.assignedProfessorId,
          fullName: clean,
          subtitle: 'Tu Profesor Asignado',
        });
      }
    }

    return list;
  }, [targetInst?.professors, resolvedInstId, user?.assignedProfessorId, user?.assignedProfessorName]);

  const [scheduleTick, setScheduleTick] = useState(0);

  useEffect(() => {
    const bump = () => setScheduleTick((t) => t + 1);
    window.addEventListener(TV_SCHEDULE_UPDATED_EVENT, bump);
    window.addEventListener(ATTENDANCE_UPDATED_EVENT, bump);
    return () => {
      window.removeEventListener(TV_SCHEDULE_UPDATED_EVENT, bump);
      window.removeEventListener(ATTENDANCE_UPDATED_EVENT, bump);
    };
  }, []);

  const todayShifts = useMemo(
    () => getCombinedTodayScheduleSlots(resolvedInstId),
    [resolvedInstId, scheduleTick]
  );

  // Sync defaults once user & context load
  useEffect(() => {
    if (!user) return;
    setFullName((prev) => prev || user.displayName || '');
    setDni((prev) => prev || user.dni || '');

    if (user.assignedDiscipline && disciplineOptions.includes(user.assignedDiscipline)) {
      setDiscipline(user.assignedDiscipline);
    } else if (!discipline && disciplineOptions.length > 0) {
      setDiscipline(disciplineOptions[0]);
    }

    if (user.assignedProfessorId) {
      const match = professorOptions.find((p) => p.id === user.assignedProfessorId);
      if (match) setProfessorSelection(match.key);
    } else if (user.assignedProfessorName) {
      const match = professorOptions.find(
        (p) => p.fullName.toLowerCase() === user.assignedProfessorName?.toLowerCase()
      );
      if (match) setProfessorSelection(match.key);
    } else if (!professorSelection && professorOptions.length > 0) {
      setProfessorSelection(professorOptions[0].key);
    }

    const activeShift = todayShifts.find((s) => s.status === 'EN CURSO') || todayShifts[0];
    if (activeShift) {
      setTurnSlot(`${activeShift.startTime} - ${activeShift.endTime} · ${activeShift.title}`);
    }

    if (targetInst?.branches && targetInst.branches.length > 0) {
      setSedeName((prev) => prev || targetInst.branches[0].name);
    }
  }, [user, disciplineOptions, professorOptions, todayShifts, targetInst?.branches]);

  const institutionMismatch = useMemo(() => {
    if (!user) return false;
    if (effectiveRole === 'Superadmin') return false;
    if (!ctxFound || !user.activeInstitutionId || !targetInst?.id) return false;
    return user.activeInstitutionId !== targetInst.id;
  }, [user, effectiveRole, ctxFound, targetInst?.id]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    if (!loginIdentifier.trim() || !loginPassword) {
      setLoginError('Ingresá tu email, DNI o código de usuario y tu contraseña.');
      return;
    }
    setLoginBusy(true);
    try {
      const res = await loginWithRegisteredAccount(loginIdentifier.trim(), loginPassword);
      if (res === 'not_found') {
        setLoginError('No encontramos una cuenta con esos datos. Verificá tu correo o código.');
      } else {
        playResponderPing();
      }
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'No se pudo iniciar sesión.');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoginError(null);
    setLoginBusy(true);
    try {
      await loginWithGoogle();
      playResponderPing();
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'No se pudo iniciar sesión con Google.');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleCheckInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!user) return;

    const chosenDiscipline =
      discipline === '__otra__' ? customDiscipline.trim() : discipline.trim();
    if (!chosenDiscipline) {
      setSubmitError('Seleccioná tu disciplina o actividad antes de confirmar.');
      return;
    }

    const selectedProf = professorOptions.find((p) => p.key === professorSelection);

    setSubmitBusy(true);
    try {
      const record = await submitServerAttendanceCheckIn({
        institutionId: resolvedInstId,
        institutionCode: resolvedInstCode,
        institutionName: resolvedInstName,
        fullName: fullName.trim() || user.displayName,
        dni: dni.trim() || user.dni,
        discipline: chosenDiscipline,
        categoryName: chosenDiscipline,
        professorId: selectedProf?.id,
        professorName: selectedProf?.fullName,
        sedeName: sedeName.trim() || undefined,
        turnSlot: turnSlot.trim() || 'Turno General',
        mark,
        method: 'QR Pantalla TV',
        notes: notes.trim() || undefined,
      });

      recordQuickAttendanceLocal({
        institutionId: record.institutionId,
        fullName: record.fullName,
        code: record.officialId,
        dni: record.dni,
        sportName: record.discipline,
        categoryName: record.categoryName || record.discipline,
        positionOrRole: record.role,
        feeStatus: 'Al día',
        mark: record.mark,
        note: record.notes,
        actorName: record.professorName || record.fullName,
        method: record.method,
        professorName: record.professorName,
        turnSlot: record.turnSlot,
        dateISO: record.dateISO,
        checkInTime: record.checkInTime,
      });

      await createModuleItem({
        moduleId: 'asistencia',
        areaId: 'area_operacion',
        title: `Check-in QR · ${record.fullName}`,
        subtitle: `${record.discipline}${record.professorName ? ` · Prof. ${record.professorName}` : ''} · ${record.turnSlot || 'Turno General'}`,
        category: record.discipline,
        status: 'Completado',
        metricValue: record.mark === 'P' ? `Presente ${record.checkInTime}` : `Tardanza ${record.checkInTime}`,
        dateStr: `${record.dateISO} ${record.checkInTime}`,
      }).catch(() => undefined);

      logAudit(
        'Asistencia QR Pantalla TV',
        'asistencia',
        `${record.fullName} registró ${record.mark === 'P' ? 'Presente' : 'Tardanza'} en ${record.discipline}${record.professorName ? ` (Prof. ${record.professorName})` : ''}.`
      );

      addNotification({
        title: `Asistencia QR · ${record.fullName}`,
        body: `${record.discipline}${record.professorName ? ` · Prof. ${record.professorName}` : ''} · ${record.checkInTime}`,
        level: 'info',
        category: 'Asistencia',
        moduleId: 'asistencia',
        assignee: record.professorName || undefined,
        source: 'QR Pantalla TV',
        targetRole: record.professorName || effectiveRole,
      });

      window.dispatchEvent(
        new CustomEvent('sportpro-tv-attendance-updated', {
          detail: { institutionId: record.institutionId, record },
        })
      );

      playResponderPing();
      setConfirmedRecord(record);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'No se pudo registrar la asistencia.');
    } finally {
      setSubmitBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0E14] text-slate-100 flex flex-col justify-between p-4 sm:p-8">
      <div className="max-w-2xl w-full mx-auto space-y-5 my-auto">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#121722] border border-white/10 hover:bg-[#182032] text-xs font-medium cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver</span>
          </button>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-mono">
            <QrCode className="w-3.5 h-3.5" />
            <span>CHECK-IN QR PANTALLA TV</span>
          </span>
        </div>

        {/* Institution Header Card */}
        <div className="p-5 rounded-2xl bg-[#121722] border border-white/10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center font-display font-bold text-white shrink-0"
              style={{ backgroundColor: targetInst?.primaryColor || '#C83246' }}
            >
              {targetInst?.crestInitials || 'SP'}
            </div>
            <div>
              <p className="text-[11px] font-mono text-rose-400 uppercase tracking-wider">
                {ctxLoading ? 'Verificando sede...' : targetInst?.rubro || 'Institución Deportiva'}
              </p>
              <h1 className="text-lg sm:text-xl font-display font-bold text-white">
                {resolvedInstName}
              </h1>
            </div>
          </div>
          <div className="text-right">
            <span className="block text-[10px] font-mono text-slate-400">CÓDIGO DE SEDE</span>
            <span className="font-mono text-sm font-bold text-emerald-400">{resolvedInstCode}</span>
          </div>
        </div>

        {/* STEP 1: Authentication Gate */}
        {!user && (
          <div className="p-6 sm:p-7 rounded-2xl bg-[#121722] border border-white/10 space-y-5">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-mono text-sky-400">
                <LogIn className="w-4 h-4" />
                <span>PASO 1 DE 2 · INICIO DE SESIÓN OBLIGATORIO</span>
              </div>
              <h2 className="text-xl font-display font-bold text-white">
                Iniciá sesión para registrar tu asistencia
              </h2>
              <p className="text-xs text-slate-400">
                Tu asistencia se vinculará automáticamente a tu ficha en {resolvedInstName} y al profesor correspondiente.
              </p>
            </div>

            {loginError && (
              <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-200 flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{loginError}</span>
              </div>
            )}

            <form onSubmit={handleSignIn} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Correo electrónico, DNI o Código de Usuario (Ej. USR-0002)
                </label>
                <input
                  type="text"
                  required
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  placeholder="tu@correo.com o DNI / USR-..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E14] border border-white/10 text-sm text-white focus:border-rose-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Contraseña
                </label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E14] border border-white/10 text-sm text-white focus:border-rose-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loginBusy}
                className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer inline-flex items-center justify-center gap-2 transition-colors"
              >
                <LogIn className="w-4 h-4" />
                <span>{loginBusy ? 'Ingresando...' : 'Ingresar y Continuar al Check-in'}</span>
              </button>
            </form>

            <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => void handleGoogleSignIn()}
                disabled={loginBusy}
                className="w-full sm:flex-1 py-2.5 px-4 rounded-xl bg-[#182032] hover:bg-slate-700 border border-white/10 text-xs font-semibold cursor-pointer transition-colors"
              >
                Ingresar con Google
              </button>
              <button
                type="button"
                onClick={onGoToRegister}
                className="w-full sm:flex-1 py-2.5 px-4 rounded-xl bg-transparent hover:bg-white/5 border border-white/10 text-xs font-medium text-slate-300 cursor-pointer transition-colors"
              >
                ¿No tenés cuenta? Registrarse
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Authenticated Attendance Form OR Confirmation */}
        {user && confirmedRecord && (
          <div className="p-6 sm:p-7 rounded-2xl bg-[#121722] border border-emerald-500/35 space-y-5">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-7 h-7 text-emerald-400" />
              </div>
              <div>
                <p className="text-xs font-mono text-emerald-400 uppercase">ASISTENCIA CONFIRMADA</p>
                <h2 className="text-xl font-display font-bold text-white">
                  ¡Presente registrado correctamente!
                </h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  Sincronizado en tiempo real con {confirmedRecord.institutionName || resolvedInstName}
                  {confirmedRecord.professorName ? ` y Prof. ${confirmedRecord.professorName}` : ''}.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-[#0B0E14] border border-white/10 text-xs">
              <div>
                <span className="text-slate-400 block">Socio / Atleta</span>
                <span className="font-semibold text-white">
                  {confirmedRecord.fullName} ({confirmedRecord.officialId})
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Fecha y Hora</span>
                <span className="font-mono font-semibold text-emerald-300">
                  {confirmedRecord.dateISO} · {confirmedRecord.checkInTime} hs
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Disciplina</span>
                <span className="font-semibold text-white">{confirmedRecord.discipline}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Profesor a Cargo</span>
                <span className="font-semibold text-white">
                  {confirmedRecord.professorName || 'Turno Libre / General'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Horario / Turno</span>
                <span className="font-semibold text-white">{confirmedRecord.turnSlot || 'Turno General'}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Estado</span>
                <span className="font-mono font-semibold text-emerald-400">
                  {confirmedRecord.mark === 'P' ? 'PRESENTE (P)' : 'TARDANZA (T)'}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                <span>Ir al Panel de SportPro</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  setConfirmedRecord(null);
                  await logout();
                }}
                className="py-3 px-4 rounded-xl bg-[#182032] hover:bg-slate-700 border border-white/10 text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                <span>Registrar otra persona (Cerrar sesión)</span>
              </button>
            </div>
          </div>
        )}

        {user && !confirmedRecord && (
          <form
            onSubmit={handleCheckInSubmit}
            className="p-6 sm:p-7 rounded-2xl bg-[#121722] border border-white/10 space-y-5"
          >
            {/* Active user bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[#0B0E14] border border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-white">{user.displayName}</p>
                  <p className="text-[11px] font-mono text-slate-400">
                    {user.officialId} · {effectiveRole}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void logout()}
                className="px-3 py-1.5 rounded-lg bg-[#182032] hover:bg-slate-700 text-[11px] font-medium text-slate-300 cursor-pointer inline-flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Cambiar cuenta</span>
              </button>
            </div>

            {institutionMismatch && (
              <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-500/35 text-xs text-amber-200 flex items-start gap-2.5">
                <Building2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Institución distinta a tu ficha principal</p>
                  <p className="text-[11px] text-amber-200/80 mt-0.5">
                    Tu cuenta está vinculada a otra institución. Si el QR corresponde a otra sede, debés ingresar con una cuenta perteneciente a {resolvedInstName}.
                  </p>
                </div>
              </div>
            )}

            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 text-xs font-mono text-emerald-400">
                <UserCheck className="w-4 h-4" />
                <span>PASO 2 DE 2 · COMPLETAR DATOS DE ASISTENCIA</span>
              </div>
              <h2 className="text-lg font-display font-bold text-white">
                Registrar Asistencia en Sede
              </h2>
            </div>

            {submitError && (
              <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-200 flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div>
                <label className="block font-medium text-slate-300 mb-1">Nombre completo *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#0B0E14] border border-white/10 text-white focus:border-rose-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-300 mb-1">DNI / Documento</label>
                <input
                  type="text"
                  value={dni}
                  onChange={(e) => setDni(e.target.value)}
                  placeholder="Ej. 38451290"
                  className="w-full px-3 py-2.5 rounded-xl bg-[#0B0E14] border border-white/10 text-white font-mono focus:border-rose-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-300 mb-1">
                  Disciplina / Actividad *
                </label>
                <select
                  value={discipline}
                  onChange={(e) => setDiscipline(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#0B0E14] border border-white/10 text-white focus:border-rose-500 focus:outline-none"
                >
                  {disciplineOptions.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                  <option value="__otra__">Otra disciplina...</option>
                </select>
                {discipline === '__otra__' && (
                  <input
                    type="text"
                    required
                    value={customDiscipline}
                    onChange={(e) => setCustomDiscipline(e.target.value)}
                    placeholder="Escribí la disciplina"
                    className="mt-2 w-full px-3 py-2 rounded-xl bg-[#0B0E14] border border-white/10 text-white focus:border-rose-500 focus:outline-none"
                  />
                )}
              </div>

              <div>
                <label className="block font-medium text-slate-300 mb-1">
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-sky-400" />
                    <span>Profesor / Entrenador a cargo</span>
                  </span>
                </label>
                <select
                  value={professorSelection}
                  onChange={(e) => setProfessorSelection(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#0B0E14] border border-white/10 text-white focus:border-rose-500 focus:outline-none"
                >
                  {professorOptions.map((p) => (
                    <option key={p.key} value={p.key}>
                      {p.fullName} ({p.subtitle})
                    </option>
                  ))}
                  <option value="">Turno Libre / Sin profesor asignado</option>
                </select>
              </div>

              <div className={targetInst?.branches?.length ? '' : 'sm:col-span-2'}>
                <label className="block font-medium text-slate-300 mb-1">
                  <span className="inline-flex items-center gap-1">
                    <CalendarClock className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Horario / Turno de entrenamiento</span>
                  </span>
                </label>
                <select
                  value={turnSlot}
                  onChange={(e) => setTurnSlot(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#0B0E14] border border-white/10 text-white focus:border-rose-500 focus:outline-none"
                >
                  {todayShifts.map((sh) => {
                    const label = `${sh.startTime} - ${sh.endTime} · ${sh.title}${
                      sh.status === 'EN CURSO' ? ' (EN CURSO)' : ''
                    }`;
                    return (
                      <option key={sh.id} value={`${sh.startTime} - ${sh.endTime} · ${sh.title}`}>
                        {label}
                      </option>
                    );
                  })}
                  <option value="Turno Actual / Horario Libre">Turno Actual / Horario Libre</option>
                </select>
              </div>

              {targetInst?.branches && targetInst.branches.length > 0 && (
                <div>
                  <label className="block font-medium text-slate-300 mb-1">Sede</label>
                  <select
                    value={sedeName}
                    onChange={(e) => setSedeName(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#0B0E14] border border-white/10 text-white focus:border-rose-500 focus:outline-none"
                  >
                    {targetInst.branches.map((b) => (
                      <option key={b.id} value={b.name}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block font-medium text-slate-300 mb-1">Estado de asistencia</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setMark('P')}
                    className={`py-2.5 rounded-xl border font-semibold cursor-pointer transition-colors ${
                      mark === 'P'
                        ? 'bg-emerald-600/25 border-emerald-500 text-emerald-300'
                        : 'bg-[#0B0E14] border-white/10 text-slate-300'
                    }`}
                  >
                    Presente (P)
                  </button>
                  <button
                    type="button"
                    onClick={() => setMark('T')}
                    className={`py-2.5 rounded-xl border font-semibold cursor-pointer transition-colors ${
                      mark === 'T'
                        ? 'bg-amber-600/25 border-amber-500 text-amber-300'
                        : 'bg-[#0B0E14] border-white/10 text-slate-300'
                    }`}
                  >
                    Tardanza (T)
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-300 mb-1">
                  Observación / Nota (opcional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ej. Ingreso sala musculación / recuperación"
                  className="w-full px-3 py-2.5 rounded-xl bg-[#0B0E14] border border-white/10 text-white focus:border-rose-500 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitBusy || institutionMismatch}
              className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer inline-flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition-colors"
            >
              <Clock className="w-4 h-4" />
              <span>{submitBusy ? 'Registrando asistencia...' : 'Confirmar y Registrar Asistencia'}</span>
            </button>
          </form>
        )}
      </div>

      <p className="text-center text-[11px] font-mono text-slate-500 pt-6">
        SPORTPRO CONTROL DE ASISTENCIA · {resolvedInstName.toUpperCase()}
      </p>
    </div>
  );
};
