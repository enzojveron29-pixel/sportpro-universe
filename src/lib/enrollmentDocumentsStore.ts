import { setCloudLocalItem } from './cloudLocalWrite';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { Institution, SportProRole } from '../types/sportpro';
import { auth, db, getAuthBearerToken, handleFirestoreError, OperationType } from './firebase';
import { hasSupabaseFiles, uploadSharedMediaFile } from './cloudFiles';
import { AuthorizationDecision, EnrollmentRecord } from './enrollmentUtils';

export type TemplateLayoutProfile =
  | 'Club Deportivo'
  | 'Gimnasio'
  | 'Academia'
  | 'Institución Multideportiva';

export type TemplateAccentMode = 'institution' | 'monochrome' | 'custom';

export interface TemplateCustomFieldDef {
  id: string;
  section: 'personal' | 'sports' | 'family';
  label: string;
  type: 'text' | 'select' | 'checkbox';
  options?: string[];
}

export interface TemplateCustomAuthorizationDef {
  id: string;
  label: string;
  text: string;
}

export interface EnrollmentDocumentTemplate {
  id: string;
  institutionId: string;
  name: string;
  isDefault: boolean;
  layoutProfile: TemplateLayoutProfile;
  updatedAtISO: string;

  // Header & Identity
  documentTitle: string;
  documentSubtitle: string;
  showLogo: boolean;
  logoSizePx: number;
  customLogoUrl?: string;
  showCommercialName: boolean;
  showInstitutionType: boolean;
  showAddress: boolean;
  showPhone: boolean;
  showEmail: boolean;
  showTaxId: boolean;
  showExtraContact: boolean;
  extraHeaderNote: string;
  accentColorMode: TemplateAccentMode;
  customAccentColor: string;

  // Photo box
  showAthletePhoto: boolean;
  keepEmptyPhotoBox: boolean;

  // Sections visibility
  showEnrollmentType: boolean;
  showPersonalData: boolean;
  showFamilyData: boolean;
  showSportsData: boolean;
  showMedicalData: boolean;
  showAuthorizations: boolean;
  showSignatures: boolean;
  showAdminPayments: boolean;

  // Field-level visibility
  visiblePersonalFields: {
    category: boolean;
    nationality: boolean;
    birthDateAndAge: boolean;
    locality: boolean;
    dni: boolean;
    email: boolean;
    phone: boolean;
    address: boolean;
    gender: boolean;
  };
  visibleSportsFields: {
    discipline: boolean;
    teamAndGroup: boolean;
    coachName: boolean;
    shiftAndSchedule: boolean;
    activity: boolean;
    planContracted: boolean;
    startDate: boolean;
    sede: boolean;
    dorsalAndLocker: boolean;
    shirtSize: boolean;
    previousClub: boolean;
    additionalInfo: boolean;
  };
  visibleAdminFields: {
    entryDate: boolean;
    enrollmentStatus: boolean;
    paymentStatus: boolean;
    lastPaymentDate: boolean;
    amountPaid: boolean;
    nextDueDate: boolean;
    feeAmount: boolean;
    observations: boolean;
  };

  // Legal texts & versioning (exact institutional text configured by institution)
  legalDocVersion: string;
  privacyText: string;
  dataProcessingText: string;
  regulationText: string;
  participationText: string;
  photoVideoText: string;
  customAuthorizations: TemplateCustomAuthorizationDef[];

  // Custom extra fields
  customFields: TemplateCustomFieldDef[];

  // Signature block config
  includeAthleteSignature: boolean;
  includeTutorSignature: boolean;
  includeInstitutionSignature: boolean;
  showSignatureDniAndDate: boolean;
  footerLegalNote: string;
}

export interface EnrollmentEmittedDocument {
  documentId: string;
  enrollmentId: string;
  legajoCode: string;
  institutionId: string;
  documentKind: 'ficha_inscripcion' | 'ficha_blanco' | 'registro_administrativo';
  recipientMode: 'administrativa' | 'publica';
  templateId: string;
  templateName: string;
  title: string;
  versionNumber: number;
  status: 'Vigente' | 'Histórica';
  generatedAtISO: string;
  generatedByUid: string;
  generatedByName: string;
  generatedByRole: string;
  fileName?: string;
  sizeBytes?: number;
  downloadUrl?: string;
}

export interface ResolvedInstitutionDocumentIdentity {
  fullName: string;
  commercialName?: string;
  institutionType: string;
  address?: string;
  city?: string;
  phone?: string;
  email?: string;
  taxId?: string;
  website?: string;
  additionalContactInfo?: string;
  logoUrl?: string;
  crestInitials: string;
  primaryColor: string;
  secondaryColor: string;
  currency: string;
}

export function resolveInstitutionDocumentIdentity(
  institution: Institution,
  template?: EnrollmentDocumentTemplate
): ResolvedInstitutionDocumentIdentity {
  const customLogo = template?.customLogoUrl?.trim();
  const instLogo = institution.logoUrl?.trim();
  // Critical rule: use uploaded original logo ONLY when present; never invent a fallback logo graphic.
  const effectiveLogo =
    template?.showLogo === false ? undefined : customLogo || instLogo || undefined;

  return {
    fullName: institution.name,
    commercialName: template?.showCommercialName ? institution.commercialName : undefined,
    institutionType: template?.showInstitutionType !== false ? institution.rubro : '',
    address: template?.showAddress !== false ? institution.address : undefined,
    city: template?.showAddress !== false ? institution.city : undefined,
    phone: template?.showPhone !== false ? institution.phone : undefined,
    email: template?.showEmail !== false ? institution.email : undefined,
    taxId: template?.showTaxId !== false ? institution.taxId : undefined,
    website: institution.website,
    additionalContactInfo:
      template?.showExtraContact !== false ? institution.additionalContactInfo : undefined,
    logoUrl: effectiveLogo,
    crestInitials: institution.crestInitials || institution.name.slice(0, 3).toUpperCase(),
    primaryColor:
      template?.accentColorMode === 'monochrome'
        ? '#1C1917'
        : template?.accentColorMode === 'custom' && template.customAccentColor
        ? template.customAccentColor
        : institution.primaryColor || '#1C1917',
    secondaryColor:
      template?.accentColorMode === 'monochrome'
        ? '#44403C'
        : institution.secondaryColor || '#44403C',
    currency: institution.currency || 'ARS$',
  };
}

export function inferDefaultLayoutProfile(institution: Institution): TemplateLayoutProfile {
  const text = `${institution.rubro} ${institution.name}`.toLowerCase();
  if (text.includes('gimnas') || text.includes('gym') || text.includes('fitness')) {
    return 'Gimnasio';
  }
  if (text.includes('academia') || text.includes('escuela') || text.includes('tenis')) {
    return 'Academia';
  }
  if (text.includes('polideport') || text.includes('multideport')) {
    return 'Institución Multideportiva';
  }
  return 'Club Deportivo';
}

export function createTemplatePreset(
  institution: Institution,
  profile: TemplateLayoutProfile,
  opts?: { id?: string; name?: string; isDefault?: boolean }
): EnrollmentDocumentTemplate {
  const nowISO = new Date().toISOString();
  const isGym = profile === 'Gimnasio';
  const isAcademy = profile === 'Academia';
  return {
    id: opts?.id || `tpl_${institution.id}_${profile.toLowerCase().replace(/\s+/g, '_')}`,
    institutionId: institution.id,
    name:
      opts?.name ||
      (isGym
        ? 'Ficha de Socio — Gimnasio / Fitness'
        : isAcademy
        ? 'Ficha de Alumno — Academia Formativa'
        : profile === 'Institución Multideportiva'
        ? 'Ficha Oficial Multideportiva'
        : 'Ficha Oficial de Club Deportivo'),
    isDefault: Boolean(opts?.isDefault),
    layoutProfile: profile,
    updatedAtISO: nowISO,

    documentTitle: 'FICHA DE INSCRIPCIÓN',
    documentSubtitle: isGym
      ? 'ALTA DE SOCIO Y DECLARACIÓN DE ACTIVIDAD FÍSICA'
      : isAcademy
      ? 'LEGAJO DE ALUMNO Y COMPROMISO FORMATIVO'
      : 'REGISTRO OFICIAL DE DEPORTISTA Y SOCIO',
    showLogo: true,
    logoSizePx: 56,
    customLogoUrl: institution.logoUrl || undefined,
    showCommercialName: true,
    showInstitutionType: true,
    showAddress: true,
    showPhone: true,
    showEmail: true,
    showTaxId: true,
    showExtraContact: true,
    extraHeaderNote: '',
    accentColorMode: 'institution',
    customAccentColor: institution.primaryColor || '#1C1917',

    showAthletePhoto: true,
    keepEmptyPhotoBox: false,

    showEnrollmentType: true,
    showPersonalData: true,
    showFamilyData: !isGym,
    showSportsData: true,
    showMedicalData: true,
    showAuthorizations: true,
    showSignatures: true,
    showAdminPayments: true,

    visiblePersonalFields: {
      category: true,
      nationality: true,
      birthDateAndAge: true,
      locality: true,
      dni: true,
      email: true,
      phone: true,
      address: true,
      gender: true,
    },
    visibleSportsFields: {
      discipline: true,
      teamAndGroup: !isGym,
      coachName: true,
      shiftAndSchedule: true,
      activity: true,
      planContracted: true,
      startDate: true,
      sede: true,
      dorsalAndLocker: true,
      shirtSize: !isGym,
      previousClub: !isGym,
      additionalInfo: true,
    },
    visibleAdminFields: {
      entryDate: true,
      enrollmentStatus: true,
      paymentStatus: true,
      lastPaymentDate: true,
      amountPaid: true,
      nextDueDate: true,
      feeAmount: true,
      observations: true,
    },

    legalDocVersion: 'v2026.1',
    privacyText:
      'Autorizo la guarda confidencial de los datos personales y de contacto declarados exclusivamente para la gestión administrativa, deportiva y de seguridad dentro de la institución.',
    dataProcessingText:
      'Consiento el tratamiento administrativo de la información del legajo para control de asistencia, aptos médicos, facturación de cuotas y seguros vinculados a la actividad.',
    regulationText:
      'Declaro haber leído y aceptar el Reglamento Interno vigente de la institución, sus normas de convivencia, uso de instalaciones y horarios asignados.',
    participationText:
      'Autorizo la participación en entrenamientos, clases y actividades programadas por la institución bajo las indicaciones del personal a cargo.',
    photoVideoText:
      'Autorizo el uso de fotografías y videos institucionales de actividades deportivas con fines informativos o formativos, sin fines comerciales ajenos a la entidad.',
    customAuthorizations: [],
    customFields: [],

    includeAthleteSignature: true,
    includeTutorSignature: true,
    includeInstitutionSignature: true,
    showSignatureDniAndDate: true,
    footerLegalNote:
      'Documento emitido por el sistema oficial de gestión institucional. Las copias administrativas conservan trazabilidad por versión y fecha de emisión.',
  };
}

export function createDefaultEnrollmentTemplates(
  institution: Institution
): EnrollmentDocumentTemplate[] {
  const defaultProfile = inferDefaultLayoutProfile(institution);
  const profiles: TemplateLayoutProfile[] = [
    defaultProfile,
    ...(['Club Deportivo', 'Gimnasio', 'Academia', 'Institución Multideportiva'] as TemplateLayoutProfile[]).filter(
      (p) => p !== defaultProfile
    ),
  ];
  return [
    createTemplatePreset(institution, profiles[0], { isDefault: true }),
    createTemplatePreset(institution, profiles[1], { isDefault: false }),
  ];
}

export function getTemplatesStorageKey(institutionId: string): string {
  return `sportpro_enrollment_doc_templates_v1_${institutionId}`;
}

export function getEmittedDocsStorageKey(institutionId: string): string {
  return `sportpro_enrollment_emitted_docs_v1_${institutionId}`;
}

export function loadTemplatesLocal(institution: Institution): EnrollmentDocumentTemplate[] {
  try {
    const raw = localStorage.getItem(getTemplatesStorageKey(institution.id));
    if (raw) {
      const parsed = JSON.parse(raw) as EnrollmentDocumentTemplate[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // fallback to defaults
  }
  return createDefaultEnrollmentTemplates(institution);
}

export function saveTemplatesLocal(
  institutionId: string,
  templates: EnrollmentDocumentTemplate[]
): void {
  try {
    setCloudLocalItem(getTemplatesStorageKey(institutionId), JSON.stringify(templates));
  } catch {
    // ignore quota errors
  }
}

export function loadEmittedDocsLocal(institutionId: string): EnrollmentEmittedDocument[] {
  try {
    const raw = localStorage.getItem(getEmittedDocsStorageKey(institutionId));
    if (raw) {
      const parsed = JSON.parse(raw) as EnrollmentEmittedDocument[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

export function saveEmittedDocsLocal(
  institutionId: string,
  docs: EnrollmentEmittedDocument[]
): void {
  try {
    setCloudLocalItem(getEmittedDocsStorageKey(institutionId), JSON.stringify(docs.slice(0, 400)));
  } catch {
    // ignore
  }
}

export function normalizeEnrollmentAuthorizations(
  record: EnrollmentRecord,
  template?: EnrollmentDocumentTemplate
): {
  privacyPolicy: AuthorizationDecision;
  dataProcessing: AuthorizationDecision;
  institutionalRegulation: AuthorizationDecision;
  participation: AuthorizationDecision;
  photoVideo: AuthorizationDecision;
  customAuthorizations: Array<{ id: string; label: string; decision: AuthorizationDecision }>;
  acceptedAtISO?: string;
  legalDocVersion: string;
} {
  const authz = record.authorizations;
  const regVerified = record.docs.find((d) => d.id === 'doc_reg')?.verified;
  const tutVerified = record.docs.find((d) => d.id === 'doc_tut')?.verified;

  const fallbackDecision: AuthorizationDecision = record.signatureAccepted
    ? 'Aceptada'
    : 'Pendiente';

  const customFromRecord = authz?.customAuthorizations || [];
  const customMerged = (template?.customAuthorizations || []).map((tplAuth) => {
    const found = customFromRecord.find((c) => c.id === tplAuth.id);
    return {
      id: tplAuth.id,
      label: tplAuth.label,
      decision: found?.decision || ('Pendiente' as AuthorizationDecision),
    };
  });

  return {
    privacyPolicy: authz?.privacyPolicy || fallbackDecision,
    dataProcessing: authz?.dataProcessing || fallbackDecision,
    institutionalRegulation:
      authz?.institutionalRegulation ||
      (regVerified ? 'Aceptada' : record.signatureAccepted ? 'Aceptada' : 'Pendiente'),
    participation: authz?.participation || fallbackDecision,
    photoVideo:
      authz?.photoVideo ||
      (record.isMinor ? (tutVerified ? 'Aceptada' : 'Pendiente') : fallbackDecision),
    customAuthorizations: customMerged,
    acceptedAtISO: authz?.acceptedAtISO || (record.signatureAccepted ? record.createdAtISO : undefined),
    legalDocVersion: authz?.legalDocVersion || template?.legalDocVersion || 'v2026.1',
  };
}

export function isStaffEnrollmentDocRole(role: SportProRole | string): boolean {
  return [
    'Superadmin',
    'Presidente',
    'Administrador',
    'Dueño de Gimnasio',
    'Profesor',
    'Entrenador',
    'Director Técnico (DT)',
    'Preparador Físico',
    'Nutricionista',
    'Fisioterapeuta',
  ].includes(role);
}

// ============================================================================
// SERVER REPOSITORY & FIRESTORE SYNC
// ============================================================================

export async function uploadInstitutionLogoToServer(params: {
  institutionId: string;
  actorRole: string;
  dataUrl: string;
  fileName?: string;
}): Promise<{ url: string; sizeBytes: number; mimeType: string }> {
  if (await hasSupabaseFiles()) {
    const blob = await fetch(params.dataUrl).then((response) => {
      if (!response.ok) throw new Error('No se pudo leer el escudo seleccionado.');
      return response.blob();
    });
    const mimeType = blob.type === 'image/jpg' ? 'image/jpeg' : blob.type;
    const file = new File([blob], params.fileName || `escudo.${mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg'}`, { type: mimeType });
    const url = await uploadSharedMediaFile({ institutionId: params.institutionId, route: 'enrollment', file });
    return { url, sizeBytes: file.size, mimeType };
  }
  const token = await getAuthBearerToken();
  const res = await fetch('/api/enrollment/logos/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(params),
  });
  const data = (await res.json().catch(() => ({}))) as {
    url?: string;
    sizeBytes?: number;
    mimeType?: string;
    error?: string;
  };
  if (!res.ok || !data.url) {
    throw new Error(data.error || 'No se pudo subir el escudo institucional.');
  }
  return {
    url: data.url,
    sizeBytes: data.sizeBytes || 0,
    mimeType: data.mimeType || 'image/png',
  };
}

export async function saveEnrollmentDocumentToServer(params: {
  institutionId: string;
  enrollmentId: string;
  legajoCode: string;
  documentKind: 'ficha_inscripcion' | 'ficha_blanco' | 'registro_administrativo';
  recipientMode: 'administrativa' | 'publica';
  templateId: string;
  templateName: string;
  title: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  pdfBase64: string;
}): Promise<EnrollmentEmittedDocument> {
  const res = await fetch('/api/enrollment/documents/save', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = (await res.json().catch(() => ({}))) as {
    document?: EnrollmentEmittedDocument;
    error?: string;
  };
  if (!res.ok || !data.document) {
    throw new Error(data.error || 'No se pudo archivar el PDF generado.');
  }
  return data.document;
}

export async function fetchEnrollmentDocumentsFromServer(
  institutionId: string,
  actorRole: string,
  enrollmentId?: string
): Promise<EnrollmentEmittedDocument[]> {
  try {
    const qs = new URLSearchParams({ actorRole });
    if (enrollmentId) qs.set('enrollmentId', enrollmentId);
    const res = await fetch(
      `/api/enrollment/documents/${encodeURIComponent(institutionId)}?${qs.toString()}`
    );
    if (!res.ok) return [];
    const data = (await res.json()) as { documents?: EnrollmentEmittedDocument[] };
    return Array.isArray(data.documents) ? data.documents : [];
  } catch {
    return [];
  }
}

export async function pushTemplateToFirestore(
  institutionId: string,
  template: EnrollmentDocumentTemplate
): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified || !institutionId) return;
  const colPath = `institutions/${institutionId}/dynamic_module_records`;
  try {
    // Strip embedded data URLs from Firestore document if oversized; prefer server URL
    const safeTemplate: EnrollmentDocumentTemplate = {
      ...template,
      customLogoUrl:
        template.customLogoUrl && template.customLogoUrl.startsWith('data:') && template.customLogoUrl.length > 60000
          ? undefined
          : template.customLogoUrl,
    };
    const ref = doc(db, colPath, template.id);
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        category: 'doc_template',
        subcategory: template.layoutProfile,
        ownerName: currentUser.displayName || currentUser.email || 'Staff',
        data: safeTemplate as unknown as Record<string, unknown>,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: template.id,
        institutionId,
        moduleId: 'inscripcion_documentos',
        category: 'doc_template',
        subcategory: template.layoutProfile,
        ownerUid: currentUser.uid,
        ownerName: currentUser.displayName || currentUser.email || 'Staff',
        data: safeTemplate as unknown as Record<string, unknown>,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.WRITE, `${colPath}/${template.id}`);
    } catch {
      // non-blocking offline/local fallback
    }
  }
}

export async function pushEmittedDocMetaToFirestore(
  institutionId: string,
  docMeta: EnrollmentEmittedDocument
): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified || !institutionId) return;
  const colPath = `institutions/${institutionId}/dynamic_module_records`;
  try {
    const ref = doc(db, colPath, docMeta.documentId);
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        category: 'doc_version',
        subcategory: docMeta.documentKind,
        ownerName: docMeta.generatedByName,
        data: docMeta as unknown as Record<string, unknown>,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: docMeta.documentId,
        institutionId,
        moduleId: 'inscripcion_documentos',
        category: 'doc_version',
        subcategory: docMeta.documentKind,
        ownerUid: currentUser.uid,
        ownerName: docMeta.generatedByName,
        data: docMeta as unknown as Record<string, unknown>,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.WRITE, `${colPath}/${docMeta.documentId}`);
    } catch {
      // non-blocking offline/local fallback
    }
  }
}

export function subscribeEnrollmentDocumentsModule(
  institutionId: string,
  onTemplates: (list: EnrollmentDocumentTemplate[]) => void,
  onEmittedDocs: (list: EnrollmentEmittedDocument[]) => void
): () => void {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified || !institutionId) {
    return () => undefined;
  }
  const colPath = `institutions/${institutionId}/dynamic_module_records`;
  const q = query(
    collection(db, colPath),
    where('moduleId', '==', 'inscripcion_documentos')
  );
  return onSnapshot(
    q,
    (snap) => {
      const tpls: EnrollmentDocumentTemplate[] = [];
      const docs: EnrollmentEmittedDocument[] = [];
      snap.forEach((d) => {
        const raw = d.data() as {
          category?: string;
          data?: Record<string, unknown>;
        };
        if (!raw?.data) return;
        if (raw.category === 'doc_template') {
          tpls.push(raw.data as unknown as EnrollmentDocumentTemplate);
        } else if (raw.category === 'doc_version') {
          docs.push(raw.data as unknown as EnrollmentEmittedDocument);
        }
      });
      if (tpls.length > 0) onTemplates(tpls);
      if (docs.length > 0) onEmittedDocs(docs);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, colPath);
      } catch {
        // non-blocking offline/local fallback
      }
    }
  );
}
