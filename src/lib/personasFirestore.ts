import { setCloudLocalItem } from './cloudLocalWrite';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { ModuleItem, SportProRole, UserProfile } from '../types/sportpro';
import { getAx02RoleProfile, isAx02ClinicalAuthorized } from '../data/athlonixRoleCatalog';
import { computeAgeYears } from './personasUtils';

export type CentralPersonProfileKind =
  | 'Deportista'
  | 'Socio Gym'
  | 'Cuerpo Técnico'
  | 'Staff Salud'
  | 'Directivo / Admin'
  | 'Padre/Tutor';

export type CentralPersonStatus =
  | 'Habilitado'
  | 'Activo'
  | 'Rehabilitación'
  | 'Diferenciado'
  | 'Lesionado'
  | 'Suspendido'
  | 'Inactivo';

export type MedicalBadgeStatus = 'Vigente' | 'Próximo a vencer' | 'Vencido' | 'Pendiente';
export type FeeBadgeStatus = 'Al día' | 'Próxima a vencer' | 'Vence hoy' | 'Pendiente' | 'Becado';

export interface PersonPrivateDocument {
  id: string;
  docType: 'DNI' | 'Apto Médico' | 'Autorización' | 'Contrato' | 'Pase' | 'Seguro' | 'Otro';
  title: string;
  fileRef: string;
  mimeType: string;
  uploadedBy: string;
  uploadedAtISO: string;
  verified: boolean;
  isPrivate: boolean;
  minorProtected: boolean;
  expiresAtISO?: string;
}

export interface PersonTimelineEntry {
  id: string;
  author: string;
  area: 'Técnica' | 'Médica' | 'Administrativa' | 'Familia' | 'General';
  text: string;
  isPrivate: boolean;
  createdAtISO: string;
}

export interface CentralPersonRecord {
  id: string;
  institutionId: string;
  ownerUid: string;
  linkedUserId?: string;
  legajoCode: string;
  dedupeHash: string;
  fullName: string;
  profileKind: CentralPersonProfileKind;
  roleTag: string;
  ax02RoleCode?: string;
  ax02RoleTitle?: string;
  professionalLicense?: string;
  expiresAtISO?: string;
  sedeName?: string;
  primaryDiscipline: string;
  disciplineIds: string[];
  assignedProfessorId?: string;
  assignedProfessorName?: string;
  categoryId?: string;
  categoryName: string;
  groupNames: string[];
  squadRole: string;
  jerseyNumber: string;
  positionOrSpecialty: string;
  status: CentralPersonStatus;
  isMinor: boolean;
  minorProtectionLevel: 'standard' | 'strict_minor';
  availabilityPct: number;
  attendancePct: number;
  medicalBadge: MedicalBadgeStatus;
  feeStatus: FeeBadgeStatus;
  passportScore: number;
  smartQrCode: string;
  guardianUids: string[];
  avatarUrl?: string;
  createdAtISO: string;
  updatedAtISO: string;
}

export interface PersonPrivateDossier {
  id: string;
  institutionId: string;
  personId: string;
  ownerUid: string;
  linkedUserId?: string;
  isMinor: boolean;
  dni: string;
  birthDateISO: string;
  phone: string;
  email: string;
  address: string;
  bloodType: string;
  medicalInsurance: string;
  allergies: string;
  medicalNotes: string;
  medicalExpiryISO: string;
  guardianName: string;
  guardianDni: string;
  guardianPhone: string;
  guardianEmail: string;
  guardianRelation: string;
  guardianUids: string[];
  emergencyPhone: string;
  documents: PersonPrivateDocument[];
  notes: PersonTimelineEntry[];
  updatedAtISO: string;
}

export interface PersonInvitationRecord {
  id: string;
  institutionId: string;
  createdByUid: string;
  inviteCode: string;
  inviteeName: string;
  email: string;
  targetRole: SportProRole;
  ax02RoleCode?: string;
  ax02RoleTitle?: string;
  profileKind: CentralPersonProfileKind;
  discipline: string;
  categoryName: string;
  personId?: string;
  status: 'pending' | 'accepted' | 'revoked' | 'expired';
  expiresAtISO: string;
  acceptedByUid?: string;
  note?: string;
  createdAtISO: string;
  updatedAtISO: string;
}

export interface JoinRequestRecord {
  id: string;
  institutionId: string;
  applicantUid: string;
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
  matchedPersonId?: string;
  status: 'Pendiente' | 'Aprobado' | 'Rechazado';
  reviewedByUid?: string;
  createdAtISO: string;
  updatedAtISO: string;
}

export interface FamilyDependentLinkSummary {
  personId: string;
  name: string;
  birthDateISO: string;
  category: string;
  discipline: string;
  medicalBadge: MedicalBadgeStatus;
  feeStatus: FeeBadgeStatus;
  attendancePct: number;
  minorProtected: boolean;
}

export interface FamilyPickupContactItem {
  id: string;
  name: string;
  dni: string;
  phone: string;
  relation: string;
  active: boolean;
}

export interface FamilyLinkRecord {
  id: string;
  institutionId: string;
  ownerUid: string;
  guardianUid: string;
  familyTitle: string;
  guardianName: string;
  guardianDni: string;
  guardianPhone: string;
  guardianEmail: string;
  relation: string;
  dependentPersonIds: string[];
  dependentsSummary: FamilyDependentLinkSummary[];
  pickupContacts: FamilyPickupContactItem[];
  status: 'Activo' | 'Pendiente' | 'Suspendido';
  createdAtISO: string;
  updatedAtISO: string;
}

export interface FamilyAuthorizationRecord {
  id: string;
  institutionId: string;
  ownerUid: string;
  familyId: string;
  guardianUid: string;
  minorPersonId: string;
  minorName: string;
  category: string;
  title: string;
  eventDateISO: string;
  location: string;
  description: string;
  status: 'Pendiente' | 'Autorizado' | 'Rechazado' | 'Vencido';
  signedByUid?: string;
  signedByName?: string;
  signedAtISO?: string;
  signatureRef?: string;
  signaturePreviewUrl?: string;
  observationNote?: string;
  createdAtISO: string;
  updatedAtISO: string;
}

export interface PersonSubmoduleDoc<T = Record<string, unknown>> {
  id: string;
  institutionId: string;
  ownerUid: string;
  personId?: string;
  linkedUserId?: string;
  recordType: string;
  title: string;
  status: string;
  payload: T;
  createdAtISO: string;
  updatedAtISO: string;
}

export interface CentralRegistryStoreSnapshot {
  persons: CentralPersonRecord[];
  dossiers: Record<string, PersonPrivateDossier>;
  invitations: PersonInvitationRecord[];
  joinRequests: JoinRequestRecord[];
  familyLinks: FamilyLinkRecord[];
  familyAuthorizations: FamilyAuthorizationRecord[];
}

const CENTRAL_EVENT = 'sportpro-personas-central-updated';

export function sanitizeDocId(raw: string): string {
  const clean = (raw || '').replace(/[^a-zA-Z0-9_-]/g, '_').replace(/^_+|_+$/g, '');
  return (clean || `id_${Date.now()}`).slice(0, 128);
}

export function normalizeDni(dni?: string): string {
  return (dni || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
}

export function normalizeEmail(email?: string): string {
  return (email || '').trim().toLowerCase();
}

export function normalizeName(name?: string): string {
  return (name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function computeDedupeHash(dni?: string, email?: string, fullName?: string): string {
  const cleanDni = normalizeDni(dni);
  const cleanEmail = normalizeEmail(email);
  const cleanName = normalizeName(fullName);
  const basis = cleanDni
    ? `DNI:${cleanDni}`
    : cleanEmail
    ? `EML:${cleanEmail}`
    : `NOM:${cleanName || 'anon'}`;
  let h = 2166136261;
  for (let i = 0; i < basis.length; i += 1) {
    h ^= basis.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `DH-${(h >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;
}

export function maskDni(dni?: string): string {
  const clean = (dni || '').trim();
  if (!clean) return 'Protegido';
  if (clean.length <= 3) return '•••';
  return `•••••${clean.slice(-3)}`;
}

export function maskPhone(phone?: string): string {
  const clean = (phone || '').trim();
  if (!clean) return 'Protegido';
  if (clean.length <= 4) return '••••';
  return `••••-${clean.slice(-4)}`;
}

export function isMinorFromBirthDate(birthDateISO?: string): boolean {
  if (!birthDateISO) return false;
  return computeAgeYears(birthDateISO) < 18;
}

export function isLeadershipRole(role?: SportProRole, ax02RoleCode?: string): boolean {
  if (ax02RoleCode) {
    const prof = getAx02RoleProfile(ax02RoleCode);
    if (prof) {
      return (
        prof.categoryId === '2.1' ||
        prof.canApproveOnboarding ||
        ['AX-02-089', 'AX-02-090'].includes(prof.code)
      );
    }
  }
  return (
    role === 'Superadmin' ||
    role === 'Presidente' ||
    role === 'Administrador' ||
    role === 'Dueño de Gimnasio'
  );
}

export function isStaffRosterRole(role?: SportProRole, ax02RoleCode?: string): boolean {
  if (ax02RoleCode) {
    const prof = getAx02RoleProfile(ax02RoleCode);
    if (prof) {
      return prof.categoryId !== '2.10';
    }
  }
  return (
    isLeadershipRole(role) ||
    role === 'Profesor' ||
    role === 'Entrenador' ||
    role === 'Director Técnico (DT)' ||
    role === 'Preparador Físico' ||
    role === 'Nutricionista' ||
    role === 'Fisioterapeuta'
  );
}

export function isHealthClinicalRole(role?: SportProRole, ax02RoleCode?: string): boolean {
  if (ax02RoleCode) {
    return isAx02ClinicalAuthorized(ax02RoleCode, role);
  }
  return isLeadershipRole(role) || role === 'Nutricionista' || role === 'Fisioterapeuta';
}

export function roleToCentralProfileKind(
  role?: SportProRole,
  ax02RoleCode?: string
): CentralPersonProfileKind {
  if (ax02RoleCode) {
    const prof = getAx02RoleProfile(ax02RoleCode);
    if (prof) return prof.profileKind;
  }
  if (role === 'Cliente') return 'Socio Gym';
  if (
    role === 'Profesor' ||
    role === 'Entrenador' ||
    role === 'Director Técnico (DT)' ||
    role === 'Preparador Físico'
  ) {
    return 'Cuerpo Técnico';
  }
  if (role === 'Nutricionista' || role === 'Fisioterapeuta') return 'Staff Salud';
  if (
    role === 'Presidente' ||
    role === 'Administrador' ||
    role === 'Dueño de Gimnasio' ||
    role === 'Superadmin'
  ) {
    return 'Directivo / Admin';
  }
  return 'Deportista';
}

export function canAccessPersonPrivateDossier(params: {
  role?: SportProRole;
  ax02RoleCode?: string;
  currentUid?: string;
  person: CentralPersonRecord;
  dossier?: PersonPrivateDossier | null;
}): {
  allowed: boolean;
  canEdit: boolean;
  canViewClinicalNotes: boolean;
  isDerivedReadOnly?: boolean;
  reason: 'staff' | 'self' | 'guardian' | 'blocked_minor' | 'blocked_private';
} {
  const { role, ax02RoleCode, currentUid, person, dossier } = params;
  const ax02Prof = ax02RoleCode ? getAx02RoleProfile(ax02RoleCode) : null;
  if (ax02Prof?.clinicalAccessTier === 'derived_readonly') {
    return {
      allowed: true,
      canEdit: false,
      canViewClinicalNotes: true,
      isDerivedReadOnly: true,
      reason: 'staff',
    };
  }
  if (isStaffRosterRole(role, ax02RoleCode)) {
    const canViewClinicalNotes = ax02RoleCode
      ? isAx02ClinicalAuthorized(ax02RoleCode, role)
      : isHealthClinicalRole(role);
    return {
      allowed: true,
      canEdit: ax02Prof?.code === 'AX-02-099' || ax02Prof?.code === 'AX-02-089' ? false : true,
      canViewClinicalNotes,
      reason: 'staff',
    };
  }
  if (currentUid && person.linkedUserId && person.linkedUserId === currentUid) {
    return {
      allowed: true,
      canEdit: false,
      canViewClinicalNotes: true,
      reason: 'self',
    };
  }
  if (
    currentUid &&
    (person.guardianUids.includes(currentUid) ||
      Boolean(dossier?.guardianUids?.includes(currentUid)))
  ) {
    return {
      allowed: true,
      canEdit: false,
      canViewClinicalNotes: true,
      reason: 'guardian',
    };
  }
  return {
    allowed: false,
    canEdit: false,
    canViewClinicalNotes: false,
    reason: person.isMinor ? 'blocked_minor' : 'blocked_private',
  };
}

export function findDuplicatePerson(
  persons: CentralPersonRecord[],
  dossiers: Record<string, PersonPrivateDossier>,
  candidate: {
    excludePersonId?: string;
    dni?: string;
    email?: string;
    legajoCode?: string;
    linkedUserId?: string;
    fullName?: string;
    categoryName?: string;
  }
): {
  person: CentralPersonRecord;
  reason: 'dni' | 'email' | 'legajo' | 'userId' | 'name_category';
} | null {
  const targetDni = normalizeDni(candidate.dni);
  const targetEmail = normalizeEmail(candidate.email);
  const targetLegajo = (candidate.legajoCode || '').trim().toUpperCase();
  const targetUid = (candidate.linkedUserId || '').trim();
  const targetName = normalizeName(candidate.fullName);
  const targetCat = normalizeName(candidate.categoryName);
  const targetHash = targetDni ? computeDedupeHash(targetDni) : '';

  for (const person of persons) {
    if (candidate.excludePersonId && person.id === candidate.excludePersonId) continue;
    const dossier = dossiers[person.id];

    if (targetDni && targetDni.length >= 5) {
      const existingDni = normalizeDni(dossier?.dni);
      if ((existingDni && existingDni === targetDni) || person.dedupeHash === targetHash) {
        return { person, reason: 'dni' };
      }
    }
    if (targetEmail && dossier?.email && normalizeEmail(dossier.email) === targetEmail) {
      return { person, reason: 'email' };
    }
    if (targetLegajo && person.legajoCode.toUpperCase() === targetLegajo) {
      return { person, reason: 'legajo' };
    }
    if (targetUid && person.linkedUserId && person.linkedUserId === targetUid) {
      return { person, reason: 'userId' };
    }
  }

  if (targetName && targetName.length >= 4) {
    for (const person of persons) {
      if (candidate.excludePersonId && person.id === candidate.excludePersonId) continue;
      if (
        normalizeName(person.fullName) === targetName &&
        (!targetCat || normalizeName(person.categoryName) === targetCat)
      ) {
        return { person, reason: 'name_category' };
      }
    }
  }
  return null;
}

function getCentralStorageKey(institutionId: string): string {
  return `sportpro_central_personas_v1_${institutionId}`;
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map(stripUndefinedDeep) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) {
      return value;
    }
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

function safeAvatarUrl(url?: string): string | undefined {
  if (!url) return undefined;
  if (url.startsWith('data:') || url.startsWith('javascript:')) return undefined;
  if (
    url.startsWith('https://') ||
    url.startsWith('/assets/') ||
    url.startsWith('/src/assets/images/') ||
    url.startsWith('/api/')
  ) {
    return url.slice(0, 1200);
  }
  return undefined;
}

export function buildSeedCentralRegistry(
  _institutionId: string,
  _ownerUid = 'system'
): CentralRegistryStoreSnapshot {
  return {
    persons: [],
    dossiers: {},
    invitations: [],
    joinRequests: [],
    familyLinks: [],
    familyAuthorizations: [],
  };
}

function readLocalCentralSnapshot(institutionId: string): CentralRegistryStoreSnapshot {
  const key = getCentralStorageKey(institutionId);
  const seed = buildSeedCentralRegistry(institutionId);
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return seed;
    const parsed = JSON.parse(raw) as Partial<CentralRegistryStoreSnapshot>;
    return {
      persons: Array.isArray(parsed.persons) && parsed.persons.length > 0 ? parsed.persons : seed.persons,
      dossiers:
        parsed.dossiers && typeof parsed.dossiers === 'object' ? parsed.dossiers : seed.dossiers,
      invitations: Array.isArray(parsed.invitations) ? parsed.invitations : seed.invitations,
      joinRequests: Array.isArray(parsed.joinRequests) ? parsed.joinRequests : seed.joinRequests,
      familyLinks: Array.isArray(parsed.familyLinks) ? parsed.familyLinks : seed.familyLinks,
      familyAuthorizations: Array.isArray(parsed.familyAuthorizations)
        ? parsed.familyAuthorizations
        : seed.familyAuthorizations,
    };
  } catch {
    return seed;
  }
}

const centralSnapshotCache = new Map<string, CentralRegistryStoreSnapshot>();

export function clearCentralRegistryMemoryCache(): void {
  centralSnapshotCache.clear();
}

function getLatestCentralSnapshot(institutionId: string): CentralRegistryStoreSnapshot {
  const cached = centralSnapshotCache.get(institutionId);
  if (cached) return cached;
  const loaded = readLocalCentralSnapshot(institutionId);
  centralSnapshotCache.set(institutionId, loaded);
  return loaded;
}

function dispatchCentralSnapshotEvent(
  institutionId: string,
  snap: CentralRegistryStoreSnapshot
): void {
  if (typeof window === 'undefined') return;
  const emit = () => {
    window.dispatchEvent(
      new CustomEvent(CENTRAL_EVENT, { detail: { institutionId, snapshot: snap } })
    );
  };
  if (typeof queueMicrotask === 'function') {
    queueMicrotask(emit);
  } else {
    void Promise.resolve().then(emit);
  }
}

function writeLocalCentralSnapshot(
  institutionId: string,
  snap: CentralRegistryStoreSnapshot
): void {
  centralSnapshotCache.set(institutionId, snap);
  try {
    setCloudLocalItem(getCentralStorageKey(institutionId), JSON.stringify(snap));
    dispatchCentralSnapshotEvent(institutionId, snap);
  } catch {
    // ignore storage errors
  }
}

function canWriteLiveFirestore(): boolean {
  return Boolean(auth.currentUser?.uid && auth.currentUser?.emailVerified);
}

export async function pushSubmoduleRecordToFirestore<T extends Record<string, unknown>>(
  institutionId: string,
  collectionName:
    | 'hr_records'
    | 'contract_records'
    | 'scouting_records'
    | 'clearance_records'
    | 'enrollment_records',
  record: {
    id: string;
    personId?: string;
    linkedUserId?: string;
    recordType: string;
    title: string;
    status: string;
    payload: T;
  }
): Promise<void> {
  if (!canWriteLiveFirestore()) return;
  const uid = auth.currentUser!.uid;
  const cleanId = sanitizeDocId(record.id);
  const path = `institutions/${institutionId}/${collectionName}/${cleanId}`;
  const cleanPayload = stripUndefinedDeep(record.payload);
  const ref = doc(db, 'institutions', institutionId, collectionName, cleanId);
  const title = (record.title || 'Registro').slice(0, 160);
  const status = (record.status || 'Activo').slice(0, 48);
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, stripUndefinedDeep({
        ...(record.personId ? { personId: sanitizeDocId(record.personId) } : {}),
        ...(record.linkedUserId ? { linkedUserId: record.linkedUserId.slice(0, 128) } : {}),
        title,
        status,
        payload: cleanPayload,
        updatedAt: serverTimestamp(),
      }));
    } else {
      await setDoc(ref, {
        id: cleanId,
        institutionId,
        ownerUid: uid,
        ...(record.personId ? { personId: sanitizeDocId(record.personId) } : {}),
        ...(record.linkedUserId ? { linkedUserId: record.linkedUserId.slice(0, 128) } : {}),
        recordType: record.recordType.slice(0, 48),
        title,
        status,
        payload: cleanPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteSubmoduleRecordFromFirestore(
  institutionId: string,
  collectionName:
    | 'hr_records'
    | 'contract_records'
    | 'scouting_records'
    | 'clearance_records'
    | 'enrollment_records',
  recordId: string
): Promise<void> {
  if (!canWriteLiveFirestore()) return;
  const cleanId = sanitizeDocId(recordId);
  const path = `institutions/${institutionId}/${collectionName}/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'institutions', institutionId, collectionName, cleanId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribeSubmoduleRecords(
  institutionId: string,
  collectionName:
    | 'hr_records'
    | 'contract_records'
    | 'scouting_records'
    | 'clearance_records'
    | 'enrollment_records',
  effectiveRole: SportProRole,
  onRecords: (docs: Array<PersonSubmoduleDoc<Record<string, unknown>>>) => void
): () => void {
  const liveUid = auth.currentUser?.uid;
  const isVerified = Boolean(liveUid && auth.currentUser?.emailVerified);
  if (!isVerified || !institutionId) {
    return () => {};
  }

  const staffMode = isStaffRosterRole(effectiveRole);
  const leaderMode = isLeadershipRole(effectiveRole);

  if ((collectionName === 'hr_records' || collectionName === 'contract_records') && !leaderMode) {
    return () => {};
  }
  if (collectionName === 'scouting_records' && !staffMode) {
    return () => {};
  }

  const colRef = collection(db, 'institutions', institutionId, collectionName);
  const q =
    collectionName === 'clearance_records' && !staffMode
      ? query(
          colRef,
          where('institutionId', '==', institutionId),
          where('linkedUserId', '==', liveUid),
          limit(60)
        )
      : collectionName === 'enrollment_records' && !staffMode
      ? query(
          colRef,
          where('institutionId', '==', institutionId),
          where('recordType', '==', 'plan'),
          limit(40)
        )
      : query(colRef, where('institutionId', '==', institutionId), limit(150));

  return onSnapshot(
    q,
    (snap) => {
      const docs: Array<PersonSubmoduleDoc<Record<string, unknown>>> = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          institutionId: String(data.institutionId || institutionId),
          ownerUid: String(data.ownerUid || ''),
          personId: data.personId ? String(data.personId) : undefined,
          linkedUserId: data.linkedUserId ? String(data.linkedUserId) : undefined,
          recordType: String(data.recordType || 'record'),
          title: String(data.title || ''),
          status: String(data.status || 'Activo'),
          payload:
            data.payload && typeof data.payload === 'object'
              ? (data.payload as Record<string, unknown>)
              : {},
          createdAtISO: data.createdAt?.toDate
            ? data.createdAt.toDate().toISOString()
            : new Date().toISOString(),
          updatedAtISO: data.updatedAt?.toDate
            ? data.updatedAt.toDate().toISOString()
            : new Date().toISOString(),
        };
      });
      onRecords(docs);
    },
    (err) => {
      console.warn(`Submodule subscription (${collectionName}) warning:`, err);
    }
  );
}

export function useCentralPersonasRegistry(
  institutionId: string,
  user: UserProfile | null,
  effectiveRole: SportProRole,
  legacyModuleItems?: ModuleItem[]
) {
  const [snapshot, setSnapshot] = useState<CentralRegistryStoreSnapshot>(() =>
    getLatestCentralSnapshot(institutionId)
  );
  const [firestoreReady, setFirestoreReady] = useState(false);

  // Sync across tabs & reloads when institution changes
  useEffect(() => {
    const fresh = getLatestCentralSnapshot(institutionId);
    setSnapshot((prev) => (prev === fresh ? prev : fresh));
    const handler = (ev: Event) => {
      const detail = (
        ev as CustomEvent<{ institutionId?: string; snapshot?: CentralRegistryStoreSnapshot }>
      ).detail;
      if (!detail?.institutionId || detail.institutionId === institutionId) {
        const nextSnap = detail?.snapshot ?? readLocalCentralSnapshot(institutionId);
        centralSnapshotCache.set(institutionId, nextSnap);
        setSnapshot((prev) => (prev === nextSnap ? prev : nextSnap));
      }
    };
    window.addEventListener(CENTRAL_EVENT, handler);
    return () => window.removeEventListener(CENTRAL_EVENT, handler);
  }, [institutionId]);

  const updateLocal = useCallback(
    (updater: (prev: CentralRegistryStoreSnapshot) => CentralRegistryStoreSnapshot) => {
      const current = getLatestCentralSnapshot(institutionId);
      const next = updater(current);
      if (next === current) return;
      centralSnapshotCache.set(institutionId, next);
      setSnapshot(next);
      writeLocalCentralSnapshot(institutionId, next);
    },
    [institutionId]
  );

  // Reconcile any legacy ModuleItem ('personas') entries into CentralPersonRecord if not present
  useEffect(() => {
    if (!legacyModuleItems || legacyModuleItems.length === 0) return;
    const legacyPersonas = legacyModuleItems.filter(
      (i) => i.moduleId === 'personas' && i.institutionId === institutionId
    );
    if (legacyPersonas.length === 0) return;

    updateLocal((prev) => {
      const existingIds = new Set(prev.persons.map((p) => p.id));
      let changed = false;
      const nextPersons = [...prev.persons];
      const nextDossiers = { ...prev.dossiers };
      const now = new Date().toISOString();

      for (const item of legacyPersonas) {
        if (existingIds.has(item.id)) continue;
        const cleanName = item.title.split('—')[0].split('(')[0].trim() || item.title;
        const dup = findDuplicatePerson(nextPersons, nextDossiers, {
          fullName: cleanName,
          categoryName: item.category || 'General',
        });
        if (dup) continue;
        changed = true;
        const legajoCode = `USR-${item.id.slice(-4).toUpperCase()}`;
        const newPerson: CentralPersonRecord = {
          id: sanitizeDocId(item.id),
          institutionId,
          ownerUid: user?.uid || 'system',
          legajoCode,
          dedupeHash: computeDedupeHash('', '', cleanName),
          fullName: cleanName.slice(0, 140),
          profileKind: 'Deportista',
          roleTag: 'Atleta/Deportista',
          primaryDiscipline: (item as unknown as { discipline?: string }).discipline || 'Multideporte',
          disciplineIds: [],
          categoryName: item.category || 'General',
          groupNames: [],
          squadRole: 'Titular',
          jerseyNumber: '—',
          positionOrSpecialty: item.title.split('—')[1]?.trim() || 'Deportista Activo',
          status: (item.status as CentralPersonStatus) || 'Habilitado',
          isMinor: false,
          minorProtectionLevel: 'standard',
          availabilityPct: 100,
          attendancePct: 0,
          medicalBadge: 'Pendiente',
          feeStatus: 'Pendiente',
          passportScore: 0,
          smartQrCode: `QR-${legajoCode}`,
          guardianUids: [],
          createdAtISO: item.createdAt || now,
          updatedAtISO: item.updatedAt || now,
        };
        nextPersons.push(newPerson);
        nextDossiers[newPerson.id] = {
          id: 'dossier',
          institutionId,
          personId: newPerson.id,
          ownerUid: user?.uid || 'system',
          isMinor: false,
          dni: '',
          birthDateISO: '2004-01-01',
          phone: '',
          email: '',
          address: '',
          bloodType: 'O+',
          medicalInsurance: '',
          allergies: 'Sin observaciones',
          medicalNotes: '',
          medicalExpiryISO: '',
          guardianName: 'Titular',
          guardianDni: '',
          guardianPhone: '',
          guardianEmail: '',
          guardianRelation: 'Titular',
          guardianUids: [],
          emergencyPhone: '',
          documents: [],
          notes: [],
          updatedAtISO: now,
        };
      }
      if (!changed) return prev;
      return { ...prev, persons: nextPersons, dossiers: nextDossiers };
    });
  }, [legacyModuleItems, institutionId, user?.uid, updateLocal]);

  // Firestore real-time subscriptions gated on verified Firebase Auth & RBAC
  useEffect(() => {
    const liveUid = auth.currentUser?.uid;
    const isVerified = Boolean(liveUid && auth.currentUser?.emailVerified);
    if (!isVerified || !institutionId) {
      setFirestoreReady(false);
      return;
    }

    const unsubscribers: Array<() => void> = [];
    const staffMode = isStaffRosterRole(effectiveRole);

    // 1. Central Persons Registry (directory-safe)
    const personsQ = query(
      collection(db, 'institutions', institutionId, 'persons'),
      where('institutionId', '==', institutionId),
      limit(150)
    );
    unsubscribers.push(
      onSnapshot(
        personsQ,
        (snap) => {
          setFirestoreReady(true);
          const remotePersons: CentralPersonRecord[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              institutionId: String(data.institutionId || institutionId),
              ownerUid: String(data.ownerUid || liveUid),
              linkedUserId: data.linkedUserId ? String(data.linkedUserId) : undefined,
              legajoCode: String(data.legajoCode || 'USR-0000'),
              dedupeHash: String(data.dedupeHash || 'DH-00000000'),
              fullName: String(data.fullName || 'Persona'),
              profileKind: (data.profileKind as CentralPersonProfileKind) || 'Deportista',
              roleTag: String(data.roleTag || 'Atleta/Deportista'),
              ax02RoleCode: data.ax02RoleCode ? String(data.ax02RoleCode) : undefined,
              ax02RoleTitle: data.ax02RoleTitle ? String(data.ax02RoleTitle) : undefined,
              professionalLicense: data.professionalLicense ? String(data.professionalLicense) : undefined,
              expiresAtISO: data.expiresAtISO ? String(data.expiresAtISO) : undefined,
              sedeName: data.sedeName ? String(data.sedeName) : undefined,
              primaryDiscipline: String(data.primaryDiscipline || 'General'),
              disciplineIds: Array.isArray(data.disciplineIds) ? data.disciplineIds : [],
              assignedProfessorId: data.assignedProfessorId ? String(data.assignedProfessorId) : undefined,
              assignedProfessorName: data.assignedProfessorName ? String(data.assignedProfessorName) : undefined,
              categoryId: data.categoryId ? String(data.categoryId) : undefined,
              categoryName: String(data.categoryName || 'General'),
              groupNames: Array.isArray(data.groupNames) ? data.groupNames : [],
              squadRole: String(data.squadRole || 'Titular'),
              jerseyNumber: String(data.jerseyNumber || '—'),
              positionOrSpecialty: String(data.positionOrSpecialty || ''),
              status: (data.status as CentralPersonStatus) || 'Habilitado',
              isMinor: Boolean(data.isMinor),
              minorProtectionLevel: data.minorProtectionLevel === 'strict_minor' ? 'strict_minor' : 'standard',
              availabilityPct: typeof data.availabilityPct === 'number' ? data.availabilityPct : 100,
              attendancePct: typeof data.attendancePct === 'number' ? data.attendancePct : 0,
              medicalBadge: (data.medicalBadge as MedicalBadgeStatus) || 'Pendiente',
              feeStatus: (data.feeStatus as FeeBadgeStatus) || 'Pendiente',
              passportScore: typeof data.passportScore === 'number' ? data.passportScore : 0,
              smartQrCode: String(data.smartQrCode || `QR-${data.legajoCode || d.id}`),
              guardianUids: Array.isArray(data.guardianUids) ? data.guardianUids : [],
              avatarUrl: data.avatarUrl ? String(data.avatarUrl) : undefined,
              createdAtISO: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString(),
              updatedAtISO: data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : new Date().toISOString(),
            };
          });
          updateLocal((prev) => ({
            ...prev,
            persons: remotePersons,
          }));
        },
        (err) => {
          console.warn('Persons snapshot error:', err);
        }
      )
    );

    // 2. Join Requests (Staff sees all, non-staff only own)
    const joinQ = staffMode
      ? query(
          collection(db, 'institutions', institutionId, 'join_requests'),
          where('institutionId', '==', institutionId),
          limit(100)
        )
      : query(
          collection(db, 'institutions', institutionId, 'join_requests'),
          where('institutionId', '==', institutionId),
          where('applicantUid', '==', liveUid),
          limit(40)
        );
    unsubscribers.push(
      onSnapshot(
        joinQ,
        (snap) => {
          const remoteReqs: JoinRequestRecord[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              institutionId,
              applicantUid: String(data.applicantUid || ''),
              fullName: String(data.fullName || ''),
              dni: String(data.dni || ''),
              email: data.email ? String(data.email) : undefined,
              phone: data.phone ? String(data.phone) : undefined,
              requestedRole: (data.requestedRole as SportProRole) || 'Atleta/Deportista',
              ax02RoleCode: data.ax02RoleCode ? String(data.ax02RoleCode) : undefined,
              ax02RoleTitle: data.ax02RoleTitle ? String(data.ax02RoleTitle) : undefined,
              professionalLicense: data.professionalLicense ? String(data.professionalLicense) : undefined,
              expiresAtISO: data.expiresAtISO ? String(data.expiresAtISO) : undefined,
              sedeName: data.sedeName ? String(data.sedeName) : undefined,
              profileKind: (data.profileKind as CentralPersonProfileKind) || 'Deportista',
              discipline: String(data.discipline || 'General'),
              categoryName: String(data.categoryName || 'General'),
              isMinor: Boolean(data.isMinor),
              guardianName: data.guardianName ? String(data.guardianName) : undefined,
              guardianPhone: data.guardianPhone ? String(data.guardianPhone) : undefined,
              note: String(data.note || ''),
              matchedPersonId: data.matchedPersonId ? String(data.matchedPersonId) : undefined,
              status: (data.status as JoinRequestRecord['status']) || 'Pendiente',
              reviewedByUid: data.reviewedByUid ? String(data.reviewedByUid) : undefined,
              createdAtISO: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString(),
              updatedAtISO: data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : new Date().toISOString(),
            };
          });
          updateLocal((prev) => ({
            ...prev,
            joinRequests: remoteReqs,
          }));
        },
        (err) => {
          console.warn('Join requests snapshot warning:', err);
        }
      )
    );

    // 3. Invitations (Staff sees all, non-staff only accepted by self)
    const invQ = staffMode
      ? query(
          collection(db, 'institutions', institutionId, 'person_invitations'),
          where('institutionId', '==', institutionId),
          limit(100)
        )
      : query(
          collection(db, 'institutions', institutionId, 'person_invitations'),
          where('institutionId', '==', institutionId),
          where('acceptedByUid', '==', liveUid),
          limit(30)
        );
    unsubscribers.push(
      onSnapshot(
        invQ,
        (snap) => {
          const remoteInvs: PersonInvitationRecord[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              institutionId,
              createdByUid: String(data.createdByUid || ''),
              inviteCode: String(data.inviteCode || ''),
              inviteeName: String(data.inviteeName || ''),
              email: String(data.email || ''),
              targetRole: (data.targetRole as SportProRole) || 'Atleta/Deportista',
              ax02RoleCode: data.ax02RoleCode ? String(data.ax02RoleCode) : undefined,
              ax02RoleTitle: data.ax02RoleTitle ? String(data.ax02RoleTitle) : undefined,
              profileKind: (data.profileKind as CentralPersonProfileKind) || 'Deportista',
              discipline: String(data.discipline || 'General'),
              categoryName: String(data.categoryName || 'General'),
              personId: data.personId ? String(data.personId) : undefined,
              status: (data.status as PersonInvitationRecord['status']) || 'pending',
              expiresAtISO: String(data.expiresAtISO || ''),
              acceptedByUid: data.acceptedByUid ? String(data.acceptedByUid) : undefined,
              note: data.note ? String(data.note) : undefined,
              createdAtISO: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString(),
              updatedAtISO: data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : new Date().toISOString(),
            };
          });
          updateLocal((prev) => ({
            ...prev,
            invitations: remoteInvs,
          }));
        },
        (err) => {
          console.warn('Invitations snapshot warning:', err);
        }
      )
    );

    // 4. Family Links & Authorizations (Staff sees all, guardians see only their own)
    const famQ = staffMode
      ? query(
          collection(db, 'institutions', institutionId, 'family_links'),
          where('institutionId', '==', institutionId),
          limit(100)
        )
      : query(
          collection(db, 'institutions', institutionId, 'family_links'),
          where('institutionId', '==', institutionId),
          where('guardianUid', '==', liveUid),
          limit(20)
        );
    unsubscribers.push(
      onSnapshot(
        famQ,
        (snap) => {
          const remoteFams: FamilyLinkRecord[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              institutionId,
              ownerUid: String(data.ownerUid || ''),
              guardianUid: String(data.guardianUid || ''),
              familyTitle: String(data.familyTitle || ''),
              guardianName: String(data.guardianName || ''),
              guardianDni: String(data.guardianDni || ''),
              guardianPhone: String(data.guardianPhone || ''),
              guardianEmail: String(data.guardianEmail || ''),
              relation: String(data.relation || 'Tutor'),
              dependentPersonIds: Array.isArray(data.dependentPersonIds) ? data.dependentPersonIds : [],
              dependentsSummary: Array.isArray(data.dependentsSummary) ? data.dependentsSummary : [],
              pickupContacts: Array.isArray(data.pickupContacts) ? data.pickupContacts : [],
              status: (data.status as FamilyLinkRecord['status']) || 'Activo',
              createdAtISO: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString(),
              updatedAtISO: data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : new Date().toISOString(),
            };
          });
          updateLocal((prev) => ({
            ...prev,
            familyLinks: remoteFams,
          }));
        },
        (err) => {
          console.warn('Family links snapshot warning:', err);
        }
      )
    );

    const authQ = staffMode
      ? query(
          collection(db, 'institutions', institutionId, 'family_authorizations'),
          where('institutionId', '==', institutionId),
          limit(120)
        )
      : query(
          collection(db, 'institutions', institutionId, 'family_authorizations'),
          where('institutionId', '==', institutionId),
          where('guardianUid', '==', liveUid),
          limit(60)
        );
    unsubscribers.push(
      onSnapshot(
        authQ,
        (snap) => {
          const remoteAuths: FamilyAuthorizationRecord[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              institutionId,
              ownerUid: String(data.ownerUid || ''),
              familyId: String(data.familyId || ''),
              guardianUid: String(data.guardianUid || ''),
              minorPersonId: String(data.minorPersonId || ''),
              minorName: String(data.minorName || ''),
              category: String(data.category || ''),
              title: String(data.title || ''),
              eventDateISO: String(data.eventDateISO || ''),
              location: String(data.location || ''),
              description: String(data.description || ''),
              status: (data.status as FamilyAuthorizationRecord['status']) || 'Pendiente',
              signedByUid: data.signedByUid ? String(data.signedByUid) : undefined,
              signedByName: data.signedByName ? String(data.signedByName) : undefined,
              signedAtISO: data.signedAtISO ? String(data.signedAtISO) : undefined,
              signatureRef: data.signatureRef ? String(data.signatureRef) : undefined,
              observationNote: data.observationNote ? String(data.observationNote) : undefined,
              createdAtISO: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString(),
              updatedAtISO: data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : new Date().toISOString(),
            };
          });
          updateLocal((prev) => ({
            ...prev,
            familyAuthorizations: remoteAuths,
          }));
        },
        (err) => {
          console.warn('Family authorizations snapshot warning:', err);
        }
      )
    );

    return () => {
      unsubscribers.forEach((u) => u());
    };
  }, [institutionId, effectiveRole, updateLocal]);

  // Fetch isolated private dossier on demand (respecting RBAC & minor protection)
  const loadPrivateDossier = useCallback(
    async (person: CentralPersonRecord): Promise<PersonPrivateDossier | null> => {
      const access = canAccessPersonPrivateDossier({
        role: effectiveRole,
        currentUid: user?.uid,
        person,
        dossier: snapshot.dossiers[person.id],
      });
      if (!access.allowed) return null;

      const localExisting = snapshot.dossiers[person.id] || null;
      if (!canWriteLiveFirestore()) return localExisting;

      const path = `institutions/${institutionId}/persons/${person.id}/private`;
      try {
        const snap = await getDocs(
          query(
            collection(db, 'institutions', institutionId, 'persons', person.id, 'private'),
            where('institutionId', '==', institutionId),
            where('personId', '==', person.id),
            limit(1)
          )
        );
        if (!snap.empty) {
          const data = snap.docs[0].data();
          const remote: PersonPrivateDossier = {
            id: snap.docs[0].id,
            institutionId,
            personId: person.id,
            ownerUid: String(data.ownerUid || person.ownerUid),
            linkedUserId: data.linkedUserId ? String(data.linkedUserId) : undefined,
            isMinor: Boolean(data.isMinor),
            dni: String(data.dni || ''),
            birthDateISO: String(data.birthDateISO || ''),
            phone: String(data.phone || ''),
            email: String(data.email || ''),
            address: String(data.address || ''),
            bloodType: String(data.bloodType || ''),
            medicalInsurance: String(data.medicalInsurance || ''),
            allergies: String(data.allergies || ''),
            medicalNotes: String(data.medicalNotes || ''),
            medicalExpiryISO: String(data.medicalExpiryISO || ''),
            guardianName: String(data.guardianName || ''),
            guardianDni: String(data.guardianDni || ''),
            guardianPhone: String(data.guardianPhone || ''),
            guardianEmail: String(data.guardianEmail || ''),
            guardianRelation: String(data.guardianRelation || ''),
            guardianUids: Array.isArray(data.guardianUids) ? data.guardianUids : [],
            emergencyPhone: String(data.emergencyPhone || ''),
            documents: Array.isArray(data.documents) ? data.documents : [],
            notes: Array.isArray(data.notes) ? data.notes : [],
            updatedAtISO: data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : new Date().toISOString(),
          };
          updateLocal((prev) => ({
            ...prev,
            dossiers: { ...prev.dossiers, [person.id]: remote },
          }));
          return remote;
        }
      } catch (err) {
        console.warn('Private dossier read fallback:', path, err);
      }
      return localExisting;
    },
    [effectiveRole, user?.uid, snapshot.dossiers, institutionId, updateLocal]
  );

  // Create or update a Central Person + Private Dossier with strict institutionId & deduplication
  const upsertCentralPerson = useCallback(
    async (params: {
      personId?: string;
      fullName: string;
      profileKind: CentralPersonProfileKind;
      roleTag: string;
      ax02RoleCode?: string;
      ax02RoleTitle?: string;
      professionalLicense?: string;
      expiresAtISO?: string;
      sedeName?: string;
      primaryDiscipline: string;
      disciplineIds?: string[];
      assignedProfessorId?: string;
      assignedProfessorName?: string;
      categoryId?: string;
      categoryName: string;
      groupNames?: string[];
      squadRole?: string;
      jerseyNumber?: string;
      positionOrSpecialty?: string;
      status: CentralPersonStatus;
      medicalBadge?: MedicalBadgeStatus;
      feeStatus?: FeeBadgeStatus;
      availabilityPct?: number;
      attendancePct?: number;
      linkedUserId?: string;
      guardianUids?: string[];
      avatarUrl?: string;
      // Private dossier fields
      dni: string;
      birthDateISO: string;
      phone: string;
      email: string;
      address?: string;
      bloodType?: string;
      medicalInsurance?: string;
      allergies?: string;
      medicalNotes?: string;
      medicalExpiryISO?: string;
      guardianName?: string;
      guardianDni?: string;
      guardianPhone?: string;
      guardianEmail?: string;
      guardianRelation?: string;
      emergencyPhone?: string;
      documents?: PersonPrivateDocument[];
      notes?: PersonTimelineEntry[];
      allowUpdateExisting?: boolean;
    }): Promise<{
      status: 'created' | 'updated' | 'duplicate_blocked';
      person: CentralPersonRecord;
      duplicateReason?: string;
    }> => {
      const nowISO = new Date().toISOString();
      const dup = findDuplicatePerson(snapshot.persons, snapshot.dossiers, {
        excludePersonId: params.personId,
        dni: params.dni,
        email: params.email,
        linkedUserId: params.linkedUserId,
        fullName: params.fullName,
        categoryName: params.categoryName,
      });

      if (dup && !params.personId && !params.allowUpdateExisting) {
        return {
          status: 'duplicate_blocked',
          person: dup.person,
          duplicateReason:
            dup.reason === 'dni'
              ? `Ya existe una persona registrada con DNI ${params.dni} en esta institución.`
              : dup.reason === 'email'
              ? `El email ${params.email} ya pertenece a ${dup.person.fullName}.`
              : dup.reason === 'userId'
              ? `Esta cuenta de usuario ya está vinculada a ${dup.person.fullName}.`
              : `Posible duplicado: ${dup.person.fullName} ya figura en ${dup.person.categoryName}.`,
        };
      }

      const targetId = sanitizeDocId(
        params.personId || (dup && params.allowUpdateExisting ? dup.person.id : `per_${Date.now()}`)
      );
      const existingPerson = snapshot.persons.find((p) => p.id === targetId);
      const existingDossier = snapshot.dossiers[targetId];
      const isMinor = isMinorFromBirthDate(params.birthDateISO || existingDossier?.birthDateISO);
      const legajoCode =
        existingPerson?.legajoCode ||
        `USR-${Math.floor(1200 + Math.random() * 8700)}`;
      const guardianUids = Array.from(
        new Set([
          ...(params.guardianUids || existingPerson?.guardianUids || []),
        ])
      ).slice(0, 10);

      const ax02Prof = params.ax02RoleCode ? getAx02RoleProfile(params.ax02RoleCode) : null;
      const cleanPerson: CentralPersonRecord = {
        id: targetId,
        institutionId,
        ownerUid: existingPerson?.ownerUid || auth.currentUser?.uid || user?.uid || 'system',
        linkedUserId: params.linkedUserId ?? existingPerson?.linkedUserId,
        legajoCode,
        dedupeHash: computeDedupeHash(params.dni, params.email, params.fullName),
        fullName: params.fullName.trim().slice(0, 140),
        profileKind: params.profileKind,
        roleTag: params.roleTag.slice(0, 64),
        ax02RoleCode: (params.ax02RoleCode ?? existingPerson?.ax02RoleCode)?.slice(0, 24),
        ax02RoleTitle: (params.ax02RoleTitle || ax02Prof?.title || existingPerson?.ax02RoleTitle)?.slice(0, 120),
        professionalLicense: (params.professionalLicense ?? existingPerson?.professionalLicense)?.slice(0, 80),
        expiresAtISO: (params.expiresAtISO ?? existingPerson?.expiresAtISO)?.slice(0, 24),
        sedeName: (params.sedeName ?? existingPerson?.sedeName)?.slice(0, 120),
        primaryDiscipline: params.primaryDiscipline.slice(0, 100),
        disciplineIds: params.disciplineIds || existingPerson?.disciplineIds || [],
        assignedProfessorId: (params.assignedProfessorId ?? existingPerson?.assignedProfessorId)?.slice(0, 128),
        assignedProfessorName: (params.assignedProfessorName ?? existingPerson?.assignedProfessorName)?.slice(0, 140),
        categoryId: params.categoryId ?? existingPerson?.categoryId,
        categoryName: params.categoryName.slice(0, 100),
        groupNames: params.groupNames || existingPerson?.groupNames || [],
        squadRole: params.squadRole || existingPerson?.squadRole || 'Titular',
        jerseyNumber: params.jerseyNumber || existingPerson?.jerseyNumber || '—',
        positionOrSpecialty:
          params.positionOrSpecialty || existingPerson?.positionOrSpecialty || params.profileKind,
        status: params.status,
        isMinor,
        minorProtectionLevel: isMinor ? 'strict_minor' : 'standard',
        availabilityPct:
          typeof params.availabilityPct === 'number'
            ? params.availabilityPct
            : existingPerson?.availabilityPct ?? 100,
        attendancePct:
          typeof params.attendancePct === 'number'
            ? params.attendancePct
            : existingPerson?.attendancePct ?? 95,
        medicalBadge: params.medicalBadge || existingPerson?.medicalBadge || 'Vigente',
        feeStatus: params.feeStatus || existingPerson?.feeStatus || 'Al día',
        passportScore:
          existingPerson?.passportScore ??
          (params.medicalBadge === 'Vigente' ? 92 : 76),
        smartQrCode: existingPerson?.smartQrCode || `QR-${legajoCode}`,
        guardianUids,
        avatarUrl: safeAvatarUrl(params.avatarUrl ?? existingPerson?.avatarUrl),
        createdAtISO: existingPerson?.createdAtISO || nowISO,
        updatedAtISO: nowISO,
      };

      const cleanDossier: PersonPrivateDossier = {
        id: 'dossier',
        institutionId,
        personId: targetId,
        ownerUid: cleanPerson.ownerUid,
        linkedUserId: cleanPerson.linkedUserId,
        isMinor,
        dni: (params.dni || existingDossier?.dni || '').trim().slice(0, 32),
        birthDateISO: (params.birthDateISO || existingDossier?.birthDateISO || '').slice(0, 24),
        phone: (params.phone || existingDossier?.phone || '').slice(0, 40),
        email: (params.email || existingDossier?.email || '').slice(0, 160),
        address: (params.address ?? existingDossier?.address ?? '').slice(0, 240),
        bloodType: (params.bloodType ?? existingDossier?.bloodType ?? 'O+').slice(0, 16),
        medicalInsurance: (
          params.medicalInsurance ?? existingDossier?.medicalInsurance ?? ''
        ).slice(0, 120),
        allergies: (params.allergies ?? existingDossier?.allergies ?? 'Ninguna conocida').slice(
          0,
          400
        ),
        medicalNotes: (params.medicalNotes ?? existingDossier?.medicalNotes ?? '').slice(0, 1200),
        medicalExpiryISO: (
          params.medicalExpiryISO ?? existingDossier?.medicalExpiryISO ?? ''
        ).slice(0, 24),
        guardianName: (
          params.guardianName ??
          existingDossier?.guardianName ??
          (isMinor ? 'Pendiente asignar tutor' : 'Titular Mayor de Edad')
        ).slice(0, 140),
        guardianDni: (params.guardianDni ?? existingDossier?.guardianDni ?? '').slice(0, 32),
        guardianPhone: (params.guardianPhone ?? existingDossier?.guardianPhone ?? '').slice(0, 40),
        guardianEmail: (params.guardianEmail ?? existingDossier?.guardianEmail ?? '').slice(0, 160),
        guardianRelation: (
          params.guardianRelation ?? existingDossier?.guardianRelation ?? (isMinor ? 'Tutor' : 'Titular')
        ).slice(0, 64),
        guardianUids,
        emergencyPhone: (
          params.emergencyPhone ?? existingDossier?.emergencyPhone ?? params.phone ?? ''
        ).slice(0, 40),
        documents: (params.documents ?? existingDossier?.documents ?? []).slice(0, 40),
        notes: (params.notes ?? existingDossier?.notes ?? []).slice(0, 50),
        updatedAtISO: nowISO,
      };

      updateLocal((prev) => {
        const exists = prev.persons.some((p) => p.id === targetId);
        return {
          ...prev,
          persons: exists
            ? prev.persons.map((p) => (p.id === targetId ? cleanPerson : p))
            : [cleanPerson, ...prev.persons],
          dossiers: { ...prev.dossiers, [targetId]: cleanDossier },
        };
      });

      if (canWriteLiveFirestore()) {
        const personPath = `institutions/${institutionId}/persons/${targetId}`;
        const dossierPath = `institutions/${institutionId}/persons/${targetId}/private/dossier`;
        const personRef = doc(db, 'institutions', institutionId, 'persons', targetId);
        const dossierRef = doc(db, 'institutions', institutionId, 'persons', targetId, 'private', 'dossier');
        try {
          const [personSnap, dossierSnap] = await Promise.all([
            getDoc(personRef),
            getDoc(dossierRef),
          ]);
          if (personSnap.exists()) {
            const {
              id: _pId,
              institutionId: _pInst,
              ownerUid: _pOwner,
              legajoCode: _pLegajo,
              createdAtISO: _pCreatedIso,
              ...mutablePerson
            } = cleanPerson;
            await updateDoc(
              personRef,
              stripUndefinedDeep({
                ...mutablePerson,
                updatedAt: serverTimestamp(),
              })
            );
          } else {
            await setDoc(
              personRef,
              stripUndefinedDeep({
                ...cleanPerson,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              })
            );
          }

          if (dossierSnap.exists()) {
            const {
              id: _dId,
              institutionId: _dInst,
              personId: _dPid,
              ownerUid: _dOwner,
              ...mutableDossier
            } = cleanDossier;
            await updateDoc(
              dossierRef,
              stripUndefinedDeep({
                ...mutableDossier,
                updatedAt: serverTimestamp(),
              })
            );
          } else {
            await setDoc(
              dossierRef,
              stripUndefinedDeep({
                ...cleanDossier,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              })
            );
          }
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.WRITE,
            `${personPath} | ${dossierPath}`
          );
        }
      }

      return {
        status: existingPerson ? 'updated' : 'created',
        person: cleanPerson,
      };
    },
    [institutionId, snapshot.persons, snapshot.dossiers, user?.uid, updateLocal]
  );

  // Add private document metadata cleanly to dossier
  const addPrivateDocument = useCallback(
    async (personId: string, docItem: Omit<PersonPrivateDocument, 'id' | 'uploadedAtISO'>) => {
      const target = snapshot.persons.find((p) => p.id === personId);
      const existingDossier = snapshot.dossiers[personId];
      if (!target || !existingDossier) return;
      const newDoc: PersonPrivateDocument = {
        ...docItem,
        id: `doc_${Date.now()}`,
        uploadedAtISO: new Date().toISOString(),
        minorProtected: target.isMinor || docItem.minorProtected,
      };
      const updatedDocs = [newDoc, ...existingDossier.documents].slice(0, 40);
      const nowISO = new Date().toISOString();

      updateLocal((prev) => ({
        ...prev,
        dossiers: {
          ...prev.dossiers,
          [personId]: { ...existingDossier, documents: updatedDocs, updatedAtISO: nowISO },
        },
      }));

      if (canWriteLiveFirestore()) {
        const path = `institutions/${institutionId}/persons/${personId}/private/dossier`;
        const dossierRef = doc(db, 'institutions', institutionId, 'persons', personId, 'private', 'dossier');
        try {
          const dossierSnap = await getDoc(dossierRef);
          if (dossierSnap.exists()) {
            await updateDoc(dossierRef, {
              documents: updatedDocs,
              updatedAtISO: nowISO,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(
              dossierRef,
              stripUndefinedDeep({
                ...existingDossier,
                documents: updatedDocs,
                updatedAtISO: nowISO,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              })
            );
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [institutionId, snapshot.persons, snapshot.dossiers, updateLocal]
  );

  // Invitations CRUD
  const createInvitation = useCallback(
    async (draft: {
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
    }) => {
      const nowISO = new Date().toISOString();
      const id = `inv_${Date.now()}`;
      const inviteCode = `SP-INV-${Math.floor(1000 + Math.random() * 8999)}`;
      const expiresDate = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
      const createdByUid = auth.currentUser?.uid || user?.uid || 'staff';
      const ax02Prof = draft.ax02RoleCode ? getAx02RoleProfile(draft.ax02RoleCode) : null;
      const rec: PersonInvitationRecord = {
        id,
        institutionId,
        createdByUid,
        inviteCode,
        inviteeName: draft.inviteeName.trim().slice(0, 140),
        email: draft.email.trim().slice(0, 160),
        targetRole: draft.targetRole,
        ...(draft.ax02RoleCode ? { ax02RoleCode: draft.ax02RoleCode.slice(0, 24) } : {}),
        ...(draft.ax02RoleTitle || ax02Prof?.title
          ? { ax02RoleTitle: (draft.ax02RoleTitle || ax02Prof?.title || '').slice(0, 120) }
          : {}),
        profileKind: draft.profileKind,
        discipline: draft.discipline.slice(0, 100),
        categoryName: draft.categoryName.slice(0, 100),
        personId: draft.personId,
        status: 'pending',
        expiresAtISO: expiresDate,
        note: draft.note?.slice(0, 280),
        createdAtISO: nowISO,
        updatedAtISO: nowISO,
      };
      updateLocal((prev) => ({
        ...prev,
        invitations: [rec, ...prev.invitations],
      }));
      if (canWriteLiveFirestore()) {
        const path = `institutions/${institutionId}/person_invitations/${id}`;
        try {
          await setDoc(
            doc(db, 'institutions', institutionId, 'person_invitations', id),
            stripUndefinedDeep({
              ...rec,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            })
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
      return rec;
    },
    [institutionId, user?.uid, updateLocal]
  );

  const updateInvitationStatus = useCallback(
    async (
      inviteId: string,
      status: PersonInvitationRecord['status'],
      acceptedByUid?: string
    ) => {
      const nowISO = new Date().toISOString();
      updateLocal((prev) => ({
        ...prev,
        invitations: prev.invitations.map((inv) =>
          inv.id === inviteId
            ? { ...inv, status, acceptedByUid: acceptedByUid ?? inv.acceptedByUid, updatedAtISO: nowISO }
            : inv
        ),
      }));
      const target = snapshot.invitations.find((i) => i.id === inviteId);
      if (canWriteLiveFirestore() && target) {
        const path = `institutions/${institutionId}/person_invitations/${inviteId}`;
        try {
          await updateDoc(
            doc(db, 'institutions', institutionId, 'person_invitations', inviteId),
            stripUndefinedDeep({
              status,
              ...(acceptedByUid ? { acceptedByUid } : {}),
              updatedAtISO: nowISO,
              updatedAt: serverTimestamp(),
            })
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [institutionId, snapshot.invitations, updateLocal]
  );

  // Join Requests CRUD + Deduplicated Approval
  const submitJoinRequest = useCallback(
    async (draft: {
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
    }) => {
      const nowISO = new Date().toISOString();
      const id = `req_${Date.now()}`;
      const applicantUid = auth.currentUser?.uid || user?.uid || `app_${Date.now()}`;
      const dup = findDuplicatePerson(snapshot.persons, snapshot.dossiers, {
        dni: draft.dni,
        email: draft.email,
        fullName: draft.fullName,
        categoryName: draft.categoryName,
      });
      const ax02Prof = draft.ax02RoleCode ? getAx02RoleProfile(draft.ax02RoleCode) : null;
      const rec: JoinRequestRecord = {
        id,
        institutionId,
        applicantUid,
        fullName: draft.fullName.trim().slice(0, 140),
        dni: draft.dni.trim().slice(0, 32),
        email: draft.email?.slice(0, 160),
        phone: draft.phone?.slice(0, 40),
        requestedRole: draft.requestedRole,
        ...(draft.ax02RoleCode ? { ax02RoleCode: draft.ax02RoleCode.slice(0, 24) } : {}),
        ...(draft.ax02RoleTitle || ax02Prof?.title
          ? { ax02RoleTitle: (draft.ax02RoleTitle || ax02Prof?.title || '').slice(0, 120) }
          : {}),
        ...(draft.professionalLicense ? { professionalLicense: draft.professionalLicense.slice(0, 80) } : {}),
        ...(draft.expiresAtISO ? { expiresAtISO: draft.expiresAtISO.slice(0, 24) } : {}),
        ...(draft.sedeName ? { sedeName: draft.sedeName.slice(0, 120) } : {}),
        profileKind: draft.profileKind,
        discipline: draft.discipline.slice(0, 100),
        categoryName: draft.categoryName.slice(0, 100),
        isMinor: draft.isMinor,
        guardianName: draft.guardianName?.slice(0, 140),
        guardianPhone: draft.guardianPhone?.slice(0, 40),
        note: draft.note.slice(0, 400),
        matchedPersonId: dup?.person.id,
        status: 'Pendiente',
        createdAtISO: nowISO,
        updatedAtISO: nowISO,
      };
      updateLocal((prev) => ({
        ...prev,
        joinRequests: [rec, ...prev.joinRequests],
      }));
      if (canWriteLiveFirestore()) {
        const path = `institutions/${institutionId}/join_requests/${id}`;
        try {
          await setDoc(
            doc(db, 'institutions', institutionId, 'join_requests', id),
            stripUndefinedDeep({
              ...rec,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            })
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
      return rec;
    },
    [institutionId, user?.uid, snapshot.persons, snapshot.dossiers, updateLocal]
  );

  const reviewJoinRequest = useCallback(
    async (
      requestId: string,
      decision: 'Aprobado' | 'Rechazado'
    ): Promise<{ linkedPerson?: CentralPersonRecord; mergedExisting?: boolean }> => {
      const req = snapshot.joinRequests.find((r) => r.id === requestId);
      if (!req) return {};
      const nowISO = new Date().toISOString();
      const reviewerUid = auth.currentUser?.uid || user?.uid || 'staff';

      let linkedPerson: CentralPersonRecord | undefined;
      let mergedExisting = false;

      if (decision === 'Aprobado') {
        const dup = findDuplicatePerson(snapshot.persons, snapshot.dossiers, {
          dni: req.dni,
          email: req.email,
          linkedUserId: req.applicantUid,
          fullName: req.fullName,
          categoryName: req.categoryName,
        });
        mergedExisting = Boolean(dup);
        const upsertRes = await upsertCentralPerson({
          personId: dup?.person.id || req.matchedPersonId,
          fullName: req.fullName,
          profileKind: req.profileKind,
          roleTag: req.requestedRole,
          ax02RoleCode: req.ax02RoleCode,
          ax02RoleTitle: req.ax02RoleTitle,
          professionalLicense: req.professionalLicense,
          expiresAtISO: req.expiresAtISO,
          sedeName: req.sedeName,
          primaryDiscipline: req.discipline,
          categoryName: req.categoryName,
          status: 'Habilitado',
          linkedUserId: req.applicantUid,
          dni: req.dni,
          birthDateISO: req.isMinor ? '2012-05-01' : '2003-05-01',
          phone: req.phone || req.guardianPhone || '',
          email: req.email || '',
          guardianName: req.guardianName,
          guardianPhone: req.guardianPhone,
          allowUpdateExisting: true,
        });
        linkedPerson = upsertRes.person;
      }

      updateLocal((prev) => ({
        ...prev,
        joinRequests: prev.joinRequests.map((r) =>
          r.id === requestId
            ? {
                ...r,
                status: decision,
                matchedPersonId: linkedPerson?.id || r.matchedPersonId,
                reviewedByUid: reviewerUid,
                updatedAtISO: nowISO,
              }
            : r
        ),
      }));

      if (canWriteLiveFirestore()) {
        const path = `institutions/${institutionId}/join_requests/${requestId}`;
        try {
          await updateDoc(
            doc(db, 'institutions', institutionId, 'join_requests', requestId),
            stripUndefinedDeep({
              status: decision,
              ...(linkedPerson?.id ? { matchedPersonId: linkedPerson.id } : {}),
              reviewedByUid: reviewerUid,
              updatedAtISO: nowISO,
              updatedAt: serverTimestamp(),
            })
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }

      return { linkedPerson, mergedExisting };
    },
    [institutionId, snapshot.joinRequests, snapshot.persons, snapshot.dossiers, user?.uid, upsertCentralPerson, updateLocal]
  );

  // Family Links (Responsables) & Authorizations CRUD
  const upsertFamilyLink = useCallback(
    async (link: Omit<FamilyLinkRecord, 'createdAtISO' | 'updatedAtISO' | 'institutionId' | 'ownerUid'>) => {
      const nowISO = new Date().toISOString();
      const existing = snapshot.familyLinks.find((f) => f.id === link.id);
      const ownerUid = existing?.ownerUid || auth.currentUser?.uid || user?.uid || 'staff';
      const clean: FamilyLinkRecord = {
        ...link,
        id: sanitizeDocId(link.id || `fam_${Date.now()}`),
        institutionId,
        ownerUid,
        createdAtISO: existing?.createdAtISO || nowISO,
        updatedAtISO: nowISO,
      };
      updateLocal((prev) => {
        const exists = prev.familyLinks.some((f) => f.id === clean.id);
        return {
          ...prev,
          familyLinks: exists
            ? prev.familyLinks.map((f) => (f.id === clean.id ? clean : f))
            : [clean, ...prev.familyLinks],
        };
      });

      // Propagate guardianUid onto dependent CentralPerson records when staff binds them
      if (isStaffRosterRole(effectiveRole) && clean.dependentPersonIds.length > 0) {
        for (const depId of clean.dependentPersonIds) {
          const dep = snapshot.persons.find((p) => p.id === depId);
          if (dep && !dep.guardianUids.includes(clean.guardianUid)) {
            const dos = snapshot.dossiers[depId];
            await upsertCentralPerson({
              personId: dep.id,
              fullName: dep.fullName,
              profileKind: dep.profileKind,
              roleTag: dep.roleTag,
              primaryDiscipline: dep.primaryDiscipline,
              categoryName: dep.categoryName,
              status: dep.status,
              guardianUids: [...dep.guardianUids, clean.guardianUid],
              dni: dos?.dni || '',
              birthDateISO: dos?.birthDateISO || '2012-01-01',
              phone: dos?.phone || clean.guardianPhone,
              email: dos?.email || clean.guardianEmail,
              guardianName: clean.guardianName,
              guardianDni: clean.guardianDni,
              guardianPhone: clean.guardianPhone,
              guardianEmail: clean.guardianEmail,
              guardianRelation: clean.relation,
              allowUpdateExisting: true,
            });
          }
        }
      }

      if (canWriteLiveFirestore()) {
        const path = `institutions/${institutionId}/family_links/${clean.id}`;
        const linkRef = doc(db, 'institutions', institutionId, 'family_links', clean.id);
        try {
          const linkSnap = await getDoc(linkRef);
          if (linkSnap.exists()) {
            const { id: _id, institutionId: _inst, ownerUid: _own, createdAtISO: _ciso, updatedAtISO: _uiso, ...mutableLink } = clean;
            await updateDoc(
              linkRef,
              stripUndefinedDeep({
                ...mutableLink,
                updatedAt: serverTimestamp(),
              })
            );
          } else {
            const { createdAtISO: _ciso, updatedAtISO: _uiso, ...validLink } = clean;
            await setDoc(
              linkRef,
              stripUndefinedDeep({
                ...validLink,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              })
            );
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, path);
        }
      }
      return clean;
    },
    [
      institutionId,
      snapshot.familyLinks,
      snapshot.persons,
      snapshot.dossiers,
      effectiveRole,
      user?.uid,
      upsertCentralPerson,
      updateLocal,
    ]
  );

  const upsertFamilyAuthorization = useCallback(
    async (
      authItem: Omit<
        FamilyAuthorizationRecord,
        'createdAtISO' | 'updatedAtISO' | 'institutionId' | 'ownerUid'
      >
    ) => {
      const nowISO = new Date().toISOString();
      const existing = snapshot.familyAuthorizations.find((a) => a.id === authItem.id);
      const ownerUid = existing?.ownerUid || auth.currentUser?.uid || user?.uid || 'staff';
      const safeSigRef =
        authItem.signatureRef ||
        (authItem.status === 'Autorizado'
          ? `sig-verified://${authItem.familyId}/${authItem.id}`
          : undefined);
      const clean: FamilyAuthorizationRecord = {
        ...authItem,
        id: sanitizeDocId(authItem.id || `auth_${Date.now()}`),
        institutionId,
        ownerUid,
        signatureRef: safeSigRef,
        createdAtISO: existing?.createdAtISO || nowISO,
        updatedAtISO: nowISO,
      };
      updateLocal((prev) => {
        const exists = prev.familyAuthorizations.some((a) => a.id === clean.id);
        return {
          ...prev,
          familyAuthorizations: exists
            ? prev.familyAuthorizations.map((a) => (a.id === clean.id ? clean : a))
            : [clean, ...prev.familyAuthorizations],
        };
      });

      if (canWriteLiveFirestore()) {
        const path = `institutions/${institutionId}/family_authorizations/${clean.id}`;
        const authRef = doc(db, 'institutions', institutionId, 'family_authorizations', clean.id);
        // Exclude raw base64 data URI and local ISO timestamps not in firestore.rules allowlist
        const {
          signaturePreviewUrl: _omitPreview,
          createdAtISO: _ciso,
          updatedAtISO: _uiso,
          ...firestoreSafe
        } = clean;
        try {
          const authSnap = await getDoc(authRef);
          if (authSnap.exists()) {
            const {
              id: _id,
              institutionId: _inst,
              ownerUid: _own,
              familyId: _fam,
              minorPersonId: _mpid,
              minorName: _mname,
              ...mutableAuth
            } = firestoreSafe;
            await updateDoc(
              authRef,
              stripUndefinedDeep({
                ...mutableAuth,
                updatedAt: serverTimestamp(),
              })
            );
          } else {
            await setDoc(
              authRef,
              stripUndefinedDeep({
                ...firestoreSafe,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              })
            );
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, path);
        }
      }
      return clean;
    },
    [institutionId, snapshot.familyAuthorizations, user?.uid, updateLocal]
  );

  // Scoped visible families & authorizations enforcing guardian isolation for non-staff
  const visibleFamilyLinks = useMemo(() => {
    if (isStaffRosterRole(effectiveRole)) return snapshot.familyLinks;
    const uid = user?.uid || '';
    if (!uid) return [];
    return snapshot.familyLinks.filter(
      (f) => f.guardianUid === uid || f.dependentPersonIds.some((pid) => {
        const p = snapshot.persons.find((x) => x.id === pid);
        return p?.linkedUserId === uid || p?.guardianUids.includes(uid);
      })
    );
  }, [snapshot.familyLinks, snapshot.persons, effectiveRole, user?.uid]);

  const visibleFamilyAuthorizations = useMemo(() => {
    if (isStaffRosterRole(effectiveRole)) return snapshot.familyAuthorizations;
    const allowedFamIds = new Set(visibleFamilyLinks.map((f) => f.id));
    const uid = user?.uid || '';
    if (!uid) return [];
    return snapshot.familyAuthorizations.filter(
      (a) => a.guardianUid === uid || allowedFamIds.has(a.familyId)
    );
  }, [snapshot.familyAuthorizations, visibleFamilyLinks, effectiveRole, user?.uid]);

  const reconcileApprovedMembers = useCallback(
    (
      members: Array<{
        id: string;
        officialId: string;
        institutionId: string;
        fullName: string;
        role: SportProRole;
        roleLabel?: string;
        ax02RoleCode?: string;
        sedeName?: string;
        disciplines?: string[];
        assignedProfessorId?: string;
        assignedProfessorName?: string;
        isMinor?: boolean;
        status?: string;
        approvedAtISO?: string | null;
      }>
    ) => {
      if (!institutionId || !Array.isArray(members) || members.length === 0) return;
      const relevant = members.filter((m) => m.institutionId === institutionId);
      if (relevant.length === 0) return;

      updateLocal((prev) => {
        let changed = false;
        const nextPersons = [...prev.persons];
        const nowISO = new Date().toISOString();

        for (const m of relevant) {
          const idx = nextPersons.findIndex(
            (p) =>
              (p.linkedUserId && p.linkedUserId === m.id) ||
              (m.officialId && p.legajoCode.toUpperCase() === m.officialId.toUpperCase())
          );
          const discipline = m.disciplines?.[0] || 'General';
          if (idx >= 0) {
            const existing = nextPersons[idx];
            if (
              existing.assignedProfessorId !== (m.assignedProfessorId ?? existing.assignedProfessorId) ||
              existing.assignedProfessorName !== (m.assignedProfessorName ?? existing.assignedProfessorName) ||
              existing.primaryDiscipline !== (discipline || existing.primaryDiscipline)
            ) {
              nextPersons[idx] = {
                ...existing,
                primaryDiscipline: discipline || existing.primaryDiscipline,
                assignedProfessorId: m.assignedProfessorId ?? existing.assignedProfessorId,
                assignedProfessorName: m.assignedProfessorName ?? existing.assignedProfessorName,
                updatedAtISO: nowISO,
              };
              changed = true;
            }
          } else {
            changed = true;
            const cleanId = sanitizeDocId(m.id);
            const legajoCode = m.officialId || `USR-${cleanId.slice(-4).toUpperCase()}`;
            nextPersons.unshift({
              id: cleanId,
              institutionId,
              ownerUid: user?.uid || 'system',
              linkedUserId: m.id,
              legajoCode,
              dedupeHash: computeDedupeHash('', '', m.fullName),
              fullName: m.fullName.slice(0, 140),
              profileKind: roleToCentralProfileKind(m.role),
              roleTag: m.role,
              ax02RoleCode: m.ax02RoleCode,
              ax02RoleTitle: m.roleLabel,
              sedeName: m.sedeName,
              primaryDiscipline: discipline,
              disciplineIds: [],
              assignedProfessorId: m.assignedProfessorId,
              assignedProfessorName: m.assignedProfessorName,
              categoryName: 'General',
              groupNames: [],
              squadRole: m.roleLabel || m.role,
              jerseyNumber: '—',
              positionOrSpecialty: discipline,
              status: 'Habilitado',
              isMinor: Boolean(m.isMinor),
              minorProtectionLevel: m.isMinor ? 'strict_minor' : 'standard',
              availabilityPct: 100,
              attendancePct: 100,
              medicalBadge: 'Vigente',
              feeStatus: 'Al día',
              passportScore: 85,
              smartQrCode: `QR-${legajoCode}`,
              guardianUids: [],
              createdAtISO: m.approvedAtISO || nowISO,
              updatedAtISO: nowISO,
            });
          }
        }
        if (!changed) return prev;
        return { ...prev, persons: nextPersons };
      });
    },
    [institutionId, user?.uid, updateLocal]
  );

  return {
    firestoreReady,
    persons: snapshot.persons,
    dossiers: snapshot.dossiers,
    invitations: snapshot.invitations,
    joinRequests: snapshot.joinRequests,
    familyLinks: visibleFamilyLinks,
    allFamilyLinksCount: snapshot.familyLinks.length,
    familyAuthorizations: visibleFamilyAuthorizations,
    loadPrivateDossier,
    upsertCentralPerson,
    addPrivateDocument,
    createInvitation,
    updateInvitationStatus,
    submitJoinRequest,
    reviewJoinRequest,
    upsertFamilyLink,
    upsertFamilyAuthorization,
    reconcileApprovedMembers,
  };
}
