import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Building2,
  CalendarRange,
  CheckCircle2,
  Download,
  FileText,
  Gavel,
  MapPin,
  Plus,
  Printer,
  RefreshCw,
  Trash2,
  Users,
  Vote,
} from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import {
  exportInstitutionalTableCSV,
  exportInstitutionalTablePDF,
} from '../../../lib/institutionalAdminPure';
import type {
  AdminModuleKey,
  AuthorityRecord,
  GovernanceVoteRecord,
  InstitutionalIdentityConfig,
  InstitutionalSeasonRecord,
  RegulationAcceptanceRecord,
  RegulationCategory,
  RegulationDocRecord,
} from '../../../types/institutionalAdmin';
import type { AdminSharedProps } from './adminViewProps';

const REGULATION_CATEGORIES: RegulationCategory[] = [
  'Reglamento Institucional',
  'Reglamento Deportivo',
  'Código de Convivencia',
  'Reglamento Financiero',
  'Protocolo de Seguridad',
  'Protocolo de Emergencia',
  'Política de Privacidad',
];

const SEASON_CHECKLIST_ITEMS = [
  'Definir cronograma oficial de categorías y cupos',
  'Publicar reglamentos y aranceles vigentes',
  'Validar pólizas de seguros y habilitaciones municipales',
  'Confirmar designación de directivos, coordinadores y entrenadores',
  'Habilitar renovaciones e inscripciones del ciclo',
];

export const GroupGobiernoViews: React.FC<
  AdminSharedProps & { moduleKey: Extract<AdminModuleKey, 'm01_identidad' | 'm02_autoridades' | 'm03_reglamentos' | 'm04_temporadas'> }
> = ({
  moduleKey,
  isDark,
  bundle,
  identity,
  saveRecord,
  removeRecord,
  categoryRegistry,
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
    updateActiveInstitution,
    addBranchToInstitution,
    user,
    logAudit,
    addNotification,
    requestDoubleConfirm,
    navigateTo,
  } = useSportPro();

  // M01 Identity state
  const [identForm, setIdentForm] = useState<InstitutionalIdentityConfig>(() => identity);
  const [primaryColor, setPrimaryColor] = useState(activeInstitution.primaryColor);
  const [secondaryColor, setSecondaryColor] = useState(activeInstitution.secondaryColor);
  const [crestInitials, setCrestInitials] = useState(activeInstitution.crestInitials);
  const [branchName, setBranchName] = useState('');
  const [branchAddr, setBranchAddr] = useState('');
  const [branchMain, setBranchMain] = useState(false);

  // M02 Authorities & Votes state
  const [authTab, setAuthTab] = useState<'autoridades' | 'votaciones'>('autoridades');
  const [authForm, setAuthForm] = useState({
    fullName: '',
    positionTitle: '',
    governingBody: 'Comisión Directiva' as AuthorityRecord['governingBody'],
    reportsToId: '',
    sedeName: activeInstitution.branches?.[0]?.name || 'Sede Central',
    termStartISO: new Date().toISOString().slice(0, 10),
    termEndISO: `${new Date().getFullYear() + 2}-12-31`,
    appointmentActRef: '',
    email: '',
    phone: '',
  });
  const [voteForm, setVoteForm] = useState({
    code: `RES-${new Date().getFullYear()}-${String(bundle.votes.length + 1).padStart(2, '0')}`,
    governingBody: 'Comisión Directiva',
    title: '',
    resolutionText: '',
    quorumLabel: 'Mayoría Simple',
  });

  // M03 Regulations state
  const [regTab, setRegTab] = useState<'normativas' | 'aceptaciones'>('normativas');
  const [regForm, setRegForm] = useState({
    category: 'Reglamento Institucional' as RegulationCategory,
    title: '',
    version: '1.0',
    effectiveDateISO: new Date().toISOString().slice(0, 10),
    summary: '',
    fullText: '',
    requiresAcceptance: true,
  });
  const [acceptForm, setAcceptForm] = useState({
    regulationId: bundle.regulations[0]?.id || '',
    memberName: '',
    dni: '',
    role: 'Atleta/Deportista',
    method: 'Portal' as RegulationAcceptanceRecord['method'],
  });

  // M04 Seasons state
  const [seasonForm, setSeasonForm] = useState({
    code: `TEMP-${new Date().getFullYear()}`,
    name: `Temporada Institucional ${new Date().getFullYear()}`,
    startDateISO: `${new Date().getFullYear()}-02-01`,
    endDateISO: `${new Date().getFullYear()}-12-20`,
    annualPlanSummary: '',
    targetMembers: 250,
    projectedIncomeARS: 12000000,
  });
  const [migrateTargetYear, setMigrateTargetYear] = useState(new Date().getFullYear() + 1);
  const [migrateArchiveOld, setMigrateArchiveOld] = useState(false);

  const branches = useMemo(() => {
    if (activeInstitution.branches && activeInstitution.branches.length > 0) {
      return activeInstitution.branches;
    }
    return [
      {
        id: `main_${activeInstitution.id}`,
        name: 'Sede Central',
        address: identForm.legalAddress || 'Dirección principal',
        isMain: true,
        active: true,
      },
    ];
  }, [activeInstitution.branches, activeInstitution.id, identForm.legalAddress]);

  const handleSaveIdentity = async (e: React.FormEvent) => {
    e.preventDefault();
    const updated: InstitutionalIdentityConfig = {
      ...identForm,
      id: `identity_${activeInstitution.id}`,
      institutionId: activeInstitution.id,
      updatedAtISO: new Date().toISOString(),
    };
    updateActiveInstitution({
      name: updated.commercialName || updated.legalName || activeInstitution.name,
      primaryColor,
      secondaryColor,
      crestInitials: crestInitials.slice(0, 5).toUpperCase() || activeInstitution.crestInitials,
    });
    await saveRecord(
      'identity_profile',
      updated.legalName || activeInstitution.name,
      'Vigente',
      updated,
      (prev) => ({ ...prev, identity: updated })
    );
    logAudit('Actualizó Identidad', 'Gobierno Institucional', `Actualizó perfil legal/institucional de ${updated.legalName}`);
    addNotification({ title: 'Identidad Institucional', body: 'Identidad y configuración institucional guardadas', level: 'info', moduleId: 'administracion_institucional' });
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 400000) {
      addNotification({ title: 'Tamaño excedido', body: 'El escudo/logo debe pesar menos de 400 KB', level: 'warning', moduleId: 'administracion_institucional' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setIdentForm((p) => ({ ...p, logoDataUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchName.trim()) return;
    await addBranchToInstitution(activeInstitution.id, {
      id: `br_${Date.now()}`,
      name: branchName.trim(),
      code: `SED-${String(branches.length + 1).padStart(2, '0')}`,
      address: branchAddr.trim() || 'Sin dirección declarada',
      isPrimary: branchMain,
      active: true,
    });
    logAudit('Alta de Sede', 'Identidad y Sedes', `Agregó sede "${branchName.trim()}"`);
    addNotification({ title: 'Sede Agregada', body: `Sede "${branchName.trim()}" agregada y sincronizada`, level: 'info', moduleId: 'administracion_institucional' });
    setBranchName('');
    setBranchAddr('');
    setBranchMain(false);
  };

  // M01 VIEW
  if (moduleKey === 'm01_identidad') {
    return (
      <div className="space-y-4">
        <form onSubmit={(e) => void handleSaveIdentity(e)} className={cardCls}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className={`text-base font-bold ${textPrimary}`}>
                1. Identidad, Perfil Legal y Configuración Institucional
              </h3>
              <p className={`text-xs ${textMuted}`}>
                Razón social, escudo, colores corporativos, datos fiscales, historia, misión/visión, horarios y canales oficiales.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => navigateTo('personalizacion')}
                className={btnSecondaryCls}
              >
                Abrir Personalización Visual
              </button>
              <button type="submit" className={btnPrimaryCls}>
                Guardar Identidad
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Razón Social / Nombre Legal</label>
              <input
                className={inputCls}
                value={identForm.legalName}
                onChange={(e) => setIdentForm((p) => ({ ...p, legalName: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Nombre Comercial / Club</label>
              <input
                className={inputCls}
                value={identForm.commercialName}
                onChange={(e) => setIdentForm((p) => ({ ...p, commercialName: e.target.value }))}
              />
            </div>
            <div>
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>CUIT / Registro Fiscal</label>
              <input
                className={inputCls}
                placeholder="30-00000000-0"
                value={identForm.taxId}
                onChange={(e) => setIdentForm((p) => ({ ...p, taxId: e.target.value }))}
              />
            </div>

            <div>
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Figura Jurídica / Rubro</label>
              <input
                className={inputCls}
                value={identForm.legalStatus}
                onChange={(e) => setIdentForm((p) => ({ ...p, legalStatus: e.target.value }))}
              />
            </div>
            <div>
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Año de Fundación</label>
              <input
                className={inputCls}
                placeholder="Ej: 1984"
                value={identForm.foundationYear}
                onChange={(e) => setIdentForm((p) => ({ ...p, foundationYear: e.target.value }))}
              />
            </div>
            <div>
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Siglas / Escudo Corto</label>
              <input
                className={inputCls}
                maxLength={5}
                value={crestInitials}
                onChange={(e) => setCrestInitials(e.target.value)}
              />
            </div>

            <div className="flex items-center gap-3">
              <div className="flex-1">
                <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Color Primario</label>
                <input
                  type="color"
                  className="h-9 w-full rounded cursor-pointer border border-white/15 bg-transparent"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                />
              </div>
              <div className="flex-1">
                <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Color Secundario</label>
                <input
                  type="color"
                  className="h-9 w-full rounded cursor-pointer border border-white/15 bg-transparent"
                  value={secondaryColor}
                  onChange={(e) => setSecondaryColor(e.target.value)}
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Escudo / Logotipo Oficial (PNG/JPG &lt; 400KB)</label>
              <div className="flex items-center gap-3">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className={`text-xs ${textMuted}`}
                />
                {identForm.logoDataUrl && (
                  <button
                    type="button"
                    onClick={() => setIdentForm((p) => ({ ...p, logoDataUrl: undefined }))}
                    className="text-xs text-red-400 hover:underline"
                  >
                    Quitar imagen
                  </button>
                )}
              </div>
            </div>

            <div>
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Domicilio Legal</label>
              <input
                className={inputCls}
                value={identForm.legalAddress}
                onChange={(e) => setIdentForm((p) => ({ ...p, legalAddress: e.target.value }))}
              />
            </div>
            <div>
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Email Oficial</label>
              <input
                type="email"
                className={inputCls}
                value={identForm.officialEmail}
                onChange={(e) => setIdentForm((p) => ({ ...p, officialEmail: e.target.value }))}
              />
            </div>
            <div>
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Teléfono / WhatsApp Oficial</label>
              <input
                className={inputCls}
                value={identForm.officialPhone}
                onChange={(e) => setIdentForm((p) => ({ ...p, officialPhone: e.target.value }))}
              />
            </div>

            <div>
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Sitio Web Oficial</label>
              <input
                className={inputCls}
                placeholder="https://..."
                value={identForm.websiteUrl}
                onChange={(e) => setIdentForm((p) => ({ ...p, websiteUrl: e.target.value }))}
              />
            </div>
            <div>
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Instagram / Redes</label>
              <input
                className={inputCls}
                placeholder="@cluboficial"
                value={identForm.instagramHandle}
                onChange={(e) => setIdentForm((p) => ({ ...p, instagramHandle: e.target.value }))}
              />
            </div>
            <div>
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Horarios de Atención</label>
              <input
                className={inputCls}
                value={identForm.adminOfficeHours}
                onChange={(e) => setIdentForm((p) => ({ ...p, adminOfficeHours: e.target.value }))}
              />
            </div>

            <div className="md:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-3 mt-1">
              <div>
                <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Historia Institucional</label>
                <textarea
                  rows={3}
                  className={inputCls}
                  value={identForm.history}
                  onChange={(e) => setIdentForm((p) => ({ ...p, history: e.target.value }))}
                />
              </div>
              <div>
                <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Misión</label>
                <textarea
                  rows={3}
                  className={inputCls}
                  value={identForm.mission}
                  onChange={(e) => setIdentForm((p) => ({ ...p, mission: e.target.value }))}
                />
              </div>
              <div>
                <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Visión y Valores</label>
                <textarea
                  rows={3}
                  className={inputCls}
                  value={identForm.vision}
                  onChange={(e) => setIdentForm((p) => ({ ...p, vision: e.target.value }))}
                />
              </div>
            </div>
          </div>
        </form>

        {/* Sedes Management */}
        <div className={cardCls}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h4 className={`text-sm font-bold flex items-center gap-2 ${textPrimary}`}>
              <MapPin className="w-4 h-4 text-[#C83246]" />
              <span>Dirección y Sedes Activas ({branches.length})</span>
            </h4>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
            {branches.map((b) => (
              <div key={b.id} className={subCardCls}>
                <div className="flex items-center justify-between">
                  <p className={`text-xs font-bold ${textPrimary}`}>{b.name}</p>
                  {('isPrimary' in b ? b.isPrimary : false) && (
                    <span className="text-[10px] font-bold uppercase text-[#C83246]">Principal</span>
                  )}
                </div>
                <p className={`text-xs mt-1 ${textMuted}`}>{b.address}</p>
              </div>
            ))}
          </div>

          <form onSubmit={(e) => void handleAddBranch(e)} className="grid grid-cols-1 md:grid-cols-4 gap-2.5 items-end">
            <div>
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Nombre de Nueva Sede</label>
              <input
                className={inputCls}
                placeholder="Ej: Anexo Norte"
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
                required
              />
            </div>
            <div className="md:col-span-2">
              <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Dirección / Predio</label>
              <input
                className={inputCls}
                placeholder="Av. del Libertador 2450"
                value={branchAddr}
                onChange={(e) => setBranchAddr(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2">
              <label className={`flex items-center gap-1.5 text-xs ${textMuted}`}>
                <input
                  type="checkbox"
                  checked={branchMain}
                  onChange={(e) => setBranchMain(e.target.checked)}
                />
                <span>Principal</span>
              </label>
              <button type="submit" className={btnPrimaryCls}>
                <Plus className="w-3.5 h-3.5" />
                <span>Agregar Sede</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // M02 AUTHORITIES & GOVERNANCE VOTES
  if (moduleKey === 'm02_autoridades') {
    const handleAddAuthority = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!authForm.fullName.trim() || !authForm.positionTitle.trim()) return;
      const item: AuthorityRecord = {
        id: `auth_${Date.now()}`,
        institutionId: activeInstitution.id,
        fullName: authForm.fullName.trim(),
        positionTitle: authForm.positionTitle.trim(),
        governingBody: authForm.governingBody,
        reportsToId: authForm.reportsToId || undefined,
        sedeName: authForm.sedeName || 'Sede Central',
        termStartISO: authForm.termStartISO,
        termEndISO: authForm.termEndISO,
        appointmentActRef: authForm.appointmentActRef || 'Acta s/n',
        email: authForm.email,
        phone: authForm.phone,
        status: 'Vigente',
        updatedAtISO: new Date().toISOString(),
      };
      await saveRecord('authority', `${item.positionTitle} — ${item.fullName}`, item.status, item, (prev) => ({
        ...prev,
        authorities: [item, ...prev.authorities],
      }));
      logAudit('Designación Directiva', 'Autoridades', `Designó a ${item.fullName} como ${item.positionTitle}`);
      addNotification({ title: 'Autoridad Registrada', body: `Autoridad "${item.fullName}" registrada`, level: 'info', moduleId: 'administracion_institucional' });
      setAuthForm((p) => ({ ...p, fullName: '', positionTitle: '', appointmentActRef: '', email: '', phone: '' }));
    };

    const handleAddVote = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!voteForm.title.trim()) return;
      const item: GovernanceVoteRecord = {
        id: `vote_${Date.now()}`,
        institutionId: activeInstitution.id,
        code: voteForm.code,
        dateISO: new Date().toISOString().slice(0, 10),
        governingBody: voteForm.governingBody,
        title: voteForm.title.trim(),
        resolutionText: voteForm.resolutionText.trim(),
        quorumLabel: voteForm.quorumLabel,
        votesFor: 0,
        votesAgainst: 0,
        abstentions: 0,
        status: 'Abierta',
        updatedAtISO: new Date().toISOString(),
      };
      await saveRecord('governance_vote', `${item.code}: ${item.title}`, item.status, item, (prev) => ({
        ...prev,
        votes: [item, ...prev.votes],
      }));
      logAudit('Nueva Votación Directiva', 'Autoridades', `Abrió resolución ${item.code}: ${item.title}`);
      addNotification({ title: 'Votación Abierta', body: 'Resolución / votación registrada', level: 'info', moduleId: 'administracion_institucional' });
      setVoteForm((p) => ({
        ...p,
        code: `RES-${new Date().getFullYear()}-${String(bundle.votes.length + 2).padStart(2, '0')}`,
        title: '',
        resolutionText: '',
      }));
    };

    const castVote = async (vote: GovernanceVoteRecord, field: 'votesFor' | 'votesAgainst' | 'abstentions') => {
      const updated: GovernanceVoteRecord = {
        ...vote,
        [field]: vote[field] + 1,
        updatedAtISO: new Date().toISOString(),
      };
      await saveRecord('governance_vote', `${updated.code}: ${updated.title}`, updated.status, updated, (prev) => ({
        ...prev,
        votes: prev.votes.map((v) => (v.id === updated.id ? updated : v)),
      }));
    };

    const finalizeVote = async (vote: GovernanceVoteRecord, nextStatus: 'Aprobada' | 'Rechazada') => {
      const updated: GovernanceVoteRecord = {
        ...vote,
        status: nextStatus,
        updatedAtISO: new Date().toISOString(),
      };
      await saveRecord('governance_vote', `${updated.code}: ${updated.title}`, updated.status, updated, (prev) => ({
        ...prev,
        votes: prev.votes.map((v) => (v.id === updated.id ? updated : v)),
      }));
      logAudit('Resolución Cerrada', 'Autoridades', `Marcó ${vote.code} como ${nextStatus}`);
      addNotification({ title: 'Resolución Cerrada', body: `Resolución ${vote.code}: ${nextStatus}`, level: 'info', moduleId: 'administracion_institucional' });
    };

    return (
      <div className="space-y-4">
        <div className={cardCls}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h3 className={`text-base font-bold ${textPrimary}`}>
                2. Autoridades, Comisión Directiva, Actas y Votaciones
              </h3>
              <p className={`text-xs ${textMuted}`}>
                Presidente, vicepresidente, secretario, tesorero, vocales, dirección deportiva, períodos de gestión y resoluciones.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setAuthTab('autoridades')}
                className={authTab === 'autoridades' ? btnPrimaryCls : btnSecondaryCls}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Autoridades ({bundle.authorities.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setAuthTab('votaciones')}
                className={authTab === 'votaciones' ? btnPrimaryCls : btnSecondaryCls}
              >
                <Vote className="w-3.5 h-3.5" />
                <span>Votaciones y Resoluciones ({bundle.votes.length})</span>
              </button>
              <button
                type="button"
                onClick={() => navigateTo('asambleas_actas')}
                className={btnSecondaryCls}
              >
                <Gavel className="w-3.5 h-3.5" />
                <span>Libro de Actas</span>
              </button>
            </div>
          </div>

          {authTab === 'autoridades' ? (
            <div className="space-y-4">
              <form onSubmit={(e) => void handleAddAuthority(e)} className={`${subCardCls} grid grid-cols-1 md:grid-cols-4 gap-2.5`}>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Nombre Completo</label>
                  <input
                    className={inputCls}
                    placeholder="Ej: Dr. Martín Herrera"
                    value={authForm.fullName}
                    onChange={(e) => setAuthForm((p) => ({ ...p, fullName: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Cargo / Designación</label>
                  <input
                    className={inputCls}
                    placeholder="Presidente / Tesorero / Vocal"
                    value={authForm.positionTitle}
                    onChange={(e) => setAuthForm((p) => ({ ...p, positionTitle: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Órgano de Gobierno</label>
                  <select
                    className={inputCls}
                    value={authForm.governingBody}
                    onChange={(e) => setAuthForm((p) => ({ ...p, governingBody: e.target.value as AuthorityRecord['governingBody'] }))}
                  >
                    <option value="Comisión Directiva">Comisión Directiva</option>
                    <option value="Consejo Administrativo">Consejo Administrativo</option>
                    <option value="Dirección Deportiva">Dirección Deportiva</option>
                    <option value="Coordinación General">Coordinación General</option>
                  </select>
                </div>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Reporta a (para Organigrama)</label>
                  <select
                    className={inputCls}
                    value={authForm.reportsToId}
                    onChange={(e) => setAuthForm((p) => ({ ...p, reportsToId: e.target.value }))}
                  >
                    <option value="">Nivel Superior (Raíz)</option>
                    {bundle.authorities.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.positionTitle} · {a.fullName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Inicio Mandato</label>
                  <input
                    type="date"
                    className={inputCls}
                    value={authForm.termStartISO}
                    onChange={(e) => setAuthForm((p) => ({ ...p, termStartISO: e.target.value }))}
                  />
                </div>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Fin Mandato</label>
                  <input
                    type="date"
                    className={inputCls}
                    value={authForm.termEndISO}
                    onChange={(e) => setAuthForm((p) => ({ ...p, termEndISO: e.target.value }))}
                  />
                </div>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Acta de Designación</label>
                  <input
                    className={inputCls}
                    placeholder="Acta Asamblea #14"
                    value={authForm.appointmentActRef}
                    onChange={(e) => setAuthForm((p) => ({ ...p, appointmentActRef: e.target.value }))}
                  />
                </div>
                <div className="flex items-end">
                  <button type="submit" className={`${btnPrimaryCls} w-full justify-center`}>
                    <Plus className="w-3.5 h-3.5" />
                    <span>Designar Autoridad</span>
                  </button>
                </div>
              </form>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className={`border-b text-left ${isDark ? 'border-white/10 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                      <th className="py-2 pr-3 font-semibold">Autoridad</th>
                      <th className="py-2 pr-3 font-semibold">Cargo</th>
                      <th className="py-2 pr-3 font-semibold">Órgano</th>
                      <th className="py-2 pr-3 font-semibold">Período</th>
                      <th className="py-2 pr-3 font-semibold">Acta</th>
                      <th className="py-2 pr-3 font-semibold">Estado</th>
                      <th className="py-2 text-right font-semibold">Acción</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDark ? 'divide-white/10' : 'divide-slate-200'}`}>
                    {bundle.authorities.length === 0 ? (
                      <tr>
                        <td colSpan={7} className={`py-6 text-center ${textMuted}`}>
                          Sin autoridades registradas. Carga Presidente, Tesorero y Directivos arriba para alimentar el Organigrama.
                        </td>
                      </tr>
                    ) : (
                      bundle.authorities.map((a) => (
                        <tr key={a.id}>
                          <td className={`py-2.5 pr-3 font-semibold ${textPrimary}`}>{a.fullName}</td>
                          <td className={`py-2.5 pr-3 ${textPrimary}`}>{a.positionTitle}</td>
                          <td className={`py-2.5 pr-3 ${textMuted}`}>{a.governingBody}</td>
                          <td className={`py-2.5 pr-3 tabular-nums ${textMuted}`}>
                            {a.termStartISO} → {a.termEndISO}
                          </td>
                          <td className={`py-2.5 pr-3 ${textMuted}`}>{a.appointmentActRef}</td>
                          <td className="py-2.5 pr-3">
                            <span className="font-semibold text-emerald-500">{a.status}</span>
                          </td>
                          <td className="py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                requestDoubleConfirm({
                                  title: 'Remover autoridad del padrón directivo',
                                  description: `Se eliminará a ${a.fullName} (${a.positionTitle}).`,
                                  confirmLabel: 'Confirmar baja',
                                  onConfirm: () => {
                                    void removeRecord(a.id, (prev) => ({
                                      ...prev,
                                      authorities: prev.authorities.filter((x) => x.id !== a.id),
                                    }));
                                  },
                                })
                              }
                              className="text-red-400 hover:text-red-300 p-1"
                              title="Eliminar"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <form onSubmit={(e) => void handleAddVote(e)} className={`${subCardCls} grid grid-cols-1 md:grid-cols-4 gap-2.5`}>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Código</label>
                  <input
                    className={inputCls}
                    value={voteForm.code}
                    onChange={(e) => setVoteForm((p) => ({ ...p, code: e.target.value }))}
                  />
                </div>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Órgano</label>
                  <input
                    className={inputCls}
                    value={voteForm.governingBody}
                    onChange={(e) => setVoteForm((p) => ({ ...p, governingBody: e.target.value }))}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Título de la Moción / Resolución</label>
                  <input
                    className={inputCls}
                    placeholder="Ej: Aprobación de presupuesto obra vestuarios"
                    value={voteForm.title}
                    onChange={(e) => setVoteForm((p) => ({ ...p, title: e.target.value }))}
                    required
                  />
                </div>
                <div className="md:col-span-3">
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Detalle / Fundamento</label>
                  <input
                    className={inputCls}
                    value={voteForm.resolutionText}
                    onChange={(e) => setVoteForm((p) => ({ ...p, resolutionText: e.target.value }))}
                  />
                </div>
                <div className="flex items-end">
                  <button type="submit" className={`${btnPrimaryCls} w-full justify-center`}>
                    <Plus className="w-3.5 h-3.5" />
                    <span>Abrir Votación</span>
                  </button>
                </div>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {bundle.votes.map((v) => (
                  <div key={v.id} className={subCardCls}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-bold text-[#C83246]">{v.code} · {v.governingBody}</span>
                        <h4 className={`text-sm font-bold mt-0.5 ${textPrimary}`}>{v.title}</h4>
                        {v.resolutionText && <p className={`text-xs mt-1 ${textMuted}`}>{v.resolutionText}</p>}
                      </div>
                      <span className={`text-xs font-bold ${v.status === 'Aprobada' ? 'text-emerald-500' : v.status === 'Rechazada' ? 'text-red-400' : 'text-amber-500'}`}>
                        {v.status}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-2 border-t border-white/10">
                      <div className="flex gap-2 text-xs tabular-nums">
                        <span className="text-emerald-500 font-semibold">A favor: {v.votesFor}</span>
                        <span className="text-red-400 font-semibold">En contra: {v.votesAgainst}</span>
                        <span className={textMuted}>Abst.: {v.abstentions}</span>
                      </div>
                      {v.status === 'Abierta' && (
                        <div className="flex flex-wrap gap-1.5">
                          <button type="button" onClick={() => void castVote(v, 'votesFor')} className={btnSecondaryCls}>+1 Favor</button>
                          <button type="button" onClick={() => void castVote(v, 'votesAgainst')} className={btnSecondaryCls}>+1 Contra</button>
                          <button type="button" onClick={() => void finalizeVote(v, 'Aprobada')} className={btnPrimaryCls}>Aprobar</button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // M03 REGULATIONS & VERSIONING
  if (moduleKey === 'm03_reglamentos') {
    const handleAddRegulation = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!regForm.title.trim()) return;
      const item: RegulationDocRecord = {
        id: `reg_${Date.now()}`,
        institutionId: activeInstitution.id,
        category: regForm.category,
        title: regForm.title.trim(),
        version: regForm.version.trim() || '1.0',
        effectiveDateISO: regForm.effectiveDateISO,
        summary: regForm.summary.trim(),
        fullText: regForm.fullText.trim(),
        requiresAcceptance: regForm.requiresAcceptance,
        status: 'Vigente',
        versionHistory: [
          {
            version: regForm.version.trim() || '1.0',
            updatedAtISO: new Date().toISOString(),
            author: user?.displayName || 'Dirección',
            changeNote: 'Publicación inicial',
          },
        ],
        updatedAtISO: new Date().toISOString(),
      };
      await saveRecord('regulation', `${item.category}: ${item.title} v${item.version}`, item.status, item, (prev) => ({
        ...prev,
        regulations: [item, ...prev.regulations],
      }));
      logAudit('Publicó Reglamento', 'Reglamentos', `${item.title} v${item.version}`);
      addNotification({ title: 'Reglamento Publicado', body: 'Reglamento publicado y versionado', level: 'info', moduleId: 'administracion_institucional' });
      setRegForm((p) => ({ ...p, title: '', summary: '', fullText: '' }));
    };

    const handleBumpVersion = async (reg: RegulationDocRecord) => {
      const parts = reg.version.split('.').map(Number);
      const nextVer = Number.isFinite(parts[0]) ? `${parts[0]}.${(parts[1] || 0) + 1}` : `${reg.version}.1`;
      const updated: RegulationDocRecord = {
        ...reg,
        version: nextVer,
        versionHistory: [
          {
            version: nextVer,
            updatedAtISO: new Date().toISOString(),
            author: user?.displayName || 'Administrador',
            changeNote: `Actualización normativa v${nextVer}`,
          },
          ...reg.versionHistory,
        ],
        updatedAtISO: new Date().toISOString(),
      };
      await saveRecord('regulation', `${updated.category}: ${updated.title} v${updated.version}`, updated.status, updated, (prev) => ({
        ...prev,
        regulations: prev.regulations.map((r) => (r.id === updated.id ? updated : r)),
      }));
      addNotification({ title: 'Nueva Versión', body: `Nueva versión v${nextVer} publicada`, level: 'info', moduleId: 'administracion_institucional' });
    };

    const handleRegisterAcceptance = async (e: React.FormEvent) => {
      e.preventDefault();
      const targetReg = bundle.regulations.find((r) => r.id === (acceptForm.regulationId || bundle.regulations[0]?.id));
      if (!targetReg || !acceptForm.memberName.trim()) return;
      const item: RegulationAcceptanceRecord = {
        id: `acc_${Date.now()}`,
        institutionId: activeInstitution.id,
        regulationId: targetReg.id,
        regulationTitle: targetReg.title,
        version: targetReg.version,
        memberName: acceptForm.memberName.trim(),
        dni: acceptForm.dni.trim(),
        role: acceptForm.role,
        method: acceptForm.method,
        acceptedAtISO: new Date().toISOString(),
      };
      await saveRecord('regulation_acceptance', `Aceptación ${item.memberName} · ${item.regulationTitle}`, 'Aceptado', item, (prev) => ({
        ...prev,
        acceptances: [item, ...prev.acceptances],
      }));
      logAudit('Aceptación de Reglamento', 'Reglamentos', `${item.memberName} aceptó ${targetReg.title} v${targetReg.version}`);
      addNotification({ title: 'Aceptación Registrada', body: 'Aceptación registrada', level: 'info', moduleId: 'administracion_institucional' });
      setAcceptForm((p) => ({ ...p, memberName: '', dni: '' }));
    };

    return (
      <div className="space-y-4">
        <div className={cardCls}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h3 className={`text-base font-bold ${textPrimary}`}>
                3. Reglamentos, Protocolos, Versionado y Aceptación
              </h3>
              <p className={`text-xs ${textMuted}`}>
                Reglamento institucional, deportivo, convivencia, financiero, protocolos de seguridad/emergencia y privacidad.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setRegTab('normativas')}
                className={regTab === 'normativas' ? btnPrimaryCls : btnSecondaryCls}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Normativas ({bundle.regulations.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setRegTab('aceptaciones')}
                className={regTab === 'aceptaciones' ? btnPrimaryCls : btnSecondaryCls}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Aceptaciones ({bundle.acceptances.length})</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  exportInstitutionalTablePDF({
                    institutionName: identity.legalName || activeInstitution.name,
                    title: 'Compendio de Reglamentos y Normativas Vigentes',
                    headers: ['Categoría', 'Título', 'Versión', 'Vigencia', 'Estado'],
                    rows: bundle.regulations.map((r) => [r.category, r.title, `v${r.version}`, r.effectiveDateISO, r.status]),
                    filenamePrefix: 'reglamentos_institucionales',
                  })
                }
                className={btnSecondaryCls}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>PDF</span>
              </button>
            </div>
          </div>

          {regTab === 'normativas' ? (
            <div className="space-y-4">
              <form onSubmit={(e) => void handleAddRegulation(e)} className={`${subCardCls} grid grid-cols-1 md:grid-cols-4 gap-2.5`}>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Tipo de Normativa</label>
                  <select
                    className={inputCls}
                    value={regForm.category}
                    onChange={(e) => setRegForm((p) => ({ ...p, category: e.target.value as RegulationCategory }))}
                  >
                    {REGULATION_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Título del Documento</label>
                  <input
                    className={inputCls}
                    placeholder="Ej: Protocolo de Emergencias y Evacuación 2026"
                    value={regForm.title}
                    onChange={(e) => setRegForm((p) => ({ ...p, title: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Versión</label>
                  <input
                    className={inputCls}
                    value={regForm.version}
                    onChange={(e) => setRegForm((p) => ({ ...p, version: e.target.value }))}
                  />
                </div>
                <div className="md:col-span-3">
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Resumen / Alcance</label>
                  <input
                    className={inputCls}
                    value={regForm.summary}
                    onChange={(e) => setRegForm((p) => ({ ...p, summary: e.target.value }))}
                  />
                </div>
                <div className="flex items-end">
                  <button type="submit" className={`${btnPrimaryCls} w-full justify-center`}>
                    <Plus className="w-3.5 h-3.5" />
                    <span>Publicar Reglamento</span>
                  </button>
                </div>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {bundle.regulations.map((reg) => (
                  <div key={reg.id} className={subCardCls}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-bold text-[#3B7DDD]">{reg.category}</span>
                        <h4 className={`text-sm font-bold mt-0.5 ${textPrimary}`}>
                          {reg.title} <span className={`font-mono text-xs ${textMuted}`}>v{reg.version}</span>
                        </h4>
                        <p className={`text-xs mt-1 ${textMuted}`}>{reg.summary || 'Sin resumen adjunto'}</p>
                      </div>
                      <span className="text-xs font-bold text-emerald-500">{reg.status}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-3 pt-2 border-t border-white/10 text-xs">
                      <span className={textMuted}>
                        Vigencia: {reg.effectiveDateISO} · {reg.versionHistory.length} versión(es)
                      </span>
                      <div className="flex gap-1.5">
                        <button type="button" onClick={() => void handleBumpVersion(reg)} className={btnSecondaryCls}>
                          Nueva Versión
                        </button>
                        <button
                          type="button"
                          onClick={() => void removeRecord(reg.id, (prev) => ({
                            ...prev,
                            regulations: prev.regulations.filter((x) => x.id !== reg.id),
                          }))}
                          className="text-red-400 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <form onSubmit={(e) => void handleRegisterAcceptance(e)} className={`${subCardCls} grid grid-cols-1 md:grid-cols-5 gap-2.5 items-end`}>
                <div className="md:col-span-2">
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Reglamento</label>
                  <select
                    className={inputCls}
                    value={acceptForm.regulationId || bundle.regulations[0]?.id || ''}
                    onChange={(e) => setAcceptForm((p) => ({ ...p, regulationId: e.target.value }))}
                  >
                    {bundle.regulations.map((r) => (
                      <option key={r.id} value={r.id}>{r.title} (v{r.version})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Socio / Miembro</label>
                  <input
                    className={inputCls}
                    value={acceptForm.memberName}
                    onChange={(e) => setAcceptForm((p) => ({ ...p, memberName: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>DNI</label>
                  <input
                    className={inputCls}
                    value={acceptForm.dni}
                    onChange={(e) => setAcceptForm((p) => ({ ...p, dni: e.target.value }))}
                  />
                </div>
                <button type="submit" className={btnPrimaryCls}>Registrar Aceptación</button>
              </form>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className={`border-b text-left ${isDark ? 'border-white/10 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                      <th className="py-2 pr-3 font-semibold">Miembro</th>
                      <th className="py-2 pr-3 font-semibold">DNI</th>
                      <th className="py-2 pr-3 font-semibold">Reglamento</th>
                      <th className="py-2 pr-3 font-semibold">Versión</th>
                      <th className="py-2 pr-3 font-semibold">Canal</th>
                      <th className="py-2 font-semibold">Fecha</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDark ? 'divide-white/10' : 'divide-slate-200'}`}>
                    {bundle.acceptances.map((acc) => (
                      <tr key={acc.id}>
                        <td className={`py-2 pr-3 font-semibold ${textPrimary}`}>{acc.memberName}</td>
                        <td className={`py-2 pr-3 tabular-nums ${textMuted}`}>{acc.dni || '—'}</td>
                        <td className={`py-2 pr-3 ${textPrimary}`}>{acc.regulationTitle}</td>
                        <td className={`py-2 pr-3 font-mono ${textMuted}`}>v{acc.version}</td>
                        <td className={`py-2 pr-3 ${textMuted}`}>{acc.method}</td>
                        <td className={`py-2 tabular-nums ${textMuted}`}>{acc.acceptedAtISO.slice(0, 10)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // M04 SEASONS & COHORT MIGRATION
  const handleCreateSeason = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!seasonForm.name.trim()) return;
    const item: InstitutionalSeasonRecord = {
      id: `season_${Date.now()}`,
      institutionId: activeInstitution.id,
      code: seasonForm.code.trim(),
      name: seasonForm.name.trim(),
      startDateISO: seasonForm.startDateISO,
      endDateISO: seasonForm.endDateISO,
      status: bundle.seasons.some((s) => s.status === 'Activa') ? 'Planificada' : 'Activa',
      annualPlanSummary: seasonForm.annualPlanSummary.trim(),
      targetMembers: Number(seasonForm.targetMembers) || 0,
      actualMembers: 0,
      projectedIncomeARS: Number(seasonForm.projectedIncomeARS) || 0,
      actualIncomeARS: 0,
      checklistCompleted: [],
      closureReport: '',
      migrations: [],
      updatedAtISO: new Date().toISOString(),
    };
    await saveRecord('season', `${item.code} · ${item.name}`, item.status, item, (prev) => ({
      ...prev,
      seasons: [item, ...prev.seasons],
    }));
    logAudit('Alta de Temporada', 'Temporadas y Ciclos', `Creó ciclo ${item.name}`);
    addNotification({ title: 'Temporada Creada', body: `Temporada "${item.name}" creada`, level: 'info', moduleId: 'administracion_institucional' });
  };

  const handleToggleChecklist = async (season: InstitutionalSeasonRecord, label: string) => {
    const exists = season.checklistCompleted.includes(label);
    const nextList = exists
      ? season.checklistCompleted.filter((x) => x !== label)
      : [...season.checklistCompleted, label];
    const updated: InstitutionalSeasonRecord = {
      ...season,
      checklistCompleted: nextList,
      updatedAtISO: new Date().toISOString(),
    };
    await saveRecord('season', `${updated.code} · ${updated.name}`, updated.status, updated, (prev) => ({
      ...prev,
      seasons: prev.seasons.map((s) => (s.id === updated.id ? updated : s)),
    }));
  };

  const handleMigrateCohort = async (season: InstitutionalSeasonRecord) => {
    const activeIds = categoryRegistry.categories.map((c) => c.id);
    if (activeIds.length === 0) {
      addNotification({ title: 'Sin Categorías', body: 'No hay categorías activas para migrar al nuevo ciclo', level: 'warning', moduleId: 'administracion_institucional' });
      return;
    }
    const res = categoryRegistry.promoteSeasonCohort({
      sourceCategoryIds: activeIds,
      targetSeasonYear: migrateTargetYear,
      archiveSourceCategories: migrateArchiveOld,
      actorName: user?.displayName || 'Dirección Institucional',
    });
    const updated: InstitutionalSeasonRecord = {
      ...season,
      migrations: [
        {
          id: `mig_${Date.now()}`,
          dateISO: new Date().toISOString().slice(0, 10),
          summary: `Migradas ${res.createdCount} categoría(s) al ciclo ${migrateTargetYear} (archivadas origen: ${res.archivedCount}).`,
          affectedCount: res.createdCount,
          actor: user?.displayName || 'Administrador',
        },
        ...season.migrations,
      ],
      updatedAtISO: new Date().toISOString(),
    };
    await saveRecord('season', `${updated.code} · ${updated.name}`, updated.status, updated, (prev) => ({
      ...prev,
      seasons: prev.seasons.map((s) => (s.id === updated.id ? updated : s)),
    }));
    logAudit('Migración de Temporada', 'Temporadas', updated.migrations[0].summary);
    addNotification({ title: 'Migración Ejecutada', body: `Migración ejecutada: ${res.createdCount} categorías preparadas para ${migrateTargetYear}`, level: 'info', moduleId: 'administracion_institucional' });
  };

  const handleChangeSeasonStatus = async (
    season: InstitutionalSeasonRecord,
    nextStatus: InstitutionalSeasonRecord['status']
  ) => {
    const updated: InstitutionalSeasonRecord = {
      ...season,
      status: nextStatus,
      closureReport:
        nextStatus === 'Cerrada'
          ? season.closureReport ||
            `Cierre formal ciclo ${season.name}. Categorías activas: ${categoryRegistry.categories.length}.`
          : season.closureReport,
      updatedAtISO: new Date().toISOString(),
    };
    await saveRecord('season', `${updated.code} · ${updated.name}`, updated.status, updated, (prev) => ({
      ...prev,
      seasons: prev.seasons.map((s) => (s.id === updated.id ? updated : s)),
    }));
    logAudit('Cambio de Estado Temporada', 'Temporadas', `${season.name} → ${nextStatus}`);
    addNotification({ title: 'Estado de Temporada', body: `Temporada "${season.name}" marcada como ${nextStatus}`, level: 'info', moduleId: 'administracion_institucional' });
  };

  return (
    <div className="space-y-4">
      <div className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className={`text-base font-bold ${textPrimary}`}>
              4. Temporadas, Ciclos Institucionales y Migración de Planteles
            </h3>
            <p className={`text-xs ${textMuted}`}>
              Planificación anual, apertura/cierre, renovación automática de categorías, comparativa e informes de cierre.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() =>
                exportInstitutionalTableCSV(
                  'comparativa_temporadas',
                  ['Código', 'Temporada', 'Inicio', 'Fin', 'Estado', 'Meta Socios', 'Presupuesto Ingresos'],
                  bundle.seasons.map((s) => [s.code, s.name, s.startDateISO, s.endDateISO, s.status, s.targetMembers, s.projectedIncomeARS])
                )
              }
              className={btnSecondaryCls}
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar Comparativa</span>
            </button>
            <button type="button" onClick={() => window.print()} className={btnSecondaryCls}>
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir Cierre</span>
            </button>
          </div>
        </div>

        <form onSubmit={(e) => void handleCreateSeason(e)} className={`${subCardCls} grid grid-cols-1 md:grid-cols-6 gap-2.5 mb-4 items-end`}>
          <div>
            <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Código</label>
            <input
              className={inputCls}
              value={seasonForm.code}
              onChange={(e) => setSeasonForm((p) => ({ ...p, code: e.target.value }))}
            />
          </div>
          <div className="md:col-span-2">
            <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Nombre Temporada / Ciclo</label>
            <input
              className={inputCls}
              value={seasonForm.name}
              onChange={(e) => setSeasonForm((p) => ({ ...p, name: e.target.value }))}
              required
            />
          </div>
          <div>
            <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Apertura</label>
            <input
              type="date"
              className={inputCls}
              value={seasonForm.startDateISO}
              onChange={(e) => setSeasonForm((p) => ({ ...p, startDateISO: e.target.value }))}
            />
          </div>
          <div>
            <label className={`text-xs font-semibold block mb-1 ${textMuted}`}>Cierre</label>
            <input
              type="date"
              className={inputCls}
              value={seasonForm.endDateISO}
              onChange={(e) => setSeasonForm((p) => ({ ...p, endDateISO: e.target.value }))}
            />
          </div>
          <button type="submit" className={btnPrimaryCls}>
            <CalendarRange className="w-3.5 h-3.5" />
            <span>Crear Ciclo</span>
          </button>
        </form>

        <div className="space-y-3">
          {bundle.seasons.map((season) => (
            <div key={season.id} className={subCardCls}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="text-xs font-bold text-[#C83246]">{season.code} · {season.status}</span>
                  <h4 className={`text-sm font-bold ${textPrimary}`}>{season.name}</h4>
                  <p className={`text-xs mt-0.5 ${textMuted}`}>
                    {season.startDateISO} al {season.endDateISO} · Meta socios: {season.targetMembers} · Presupuesto: {activeInstitution.currency} {season.projectedIncomeARS.toLocaleString('es-AR')}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {season.status !== 'Activa' && (
                    <button type="button" onClick={() => void handleChangeSeasonStatus(season, 'Activa')} className={btnSecondaryCls}>
                      Activar
                    </button>
                  )}
                  {season.status !== 'Cerrada' && (
                    <button type="button" onClick={() => void handleChangeSeasonStatus(season, 'Cerrada')} className={btnSecondaryCls}>
                      Cerrar Temporada
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 mt-3 pt-3 border-t border-white/10">
                <div>
                  <p className={`text-xs font-bold mb-1.5 ${textPrimary}`}>Checklist de Planificación Anual</p>
                  <div className="space-y-1">
                    {SEASON_CHECKLIST_ITEMS.map((itemLabel) => {
                      const done = season.checklistCompleted.includes(itemLabel);
                      return (
                        <label key={itemLabel} className={`flex items-center gap-2 text-xs cursor-pointer ${done ? 'text-emerald-500 line-through' : textMuted}`}>
                          <input
                            type="checkbox"
                            checked={done}
                            onChange={() => void handleToggleChecklist(season, itemLabel)}
                          />
                          <span>{itemLabel}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className={`text-xs font-bold mb-1.5 ${textPrimary}`}>
                    Renovación de Categorías y Migración de Planteles
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="number"
                      className={`${inputCls} w-28`}
                      value={migrateTargetYear}
                      onChange={(e) => setMigrateTargetYear(Number(e.target.value))}
                    />
                    <label className={`flex items-center gap-1.5 text-xs ${textMuted}`}>
                      <input
                        type="checkbox"
                        checked={migrateArchiveOld}
                        onChange={(e) => setMigrateArchiveOld(e.target.checked)}
                      />
                      <span>Archivar origen</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => void handleMigrateCohort(season)}
                      className={btnPrimaryCls}
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Migrar Categorías ({categoryRegistry.categories.length})</span>
                    </button>
                  </div>
                  {season.migrations.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {season.migrations.slice(0, 3).map((m) => (
                        <p key={m.id} className={`text-[11px] ${textMuted}`}>
                          {m.dateISO} · {m.summary}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
          {bundle.seasons.length === 0 && (
            <p className={`text-xs text-center py-6 ${textMuted}`}>
              Sin temporadas configuradas aún. Crea la temporada actual para gestionar renovaciones de planteles e historial.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
