import React, { useMemo, useState } from 'react';
import { BulkImportButton } from '../../bulkImport/BulkImportButton';
import {
  Award,
  BadgeCheck,
  Building2,
  CheckCircle2,
  FileCheck2,
  FileText,
  HeartPulse,
  Lock,
  Printer,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useSportPro } from '../../../context/SportProContext';
import {
  CentralPersonRecord,
  FamilyAuthorizationRecord,
  FamilyLinkRecord,
  PersonPrivateDossier,
  canAccessPersonPrivateDossier,
  isLeadershipRole,
  isStaffRosterRole,
  maskDni,
} from '../../../lib/personasFirestore';
import { computeAgeYears } from '../../../lib/personasUtils';
import { useConvocatoriasRegistry } from '../../../lib/convocatoriasFirestore';
import { computePlayerConvocatoriaStats } from '../../../lib/convocatoriasPure';

interface LinkedSubmoduleSummary {
  clearancesCount: number;
  clearanceStatus?: string;
  contractsCount: number;
  activeContractTitle?: string;
  hrRole?: string;
  scoutingRating?: number;
}

interface MemberPassportPanelProps {
  persons: CentralPersonRecord[];
  dossiers: Record<string, PersonPrivateDossier>;
  familyLinks: FamilyLinkRecord[];
  familyAuthorizations: FamilyAuthorizationRecord[];
  selectedPersonId: string;
  onSelectPerson: (personId: string) => void;
  onEditPerson?: (person: CentralPersonRecord) => void;
  submoduleSummaryByPerson?: Record<string, LinkedSubmoduleSummary>;
}

export const MemberPassportPanel: React.FC<MemberPassportPanelProps> = ({
  persons,
  dossiers,
  familyLinks,
  familyAuthorizations,
  selectedPersonId,
  onSelectPerson,
  onEditPerson,
  submoduleSummaryByPerson = {},
}) => {
  const { user, effectiveRole, activeInstitution, theme, openSmartQR, logAudit, moduleItems, navigateTo } = useSportPro();
  const isDark = theme === 'dark';
  const [searchTerm, setSearchTerm] = useState('');

  const { convocatorias } = useConvocatoriasRegistry(
    activeInstitution.id,
    activeInstitution.name,
    user,
    effectiveRole,
    persons
  );

  const isStaff = isStaffRosterRole(effectiveRole);
  const isLeadership = isLeadershipRole(effectiveRole);

  // Filter selectable passports based on RBAC: Staff sees all, Member sees self + guardian minors
  const accessiblePersons = useMemo(() => {
    const uid = user?.uid || '';
    const base = isStaff
      ? persons
      : persons.filter(
          (p) =>
            (p.linkedUserId && p.linkedUserId === uid) ||
            p.guardianUids.includes(uid) ||
            p.id === selectedPersonId
        );
    const list = base.length > 0 ? base : persons.slice(0, 1);
    const q = searchTerm.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (p) =>
        p.fullName.toLowerCase().includes(q) ||
        p.legajoCode.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        p.primaryDiscipline.toLowerCase().includes(q)
    );
  }, [persons, isStaff, user?.uid, selectedPersonId, searchTerm]);

  const activePerson = useMemo(
    () =>
      accessiblePersons.find((p) => p.id === selectedPersonId) ||
      accessiblePersons[0] ||
      null,
    [accessiblePersons, selectedPersonId]
  );

  const dossier = activePerson ? dossiers[activePerson.id] || null : null;

  const access = useMemo(() => {
    if (!activePerson) {
      return {
        allowed: false,
        canEdit: false,
        canViewClinicalNotes: false,
        reason: 'blocked_private' as const,
      };
    }
    return canAccessPersonPrivateDossier({
      role: effectiveRole,
      currentUid: user?.uid,
      person: activePerson,
      dossier,
    });
  }, [activePerson, dossier, effectiveRole, user?.uid]);

  const linkedFamily = useMemo(() => {
    if (!activePerson) return null;
    return (
      familyLinks.find(
        (f) =>
          f.dependentPersonIds.includes(activePerson.id) ||
          activePerson.guardianUids.includes(f.guardianUid)
      ) || null
    );
  }, [activePerson, familyLinks]);

  const personAuths = useMemo(() => {
    if (!activePerson) return [];
    return familyAuthorizations.filter((a) => a.minorPersonId === activePerson.id);
  }, [activePerson, familyAuthorizations]);

  const activePersonConvStats = useMemo(
    () =>
      activePerson
        ? computePlayerConvocatoriaStats(convocatorias, {
            id: activePerson.id,
            linkedUserId: activePerson.linkedUserId,
            fullName: activePerson.fullName,
          })
        : null,
    [convocatorias, activePerson]
  );

  if (!activePerson) {
    return (
      <div className="p-8 rounded-2xl border border-slate-200/80 dark:border-white/[0.08] text-center text-xs text-slate-400">
        No hay perfiles disponibles para mostrar el Pasaporte del Socio en esta institución.
      </div>
    );
  }

  const age = dossier?.birthDateISO ? computeAgeYears(dossier.birthDateISO) : null;
  const subSummary = submoduleSummaryByPerson[activePerson.id];
  const smartQrPayload = JSON.stringify({
    code: activePerson.smartQrCode,
    inst: activeInstitution.code,
    legajo: activePerson.legajoCode,
    personId: activePerson.id,
  });

  const handleOpenLiveQR = () => {
    openSmartQR({
      code: activePerson.smartQrCode,
      type: 'athlete',
      institutionId: activeInstitution.id,
      title: `Pasaporte Digital · ${activePerson.fullName}`,
      subtitle: `${activeInstitution.name} · ${activePerson.profileKind} (${activePerson.categoryName})`,
      targetId: activePerson.legajoCode,
      metadata: {
        Institución: activeInstitution.name,
        Legajo: activePerson.legajoCode,
        Disciplina: activePerson.primaryDiscipline,
        Categoría: activePerson.categoryName,
        Estado: activePerson.status,
        'Apto Médico': activePerson.medicalBadge,
        ...(activePerson.isMinor
          ? { Protección: 'Menor Protegido · Datos Sensibles Ocultos' }
          : {}),
      },
    });
    logAudit(
      'Apertura Credencial Digital',
      'personas',
      `Credencial QR generada para ${activePerson.fullName} (${activePerson.legajoCode})`
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left Selector */}
      <div className="lg:col-span-4 space-y-3">
        <div
          className={`p-4 rounded-2xl border ${
            isDark
              ? 'bg-[#0F131C] border-white/[0.08]'
              : 'bg-white border-slate-200 shadow-sm'
          } space-y-3`}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Pasaporte del Socio
              </h3>
              <p className="text-sm font-display font-semibold mt-0.5">
                Identidad & Trazabilidad
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-rose-500 font-semibold tabular-nums">
                {accessiblePersons.length} legajos
              </span>
              <BulkImportButton moduleId="documentacion_pasaporte" variant="compact" />
            </div>
          </div>

          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar socio, legajo o categoría..."
            className={`w-full px-3 py-2 rounded-xl text-xs border outline-none ${
              isDark
                ? 'bg-[#0B0E14] border-white/[0.08] text-slate-100 focus:border-rose-500/60'
                : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-rose-500'
            }`}
          />

          <div className="space-y-1.5 max-h-[460px] overflow-y-auto pr-1">
            {accessiblePersons.map((p) => {
              const selected = p.id === activePerson.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectPerson(p.id)}
                  className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                    selected
                      ? isDark
                        ? 'bg-rose-500/12 border-rose-500/50 text-white'
                        : 'bg-rose-50 border-rose-300 text-slate-900'
                      : isDark
                      ? 'bg-[#0B0E14]/70 border-white/[0.06] hover:border-white/[0.14]'
                      : 'bg-slate-50/80 border-slate-200/80 hover:border-slate-300'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold truncate">{p.fullName}</span>
                      {p.isMinor && (
                        <Lock
                          className="w-3 h-3 text-amber-400 shrink-0"
                          aria-label="Menor protegido"
                        />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">
                      {p.legajoCode} · {p.profileKind} · {p.categoryName}
                    </p>
                  </div>
                  <span
                    className={`font-mono text-[11px] font-semibold tabular-nums ${
                      p.passportScore >= 85 ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  >
                    {p.passportScore}%
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right Full Passport View */}
      <div className="lg:col-span-8 space-y-4">
        {/* Official Digital Card Header */}
        <div
          style={{
            borderColor: `${activeInstitution.primaryColor}40`,
          }}
          className={`p-5 rounded-2xl border relative overflow-hidden ${
            isDark ? 'bg-[#0F131C]' : 'bg-white shadow-sm'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div
                style={{
                  background: `linear-gradient(135deg, ${activeInstitution.primaryColor}, ${activeInstitution.secondaryColor})`,
                }}
                className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-display font-bold text-lg shrink-0 shadow-lg"
              >
                {activePerson.fullName
                  .split(' ')
                  .slice(0, 2)
                  .map((w) => w[0])
                  .join('')
                  .toUpperCase()}
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-400">
                  <span className="text-rose-500 font-semibold">{activePerson.legajoCode}</span>
                  <span>·</span>
                  <span>{activeInstitution.name}</span>
                  <span>·</span>
                  <span>{activePerson.profileKind}</span>
                </div>
                <h2 className="text-xl font-display font-bold flex items-center gap-2">
                  <span>{activePerson.fullName}</span>
                  {activePerson.status === 'Habilitado' && (
                    <BadgeCheck className="w-5 h-5 text-emerald-400 shrink-0" />
                  )}
                </h2>
                <p className="text-xs text-slate-400">
                  {activePerson.primaryDiscipline} · {activePerson.categoryName} ·{' '}
                  {activePerson.positionOrSpecialty || activePerson.roleTag}
                  {activePerson.groupNames.length > 0
                    ? ` · Grupos: ${activePerson.groupNames.join(', ')}`
                    : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 self-end sm:self-center">
              <div className="p-2 rounded-xl bg-white border border-slate-200 shrink-0">
                <QRCodeSVG value={smartQrPayload} size={74} level="M" />
              </div>
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={handleOpenLiveQR}
                  className="px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>Credencial Live</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
                    isDark
                      ? 'border-white/[0.12] hover:bg-white/[0.06]'
                      : 'border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Imprimir</span>
                </button>
                {onEditPerson && isStaff && (
                  <button
                    type="button"
                    onClick={() => onEditPerson(activePerson)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                      isDark
                        ? 'border-white/[0.12] hover:bg-white/[0.06]'
                        : 'border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    Editar Ficha
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Compliance & Passport Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-slate-200/70 dark:border-white/[0.08]">
            <div>
              <p className="text-[11px] text-slate-400">Índice Pasaporte</p>
              <p className="text-base font-mono font-bold tabular-nums text-emerald-400">
                {activePerson.passportScore}/100
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-400">Presentismo</p>
              <p className="text-base font-mono font-bold tabular-nums">
                {activePerson.attendancePct}%
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-400">Apto Médico</p>
              <p
                className={`text-sm font-semibold ${
                  activePerson.medicalBadge === 'Vigente'
                    ? 'text-emerald-400'
                    : 'text-amber-400'
                }`}
              >
                {activePerson.medicalBadge}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-400">Estado Societario</p>
              <p className="text-sm font-semibold">{activePerson.feeStatus}</p>
            </div>
          </div>
        </div>

        {/* Minor & Private Data Protection Banner */}
        {activePerson.isMinor && (
          <div
            className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
              access.allowed
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
            }`}
          >
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                {access.allowed
                  ? 'Protocolo de Protección de Menores Activo'
                  : 'Información Privada y de Menor Protegida por RBAC'}
              </p>
              <p className="text-[11px] opacity-90 mt-0.5">
                {access.allowed
                  ? `Acceso autorizado (${access.reason === 'staff' ? 'Staff habilitado' : access.reason === 'guardian' ? 'Responsable legal vinculado' : 'Titular'}). Los documentos del menor quedan restringidos a esta institución.`
                  : 'Tu rol actual solo visualiza datos deportivos públicos de directorio. DNI, domicilio, historial médico y documentos del menor están ocultos.'}
              </p>
            </div>
          </div>
        )}

        {/* Lifecycle Modules Connected to personId */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Identity & Protected PII Card */}
          <div
            className={`p-4 rounded-2xl border space-y-3 text-xs ${
              isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between">
              <h4 className="font-semibold flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-sky-400" />
                <span>Identidad Central & Contacto</span>
              </h4>
              <span className="font-mono text-[10px] text-slate-400">
                {access.allowed ? 'Desbloqueado' : 'Enmascarado'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-[11px]">
              <div>
                <p className="text-slate-400">DNI / Documento</p>
                <p className="font-mono font-medium mt-0.5">
                  {access.allowed ? dossier?.dni || 'Sin cargar' : maskDni(dossier?.dni)}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Edad / Nacimiento</p>
                <p className="font-mono font-medium mt-0.5">
                  {access.allowed
                    ? age !== null
                      ? `${age} años (${dossier?.birthDateISO})`
                      : '—'
                    : activePerson.isMinor
                    ? 'Menor (<18)'
                    : 'Mayor de edad'}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Email</p>
                <p className="font-medium truncate mt-0.5">
                  {access.allowed ? dossier?.email || '—' : 'Acceso restringido'}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Teléfono / Emergencia</p>
                <p className="font-mono font-medium mt-0.5">
                  {access.allowed ? dossier?.phone || dossier?.emergencyPhone || '—' : 'Acceso restringido'}
                </p>
              </div>
            </div>
            {access.allowed && dossier && (
              <div className="pt-2.5 border-t border-slate-200/70 dark:border-white/[0.08] space-y-1 text-[11px]">
                <p>
                  <span className="text-slate-400">Grupo Sanguíneo:</span>{' '}
                  <span className="font-mono font-semibold text-rose-400">
                    {dossier.bloodType || '—'}
                  </span>
                  {dossier.medicalInsurance ? ` · ${dossier.medicalInsurance}` : ''}
                </p>
                {access.canViewClinicalNotes ? (
                  <p className="text-slate-300">
                    <span className="text-slate-400">Nota clínica / Alergias:</span>{' '}
                    {dossier.allergies || 'Sin alergias'} {dossier.medicalNotes ? `· ${dossier.medicalNotes}` : ''}
                  </p>
                ) : (
                  <p className="text-slate-400">
                    Nota clínica reservada para Staff de Salud / Dirección.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Connected Ecosystem Timeline (Clearances, Contracts, Family) */}
          <div
            className={`p-4 rounded-2xl border space-y-3 text-xs ${
              isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <h4 className="font-semibold flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-emerald-400" />
              <span>Conexiones Institucionales ({activeInstitution.code})</span>
            </h4>
            <div className="space-y-2 text-[11px]">
              <div className="flex items-center justify-between p-2 rounded-lg bg-slate-500/5 border border-white/[0.05]">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  Habilitaciones y Pases
                </span>
                <span className="font-mono font-semibold">
                  {subSummary?.clearanceStatus || activePerson.status}
                  {subSummary?.clearancesCount ? ` (${subSummary.clearancesCount})` : ''}
                </span>
              </div>

              <div className="flex items-center justify-between p-2 rounded-lg bg-slate-500/5 border border-white/[0.05]">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-sky-400" />
                  Contratos / Vínculo RRHH
                </span>
                <span className="font-mono font-semibold">
                  {isLeadership
                    ? subSummary?.activeContractTitle || subSummary?.hrRole || activePerson.squadRole
                    : 'Solo Dirección / RRHH'}
                </span>
              </div>

              <div className="flex items-center justify-between p-2 rounded-lg bg-slate-500/5 border border-white/[0.05]">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <HeartPulse className="w-3.5 h-3.5 text-rose-400" />
                  Disponibilidad Física
                </span>
                <span className="font-mono font-semibold tabular-nums">
                  {activePerson.availabilityPct}%
                </span>
              </div>

              {activePerson.isMinor && (
                <div className="flex items-center justify-between p-2 rounded-lg bg-slate-500/5 border border-white/[0.05]">
                  <span className="text-slate-400 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-amber-400" />
                    Responsable & Autorizaciones
                  </span>
                  <span className="font-mono font-semibold">
                    {access.allowed
                      ? `${linkedFamily?.guardianName || dossier?.guardianName || 'Asignado'} · ${
                          personAuths.filter((a) => a.status === 'Autorizado').length
                        }/${personAuths.length} OK`
                      : 'Protegido'}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Historial de Convocatorias (Temporada) */}
        {activePersonConvStats && (
          <div
            className={`p-4 rounded-2xl border space-y-3 text-xs ${
              isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-semibold">
                Historial de Convocatorias esta temporada
              </h4>
              <button
                type="button"
                onClick={() => navigateTo('convocatorias_citaciones')}
                className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
              >
                Abrir Convocatorias
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 text-center tabular-nums">
              <div className="p-2.5 rounded-xl bg-slate-500/5 border border-white/[0.05]">
                <p className="font-mono text-base font-extrabold">{activePersonConvStats.totalConvocatorias}</p>
                <p className="text-[10px] text-slate-400">Convocatorias</p>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-500/5 border border-white/[0.05]">
                <p className="font-mono text-base font-extrabold text-emerald-400">{activePersonConvStats.titularCount}</p>
                <p className="text-[10px] text-slate-400">Titular</p>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-500/5 border border-white/[0.05]">
                <p className="font-mono text-base font-extrabold text-amber-400">{activePersonConvStats.suplenteCount}</p>
                <p className="text-[10px] text-slate-400">Suplente</p>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-500/5 border border-white/[0.05]">
                <p className="font-mono text-base font-extrabold text-sky-400">{activePersonConvStats.asistenciasCount}</p>
                <p className="text-[10px] text-slate-400">Asistencias</p>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-500/5 border border-white/[0.05]">
                <p className="font-mono text-base font-extrabold text-rose-400">{activePersonConvStats.noAsistioCount}</p>
                <p className="text-[10px] text-slate-400">No asistió</p>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-500/5 border border-white/[0.05]">
                <p className="font-mono text-base font-extrabold">{activePersonConvStats.totalMinutesPlayed}&apos;</p>
                <p className="text-[10px] text-slate-400">Minutos</p>
              </div>
            </div>
          </div>
        )}

        {/* Private Documents Vault Section */}
        <div
          className={`p-4 rounded-2xl border space-y-3 text-xs ${
            isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between">
            <h4 className="font-semibold flex items-center gap-1.5">
              <FileCheck2 className="w-4 h-4 text-rose-500" />
              <span>Bóveda Documental Protegida</span>
            </h4>
            <span className="text-[11px] font-mono text-slate-400">
              {access.allowed
                ? `${dossier?.documents.length || 0} documentos privados`
                : 'Acceso restringido por privacidad'}
            </span>
          </div>

          {!access.allowed ? (
            <div className="p-4 rounded-xl border border-dashed border-slate-300/30 text-center text-[11px] text-slate-400 flex flex-col items-center gap-1.5">
              <Lock className="w-4 h-4 text-amber-400" />
              <span>
                Los documentos personales y autorizaciones de menores solo son visibles para Staff autorizado, el titular o su responsable legal.
              </span>
            </div>
          ) : (dossier?.documents || []).length === 0 ? (
            <p className="text-[11px] text-slate-400">
              Sin documentos privados registrados aún en el dossier central.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {dossier!.documents.map((doc) => (
                <div
                  key={doc.id}
                  className={`p-3 rounded-xl border flex items-start justify-between gap-2 ${
                    isDark ? 'bg-[#0B0E14] border-white/[0.06]' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                      <span className="font-semibold truncate">{doc.title}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {doc.docType} · Subido por {doc.uploadedBy}
                      {doc.expiresAtISO ? ` · Vence ${doc.expiresAtISO}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {doc.verified && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    )}
                    {doc.minorProtected && (
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
