import React, { useEffect, useMemo, useState } from 'react';
import { BulkImportButton } from '../bulkImport/BulkImportButton';
import { resolveBulkImportModuleForAppModule } from '../../lib/bulkImport/moduleSchemas';
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  Download,
  Edit3,
  FileCheck2,
  Film,
  FolderKanban,
  HeartPulse,
  IdCard,
  Layers,
  Lock,
  Mail,
  Plus,
  QrCode,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useSportPro } from '../../context/SportProContext';
import { ALL_ROLES } from '../../data/catalog';
import {
  CLINICAL_NON_DIAGNOSTIC_DISCLAIMER,
  getDietaryAllergySafetyNotice,
} from '../../lib/athlonixValidation';
import { getAx02RoleProfile, inferDefaultAx02RoleForBaseRole } from '../../data/athlonixRoleCatalog';
import { SportProRole } from '../../types/sportpro';
import { useUnifiedCategoryRegistry } from '../../lib/unifiedCategorySync';
import { ClockTimeInput } from './shared/ClockTimeInput';
import {
  CentralPersonProfileKind,
  CentralPersonRecord,
  CentralPersonStatus,
  FeeBadgeStatus,
  MedicalBadgeStatus,
  PersonPrivateDocument,
  PersonPrivateDossier,
  canAccessPersonPrivateDossier,
  findDuplicatePerson,
  isMinorFromBirthDate,
  isStaffRosterRole,
  maskDni,
  maskPhone,
  useCentralPersonasRegistry,
} from '../../lib/personasFirestore';
import { computeAgeYears, PERSON_STATUS_OPTIONS } from '../../lib/personasUtils';
import { CrimsonSectionBanner, NeonKpiCard } from './shared/NeonArenaCard';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { useOptionalHelpCenter } from '../../context/HelpCenterContext';
import { MemberPassportPanel } from './personas/MemberPassportPanel';
import { RequestsAndInvitesPanel } from './personas/RequestsAndInvitesPanel';
import { FamiliesUnifiedPanel } from './personas/FamiliesUnifiedPanel';
import { SubmodulesBridgePanel } from './personas/SubmodulesBridgePanel';
import { useConvocatoriasRegistry } from '../../lib/convocatoriasFirestore';
import { computePlayerConvocatoriaStats } from '../../lib/convocatoriasPure';
import {
  fetchInstitutionMembers,
  registerServerProfessor,
  type InstitutionProfessorOption,
} from '../../lib/registrationClient';
import { isProfessorCoachRole } from '../../lib/membershipUtils';

export type PersonasTab =
  | 'padron'
  | 'categorias'
  | 'solicitudes'
  | 'pasaporte'
  | 'familias'
  | 'submodulos';

interface PersonasModuleProps {
  initialTab?: PersonasTab;
}

const PROFILE_KIND_TABS: Array<'Todos' | CentralPersonProfileKind> = [
  'Todos',
  'Deportista',
  'Socio Gym',
  'Cuerpo Técnico',
  'Staff Salud',
  'Directivo / Admin',
  'Padre/Tutor',
];

const DOC_TYPES: PersonPrivateDocument['docType'][] = [
  'DNI',
  'Apto Médico',
  'Autorización',
  'Contrato',
  'Pase',
  'Seguro',
  'Otro',
];

export const PersonasModule: React.FC<PersonasModuleProps> = ({ initialTab = 'padron' }) => {
  const {
    user,
    effectiveRole,
    activeInstitution,
    activeOrgProfile,
    activeMembership,
    theme,
    moduleItems,
    createModuleItem,
    addNotification,
    logAudit,
    openSmartQR,
    navigateTo,
    navigateWithContext,
  } = useSportPro();

  const isDark = theme === 'dark';
  const isStaff = isStaffRosterRole(effectiveRole);
  const helpCenter = useOptionalHelpCenter();

  const registry = useCentralPersonasRegistry(
    activeInstitution.id,
    user,
    effectiveRole,
    moduleItems
  );
  const taxonomy = useUnifiedCategoryRegistry(activeInstitution.id);

  const [activeTab, setActiveTab] = useState<PersonasTab>(initialTab);
  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const [toastMsg, setToastMsg] = useState('');
  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3400);
  };

  // Directory filters
  const [roleKindFilter, setRoleKindFilter] = useState<'Todos' | CentralPersonProfileKind>('Todos');
  const [disciplineFilter, setDisciplineFilter] = useState<string>('Todas');
  const [categoryFilter, setCategoryFilter] = useState<string>('Todas');
  const [statusFilter, setStatusFilter] = useState<'Todos' | CentralPersonStatus>('Todos');
  const [professorFilter, setProfessorFilter] = useState<string>('Todos');
  const [onlyMyAssigned, setOnlyMyAssigned] = useState<boolean>(false);
  const [serverProfessors, setServerProfessors] = useState<InstitutionProfessorOption[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [selectedPersonId, setSelectedPersonId] = useState<string>(
    () => registry.persons[0]?.id || ''
  );

  const isCurrentUserProfessor = isProfessorCoachRole(effectiveRole);

  useEffect(() => {
    let active = true;
    const loadServerMembers = () => {
      void fetchInstitutionMembers(activeInstitution.id)
        .then(({ members, professors }) => {
          if (!active) return;
          setServerProfessors(professors);
          if (members.length > 0) {
            registry.reconcileApprovedMembers(members);
          }
        })
        .catch(() => undefined);
    };
    loadServerMembers();
    window.addEventListener('sportpro-registrations-updated', loadServerMembers);
    return () => {
      active = false;
      window.removeEventListener('sportpro-registrations-updated', loadServerMembers);
    };
  }, [activeInstitution.id, registry.reconcileApprovedMembers]);

  useEffect(() => {
    if (
      registry.persons.length > 0 &&
      !registry.persons.some((p) => p.id === selectedPersonId)
    ) {
      setSelectedPersonId(registry.persons[0].id);
    }
  }, [registry.persons, selectedPersonId]);

  const selectedPerson = useMemo(
    () => registry.persons.find((p) => p.id === selectedPersonId) || null,
    [registry.persons, selectedPersonId]
  );

  const { convocatorias } = useConvocatoriasRegistry(
    activeInstitution.id,
    activeInstitution.name,
    user,
    effectiveRole,
    registry.persons
  );

  const selectedConvStats = useMemo(
    () =>
      selectedPerson
        ? computePlayerConvocatoriaStats(convocatorias, {
            id: selectedPerson.id,
            linkedUserId: selectedPerson.linkedUserId,
            fullName: selectedPerson.fullName,
          })
        : null,
    [convocatorias, selectedPerson]
  );

  useEffect(() => {
    if (selectedPerson) {
      void registry.loadPrivateDossier(selectedPerson);
    }
  }, [selectedPerson?.id]);

  // Available categories & disciplines combining centralized taxonomy + active AX-01 profile + roster
  const availableDisciplines = useMemo(() => {
    const set = new Set<string>();
    activeOrgProfile.defaultDisciplinesOrServices.forEach((d) => set.add(d));
    taxonomy.disciplines.forEach((d) => set.add(d.name));
    registry.persons.forEach((p) => {
      if (p.primaryDiscipline) set.add(p.primaryDiscipline);
    });
    if (set.size === 0) set.add('General');
    return Array.from(set);
  }, [activeOrgProfile, taxonomy.disciplines, registry.persons]);

  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    activeOrgProfile.defaultCategories.forEach((c) => set.add(c));
    taxonomy.categories.forEach((c) => set.add(c.name));
    registry.persons.forEach((p) => {
      if (p.categoryName) set.add(p.categoryName);
    });
    if (set.size === 0) set.add('General');
    return Array.from(set);
  }, [activeOrgProfile, taxonomy.categories, registry.persons]);

  const professorFilterOptions = useMemo(() => {
    const map = new Map<string, { id: string; name: string }>();
    serverProfessors.forEach((prof) => {
      if (prof.fullName) {
        map.set(prof.id || prof.fullName, { id: prof.id || prof.fullName, name: prof.fullName });
      }
    });
    registry.persons.forEach((p) => {
      if (p.assignedProfessorName) {
        const key = p.assignedProfessorId || p.assignedProfessorName;
        if (!map.has(key)) {
          map.set(key, { id: key, name: p.assignedProfessorName });
        }
      }
      if (p.profileKind === 'Cuerpo Técnico') {
        const key = p.linkedUserId || p.id;
        if (!map.has(key)) {
          map.set(key, { id: key, name: p.fullName });
        }
      }
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [serverProfessors, registry.persons]);

  const myAssignedCount = useMemo(() => {
    const uid = user?.uid || '';
    const myName = (user?.displayName || '').trim().toLowerCase();
    return registry.persons.filter(
      (p) =>
        (uid && p.assignedProfessorId === uid) ||
        (myName && (p.assignedProfessorName || '').trim().toLowerCase() === myName)
    ).length;
  }, [registry.persons, user?.uid, user?.displayName]);

  const filteredPersons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const uid = user?.uid || '';
    const myName = (user?.displayName || '').trim().toLowerCase();
    return registry.persons.filter((p) => {
      if (roleKindFilter !== 'Todos' && p.profileKind !== roleKindFilter) return false;
      if (disciplineFilter !== 'Todas' && p.primaryDiscipline !== disciplineFilter) return false;
      if (categoryFilter !== 'Todas' && p.categoryName !== categoryFilter) return false;
      if (statusFilter !== 'Todos' && p.status !== statusFilter) return false;
      if (onlyMyAssigned) {
        const matchesMe =
          (uid && p.assignedProfessorId === uid) ||
          (myName && (p.assignedProfessorName || '').trim().toLowerCase() === myName);
        if (!matchesMe) return false;
      } else if (professorFilter !== 'Todos') {
        const selectedOpt = professorFilterOptions.find((o) => o.id === professorFilter);
        const matchesProf =
          p.assignedProfessorId === professorFilter ||
          p.assignedProfessorName === professorFilter ||
          (selectedOpt &&
            (p.assignedProfessorName || '').trim().toLowerCase() ===
              selectedOpt.name.trim().toLowerCase());
        if (!matchesProf) return false;
      }
      if (!q) return true;
      const dossier = registry.dossiers[p.id];
      const access = canAccessPersonPrivateDossier({
        role: effectiveRole,
        ax02RoleCode: activeMembership?.ax02RoleCode,
        currentUid: user?.uid,
        person: p,
        dossier,
      });
      const dniSearchable = access.allowed && dossier?.dni ? dossier.dni.toLowerCase() : '';
      return (
        p.fullName.toLowerCase().includes(q) ||
        p.legajoCode.toLowerCase().includes(q) ||
        p.roleTag.toLowerCase().includes(q) ||
        (p.ax02RoleCode || '').toLowerCase().includes(q) ||
        (p.ax02RoleTitle || '').toLowerCase().includes(q) ||
        (p.assignedProfessorName || '').toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        p.primaryDiscipline.toLowerCase().includes(q) ||
        dniSearchable.includes(q)
      );
    });
  }, [
    registry.persons,
    registry.dossiers,
    roleKindFilter,
    disciplineFilter,
    categoryFilter,
    statusFilter,
    professorFilter,
    onlyMyAssigned,
    professorFilterOptions,
    searchQuery,
    effectiveRole,
    activeMembership?.ax02RoleCode,
    user?.uid,
    user?.displayName,
  ]);

  // KPI metrics
  const metrics = useMemo(() => {
    const total = registry.persons.length;
    const minors = registry.persons.filter((p) => p.isMinor).length;
    const pendingItems =
      registry.joinRequests.filter((r) => r.status === 'Pendiente').length +
      registry.invitations.filter((i) => i.status === 'pending').length;
    const passportReady = registry.persons.filter((p) => p.passportScore >= 85).length;
    return { total, minors, pendingItems, passportReady };
  }, [registry.persons, registry.joinRequests, registry.invitations]);

  // Create / Edit Modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingPersonId, setEditingPersonId] = useState<string | null>(null);
  const [fFullName, setFFullName] = useState('');
  const [fDni, setFDni] = useState('');
  const [fBirthDateISO, setFBirthDateISO] = useState('2006-05-14');
  const [fProfileKind, setFProfileKind] = useState<CentralPersonProfileKind>('Deportista');
  const [fRoleTag, setFRoleTag] = useState<SportProRole>('Atleta/Deportista');
  const [fAx02RoleCode, setFAx02RoleCode] = useState<string>('AX-02-092');
  const [fProfessionalLicense, setFProfessionalLicense] = useState('');
  const [fExpiresAtISO, setFExpiresAtISO] = useState('');
  const [fSedeName, setFSedeName] = useState('');
  const [fDiscipline, setFDiscipline] = useState('Fútbol');
  const [fCategory, setFCategory] = useState('Sub-20 / Reserva');
  const [fGroups, setFGroups] = useState('');
  const [fPreferredTime, setFPreferredTime] = useState('18:00');
  const [fSquadRole, setFSquadRole] = useState('Titular');
  const [fJersey, setFJersey] = useState('');
  const [fSpecialty, setFSpecialty] = useState('');
  const [fStatus, setFStatus] = useState<CentralPersonStatus>('Habilitado');
  const [fMedicalBadge, setFMedicalBadge] = useState<MedicalBadgeStatus>('Vigente');
  const [fFeeStatus, setFFeeStatus] = useState<FeeBadgeStatus>('Al día');
  const [fPhone, setFPhone] = useState('');
  const [fEmail, setFEmail] = useState('');
  const [fAddress, setFAddress] = useState('');
  const [fBloodType, setFBloodType] = useState('O+');
  const [fInsurance, setFInsurance] = useState('');
  const [fAllergies, setFAllergies] = useState('Ninguna conocida');
  const [fMedicalNotes, setFMedicalNotes] = useState('');
  const [fGuardianName, setFGuardianName] = useState('');
  const [fGuardianDni, setFGuardianDni] = useState('');
  const [fGuardianPhone, setFGuardianPhone] = useState('');
  const [fGuardianEmail, setFGuardianEmail] = useState('');
  const [fEmergencyPhone, setFEmergencyPhone] = useState('');

  // Private Document Upload Modal/Inline
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocType, setNewDocType] = useState<PersonPrivateDocument['docType']>('Apto Médico');
  const [newDocPrivate, setNewDocPrivate] = useState(true);
  const [newDocExpiry, setNewDocExpiry] = useState('');

  // Duplicate detection live inside modal
  const liveDuplicate = useMemo(() => {
    if (!formOpen || editingPersonId) return null;
    if (!fDni.trim() && !fEmail.trim() && !fFullName.trim()) return null;
    return findDuplicatePerson(registry.persons, registry.dossiers, {
      dni: fDni,
      email: fEmail,
      fullName: fFullName,
      categoryName: fCategory,
    });
  }, [formOpen, editingPersonId, fDni, fEmail, fFullName, fCategory, registry.persons, registry.dossiers]);

  const openCreateModal = () => {
    setEditingPersonId(null);
    setFFullName('');
    setFDni('');
    setFBirthDateISO('2006-05-14');
    setFProfileKind('Deportista');
    setFRoleTag('Atleta/Deportista');
    setFAx02RoleCode(inferDefaultAx02RoleForBaseRole('Atleta/Deportista', activeOrgProfile.sectorId).code);
    setFProfessionalLicense('');
    setFExpiresAtISO('');
    setFSedeName(activeInstitution.branches?.[0]?.name || '');
    setFDiscipline(availableDisciplines[0] || 'Fútbol');
    setFCategory(availableCategories[0] || 'General');
    setFGroups('');
    setFSquadRole('Titular');
    setFJersey('');
    setFSpecialty('');
    setFStatus('Habilitado');
    setFMedicalBadge('Vigente');
    setFFeeStatus('Al día');
    setFPhone('');
    setFEmail('');
    setFAddress('');
    setFBloodType('O+');
    setFInsurance('');
    setFAllergies('Ninguna conocida');
    setFMedicalNotes('');
    setFGuardianName('');
    setFGuardianDni('');
    setFGuardianPhone('');
    setFGuardianEmail('');
    setFEmergencyPhone('');
    setFormOpen(true);
  };

  const openEditModal = (person: CentralPersonRecord) => {
    const dos = registry.dossiers[person.id];
    const resolvedRole = (person.roleTag as SportProRole) || 'Atleta/Deportista';
    setEditingPersonId(person.id);
    setFFullName(person.fullName);
    setFDni(dos?.dni || '');
    setFBirthDateISO(dos?.birthDateISO || '2006-05-14');
    setFProfileKind(person.profileKind);
    setFRoleTag(resolvedRole);
    setFAx02RoleCode(
      person.ax02RoleCode || inferDefaultAx02RoleForBaseRole(resolvedRole, activeOrgProfile.sectorId).code
    );
    setFProfessionalLicense(person.professionalLicense || '');
    setFExpiresAtISO(person.expiresAtISO || '');
    setFSedeName(person.sedeName || activeInstitution.branches?.[0]?.name || '');
    setFDiscipline(person.primaryDiscipline);
    setFCategory(person.categoryName);
    setFGroups(person.groupNames.join(', '));
    setFSquadRole(person.squadRole);
    setFJersey(person.jerseyNumber);
    setFSpecialty(person.positionOrSpecialty);
    setFStatus(person.status);
    setFMedicalBadge(person.medicalBadge);
    setFFeeStatus(person.feeStatus);
    setFPhone(dos?.phone || '');
    setFEmail(dos?.email || '');
    setFAddress(dos?.address || '');
    setFBloodType(dos?.bloodType || 'O+');
    setFInsurance(dos?.medicalInsurance || '');
    setFAllergies(dos?.allergies || 'Ninguna conocida');
    setFMedicalNotes(dos?.medicalNotes || '');
    setFGuardianName(dos?.guardianName || '');
    setFGuardianDni(dos?.guardianDni || '');
    setFGuardianPhone(dos?.guardianPhone || '');
    setFGuardianEmail(dos?.guardianEmail || '');
    setFEmergencyPhone(dos?.emergencyPhone || '');
    setFormOpen(true);
  };

  const handleSavePerson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fFullName.trim() || !fDni.trim()) {
      showToast('Nombre completo y DNI son obligatorios para evitar duplicados.');
      helpCenter?.reportValidationHint(
        'personas.campo_dni',
        'Falta Nombre Completo o DNI: el sistema exige ambos datos para evitar registros duplicados en la institución.'
      );
      return;
    }

    const ax02Prof = fAx02RoleCode ? getAx02RoleProfile(fAx02RoleCode) : null;
    if (ax02Prof?.requiresLicense && !fProfessionalLicense.trim()) {
      showToast(`El rol ${ax02Prof.title} requiere matrícula profesional habilitante.`);
      helpCenter?.reportValidationHint(
        'personas.campo_rol',
        `El rol "${ax02Prof.title}" exige ingresar la matrícula profesional habilitante antes de guardar.`
      );
      return;
    }
    if (ax02Prof?.requiresExpiration && !fExpiresAtISO.trim()) {
      showToast(`El rol ${ax02Prof.title} requiere fecha de vencimiento del acceso temporal.`);
      helpCenter?.reportValidationHint(
        'personas.campo_estado',
        `El rol temporal "${ax02Prof.title}" requiere indicar una fecha de vencimiento de acceso.`
      );
      return;
    }

    const groupNames = fGroups
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 15);

    const res = await registry.upsertCentralPerson({
      personId: editingPersonId || undefined,
      fullName: fFullName.trim(),
      profileKind: fProfileKind,
      roleTag: fRoleTag,
      ax02RoleCode: fAx02RoleCode || undefined,
      ax02RoleTitle: ax02Prof?.title,
      professionalLicense: fProfessionalLicense.trim() || undefined,
      expiresAtISO: fExpiresAtISO.trim() || undefined,
      sedeName: fSedeName.trim() || undefined,
      primaryDiscipline: fDiscipline,
      categoryName: fCategory,
      groupNames,
      squadRole: fSquadRole,
      jerseyNumber: fJersey || '—',
      positionOrSpecialty: fSpecialty || ax02Prof?.title || fProfileKind,
      status: fStatus,
      medicalBadge: fMedicalBadge,
      feeStatus: fFeeStatus,
      dni: fDni.trim(),
      birthDateISO: fBirthDateISO,
      phone: fPhone.trim(),
      email: fEmail.trim(),
      address: fAddress.trim(),
      bloodType: fBloodType,
      medicalInsurance: fInsurance.trim(),
      allergies: fAllergies.trim(),
      medicalNotes: fMedicalNotes.trim(),
      guardianName: fGuardianName.trim(),
      guardianDni: fGuardianDni.trim(),
      guardianPhone: fGuardianPhone.trim(),
      guardianEmail: fGuardianEmail.trim(),
      emergencyPhone: fEmergencyPhone.trim(),
    });

    if (res.status === 'duplicate_blocked') {
      showToast(res.duplicateReason || 'Duplicado bloqueado por Padrón Central.');
      helpCenter?.reportValidationHint(
        'personas.campo_dni',
        res.duplicateReason || 'Se detectó una persona con DNI o correo coincidente en el Padrón Central.'
      );
      return;
    }

    if (isProfessorCoachRole(fRoleTag)) {
      void registerServerProfessor(activeInstitution.id, {
        id: res.person.id,
        officialId: res.person.legajoCode,
        fullName: res.person.fullName,
        role: fRoleTag,
        roleLabel: ax02Prof?.title || fRoleTag,
        disciplines: [fDiscipline],
      }).catch(() => undefined);
    }

    // Mirror to legacy module_items when creating so Attendance/Trainings see new roster members seamlessly
    if (res.status === 'created') {
      void createModuleItem({
        moduleId: 'personas',
        areaId: 'area_personas',
        title: `${res.person.fullName} — ${res.person.positionOrSpecialty}`,
        subtitle: `${res.person.legajoCode} · ${res.person.primaryDiscipline} · ${res.person.categoryName}`,
        status: res.person.status,
        category: res.person.categoryName,
      });
    }

    logAudit(
      res.status === 'created' ? 'Alta Persona Central' : 'Edición Persona Central',
      'personas',
      `${res.person.fullName} (${res.person.legajoCode}) · ${res.person.categoryName}`
    );
    addNotification({
      title:
        res.status === 'created'
          ? `Alta central completada: ${res.person.fullName}`
          : `Perfil central actualizado: ${res.person.fullName}`,
      body: `${res.person.legajoCode} · ${res.person.primaryDiscipline} · ${res.person.categoryName}`,
      level: 'info',
      moduleId: 'personas',
    });
    setSelectedPersonId(res.person.id);
    setFormOpen(false);
    showToast(
      res.status === 'created'
        ? 'Persona creada en Padrón Central y Dossier Protegido.'
        : 'Ficha central actualizada en Firestore.'
    );
  };

  const handleAddDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPerson || !newDocTitle.trim()) return;
    await registry.addPrivateDocument(selectedPerson.id, {
      docType: newDocType,
      title: newDocTitle.trim(),
      fileRef: `/api/files/protected/${selectedPerson.id}/${Date.now()}.pdf`,
      mimeType: 'application/pdf',
      uploadedBy: user?.displayName || effectiveRole,
      verified: true,
      isPrivate: newDocPrivate,
      minorProtected: selectedPerson.isMinor,
      expiresAtISO: newDocExpiry || undefined,
    });
    logAudit(
      'Documento Privado Adjunto',
      'personas',
      `Documento "${newDocTitle}" cargado en dossier protegido de ${selectedPerson.fullName}`
    );
    setNewDocTitle('');
    setNewDocExpiry('');
    showToast('Documento guardado en bóveda protegida.');
  };

  const handleExportCSV = () => {
    const header = [
      'Legajo',
      'Nombre',
      'Perfil',
      'Rol',
      'Disciplina',
      'Categoria',
      'Estado',
      'MenorProtegido',
      'AptoMedico',
      'Cuota',
    ].join(',');
    const rows = filteredPersons.map((p) =>
      [
        p.legajoCode,
        `"${p.fullName}"`,
        `"${p.profileKind}"`,
        `"${p.roleTag}"`,
        `"${p.primaryDiscipline}"`,
        `"${p.categoryName}"`,
        p.status,
        p.isMinor ? 'SI' : 'NO',
        p.medicalBadge,
        p.feeStatus,
      ].join(',')
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `padron_central_${activeInstitution.code}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Padrón exportado a CSV sin exponer PII de menores.');
  };

  const selectedDossier = selectedPerson ? registry.dossiers[selectedPerson.id] || null : null;
  const selectedAccess = useMemo(() => {
    if (!selectedPerson) {
      return {
        allowed: false,
        canEdit: false,
        canViewClinicalNotes: false,
        isDerivedReadOnly: false,
        reason: 'blocked_private' as const,
      };
    }
    return canAccessPersonPrivateDossier({
      role: effectiveRole,
      ax02RoleCode: activeMembership?.ax02RoleCode,
      currentUid: user?.uid,
      person: selectedPerson,
      dossier: selectedDossier,
    });
  }, [selectedPerson, selectedDossier, effectiveRole, activeMembership?.ax02RoleCode, user?.uid]);

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <CrimsonSectionBanner
        title={`Padrón Central Unificado, Familias & Pasaporte · ${activeInstitution.name}`}
        subtitle="Registro único anti-duplicados conectado a institutionId, permisos por rol y resguardo de información de menores y documentos privados."
        icon={<Users className="w-5 h-5" />}
        helpId={
          activeTab === 'pasaporte'
            ? 'pasaporte_socio'
            : activeTab === 'solicitudes'
            ? 'aprobacion_usuarios'
            : 'personas'
        }
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            {isStaff && (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={openCreateModal}
                  data-help-id="personas.crear_persona"
                  className="px-3.5 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-lg shadow-rose-500/20"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Alta en Padrón</span>
                </button>
                <HelpInfoButton helpId="personas.crear_persona" label="Alta en Padrón" size="xs" />
              </div>
            )}
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={handleExportCSV}
                data-help-id="personas.exportar"
                className="px-3 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Exportar CSV</span>
              </button>
              <HelpInfoButton helpId="personas.exportar" label="Exportar Padrón" size="xs" />
            </div>
            <BulkImportButton
              moduleId={resolveBulkImportModuleForAppModule('personas', activeTab)}
              alternateModuleIds={[
                'padron_central',
                'deportistas',
                'cuerpo_tecnico_rrhh',
                'familias',
                'documentacion_pasaporte',
                'categorias',
                'disciplinas',
                'grupos',
              ]}
              variant="banner"
            />
          </div>
        }
      />

      {toastMsg && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <NeonKpiCard
          label="Padrón Central"
          value={metrics.total}
          subtitle="Sin duplicados en sede"
          accentColor="#5A9BE2"
          helpId="personas.kpi_padron"
          icon={<Users className="w-4 h-4" />}
        />
        <NeonKpiCard
          label="Menores Protegidos"
          value={metrics.minors}
          subtitle="Aislamiento PII y tutores"
          accentColor="#C68A32"
          helpId="personas.kpi_menores"
          icon={<Lock className="w-4 h-4" />}
        />
        <NeonKpiCard
          label="Solicitudes & Invites"
          value={metrics.pendingItems}
          subtitle="Pendientes de gestión"
          accentColor="#B63A4E"
          helpId="personas.kpi_solicitudes"
          icon={<Mail className="w-4 h-4" />}
        />
        <NeonKpiCard
          label="Pasaportes ≥ 85%"
          value={metrics.passportReady}
          subtitle="Aptos e identidad al día"
          accentColor="#2E8B6D"
          helpId="personas.kpi_pasaportes"
          icon={<IdCard className="w-4 h-4" />}
        />
      </div>

      {/* Unified Submodule Navigation Tabs */}
      <div
        className={`p-1.5 rounded-2xl border flex flex-wrap gap-1.5 ${
          isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        {[
          { id: 'padron', label: 'Padrón & Roles', icon: Users },
          { id: 'categorias', label: 'Categorías & Grupos', icon: Layers },
          { id: 'solicitudes', label: `Solicitudes & Invitaciones (${metrics.pendingItems})`, icon: UserCheck },
          { id: 'pasaporte', label: 'Pasaporte del Socio & QR', icon: IdCard },
          { id: 'familias', label: 'Portal Familias', icon: ShieldCheck },
          { id: 'submodulos', label: 'RRHH · Scouting · Contratos · Pases', icon: FolderKanban },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <div key={tab.id} className="inline-flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => setActiveTab(tab.id as PersonasTab)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                  active
                    ? 'bg-rose-500 text-white shadow-sm'
                    : isDark
                    ? 'text-slate-300 hover:bg-white/[0.06]'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
              <HelpInfoButton helpId={`personas.tab_${tab.id}`} size="xs" />
            </div>
          );
        })}
      </div>

      {/* TAB 1: PADRÓN CENTRAL & DIRECTORIOS POR ROL */}
      {activeTab === 'padron' && (
        <div className="space-y-4">
          {/* Role Directory Tabs & Filters */}
          <div
            className={`p-4 rounded-2xl border space-y-3 ${
              isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {PROFILE_KIND_TABS.map((kind) => {
                  const active = roleKindFilter === kind;
                  const count =
                    kind === 'Todos'
                      ? registry.persons.length
                      : registry.persons.filter((p) => p.profileKind === kind).length;
                  return (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => setRoleKindFilter(kind)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-sky-500 text-slate-950 border-sky-500'
                          : isDark
                          ? 'bg-[#0B0E14] border-white/[0.08] text-slate-300 hover:border-white/[0.2]'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      {kind} <span className="font-mono opacity-80">({count})</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5 text-xs">
                <HelpInfoButton helpId="personas.tabla_resultados" label="Vista de resultados" size="xs" />
                <button
                  type="button"
                  onClick={() => setViewMode('cards')}
                  className={`px-2.5 py-1.5 rounded-lg border cursor-pointer ${
                    viewMode === 'cards'
                      ? 'border-rose-500 text-rose-400 bg-rose-500/10'
                      : 'border-white/[0.08] text-slate-400'
                  }`}
                >
                  Tarjetas
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`px-2.5 py-1.5 rounded-lg border cursor-pointer ${
                    viewMode === 'table'
                      ? 'border-rose-500 text-rose-400 bg-rose-500/10'
                      : 'border-white/[0.08] text-slate-400'
                  }`}
                >
                  Tabla
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
              <div className="flex items-center gap-1.5">
                <span className="font-semibold uppercase tracking-wider">Búsqueda y Filtros</span>
                <HelpInfoButton helpId="personas.buscador" label="Buscador de Personas" size="xs" />
                <HelpInfoButton helpId="personas.filtros" label="Filtros por Disciplina, Categoría y Estado" size="xs" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
              <div className="relative" data-help-id="personas.buscador">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar nombre, legajo, rol o profesor..."
                  className={`w-full pl-8 pr-3 py-2 rounded-xl border outline-none ${
                    isDark
                      ? 'bg-[#0B0E14] border-white/[0.08]'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                />
              </div>
              <select
                value={disciplineFilter}
                onChange={(e) => setDisciplineFilter(e.target.value)}
                className={`px-3 py-2 rounded-xl border outline-none ${
                  isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <option value="Todas">Todas las Disciplinas</option>
                {availableDisciplines.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className={`px-3 py-2 rounded-xl border outline-none ${
                  isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <option value="Todas">Todas las Categorías</option>
                {availableCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={professorFilter}
                onChange={(e) => {
                  setOnlyMyAssigned(false);
                  setProfessorFilter(e.target.value);
                }}
                className={`px-3 py-2 rounded-xl border outline-none ${
                  isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <option value="Todos">Todos los Profesores</option>
                {professorFilterOptions.map((prof) => (
                  <option key={prof.id} value={prof.id}>
                    Prof: {prof.name}
                  </option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as 'Todos' | CentralPersonStatus)
                }
                className={`px-3 py-2 rounded-xl border outline-none ${
                  isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <option value="Todos">Todos los Estados</option>
                {PERSON_STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            {isCurrentUserProfessor && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const next = !onlyMyAssigned;
                    setOnlyMyAssigned(next);
                    if (next) setProfessorFilter('Todos');
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 cursor-pointer transition-colors ${
                    onlyMyAssigned
                      ? 'bg-emerald-500 text-slate-950 border-emerald-500'
                      : isDark
                      ? 'bg-[#0B0E14] border-emerald-500/35 text-emerald-400 hover:bg-emerald-500/10'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>Mis Alumnos / Usuarios a Cargo ({myAssignedCount})</span>
                </button>
              </div>
            )}
          </div>

          {/* Split Roster + 360° Inspector */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Roster List / Table */}
            <div className="lg:col-span-7 space-y-2.5">
              {filteredPersons.length === 0 ? (
                <div
                  className={`p-8 rounded-2xl border text-center text-xs text-slate-400 ${
                    isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-200'
                  }`}
                >
                  No se encontraron personas con los filtros seleccionados.
                </div>
              ) : viewMode === 'cards' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {filteredPersons.map((p) => {
                    const selected = p.id === selectedPerson?.id;
                    return (
                      <div
                        key={p.id}
                        onClick={() => setSelectedPersonId(p.id)}
                        className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-2.5 ${
                          selected
                            ? isDark
                              ? 'bg-rose-500/10 border-rose-500/60'
                              : 'bg-rose-50 border-rose-400'
                            : isDark
                            ? 'bg-[#0F131C] border-white/[0.08] hover:border-white/[0.18]'
                            : 'bg-white border-slate-200 hover:border-slate-300 shadow-sm'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400">
                              <span className="text-rose-400 font-semibold">{p.legajoCode}</span>
                              <span>·</span>
                              <span>{p.profileKind}</span>
                            </div>
                            <h4 className="text-sm font-display font-bold truncate mt-0.5 flex items-center gap-1.5">
                              <span>{p.fullName}</span>
                              {p.isMinor && (
                                <Lock
                                  className="w-3.5 h-3.5 text-amber-400 shrink-0"
                                  aria-label="Menor protegido"
                                />
                              )}
                            </h4>
                            <p className="text-[11px] text-slate-400 truncate">
                              {p.primaryDiscipline} · {p.categoryName}
                            </p>
                            {p.assignedProfessorName && (
                              <p className="text-[11px] text-emerald-400 truncate">
                                Prof. a cargo: {p.assignedProfessorName}
                              </p>
                            )}
                          </div>
                          <span
                            className={`text-[11px] font-mono font-semibold shrink-0 ${
                              p.status === 'Habilitado' || p.status === 'Activo'
                                ? 'text-emerald-400'
                                : 'text-amber-400'
                            }`}
                          >
                            {p.status}
                          </span>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 dark:border-white/[0.06] text-[11px]">
                          <span className="text-slate-400 truncate">
                            {p.ax02RoleCode ? `${p.ax02RoleCode} · ` : ''}{p.ax02RoleTitle || p.roleTag} · {p.medicalBadge}
                          </span>
                          <span className="font-mono font-semibold tabular-nums text-sky-400">
                            Pasaporte {p.passportScore}%
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div
                  className={`rounded-2xl border overflow-x-auto ${
                    isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-200'
                  }`}
                >
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200/70 dark:border-white/[0.08] text-[11px] text-slate-400">
                      <tr>
                        <th className="p-3">Legajo</th>
                        <th className="p-3">Persona</th>
                        <th className="p-3">Perfil / Rol</th>
                        <th className="p-3">Disciplina · Categoría</th>
                        <th className="p-3">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/50 dark:divide-white/[0.05]">
                      {filteredPersons.map((p) => (
                        <tr
                          key={p.id}
                          onClick={() => setSelectedPersonId(p.id)}
                          className={`cursor-pointer ${
                            p.id === selectedPerson?.id
                              ? 'bg-rose-500/10'
                              : 'hover:bg-slate-500/5'
                          }`}
                        >
                          <td className="p-3 font-mono text-rose-400">{p.legajoCode}</td>
                          <td className="p-3 font-semibold flex items-center gap-1.5">
                            <span>{p.fullName}</span>
                            {p.isMinor && <Lock className="w-3 h-3 text-amber-400" />}
                          </td>
                          <td className="p-3 text-slate-400">
                            {p.profileKind} · {p.ax02RoleCode ? `${p.ax02RoleCode} (${p.ax02RoleTitle || p.roleTag})` : p.roleTag}
                          </td>
                          <td className="p-3">
                            <div>{p.primaryDiscipline} · {p.categoryName}</div>
                            {p.assignedProfessorName && (
                              <div className="text-[10px] text-emerald-400">
                                Prof. a cargo: {p.assignedProfessorName}
                              </div>
                            )}
                          </td>
                          <td className="p-3 font-mono text-emerald-400">{p.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* 360° Person Inspector with RBAC & Minor Privacy Gate */}
            <div className="lg:col-span-5">
              {selectedPerson ? (
                <div
                  className={`p-5 rounded-2xl border space-y-4 sticky top-4 ${
                    isDark
                      ? 'bg-[#0F131C] border-white/[0.08]'
                      : 'bg-white border-slate-200 shadow-sm'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-rose-400">
                        <span>{selectedPerson.legajoCode}</span>
                        <span>·</span>
                        <span>{selectedPerson.profileKind}</span>
                        {selectedPerson.ax02RoleCode && (
                          <>
                            <span>·</span>
                            <span className="text-sky-400">
                              {selectedPerson.ax02RoleCode} ({selectedPerson.ax02RoleTitle || selectedPerson.roleTag})
                            </span>
                          </>
                        )}
                        {selectedPerson.isMinor && (
                          <>
                            <span>·</span>
                            <span className="text-amber-400">MENOR PROTEGIDO</span>
                          </>
                        )}
                      </div>
                      <h3 className="text-lg font-display font-bold mt-0.5 flex items-center gap-2">
                        <span>{selectedPerson.fullName}</span>
                        <BadgeCheck className="w-4 h-4 text-emerald-400" />
                      </h3>
                      <p className="text-xs text-slate-400">
                        {selectedPerson.primaryDiscipline} · {selectedPerson.categoryName} ·{' '}
                        {selectedPerson.positionOrSpecialty}
                      </p>
                      {selectedPerson.assignedProfessorName && (
                        <p className="text-xs text-emerald-400 mt-0.5 font-medium">
                          Prof. a cargo: {selectedPerson.assignedProfessorName}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {isStaff && (
                        <button
                          type="button"
                          onClick={() => openEditModal(selectedPerson)}
                          className="p-2 rounded-xl border border-white/[0.1] hover:bg-white/[0.06] cursor-pointer"
                          title="Editar ficha central"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          openSmartQR({
                            code: selectedPerson.smartQrCode,
                            type: 'athlete',
                            institutionId: activeInstitution.id,
                            title: selectedPerson.fullName,
                            subtitle: `${activeInstitution.name} · ${selectedPerson.categoryName}`,
                            targetId: selectedPerson.legajoCode,
                            metadata: {
                              Legajo: selectedPerson.legajoCode,
                              Rol: selectedPerson.roleTag,
                              Categoría: selectedPerson.categoryName,
                              Estado: selectedPerson.status,
                              ...(selectedPerson.isMinor
                                ? { Privacidad: 'Datos del menor protegidos' }
                                : {}),
                            },
                          });
                        }}
                        className="p-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white cursor-pointer"
                        title="Credencial SmartQR"
                      >
                        <QrCode className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Quick Actions Row */}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab('pasaporte')}
                      className="px-3 py-1.5 rounded-xl bg-sky-500/15 text-sky-400 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <IdCard className="w-3.5 h-3.5" />
                      <span>Ver Pasaporte del Socio</span>
                    </button>
                    {selectedPerson.isMinor && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('familias')}
                        className="px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-400 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Autorizaciones Familia</span>
                      </button>
                    )}
                  </div>

                  {/* Protected PII & Minor Gate */}
                  {!selectedAccess.allowed ? (
                    <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs text-amber-200 space-y-1.5">
                      <p className="font-semibold flex items-center gap-1.5">
                        <Lock className="w-4 h-4 text-amber-400" />
                        <span>Dossier Privado Protegido ({selectedPerson.isMinor ? 'Menor de Edad' : 'Datos Sensibles'})</span>
                      </p>
                      <p className="text-[11px] opacity-90">
                        Por políticas de RBAC y protección de menores, tu rol ({effectiveRole}) no visualiza DNI ({maskDni(selectedDossier?.dni)}), teléfono ({maskPhone(selectedDossier?.phone)}), dirección, notas médicas ni documentos privados.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3 text-xs">
                      <div
                        className={`p-3.5 rounded-xl border grid grid-cols-2 gap-2.5 text-[11px] ${
                          isDark ? 'bg-[#0B0E14] border-white/[0.06]' : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div>
                          <span className="text-slate-400">DNI</span>
                          <p className="font-mono font-semibold mt-0.5">
                            {selectedDossier?.dni || '—'}
                          </p>
                        </div>
                        <div>
                          <span className="text-slate-400">Edad / Nacimiento</span>
                          <p className="font-mono font-semibold mt-0.5">
                            {selectedDossier?.birthDateISO
                              ? `${computeAgeYears(selectedDossier.birthDateISO)} años (${selectedDossier.birthDateISO})`
                              : '—'}
                          </p>
                        </div>
                        <div>
                          <span className="text-slate-400">Teléfono</span>
                          <p className="font-mono mt-0.5">{selectedDossier?.phone || '—'}</p>
                        </div>
                        <div>
                          <span className="text-slate-400">Email</span>
                          <p className="truncate mt-0.5">{selectedDossier?.email || '—'}</p>
                        </div>
                        <div className="col-span-2">
                          <span className="text-slate-400">Responsable / Emergencia</span>
                          <p className="mt-0.5">
                            {selectedDossier?.guardianName || 'Titular'} ·{' '}
                            <span className="font-mono">
                              {selectedDossier?.emergencyPhone || selectedDossier?.guardianPhone || '—'}
                            </span>
                          </p>
                        </div>
                      </div>

                      {/* Health Summary (Clinical details gated by clinical role) */}
                      <div
                        className={`p-3.5 rounded-xl border space-y-1.5 text-[11px] ${
                          isDark ? 'bg-[#0B0E14] border-white/[0.06]' : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold flex items-center gap-1.5">
                            <HeartPulse className="w-3.5 h-3.5 text-rose-400" />
                            <span>Estado Médico & Aptitud</span>
                          </span>
                          <span className="font-mono text-emerald-400 font-semibold">
                            {selectedPerson.medicalBadge}
                          </span>
                        </div>
                        <p className="text-slate-400">
                          Grupo: <strong className="text-slate-200">{selectedDossier?.bloodType || '—'}</strong> · Alergias:{' '}
                          <strong className="text-slate-200">{selectedDossier?.allergies || 'Ninguna'}</strong>
                        </p>
                        {selectedAccess.canViewClinicalNotes ? (
                          <div className="space-y-1 pt-1">
                            {selectedAccess.isDerivedReadOnly && (
                              <p className="text-[10px] text-sky-400 font-semibold">
                                Modo Profesional Derivante: visualización de evolución clínica de solo lectura.
                              </p>
                            )}
                            {selectedDossier?.medicalNotes && (
                              <p className="text-slate-300">{selectedDossier.medicalNotes}</p>
                            )}
                            <p className="text-[10px] text-emerald-400/90">
                              {CLINICAL_NON_DIAGNOSTIC_DISCLAIMER} ({getDietaryAllergySafetyNotice().professionalValidationLabel})
                            </p>
                          </div>
                        ) : (
                          <p className="text-[10px] text-amber-400">
                            Notas clínicas y nutricionales restringidas exclusivamente a profesionales autorizados (Kinesiología, Nutrición, Psicología y Dirección). Roles de bienestar no clínico tienen lectura/edición clínica bloqueada.
                          </p>
                        )}
                      </div>

                      {/* Private Documents Vault */}
                      <div
                        className={`p-3.5 rounded-xl border space-y-2.5 text-[11px] ${
                          isDark ? 'bg-[#0B0E14] border-white/[0.06]' : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold flex items-center gap-1.5">
                            <FileCheck2 className="w-3.5 h-3.5 text-sky-400" />
                            <span>Documentos Privados ({selectedDossier?.documents.length || 0})</span>
                          </span>
                          <span className="text-[10px] font-mono text-amber-400">
                            Resguardo RBAC
                          </span>
                        </div>

                        {(selectedDossier?.documents || []).map((doc) => (
                          <div
                            key={doc.id}
                            className="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-500/5 border border-white/[0.05]"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold truncate">{doc.title}</p>
                              <p className="text-[10px] text-slate-400">
                                {doc.docType} · {doc.isPrivate ? 'Privado' : 'Institucional'}
                                {doc.minorProtected ? ' · Menor Protegido' : ''}
                              </p>
                            </div>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          </div>
                        ))}

                        {selectedAccess.canEdit && (
                          <form onSubmit={handleAddDocument} className="space-y-1.5 pt-1">
                            <div className="grid grid-cols-2 gap-1.5">
                              <input
                                type="text"
                                value={newDocTitle}
                                onChange={(e) => setNewDocTitle(e.target.value)}
                                placeholder="Título doc (ej: Apto 2027)"
                                className={`px-2 py-1.5 rounded-lg border outline-none ${
                                  isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-300'
                                }`}
                              />
                              <select
                                value={newDocType}
                                onChange={(e) =>
                                  setNewDocType(e.target.value as PersonPrivateDocument['docType'])
                                }
                                className={`px-2 py-1.5 rounded-lg border outline-none ${
                                  isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-300'
                                }`}
                              >
                                {DOC_TYPES.map((dt) => (
                                  <option key={dt} value={dt}>
                                    {dt}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <label className="inline-flex items-center gap-1.5 cursor-pointer text-[10px] text-slate-400">
                                <input
                                  type="checkbox"
                                  checked={newDocPrivate}
                                  onChange={(e) => setNewDocPrivate(e.target.checked)}
                                  className="accent-rose-500"
                                />
                                <span>Marcar documento privado</span>
                              </label>
                              <button
                                type="submit"
                                className="px-2.5 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-400 font-semibold cursor-pointer"
                              >
                                + Adjuntar Metadato
                              </button>
                            </div>
                          </form>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Season Convocatorias Summary in 360 Inspector */}
                  {selectedConvStats && (
                    <div
                      className={`p-3.5 rounded-xl border space-y-2.5 text-[11px] ${
                        isDark ? 'bg-[#0B0E14] border-white/[0.06]' : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold">
                          Historial de Convocatorias (Temporada)
                        </span>
                        <button
                          type="button"
                          onClick={() => navigateTo('convocatorias_citaciones')}
                          className="text-rose-500 font-semibold hover:underline cursor-pointer"
                        >
                          Gestionar convocatorias
                        </button>
                      </div>
                      <div className="grid grid-cols-5 gap-2 text-center tabular-nums">
                        <div className="p-2 rounded-lg bg-slate-500/5">
                          <p className="font-mono text-sm font-extrabold">{selectedConvStats.totalConvocatorias}</p>
                          <p className="text-[10px] text-slate-400">Convocatorias</p>
                        </div>
                        <div className="p-2 rounded-lg bg-slate-500/5">
                          <p className="font-mono text-sm font-extrabold text-emerald-500">{selectedConvStats.titularCount}</p>
                          <p className="text-[10px] text-slate-400">Titular</p>
                        </div>
                        <div className="p-2 rounded-lg bg-slate-500/5">
                          <p className="font-mono text-sm font-extrabold text-amber-500">{selectedConvStats.suplenteCount}</p>
                          <p className="text-[10px] text-slate-400">Suplente</p>
                        </div>
                        <div className="p-2 rounded-lg bg-slate-500/5">
                          <p className="font-mono text-sm font-extrabold text-sky-500">{selectedConvStats.asistenciasCount}</p>
                          <p className="text-[10px] text-slate-400">Asistencias</p>
                        </div>
                        <div className="p-2 rounded-lg bg-slate-500/5">
                          <p className="font-mono text-sm font-extrabold text-rose-500">{selectedConvStats.noAsistioCount}</p>
                          <p className="text-[10px] text-slate-400">No asistió</p>
                        </div>
                      </div>
                      {selectedConvStats.historyEntries[0] && (
                        <p className="text-[10px] text-slate-400 truncate tabular-nums">
                          Última: {selectedConvStats.historyEntries[0].title} ({selectedConvStats.historyEntries[0].minutesPlayed}&apos; · {selectedConvStats.historyEntries[0].matchResult})
                        </p>
                      )}
                    </div>
                  )}

                  {/* VideoLab Individual Analysis Link */}
                  {(selectedPerson.profileKind === 'Deportista' || selectedPerson.profileKind === 'Socio Gym') && (
                    <div
                      className={`p-3 rounded-xl border flex items-center justify-between gap-2 text-[11px] ${
                        isDark ? 'bg-[#0B0E14] border-white/[0.06]' : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-semibold flex items-center gap-1.5">
                          <Film className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                          <span>VideoAnálisis Individual</span>
                        </p>
                        <p className="text-[10px] text-slate-400 truncate">
                          Clips vinculados, evolución y ficha técnica en VideoLab PRO.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          navigateWithContext({
                            targetModuleId: 'videolab',
                            athleteId: selectedPerson.id,
                            section: 'jugador',
                          })
                        }
                        className="px-3 py-1.5 rounded-lg bg-[#C83246] hover:bg-[#B22B3D] text-white font-semibold shrink-0 cursor-pointer"
                      >
                        Abrir VideoLab
                      </button>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CATEGORÍAS, DISCIPLINAS & GRUPOS */}
      {activeTab === 'categorias' && (
        <div
          className={`p-5 rounded-2xl border space-y-4 ${
            isDark ? 'bg-[#0F131C] border-white/[0.08]' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-display font-bold flex items-center gap-2">
                <Layers className="w-4 h-4 text-sky-400" />
                <span>Disciplinas, Categorías & Grupos de Entrenamiento ({activeInstitution.name})</span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Sincronizado en tiempo real con el registro autoritativo de taxonomía deportiva.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('categorias')}
              className="px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <span>Abrir Gestor Completo de Categorías</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-xs">
            {taxonomy.categories.map((cat) => {
              const disc = taxonomy.disciplines.find((d) => d.id === cat.disciplineId);
              const membersInCat = registry.persons.filter(
                (p) =>
                  p.categoryName.toLowerCase() === cat.name.toLowerCase() ||
                  p.categoryId === cat.id
              );
              return (
                <div
                  key={cat.id}
                  className={`p-4 rounded-2xl border space-y-2.5 ${
                    isDark ? 'bg-[#0B0E14] border-white/[0.06]' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-mono text-sky-400">
                        {disc?.name || 'Disciplina'} · {cat.code}
                      </p>
                      <h4 className="text-sm font-display font-bold mt-0.5">{cat.name}</h4>
                    </div>
                    <span className="font-mono text-xs font-bold text-emerald-400 tabular-nums">
                      {membersInCat.length} personas
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    DT: {cat.headCoach || 'Sin asignar'} · Nivel: {cat.level}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {(cat.groups || []).length === 0 ? (
                      <span className="text-[11px] text-slate-500">Sin subgrupos creados</span>
                    ) : (
                      (cat.groups || []).map((grp) => (
                        <span
                          key={grp.id}
                          className="px-2 py-0.5 rounded-lg bg-white/5 border border-white/[0.08] text-[10px] font-mono"
                        >
                          {grp.name} ({grp.schedule || 'Horario flexible'})
                        </span>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: SOLICITUDES & INVITACIONES */}
      {activeTab === 'solicitudes' && (
        <RequestsAndInvitesPanel
          persons={registry.persons}
          dossiers={registry.dossiers}
          joinRequests={registry.joinRequests}
          invitations={registry.invitations}
          availableCategories={availableCategories}
          availableDisciplines={availableDisciplines}
          onApproveJoinRequest={(id) => registry.reviewJoinRequest(id, 'Aprobado')}
          onRejectJoinRequest={(id) => registry.reviewJoinRequest(id, 'Rechazado')}
          onSubmitJoinRequest={registry.submitJoinRequest}
          onCreateInvitation={registry.createInvitation}
          onUpdateInvitationStatus={registry.updateInvitationStatus}
          onToast={showToast}
        />
      )}

      {/* TAB 4: PASAPORTE DEL SOCIO & CREDENCIAL DIGITAL */}
      {activeTab === 'pasaporte' && (
        <MemberPassportPanel
          persons={registry.persons}
          dossiers={registry.dossiers}
          familyLinks={registry.familyLinks}
          familyAuthorizations={registry.familyAuthorizations}
          selectedPersonId={selectedPersonId}
          onSelectPerson={setSelectedPersonId}
          onEditPerson={(p) => {
            openEditModal(p);
          }}
        />
      )}

      {/* TAB 5: PORTAL DE FAMILIAS */}
      {activeTab === 'familias' && (
        <FamiliesUnifiedPanel
          persons={registry.persons}
          familyLinks={registry.familyLinks}
          familyAuthorizations={registry.familyAuthorizations}
          onUpsertFamilyLink={registry.upsertFamilyLink}
          onUpsertAuthorization={registry.upsertFamilyAuthorization}
          onOpenPassportForPerson={(pid) => {
            setSelectedPersonId(pid);
            setActiveTab('pasaporte');
          }}
          onToast={showToast}
        />
      )}

      {/* TAB 6: SUBMÓDULOS CONECTADOS (RRHH, SCOUTING, CONTRATOS, HABILITACIONES) */}
      {activeTab === 'submodulos' && (
        <SubmodulesBridgePanel
          persons={registry.persons}
          onPromoteProspectToPadron={async (prospect) => {
            const res = await registry.upsertCentralPerson({
              fullName: prospect.fullName,
              profileKind: 'Deportista',
              roleTag: 'Atleta/Deportista',
              primaryDiscipline: prospect.discipline || 'Fútbol',
              categoryName: prospect.targetCategory || 'Sub-20 / Reserva',
              positionOrSpecialty: prospect.primaryPosition,
              status: 'Habilitado',
              dni: `SCT-${prospect.id.slice(-6).toUpperCase()}`,
              birthDateISO: '2007-05-01',
              phone: prospect.contactPhone,
              email: '',
              allowUpdateExisting: true,
            });
            logAudit(
              'Promoción Scouting a Padrón Central',
              'scouting',
              `${res.person.fullName} incorporado con legajo ${res.person.legajoCode}`
            );
          }}
          onToast={showToast}
        />
      )}

      {/* MODAL DE ALTA / EDICIÓN CON DETECCIÓN DE DUPLICADOS */}
      {formOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border p-6 space-y-4 ${
              isDark ? 'bg-[#0F131C] border-white/[0.12]' : 'bg-white border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div>
                <h3 className="text-base font-display font-bold flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-rose-500" />
                  <span>
                    {editingPersonId
                      ? 'Editar Persona en Padrón Central'
                      : 'Alta Única en Padrón Central'}
                  </span>
                </h3>
                <p className="text-[11px] text-slate-400">
                  Institución vinculada: <span className="font-mono">{activeInstitution.id}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/[0.08] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {liveDuplicate && (
              <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-xs text-amber-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>
                    Posible duplicado detectado: <strong>{liveDuplicate.person.fullName}</strong> (
                    {liveDuplicate.person.legajoCode} · {liveDuplicate.person.categoryName}).
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => openEditModal(liveDuplicate.person)}
                  className="px-3 py-1 rounded-lg bg-amber-400 text-slate-950 font-semibold cursor-pointer"
                >
                  Editar Registro Existente
                </button>
              </div>
            )}

            <form onSubmit={handleSavePerson} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] text-slate-400 inline-flex items-center gap-1.5">
                    <span>Nombre completo *</span>
                    <HelpInfoButton helpId="personas.campo_nombre" label="Nombre Completo" size="xs" />
                  </label>
                  <input
                    type="text"
                    required
                    value={fFullName}
                    onChange={(e) => setFFullName(e.target.value)}
                    className={`w-full mt-1 px-3 py-2 rounded-xl border outline-none ${
                      isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50 border-slate-300'
                    }`}
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 inline-flex items-center gap-1.5">
                    <span>DNI / Documento *</span>
                    <HelpInfoButton helpId="personas.campo_dni" label="DNI / Documento" size="xs" />
                  </label>
                  <input
                    type="text"
                    required
                    value={fDni}
                    onChange={(e) => setFDni(e.target.value)}
                    className={`w-full mt-1 px-3 py-2 rounded-xl border font-mono outline-none ${
                      isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50 border-slate-300'
                    }`}
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400">Fecha de nacimiento</label>
                  <input
                    type="date"
                    value={fBirthDateISO}
                    onChange={(e) => setFBirthDateISO(e.target.value)}
                    className={`w-full mt-1 px-3 py-2 rounded-xl border font-mono outline-none ${
                      isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50 border-slate-300'
                    }`}
                  />
                </div>
              </div>

              {isMinorFromBirthDate(fBirthDateISO) && (
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-300 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>
                    Edad menor a 18 años detectada: se activará automáticamente el nivel de protección{' '}
                    <span className="font-mono font-semibold">strict_minor</span>.
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] text-slate-400">Directorio / Perfil</label>
                  <select
                    value={fProfileKind}
                    onChange={(e) =>
                      setFProfileKind(e.target.value as CentralPersonProfileKind)
                    }
                    className={`w-full mt-1 px-3 py-2 rounded-xl border outline-none ${
                      isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50 border-slate-300'
                    }`}
                  >
                    {PROFILE_KIND_TABS.filter((k) => k !== 'Todos').map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 inline-flex items-center gap-1.5">
                    <span>Rol Institucional ({activeOrgProfile.title})</span>
                    <HelpInfoButton helpId="personas.campo_rol" label="Rol Institucional" size="xs" />
                  </label>
                  <select
                    value={
                      activeOrgProfile.adaptedRoles.some(
                        (r) => (r.ax02Code || '') === fAx02RoleCode && r.baseRole === fRoleTag
                      )
                        ? `${fRoleTag}::${fAx02RoleCode}`
                        : `${fRoleTag}::STD`
                    }
                    onChange={(e) => {
                      const [roleVal, codeVal] = e.target.value.split('::');
                      const nextRole = roleVal as SportProRole;
                      setFRoleTag(nextRole);
                      if (codeVal && codeVal !== 'STD') {
                        setFAx02RoleCode(codeVal);
                      } else {
                        setFAx02RoleCode(
                          inferDefaultAx02RoleForBaseRole(nextRole, activeOrgProfile.sectorId).code
                        );
                      }
                    }}
                    className={`w-full mt-1 px-3 py-2 rounded-xl border outline-none ${
                      isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50 border-slate-300'
                    }`}
                  >
                    {activeOrgProfile.adaptedRoles.map((r) => (
                      <option
                        key={`${r.ax02Code || r.baseRole}-${r.displayLabel}`}
                        value={`${r.baseRole}::${r.ax02Code || ''}`}
                      >
                        {r.displayLabel} ({r.baseRole})
                      </option>
                    ))}
                    {ALL_ROLES.filter((r) => r !== 'Superadmin').map((r) => (
                      <option key={`std-${r}`} value={`${r}::STD`}>
                        Estándar · {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 inline-flex items-center gap-1.5">
                    <span>Estado Operativo</span>
                    <HelpInfoButton helpId="personas.campo_estado" label="Estado Operativo" size="xs" />
                  </label>
                  <select
                    value={fStatus}
                    onChange={(e) => setFStatus(e.target.value as CentralPersonStatus)}
                    className={`w-full mt-1 px-3 py-2 rounded-xl border outline-none ${
                      isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50 border-slate-300'
                    }`}
                  >
                    {PERSON_STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] text-slate-400">
                    Matrícula / Registro ({fAx02RoleCode || 'Opcional'})
                  </label>
                  <input
                    type="text"
                    value={fProfessionalLicense}
                    onChange={(e) => setFProfessionalLicense(e.target.value)}
                    placeholder="Ej. MN 44812"
                    className={`w-full mt-1 px-3 py-2 rounded-xl border font-mono outline-none ${
                      isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50 border-slate-300'
                    }`}
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400">Sede / Sucursal Asignada</label>
                  <input
                    type="text"
                    value={fSedeName}
                    onChange={(e) => setFSedeName(e.target.value)}
                    placeholder="Sede Central"
                    className={`w-full mt-1 px-3 py-2 rounded-xl border outline-none ${
                      isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50 border-slate-300'
                    }`}
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400">Vencimiento Acceso (si temporal)</label>
                  <input
                    type="date"
                    value={fExpiresAtISO}
                    onChange={(e) => setFExpiresAtISO(e.target.value)}
                    className={`w-full mt-1 px-3 py-2 rounded-xl border font-mono outline-none ${
                      isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50 border-slate-300'
                    }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] text-slate-400">Disciplina</label>
                  <select
                    value={fDiscipline}
                    onChange={(e) => setFDiscipline(e.target.value)}
                    className={`w-full mt-1 px-3 py-2 rounded-xl border outline-none ${
                      isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50 border-slate-300'
                    }`}
                  >
                    {availableDisciplines.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-slate-400">Categoría</label>
                  <select
                    value={fCategory}
                    onChange={(e) => setFCategory(e.target.value)}
                    className={`w-full mt-1 px-3 py-2 rounded-xl border outline-none ${
                      isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50 border-slate-300'
                    }`}
                  >
                    {availableCategories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-slate-400">Grupos (separados por coma)</label>
                  <input
                    type="text"
                    value={fGroups}
                    onChange={(e) => setFGroups(e.target.value)}
                    placeholder="Grupo A, Turno Tarde"
                    className={`w-full mt-1 px-3 py-2 rounded-xl border outline-none ${
                      isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50 border-slate-300'
                    }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={fSpecialty}
                  onChange={(e) => setFSpecialty(e.target.value)}
                  placeholder="Posición / Especialidad"
                  className={`px-3 py-2 rounded-xl border outline-none ${
                    isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50 border-slate-300'
                  }`}
                />
                <input
                  type="text"
                  value={fPhone}
                  onChange={(e) => setFPhone(e.target.value)}
                  placeholder="Teléfono privado (en Dossier)"
                  className={`px-3 py-2 rounded-xl border outline-none ${
                    isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50 border-slate-300'
                  }`}
                />
                <input
                  type="email"
                  value={fEmail}
                  onChange={(e) => setFEmail(e.target.value)}
                  placeholder="Email privado (en Dossier)"
                  className={`px-3 py-2 rounded-xl border outline-none ${
                    isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50 border-slate-300'
                  }`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Horario / Turno Preferido</label>
                  <ClockTimeInput
                    value={fPreferredTime}
                    onChange={setFPreferredTime}
                    isDark={isDark}
                    label="Horario / Turno"
                    inputClassName={`w-full px-3 py-2 rounded-xl border font-mono outline-none ${
                      isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50 border-slate-300'
                    }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={fGuardianName}
                  onChange={(e) => setFGuardianName(e.target.value)}
                  placeholder="Responsable legal (si es menor)"
                  className={`px-3 py-2 rounded-xl border outline-none ${
                    isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50 border-slate-300'
                  }`}
                />
                <input
                  type="text"
                  value={fGuardianPhone}
                  onChange={(e) => setFGuardianPhone(e.target.value)}
                  placeholder="Teléfono responsable"
                  className={`px-3 py-2 rounded-xl border outline-none ${
                    isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50 border-slate-300'
                  }`}
                />
                <input
                  type="text"
                  value={fBloodType}
                  onChange={(e) => setFBloodType(e.target.value)}
                  placeholder="Grupo Sanguíneo (ej: O+)"
                  className={`px-3 py-2 rounded-xl border outline-none ${
                    isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50 border-slate-300'
                  }`}
                />
              </div>

              <div className="flex justify-end items-center gap-2 pt-2 border-t border-white/[0.08]">
                <HelpInfoButton helpId="personas.campo_correo" label="Correo electrónico" size="xs" />
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-4 py-2 rounded-xl border border-white/[0.12] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-semibold cursor-pointer flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>{editingPersonId ? 'Guardar Cambios' : 'Registrar Persona Única'}</span>
                </button>
                <HelpInfoButton helpId="personas.boton_guardar" label="Guardar Persona" size="xs" />
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
