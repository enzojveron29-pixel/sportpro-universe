import React, { useMemo, useState } from 'react';
import { BulkImportButton } from '../../bulkImport/BulkImportButton';
import {
  AlertCircle,
  CheckCircle2,
  FileSignature,
  Lock,
  PenTool,
  Phone,
  Plus,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import {
  CentralPersonRecord,
  FamilyAuthorizationRecord,
  FamilyLinkRecord,
  isStaffRosterRole,
  maskDni,
} from '../../../lib/personasFirestore';
import { AUTHORIZATION_CATEGORIES } from '../../../lib/familiesUtils';

interface FamiliesUnifiedPanelProps {
  persons: CentralPersonRecord[];
  familyLinks: FamilyLinkRecord[];
  familyAuthorizations: FamilyAuthorizationRecord[];
  onUpsertFamilyLink: (
    link: Omit<
      FamilyLinkRecord,
      'createdAtISO' | 'updatedAtISO' | 'institutionId' | 'ownerUid'
    >
  ) => Promise<FamilyLinkRecord>;
  onUpsertAuthorization: (
    authItem: Omit<
      FamilyAuthorizationRecord,
      'createdAtISO' | 'updatedAtISO' | 'institutionId' | 'ownerUid'
    >
  ) => Promise<FamilyAuthorizationRecord>;
  onOpenPassportForPerson?: (personId: string) => void;
  onToast: (msg: string) => void;
}

export const FamiliesUnifiedPanel: React.FC<FamiliesUnifiedPanelProps> = ({
  persons,
  familyLinks,
  familyAuthorizations,
  onUpsertFamilyLink,
  onUpsertAuthorization,
  onOpenPassportForPerson,
  onToast,
}) => {
  const {
    user,
    effectiveRole,
    activeInstitution,
    theme,
    logAudit,
    addNotification,
    setSignaturePadOpen,
    lastSignatureDataUrl,
    setLastSignatureDataUrl,
  } = useSportPro();

  const isDark = theme === 'dark';
  const isStaff = isStaffRosterRole(effectiveRole);

  const [selectedFamilyId, setSelectedFamilyId] = useState<string>(
    () => familyLinks[0]?.id || ''
  );

  const activeFamily = useMemo(
    () => familyLinks.find((f) => f.id === selectedFamilyId) || familyLinks[0] || null,
    [familyLinks, selectedFamilyId]
  );

  // Register New Responsible / Guardian form
  const [showNewGuardian, setShowNewGuardian] = useState(false);
  const [gName, setGName] = useState('');
  const [gDni, setGDni] = useState('');
  const [gPhone, setGPhone] = useState('');
  const [gEmail, setGEmail] = useState('');
  const [gRelation, setGRelation] = useState('Madre');
  const [gDependentId, setGDependentId] = useState('');

  // New Pickup Contact
  const [pkName, setPkName] = useState('');
  const [pkDni, setPkDni] = useState('');
  const [pkPhone, setPkPhone] = useState('');
  const [pkRelation, setPkRelation] = useState('Familiar autorizado');

  // New Authorization Form (Staff or Guardian)
  const [authTitle, setAuthTitle] = useState('');
  const [authCategory, setAuthCategory] = useState<string>(AUTHORIZATION_CATEGORIES[0]);
  const [authMinorId, setAuthMinorId] = useState('');
  const [authDateISO, setAuthDateISO] = useState(new Date().toISOString().slice(0, 10));
  const [authLocation, setAuthLocation] = useState(activeInstitution.name);
  const [authDescription, setAuthDescription] = useState('');

  // Track signature pad target
  const [signingAuthId, setSigningAuthId] = useState<string | null>(null);

  React.useEffect(() => {
    if (signingAuthId && lastSignatureDataUrl && activeFamily) {
      const target = familyAuthorizations.find((a) => a.id === signingAuthId);
      if (target) {
        void onUpsertAuthorization({
          ...target,
          status: 'Autorizado',
          signedByUid: user?.uid || activeFamily.guardianUid,
          signedByName: user?.displayName || activeFamily.guardianName,
          signedAtISO: new Date().toISOString(),
          signatureRef: `sig-verified://${activeFamily.id}/${target.id}`,
          signaturePreviewUrl: lastSignatureDataUrl,
        });
        logAudit(
          'Firma Digital Autorización Familiar',
          'portal_familias',
          `Autorización ${target.title} firmada por ${user?.displayName || activeFamily.guardianName}`
        );
        addNotification({
          title: `Autorización firmada · ${target.minorName}`,
          body: `${target.title} firmada digitalmente por ${user?.displayName || activeFamily.guardianName}`,
          level: 'info',
          moduleId: 'portal_familias',
        });
        onToast('Autorización firmada digitalmente y guardada en Firestore.');
      }
      setSigningAuthId(null);
      setLastSignatureDataUrl('');
    }
  }, [
    signingAuthId,
    lastSignatureDataUrl,
    activeFamily,
    familyAuthorizations,
    user?.uid,
    user?.displayName,
    onUpsertAuthorization,
    logAudit,
    addNotification,
    onToast,
    setLastSignatureDataUrl,
  ]);

  const minorPersons = useMemo(
    () => persons.filter((p) => p.isMinor || p.profileKind === 'Deportista'),
    [persons]
  );

  const familyAuthorizationsScoped = useMemo(() => {
    if (!activeFamily) return [];
    return familyAuthorizations.filter((a) => a.familyId === activeFamily.id);
  }, [familyAuthorizations, activeFamily]);

  const handleRegisterGuardian = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gName.trim() || !gDni.trim()) {
      onToast('Completá nombre completo y DNI del responsable.');
      return;
    }
    const depPerson = persons.find((p) => p.id === gDependentId);
    const guardianUid = isStaff
      ? `guard_${gDni.replace(/\D/g, '') || Date.now()}`
      : user?.uid || `guard_${Date.now()}`;
    const created = await onUpsertFamilyLink({
      id: `fam_${Date.now()}`,
      guardianUid,
      familyTitle: `Familia ${gName.trim().split(' ').slice(-1)[0] || gName.trim()}`,
      guardianName: gName.trim(),
      guardianDni: gDni.trim(),
      guardianPhone: gPhone.trim(),
      guardianEmail: gEmail.trim(),
      relation: gRelation,
      dependentPersonIds: isStaff && depPerson ? [depPerson.id] : [],
      dependentsSummary:
        isStaff && depPerson
          ? [
              {
                personId: depPerson.id,
                name: depPerson.fullName,
                birthDateISO: '2012-01-01',
                category: depPerson.categoryName,
                discipline: depPerson.primaryDiscipline,
                medicalBadge: depPerson.medicalBadge,
                feeStatus: depPerson.feeStatus,
                attendancePct: depPerson.attendancePct,
                minorProtected: depPerson.isMinor,
              },
            ]
          : [],
      pickupContacts: [
        {
          id: `pk_${Date.now()}`,
          name: gName.trim(),
          dni: gDni.trim(),
          phone: gPhone.trim(),
          relation: gRelation,
          active: true,
        },
      ],
      status: 'Activo',
    });
    logAudit(
      'Registro Responsable Familiar',
      'portal_familias',
      `Responsable ${created.guardianName} vinculado (${created.relation})`
    );
    setSelectedFamilyId(created.id);
    setGName('');
    setGDni('');
    setGPhone('');
    setGEmail('');
    setGDependentId('');
    setShowNewGuardian(false);
    onToast('Responsable familiar registrado y sincronizado.');
  };

  const handleBindDependent = async (personId: string) => {
    if (!activeFamily || !personId || !isStaff) return;
    if (activeFamily.dependentPersonIds.includes(personId)) {
      onToast('Este menor ya se encuentra vinculado al responsable.');
      return;
    }
    const p = persons.find((x) => x.id === personId);
    if (!p) return;
    await onUpsertFamilyLink({
      ...activeFamily,
      dependentPersonIds: [...activeFamily.dependentPersonIds, p.id],
      dependentsSummary: [
        ...activeFamily.dependentsSummary,
        {
          personId: p.id,
          name: p.fullName,
          birthDateISO: '2012-01-01',
          category: p.categoryName,
          discipline: p.primaryDiscipline,
          medicalBadge: p.medicalBadge,
          feeStatus: p.feeStatus,
          attendancePct: p.attendancePct,
          minorProtected: p.isMinor,
        },
      ],
    });
    logAudit(
      'Vinculación Menor-Responsable',
      'portal_familias',
      `${p.fullName} vinculado a ${activeFamily.guardianName}`
    );
    onToast(`${p.fullName} vinculado al responsable.`);
  };

  const handleAddPickup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFamily || !pkName.trim() || !pkDni.trim()) return;
    await onUpsertFamilyLink({
      ...activeFamily,
      pickupContacts: [
        ...activeFamily.pickupContacts,
        {
          id: `pk_${Date.now()}`,
          name: pkName.trim(),
          dni: pkDni.trim(),
          phone: pkPhone.trim(),
          relation: pkRelation.trim(),
          active: true,
        },
      ],
    });
    setPkName('');
    setPkDni('');
    setPkPhone('');
    onToast('Persona autorizada de retiro agregada.');
  };

  const handleCreateAuthorization = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFamily || !authTitle.trim()) {
      onToast('Completá el título de la autorización.');
      return;
    }
    const minorId =
      authMinorId ||
      activeFamily.dependentPersonIds[0] ||
      minorPersons[0]?.id ||
      'item_ath_minor_1';
    const minorObj = persons.find((p) => p.id === minorId);
    await onUpsertAuthorization({
      id: `auth_${Date.now()}`,
      familyId: activeFamily.id,
      guardianUid: activeFamily.guardianUid,
      minorPersonId: minorId,
      minorName: minorObj?.fullName || activeFamily.dependentsSummary[0]?.name || 'Menor',
      category: authCategory,
      title: authTitle.trim(),
      eventDateISO: authDateISO,
      location: authLocation.trim() || activeInstitution.name,
      description:
        authDescription.trim() ||
        'Autorización institucional emitida para firma de responsable parental.',
      status: 'Pendiente',
    });
    setAuthTitle('');
    setAuthDescription('');
    onToast('Autorización creada y lista para firma del responsable.');
  };

  const handleQuickApprove = async (authItem: FamilyAuthorizationRecord) => {
    await onUpsertAuthorization({
      ...authItem,
      status: 'Autorizado',
      signedByUid: user?.uid || activeFamily?.guardianUid || 'guardian',
      signedByName: user?.displayName || activeFamily?.guardianName || 'Responsable',
      signedAtISO: new Date().toISOString(),
      signatureRef: `sig-verified://${authItem.familyId}/${authItem.id}`,
    });
    logAudit(
      'Autorización Familiar Aprobada',
      'portal_familias',
      `${authItem.title} autorizada para ${authItem.minorName}`
    );
    onToast('Autorización confirmada y persistida.');
  };

  return (
    <div className="space-y-4">
      {/* Header & Register Guardian Button */}
      <div
        className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
          isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <div>
          <h3 className="text-sm font-display font-bold flex items-center gap-2">
            <Users className="w-4 h-4 text-rose-500" />
            <span>Portal de Familias, Responsables & Autorizaciones de Menores</span>
          </h3>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Aislamiento estricto por <span className="font-mono">guardianUid</span> · Solo el responsable vinculado o Staff habilitado accede a los legajos del menor.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <BulkImportButton
            moduleId="familias"
            alternateModuleIds={['familias', 'padron_central']}
            variant="light"
          />
          <button
            type="button"
            onClick={() => setShowNewGuardian((s) => !s)}
            className="px-3.5 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>{showNewGuardian ? 'Cerrar Registro' : 'Registrar Responsable'}</span>
          </button>
        </div>
      </div>

      {/* Register Guardian Form */}
      {showNewGuardian && (
        <form
          onSubmit={handleRegisterGuardian}
          className={`p-4 rounded-2xl border space-y-3 text-xs ${
            isDark ? 'bg-[#0F131C] border-rose-500/30' : 'bg-rose-50/40 border-rose-200'
          }`}
        >
          <p className="font-semibold text-rose-400 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            <span>Alta de Padre / Madre / Tutor Responsable</span>
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={gName}
              onChange={(e) => setGName(e.target.value)}
              placeholder="Nombre y Apellido *"
              className={`px-3 py-2 rounded-xl border outline-none ${
                isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-white border-slate-300'
              }`}
            />
            <input
              type="text"
              value={gDni}
              onChange={(e) => setGDni(e.target.value)}
              placeholder="DNI Responsable *"
              className={`px-3 py-2 rounded-xl border font-mono outline-none ${
                isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-white border-slate-300'
              }`}
            />
            <select
              value={gRelation}
              onChange={(e) => setGRelation(e.target.value)}
              className={`px-3 py-2 rounded-xl border outline-none ${
                isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-white border-slate-300'
              }`}
            >
              <option value="Madre">Madre</option>
              <option value="Padre">Padre</option>
              <option value="Tutor Legal">Tutor Legal</option>
              <option value="Abuelo/a">Abuelo/a</option>
            </select>
            <input
              type="text"
              value={gPhone}
              onChange={(e) => setGPhone(e.target.value)}
              placeholder="Teléfono WhatsApp"
              className={`px-3 py-2 rounded-xl border outline-none ${
                isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-white border-slate-300'
              }`}
            />
            <input
              type="email"
              value={gEmail}
              onChange={(e) => setGEmail(e.target.value)}
              placeholder="Email de notificaciones"
              className={`px-3 py-2 rounded-xl border outline-none ${
                isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-white border-slate-300'
              }`}
            />
            {isStaff && (
              <select
                value={gDependentId}
                onChange={(e) => setGDependentId(e.target.value)}
                className={`px-3 py-2 rounded-xl border outline-none ${
                  isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-white border-slate-300'
                }`}
              >
                <option value="">Vincular menor del Padrón Central...</option>
                {minorPersons.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.fullName} ({m.categoryName})
                  </option>
                ))}
              </select>
            )}
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold cursor-pointer"
            >
              Guardar Responsable en Firestore
            </button>
          </div>
        </form>
      )}

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Family Accounts & Dependents */}
        <div className="lg:col-span-5 space-y-3">
          <div
            className={`p-4 rounded-2xl border space-y-3 ${
              isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-slate-400">
                Responsables Registrados
              </span>
              <span className="font-mono text-rose-400 tabular-nums">
                {familyLinks.length} grupos
              </span>
            </div>

            {familyLinks.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">
                No hay grupos familiares asignados a tu cuenta en esta sede.
              </p>
            ) : (
              <div className="space-y-2">
                {familyLinks.map((fam) => {
                  const selected = fam.id === activeFamily?.id;
                  return (
                    <button
                      key={fam.id}
                      type="button"
                      onClick={() => setSelectedFamilyId(fam.id)}
                      className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                        selected
                          ? isDark
                            ? 'bg-rose-500/12 border-rose-500/50'
                            : 'bg-rose-50 border-rose-300'
                          : isDark
                          ? 'bg-[#0B0E14] border-white/[0.06] hover:border-white/[0.15]'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold">{fam.familyTitle}</span>
                        <span className="font-mono text-[11px] text-emerald-400">
                          {fam.dependentsSummary.length} menores/socios
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {fam.guardianName} ({fam.relation}) · DNI{' '}
                        {isStaff ? fam.guardianDni : maskDni(fam.guardianDni)}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}

            {activeFamily && (
              <div className="pt-3 border-t border-slate-200/70 dark:border-white/[0.08] space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Menores / Deportistas Vinculados</span>
                  {isStaff && (
                    <select
                      value=""
                      onChange={(e) => {
                        if (e.target.value) void handleBindDependent(e.target.value);
                      }}
                      className={`px-2 py-1 rounded-lg border text-[11px] outline-none ${
                        isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-white border-slate-300'
                      }`}
                    >
                      <option value="">+ Vincular persona...</option>
                      {minorPersons
                        .filter((m) => !activeFamily.dependentPersonIds.includes(m.id))
                        .map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.fullName} ({m.categoryName})
                          </option>
                        ))}
                    </select>
                  )}
                </div>

                <div className="space-y-2">
                  {activeFamily.dependentsSummary.map((dep) => (
                    <div
                      key={dep.personId}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                        isDark ? 'bg-[#0B0E14] border-white/[0.06]' : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-semibold flex items-center gap-1.5">
                          <span className="truncate">{dep.name}</span>
                          {dep.minorProtected && (
                            <Lock className="w-3 h-3 text-amber-400 shrink-0" />
                          )}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {dep.discipline} · {dep.category} · Apto {dep.medicalBadge}
                        </p>
                      </div>
                      {onOpenPassportForPerson && (
                        <button
                          type="button"
                          onClick={() => onOpenPassportForPerson(dep.personId)}
                          className="px-2.5 py-1 rounded-lg bg-sky-500/15 text-sky-400 text-[11px] font-semibold cursor-pointer shrink-0"
                        >
                          Pasaporte
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Pickup Contacts */}
                <div className="pt-2 border-t border-slate-200/70 dark:border-white/[0.08] space-y-2">
                  <p className="font-semibold flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Personas Autorizadas para Retiro</span>
                  </p>
                  <div className="space-y-1.5">
                    {activeFamily.pickupContacts.map((pk) => (
                      <div
                        key={pk.id}
                        className="flex items-center justify-between text-[11px] px-2.5 py-1.5 rounded-lg bg-slate-500/5"
                      >
                        <span>
                          <strong>{pk.name}</strong> ({pk.relation}) · DNI {pk.dni}
                        </span>
                        <span className="font-mono text-slate-400 flex items-center gap-1">
                          <Phone className="w-3 h-3" /> {pk.phone}
                        </span>
                      </div>
                    ))}
                  </div>
                  <form onSubmit={handleAddPickup} className="grid grid-cols-2 gap-1.5 pt-1">
                    <input
                      type="text"
                      value={pkName}
                      onChange={(e) => setPkName(e.target.value)}
                      placeholder="Nombre autorizado"
                      className={`px-2 py-1.5 rounded-lg border text-[11px] outline-none ${
                        isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-white border-slate-300'
                      }`}
                    />
                    <input
                      type="text"
                      value={pkDni}
                      onChange={(e) => setPkDni(e.target.value)}
                      placeholder="DNI"
                      className={`px-2 py-1.5 rounded-lg border text-[11px] font-mono outline-none ${
                        isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-white border-slate-300'
                      }`}
                    />
                    <input
                      type="text"
                      value={pkPhone}
                      onChange={(e) => setPkPhone(e.target.value)}
                      placeholder="Teléfono"
                      className={`px-2 py-1.5 rounded-lg border text-[11px] outline-none ${
                        isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-white border-slate-300'
                      }`}
                    />
                    <button
                      type="submit"
                      className="px-2 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 text-[11px] font-semibold cursor-pointer"
                    >
                      + Agregar Retiro
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Digital Authorizations */}
        <div className="lg:col-span-7 space-y-3">
          <div
            className={`p-4 rounded-2xl border space-y-4 ${
              isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-display font-bold flex items-center gap-2">
                <FileSignature className="w-4 h-4 text-amber-400" />
                <span>Autorizaciones Digitales & Consentimientos</span>
              </h4>
              <span className="font-mono text-xs text-amber-400 tabular-nums">
                {familyAuthorizationsScoped.filter((a) => a.status === 'Pendiente').length}{' '}
                pendientes
              </span>
            </div>

            {activeFamily && (
              <form
                onSubmit={handleCreateAuthorization}
                className={`p-3 rounded-xl border space-y-2 text-xs ${
                  isDark ? 'bg-[#0B0E14] border-white/[0.06]' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <p className="font-semibold text-[11px] flex items-center gap-1.5">
                  <Plus className="w-3.5 h-3.5 text-rose-500" />
                  <span>Nueva Autorización (Gira / Médica / Retiro / Imagen)</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={authTitle}
                    onChange={(e) => setAuthTitle(e.target.value)}
                    placeholder="Título (ej: Viaje Torneo Sub-14) *"
                    className={`px-2.5 py-1.5 rounded-lg border outline-none ${
                      isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-300'
                    }`}
                  />
                  <select
                    value={authCategory}
                    onChange={(e) => setAuthCategory(e.target.value)}
                    className={`px-2.5 py-1.5 rounded-lg border outline-none ${
                      isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-300'
                    }`}
                  >
                    {AUTHORIZATION_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <select
                    value={authMinorId}
                    onChange={(e) => setAuthMinorId(e.target.value)}
                    className={`px-2.5 py-1.5 rounded-lg border outline-none ${
                      isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-300'
                    }`}
                  >
                    {activeFamily.dependentsSummary.map((d) => (
                      <option key={d.personId} value={d.personId}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="date"
                    value={authDateISO}
                    onChange={(e) => setAuthDateISO(e.target.value)}
                    className={`px-2.5 py-1.5 rounded-lg border font-mono outline-none ${
                      isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-300'
                    }`}
                  />
                  <input
                    type="text"
                    value={authLocation}
                    onChange={(e) => setAuthLocation(e.target.value)}
                    placeholder="Sede o destino"
                    className={`px-2.5 py-1.5 rounded-lg border outline-none ${
                      isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-300'
                    }`}
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-600 text-white font-semibold cursor-pointer"
                  >
                    Emitir Autorización
                  </button>
                </div>
                <input
                  type="text"
                  value={authDescription}
                  onChange={(e) => setAuthDescription(e.target.value)}
                  placeholder="Alcance legal y condiciones de la autorización..."
                  className={`w-full px-2.5 py-1.5 rounded-lg border outline-none ${
                    isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-300'
                  }`}
                />
              </form>
            )}

            <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
              {familyAuthorizationsScoped.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400 flex flex-col items-center gap-1.5">
                  <AlertCircle className="w-4 h-4" />
                  <span>Sin autorizaciones registradas para esta familia.</span>
                </div>
              ) : (
                familyAuthorizationsScoped.map((authItem) => (
                  <div
                    key={authItem.id}
                    className={`p-3.5 rounded-xl border space-y-2 text-xs ${
                      isDark ? 'bg-[#0B0E14] border-white/[0.06]' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold">{authItem.title}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {authItem.minorName} · {authItem.category} · {authItem.eventDateISO} ·{' '}
                          {authItem.location}
                        </p>
                      </div>
                      <span
                        className={`font-mono text-[11px] font-semibold ${
                          authItem.status === 'Autorizado'
                            ? 'text-emerald-400'
                            : authItem.status === 'Rechazado'
                            ? 'text-rose-400'
                            : 'text-amber-400'
                        }`}
                      >
                        {authItem.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300">{authItem.description}</p>

                    {authItem.status === 'Autorizado' ? (
                      <div className="flex items-center justify-between pt-1 text-[11px] text-emerald-400">
                        <span className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Firmado digitalmente por {authItem.signedByName} (
                          {authItem.signedAtISO?.slice(0, 10)})
                        </span>
                        <span className="font-mono text-[10px] text-slate-400">
                          {authItem.signatureRef}
                        </span>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setSigningAuthId(authItem.id);
                            setLastSignatureDataUrl('');
                            setSignaturePadOpen(true);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          <PenTool className="w-3.5 h-3.5" />
                          <span>Firmar con Trazado Digital</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleQuickApprove(authItem)}
                          className="px-2.5 py-1.5 rounded-lg border border-emerald-500/30 text-emerald-400 font-semibold cursor-pointer"
                        >
                          Confirmar Autorización
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
