import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  ATHLONIX_PROFILE_BY_ID,
  getDietaryAllergySafetyNotice,
  getOrgProfile,
} from '../data/athlonixOrgCatalog';
import {
  ATHLONIX_ROLE_BY_ID,
  getAx02RoleProfile,
} from '../data/athlonixRoleCatalog';
import {
  InstitutionBranch,
  InstitutionMembershipRecord,
  SportProRole,
} from '../types/sportpro';
import {
  CentralPersonRecord,
  PersonPrivateDossier,
  computeDedupeHash,
  findDuplicatePerson,
  isMinorFromBirthDate,
} from './personasFirestore';
import {
  CLINICAL_NON_DIAGNOSTIC_DISCLAIMER,
  type AdaptiveOnboardingDraft,
  type AdaptiveValidationResult,
  computeDeterministicIdempotencyKeyPure,
  normalizeDniPure,
  resolveMembershipForInstitutionPure,
  validateAdaptiveOnboardingPure,
  buildBulkDryRunPreviewPure,
} from './athlonixValidation';

export {
  CLINICAL_NON_DIAGNOSTIC_DISCLAIMER,
  type AdaptiveOnboardingDraft,
  type AdaptiveValidationResult,
  computeDeterministicIdempotencyKeyPure as computeDeterministicIdempotencyKey,
  normalizeDniPure as normalizeDniValue,
  resolveMembershipForInstitutionPure as resolveMembershipForInstitution,
  validateAdaptiveOnboardingPure as validateAdaptiveOnboarding,
};

export interface BulkOnboardingRowInput {
  rowIndex: number;
  fullName: string;
  dni: string;
  email: string;
  phone: string;
  birthDateISO: string;
  role: SportProRole;
  ax02RoleCode?: string;
  discipline: string;
  categoryName: string;
  sedeName?: string;
  isMinor: boolean;
  guardianName?: string;
  guardianDni?: string;
  guardianPhone?: string;
  minorConsentAccepted?: boolean;
  allergies?: string;
  allergySource?: string;
  professionalLicense?: string;
  expiresAtISO?: string;
  extraFields?: Record<string, string | boolean>;
}

export interface BulkOnboardingPreviewRow {
  rowIndex: number;
  input: BulkOnboardingRowInput;
  status: 'create' | 'update_existing' | 'error';
  matchedPersonId?: string;
  errors: string[];
  warnings: string[];
  dedupeHash: string;
}

export interface BulkOnboardingPreview {
  batchId: string;
  idempotencyKey: string;
  institutionId: string;
  orgProfileId: string;
  totalRows: number;
  validCreateCount: number;
  validUpdateCount: number;
  errorCount: number;
  rows: BulkOnboardingPreviewRow[];
}

export interface BulkExecutionResult {
  batchId: string;
  idempotencyKey: string;
  skippedAlreadyProcessed: boolean;
  createdCount: number;
  updatedCount: number;
  errorCount: number;
  batchCommits: number;
  rowResults: Array<{
    rowIndex: number;
    fullName: string;
    dni: string;
    outcome: 'created' | 'updated' | 'error' | 'skipped';
    message: string;
  }>;
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseBulkOnboardingInput(params: {
  rawText: string;
  institutionId: string;
  orgProfileId: string;
  existingPersons: CentralPersonRecord[];
  existingDossiers: Record<string, PersonPrivateDossier>;
}): BulkOnboardingPreview {
  const profile = getOrgProfile(params.orgProfileId);
  const trimmed = params.rawText.trim();
  const parsedRows: BulkOnboardingRowInput[] = [];

  if (!trimmed) {
    return {
      batchId: `batch_empty_${Date.now()}`,
      idempotencyKey: computeDeterministicIdempotencyKeyPure(`${params.institutionId}:empty`),
      institutionId: params.institutionId,
      orgProfileId: profile.id,
      totalRows: 0,
      validCreateCount: 0,
      validUpdateCount: 0,
      errorCount: 0,
      rows: [],
    };
  }

  if (trimmed.startsWith('[')) {
    const arr = JSON.parse(trimmed) as Array<Record<string, unknown>>;
    arr.forEach((obj, idx) => {
      const birthISO = String(obj.birthDateISO || obj.birthDate || obj.fechaNacimiento || '1998-01-01');
      const minorRaw = obj.isMinor ?? obj.esMenor;
      const isMinor =
        typeof minorRaw === 'boolean'
          ? minorRaw
          : minorRaw === 'true' || minorRaw === 'si' || minorRaw === 'SI'
          ? true
          : isMinorFromBirthDate(birthISO);
      const rawExtra =
        obj.extraFields && typeof obj.extraFields === 'object'
          ? { ...(obj.extraFields as Record<string, string | boolean>) }
          : {};
      if (obj.authorizedPickups) rawExtra.authorizedPickups = String(obj.authorizedPickups);
      if (obj.seasonTurn) rawExtra.seasonTurn = String(obj.seasonTurn);
      if (obj.professionalSpecialty) rawExtra.professionalSpecialty = String(obj.professionalSpecialty);
      if (obj.serviceModality) rawExtra.serviceModality = String(obj.serviceModality);
      const discipline = String(obj.discipline || obj.disciplina || profile.defaultDisciplinesOrServices[0] || 'General');
      if (profile.number === 100 && !rawExtra.professionalSpecialty && discipline) {
        rawExtra.professionalSpecialty = discipline;
      }
      const rawAx02 = obj.ax02RoleCode || obj.rolAx02 || obj.codigoRol;
      const ax02Prof = rawAx02 ? getAx02RoleProfile(String(rawAx02)) : null;
      parsedRows.push({
        rowIndex: idx + 1,
        fullName: String(obj.fullName || obj.nombre || ''),
        dni: String(obj.dni || obj.documento || ''),
        email: String(obj.email || ''),
        phone: String(obj.phone || obj.telefono || ''),
        birthDateISO: birthISO,
        role: (ax02Prof?.baseRole || String(obj.role || obj.rol || profile.adaptedRoles.at(-1)?.baseRole || 'Usuario general')) as SportProRole,
        ax02RoleCode: ax02Prof?.code || (rawAx02 ? String(rawAx02) : undefined),
        discipline,
        categoryName: String(obj.categoryName || obj.categoria || profile.defaultCategories[0] || 'General'),
        sedeName: obj.sedeName ? String(obj.sedeName) : undefined,
        isMinor,
        guardianName: obj.guardianName ? String(obj.guardianName) : undefined,
        guardianDni: obj.guardianDni ? String(obj.guardianDni) : undefined,
        guardianPhone: obj.guardianPhone ? String(obj.guardianPhone) : undefined,
        minorConsentAccepted:
          obj.minorConsentAccepted === true ||
          String(obj.minorConsentAccepted || '').toLowerCase() === 'si' ||
          String(obj.minorConsentAccepted || '').toLowerCase() === 'true',
        allergies: obj.allergies ? String(obj.allergies) : undefined,
        allergySource: obj.allergySource ? String(obj.allergySource) : undefined,
        professionalLicense: obj.professionalLicense ? String(obj.professionalLicense) : undefined,
        expiresAtISO: obj.expiresAtISO ? String(obj.expiresAtISO) : undefined,
        extraFields: Object.keys(rawExtra).length > 0 ? rawExtra : undefined,
      });
    });
  } else {
    const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
    const headerLine = lines[0];
    const delimiter = headerLine.includes(';') ? ';' : headerLine.includes('\t') ? '\t' : ',';
    const headers = splitCsvLine(headerLine, delimiter).map((h) => h.toLowerCase());
    const hasHeader = headers.some((h) => ['nombre', 'fullname', 'dni', 'email', 'rol', 'role'].includes(h));
    const dataLines = hasHeader ? lines.slice(1) : lines;

    const col = (cells: string[], aliases: string[], fallbackIdx: number) => {
      if (hasHeader) {
        const idx = headers.findIndex((h) => aliases.includes(h));
        if (idx >= 0) return cells[idx] ?? '';
      }
      return cells[fallbackIdx] ?? '';
    };

    dataLines.forEach((line, idx) => {
      const cells = splitCsvLine(line, delimiter);
      const birthISO = col(cells, ['fechanacimiento', 'birthdateiso', 'nacimiento'], 4) || '1998-01-01';
      const minorRaw = col(cells, ['esmenor', 'isminor'], 8).toLowerCase();
      const isMinor =
        minorRaw === 'si' || minorRaw === 'sí' || minorRaw === 'true' || minorRaw === '1'
          ? true
          : minorRaw === 'no' || minorRaw === 'false' || minorRaw === '0'
          ? false
          : isMinorFromBirthDate(birthISO);
      const consentRaw = col(cells, ['consentimiento', 'minorconsentaccepted'], 12).toLowerCase();
      const discipline = col(cells, ['disciplina', 'servicio', 'discipline'], 6) || profile.defaultDisciplinesOrServices[0] || 'General';
      const extraFields: Record<string, string | boolean> = {};
      const pickups = col(cells, ['autorizados', 'authorizedpickups', 'retiros'], 16);
      if (pickups) extraFields.authorizedPickups = pickups;
      const seasonTurn = col(cells, ['temporada', 'turno', 'seasonturn', 'contingente'], 17);
      if (seasonTurn) extraFields.seasonTurn = seasonTurn;
      const specialty = col(cells, ['especialidad', 'professionalspecialty'], 18);
      if (specialty) extraFields.professionalSpecialty = specialty;
      else if (profile.number === 100 && discipline) extraFields.professionalSpecialty = discipline;
      const modality = col(cells, ['modalidad', 'servicemodality'], 19);
      if (modality) extraFields.serviceModality = modality;

      const rawAx02 = col(cells, ['rolax02', 'ax02rolecode', 'codigorol'], 21) || undefined;
      const ax02Prof = rawAx02 ? getAx02RoleProfile(rawAx02) : null;
      const fallbackBaseRole = (col(cells, ['rol', 'role'], 5) || profile.adaptedRoles.at(-1)?.baseRole || 'Usuario general') as SportProRole;

      parsedRows.push({
        rowIndex: idx + 1,
        fullName: col(cells, ['nombre', 'fullname', 'nombreapellido'], 0),
        dni: col(cells, ['dni', 'documento'], 1),
        email: col(cells, ['email', 'correo'], 2),
        phone: col(cells, ['telefono', 'phone'], 3),
        birthDateISO: birthISO,
        role: ax02Prof?.baseRole || fallbackBaseRole,
        ax02RoleCode: ax02Prof?.code || rawAx02,
        discipline,
        categoryName: col(cells, ['categoria', 'grupo', 'categoryname'], 7) || profile.defaultCategories[0] || 'General',
        isMinor,
        guardianName: col(cells, ['responsable', 'tutor', 'guardianname'], 9) || undefined,
        guardianDni: col(cells, ['dnitutor', 'dniresponsable', 'guardiandni'], 10) || undefined,
        guardianPhone: col(cells, ['telefonotutor', 'guardianphone'], 11) || undefined,
        minorConsentAccepted: consentRaw === 'si' || consentRaw === 'sí' || consentRaw === 'true' || consentRaw === '1',
        sedeName: col(cells, ['sede', 'sucursal', 'sedename'], 13) || undefined,
        allergies: col(cells, ['alergias', 'allergies'], 14) || undefined,
        allergySource: col(cells, ['fuentealergias', 'allergysource'], 15) || undefined,
        professionalLicense: col(cells, ['matricula', 'professionallicense'], 20) || undefined,
        expiresAtISO: col(cells, ['fechaexpiracion', 'expiresatiso', 'vencimiento'], 22) || undefined,
        extraFields: Object.keys(extraFields).length > 0 ? extraFields : undefined,
      });
    });
  }

  const seenBatchDnis = new Set<string>();
  const seenBatchEmails = new Set<string>();

  const rows: BulkOnboardingPreviewRow[] = parsedRows.map((row) => {
    const validation = validateAdaptiveOnboardingPure(
      {
        fullName: row.fullName,
        dni: row.dni,
        email: row.email || undefined,
        phone: row.phone || undefined,
        birthDateISO: row.birthDateISO,
        isMinorOverride: row.isMinor,
        role: row.role,
        ax02RoleCode: row.ax02RoleCode,
        discipline: row.discipline,
        categoryName: row.categoryName,
        guardianName: row.guardianName,
        guardianDni: row.guardianDni,
        guardianPhone: row.guardianPhone,
        minorConsentAccepted: row.minorConsentAccepted,
        clinicalPrivacyAck: true,
        allergies: row.allergies,
        allergySource: row.allergySource,
        professionalLicense: row.professionalLicense,
        expiresAtISO: row.expiresAtISO,
        extraFields: row.extraFields,
      },
      profile
    );

    const errors = [...validation.errors];
    const warnings = [...validation.warnings];
    const cleanDni = normalizeDniPure(row.dni);
    const cleanEmail = row.email.trim().toLowerCase();

    if (cleanDni && seenBatchDnis.has(cleanDni)) {
      errors.push(`DNI duplicado dentro del mismo lote (${cleanDni}).`);
    }
    if (cleanDni) seenBatchDnis.add(cleanDni);

    if (cleanEmail && seenBatchEmails.has(cleanEmail)) {
      errors.push(`Email duplicado dentro del mismo lote (${cleanEmail}).`);
    }
    if (cleanEmail) seenBatchEmails.add(cleanEmail);

    const dup = findDuplicatePerson(params.existingPersons, params.existingDossiers, {
      dni: row.dni,
      email: row.email,
      fullName: row.fullName,
      categoryName: row.categoryName,
    });

    const dedupeHash = computeDedupeHash(cleanDni || `${row.fullName.toLowerCase()}_${row.categoryName.toLowerCase()}`);

    const status: BulkOnboardingPreviewRow['status'] =
      errors.length > 0 ? 'error' : dup ? 'update_existing' : 'create';

    if (dup) {
      warnings.push(`Coincide con registro existente (${dup.person.fullName} · motivo: ${dup.reason}); se actualizará sin duplicar.`);
    }

    return {
      rowIndex: row.rowIndex,
      input: row,
      status,
      matchedPersonId: dup?.person.id,
      errors,
      warnings,
      dedupeHash,
    };
  });

  const idempotencyKey = computeDeterministicIdempotencyKeyPure(
    `${params.institutionId}:${profile.id}:${parsedRows
      .map((r) => `${normalizeDniPure(r.dni)}|${r.fullName.trim().toLowerCase()}|${r.role}|${r.ax02RoleCode || ''}`)
      .join(';')}`
  );

  return {
    batchId: `batch_${idempotencyKey.replace('idem_', '')}`,
    idempotencyKey,
    institutionId: params.institutionId,
    orgProfileId: profile.id,
    totalRows: rows.length,
    validCreateCount: rows.filter((r) => r.status === 'create').length,
    validUpdateCount: rows.filter((r) => r.status === 'update_existing').length,
    errorCount: rows.filter((r) => r.status === 'error').length,
    rows,
  };
}

export async function executeBulkOnboardingBatch(params: {
  preview: BulkOnboardingPreview;
  actorUid: string;
  actorName: string;
  onSyncLocalPerson?: (person: CentralPersonRecord, dossier: PersonPrivateDossier) => void;
}): Promise<BulkExecutionResult> {
  const { preview, actorUid, actorName } = params;
  const isVerifiedAuth = Boolean(auth.currentUser?.emailVerified);
  const effectiveBatchDocId = preview.batchId;

  if (isVerifiedAuth) {
    try {
      const existingBatchSnap = await getDoc(
        doc(db, 'institutions', preview.institutionId, 'onboarding_batches', effectiveBatchDocId)
      );
      if (existingBatchSnap.exists() && existingBatchSnap.data()?.status === 'completed') {
        return {
          batchId: preview.batchId,
          idempotencyKey: preview.idempotencyKey,
          skippedAlreadyProcessed: true,
          createdCount: 0,
          updatedCount: 0,
          errorCount: preview.errorCount,
          batchCommits: 0,
          rowResults: preview.rows.map((r) => ({
            rowIndex: r.rowIndex,
            fullName: r.input.fullName,
            dni: r.input.dni,
            outcome: r.status === 'error' ? 'error' : 'skipped',
            message:
              r.status === 'error'
                ? r.errors.join(' ')
                : 'Omitido por idempotencia: el lote ya fue aplicado previamente.',
          })),
        };
      }
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.GET,
        `institutions/${preview.institutionId}/onboarding_batches/${effectiveBatchDocId}`
      );
    }
  }

  const actionableRows = preview.rows.filter((r) => r.status !== 'error');
  const MAX_OPS_PER_BATCH = 420; // Safe margin under Firestore 500 writes/batch limit (2 writes per row)
  const chunkSize = Math.floor(MAX_OPS_PER_BATCH / 2);

  let createdCount = 0;
  let updatedCount = 0;
  let batchCommits = 0;
  const rowResults: BulkExecutionResult['rowResults'] = [];

  for (const errRow of preview.rows.filter((r) => r.status === 'error')) {
    rowResults.push({
      rowIndex: errRow.rowIndex,
      fullName: errRow.input.fullName || '(Sin nombre)',
      dni: errRow.input.dni || '—',
      outcome: 'error',
      message: errRow.errors.join(' '),
    });
  }

  for (let start = 0; start < actionableRows.length; start += chunkSize) {
    const slice = actionableRows.slice(start, start + chunkSize);
    const batch = isVerifiedAuth ? writeBatch(db) : null;

    for (const row of slice) {
      const personId = row.matchedPersonId || `per_${row.dedupeHash.slice(0, 12)}_${row.rowIndex}`;
      const legajoCode = `AX-${String(1000 + row.rowIndex)}`;
      const ax02Prof = row.input.ax02RoleCode ? getAx02RoleProfile(row.input.ax02RoleCode) : null;
      const profileKind: CentralPersonRecord['profileKind'] =
        ax02Prof?.profileKind ||
        (row.input.role === 'Nutricionista' || row.input.role === 'Fisioterapeuta'
          ? 'Staff Salud'
          : ['Profesor', 'Entrenador', 'Director Técnico (DT)', 'Preparador Físico'].includes(row.input.role)
          ? 'Cuerpo Técnico'
          : ['Presidente', 'Administrador', 'Dueño de Gimnasio'].includes(row.input.role)
          ? 'Directivo / Admin'
          : row.input.role === 'Cliente'
          ? 'Socio Gym'
          : 'Deportista');

      const nowIso = new Date().toISOString();
      const personDoc: CentralPersonRecord = {
        id: personId,
        institutionId: preview.institutionId,
        ownerUid: actorUid,
        dedupeHash: row.dedupeHash,
        legajoCode,
        fullName: row.input.fullName.trim(),
        profileKind,
        roleTag: row.input.role,
        ...(ax02Prof ? { ax02RoleCode: ax02Prof.code, ax02RoleTitle: ax02Prof.title } : row.input.ax02RoleCode ? { ax02RoleCode: row.input.ax02RoleCode } : {}),
        ...(row.input.professionalLicense ? { professionalLicense: row.input.professionalLicense } : {}),
        ...(row.input.expiresAtISO ? { expiresAtISO: row.input.expiresAtISO } : {}),
        ...(row.input.sedeName ? { sedeName: row.input.sedeName } : {}),
        primaryDiscipline: row.input.discipline,
        disciplineIds: [row.input.discipline],
        categoryId: `cat_${row.input.categoryName.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
        categoryName: row.input.categoryName,
        groupNames: row.input.sedeName ? [row.input.sedeName] : [],
        squadRole: 'Titular',
        jerseyNumber: '',
        positionOrSpecialty: ax02Prof?.title || row.input.discipline,
        status: 'Activo',
        isMinor: row.input.isMinor,
        minorProtectionLevel: row.input.isMinor ? 'strict_minor' : 'standard',
        availabilityPct: 100,
        attendancePct: 100,
        medicalBadge: 'Pendiente',
        feeStatus: 'Al día',
        passportScore: 80,
        smartQrCode: `QR-${preview.institutionId.slice(0, 6).toUpperCase()}-${legajoCode}`,
        guardianUids: [],
        createdAtISO: nowIso,
        updatedAtISO: nowIso,
      };

      const dossierDoc: PersonPrivateDossier = {
        id: 'dossier',
        institutionId: preview.institutionId,
        personId,
        ownerUid: actorUid,
        isMinor: row.input.isMinor,
        dni: normalizeDniPure(row.input.dni),
        birthDateISO: row.input.birthDateISO,
        phone: row.input.phone || '',
        email: row.input.email || '',
        address: '',
        bloodType: '',
        medicalInsurance: '',
        allergies: row.input.allergies || '',
        medicalNotes: row.input.allergies
          ? `Fuente declarada: ${row.input.allergySource || 'Carga masiva institucional'} · Requiere validación profesional.`
          : '',
        medicalExpiryISO: '',
        guardianName: row.input.guardianName || '',
        guardianDni: row.input.guardianDni || '',
        guardianPhone: row.input.guardianPhone || '',
        guardianEmail: '',
        guardianRelation: row.input.isMinor ? 'Responsable Legal' : 'Titular',
        guardianUids: [],
        emergencyPhone: row.input.guardianPhone || row.input.phone || '',
        documents: [],
        notes: [
          {
            id: `note_${Date.now()}_${row.rowIndex}`,
            author: actorName,
            area: 'Administrativa',
            text: `Alta masiva idempotente (${preview.idempotencyKey}) · Perfil ${preview.orgProfileId}`,
            isPrivate: false,
            createdAtISO: nowIso,
          },
        ],
        updatedAtISO: nowIso,
      };

      if (params.onSyncLocalPerson) {
        params.onSyncLocalPerson(personDoc, dossierDoc);
      }

      if (batch) {
        const pRef = doc(db, 'institutions', preview.institutionId, 'persons', personId);
        const privRef = doc(db, 'institutions', preview.institutionId, 'persons', personId, 'private', 'dossier');
        if (row.status === 'update_existing') {
          const [pSnap, dSnap] = await Promise.all([getDoc(pRef), getDoc(privRef)]);
          if (pSnap.exists()) {
            const {
              id: _pId,
              institutionId: _pInst,
              ownerUid: _pOwner,
              legajoCode: _pLeg,
              createdAtISO: _pCiso,
              ...mutablePerson
            } = personDoc;
            batch.update(pRef, {
              ...mutablePerson,
              updatedAt: serverTimestamp(),
            });
          } else {
            batch.set(pRef, {
              ...personDoc,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          if (dSnap.exists()) {
            const {
              id: _dId,
              institutionId: _dInst,
              personId: _dPid,
              ownerUid: _dOwner,
              ...mutableDossier
            } = dossierDoc;
            batch.update(privRef, {
              ...mutableDossier,
              updatedAt: serverTimestamp(),
            });
          } else {
            batch.set(privRef, {
              ...dossierDoc,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } else {
          batch.set(pRef, {
            ...personDoc,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          batch.set(privRef, {
            ...dossierDoc,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }

      if (row.status === 'update_existing') {
        updatedCount++;
        rowResults.push({
          rowIndex: row.rowIndex,
          fullName: row.input.fullName,
          dni: row.input.dni,
          outcome: 'updated',
          message: `Actualizado sobre registro existente (${personId}).`,
        });
      } else {
        createdCount++;
        rowResults.push({
          rowIndex: row.rowIndex,
          fullName: row.input.fullName,
          dni: row.input.dni,
          outcome: 'created',
          message: `Incorporado (${legajoCode}).`,
        });
      }
    }

    if (batch) {
      if (start + chunkSize >= actionableRows.length) {
        batch.set(
          doc(db, 'institutions', preview.institutionId, 'onboarding_batches', effectiveBatchDocId),
          {
            id: effectiveBatchDocId,
            institutionId: preview.institutionId,
            orgProfileId: preview.orgProfileId,
            idempotencyKey: preview.idempotencyKey,
            actorUid,
            actorName,
            totalRows: preview.totalRows,
            createdCount,
            updatedCount,
            errorCount: preview.errorCount,
            status: 'completed',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }
        );
      }
      await batch.commit();
    }
    batchCommits++;
  }

  if (isVerifiedAuth && actionableRows.length === 0) {
    await setDoc(
      doc(db, 'institutions', preview.institutionId, 'onboarding_batches', effectiveBatchDocId),
      {
        id: effectiveBatchDocId,
        institutionId: preview.institutionId,
        orgProfileId: preview.orgProfileId,
        idempotencyKey: preview.idempotencyKey,
        actorUid,
        actorName,
        totalRows: preview.totalRows,
        createdCount: 0,
        updatedCount: 0,
        errorCount: preview.errorCount,
        status: 'completed_with_errors',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }
    );
  }

  rowResults.sort((a, b) => a.rowIndex - b.rowIndex);
  return {
    batchId: preview.batchId,
    idempotencyKey: preview.idempotencyKey,
    skippedAlreadyProcessed: false,
    createdCount,
    updatedCount,
    errorCount: preview.errorCount,
    batchCommits,
    rowResults,
  };
}

export async function saveUserInstitutionMembership(params: {
  uid: string;
  institutionId: string;
  displayName: string;
  role: SportProRole;
  roleLabel?: string;
  ax02RoleCode?: string;
  ax02RoleTitle?: string;
  scopeLevel?: InstitutionMembershipRecord['scopeLevel'];
  professionalLicense?: string;
  expiresAtISO?: string;
  minorSafeguardingCleared?: boolean;
  sedeId?: string;
  sedeName?: string;
  disciplines?: string[];
  orgProfileId?: string;
  status?: 'active' | 'pending' | 'suspended';
}): Promise<void> {
  if (!auth.currentUser?.emailVerified) return;
  const ax02Prof = params.ax02RoleCode ? getAx02RoleProfile(params.ax02RoleCode) : null;
  const mutablePayload = {
    role: params.role,
    ...(params.roleLabel ? { roleLabel: params.roleLabel.slice(0, 80) } : {}),
    ...(params.ax02RoleCode ? { ax02RoleCode: params.ax02RoleCode.slice(0, 24) } : {}),
    ...(params.ax02RoleTitle || ax02Prof?.title
      ? { ax02RoleTitle: (params.ax02RoleTitle || ax02Prof?.title || '').slice(0, 120) }
      : {}),
    ...(params.scopeLevel || ax02Prof?.scopeLevel
      ? { scopeLevel: params.scopeLevel || ax02Prof?.scopeLevel }
      : {}),
    ...(params.professionalLicense ? { professionalLicense: params.professionalLicense.slice(0, 80) } : {}),
    ...(params.expiresAtISO ? { expiresAtISO: params.expiresAtISO.slice(0, 24) } : {}),
    ...(typeof params.minorSafeguardingCleared === 'boolean'
      ? { minorSafeguardingCleared: params.minorSafeguardingCleared }
      : {}),
    ...(params.sedeId ? { sedeId: params.sedeId.slice(0, 128) } : {}),
    ...(params.sedeName ? { sedeName: params.sedeName.slice(0, 120) } : {}),
    ...(params.disciplines ? { disciplines: params.disciplines.slice(0, 20) } : {}),
    ...(params.orgProfileId ? { orgProfileId: params.orgProfileId.slice(0, 24) } : {}),
    status: params.status || 'active',
    displayName: params.displayName.slice(0, 120),
    updatedAt: serverTimestamp(),
  };

  try {
    const instMemRef = doc(db, 'institutions', params.institutionId, 'memberships', params.uid);
    const userMemRef = doc(db, 'users', params.uid, 'memberships', params.institutionId);
    const [instMemSnap, userMemSnap] = await Promise.all([
      getDoc(instMemRef),
      getDoc(userMemRef),
    ]);
    const batch = writeBatch(db);
    if (instMemSnap.exists()) {
      batch.update(instMemRef, mutablePayload);
    } else {
      batch.set(instMemRef, {
        userId: params.uid,
        institutionId: params.institutionId,
        ...mutablePayload,
        joinedAt: serverTimestamp(),
      });
    }
    if (userMemSnap.exists()) {
      batch.update(userMemRef, mutablePayload);
    } else {
      batch.set(userMemRef, {
        userId: params.uid,
        institutionId: params.institutionId,
        ...mutablePayload,
        joinedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${params.uid}/memberships/${params.institutionId}`);
  }
}

export async function loadUserMembershipsFromFirestore(
  uid: string
): Promise<Record<string, InstitutionMembershipRecord>> {
  if (!auth.currentUser?.emailVerified) return {};
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, 'memberships')));
    const map: Record<string, InstitutionMembershipRecord> = {};
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      if (d?.institutionId && d?.role) {
        map[d.institutionId] = {
          institutionId: String(d.institutionId),
          userId: String(d.userId || uid),
          role: d.role as SportProRole,
          roleLabel: d.roleLabel ? String(d.roleLabel) : undefined,
          ax02RoleCode: d.ax02RoleCode ? String(d.ax02RoleCode) : undefined,
          ax02RoleTitle: d.ax02RoleTitle ? String(d.ax02RoleTitle) : undefined,
          scopeLevel: d.scopeLevel as InstitutionMembershipRecord['scopeLevel'],
          professionalLicense: d.professionalLicense ? String(d.professionalLicense) : undefined,
          expiresAtISO: d.expiresAtISO ? String(d.expiresAtISO) : undefined,
          orgProfileId: d.orgProfileId ? String(d.orgProfileId) : undefined,
          minorSafeguardingCleared:
            typeof d.minorSafeguardingCleared === 'boolean' ? d.minorSafeguardingCleared : undefined,
          sedeId: d.sedeId ? String(d.sedeId) : undefined,
          sedeName: d.sedeName ? String(d.sedeName) : undefined,
          disciplines: Array.isArray(d.disciplines) ? d.disciplines.map(String) : undefined,
          status: (d.status || 'active') as InstitutionMembershipRecord['status'],
        };
      }
    });
    return map;
  } catch {
    return {};
  }
}

export async function saveInstitutionBranchToFirestore(
  institutionId: string,
  branch: InstitutionBranch,
  actorUid: string
): Promise<void> {
  if (!auth.currentUser?.emailVerified) return;
  const ref = doc(db, 'institutions', institutionId, 'branches', branch.id);
  const mutableBranch = {
    name: branch.name.slice(0, 140),
    code: branch.code.slice(0, 32),
    ...(branch.address ? { address: branch.address.slice(0, 240) } : {}),
    ...(branch.city ? { city: branch.city.slice(0, 100) } : {}),
    ...(branch.modality ? { modality: branch.modality } : {}),
    ...(typeof branch.isPrimary === 'boolean' ? { isPrimary: branch.isPrimary } : {}),
    active: Boolean(branch.active),
    updatedAt: serverTimestamp(),
  };
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, mutableBranch);
    } else {
      await setDoc(ref, {
        id: branch.id,
        institutionId,
        ownerUid: actorUid,
        ...mutableBranch,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `institutions/${institutionId}/branches/${branch.id}`);
  }
}

export async function loadInstitutionBranchesFromFirestore(
  institutionId: string
): Promise<InstitutionBranch[]> {
  if (!auth.currentUser?.emailVerified) return [];
  try {
    const snap = await getDocs(query(collection(db, 'institutions', institutionId, 'branches')));
    const items: InstitutionBranch[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      if (d?.name && d?.code) {
        items.push({
          id: String(d.id || docSnap.id),
          name: String(d.name),
          code: String(d.code),
          address: d.address ? String(d.address) : undefined,
          city: d.city ? String(d.city) : undefined,
          modality: d.modality as InstitutionBranch['modality'],
          isPrimary: typeof d.isPrimary === 'boolean' ? d.isPrimary : undefined,
          active: d.active !== false,
        });
      }
    });
    return items;
  } catch {
    return [];
  }
}

export async function savePlatformOrgProfileOverride(params: {
  profileId: string;
  active: boolean;
  customTitle?: string;
  customNotes?: string;
  actorUid: string;
}): Promise<void> {
  const base = ATHLONIX_PROFILE_BY_ID[params.profileId];
  if (!base || !auth.currentUser?.emailVerified) return;
  try {
    await setDoc(
      doc(db, 'platform_org_profiles', params.profileId),
      {
        id: params.profileId,
        code: base.code,
        sectorId: base.sectorId,
        title: (params.customTitle || base.title).slice(0, 160),
        active: params.active,
        notes: (params.customNotes ?? base.notes ?? '').slice(0, 400),
        updatedByUid: params.actorUid,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `platform_org_profiles/${params.profileId}`);
  }
}

export async function savePlatformRoleProfileOverride(params: {
  roleCode: string;
  active: boolean;
  customTitle?: string;
  customNotes?: string;
  actorUid: string;
}): Promise<void> {
  const base = ATHLONIX_ROLE_BY_ID[params.roleCode];
  if (!base || !auth.currentUser?.emailVerified) return;
  try {
    await setDoc(
      doc(db, 'platform_role_profiles', params.roleCode),
      {
        id: params.roleCode,
        code: base.code,
        categoryId: base.categoryId,
        baseRole: base.baseRole,
        title: (params.customTitle || base.title).slice(0, 160),
        active: params.active,
        notes: (params.customNotes ?? base.notes ?? '').slice(0, 400),
        updatedByUid: params.actorUid,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `platform_role_profiles/${params.roleCode}`);
  }
}

export async function loadPlatformRoleProfileOverrides(): Promise<
  Record<string, { active?: boolean; title?: string; notes?: string }>
> {
  if (!auth.currentUser?.emailVerified) return {};
  try {
    const snap = await getDocs(query(collection(db, 'platform_role_profiles')));
    const map: Record<string, { active?: boolean; title?: string; notes?: string }> = {};
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      const id = String(d?.id || docSnap.id);
      if (id) {
        map[id] = {
          active: typeof d?.active === 'boolean' ? d.active : undefined,
          title: d?.title ? String(d.title) : undefined,
          notes: d?.notes ? String(d.notes) : undefined,
        };
      }
    });
    return map;
  } catch {
    return {};
  }
}

export { getDietaryAllergySafetyNotice };
