import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  Clock,
  CreditCard,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  KeyRound,
  Lock,
  QrCode,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { ROLE_GROUPS, SYSTEM_MODULES } from '../data/catalog';
import {
  ATHLONIX_SECTORS,
  AthlonixSectorId,
  inferOrgProfileFromInstitution,
} from '../data/athlonixOrgCatalog';
import {
  ATHLONIX_ROLE_CATEGORIES,
  getAx02RoleProfile,
  type Ax02RoleProfile,
} from '../data/athlonixRoleCatalog';
import {
  CLINICAL_NON_DIAGNOSTIC_DISCLAIMER,
  computeAgeFromIsoPure,
  getDietaryAllergySafetyNotice,
  validateAdaptiveOnboardingPure,
} from '../lib/athlonixValidation';
import {
  doesRoleRequireAssignedProfessor,
  isInstitutionOwnerRole,
  isProfessorCoachRole,
} from '../lib/membershipUtils';
import { getActivityCapabilityProfile } from '../lib/roleCapabilityMatrix';
import { getUserKeepSignedInPreference } from '../lib/sessionPersistence';
import {
  lookupInstitutionByCode,
  uploadRegistrationReceiptFile,
  type InstitutionLookupResult,
  type ServerRegistrationItem,
  type UploadedReceiptMeta,
} from '../lib/registrationClient';
import { useSportPro } from '../context/SportProContext';
import { Institution, SportProRole } from '../types/sportpro';

type CoreStage =
  | 'initial'
  | 'activating'
  | 'menu_deployed'
  | 'login'
  | 'register'
  | 'link_institution'
  | 'pending_approval'
  | 'recovery';

interface FeeLookupResult {
  dni: string;
  memberName: string;
  officialId: string;
  institutionName: string;
  planName: string;
  status: string;
  amountDueArs: number;
  dueDate: string;
  lastPaymentRef?: string;
}

const FLOATING_PARTICLES = [
  { id: 'p1', left: '10%', top: '76%', size: 3, delay: '0s', duration: '6.5s' },
  { id: 'p2', left: '18%', top: '84%', size: 4, delay: '1.1s', duration: '7.2s' },
  { id: 'p3', left: '26%', top: '62%', size: 2, delay: '2.4s', duration: '5.8s' },
  { id: 'p4', left: '34%', top: '88%', size: 3, delay: '0.6s', duration: '6.9s' },
  { id: 'p5', left: '44%', top: '80%', size: 2, delay: '3.1s', duration: '5.4s' },
  { id: 'p6', left: '56%', top: '85%', size: 3, delay: '1.7s', duration: '7.5s' },
  { id: 'p7', left: '66%', top: '70%', size: 4, delay: '0.3s', duration: '6.2s' },
  { id: 'p8', left: '74%', top: '82%', size: 2, delay: '2.8s', duration: '6.7s' },
  { id: 'p9', left: '84%', top: '74%', size: 3, delay: '1.4s', duration: '5.9s' },
  { id: 'p10', left: '91%', top: '88%', size: 3, delay: '2.0s', duration: '7.0s' },
  { id: 'p11', left: '14%', top: '34%', size: 2, delay: '0.9s', duration: '6.1s' },
  { id: 'p12', left: '87%', top: '36%', size: 2, delay: '2.2s', duration: '6.4s' },
];

const SportProShieldSVG: React.FC<{ className?: string }> = ({ className = 'w-14 h-14' }) => (
  <svg viewBox="0 0 120 132" className={className} fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="spRedRim" x1="12" y1="14" x2="108" y2="122" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#DB6D7F" />
        <stop offset="55%" stopColor="#C83246" />
        <stop offset="100%" stopColor="#8A1B2B" />
      </linearGradient>
      <linearGradient id="spMetal" x1="36" y1="38" x2="90" y2="96" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="55%" stopColor="#cbd5e1" />
        <stop offset="100%" stopColor="#64748b" />
      </linearGradient>
    </defs>
    {/* Top Star */}
    <path
      d="M60 2L63.1 9.1L70.8 9.8L65 14.9L66.8 22.4L60 18.4L53.2 22.4L55 14.9L49.2 9.8L56.9 9.1L60 2Z"
      fill="#C83246"
    />
    {/* Outer Shield */}
    <path
      d="M60 24L104 38V72C104 97 84 115 60 126C36 115 16 97 16 72V38L60 24Z"
      fill="#0B0E14"
      stroke="url(#spRedRim)"
      strokeWidth="4.5"
      strokeLinejoin="round"
    />
    {/* Inner Bevel */}
    <path
      d="M60 32L95 43.5V71C95 91.5 79 106.5 60 116.5C41 106.5 25 91.5 25 71V43.5L60 32Z"
      fill="#121722"
      stroke="rgba(200,50,70,0.35)"
      strokeWidth="1.5"
    />
    {/* Stylized S Emblem (Left Red + Right Silver) */}
    <path
      d="M84 44H42L35 58H72L67 66H38L34 75L58 92L42 92L38 100H78L86 84L53 68L57 62H81L84 44Z"
      fill="url(#spRedRim)"
      opacity="0.95"
    />
    <path
      d="M58 62H82L85 52H53L58 62ZM48 80L69 91L63 99H41L48 80Z"
      fill="url(#spMetal)"
      opacity="0.92"
    />
  </svg>
);

interface HolographicWingProps {
  side: 'left' | 'right';
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  selected?: boolean;
  delay?: number;
  onClick: () => void;
}

const HolographicWingCard: React.FC<HolographicWingProps> = ({
  side,
  title,
  subtitle,
  icon,
  selected = false,
  delay = 0,
  onClick,
}) => {
  const isLeft = side === 'left';
  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, x: isLeft ? -28 : 28, scale: 0.92 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: isLeft ? -20 : 20, scale: 0.92 }}
      transition={{ duration: 0.34, delay, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      className="group relative w-full text-left cursor-pointer focus:outline-none"
    >
      {/* Rose Accent Outer Frame */}
      <div
        className={`absolute -inset-[1.5px] ${
          isLeft ? 'sp-holo-wing-left' : 'sp-holo-wing-right'
        } transition-all duration-300 ${
          selected
            ? 'bg-gradient-to-r from-rose-500 via-rose-400 to-rose-600 shadow-lg shadow-rose-500/30'
            : 'bg-gradient-to-r from-rose-500/60 via-rose-400/30 to-rose-500/60 group-hover:from-rose-500 group-hover:via-rose-400 group-hover:to-rose-500'
        }`}
      />
      {/* Elevated Dark Glass Interior */}
      <div
        className={`relative ${
          isLeft ? 'sp-holo-wing-left' : 'sp-holo-wing-right'
        } bg-gradient-to-br from-[#141926]/95 via-[#0E121B]/95 to-[#161220]/95 backdrop-blur-xl px-6 sm:px-7 py-4 flex items-center justify-between gap-3`}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-rose-500/20 to-rose-950/30 border border-rose-500/30 flex items-center justify-center text-slate-100 group-hover:text-rose-300 group-hover:border-rose-400/60 transition-colors shrink-0">
            {icon}
          </div>
          <div className="min-w-0">
            <p className="font-display font-bold text-xs sm:text-sm tracking-wide text-white uppercase leading-tight">
              {title}
            </p>
            <p className="text-[11px] text-slate-400 group-hover:text-slate-200 transition-colors truncate mt-0.5">
              {subtitle}
            </p>
          </div>
        </div>
        <span className="font-mono text-xs text-rose-400 group-hover:text-rose-300 tracking-tighter shrink-0">
          {isLeft ? '>>' : '<<'}
        </span>
      </div>
    </motion.button>
  );
};

export const StandaloneLoginView: React.FC = () => {
  const {
    loginWithGoogle,
    loginWithFirebaseEmail,
    loginAsSuperadmin,
    loginWithRegisteredAccount,
    registerAccount,
    sendPasswordRecovery,
    openSmartQR,
    institutions,
    membershipPlans,
    platformOrgProfiles,
    platformRoleProfiles,
  } = useSportPro();
  const passwordInputRef = React.useRef<HTMLInputElement | null>(null);
  const receiptInputRef = React.useRef<HTMLInputElement | null>(null);

  const [stage, setStage] = useState<CoreStage>('initial');
  const [selectedWing, setSelectedWing] = useState<string | null>(null);
  const [shockwaveCount, setShockwaveCount] = useState(0);

  // Login State
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState<SportProRole>('Administrador');
  const [selectedLoginAx02Code, setSelectedLoginAx02Code] = useState('');
  const [keepSignedIn, setKeepSignedIn] = useState(false);
  const [keepSignedInTouched, setKeepSignedInTouched] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (keepSignedInTouched) return;
    const savedPref = getUserKeepSignedInPreference(identifier);
    setKeepSignedIn(savedPref === true);
  }, [identifier, keepSignedInTouched]);

  // Guided Register / Institution Link State
  const [regName, setRegName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regDni, setRegDni] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regBirthDateISO, setRegBirthDateISO] = useState('');
  const [regRole, setRegRole] = useState<SportProRole>('Atleta/Deportista');
  const [regRoleLabel, setRegRoleLabel] = useState('');
  const [regAx02RoleCode, setRegAx02RoleCode] = useState('');
  const [regDiscipline, setRegDiscipline] = useState('');
  const [regBranchName, setRegBranchName] = useState('');
  const [regLicense, setRegLicense] = useState('');
  const [regExpiresAtISO, setRegExpiresAtISO] = useState('');
  const [regGuardianName, setRegGuardianName] = useState('');
  const [regGuardianDni, setRegGuardianDni] = useState('');
  const [regGuardianPhone, setRegGuardianPhone] = useState('');
  const [regMinorConsent, setRegMinorConsent] = useState(false);
  const [regClinicalAck, setRegClinicalAck] = useState(true);
  const [regAllergies, setRegAllergies] = useState('');
  const [regAllergySource, setRegAllergySource] = useState('Declaración titular / responsable');
  const [regExtraFields, setRegExtraFields] = useState<Record<string, string | boolean>>({});
  const [hasExplicitRoleSelection, setHasExplicitRoleSelection] = useState(false);
  const [regRoleSearch, setRegRoleSearch] = useState('');
  const [regRoleCategoryFilter, setRegRoleCategoryFilter] = useState<string>('all');
  const [instMode, setInstMode] = useState<'join' | 'create'>('join');
  const [joinCode, setJoinCode] = useState('');
  const [selectedSectorId, setSelectedSectorId] = useState<AthlonixSectorId>('1.1');
  const [selectedOrgProfileId, setSelectedOrgProfileId] = useState('AX-01-001');
  const [newInstName, setNewInstName] = useState('');
  const [newInstCode, setNewInstCode] = useState('');
  const [rubroSearch, setRubroSearch] = useState('');
  const [newInstPlan, setNewInstPlan] = useState<Institution['plan']>('Pro Club');
  const [newInstColor, setNewInstColor] = useState('#C83246');
  const [paymentReceipt, setPaymentReceipt] = useState('');
  const [selectedMembershipPlanId, setSelectedMembershipPlanId] = useState<string>('plan_1m');
  const [uploadedReceipt, setUploadedReceipt] = useState<UploadedReceiptMeta | null>(null);
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [pendingRegResult, setPendingRegResult] = useState<ServerRegistrationItem | null>(null);
  const [remoteMatchedInst, setRemoteMatchedInst] = useState<InstitutionLookupResult | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [regAssignedProfessorId, setRegAssignedProfessorId] = useState('');

  // DNI Fee Check Modal
  const [dniModalOpen, setDniModalOpen] = useState(false);
  const [dniInput, setDniInput] = useState('');
  const [feeResult, setFeeResult] = useState<FeeLookupResult | null>(null);
  const [feeError, setFeeError] = useState<string | null>(null);
  const [feeLoading, setFeeLoading] = useState(false);
  const [payMethod, setPayMethod] = useState('Transferencia Bancaria');
  const [payRef, setPayRef] = useState('');

  const activeProfilesList = useMemo(
    () => platformOrgProfiles.filter((p) => p.active),
    [platformOrgProfiles]
  );

  const filteredOrgProfiles = useMemo(() => {
    const q = rubroSearch.trim().toLowerCase();
    return activeProfilesList.filter((p) => {
      if (q) {
        return (
          p.title.toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q) ||
          p.sectorName.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
        );
      }
      return p.sectorId === selectedSectorId;
    });
  }, [activeProfilesList, rubroSearch, selectedSectorId]);

  const matchedJoinInstitution = useMemo(() => {
    const clean = joinCode.trim().toUpperCase();
    if (!clean) return null;
    if (remoteMatchedInst && remoteMatchedInst.code.toUpperCase() === clean) {
      return remoteMatchedInst;
    }
    return institutions.find((i) => i.code.toUpperCase() === clean) || null;
  }, [institutions, joinCode, remoteMatchedInst]);

  const effectiveOrgProfile = useMemo(() => {
    if (instMode === 'create') {
      return (
        platformOrgProfiles.find((p) => p.id === selectedOrgProfileId) ||
        platformOrgProfiles[0]
      );
    }
    return inferOrgProfileFromInstitution(matchedJoinInstitution || institutions[0]);
  }, [instMode, platformOrgProfiles, selectedOrgProfileId, matchedJoinInstitution, institutions]);

  const computedAge = useMemo(
    () => computeAgeFromIsoPure(regBirthDateISO),
    [regBirthDateISO]
  );
  const isAdultGuardianOrExternalAx02 =
    Boolean(regAx02RoleCode) &&
    [
      'AX-02-091',
      'AX-02-092',
      'AX-02-093',
      'AX-02-095',
      'AX-02-096',
      'AX-02-097',
      'AX-02-098',
      'AX-02-099',
      'AX-02-100',
    ].includes(regAx02RoleCode);

  const regIsMinor =
    computedAge < 18 ||
    (effectiveOrgProfile.minorProtectionDefault === 'primary_minor_scope' &&
      !isAdultGuardianOrExternalAx02 &&
      (regRole === 'Alumno' ||
        regRole === 'Atleta/Deportista' ||
        (regRole === 'Usuario general' && !regAx02RoleCode)));

  const groupedAx02Roles = useMemo(() => {
    const activeRoles = platformRoleProfiles.filter((r) => r.active);
    const q = regRoleSearch.trim().toLowerCase();
    return ATHLONIX_ROLE_CATEGORIES.filter(
      (cat) => regRoleCategoryFilter === 'all' || cat.id === regRoleCategoryFilter
    )
      .map((cat) => ({
        ...cat,
        roles: activeRoles.filter((r) => {
          if (r.categoryId !== cat.id) return false;
          if (!q) return true;
          return (
            r.title.toLowerCase().includes(q) ||
            r.code.toLowerCase().includes(q) ||
            r.baseRole.toLowerCase().includes(q) ||
            r.description.toLowerCase().includes(q)
          );
        }),
      }))
      .filter((g) => g.roles.length > 0);
  }, [platformRoleProfiles, regRoleSearch, regRoleCategoryFilter]);

  const registrableBaseRoleGroups = useMemo(() => {
    if (regRoleCategoryFilter !== 'all' && regRoleCategoryFilter !== 'base') {
      return [];
    }
    const q = regRoleSearch.trim().toLowerCase();
    return ROLE_GROUPS.map((g) => ({
      ...g,
      roles: g.roles.filter((r) => {
        if (r === 'Superadmin') return false;
        if (!q) return true;
        return r.toLowerCase().includes(q) || g.group.toLowerCase().includes(q);
      }),
    })).filter((g) => g.roles.length > 0);
  }, [regRoleSearch, regRoleCategoryFilter]);

  const selectedAx02Profile: Ax02RoleProfile | null = useMemo(() => {
    if (!regAx02RoleCode) return null;
    return (
      platformRoleProfiles.find((r) => r.code === regAx02RoleCode) ||
      getAx02RoleProfile(regAx02RoleCode)
    );
  }, [regAx02RoleCode, platformRoleProfiles]);

  const selectedAdaptedRoleOption = useMemo(
    () =>
      effectiveOrgProfile.adaptedRoles.find(
        (r) =>
          (regAx02RoleCode && r.ax02Code === regAx02RoleCode) ||
          (r.baseRole === regRole && (!regRoleLabel || r.displayLabel === regRoleLabel))
      ) ||
      effectiveOrgProfile.adaptedRoles.find((r) => r.baseRole === regRole) ||
      null,
    [effectiveOrgProfile, regRole, regRoleLabel, regAx02RoleCode]
  );

  const activeRoleRequirements = useMemo(() => {
    if (selectedAx02Profile) {
      return {
        code: selectedAx02Profile.code,
        displayLabel: regRoleLabel.trim() || selectedAx02Profile.title,
        baseRole: selectedAx02Profile.baseRole,
        description: selectedAx02Profile.description,
        requiresLicense:
          selectedAx02Profile.requiresLicense || Boolean(selectedAdaptedRoleOption?.requiresLicense),
        requiresExpiration: selectedAx02Profile.requiresExpiration,
        clinicalAccessTier: selectedAx02Profile.clinicalAccessTier,
        scopeLevel: selectedAx02Profile.scopeLevel,
      };
    }
    if (selectedAdaptedRoleOption && !hasExplicitRoleSelection) {
      return {
        code: selectedAdaptedRoleOption.ax02Code || '',
        displayLabel: regRoleLabel.trim() || selectedAdaptedRoleOption.displayLabel,
        baseRole: selectedAdaptedRoleOption.baseRole,
        description: selectedAdaptedRoleOption.description || selectedAdaptedRoleOption.displayLabel,
        requiresLicense: Boolean(selectedAdaptedRoleOption.requiresLicense),
        requiresExpiration: Boolean(selectedAdaptedRoleOption.requiresExpiration),
        clinicalAccessTier: selectedAdaptedRoleOption.clinicalAccessTier || 'none',
        scopeLevel: selectedAdaptedRoleOption.scopeLevel || 'institution',
      };
    }
    const baseClinical = regRole === 'Fisioterapeuta' || regRole === 'Nutricionista';
    return {
      code: '',
      displayLabel: regRoleLabel.trim() || regRole,
      baseRole: regRole,
      description: `Perfil general de plataforma (${regRole})`,
      requiresLicense: baseClinical,
      requiresExpiration: false,
      clinicalAccessTier: baseClinical ? ('clinical_restricted' as const) : ('none' as const),
      scopeLevel: 'institution' as const,
    };
  }, [selectedAx02Profile, selectedAdaptedRoleOption, hasExplicitRoleSelection, regRole, regRoleLabel]);

  const customAdaptiveFields = useMemo(
    () =>
      effectiveOrgProfile.adaptiveFields.filter(
        (f) =>
          ![
            'branchPreference',
            'minorConsentAccepted',
            'clinicalPrivacyAck',
            'healthLicenseNumber',
            'nutritionLicense',
            'independentLicense',
          ].includes(f.key) && f.type !== 'boolean'
      ),
    [effectiveOrgProfile]
  );

  const isOwnerRole = useMemo(
    () =>
      isInstitutionOwnerRole(
        activeRoleRequirements.baseRole,
        activeRoleRequirements.code,
        activeRoleRequirements.displayLabel
      ),
    [activeRoleRequirements]
  );

  const isProfessorSelf = useMemo(
    () =>
      isProfessorCoachRole(
        activeRoleRequirements.baseRole,
        activeRoleRequirements.code || undefined
      ),
    [activeRoleRequirements.baseRole, activeRoleRequirements.code]
  );

  const requiresAssignedProfessor = useMemo(
    () =>
      doesRoleRequireAssignedProfessor(
        activeRoleRequirements.baseRole,
        activeRoleRequirements.code || undefined,
        activeRoleRequirements.displayLabel
      ),
    [activeRoleRequirements.baseRole, activeRoleRequirements.code, activeRoleRequirements.displayLabel]
  );

  const roleCapabilityPreview = useMemo(() => {
    const profile = getActivityCapabilityProfile({
      baseRole: activeRoleRequirements.baseRole,
      ax02RoleCode: activeRoleRequirements.code || undefined,
      roleLabel: activeRoleRequirements.displayLabel,
    });
    const allowedModuleList = SYSTEM_MODULES.filter((m) =>
      profile.allowedModuleIds.has(m.id)
    );
    const quickTitles = profile.quickNodeIds
      .map((id) => SYSTEM_MODULES.find((m) => m.id === id)?.title)
      .filter((t): t is string => Boolean(t));
    return {
      profile,
      totalModules: allowedModuleList.length,
      quickTitles,
    };
  }, [activeRoleRequirements]);

  useEffect(() => {
    if (!isOwnerRole && instMode === 'create') {
      setInstMode('join');
    }
  }, [isOwnerRole, instMode]);

  useEffect(() => {
    if (instMode !== 'join') {
      setRemoteMatchedInst(null);
      setLookupError(null);
      setLookupLoading(false);
      return;
    }
    const clean = joinCode.trim().toUpperCase();
    if (!clean || clean.length < 2) {
      setRemoteMatchedInst(null);
      setLookupError(null);
      setLookupLoading(false);
      return;
    }
    let cancelled = false;
    setLookupLoading(true);
    setLookupError(null);
    const timer = window.setTimeout(async () => {
      try {
        const result = await lookupInstitutionByCode(clean);
        if (!cancelled) {
          setRemoteMatchedInst(result);
          setLookupError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setRemoteMatchedInst(null);
          setLookupError(err instanceof Error ? err.message : 'Código de institución no encontrado.');
        }
      } finally {
        if (!cancelled) {
          setLookupLoading(false);
        }
      }
    }, 240);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [instMode, joinCode]);

  const availableDisciplines = useMemo(() => {
    if (instMode === 'join' && matchedJoinInstitution?.enabledServices?.length) {
      return matchedJoinInstitution.enabledServices;
    }
    return effectiveOrgProfile.defaultDisciplinesOrServices;
  }, [instMode, matchedJoinInstitution, effectiveOrgProfile]);

  const availableProfessors = useMemo(
    () => (instMode === 'join' ? remoteMatchedInst?.professors || [] : []),
    [instMode, remoteMatchedInst]
  );

  const sortedProfessors = useMemo(() => {
    if (!regDiscipline) return availableProfessors;
    const discLower = regDiscipline.toLowerCase();
    return [...availableProfessors].sort((a, b) => {
      const aMatches = a.disciplines.some((d) => d.toLowerCase() === discLower) ? 0 : 1;
      const bMatches = b.disciplines.some((d) => d.toLowerCase() === discLower) ? 0 : 1;
      if (aMatches !== bMatches) return aMatches - bMatches;
      return a.fullName.localeCompare(b.fullName, 'es');
    });
  }, [availableProfessors, regDiscipline]);

  const matchedInstitutionBranches = useMemo(
    () => (instMode === 'join' ? matchedJoinInstitution?.branches || [] : []),
    [instMode, matchedJoinInstitution]
  );

  useEffect(() => {
    const defaults: Record<string, string | boolean> = {};
    for (const f of effectiveOrgProfile.adaptiveFields) {
      if (f.type === 'select' && f.options?.length) {
        defaults[f.key] = f.options[0];
      }
    }
    setRegExtraFields(defaults);
    setRegDiscipline((prev) =>
      prev && availableDisciplines.includes(prev) ? prev : availableDisciplines[0] || ''
    );
    if (!hasExplicitRoleSelection) {
      const matchingRole =
        effectiveOrgProfile.adaptedRoles.find((r) => regAx02RoleCode && r.ax02Code === regAx02RoleCode) ||
        effectiveOrgProfile.adaptedRoles.find((r) => r.baseRole === regRole);
      if (!matchingRole && effectiveOrgProfile.adaptedRoles[0]) {
        setRegRole(effectiveOrgProfile.adaptedRoles[0].baseRole);
        setRegRoleLabel(effectiveOrgProfile.adaptedRoles[0].displayLabel);
        setRegAx02RoleCode(effectiveOrgProfile.adaptedRoles[0].ax02Code || '');
      } else if (matchingRole) {
        if (!regRoleLabel) setRegRoleLabel(matchingRole.displayLabel);
        if (!regAx02RoleCode && matchingRole.ax02Code) setRegAx02RoleCode(matchingRole.ax02Code);
      }
    }
    if (instMode === 'join' && matchedJoinInstitution?.branches?.length) {
      setRegBranchName(matchedJoinInstitution.branches[0].name);
    }
  }, [
    effectiveOrgProfile.id,
    instMode,
    matchedJoinInstitution?.id,
    hasExplicitRoleSelection,
    availableDisciplines,
  ]);

  useEffect(() => {
    if (availableProfessors.length === 0) {
      setRegAssignedProfessorId('');
      return;
    }
    setRegAssignedProfessorId((prev) =>
      prev && availableProfessors.some((p) => p.id === prev) ? prev : ''
    );
  }, [availableProfessors]);

  const handleCoreActivate = () => {
    setAuthError(null);
    setAuthNotice(null);
    setShockwaveCount((c) => c + 1);
    if (stage === 'initial') {
      setStage('activating');
      window.setTimeout(() => {
        setStage('menu_deployed');
      }, 620);
    } else if (stage === 'menu_deployed') {
      setStage('initial');
    } else {
      setStage('menu_deployed');
    }
  };

  const selectWingOption = (wing: 'login' | 'register' | 'link_institution' | 'recovery') => {
    setAuthError(null);
    setAuthNotice(null);
    setSelectedWing(wing);
    if (wing === 'link_institution') {
      setInstMode('join');
      setStage('register');
    } else if (wing === 'register') {
      setStage('register');
    } else {
      setStage(wing);
    }
  };

  const handleRegPrimaryProfileSelect = (encodedValue: string) => {
    setHasExplicitRoleSelection(true);
    if (encodedValue.startsWith('ax02::')) {
      const [, code] = encodedValue.split('::');
      const prof =
        platformRoleProfiles.find((r) => r.code === code) || getAx02RoleProfile(code);
      if (prof) {
        setRegRole(prof.baseRole);
        setRegAx02RoleCode(prof.code);
        setRegRoleLabel(prof.title);
      }
      return;
    }
    if (encodedValue.startsWith('base::')) {
      const base = encodedValue.slice('base::'.length) as SportProRole;
      setRegRole(base);
      setRegAx02RoleCode('');
      setRegRoleLabel(base);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);
    const clean = identifier.trim();
    if (!clean) {
      setAuthError('Ingresa tu usuario (Enzo / USR-...), correo o teléfono.');
      return;
    }
    const isSuperadminAttempt =
      selectedRole === 'Superadmin' ||
      clean.toLowerCase() === 'enzo' ||
      clean.toUpperCase() === 'USR-0001';

    if (isSuperadminAttempt && !clean.includes('@')) {
      if (!password) {
        setAuthError('Ingresá la contraseña de Superadministrador.');
        passwordInputRef.current?.focus();
        return;
      }
      setSubmitting(true);
      try {
        await loginAsSuperadmin(clean, password, keepSignedIn);
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Usuario o contraseña de Superadministrador incorrectos.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setSubmitting(true);
    try {
      if (password.length > 0) {
        const regResult = await loginWithRegisteredAccount(clean, password, keepSignedIn);
        if (regResult === 'logged_in') {
          return;
        }
        if (clean.includes('@') && password.length >= 6) {
          await loginWithFirebaseEmail(clean, password, keepSignedIn);
          return;
        }
        setAuthError('Usuario o contraseña incorrectos.');
        return;
      }

      setAuthError('Ingresá tu contraseña para iniciar sesión.');
      passwordInputRef.current?.focus();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'No se pudo iniciar sesión.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setSubmitting(true);
    try {
      await loginWithGoogle(keepSignedIn);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'No se completó el acceso con Google.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReceiptFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAuthError(null);
    setUploadingReceipt(true);
    try {
      const targetInstId =
        instMode === 'join'
          ? matchedJoinInstitution?.id || 'inst_vanguardia'
          : `inst_${(newInstCode || 'nueva').toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
      const uploaded = await uploadRegistrationReceiptFile(file, targetInstId);
      setUploadedReceipt(uploaded);
      setPaymentReceipt(uploaded.name);
    } catch (err) {
      setUploadedReceipt(null);
      setAuthError(err instanceof Error ? err.message : 'No se pudo subir el comprobante.');
    } finally {
      setUploadingReceipt(false);
      if (receiptInputRef.current) {
        receiptInputRef.current.value = '';
      }
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (!regPassword || regPassword.length < 6) {
      setAuthError('Creá una contraseña de al menos 6 caracteres para poder entrar cuando te aprueben.');
      return;
    }
    if (!isOwnerRole && instMode === 'create') {
      setAuthError('Solo un Dueño o Propietario de Institución puede crear una nueva institución. Ingresá el código institucional.');
      return;
    }
    if (instMode === 'join') {
      if (!joinCode.trim() || joinCode.trim().length < 2) {
        setAuthError('Ingresá el código de tu institución (es obligatorio para registrarse).');
        return;
      }
      if (lookupLoading) {
        setAuthError('Esperá un segundo a que verifiquemos el código de tu institución.');
        return;
      }
      if (lookupError || !matchedJoinInstitution) {
        setAuthError(lookupError || `No encontramos una institución válida con el código "${joinCode.trim()}".`);
        return;
      }
      if (!regDiscipline && availableDisciplines.length > 0) {
        setAuthError('Elegí la disciplina a la que pertenecés.');
        return;
      }
      if (requiresAssignedProfessor && availableProfessors.length > 0 && !regAssignedProfessorId) {
        setAuthError('Elegí el profesor o entrenador que estará a tu cargo.');
        return;
      }
    }
    if (!selectedMembershipPlanId) {
      setAuthError('Elegí un plan de membresía antes de enviar tu solicitud.');
      return;
    }
    if (uploadingReceipt) {
      setAuthError('Esperá a que finalice la carga de tu comprobante.');
      return;
    }
    if (!uploadedReceipt) {
      setAuthError('Subí el comprobante de pago (imagen, PDF o Word) para completar tu registro.');
      return;
    }

    const effectiveExtraFields: Record<string, string | boolean> = {
      ...regExtraFields,
      ...(effectiveOrgProfile.number === 100 && !regExtraFields.professionalSpecialty
        ? {
            professionalSpecialty:
              regDiscipline || availableDisciplines[0] || 'Entrenamiento Personal',
          }
        : {}),
    };

    const validation = validateAdaptiveOnboardingPure(
      {
        fullName: regName.trim(),
        dni: regDni.trim(),
        email: regEmail.trim(),
        phone: regPhone.trim(),
        birthDateISO: regBirthDateISO,
        isMinorOverride: regIsMinor,
        role: activeRoleRequirements.baseRole,
        roleLabel: activeRoleRequirements.displayLabel,
        ax02RoleCode: activeRoleRequirements.code || undefined,
        sedeName: regBranchName.trim(),
        discipline: regDiscipline || availableDisciplines[0] || 'General',
        categoryName: effectiveOrgProfile.defaultCategories[0] || 'General',
        guardianName: regGuardianName.trim(),
        guardianDni: regGuardianDni.trim(),
        guardianPhone: regGuardianPhone.trim(),
        minorConsentAccepted: regMinorConsent,
        clinicalPrivacyAck: regClinicalAck,
        allergies: regAllergies.trim() || undefined,
        allergySource: regAllergies.trim() ? regAllergySource : undefined,
        professionalLicense: regLicense.trim() || undefined,
        expiresAtISO: activeRoleRequirements.requiresExpiration ? regExpiresAtISO : undefined,
        extraFields: effectiveExtraFields,
      },
      effectiveOrgProfile
    );

    if (!validation.valid) {
      setAuthError(validation.errors[0] || 'Revisá los campos requeridos por el perfil institucional.');
      return;
    }

    setSubmitting(true);
    try {
      const branchSlug = `${(newInstCode || 'INST').toLowerCase()}_sede_1`;
      const selectedBranchObj =
        instMode === 'join'
          ? matchedInstitutionBranches.find((b) => b.name === regBranchName)
          : undefined;
      const chosenProf = availableProfessors.find((p) => p.id === regAssignedProfessorId);
      const result = await registerAccount({
        displayName: regName.trim(),
        username: regUsername.trim().toLowerCase(),
        email: regEmail.trim(),
        password: regPassword,
        dni: regDni.trim(),
        phone: regPhone.trim() || '+54 9 11 0000-0000',
        role: activeRoleRequirements.baseRole,
        roleLabel: activeRoleRequirements.displayLabel,
        ax02RoleCode: activeRoleRequirements.code || undefined,
        sedeId: selectedBranchObj?.id || branchSlug,
        sedeName: regBranchName.trim() || `${effectiveOrgProfile.branchTerm} Principal`,
        disciplines: [regDiscipline || availableDisciplines[0] || 'General'],
        assignedProfessorId: chosenProf?.id,
        assignedProfessorName: chosenProf?.fullName,
        birthDateISO: regBirthDateISO,
        isMinor: regIsMinor,
        guardianName: regIsMinor ? regGuardianName.trim() : undefined,
        guardianDni: regIsMinor ? regGuardianDni.trim() : undefined,
        guardianPhone: regIsMinor ? regGuardianPhone.trim() : undefined,
        minorConsentAccepted: regIsMinor ? regMinorConsent : undefined,
        allergies: regAllergies.trim() || undefined,
        allergySource: regAllergies.trim() ? regAllergySource : undefined,
        professionalLicense: regLicense.trim() || undefined,
        expiresAtISO: activeRoleRequirements.requiresExpiration ? regExpiresAtISO : undefined,
        extraFields: effectiveExtraFields,
        institutionMode: instMode,
        joinCode: instMode === 'join' ? joinCode.trim().toUpperCase() : undefined,
        membershipPlanId: selectedMembershipPlanId,
        receipt: uploadedReceipt,
        newInstitution:
          instMode === 'create'
            ? {
                name: newInstName.trim() || `${effectiveOrgProfile.title} ${newInstCode}`,
                code: newInstCode.trim().toUpperCase() || `INST-${Date.now().toString().slice(-4)}`,
                rubro: `${effectiveOrgProfile.sectorName} — ${effectiveOrgProfile.title}`,
                orgProfileId: effectiveOrgProfile.id,
                sectorCode: effectiveOrgProfile.sectorId,
                orgProfileTitle: effectiveOrgProfile.title,
                branches: [
                  {
                    id: branchSlug,
                    name: regBranchName.trim() || `${effectiveOrgProfile.branchTerm} Principal`,
                    code: `${(newInstCode || 'SEDE').slice(0, 4).toUpperCase()}-01`,
                    isPrimary: true,
                    active: true,
                  },
                ],
                enabledServices: effectiveOrgProfile.defaultDisciplinesOrServices,
                minorGuardianRequired: effectiveOrgProfile.minorProtectionDefault !== 'optional',
                clinicalPrivacyEnabled: effectiveOrgProfile.clinicalScope !== 'none',
                plan: newInstPlan,
                primaryColor: newInstColor,
                paymentReceiptRef: uploadedReceipt.name,
              }
            : undefined,
      });

      setPendingRegResult(result.registration);
      setIdentifier(result.registration.email);
      setPassword('');
      setAuthError(null);
      setAuthNotice(null);
      setStage('pending_approval');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Error durante el registro guiado.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecoverySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!identifier.includes('@')) {
      setAuthError('Ingresa un correo electrónico válido para recuperar el acceso.');
      return;
    }
    setSubmitting(true);
    try {
      await sendPasswordRecovery(identifier.trim());
      setAuthNotice(`Enlace seguro enviado a ${identifier.trim()}.`);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'No se pudo enviar el correo de recuperación.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDniLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeeError(null);
    setFeeLoading(true);
    try {
      const res = await fetch('/api/fees/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dni: dniInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeeError(data.error || 'No se pudo consultar el DNI.');
      } else {
        setFeeResult(data.record);
      }
    } catch {
      setFeeError('Error de conexión con el verificador de cuotas.');
    } finally {
      setFeeLoading(false);
    }
  };

  const handleRegularizePayment = async () => {
    if (!feeResult) return;
    setFeeLoading(true);
    setFeeError(null);
    try {
      const res = await fetch('/api/fees/regularize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dni: feeResult.dni, method: payMethod, reference: payRef }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeeError(data.error || 'No se pudo regularizar el pago.');
      } else {
        setFeeResult(data.record);
      }
    } catch {
      setFeeError('Error de red al procesar la regularización.');
    } finally {
      setFeeLoading(false);
    }
  };

  const isFormStage =
    stage === 'login' ||
    stage === 'register' ||
    stage === 'link_institution' ||
    stage === 'pending_approval' ||
    stage === 'recovery';

  return (
    <div className="relative min-h-screen bg-[#0B0E14] text-slate-100 overflow-hidden flex flex-col justify-between select-none">
      {/* Modern Carbon Slate + Ambient Rose Command Arena Backdrop */}
      <div className="pointer-events-none absolute inset-0">
        {/* Ambient Arena Vignettes */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, rgba(168,36,54,0.12) 0%, rgba(15,23,42,0.15) 38%, rgba(11,14,20,0.98) 76%), radial-gradient(ellipse at 14% 12%, rgba(168,36,54,0.10) 0%, transparent 45%), radial-gradient(ellipse at 86% 12%, rgba(59,125,221,0.08) 0%, transparent 45%)',
          }}
        />
        {/* Subtle Horizon Perspective Grid */}
        <div
          className="absolute inset-x-0 bottom-0 h-56 opacity-25"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(200,50,70,0.10) 1px, transparent 1px), linear-gradient(to bottom, rgba(200,50,70,0.12) 1px, transparent 1px)',
            backgroundSize: '64px 32px',
            transform: 'perspective(540px) rotateX(62deg)',
            transformOrigin: 'bottom center',
            maskImage: 'linear-gradient(to top, rgba(0,0,0,0.95) 0%, transparent 100%)',
          }}
        />
        {/* Horizon Accent Line */}
        <div className="absolute inset-x-0 bottom-20 h-px bg-gradient-to-r from-transparent via-rose-500/40 to-transparent" />
        {/* Tech Circuit SVG Framing Lines */}
        <svg className="absolute inset-0 w-full h-full opacity-20" preserveAspectRatio="none">
          <line x1="0" y1="22%" x2="26%" y2="22%" stroke="rgba(200,50,70,0.3)" strokeWidth="1" />
          <line x1="74%" y1="22%" x2="100%" y2="22%" stroke="rgba(200,50,70,0.3)" strokeWidth="1" />
          <circle cx="26%" cy="22%" r="3" fill="#C83246" />
          <circle cx="74%" cy="22%" r="3" fill="#C83246" />
        </svg>
        {/* Floating Ambient Particles */}
        {FLOATING_PARTICLES.map((p) => (
          <span
            key={p.id}
            className="absolute rounded-full bg-rose-400/55"
            style={{
              left: p.left,
              top: p.top,
              width: `${p.size}px`,
              height: `${p.size}px`,
              animation: `particleFloat ${p.duration} linear ${p.delay} infinite`,
            }}
          />
        ))}
      </div>

      {/* Top Official Identity Header */}
      <header className="relative z-20 pt-6 sm:pt-8 px-4 flex flex-col items-center text-center">
        <div className="flex items-center justify-center gap-3.5 sm:gap-4">
          <SportProShieldSVG className="w-12 h-14 sm:w-16 sm:h-16" />
          <div className="text-left">
            <h1 className="font-display font-extrabold italic text-2xl sm:text-4xl tracking-tight leading-none">
              <span className="text-white">SPORT</span>
              <span className="text-rose-400">PRO</span>
            </h1>
            <p className="font-display font-semibold text-xs sm:text-sm tracking-[0.46em] text-slate-300 mt-1 pl-0.5">
              UNIVERSE
            </p>
          </div>
        </div>
        <p className="mt-3 sm:mt-4 font-display text-[11px] sm:text-xs tracking-[0.34em] text-slate-300/85 uppercase">
          TU INSTITUCIÓN. TU UNIVERSO. TU DEPORTE.
        </p>
        <div className="mt-3 w-72 sm:w-[460px] h-px bg-gradient-to-r from-transparent via-rose-500/45 to-transparent" />
      </header>

      {/* Center Stage: Circular Energy Core & Holographic Access Constellation */}
      <main className="relative z-20 flex-1 flex flex-col items-center justify-center px-4 py-4 sm:py-6">
        <AnimatePresence mode="wait">
          {!isFormStage ? (
            <motion.div
              key="core-hub"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.28 }}
              className="w-full max-w-6xl mx-auto flex flex-col items-center"
            >
              {/* Desktop 2-1-2 Winged Radial Layout / Mobile Core + Stacked Wings */}
              <div
                className={`w-full grid items-center gap-5 lg:gap-8 transition-all duration-500 ${
                  stage === 'menu_deployed'
                    ? 'grid-cols-1 lg:grid-cols-[minmax(240px,330px)_auto_minmax(240px,330px)] justify-items-center'
                    : 'grid-cols-1 justify-items-center'
                }`}
              >
                {/* Left Holographic Wings (Desktop order 1, Mobile order 2) */}
                <AnimatePresence>
                  {stage === 'menu_deployed' && (
                    <div className="w-full max-w-[330px] order-2 lg:order-1 flex flex-col gap-3.5 lg:gap-8">
                      <HolographicWingCard
                        side="left"
                        title="INICIAR SESIÓN"
                        subtitle="Accedé a tu cuenta"
                        icon={<User className="w-5 h-5" />}
                        selected={selectedWing === 'login'}
                        delay={0.04}
                        onClick={() => selectWingOption('login')}
                      />
                      <HolographicWingCard
                        side="left"
                        title="VINCULARME A UNA INSTITUCIÓN"
                        subtitle="Acceso unificado por código o sede"
                        icon={<Building2 className="w-5 h-5" />}
                        selected={selectedWing === 'link_institution'}
                        delay={0.12}
                        onClick={() => selectWingOption('link_institution')}
                      />
                    </div>
                  )}
                </AnimatePresence>

                {/* Central 3D Energy Core Button (Order 1 on Mobile, Order 2 on Desktop) */}
                <div className="relative order-1 lg:order-2 flex flex-col items-center justify-center my-2">
                  {/* Laser Connector Rays when Menu Deployed (Desktop) */}
                  {stage === 'menu_deployed' && (
                    <svg
                      viewBox="0 0 420 260"
                      className="hidden lg:block pointer-events-none absolute w-[540px] h-[300px] -z-10 opacity-75"
                      aria-hidden="true"
                    >
                      <line x1="150" y1="115" x2="18" y2="55" stroke="rgba(200,50,70,0.45)" strokeWidth="1.5" strokeDasharray="4 4" />
                      <line x1="150" y1="145" x2="18" y2="205" stroke="rgba(200,50,70,0.45)" strokeWidth="1.5" strokeDasharray="4 4" />
                      <line x1="270" y1="115" x2="402" y2="55" stroke="rgba(200,50,70,0.45)" strokeWidth="1.5" strokeDasharray="4 4" />
                      <line x1="270" y1="145" x2="402" y2="205" stroke="rgba(200,50,70,0.45)" strokeWidth="1.5" strokeDasharray="4 4" />
                    </svg>
                  )}

                  {/* Expanding Activation Shockwave Rings */}
                  <AnimatePresence>
                    {shockwaveCount > 0 && (
                      <>
                        <motion.span
                          key={`wave1-${shockwaveCount}`}
                          initial={{ scale: 0.75, opacity: 0.75 }}
                          animate={{ scale: 2.15, opacity: 0 }}
                          transition={{ duration: 0.75, ease: 'easeOut' }}
                          className="pointer-events-none absolute w-56 h-56 sm:w-64 sm:h-64 rounded-full border-2 border-rose-500/75"
                        />
                        <motion.span
                          key={`wave2-${shockwaveCount}`}
                          initial={{ scale: 0.65, opacity: 0.65 }}
                          animate={{ scale: 2.5, opacity: 0 }}
                          transition={{ duration: 0.95, delay: 0.12, ease: 'easeOut' }}
                          className="pointer-events-none absolute w-56 h-56 sm:w-64 sm:h-64 rounded-full border border-rose-400/60"
                        />
                      </>
                    )}
                  </AnimatePresence>

                  {/* Soft Ambient Core Halo */}
                  <div
                    className={`pointer-events-none absolute rounded-full blur-xl sp-core-aura ${
                      stage === 'activating'
                        ? 'w-72 h-72 bg-rose-600/20'
                        : stage === 'menu_deployed'
                        ? 'w-64 h-64 bg-rose-600/15'
                        : 'w-64 h-64 sm:w-80 sm:h-80 bg-rose-600/12'
                    }`}
                  />

                  {/* Main Interactive Circular Core */}
                  <motion.button
                    type="button"
                    onClick={handleCoreActivate}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.95 }}
                    aria-label="Presioná el núcleo para desplegar opciones de acceso"
                    className={`relative rounded-full flex items-center justify-center cursor-pointer focus:outline-none transition-all duration-500 ${
                      stage === 'menu_deployed'
                        ? 'w-48 h-48 sm:w-60 sm:h-60'
                        : 'w-56 h-56 sm:w-72 sm:h-72'
                    }`}
                  >
                    {/* Concentric SVG Circuit & Segmented Rings */}
                    <svg
                      viewBox="0 0 320 320"
                      className={`absolute inset-0 w-full h-full ${
                        stage === 'activating' ? 'sp-core-spin-fast' : 'sp-core-spin-slow'
                      }`}
                      aria-hidden="true"
                    >
                      <circle
                        cx="160"
                        cy="160"
                        r="152"
                        fill="none"
                        stroke="rgba(200,50,70,0.24)"
                        strokeWidth="1.5"
                        strokeDasharray="12 8 3 8"
                      />
                      <circle
                        cx="160"
                        cy="160"
                        r="142"
                        fill="none"
                        stroke="rgba(219,109,127,0.65)"
                        strokeWidth="3"
                        strokeDasharray="68 42 22 48"
                        strokeLinecap="round"
                      />
                      {/* Circuit Nodes on Outer Ring */}
                      <circle cx="160" cy="18" r="4" fill="#EAA3AE" />
                      <circle cx="302" cy="160" r="3.5" fill="#C83246" />
                      <circle cx="160" cy="302" r="4" fill="#EAA3AE" />
                      <circle cx="18" cy="160" r="3.5" fill="#C83246" />
                    </svg>

                    {/* Counter-Rotating Inner Tech Gauge */}
                    <svg
                      viewBox="0 0 280 280"
                      className={`absolute inset-4 w-[calc(100%-2rem)] h-[calc(100%-2rem)] ${
                        stage === 'activating' ? 'sp-core-spin-fast' : 'sp-core-spin-ccw'
                      }`}
                      aria-hidden="true"
                    >
                      <circle
                        cx="140"
                        cy="140"
                        r="128"
                        fill="none"
                        stroke="rgba(200,50,70,0.42)"
                        strokeWidth="2"
                        strokeDasharray="18 10"
                      />
                      <circle
                        cx="140"
                        cy="140"
                        r="114"
                        fill="none"
                        stroke="rgba(255,255,255,0.20)"
                        strokeWidth="1"
                        strokeDasharray="4 6"
                      />
                    </svg>

                    {/* 3D Glass Core Sphere */}
                    <div
                      className={`relative w-[68%] h-[68%] rounded-full flex items-center justify-center transition-all duration-300 border-2 ${
                        stage === 'activating'
                          ? 'border-rose-300 ring-4 ring-rose-500/25 shadow-xl shadow-black/40'
                          : 'border-rose-500/60 ring-2 ring-rose-500/15 shadow-xl shadow-black/40'
                      }`}
                      style={{
                        background:
                          'radial-gradient(circle at 35% 28%, rgba(255,255,255,0.10) 0%, rgba(28,22,34,0.95) 48%, rgba(11,14,20,0.99) 100%)',
                      }}
                    >
                      <SportProShieldSVG
                        className={`transition-transform duration-300 ${
                          stage === 'activating' ? 'w-20 h-20 scale-110' : 'w-16 h-16 sm:w-20 sm:h-20'
                        } drop-shadow-md`}
                      />
                    </div>
                  </motion.button>

                  {/* Core Prompt Caption */}
                  <div className="mt-4 text-center">
                    <p className="font-display font-bold text-xs sm:text-sm tracking-[0.26em] text-white uppercase">
                      {stage === 'menu_deployed' ? 'NÚCLEO ACTIVO' : 'PRESIONÁ EL NÚCLEO'}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {stage === 'menu_deployed'
                        ? 'Seleccioná un módulo de acceso'
                        : 'para desplegar el acceso'}
                    </p>
                    {stage === 'initial' && (
                      <motion.div
                        animate={{ y: [0, 5, 0], opacity: [0.55, 1, 0.55] }}
                        transition={{ duration: 1.6, repeat: Infinity }}
                        className="mt-1.5 flex flex-col items-center text-rose-400"
                      >
                        <ChevronDown className="w-4 h-4 -mb-2" />
                        <ChevronDown className="w-4 h-4" />
                      </motion.div>
                    )}
                  </div>
                </div>

                {/* Right Holographic Wings (Desktop order 3, Mobile order 3) */}
                <AnimatePresence>
                  {stage === 'menu_deployed' && (
                    <div className="w-full max-w-[330px] order-3 flex flex-col gap-3.5 lg:gap-8">
                      <HolographicWingCard
                        side="right"
                        title="CREAR CUENTA"
                        subtitle="Registro completo · Vincular o Crear Sede"
                        icon={<UserPlus className="w-5 h-5" />}
                        selected={selectedWing === 'register'}
                        delay={0.08}
                        onClick={() => selectWingOption('register')}
                      />
                      <HolographicWingCard
                        side="right"
                        title="RECUPERAR ACCESO"
                        subtitle="Restaurá tu cuenta"
                        icon={<KeyRound className="w-5 h-5" />}
                        selected={selectedWing === 'recovery'}
                        delay={0.16}
                        onClick={() => selectWingOption('recovery')}
                      />
                    </div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          ) : (
            /* Active Holographic Command Panel (Login / Register + Link Institution / Recovery) */
            <motion.div
              key={`panel-${stage}`}
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: -10 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className={`w-full mx-auto ${
                stage === 'register' || stage === 'link_institution' ? 'max-w-2xl' : 'max-w-xl'
              }`}
            >
              <div className="relative rounded-2xl bg-[#121722]/95 sp-glass border border-white/[0.1] shadow-[0_24px_64px_-15px_rgba(2,6,23,0.85)] overflow-hidden">
                {/* Top Rose Accent Bar + Back to Core */}
                <div className="h-[2px] bg-gradient-to-r from-transparent via-rose-500 to-transparent" />
                <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthError(null);
                      setAuthNotice(null);
                      setStage('menu_deployed');
                    }}
                    className="inline-flex items-center gap-2 text-xs font-display font-semibold text-rose-400 hover:text-rose-300 transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Volver al núcleo principal</span>
                  </button>

                  {/* Mini Core Emblem */}
                  <button
                    type="button"
                    onClick={() => setStage('initial')}
                    title="Replegar al núcleo inicial"
                    className="w-8 h-8 rounded-full border border-rose-500/40 bg-rose-950/30 flex items-center justify-center cursor-pointer"
                  >
                    <SportProShieldSVG className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-5 sm:p-6">
                  {authError && (
                    <div className="mb-4 p-3 rounded-xl border border-rose-500/40 bg-rose-950/40 text-xs text-rose-200">
                      {authError}
                    </div>
                  )}
                  {authNotice && (
                    <div className="mb-4 p-3 rounded-xl border border-emerald-500/40 bg-emerald-950/40 text-xs text-emerald-200">
                      {authNotice}
                    </div>
                  )}

                  {/* LOGIN PANEL */}
                  {stage === 'login' && (
                    <form onSubmit={handleLoginSubmit} className="space-y-4">
                      <div>
                        <p className="text-[11px] font-mono tracking-widest text-rose-400 uppercase">
                          Acceso Operativo
                        </p>
                        <h2 className="font-display text-xl font-bold text-white mt-0.5">
                          INICIAR SESIÓN
                        </h2>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1.5">
                          Usuario (Enzo · USR-...), correo o teléfono
                        </label>
                        <input
                          type="text"
                          value={identifier}
                          onChange={(e) => {
                            setIdentifier(e.target.value);
                            setKeepSignedInTouched(false);
                          }}
                          placeholder="Enzo · USR-1020 · dt@club.com · +54 9 11..."
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E14] border border-white/[0.1] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-300 mb-1.5">
                            Contraseña
                          </label>
                          <div className="relative">
                            <input
                              ref={passwordInputRef}
                              type={showPassword ? 'text' : 'password'}
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              placeholder="••••••••"
                              className="w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-[#0B0E14] border border-white/[0.1] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword((v) => !v)}
                              aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-400 cursor-pointer p-1"
                            >
                              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-300 mb-1.5">
                            Perfil de Acceso (Todos los Roles por Categoría)
                          </label>
                          <select
                            value={selectedLoginAx02Code ? `ax02::${selectedLoginAx02Code}` : `base::${selectedRole}`}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val.startsWith('ax02::')) {
                                const code = val.slice('ax02::'.length);
                                const prof =
                                  platformRoleProfiles.find((r) => r.code === code) ||
                                  getAx02RoleProfile(code);
                                if (prof) {
                                  setSelectedRole(prof.baseRole);
                                  setSelectedLoginAx02Code(prof.code);
                                }
                              } else if (val.startsWith('base::')) {
                                setSelectedRole(val.slice('base::'.length) as SportProRole);
                                setSelectedLoginAx02Code('');
                              }
                            }}
                            className="w-full px-3 py-2.5 rounded-xl bg-[#0B0E14] border border-white/[0.1] text-sm text-white focus:outline-none focus:border-rose-500"
                          >
                            {ROLE_GROUPS.map((group) => (
                              <optgroup key={group.group} label={`Base · ${group.group}`}>
                                {group.roles.map((r) => (
                                  <option key={`base-${r}`} value={`base::${r}`}>
                                    {r}
                                  </option>
                                ))}
                              </optgroup>
                            ))}
                            {groupedAx02Roles.map((cat) => (
                              <optgroup key={cat.id} label={cat.name}>
                                {cat.roles.map((r) => (
                                  <option key={r.code} value={`ax02::${r.code}`}>
                                    {r.title} ({r.baseRole})
                                  </option>
                                ))}
                              </optgroup>
                            ))}
                          </select>
                        </div>
                      </div>

                      <label
                        htmlFor="login-keep-signed-in"
                        className="flex items-start gap-3 p-3 rounded-xl bg-[#0B0E14] border border-white/[0.08] hover:border-rose-500/35 transition-colors cursor-pointer select-none min-h-[44px]"
                      >
                        <input
                          id="login-keep-signed-in"
                          type="checkbox"
                          checked={keepSignedIn}
                          onChange={(e) => {
                            setKeepSignedIn(e.target.checked);
                            setKeepSignedInTouched(true);
                          }}
                          className="mt-0.5 w-4 h-4 rounded border-white/25 bg-[#0B0E14] accent-rose-500 focus:ring-rose-500/40 cursor-pointer shrink-0"
                        />
                        <span className="flex-1 min-w-0">
                          <span className="block text-xs font-semibold text-white">
                            Mantener sesión abierta
                          </span>
                          <span className="block text-[11px] text-slate-400 leading-snug mt-0.5">
                            {keepSignedIn
                              ? 'Tu sesión permanecerá abierta para este usuario al recargar o volver a abrir el navegador.'
                              : 'La sesión se mantendrá solo mientras esté abierto este navegador.'}
                          </span>
                        </span>
                      </label>

                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-rose-500 to-rose-600 hover:from-rose-400 hover:to-rose-500 text-white font-display font-bold text-sm tracking-wide flex items-center justify-center gap-2 shadow-lg shadow-rose-500/25 transition-all cursor-pointer disabled:opacity-50"
                      >
                        <span>INGRESAR AL UNIVERSO</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>

                      <div className="relative py-1 flex items-center">
                        <div className="flex-grow border-t border-white/[0.08]" />
                        <span className="px-3 text-[11px] text-slate-400">o acceso con Google</span>
                        <div className="flex-grow border-t border-white/[0.08]" />
                      </div>

                      <button
                        type="button"
                        onClick={handleGoogleSignIn}
                        disabled={submitting}
                        className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-medium text-sm flex items-center justify-center gap-3 transition-colors cursor-pointer"
                      >
                        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                          <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                        </svg>
                        <span>Continuar con Google (Firebase + Drive)</span>
                      </button>
                    </form>
                  )}

                  {/* UNIFIED REGISTER & LINK INSTITUTION GUIDED FORM */}
                  {(stage === 'register' || stage === 'link_institution') && (
                    <form onSubmit={handleRegisterSubmit} className="space-y-3.5 max-h-[68vh] overflow-y-auto pr-1">
                      <div>
                        <p className="text-[11px] font-mono tracking-widest text-rose-400 uppercase">
                          Núcleo Unificado · Alta Completa & Vinculación Multi-Sede
                        </p>
                        <h2 className="font-display text-xl font-bold text-white mt-0.5">
                          CREAR CUENTA Y VINCULARME A UNA INSTITUCIÓN
                        </h2>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Vinculate por código de institución o creá una organización nueva entre los 100 tipos de institución disponibles.
                        </p>
                      </div>

                      {/* 1. Master Primary Profile Dropdown First (Determines Owner vs Mandatory Code) */}
                      <div className="space-y-2">
                        <label
                          htmlFor="reg-primary-profile-select"
                          className="block text-[11px] text-slate-300 font-medium"
                        >
                          1. Selecciona tu perfil / actividad principal *
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          <div className="relative">
                            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type="text"
                              value={regRoleSearch}
                              onChange={(e) => setRegRoleSearch(e.target.value)}
                              placeholder="Buscar rol (ej: Kine, Caja, Chef, Tutor, Invitado)..."
                              className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-[#0B0E14] border border-white/[0.1] text-[11px] text-white focus:outline-none focus:border-rose-500"
                            />
                          </div>
                          <select
                            value={regRoleCategoryFilter}
                            onChange={(e) => setRegRoleCategoryFilter(e.target.value)}
                            aria-label="Filtrar categoría de rol"
                            className="px-2.5 py-1.5 rounded-lg bg-[#0B0E14] border border-white/[0.1] text-[11px] text-slate-200 focus:outline-none focus:border-rose-500"
                          >
                            <option value="all">Todas las áreas (14 Base + 100 Especialidades)</option>
                            <option value="base">Perfiles Base de Plataforma (14)</option>
                            {ATHLONIX_ROLE_CATEGORIES.map((cat) => (
                              <option key={cat.id} value={cat.id}>
                                {cat.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <select
                          id="reg-primary-profile-select"
                          value={
                            activeRoleRequirements.code
                              ? `ax02::${activeRoleRequirements.code}`
                              : `base::${regRole}`
                          }
                          onChange={(e) => handleRegPrimaryProfileSelect(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-xl bg-[#0B0E14] border border-rose-500/40 text-xs text-white focus:outline-none focus:border-rose-500"
                        >
                          {registrableBaseRoleGroups.map((group) => (
                            <optgroup key={group.group} label={`Perfiles Base · ${group.group}`}>
                              {group.roles.map((r) => (
                                <option key={`reg-base-${r}`} value={`base::${r}`}>
                                  {r}
                                </option>
                              ))}
                            </optgroup>
                          ))}
                          {groupedAx02Roles.map((cat) => (
                            <optgroup key={cat.id} label={cat.name}>
                              {cat.roles.map((r) => {
                                const isNativeSector = r.compatibleSectors.includes(effectiveOrgProfile.sectorId);
                                return (
                                  <option key={`reg-${r.code}`} value={`ax02::${r.code}`}>
                                    {r.title} ({r.baseRole}){isNativeSector ? ' ★' : ''}
                                  </option>
                                );
                              })}
                            </optgroup>
                          ))}
                        </select>
                        <div className="p-2.5 rounded-xl bg-[#0B0E14]/95 border border-white/[0.08] space-y-2 text-[11px]">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-slate-300">
                              <span className="font-mono text-rose-400 font-semibold">
                                {activeRoleRequirements.displayLabel || activeRoleRequirements.baseRole}
                              </span>
                              {' · '}
                              {activeRoleRequirements.description}
                            </span>
                            <span
                              className={`font-mono text-[10px] font-semibold ${
                                isOwnerRole
                                  ? 'text-amber-300'
                                  : activeRoleRequirements.clinicalAccessTier === 'clinical_restricted'
                                  ? 'text-emerald-400'
                                  : activeRoleRequirements.clinicalAccessTier === 'derived_readonly'
                                  ? 'text-sky-400'
                                  : 'text-slate-400'
                              }`}
                            >
                              {isOwnerRole
                                ? 'Dueño / Propietario habilitado para crear institución'
                                : roleCapabilityPreview.profile.canApproveOnboarding
                                ? 'Staff con facultad de alta + código obligatorio'
                                : 'Código de institución obligatorio'}
                            </span>
                          </div>
                          <div className="pt-1.5 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-[10px]">
                            <span className="text-slate-300">
                              <span className="font-semibold text-white">
                                {roleCapabilityPreview.totalModules} módulos habilitados:
                              </span>{' '}
                              <span className="text-slate-300">
                                {roleCapabilityPreview.quickTitles.slice(0, 5).join(' · ')}
                              </span>
                            </span>
                            <span className="font-mono text-emerald-300">
                              {activeRoleRequirements.clinicalAccessTier === 'clinical_restricted'
                                ? 'Clínico autorizado'
                                : activeRoleRequirements.clinicalAccessTier === 'derived_readonly'
                                ? 'Clínico solo lectura derivada'
                                : 'No clínico · Operación segmentada'}
                            </span>
                          </div>
                          {roleCapabilityPreview.profile.restrictedSummary.length > 0 && (
                            <p className="text-[10px] text-amber-300/85">
                              Alcance delimitado: {roleCapabilityPreview.profile.restrictedSummary[0]}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* 2. Institution Code Linking (Mandatory for Non-Owners) + Discipline & Professor */}
                      <div className="p-3 rounded-xl bg-[#0B0E14] border border-white/[0.1] space-y-2.5">
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setInstMode('join')}
                            className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                              instMode === 'join'
                                ? 'bg-rose-500/20 border-rose-500 text-white'
                                : 'bg-[#121722] border-white/[0.08] text-slate-400 hover:text-white'
                            }`}
                          >
                            Vincularme por Código *
                          </button>
                          <button
                            type="button"
                            disabled={!isOwnerRole}
                            onClick={() => {
                              if (isOwnerRole) setInstMode('create');
                            }}
                            title={
                              isOwnerRole
                                ? 'Crear una nueva institución en la plataforma'
                                : 'Solo un Dueño o Propietario de Institución puede crear una nueva institución'
                            }
                            className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold border inline-flex items-center justify-center gap-1.5 transition-colors ${
                              !isOwnerRole
                                ? 'bg-[#121722]/50 border-white/[0.05] text-slate-500 cursor-not-allowed opacity-65'
                                : instMode === 'create'
                                ? 'bg-rose-500/20 border-rose-500 text-white cursor-pointer'
                                : 'bg-[#121722] border-white/[0.08] text-slate-400 hover:text-white cursor-pointer'
                            }`}
                          >
                            {!isOwnerRole && <Lock className="w-3 h-3 shrink-0" />}
                            <span>Crear Nueva Institución</span>
                          </button>
                        </div>

                        {!isOwnerRole && (
                          <p className="text-[10px] text-amber-300/90 flex items-center gap-1.5">
                            <Lock className="w-3 h-3 shrink-0" />
                            <span>
                              Para el perfil <strong>{activeRoleRequirements.displayLabel}</strong> es obligatorio ingresar el código de institución
                              {requiresAssignedProfessor
                                ? ', elegir disciplina y profesor a cargo.'
                                : ' y elegir área o disciplina principal.'}
                            </span>
                          </p>
                        )}

                        {instMode === 'join' ? (
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between text-[11px]">
                              <label className="text-slate-300 font-medium">
                                2. Código de Institución obligatorio *
                              </label>
                              {lookupLoading && (
                                <span className="font-mono text-sky-400 text-[10px]">Verificando código...</span>
                              )}
                            </div>
                            <input
                              type="text"
                              required
                              value={joinCode}
                              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                              placeholder="Ej: CAV-2026 (pedí el código a tu institución)"
                              className="w-full px-3 py-2 rounded-lg bg-[#121722] border border-rose-500/35 text-xs font-mono text-white focus:outline-none focus:border-rose-500"
                            />
                            {institutions.length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
                                {institutions.map((i) => (
                                  <button
                                    key={i.id}
                                    type="button"
                                    onClick={() => setJoinCode(i.code)}
                                    className={`px-2 py-1 rounded-lg border text-[10px] cursor-pointer transition-colors ${
                                      joinCode.toUpperCase() === i.code.toUpperCase()
                                        ? 'bg-rose-500/15 border-rose-500 text-white'
                                        : 'bg-[#121722] border-white/[0.08] hover:border-rose-500/50 text-slate-300'
                                    }`}
                                  >
                                    {i.name} · <span className="font-mono text-rose-400">{i.code}</span>
                                  </button>
                                ))}
                              </div>
                            )}

                            {lookupError && joinCode.trim().length >= 2 && (
                              <div className="p-2.5 rounded-lg bg-rose-950/40 border border-rose-500/40 text-[11px] text-rose-200">
                                {lookupError}
                              </div>
                            )}

                            {matchedJoinInstitution && !lookupError && (
                              <div className="p-2.5 rounded-lg bg-emerald-950/25 border border-emerald-500/35 space-y-2.5">
                                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                  <span className="font-semibold text-emerald-300 flex items-center gap-1.5">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>
                                      {matchedJoinInstitution.name} ({matchedJoinInstitution.code})
                                    </span>
                                  </span>
                                  <span className="font-mono text-[10px] text-sky-300">
                                    {remoteMatchedInst?.professorCount ?? 0} prof. · {remoteMatchedInst?.memberCount ?? 0} usuarios
                                  </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  <div>
                                    <label className="block text-[10px] text-slate-300 font-medium mb-1">
                                      Disciplina / Área a la que pertenecés *
                                    </label>
                                    <select
                                      value={regDiscipline || availableDisciplines[0] || ''}
                                      onChange={(e) => setRegDiscipline(e.target.value)}
                                      className="w-full px-2.5 py-2 rounded-lg bg-[#121722] border border-white/[0.12] text-xs text-white"
                                    >
                                      {availableDisciplines.map((d) => (
                                        <option key={d} value={d}>
                                          {d}
                                        </option>
                                      ))}
                                    </select>
                                  </div>

                                  <div>
                                    <label className="block text-[10px] text-slate-300 font-medium mb-1">
                                      {isProfessorSelf
                                        ? 'Coordinador / DT superior (opcional)'
                                        : !requiresAssignedProfessor
                                        ? 'Referente / Profesor vinculado (opcional)'
                                        : availableProfessors.length > 0
                                        ? 'Profesor / Entrenador a cargo *'
                                        : 'Profesor / Entrenador a cargo'}
                                    </label>
                                    {!requiresAssignedProfessor && !isProfessorSelf && sortedProfessors.length === 0 ? (
                                      <div className="px-2.5 py-2 rounded-lg bg-[#121722] border border-white/[0.08] text-[10px] text-slate-300">
                                        Este perfil opera de forma autónoma sin profesor/entrenador asignado obligatorio.
                                      </div>
                                    ) : sortedProfessors.length > 0 ? (
                                      <select
                                        value={regAssignedProfessorId}
                                        onChange={(e) => setRegAssignedProfessorId(e.target.value)}
                                        required={requiresAssignedProfessor}
                                        className="w-full px-2.5 py-2 rounded-lg bg-[#121722] border border-white/[0.12] text-xs text-white"
                                      >
                                        <option value="">
                                          {isProfessorSelf
                                            ? 'Sin profesor superior (soy Profesor/DT)'
                                            : !requiresAssignedProfessor
                                            ? 'Sin profesor asignado (perfil autónomo / externo)'
                                            : 'Seleccionar profesor a cargo...'}
                                        </option>
                                        {sortedProfessors.map((prof) => {
                                          const matchesDisc = prof.disciplines.some(
                                            (d) => d.toLowerCase() === (regDiscipline || '').toLowerCase()
                                          );
                                          return (
                                            <option key={prof.id} value={prof.id}>
                                              {prof.fullName} · {prof.roleLabel || prof.role}
                                              {prof.disciplines.length > 0
                                                ? ` (${prof.disciplines.join(', ')})`
                                                : ''}
                                              {matchesDisc ? ' ★' : ''}
                                            </option>
                                          );
                                        })}
                                      </select>
                                    ) : (
                                      <div className="px-2.5 py-2 rounded-lg bg-[#121722] border border-white/[0.08] text-[10px] text-slate-400">
                                        {isProfessorSelf
                                          ? 'Al aprobarse tu cuenta quedarás disponible como profesor en esta institución.'
                                          : 'Aún no hay profesores aprobados en esta institución; podés continuar y administración te asignará uno.'}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <input
                                type="text"
                                value={newInstName}
                                onChange={(e) => setNewInstName(e.target.value)}
                                placeholder="Nombre de la Organización / Sede"
                                className="px-3 py-2 rounded-lg bg-[#121722] border border-white/[0.09] text-xs text-white"
                              />
                              <div className="flex gap-1">
                                <input
                                  type="text"
                                  value={newInstCode}
                                  onChange={(e) => setNewInstCode(e.target.value.toUpperCase())}
                                  placeholder="Código único"
                                  className="flex-1 px-2.5 py-2 rounded-lg bg-[#121722] border border-white/[0.09] text-xs font-mono text-white"
                                />
                                <button
                                  type="button"
                                  onClick={() => setNewInstCode(`AX-${Math.floor(1000 + Math.random() * 8999)}`)}
                                  className="px-2 rounded-lg bg-rose-500/20 text-[10px] text-rose-300 cursor-pointer"
                                >
                                  Auto
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[10px] text-slate-400 mb-1">Sector (10 sectores ATHLONIX)</label>
                                <select
                                  value={selectedSectorId}
                                  onChange={(e) => {
                                    const nextSec = e.target.value as AthlonixSectorId;
                                    setSelectedSectorId(nextSec);
                                    setRubroSearch('');
                                    const firstInSec = activeProfilesList.find((p) => p.sectorId === nextSec);
                                    if (firstInSec) {
                                      setSelectedOrgProfileId(firstInSec.id);
                                      setNewInstPlan(firstInSec.planSuggested);
                                    }
                                  }}
                                  className="w-full px-2.5 py-2 rounded-lg bg-[#121722] border border-white/[0.09] text-xs text-white"
                                >
                                  {ATHLONIX_SECTORS.map((sec) => (
                                    <option key={sec.id} value={sec.id}>
                                      {sec.name}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <label className="block text-[10px] text-slate-400 mb-1">Buscar tipo de institución</label>
                                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#121722] border border-white/[0.09]">
                                  <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                  <input
                                    type="text"
                                    value={rubroSearch}
                                    onChange={(e) => setRubroSearch(e.target.value)}
                                    placeholder="Ej: Kinesiología, Colonia, Infantil..."
                                    className="w-full bg-transparent text-xs text-white focus:outline-none"
                                  />
                                </div>
                              </div>
                            </div>

                            <select
                              value={selectedOrgProfileId}
                              onChange={(e) => {
                                const nextId = e.target.value;
                                setSelectedOrgProfileId(nextId);
                                const chosen = platformOrgProfiles.find((p) => p.id === nextId);
                                if (chosen) {
                                  setSelectedSectorId(chosen.sectorId);
                                  setNewInstPlan(chosen.planSuggested);
                                }
                              }}
                              className="w-full px-3 py-2 rounded-lg bg-[#121722] border border-white/[0.09] text-xs text-white"
                            >
                              {filteredOrgProfiles.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.title}
                                </option>
                              ))}
                            </select>

                            <div className="p-2 rounded-lg bg-[#121722]/90 border border-white/[0.06] text-[10px] text-slate-300 space-y-1">
                              <p className="font-semibold text-rose-300">
                                {effectiveOrgProfile.title}
                              </p>
                              <p className="text-slate-400">{effectiveOrgProfile.description}</p>
                              <p className="font-mono text-[10px] text-sky-400">
                                {effectiveOrgProfile.branchTerm} · Miembro: {effectiveOrgProfile.memberLabel} · Seguridad clínica: {effectiveOrgProfile.clinicalScope}
                              </p>
                            </div>

                            <div className="grid grid-cols-3 gap-2">
                              <select
                                value={newInstPlan}
                                onChange={(e) => setNewInstPlan(e.target.value as Institution['plan'])}
                                className="px-2 py-2 rounded-lg bg-[#121722] border border-white/[0.09] text-xs text-white"
                              >
                                <option value="Pro Club">Pro Club</option>
                                <option value="Universe Enterprise">Universe Enterprise</option>
                                <option value="Smart Gym">Smart Gym</option>
                                <option value="Academia Elite">Academia Elite</option>
                              </select>
                              <input
                                type="color"
                                value={newInstColor}
                                onChange={(e) => setNewInstColor(e.target.value)}
                                title="Color primario de sede"
                                className="w-full h-9 rounded-lg bg-[#121722] border border-white/[0.09] p-1 cursor-pointer"
                              />
                              <input
                                type="text"
                                value={paymentReceipt}
                                onChange={(e) => setPaymentReceipt(e.target.value)}
                                placeholder="N° Comprobante"
                                className="px-2 py-2 rounded-lg bg-[#121722] border border-white/[0.09] text-xs font-mono text-white"
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* 3. Personal & Credentials */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          required
                          value={regName}
                          onChange={(e) => setRegName(e.target.value)}
                          placeholder="Nombre y Apellido *"
                          className="px-3 py-2 rounded-xl bg-[#0B0E14] border border-white/[0.1] text-xs text-white focus:outline-none focus:border-rose-500"
                        />
                        <input
                          type="text"
                          required
                          minLength={3}
                          maxLength={30}
                          pattern="[a-zA-Z0-9_.-]{3,30}"
                          value={regUsername}
                          onChange={(e) => setRegUsername(e.target.value.replace(/[^a-zA-Z0-9_.-]/g, '').toLowerCase())}
                          placeholder="Nombre de usuario para iniciar sesión *"
                          autoComplete="username"
                          className="px-3 py-2 rounded-xl bg-[#0B0E14] border border-white/[0.1] text-xs text-white focus:outline-none focus:border-rose-500"
                        />
                        <input
                          type="text"
                          required
                          value={regDni}
                          onChange={(e) => setRegDni(e.target.value)}
                          placeholder="DNI / Documento *"
                          className="px-3 py-2 rounded-xl bg-[#0B0E14] border border-white/[0.1] text-xs font-mono text-white focus:outline-none focus:border-rose-500"
                        />
                        <input
                          type="email"
                          required
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          placeholder="Correo de contacto *"
                          className="px-3 py-2 rounded-xl bg-[#0B0E14] border border-white/[0.1] text-xs text-white focus:outline-none focus:border-rose-500"
                        />
                        <input
                          type="tel"
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value)}
                          placeholder="Teléfono (+54 9...)"
                          className="px-3 py-2 rounded-xl bg-[#0B0E14] border border-white/[0.1] text-xs text-white focus:outline-none focus:border-rose-500"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div className="relative">
                          <input
                            type={showRegPassword ? 'text' : 'password'}
                            required
                            minLength={6}
                            value={regPassword}
                            onChange={(e) => setRegPassword(e.target.value)}
                            placeholder="Contraseña obligatoria (mín. 6 caracteres) *"
                            className="w-full pl-3 pr-9 py-2 rounded-xl bg-[#0B0E14] border border-white/[0.1] text-xs text-white focus:outline-none focus:border-rose-500"
                          />
                          <button
                            type="button"
                            onClick={() => setShowRegPassword((v) => !v)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-400 cursor-pointer"
                          >
                            {showRegPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                        <input
                          type="text"
                          value={regRoleLabel}
                          onChange={(e) => setRegRoleLabel(e.target.value)}
                          placeholder="Etiqueta / función interna (opcional)"
                          className="px-3 py-2 rounded-xl bg-[#0B0E14] border border-white/[0.1] text-xs text-white focus:outline-none focus:border-rose-500"
                        />
                      </div>

                      <div className={`grid grid-cols-1 ${instMode === 'create' ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-2`}>
                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1">Fecha de Nacimiento</label>
                          <input
                            type="date"
                            value={regBirthDateISO}
                            onChange={(e) => setRegBirthDateISO(e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-xl bg-[#0B0E14] border border-white/[0.1] text-xs font-mono text-white"
                          />
                        </div>
                        {instMode === 'create' && (
                          <div>
                            <label className="block text-[10px] text-slate-400 mb-1">
                              {effectiveOrgProfile.disciplineLabel}
                            </label>
                            <select
                              value={regDiscipline || availableDisciplines[0] || ''}
                              onChange={(e) => setRegDiscipline(e.target.value)}
                              className="w-full px-2.5 py-1.5 rounded-xl bg-[#0B0E14] border border-white/[0.1] text-xs text-white"
                            >
                              {availableDisciplines.map((d) => (
                                <option key={d} value={d}>
                                  {d}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1">
                            {effectiveOrgProfile.branchTerm}
                          </label>
                          {matchedInstitutionBranches.length > 0 ? (
                            <select
                              value={regBranchName}
                              onChange={(e) => setRegBranchName(e.target.value)}
                              className="w-full px-2.5 py-1.5 rounded-xl bg-[#0B0E14] border border-white/[0.1] text-xs text-white"
                            >
                              {matchedInstitutionBranches.map((b) => (
                                <option key={b.id} value={b.name}>
                                  {b.name} ({b.code})
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type="text"
                              value={regBranchName}
                              onChange={(e) => setRegBranchName(e.target.value)}
                              placeholder={`${effectiveOrgProfile.branchTerm} Principal`}
                              className="w-full px-2.5 py-1.5 rounded-xl bg-[#0B0E14] border border-white/[0.1] text-xs text-white"
                            />
                          )}
                        </div>
                      </div>

                      {/* 4. Dynamic Adaptive Fields for Active Profile (AX-01-001..100) */}
                      {customAdaptiveFields.length > 0 && (
                        <div className="p-3 rounded-xl bg-[#0B0E14] border border-rose-500/25 space-y-2">
                          <p className="text-[11px] font-semibold text-rose-300">
                            Datos específicos para {effectiveOrgProfile.title}
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {customAdaptiveFields.map((field) => (
                              <div key={field.key}>
                                <label className="block text-[10px] text-slate-400 mb-1">
                                  {field.label} {field.required ? '*' : ''}
                                </label>
                                {field.type === 'select' && field.options?.length ? (
                                  <select
                                    value={String(regExtraFields[field.key] ?? field.options[0])}
                                    onChange={(e) =>
                                      setRegExtraFields((prev) => ({ ...prev, [field.key]: e.target.value }))
                                    }
                                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#121722] border border-white/[0.1] text-xs text-white"
                                  >
                                    {field.options.map((opt) => (
                                      <option key={opt} value={opt}>
                                        {opt}
                                      </option>
                                    ))}
                                  </select>
                                ) : (
                                  <input
                                    type="text"
                                    required={Boolean(field.required)}
                                    value={String(regExtraFields[field.key] ?? '')}
                                    onChange={(e) =>
                                      setRegExtraFields((prev) => ({ ...prev, [field.key]: e.target.value }))
                                    }
                                    placeholder={field.placeholder || field.label}
                                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#121722] border border-white/[0.1] text-xs text-white"
                                  />
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {activeRoleRequirements.requiresLicense && (
                        <div className="p-2.5 rounded-xl bg-emerald-950/30 border border-emerald-500/35 space-y-1.5">
                          <label className="block text-[11px] font-medium text-emerald-200">
                            Matrícula profesional habilitante (requerida para {activeRoleRequirements.displayLabel}) *
                          </label>
                          <input
                            type="text"
                            required
                            value={regLicense}
                            onChange={(e) => setRegLicense(e.target.value)}
                            placeholder="Ej. MN 44812 / MP 9031"
                            className="w-full px-3 py-1.5 rounded-lg bg-[#0B0E14] border border-emerald-500/30 text-xs font-mono text-white"
                          />
                        </div>
                      )}

                      {activeRoleRequirements.requiresExpiration && (
                        <div className="p-2.5 rounded-xl bg-sky-950/30 border border-sky-500/35 space-y-1.5">
                          <label className="block text-[11px] font-medium text-sky-200">
                            Fecha de expiración de pase temporal ({activeRoleRequirements.displayLabel || 'Invitado'}) *
                          </label>
                          <input
                            type="date"
                            required
                            value={regExpiresAtISO}
                            onChange={(e) => setRegExpiresAtISO(e.target.value)}
                            className="w-full px-3 py-1.5 rounded-lg bg-[#0B0E14] border border-sky-500/30 text-xs font-mono text-white"
                          />
                        </div>
                      )}

                      {/* 5. Minor Protection & Guardian Consent */}
                      {regIsMinor && (
                        <div className="p-3 rounded-xl bg-amber-950/35 border border-amber-500/40 space-y-2">
                          <p className="text-[11px] font-semibold text-amber-300">
                            Control Obligatorio de Menor ({computedAge} años) / Perfil Educativo-Formativo
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <input
                              type="text"
                              required
                              value={regGuardianName}
                              onChange={(e) => setRegGuardianName(e.target.value)}
                              placeholder="Nombre Responsable Legal *"
                              className="px-2.5 py-1.5 rounded-lg bg-[#0B0E14] border border-amber-500/30 text-xs text-white"
                            />
                            <input
                              type="text"
                              required
                              value={regGuardianDni}
                              onChange={(e) => setRegGuardianDni(e.target.value)}
                              placeholder="DNI Responsable *"
                              className="px-2.5 py-1.5 rounded-lg bg-[#0B0E14] border border-amber-500/30 text-xs font-mono text-white"
                            />
                            <input
                              type="tel"
                              required
                              value={regGuardianPhone}
                              onChange={(e) => setRegGuardianPhone(e.target.value)}
                              placeholder="Tel. Responsable *"
                              className="px-2.5 py-1.5 rounded-lg bg-[#0B0E14] border border-amber-500/30 text-xs font-mono text-white"
                            />
                          </div>
                          <label className="flex items-start gap-2 text-[11px] text-amber-100 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={regMinorConsent}
                              onChange={(e) => setRegMinorConsent(e.target.checked)}
                              className="mt-0.5 accent-amber-400"
                            />
                            <span>
                              Como padre, madre o tutor legal declaro consentimiento digital para el alta, resguardo estricto de datos y contacto de emergencia.
                            </span>
                          </label>
                        </div>
                      )}

                      {/* 6. Optional Allergy Declaration with Source & Disclaimer */}
                      <div className="p-3 rounded-xl bg-[#0B0E14] border border-white/[0.08] space-y-2">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={regAllergies}
                            onChange={(e) => setRegAllergies(e.target.value)}
                            placeholder="Alergias o pautas alimentarias declaradas (opcional)"
                            className="px-2.5 py-1.5 rounded-lg bg-[#121722] border border-white/[0.08] text-xs text-white"
                          />
                          <input
                            type="text"
                            value={regAllergySource}
                            onChange={(e) => setRegAllergySource(e.target.value)}
                            placeholder="Fuente (ej: Titular / Tutor / Ficha)"
                            className="px-2.5 py-1.5 rounded-lg bg-[#121722] border border-white/[0.08] text-xs text-white"
                          />
                        </div>
                        <p className="text-[10px] text-slate-400">
                          {getDietaryAllergySafetyNotice().nonDiagnosticNotice} {getDietaryAllergySafetyNotice().professionalValidationLabel}
                        </p>
                      </div>

                      {effectiveOrgProfile.clinicalScope === 'clinical_restricted' && (
                        <label className="flex items-start gap-2 p-2.5 rounded-xl bg-emerald-950/30 border border-emerald-500/35 text-[11px] text-emerald-100 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={regClinicalAck}
                            onChange={(e) => setRegClinicalAck(e.target.checked)}
                            className="mt-0.5 accent-emerald-400"
                          />
                          <span>{CLINICAL_NON_DIAGNOSTIC_DISCLAIMER}</span>
                        </label>
                      )}

                      {/* 7. Membership Plan Selection + Payment Receipt Upload (Required for Approval) */}
                      <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-rose-500/35 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-xs font-display font-bold text-white flex items-center gap-1.5">
                              <CreditCard className="w-4 h-4 text-rose-400" />
                              <span>Elegí tu Membresía *</span>
                            </p>
                            <p className="text-[10px] text-slate-400 mt-0.5">
                              El plazo elegido empezará a correr automáticamente cuando un administrador apruebe tu alta.
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          {membershipPlans.map((plan) => {
                            const selected = selectedMembershipPlanId === plan.id;
                            return (
                              <button
                                key={plan.id}
                                type="button"
                                onClick={() => setSelectedMembershipPlanId(plan.id)}
                                className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                                  selected
                                    ? 'bg-rose-500/18 border-rose-500 text-white shadow-sm shadow-rose-500/20'
                                    : 'bg-[#121722] border-white/[0.08] text-slate-300 hover:border-rose-500/50'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span className="text-[11px] font-bold truncate">{plan.name}</span>
                                  {plan.badge && (
                                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 shrink-0">
                                      {plan.badge}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-baseline justify-between gap-1 mt-1">
                                  <span className="font-mono text-xs font-bold text-emerald-400">
                                    {plan.durationLabel}
                                  </span>
                                  <span className="font-mono text-[10px] text-slate-300">
                                    {plan.priceLabel}
                                  </span>
                                </div>
                                <p className="text-[10px] text-slate-400 mt-1 line-clamp-2">
                                  {plan.description}
                                </p>
                              </button>
                            );
                          })}
                        </div>

                        <div className="pt-2 border-t border-white/[0.08] space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                              <Upload className="w-3.5 h-3.5 text-sky-400" />
                              <span>Subir Comprobante de Pago (Imagen, PDF o Word) *</span>
                            </span>
                            <span className="text-[10px] font-mono text-slate-400">
                              JPG, PNG, WEBP, PDF, DOC, DOCX · máx. 15 MB
                            </span>
                          </div>

                          <input
                            ref={receiptInputRef}
                            type="file"
                            accept="image/*,.pdf,.doc,.docx,.odt,.rtf,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                            onChange={handleReceiptFileChange}
                            className="hidden"
                            id="reg-receipt-file-input"
                          />

                          {!uploadedReceipt ? (
                            <label
                              htmlFor="reg-receipt-file-input"
                              className={`flex items-center justify-center gap-2.5 w-full py-3 px-4 rounded-xl border border-dashed text-xs font-medium cursor-pointer transition-colors ${
                                uploadingReceipt
                                  ? 'border-sky-500/50 bg-sky-950/25 text-sky-300'
                                  : 'border-white/[0.2] bg-[#121722] hover:border-rose-500/70 text-slate-300 hover:text-white'
                              }`}
                            >
                              <Upload className="w-4 h-4 text-rose-400 shrink-0" />
                              <span>
                                {uploadingReceipt
                                  ? 'Subiendo comprobante al servidor...'
                                  : 'Seleccionar comprobante (Foto, PDF o Word .doc/.docx)'}
                              </span>
                            </label>
                          ) : (
                            <div className="p-2.5 rounded-xl bg-emerald-950/35 border border-emerald-500/40 flex items-center justify-between gap-3">
                              <div className="flex items-center gap-2.5 min-w-0">
                                {uploadedReceipt.kind === 'image' ? (
                                  <ImageIcon className="w-4 h-4 text-emerald-400 shrink-0" />
                                ) : (
                                  <FileText className="w-4 h-4 text-emerald-400 shrink-0" />
                                )}
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-white truncate">
                                    {uploadedReceipt.name}
                                  </p>
                                  <p className="text-[10px] font-mono text-emerald-300">
                                    {uploadedReceipt.kind.toUpperCase()} ·{' '}
                                    {(uploadedReceipt.sizeBytes / 1024).toFixed(1)} KB · Subido listo
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <label
                                  htmlFor="reg-receipt-file-input"
                                  className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] text-white cursor-pointer"
                                >
                                  Cambiar
                                </label>
                                <button
                                  type="button"
                                  onClick={() => setUploadedReceipt(null)}
                                  title="Quitar comprobante"
                                  className="p-1 rounded-lg text-slate-400 hover:text-rose-400 cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={submitting || uploadingReceipt}
                        className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-rose-500 to-rose-600 hover:from-rose-400 hover:to-rose-500 disabled:opacity-50 text-white font-display font-bold text-xs sm:text-sm tracking-wide flex items-center justify-center gap-2 shadow-lg shadow-rose-500/25 cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4" />
                        <span>
                          {submitting
                            ? 'ENVIANDO SOLICITUD Y COMPROBANTE...'
                            : 'ENVIAR REGISTRO Y COMPROBANTE PARA APROBACIÓN'}
                        </span>
                      </button>
                    </form>
                  )}

                  {/* PENDING ADMIN APPROVAL CONFIRMATION PANEL */}
                  {stage === 'pending_approval' && pendingRegResult && (
                    <div className="space-y-4 py-2">
                      <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/40 flex items-start gap-3">
                        <Clock className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
                        <div className="space-y-1">
                          <p className="text-[11px] font-mono uppercase tracking-wider text-amber-300">
                            Solicitud registrada · Estado: Pendiente de aprobación
                          </p>
                          <h2 className="font-display text-lg font-bold text-white">
                            Tu cuenta aguarda aprobación de un Administrador
                          </h2>
                          <p className="text-xs text-slate-300 leading-relaxed">
                            Recibimos tus datos y tu comprobante. Todavía no podés ingresar al sistema hasta que un administrador verifique el comprobante y apruebe tu alta. Apenas sea aprobada, empezará a correr automáticamente tu membresía y verás los días y horas restantes en la barra superior.
                          </p>
                        </div>
                      </div>

                      <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/[0.08] space-y-2 text-xs">
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-400">Titular</span>
                          <span className="font-semibold text-white">{pendingRegResult.fullName}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-400">Correo / ID Asignado</span>
                          <span className="font-mono text-slate-200">
                            {pendingRegResult.email} · {pendingRegResult.officialId}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-400">Membresía seleccionada</span>
                          <span className="font-semibold text-emerald-400">
                            {pendingRegResult.membershipPlanName} ({pendingRegResult.membershipDurationLabel})
                          </span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-400">Comprobante adjunto</span>
                          <span className="font-mono text-sky-300 truncate max-w-[240px]">
                            {pendingRegResult.receiptName}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setAuthError(null);
                          setAuthNotice(
                            'Cuando un administrador apruebe tu solicitud, iniciá sesión con tu correo/DNI y contraseña.'
                          );
                          setStage('login');
                        }}
                        className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-rose-500 to-rose-600 hover:from-rose-400 hover:to-rose-500 text-white font-display font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <span>VOLVER AL INICIO DE SESIÓN</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {/* RECOVERY PANEL */}
                  {stage === 'recovery' && (
                    <form onSubmit={handleRecoverySubmit} className="space-y-4">
                      <div>
                        <p className="text-[11px] font-mono tracking-widest text-rose-400 uppercase">
                          Restauración Segura
                        </p>
                        <h2 className="font-display text-xl font-bold text-white mt-0.5">
                          RECUPERAR ACCESO
                        </h2>
                        <p className="text-xs text-slate-400 mt-1">
                          Ingresá tu correo electrónico institucional para recibir un enlace encriptado de restablecimiento.
                        </p>
                      </div>
                      <input
                        type="email"
                        required
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder="correo@institucion.com"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E14] border border-white/[0.1] text-sm text-white focus:outline-none focus:border-rose-500"
                      />
                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-rose-500 to-rose-600 hover:from-rose-400 hover:to-rose-500 text-white font-display font-bold text-sm cursor-pointer shadow-lg shadow-rose-500/25"
                      >
                        ENVIAR ENLACE DE RECUPERACIÓN
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Security Plate & Discreet Pre-Login Utilities */}
      <footer className="relative z-20 pb-5 px-4 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-5">
        <button
          type="button"
          onClick={() => setDniModalOpen(true)}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-white/[0.1] bg-[#121722]/85 hover:border-rose-500/50 text-[11px] text-slate-300 hover:text-white transition-colors cursor-pointer"
        >
          <CreditCard className="w-3.5 h-3.5 text-rose-400" />
          <span>Consultar Mensualidad por DNI</span>
        </button>

        <div className="inline-flex items-center gap-2.5 px-5 py-2 rounded-xl border border-white/[0.1] bg-[#121722]/90 sp-glass">
          <div className="w-6 h-6 rounded-lg bg-rose-500/15 border border-rose-500/35 flex items-center justify-center text-rose-400">
            <Lock className="w-3.5 h-3.5" />
          </div>
          <div className="text-left">
            <p className="font-display text-[10px] font-bold tracking-wider text-white uppercase leading-none">
              PLATAFORMA SEGURA
            </p>
            <p className="text-[10px] text-slate-400 mt-0.5 leading-none">
              Tus datos, siempre protegidos
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setStage('link_institution');
          }}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-white/[0.1] bg-[#121722]/85 hover:border-rose-500/50 text-[11px] text-slate-300 hover:text-white transition-colors cursor-pointer"
        >
          <QrCode className="w-3.5 h-3.5 text-rose-400" />
          <span>Vincular por Código / QR</span>
        </button>
      </footer>

      {/* Pre-Login DNI Fee Lookup & Regularization Modal */}
      {dniModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#121722] border border-white/[0.1] p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-display font-bold text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-rose-400" />
                <span>Verificación de Mensualidad por DNI</span>
              </h4>
              <button
                type="button"
                onClick={() => setDniModalOpen(false)}
                className="text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                Cerrar
              </button>
            </div>

            <form onSubmit={handleDniLookup} className="flex gap-2">
              <input
                type="text"
                value={dniInput}
                onChange={(e) => setDniInput(e.target.value)}
                placeholder="Ingresá tu DNI (sin puntos)"
                className="flex-1 px-3 py-2 rounded-xl bg-[#0B0E14] border border-white/[0.1] text-sm font-mono text-white"
              />
              <button
                type="submit"
                disabled={feeLoading}
                className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-semibold cursor-pointer"
              >
                Consultar
              </button>
            </form>

            {feeError && <p className="text-xs text-rose-400">{feeError}</p>}

            {feeResult && (
              <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/[0.08] space-y-3 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-white">{feeResult.memberName}</p>
                    <p className="text-slate-400 font-mono">
                      {feeResult.officialId} · DNI {feeResult.dni}
                    </p>
                  </div>
                  <span
                    className={`font-semibold ${
                      feeResult.status === 'Vigente' || feeResult.status === 'Vitalicia'
                        ? 'text-emerald-400'
                        : feeResult.status === 'Pendiente'
                        ? 'text-rose-400'
                        : 'text-amber-400'
                    }`}
                  >
                    {feeResult.status}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/[0.08]">
                  <div>
                    <p className="text-slate-400">Sede</p>
                    <p className="text-slate-200">{feeResult.institutionName}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Saldo pendiente</p>
                    <p className="font-mono text-white tabular-nums">
                      ARS$ {feeResult.amountDueArs.toLocaleString('es-AR')}
                    </p>
                  </div>
                </div>
                {feeResult.lastPaymentRef && (
                  <p className="text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Regularizado: {feeResult.lastPaymentRef}</span>
                  </p>
                )}
                {feeResult.amountDueArs > 0 && (
                  <div className="pt-2 border-t border-white/[0.08] space-y-2">
                    <p className="font-medium text-slate-200">Regularizar pago pendiente</p>
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={payMethod}
                        onChange={(e) => setPayMethod(e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#121722] border border-white/[0.09] text-xs text-white"
                      >
                        <option>Transferencia Bancaria</option>
                        <option>Mercado Pago QR</option>
                        <option>Tarjeta Débito / Crédito</option>
                      </select>
                      <input
                        type="text"
                        value={payRef}
                        onChange={(e) => setPayRef(e.target.value)}
                        placeholder="N° Operación"
                        className="px-2.5 py-1.5 rounded-lg bg-[#121722] border border-white/[0.09] text-xs font-mono text-white"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleRegularizePayment}
                      disabled={feeLoading}
                      className="w-full py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-semibold text-xs cursor-pointer"
                    >
                      Informar Pago y Regularizar Cuota
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
